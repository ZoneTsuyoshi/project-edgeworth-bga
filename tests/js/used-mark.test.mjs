// 使用済みの ×（.pe-paper-used）の位置が、カード面の歯車の位置に合っていることの検査（仕様書 014 §4.1・016）。実行: npm run test:js
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CAPSULE, CARD_MM, CENTER_Y } from '../../scripts/lib/bga-cards/geometry.mjs';

const css = readFileSync(new URL('../../src/projectedgeworth.css', import.meta.url), 'utf8');

/** `.pe-paper-used { ... }` の中の % 指定の値 */
function percent(/** @type {string} */ name) {
  const block = /^\.pe-paper-used\s*\{([^}]*)\}/m.exec(css);
  assert.ok(block, '.pe-paper-used の指定がある');
  const value = new RegExp(`^\\s*${name}:\\s*([\\d.]+)%;`, 'm').exec(block[1]);
  assert.ok(value, `${name} は % で指定する`);
  return Number(value[1]);
}

test('使用済みの × の中心は、面の歯車の中心に 1 ポイント以内で重なる', () => {
  const expected = { left: (CAPSULE.iconCx / CARD_MM.w) * 100, top: (CENTER_Y / CARD_MM.h) * 100 };
  for (const [name, want] of Object.entries(expected)) {
    const got = percent(name);
    assert.ok(Math.abs(got - want) <= 1, `${name}: ${got}% は ${want.toFixed(1)}% から 1 ポイント以内`);
  }
});
