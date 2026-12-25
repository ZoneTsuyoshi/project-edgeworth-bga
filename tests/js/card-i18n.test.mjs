// カードの名前・効果文が BGA の翻訳（`_()`）を通ることの単体テスト。実行: npm run test:js
import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { readCardSpec } from '../../scripts/lib/card-spec.mjs';
import { collectStrings } from '../../scripts/lib/card-strings.mjs';
import { CARD_INFO } from '../../src/modules/js/cards/card-info.js';
import { faceItems, faceTextOf } from '../../src/modules/js/cards/card-face-text.js';
import { cardInfo, cardTextHtml, showFullText } from '../../src/modules/js/cards/card-text.js';
import { nameOfNameId } from '../../src/modules/js/cards/name-id.js';

const spec = readCardSpec(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../docs/specs/002-card-data.md'));
const info = /** @type {Record<string, Record<string, Record<string, any>>>} */ (/** @type {unknown} */ (CARD_INFO));

/** 翻訳した結果が分かるように、訳した文の先頭に印を付ける `_`（BGA の `_` の代わり）。呼ばれた原文を記録する */
function withTranslation(/** @type {() => void} */ body) {
  const seen = new Set();
  const before = globalThis._;
  globalThis._ = (/** @type {string} */ s) => { seen.add(s); return `[JA]${s}`; };
  try {
    body();
  } finally {
    globalThis._ = before;
  }
  return seen;
}

test('名前・効果文は参照のたびに `_()` を通る（読み込み時ではなく描画時）', () => {
  const seen = withTranslation(() => {
    assert.equal(info.projects.P003.name, '[JA]Lonesome Rabbit');
    assert.equal(info.projects.P003.text, '[JA]If your action choice does not overlap with that of any other player, +2 [Maya].');
    assert.equal(info.rewards.T001.name.startsWith('[JA]'), true);
    assert.equal(info.satellites.R001B.text.startsWith('[JA]'), true);
  });
  assert.ok(seen.has('Lonesome Rabbit'));
});

test('複数行の文は 1 行ずつ訳して改行でつなぐ', () => {
  withTranslation(() => {
    assert.equal(info.actions.A002.bonus, '[JA]Choose one of the following.\n[JA]i) Deploy 1 additional card.\n[JA]ii) Draw 1 Project card.');
  });
});

test('固有名（衛星の形・プラン、ミッション名、数値）は訳さない', () => {
  const seen = withTranslation(() => {
    assert.equal(cardInfo('R001B')?.name, 'HAMMER (MOON)');
    assert.equal(info.missions.M001.name.startsWith('[JA]'), false);
    assert.equal(nameOfNameId('hammer_moon'), 'HAMMER (MOON)');
  });
  assert.ok(![...seen].some((t) => /HAMMER|MOON|LOOP/.test(t)));
});

test('カード名の参照（cardInfo・nameOfNameId・ツールチップの HTML）が訳を受け取る', () => {
  withTranslation(() => {
    assert.equal(cardInfo('P003')?.name, '[JA]Lonesome Rabbit');
    assert.equal(nameOfNameId('lanchester'), '[JA]Lanchester');
    assert.equal(cardInfo('A003')?.name, '[JA]Launch / Turn');
    // 文字を重ねるカード（P・R・T・A）は、名前・効果文・比較の説明がツールチップの本文に出ない（015 §6）
    for (const key of ['P003', 'R001B', 'T001', 'A003']) {
      // 画像の文が小さいとき用の隠し欄（017 §5）と、注記（017 §4）は除いて調べる
      const shown = cardTextHtml(key, () => '').replace(/<div class="pe-tip-readable">.*?<\/div>(<p class="pe-tip-readable-text">.*?<\/p>)?<\/div>/, '').replace(/<ul class="pe-tip-notes">.*<\/ul>/, '');
      assert.doesNotMatch(shown, /Lonesome Rabbit|pe-tip-name|pe-tip-effect|\[JA\]If your|Launch \/ Turn/);
    }
    assert.match(cardTextHtml('T001', () => ''), /Fame by rank/);
  });
});

test('002 の翻訳対象の文がすべて、card-info.js の `_()` から出る（過不足なし）', () => {
  const seen = withTranslation(() => {
    for (const cards of Object.values(info)) {
      for (const card of Object.values(cards)) {
        for (const key of Object.keys(card)) {
          void card[key];
        }
      }
    }
  });
  const expected = new Set(collectStrings(spec).map((s) => s.en));
  assert.deepEqual([...seen].filter((s) => !expected.has(s)), []);
  assert.deepEqual([...expected].filter((s) => !seen.has(s)), []);
});

test('面の文は faceText ?? text。短縮のあるカードは 14 文・17 面だけ', () => {
  assert.equal(faceTextOf({ faceText: 'short', text: 'full' }), 'short');
  assert.equal(faceTextOf({ text: 'full' }), 'full');
  const shortened = Object.entries({ ...info.projects, ...info.satellites }).filter(([, c]) => 'faceText' in c).map(([id]) => id);
  assert.deepEqual(shortened, ['P001', 'P002', 'P004', 'P034', 'P035', 'P038', 'P081', 'R005B', 'R005G', 'R005R', 'R005Y', 'R014', 'R016', 'R017', 'R018', 'R019', 'R020']);
  withTranslation(() => {
    assert.equal(new Set(shortened.map((id) => (info.projects[id] ?? info.satellites[id]).faceText)).size, 14);
    const p038 = faceItems('P038').find((i) => i.id === 'effect');
    assert.equal(p038?.text, info.projects.P038.faceText);
    assert.equal(p038?.group, 'project');
    assert.equal(faceItems('R005B').find((i) => i.id === 'effect')?.group, 'satellite');
    assert.equal(faceItems('P003').find((i) => i.id === 'effect')?.text, info.projects.P003.text);
  });
});

test('ツールチップの欄に全文を出すのは、面が短縮で、翻訳後に全文と違うときだけ', () => {
  assert.equal(showFullText({ faceText: 'a', text: 'b' }), true);
  assert.equal(showFullText({ faceText: 'b', text: 'b' }), false);
  assert.equal(showFullText({ text: 'b' }), false);
  withTranslation(() => {
    const p038 = cardTextHtml('P038', () => '');
    assert.match(p038, /pe-tip-effect/);
    assert.match(p038, /However, it cannot recover/);
    assert.doesNotMatch(cardTextHtml('P003', () => ''), /pe-tip-effect/);
    assert.match(cardTextHtml('R005B', () => ''), /pe-tip-effect/);
  });
  // 日本語のように、面の文と全文が同じ文字列に訳される言語では出さない
  const before = globalThis._;
  globalThis._ = (/** @type {string} */ s) => (s.length > 0 ? 'same' : s);
  try {
    assert.doesNotMatch(cardTextHtml('P038', () => ''), /pe-tip-effect/);
  } finally {
    globalThis._ = before;
  }
});
