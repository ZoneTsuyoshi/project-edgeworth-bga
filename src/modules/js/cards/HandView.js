/**
 * 手札（プロジェクトカード）とアクションカード 5 枚（仕様書 012 §4.4、§12）。
 * 手札は本人のみ ID の並び（他プレイヤーの枚数はプレイヤーパネルだけ。012 追補 U-5）。アクションカードは全員の状態が公開（010 §6.1）。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import { actionKey, projectKey } from './sprite-layout.js';
import { createCard, createCardBack } from './CardView.js';
import { el } from '../ui/dom.js';
import { refuse } from '../ui/refuse.js';
import { actionPicks } from './action-picks.js';
import { plotBlock, togglePick } from '../states/logic/plot.js';
import { tipLine } from '../ui/Tips.js';
import { stepLabels } from '../ui/RoundTrack.js';

/**
 * 選択できるカードの集まり。クリックで選択を切り替える（単一 / 複数）。
 */
class Selectable {
    constructor() {
        /** @type {Set<number> | null} 選べる ID。null なら選択モードでない */
        this.allowed = null;
        this.multi = false;
        /** @type {Set<number>} */
        this.chosen = new Set();
        /** @type {(ids: number[]) => void} */
        this.onChange = () => {};
        /** @type {Map<number, string>} 押せないカードの理由 */
        this.reasons = new Map();
    }
}

export class HandView {
    /**
     * @param {import('./CardView.js').Env} env
     * @param {import('../ui/Tips.js').Tips} tips
     * @param {HTMLElement} root
     */
    constructor(env, tips, root) {
        this.env = env;
        this.tips = tips;
        this.root = root;
        root.classList.add('pe-hand');
        /** @type {number[]} */
        this.ids = [];
        this.count = 0;
        this.sel = new Selectable();
        /** @type {Map<number, string>} 予定のカード（確定済みの内容が使うカード）→ 札の文言 */
        this.planned = new Map();
    }

    /**
     * 確定済みの内容が使う手札に「予定」の印を付ける（本人の画面だけ）。null で外す。
     * @param {Map<number, string> | null} planned
     */
    setPlanned(planned) {
        this.planned = planned ?? new Map();
        this.render();
    }

    /**
     * 本人の手札（ID の並び）を描く。
     * @param {number[]} ids
     */
    setCards(ids) {
        this.ids = [...ids];
        this.count = ids.length;
        this.sel.chosen = new Set([...this.sel.chosen].filter((id) => this.ids.includes(id)));
        this.render();
    }

    /**
     * 選択モードにする。ids が null で解除。
     * @param {number[] | null} ids 選べるカード
     * @param {{ multi?: boolean, onChange?: (ids: number[]) => void, reasons?: Map<number, string> }} [opts] reasons = 押せないカードの理由（ツールチップ）
     */
    setSelectable(ids, opts = {}) {
        this.sel.allowed = ids === null ? null : new Set(ids);
        this.sel.reasons = opts.reasons ?? new Map();
        this.sel.multi = opts.multi === true;
        this.sel.onChange = opts.onChange ?? (() => {});
        if (ids === null) {
            this.sel.chosen.clear();
        }
        this.render();
    }

    /**
     * 選択中のカードを置き換える（選択モードのまま描き直す）。
     * @param {number[]} ids
     */
    setChosen(ids) {
        this.sel.chosen = new Set(ids.filter((id) => this.ids.includes(id)));
        this.render();
    }

    /** @returns {number[]} */
    selected() {
        return [...this.sel.chosen];
    }

    render() {
        this.root.replaceChildren();
        if (this.ids.length === 0) {
            this.root.append(el('span', { class: 'pe-hand-empty' }, [_('No cards in hand')]));
            return;
        }
        for (const id of this.ids) {
            const card = createCard(this.env, projectKey(id), { classes: ['pe-hand-card'] });
            card.dataset.id = String(id);
            // 選べない理由があれば、カードの本文の下に足す。押したときもメッセージで出す（014 §6.3）
            this.tips.card(card, projectKey(id), () => {
                const reason = this.sel.allowed !== null && !this.sel.allowed.has(id) ? this.sel.reasons.get(id) : undefined;
                return reason === undefined ? null : tipLine(reason, null, 'pe-tip-reason');
            });
            if (this.sel.allowed?.has(id)) {
                card.classList.add('pe-can');
                card.tabIndex = 0;
                card.addEventListener('click', () => this.toggle(id));
            } else if (this.sel.allowed !== null) {
                card.classList.add('pe-off');
                card.addEventListener('click', () => refuse(this.env, this.sel.reasons.get(id)));
            }
            card.classList.toggle('pe-picked', this.sel.chosen.has(id));
            const plan = this.planned.get(id);
            if (plan !== undefined) {
                card.classList.add('pe-planned');
                card.append(el('span', { class: 'pe-plan-badge' }, [plan]));
            }
            // 名前はカードの上に翻訳できる文字で出るので、キャプションは付けない（015 §7）
            this.root.append(el('div', { class: 'pe-card-slot' }, [card]));
        }
    }

    /**
     * @param {number} id
     */
    toggle(id) {
        if (this.sel.chosen.has(id)) {
            this.sel.chosen.delete(id);
        } else {
            if (!this.sel.multi) {
                this.sel.chosen.clear();
            }
            this.sel.chosen.add(id);
        }
        this.render();
        this.sel.onChange(this.selected());
    }
}

/** アクションカードの状態（010 §6.1）: 0 = 手札、1 = 縦（今ラウンドに選んだ）、2 = 横（前ラウンドに選んだ I 以外） */
export const ACTION_HAND = 0;
export const ACTION_UPRIGHT = 1;
export const ACTION_SIDEWAYS = 2;

export class ActionRow {
    /**
     * @param {import('./CardView.js').Env} env
     * @param {import('../ui/Tips.js').Tips} tips
     * @param {HTMLElement} root
     * @param {{ mine: boolean }} opts
     */
    constructor(env, tips, root, opts) {
        this.env = env;
        this.tips = tips;
        this.root = root;
        this.mine = opts.mine;
        root.classList.add('pe-actions');
        root.classList.toggle('pe-actions-other', !opts.mine);
        /** @type {Record<string, number>} */
        this.states = {};
        /** 確定済み（公開前）か。本人は選んだアクション番号も分かる */
        this.plot = { confirmed: false, actionNos: /** @type {number[] | null} */ (null) };
        /** @type {Set<number> | null} */
        this.allowed = null;
        /** 横向きのまま選べる番号（2 枚ずつ選ぶとき。019 §6.1） @type {number[]} */
        this.reusable = [];
        /** @type {number[]} */
        this.chosen = [];
        /** @type {(nos: number[]) => void} */
        this.onChange = () => {};
    }

    /**
     * @param {Record<string, number>} states アクション番号 → 状態
     */
    setStates(states) {
        this.states = states;
        this.render();
    }

    /**
     * @param {boolean} confirmed
     * @param {number[] | null} [actionNos] 本人だけ分かる選択（010 §9）。null は「分からない」で、確定済みのままなら前の値を保つ
     */
    setPlot(confirmed, actionNos = null) {
        this.plot = { confirmed, actionNos: this.mine && confirmed ? (actionNos ?? this.plot.actionNos) : null };
        this.render();
    }

    /**
     * 計画フェイズで選べるアクション（args の `_private.selectable` と、2 枚ずつのときは `reusable`）。null で解除。
     * @param {number[] | null} nos
     * @param {(nos: number[]) => void} [onChange]
     * @param {number[]} [reusable] 横向きのまま選べる番号
     */
    setSelectable(nos, onChange = () => {}, reusable = []) {
        this.reusable = nos === null ? [] : reusable;
        this.allowed = nos === null ? null : new Set([...nos, ...this.reusable]);
        this.onChange = onChange;
        if (nos === null) {
            this.chosen = [];
        }
        this.render();
    }

    render() {
        const two = actionPicks() === 2;
        this.root.replaceChildren();
        for (let no = 1; no <= 5; no++) {
            const state = this.states[no] ?? ACTION_HAND;
            const sideways = state === ACTION_SIDEWAYS;
            const slot = el('div', { class: `pe-action-slot${sideways ? ' pe-action-slot-side' : ''}` });
            const card = createCard(this.env, actionKey(no), { classes: ['pe-action-card', `pe-action-state-${state}`] });
            card.dataset.no = String(no);
            if (sideways) {
                card.classList.add('pe-sideways');
            }
            this.tips.card(card, actionKey(no), () => (sideways ? tipLine(two ? _('Used last round. Only 1 such card can be chosen again each round.') : _('Used last round. Returns to your hand next round.'), null, 'pe-tip-reason') : null));
            const blocked = two && this.allowed?.has(no) ? plotBlock(this.chosen, no, this.reusable) : null;
            if (this.allowed?.has(no) && blocked === null) {
                card.classList.add('pe-can');
                card.tabIndex = 0;
                card.addEventListener('click', () => {
                    this.chosen = two ? togglePick(this.chosen, no) : this.chosen.includes(no) ? [] : [no];
                    this.render();
                    this.onChange(this.chosen);
                });
            } else if (this.allowed !== null) {
                // 選べない（横向き = 前のラウンドに使った。2 枚ずつのときは、もう選べない組み合わせ）。押すと理由を出す（014 §6.3）
                card.classList.add('pe-off');
                card.addEventListener('click', () => refuse(this.env, offReason(blocked, sideways)));
            }
            card.classList.toggle('pe-picked', this.chosen.includes(no));
            const box = el('div', { class: 'pe-action-box' }, [card]);
            // 確定済みの本人: 選んだ札に Planned の印（自分の領域には裏向きのスロットを出さない。014 §2.3）
            if (this.mine && this.plot.confirmed && this.plot.actionNos?.includes(no)) {
                card.classList.add('pe-planned');
                // 横向きのカード（2 枚ずつのときは選び直せる）は、文字が回らないよう箱の側に付ける
                (sideways ? box : card).append(el('span', { class: 'pe-plan-badge' }, [_('Planned')]));
            }
            slot.append(box);
            if (this.mine) {
                // 自分のアクションカードの下に英語名のキャプション（I Budget 形。014 §2.3）
                slot.append(el('span', { class: 'pe-card-name' }, [actionCaption(no)]));
            }
            this.root.append(slot);
        }
        // 確定済み（公開前）: 他のプレイヤーは場に裏向きのカードが選ぶ枚数だけ出る（✓ は廃止。BGA 標準のアクティブ表示に任せる。014 §4.4）。自分の領域には出さない
        if (this.plot.confirmed && !this.mine) {
            for (let i = 0; i < actionPicks(); i++) {
                const back = createCardBack(this.env, 'AREV', ['pe-action-card', 'pe-action-plot']);
                this.tips.text(back, _('Planned Action Card (face down). Revealed when all players have chosen.'));
                this.root.append(el('div', { class: 'pe-action-slot pe-action-plotslot' }, [el('div', { class: 'pe-action-box' }, [back])]));
            }
        }
    }
}

/**
 * 選べないアクションカードを押したときの理由。
 * @param {'reusable' | 'full' | null} blocked 2 枚ずつ選ぶときの理由（states/logic/plot.js）
 * @param {boolean} sideways
 * @returns {string | undefined}
 */
function offReason(blocked, sideways) {
    if (blocked === 'reusable') {
        return _('You can choose only 1 Action Card used last round. Cancel it to choose this one.');
    }
    if (blocked === 'full') {
        return _('You can choose only 2 Action Cards. Cancel one to choose another.');
    }
    return sideways ? _('Used last round. Returns to your hand next round.') : undefined;
}

/**
 * アクションカードのキャプション（`IV Link` 形）。ラウンドトラックと同じ短い名前（翻訳の対象）を使う。
 * カード名（`IV Establish Link`）より短く、narrow の幅 64 px でも 2 行以内に収まる。
 * @param {number} no 1〜5
 * @returns {string}
 */
function actionCaption(no) {
    const label = stepLabels()[no];
    // `Launch/Turn` が単語の途中で折れないよう、スラッシュの後ろでだけ折り返せるようにする（幅ゼロの空白）
    return label === undefined ? String(no) : `${label.numeral} ${label.name.replaceAll('/', '/​')}`;
}
