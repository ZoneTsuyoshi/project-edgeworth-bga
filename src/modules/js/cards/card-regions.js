// 自動生成: scripts/build-bga-cards.mjs（npm run build:bga-cards）。編集しない。仕様書 015 §2・§5。
// カードの面に重ねる文字の領域。カードの幅・高さに対する % の { x, y, w, h }（左上が原点）。
// project = プロジェクトカード（P）の名前・効果文、satellite = 衛星カード（R）の効果文、reward = 褒賞カード（T）の名前・比較の説明、
// action = アクションカード（A）の名前・メインの文・ボーナスの文。rewardOverrides は共通の領域に文字が収まらない褒賞カードだけの個別の領域。
export const CARD_REGIONS = {
  "project": {
    "name": {
      "x": 15.87,
      "y": 3.41,
      "w": 52.38,
      "h": 6.25
    },
    "effect": {
      "x": 6.98,
      "y": 59.77,
      "w": 86.03,
      "h": 20.8
    }
  },
  "satellite": {
    "effect": {
      "x": 39.09,
      "y": 43.17,
      "w": 44.09,
      "h": 30.16
    }
  },
  "reward": {
    "name": {
      "x": 12.7,
      "y": 42.95,
      "w": 74.6,
      "h": 7.27
    },
    "compare": {
      "x": 12.7,
      "y": 56.25,
      "w": 74.6,
      "h": 11.7
    }
  },
  "rewardOverrides": {},
  "action": {
    "name": {
      "x": 20.63,
      "y": 3.98,
      "w": 58.73,
      "h": 6.02
    },
    "main": {
      "x": 12.7,
      "y": 23.3,
      "w": 77.14,
      "h": 32.16
    },
    "bonus": {
      "x": 5.56,
      "y": 76.7,
      "w": 91.27,
      "h": 14.77
    }
  }
};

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
  throw new Error(`領域の無いカードです: ${key}`);
}
