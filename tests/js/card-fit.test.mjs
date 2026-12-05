// cards/card-fit.js（文字を枠に収める縮小率の探索。仕様書 015 §5.1）の単体テスト。実行: npm run test:js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FIT_MIN, FIT_SLACK, searchFit, shrinkRegion } from '../../src/modules/js/cards/card-fit.js';

test('そのまま収まれば 1', () => {
  assert.equal(searchFit(() => true), 1);
});

test('下限でも収まらなければ下限（枠で切る）', () => {
  assert.equal(searchFit(() => false), FIT_MIN);
  assert.equal(searchFit((r) => r <= 0.2, { min: 0.4 }), 0.4);
});

test('収まる最大の縮小率に近づく（収まる側に倒れる）', () => {
  for (const limit of [0.45, 0.5, 0.63, 0.8, 0.95]) {
    const fits = (/** @type {number} */ r) => r <= limit;
    const r = searchFit(fits);
    assert.ok(fits(r), `${limit}: ${r} は収まる`);
    assert.ok(limit - r < 0.005, `${limit}: ${r} は近い`);
  }
});

test('探索の回数は最大 8 回 + 両端の 2 回', () => {
  let calls = 0;
  searchFit((r) => { calls++; return r <= 0.7; });
  assert.ok(calls <= 10, `${calls} 回`);
});

test('測るための枠の縮め方は左上を動かさない', () => {
  const r = shrinkRegion({ x: 10, y: 20, w: 50, h: 10 });
  assert.deepEqual(r, { x: 10, y: 20, w: 50 * FIT_SLACK, h: 10 * FIT_SLACK });
});
