// BGA 用のカード面（文字なしの画像）を、作者の原本（data/ai/ の .ai）から生成する（仕様書 015 §2〜§4）。
// 使い方:
//   npm run build:bga-cards                       全 168 面を build/bga-cards/<キー>.png に書き、card-regions.js を更新する
//   npm run build:bga-cards -- --only P003,R001B  絞り込み（card-regions.js・測定値は更新しない）
//   npm run build:bga-cards -- --map              .ai とカードのキーの対応を、描画と印刷版の見た目の差で作って検査し、scripts/data/bga-card-sources.json に書く
//   npm run build:bga-cards -- --sheet [--regions] 確認用の一覧画像（build/bga-cards/sheet-*.png）
//   npm run check:bga-cards                       生成済みのプロジェクトの面の数字・図を印刷版と照合する（= --check-data。data/ が要る。--only 可）。生成の最後にも動く
//   npm run build:bga-cards -- --check            card-regions.js が道具の定数と一致するかの検査（data/ 無しでも動く。lint に含む）
//   共通: --data <dir>（原本の場所。既定は PE_DATA_DIR か <repo>/data）、--no-verify（対応表の再検査を省く）
// 手を加えるのは描画・切り出し・拡大縮小・移動・回転・枠の描き直し・文字のレイヤーを消すことだけ（仕様書 015 §1）。data/ は読み取りのみ。
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readCardSpec } from './lib/card-spec.mjs';
import { checkFaces } from './lib/bga-cards/check-parts.mjs';
import { fitPrintColor, loadPrintPage, readPartFixes } from './lib/bga-cards/part-fixes.mjs';
import { artImageName, readArtRows, readProjectCsv } from './lib/bga-cards/csv.mjs';
import { ACTION_REGIONS_MM, ACTION_ERASE_MM, REWARD_ERASE_MM, REWARD_REF_MM, projectType, cropCenter } from './lib/bga-cards/geometry.mjs';
import { renderAi, loadRaw } from './lib/bga-cards/gs.mjs';
import { Page } from './lib/bga-cards/image-ops.mjs';
import { ACTION_KEYS, PROJECT_KEYS, REWARD_KEYS, ROCKET_KEYS, buildAllMaps, checkOverride } from './lib/bga-cards/mapping.mjs';
import { pasteFace, pasteFaceFromBase, inkBbox } from './lib/bga-cards/paste-faces.mjs';
import { BUILD_DIR, CROP_FILE, EXTENTS_FILE, REGIONS_JS, SOURCES_FILE, SPEC_FILE, dataDir } from './lib/bga-cards/paths.mjs';
import { pool } from './lib/bga-cards/pool.mjs';
import { DIGIT_SOURCES, FLAME_SOURCE_KEY, PRINT_BG, buildProject, extractDigit, extractFlame } from './lib/bga-cards/project.mjs';
import { buildRegions, regionRectsMm, renderRegionsJs } from './lib/bga-cards/regions.mjs';
import { buildSatellite, loadTrimmed } from './lib/bga-cards/satellite.mjs';
import { writeSheet } from './lib/bga-cards/sheet.mjs';
import { PART_PLACEMENT, TAG, TYPE_BG, TYPE_LOW_BG } from './lib/bga-cards/geometry.mjs';

const ALL_KEYS = [...PROJECT_KEYS, ...ROCKET_KEYS, ...REWARD_KEYS, ...ACTION_KEYS];

function parseArgs(argv) {
  const o = { only: null, map: false, sheet: false, regions: false, check: false, checkData: false, verify: true, data: undefined };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--only') o.only = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--map') o.map = true;
    else if (a === '--sheet') o.sheet = true;
    else if (a === '--regions') o.regions = true;
    else if (a === '--check') o.check = true;
    else if (a === '--check-data') o.checkData = true;
    else if (a === '--no-verify') o.verify = false;
    else if (a === '--data') o.data = argv[++i];
    else throw new Error(`不明なオプション: ${a}`);
  }
  if (o.only) for (const k of o.only) if (!ALL_KEYS.includes(k)) throw new Error(`--only のキーが未知です: ${k}`);
  return o;
}

const readJson = async (file) => JSON.parse(await readFile(file, 'utf8'));
const stringify = (v) => `${JSON.stringify(v, null, 2)}\n`;

async function readExtents() {
  try {
    return await readJson(EXTENTS_FILE);
  } catch {
    return { reward: {}, action: {} };
  }
}

// ---- --check ----

async function check() {
  const want = renderRegionsJs(buildRegions(await readExtents()));
  let have = '';
  try {
    have = await readFile(REGIONS_JS, 'utf8');
  } catch {
    // 無ければ不一致
  }
  if (have !== want) {
    console.error(`${path.relative(process.cwd(), REGIONS_JS)} が道具の定数と一致しません。npm run build:bga-cards で再生成してください。`);
    process.exit(1);
  }
  console.log('check-bga-card-regions: OK');
}

// ---- --map ----

async function runMap(dir) {
  const previous = await readJson(SOURCES_FILE).catch(() => null);
  const { doc, errors, report } = await buildAllMaps(dir, previous);
  errors.push(...(await overrideErrors(dir, doc)));
  console.log(report.join('\n'));
  if (errors.length) {
    console.error(errors.map((e) => `対応表のエラー: ${e}`).join('\n'));
    console.error(`対応表を作れませんでした（エラー ${errors.length} 件。曖昧・重複・不足があると書きません）`);
    process.exit(1);
  }
  await writeFile(SOURCES_FILE, stringify(doc));
  console.log(`対応表を書きました: ${path.relative(process.cwd(), SOURCES_FILE)}`);
}

/** 書いてある対応表が、今の描画と印刷版の差から作った結果と同じかを確かめる */
async function verifyMap(dir, sources) {
  const { doc, errors } = await buildAllMaps(dir, sources);
  const bad = [...errors, ...(await overrideErrors(dir, sources))];
  for (const fam of ['project', 'rocket', 'reward', 'action']) {
    if (JSON.stringify(doc[fam]) !== JSON.stringify(sources[fam])) bad.push(`${fam}: 書いてある対応表が今の見た目の比較の結果と違います（--map で作り直して差分を確認してください）`);
  }
  if (bad.length) throw new Error(`対応表の検査に失敗:\n${bad.join('\n')}`);
}

/** 差し替えのファイルが置かれていれば、印刷版との比較にかける（置かれていなければ警告だけ。build が使うときにも警告する） */
async function overrideErrors(dir, doc) {
  const errors = [];
  for (const fam of ['project', 'rocket', 'reward', 'action']) {
    for (const [key, e] of Object.entries(doc[fam] ?? {})) {
      if (!e.override) continue;
      const r = await checkOverride(fam, dir, key, e.override);
      if (r === null) console.warn(`警告: ${key} の差し替えのファイル data/ai/${e.override} がまだありません（作者の作業 24）`);
      else errors.push(...r);
    }
  }
  return errors;
}

// ---- 生成 ----

async function render(dir, ai, dpi, noText) {
  return new Page(await loadRaw(await renderAi(path.join(dir, 'ai', ai), { dpi, noText })), dpi);
}

async function buildAssets(dir, sources) {
  const flamePage = await render(dir, sources.project[FLAME_SOURCE_KEY].ai, 2400, false);
  const flame = extractFlame(flamePage, TYPE_LOW_BG.DEVICE);
  const digits = {};
  for (const [n, src] of Object.entries(DIGIT_SOURCES)) {
    digits[n] = extractDigit(await render(dir, sources.project[src.key].ai, 1200, false), Number(n));
  }
  return { flame, flameDpi: 2400, digits, digitDpi: 1200 };
}

/** 002 のプロジェクトカードの値（キー → カード） */
const projectSpec = () => Object.fromEntries(readCardSpec(SPEC_FILE).projects.map((p) => [p.id, p]));

/** 差し替え表の部品の取り元を、描画（.ai）か印刷用の画像の Page にする */
async function partSources(key, ctx) {
  const parts = {};
  for (const [part, from] of Object.entries(ctx.fixes.fixes[key] ?? {})) {
    if (from.print) {
      parts[part] = { page: await loadPrintPage(ctx.dir, from.print, ctx.color), bg: PRINT_BG, window: PART_PLACEMENT.effect.printWindow };
      continue;
    }
    // コストの輪は上の地、名声の五角形と効果アイコンは下の地の色を透かす（取り元の種別の色）。番号の字は 1200 dpi から取る
    const type = projectType(Number(from.card.slice(1)));
    const bg = part === 'cost' || part === 'timing' ? TYPE_BG[type] : TYPE_LOW_BG[type];
    parts[part] = { page: await render(ctx.dir, ctx.sources.project[from.card].ai, part === 'number' ? TAG.glyphDpi : 600, false), bg };
  }
  return parts;
}

/** 生成済みのプロジェクトの面を印刷版と照合する。違いがあればエラー */
async function checkData({ dir, sources, fixes, color, keys, infos }) {
  const t0 = Date.now();
  const targets = keys.filter((k) => k[0] === 'P');
  const { failures } = await checkFaces({
    dir, faceDir: BUILD_DIR, keys: targets, spec: projectSpec(), infos, exceptions: fixes.printExceptions, color: color ?? await fitPrintColor(dir, sources),
  });
  if (failures.length) {
    const bad = new Set(failures.map((f) => f.key));
    throw new Error(`印刷との照合に失敗（${bad.size} 枚、${failures.length} 件）:\n${failures.map((f) => f.message).join('\n')}`);
  }
  console.log(`印刷との照合: OK（${targets.length} 面、${((Date.now() - t0) / 1000).toFixed(1)} 秒）`);
}

const REWARD_BASE = 'reward/reward_base.ai';

/** 差し替えのファイル（ent.override）が置かれていればそれ、無ければ元のファイル。差し替えが書いてあるのに無いときは警告 */
async function resolveAi(dir, key, ent) {
  if (!ent.override) return ent.ai;
  try {
    await stat(path.join(dir, 'ai', ent.override));
    return ent.override;
  } catch {
    console.warn(`\n警告: ${key} の差し替えのファイル data/ai/${ent.override} がありません。元の ${ent.ai} を使います（文中のアイコンが面に残ります）`);
    return ent.ai;
  }
}

async function buildFace(key, ctx) {
  const { dir, sources, csv, crop, assets } = ctx;
  const out = path.join(BUILD_DIR, `${key}.png`);
  let png;
  let info;
  if (key[0] === 'P') {
    const row = csv.get(key);
    if (!row) throw new Error(`CSV に ${key} がありません`);
    const ai = sources.project[key].ai;
    const fuel = ctx.spec[key].fuelSlots;
    if (row.fuel !== fuel) console.warn(`\n警告: ${key} の燃料庫の数が CSV（${row.fuel}）と 002（${fuel}）で違います。002 の ${fuel} を使います`);
    const imageName = artImageName(csv, ctx.artRows, key);
    const parts = await partSources(key, ctx);
    const [F, N, F12] = await Promise.all([render(dir, ai, 600, false), render(dir, ai, 600, true), render(dir, ai, TAG.glyphDpi, false)]);
    const r = await buildProject({
      type: projectType(Number(key.slice(1))), F, N, F12, artPath: path.join(dir, 'ai/images', imageName), cropCy: cropCenter(crop, key), fuel, assets, parts,
    });
    png = r.png;
    info = { ...r.info, imageName, fuel };
  } else if (key[0] === 'R') {
    const ent = sources.rocket[key];
    const [fp, np] = await Promise.all([
      renderAi(path.join(dir, 'ai', ent.ai), { dpi: 600 }), renderAi(path.join(dir, 'ai', ent.ai), { dpi: 600, noText: true }),
    ]);
    const [F, N] = await Promise.all([loadTrimmed(fp, ent.rotate), loadTrimmed(np, ent.rotate)]);
    const r = await buildSatellite({ F, N });
    png = r.png;
    info = r.info;
  } else {
    const fam = key[0] === 'T' ? 'reward' : 'action';
    const ent = sources[fam][key];
    const ai = await resolveAi(dir, key, ent);
    const [F, N] = await Promise.all([loadRaw(await renderAi(path.join(dir, 'ai', ai), { dpi: 600 })), loadRaw(await renderAi(path.join(dir, 'ai', ai), { dpi: 600, noText: true }))]);
    if (fam === 'reward') {
      // 文字を抜く範囲は、作者の型（reward_base.ai）の文字なしの描画で置き換える（文中のアイコンが無い。015 §2.3）
      const base = await loadRaw(await renderAi(path.join(dir, 'ai', REWARD_BASE), { dpi: 600, noText: true }));
      const r = await pasteFaceFromBase({ F, N, base, rects: REWARD_ERASE_MM, refRects: REWARD_REF_MM });
      png = r.png;
      info = { ink: measureInk(fam, F, N), seam: r.stats };
    } else {
      png = await pasteFace({ F, N, rects: ACTION_ERASE_MM });
      info = { ink: measureInk(fam, F, N), source: ai };
    }
  }
  await writeFile(out, png);
  return info;
}

function measureInk(fam, F, N) {
  const Fp = { data: F.data, w: F.w, h: F.h };
  if (fam === 'reward') {
    const a = inkBbox(Fp, N, REWARD_ERASE_MM[0]);
    const b = inkBbox(Fp, N, REWARD_ERASE_MM[1]);
    return { name: a, compare: b };
  }
  return { name: inkBbox(Fp, N, ACTION_ERASE_MM[0]), main: inkBbox(Fp, N, ACTION_ERASE_MM[1]), bonus: inkBbox(Fp, N, ACTION_ERASE_MM[2]) };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.check) return check();
  const dir = dataDir(opts.data);
  if (opts.map) return runMap(dir);
  const fixes = await readPartFixes();
  if (opts.checkData) {
    const sources = await readJson(SOURCES_FILE);
    const infos = await readJson(path.join(BUILD_DIR, 'info.json'));
    return checkData({ dir, sources, fixes, keys: opts.only ?? PROJECT_KEYS, infos });
  }
  await mkdir(BUILD_DIR, { recursive: true });
  const sources = await readJson(SOURCES_FILE).catch(() => {
    throw new Error('対応表がありません。先に npm run build:bga-cards -- --map を実行してください');
  });
  const crop = await readJson(CROP_FILE);
  const csv = await readProjectCsv(dir);
  const artRows = await readArtRows();
  const extents = await readExtents();

  if (opts.sheet) return makeSheets({ sources, crop, csv, artRows, spec: projectSpec(), extents, regions: opts.regions });

  const t0 = Date.now();
  if (opts.verify) {
    await verifyMap(dir, sources);
    console.log(`対応表の検査: OK（${((Date.now() - t0) / 1000).toFixed(1)} 秒）`);
  }
  const keys = opts.only ?? ALL_KEYS;
  const assets = keys.some((k) => k[0] === 'P') ? await buildAssets(dir, sources) : null;
  const infos = {};
  const color = assets ? await fitPrintColor(dir, sources) : null;
  const spec = assets ? projectSpec() : null;
  await pool(keys, async (key) => {
    infos[key] = await buildFace(key, { dir, sources, csv, artRows, crop, assets, fixes, color, spec });
    process.stdout.write(`\r${Object.keys(infos).length}/${keys.length} ${key}   `);
  });
  console.log(`\n生成: ${keys.length} 面（${((Date.now() - t0) / 1000).toFixed(1)} 秒）→ ${path.relative(process.cwd(), BUILD_DIR)}`);
  await writeFile(path.join(BUILD_DIR, 'info.json'), stringify(infos));

  if (!opts.only) await updateRegions(infos);
  if (keys.some((k) => k[0] === 'P')) await checkData({ dir, sources, fixes, color, keys, infos });
}

/** 褒賞・アクションの文字の範囲を測定値として書き、領域を生成する。窓の縁に触れる（覆いきれない）面はエラー */
async function updateRegions(infos) {
  const extents = { reward: {}, action: {} };
  const errors = [];
  for (const key of REWARD_KEYS) {
    const ink = infos[key].ink;
    for (const part of ['name', 'compare']) if (ink[part]?.edge) errors.push(`${key}: ${part} の文字が置き換える範囲の縁に触れています（範囲を広げてください）`);
    extents.reward[key] = { name: ink.name?.box ?? null, compare: ink.compare?.box ?? null };
  }
  for (const key of ACTION_KEYS) {
    const ink = infos[key].ink;
    extents.action[key] = {};
    for (const part of ['name', 'main', 'bonus']) {
      if (ink[part]?.edge) errors.push(`${key}: ${part} の文字が置き換える範囲の縁に触れています`);
      const box = ink[part]?.box ?? null;
      extents.action[key][part] = box;
      const reg = ACTION_REGIONS_MM[part];
      if (box && (box[0] < reg[0] || box[1] < reg[1] || box[2] > reg[2] || box[3] > reg[3])) errors.push(`${key}: ${part} の文字 ${JSON.stringify(box)} が領域 ${JSON.stringify(reg)} からはみ出します`);
    }
  }
  if (errors.length) throw new Error(errors.join('\n'));
  await writeFile(EXTENTS_FILE, stringify(extents));
  const regions = buildRegions(extents);
  await writeFile(REGIONS_JS, renderRegionsJs(regions));
  const ov = Object.keys(regions.rewardOverrides);
  console.log(`card-regions.js を書きました（褒賞の個別の領域: ${ov.length ? ov.join(', ') : 'なし。24 面とも共通の領域に収まる'}）`);
}

async function makeSheets({ sources, crop, csv, artRows, spec, extents, regions }) {
  const suffix = regions ? '-regions' : '';
  const mk = (key, line2, withRects = regions) => ({ key, rects: withRects ? regionRectsMm(key, extents) : undefined, line2 });
  const proj = PROJECT_KEYS.map((k) => {
    const cy = cropCenter(crop, k);
    const it = mk(k, `${artImageName(csv, artRows, k)}  crop ${Math.round(cy * 100)}%  fuel ${spec[k].fuelSlots}`);
    it.line1 = `${k}  ${sources.project[k].ai.replace('project/', '').replace('000.ai', '')}`;
    return it;
  });
  for (let i = 0; i < 3; i++) await writeSheet(proj.slice(i * 33, (i + 1) * 33), { cols: 6, file: `sheet-project-${i + 1}${suffix}.png` });
  const sat = ROCKET_KEYS.map((k) => ({ ...mk(k, `rotate ${sources.rocket[k].rotate}`), line1: `${k}  ${sources.rocket[k].ai.replace('rocket/', '').replace('000.ai', '')}` }));
  await writeSheet(sat, { cols: 5, landscape: true, file: `sheet-satellite${suffix}.png` });
  const rew = REWARD_KEYS.map((k) => ({ ...mk(k, 'reward'), line1: `${k}  ${sources.reward[k].ai.replace('reward/', '').replace('000.ai', '')}` }));
  await writeSheet(rew, { cols: 6, file: `sheet-reward${suffix}.png` });
  const act = ACTION_KEYS.map((k) => ({ ...mk(k, 'action'), line1: `${k}  ${sources.action[k].ai.replace('action/', '').replace('.ai', '')}` }));
  await writeSheet(act, { cols: 5, file: `sheet-action${suffix}.png` });
  console.log(`一覧画像を書きました: ${path.relative(process.cwd(), BUILD_DIR)}/sheet-*${suffix}.png`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(`build-bga-cards: ${e.message}`);
    process.exit(1);
  });
}
