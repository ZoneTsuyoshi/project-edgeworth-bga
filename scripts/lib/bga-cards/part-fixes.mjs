// 部品の差し替え（scripts/data/bga-card-part-fixes.json）と、印刷用の画像の読み込み（仕様書 015 §4）。
// 印刷用の画像は書き出しの色が .ai の描画と少し違うので、チャンネルごとのゲインと下駄で描画の色に合わせてから切り出す・比べる。
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { CARD_MM, PART_PLACEMENT } from './geometry.mjs';
import { Page } from './image-ops.mjs';
import { renderAi, loadRaw } from './gs.mjs';
import { PART_FIXES_FILE } from './paths.mjs';

export const PART_NAMES = ['cost', 'fame', 'effect', 'timing', 'number'];

/** 印刷の色と描画の色を対応づけるカード（差し替えの無いもの） */
const COLOR_REF_KEY = 'P001';

export async function readPartFixes() {
  return JSON.parse(await readFile(PART_FIXES_FILE, 'utf8'));
}

/** data/cards/projects/ の印刷用の画像のパス（"P037 @4x.png" だけ名前に空白がある） */
export async function printFile(dir, key) {
  const d = path.join(dir, 'cards/projects');
  const name = (await readdir(d)).find((f) => f.replace(' ', '') === `${key}@4x.png`);
  if (!name) throw new Error(`印刷用の画像がありません: data/cards/projects/${key}@4x.png`);
  return path.join(d, name);
}

/** 印刷用の画像（仕上がりの範囲だけ。塗り足し無し）を、仕上がりの mm で切り出せる Page にする。color を渡すと色を合わせる */
export async function loadPrintPage(dir, key, color) {
  const raw = await loadRaw(await printFile(dir, key));
  if (color) {
    const lut = color.map(({ gain, bias }) => Uint8Array.from({ length: 256 }, (_, v) => Math.min(255, Math.max(0, Math.round(gain * v + bias)))));
    for (let i = 0; i < raw.data.length; i++) raw.data[i] = lut[i % 3][raw.data[i]];
  }
  return new Page(raw, (raw.w / CARD_MM.w) * 25.4, 0);
}

/**
 * 印刷の色 → 描画の色の変換（チャンネルごとの最小二乗。位置ずれで縁に出る外れ値は除いて求め直す）。
 * 同じカードのコストの輪と名声の五角形（どちらも内容が同じ）の画素を対応づける
 */
export async function fitPrintColor(dir, sources) {
  const ai = new Page(await loadRaw(await renderAi(path.join(dir, 'ai', sources.project[COLOR_REF_KEY].ai), { dpi: 600 })), 600);
  const print = await loadPrintPage(dir, COLOR_REF_KEY);
  const pairs = [];
  for (const part of ['cost', 'fame']) {
    const { src: [cx, cy], r } = PART_PLACEMENT[part];
    const y = print.crop(cx - r, cy - r, cx + r, cy + r);
    const c = ai.crop(cx - r, cy - r, cx + r, cy + r);
    const x = await sharp(c.data, { raw: { width: c.w, height: c.h, channels: 3 } }).resize(y.w, y.h, { fit: 'fill' }).raw().toBuffer();
    for (let i = 0; i < y.data.length; i += 3) pairs.push([y.data.subarray(i, i + 3), x.subarray(i, i + 3)]);
  }
  return [0, 1, 2].map((c) => {
    let gain = 1;
    let bias = 0;
    for (const limit of [Infinity, 30, 12]) {
      let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
      for (const [p, a] of pairs) {
        const x = p[c];
        const y = a[c];
        if (limit !== Infinity && Math.abs(gain * x + bias - y) > limit) continue;
        n++; sx += x; sy += y; sxx += x * x; sxy += x * y;
      }
      gain = (n * sxy - sx * sy) / (n * sxx - sx * sx);
      bias = (sy - gain * sx) / n;
    }
    return { gain, bias };
  });
}
