// 褒賞カード（015 §2.3）とアクションカード（§2.4）の面。配置は印刷版のまま。全体の描画の文字の範囲だけを、文字なしの描画で置き換える。
// 置き換えた範囲に残るのは、文字を消した背景と文字でない図形だけ。文字の範囲（インク）は全体と文字なしの差から測る。
import sharp from 'sharp';
import { BLEED_MM } from './gs.mjs';
import { CORNER_MM, FACE_PX } from './geometry.mjs';
import { roundCorners, cropRaw } from './image-ops.mjs';

const DPI = 600;
const S = DPI / 25.4;

/** 型と違うとみなす画素の差（3 チャンネルの絶対差の和）。型の色合わせの誤差（数画素値）よりずっと大きく、文中のアイコンより小さい */
const ICON_THRESHOLD = 36;

/** 描画のページ（塗り足し込み）の mm 矩形の窓 */
const win = (rect) => rect.map((v) => Math.round((v + BLEED_MM) * S));

/**
 * 置き換える範囲（仕上がりの mm）を文字なしで置き換え、仕上がり（塗り足しを除く）にして 1000 × 1397 に縮める。
 * @param {{F: import('./image-ops.mjs').Raw, N: import('./image-ops.mjs').Raw, rects: number[][]}} o RGB の全ページの描画。rects は仕上がりの mm
 */
export async function pasteFace({ F, N, rects }) {
  const out = { data: Buffer.from(F.data), w: F.w, h: F.h, ch: 3 };
  for (const rect of rects) {
    const [x0, y0, x1, y1] = win(rect);
    for (let y = y0; y < y1; y++) N.data.copy(out.data, (y * out.w + x0) * 3, (y * N.w + x0) * 3, (y * N.w + x1) * 3);
  }
  const bleed = Math.round(BLEED_MM * S);
  const trimmed = cropRaw(out, bleed, bleed, out.w - 2 * bleed, out.h - 2 * bleed);
  const small = await sharp(trimmed.data, { raw: { width: trimmed.w, height: trimmed.h, channels: 3 } })
    .resize(FACE_PX.w, FACE_PX.h, { fit: 'fill', kernel: 'lanczos3' }).ensureAlpha().raw().toBuffer();
  const rounded = await roundCorners(small, FACE_PX.w, FACE_PX.h, Math.round((CORNER_MM * FACE_PX.w) / 63));
  return sharp(rounded, { raw: { width: FACE_PX.w, height: FACE_PX.h, channels: 4 } }).png({ compressionLevel: 9 }).toBuffer();
}

/**
 * 全体と文字なしの差から、窓の中の文字の範囲（仕上がりの mm: x0, y0, x1, y1）を測る。無ければ null。
 * 窓の縁に触れるときは edge = true（窓が文字を覆いきれていない）
 */
export function inkBbox(F, N, rect, thresh = 40) {
  const [x0, y0, x1, y1] = win(rect);
  let ax0 = x1, ay0 = y1, ax1 = -1, ay1 = -1;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * F.w + x) * 3;
      if (Math.abs(F.data[i] - N.data[i]) + Math.abs(F.data[i + 1] - N.data[i + 1]) + Math.abs(F.data[i + 2] - N.data[i + 2]) > thresh) {
        ax0 = Math.min(ax0, x); ax1 = Math.max(ax1, x); ay0 = Math.min(ay0, y); ay1 = Math.max(ay1, y);
      }
    }
  }
  if (ax1 < 0) return null;
  const mm = (v) => Math.round((v / S - BLEED_MM) * 100) / 100;
  const box = [mm(ax0), mm(ay0), mm(ax1 + 1), mm(ay1 + 1)];
  const edge = ax0 === x0 || ay0 === y0 || ax1 === x1 - 1 || ay1 === y1 - 1;
  return { box, edge };
}

/** 仕上がりの mm の窓の画素の範囲（ページ座標）を (x0, y0, x1, y1) にして、画素ごとに f(i) を呼ぶ */
function eachPixel(img, rect, f) {
  const [x0, y0, x1, y1] = win(rect);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) f((y * img.w + x) * 3, x, y);
}

/**
 * チャンネルごとのゲインと下駄（最小二乗）で、型（base）の色をカード自身の文字なしの描画（card）に合わせる。
 * 文字もアイコンも無い参照の範囲（refRects）だけで求める。外れ値（残差 > 20）を 1 回除いて求め直す。
 * @returns {{gain: number[], bias: number[], residual: number}} residual は合わせた後の参照の範囲の平均絶対残差
 */
export function fitGainBias(card, base, refRects) {
  const gain = [1, 1, 1];
  const bias = [0, 0, 0];
  let residual = 0;
  for (let c = 0; c < 3; c++) {
    let keep = null;
    for (let pass = 0; pass < 2; pass++) {
      let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
      for (const r of refRects) {
        eachPixel(card, r, (i) => {
          const x = base.data[i + c];
          const y = card.data[i + c];
          if (keep && Math.abs(gain[c] * x + bias[c] - y) > 20) return;
          n++; sx += x; sy += y; sxx += x * x; sxy += x * y;
        });
      }
      const den = n * sxx - sx * sx;
      gain[c] = den > 1e-9 ? (n * sxy - sx * sy) / den : 1;
      bias[c] = (sy - gain[c] * sx) / n;
      keep = true;
    }
    let n = 0, sum = 0;
    for (const r of refRects) {
      eachPixel(card, r, (i) => { n++; sum += Math.abs(gain[c] * base.data[i + c] + bias[c] - card.data[i + c]); });
    }
    residual += sum / n / 3;
  }
  return { gain, bias, residual };
}

/**
 * 褒賞カード（015 §2.3）: 文字を抜く範囲を、カード自身の文字なしの描画ではなく、作者の型（reward_base.ai）の文字なしの描画の同じ範囲で置き換える
 * （文中のアイコンは文字ではないので、カード自身の文字なしの描画には残る。型には文字もアイコンも無い）。型の色味は、参照の範囲で合わせる。
 * @returns {Promise<{png: Buffer, stats: object}>} stats は継ぎ目の数値（貼った範囲の上下の境目の画素差と、背景の隣り合う行の画素差）
 */
export async function pasteFaceFromBase({ F, N, base, rects, refRects }) {
  const fit = fitGainBias(N, base, refRects);
  const out = { data: Buffer.from(F.data), w: F.w, h: F.h, ch: 3 };
  // 範囲の中は、カード自身の文字なしの描画（N）をそのまま使い、型と違う画素（文中のアイコン。型には無い）とその周り 3 画素だけを、色を合わせた型で置き換える。
  // 範囲の外の星空・メダルの縁と継ぎ目なくつながり、型の色の合わせ方の誤差がアイコン以外に出ない。
  let replaced = 0;
  for (const rect of rects) {
    const [x0, y0, x1, y1] = win(rect);
    const w = x1 - x0;
    const h = y1 - y0;
    const fitted = Buffer.alloc(w * h * 3);
    const differs = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = ((y0 + y) * out.w + x0 + x) * 3;
        let d = 0;
        for (let c = 0; c < 3; c++) {
          const v = Math.max(0, Math.min(255, Math.round(fit.gain[c] * base.data[i + c] + fit.bias[c])));
          fitted[(y * w + x) * 3 + c] = v;
          d += Math.abs(v - N.data[i + c]);
        }
        if (d > ICON_THRESHOLD) differs[y * w + x] = 1;
      }
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let hit = false;
        for (let dy = -3; dy <= 3 && !hit; dy++) {
          for (let dx = -3; dx <= 3; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && ny >= 0 && nx < w && ny < h && differs[ny * w + nx]) { hit = true; break; }
          }
        }
        const i = ((y0 + y) * out.w + x0 + x) * 3;
        const src = hit ? fitted : N.data;
        const j = hit ? (y * w + x) * 3 : i;
        if (hit) replaced++;
        out.data[i] = src[j]; out.data[i + 1] = src[j + 1]; out.data[i + 2] = src[j + 2];
      }
    }
  }
  // 継ぎ目: 貼った範囲の上辺・下辺の外と内の行の差の平均・最大（全チャンネル）。基準は参照の範囲の隣り合う行の差
  const rowDiff = (y, x0, x1) => {
    let sum = 0, max = 0;
    for (let x = x0; x < x1; x++) {
      for (let c = 0; c < 3; c++) {
        const d = Math.abs(out.data[((y + 1) * out.w + x) * 3 + c] - out.data[(y * out.w + x) * 3 + c]);
        sum += d; max = Math.max(max, d);
      }
    }
    return { mean: sum / ((x1 - x0) * 3), max };
  };
  const stats = { replacedPixels: replaced, gain: fit.gain.map((v) => +v.toFixed(3)), bias: fit.bias.map((v) => +v.toFixed(2)), residual: +fit.residual.toFixed(3), seams: [], baseline: 0 };
  for (const r of rects) {
    const [x0, y0, x1, y1] = win(r);
    const top = rowDiff(y0 - 1, x0, x1);
    const bottom = rowDiff(y1 - 1, x0, x1);
    stats.seams.push({ top: { mean: +top.mean.toFixed(3), max: top.max }, bottom: { mean: +bottom.mean.toFixed(3), max: bottom.max } });
  }
  let sum = 0, n = 0;
  for (const r of refRects) {
    const [x0, y0, x1, y1] = win(r);
    for (let y = y0; y < y1 - 1; y++) { sum += rowDiff(y, x0, x1).mean; n++; }
  }
  stats.baseline = +(sum / n).toFixed(3);
  const bleed = Math.round(BLEED_MM * S);
  const trimmed = cropRaw(out, bleed, bleed, out.w - 2 * bleed, out.h - 2 * bleed);
  const small = await sharp(trimmed.data, { raw: { width: trimmed.w, height: trimmed.h, channels: 3 } })
    .resize(FACE_PX.w, FACE_PX.h, { fit: 'fill', kernel: 'lanczos3' }).ensureAlpha().raw().toBuffer();
  const rounded = await roundCorners(small, FACE_PX.w, FACE_PX.h, Math.round((CORNER_MM * FACE_PX.w) / 63));
  const png = await sharp(rounded, { raw: { width: FACE_PX.w, height: FACE_PX.h, channels: 4 } }).png({ compressionLevel: 9 }).toBuffer();
  return { png, stats };
}
