// 作者の CSV（data/ai/csv/）の読み込み。引用符・引用符内の改行と区切り（,）に対応する最小の実装。
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const s = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"') {
        if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

/** プロジェクトカードの CSV 3 本を読み、card_no（P001 形）→ 行 の表を返す */
export async function readProjectCsv(dataDir) {
  const byNo = new Map();
  for (const f of ['crew', 'device', 'software']) {
    const rows = parseCsv(await readFile(path.join(dataDir, 'ai/csv', `${f}.csv`), 'utf8'));
    for (const r of rows) {
      if (!/^P\d{3}$/.test(r.card_no)) continue;
      if (byNo.has(r.card_no)) throw new Error(`CSV に ${r.card_no} が重複しています`);
      byNo.set(r.card_no, { cardNo: r.card_no, imageName: r.image_name, fuel: Number(r.power), name: r.name, source: f });
    }
  }
  return byNo;
}
