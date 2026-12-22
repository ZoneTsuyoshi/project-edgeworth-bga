// 生成したプロジェクトカードの面の数字・図が、印刷用の画像と同じかの照合（仕様書 015 §4）。data/ が要る（CI では動かさない）。
// コストの輪・名声の五角形・効果アイコン・3 アイコン・カード番号のタグは、面の該当の部分を印刷の大きさに戻して画素で比べる。
// 燃料庫の数は描き直しなので、描画に使った値（build/bga-cards/info.json）を 002 の fuelSlots と比べる。
import path from 'node:path';
import sharp from 'sharp';
import { CARD_MM, FACE_PX, PART_PLACEMENT, TAG, TYPE_COLOR, projectType } from './geometry.mjs';
import { loadPrintPage } from './part-fixes.mjs';

/**
 * 比べ方。grid = 格子の細かさ（1 mm あたりの画素。印刷の画像は約 11.35）、shift = 位置ずれの許容（格子の画素）、
 * win = 差の大きさを見る窓（格子の画素。数字 1 字より小さい）、blur = 比べる前のぼかし（σ）
 */
const COARSE = { grid: 12, shift: 4, win: 12, blur: 0.8 };
/** 番号の字は小さく、8 と 9 の違いは 1 画の一部なので、細かい格子と小さい窓で比べる */
const FINE = { grid: 24, shift: 5, win: 10, blur: 1.2 };

/** 番号の字を比べるときの拡大率の振れ幅 */
const SCALES = [0.97, 0.985, 1, 1.015, 1.03];

/**
 * 窓の平均の差（画素ごとの 3 チャンネルの最大の差）の上限。部品ごと。
 * 99 枚の実測（印刷と同じ部品の最大 / 違う部品の最小）: cost 33 / 101、fame 25 / 118、effect 51 / 109、timing 34 / 142、
 * kind 34 / -、active 34 / -、number 74 / 96（字が小さく濃さの比較なので大きめに出る）
 */
export const PART_THRESHOLDS = { cost: 60, fame: 60, effect: 75, timing: 70, kind: 60, active: 60, number: 85 };

export const CHECK_PARTS = Object.keys(PART_THRESHOLDS);

const BG = [40, 33, 31];
/** 印刷の効果アイコンを探す範囲（枠の線の内側） */
const PRINT_EFFECT = { window: [15.9, 75.1, 48.45, 84.9], cornerSum: 132.3 };
/** 印刷の効果アイコンが、生成が測った図の範囲からはみ出してよい大きさ（mm） */
const EXTENT_MM = 1.5;
const FACE_RS = FACE_PX.w / CARD_MM.w;

/** RGB の生データの (x0, y0, x1, y1)（画素。小数可）を w × h に縮めて、軽くぼかす */
async function resample(img, box, w, h, blur) {
  const [x0, y0, x1, y1] = box;
  const left = Math.floor(x0);
  const top = Math.floor(y0);
  const width = Math.ceil(x1) - left;
  const height = Math.ceil(y1) - top;
  const big = 4;
  const up = await sharp(img.data, { raw: { width: img.w, height: img.h, channels: 3 } })
    .extract({ left, top, width, height }).resize(width * big, height * big, { kernel: 'cubic' }).raw().toBuffer();
  const sub = {
    left: Math.round((x0 - left) * big), top: Math.round((y0 - top) * big),
    width: Math.round((x1 - x0) * big), height: Math.round((y1 - y0) * big),
  };
  return sharp(up, { raw: { width: width * big, height: height * big, channels: 3 } })
    .extract(sub).resize(w, h, { fit: 'fill', kernel: 'lanczos3' }).blur(blur).raw().toBuffer();
}

/**
 * 面の窓 a（w × h）と、印刷の窓 b（周りに shift ずつ広い）の差。ずらしの中で最も小さい「窓の平均の差の最大値」
 */
function score(a, b, w, h, { shift, win }, mask) {
  const bw = w + 2 * shift;
  const ww = Math.min(win, w);
  const wh = Math.min(win, h);
  const d = new Float64Array((w + 1) * (h + 1));
  let best = Infinity;
  for (let dy = 0; dy <= 2 * shift; dy++) {
    for (let dx = 0; dx <= 2 * shift; dx++) {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          let v = 0;
          if (!mask || mask(x, y)) {
            const i = (y * w + x) * 3;
            const j = ((y + dy) * bw + x + dx) * 3;
            v = Math.max(Math.abs(a[i] - b[j]), Math.abs(a[i + 1] - b[j + 1]), Math.abs(a[i + 2] - b[j + 2]));
          }
          // 積分画像
          d[(y + 1) * (w + 1) + x + 1] = v + d[y * (w + 1) + x + 1] + d[(y + 1) * (w + 1) + x] - d[y * (w + 1) + x];
        }
      }
      let max = 0;
      for (let y = 0; y + wh <= h && max < best; y++) {
        for (let x = 0; x + ww <= w; x++) {
          const s = (d[(y + wh) * (w + 1) + x + ww] - d[y * (w + 1) + x + ww] - d[(y + wh) * (w + 1) + x] + d[y * (w + 1) + x]) / (ww * wh);
          if (s > max) max = s;
        }
      }
      best = Math.min(best, max);
    }
  }
  return best;
}

/** 面の faceBox（面の mm）と、印刷の srcBox（仕上がりの mm）を同じ格子にして比べる */
async function compare(face, print, faceBox, srcBox, { mask, mode = COARSE, normalize } = {}) {
  const w = Math.round((srcBox[2] - srcBox[0]) * mode.grid);
  const h = Math.round((srcBox[3] - srcBox[1]) * mode.grid);
  const a = await resample(face, faceBox.map((v) => v * FACE_RS), w, h, mode.blur);
  const m = mode.shift / mode.grid;
  const wide = [srcBox[0] - m, srcBox[1] - m, srcBox[2] + m, srcBox[3] + m];
  const b = await resample(print.raw, wide.map((v) => v * print.rs), w + 2 * mode.shift, h + 2 * mode.shift, mode.blur);
  return score(normalize ? normalize(a) : a, normalize ? normalize(b) : b, w, h, mode, mask?.(w, h));
}

/** 仕上がりの mm の点 → 面の mm（部品ごとの移動と拡大） */
const toFace = ({ src, dst, scale }, [x, y]) => [dst[0] + (x - src[0]) * scale, dst[1] + (y - src[1]) * scale];
const faceBoxOf = (place, b) => [...toFace(place, [b[0], b[1]]), ...toFace(place, [b[2], b[3]])];

const circleMask = (w, h) => (x, y) => Math.hypot(x + 0.5 - w / 2, y + 0.5 - h / 2) < w / 2 - 0.2 * COARSE.grid;

/**
 * 窓の中の字・図の外接矩形（mm）。isInk の画素が 2 × 2 まとまっている場所だけを数える（枠の線の縁に出る 1 画素の筋を拾わない）。
 * keep(x, y) で、仕上がりの mm の範囲を除ける
 */
function boxOf(page, box, isInk, keep) {
  const c = page.crop(...box);
  const ink = new Uint8Array(c.w * c.h);
  for (let y = 0; y < c.h; y++) {
    for (let x = 0; x < c.w; x++) {
      const i = (y * c.w + x) * 3;
      if (isInk(c.data[i], c.data[i + 1], c.data[i + 2]) && (!keep || keep(box[0] + x / page.rs, box[1] + y / page.rs))) ink[y * c.w + x] = 1;
    }
  }
  let x0 = c.w, y0 = c.h, x1 = -1, y1 = -1;
  for (let y = 0; y + 1 < c.h; y++) {
    for (let x = 0; x + 1 < c.w; x++) {
      const i = y * c.w + x;
      if (ink[i] && ink[i + 1] && ink[i + c.w] && ink[i + c.w + 1]) {
        x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1);
      }
    }
  }
  if (x1 < 0) return null;
  return [box[0] + x0 / page.rs, box[1] + y0 / page.rs, box[0] + (x1 + 1) / page.rs, box[1] + (y1 + 1) / page.rs];
}

/** 効果アイコンの画素: 地の色でも枠の色でもない（枠の線の縁の中間色は、窓の取り方と 2 × 2 の条件で除く） */
const effectInk = (band) => (r, g, b) => Math.abs(r - BG[0]) + Math.abs(g - BG[1]) + Math.abs(b - BG[2]) > 60
  && Math.abs(r - band[0]) + Math.abs(g - band[1]) + Math.abs(b - band[2]) > 60;

/** タグの字の画素: 帯の色から大きく離れている */
const tagInk = (band) => (r, g, b) => Math.abs(r - band[0]) + Math.abs(g - band[1]) + Math.abs(b - band[2]) > 150;

/** 色の書き出しの違いを除くため、帯の色との差を 0〜255 の濃さにする（窓の濃い方の画素を 255 にする） */
const inkDensity = (band) => (buf) => {
  const d = new Float32Array(buf.length / 3);
  for (let i = 0; i < d.length; i++) d[i] = Math.abs(buf[i * 3] - band[0]) + Math.abs(buf[i * 3 + 1] - band[1]) + Math.abs(buf[i * 3 + 2] - band[2]);
  const top = [...d].sort((a, b) => a - b)[Math.floor(d.length * 0.85)] || 1;
  const out = Buffer.alloc(buf.length);
  for (let i = 0; i < d.length; i++) out.fill(Math.min(255, Math.round((d[i] / top) * 255)), i * 3, i * 3 + 3);
  return out;
};

/**
 * カード番号のタグ。面の字は、原本の字をタグの中央へ glyphScale 倍で置いたものなので、拡大率は決まっている。
 * 分からないのは原本の字の中心だけで、印刷の字の外接矩形の中心をそれとする（残るずれは score のずらしで吸収する）
 */
async function compareNumber(face, print, band) {
  const ink = boxOf(print, TAG.glyphBox, tagInk(band));
  if (!ink) return 255;
  const place = {
    src: [(ink[0] + ink[2]) / 2, (ink[1] + ink[3]) / 2], dst: [(TAG.x0 + TAG.x1) / 2, (TAG.y0 + TAG.y1) / 2], scale: TAG.glyphScale,
  };
  const faceBox = [TAG.x0 + 0.9, TAG.y0 + 1.0, TAG.x1 - 0.9, TAG.y1 - 1.0];
  // 縮小の丸めで大きさが 1 画素ほどずれるので、拡大率を少しずつ変えて最も合うもので比べる
  let best = Infinity;
  for (const kx of SCALES) {
    for (const ky of SCALES) {
      const src = faceBox.map((v, i) => place.src[i % 2] + (v - place.dst[i % 2]) / (place.scale * (i % 2 ? ky : kx)));
      best = Math.min(best, await compare(face, print, faceBox, src, { mode: FINE, normalize: inkDensity(band) }));
    }
  }
  return best;
}

/**
 * 効果アイコン。面の置き場所は、生成が測った原本の図の外接矩形（info.effectIconBox）と拡大率から決まるので、同じ範囲の印刷と比べる。
 * 印刷の図がその範囲より大きくはみ出すとき（図が足りないとき）も違いとする
 */
async function compareEffect(face, print, band, info) {
  const b = info?.effectIconBox;
  if (!b) return 255;
  const place = { src: [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], dst: PART_PLACEMENT.effect.dst, scale: info.effectIconScale };
  const found = boxOf(print, PRINT_EFFECT.window, effectInk(band), (x, y) => x + y < PRINT_EFFECT.cornerSum);
  if (!found || found[0] < b[0] - EXTENT_MM || found[1] < b[1] - EXTENT_MM || found[2] > b[2] + EXTENT_MM || found[3] > b[3] + EXTENT_MM) return 255;
  const [x0, y0, x1, y1] = PRINT_EFFECT.window;
  const src = [Math.max(x0, b[0] - 0.3), Math.max(y0, b[1] - 0.3), Math.min(x1, b[2] + 0.3), Math.min(y1, b[3] + 0.3)];
  return compare(face, print, faceBoxOf(place, src), src);
}

async function comparePart(part, face, print, band, info) {
  if (part === 'cost' || part === 'fame') {
    const p = PART_PLACEMENT[part];
    const b = [p.src[0] - p.r, p.src[1] - p.r, p.src[0] + p.r, p.src[1] + p.r];
    return compare(face, print, faceBoxOf(p, b), b, { mask: circleMask });
  }
  if (part === 'effect') return compareEffect(face, print, band, info);
  if (part === 'number') return compareNumber(face, print, band);
  const p = PART_PLACEMENT.capsule;
  const icon = p.icons[part];
  const b = [icon - p.iconHalf, p.src[1] - p.iconHalf, icon + p.iconHalf, p.src[1] + p.iconHalf];
  return compare(face, print, faceBoxOf(p, b), b);
}

/**
 * @param {object} o
 * @param {string} o.dir data/ の場所
 * @param {string} o.faceDir 面の PNG の場所
 * @param {string[]} o.keys プロジェクトカードのキー
 * @param {Record<string, {fuelSlots: number}>} o.spec 002 の値（キー → カード）
 * @param {Record<string, {fuel: number}>} o.infos info.json
 * @param {object} o.exceptions 差し替え表の printExceptions
 * @param {{gain: number, bias: number}[]} o.color fitPrintColor の結果
 * @returns {Promise<{failures: {key: string, part: string, score?: number, message: string}[], scores: {key: string, part: string, score: number}[]}>}
 */
export async function checkFaces({ dir, faceDir, keys, spec, infos, exceptions, color }) {
  const failures = [];
  const scores = [];
  const prints = new Map();
  const print = (key) => {
    if (!prints.has(key)) prints.set(key, loadPrintPage(dir, key, color));
    return prints.get(key);
  };
  for (const key of keys) {
    const { data, info } = await sharp(path.join(faceDir, `${key}.png`)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const face = { data, w: info.width, h: info.height, ch: 3 };
    const band = TYPE_COLOR[projectType(Number(key.slice(1)))];
    for (const part of CHECK_PARTS) {
      const ex = exceptions?.[key]?.[part];
      const s = await comparePart(part, face, await print(ex?.compareWith ?? key), band, infos[key]);
      scores.push({ key, part, score: s });
      if (s > PART_THRESHOLDS[part]) failures.push({ key, part, score: s, message: `${key} ${part}: 印刷と違います（差 ${s.toFixed(1)}）` });
    }
    const drawn = infos[key]?.fuel;
    if (drawn !== spec[key].fuelSlots) failures.push({ key, part: 'fuel', message: `${key} fuel: 面の燃料庫の数 ${drawn ?? '不明'} が 002 の ${spec[key].fuelSlots} と違います` });
  }
  return { failures, scores };
}
