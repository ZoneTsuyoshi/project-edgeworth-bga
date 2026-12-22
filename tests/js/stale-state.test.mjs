// 確定の応答より先に次の状態へ進んだとき、離れた状態が画面を描き直さないことの確認（N-19）。実行: npm run test:js
import assert from 'node:assert/strict';
import { test } from 'node:test';

globalThis.HTMLElement ??= class HTMLElement {};
globalThis._ ??= (s) => s;

const dir = new URL('../../src/modules/js/states/', import.meta.url);
const { ActionState } = await import(new URL('ActionState.js', dir));
const { DeployState } = await import(new URL('DeployState.js', dir));
const { EffectWindowState } = await import(new URL('EffectWindowState.js', dir));

/** 選択中は「edit」と [Confirm]、確定済みは要約を出すだけの状態 */
class Probe extends ActionState {
    renderEdit() {
        this.bga.statusBar.setTitle('edit');
        this.bga.statusBar.addActionButton('Confirm', () => {});
    }

    summarize(choice) {
        return String(choice.v);
    }
}

/**
 * 偽の game.view と bga。performAction は呼ぶたびに保留し、テストが pending[i] を解決・失敗させる。
 * screen はステータスバーに今出ているもの（removeActionButtons でボタンが消える）。
 */
function setup(Cls) {
    const screen = { title: null, buttons: [] };
    const drawn = { count: 0 };
    const pending = [];
    const noop = () => {};
    const area = {
        hand: { setSelectable: noop, setPlanned: noop, setChosen: noop },
        actions: { setSelectable: noop },
        handTools: { replaceChildren: noop },
        setSatPicks: noop, setSatPlans: noop, setCardPicks: noop, setSubjects: noop, setSubjectCard: noop,
    };
    const view = {
        m: { me: 1, players: { 1: { maya: 0 } }, myHand: [] },
        stateFrame: { leaveSelection: noop, enter: noop, leave: noop },
        tray: { hide: noop, show: noop },
        areas: new Map([[1, area]]),
        pieces: { setSubjects: noop },
        satelliteHandler: null,
        modelListeners: new Set(),
    };
    const bga = {
        statusBar: {
            setTitle: (t) => { drawn.count += 1; screen.title = t; },
            removeActionButtons: () => { screen.buttons = []; },
            addActionButton: (label) => { drawn.count += 1; screen.buttons.push(label); },
        },
        actions: {
            performAction: () => new Promise((resolve, reject) => pending.push({ resolve, reject })),
        },
    };
    const state = new Cls({ view }, bga);
    const enter = () => state.onEnteringState({ _private: {} }, true);
    /** 次の状態の画面に切り替わった状態を作る */
    const moveOn = () => {
        state.onLeavingState();
        screen.title = 'next state';
        screen.buttons = ['next button'];
        drawn.count = 0;
    };
    return { state, screen, drawn, pending, enter, moveOn };
}

const assertUntouched = ({ screen, drawn }) => {
    assert.equal(drawn.count, 0, `離れた状態が描いた: ${screen.title} [${screen.buttons}]`);
    assert.equal(screen.title, 'next state');
    assert.deepEqual(screen.buttons, ['next button']);
};

test('send: 離れていなければ、確定済みの表示（要約と [Change my choice]）になる', async () => {
    const h = setup(Probe);
    h.enter();
    const done = h.state.send('act', {}, { v: 'mine' });
    h.pending[0].resolve();
    await done;
    assert.deepEqual(h.state.confirmed, { v: 'mine' });
    assert.ok(h.screen.title.includes('You have confirmed: mine'));
    assert.deepEqual(h.screen.buttons, ['Change my choice']);
    assert.equal(h.state.sending, false);
});

test('send: 応答を待つ間に状態を離れたら、何も描かず confirmed も変えない', async () => {
    const h = setup(Probe);
    h.enter();
    const done = h.state.send('act', {}, { v: 'mine' });
    h.moveOn();
    h.pending[0].resolve();
    await done;
    assertUntouched(h);
    assert.equal(h.state.confirmed, null);
});

test('send: 離れて同じインスタンスに入り直したら、前の応答は新しい入場の画面・confirmed・sending を壊さない', async () => {
    for (const settle of ['resolve', 'reject']) {
        const h = setup(Probe);
        h.enter();
        const first = h.state.send('act', {}, { v: 'old' });
        h.moveOn();
        h.enter();
        const second = h.state.send('act', {}, { v: 'new' });
        h.drawn.count = 0;
        h.pending[0][settle]();
        await first;
        assert.equal(h.drawn.count, 0, settle);
        assert.equal(h.screen.title, 'edit', settle);
        assert.equal(h.state.confirmed, null, settle);
        assert.equal(h.state.sending, true, settle);
        h.pending[1].resolve();
        await second;
        assert.deepEqual(h.state.confirmed, { v: 'new' }, settle);
        assert.equal(h.state.sending, false, settle);
    }
});

test('send: 失敗したら選択の画面が残り、もう一度送れる', async () => {
    const h = setup(Probe);
    h.enter();
    const failed = h.state.send('act', {}, { v: 'mine' });
    h.pending[0].reject(new Error('server'));
    await failed;
    assert.equal(h.state.confirmed, null);
    assert.equal(h.screen.title, 'edit');
    assert.equal(h.state.sending, false);
    const again = h.state.send('act', {}, { v: 'mine' });
    assert.equal(h.pending.length, 2);
    h.pending[1].resolve();
    await again;
    assert.deepEqual(h.state.confirmed, { v: 'mine' });
});

/** 売却中にして doSell を呼ぶ */
function sell(h, ids) {
    h.state.sellMode = { picked: ids, reserved: [], askAll: false };
    return h.state.doSell();
}

test('doSell: 応答を待つ間に状態を離れたら、何も描かず、売却の後始末もしない', async () => {
    const h = setup(Probe);
    h.enter();
    let after = 0;
    h.state.afterSell = () => { after += 1; };
    const done = sell(h, [7]);
    h.moveOn();
    h.pending[0].resolve();
    await done;
    assertUntouched(h);
    assert.equal(after, 0);
});

test('doSell: 入り直した後に前の応答が来ても、新しい入場の sellMode・sending を壊さない', async () => {
    for (const settle of ['resolve', 'reject']) {
        const h = setup(Probe);
        h.enter();
        const first = sell(h, [7]);
        h.moveOn();
        h.enter();
        h.state.renderSell = () => {};
        const second = sell(h, [8]);
        const mode = h.state.sellMode;
        h.drawn.count = 0;
        h.pending[0][settle]();
        await first;
        assert.equal(h.drawn.count, 0, settle);
        assert.equal(h.state.sellMode, mode, settle);
        assert.equal(h.state.sending, true, settle);
        h.pending[1].resolve();
        await second;
        assert.equal(h.state.sellMode, null, settle);
        assert.equal(h.state.sending, false, settle);
    }
});

test('act（効果の窓）: 応答を待つ間に状態を離れたら、何も描かない', async () => {
    for (const settle of ['resolve', 'reject']) {
        const h = setup(EffectWindowState);
        h.state.onEnteringState({}, true);
        const done = h.state.act('actUseEffect', {}, 1);
        h.moveOn();
        h.pending[0][settle]();
        await done;
        assertUntouched(h);
    }
});

test('act（効果の窓）: 入り直した後に前の応答が来ても、新しい入場の送信中の印を外さない', async () => {
    const h = setup(EffectWindowState);
    h.state.onEnteringState({}, true);
    const first = h.state.act('actUseEffect', {}, 1);
    h.moveOn();
    h.state.onEnteringState({}, true);
    const second = h.state.act('actUseEffect', {}, 1);
    h.drawn.count = 0;
    h.pending[0].resolve();
    await first;
    assert.equal(h.drawn.count, 0);
    assert.ok(h.state.busy.has(1));
    h.pending[1].resolve();
    await second;
    assert.equal(h.state.busy.has(1), false);
    assert.ok(h.drawn.count > 0);
});

test('stageFirst / resetStage: 入り直した後に前の応答が来ても、新しい入場の sending を外さない', async () => {
    const calls = {
        stageFirst: (state) => {
            state.sel.cardId = 1;
            state.sel.satId = 2;
            return state.stageFirst(true);
        },
        resetStage: (state) => state.resetStage(),
    };
    for (const [name, call] of Object.entries(calls)) {
        for (const settle of ['resolve', 'reject']) {
            const h = setup(DeployState);
            h.state.renderEdit = () => {};
            Object.defineProperty(h.state, 'stageInfo', { get: () => ({ staged: false, canReset: true, first: null }) });
            h.enter();
            const first = call(h.state);
            h.moveOn();
            h.enter();
            const second = call(h.state);
            h.pending[0][settle]();
            await first;
            assert.equal(h.state.sending, true, `${name} ${settle}`);
            h.pending[1][settle]();
            await second;
            assert.equal(h.state.sending, false, `${name} ${settle}`);
        }
    }
});

test('離れた後の refresh() と onPlayerActivationChange は何も描かず、入り直せば描く', () => {
    const h = setup(Probe);
    h.enter();
    h.moveOn();
    h.state.refresh();
    h.state.onPlayerActivationChange({}, true);
    assertUntouched(h);
    h.enter();
    assert.equal(h.screen.title, 'edit');
});
