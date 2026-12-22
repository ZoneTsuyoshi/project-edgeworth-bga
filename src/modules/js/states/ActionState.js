/**
 * 同時選択の状態の操作 UI の共通部分（仕様書 008 §2-1〜§2-6、012 §6）。派生クラスは、選択の初期値・描画（renderEdit）・要約・送信だけを書く。
 *
 * 流れ: 選ぶ（edit）→ [Confirm] で確定（confirmed。[Change my choice] で選び直せる）。全員が確定するまで何度でも上書きできる。
 * どの状態でも [Sell cards] で手札を売れる（sell モード）。売却は取り消せない。手札をすべて売るときだけ確認を挟む。
 *
 * 注意（姉妹リポジトリで直した不具合）:
 *  - 同時選択の状態は、入場した時点ではまだ本人がアクティブになっていないことがある（setPlayersMultiactive は入場後）。
 *    UI は onEnteringState と onPlayerActivationChange の両方で（冪等に）組み立てる。
 *  - 確定すると本人は非アクティブになる（案 B）。args は入場時のままなので、確定した内容は送信に成功した時点でクライアントが覚える。
 *  - 確定済みの人は非アクティブなので、performAction は checkAction: false で送る。
 *  - 空配列は送信で落ちる。送る引数は compact() で空を省く。
 *  - 最後に確定した人では、performAction の応答より先に次の状態へ進むことがある。await の後は enteredGuard() で同じ入場のままか確かめ、
 *    違っていれば何も書き換えず・描かない。状態のインスタンスは入り直すので、「入っているか」だけでは区別できない（N-19）。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import { ChoiceState } from './ChoiceState.js';
import { el } from '../ui/dom.js';
import { HandTargets } from './HandTargets.js';
import { costLine, directionPad } from '../ui/Tray.js';
import { errorText, format, privateOf, runGuarded, sellableHand, sellsWholeHand, sellTotal, validMods } from './logic/common.js';
import { modOptionText, modName } from './texts.js';
import { definedParams, pressButton } from '../ui/buttons.js';

export class ActionState extends ChoiceState {
    /**
     * @param {{ view: import('../ui/GameView.js').GameView | null }} game
     * @param {Bga} bga
     */
    constructor(game, bga) {
        super(game, bga);
        /** @type {Record<string, any>} */
        this.args = {};
        this.active = false;
        /** @type {Record<string, any> | null} 自分の `_private` */
        this.mine = null;
        /** @type {Record<string, any> | null} 確定済みの内容（サーバーの myChoice と同じ形） */
        this.confirmed = null;
        /** 確定済みから選び直している最中か */
        this.editing = false;
        /** @type {{ picked: number[], reserved: number[], askAll: boolean } | null} 売却中の状態 */
        this.sellMode = null;
        this.sending = false;
        /** 入場の番号（入り直すたびに増える） */
        this.entry = 0;
        /** 状態を離れて、まだ入り直していないか */
        this.left = false;
        /** 1 人ずつ順番に操作する状態（_private が無い。11 SetupLaunchPadPlace） */
        this.solo = false;
        /** @type {(() => void) | null} */
        this.unsubscribe = null;
        /** @type {import('./HandTargets.js').HandTarget[]} 今の画面で登録された、手札を選ぶ欄（B-2） */
        this.handDefs = [];
        /** @type {Map<string, HTMLElement>} */
        this.handSlots = new Map();
        /** @type {string | null | undefined} 選択中の欄（未設定は undefined） */
        this.handActive = undefined;
        /** @type {string | null} 手札が見えるまでスクロールした欄 */
        this.handShown = null;
        /** 未完了の欄がなく欄が複数のとき、手札を使わない状態から始めるか（企画） */
        this.handIdle = false;
        /** @type {HandTargets | null} 今の画面の欄の管理（描き直しのたびに作り直す） */
        this.handTargets = null;
        /** 欄のタイトルでステータスバーを上書きしない（効果の窓は自分でタイトルを決める） */
        this.fixedTitle = false;
    }

    /** 売却に使う手札の今の状態（通知で更新されるモデルから読む） */
    get hand() {
        return this.game.view?.m.myHand ?? [];
    }

    get maya() {
        const m = this.game.view?.m;
        return m === undefined || m === null || m.me === null ? 0 : m.players[m.me].maya;
    }

    get price() {
        return Number.parseInt(String(this.mine?.sellValue ?? 3), 10) || 0;
    }

    /**
     * @param {Record<string, any>} args
     * @param {boolean} isActive
     */
    onEnteringState(args, isActive) {
        this.entry += 1;
        this.left = false;
        const view = this.game.view;
        if (view === null) {
            return;
        }
        this.args = args;
        this.active = isActive;
        view.stateFrame.enter(this.constructor.name, args, isActive);
        this.mine = privateOf(args, view.m.me) ?? (this.solo ? {} : null);
        this.confirmed = this.mine?.myChoice ?? null;
        this.editing = false;
        this.sellMode = null;
        this.sending = false;
        this.handActive = undefined;
        this.handShown = null;
        this.reset();
        this.unsubscribe?.();
        const listener = (/** @type {string} */ name) => {
            if (['cardsDiscarded', 'mayaChanged', 'handCardsAdded'].includes(name)) {
                this.refresh();
            }
        };
        view.modelListeners.add(listener);
        this.unsubscribe = () => view.modelListeners.delete(listener);
        this.refresh();
    }

    /**
     * 本人がアクティブになった / ならなくなった。
     * @param {unknown} _args
     * @param {boolean} isActive
     */
    onPlayerActivationChange(_args, isActive) {
        this.active = isActive;
        if (this.game.view !== null) {
            this.refresh();
        }
    }

    onLeavingState() {
        this.left = true;
        this.unsubscribe?.();
        this.unsubscribe = null;
        this.clearUi();
        this.clearHandTools();
        this.bga.statusBar.removeActionButtons();
        super.onLeavingState();
    }

    // ---- 派生クラスが実装する ----

    /** 選択を初期状態にする（入場時） */
    reset() {}

    /**
     * 確定済みの内容から選択を復元する（[Change my choice]）。
     * @param {Record<string, any> | null} _choice
     */
    restore(_choice) {}

    /** 選んでいる最中の描画（タイトル、ボタン、盤面・手札・衛星の選択）。選択に変化があるたびに呼ばれる */
    renderEdit() {}

    /**
     * 確定済みの内容の要約（ステータスバーに出す）。
     * @param {Record<string, any>} _choice
     * @returns {string}
     */
    summarize(_choice) {
        return '';
    }

    /** @returns {string} 選択中のタイトル（BGA の自動のタイトルの代わり） */
    // 派生クラスの renderEdit が setTitle を呼ぶ

    /**
     * 確定済みの内容を、待機中に盤面・衛星・手札の上へ「予定」として出す（本人の画面だけ。他のプレイヤーの未公開の選択は出さない）。
     * @param {Record<string, any>} _choice
     */
    showPlan(_choice) {}

    // ---- 共通の流れ ----

    /**
     * await の前に呼ぶ。返る関数は、呼んだときと同じ入場のままなら真。
     * @returns {() => boolean}
     */
    enteredGuard() {
        const entry = this.entry;
        return () => !this.left && this.entry === entry;
    }

    /**
     * 描き直す。描画の途中で例外が起きたら、画面を中途半端なまま止めず、原因をコンソールに出し、ステータスバーに理由と [Reset] を出す
     * （2026-12-09: 衛星を選んだ直後に例外で止まり、衛星と手札には選択の印、ステータスバーは前の文のまま [Confirm] も出ない状態になった）。
     * 状態を離れている間は何も描かない（遅れて届いた応答や通知が、次の状態の画面を上書きしないように。N-19）。
     */
    refresh() {
        if (this.left) {
            return;
        }
        runGuarded(() => this.renderAll(), (error) => this.recoverFromRenderError(error));
    }

    /**
     * 描画の例外からの復旧。選択の印（盤面・手札・衛星）を外し、理由をステータスバーに出して、選択をやり直せるようにする。
     * 例外は握りつぶさずコンソールに残す。
     * @param {unknown} error
     */
    recoverFromRenderError(error) {
        console.error('[PE] 操作 UI の描画で例外', this.constructor.name, error);
        runGuarded(() => {
            this.clearUi();
            this.bga.statusBar.removeActionButtons();
            this.bga.statusBar.setTitle(format(_('Could not display this step (${reason}). Press Reset and choose again'), { reason: errorText(error) }));
            this.bga.statusBar.addActionButton(_('Reset'), () => {
                this.sellMode = null;
                this.handActive = undefined;
                this.reset();
                this.refresh();
            }, { color: 'alert' });
        }, (second) => console.error('[PE] 復旧の描画でも例外', second));
    }

    renderAll() {
        const view = this.game.view;
        if (view === null) {
            return;
        }
        this.clearUi();
        this.bga.statusBar.removeActionButtons();
        const me = view.m.me;
        if (me === null || this.mine === null) {
            this.bga.statusBar.setTitle(_('Waiting for other players'));
            return;
        }
        if (this.sellMode !== null) {
            this.renderSell();
            return;
        }
        if (this.confirmed !== null && !this.editing) {
            this.renderConfirmed();
            return;
        }
        if (!this.active && !this.editing) {
            this.bga.statusBar.setTitle(_('Waiting for other players'));
            return;
        }
        this.renderEdit();
        this.addSellButton();
        this.mountHandTargets();
    }

    // ---- 手札を選ぶ欄（B-2） ----

    /**
     * 手札を選ぶ欄を登録し、パネルに置く場所（欄の部品が後で入る）を返す。renderEdit の中で呼ぶ。
     * @param {import('./HandTargets.js').HandTarget} def
     * @returns {HTMLElement}
     */
    handField(def) {
        this.handDefs = this.handDefs.filter((d) => d.id !== def.id);
        this.handDefs.push(def);
        const slot = el('div', { class: 'pe-handfield-slot', dataset: { target: def.id } });
        this.handSlots.set(def.id, slot);
        return slot;
    }

    /** 登録した欄を捨てる（描き直しの前） */
    resetHandFields() {
        this.handDefs = [];
        this.handSlots.clear();
    }

    /**
     * 登録した欄に部品を入れ、手札のゾーンを選択中の欄に割り当てる。欄が選択中に変わったら手札までスクロールし、タイトルを欄の指示に変える。
     */
    mountHandTargets() {
        const view = this.game.view;
        const me = view?.m.me ?? null;
        this.handTargets = null;
        if (view === null || me === null || this.handDefs.length === 0) {
            this.handShown = null;
            return;
        }
        const hand = view.areas.get(me)?.hand;
        if (hand === undefined) {
            return;
        }
        const targets = new HandTargets({
            hand,
            targets: this.handDefs,
            active: this.handActive,
            idleWhenComplete: this.handIdle,
            setActive: (id) => {
                this.handActive = id;
            },
            refresh: () => this.refresh(),
            addButton: (label, callback, opts) => this.bga.statusBar.addActionButton(label, callback, definedParams(opts ?? {})),
        });
        this.handTargets = targets;
        for (const def of this.handDefs) {
            this.handSlots.get(def.id)?.replaceChildren(targets.section(def.id));
        }
        targets.apply();
        const title = this.fixedTitle ? null : targets.activeTitle();
        if (title !== null) {
            this.bga.statusBar.setTitle(title);
        }
        if (targets.active !== this.handShown) {
            if (targets.active !== null) {
                targets.reveal();
            }
            this.handShown = targets.active;
        }
    }

    /** 自分の手札の見出しの行のボタンの置き場（[Sell cards]）を空にする（destination のボタンは removeActionButtons で消えない） */
    clearHandTools() {
        const view = this.game.view;
        const me = view?.m.me ?? null;
        if (view !== null && me !== null) {
            view.areas.get(me)?.handTools.replaceChildren();
        }
    }

    /** 盤面・手札・衛星の選択の表示をすべて外す */
    clearUi() {
        const view = this.game.view;
        if (view === null) {
            return;
        }
        view.stateFrame.leaveSelection();
        view.satelliteHandler = null;
        view.tray.hide();
        this.resetHandFields();
        this.clearHandTools();
        const me = view.m.me;
        if (me !== null) {
            const area = view.areas.get(me);
            area?.hand.setSelectable(null);
            area?.actions.setSelectable(null);
            area?.setSatPicks(null);
            area?.setSatPlans(null);
            area?.hand.setPlanned(null);
        }
    }

    /**
     * 確定済み: 要約と [Change my choice]。
     */
    renderConfirmed() {
        const choice = this.confirmed ?? {};
        const summary = this.summarize(choice);
        this.bga.statusBar.setTitle(summary === '' ? _('You have confirmed. Waiting for other players') : format(_('You have confirmed: ${summary}. Waiting for other players'), { summary }));
        this.showPlan(choice);
        this.bga.statusBar.addActionButton(_('Change my choice'), () => {
            this.editing = true;
            this.restore(this.confirmed);
            this.refresh();
        }, { color: 'alert' });
        this.addSellButton();
    }

    /**
     * 確定して送る。成功したら確定済みの表示にする。
     * @param {string} action
     * @param {Record<string, unknown>} args
     * @param {Record<string, any>} choice サーバーの myChoice と同じ形の確定内容（復元と要約に使う）
     */
    async send(action, args, choice) {
        if (this.sending) {
            return;
        }
        const stillEntered = this.enteredGuard();
        this.sending = true;
        try {
            await this.bga.actions.performAction(action, args, { checkAction: false });
        } catch {
            // エラーは BGA が表示する。選択はそのまま残す
            if (stillEntered()) {
                this.sending = false;
            }
            return;
        }
        if (!stillEntered()) {
            return;
        }
        this.sending = false;
        this.confirmed = choice;
        this.editing = false;
        this.refresh();
    }

    // ---- コストの内訳・起動の修正・売却の同梱（配備・打ち上げ・通信確立で共通） ----

    /**
     * トレイに、コストと結果の行（1 行）・方向パッド・起動の修正の選択・足りないときの売却の欄を出す（014 §5）。
     * 数値（コスト）はサーバーが args で渡した値。売却が足りなければ、売るカードを選ぶまで [Confirm] は押せない。
     * @param {object} p
     * @param {string} p.title トレイのラベル
     * @param {string[]} p.lines コストと結果の文（`·` でつないで 1 行にする）
     * @param {{ cost: number, pay: ReturnType<typeof import('./logic/common.js').payState> }} p.quote
     * @param {import('./logic/common.js').ModsInfo | null} p.mods 使える起動の修正
     * @param {{ sell: number[], useMods: string[] }} p.sel 選択（売却と起動の修正を書き換える）
     * @param {number[]} p.reserved 売れないカード（配備するカード）
     * @param {{ onPick: (dir: string) => void, selected?: string | null }} [p.pad] 方向パッド
     * @param {import('./HandTargets.js').HandTarget} [p.before] 売却の欄の前に置く手札の欄（配備するカードなど。売る欄と手札を使い分ける）
     * @param {string} [p.tip] コストの行のツールチップ（補足の説明。トレイには文を出さない）
     */
    costBox(p) {
        const view = /** @type {import('../ui/GameView.js').GameView} */ (this.game.view);
        const sel = p.sel;
        const pay = p.quote.pay;
        const left = this.maya + sellTotal(sel.sell.length, this.price) - p.quote.cost;
        const needMore = pay.kind === 'sell' && sel.sell.length < pay.need;
        /** @type {string | undefined} */
        let warn;
        if (pay.kind === 'short') {
            warn = format(_('Not enough Maya (short ${short})'), { short: pay.short });
        } else if (needMore) {
            warn = format(_('Needs ${short} more Maya: sell at least ${need} card(s)'), { short: pay.short, need: pay.need });
        }
        const row = costLine([...p.lines, left >= 0 ? format(_('${left} Maya left'), { left }) : ''], { warn });
        if (p.tip !== undefined) {
            view.tips.text(row, p.tip);
        }
        /** @type {import('../ui/Tray.js').TraySection[]} */
        const sections = [{
            label: p.title,
            body: [row, p.pad === undefined ? null : directionPad(p.pad), p.mods === null ? null : this.modsBox(p.mods, sel)],
        }];
        if (pay.kind === 'sell') {
            sections.push({
                label: _('Pay for the action'),
                body: [
                    p.before === undefined ? null : this.handField(p.before),
                    this.sellPrompt(pay, p.reserved, sel.sell, (ids) => {
                        sel.sell = ids;
                        this.refresh();
                    }),
                ],
            });
        } else {
            sel.sell = [];
        }
        view.tray.show(sections);
    }

    /**
     * 起動の修正の選択（トグルのボタン。使うとコストが下がる。各ラウンド 1 回。011 §6-3、014 §5.1）。
     * BGA 標準の secondary ボタン。オンは `pe-picked` と `aria-pressed="true"`。
     * @param {import('./logic/common.js').ModsInfo} mods
     * @param {{ useMods: string[] }} sel
     * @returns {HTMLElement}
     */
    modsBox(mods, sel) {
        const view = /** @type {import('../ui/GameView.js').GameView} */ (this.game.view);
        const row = el('div', { class: 'pe-opts', role: 'group', 'aria-label': _('Use an activated effect to lower the cost (once per round)') });
        for (const option of mods.options) {
            const on = sel.useMods.includes(option.hostKey);
            const button = pressButton(this.bga, row, modOptionText(option), on, () => {
                sel.useMods = validMods(mods, on ? sel.useMods.filter((k) => k !== option.hostKey) : [...sel.useMods, option.hostKey]);
                this.refresh();
            });
            if (button !== null) {
                view.tips.text(button, modName(option.hostKey));
            }
        }
        return el('div', { class: 'pe-mods' }, [
            el('div', { class: 'pe-mods-title' }, [_('Use an activated effect to lower the cost (once per round)')]),
            row,
        ]);
    }

    // ---- 売却 ----

    /**
     * マヤが足りないときの売るカードの欄（008 §2-6、012 追補 2026-11-14 B-2、014 §5.1）。必要な最小枚数は欄のタイトル（ステータスバー）に出す。
     * 売るカードは手札のゾーンで選ぶ（欄が選択中のとき）。選んだカードは選択に同梱して確定する。予約済みのカード（配備するカードなど）は選べない。
     * @param {{ need: number, short: number }} pay
     * @param {number[]} reserved 売れないカード（手札のゾーンで印を付ける）
     * @param {number[]} selected 今選んでいるカード
     * @param {(ids: number[]) => void} onChange
     * @param {string} [id] 欄の識別子（同じ画面に複数あるとき）
     * @returns {HTMLElement} 欄の置き場
     */
    sellPrompt(pay, reserved, selected, onChange, id = 'sell') {
        return this.handField({
            id,
            label: _('Cards to sell'),
            badge: _('Sell'),
            candidates: sellableHand(this.hand, reserved),
            selected,
            need: pay.need,
            exclude: reserved,
            title: format(_('Choose at least ${need} card(s) to sell (+${price} Maya each): ${n} / ${need} chosen'), { need: pay.need, price: this.price, n: selected.length }),
            onChange,
        });
    }

    /**
     * 自分の手札の見出しの行に [Sell cards] を出す（手札があるときだけ。観戦者は出さない。012 追補 U-1 の 5）。
     * 置き場は、描き直しのたびに空にしてから置く（重複して増えない）。
     */
    addSellButton() {
        const view = this.game.view;
        const me = view?.m.me ?? null;
        const tools = me === null ? undefined : view?.areas.get(me)?.handTools;
        if (tools === undefined) {
            return;
        }
        tools.replaceChildren();
        if (this.hand.length === 0) {
            return;
        }
        this.bga.statusBar.addActionButton(_('Sell cards'), () => this.startSell(), { color: 'secondary', destination: tools });
    }

    /**
     * 売却を始める。
     * @param {number[]} [picked] 最初から選んでおくカード（支払い不足の促しのとき）
     */
    startSell(picked = []) {
        this.sellMode = { picked: [...picked], reserved: this.reservedForSell(), askAll: false };
        this.refresh();
    }

    /**
     * 売却に使えない手札（配備予定のカード、確定済みの内容が使うカードなど）。サーバーも確定済みの内容のカードを予約する。
     * @returns {number[]}
     */
    reservedForSell() {
        const reserved = [];
        const c = this.confirmed;
        if (c !== null) {
            reserved.push(...(Array.isArray(c.sell) ? c.sell.map(Number) : []));
            if (c.card !== undefined) {
                reserved.push(Number(c.card));
            }
        }
        return [...reserved, ...this.extraReserved()];
    }

    /**
     * 選択中の内容が使うカード（派生クラスが上書き）。
     * @returns {number[]}
     */
    extraReserved() {
        return [];
    }

    renderSell() {
        const view = this.game.view;
        const sell = this.sellMode;
        if (view === null || sell === null || view.m.me === null) {
            return;
        }
        const area = view.areas.get(view.m.me);
        const candidates = sellableHand(this.hand, sell.reserved);
        sell.picked = sell.picked.filter((id) => candidates.includes(id));
        const count = sell.picked.length;
        const gain = sellTotal(count, this.price);
        if (sell.askAll) {
            // 手札をすべて売るときだけ確認を挟む（008 §2-3）
            this.bga.statusBar.setTitle(format(_('Sell all ${n} cards in your hand (+${gain} Maya)? This cannot be undone'), { n: count, gain }));
            this.bga.statusBar.addActionButton(_('Yes, sell all'), () => this.doSell(), { color: 'primary' });
            this.bga.statusBar.addActionButton(_('Cancel'), () => {
                sell.askAll = false;
                this.refresh();
            }, { color: 'alert', classes: 'pe-bar-undo' });
            return;
        }
        area?.hand.setSelectable(candidates, {
            multi: true,
            onChange: (ids) => {
                sell.picked = ids;
                this.refresh();
            },
        });
        area?.hand.setChosen(sell.picked);
        this.bga.statusBar.setTitle(count === 0 ? format(_('Choose cards to sell (+${price} Maya each)'), { price: this.price }) : format(_('Sell ${n} card(s) for +${gain} Maya'), { n: count, gain }));
        this.bga.statusBar.addActionButton(
            count === 0 ? _('Sell cards') : format(_('Sell ${n} card(s) (+${gain} Maya)'), { n: count, gain }),
            () => {
                if (count === 0) {
                    return;
                }
                if (sellsWholeHand(sell.picked, this.hand)) {
                    sell.askAll = true;
                    this.refresh();
                    return;
                }
                this.doSell();
            },
            { color: 'primary', disabled: count === 0 },
        );
        this.bga.statusBar.addActionButton(_('Cancel'), () => {
            this.cancelSell();
        }, { color: 'alert', classes: 'pe-bar-undo' });
    }

    cancelSell() {
        this.sellMode = null;
        this.refresh();
    }

    async doSell() {
        const sell = this.sellMode;
        if (sell === null || sell.picked.length === 0 || this.sending) {
            return;
        }
        const stillEntered = this.enteredGuard();
        this.sending = true;
        try {
            await this.bga.actions.performAction('actSell', { cardIds: sell.picked }, { checkAction: false });
        } catch {
            if (stillEntered()) {
                this.sending = false;
            }
            return;
        }
        if (!stillEntered()) {
            return;
        }
        this.sending = false;
        this.sellMode = null;
        this.afterSell(sell.picked);
        this.refresh();
    }

    /**
     * 売却した後（派生クラスが、売った札を選択から外す）。
     * @param {number[]} _sold
     */
    afterSell(_sold) {}
}
