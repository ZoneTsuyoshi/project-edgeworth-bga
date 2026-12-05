// 衛星カードの面（仕様書 015 §2.2）。配置は印刷版のまま。全体の描画の効果文の枠の中だけを、文字なしの描画で置き換える。
import sharp from 'sharp';
import { BLEED_MM } from './gs.mjs';
import { SAT_PX, CORNER_MM } from './geometry.mjs';
import { cropRaw, keyBg, resizeRaw, roundCorners, toRgba } from './image-ops.mjs';

const DPI = 600;
const S = DPI / 25.4;
const FILL = [21, 23, 22];
/** 文字なしの描画で置き換える効果文の枠の中（mm。縦のページを仕上がりの向きにした座標） */
const TEXT_INTERIOR = [33.7, 26.4, 73.9, 46.6];
/** 枠の下辺は左の部分が少し下がる（x 51 の手前）。4 行の文（R005）の最後の行は下端を超えるので、左の下端の帯（y 46.6〜47.4）も置き換える（016 §1 実装メモ） */
const TEXT_INTERIOR_LOW = [34.8, 46.6, 50.4, 47.4];

/**
 * 効果文の枠の中に残る、文中のアイコン（[Maya] など。文字ではないので文字なしの描画にも残る）を消す。
 * 枠の中の地は単色（FILL）なので、窓の縁に触れない孤立した図形（枠の線は縁に触れる）を、その単色で塗り直す（元の様式の図形の描き直し。絵は補わない）。
 * 文中のアイコンは画面で文字として重ねるので、面に残すと二重になる。
 * @returns {number} 消した図形の数
 */
function clearInlineIcons(out, x0, y0, x1, y1) {
  const w = x1 - x0;
  const h = y1 - y0;
  const ink = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = ((y0 + y) * out.w + x0 + x) * 3;
      ink[y * w + x] = Math.abs(out.data[i] - FILL[0]) + Math.abs(out.data[i + 1] - FILL[1]) + Math.abs(out.data[i + 2] - FILL[2]) > 24 ? 1 : 0;
    }
  }
  const seen = new Uint8Array(w * h);
  let removed = 0;
  const pad = 3;
  for (let start = 0; start < w * h; start++) {
    if (!ink[start] || seen[start]) continue;
    const stack = [start];
    seen[start] = 1;
    const cells = [];
    let touches = false;
    while (stack.length) {
      const c = stack.pop();
      cells.push(c);
      const cx = c % w;
      const cy = (c - cx) / w;
      if (cx === 0 || cy === 0 || cx === w - 1 || cy === h - 1) touches = true;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const n = ny * w + nx;
          if (ink[n] && !seen[n]) { seen[n] = 1; stack.push(n); }
        }
      }
    }
    if (touches) continue;
    removed++;
    for (const c of cells) {
      const cx = c % w;
      const cy = (c - cx) / w;
      for (let dy = -pad; dy <= pad; dy++) {
        for (let dx = -pad; dx <= pad; dx++) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const i = ((y0 + ny) * out.w + x0 + nx) * 3;
          out.data[i] = FILL[0]; out.data[i + 1] = FILL[1]; out.data[i + 2] = FILL[2];
        }
      }
    }
  }
  return removed;
}

/** 右の列のアイコン（発動タイミング・稼働）の列の範囲 */
const ICON_COLUMN = { x0: 77.7, x1: 85.4, y0: 13.3, y1: 37.9 };
const ENLARGE = 1.2;

/** ページを仕上がりの向きに回して塗り足しを除いた RGB の生データにする。rotate は時計回りの度数 */
export async function loadTrimmed(pngPath, rotate) {
  const bleed = Math.round(BLEED_MM * S);
  let img = sharp(pngPath).removeAlpha();
  if (rotate) img = img.rotate(rotate);
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  return cropRaw({ data, w: info.width, h: info.height, ch: 3 }, bleed, bleed, info.width - 2 * bleed, info.height - 2 * bleed);
}

const px = (mm) => Math.round(mm * S);

/** 右の列のアイコンを、スロットの高さと列の幅に収まる範囲で最大 1.2 倍にする（切り出して拡大するだけ） */
async function enlargeColumnIcons(F, out) {
  const ix0 = px(ICON_COLUMN.x0), ix1 = px(ICON_COLUMN.x1), iy0 = px(ICON_COLUMN.y0), iy1 = px(ICON_COLUMN.y1);
  const rw = ix1 - ix0;
  const rh = iy1 - iy0;
  const ink = new Uint8Array(rw * rh);
  for (let y = 0; y < rh; y++) {
    for (let x = 0; x < rw; x++) {
      const i = ((iy0 + y) * F.w + ix0 + x) * 3;
      ink[y * rw + x] = Math.abs(F.data[i] - FILL[0]) + Math.abs(F.data[i + 1] - FILL[1]) + Math.abs(F.data[i + 2] - FILL[2]) > 40 ? 1 : 0;
    }
  }
  const rows = Array.from({ length: rh }, (_, y) => ink.subarray(y * rw, (y + 1) * rw).reduce((a, b) => a + b, 0));
  const slots = [];
  let st = null;
  for (let r = 0; r <= rh; r++) {
    const isSlot = r < rh && !(rows[r] > 0.8 * rw);
    if (isSlot && st === null) st = r;
    if (!isSlot && st !== null) { slots.push([st, r]); st = null; }
  }
  const pasted = [];
  let count = 0;
  let scale = 1;
  for (const [r0, r1] of slots) {
    let x0 = rw, x1 = 0, y0 = rh, y1 = 0, any = false;
    for (let y = r0; y < r1; y++) {
      for (let x = 0; x < rw; x++) {
        if (ink[y * rw + x]) { any = true; x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
      }
    }
    if (!any) continue;
    count++;
    const box = [ix0 + x0 - 2, iy0 + y0 - 2, ix0 + x1 + 2, iy0 + y1 + 2];
    const icon = keyBg(cropRaw(F, box[0], box[1], box[2] - box[0], box[3] - box[1]), FILL);
    const w = (box[2] - box[0]) / S;
    const h = (box[3] - box[1]) / S;
    const sc = Math.min(ENLARGE, ((r1 - r0) / S - 0.6) / h, (85.6 - 77.5) / w);
    scale = sc;
    for (let y = box[1]; y < box[3]; y++) for (let x = box[0]; x < box[2]; x++) {
      const i = (y * out.w + x) * 3;
      out.data[i] = FILL[0]; out.data[i + 1] = FILL[1]; out.data[i + 2] = FILL[2];
    }
    const nw = Math.round((box[2] - box[0]) * sc);
    const nh = Math.round((box[3] - box[1]) * sc);
    const im = await resizeRaw(icon, nw, nh);
    pasted.push({ im, left: Math.round((box[0] + box[2]) / 2 - nw / 2), top: Math.round((box[1] + box[3]) / 2 - nh / 2) });
  }
  return { pasted, count, scale };
}

/** @param {{F: import('./image-ops.mjs').Raw, N: import('./image-ops.mjs').Raw}} o 仕上がりの向きの描画（RGB, 600 dpi） */
export async function buildSatellite({ F, N }) {
  const out = { data: Buffer.from(F.data), w: F.w, h: F.h, ch: 3 };
  // 効果文の枠の中だけ文字なしの描画で置き換える
  const [x0, y0, x1, y1] = TEXT_INTERIOR.map(px);
  for (let y = y0; y < y1; y++) {
    N.data.copy(out.data, (y * out.w + x0) * 3, (y * N.w + x0) * 3, (y * N.w + x1) * 3);
  }
  const [lx0, ly0, lx1, ly1] = TEXT_INTERIOR_LOW.map(px);
  for (let y = ly0; y < ly1; y++) {
    N.data.copy(out.data, (y * out.w + lx0) * 3, (y * N.w + lx0) * 3, (y * N.w + lx1) * 3);
  }
  const inline = clearInlineIcons(out, x0, y0, x1, y1);
  const { pasted, count, scale } = await enlargeColumnIcons(F, out);
  let flat = await sharp(out.data, { raw: { width: out.w, height: out.h, channels: 3 } }).ensureAlpha().raw().toBuffer();
  if (pasted.length) {
    // composite は縮小の後に働くので、いったん実寸で重ねて生データにしてから縮める
    flat = await sharp(flat, { raw: { width: out.w, height: out.h, channels: 4 } })
      .composite(pasted.map((p) => ({ input: toRgba(p.im).data, raw: { width: p.im.w, height: p.im.h, channels: 4 }, left: p.left, top: p.top })))
      .raw().toBuffer();
  }
  const small = await sharp(flat, { raw: { width: out.w, height: out.h, channels: 4 } })
    .resize(SAT_PX.w, SAT_PX.h, { fit: 'fill', kernel: 'lanczos3' }).raw().toBuffer();
  const rounded = await roundCorners(small, SAT_PX.w, SAT_PX.h, Math.round((CORNER_MM * SAT_PX.w) / 88));
  const png = await sharp(rounded, { raw: { width: SAT_PX.w, height: SAT_PX.h, channels: 4 } }).png({ compressionLevel: 9 }).toBuffer();
  return { png, info: { inlineIconsRemoved: inline, slots: count, columnIconScale: +scale.toFixed(3) } };
}
