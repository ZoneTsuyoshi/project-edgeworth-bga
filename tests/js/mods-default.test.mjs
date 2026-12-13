// 起動の修正のトグルの初期オン（仕様書 014 追補 I-27）の単体テスト。実行: npm run test:js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultMods, parseMods, syncMods } from '../../src/modules/js/states/logic/common.js';
import { deploySecondFrom, deploySelectionFrom } from '../../src/modules/js/states/logic/deploy.js';
import { launchSelectionFrom } from '../../src/modules/js/states/logic/launch.js';
import { linkSelectionFrom } from '../../src/modules/js/states/logic/link.js';
import { modsTitleSuffix, modTitleText } from '../../src/modules/js/states/texts.js';

globalThis._ ??= (/** @type {string} */ text) => text;

const mod = (hostKey, reduction, cost) => ({ hostKey, cardKey: hostKey, reduction, cost });
// P:20 は 2 下がる（合計 5 → 3）。P:19 は下がらない（合計 0 のまま）
const mods = parseMods({ options: [mod('P:20', 2, 3), mod('P:19', 0, 0)], all: 3 });
const sel = (over = {}) => ({ useMods: [], modsFor: null, ...over });

test('下がる修正（reduction > 0 かつ使わないときの合計 > 0）だけが既定でオンになる', () => {
  assert.deepEqual(defaultMods(mods), ['P:20']);
  assert.deepEqual(defaultMods(parseMods({ options: [mod('P:20', 2, 0)], all: 0 })), ['P:20'], '2 下がって 0 になるのは下がる');
  assert.deepEqual(defaultMods(parseMods({ options: [mod('P:20', 2, 0)].map((o) => ({ ...o, reduction: 0 })), all: 0 })), []);
  assert.deepEqual(defaultMods(null), []);
});

test('組を選んだとき既定が入り、選び直すと入れ直す', () => {
  const s = sel();
  syncMods(s, '18:11', mods);
  assert.deepEqual(s.useMods, ['P:20']);
  syncMods(s, '18:12', mods);
  assert.deepEqual(s.useMods, ['P:20'], '別の組で入れ直す');
  syncMods(s, null, null);
  assert.deepEqual(s.useMods, []);
  assert.equal(s.modsFor, null);
});

test('同じ組の再描画ではオフにした状態を保つ（売却の増減でも変えない）', () => {
  const s = sel();
  syncMods(s, '18:11', mods);
  s.useMods = [];
  syncMods(s, '18:11', mods);
  syncMods(s, '18:11', mods);
  assert.deepEqual(s.useMods, []);
});

test('候補にない鍵は落とす（S1 の 2 枚目で 1 枚目が使った修正など）', () => {
  const s = sel({ modsFor: '3:4', useMods: ['P:20', 'X:1'] });
  syncMods(s, '3:4', mods);
  assert.deepEqual(s.useMods, ['P:20']);
  const none = sel();
  syncMods(none, '3:4', null);
  assert.deepEqual(none.useMods, []);
});

test('[Change my choice]: 保存されていた useMods を戻し、既定で上書きしない', () => {
  const off = deploySelectionFrom({ op: 'deploy', card: 18, sat: 11, useMods: [] });
  syncMods(off, '18:11', mods);
  assert.deepEqual(off.useMods, [], 'オフで確定した選択はオフのまま');
  const on = deploySelectionFrom({ op: 'deploy', card: 18, sat: 11, useMods: ['P:20'] });
  syncMods(on, '18:11', mods);
  assert.deepEqual(on.useMods, ['P:20']);
  const second = deploySecondFrom({ extra: { op: 'deploy', card: 5, sat: 6, useMods: [] } });
  syncMods(second, '5:6', mods);
  assert.deepEqual(second.useMods, []);
  const launch = launchSelectionFrom({ op: 'launch', sat: 12, dir: 'N', useMods: [] });
  syncMods(launch, 'launch:12', mods);
  assert.deepEqual(launch.useMods, []);
  const link = linkSelectionFrom({ op: 'link', cell: 30, sat: 12, useMods: [] });
  syncMods(link, '30:12', mods);
  assert.deepEqual(link.useMods, []);
  assert.equal(deploySelectionFrom(null).modsFor, null);
  assert.equal(launchSelectionFrom(null).modsFor, null);
  assert.equal(linkSelectionFrom(null).modsFor, null);
});

test('タイトルの末尾に使う修正を出す（無ければ足さない・複数は · でつなぐ）', () => {
  assert.equal(modTitleText(mod('P:20', 2, 3)), 'P:20 -2');
  assert.equal(modsTitleSuffix(mods, ['P:20']), ' · P:20 -2');
  assert.equal(modsTitleSuffix(mods, []), '');
  assert.equal(modsTitleSuffix(null, ['P:20']), '');
  const two = parseMods({ options: [mod('P:20', 2, 3), mod('P:21', 1, 2)], all: 1 });
  assert.equal(modsTitleSuffix(two, ['P:20', 'P:21']), ' · P:20 -2 · P:21 -1');
});

test('サーバーが total（使わないときの合計）を渡すとき、合計 0 の修正は既定オフ', () => {
  const zero = parseMods({ options: [mod('P:20', 2, 0)], all: 0, total: 0 });
  assert.equal(zero.total, 0);
  assert.deepEqual(defaultMods(zero), []);
  const one = parseMods({ options: [mod('P:20', 2, 0)], all: 0, total: 1 });
  assert.deepEqual(defaultMods(one), ['P:20'], '合計 1 が 0 になるのは下がる');
  assert.deepEqual(defaultMods(parseMods({ options: [mod('P:20', 0, 5)], all: 5, total: 5 })), []);
});
