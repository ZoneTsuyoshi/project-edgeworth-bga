// 状態ごとの操作 UI の見本（状態に入るときの args の見本 JSON）を作る。見本 three-players-advanced の自分（Aoi。_me）が対象。
// 実行: node tools/preview/make-state-samples.mjs（tools/preview/samples/states/*.json を書く）。
// 使い方: tools/preview/index.html?state=<見本名>（steps で操作を再生して、画面を確かめる）。args の形はサーバーの getArgs（ChoiceArgs.php、WindowFlow::resolveArgs）に合わせている。
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CARD_INFO } from '../../src/modules/js/cards/card-info.js';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'samples', 'states');
const ME = 2310001;
const OTHERS = [2310002, 2310003];
const ALL = [ME, ...OTHERS];
const HAND = [3, 18, 44, 51, 70, 88];
/** 先駆コストの内訳（サーバーの形。受け取り人 1 人につき 3） */
const pioneer = (...to) => to.map((id) => ({ to: id, amount: 3 }));
const baseCost = (no) => CARD_INFO.projects[`P${String(no).padStart(3, '0')}`].cost;

/** 同時選択の共通の args（公開部分）。私的な部分を _private に入れる */
const choice = (mine, extra = {}) => ({ participants: ALL, confirmed: [OTHERS[0]], ...extra, _private: { myChoice: null, ...mine } });
/** 見本ファイル */
const sample = (name, body) => writeFileSync(path.join(DIR, `${name}.json`), `${JSON.stringify({ sample: 'three-players-advanced', ...body }, null, 1)}\n`);

// ---- 11 / 13 / 22 ----
sample('launchpad', {
  state: 'SetupLaunchPadPlace',
  active: true,
  args: { vacantCells: [2, 3, 4, 10, 11, 24, 25, 26, 36] },
  steps: [{ cellClick: 25 }],
});
sample('mulligan', {
  state: 'SetupMulligan',
  active: true,
  args: choice({ hand: HAND }),
  steps: [{ click: '.pe-hand-card[data-id="18"]' }, { click: '.pe-hand-card[data-id="70"]' }],
});
sample('mulligan-confirmed', {
  state: 'SetupMulligan',
  active: false,
  args: choice({ hand: HAND, myChoice: { discard: [18, 70] } }),
  steps: [],
});
// ---- 15 初期手札のドラフト（5 枚から選んで残りを左隣へ。4 回。013）----
const DRAFT_PACK = [12, 27, 41, 63, 95];
const draftArgs = (mine, extra = {}) => choice({ sellValue: 3, ...mine }, { pickNo: 1, pickTotal: 4, packSize: 5, ...extra });
sample('draft', {
  state: 'SetupDraftPick',
  active: true,
  args: draftArgs({ pack: DRAFT_PACK, hand: [] }),
  myHand: [],
  steps: [{ click: '.pe-picker-slot:nth-child(2) .pe-picker-card' }],
});
sample('draft-confirmed', {
  state: 'SetupDraftPick',
  active: false,
  args: draftArgs({ pack: DRAFT_PACK, hand: [], myChoice: { card: 41 } }, { pickNo: 1 }),
  myHand: [],
  steps: [],
});
// 4 回目（2 枚）。2 人プレイなので渡す相手と受け取る相手が同じ。手札は 3 枚
sample('draft-last-pick', {
  sample: 'two-players-standard-6col',
  state: 'SetupDraftPick',
  active: true,
  args: {
    participants: [2320001, 2320002],
    confirmed: [],
    pickNo: 4,
    pickTotal: 4,
    packSize: 2,
    _private: { myChoice: null, pack: [33, 80], hand: [5, 19, 48], sellValue: 3 },
  },
  myHand: [5, 19, 48],
  steps: [{ click: '.pe-picker-slot:nth-child(1) .pe-picker-card' }],
});
sample('planning-confirmed', {
  state: 'PlanningPlot',
  active: false,
  args: choice({ selectable: [1, 2, 5], myChoice: { action: 2 } }),
  steps: [],
});
sample('planning', {
  state: 'PlanningPlot',
  active: true,
  args: choice({ selectable: [1, 2, 5] }),
  steps: [{ click: '.pe-action-card[data-no="2"]' }],
});

// ---- 22 2 人用オプションルール（2 枚ずつ選ぶ。019）。盤面の見本は 2 人・6 列。自分は 2320002、相手は 2320001 ----
const TWO = { me: 2320002, other: 2320001 };
/** 状態 0 = 手札、1 = 縦、2 = 横 */
const actionStates = (upright, sideways) => Object.fromEntries([1, 2, 3, 4, 5].map((no) => [no, upright.includes(no) ? 1 : sideways.includes(no) ? 2 : 0]));
const twoCards = (mine, body) => ({
  sample: 'two-players-standard-6col',
  actionPicks: 2,
  actionCards: { [TWO.me]: actionStates([], mine), [TWO.other]: actionStates([], [1, 4]) },
  ...body,
});
const twoArgs = (myChoice, confirmed) => ({
  participants: [TWO.other, TWO.me],
  confirmed,
  _private: { myChoice, selectable: [1, 4, 5], reusable: [2, 3] },
});
sample('planning-two', twoCards([2, 3], {
  state: 'PlanningPlot',
  active: true,
  args: twoArgs(null, [TWO.other]),
  notifications: [['choiceMarked', { player_id: TWO.other }]],
  steps: [{ click: '.pe-action-card[data-no="2"]' }],
}));
sample('planning-two-confirmed', twoCards([2, 3], {
  state: 'PlanningPlot',
  active: false,
  args: twoArgs({ actions: [2, 4] }, [TWO.other, TWO.me]),
  notifications: [['choiceMarked', { player_id: TWO.other }], ['choiceMarked', { player_id: TWO.me }]],
  steps: [],
}));
sample('planning-two-revealed', twoCards([2, 3], {
  state: null,
  phase: 'BUDGET',
  notifications: [[TWO.other, 1], [TWO.other, 5], [TWO.me, 2], [TWO.me, 4]].map(([player_id, action_no]) => ['actionRevealed', { player_id, action_no }]),
  steps: [],
}));

// ---- 61 配備（ボーナス保持者は同じ確定で追加の配備か 1 枚引くも選ぶ。62 は欠番）----
const deployTargets = () => {
  const sats = [
    { satId: 11, tier: 4, active: true, blocked: null },
    { satId: 12, tier: 2, active: true, blocked: null },
    { satId: 13, tier: 1, active: false, blocked: null },
    { satId: 14, tier: 2, active: true, blocked: null },
    { satId: 15, tier: 5, active: false, blocked: 'full' },
  ];
  const targets = {};
  for (const card of HAND) {
    targets[card] = sats.map((s) => {
      const cost = baseCost(card) + (s.active ? 5 : 0);
      const entry = { satId: s.satId, tier: s.tier, cost, blocked: s.blocked, minSales: 0, selectable: s.blocked === null };
      if (card === 3 && s.active && s.blocked === null) {
        entry.useMods = { options: [{ hostKey: 'P:19', cardKey: 'fleet_commander', reduction: 2, cost: Math.max(0, cost - 2) }], all: Math.max(0, cost - 2), total: cost };
      }
      return entry;
    });
  }
  return targets;
};
sample('deploy-main', {
  state: 'DeployMainChoose',
  active: true,
  args: choice({ hand: HAND, sellValue: 3, targets: deployTargets(), bonus: false, stage: 0, canReset: false }),
  steps: [{ click: '.pe-hand-card[data-id="3"]' }, { click: '.pe-sat[data-sat-id="11"]' }, { click: '.pe-mods .bgabutton' }],
});
// 報告（2026-12-09）の再現: 稼働中の衛星に配備コストの起動効果（P021 Fleet Architect）が載っていて、手札に SOFTWARE の P086 がある。
// 起動の修正の宿主の鍵・cardKey はサーバーが送る形（hostKey は P:<カード番号>、cardKey は nameId）。
const MODS_HAND = [18, 44, 51, 70, 86, 88];
const modsTargets = () => {
  const targets = deployTargets();
  targets[86] = [11, 12, 14].map((satId) => ({ satId, tier: satId === 11 ? 4 : 2, cost: baseCost(86) + 5, blocked: null, minSales: 0, selectable: true, useMods: { options: [{ hostKey: 'P:21', cardKey: 'fleet_architect', reduction: 2, cost: baseCost(86) + 3 }], all: baseCost(86) + 3 } }))
    .concat([{ satId: 13, tier: 1, cost: baseCost(86), blocked: null, minSales: 0, selectable: true }, { satId: 15, tier: 5, cost: baseCost(86), blocked: 'full', minSales: 0, selectable: false }]);
  delete targets[3];
  return targets;
};
sample('deploy-main-mods', {
  myHand: MODS_HAND,
  state: 'DeployMainChoose',
  active: true,
  args: choice({ hand: MODS_HAND, sellValue: 3, targets: modsTargets(), bonus: false, stage: 0, canReset: false }),
  steps: [{ click: '.pe-hand-card[data-id="86"]' }, { click: '.pe-sat[data-sat-id="11"]' }],
});
// 同じ組で起動の修正のトグルを押して切り替えた後（N-14。on と off の両方の描画で classes に undefined を渡さないこと）
sample('deploy-main-mods-toggled', {
  myHand: MODS_HAND,
  state: 'DeployMainChoose',
  active: true,
  args: choice({ hand: MODS_HAND, sellValue: 3, targets: modsTargets(), bonus: false, stage: 0, canReset: false }),
  steps: [{ click: '.pe-hand-card[data-id="86"]' }, { click: '.pe-sat[data-sat-id="11"]' }, { click: '.pe-mods .bgabutton' }],
});
sample('deploy-main-sell', {
  state: 'DeployMainChoose',
  active: true,
  maya: 8,
  args: choice({ hand: HAND, sellValue: 3, targets: deployTargets(), bonus: false, stage: 0, canReset: false }),
  steps: [{ click: '.pe-hand-card[data-id="51"]' }, { click: '.pe-sat[data-sat-id="12"]' }, { click: '.pe-picker-slot:nth-child(1) .pe-picker-card' }],
});
sample('deploy-main-sat-first', {
  state: 'DeployMainChoose',
  active: true,
  args: choice({ hand: HAND, sellValue: 3, targets: deployTargets(), bonus: false, stage: 0, canReset: false }),
  steps: [{ click: '.pe-sat[data-sat-id="13"]' }],
});
const bonusArgs = () => choice({ hand: HAND, sellValue: 3, targets: deployTargets(), bonus: true, canDraw: true, stage: 0, canReset: false });
// ボーナス保持者: 1 枚目を選ぶと、[Confirm] ではなくボーナスの選択（もう 1 枚 / 1 枚引く / ボーナスなし）に進む
sample('deploy-bonus-stage', {
  state: 'DeployMainChoose',
  active: true,
  args: bonusArgs(),
  steps: [{ click: '.pe-hand-card[data-id="44"]' }, { click: '.pe-sat[data-sat-id="13"]' }],
});
sample('deploy-bonus-draw', {
  state: 'DeployMainChoose',
  active: true,
  args: bonusArgs(),
  steps: [{ click: '.pe-hand-card[data-id="44"]' }, { click: '.pe-sat[data-sat-id="13"]' }, { clickText: 'Draw 1 card' }],
});
sample('deploy-bonus-none', {
  state: 'DeployMainChoose',
  active: true,
  args: bonusArgs(),
  steps: [{ click: '.pe-hand-card[data-id="44"]' }, { click: '.pe-sat[data-sat-id="13"]' }, { clickText: 'No bonus' }],
});
// S1（ステージ済み）: 1 枚目（カード 44 を衛星 13 へ）は配備済み。targets は 1 枚目が付いた盤面での 2 枚目の候補（衛星 13 は 2 段目になり、P010 相当の -2 が反映済み）
const stagedTargets = () => {
  const targets = deployTargets();
  delete targets[44];
  for (const list of Object.values(targets)) {
    for (const t of list) {
      if (t.satId === 13) {
        t.tier = 2;
        t.cost = Math.max(0, t.cost - 2);
      }
    }
  }
  return targets;
};
const stagedArgs = (over = {}) => choice({
  hand: HAND.filter((id) => id !== 44),
  sellValue: 3,
  targets: stagedTargets(),
  bonus: true,
  canDraw: false,
  stage: 1,
  canReset: true,
  stage1: { card: 44, satId: 13, tier: 1, paid: 8, sold: [] },
  resetBlockedReason: null,
  ...over,
});
sample('deploy-staged', {
  state: 'DeployMainChoose',
  active: true,
  args: stagedArgs(),
  steps: [],
});
sample('deploy-staged-pick', {
  state: 'DeployMainChoose',
  active: true,
  args: stagedArgs(),
  steps: [{ click: '.pe-hand-card[data-id="18"]' }, { click: '.pe-sat[data-sat-id="13"]' }],
});
sample('deploy-staged-confirmed', {
  state: 'DeployMainChoose',
  active: true,
  args: stagedArgs(),
  steps: [{ click: '.pe-hand-card[data-id="18"]' }, { click: '.pe-sat[data-sat-id="13"]' }, { clickText: 'Confirm' }],
});
// 山札から引いた後: [Reset] を押せず、理由を出す
sample('deploy-staged-drawn', {
  state: 'DeployMainChoose',
  active: true,
  args: stagedArgs({ canReset: false, resetBlockedReason: 'You have drawn cards and cannot undo this deployment' }),
  steps: [],
});
// ボーナスだけ使う（[Pass] → 1 枚引く）
sample('deploy-bonus-pass', {
  state: 'DeployMainChoose',
  active: true,
  args: bonusArgs(),
  steps: [{ clickText: 'Pass' }],
});
sample('deploy-bonus-pass-draw', {
  state: 'DeployMainChoose',
  active: true,
  args: bonusArgs(),
  steps: [{ clickText: 'Pass' }, { clickText: 'Draw 1 card' }],
});
sample('deploy-confirmed', {
  state: 'DeployMainChoose',
  active: false,
  args: choice({ hand: HAND, sellValue: 3, targets: deployTargets(), myChoice: { op: 'deploy', card: 44, sat: 13, sell: [], extra: { op: 'draw' } }, bonus: true, canDraw: true, stage: 0, canReset: false }),
  steps: [],
});

// ---- 71 / 72 打ち上げ / 転回 ----
const launchable = [
  { satId: 13, cost: 10, blocked: 'no_project', minSales: 0, selectable: false },
  { satId: 15, cost: 15, blocked: null, minSales: 0, selectable: true, useMods: { options: [{ hostKey: 'P:36', cardKey: 'lightweight_frame', reduction: 4, cost: 11 }], all: 11 } },
];
const turnable = [
  { satId: 11, dir: 'NE', blocked: null, selectable: true },
  { satId: 12, dir: 'SW', blocked: null, selectable: true },
  { satId: 14, dir: 'SE', blocked: null, selectable: true },
];
sample('launch-main', {
  state: 'LaunchMainChoose',
  active: true,
  args: choice({ hand: HAND, sellValue: 3, launchable, turnable }),
  steps: [{ clickText: 'Launch' }, { click: '.pe-sat[data-sat-id="15"]' }, { click: '.pe-dpad-btn[aria-label="Down-right"]' }],
});
sample('launch-main-east', {
  state: 'LaunchMainChoose',
  active: true,
  args: choice({ hand: HAND, sellValue: 3, launchable, turnable }),
  steps: [{ clickText: 'Launch' }, { click: '.pe-sat[data-sat-id="15"]' }, { click: '.pe-dpad-btn[aria-label="Right"]' }],
});
sample('launch-main-turn', {
  state: 'LaunchMainChoose',
  active: true,
  args: choice({ hand: HAND, sellValue: 3, launchable, turnable }),
  steps: [{ clickText: 'Turn' }, { click: '.pe-sat[data-sat-id="11"]' }, { click: '.pe-dpad-btn[aria-label="Up-right"]' }],
});
sample('launch-main-sell', {
  state: 'LaunchMainChoose',
  active: true,
  maya: 5,
  args: choice({ hand: HAND, sellValue: 3, launchable, turnable }),
  steps: [{ clickText: 'Launch' }, { click: '.pe-sat[data-sat-id="15"]' }, { click: '.pe-dpad-btn[aria-label="Up-left"]' }],
});
// 衛星を先に選んでから [Launch] / [Turn]（衛星カード、または盤面の衛星コマ）
sample('launch-sat-first', {
  state: 'LaunchMainChoose',
  active: true,
  args: choice({ hand: HAND, sellValue: 3, launchable, turnable }),
  steps: [{ click: '.pe-sat[data-sat-id="15"]' }],
});
sample('launch-sat-first-direction', {
  state: 'LaunchMainChoose',
  active: true,
  args: choice({ hand: HAND, sellValue: 3, launchable, turnable }),
  steps: [{ click: '.pe-sat[data-sat-id="15"]' }, { clickText: 'Launch' }],
});
sample('launch-board-turn', {
  state: 'LaunchMainChoose',
  active: true,
  args: choice({ hand: HAND, sellValue: 3, launchable, turnable }),
  steps: [{ click: '.pe-sat-piece[data-sat-id="11"]' }],
});
sample('launch-board-turn-direction', {
  state: 'LaunchMainChoose',
  active: true,
  args: choice({ hand: HAND, sellValue: 3, launchable, turnable }),
  steps: [{ click: '.pe-sat-piece[data-sat-id="11"]' }, { clickText: 'Turn' }, { click: '.pe-dpad-btn[aria-label="Up-right"]' }],
});
sample('launch-confirmed', {
  state: 'LaunchMainChoose',
  active: false,
  args: choice({ hand: HAND, sellValue: 3, launchable, turnable, myChoice: { op: 'launch', sat: 15, dir: 'SE', sell: [], useMods: [] } }),
  steps: [],
});
sample('turn-confirmed', {
  state: 'LaunchMainChoose',
  active: false,
  args: choice({ hand: HAND, sellValue: 3, launchable, turnable, myChoice: { op: 'turn', sat: 11, dir: 'W' } }),
  steps: [],
});
sample('launch-bonus', {
  state: 'LaunchBonusChoose',
  active: true,
  args: choice({ hand: HAND, sellValue: 3, launchable: [], turnable, canBudget: true }),
  steps: [],
});

// ---- 81 / 82 通信確立 ----
const linkable = [
  { cell: 22, selectable: true, sats: [{ satId: 11, cost: { area: 5, pioneer: pioneer(OTHERS[0]), total: 8 }, minSales: 0 }, { satId: 14, cost: { area: 5, pioneer: pioneer(OTHERS[0]), total: 8 }, minSales: 0 }] },
  { cell: 32, selectable: true, sats: [{ satId: 11, cost: { area: 9, pioneer: [], total: 9 }, minSales: 0, useMods: { options: [{ hostKey: 'S:11', cardKey: 'hammer_ganymede', reduction: 2, cost: 7 }], all: 7, total: 9 } }] },
  { cell: 34, selectable: true, sats: [{ satId: 14, cost: { area: 20, pioneer: pioneer(...OTHERS), total: 26 }, minSales: 0 }] },
  { cell: 9, selectable: true, sats: [{ satId: 12, cost: { area: 6, pioneer: [], total: 6 }, minSales: 0 }] },
  { cell: 47, selectable: false, sats: [{ satId: 14, cost: { area: 40, pioneer: [], total: 40 }, minSales: null }] },
];
sample('link-main', {
  state: 'LinkMainChoose',
  active: true,
  args: choice({ hand: HAND, sellValue: 3, linkable }),
  steps: [{ cellClick: 22 }, { click: '.pe-sat[data-sat-id="14"]' }],
});
sample('link-main-sell', {
  state: 'LinkMainChoose',
  active: true,
  maya: 7,
  args: choice({ hand: HAND, sellValue: 3, linkable }),
  steps: [{ cellClick: 32 }],
});
sample('link-confirmed', {
  state: 'LinkMainChoose',
  active: false,
  args: choice({ hand: HAND, sellValue: 3, linkable, myChoice: { op: 'link', cell: 22, sat: 14, sell: [], useMods: [] } }),
  steps: [],
});
sample('link-bonus', {
  state: 'LinkBonusChoose',
  active: true,
  args: choice({ hand: HAND, sellValue: 3, linkable: linkable.slice(0, 2) }),
  steps: [],
});

// ---- 91 企画 ----
sample('proposal', {
  state: 'ProposalKeepChoose',
  active: true,
  maya: 6,
  args: choice(
    {
      drawn: [5, 6, 7, 8, 9],
      keep: 2,
      hand: HAND,
      sellValue: 3,
      extra: {
        handDiscard: true,
        handCandidates: HAND,
        options: [
          { hostKey: 'P:70', cardKey: 'spin_off', kind: 'EXTRA_DISCARD', reward: 7, tiers: [] },
          { hostKey: 'P:72', cardKey: 'lanchester', kind: 'KEEP_PURCHASE', reward: 0, tiers: { 4: 1, 7: 2, 10: 3 }, affordable: [4], affordableBySelling: [4, 7], maxKeep: 5 },
        ],
      },
    },
    { keepCount: { [ME]: 2, [OTHERS[0]]: 2, [OTHERS[1]]: 2 } },
  ),
  steps: [{ click: '.pe-picker-slot:nth-child(1) .pe-picker-card' }, { click: '.pe-picker-slot:nth-child(2) .pe-picker-card' }, { click: 'input[type="radio"][name="pe-opt-P:72"]:not(:checked):not(:disabled)', nth: 2 }],
});
sample('proposal-confirmed', {
  state: 'ProposalKeepChoose',
  active: false,
  args: choice({ drawn: [5, 6, 7, 8, 9], keep: 2, hand: HAND, sellValue: 3, extra: [], myChoice: { keep: [6, 8], handDiscard: [], optionUses: {}, sell: [] } }),
  steps: [],
});
sample('proposal-plain', {
  state: 'ProposalKeepChoose',
  active: true,
  args: choice({ drawn: [5, 6], keep: 1, hand: HAND, sellValue: 3, extra: [] }),
  steps: [{ click: '.pe-picker-slot:nth-child(2) .pe-picker-card' }],
});

// ---- 31 効果の窓 ----
const waiting = [{ player_id: OTHERS[0], sources: ['procurement_officer'] }, { player_id: OTHERS[1], sources: ['twin_deploy_technician', 'juggler'] }];
const win = (questions, pending = []) => ({ windowId: 'DE', round: 3, waiting: [{ player_id: ME, sources: ['procurement_officer'] }, ...waiting], _private: { windowId: 'DE', pending, questions, hand: HAND, sellValue: 3 } });
const effectQ = (entryId, cardKey, o = {}) => ({ type: 'EFFECT', entryId, cardKey, mandatory: false, cost: { kind: 'NONE' }, fields: [], preview: {}, ...o });
const useBtn = { clickText: 'Use' };
const sat = (id) => ({ click: `.pe-sat[data-sat-id="${id}"]` });
const queue = (entry) => ({ click: `.pe-effect-queue [data-entry="${entry}"]` });
const opt = (field, nth = 1) => ({ click: `.pe-field-opts[data-field="${field}"] .bgabutton`, nth });
// 付け替えの見本: 自分の衛星 11（P001・P004・P003）と 12（P010）に配備済みのカード
const JUGGLER = [{ card: 1, sat: 11 }, { card: 3, sat: 11 }, { card: 4, sat: 11 }, { card: 10, sat: 12 }];
const card = (satId, no) => ({ click: `.pe-sat[data-sat-id="${satId}"] .pe-paper-card[data-key="P${String(no).padStart(3, '0')}"]` });
const order3 = [{ entryId: 1, cardKey: 'twin_deploy_technician', forced: false, paysMaya: true }, { entryId: 2, cardKey: 'first_penguin', forced: true, paysMaya: true }, { entryId: 3, cardKey: 'juggler', forced: false, paysMaya: false }];
// 順番の問い。3 番目の効果を 2 回「Move earlier」で先頭へ → [Confirm order]
sample('effects-order', {
  state: 'EffectWindowResolve',
  active: true,
  args: win([{ type: 'ORDER', entries: order3, defaultOrder: [2, 1, 3] }]),
  steps: [
    { click: '.pe-order-slot[data-entry="3"] .bgabutton[aria-label="Move earlier"]' },
    { click: '.pe-order-slot[data-entry="3"] .bgabutton[aria-label="Move earlier"]' },
    { clickText: 'Confirm order' },
  ],
});
// 順番を確定すると N34 で次の問い（EFFECT 2 件。待ち列）が届く
sample('effects-order-flow', {
  state: 'EffectWindowResolve',
  active: true,
  args: win([{ type: 'ORDER', entries: order3, defaultOrder: [2, 1, 3] }]),
  steps: [
    { click: '.pe-order-slot[data-entry="1"] .bgabutton[aria-label="Move later"]' },
    { clickText: 'Confirm order' },
    {
      notify: ['effectQuestions', win([
        effectQ(2, 'first_penguin', { mandatory: true, fields: [{ key: 'area', type: 'AREA', min: 1, max: 1, candidates: [22, 32, 34], default: null }] }),
        effectQ(3, 'juggler', {
          fields: [{ key: 'assignment', type: 'ASSIGNMENT', min: 0, max: 0, candidates: JUGGLER, default: { 1: 11, 3: 11, 4: 11, 10: 12 } }],
          preview: { satellites: [11, 12, 14] },
        }),
      ])._private],
    },
    { cellClick: 32 },
    useBtn,
  ],
});
// 1 件ずつ（待ち列）。11（配備の組 + 起動の修正 + 売却）→ 12（段階）→ 10（マヤ不足で売却）→ 10 を Skip
sample('effects-use', {
  state: 'EffectWindowResolve',
  active: true,
  maya: 3,
  args: win([
    effectQ(10, 'procurement_officer', { cost: { kind: 'PAY_MAYA', amount: 4, canPay: false, shortfall: 1, canPayBySelling: true } }),
    effectQ(11, 'twin_deploy_technician', {
      fields: [
        { key: 'pairs', type: 'PAIRS', min: 1, max: 1, candidates: [[44, 13], [51, 13], [44, 11]], default: null },
        { key: 'useMods', type: 'USE_MODS', min: 0, max: 1, candidates: ['P:19'], default: null },
      ],
      preview: {
        costs: [
          { card: 44, sat: 13, cost: 8, useMods: { options: [{ hostKey: 'P:19', cardKey: 'fleet_commander', reduction: 2, cost: 6 }], all: 6, total: 8 } },
          { card: 51, sat: 13, cost: 6, useMods: { options: [{ hostKey: 'P:19', cardKey: 'fleet_commander', reduction: 2, cost: 4 }], all: 4, total: 6 } },
          { card: 44, sat: 11, cost: 13, useMods: { options: [{ hostKey: 'P:19', cardKey: 'fleet_commander', reduction: 2, cost: 11 }], all: 11, total: 13 } },
        ],
      },
    }),
    effectQ(12, 'acceleration_booster', {
      cost: { kind: 'PAY_MAYA_TIER', tiers: { 2: 1, 3: 2, 4: 3, 5: 4 }, canPay: true, shortfall: 0, canPayBySelling: true },
      fields: [{ key: 'tier', type: 'AMOUNT', min: 0, max: 0, candidates: [2, 3, 4], default: null }],
      preview: { tiers: { 2: 1, 3: 2, 4: 3, 5: 4 } },
    }),
  ]),
  steps: [
    queue(11),
    { click: '.pe-hand-card[data-id="44"]' },
    sat(13),
    { click: '.pe-hand-card[data-id="3"]' },
    useBtn,
    queue(12),
    opt('tier', 2),
    useBtn,
    queue(10),
    { click: '.pe-hand-card[data-id="70"]' },
    useBtn,
    { clickText: 'Skip' },
  ],
});
// 配備の組（効果の問い）を選んだ直後: 下がる起動の修正 P:19 は既定でオン、タイトルの末尾に使う修正を出す
sample('effects-deploy-mods', {
  state: 'EffectWindowResolve',
  active: true,
  maya: 12,
  args: win([
    effectQ(11, 'twin_deploy_technician', {
      fields: [
        { key: 'pairs', type: 'PAIRS', min: 1, max: 1, candidates: [[44, 13], [51, 13]], default: null },
        { key: 'useMods', type: 'USE_MODS', min: 0, max: 1, candidates: ['P:19'], default: null },
      ],
      preview: {
        costs: [
          { card: 44, sat: 13, cost: 8, useMods: { options: [{ hostKey: 'P:19', cardKey: 'fleet_commander', reduction: 2, cost: 6 }], all: 6, total: 8 } },
          { card: 51, sat: 13, cost: 6, useMods: { options: [{ hostKey: 'P:19', cardKey: 'fleet_commander', reduction: 2, cost: 4 }], all: 4, total: 6 } },
        ],
      },
    }),
  ]),
  steps: [{ click: '.pe-hand-card[data-id="44"]' }, sat(13)],
});
// 複数の欄（区域・方向・衛星・手札）、付け替え、組（通信確立）。注目の切り替えで入力値が保たれる
sample('effects-fields', {
  state: 'EffectWindowResolve',
  active: true,
  args: win([
    effectQ(20, 'euro_africa_relay_network', {
      fields: [
        { key: 'area', type: 'AREA', min: 1, max: 1, candidates: [22, 32, 34], default: null },
        { key: 'direction', type: 'DIRECTION', min: 0, max: 0, candidates: ['NE', 'SE', 'NW', 'SW'], default: null },
        { key: 'satellite', type: 'SATELLITE', min: 0, max: 0, candidates: [11, 12, 14], default: null },
        { key: 'cards', type: 'CARDS', min: 1, max: 1, candidates: HAND, default: null },
      ],
    }),
    effectQ(21, 'juggler', {
      fields: [{ key: 'assignment', type: 'ASSIGNMENT', min: 0, max: 0, candidates: JUGGLER, default: { 1: 11, 3: 11, 4: 11, 10: 12 } }],
      preview: { satellites: [11, 12, 14] },
    }),
    effectQ(22, 'ground_link', {
      cost: { kind: 'DISCARD_COST', amount: 2, canPay: true },
      fields: [{ key: 'pairs', type: 'PAIRS', min: 1, max: 1, candidates: [[11, 22], [14, 34]], default: null }],
      preview: { links: [{ sat: 11, cell: 22, cost: 8, areaCost: 5, pioneer: pioneer(OTHERS[0]), special: 0, costWithMods: 8 }, { sat: 14, cell: 34, cost: 26, areaCost: 20, pioneer: pioneer(...OTHERS), special: 0, costWithMods: 26 }] },
    }),
  ]),
  steps: [
    { cellClick: 22 },
    opt('direction'),
    sat(11),
    queue(21),
    queue(20),
    { click: '.pe-hand-card[data-id="18"]' },
    useBtn,
    queue(21),
    card(11, 1),
    sat(14),
    useBtn,
    queue(22),
    opt('pairs'),
    useBtn,
  ],
});
// 付け替え（P022）: 配備カード → 置き先の衛星の順に押す。決めた移動が 1 行ずつ出て、取り消せる
sample('effects-juggler', {
  state: 'EffectWindowResolve',
  active: true,
  args: win([effectQ(40, 'juggler', {
    mandatory: true,
    fields: [{ key: 'assignment', type: 'ASSIGNMENT', min: 0, max: 0, candidates: JUGGLER, default: { 1: 11, 3: 11, 4: 11, 10: 12 } }],
    preview: { satellites: [11, 12, 14] },
    hostSat: 11,
  })]),
  steps: [
    card(11, 1),
    sat(12),
    card(11, 4),
    sat(12),
    { click: '.pe-move .bgabutton[aria-label="Remove"]' },
    useBtn,
  ],
});
// 衛星に紐づく問い（P082）: 対象の衛星と発生源のカードを強調する
sample('effects-subject-satellite', {
  state: 'EffectWindowResolve',
  active: true,
  args: win([effectQ(41, 'course_corrector', {
    fields: [],
    preview: { areas: 1, fuel: 1 },
    hostSat: 11,
  })]),
  steps: [useBtn],
});
// 衛星・手札を直接選ぶ（P024 の衛星、S005 の手札。衛星カード・盤面のコマ・手札を押して選ぶ）
sample('effects-direct-satellite', {
  state: 'EffectWindowResolve',
  active: true,
  args: win([effectQ(30, 'swap_technician', { fields: [{ key: 'satellite', type: 'SATELLITE', min: 0, max: 0, candidates: [11, 12, 14], default: null }] })]),
  steps: [{ click: '.pe-sat[data-pick]:not([data-pick="blocked"])', nth: 2 }, useBtn],
});
sample('effects-direct-hand', {
  state: 'EffectWindowResolve',
  active: true,
  args: win([effectQ(31, 'stealth_moon', { fields: [{ key: 'cards', type: 'CARDS', min: 0, max: 2, candidates: HAND, default: null }] })]),
  steps: [{ click: '.pe-hand-card[data-id="18"]' }, { click: '.pe-hand-card[data-id="70"]' }, useBtn],
});
// 数値（候補の無い AMOUNT）: 8 通り以下は選択肢のボタン、それより多ければ [−] 値 [+]
sample('effects-number', {
  state: 'EffectWindowResolve',
  active: true,
  args: win([
    effectQ(50, 'acceleration_booster', { fields: [{ key: 'amount', type: 'AMOUNT', min: 1, max: 5, candidates: [], default: null }] }),
    effectQ(51, 'procurement_officer', { fields: [{ key: 'amount', type: 'AMOUNT', min: 0, max: 20, candidates: [], default: null }] }),
  ]),
  steps: [
    opt('amount', 3),
    useBtn,
    queue(51),
    { click: '.pe-opts .bgabutton[aria-label="Increase"]' },
    { click: '.pe-opts .bgabutton[aria-label="Increase"]' },
    { click: '.pe-opts .bgabutton[aria-label="Increase"]' },
    { click: '.pe-opts .bgabutton[aria-label="Decrease"]' },
    useBtn,
  ],
});
// 必須の効果（Skip が無い）。入力が足りないあいだは [Use] が無効で、タイトルが次にすることを言う
sample('effects-mandatory', {
  state: 'EffectWindowResolve',
  active: true,
  args: win([effectQ(60, 'first_penguin', { mandatory: true, fields: [{ key: 'area', type: 'AREA', min: 1, max: 1, candidates: [22, 32, 34], default: null }] })]),
  steps: [{ cellClick: 34 }, useBtn],
});
// 手札に無いカードを選ぶ（トレイのカードの行）
sample('effects-cards-tray', {
  state: 'EffectWindowResolve',
  active: true,
  args: win([effectQ(70, 'stealth_moon', { fields: [{ key: 'cards', type: 'CARDS', min: 1, max: 1, candidates: [12, 27, 41], default: null }] })]),
  steps: [{ click: '.pe-picker-slot:nth-child(2) .pe-picker-card' }, useBtn],
});
sample('effects-waiting', {
  state: 'EffectWindowResolve',
  active: false,
  args: { windowId: 'DE', round: 3, waiting, _private: undefined },
  steps: [],
});

// ---- 名声の内訳（通知 N32） ----
const detail = (total, scale) => ({
  total,
  I: { points: 28 * scale, budget: 28 * scale },
  II: { points: 3, maya: 33 },
  III: { points: 20, land: 3, sea: 14, cells: [] },
  IV: { points: 28, regions: ['A', 'B', 'C', 'D', 'E', 'F', 'G'] },
  V: { points: 23, missions: [{ mission: 3, tier: 'EXTRA', points: 18, cells: [] }, { mission: 9, tier: 'EASY', points: 5, cells: [] }] },
  VI: { points: 20, sats: [{ sat_id: 11, fame: 5 }, { sat_id: 12, fame: 5 }, { sat_id: 14, fame: 10 }] },
  VII: { points: 35, a: 20, b: 5, c: 10 },
  VIII: { points: 24, rewards: [{ card: 'T001', value: 13, rank: 1, points: 18 }, { card: 'T013', value: 4, rank: 2, points: 6 }] },
  IX: { points: 3 },
});
sample('final-score', {
  state: null,
  active: false,
  args: {},
  notifications: [
    ['finalScore', { player_id: ALL[0], fame: 184, detail: detail(184, 1), missions: [{ mission: 1, achieved: false }, { mission: 9, achieved: true }] }],
    ['finalScore', { player_id: ALL[1], fame: 120, detail: detail(120, 0.5), missions: [{ mission: 3, achieved: true }, { mission: 5, achieved: false }] }],
    ['finalScore', { player_id: ALL[2], fame: 120, detail: detail(120, 0.5), missions: [{ mission: 2, achieved: false }, { mission: 4, achieved: false }] }],
  ],
  steps: [],
});
// 4 人の終了時の得点表（名前が長いプレイヤーを含む。narrow の幅の確認用）
sample('final-score-4p', {
  sample: 'four-players-advanced',
  state: null,
  active: false,
  args: {},
  notifications: [
    ['finalScore', { player_id: ALL[0], fame: 184, detail: detail(184, 1), missions: [{ mission: 1, achieved: false }, { mission: 9, achieved: true }] }],
    ['finalScore', { player_id: ALL[1], fame: 120, detail: detail(120, 0.5), missions: [{ mission: 3, achieved: true }, { mission: 5, achieved: false }] }],
    ['finalScore', { player_id: ALL[2], fame: 120, detail: detail(120, 0.5), missions: [{ mission: 2, achieved: false }, { mission: 4, achieved: false }] }],
    ['finalScore', { player_id: 2310004, fame: 96, detail: detail(96, 0.4), missions: [{ mission: 6, achieved: true }, { mission: 7, achieved: true }] }],
  ],
  steps: [],
});
console.log('状態の見本を書きました:', DIR);
