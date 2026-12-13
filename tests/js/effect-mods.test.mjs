// 効果の窓: ORDER の paysMaya の解釈と、効果の問い（R09・R11）の起動の修正の既定（仕様書 014 追補 I-27）。実行: npm run test:js
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { chosenPairCosts, parseWindow, questionMods, syncQuestionMods, mayaToPay } from '../../src/modules/js/states/logic/effects.js';
import { modsTitleSuffix } from '../../src/modules/js/states/texts.js';

globalThis._ ??= (/** @type {string} */ text) => text;

const option = (hostKey, reduction, cost) => ({ hostKey, cardKey: hostKey, reduction, cost });
const useMods = (options, all) => ({ options, all });

test('ORDER の entries の paysMaya は真偽だけ（無ければ偽）', () => {
  const { questions } = parseWindow({
    questions: [{ type: 'ORDER', entries: [{ entryId: 1, cardKey: 'a', forced: false, paysMaya: true }, { entryId: 2, cardKey: 'b', forced: true, paysMaya: false }, { entryId: 3, cardKey: 'c', forced: true }], defaultOrder: [1, 2, 3] }],
  });
  assert.deepEqual(questions[0].entries.map((e) => e.paysMaya), [true, false, false]);
});

const deployQ = () => ({
  type: 'EFFECT', entryId: 5, cardKey: 'twin_deploy_technician', mandatory: false, cost: { kind: 'NONE' }, hostSat: 1,
  fields: [
    { key: 'pairs', type: 'PAIRS', min: 1, max: 1, candidates: [[40, 2], [40, 3]], default: null },
    { key: 'useMods', type: 'USE_MODS', min: 0, max: 1, candidates: ['P:20'], default: null },
  ],
  preview: { costs: [
    { card: 40, sat: 2, cost: 9, useMods: useMods([option('P:20', 2, 7)], 7) },
    { card: 40, sat: 3, cost: 4 },
  ] },
});

test('配備の問い: 組を選ぶと下がる修正が既定でオンになり、組なしでは何も入らない', () => {
  const q = deployQ();
  const values = { pairs: [], useMods: [] };
  assert.deepEqual(syncQuestionMods(q, values), { mods: null, chosen: [] });
  values.pairs = [[40, 2]];
  const { mods, chosen } = syncQuestionMods(q, values);
  assert.deepEqual(chosen, ['P:20']);
  assert.deepEqual(values.useMods, ['P:20']);
  assert.equal(modsTitleSuffix(mods, chosen), ' · P:20 -2');
});

test('配備の問い: 同じ組の再描画ではオフにしたものを保ち、組を選び直すと入れ直す', () => {
  const q = deployQ();
  const values = { pairs: [[40, 2]], useMods: [] };
  syncQuestionMods(q, values);
  values.useMods = []; // プレイヤーがオフにした
  assert.deepEqual(syncQuestionMods(q, values).chosen, []);
  values.pairs = [[40, 3]];
  assert.deepEqual(syncQuestionMods(q, values).chosen, [], '修正が無い組');
  values.pairs = [[40, 2]];
  assert.deepEqual(syncQuestionMods(q, values).chosen, ['P:20'], '選び直すと既定に戻る');
});

test('配備の問い: 売却の計算は使う修正を引いたコストで行う', () => {
  const q = deployQ();
  assert.equal(mayaToPay(q, { pairs: [[40, 2]], useMods: ['P:20'] }), 7);
  assert.equal(mayaToPay(q, { pairs: [[40, 2]], useMods: [] }), 9);
});

const linkQ = (fields) => ({
  type: 'EFFECT', entryId: 6, cardKey: 'tornado_bit', mandatory: false, cost: { kind: 'NONE' }, hostSat: 1,
  fields,
  preview: { links: [
    { sat: 1, cell: 26, cost: 10, useMods: useMods([option('S:1', 2, 8), option('P:21', 0, 10)], 8) },
    { sat: 1, cell: 27, cost: 10 },
  ] },
});
const area = { key: 'area', type: 'AREA', min: 1, max: 1, candidates: [26, 27], default: null };
const mods = { key: 'useMods', type: 'USE_MODS', min: 0, max: 2, candidates: ['S:1', 'P:21'], default: null };

test('通信確立の問い: 区域を選ぶと、その区域の下がる修正だけがオンになる', () => {
  const q = linkQ([area, mods]);
  const values = { area: null, useMods: [] };
  assert.equal(questionMods(q, values).key, null);
  values.area = 27;
  assert.deepEqual(syncQuestionMods(q, values), { mods: null, chosen: [] });
  values.area = 26;
  assert.deepEqual(syncQuestionMods(q, values).chosen, ['S:1'], '下がらない P:21 はオフのまま');
});

test('通信確立の問い: 区域の欄が無く候補が 1 つなら、最初から既定が入る。組の欄は選んだ組で決まる', () => {
  const single = linkQ([mods]);
  single.preview.links = [single.preview.links[0]];
  const values = { useMods: [] };
  assert.deepEqual(syncQuestionMods(single, values).chosen, ['S:1']);

  const pairs = linkQ([{ key: 'pairs', type: 'PAIRS', min: 1, max: 1, candidates: [[1, 26], [1, 27]], default: null }, mods]);
  const v2 = { pairs: [[1, 26]], useMods: [] };
  assert.equal(questionMods(pairs, v2).key, '1:26');
  assert.deepEqual(syncQuestionMods(pairs, v2).chosen, ['S:1']);
});

test('USE_MODS の欄が無い問いは何も変えない', () => {
  const q = { ...deployQ(), fields: [deployQ().fields[0]] };
  const values = { pairs: [[40, 2]] };
  assert.deepEqual(syncQuestionMods(q, values), { mods: null, chosen: [] });
  assert.deepEqual(values, { pairs: [[40, 2]] });
});

test('順番の問いの印は paysMaya が真のカードだけに出し、押しても順番は変わらない（実装の確認）', () => {
  const source = readFileSync(new URL('../../src/modules/js/states/EffectWindowState.js', import.meta.url), 'utf8');
  assert.match(source, /entry\?\.paysMaya === true \? this\.paysMayaMark\(\) : null/);
  const mark = source.slice(source.indexOf('paysMayaMark() {'), source.indexOf('// ---- EFFECT ----'));
  assert.doesNotMatch(mark, /addEventListener|onclick/, '印にクリックの処理を付けない');
  assert.match(mark, /_\('Pays Maya'\)/);
  assert.match(mark, /If you run short of Maya when its turn comes, this effect cannot be used\./);
  assert.doesNotMatch(mark, /title:/);
});

test('選んでいる組のコストは、今オンにしている修正を引いた額（オフなら元の額）', () => {
  const q = deployQ();
  assert.deepEqual(chosenPairCosts(q, { pairs: [[40, 2]], useMods: ['P:20'] }), [7]);
  assert.deepEqual(chosenPairCosts(q, { pairs: [[40, 2]], useMods: [] }), [9]);
  assert.deepEqual(chosenPairCosts(q, { pairs: [[40, 3]], useMods: ['P:20'] }), [4], '修正の無い組はそのまま');
  const link = linkQ([{ key: 'pairs', type: 'PAIRS', min: 1, max: 1, candidates: [[1, 26]], default: null }, mods]);
  assert.deepEqual(chosenPairCosts(link, { pairs: [[1, 26]], useMods: ['S:1'] }), [8]);
});

test('合計 0 の修正は既定でオンにならない（効果の問い）', () => {
  const q = deployQ();
  q.preview.costs[0].useMods = { options: [option('P:20', 2, 0)], all: 0, total: 0 };
  const values = { pairs: [[40, 2]], useMods: [] };
  assert.deepEqual(syncQuestionMods(q, values).chosen, []);
});
