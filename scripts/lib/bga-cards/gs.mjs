// Ghostscript で .ai（PDF 互換）を描く。描画はキャッシュする（.ai の更新時刻・大きさ・解像度・文字の有無が同じなら使い回す）。
// 文字を消した描画は -dFILTERTEXT（文字のレイヤーを消すだけ。絵は描き変えない。仕様書 015 §1）。
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, rename, stat } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { CACHE_DIR } from './paths.mjs';

const execFileP = promisify(execFile);

/** 1 ページの描画の寸法（原本のページは 69 × 94 mm = 仕上がり 63 × 88 + 塗り足し 3 mm） */
export const PAGE_MM = { w: 69, h: 94 };
export const BLEED_MM = 3;

let gsChecked = false;
async function ensureGs() {
  if (gsChecked) return;
  try {
    await execFileP('gs', ['--version']);
  } catch {
    throw new Error('Ghostscript（gs）が見つかりません。brew install ghostscript で入れてください。');
  }
  gsChecked = true;
}

/**
 * 描いている途中の描画（出力のパス → 完了の Promise）。面は並行して作るので（pool.mjs）、同じ .ai を同じ設定で描く面
 * （褒賞の 24 面がどれも描く型 reward_base.ai など）が、キャッシュの空いているときに同じ一時ファイルへ同時に書かないよう、1 回の描画を共有する。
 * @type {Map<string, Promise<string>>}
 */
const inflight = new Map();
/** 一時ファイルの名前を呼び出しごとに分ける連番 */
let tmpSeq = 0;

/**
 * .ai を PNG に描いてキャッシュのパスを返す。
 * @param {string} aiPath 絶対パス
 * @param {{dpi: number, noText?: boolean}} opt
 */
export async function renderAi(aiPath, { dpi, noText = false }) {
  await ensureGs();
  const st = await stat(aiPath);
  const hash = createHash('sha1').update(`${path.basename(aiPath)}|${st.size}|${Math.round(st.mtimeMs)}|${dpi}|${noText}`).digest('hex').slice(0, 10);
  const out = path.join(CACHE_DIR, `${path.basename(aiPath, '.ai')}_${dpi}${noText ? '_nt' : ''}_${hash}.png`);
  let job = inflight.get(out);
  if (job === undefined) {
    job = renderOnce(aiPath, out, dpi, noText).finally(() => inflight.delete(out));
    inflight.set(out, job);
  }
  return job;
}

/**
 * キャッシュに無ければ描く。一時ファイルに書いてから名前を変える（読む側が書きかけの PNG を見ない）。
 * @param {string} aiPath
 * @param {string} out
 * @param {number} dpi
 * @param {boolean} noText
 */
async function renderOnce(aiPath, out, dpi, noText) {
  try {
    await stat(out);
    return out;
  } catch {
    // 無ければ描く
  }
  await mkdir(CACHE_DIR, { recursive: true });
  const tmp = `${out}.tmp-${process.pid}-${++tmpSeq}.png`;
  const args = ['-q', '-dNOPAUSE', '-dBATCH', '-sDEVICE=png16m', `-r${dpi}`, '-dUseCropBox'];
  if (noText) args.push('-dFILTERTEXT');
  args.push(`-sOutputFile=${tmp}`, aiPath);
  await execFileP('gs', args, { maxBuffer: 1 << 26 });
  await rename(tmp, out);
  return out;
}

/** 描画の PNG を RGB の生データにする */
export async function loadRaw(file) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height, ch: 3 };
}
