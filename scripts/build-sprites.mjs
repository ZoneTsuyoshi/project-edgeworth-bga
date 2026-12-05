// data/ の原本から BGA 用の webp スプライトと配置情報を生成する（仕様書 012 第 7 節）。
// 使い方: npm run build:sprites [-- --out <dir>] [--manifest <path>] [--js <path>] [--quality <n>] [--flat-zoom] [--verify-determinism] [--faces] [--face-actions]
// --faces: プロジェクト・衛星・褒賞の面を data/cards/ の印刷版ではなく build/bga-cards/（npm run build:bga-cards の文字なしの面。仕様書 015）から読む。
// アクションカード（A001〜A005）は、作者の差し替えのファイル（action001_noicon.ai・action003_noicon.ai。作者の作業 24）が届くまで印刷版のまま。届いたら FACE_ACTIONS を true にするか、--face-actions を付ける。
// 原本の場所は PE_DATA_DIR か <repo>/data。
// 出力: src/img/pe_*.webp（背景 pe_background.webp は scripts/build-background.mjs。ここからも呼ぶ）、src/img/zoom/pe_zoom_*.webp、build/sprites/manifest.json、src/modules/js/cards/sprites.js（src/ 配下はコミットする。build/ だけ .gitignore 対象）。
// data/ は読み取りのみ。
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import {
  SHEETS, PIECES_STEM, DEFAULT_ZOOM_DIR,
  cardSource, cardPosition, sheetFile, sheetSize, pieceCells, piecesSize,
  PROJECT_KEYS, MISC_KEYS, REWARD_KEYS, ROCKET_KEYS, TILE_KEYS,
} from './lib/sprite-layout.mjs';
import { checkSprites } from './check-sprites.mjs';
import { BACKGROUND_FILE, buildBackground } from './build-background.mjs';
import { BUILD_DIR as FACES_DIR, dataDir } from './lib/bga-cards/paths.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = dataDir();
const DEFAULT_QUALITY = 80;
/** --faces のとき、アクションカード（A001〜A005）も文字なしの面から作るか（作者の作業 24 のファイルが届いたら true にする。015 §2.4） */
const FACE_ACTIONS = false;

function parseArgs(argv) {
  const opts = {
    out: path.join(ROOT, 'src/img'),
    manifest: path.join(ROOT, 'build/sprites/manifest.json'),
    js: path.join(ROOT, 'src/modules/js/cards/sprites.js'),
    quality: DEFAULT_QUALITY,
    zoomDir: DEFAULT_ZOOM_DIR,
    verifyDeterminism: false,
    faces: false,
    faceActions: FACE_ACTIONS,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') opts.out = path.resolve(argv[++i]);
    else if (a === '--manifest') opts.manifest = path.resolve(argv[++i]);
    else if (a === '--js') opts.js = path.resolve(argv[++i]);
    else if (a === '--quality') opts.quality = Number(argv[++i]);
    else if (a === '--flat-zoom') opts.zoomDir = '';
    else if (a === '--verify-determinism') opts.verifyDeterminism = true;
    else if (a === '--faces') opts.faces = true;
    else if (a === '--face-actions') opts.faceActions = true;
    else throw new Error(`不明なオプション: ${a}`);
  }
  if (!Number.isInteger(opts.quality) || opts.quality < 1 || opts.quality > 100) {
    throw new Error('--quality は 1〜100 の整数で指定してください');
  }
  return opts;
}

// ---- 入力の検査（012 §7.5） ----

/** 文字なしの面（build/bga-cards/）に切り替えるキー: プロジェクト・衛星・褒賞（015）と、faceActions のときアクション。ミッション・裏面は今までどおり原本 */
const isFaceKey = (key, faceActions) => /^(P\d{3}|R\d{3}[BGRY]?|T\d{3})$/.test(key) || (faceActions && /^A\d{3}$/.test(key));

/** キーの種類ごとの寸法の許容範囲（原本の実測。012 §1）。--faces の面は 1000 x 1397（衛星は 1397 x 1000） */
function expectedRange(key, useFace) {
  if (useFace) return ROCKET_KEYS.includes(key) ? { w: [1397, 1397], h: [1000, 1000] } : { w: [1000, 1000], h: [1397, 1397] };
  if (TILE_KEYS.includes(key)) return { w: [435, 436], h: [502, 503] };
  if (ROCKET_KEYS.includes(key)) return { w: [998, 999], h: [715, 715] };
  return { w: [715, 716], h: [998, 999] };
}

async function readInputs(keys, faces, faceActions) {
  const inputs = new Map();
  for (const key of keys) {
    const useFace = faces && isFaceKey(key, faceActions);
    const file = useFace ? path.join(FACES_DIR, `${key}.png`) : path.join(DATA, cardSource(key));
    let meta;
    try {
      meta = await sharp(file).metadata();
    } catch {
      throw new Error(useFace
        ? `文字なしの面がありません: ${path.relative(ROOT, file)}（${key}）。先に npm run build:bga-cards を実行してください`
        : `原本がありません、または読めません: data/${cardSource(key)}（${key}）`);
    }
    if (meta.channels !== 4 || !meta.hasAlpha) throw new Error(`${path.relative(ROOT, file)} が RGBA ではありません`);
    const r = expectedRange(key, useFace);
    if (meta.width < r.w[0] || meta.width > r.w[1] || meta.height < r.h[0] || meta.height > r.h[1]) {
      throw new Error(`${path.relative(ROOT, file)} の寸法が範囲外です: ${meta.width}x${meta.height}（想定 ${r.w.join('〜')} x ${r.h.join('〜')}）`);
    }
    inputs.set(key, file);
  }
  return inputs;
}

async function readPieceInputs(cells) {
  for (const c of cells) {
    const file = path.join(DATA, c.src);
    let meta;
    try {
      meta = await sharp(file).metadata();
    } catch {
      throw new Error(`原本がありません、または読めません: data/${c.src}（${c.name}）`);
    }
    if (!meta.hasAlpha) throw new Error(`${c.src} が RGBA ではありません`);
    if (!c.resize && (meta.width > c.w || meta.height > c.h)) {
      throw new Error(`${c.name} の原本 ${meta.width}x${meta.height} がセル ${c.w}x${c.h} に収まりません`);
    }
  }
}

// ---- 生成 ----

const canvas = (w, h) => ({ create: { width: w, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } });
const rawOf = (data, info) => ({ input: data, raw: { width: info.width, height: info.height, channels: 4 } });

async function renderCell(sheet, key, file) {
  const { w, h } = sheet.cell;
  if (sheet.mode === 'fill') {
    return sharp(file).resize(w, h, { fit: 'fill', kernel: 'lanczos3' }).raw().toBuffer({ resolveWithObject: true });
  }
  // paste: 実寸のまま中央寄せ（寸法が 1 px ずれる原本があるため切り出しはしない）
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = await sharp(canvas(w, h))
    .composite([{ ...rawOf(data, info), left: Math.floor((w - info.width) / 2), top: Math.floor((h - info.height) / 2) }])
    .raw().toBuffer({ resolveWithObject: true });
  return out;
}

function webpOptions(lossless, quality) {
  return lossless ? { lossless: true, effort: 6 } : { quality, effort: 6, alphaQuality: 100, smartSubsample: true };
}

async function buildSheet(sheet, inputs, outDir, zoomDir, quality) {
  const size = sheetSize(sheet);
  // セルの縮小は互いに独立なので並行して行う（sharp は libuv のスレッドで処理する）。結果は配列の順＝セルの順
  const composites = await Promise.all(sheet.keys.map(async (key, i) => {
    const { data, info } = await renderCell(sheet, key, inputs.get(key));
    return { ...rawOf(data, info), left: (i % sheet.cols) * sheet.cell.w, top: Math.floor(i / sheet.cols) * sheet.cell.h };
  }));
  const dest = path.join(outDir, sheetFile(sheet, zoomDir));
  await mkdir(path.dirname(dest), { recursive: true });
  await sharp(canvas(size.w, size.h)).composite(composites).webp(webpOptions(sheet.lossless, quality)).toFile(dest);
  return {
    file: sheetFile(sheet, zoomDir), tier: sheet.tier, w: size.w, h: size.h, cols: sheet.cols, rows: sheet.rows,
    cell: { ...sheet.cell }, lossless: Boolean(sheet.lossless), count: sheet.keys.length,
  };
}

async function buildPieces(outDir) {
  const cells = pieceCells();
  const size = piecesSize();
  const composites = [];
  const items = {};
  for (const c of cells) {
    let img = sharp(path.join(DATA, c.src)).ensureAlpha();
    if (c.resize) img = img.resize(c.w, c.h, { fit: 'inside', kernel: 'lanczos3' });
    const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
    const left = c.x + Math.floor((c.w - info.width) / 2);
    const top = c.y + Math.floor((c.h - info.height) / 2);
    composites.push({ ...rawOf(data, info), left, top });
    items[c.name] = { cell: { x: c.x, y: c.y, w: c.w, h: c.h }, image: { x: left, y: top, w: info.width, h: info.height } };
  }
  const file = `${PIECES_STEM}.webp`;
  await mkdir(outDir, { recursive: true });
  await sharp(canvas(size.w, size.h)).composite(composites).webp({ lossless: true, effort: 6 }).toFile(path.join(outDir, file));
  return { sheet: { file, w: size.w, h: size.h }, items };
}

export async function buildAll({ out, manifest, js, quality, zoomDir, faces = false, faceActions = FACE_ACTIONS }) {
  const keys = [...PROJECT_KEYS, ...MISC_KEYS, ...REWARD_KEYS, ...ROCKET_KEYS, ...TILE_KEYS];
  const inputs = await readInputs(keys, faces, faceActions);
  await readPieceInputs(pieceCells());

  const sheets = {};
  for (const sheet of SHEETS) sheets[sheet.stem] = await buildSheet(sheet, inputs, out, zoomDir, quality);

  const cards = {};
  for (const key of keys) {
    if (TILE_KEYS.includes(key)) continue;
    cards[key] = { base: cardPosition(key, 'base'), zoom: cardPosition(key, 'zoom') };
  }
  const tiles = Object.fromEntries(TILE_KEYS.map((k) => [k, cardPosition(k, 'base')]));
  const pieces = await buildPieces(out);
  // 背景も同じ出力先に作る（check-sprites が正規の生成物として検査し、--verify-determinism の一時ディレクトリにも出るようにする）
  await buildBackground(path.join(out, BACKGROUND_FILE));

  const doc = {
    version: 1,
    zoomDir,
    options: { quality },
    sheets,
    cards,
    tiles,
    pieces,
  };
  await mkdir(path.dirname(manifest), { recursive: true });
  await writeFile(manifest, `${JSON.stringify(doc, null, 2)}\n`);
  if (js) {
    await mkdir(path.dirname(js), { recursive: true });
    await writeFile(js, [
      '// 自動生成: scripts/build-sprites.mjs（npm run build:sprites）。編集しない。原本を変えたら手元で生成してコミットする。',
      '// 位置の読み方: カード = SPRITES.cards[key].base / .zoom の { sheet, col, row } と SPRITES.sheets[sheet] の cols・rows・cell・file。',
      `export const SPRITES = ${JSON.stringify(doc, null, 2)};`,
      '',
    ].join('\n'));
  }
  return doc;
}

async function hashTree(dir) {
  const result = new Map();
  async function walk(d) {
    for (const e of (await readdir(d, { withFileTypes: true })).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) await walk(p);
      else result.set(path.relative(dir, p), createHash('sha256').update(await readFile(p)).digest('hex'));
    }
  }
  await walk(dir);
  return result;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const t0 = Date.now();
  await buildAll(opts);
  console.log(`build-sprites: 生成完了（${((Date.now() - t0) / 1000).toFixed(1)} 秒）→ ${path.relative(ROOT, opts.out)}`);
  if (!(await checkSprites({ out: opts.out, manifest: opts.manifest, js: opts.js }))) process.exit(1);

  if (opts.verifyDeterminism) {
    const tmp = await mkdtemp(path.join(tmpdir(), 'pe-sprites-'));
    try {
      await buildAll({ ...opts, out: tmp, manifest: path.join(tmp, 'manifest.json'), js: path.join(tmp, 'sprites.js') });
      const a = await hashTree(opts.out);
      const b = new Map([...(await hashTree(tmp))].filter(([k]) => k !== 'manifest.json' && k !== 'sprites.js'));
      const bad = [...b].filter(([k, h]) => a.get(k) !== h).map(([k]) => k);
      if (bad.length) {
        console.error(`build-sprites: 決定性の検査に失敗（2 回の出力が一致しません）: ${bad.join(', ')}`);
        process.exit(1);
      }
      console.log(`build-sprites: 決定性 OK（${b.size} ファイルが 2 回の生成で一致）`);
    } finally {
      await rm(tmp, { recursive: true, force: true });
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(`build-sprites: ${e.message}`);
    process.exit(1);
  });
}
