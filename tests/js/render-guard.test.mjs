// 描画の例外の保護（ActionState.refresh の runGuarded）が全状態クラスに効くことの確認（N-15）。実行: npm run test:js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

globalThis.HTMLElement ??= class HTMLElement {};
globalThis._ ??= (s) => s;

const dir = new URL('../../src/modules/js/states/', import.meta.url);
const { ActionState } = await import(new URL('ActionState.js', dir));
const { EffectWindowState } = await import(new URL('EffectWindowState.js', dir));

test('ActionState の派生クラスは refresh() を上書きしない（上書きすると描画の例外の保護が効かない）', async () => {
    const found = [];
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.js'))) {
        const mod = await import(new URL(file, dir));
        for (const Cls of Object.values(mod)) {
            if (typeof Cls === 'function' && Cls.prototype instanceof ActionState) {
                found.push(Cls.name);
                assert.equal(Object.hasOwn(Cls.prototype, 'refresh'), false, `${Cls.name} が refresh() を上書きしている`);
            }
        }
    }
    assert.ok(found.includes('EffectWindowState'));
    assert.ok(found.includes('DeployState'));
});

/** 偽の game.view と bga でできた EffectWindowState */
function setup() {
    const calls = { title: [], buttons: [] };
    const noop = () => {};
    const area = {
        hand: { setSelectable: noop, setPlanned: noop },
        actions: { setSelectable: noop },
        handTools: { replaceChildren: noop },
        setSatPicks: noop, setSatPlans: noop, setCardPicks: noop, setSubjects: noop, setSubjectCard: noop,
    };
    const view = {
        m: { me: 1, players: {}, myHand: [] },
        stateFrame: { leaveSelection: noop, enter: noop, leave: noop },
        tray: { hide: noop, show: noop },
        areas: new Map([[1, area]]),
        pieces: { setSubjects: noop },
        satelliteHandler: null,
        modelListeners: new Set(),
    };
    const bga = {
        statusBar: {
            setTitle: (t) => calls.title.push(t),
            removeActionButtons: noop,
            addActionButton: (label, fn, params) => calls.buttons.push({ label, fn, params }),
        },
    };
    const state = new EffectWindowState({ view }, bga);
    state.mine = {};
    state.questions = [{ type: 'ORDER', entries: [{ entryId: 1 }] }];
    return { state, calls };
}

test('効果の窓で描画の例外が起きたら、理由と [Reset] が出て、[Reset] は未送信の入力だけを捨てる', (t) => {
    const errors = t.mock.method(console, 'error', () => {});
    const { state, calls } = setup();
    state.renderWindow = () => { throw new Error('boom'); };
    assert.doesNotThrow(() => state.refresh());
    assert.ok(calls.title.at(-1).includes('Could not display this step'));
    assert.ok(calls.title.at(-1).includes('boom'));
    const reset = calls.buttons.find((b) => b.label === 'Reset');
    assert.equal(reset?.params.color, 'alert');
    assert.ok(String(errors.mock.calls[0].arguments[0]).startsWith('[PE]'));

    state.values.set(1, { sig: 'a', values: {} });
    state.sells.set(1, [2]);
    state.orders.set('k', [3]);
    state.pickedCards.set(1, 4);
    state.pairPending.set(1, {});
    state.busy.add(9);
    const questions = state.questions;
    let rendered = 0;
    state.renderWindow = () => { rendered += 1; };
    reset.fn();
    for (const map of [state.values, state.sells, state.orders, state.pickedCards, state.pairPending]) {
        assert.equal(map.size, 0);
    }
    assert.ok(state.busy.has(9));
    assert.equal(state.questions, questions);
    assert.equal(rendered, 1);
});

test('売却モードの描画で例外が起きても、[Reset] で売却モードを抜けて通常の描画に戻る', (t) => {
    t.mock.method(console, 'error', () => {});
    const { state, calls } = setup();
    state.sellMode = { picked: [], reserved: [], askAll: false };
    state.renderSell = () => { throw new Error('sell boom'); };
    let rendered = 0;
    state.renderWindow = () => { rendered += 1; };
    state.refresh();
    assert.ok(calls.title.at(-1).includes('Could not display this step'));
    assert.equal(rendered, 0);
    calls.buttons.find((b) => b.label === 'Reset').fn();
    assert.equal(state.sellMode, null);
    assert.equal(rendered, 1);
    assert.equal(calls.title.filter((x) => x.includes('Could not display this step')).length, 1);
});
