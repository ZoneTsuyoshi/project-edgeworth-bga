// 2 人用オプションルール（アクションカードを 2 枚ずつ選ぶ。仕様書 019 §6、§7）のクライアントの単体テスト。実行: npm run test:js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { actionPicks, setActionPicks } from '../../src/modules/js/cards/action-picks.js';
import { faceItems } from '../../src/modules/js/cards/card-face-text.js';
import { noteTexts } from '../../src/modules/js/cards/card-notes.js';
import { cardTextHtml } from '../../src/modules/js/cards/card-text.js';
import { PlanningPlot } from '../../src/modules/js/states/PlacementStates.js';
import { choiceActions, plotBlock, togglePick } from '../../src/modules/js/states/logic/plot.js';
import { normalizeGamedatas } from '../../src/modules/js/ui/normalize.js';

globalThis._ ??= (/** @type {string} */ s) => s;

const main = (/** @type {string} */ key) => faceItems(key).find((item) => item.id === 'main')?.text ?? '';
const NO_REPEAT_1 = 'You cannot choose it again next round, unless a card effect returns it.';
const NO_REPEAT_2 = 'Next round, only 1 of your 2 chosen cards can be chosen again (card effects aside).';
const CONSECUTIVE = 'This card can be plotted in consecutive rounds.';

test('押すと選び、もう一度押すと取り消す。結果は昇順', () => {
    assert.deepEqual(togglePick([], 4), [4]);
    assert.deepEqual(togglePick([4], 1), [1, 4]);
    assert.deepEqual(togglePick([1, 4], 4), [1]);
});

test('選べない理由: 横向きの 2 枚目が先、次に 2 枚の上限。選んである札は取り消せる', () => {
    assert.equal(plotBlock([], 2, [2, 3]), null);
    assert.equal(plotBlock([2], 1, [2, 3]), null);
    assert.equal(plotBlock([2], 3, [2, 3]), 'reusable');
    assert.equal(plotBlock([1, 2], 3, [2, 3]), 'reusable');
    assert.equal(plotBlock([1, 2], 4, [2, 3]), 'full');
    assert.equal(plotBlock([1, 4], 2, [2, 3]), 'full');
    assert.equal(plotBlock([1, 2], 2, [2, 3]), null);
    assert.equal(plotBlock([1, 2], 1, [2, 3]), null);
});

test('確定内容は action と actions の両方を読む', () => {
    assert.deepEqual(choiceActions({ action: 3 }), [3]);
    assert.deepEqual(choiceActions({ actions: [2, 4] }), [2, 4]);
    assert.equal(choiceActions({}), null);
    assert.equal(choiceActions(null), null);
});

test('要約は番号順に + でつなぐ', () => {
    const summarize = PlanningPlot.prototype.summarize;
    assert.equal(summarize({ actions: [2, 4] }), 'II Deploy + IV Establish Link');
    assert.equal(summarize({ action: 2 }), 'II Deploy');
});

test('actionPicks は getAllDatas に無ければ 1', () => {
    assert.equal(normalizeGamedatas({}, null).actionPicks, 1);
    assert.equal(normalizeGamedatas({ actionPicks: 1 }, null).actionPicks, 1);
    assert.equal(normalizeGamedatas({ actionPicks: 2 }, null).actionPicks, 2);
});

test('2 枚ずつのときは注記と I の面の文が切り替わり、1 枚に戻すと元どおり', () => {
    const before = {
        a001: noteTexts('A001'),
        a002: noteTexts('A002'),
        main: main('A001'),
        main2: main('A002'),
        tip: cardTextHtml('A001', () => 'x.png'),
    };
    assert.equal(actionPicks(), 1);
    assert.ok(before.main.includes(CONSECUTIVE));
    assert.ok(before.a002.includes(NO_REPEAT_1));
    assert.equal(before.a001.length, 1);
    try {
        setActionPicks(2);
        assert.equal(main('A001'), 'Gain [Maya] equal to your [Budget].');
        assert.equal(main('A002'), before.main2);
        assert.deepEqual(noteTexts('A001'), [...before.a001, NO_REPEAT_2]);
        assert.ok(noteTexts('A002').includes(NO_REPEAT_2));
        assert.ok(!noteTexts('A002').includes(NO_REPEAT_1));
        const tip = cardTextHtml('A001', () => 'x.png');
        assert.ok(!tip.includes(CONSECUTIVE));
        assert.ok(tip.includes('pe-tip-notes'));
    } finally {
        setActionPicks(1);
    }
    assert.deepEqual(noteTexts('A001'), before.a001);
    assert.deepEqual(noteTexts('A002'), before.a002);
    assert.equal(main('A001'), before.main);
    assert.equal(cardTextHtml('A001', () => 'x.png'), before.tip);
});
