// 画素の操作（生データ）。切り出し・拡大縮小・地の色を透かす・円で切る・数字の字形の抽出。
// いずれも「描画の切り出し・拡大縮小・マスク」だけで、絵の描き変えはしない（仕様書 015 §1）。
import sharp from 'sharp';
import { BLEED_MM } from './gs.mjs';

/** @typedef {{data: Uint8Array|Buffer, w: number, h: number, ch: number}} Raw */

/** 描画（ページ全体。塗り足し込み）への mm 単位の窓口。座標は仕上がりの左上が原点 */
export class Page {
  /** @param {Raw} raw @param {number} dpi @param {number} [bleedMm] 仕上がりの外の塗り足し（印刷用の画像は 0） */
  constructor(raw, dpi, bleedMm = BLEED_MM) {
    this.raw = raw;
    this.dpi = dpi;
    this.rs = dpi / 25.4; // 1 mm あたりの描画の画素
    this.off = bleedMm * this.rs;
  }

  px(mm) {
    return Math.round(this.off + mm * this.rs);
  }

  /** 仕上がりの mm 座標の矩形を RGB の生データで切り出す */
  crop(x0, y0, x1, y1) {
    return cropRaw(this.raw, this.px(x0), this.px(y0), this.px(x1) - this.px(x0), this.px(y1) - this.px(y0));
  }
}

export function cropRaw(img, x, y, w, h) {
  const out = Buffer.alloc(w * h * img.ch);
  for (let r = 0; r < h; r++) {
    const sy = y + r;
    if (sy < 0 || sy >= img.h) continue;
    const sx0 = Math.max(0, x);
    const sx1 = Math.min(img.w, x + w);
    if (sx1 <= sx0) continue;
    const from = (sy * img.w + sx0) * img.ch;
    const to = (r * w + (sx0 - x)) * img.ch;
    Buffer.from(img.data.buffer, img.data.byteOffset + from, (sx1 - sx0) * img.ch).copy(out, to);
  }
  return { data: out, w, h, ch: img.ch };
}

export function toRgba(img) {
  if (img.ch === 4) return img;
  const out = Buffer.alloc(img.w * img.h * 4);
  for (let i = 0, j = 0; i < img.data.length; i += 3, j += 4) {
    out[j] = img.data[i]; out[j + 1] = img.data[i + 1]; out[j + 2] = img.data[i + 2]; out[j + 3] = 255;
  }
  return { data: out, w: img.w, h: img.h, ch: 4 };
}

/** RGBA に拡大縮小（lanczos3）。透明度は premultiply して扱われる */
export async function resizeRaw(img, w, h) {
  const src = toRgba(img);
  const { data, info } = await sharp(src.data, { raw: { width: src.w, height: src.h, channels: 4 } })
    .resize(w, h, { fit: 'fill', kernel: 'lanczos3' }).raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height, ch: 4 };
}

/** 円で切る（縁は 1 画素ぶん滑らか）。RGBA を返す */
export function circleCrop(page, cx, cy, r) {
  const c = toRgba(page.crop(cx - r, cy - r, cx + r, cy + r));
  const rad = Math.min(c.w, c.h) / 2;
  for (let y = 0; y < c.h; y++) {
    for (let x = 0; x < c.w; x++) {
      const d = Math.hypot(x + 0.5 - c.w / 2, y + 0.5 - c.h / 2);
      const a = Math.min(1, Math.max(0, rad - d + 0.5));
      c.data[(y * c.w + x) * 4 + 3] = Math.round(a * 255);
    }
  }
  return c;
}

/** 局所の地の色と同じ画素を透明にする（縁は滑らか）。既存の透明度に掛ける */
export function keyBg(img, local) {
  const src = toRgba(img);
  const out = Buffer.from(src.data);
  for (let i = 0; i < out.length; i += 4) {
    const d = Math.abs(out[i] - local[0]) + Math.abs(out[i + 1] - local[1]) + Math.abs(out[i + 2] - local[2]);
    const al = Math.min(1, Math.max(0, (d - 6) / 14));
    out[i + 3] = Math.round(out[i + 3] * al);
  }
  return { data: out, w: src.w, h: src.h, ch: 4 };
}

/** 透明度が閾値を超える範囲で切り詰める。無ければ null */
export function alphaBbox(img, thresh) {
  let x0 = img.w, y0 = img.h, x1 = -1, y1 = -1;
  for (let y = 0; y < img.h; y++) {
    for (let x = 0; x < img.w; x++) {
      if (img.data[(y * img.w + x) * 4 + 3] > thresh) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

export function trimToAlpha(img, thresh) {
  const b = alphaBbox(img, thresh);
  return b ? cropRaw(img, b.x, b.y, b.w, b.h) : img;
}

/**
 * 白いステンシルの数字の字形。min(R,G,B) が閾値を超える部分を透明度にする（紫・金・茶の地が落ちる）。
 * @returns {Raw} RGBA（白）。字形の外接矩形で切り詰め済み
 */
export function digitGlyph(page, box, thresh = 120) {
  const c = page.crop(...box);
  const out = Buffer.alloc(c.w * c.h * 4, 255);
  for (let i = 0, j = 0; i < c.data.length; i += 3, j += 4) {
    const mn = Math.min(c.data[i], c.data[i + 1], c.data[i + 2]);
    out[j + 3] = Math.round(Math.min(1, Math.max(0, (mn - thresh) / (255 - thresh))) * 255);
  }
  return trimToAlpha({ data: out, w: c.w, h: c.h, ch: 4 }, 60);
}

/**
 * カード番号のタグの字形（016 §1.2）。帯の色との差を透明度にして字だけを取る。色は範囲の中で最も濃い画素の色（濃い紺）。
 * @returns {Raw} RGBA。字形の外接矩形で切り詰め済み
 */
export function tagGlyph(page, box, band) {
  const c = page.crop(...box);
  let ink = [255, 255, 255];
  let inkSum = 765;
  for (let i = 0; i < c.data.length; i += 3) {
    const sum = c.data[i] + c.data[i + 1] + c.data[i + 2];
    if (sum < inkSum) { inkSum = sum; ink = [c.data[i], c.data[i + 1], c.data[i + 2]]; }
  }
  const dmax = Math.abs(ink[0] - band[0]) + Math.abs(ink[1] - band[1]) + Math.abs(ink[2] - band[2]);
  const out = Buffer.alloc(c.w * c.h * 4);
  for (let i = 0, j = 0; i < c.data.length; i += 3, j += 4) {
    const d = Math.abs(c.data[i] - band[0]) + Math.abs(c.data[i + 1] - band[1]) + Math.abs(c.data[i + 2] - band[2]);
    out[j] = ink[0]; out[j + 1] = ink[1]; out[j + 2] = ink[2];
    out[j + 3] = Math.round(Math.min(1, d / dmax) * 255);
  }
  return trimToAlpha({ data: out, w: c.w, h: c.h, ch: 4 }, 40);
}

/** 背景色でも帯の色でもない画素の外接矩形（mm）。窓は仕上がりの mm */
export function contentBbox(page, box, band, bg) {
  const c = page.crop(...box);
  let x0 = c.w, y0 = c.h, x1 = -1, y1 = -1;
  for (let y = 0; y < c.h; y++) {
    for (let x = 0; x < c.w; x++) {
      const i = (y * c.w + x) * 3;
      const dBg = Math.abs(c.data[i] - bg[0]) + Math.abs(c.data[i + 1] - bg[1]) + Math.abs(c.data[i + 2] - bg[2]);
      const dBand = Math.abs(c.data[i] - band[0]) + Math.abs(c.data[i + 1] - band[1]) + Math.abs(c.data[i + 2] - band[2]);
      if (dBg > 40 && dBand > 40) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  return [box[0] + x0 / page.rs, box[1] + y0 / page.rs, box[0] + (x1 + 1) / page.rs, box[1] + (y1 + 1) / page.rs];
}

/** 透明度の最大値フィルタ（半径 r の正方形）。数字の縁取り用 */
export function dilateAlpha(img, r) {
  const { w, h } = img;
  const tmp = new Uint8Array(w * h);
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let m = 0;
      for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) m = Math.max(m, img.data[(y * w + k) * 4 + 3]);
      tmp[y * w + x] = m;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let m = 0;
      for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r); k++) m = Math.max(m, tmp[k * w + x]);
      out[y * w + x] = m;
    }
  }
  return out;
}

/**
 * 数字の縁の透明度（幅×高さの 8 ビット）。透明度を半径 r 太らせて、少しぼかす。
 * @returns {Promise<Buffer>}
 */
export async function outlineAlpha(img, r) {
  const grown = dilateAlpha(img, r);
  // sharp は 1 チャンネルの入力も 3 チャンネルで返すので、1 つだけ取り出す（N-20）
  return sharp(Buffer.from(grown), { raw: { width: img.w, height: img.h, channels: 1 } }).blur(0.6).extractChannel(0).raw().toBuffer();
}

/** 単色で、指定の透明度（8 ビット）の RGBA にする */
export function solidWithAlpha(alpha, w, h, rgb) {
  const out = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    out[i * 4] = rgb[0]; out[i * 4 + 1] = rgb[1]; out[i * 4 + 2] = rgb[2]; out[i * 4 + 3] = alpha[i];
  }
  return { data: out, w, h, ch: 4 };
}

/** 角丸の透過（半径 r px）を RGBA の PNG のバッファに掛ける */
export async function roundCorners(rgbaBuf, w, h, rPx) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${rPx}" ry="${rPx}" fill="#fff"/></svg>`;
  const mask = await sharp(Buffer.from(svg)).ensureAlpha().extractChannel('alpha').raw().toBuffer();
  const out = Buffer.from(rgbaBuf);
  for (let i = 0; i < w * h; i++) out[i * 4 + 3] = Math.round((out[i * 4 + 3] * mask[i]) / 255);
  return out;
}
