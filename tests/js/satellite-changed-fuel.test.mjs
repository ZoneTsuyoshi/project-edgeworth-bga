// 衛星の変化の通知（N29）の燃料庫の数と消費量を画面のモデルに反映する（合わせ直しは N19 を出さない）。実行: npm run test:js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HANDLERS } from '../../src/modules/js/notifications.js';

test('satelliteChanged: 非稼働の衛星の燃料庫と消費量を通知の値にする', () => {
  const sat = { satId: 11, cards: [], cell: null, dir: null, fuelUsed: 0, fuelCapacity: 9 };
  let synced = null;
  const view = {
    findSatellite: () => ({ sat, player: { id: 10 } }),
    syncPieces: () => { synced = [sat.fuelUsed, sat.fuelCapacity]; },
    refreshPlayer() {},
  };
  HANDLERS.satelliteChanged(view, { sats: [{ sat_id: 11, cell: null, dir: null, fuel_used: 0, fuel_capacity: 5, cards: [] }] });
  assert.deepEqual(synced, [0, 5]);
});
