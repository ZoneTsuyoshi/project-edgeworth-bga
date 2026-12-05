/**
 * カードの面に重ねる文字を枠に収める縮小率の探索（仕様書 015 §5.1）。DOM に依存しない純粋関数。
 * 文字は `cqw`（カードの幅に比例）で最大の大きさを指定し、枠に収まる最大の縮小率（1 以下）をここで求める。
 * 測る側（card-face-text.js）が、基準の幅の画面外の要素で「この縮小率で収まるか」を答える関数を渡す。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */

/** 縮小率の下限。これより縮めず、枠の中で切る（check:ui が失敗にして知らせる。015 §5.1） */
export const FIT_MIN = 0.4;
/** 二分探索の回数（最大。精度は (1 − FIT_MIN) ÷ 2^8 ≒ 0.0023） */
export const FIT_STEPS = 8;
/**
 * 測るときの枠の縮め方（幅・高さの割合）。基準の幅（1000 px）で測った行の折り返しは、小さく表示したときの文字の送り幅の丸めで
 * わずかにずれることがあるので、そのぶんの余裕を見る。
 */
export const FIT_SLACK = 0.97;

/**
 * 枠に収まる最大の縮小率を二分探索で求める。収まる関数は、縮小率が小さいほど収まりやすい（単調）とみなす。
 * @param {(ratio: number) => boolean} fits 縮小率 ratio（FIT_MIN 以上 1 以下）で枠に収まるか
 * @param {{ min?: number, steps?: number }} [opts]
 * @returns {number} 1（そのまま収まる）〜 min（下限でも収まらない。枠で切る）。小数 3 桁に切り捨て
 */
export function searchFit(fits, { min = FIT_MIN, steps = FIT_STEPS } = {}) {
  if (fits(1)) {
    return 1;
  }
  if (!fits(min)) {
    return min;
  }
  let lo = min;
  let hi = 1;
  for (let i = 0; i < steps; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return Math.floor(lo * 1000) / 1000;
}

/**
 * 文字の層の枠（カードに対する % の { x, y, w, h }）を、測るために縮める（左上は動かさない）。
 * @param {{ x: number, y: number, w: number, h: number }} region
 * @param {number} [slack]
 * @returns {{ x: number, y: number, w: number, h: number }}
 */
export function shrinkRegion(region, slack = FIT_SLACK) {
  return { x: region.x, y: region.y, w: region.w * slack, h: region.h * slack };
}
