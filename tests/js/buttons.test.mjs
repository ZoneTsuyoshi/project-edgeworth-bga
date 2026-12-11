/**
 * BGA の addActionButton に渡す params に undefined の値を入れないこと（本物の BGA は classes を split して TypeError になる）。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { definedParams, iconButton, pressButton } from '../../src/modules/js/ui/buttons.js';

/** place() は戻り値を instanceof HTMLElement で見るので、node 用の代用を用意する */
globalThis.HTMLElement ??= class HTMLElement {};

/** params を記録する偽の bga。戻り値は setAttribute を持つ HTMLElement の代用 */
function fakeBga() {
    const calls = [];
    const attrs = [];
    const bga = {
        statusBar: {
            addActionButton: (label, fn, params) => {
                calls.push(params);
                const el = new globalThis.HTMLElement();
                el.setAttribute = (k, v) => attrs.push([k, v]);
                return el;
            },
        },
    };
    return { bga, calls, attrs };
}

function assertNoUndefined(params) {
    assert.ok(params !== undefined && params !== null);
    for (const [key, value] of Object.entries(params)) {
        assert.notEqual(value, undefined, `params.${key} が undefined`);
    }
}

test('definedParams は undefined のキーだけを落とし、false・0・空文字・null は残す', () => {
    const out = definedParams({ a: 1, b: undefined, c: false, d: 0, e: '', f: null });
    assert.deepEqual(out, { a: 1, c: false, d: 0, e: '', f: null });
    assert.equal('b' in out, false);
});

test('pressButton（on = true）は classes が pe-picked で、undefined の値が無い', () => {
    const { bga, calls, attrs } = fakeBga();
    pressButton(bga, {}, 'label', true, () => {});
    assertNoUndefined(calls[0]);
    assert.equal(calls[0].classes, 'pe-picked');
    assert.equal('title' in calls[0], false);
    assert.deepEqual(attrs, [['aria-pressed', 'true']]);
});

test('pressButton（on = false）は classes のキーが無く、title が無ければ title のキーも無い', () => {
    const { bga, calls, attrs } = fakeBga();
    pressButton(bga, {}, 'label', false, () => {});
    assertNoUndefined(calls[0]);
    assert.equal('classes' in calls[0], false);
    assert.equal('title' in calls[0], false);
    assert.deepEqual(attrs, [['aria-pressed', 'false']]);
});

test('pressButton（on = false）に title を渡すと title と aria-label が付く', () => {
    const { bga, calls, attrs } = fakeBga();
    pressButton(bga, {}, 'label', false, () => {}, { title: 'Tip' });
    assertNoUndefined(calls[0]);
    assert.equal(calls[0].title, 'Tip');
    assert.equal('classes' in calls[0], false);
    assert.ok(attrs.some(([k, v]) => k === 'aria-label' && v === 'Tip'));
});

test('iconButton は classes のキーが無く、title がある', () => {
    const { bga, calls } = fakeBga();
    iconButton(bga, {}, 'left', 'Move earlier', () => {});
    assertNoUndefined(calls[0]);
    assert.equal('classes' in calls[0], false);
    assert.equal(calls[0].title, 'Move earlier');
});
