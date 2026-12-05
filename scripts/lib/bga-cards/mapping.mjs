// .ai のファイルとカードのキーの対応を、描画と印刷版の画像の見た目の差で決めて検査する（推測で決めない。仕様書 015 §4）。
import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { renderAi, loadRaw, BLEED_MM } from './gs.mjs';
import { pool } from './pool.mjs';
import { SOURCES_FILE } from './paths.mjs';
import { projectType } from './geometry.mjs';

const MAP_DPI = 300;
/** 2 番目の差が最小の差の何倍以上なら「はっきり」とみなすか */
export const AMBIGUITY_RATIO = 1.5;

export const PROJECT_KEYS = Array.from({ length: 99 }, (_, i) => `P${String(i + 1).padStart(3, '0')}`);
export const REWARD_KEYS = Array.from({ length: 24 }, (_, i) => `T${String(i + 1).padStart(3, '0')}`);
export const ACTION_KEYS = ['A001', 'A002', 'A003', 'A004', 'A005'];
export const ROCKET_KEYS = [
  ...[1, 2, 3, 4, 5].flatMap((s) => ['B', 'G', 'R', 'Y'].map((c) => `R${String(s).padStart(3, '0')}${c}`)),
  ...Array.from({ length: 20 }, (_, i) => `R${String(i + 6).padStart(3, '0')}`),
];

/**
 * 2 つの同寸の画素列（RGB）の差。描画（RGB）と印刷版（印刷用の色）は色の出方が違うので、
 * チャンネルごとに「ゲインと下駄」を最小二乗で合わせてから平均絶対差を取る（色の差ではなく形・絵の差を測る）。
 * マスクが 0 の画素は無視する（角の透過）。
 */
export function meanAbsDiff(a, b, mask, focus) {
  let total = 0;
  let count = 0;
  for (let c = 0; c < 3; c++) {
    let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (let i = c, p = 0; i < a.length; i += 3, p++) {
      if (mask && !mask[p]) continue;
      const x = a[i], y = b[i];
      n++; sx += x; sy += y; sxx += x * x; sxy += x * y;
    }
    if (!n) return Infinity;
    const den = n * sxx - sx * sx;
    const gain = den > 1e-9 ? (n * sxy - sx * sy) / den : 1;
    const bias = (sy - gain * sx) / n;
    for (let i = c, p = 0; i < a.length; i += 3, p++) {
      if (mask && !mask[p]) continue;
      if (focus && !focus[p]) continue;
      total += Math.abs(gain * a[i] + bias - b[i]);
      count++;
    }
  }
  return count ? total / count : Infinity;
}

/** 2 つの印刷版が最も違う画素（差の上位 5 %）の窓。似た 2 枚の見分けに使う */
export function focusMask(pa, pb) {
  const n = pa.mask.length;
  const d = new Float32Array(n);
  for (let p = 0; p < n; p++) d[p] = Math.abs(pa.rgb[p * 3] - pb.rgb[p * 3]) + Math.abs(pa.rgb[p * 3 + 1] - pb.rgb[p * 3 + 1]) + Math.abs(pa.rgb[p * 3 + 2] - pb.rgb[p * 3 + 2]);
  const sorted = Float32Array.from(d).sort();
  const thr = sorted[Math.floor(n * 0.95)];
  const out = new Uint8Array(n);
  for (let p = 0; p < n; p++) out[p] = d[p] >= thr && d[p] > 0 && pa.mask[p] && pb.mask[p] ? 1 : 0;
  return out;
}

/**
 * 差の表（行 = ファイル、列 = キー）から対応を決める。
 * 各ファイルの最小の差のキーを選び、(1) 2 番目との差が小さい（曖昧）、(2) 同じキーに複数のファイルが当たる（重複）、
 * (3) キーが余る / 足りない を、エラーとして返す。
 * @param {string[]} files @param {string[]} keys @param {number[][]} diff diff[i][j] = files[i] と keys[j] の差
 * @returns {{map: Map<string,string>, errors: string[], margins: Map<string, number>}}
 */
export function assignByDiff(files, keys, diff, ratio = AMBIGUITY_RATIO, refine = null) {
  const map = new Map();
  const margins = new Map();
  const errors = [];
  files.forEach((f, i) => {
    const order = keys.map((_, j) => j).sort((a, b) => diff[i][a] - diff[i][b]);
    const best = order[0];
    const second = order[1];
    map.set(f, keys[best]);
    let margin = second === undefined ? Infinity : diff[i][second] / Math.max(diff[i][best], 1e-9);
    // 全体の差で決めきれない似た 2 枚は、2 枚の印刷版が最も違う画素だけで見直す
    if (margin < ratio && refine) margin = refine(i, best, second);
    margins.set(f, margin);
    if (margin < ratio) {
      errors.push(`曖昧: ${f} は ${keys[best]}（差 ${diff[i][best].toFixed(2)}）と ${keys[second]}（差 ${diff[i][second].toFixed(2)}）が近い（見直しの余裕 ${margin.toFixed(2)} 倍）`);
    }
  });
  const used = new Map();
  for (const [f, k] of map) used.set(k, [...(used.get(k) ?? []), f]);
  for (const [k, fs] of used) if (fs.length > 1) errors.push(`重複: ${k} に ${fs.join('・')} が当たっています`);
  for (const k of keys) if (!used.has(k)) errors.push(`不足: ${k} に当たる .ai がありません`);
  return { map, errors, margins };
}

// ---- 描画・印刷版の画像の読み込み ----

/** 印刷版の画像を、仕上がりの 1 / 4 程度の小さな RGB と有効画素のマスクにする（w × h は呼び出し側が決める） */
async function loadPrinted(file, w, h, region) {
  let img = sharp(file).ensureAlpha().resize(w, h, { fit: 'fill', kernel: 'lanczos3' });
  if (region) img = img.extract(regionBox(w, h, region));
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  const n = info.width * info.height;
  const rgb = Buffer.alloc(n * 3);
  const mask = new Uint8Array(n);
  for (let p = 0; p < n; p++) {
    rgb[p * 3] = data[p * 4]; rgb[p * 3 + 1] = data[p * 4 + 1]; rgb[p * 3 + 2] = data[p * 4 + 2];
    mask[p] = data[p * 4 + 3] === 255 ? 1 : 0;
  }
  return { rgb, mask };
}

/** 比べる範囲（カードに対する割合 [x0, y0, x1, y1]）を画素の窓にする */
function regionBox(w, h, r) {
  return { left: Math.round(r[0] * w), top: Math.round(r[1] * h), width: Math.round((r[2] - r[0]) * w), height: Math.round((r[3] - r[1]) * h) };
}

/** 低解像度の描画を、塗り足しを除いて回転し、w × h にそろえた RGB にする（回転は時計回りの度数） */
async function loadLowRes(aiPath, w, h, rotate, region) {
  const raw = await loadRaw(await renderAi(aiPath, { dpi: MAP_DPI }));
  const bleed = Math.round((BLEED_MM * MAP_DPI) / 25.4);
  const cropped = await sharp(raw.data, { raw: { width: raw.w, height: raw.h, channels: 3 } })
    .extract({ left: bleed, top: bleed, width: raw.w - 2 * bleed, height: raw.h - 2 * bleed }).raw().toBuffer({ resolveWithObject: true });
  let img = sharp(cropped.data, { raw: { width: cropped.info.width, height: cropped.info.height, channels: 3 } });
  if (rotate) img = img.rotate(rotate);
  img = img.resize(w, h, { fit: 'fill', kernel: 'lanczos3' });
  if (region) img = img.extract(regionBox(w, h, region));
  return img.raw().toBuffer();
}

/** データの場所 */
export const FAMILIES = {
  project: {
    keys: PROJECT_KEYS,
    list: async (dir) => (await readdir(path.join(dir, 'ai/project'))).filter((f) => /^(crew|device|software)\d{3}000\.ai$/.test(f)).map((f) => `project/${f}`),
    printed: (dir, key) => path.join(dir, 'cards/projects', `${key === 'P037' ? 'P037 ' : key}@4x.png`),
    size: [248, 346],
    // 絵と名前の帯（上から 39 mm まで）。カードごとに違うのは絵と名前で、下の欄の様式は共通
    region: [0.04, 0.03, 0.96, 0.44],
    ratio: 1.25,
    rotations: [0],
  },
  reward: {
    keys: REWARD_KEYS,
    list: async (dir) => (await readdir(path.join(dir, 'ai/reward'))).filter((f) => /^reward\d{3}000\.ai$/.test(f)).map((f) => `reward/${f}`),
    printed: (dir, key) => path.join(dir, 'cards/rewards', `${key}@4x.png`),
    size: [248, 346],
    // 名前・比較の説明と、1st〜4th の点の欄。カードごとに違うのは文字と数字だけ
    region: [0.05, 0.4, 0.95, 0.97],
    ratio: 1.15,
    rotations: [0],
  },
  action: {
    keys: ACTION_KEYS,
    list: async (dir) => (await readdir(path.join(dir, 'ai/action'))).filter((f) => /^action\d{3}\.ai$/.test(f)).map((f) => `action/${f}`),
    printed: (dir, key) => path.join(dir, 'cards/actions', `${key}@4x.png`),
    size: [248, 346],
    ratio: 1.25,
    rotations: [0],
  },
  rocket: {
    keys: ROCKET_KEYS,
    list: async (dir) => (await readdir(path.join(dir, 'ai/rocket'))).filter((f) => /^(moon|blue|green|red|yellow)\d{3}000\.ai$/.test(f)).map((f) => `rocket/${f}`),
    printed: (dir, key) => path.join(dir, 'cards/rockets', `${key}@4x.png`),
    size: [174, 124],
    ratio: 1.15,
    rotations: [90, 270],
  },
};

/**
 * 1 つの系統（project / reward / rocket）の対応を作る。
 * @returns {Promise<{entries: Record<string, {ai: string, rotate?: number}>, errors: string[], report: string[]}>}
 */
export async function buildFamilyMap(family, dir) {
  const fam = FAMILIES[family];
  const files = (await fam.list(dir)).sort();
  const errors = [];
  if (files.length !== fam.keys.length) errors.push(`${family}: .ai が ${files.length} 個（キーは ${fam.keys.length} 個）`);
  const [w, h] = fam.size;
  const printed = await pool(fam.keys, (k) => loadPrinted(fam.printed(dir, k), w, h, fam.region));
  // ファイルごとに、回転の候補 × キーの差を測り、最小の回転を選ぶ
  const rows = await pool(files, async (f) => {
    let best = null;
    for (const rot of fam.rotations) {
      const low = await loadLowRes(path.join(dir, 'ai', f), w, h, rot, fam.region);
      const diffs = printed.map((p) => meanAbsDiff(low, p.rgb, p.mask));
      const m = Math.min(...diffs);
      if (!best || m < best.min) best = { rot, diffs, min: m, low };
    }
    return best;
  });
  const { map, errors: e2, margins } = assignByDiff(files, fam.keys, rows.map((r) => r.diffs), fam.ratio, (i, b, sc) => {
    const f = focusMask(printed[b], printed[sc]);
    return meanAbsDiff(rows[i].low, printed[sc].rgb, printed[sc].mask, f) / Math.max(meanAbsDiff(rows[i].low, printed[b].rgb, printed[b].mask, f), 1e-9);
  });
  errors.push(...e2);
  const entries = {};
  const report = [];
  files.forEach((f, i) => {
    const key = map.get(f);
    const entry = { ai: f };
    if (family === 'rocket') entry.rotate = rows[i].rot;
    entries[key] = entry;
    report.push(`${key} <- ${f}${entry.rotate ? ` (rotate ${entry.rotate})` : ''}  差 ${rows[i].min.toFixed(2)}  余裕 ${margins.get(f).toFixed(1)} 倍`);
  });
  if (family === 'project') {
    for (const [key, e] of Object.entries(entries)) {
      const want = projectType(Number(key.slice(1))).toLowerCase();
      if (!e.ai.startsWith(`project/${want}`)) errors.push(`種別が合いません: ${key} は ${want} のはずが ${e.ai}`);
    }
  }
  return { entries: sortKeys(entries, fam.keys), errors, report };
}

function sortKeys(obj, order) {
  return Object.fromEntries(order.filter((k) => k in obj).map((k) => [k, obj[k]]));
}

export async function readSourcesMap() {
  const doc = JSON.parse(await readFile(SOURCES_FILE, 'utf8'));
  return doc;
}

export async function writeSourcesMap(doc) {
  await writeFile(SOURCES_FILE, `${JSON.stringify(doc, null, 2)}\n`);
}

/** 3 系統すべてを作って検査する（--map）。エラーがあれば書かない */
export async function buildAllMaps(dir, previous = null) {
  const doc = {
    comment: 'カードのキーと .ai の対応。npm run build:bga-cards -- --map が、描画と data/cards/ の印刷版の見た目の差が最小のものを選んで作る（曖昧・重複・不足はエラー）。rotate は衛星の原本のページを仕上がりの向きにする時計回りの度数。決定はリポジトリ側に持つ。',
    version: 1,
  };
  const errors = [];
  const report = [];
  for (const fam of Object.keys(FAMILIES)) {
    const r = await buildFamilyMap(fam, dir);
    doc[fam] = r.entries;
    // 差し替え（override）は作者の依頼で手で書く項目。作り直しても引き継ぐ
    for (const [k, e] of Object.entries(previous?.[fam] ?? {})) if (e.override && doc[fam][k]) doc[fam][k] = { ...doc[fam][k], override: e.override };
    errors.push(...r.errors);
    report.push(`# ${fam}`, ...r.report);
  }
  return { doc, errors, report };
}

/**
 * 差し替えのファイル（文中のアイコンを消した .ai など）が、書いてあるキーの印刷版と一番近いことを確かめる。ファイルが無ければ null（警告は呼び出し側）。
 * @returns {Promise<string[] | null>} エラーの一覧
 */
export async function checkOverride(family, dir, key, rel) {
  const fam = FAMILIES[family];
  try {
    await stat(path.join(dir, 'ai', rel));
  } catch {
    return null;
  }
  const [w, h] = fam.size;
  const printed = await Promise.all(fam.keys.map((k) => loadPrinted(fam.printed(dir, k), w, h, fam.region)));
  const low = await loadLowRes(path.join(dir, 'ai', rel), w, h, 0, fam.region);
  const diffs = printed.map((p) => meanAbsDiff(low, p.rgb, p.mask));
  const { map, margins } = assignByDiff([rel], fam.keys, [diffs], fam.ratio, (i, b, sc) => {
    const f = focusMask(printed[b], printed[sc]);
    return meanAbsDiff(low, printed[sc].rgb, printed[sc].mask, f) / Math.max(meanAbsDiff(low, printed[b].rgb, printed[b].mask, f), 1e-9);
  });
  const got = map.get(rel);
  const errors = [];
  if (got !== key) errors.push(`差し替えのファイル ${rel} は ${key} ではなく ${got} に一番近いです`);
  else if (margins.get(rel) < fam.ratio) errors.push(`差し替えのファイル ${rel} は ${key} と他のキーの差が近く、曖昧です`);
  return errors;
}
