// 配備の選択の整え方と、描画の例外の保護（2026-12-09 の報告: 配備で [Confirm] が出ない）の単体テスト。実行: npm run test:js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { errorText, runGuarded } from '../../src/modules/js/states/logic/common.js';
import { deployPairs, deployQuote, normalizeSelection, parseTargets } from '../../src/modules/js/states/logic/deploy.js';

// サーバーが送る形（ChoiceArgs の targets。Fleet Architect = P:21 の配備コスト -2 が付いた稼働中の衛星）
const mods = { options: [{ hostKey: 'P:21', cardKey: 'fleet_architect', reduction: 2, cost: 7 }], all: 7 };
const targets = parseTargets({
  86: [
    { satId: 11, tier: 3, cost: 9, blocked: null, minSales: 0, selectable: true, useMods: mods },
    { satId: 13, tier: 1, cost: 4, blocked: null, minSales: 0, selectable: true },
  ],
  34: [{ satId: 11, tier: 3, cost: 10, blocked: null, minSales: 0, selectable: true }],
});

test('起動の修正の付いた組は、修正を使えば払えるなら選べる。見積もりは修正の有無で変わる', () => {
  // マヤ 7: 9 は払えないが、修正を使えば 7 で払える（売却できる手札なし）
  const pairs = deployPairs(targets, [86], 7, 3);
  assert.equal(pairs.find((p) => p.b === 11)?.usable, true);
  const target = pairs.find((p) => p.b === 11).data;
  assert.equal(deployQuote(target, [], { maya: 7, price: 3, sellable: 0 }).pay.kind, 'short');
  const used = deployQuote(target, ['P:21'], { maya: 7, price: 3, sellable: 0 });
  assert.equal(used.cost, 7);
  assert.equal(used.pay.kind, 'free');
  // 候補にない鍵は使えない
  assert.deepEqual(deployQuote(target, ['P:99'], { maya: 7, price: 3, sellable: 0 }).mods, []);
});

test('同じ（カード, 衛星）の組は 1 つ。衛星の ID が数値で揃っている', () => {
  const pairs = deployPairs(targets, [86, 34], 20, 3);
  assert.equal(pairs.length, 3);
  assert.ok(pairs.every((p) => Number.isInteger(p.a) && Number.isInteger(p.b)));
  assert.equal(new Set(pairs.map((p) => `${p.a}:${p.b}`)).size, pairs.length);
});

test('normalizeSelection: 衛星だけを先に選んだ状態は残す（衛星から入る）', () => {
  const pairs = deployPairs(targets, [86, 34], 20, 3);
  const sel = { cardId: null, satId: 11, sell: [5] };
  normalizeSelection(pairs, sel);
  assert.deepEqual(sel, { cardId: null, satId: 11, sell: [] });
});

test('normalizeSelection: 選んだ組が使えなければ衛星を外し、使えれば残す', () => {
  const pairs = deployPairs(targets, [86, 34], 3, 3);
  // マヤ 3・売却できる手札 1 枚（3 マヤ）: 86 → 13 は 4 で払える、86 → 11 は修正を使っても 7 で払えない
  const bad = { cardId: 86, satId: 11, sell: [] };
  normalizeSelection(pairs, bad);
  assert.equal(bad.satId, null);
  const good = { cardId: 86, satId: 13, sell: [] };
  normalizeSelection(pairs, good);
  assert.equal(good.satId, 13);
});

test('runGuarded: 例外を復旧の処理に渡し、成功なら渡さない', () => {
  const seen = [];
  assert.equal(runGuarded(() => {}, (e) => seen.push(e)), true);
  assert.deepEqual(seen, []);
  const error = new TypeError('boom');
  assert.equal(runGuarded(() => { throw error; }, (e) => seen.push(e)), false);
  assert.deepEqual(seen, [error]);
});

test('errorText: 1 行の文にして、長いものは切る', () => {
  assert.equal(errorText(new RangeError('x')), 'RangeError: x');
  assert.equal(errorText('plain'), 'plain');
  assert.ok(errorText(new Error('a'.repeat(300))).length <= 120);
});
