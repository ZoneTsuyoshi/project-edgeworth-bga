// 002（カードデータ仕様）の英語名・数値・効果文を、クライアント（拡大表示のテキストパネルと配備カードのチップ）用の
// `src/modules/js/cards/card-info.js` に書き出す（仕様書 012 §4.6、§8.2）。日本語の文は出さない（カード画像に印刷されている）。
// 名前・効果文などの英語の文は、BGA の翻訳の対象にするため、ゲッターの中の `_('…')` として出す（参照のたび = 描画時に訳される）。
// サーバー（通知の i18n）側の登録として、同じ文を `clienttranslate()` で並べた PHP も出す（src/modules/php/Material/CardTextMarks.php）。
// 実行: npm run build:card-info（生成） / npm run check:card-info（docs と一致するかの検査。lint に含む）
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readCardSpec } from './lib/card-spec.mjs';
import { TRANSLATED_FIELDS, collectStrings, jsLiteral, linesOf, phpLiteral } from './lib/card-strings.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'src/modules/js/cards/card-info.js');
const OUT_PHP = path.join(ROOT, 'src/modules/php/Material/CardTextMarks.php');

const specOf = () => readCardSpec(path.join(ROOT, 'docs/specs/002-card-data.md'));

/** 翻訳する項目の値。複数行は 1 行ずつ `_()` に包んで改行でつなぐ */
function translated(/** @type {string} */ en) {
  const lines = linesOf(en).map((l) => `_(${jsLiteral(l)})`);
  return lines.length === 1 ? lines[0] : `[${lines.join(', ')}].join('\\n')`;
}

export function buildSource() {
  const spec = specOf();
  const byId = (list, pick) => Object.fromEntries(list.map((c) => [c.id, pick(c)]));
  const info = {
    projects: byId(spec.projects, (c) => ({
      nameId: c.nameId, name: c.nameEn, type: c.type, cost: c.cost, fame: c.fame, fuelSlots: c.fuelSlots,
      timing: c.timing, kind: c.effectKind, active: c.activeCondition, text: c.textEn,
      ...(c.faceEn ? { faceText: c.faceEn } : {}),
    })),
    satellites: byId(spec.satellites, (c) => ({
      nameId: c.nameId, shape: c.shape, plan: c.plan, color: c.color, launchCost: c.launchCost, fame: c.fame, fuelSlots: c.fuelSlots,
      timing: c.timing, kind: c.effectKind, active: c.activeCondition, text: c.textEn,
      ...(c.faceEn ? { faceText: c.faceEn } : {}),
    })),
    rewards: byId(spec.rewards, (c) => ({ name: c.nameEn, compare: c.compareEn, points: c.points })),
    missions: byId(spec.missions, (c) => ({ name: c.name, fameEasy: c.fameEasy, fameFull: c.fameFull })),
    actions: byId(spec.actions, (c) => ({ numeral: c.numeral, name: c.nameEn, main: c.mainEn, bonus: c.bonusEn })),
  };
  const lines = [
    '// 自動生成: scripts/build-card-info.mjs（npm run build:card-info）。編集しない。元は docs/specs/002-card-data.md（英語名・数値・英語の効果文）。',
    '// 名前・効果文などの英語の文は BGA の翻訳の対象（ゲッターの中の `_()`。参照のたびに訳す = 描画時。文中の [Maya] などの印は訳でも残す）。',
    'export const CARD_INFO = {',
  ];
  for (const [group, cards] of Object.entries(info)) {
    lines.push(` ${JSON.stringify(group)}: {`);
    const translatedKeys = Object.keys(TRANSLATED_FIELDS[group] ?? {});
    const ids = Object.keys(cards);
    ids.forEach((id, n) => {
      lines.push(`  ${JSON.stringify(id)}: {`);
      const entries = Object.entries(cards[id]);
      entries.forEach(([key, value], k) => {
        const comma = k < entries.length - 1 ? ',' : '';
        if (translatedKeys.includes(key)) {
          lines.push(`   get ${key}() { return ${translated(value)}; }${comma}`);
        } else {
          lines.push(`   ${JSON.stringify(key)}: ${JSON.stringify(value)}${comma}`);
        }
      });
      lines.push(`  }${n < ids.length - 1 ? ',' : ''}`);
    });
    lines.push(' },');
  }
  lines.push('};', '');
  return lines.join('\n');
}

/** サーバー側の登録（通知の i18n の引数をクライアントで訳せるようにする）。同じ文は 1 回だけ並べる */
export function buildPhpSource() {
  const strings = [...new Set(collectStrings(specOf()).map((s) => s.en))];
  return `<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

// 自動生成: scripts/build-card-info.mjs（npm run build:card-info）。編集しない。元は docs/specs/002-card-data.md。

declare(strict_types=1);

namespace Bga\\Games\\projectedgeworth\\Material;

/**
 * カードの名前・効果文の英語（BGA の翻訳の対象）。クライアント側（card-info.js）で翻訳の関数に通すのと同じ文を \`clienttranslate()\` で登録する。
 * 通知の \`i18n\` に入れるカード名（\`Notices\`）の原文を、翻訳の辞書に載せるためのもの。実行時には使わない。
 * 1 行が長くなるため phpcs の行長検査から除外している（phpcs.xml.dist）。
 */
final class CardTextMarks
{
    /** @return list<string> */
    public static function all(): array
    {
        return [
${strings.map((s) => `            clienttranslate(${phpLiteral(s)}),`).join('\n')}
        ];
    }
}
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const outputs = [[OUT, buildSource()], [OUT_PHP, buildPhpSource()]];
  if (process.argv.includes('--check')) {
    for (const [file, source] of outputs) {
      let current = '';
      try {
        current = readFileSync(file, 'utf8');
      } catch {
        // 無ければ不一致として扱う
      }
      if (current !== source) {
        console.error(`${path.relative(ROOT, file)} が 002 と一致しません。npm run build:card-info で再生成してください。`);
        process.exit(1);
      }
    }
    console.log('check-card-info: OK');
  } else {
    for (const [file, source] of outputs) {
      writeFileSync(file, source);
      console.log(`card-info: ${path.relative(ROOT, file)}（${source.length} 文字）`);
    }
  }
}
