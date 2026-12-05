// 文字を重ねる領域（card-regions.js）の生成。道具の定数（geometry.mjs）と、褒賞・アクションの文字の範囲の測定値
// （scripts/data/bga-card-text-extents.json）だけから作る純粋な関数なので、data/ 無しでも --check で一致を検査できる。
import {
  ACTION_REGIONS_MM, CARD_MM, PROJECT_REGIONS_MM, REWARD_REGIONS_MM, SAT_MM, SAT_REGIONS_MM, regionPct, rewardOverride,
} from './geometry.mjs';

/** @param {{reward: Record<string, {name: number[]|null, compare: number[]|null}>, action?: Record<string, object>}} extents */
export function buildRegions(extents) {
  const rewardOverrides = {};
  for (const [key, ink] of Object.entries(extents.reward ?? {})) {
    const o = {};
    const n = rewardOverride(REWARD_REGIONS_MM.name, ink.name);
    const c = rewardOverride(REWARD_REGIONS_MM.compare, ink.compare);
    if (n) o.name = regionPct(n, CARD_MM);
    if (c) o.compare = regionPct(c, CARD_MM);
    if (Object.keys(o).length) rewardOverrides[key] = o;
  }
  return {
    project: { name: regionPct(PROJECT_REGIONS_MM.name, CARD_MM), effect: regionPct(PROJECT_REGIONS_MM.effect, CARD_MM) },
    satellite: { effect: regionPct(SAT_REGIONS_MM.effect, SAT_MM) },
    reward: { name: regionPct(REWARD_REGIONS_MM.name, CARD_MM), compare: regionPct(REWARD_REGIONS_MM.compare, CARD_MM) },
    rewardOverrides,
    action: Object.fromEntries(Object.entries(ACTION_REGIONS_MM).map(([k, v]) => [k, regionPct(v, CARD_MM)])),
  };
}

/** 領域の矩形（mm）。確認用の一覧の枠の描画に使う */
export function regionRectsMm(key, extents) {
  const head = key[0];
  if (head === 'P') return Object.values(PROJECT_REGIONS_MM);
  if (head === 'R') return Object.values(SAT_REGIONS_MM);
  if (head === 'A') return Object.values(ACTION_REGIONS_MM);
  const ink = extents.reward?.[key] ?? {};
  return [rewardOverride(REWARD_REGIONS_MM.name, ink.name) ?? REWARD_REGIONS_MM.name, rewardOverride(REWARD_REGIONS_MM.compare, ink.compare) ?? REWARD_REGIONS_MM.compare];
}

export function renderRegionsJs(regions) {
  const body = JSON.stringify(regions, null, 2);
  return `// 自動生成: scripts/build-bga-cards.mjs（npm run build:bga-cards）。編集しない。仕様書 015 §2・§5。
// カードの面に重ねる文字の領域。カードの幅・高さに対する % の { x, y, w, h }（左上が原点）。
// project = プロジェクトカード（P）の名前・効果文、satellite = 衛星カード（R）の効果文、reward = 褒賞カード（T）の名前・比較の説明、
// action = アクションカード（A）の名前・メインの文・ボーナスの文。rewardOverrides は共通の領域に文字が収まらない褒賞カードだけの個別の領域。
export const CARD_REGIONS = ${body};

/**
 * カードのキー（P001・R001B・T001・A001）の領域。
 * @param {string} key
 * @returns {Record<string, {x: number, y: number, w: number, h: number}>}
 */
export function cardRegions(key) {
  const head = key[0];
  if (head === 'P') return CARD_REGIONS.project;
  if (head === 'R') return CARD_REGIONS.satellite;
  if (head === 'A') return CARD_REGIONS.action;
  if (head === 'T') return { ...CARD_REGIONS.reward, ...CARD_REGIONS.rewardOverrides[key] };
  throw new Error(\`領域の無いカードです: \${key}\`);
}
`;
}
