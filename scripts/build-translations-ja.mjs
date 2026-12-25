// カードの名前・効果文の英語と、002 の日本語の文の対応表（CSV）を build/translations-ja.csv に書き出す。
// BGA の翻訳画面に日本語訳を入れる作者の作業用（BGA の翻訳画面に一括で取り込む仕組みは公式文書に見当たらないため、1 件ずつ入れる前提）。
// 列: english（原文。翻訳画面の原文と一致する）, japanese（002 の日本語。印だけは下のとおり直す）, cards（出てくるカード番号）, kind（種類・項目）
// 複数行の文は 1 行ずつ別の行にしている（翻訳画面でも 1 行ずつの原文になる）。文中の印は、日本語でも英語の書き方（[Maya] など）にする。
// 画面がアイコンに置き換えるのは英語の印（src/modules/js/cards/text-symbols.js の SYMBOLS）だけのため。002 の [マヤ] などは書き出すときに直し、
// アイコンの無い [配備コスト] は角括弧を外す（英語の文も "deployment cost" と文で書く）。002・017 の文は印刷版の記録なので変えない。
// ツールチップの欄の語と注記の英語・日本語は、仕様書 017 の表から読んで足す。
// 実行: npm run build:translations-ja
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SYMBOLS } from '../src/modules/js/cards/text-symbols.js';
import { readCardSpec } from './lib/card-spec.mjs';
import { collectStrings } from './lib/card-strings.mjs';
import { readTooltipSpec } from './lib/tooltip-spec.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'build/translations-ja.csv');

const KIND = {
  projects: { name: 'Project card name', text: 'Project card effect', faceText: 'Project card effect (card face)' },
  satellites: { text: 'Satellite card effect', faceText: 'Satellite card effect (card face)' },
  rewards: { name: 'Reward card name', compare: 'Reward card comparison' },
  actions: { name: 'Action card name', main: 'Action card main', bonus: 'Action card bonus' },
};

const csv = (/** @type {string} */ s) => (/[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s);

/** 002 の日本語の印 → 翻訳画面に入れる書き方 */
const JA_MARKS = {
  '[マヤ]': '[Maya]',
  '[予算]': '[Budget]',
  '[燃料]': '[Fuel]',
  '[陸]': '[Land]',
  '[海]': '[Sea]',
  '[配備コスト]': '配備コスト',
};

/**
 * 日本語の文の印を直す。直した後に、画面がアイコンに置き換えられない `[…]` が残っていたらエラー。
 * @param {string} ja
 * @returns {string}
 */
export function toJaMarks(ja) {
  const text = Object.entries(JA_MARKS).reduce((t, [from, to]) => t.replaceAll(from, to), ja);
  const unknown = [...text.matchAll(/\[([^\]]*)\]/g)].find((m) => !Object.hasOwn(SYMBOLS, m[1].toLowerCase()));
  if (unknown !== undefined) {
    throw new Error(`translations-ja: アイコンにならない印 ${unknown[0]} があります: ${ja}`);
  }
  return text;
}

export function buildCsv() {
  const spec = readCardSpec(path.join(ROOT, 'docs/specs/002-card-data.md'));
  /** @type {Map<string, { ja: string[], ids: string[], kinds: string[] }>} */
  const byEn = new Map();
  for (const s of collectStrings(spec)) {
    const entry = byEn.get(s.en) ?? { ja: [], ids: [], kinds: [] };
    if (!entry.ja.includes(s.ja)) {
      entry.ja.push(s.ja);
    }
    if (!entry.ids.includes(s.id)) {
      entry.ids.push(s.id);
    }
    const kind = KIND[s.group][s.field];
    if (!entry.kinds.includes(kind)) {
      entry.kinds.push(kind);
    }
    byEn.set(s.en, entry);
  }
  const tooltip = readTooltipSpec(path.join(ROOT, 'docs/specs/017-card-tooltips.md'));
  for (const label of tooltip.labels) {
    byEn.set(label.en, { ja: [label.ja], ids: [], kinds: ['Card tooltip label'] });
  }
  for (const note of tooltip.notes) {
    byEn.set(note.en, { ja: [note.ja], ids: note.cards, kinds: ['Card tooltip note'] });
  }
  const rows = [['english', 'japanese', 'cards', 'kind']];
  for (const [en, e] of byEn) {
    // 同じ英語に日本語が複数あるときは「 / 」でつなぐ（作者が 1 つに決める）
    rows.push([en, toJaMarks(e.ja.join(' / ')), e.ids.join(' '), e.kinds.join(' / ')]);
  }
  return `${rows.map((r) => r.map(csv).join(',')).join('\n')}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const source = buildCsv();
  mkdirSync(path.dirname(OUT), { recursive: true });
  writeFileSync(OUT, source);
  console.log(`translations-ja: ${path.relative(ROOT, OUT)}（${source.split('\n').length - 2} 件）`);
}
