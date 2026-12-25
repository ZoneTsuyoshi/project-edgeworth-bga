// カードのツールチップの欄の語と注記（仕様書 017 §3〜§5、§7）の単体テスト。実行: npm run test:js
import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { buildCsv, toJaMarks } from '../../scripts/build-translations-ja.mjs';
import { readTooltipSpec } from '../../scripts/lib/tooltip-spec.mjs';
import { CARD_INFO } from '../../src/modules/js/cards/card-info.js';
import { CARD_NOTES, NOTES, noteTexts } from '../../src/modules/js/cards/card-notes.js';
import { cardTextHtml, effectTextHtml } from '../../src/modules/js/cards/card-text.js';
import { SPRITES } from '../../src/modules/js/cards/sprites.js';
import { SYMBOLS } from '../../src/modules/js/cards/text-symbols.js';

globalThis._ ??= (/** @type {string} */ s) => s;

const spec = readTooltipSpec(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../docs/specs/017-card-tooltips.md'));
const info = /** @type {Record<string, Record<string, any>>} */ (/** @type {unknown} */ (CARD_INFO));
/** 全部の表向きの面のキー（衛星は色の字つきも） */
const FACES = Object.keys(SPRITES.cards).filter((k) => /^[PRTMA]\d{3}/.test(k));
const baseKey = (/** @type {string} */ k) => k.slice(0, 4);
const BASES = [...new Set(FACES.map(baseKey))];
const NOTE_IDS = Object.keys(NOTES);

test('仕様書の表を読めている（注記 71 件、163 行）', () => {
  assert.equal(spec.notes.length, 71);
  assert.equal(spec.cards.length, 163);
  assert.equal(spec.labels.length, 6);
});

test('注記の文は仕様書 §4-2 の表と一字一句同じ', () => {
  assert.deepEqual(NOTE_IDS, spec.notes.map((n) => n.id));
  for (const note of spec.notes) {
    assert.equal(NOTES[/** @type {keyof typeof NOTES} */ (note.id)], note.en, note.id);
  }
});

test('カードごとの注記の並びは §4-2 の対象カードと §4-3 の表の両方に一致する', () => {
  for (const { key, notes } of spec.cards) {
    const fromNotes = spec.notes.filter((n) => n.cards.includes(key)).map((n) => n.id);
    assert.deepEqual(CARD_NOTES[key] ?? [], fromNotes, `§4-2 ${key}`);
    assert.deepEqual(CARD_NOTES[key] ?? [], notes, `§4-3 ${key}`);
  }
});

test('CARD_NOTES のキーは実在するカード、id は NOTES にあり、NOTES の id はどれかで使う', () => {
  for (const [key, ids] of Object.entries(CARD_NOTES)) {
    assert.ok(BASES.includes(key), key);
    for (const id of ids) {
      assert.ok(NOTE_IDS.includes(id), `${key} ${id}`);
    }
  }
  const used = new Set(Object.values(CARD_NOTES).flat());
  assert.deepEqual(NOTE_IDS.filter((id) => !used.has(/** @type {never} */ (id))), []);
});

test('1 枚の件数の上限と例外、英語の長さと文字', () => {
  const EXCEPTIONS = { P060: 3, P061: 3, P098: 3, M001: 4, A004: 4 };
  for (const [key, ids] of Object.entries(CARD_NOTES)) {
    const limit = EXCEPTIONS[/** @type {keyof typeof EXCEPTIONS} */ (key)] ?? (/^[PR]/.test(key) ? 2 : 3);
    assert.ok(ids.length <= limit, `${key} ${ids.length} 件`);
  }
  for (const [id, en] of Object.entries(NOTES)) {
    assert.ok(en.length <= 90, `${id} ${en.length} 字`);
    assert.match(en, /^[\x20-\x7e]+$/, id);
  }
});

test('全カードの欄が空でなく、注記の記号はアイコンに置き換わる', () => {
  for (const key of FACES) {
    const html = cardTextHtml(key, () => 'x.png');
    assert.notEqual(html.trim(), '', key);
    const notes = noteTexts(key);
    assert.equal(html.includes('pe-tip-notes'), notes.length > 0, key);
    if (notes.length > 0) {
      const list = html.slice(html.indexOf('<ul class="pe-tip-notes">'));
      assert.equal(list.split('<li>').length - 1, notes.length, key);
      assert.doesNotMatch(list, /\[(Maya|Fuel|Budget)\]/, key);
    }
  }
  assert.match(effectTextHtml(NOTES.SPECIAL_COST, () => 'x.png'), /pe-glyph/);
});

test('衛星の色の字は落として引く。注記が無ければ空の配列', () => {
  assert.deepEqual(noteTexts('R005B'), [NOTES.NO_SURCHARGE]);
  assert.deepEqual(noteTexts('P001'), []);
  assert.deepEqual(noteTexts('PREV'), []);
});

test('注記と欄の語は `_()` を通る', () => {
  const seen = new Set();
  const before = globalThis._;
  globalThis._ = (/** @type {string} */ s) => { seen.add(s); return `[JA]${s}`; };
  try {
    for (const key of FACES) {
      cardTextHtml(key, () => '');
    }
  } finally {
    globalThis._ = before;
  }
  for (const n of spec.notes) {
    assert.ok(seen.has(n.en), n.id);
  }
  for (const l of spec.labels) {
    assert.ok(seen.has(l.en), l.value);
    assert.ok(!seen.has(l.before), `今の語が残っている: ${l.before}`);
  }
});

test('面に文を重ねるカードは、欄に名前と全文を隠して持つ。短縮の面は全文を 2 重に持たない', () => {
  const p003 = cardTextHtml('P003', () => '');
  assert.match(p003, /^<div class="pe-tip-readable"><div class="pe-tip-name">Lonesome Rabbit<\/div><p class="pe-tip-readable-text">If your/);
  const p038 = cardTextHtml('P038', () => '');
  assert.match(p038, /pe-tip-readable/);
  assert.doesNotMatch(p038, /pe-tip-readable-text/);
  assert.match(p038, /pe-tip-effect/);
  assert.match(cardTextHtml('R011', () => ''), new RegExp(`pe-tip-name">${info.satellites.R011.shape} \\(${info.satellites.R011.plan}\\)`));
  assert.match(cardTextHtml('A004', () => ''), /Action Selection Bonus: /);
  assert.match(cardTextHtml('T007', () => ''), /pe-tip-readable-text/);
  assert.doesNotMatch(cardTextHtml('M001', () => ''), /pe-tip-readable/);
});

test('翻訳の対応表に、欄の語と注記の日本語が出る', () => {
  const csv = buildCsv();
  const quote = (/** @type {string} */ s) => (/[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s);
  for (const row of [...spec.labels, ...spec.notes]) {
    assert.ok(csv.includes(`${quote(row.en)},${quote(row.ja)},`), row.en);
  }
});

/** CSV を行と欄に分ける（引用符の中のカンマ・改行・"" に対応） */
function parseCsv(/** @type {string} */ source) {
  const rows = [];
  let row = [];
  for (const m of source.matchAll(/("(?:[^"]|"")*"|[^",\n]*)([,\n])/g)) {
    row.push(m[1].startsWith('"') ? m[1].slice(1, -1).replaceAll('""', '"') : m[1]);
    if (m[2] === '\n') {
      rows.push(row);
      row = [];
    }
  }
  return rows;
}

test('翻訳の対応表の日本語の印は、画面がアイコンに置き換える英語の印だけ', () => {
  const rows = parseCsv(buildCsv()).slice(1);
  for (const [en, ja] of rows) {
    for (const [mark, name] of ja.matchAll(/\[([^\]]*)\]/g)) {
      assert.ok(Object.hasOwn(SYMBOLS, name.toLowerCase()), `${mark}: ${en}`);
    }
  }
  const row = (/** @type {string} */ card) => rows.find(([, , cards, kind]) => cards === card && kind === 'Project card effect')?.[1];
  assert.equal(row('P003'), '他のどのプレイヤーともアクション選択が被らなければ+2[Maya]');
  assert.equal(row('P010'), 'この衛星への配備コスト-2');
  assert.throws(() => toJaMarks('+1[名声]'), /\[名声\]/);
});

