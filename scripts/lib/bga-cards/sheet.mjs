// 確認用の一覧画像（仕様書 015 §9）。各カードを 300 px 幅で並べ、ID・image_name・アートの切る中心を添える。
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { BUILD_DIR } from './paths.mjs';
import { CARD_MM, SAT_MM } from './geometry.mjs';

const TILE_W = 300;
const LABEL_H = 46;
const GAP = 10;
const SHEET_BG = { r: 70, g: 72, b: 84 };

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

/**
 * @param {{key: string, line1: string, line2: string, rects?: number[][]}[]} items
 * @param {{cols: number, landscape?: boolean, file: string}} opt
 */
export async function writeSheet(items, { cols, landscape = false, file }) {
  const size = landscape ? SAT_MM : CARD_MM;
  const tileH = Math.round((TILE_W * size.h) / size.w);
  const rows = Math.ceil(items.length / cols);
  const cellH = tileH + LABEL_H + GAP;
  const W = cols * (TILE_W + GAP) + GAP;
  const H = rows * cellH + GAP;
  const layers = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const left = GAP + (i % cols) * (TILE_W + GAP);
    const top = GAP + Math.floor(i / cols) * cellH;
    const face = await sharp(await readFile(path.join(BUILD_DIR, `${it.key}.png`))).resize(TILE_W, tileH, { fit: 'fill', kernel: 'lanczos3' }).png().toBuffer();
    layers.push({ input: face, left, top });
    const rects = (it.rects ?? []).map((r) => {
      const k = TILE_W / size.w;
      return `<rect x="${(r[0] * k).toFixed(1)}" y="${(r[1] * k).toFixed(1)}" width="${((r[2] - r[0]) * k).toFixed(1)}" height="${((r[3] - r[1]) * k).toFixed(1)}" fill="none" stroke="#ff2bd6" stroke-width="1.5"/>`;
    }).join('');
    if (rects) layers.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${TILE_W}" height="${tileH}">${rects}</svg>`), left, top });
    const label = `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE_W}" height="${LABEL_H}">
<text x="2" y="17" font-family="Helvetica, Arial, sans-serif" font-size="15" font-weight="bold" fill="#fff">${esc(it.line1)}</text>
<text x="2" y="38" font-family="Helvetica, Arial, sans-serif" font-size="13" fill="#e6e6ee">${esc(it.line2)}</text></svg>`;
    layers.push({ input: Buffer.from(label), left, top: top + tileH + 2 });
  }
  await sharp({ create: { width: W, height: H, channels: 3, background: SHEET_BG } }).composite(layers).png().toFile(path.join(BUILD_DIR, file));
}
