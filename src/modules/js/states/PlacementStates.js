/**
 * 11 SetupLaunchPadPlace（1 人ずつ）と 22 PlanningPlot（全員同時）の操作 UI。どちらも売却（[Sell cards]）ができる。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import { CARD_INFO } from '../cards/card-info.js';
import { ActionState } from './ActionState.js';
import { format } from './logic/common.js';
import { choiceActions } from './logic/plot.js';

/**
 * 11 SetupLaunchPadPlace（ACTIVE_PLAYER）: 空いている陸系の区域（args.vacantCells）を選んで [Place launch base] で置く。
 */
export class SetupLaunchPadPlace extends ActionState {
    /**
     * @param {any} game
     * @param {Bga} bga
     */
    constructor(game, bga) {
        super(game, bga);
        this.solo = true;
        /** @type {number | null} */
        this.cell = null;
    }

    reset() {
        this.cell = null;
    }

    renderEdit() {
        const view = this.game.view;
        const cells = Array.isArray(this.args.vacantCells) ? this.args.vacantCells.map(Number) : [];
        if (view === null) {
            return;
        }
        view.stateFrame.selectCells(cells.map((cell) => ({ cell, kind: cell === this.cell ? 'selected' : 'selectable' })), (cell) => {
            this.cell = cell;
            this.refresh();
        });
        this.bga.statusBar.setTitle(this.cell === null ? _('${you} must place your launch base: choose a highlighted area') : format(_('${you} will place your launch base in area ${cell}'), { cell: this.cell }));
        if (this.cell !== null) {
            const cell = this.cell;
            this.bga.statusBar.addActionButton(_('Place launch base'), () => this.send('actPlaceLaunchBase', { cell }, { cell }), { color: 'primary' });
        }
    }
}

/**
 * 22 PlanningPlot（MULTIPLE_ACTIVE）: 選べるアクション（`_private.selectable`）から 1 枚選び、[Confirm] で確定する。確定後も選び直せる（再確定。[Change my choice]）。
 * 自分の領域の行 A のアクションカードをそのまま押して選ぶ（選べる = pe-can、横向き = pe-off、選んだ = pe-picked。確定後は選んだ札に Planned。014 §2.3）。
 * 2 枚ずつ選ぶオプション（`m.actionPicks` = 2。019 §6）では 2 枚選び、横向き（`_private.reusable`）も 1 枚まで選べる。
 */
export class PlanningPlot extends ActionState {
    constructor(/** @type {any} */ game, /** @type {Bga} */ bga) {
        super(game, bga);
        /** @type {number[]} */
        this.picked = [];
    }

    reset() {
        this.picked = [];
    }

    /** @param {Record<string, any> | null} choice */
    restore(choice) {
        this.picked = choiceActions(choice) ?? [];
    }

    /** @param {Record<string, any>} choice */
    summarize(choice) {
        const actions = /** @type {Record<string, { numeral: string, name: string }>} */ (/** @type {unknown} */ (CARD_INFO.actions));
        return (choiceActions(choice) ?? []).map((no) => {
            const info = actions[`A${String(no).padStart(3, '0')}`];
            return info === undefined ? '' : `${info.numeral} ${info.name}`;
        }).filter((text) => text !== '').join(' + ');
    }

    renderConfirmed() {
        const view = this.game.view;
        if (view !== null && view.m.me !== null) {
            // 確定済み: 自分の行 A の選んだ札に Planned の印（他の人には裏向きのカードが場に出る）
            view.areas.get(view.m.me)?.actions.setPlot(true, choiceActions(this.confirmed));
        }
        super.renderConfirmed();
    }

    renderEdit() {
        const view = this.game.view;
        const me = view?.m.me ?? null;
        const row = me === null ? undefined : view?.areas.get(me)?.actions;
        if (view === null || row === undefined || this.mine === null) {
            return;
        }
        const two = view.m.actionPicks === 2;
        row.setPlot(this.confirmed !== null, choiceActions(this.confirmed));
        row.chosen = [...this.picked];
        row.setSelectable((this.mine.selectable ?? []).map(Number), (nos) => {
            this.picked = [...nos];
            this.refresh();
        }, two ? (this.mine.reusable ?? []).map(Number) : []);
        this.bga.statusBar.setTitle(this.title(two));
        if (this.picked.length === (two ? 2 : 1)) {
            const [first, second] = this.picked;
            const params = two ? { actionNo: first, secondActionNo: second } : { actionNo: first };
            const choice = two ? { actions: [first, second] } : { action: first };
            this.bga.statusBar.addActionButton(this.confirmed === null ? _('Confirm') : _('Confirm the new choice'), () => this.send('actConfirmPlot', params, choice), { color: 'primary' });
        }
    }

    /**
     * @param {boolean} two 2 枚ずつ選ぶか
     * @returns {string}
     */
    title(two) {
        if (!two) {
            return this.picked.length === 0 ? _('${you} must choose an Action Card') : _('${you} chose an Action Card. Confirm it');
        }
        if (this.picked.length === 0) {
            return _('${you} must choose 2 Action Cards');
        }
        return this.picked.length === 1 ? _('${you} must choose 1 more Action Card') : _('${you} chose 2 Action Cards. Confirm them');
    }
}
