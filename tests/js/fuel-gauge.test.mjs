// cards/SatelliteView.js の fuelGauge（燃料の表示値。001 §4-4、008 §7）の単体テスト。実行: npm run test:js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fuelGauge } from '../../src/modules/js/cards/SatelliteView.js';

test('1 番上の燃料庫（c = C - 1）は残量 1', () => {
  assert.deepEqual(fuelGauge(7, 8), { remaining: 1, outOfFuel: false });
  assert.deepEqual(fuelGauge(0, 2), { remaining: 2, outOfFuel: false });
});

test('燃料庫の数だけ消費したら燃料切れ（c = C）', () => {
  assert.deepEqual(fuelGauge(8, 8), { remaining: 0, outOfFuel: true });
});

test('以前の実装が保存した c = C + 1 も燃料切れ', () => {
  assert.deepEqual(fuelGauge(9, 8), { remaining: 0, outOfFuel: true });
});
