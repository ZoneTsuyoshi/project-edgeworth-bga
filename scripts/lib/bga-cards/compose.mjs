// 合成の下請け。sharp の composite に重ねる層を順に積み、最後に 1 枚にする。
import sharp from 'sharp';
import { toRgba, resizeRaw } from './image-ops.mjs';
import { K } from './geometry.mjs';

/** 重ねる層の入れ物。位置は仕上がりの mm ではなく、キャンバスの画素（K = 1 mm あたりの画素） */
export class Stack {
  /** @param {number} w @param {number} h @param {[number, number, number]} bg */
  constructor(w, h, bg) {
    this.w = w;
    this.h = h;
    this.bg = bg;
    this.layers = [];
  }

  /** 生の RGBA を左上 (left, top) に重ねる */
  addRaw(img, left, top) {
    const im = toRgba(img);
    this.layers.push({ input: im.data, raw: { width: im.w, height: im.h, channels: 4 }, left, top });
  }

  /** SVG（キャンバスと同じ大きさ）を重ねる */
  addSvg(svg) {
    this.layers.push({ input: Buffer.from(svg), left: 0, top: 0 });
  }

  /**
   * 描画の切り出し（render 画素、1 mm = rs 画素）を、中心 (cx, cy) mm に scale 倍（mm 換算）で重ねる。
   * @returns {Promise<[number, number, number, number]>} 重ねた範囲（mm）
   */
  async place(img, rs, cx, cy, scale) {
    const w = Math.max(1, Math.round((img.w / rs) * scale * K));
    const h = Math.max(1, Math.round((img.h / rs) * scale * K));
    const im = await resizeRaw(img, w, h);
    const left = Math.round(cx * K - w / 2);
    const top = Math.round(cy * K - h / 2);
    this.addRaw(im, left, top);
    return [left / K, top / K, (left + w) / K, (top + h) / K];
  }

  /** 全部を重ねて RGBA の生データにする */
  async flatten() {
    const { data, info } = await sharp({ create: { width: this.w, height: this.h, channels: 3, background: { r: this.bg[0], g: this.bg[1], b: this.bg[2] } } })
      .composite(this.layers).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    return { data, w: info.width, h: info.height, ch: 4 };
  }
}

/** 多角形の SVG の点列（キャンバスの画素） */
export const pts = (poly) => poly.map(([x, y]) => `${(x * K).toFixed(2)},${(y * K).toFixed(2)}`).join(' ');

/** SVG の多角形から、キャンバス全体の大きさの透明度（8 ビット）を作る */
export async function polygonAlpha(w, h, poly) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><polygon points="${pts(poly)}" fill="#fff"/></svg>`;
  return sharp(Buffer.from(svg)).ensureAlpha().extractChannel(3).raw().toBuffer();
}

/** 生の RGBA の窓 (x, y, w, h) の透明度を、全体の透明度（8 ビット）の同じ範囲との積にする */
export function applyAlphaWindow(img, alpha, alphaW, x, y) {
  const out = Buffer.from(img.data);
  for (let r = 0; r < img.h; r++) {
    for (let c = 0; c < img.w; c++) {
      const a = alpha[(y + r) * alphaW + (x + c)];
      const i = (r * img.w + c) * 4 + 3;
      out[i] = Math.round((out[i] * a) / 255);
    }
  }
  return { data: out, w: img.w, h: img.h, ch: 4 };
}
