// 部品の差し替え表（scripts/data/bga-card-part-fixes.json。仕様書 015 §4）の検査。data/ 無しで動く。実行: npm run test:js
// 面の画素が印刷と同じかは、data/ がある手元で npm run check:bga-cards が調べる。
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readCardSpec } from '../../scripts/lib/card-spec.mjs';
import { PART_NAMES, readPartFixes } from '../../scripts/lib/bga-cards/part-fixes.mjs';
import { CHECK_PARTS } from '../../scripts/lib/bga-cards/check-parts.mjs';
import { SPEC_FILE } from '../../scripts/lib/bga-cards/paths.mjs';

const spec = new Map(readCardSpec(SPEC_FILE).projects.map((p) => [p.id, p]));
const table = await readPartFixes();
const entries = Object.entries(table.fixes).flatMap(([key, parts]) => Object.entries(parts).map(([part, from]) => ({ key, part, from })));

test('差し替え表: カード番号と部品の名前が正しく、取り元は card か print のどちらか 1 つ', () => {
  for (const { key, part, from } of entries) {
    assert.ok(spec.has(key), `未知のカード: ${key}`);
    assert.ok(PART_NAMES.includes(part), `${key}: 未知の部品 ${part}`);
    assert.deepEqual(Object.keys(from).length, 1, `${key} ${part}: 取り元は 1 つ`);
    assert.ok(spec.has(from.card ?? from.print), `${key} ${part}: 取り元が未知のカードです`);
  }
});

test('差し替え表: cost・fame・timing の取り元の 002 の値は、差し替え先の値と同じ', () => {
  for (const { key, part, from } of entries) {
    if (!['cost', 'fame', 'timing'].includes(part)) continue;
    const src = from.card ?? from.print;
    assert.equal(spec.get(src)[part], spec.get(key)[part], `${key} ${part}: 取り元 ${src} の値が違います`);
  }
});

test('差し替え表: .ai から取る部品は、取り元の .ai の同じ部品が差し替えの対象でない（古い値を持ってこない）', () => {
  for (const { key, part, from } of entries) {
    if (!from.card || part === 'number') continue;
    assert.equal(table.fixes[from.card]?.[part], undefined, `${key} ${part}: 取り元 ${from.card} の ${part} も差し替えが必要です`);
  }
});

test('差し替え表: カード番号の字は、.ai の中で入れ替わっている 2 枚が互いに取り合う', () => {
  const numbers = entries.filter((e) => e.part === 'number');
  for (const { key, from } of numbers) assert.equal(table.fixes[from.card]?.number?.card, key, `${key}: ${from.card} 側の指定がありません`);
});

test('印刷の例外: 部品の名前と比べる相手が正しく、理由がある。相手の 002 の値は同じ', () => {
  for (const [key, parts] of Object.entries(table.printExceptions)) {
    for (const [part, ex] of Object.entries(parts)) {
      assert.ok(CHECK_PARTS.includes(part), `${key}: 未知の部品 ${part}`);
      assert.ok(spec.has(key) && spec.has(ex.compareWith));
      assert.ok(ex.reason?.length > 0, `${key} ${part}: 理由がありません`);
      if (part === 'timing') assert.equal(spec.get(ex.compareWith).timing, spec.get(key).timing);
    }
  }
});
