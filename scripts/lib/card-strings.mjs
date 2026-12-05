// 002 のカードの英語の文（BGA の翻訳の対象）を、生成スクリプト（build-card-info / build-translations-ja）で共有する。
// 翻訳の対象は、プロジェクトカードの名前・効果文、衛星カードの効果文、褒賞の名前・比較の説明、アクションカードの名前・メイン・ボーナスの文。
// `faceText` は、面に重ねる短縮の英語（016 §3）。日本語は 002 の全文の日本語を当てる（016 §4）。
// 衛星の形・プランの名前（HAMMER・MOON など）とミッションの名前（LOOP など）は印刷版でもラテン文字の固有名なので対象にしない。

/** card-info.js の項目名（グループ → 翻訳する項目と、002 の読み取り結果の英語・日本語の項目名の対応） */
export const TRANSLATED_FIELDS = {
  projects: { name: ['nameEn', 'nameJa'], text: ['textEn', 'textJa'], faceText: ['faceEn', 'textJa'] },
  satellites: { text: ['textEn', 'textJa'], faceText: ['faceEn', 'textJa'] },
  rewards: { name: ['nameEn', 'nameJa'], compare: ['compareEn', 'compareJa'] },
  actions: { name: ['nameEn', 'nameJa'], main: ['mainEn', 'mainJa'], bonus: ['bonusEn', 'bonusJa'] },
};

/**
 * 翻訳の単位に分ける。複数行の文は 1 行ずつ `_()` に包む（改行の文字を含む文字列は、抽出された原文と一致しないおそれがあるため）。
 * @param {string} en
 * @returns {string[]}
 */
export function linesOf(en) {
  return en.split('\n');
}

/**
 * @param {ReturnType<typeof import('./card-spec.mjs').readCardSpec>} spec
 * @returns {{ group: string, id: string, field: string, en: string, ja: string }[]} 002 の出現順。1 行 = 1 つの翻訳の単位
 */
export function collectStrings(spec) {
  const out = [];
  for (const [group, fields] of Object.entries(TRANSLATED_FIELDS)) {
    for (const card of /** @type {any[]} */ (spec[/** @type {keyof typeof spec} */ (group)])) {
      for (const [field, [enKey, jaKey]] of Object.entries(fields)) {
        if (!card[enKey]) {
          continue; // 面の短縮の文（faceEn）は、短縮のあるカードだけ
        }
        const en = linesOf(card[enKey]);
        const ja = linesOf(card[jaKey]);
        en.forEach((line, i) => {
          // 行数が合わないときは、最初の行に日本語の全文を入れる（作者が見て直せるように）
          const jaLine = en.length === ja.length ? ja[i] : (i === 0 ? card[jaKey].replaceAll('\n', ' / ') : '');
          out.push({ group, id: card.id, field, en: line, ja: jaLine });
        });
      }
    }
  }
  return out;
}

/** JS の文字列リテラル（`_('…')` の中身）。引用符が要らない側を選ぶ */
export function jsLiteral(/** @type {string} */ s) {
  const esc = (/** @type {string} */ q) => s.replaceAll('\\', '\\\\').replaceAll(q, `\\${q}`);
  if (!s.includes("'")) {
    return `'${esc("'")}'`;
  }
  if (!s.includes('"')) {
    return `"${esc('"')}"`;
  }
  return `'${esc("'")}'`;
}

/** PHP の単一引用符の文字列リテラル */
export function phpLiteral(/** @type {string} */ s) {
  return `'${s.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
}
