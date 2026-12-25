/**
 * 計画フェイズで 2 枚選ぶとき（ゲームオプション 106 の値 2。仕様書 019 §6.1）の選択の判定。純粋関数。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */

/**
 * 押した番号を足す。選んである番号なら取り消す。結果は昇順。
 * @param {number[]} picked
 * @param {number} no
 * @returns {number[]}
 */
export function togglePick(picked, no) {
    return picked.includes(no) ? picked.filter((n) => n !== no) : [...picked, no].sort((a, b) => a - b);
}

/**
 * そのカードを選べない理由。選べる（取り消せる）なら null。
 * 'reusable' = 前のラウンドのカードをもう 1 枚選んでいる、'full' = もう 2 枚選んでいる。両方に当たるときは 'reusable'。
 * @param {number[]} picked
 * @param {number} no
 * @param {number[]} reusable 横向きのまま選べる番号
 * @returns {'reusable' | 'full' | null}
 */
export function plotBlock(picked, no, reusable) {
    if (picked.includes(no)) {
        return null;
    }
    if (reusable.includes(no) && picked.some((n) => reusable.includes(n))) {
        return 'reusable';
    }
    return picked.length >= 2 ? 'full' : null;
}

/**
 * 確定内容（`{action}` か `{actions}`）のアクション番号。どちらも無ければ null。
 * @param {Record<string, any> | null | undefined} choice
 * @returns {number[] | null}
 */
export function choiceActions(choice) {
    if (Array.isArray(choice?.actions)) {
        return choice.actions.map(Number);
    }
    return choice?.action === undefined ? null : [Number(choice.action)];
}
