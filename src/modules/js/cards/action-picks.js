/**
 * 計画フェイズで 1 人が選ぶアクションカードの枚数（ゲームオプション 106。仕様書 019 §6.4）。カードの説明の出し分けに使う。
 * `GameView.setup` が、カードを作る前に `setActionPicks` を呼ぶ。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */

let picks = 1;

/** @param {number} n 2 なら 2 枚ずつ。それ以外は 1 */
export function setActionPicks(n) {
    picks = n === 2 ? 2 : 1;
}

/** @returns {number} 1 か 2 */
export function actionPicks() {
    return picks;
}
