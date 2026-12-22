// 仕様書 017（カードのツールチップ）の表を読む。欄の語（§3）、注記（§4-2）、全カードの判断（§4-3）。
// 翻訳の対応表（build-translations-ja）と、card-notes.js が仕様書どおりかのテストで共有する。
import { readFileSync } from 'node:fs';

/** 表の行を、セルの配列にする（区切りの行は除く） */
function tableRows(/** @type {string} */ section) {
  return section.split('\n')
    .filter((l) => l.startsWith('|') && !/^\|[\s|:-]+\|$/.test(l))
    .map((l) => l.slice(1, -1).split('|').map((c) => c.trim()));
}

/** 見出し（`### 3.` など）から次の見出しまで */
function sectionOf(/** @type {string} */ text, /** @type {string} */ heading) {
  const from = text.indexOf(`\n${heading}`);
  if (from < 0) {
    throw new Error(`仕様書 017 に見出し「${heading}」が無い`);
  }
  const rest = text.slice(from + 1);
  const next = rest.slice(1).search(/\n#{2,4} /);
  return next < 0 ? rest : rest.slice(0, next + 1);
}

/** 「P013 P023」「T001〜T024」をカードのキーの並びにする */
function expandIds(/** @type {string} */ cell) {
  return cell.split(/\s+/).filter(Boolean).flatMap((token) => {
    const m = /^([A-Z])(\d{3})〜[A-Z](\d{3})$/.exec(token);
    if (m === null) {
      return [token];
    }
    const [, letter, from, to] = m;
    return Array.from({ length: Number(to) - Number(from) + 1 }, (_, i) => `${letter}${String(Number(from) + i).padStart(3, '0')}`);
  });
}

/**
 * @param {string} file docs/specs/017-card-tooltips.md
 */
export function readTooltipSpec(file) {
  const text = readFileSync(file, 'utf8');
  const code = (/** @type {string} */ s) => s.replaceAll('`', '');
  const labels = tableRows(sectionOf(text, '### 3. ')).slice(1)
    .map(([value, before, en, ja]) => ({ value: code(value), before, en, ja }));
  const notes = tableRows(sectionOf(text, '#### 4-2. ')).slice(1)
    .map(([id, en, ja, cards]) => ({ id: code(id), en, ja, cards: expandIds(cards) }));
  const cards = tableRows(sectionOf(text, '#### 4-3. ')).slice(1)
    .map(([card, , list]) => ({ key: card.replace(/（.*$/, ''), notes: list === 'なし' ? [] : [...list.matchAll(/`([A-Z_]+)`/g)].map((m) => m[1]) }));
  return { labels, notes, cards };
}
