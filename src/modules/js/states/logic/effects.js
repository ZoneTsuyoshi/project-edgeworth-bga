/**
 * 効果の窓（状態 31）の問いの解釈と、答えの組み立て（011 §6、008 §5）。
 * args（`_private`）: `pending`（`[{ entryId, cardKey }]`）、`questions`、`hand`、`sellValue`。問いは `ORDER` か `EFFECT`。
 * フィールド 8 種: SATELLITE / AREA / DIRECTION / AMOUNT / CARDS / PAIRS / ASSIGNMENT / USE_MODS。クライアントは検証しない（表示の絞り込みのみ）。
 * 最終検証はサーバー（AnswerValidator）が行う。ここの検証は [Use] を押せるかの目安で、サーバーと同じ条件にそろえてある。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import { costWith, entriesOf, intList, jsonParam, payState, syncMods } from './common.js';

/**
 * @typedef {object} Field
 * @property {string} key
 * @property {string} type
 * @property {number} min
 * @property {number} max
 * @property {any[]} candidates
 * @property {any} default
 *
 * @typedef {object} OrderQuestion
 * @property {'ORDER'} type
 * @property {{ entryId: number, cardKey: string, forced: boolean, paysMaya: boolean }[]} entries
 * @property {number[]} defaultOrder
 *
 * @typedef {object} EffectQuestion
 * @property {'EFFECT'} type
 * @property {number} entryId
 * @property {string} cardKey
 * @property {boolean} mandatory
 * @property {{ kind: string, amount?: number, tiers?: Record<string, number>, canPay?: boolean, shortfall?: number, canPayBySelling?: boolean }} cost
 * @property {Field[]} fields
 * @property {Record<string, any>} preview
 * @property {number | null} hostSat 効果を持つカードのある衛星（なければ null）
 *
 * @typedef {OrderQuestion | EffectQuestion} Question
 */

/**
 * @param {any} raw
 * @returns {Field}
 */
function parseField(raw) {
  return {
    key: String(raw.key),
    type: String(raw.type),
    min: Number.parseInt(String(raw.min), 10) || 0,
    max: Number.parseInt(String(raw.max), 10) || 0,
    candidates: Array.isArray(raw.candidates) ? raw.candidates : [],
    default: raw.default ?? null,
  };
}

/**
 * @param {Record<string, any> | null} mine `_private`
 * @returns {{ pending: { entryId: number, cardKey: string }[], questions: Question[], hand: number[], sellValue: number }}
 */
export function parseWindow(mine) {
  /** @type {Question[]} */
  const questions = [];
  for (const q of Array.isArray(mine?.questions) ? mine.questions : []) {
    if (q.type === 'ORDER') {
      questions.push({
        type: 'ORDER',
        entries: (q.entries ?? []).map((/** @type {any} */ e) => ({ entryId: Number.parseInt(String(e.entryId), 10), cardKey: String(e.cardKey), forced: e.forced === true, paysMaya: e.paysMaya === true })),
        defaultOrder: intList(q.defaultOrder),
      });
    } else if (q.type === 'EFFECT') {
      questions.push({
        type: 'EFFECT',
        entryId: Number.parseInt(String(q.entryId), 10),
        cardKey: String(q.cardKey),
        mandatory: q.mandatory === true,
        cost: q.cost ?? { kind: 'NONE' },
        fields: (q.fields ?? []).map(parseField),
        preview: q.preview ?? {},
        hostSat: q.hostSat === null || q.hostSat === undefined ? null : Number.parseInt(String(q.hostSat), 10),
      });
    }
  }
  return {
    pending: (Array.isArray(mine?.pending) ? mine.pending : []).map((/** @type {any} */ p) => ({ entryId: Number.parseInt(String(p.entryId), 10), cardKey: String(p.cardKey) })),
    questions,
    hand: intList(mine?.hand),
    sellValue: Number.parseInt(String(mine?.sellValue), 10) || 0,
  };
}

/**
 * 待機表示: 公開の `waiting` を「誰が・どのカード」に整える（自分を除く）。
 * @param {any} waiting
 * @param {number | null} me
 * @returns {{ playerId: number, sources: string[] }[]}
 */
export function parseWaiting(waiting, me) {
  return (Array.isArray(waiting) ? waiting : [])
    .map((/** @type {any} */ w) => ({ playerId: Number.parseInt(String(w.player_id), 10), sources: (Array.isArray(w.sources) ? w.sources : []).map(String) }))
    .filter((/** @type {{ playerId: number }} */ w) => w.playerId !== me);
}

// ---- 順序（ORDER） ----

/**
 * 順序を 1 つ動かす。direction は -1（上）/ 1（下）/ 'top'（先頭）。
 * @param {number[]} order
 * @param {number} entryId
 * @param {-1 | 1 | 'top'} direction
 * @returns {number[]}
 */
export function moveEntry(order, entryId, direction) {
  const index = order.indexOf(entryId);
  if (index < 0) {
    return order;
  }
  const next = [...order];
  next.splice(index, 1);
  const to = direction === 'top' ? 0 : Math.max(0, Math.min(order.length - 1, index + direction));
  next.splice(to, 0, entryId);
  return next;
}

/**
 * 初期の並び（デフォルトの順。007 §6-3）。entries に含まれる ID だけを、足りなければ entries の並びで補う。
 * @param {OrderQuestion} q
 * @returns {number[]}
 */
export function initialOrder(q) {
  const ids = q.entries.map((e) => e.entryId);
  const order = q.defaultOrder.filter((id) => ids.includes(id));
  return [...order, ...ids.filter((id) => !order.includes(id))];
}

// ---- 1 件ずつの表示（014 §5.1） ----

/**
 * 問いの識別子（注目中の問いを覚える鍵）。EFFECT は entryId、ORDER は組の entryId の並び。
 * @param {Question} q
 * @returns {string}
 */
export function questionKey(q) {
  return q.type === 'ORDER' ? `o:${q.entries.map((e) => e.entryId).join(',')}` : `e:${q.entryId}`;
}

/**
 * 注目する問い。前回の注目が今の問いに残っていれば維持、無ければ先頭（ORDER があればそれ）。問いが無ければ null。
 * @param {Question[]} questions
 * @param {string | null | undefined} prev 前回の注目（questionKey）
 * @returns {string | null}
 */
export function pickFocus(questions, prev) {
  const keys = questions.map(questionKey);
  if (typeof prev === 'string' && keys.includes(prev)) {
    return prev;
  }
  const order = questions.find((q) => q.type === 'ORDER');
  return order !== undefined ? questionKey(order) : (keys[0] ?? null);
}

/**
 * 待ち列（未解決の問いの発生源のカード）に並べる問い。EFFECT が 2 件以上のときだけ（1 件・ORDER は出さない）。
 * @param {Question[]} questions
 * @returns {EffectQuestion[]}
 */
export function queueQuestions(questions) {
  const effects = /** @type {EffectQuestion[]} */ (questions.filter((q) => q.type === 'EFFECT'));
  return effects.length >= 2 && questions.every((q) => q.type === 'EFFECT') ? effects : [];
}

/** 数値の入力を選択肢のボタンにする上限（これを超えると [−] 値 [+]） */
export const NUMBER_BUTTONS_MAX = 8;

/**
 * 候補の無い数値（AMOUNT）の入力の形。値が 8 通り以下なら選択肢の一覧（昇順）、それより多ければ null（[−] 値 [+]）。
 * @param {Field} field
 * @returns {number[] | null}
 */
export function numberChoices(field) {
  if (field.max < field.min) {
    return [];
  }
  if (field.max - field.min + 1 > NUMBER_BUTTONS_MAX) {
    return null;
  }
  return Array.from({ length: field.max - field.min + 1 }, (_unused, i) => field.min + i);
}

/**
 * [−] / [+] の押した後の値（範囲に収める。値が無いときは下限から）。
 * @param {number | null | undefined} value
 * @param {1 | -1} delta
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function stepNumber(value, delta, min, max) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return min;
  }
  return Math.max(min, Math.min(max, Number(value) + delta));
}

/**
 * 文の先頭を小文字にする（`${todo}` はタイトルの途中に入る。先頭が数字・記号ならそのまま）。
 * @param {string} text
 * @returns {string}
 */
export function lowerFirst(text) {
  return text === '' ? text : text.charAt(0).toLowerCase() + text.slice(1);
}

/**
 * 付け替えで決めた移動（もとの置き先と違うカード）。カード番号順。
 * @param {Record<string, any>} assignment 今の割り当て（カード番号 → 衛星 ID）
 * @param {any[]} candidates もとの割り当て（`{ card, sat }`）
 * @returns {{ card: number, from: number, to: number }[]}
 */
export function assignmentMoves(assignment, candidates) {
  return candidates
    .map((c) => ({ card: Number(c.card), from: Number(c.sat), to: Number(entriesOf(assignment).find(([card]) => Number(card) === Number(c.card))?.[1] ?? c.sat) }))
    .filter((m) => m.from !== m.to)
    .sort((a, b) => a.card - b.card);
}

// ---- フィールド ----

/**
 * フィールドの初期値。候補が 1 つしかない必須の選択は、その候補を初期値にする。
 * @param {Field} field
 * @returns {any}
 */
export function fieldDefault(field) {
  switch (field.type) {
    case 'SATELLITE':
    case 'AREA':
    case 'DIRECTION':
    case 'AMOUNT':
      if (field.default !== null && field.default !== undefined) {
        return field.default;
      }
      return field.candidates.length === 1 ? field.candidates[0] : null;
    case 'CARDS':
    case 'USE_MODS':
      return [];
    case 'PAIRS':
      return field.min >= 1 && field.candidates.length === 1 && field.max === 1 ? [field.candidates[0]] : [];
    case 'ASSIGNMENT':
      return { ...(field.default ?? {}) };
    default:
      return null;
  }
}

/**
 * 問いの初期値（フィールドの key → 値）。
 * @param {EffectQuestion} q
 * @returns {Record<string, any>}
 */
export function initialValues(q) {
  return Object.fromEntries(q.fields.map((f) => [f.key, fieldDefault(f)]));
}

/**
 * @param {any} a
 * @param {any} b
 * @returns {boolean}
 */
function same(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * フィールド 1 つが答えとして足りているか（サーバーの AnswerValidator と同じ条件）。
 * @param {Field} field
 * @param {any} value
 * @returns {{ ok: boolean, reason?: string }}
 */
export function validateField(field, value) {
  switch (field.type) {
    case 'SATELLITE':
    case 'AREA':
    case 'DIRECTION':
      return value !== null && value !== undefined && field.candidates.some((c) => String(c) === String(value)) ? { ok: true } : { ok: false, reason: 'choose' };
    case 'AMOUNT': {
      if (value === null || value === undefined || !Number.isInteger(Number(value))) {
        return { ok: false, reason: 'choose' };
      }
      const n = Number(value);
      if (field.candidates.length > 0) {
        return field.candidates.some((c) => Number(c) === n) ? { ok: true } : { ok: false, reason: 'notAllowed' };
      }
      return n >= field.min && n <= field.max ? { ok: true } : { ok: false, reason: 'range' };
    }
    case 'CARDS':
    case 'USE_MODS': {
      const list = Array.isArray(value) ? value : [];
      const unique = new Set(list.map(String)).size === list.length;
      const inCandidates = list.every((v) => field.candidates.some((c) => String(c) === String(v)));
      return unique && inCandidates && list.length >= field.min && list.length <= field.max ? { ok: true } : { ok: false, reason: 'count' };
    }
    case 'PAIRS': {
      const list = Array.isArray(value) ? value : [];
      const inCandidates = list.every((v) => field.candidates.some((c) => same(c, v)));
      return inCandidates && list.length >= field.min && list.length <= field.max ? { ok: true } : { ok: false, reason: 'count' };
    }
    case 'ASSIGNMENT':
      return value !== null && typeof value === 'object' ? { ok: true } : { ok: false, reason: 'choose' };
    default:
      return { ok: false, reason: 'unknown' };
  }
}

/**
 * 問い全体の答えとして足りているか。
 * @param {EffectQuestion} q
 * @param {Record<string, any>} values
 * @returns {{ ok: boolean, reason?: string, key?: string }}
 */
export function validateQuestion(q, values) {
  for (const f of q.fields) {
    const r = validateField(f, values[f.key]);
    if (!r.ok) {
      return { ...r, key: f.key };
    }
  }
  return { ok: true };
}

/**
 * 送信する fields（key → 値）。
 * 数値の候補は数値、衛星 ID と区域も数値、方向は文字列のまま。PAIRS・CARDS は配列。ASSIGNMENT はカード番号 → 衛星 ID。
 * @param {EffectQuestion} q
 * @param {Record<string, any>} values
 * @returns {Record<string, any>}
 */
export function answerFields(q, values) {
  /** @type {Record<string, any>} */
  const out = {};
  for (const f of q.fields) {
    const v = values[f.key];
    if (f.type === 'CARDS') {
      out[f.key] = intList(v);
    } else if (f.type === 'USE_MODS') {
      out[f.key] = (Array.isArray(v) ? v : []).map(String);
    } else if (f.type === 'PAIRS') {
      out[f.key] = Array.isArray(v) ? v : [];
    } else if (f.type === 'ASSIGNMENT') {
      out[f.key] = Object.fromEntries(entriesOf(v).map(([card, sat]) => [card, Number.parseInt(String(sat), 10)]));
    } else if (f.type === 'DIRECTION') {
      out[f.key] = String(v);
    } else {
      out[f.key] = Number.parseInt(String(v), 10);
    }
  }
  return out;
}

/**
 * actUseEffect に送る引数。fields は JSON 文字列。
 * @param {EffectQuestion} q
 * @param {Record<string, any>} values
 * @param {number[]} sell
 * @returns {Record<string, unknown>}
 */
export function useEffectArgs(q, values, sell) {
  /** @type {Record<string, unknown>} */
  const args = { entryId: q.entryId, fields: jsonParam(answerFields(q, values)) ?? '{}' };
  if (sell.length > 0) {
    args.sell = sell;
  }
  return args;
}

// ---- 直接選択（衛星カード・盤面のコマ・手札を押して選ぶ） ----

/**
 * CARDS フィールドの候補がすべて自分の手札にあるか（そうなら手札のカードを直接押して選べる）。
 * 一部でも手札に無い（配備済み・山札・捨て札など）ときは false で、カードの一覧（CardPicker）から選ぶ。
 * @param {Field} field
 * @param {number[]} hand
 * @returns {boolean}
 */
export function cardsInHand(field, hand) {
  return field.type === 'CARDS' && field.candidates.length > 0 && field.candidates.every((c) => hand.includes(Number(c)));
}

/**
 * 手札を押して選んだ結果を、上限（max 枚）に収める。単一（max = 1）は入れ替え、複数は上限を超える追加を無視する（選択は変えない）。
 * @param {number[]} prev 今の選択
 * @param {number[]} next 押した後の選択（HandView が出した並び）
 * @param {number} max
 * @returns {number[]}
 */
export function clampSelection(prev, next, max) {
  if (max <= 0 || next.length <= max) {
    return next;
  }
  return max === 1 ? next.slice(-1) : prev;
}

/**
 * SATELLITE フィールドの、衛星カードに出す選択の状態（候補だけが対象。選んでいる衛星は selected）。
 * @param {Field} field
 * @param {any} value 今の選択
 * @returns {Map<number, 'selectable' | 'selected'>}
 */
export function satellitePicks(field, value) {
  return new Map(field.candidates.map((c) => [Number(c), value !== null && value !== undefined && String(value) === String(c) ? 'selected' : 'selectable']));
}

/**
 * 問いの対象として強調する衛星（盤面のコマと衛星カード）。効果を持つカードのある衛星。
 * 問い自身が衛星を選ぶ（SATELLITE）か付け替える（ASSIGNMENT）ときは、強調が選択の枠とまぎれるので null。
 * @param {EffectQuestion} q
 * @returns {number | null}
 */
export function subjectSatellite(q) {
  if (q.hostSat === null || !Number.isInteger(q.hostSat) || q.fields.some((f) => f.type === 'SATELLITE' || f.type === 'ASSIGNMENT')) {
    return null;
  }
  return q.hostSat;
}

// ---- 付け替え（ASSIGNMENT。P022 ジャグラー） ----

/** 衛星 1 機に配備できるカードの枚数（サーバーの ProjectCardRepository::MAX_DEPLOYED と同じ。最終検証はサーバー） */
export const MAX_DEPLOYED = 4;

/**
 * 今の割り当て（カード番号 → 衛星 ID）を、衛星ごとのカードの並び（番号順）にする。
 * @param {Record<string, any>} assignment
 * @param {number[]} sats
 * @returns {Map<number, number[]>}
 */
export function assignmentLayout(assignment, sats) {
  /** @type {Map<number, number[]>} */
  const layout = new Map(sats.map((s) => [s, []]));
  for (const [card, sat] of entriesOf(assignment)) {
    layout.get(Number(sat))?.push(Number(card));
  }
  for (const list of layout.values()) {
    list.sort((a, b) => a - b);
  }
  return layout;
}

/**
 * カードを別の衛星へ付け替える（もとの割り当ては変えない）。置き先がいっぱい（4 枚）のとき、衛星の候補でないときは変えない。
 * @param {Record<string, any>} assignment
 * @param {number} card
 * @param {number} sat
 * @param {number[]} sats 置き先にできる衛星
 * @returns {Record<string, any>}
 */
export function moveCard(assignment, card, sat, sats) {
  if (!sats.includes(sat) || !(String(card) in assignment)) {
    return assignment;
  }
  if (Number(assignment[card]) !== sat && assignmentLayout(assignment, sats).get(sat)?.length === MAX_DEPLOYED) {
    return assignment;
  }
  return { ...assignment, [card]: sat };
}

/**
 * カードを選んだあと、置き先として押せる衛星。いっぱい（4 枚）の衛星は選べない（今そこにある自分自身は選べる）。
 * 付け替えは配備ではないので、配備できない衛星（P033）も選べる（FAQ 行 55・102）。
 * @param {Record<string, any>} assignment
 * @param {number} card
 * @param {number[]} sats
 * @returns {Map<number, 'selectable' | 'selected' | 'blocked'>}
 */
export function moveTargets(assignment, card, sats) {
  const layout = assignmentLayout(assignment, sats);
  return new Map(sats.map((sat) => {
    if (Number(assignment[card]) === sat) {
      return [sat, 'selected'];
    }
    return [sat, (layout.get(sat)?.length ?? 0) >= MAX_DEPLOYED ? 'blocked' : 'selectable'];
  }));
}

// ---- 代価と売却 ----

/**
 * 払うマヤ。PAY_MAYA は固定額、PAY_MAYA_TIER は選んだ段階（フィールド `tier` の値。なければ最安）。手札を捨てる代価は 0。
 * @param {EffectQuestion} q
 * @param {Record<string, any>} values
 * @returns {number}
 */
export function mayaToPay(q, values) {
  return costToPay(q, values) + deployPairsCost(q, values);
}

/**
 * 配備の組（PAIRS、kind: deploy）のコストの合計（サーバーの preview の値の加算。同じ衛星への 2 枚目は見積もり）。
 * @param {EffectQuestion} q
 * @param {Record<string, any>} values
 * @returns {number}
 */
function deployPairsCost(q, values) {
  if (q.preview.costs === undefined) {
    return 0;
  }
  return chosenPairCosts(q, values).reduce((sum, c) => sum + c, 0);
}

/**
 * 選んでいる組（PAIRS の値の並び）ごとの、今オンにしている起動の修正を引いたコスト（サーバーの preview の値 + `costWith`）。
 * 使う起動の修正は、同じ鍵を 2 枚に使えない。答えの組の順に、それを使える最初の組へ割り当てる（サーバーの plan() と同じ）。
 * preview に無い組は null。R09（preview.costs）と R11（preview.links）の両方。
 * @param {EffectQuestion} q
 * @param {Record<string, any>} values
 * @returns {(number | null)[]}
 */
export function chosenPairCosts(q, values) {
  const modsField = q.fields.find((f) => f.type === 'USE_MODS');
  const chosen = modsField === undefined ? [] : (Array.isArray(values[modsField.key]) ? values[modsField.key].map(String) : []);
  const used = new Set();
  /** @type {(number | null)[]} */
  const out = [];
  for (const f of q.fields.filter((x) => x.type === 'PAIRS')) {
    for (const pair of Array.isArray(values[f.key]) ? values[f.key] : []) {
      const row = pairRow(q.preview, pair);
      if (row === undefined) {
        out.push(null);
        continue;
      }
      const keys = (row.useMods?.options ?? []).map((/** @type {{ hostKey: string }} */ o) => o.hostKey).filter((/** @type {string} */ k) => chosen.includes(k) && !used.has(k));
      keys.forEach((/** @type {string} */ k) => used.add(k));
      out.push(costWith(Number(row.cost), row.useMods ?? null, keys));
    }
  }
  return out;
}

/**
 * 組の preview の行（R09 は [カード, 衛星]、R11 は [衛星, 区域]）。
 * @param {Record<string, any>} preview
 * @param {[number, number]} pair
 * @returns {any}
 */
function pairRow(preview, pair) {
  if (preview.costs !== undefined) {
    return preview.costs.find((/** @type {any} */ c) => Number(c.card) === Number(pair[0]) && Number(c.sat) === Number(pair[1]));
  }
  if (preview.links !== undefined) {
    return preview.links.find((/** @type {any} */ l) => Number(l.sat) === Number(pair[0]) && Number(l.cell) === Number(pair[1]));
  }
  return undefined;
}

/**
 * @param {EffectQuestion} q
 * @param {Record<string, any>} values
 * @returns {number}
 */
function costToPay(q, values) {
  const cost = q.cost;
  if (cost.kind === 'PAY_MAYA') {
    return cost.amount ?? 0;
  }
  if (cost.kind === 'PAY_MAYA_TIER') {
    const tiers = Object.keys(cost.tiers ?? {}).map(Number);
    const chosen = values.tier === null || values.tier === undefined ? NaN : Number(values.tier);
    if (tiers.includes(chosen)) {
      return chosen;
    }
    return tiers.length === 0 ? 0 : Math.min(...tiers);
  }
  return 0;
}

/**
 * 答えが使う手札（売却に使えない）。CARDS、PAIRS（配備のカード = 組の先頭）、ASSIGNMENT は手札を使わない。
 * @param {EffectQuestion} q
 * @param {Record<string, any>} values
 * @returns {number[]}
 */
export function reservedCards(q, values) {
  /** @type {number[]} */
  const ids = [];
  for (const f of q.fields) {
    if (f.type === 'CARDS') {
      ids.push(...intList(values[f.key]));
    } else if (f.type === 'PAIRS' && q.preview.costs !== undefined) {
      for (const pair of Array.isArray(values[f.key]) ? values[f.key] : []) {
        ids.push(Number(pair[0]));
      }
    }
  }
  return ids;
}

/**
 * [Use] で売却が必要な枚数（不足分 ÷ 売却額の切り上げ）。売っても届かないときは null。
 * @param {EffectQuestion} q
 * @param {Record<string, any>} values
 * @param {{ maya: number, price: number, hand: number[] }} ctx
 * @returns {number | null}
 */
export function salesNeeded(q, values, ctx) {
  const reserved = reservedCards(q, values);
  const pay = payState(mayaToPay(q, values), { maya: ctx.maya, price: ctx.price, sellable: ctx.hand.filter((id) => !reserved.includes(id)).length });
  return pay.kind === 'short' ? null : pay.need;
}

/**
 * 組（PAIRS）の表示用の分類。deploy = [カード番号, 衛星 ID]、link = [衛星 ID, 区域]、other = 不明。
 * @param {Record<string, any>} preview
 * @returns {'deploy' | 'link' | 'other'}
 */
export function pairKind(preview) {
  if (preview.costs !== undefined) {
    return 'deploy';
  }
  if (preview.links !== undefined) {
    return 'link';
  }
  return 'other';
}

/**
 * 組のコスト（サーバーが preview に入れたもの）。
 * @param {Record<string, any>} preview
 * @param {[number, number]} pair
 * @returns {number | null}
 */
export function pairCost(preview, pair) {
  const kind = pairKind(preview);
  if (kind === 'deploy') {
    const row = preview.costs.find((/** @type {any} */ c) => Number(c.card) === Number(pair[0]) && Number(c.sat) === Number(pair[1]));
    return row === undefined ? null : Number(row.cost);
  }
  if (kind === 'link') {
    const row = preview.links.find((/** @type {any} */ l) => Number(l.sat) === Number(pair[0]) && Number(l.cell) === Number(pair[1]));
    return row === undefined ? null : Number(row.cost);
  }
  return null;
}

// ---- 効果の問い（R09・R11）の起動の修正（USE_MODS。014 §5.1 の追補 I-27） ----

/** 起動の修正の既定を入れた組の印を values に持つキー（欄の key と重ならない） */
const MODS_FOR = '_modsFor';

/**
 * 今の入力で決まっている「組」の起動の修正。R09 は選んだ (カード, 衛星) の組（preview.costs の各行の useMods）、
 * R11 は (衛星, 区域) の組（preview.links の各行の useMods。区域だけの欄・組の欄・候補が 1 つのどれでも）。
 * 複数の組（R005 の 2 枚）は、options を鍵でまとめる（`all` は使わない）。組が決まっていなければ key = null。
 * @param {EffectQuestion} q
 * @param {Record<string, any>} values
 * @returns {{ key: string | null, mods: import('./common.js').ModsInfo | null }}
 */
export function questionMods(q, values) {
  /** @type {{ key: string, mods: import('./common.js').ModsInfo | null }[]} */
  const rows = [];
  const list = (/** @type {any} */ v) => (Array.isArray(v) ? v : []);
  const pairsField = q.fields.find((f) => f.type === 'PAIRS');
  if (q.preview.costs !== undefined && pairsField !== undefined) {
    for (const pair of list(values[pairsField.key])) {
      const row = q.preview.costs.find((/** @type {any} */ c) => Number(c.card) === Number(pair[0]) && Number(c.sat) === Number(pair[1]));
      rows.push({ key: `${pair[0]}:${pair[1]}`, mods: row?.useMods ?? null });
    }
  } else if (q.preview.links !== undefined) {
    const links = /** @type {any[]} */ (q.preview.links);
    const areaField = q.fields.find((f) => f.type === 'AREA');
    const pair = pairsField === undefined ? undefined : list(values[pairsField.key])[0];
    let row;
    if (pair !== undefined) {
      row = links.find((l) => Number(l.sat) === Number(pair[0]) && Number(l.cell) === Number(pair[1]));
    } else if (areaField !== undefined) {
      const cell = values[areaField.key];
      row = cell === null || cell === undefined ? undefined : links.find((l) => Number(l.cell) === Number(cell));
    } else if (pairsField === undefined && links.length === 1) {
      row = links[0];
    }
    if (row !== undefined) {
      rows.push({ key: `${row.sat}:${row.cell}`, mods: row.useMods ?? null });
    }
  }
  if (rows.length === 0) {
    return { key: null, mods: null };
  }
  const key = rows.map((r) => r.key).join('|');
  const found = rows.flatMap((r) => (r.mods === null ? [] : [r.mods]));
  if (found.length === 0) {
    return { key, mods: null };
  }
  if (rows.length === 1) {
    return { key, mods: found[0] };
  }
  const options = [...new Map(found.flatMap((m) => m.options).map((o) => [o.hostKey, o])).values()];
  return { key, mods: { options, all: found.reduce((sum, m) => sum + m.all, 0) } };
}

/**
 * 組が決まったとき（選び直したとき）に、起動の修正の既定（下がるものはオン）を values の USE_MODS の欄へ入れ直す。
 * 同じ組の再描画では、プレイヤーがオフにしたものを保つ（`syncMods`）。USE_MODS の欄が無い問いは何もしない。
 * @param {EffectQuestion} q
 * @param {Record<string, any>} values
 * @returns {{ mods: import('./common.js').ModsInfo | null, chosen: string[] }} 今の組の修正と、使う宿主の鍵
 */
export function syncQuestionMods(q, values) {
  const field = q.fields.find((f) => f.type === 'USE_MODS');
  if (field === undefined) {
    return { mods: null, chosen: [] };
  }
  const { key, mods } = questionMods(q, values);
  const sel = { useMods: Array.isArray(values[field.key]) ? values[field.key].map(String) : [], modsFor: values[MODS_FOR] ?? null };
  syncMods(sel, key, mods);
  values[field.key] = sel.useMods;
  values[MODS_FOR] = sel.modsFor;
  return { mods, chosen: sel.useMods };
}
