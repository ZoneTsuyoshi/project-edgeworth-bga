// 操作 UI の純粋関数（args の解釈、選択の検証、送信する引数の組み立て）の単体テスト。スプライトの生成物（sprites.js）に依存しない。実行: npm run test:js
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { keyOfNameId, nameOfNameId, parseHostKey } from '../../src/modules/js/cards/name-id.js';
import {
  canShowPass, compact, costWith, hasPicked, intList, jsonParam, minSales, parseMods, payState, privateOf, satelliteLabel, sellableHand, sellsWholeHand, sideAvailability, soleOption,
} from '../../src/modules/js/states/logic/common.js';
import {
  deployActionArgs, deployedCards, deployPairs, deployQuote, deploySecondArgs, deploySecondFrom, deploySelectionFrom, deployStage, deployStageArgs, parseStage, parseTargets, passNeedsBonusChoice, validateDeploy,
} from '../../src/modules/js/states/logic/deploy.js';
import { launchActionArgs, launchQuote, launchSelectionFrom, launchState, parseLaunchable, parseTurnable, satelliteOps, validateLaunch } from '../../src/modules/js/states/logic/launch.js';
import { cellKind, linkActionArgs, linkBreakdown, linkPairs, linkQuote, parseLinkable, validateLink } from '../../src/modules/js/states/logic/link.js';
import { draftActionArgs, draftHeading, draftNeighbors, draftPicks, draftSelectionFrom } from '../../src/modules/js/states/logic/draft.js';
import { mulliganActionArgs, mulliganButton, mulliganPicks } from '../../src/modules/js/states/logic/mulligan.js';
import {
  keepComplete, optionPayment, parseProposal, proposalActionArgs, proposalMode, proposalSelectionFrom, pruneExtraUses, requiredKeep, reservedHand, validateProposal,
} from '../../src/modules/js/states/logic/proposal.js';
import {
  answerFields, assignmentLayout, assignmentMoves, cardsInHand, clampSelection, fieldDefault, initialOrder, initialValues, lowerFirst, mayaToPay, moveCard, moveEntry, moveTargets, numberChoices, pairCost, parseWaiting, parseWindow, pickFocus, queueQuestions, questionKey, reservedCards, salesNeeded, satellitePicks, stepNumber, subjectSatellite, useEffectArgs, validateField, validateQuestion,
} from '../../src/modules/js/states/logic/effects.js';
import { fameBreakdown, mergePublicFame, missionFrames, missionSlot, parsePublicFame, playerScore, revealedMissions, rankScores, scoreFromNotification, scoresFromGamedatas } from '../../src/modules/js/states/logic/score.js';

const funds = (maya, price = 3, sellable = 5) => ({ maya, price, sellable });

// カード名は描画時に `_()` で訳される（BGA が与える）。テストでは恒等関数にする
globalThis._ ??= (/** @type {string} */ text) => text;

test('_private は BGA が平らにした形でも、プレイヤー ID がキーの形でも読める', () => {
  assert.deepEqual(privateOf({ _private: { hand: [1] } }, 7), { hand: [1] });
  assert.deepEqual(privateOf({ _private: { 7: { hand: [1] }, 8: { hand: [2] } } }, 7), { hand: [1] });
  assert.equal(privateOf({ _private: { 8: { hand: [2] } } }, 7), null);
  assert.equal(privateOf({}, 7), null);
  assert.deepEqual(intList(['1', 2, 'x']), [1, 2]);
});

test('売却の最小枚数と支払い状況（008 §2-6）', () => {
  assert.equal(minSales(10, funds(12)), 0);
  assert.equal(minSales(10, funds(4)), 2);
  assert.equal(minSales(10, funds(4, 3, 1)), null);
  assert.equal(minSales(10, funds(4, 0)), null);
  assert.deepEqual(payState(8, funds(4)), { kind: 'sell', need: 2, short: 4, left: -4 });
  assert.equal(payState(3, funds(4)).kind, 'free');
  assert.equal(payState(40, funds(4)).kind, 'short');
  assert.equal(sellsWholeHand([1, 2, 3], [1, 2, 3]), true);
  assert.equal(sellsWholeHand([1, 2], [1, 2, 3]), false);
  assert.equal(sellsWholeHand([], []), false);
  assert.deepEqual(sellableHand([1, 2, 3], [2]), [1, 3]);
});

test('起動の修正のコスト（サーバーが渡した値を使い、一部だけの組み合わせは同じ式で見積もる）', () => {
  const mods = parseMods({ options: [{ hostKey: 'P:19', cardKey: 'a', reduction: 2, cost: 8 }, { hostKey: 'P:20', cardKey: 'b', reduction: 2, cost: 8 }, { hostKey: 'P:21', cardKey: 'c', reduction: 3, cost: 7 }], all: 3 });
  assert.equal(costWith(10, mods, []), 10);
  assert.equal(costWith(10, mods, ['P:21']), 7);
  assert.equal(costWith(10, mods, ['P:19', 'P:20']), 6);
  assert.equal(costWith(10, mods, ['P:19', 'P:20', 'P:21']), 3);
  assert.equal(costWith(10, mods, ['X:1']), 10);
  assert.equal(costWith(10, null, ['P:19']), 10);
  assert.equal(parseMods({ options: [], all: 0 }), null);
  assert.equal(parseMods(undefined), null);
});

test('送る引数: 空配列は省き、JsonParam は JSON 文字列にする', () => {
  assert.deepEqual(compact({ a: [], b: [1], c: undefined, d: null, e: 0 }), { b: [1], e: 0 });
  assert.equal(jsonParam([]), undefined);
  assert.equal(jsonParam(['P:1']), '["P:1"]');
  assert.equal(jsonParam({ a: 1 }), '{"a":1}');
});

test('組の選択はカードからでも衛星からでも同じ結果になる（008 §3-6）', () => {
  const pairs = [
    { a: 3, b: 11, usable: true, data: null },
    { a: 3, b: 12, usable: false, data: null },
    { a: 18, b: 11, usable: true, data: null },
    { a: 18, b: 13, usable: true, data: null },
  ];
  const sats = sideAvailability(pairs, 'b', 3);
  assert.equal(sats.get(11)?.usable, true);
  assert.equal(sats.get(12)?.usable, false);
  assert.equal(sats.get(13)?.usable, false);
  const cards = sideAvailability(pairs, 'a', 11);
  assert.equal(cards.get(3)?.usable, true);
  assert.equal(cards.get(18)?.usable, true);
  const free = sideAvailability(pairs, 'a', null);
  assert.equal(free.get(3)?.usable, true);
  assert.equal(soleOption(pairs, 3), 11);
  assert.equal(soleOption(pairs, 18), null);
  assert.equal(soleOption(pairs, null), null);
});

const targetsRaw = {
  3: [
    { satId: 11, tier: 4, cost: 10, blocked: null, minSales: 0, selectable: true },
    { satId: 12, tier: 5, cost: 5, blocked: 'full', minSales: 0, selectable: false },
    { satId: 13, tier: 1, cost: 40, blocked: null, minSales: null, selectable: false },
  ],
  18: [{ satId: 11, tier: 4, cost: 9, blocked: null, minSales: 0, selectable: true, useMods: { options: [{ hostKey: 'P:19', cardKey: 'x', reduction: 2, cost: 7 }], all: 7 } }],
};

test('配備: args の解釈、選べる組、送信する引数', () => {
  const targets = parseTargets(targetsRaw);
  assert.equal(targets.length, 4);
  const pairs = deployPairs(targets, [3, 18, 44], 12, 3);
  assert.equal(pairs.find((p) => p.a === 3 && p.b === 11)?.usable, true);
  assert.equal(pairs.find((p) => p.a === 3 && p.b === 12)?.usable, false, '満杯');
  assert.equal(pairs.find((p) => p.a === 3 && p.b === 13)?.usable, false, '売っても届かない');
  // 手札に無いカードの組は出ない（売却済み）
  assert.equal(deployPairs(targets, [3], 12, 3).some((p) => p.a === 18), false);
  // 手札 2 枚: 売れるのは 1 枚（配備するカード自身は売れない）。コスト 40 には届かない
  assert.equal(deployPairs(targets, [3, 18], 30, 3).find((p) => p.a === 3 && p.b === 13)?.usable, false);
  const t = targets.find((x) => x.cardId === 18);
  assert.ok(t);
  const quote = deployQuote(t, ['P:19'], funds(5));
  assert.equal(quote.cost, 7);
  assert.equal(quote.pay.kind, 'sell');
  assert.equal(quote.pay.need, 1);
  const sel = (over = {}) => ({ cardId: 18, satId: 11, sell: [], useMods: [], extra: null, ...over });
  assert.deepEqual(validateDeploy(sel(), { pay: quote.pay, canDraw: false }), { ok: false, reason: 'needMoreSales' });
  assert.deepEqual(validateDeploy(sel({ sell: [44] }), { pay: quote.pay, canDraw: false }), { ok: true });
  assert.equal(validateDeploy(sel({ sell: [18] }), { pay: quote.pay, canDraw: false }).reason, 'sellsDeployedCard');
  assert.equal(validateDeploy(sel({ cardId: null, satId: null }), { pay: null, canDraw: false }).reason, 'incomplete');
  assert.equal(validateDeploy(sel({ cardId: 18, satId: null }), { pay: null, canDraw: false }).reason, 'incomplete');
  // 引くだけ（通常の配備なし）は、引けるときだけ
  assert.equal(validateDeploy(sel({ cardId: null, satId: null, extra: { op: 'draw' } }), { pay: null, canDraw: false }).ok, false);
  assert.equal(validateDeploy(sel({ cardId: null, satId: null, extra: { op: 'draw' } }), { pay: null, canDraw: true }).ok, true);
  assert.deepEqual(deployActionArgs({}), { op: 'pass' });
  assert.deepEqual(deployActionArgs({ cardId: 18, satId: 11, sell: [44], useMods: ['P:19'] }), { op: 'deploy', cardId: 18, satId: 11, sell: [44], useMods: '["P:19"]' });
  assert.deepEqual(deployActionArgs({ cardId: 3, satId: 11, sell: [], useMods: [] }), { op: 'deploy', cardId: 3, satId: 11 });
  assert.deepEqual(deploySelectionFrom({ op: 'deploy', card: 18, sat: 11, sell: [44], useMods: ['P:19'] }), sel({ sell: [44], useMods: ['P:19'], modsFor: '18:11' }));
  assert.equal(deploySelectionFrom({ op: 'pass' }).cardId, null);
  assert.equal(deploySelectionFrom(null).cardId, null);
  assert.equal(deploySelectionFrom(null).extra, null);
});

// 追加の配備は段階確定（009 追補 2026-11-12）。S1 の targets はサーバーが 1 枚目を衛星に付けた実際の盤面で出した候補
const stagedTargetsRaw = {
  18: [
    // 1 枚目（P010 相当）が付いた衛星 11 は、2 段目のコストがサーバーで -2 されている（クライアントは足し引きしない）
    { satId: 11, tier: 2, cost: 7, blocked: null, minSales: 0, selectable: true },
    { satId: 12, tier: 5, cost: 4, blocked: 'full', minSales: 0, selectable: false },
  ],
  44: [{ satId: 11, tier: 2, cost: 30, blocked: null, minSales: null, selectable: false }],
};

test('配備のステージ: S1 の targets はそのまま使い、売却は 2 枚目のコストに対して判定する', () => {
  const targets = parseTargets(stagedTargetsRaw);
  assert.equal(targets.length, 3);
  assert.equal('next' in targets[0], false, '従来の next は廃止');
  // 手札 [18, 44, 51]、所持 4、売却 3: 2 枚目 18 を衛星 11 へ（コスト 7、不足 3 → 1 枚売る）
  const pairs = deployPairs(targets, [18, 44, 51], 4, 3);
  const same = pairs.find((p) => p.a === 18 && p.b === 11);
  assert.equal(same?.data.cost, 7, 'サーバーの値のまま');
  assert.equal(same?.usable, true);
  assert.equal(same?.data.pay.kind, 'sell');
  assert.equal(same?.data.pay.need, 1);
  assert.equal(pairs.find((p) => p.a === 18 && p.b === 12)?.usable, false, '4 枚上限');
  assert.equal(pairs.find((p) => p.a === 44 && p.b === 11)?.usable, false, '売っても届かない');
  // 売却は 2 枚目のコストだけに対して（1 枚目の分は含めない）
  const sel = { cardId: 18, satId: 11, sell: [], useMods: [], extra: null };
  const pay = same.data.pay;
  assert.equal(validateDeploy(sel, { pay, canDraw: false, optional: true }).reason, 'needMoreSales');
  assert.deepEqual(validateDeploy({ ...sel, sell: [51] }, { pay, canDraw: false, optional: true }), { ok: true });
  assert.equal(validateDeploy({ ...sel, sell: [18] }, { pay, canDraw: false, optional: true }).reason, 'sellsDeployedCard');
  assert.deepEqual(deployedCards(sel), [18]);
  // 2 枚目なしで確定できる。途中まで選んだ状態は不可
  const none = { cardId: null, satId: null, sell: [], useMods: [], extra: null };
  assert.deepEqual(validateDeploy(none, { pay: null, canDraw: false, optional: true }), { ok: true });
  assert.equal(validateDeploy(none, { pay: null, canDraw: false }).reason, 'incomplete', 'S0 は何も選ばないと確定できない');
  assert.equal(validateDeploy({ ...none, cardId: 18 }, { pay: null, canDraw: false, optional: true }).reason, 'incomplete');
});

test('配備のステージ: 送る引数（ステージ / S1 の確定）と復元', () => {
  // [Deploy another card]: 1 枚目をステージ
  assert.deepEqual(deployStageArgs({ cardId: 3, satId: 11, sell: [], useMods: [] }), { cardId: 3, satId: 11 });
  assert.deepEqual(
    deployStageArgs({ cardId: 3, satId: 11, sell: [51], useMods: ['P:19'] }),
    { cardId: 3, satId: 11, sell: [51], useMods: '["P:19"]' },
  );
  // S1 の確定は extra だけ（外側は pass）。S0 の extra.op=deploy は送らない
  assert.deepEqual(
    deploySecondArgs({ cardId: 18, satId: 11, sell: [51], useMods: ['P:20'] }),
    { op: 'pass', extra: '{"op":"deploy","card":18,"sat":11,"sell":[51],"useMods":["P:20"]}' },
  );
  assert.deepEqual(deploySecondArgs({ cardId: 18, satId: 11, sell: [], useMods: [] }), { op: 'pass', extra: '{"op":"deploy","card":18,"sat":11}' });
  assert.deepEqual(deploySecondArgs({ cardId: null, satId: null, sell: [], useMods: [] }), { op: 'pass', extra: '{"op":"pass"}' });
  // S0 の確定は 1 枚引くだけが extra
  assert.deepEqual(deployActionArgs({ cardId: 3, satId: 11, extra: { op: 'draw' } }), { op: 'deploy', cardId: 3, satId: 11, extra: '{"op":"draw"}' });
  assert.deepEqual(deployActionArgs({ extra: { op: 'draw' } }), { op: 'pass', extra: '{"op":"draw"}' });
  assert.deepEqual(deploySelectionFrom({ op: 'pass', extra: { op: 'draw' } }).extra, { op: 'draw' });
  assert.equal(deploySelectionFrom({ op: 'deploy', card: 3, sat: 11, extra: { op: 'deploy', card: 18, sat: 12 } }).extra, null, '追加の配備は S0 の選択ではない');
  // S1 の確定済みの内容から 2 枚目を復元
  assert.deepEqual(
    deploySecondFrom({ op: 'staged', extra: { op: 'deploy', card: 18, sat: 11, sell: [51], useMods: ['P:20'] } }),
    { cardId: 18, satId: 11, sell: [51], useMods: ['P:20'], modsFor: '18:11', extra: null },
  );
  assert.equal(deploySecondFrom({ op: 'staged', extra: { op: 'pass' } }).cardId, null);
  assert.equal(deploySecondFrom({ op: 'staged' }).cardId, null);
});

test('配備のステージ: args の段（S0 / S1）、ステージ済みの 1 枚目、Reset の可否と理由', () => {
  assert.deepEqual(parseStage({ stage: 0, canReset: false }), { staged: false, first: null, canReset: false, resetBlockedReason: null });
  assert.equal(parseStage({}).staged, false);
  const s1 = parseStage({ stage: 1, canReset: true, stage1: { card: 3, satId: 11, tier: 2, paid: 8, sold: [51] }, resetBlockedReason: null });
  assert.deepEqual(s1, { staged: true, first: { card: 3, satId: 11, tier: 2, paid: 8, sold: [51] }, canReset: true, resetBlockedReason: null });
  // 山札から引いた後は Reset 不可。理由がある
  const drawn = parseStage({ stage: 1, canReset: false, stage1: { card: 3, satId: 11, tier: 2, paid: 8, sold: [] }, resetBlockedReason: 'You have drawn cards and cannot undo this deployment' });
  assert.equal(drawn.canReset, false);
  assert.equal(drawn.resetBlockedReason, 'You have drawn cards and cannot undo this deployment');
  // S0 では canReset が真でも Reset は無い
  assert.equal(parseStage({ stage: 0, canReset: true }).canReset, false);
});

test('打ち上げ / 転回: 候補、向き、送信する引数', () => {
  const launchable = parseLaunchable([
    { satId: 13, cost: 10, blocked: null, minSales: 0, selectable: true },
    { satId: 14, cost: 15, blocked: 'no_project', minSales: 0, selectable: false },
    { satId: 15, cost: 15, blocked: null, minSales: 2, selectable: true, useMods: { options: [{ hostKey: 'P:36', cardKey: 'q', reduction: 1, cost: 14 }], all: 14 } },
  ]);
  assert.equal(launchState(launchable[0], funds(12)).usable, true);
  assert.equal(launchState(launchable[1], funds(100)).usable, false);
  assert.equal(launchState(launchable[2], funds(8)).pay.kind, 'sell');
  assert.equal(launchQuote(launchable[2], ['P:36'], funds(8)).cost, 14);
  const turnable = parseTurnable([{ satId: 11, dir: 'NE', blocked: null, selectable: true }, { satId: 12, dir: null, blocked: 'no_inactive_satellite', selectable: false }]);
  assert.equal(turnable[0].dir, 'NE');
  const pay = payState(10, funds(12));
  assert.equal(validateLaunch({ op: 'launch', satId: 13, dir: null, sell: [] }, { pay, canBudget: false }).reason, 'needDirection');
  assert.equal(validateLaunch({ op: 'launch', satId: 13, dir: 'SE', sell: [] }, { pay, canBudget: false }).ok, true);
  for (const dir of ['NE', 'E', 'SE', 'SW', 'W', 'NW']) {
    assert.equal(validateLaunch({ op: 'launch', satId: 13, dir, sell: [] }, { pay, canBudget: false }).ok, true, dir);
  }
  assert.equal(validateLaunch({ op: 'launch', satId: 13, dir: 'N', sell: [] }, { pay, canBudget: false }).ok, false);
  assert.equal(validateLaunch({ op: 'turn', satId: 11, dir: 'NE', sell: [] }, { pay: null, canBudget: false }).ok, true, '同じ向きも選べる（FAQ 行 17）');
  assert.equal(validateLaunch({ op: 'budget', satId: null, dir: null, sell: [] }, { pay: null, canBudget: false }).ok, false);
  assert.equal(validateLaunch({ op: 'budget', satId: null, dir: null, sell: [] }, { pay: null, canBudget: true }).ok, true);
  assert.equal(validateLaunch({ op: 'launch', satId: 13, dir: 'NE', sell: [] }, { pay: payState(20, funds(4, 3, 1)), canBudget: false }).reason, 'cannotPay');
  assert.deepEqual(launchActionArgs({ op: 'launch', satId: 13, dir: 'SE', sell: [], useMods: ['P:36'] }), { op: 'launch', satId: 13, dir: 'SE', useMods: '["P:36"]' });
  assert.deepEqual(launchActionArgs({ op: 'turn', satId: 11, dir: 'NE', sell: [9] }), { op: 'turn', satId: 11, dir: 'NE' });
  assert.deepEqual(launchActionArgs({ op: 'budget' }), { op: 'budget' });
  assert.deepEqual(launchSelectionFrom({ op: 'turn', sat: 11, dir: 'SW' }), { op: 'turn', satId: 11, dir: 'SW', sell: [], useMods: [], modsFor: null });
  assert.equal(launchSelectionFrom({ op: 'pass' }).op, null);
});

test('通信確立: 区域のハイライトの種類、コストの内訳、送信する引数', () => {
  const options = parseLinkable([
    { cell: 20, selectable: true, sats: [{ satId: 11, cost: { area: 5, pioneer: 3, total: 8 }, minSales: 0 }, { satId: 14, cost: { area: 5, pioneer: 3, total: 8 }, minSales: 0 }] },
    { cell: 21, selectable: true, sats: [{ satId: 11, cost: { area: 9, pioneer: 3, total: 12 }, minSales: 3 }] },
    { cell: 22, selectable: false, sats: [{ satId: 11, cost: { area: 30, pioneer: 0, total: 30 }, minSales: null }] },
  ]);
  const pairs = linkPairs(options, funds(10));
  const byCell = (/** @type {number} */ cell) => pairs.filter((p) => p.a === cell);
  assert.equal(cellKind(byCell(20)), 'selectable');
  assert.equal(cellKind(byCell(21)), 'sellable');
  assert.equal(cellKind(byCell(22)), null);
  assert.equal(soleOption(pairs, 21), 11);
  assert.equal(soleOption(pairs, 20), null);
  const quote = linkQuote(options[0], [], funds(10));
  assert.deepEqual(linkBreakdown(options[0], quote.cost, 10), { area: 5, pioneer: 3, modsReduction: 0, total: 8, left: 2, free: false });
  assert.equal(linkBreakdown({ ...options[0], total: 0 }, 0, 10).free, true);
  assert.equal(validateLink({ op: 'link', cell: 21, satId: 11, sell: [] }, { pay: payState(12, funds(10)) }).reason, 'needMoreSales');
  assert.equal(validateLink({ op: 'link', cell: 21, satId: 11, sell: [4] }, { pay: payState(12, funds(10)) }).ok, true);
  assert.equal(validateLink({ op: 'link', cell: null, satId: null, sell: [] }, { pay: null }).reason, 'incomplete');
  assert.equal(validateLink({ op: 'pass', cell: null, satId: null, sell: [] }, { pay: null }).ok, true);
  assert.deepEqual(linkActionArgs({ op: 'link', cell: 21, satId: 11, sell: [4] }), { op: 'link', cell: 21, satId: 11, sell: [4] });
  assert.deepEqual(linkActionArgs({ op: 'pass', cell: 5 }), { op: 'pass' });
});

test('通信確立: サーバーの先駆コスト（受け取り人ごとの配列）は amount の合計を内訳に出す（008 §3-4）', () => {
  const link = (/** @type {{ to: number, amount: number }[]} */ pioneer, /** @type {number} */ total) => {
    const [option] = parseLinkable([{ cell: 20, selectable: true, sats: [{ satId: 11, cost: { area: 5, pioneer, total }, minSales: 0 }] }]);
    return linkBreakdown(option, total, 28);
  };
  assert.deepEqual(link([{ to: 2, amount: 3 }], 8), { area: 5, pioneer: 3, modsReduction: 0, total: 8, left: 20, free: false });
  assert.equal(link([{ to: 2, amount: 3 }, { to: 3, amount: 3 }], 11).pioneer, 6);
  assert.equal(link([{ to: 2, amount: 1 }, { to: 3, amount: 3 }], 9).pioneer, 4, '効果で一部が引かれた受け取り人がいても合計する');
  assert.equal(link([], 5).pioneer, 0);
});

test('マリガンの選択とボタン', () => {
  assert.deepEqual(mulliganButton(0), { kind: 'keep', count: 0 });
  assert.deepEqual(mulliganButton(2), { kind: 'mulligan', count: 2 });
  assert.deepEqual(mulliganPicks([1, 2, 9], [1, 2, 3]), [1, 2]);
  assert.deepEqual(mulliganActionArgs([]), {}, '空配列は送信で落ちるので省く');
  assert.deepEqual(mulliganActionArgs([3, 4]), { discard: [3, 4] });
});

test('ドラフトの渡す相手と受け取る相手（席順の次と前。最後の人の次は先頭）', () => {
  assert.deepEqual(draftNeighbors([1, 2], 1), { passTo: 2, receiveFrom: 2 }, '2 人は同じ相手');
  assert.deepEqual(draftNeighbors([1, 2], 2), { passTo: 1, receiveFrom: 1 });
  assert.deepEqual(draftNeighbors([1, 2, 3], 1), { passTo: 2, receiveFrom: 3 });
  assert.deepEqual(draftNeighbors([1, 2, 3], 3), { passTo: 1, receiveFrom: 2 });
  assert.deepEqual(draftNeighbors([5, 6, 7, 8], 8), { passTo: 5, receiveFrom: 7 });
  assert.deepEqual(draftNeighbors([5, 6, 7, 8], 6), { passTo: 7, receiveFrom: 5 });
  assert.equal(draftNeighbors([1, 2, 3], null), null, '観戦者');
  assert.equal(draftNeighbors([1, 2, 3], 9), null);
});

test('ドラフトの選択の整理・引数・復元', () => {
  assert.equal(draftPicks(3, [1, 3, 5]), 3);
  assert.equal(draftPicks(9, [1, 3, 5]), null, '手元にないカードは落とす');
  assert.equal(draftPicks(null, [1, 3, 5]), null);
  assert.deepEqual(draftActionArgs(3), { card: 3 });
  assert.equal(draftSelectionFrom({ card: 7 }), 7);
  assert.equal(draftSelectionFrom({ card: '7' }), 7);
  assert.equal(draftSelectionFrom(null), null);
  assert.equal(draftSelectionFrom({}), null);
});

test('ドラフトの見出し（4 回目の添え書き）と、画面の英語に pack の語を使わない', () => {
  const first = draftHeading({ pickNo: 1, pickTotal: 4, packSize: 5 }, [1, 2, 3], 2);
  assert.deepEqual(first, { pickNo: 1, pickTotal: 4, packSize: 5, passTo: 3, receiveFrom: 1, same: false, last: false });
  const last = draftHeading({ pickNo: '4', pickTotal: 4, packSize: 2 }, [1, 2], 1);
  assert.deepEqual(last, { pickNo: 4, pickTotal: 4, packSize: 2, passTo: 2, receiveFrom: 2, same: true, last: true });
  assert.equal(draftHeading({ pickNo: 1, pickTotal: 4, packSize: 5 }, [1, 2], null), null);
  const source = readFileSync(new URL('../../src/modules/js/states/DraftState.js', import.meta.url), 'utf8');
  const texts = [...source.matchAll(/_\('((?:[^'\\]|\\.)*)'\)/g)].map((m) => m[1]);
  assert.ok(texts.length >= 8, '文面を取り出せている');
  assert.deepEqual(texts.filter((t) => /pack/i.test(t)), []);
});

const proposalPrivate = {
  drawn: [5, 6, 7, 8, 9],
  keep: 2,
  hand: [1, 2, 3],
  sellValue: 3,
  extra: {
    handDiscard: true,
    handCandidates: [1, 2, 3],
    options: [
      { hostKey: 'P:70', cardKey: 'x', kind: 'EXTRA_DISCARD', reward: 7, tiers: [] },
      { hostKey: 'P:72', cardKey: 'lanchester', kind: 'KEEP_PURCHASE', reward: 0, tiers: { 4: 1, 7: 2, 10: 3 }, affordable: [4], affordableBySelling: [4, 7], maxKeep: 5 },
    ],
  },
};

test('企画: 残す枚数、オプション、売却の同梱', () => {
  const plan = parseProposal(proposalPrivate);
  assert.equal(plan.options[1].tiers.length, 3);
  assert.deepEqual(plan.options[1].tiers[1], { pay: 7, plus: 2 });
  const base = { keep: [5, 6], handDiscard: [], uses: {}, sell: [] };
  assert.equal(requiredKeep(plan, base), 2);
  assert.equal(requiredKeep(plan, { ...base, handDiscard: [1] }), 3, 'P068: 手札から捨てた分だけ多く残せる');
  assert.equal(requiredKeep(plan, { ...base, uses: { 'P:72': 7 } }), 4, 'P072: 7 マヤで +2');
  assert.equal(requiredKeep({ ...plan, drawn: [5, 6] }, { ...base, uses: { 'P:72': 10 } }), 2, '引いた枚数を超えない');
  const ctx = { hand: [1, 2, 3], maya: 5, price: 3 };
  assert.equal(validateProposal(plan, base, ctx).ok, true);
  assert.equal(validateProposal(plan, { ...base, keep: [5] }, ctx).reason, 'keepCount');
  assert.equal(validateProposal(plan, { ...base, keep: [5, 99] }, ctx).reason, 'invalidKeep');
  assert.equal(validateProposal(plan, { ...base, keep: [5, 6, 7, 8], uses: { 'P:72': 7 } }, ctx).reason, 'needMoreSales', 'マヤ 5 では 7 を払えない。売却 1 枚が要る');
  assert.equal(validateProposal(plan, { ...base, keep: [5, 6, 7, 8], uses: { 'P:72': 7 }, sell: [1] }, ctx).ok, true);
  assert.equal(validateProposal(plan, { ...base, keep: [5, 6, 7, 8], uses: { 'P:72': 7 }, sell: [1], handDiscard: [1] }, ctx).reason, 'keepCount');
  assert.equal(validateProposal(plan, { ...base, keep: [5, 6, 7], handDiscard: [1], sell: [1] }, ctx).reason, 'cardUsedTwice');
  assert.equal(validateProposal(plan, { ...base, uses: { 'P:70': 99 } }, ctx).reason, 'invalidExtraDiscard');
  assert.equal(validateProposal(plan, { ...base, uses: { 'P:70': 2 } }, ctx).ok, true);
  assert.equal(validateProposal({ ...plan, handDiscard: false }, { ...base, keep: [5, 6, 7], handDiscard: [1] }, ctx).reason, 'handDiscardNotAllowed');
  assert.equal(optionPayment(plan, { ...base, uses: { 'P:72': 4, 'P:70': 2 } }), 4);
  assert.deepEqual(reservedHand(plan, { ...base, handDiscard: [1], uses: { 'P:70': 2 } }), [1, 2]);
  assert.deepEqual(proposalActionArgs({ keep: [5, 6], handDiscard: [], uses: {}, sell: [] }), { keep: [5, 6] });
  assert.deepEqual(proposalActionArgs({ keep: [5, 6, 7], handDiscard: [1], uses: { 'P:72': 7 }, sell: [2] }), { keep: [5, 6, 7], handDiscard: [1], optionUses: '{"P:72":7}', sell: [2] });
  assert.deepEqual(proposalSelectionFrom({ keep: [5], optionUses: { 'P:72': '7' } }), { keep: [5], handDiscard: [], uses: { 'P:72': 7 }, sell: [] });
  assert.deepEqual(parseProposal({ drawn: [1], keep: 1, extra: [] }).options, []);
});

const p070 = { hostKey: 'P:70', cardKey: 'x', kind: 'EXTRA_DISCARD', reward: 7, tiers: [] };

test('企画: 自動で全部残した人の画面の種類（auto）', () => {
  assert.equal(proposalMode({ drawn: [5, 6], keep: 2, auto: true, extra: [] }), 'auto');
  assert.equal(proposalMode({ drawn: [], keep: 0, auto: true, extra: [] }), 'choose', '引いた枚数 0 は従来の待機の画面');
  assert.equal(proposalMode({ drawn: [5, 6], keep: 1, extra: [] }), 'choose');
});

test('企画: 残す枚数 >= 引いた枚数で P070 を使える人は決定済みの画面（P070 の欄だけ）', () => {
  const mine = { drawn: [5, 6], keep: 2, hand: [1, 2], extra: { handDiscard: false, handCandidates: [], options: [p070] } };
  assert.equal(proposalMode(mine), 'decided');
  const plan = parseProposal(mine);
  // 決定済みの画面は残すカードを全部残す状態から始まる。何も選ばなければそのまま確定できる（P070 を使わない）
  const sel = { keep: [5, 6], handDiscard: [], uses: {}, sell: [] };
  assert.equal(requiredKeep(plan, sel), 2);
  assert.equal(keepComplete(plan, sel), true);
  assert.equal(validateProposal(plan, sel, { hand: [1, 2], maya: 5, price: 3 }).ok, true);
  assert.deepEqual(proposalActionArgs(sel), { keep: [5, 6] });
  // P070 の候補は手札 + 残したカード
  assert.equal(validateProposal(plan, { ...sel, uses: { 'P:70': 6 } }, { hand: [1, 2], maya: 5, price: 3 }).ok, true);
  // 残す枚数 < 引いた枚数なら決定済みではない
  assert.equal(proposalMode({ ...mine, keep: 1 }), 'choose');
});

test('企画: 通常の 91 では、残すカードが未完了のあいだ P070 を使えず、選び直しで解除される', () => {
  const plan = parseProposal({ drawn: [5, 6, 7], keep: 2, hand: [1, 2], extra: { handDiscard: false, handCandidates: [], options: [p070] } });
  const complete = { keep: [5, 6], handDiscard: [], uses: { 'P:70': 6 }, sell: [] };
  assert.equal(keepComplete(plan, complete), true);
  pruneExtraUses(plan, complete, [1, 2]);
  assert.deepEqual(complete.uses, { 'P:70': 6 }, '完了していれば（残すカードを捨てる選択も）そのまま');
  // 1 枚外した（未完了）ので解除する
  const incomplete = { keep: [5], handDiscard: [], uses: { 'P:70': 1 }, sell: [] };
  assert.equal(keepComplete(plan, incomplete), false);
  pruneExtraUses(plan, incomplete, [1, 2]);
  assert.deepEqual(incomplete.uses, {}, '未完了なら手札のカードを選んでいても解除する');
  // 完了のまま、選んでいた残すカードが外れて別のカードに置き換わったら解除する
  const swapped = { keep: [5, 7], handDiscard: [], uses: { 'P:70': 6 }, sell: [] };
  pruneExtraUses(plan, swapped, [1, 2]);
  assert.deepEqual(swapped.uses, {});
});

test('効果の問い: ORDER の並べ替え、EFFECT のフィールド 8 種の検証と答え', () => {
  const win = parseWindow({
    pending: [{ entryId: 1, cardKey: 'a' }],
    hand: [4, 5],
    sellValue: 3,
    questions: [
      { type: 'ORDER', entries: [{ entryId: 7, cardKey: 'a', forced: true }, { entryId: 8, cardKey: 'b', forced: false }, { entryId: 9, cardKey: 'c', forced: false }], defaultOrder: [8, 7] },
      {
        type: 'EFFECT', entryId: 7, cardKey: 'a', mandatory: false, cost: { kind: 'PAY_MAYA', amount: 6, canPay: false, shortfall: 2, canPayBySelling: true },
        fields: [
          { key: 'satellite', type: 'SATELLITE', min: 0, max: 0, candidates: [11, 12], default: null },
          { key: 'area', type: 'AREA', min: 1, max: 1, candidates: [20], default: null },
          { key: 'direction', type: 'DIRECTION', min: 0, max: 0, candidates: ['NE', 'SE'], default: null },
          { key: 'tier', type: 'AMOUNT', min: 0, max: 0, candidates: [4, 7], default: null },
          { key: 'cards', type: 'CARDS', min: 1, max: 2, candidates: [4, 5], default: null },
          { key: 'pairs', type: 'PAIRS', min: 1, max: 1, candidates: [[4, 11], [5, 12]], default: null },
          { key: 'assignment', type: 'ASSIGNMENT', min: 0, max: 0, candidates: [{ card: 1, sat: 11 }], default: { 1: 11 } },
          { key: 'useMods', type: 'USE_MODS', min: 0, max: 1, candidates: ['P:19'], default: null },
        ],
        preview: { costs: [{ card: 4, sat: 11, cost: 9 }] },
      },
    ],
  });
  assert.equal(win.questions.length, 2);
  const [order, effect] = win.questions;
  assert.equal(order.type, 'ORDER');
  assert.deepEqual(initialOrder(order), [8, 7, 9], 'デフォルトの順に、足りない分は entries の並びで補う');
  assert.deepEqual(moveEntry([8, 7, 9], 9, 'top'), [9, 8, 7]);
  assert.deepEqual(moveEntry([8, 7, 9], 7, -1), [7, 8, 9]);
  assert.deepEqual(moveEntry([8, 7, 9], 8, -1), [8, 7, 9]);
  assert.deepEqual(moveEntry([8, 7, 9], 9, 1), [8, 7, 9]);
  assert.equal(effect.type, 'EFFECT');
  if (effect.type !== 'EFFECT') {
    return;
  }
  const values = initialValues(effect);
  assert.equal(values.area, 20, '候補が 1 つなら初期値にする');
  assert.equal(values.satellite, null);
  assert.deepEqual(values.assignment, { 1: 11 });
  assert.equal(validateQuestion(effect, values).key, 'satellite');
  assert.equal(validateField(effect.fields[0], 13).ok, false);
  assert.equal(validateField(effect.fields[2], 'SE').ok, true);
  assert.equal(validateField(effect.fields[3], 5).ok, false);
  assert.equal(validateField(effect.fields[4], [4, 4]).ok, false);
  assert.equal(validateField(effect.fields[4], []).ok, false);
  assert.equal(validateField(effect.fields[5], [[5, 12]]).ok, true);
  assert.equal(validateField(effect.fields[5], [[5, 11]]).ok, false);
  assert.equal(validateField({ key: 'n', type: 'AMOUNT', min: 0, max: 3, candidates: [], default: null }, 3).ok, true);
  assert.equal(validateField({ key: 'n', type: 'AMOUNT', min: 0, max: 3, candidates: [], default: null }, 4).ok, false);
  const done = { satellite: 12, area: 20, direction: 'NE', tier: '7', cards: ['4'], pairs: [[4, 11]], assignment: { 1: '12' }, useMods: [] };
  assert.equal(validateQuestion(effect, done).ok, true);
  assert.deepEqual(answerFields(effect, done), { satellite: 12, area: 20, direction: 'NE', tier: 7, cards: [4], pairs: [[4, 11]], assignment: { 1: 12 }, useMods: [] });
  const args = useEffectArgs(effect, done, [5]);
  assert.equal(args.entryId, 7);
  assert.deepEqual(JSON.parse(String(args.fields)).assignment, { 1: 12 });
  assert.deepEqual(args.sell, [5]);
  assert.equal('sell' in useEffectArgs(effect, done, []), false);
  // 代価: 払えないときは売却の最小枚数（手札のうち、答えが使うカードは売れない）
  assert.equal(mayaToPay(effect, done), 15, '代価 6 + 配備の組のコスト 9');
  assert.deepEqual(reservedCards(effect, done), [4, 4]);
  assert.equal(salesNeeded(effect, done, { maya: 12, price: 3, hand: [4, 5] }), 1);
  assert.equal(salesNeeded(effect, done, { maya: 0, price: 3, hand: [4, 5] }), null, '売れるのは 1 枚だけで届かない');
  assert.equal(pairCost(effect.preview, [4, 11]), 9);
  assert.equal(pairCost({ links: [{ sat: 11, cell: 20, cost: 8 }] }, [11, 20]), 8);
  assert.equal(pairCost({}, [1, 2]), null);
});

test('段階の代価は選んだ段階を払う', () => {
  const q = { type: 'EFFECT', entryId: 1, cardKey: 'p', mandatory: false, cost: { kind: 'PAY_MAYA_TIER', tiers: { 4: 1, 7: 2 } }, fields: [], preview: {} };
  assert.equal(mayaToPay(q, { tier: 7 }), 7);
  assert.equal(mayaToPay(q, {}), 4, '選ぶ前は最安');
  assert.equal(mayaToPay({ ...q, cost: { kind: 'DISCARD_COST', amount: 1 } }, {}), 0);
  assert.equal(mayaToPay({ ...q, cost: { kind: 'NONE' } }, {}), 0);
  assert.deepEqual(fieldDefault({ key: 'x', type: 'USE_MODS', min: 0, max: 2, candidates: ['a'], default: null }), []);
});

test('待機表示は自分を除く', () => {
  assert.deepEqual(parseWaiting([{ player_id: 1, sources: ['a'] }, { player_id: 2, sources: ['b', 'c'] }], 1), [{ playerId: 2, sources: ['b', 'c'] }]);
  assert.deepEqual(parseWaiting(undefined, 1), []);
});

test('カードの識別子（nameId）から名前を引く', () => {
  assert.equal(keyOfNameId('lanchester'), 'P072');
  assert.equal(nameOfNameId('lanchester'), 'Lanchester');
  assert.equal(keyOfNameId('hammer_moon'), 'R001B');
  assert.equal(nameOfNameId('hammer_moon'), 'HAMMER (MOON)');
  assert.equal(nameOfNameId('no_such_card'), 'no such card');
  assert.deepEqual(parseHostKey('P:19'), { kind: 'P', src: 19, cardKey: 'P019' });
  assert.deepEqual(parseHostKey('S:13'), { kind: 'S', src: 13, cardKey: null });
});

test('名声の内訳（N32）', () => {
  const detail = {
    total: 184,
    I: { points: 28, budget: 28 }, II: { points: 3, maya: 33 }, III: { points: 20, land: 3, sea: 14, cells: [] }, IV: { points: 28, regions: ['A', 'B', 'C', 'D', 'E', 'F', 'G'] },
    V: { points: 23, missions: [{ mission: 3, tier: 'EXTRA', points: 18, cells: [] }, { mission: 9, tier: 'EASY', points: 5, cells: [] }] },
    VI: { points: 20, sats: [{ sat_id: 11, fame: 5 }] }, VII: { points: 35, a: 20, b: 5, c: 10 },
    VIII: { points: 24, rewards: [{ card: 'T001', value: 13, rank: 1, points: 18 }, { card: 'T010', value: 4, rank: 2, points: 6 }] }, IX: { points: 3 },
  };
  const s = scoreFromNotification({ player_id: 5, fame: 184, detail, missions: [{ mission: 3, achieved: true }, { mission: 1, achieved: false }] });
  assert.equal(s.total, 184);
  assert.equal(s.rows.length, 9);
  assert.deepEqual(s.rows.map((r) => r.points), [28, 3, 20, 28, 23, 20, 35, 24, 3]);
  assert.deepEqual(s.rows[4].parts, ['mission:3/extra/18', 'mission:9/easy/5']);
  assert.deepEqual(s.rows[2].parts, ['land:3', 'sea:14']);
  assert.deepEqual(s.missions, [{ mission: 3, achieved: true }, { mission: 1, achieved: false }]);
  // getAllDatas の形（ミッションは番号の配列。達成は V から分かる）
  const [fromData] = scoresFromGamedatas({ 5: { fame: detail, missions: [3, 1] }, 6: { fame: null, missions: [2] } }, [5, 6]);
  assert.deepEqual(fromData.missions, [{ mission: 3, achieved: true }, { mission: 1, achieved: false }]);
  assert.equal(scoresFromGamedatas(null, [5]).length, 0);
  // 順位（同点は同順位）
  const ranked = rankScores([playerScore(1, { total: 100 }, []), playerScore(2, { total: 120 }, []), playerScore(3, { total: 100 }, [])]);
  assert.deepEqual(ranked.map((r) => [r.playerId, r.rank]), [[2, 1], [1, 2], [3, 2]]);
});

test('配備のボーナス: 1 枚目を選んだら、ボーナスの使い方を選ぶまで確定に進まない', () => {
  const none = { cardId: null, satId: null, extra: null };
  const main = { cardId: 3, satId: 11, extra: null };
  const ctx = { isBonus: true, canDraw: true, bonusDeclined: false, passing: false };
  // ボーナスなし: 1 枚目が決まれば確定できる
  assert.equal(deployStage(none, { ...ctx, isBonus: false }), 'main');
  assert.equal(deployStage(main, { ...ctx, isBonus: false }), 'ready');
  // ボーナスあり: 1 枚目 → ボーナスの選択（確定は出さない）
  assert.equal(deployStage(none, ctx), 'main');
  assert.equal(deployStage({ cardId: 3, satId: null, extra: null }, ctx), 'main');
  assert.equal(deployStage(main, ctx), 'bonus');
  // 選び終わったら確定できる
  assert.equal(deployStage(main, { ...ctx, bonusDeclined: true }), 'ready');
  assert.equal(deployStage({ ...main, extra: { op: 'draw' } }, ctx), 'ready');
  // [Pass] から: 1 枚引くか、何もしないかを選ぶ
  assert.equal(deployStage(none, { ...ctx, passing: true }), 'bonusOnly');
  assert.equal(deployStage({ ...none, extra: { op: 'draw' } }, { ...ctx, passing: true }), 'ready');
  assert.equal(passNeedsBonusChoice({ isBonus: true, canDraw: true }), true);
  assert.equal(passNeedsBonusChoice({ isBonus: true, canDraw: false }), false);
  assert.equal(passNeedsBonusChoice({ isBonus: false, canDraw: false }), false);
  // 送る内容（サーバーの形のまま）: pass + 1 枚引く
  assert.deepEqual(deployActionArgs({ extra: { op: 'draw' } }), { op: 'pass', extra: '{"op":"draw"}' });
});

test('打ち上げ / 転回: 衛星を先に選んだとき、押せるのは打ち上げか転回のどちらか', () => {
  const launchable = parseLaunchable([
    { satId: 13, cost: 10, blocked: 'no_project' },
    { satId: 15, cost: 15, blocked: null },
  ]);
  const turnable = parseTurnable([{ satId: 11, dir: 'NE', blocked: null }, { satId: 12, dir: 'E', blocked: 'forbidden' }]);
  const ctx = { launchable, turnable, funds: funds(20), isBonus: false };
  assert.deepEqual(satelliteOps(15, ctx), { launch: true, turn: false });
  assert.deepEqual(satelliteOps(13, ctx), { launch: false, turn: false });
  assert.deepEqual(satelliteOps(11, ctx), { launch: false, turn: true });
  assert.deepEqual(satelliteOps(12, ctx), { launch: false, turn: false });
  assert.deepEqual(satelliteOps(null, ctx), { launch: true, turn: true });
  // 払えない打ち上げは選べない / ボーナス（72）に打ち上げはない
  assert.equal(satelliteOps(15, { ...ctx, funds: funds(5, 3, 0) }).launch, false);
  assert.deepEqual(satelliteOps(15, { ...ctx, isBonus: true }), { launch: false, turn: false });
});

test('途中の名声（ゲームオプション 105）: キーが無ければ null、あれば合計と I〜IX（V を除く）の内訳', () => {
  assert.equal(parsePublicFame(undefined), null);
  assert.equal(parsePublicFame(null), null);
  const raw = { 101: { total: '12', detail: { total: 12, I: { points: 8, budget: 8 }, V: { points: 9 }, IX: { points: 4 } } }, 102: { total: 3, detail: { total: 3 } } };
  const fame = parsePublicFame(raw);
  assert.equal(fame?.[101].total, 12);
  const rows = fameBreakdown(fame?.[101].detail ?? {});
  assert.deepEqual(rows.map((r) => r.section), ['I', 'II', 'III', 'IV', 'VI', 'VII', 'VIII', 'IX']);
  assert.equal(rows.find((r) => r.section === 'I')?.points, 8);
  assert.equal(rows.find((r) => r.section === 'IX')?.points, 4);
  assert.equal(rows.find((r) => r.section === 'II')?.points, 0);
  // 通知は届いたプレイヤーの分だけ置き換える。Hidden（キー無し）の通知は何も変えない
  const merged = mergePublicFame(fame, { 101: { total: 15, detail: { total: 15 } } });
  assert.equal(merged?.[101].total, 15);
  assert.equal(merged?.[102].total, 3);
  assert.equal(mergePublicFame(null, undefined), null);
  assert.equal(mergePublicFame(fame, undefined), fame);
});

test('効果の CARDS: 候補がすべて手札のときだけ手札から直接選ぶ', () => {
  const field = (candidates) => ({ key: 'cards', type: 'CARDS', min: 0, max: 2, candidates, default: null });
  assert.equal(cardsInHand(field([3, 18]), [3, 18, 44]), true);
  assert.equal(cardsInHand(field([3, 99]), [3, 18, 44]), false);
  assert.equal(cardsInHand(field([]), [3]), false);
  assert.equal(cardsInHand({ ...field([3]), type: 'PAIRS' }, [3]), false);
});

test('効果の CARDS: 手札を押した結果を上限に収める', () => {
  assert.deepEqual(clampSelection([3], [3, 18], 2), [3, 18]);
  assert.deepEqual(clampSelection([3, 18], [3, 18, 44], 2), [3, 18]);
  assert.deepEqual(clampSelection([3], [18], 1), [18]);
  assert.deepEqual(clampSelection([3], [3, 18], 1), [18]);
  assert.deepEqual(clampSelection([3], [], 1), []);
});

test('効果の SATELLITE: 候補の衛星だけが選べ、選んだ衛星は selected', () => {
  const field = { key: 'satellite', type: 'SATELLITE', min: 1, max: 1, candidates: [11, '12', 14], default: null };
  assert.deepEqual([...satellitePicks(field, 12)], [[11, 'selectable'], [12, 'selected'], [14, 'selectable']]);
  assert.deepEqual([...satellitePicks(field, null)].map(([, s]) => s), ['selectable', 'selectable', 'selectable']);
});

// ---- 問いの対象の衛星・付け替え・衛星名（2026-11-12 追補） ----

const effectQuestion = (o = {}) => ({ type: 'EFFECT', entryId: 1, cardKey: 'triad_booster', mandatory: false, cost: { kind: 'NONE' }, fields: [], preview: {}, hostSat: null, ...o });

test('parseWindow は問いの hostSat を読む（無ければ null）', () => {
  const win = parseWindow({ questions: [{ type: 'EFFECT', entryId: 1, cardKey: 'triad_booster', fields: [], hostSat: '12' }, { type: 'EFFECT', entryId: 2, cardKey: 'juggler', fields: [] }] });
  assert.equal(win.questions[0].hostSat, 12);
  assert.equal(win.questions[1].hostSat, null);
});

test('subjectSatellite: 衛星に紐づく問いだけ。自分で衛星を選ぶ・付け替える問いは強調しない', () => {
  assert.equal(subjectSatellite(effectQuestion({ hostSat: 12 })), 12);
  assert.equal(subjectSatellite(effectQuestion({ hostSat: null })), null);
  assert.equal(subjectSatellite(effectQuestion({ hostSat: 12, fields: [{ key: 'satellite', type: 'SATELLITE', min: 0, max: 0, candidates: [11], default: null }] })), null);
  assert.equal(subjectSatellite(effectQuestion({ hostSat: 12, fields: [{ key: 'assignment', type: 'ASSIGNMENT', min: 0, max: 0, candidates: [], default: {} }] })), null);
  assert.equal(subjectSatellite(effectQuestion({ hostSat: 12, fields: [{ key: 'direction', type: 'DIRECTION', min: 0, max: 0, candidates: ['NE'], default: null }] })), 12);
});

test('付け替え: カードを別の衛星へ動かす。置き先が 4 枚なら動かせない', () => {
  const sats = [13, 15, 16];
  const now = { 5: 13, 6: 13, 7: 15, 8: 15, 9: 15, 10: 15 };
  assert.deepEqual(moveCard(now, 5, 16, sats), { 5: 16, 6: 13, 7: 15, 8: 15, 9: 15, 10: 15 });
  assert.equal(moveCard(now, 5, 15, sats), now);
  assert.equal(moveCard(now, 5, 99, sats), now);
  assert.equal(moveCard(now, 77, 16, sats), now);
  assert.deepEqual(moveCard(now, 7, 15, sats), now);
  assert.deepEqual(assignmentLayout(now, sats), new Map([[13, [5, 6]], [15, [7, 8, 9, 10]], [16, []]]));
});

test('付け替えの置き先: 4 枚の衛星は選べず、今の衛星は選択中', () => {
  const sats = [13, 15, 16];
  const now = { 5: 13, 6: 13, 7: 15, 8: 15, 9: 15, 10: 15 };
  assert.deepEqual([...moveTargets(now, 5, sats)], [[13, 'selected'], [15, 'blocked'], [16, 'selectable']]);
  assert.deepEqual([...moveTargets(now, 7, sats)], [[13, 'selectable'], [15, 'selected'], [16, 'selectable']]);
});

test('衛星の表示名は形状とプラン', () => {
  assert.equal(satelliteLabel('STEALTH', 'PHOBOS', '#1'), 'Stealth (Phobos)');
  assert.equal(satelliteLabel('HAMMER', undefined, '#1'), 'Hammer');
  assert.equal(satelliteLabel(undefined, 'MOON', '#7'), '#7');
});

test('名声の内訳: ミッションの採用区域（枠の描画用）を V の順に取り出す', () => {
  const detail = {
    total: 30,
    V: { points: 23, missions: [{ mission: 3, tier: 'EXTRA', points: 18, cells: [1, 2, 3] }, { mission: 9, tier: 'EASY', points: 5, cells: [40, 41] }] },
  };
  const s = playerScore(1, detail, [3, 9]);
  assert.deepEqual(s.outlines, [
    { mission: 3, slot: 0, tier: 'extra', points: 18, cells: [1, 2, 3] },
    { mission: 9, slot: 1, tier: 'easy', points: 5, cells: [40, 41] },
  ]);
  assert.deepEqual(playerScore(1, { total: 0 }, []).outlines, []);
});

test('ミッションの枠のスロットは、カードの並びでの位置（達成した順ではない）', () => {
  // 1 枚目（M003）が未達成、2 枚目（M009）だけ達成 -> 枠は 1 つで slot 1
  const only2nd = playerScore(1, { total: 5, V: { points: 5, missions: [{ mission: 9, tier: 'EASY', points: 5, cells: [40] }] } }, [{ mission: 3, achieved: false }, { mission: 9, achieved: true }]);
  assert.deepEqual(only2nd.outlines.map((o) => [o.mission, o.slot]), [[9, 1]]);
  assert.deepEqual([...missionFrames(only2nd)], [[9, 1]]);
  // 2 枚とも達成
  const both = playerScore(1, { total: 9, V: { points: 9, missions: [{ mission: 9, tier: 'EASY', points: 5, cells: [40] }, { mission: 3, tier: 'EASY', points: 4, cells: [1] }] } }, [{ mission: 3, achieved: true }, { mission: 9, achieved: true }]);
  assert.deepEqual(both.outlines.map((o) => [o.mission, o.slot]), [[9, 1], [3, 0]]);
  // 0 枚
  const none = playerScore(1, { total: 0 }, [{ mission: 3, achieved: false }, { mission: 9, achieved: false }]);
  assert.deepEqual(none.outlines, []);
  assert.equal(missionFrames(none).size, 0);
  assert.equal(missionFrames(undefined).size, 0);
  // カードの並びに無い番号は内訳の順
  assert.equal(missionSlot([3, 9], 7, 1), 1);
  assert.equal(missionSlot([3, 9], 7), 0);
});

test('終了時のミッションカードの公開: 得点が届いた人だけ番号で表向き', () => {
  const score = playerScore(2, { total: 0 }, [{ mission: 3, achieved: false }, { mission: 9, achieved: true }]);
  assert.deepEqual(revealedMissions(score), [3, 9]);
  assert.equal(revealedMissions(undefined), null);
  assert.equal(revealedMissions(playerScore(2, { total: 0 }, [])), null);
});

test('[Pass] は何も選んでいないときだけ出す（012 追補 U-1）', () => {
  assert.equal(canShowPass(null, null), true);
  assert.equal(canShowPass(null, undefined, [], '', false), true);
  assert.equal(canShowPass(5, null), false);
  assert.equal(canShowPass(null, 0), false);
  assert.equal(canShowPass(null, [3]), false);
  assert.equal(hasPicked(), false);
  assert.equal(hasPicked('launch'), true);
});

test('効果の窓: 注目中の問いは、残っていれば維持、無ければ先頭（ORDER が先。014 §5.1）', () => {
  const e = (/** @type {number} */ entryId) => ({ type: 'EFFECT', entryId, cardKey: 'x', mandatory: false, cost: { kind: 'NONE' }, fields: [], preview: {}, hostSat: null });
  const order = { type: 'ORDER', entries: [{ entryId: 7, cardKey: 'a', forced: false }, { entryId: 8, cardKey: 'b', forced: true }], defaultOrder: [7, 8] };
  assert.equal(questionKey(e(10)), 'e:10');
  assert.equal(questionKey(order), 'o:7,8');
  assert.equal(pickFocus([e(10), e(11), e(12)], null), 'e:10');
  assert.equal(pickFocus([e(10), e(11), e(12)], 'e:11'), 'e:11');
  assert.equal(pickFocus([e(10), e(12)], 'e:11'), 'e:10');
  assert.equal(pickFocus([e(11), order], 'e:11'), 'e:11');
  assert.equal(pickFocus([e(11), order], null), 'o:7,8');
  assert.equal(pickFocus([], 'e:1'), null);
  // 待ち列は EFFECT が 2 件以上のときだけ（1 件・ORDER は出さない）
  assert.equal(queueQuestions([e(10)]).length, 0);
  assert.equal(queueQuestions([order]).length, 0);
  assert.deepEqual(queueQuestions([e(10), e(11)]).map((q) => q.entryId), [10, 11]);
});

test('効果の窓: 数値の入力の形（8 通り以下はボタン、多ければ [−] 値 [+]）と、[−] [+] の押した後の値', () => {
  const f = (/** @type {number} */ min, /** @type {number} */ max) => ({ key: 'amount', type: 'AMOUNT', min, max, candidates: [], default: null });
  assert.deepEqual(numberChoices(f(1, 3)), [1, 2, 3]);
  assert.equal(numberChoices(f(0, 7))?.length, 8);
  assert.equal(numberChoices(f(0, 8)), null);
  assert.equal(numberChoices(f(1, 20)), null);
  assert.deepEqual(numberChoices(f(3, 2)), []);
  assert.equal(stepNumber(null, 1, 2, 9), 2);
  assert.equal(stepNumber(null, -1, 2, 9), 2);
  assert.equal(stepNumber(5, 1, 2, 9), 6);
  assert.equal(stepNumber(9, 1, 2, 9), 9);
  assert.equal(stepNumber(2, -1, 2, 9), 2);
});

test('効果の窓: ${todo} は先頭を小文字にする。付け替えの移動は変えたカードだけ', () => {
  assert.equal(lowerFirst('A satellite'), 'a satellite');
  assert.equal(lowerFirst('a card to deploy and a satellite'), 'a card to deploy and a satellite');
  assert.equal(lowerFirst('2 card(s)'), '2 card(s)');
  assert.equal(lowerFirst(''), '');
  const candidates = [{ card: 1, sat: 11 }, { card: 3, sat: 11 }, { card: 10, sat: 12 }];
  assert.deepEqual(assignmentMoves({ 1: 11, 3: 11, 10: 12 }, candidates), []);
  assert.deepEqual(assignmentMoves({ 1: 14, 3: 11, 10: 11 }, candidates), [{ card: 1, from: 11, to: 14 }, { card: 10, from: 12, to: 11 }]);
});
