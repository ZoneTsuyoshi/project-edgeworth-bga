// 配備の通知で燃料の消費量も画面に反映する（燃料切れの衛星は燃料切れのまま。001 U-6）。実行: npm run test:js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HANDLERS } from '../../src/modules/js/notifications.js';

test('cardDeployed: 燃料庫と消費量を通知の値にして、盤面のコマを描き直す', () => {
  const sat = { satId: 11, cards: [], fuelUsed: 2, fuelCapacity: 2 };
  let synced = null;
  const view = {
    m: { me: null, discard: [], players: { 10: { handCount: 1 } } },
    findSatellite: () => ({ sat, player: { id: 10 } }),
    syncPieces: () => { synced = [sat.fuelUsed, sat.fuelCapacity]; },
    field: { setDeck() {}, setDiscard() {} },
    refreshPlayer() {},
  };
  HANDLERS.cardDeployed(view, { player_id: 10, card: 1, sat_id: 11, level: 1, fuel_used: 3, fuel_capacity: 3, from_hand: true });
  assert.deepEqual(synced, [3, 3]);
});
