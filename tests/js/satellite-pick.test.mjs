/**
 * 区域を選ぶ場面で衛星コマを押したとき、下の区域を押したのと同じに扱うこと（ui/StateFrame.js の handleCellPick と ui/GameView.js の onSatelliteClick）。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GameView } from '../../src/modules/js/ui/GameView.js';
import { StateFrame } from '../../src/modules/js/ui/StateFrame.js';

globalThis._ ??= (s) => s;

/** 区域 1 = 選べる、2 = 売却すれば選べる、3 = 選択中。それ以外は選べない */
const LIST = [{ cell: 1, kind: 'selectable' }, { cell: 2, kind: 'sellable' }, { cell: 3, kind: 'selected' }];

function setup(list = LIST) {
    const messages = [];
    const picked = [];
    let entries = new Map();
    const highlights = {
        set: (l) => { entries = new Map(l.map((e) => [e.cell, e.kind])); },
        kindOf: (cell) => entries.get(cell),
        pickable: () => [...entries].filter(([, k]) => k === 'selectable' || k === 'sellable').map(([c]) => c),
    };
    const view = { highlights, env: { showMessage: (m) => messages.push(m) }, board: { data: null } };
    const frame = new StateFrame(view);
    const select = (onPick = (cell) => picked.push(cell), offReason) => frame.selectCells(list, onPick, offReason);
    return { frame, select, picked, messages };
}

test('選べる区域・売却すれば選べる区域: pickHandler を呼んで true', () => {
    for (const cell of [1, 2]) {
        const h = setup();
        h.select();
        assert.equal(h.frame.handleCellPick(cell), true);
        assert.deepEqual(h.picked, [cell]);
        assert.deepEqual(h.messages, []);
    }
});

test('選択中の区域: 何もせず true', () => {
    for (const list of [LIST, [{ cell: 3, kind: 'selected' }]]) {
        const h = setup(list);
        h.select();
        assert.equal(h.frame.handleCellPick(3), true);
        assert.deepEqual(h.picked, []);
        assert.deepEqual(h.messages, []);
    }
});

test('選べない区域: 理由を 1 回出して true', () => {
    const h = setup();
    h.select(undefined, 'You cannot reach this area');
    assert.equal(h.frame.handleCellPick(9), true);
    assert.deepEqual(h.picked, []);
    assert.deepEqual(h.messages, ['You cannot reach this area']);
});

test('選択中でない: false で何も起きない', () => {
    const h = setup();
    assert.equal(h.frame.handleCellPick(1), false);
    assert.deepEqual(h.picked, []);
    assert.deepEqual(h.messages, []);
});

test('pickHandler が無い（selectCells を onPick なしで呼ぶ）: false', () => {
    const h = setup();
    h.frame.selectCells(LIST);
    assert.equal(h.frame.handleCellPick(1), false);
    assert.equal(h.frame.handleCellPick(3), false);
    assert.deepEqual(h.messages, []);
});

test('選べる区域も選択中の印も無い: false', () => {
    const h = setup([]);
    h.select();
    assert.equal(h.frame.handleCellPick(1), false);
    assert.deepEqual(h.messages, []);
});

/** GameView は DOM が要るので、onSatelliteClick だけを偽の this で呼ぶ */
function click({ handler, cell = 5, took = false }) {
    const calls = [];
    const view = {
        satelliteHandler: handler === undefined ? null : (id) => { calls.push(['handler', id]); return handler; },
        pieces: { satelliteCell: () => cell },
        stateFrame: { handleCellPick: (c) => { calls.push(['cell', c]); return took; } },
        focusSatellite: (id) => calls.push(['focus', id]),
    };
    GameView.prototype.onSatelliteClick.call(view, 11);
    return calls;
}

test('衛星コマ: satelliteHandler が受けたら、区域の選択も強調もしない', () => {
    assert.deepEqual(click({ handler: true, took: true }), [['handler', 11]]);
});

test('衛星コマ: satelliteHandler が受けなければ、下の区域の選択を試し、受けたら終わり', () => {
    assert.deepEqual(click({ handler: false, took: true }), [['handler', 11], ['cell', 5]]);
    assert.deepEqual(click({ took: true }), [['cell', 5]]);
});

test('衛星コマ: どちらも受けなければ focusSatellite', () => {
    assert.deepEqual(click({ handler: false }), [['handler', 11], ['cell', 5], ['focus', 11]]);
    assert.deepEqual(click({ cell: null, took: true }), [['focus', 11]]);
});
