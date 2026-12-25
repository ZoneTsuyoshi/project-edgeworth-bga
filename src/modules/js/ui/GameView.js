/**
 * 画面全体（仕様書 012 §2）。getAllDatas（010 §8.2）の値から DOM を組み立て、通知（notifications.js）がモデルを書き換えて部分的に描き直す。
 * BGA のグローバルに依存しない（依存は Env で注入する）ので、tools/preview/index.html でも動く。
 * レイアウト（014 §2.1）: ラウンドトラック → 盤面（+ 場）→ トレイ → 得点表 → 自分の領域 → 他プレイヤー。BGA のプレイヤーパネルとログはゲーム領域の外。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import { BoardView } from '../board/BoardView.js';
import { directionLabel, Highlights } from '../board/Highlights.js';
import { PieceLayer } from '../board/PieceLayer.js';
import { FieldView } from '../cards/FieldView.js';
import { fuelGauge, satelliteName } from '../cards/SatelliteView.js';
import { format } from '../states/logic/common.js';
import { COLOR_LETTERS } from '../cards/sprite-layout.js';
import { el } from './dom.js';
import { Layout } from './Layout.js';
import { normalizeGamedatas } from './normalize.js';
import { setActionPicks } from '../cards/action-picks.js';
import { PlayerArea } from './PlayerArea.js';
import { PlayerPanel } from './PlayerPanel.js';
import { RoundTrack } from './RoundTrack.js';
import { ScoreSheet } from './ScoreSheet.js';
import { StateFrame } from './StateFrame.js';
import { Tips } from './Tips.js';
import { Tray } from './Tray.js';
import { missionFrames, revealedMissions, scoresFromGamedatas } from '../states/logic/score.js';

export class GameView {
    /**
     * @param {import('../cards/CardView.js').Env} env
     * @param {HTMLElement} host ゲーム領域（BGA では `bga.gameArea.getElement()`）
     */
    constructor(env, host) {
        this.env = env;
        this.host = host;
        /** @type {import('./normalize.js').GameModel | null} */
        this.model = null;
        /** @type {Map<number, PlayerArea>} */
        this.areas = new Map();
        /** @type {Map<number, PlayerPanel>} */
        this.panels = new Map();
        /** 先送り済みの保留通知の ev_id（010 §10.5。windowClosed で空にする） */
        this.appliedEvents = new Set();
        this.tips = new Tips(env);
        this.root = el('div', { id: 'pe-root', class: 'pe-root' });
        host.append(this.root);

        // DOM の順と領域の名前は 014 §2.1。配置（grid）は CSS が決める
        this.roundBox = el('div', { id: 'pe-round' });
        this.boardWrap = el('section', { id: 'pe-board-wrap', class: 'pe-board-wrap' });
        this.supplyBox = el('div', { id: 'pe-supply' });
        this.trayBox = el('section', { id: 'pe-tray' });
        this.scoreBox = el('section', { id: 'pe-score' });
        this.meBox = el('div', { id: 'pe-me' });
        this.othersBox = el('div', { id: 'pe-others' });
        this.root.append(this.roundBox, this.boardWrap, this.supplyBox, this.trayBox, this.scoreBox, this.meBox, this.othersBox);

        this.roundTrack = new RoundTrack(this.roundBox, (id) => {
            const p = this.model?.players[id];
            return p === undefined ? null : { color: COLOR_LETTERS[p.colorIndex] ?? 'b', name: p.name, order: p.order };
        });
        this.field = new FieldView(env, this.tips, this.supplyBox);
        this.field.onToggleDiscard = () => this.toggleDiscard();
        this.board = new BoardView(env, this.boardWrap);
        this.highlights = new Highlights(this.board);
        /** @type {((satId: number) => boolean) | null} 盤面の衛星コマのタップを、操作中の状態が受ける（受けたら true。転回の衛星の選択） */
        this.satelliteHandler = null;
        this.pieces = new PieceLayer(this.board, {
            playerName: (id) => this.model?.players[id]?.name ?? '',
            satelliteTip: (satId) => this.satelliteTip(satId),
            onSatelliteClick: (satId) => this.onSatelliteClick(satId),
        });
        // 設定 100 の印: コマの色 → 席順
        this.pieces.orderOfColor = (colorIndex) => Object.values(this.model?.players ?? {}).find((p) => p.colorIndex === colorIndex)?.order ?? 0;
        this.tray = new Tray(this.trayBox, env);
        this.score = new ScoreSheet(this.scoreBox, () => this.m, (satId) => this.satName(satId));
        /** 見出しで枠を出す人を選んだか（選んだら自動の切り替えをやめる） */
        this.outlineChosen = false;
        this.score.onSelect = (playerId) => {
            this.outlineChosen = true;
            this.score.select(playerId);
            this.refreshMissionOutlines();
        };
        /** @type {Set<(name: string) => void>} 手札・マヤ・衛星などのモデルが通知で変わったときに呼ぶ（操作中の状態が表示を直す） */
        this.modelListeners = new Set();
        /** @type {{ update: (a: Record<string, any>) => void, setWaiting: (w: unknown) => void, close: () => void } | null} 効果の窓（状態 31）の UI。窓の通知を渡す */
        this.effectUi = null;
        /** @type {{ applyStage: (priv: Record<string, any>, wasReset: boolean) => void } | null} 配備（状態 61）の UI。ステージ / Reset の通知を渡す */
        this.deployUi = null;
        this.layout = new Layout(this.root, () => this.model?.board?.cols ?? 12, () => this.othersCount());
        // 拡縮の行は盤面の上の通常の流れの中（盤面に重ねない。014 §2.5）
        this.boardWrap.prepend(this.layout.renderTools());
        this.stateFrame = new StateFrame(this);
        this.board.onPick = (cell) => this.stateFrame.handleCellPick(cell);
        // 概観の段（narrow）は見るだけ。盤面をタップすると、その位置を中心に標準へ切り替わる（014 §2.5）
        this.board.viewport.addEventListener('click', (e) => this.onOverviewTap(e));
    }

    /**
     * 概観の段で盤面をタップしたとき、その位置を中心に標準の段へ切り替える。
     * @param {MouseEvent} e
     */
    onOverviewTap(e) {
        if (this.layout.layout !== 'narrow' || this.layout.narrowStep !== 'overview') {
            return;
        }
        const rect = this.board.board.getBoundingClientRect();
        const fx = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5;
        this.layout.setNarrowStep('normal');
        const viewport = this.board.viewport;
        viewport.scrollTo({ left: Math.max(0, fx * this.board.board.offsetWidth - viewport.clientWidth / 2), behavior: 'auto' });
    }

    /** 捨て札の一覧をトレイに開く / 閉じる（もう一度押すか [Close] で閉じる。014 §4.3） */
    toggleDiscard() {
        this.tips.hide();
        if (this.tray.listOpen) {
            this.tray.hideList();
            return;
        }
        this.tray.showList({
            title: `${_('Discard pile')} (${this.m.discard.length})`,
            body: this.field.discardList(),
            onClose: () => this.tray.hideList(),
        });
    }

    /** @returns {number} 他プレイヤーの領域の数（観戦者は全員。まだ無ければ 2） */
    othersCount() {
        const m = this.model;
        return m === null ? 2 : m.playerOrder.filter((id) => id !== m.me).length;
    }

    /**
     * getAllDatas の値から全体を作る（setup。リロードの復元も同じ）。
     * @param {unknown} raw
     */
    setup(raw) {
        const model = normalizeGamedatas(raw, this.env.currentPlayerId());
        this.model = model;
        // カードの説明の出し分け（019 §6.4）。カードを作る前に決める
        setActionPicks(model.actionPicks);
        const cols = model.board?.cols ?? 12;
        this.root.classList.toggle('pe-spectator', model.me === null);
        if (model.board !== null) {
            this.board.render(model.board);
        }
        this.layout.update();
        this.field.setRewards(model.rewards);
        this.field.setDeck(model.deckCount);
        this.field.setDiscard(model.discard);
        this.refreshRound();

        // プレイヤーの領域: 自分を先頭に、他は席順（観戦者は全員を席順で同じ大きさに）
        this.areas.clear();
        this.meBox.replaceChildren();
        this.othersBox.replaceChildren();
        const order = model.playerOrder;
        const start = model.me === null ? 0 : order.indexOf(model.me);
        const rotated = [...order.slice(start), ...order.slice(0, start)];
        for (const id of rotated) {
            const player = model.players[id];
            const mine = id === model.me;
            const area = new PlayerArea(this.env, this.tips, player, { mine });
            if (mine) {
                area.hand.setCards(model.myHand);
                area.refreshHand({ hand: model.myHand, missions: model.myMissions });
            }
            this.areas.set(id, area);
            (mine ? this.meBox : this.othersBox).append(area.root);
        }
        this.refreshPanels();
        this.refreshMarks();
        this.syncPieces();
        this.score.setAll(scoresFromGamedatas(model.finalScores, model.playerOrder));
        this.refreshMissionOutlines();
        // スマホの横スクロールの初期位置は自分の発射拠点の区域が中央に来る位置（012 §3.8）
        const pad = model.me === null ? null : model.players[model.me]?.padCell;
        if (pad !== null && pad !== undefined && cols > 0) {
            requestAnimationFrame(() => this.board.scrollToCell(pad));
        }
    }

    /**
     * @param {import('../states/logic/score.js').PlayerScore[]} scores
     * @returns {number} 自分、いなければ最終得点が最高の人
     */
    preferredOutlinePlayer(scores) {
        const mine = this.m.me === null ? undefined : scores.find((s) => s.playerId === this.m.me);
        return (mine ?? [...scores].sort((a, b) => b.total - a.total)[0]).playerId;
    }

    /**
     * 終了時、ミッションの達成区域を盤面で枠で囲む（001 §12-3 追補 2026-11-12）。
     * 出すのは自分のもの（観戦者は最終得点が最高の人）。得点表の列の見出しで他のプレイヤーに切り替えられる。
     * 内訳は終了後は全員に公開される（010 §11.2）。
     */
    refreshMissionOutlines() {
        const scores = [...this.score.scores.values()];
        if (scores.length === 0) {
            this.board.setMissionOutlines([]);
            return;
        }
        if (!this.outlineChosen && this.score.selected !== this.preferredOutlinePlayer(scores)) {
            this.score.select(this.preferredOutlinePlayer(scores));
        }
        const selected = this.score.selectedScore();
        this.board.setMissionOutlines(selected?.outlines ?? []);
        // ミッションカード: 終了時は全員を表向きにし、枠を表示中のプレイヤーのカードにだけ付ける（盤面の線と同じ色・線種）
        for (const [id, area] of this.areas) {
            const score = this.score.scores.get(id);
            area.setMissionView(revealedMissions(score), selected !== undefined && selected.playerId === id ? missionFrames(selected) : null);
        }
    }

    /**
     * モデルが通知で変わったことを、操作中の状態に知らせる。
     * @param {string} name 通知名
     */
    emitModelChanged(name) {
        for (const listener of [...this.modelListeners]) {
            listener(name);
        }
    }

    /**
     * 衛星の表示名（形状とプラン。例: Hammer (Phobos)）。
     * @param {number} satId
     * @returns {string}
     */
    satName(satId) {
        const found = this.findSatellite(satId);
        return found === null ? `#${satId}` : satelliteName(found.sat);
    }

    /** @returns {import('./normalize.js').GameModel} */
    get m() {
        if (this.model === null) {
            throw new Error('GameView.setup が呼ばれていません');
        }
        return this.model;
    }

    // ---- 部分的な描き直し（通知から呼ぶ） ----

    /** ラウンドトラックをモデル（ラウンド・フェイズ・アクション選択ボーナスの保持者）に合わせる */
    refreshRound() {
        const m = this.m;
        this.roundTrack.set({ round: m.round, phase: m.phase, bonusHolders: m.bonusHolders, playerOrder: m.playerOrder });
    }

    /** コマの層をモデルに合わせる */
    syncPieces() {
        const m = this.m;
        if (m.board === null) {
            return;
        }
        this.pieces.sync({
            players: m.playerOrder.map((id) => {
                const p = m.players[id];
                return { id, colorIndex: p.colorIndex, padCell: p.padCell, satellites: p.satellites, links: p.links };
            }),
        });
    }

    /** プレイヤーパネルのカウンターをモデルに合わせる（無ければ作る） */
    refreshPanels() {
        const m = this.m;
        for (const id of m.playerOrder) {
            const p = m.players[id];
            const existing = this.panels.get(id);
            if (existing !== undefined) {
                existing.update({});
                continue;
            }
            const host = this.env.playerPanel(id);
            if (host !== null) {
                const panel = new PlayerPanel(this.env, host, p, m.rewards);
                panel.setBase(m.basePlayer === id);
                panel.setFame(m.publicFame?.[id] ?? null);
                this.panels.set(id, panel);
            }
        }
    }

    /** 途中の名声（ゲームオプション 105 が Visible のとき。通知 N36）をパネルに反映する */
    refreshFame() {
        const m = this.m;
        for (const id of m.playerOrder) {
            const fame = m.publicFame?.[id] ?? null;
            this.panels.get(id)?.setFame(fame);
        }
    }

    /** 確定の印・基準プレイヤー（パネルだけ。012 追補 U-5） */
    refreshMarks() {
        const m = this.m;
        for (const id of m.playerOrder) {
            const p = m.players[id];
            this.panels.get(id)?.update({});
            this.areas.get(id)?.actions.setPlot(p.confirmed, null);
        }
    }

    /**
     * 1 人の領域（衛星・アクション・手札の枚数）とパネルを描き直す。
     * @param {number} playerId
     */
    refreshPlayer(playerId) {
        const area = this.areas.get(playerId);
        area?.refresh();
        if (playerId === this.m.me) {
            area?.refreshHand({ hand: this.m.myHand, missions: this.m.myMissions });
        }
        this.panels.get(playerId)?.update({});
    }

    /** 全員の領域を描き直す */
    refreshAllPlayers() {
        for (const id of this.m.playerOrder) {
            this.refreshPlayer(id);
        }
    }

    /**
     * 盤面の衛星コマのクリック。操作中の状態の衛星の選択が優先。区域を選ぶ場面では、コマの下の区域を押したのと同じに扱う
     * （コマが区域のタップを隠すため。014 §7）。どちらでもなければ区域を強調する。
     * @param {number} satId
     */
    onSatelliteClick(satId) {
        if (this.satelliteHandler?.(satId) === true) {
            return;
        }
        const cell = this.pieces.satelliteCell(satId);
        if (cell !== null && this.stateFrame.handleCellPick(cell)) {
            return;
        }
        this.focusSatellite(satId);
    }

    /**
     * 衛星のコマをタップしたとき、その区域を強調する（012 §3.9）。
     * @param {number} satId
     */
    focusSatellite(satId) {
        const cell = this.pieces.satelliteCell(satId);
        if (cell === null) {
            return;
        }
        // 盤面は動かさない（タップしたコマは見えている。スクロールするとツールチップが閉じる）
        this.highlights.set([{ cell, kind: 'selected' }]);
        window.setTimeout(() => this.stateFrame.restoreHighlights(), 1500);
    }

    /**
     * 盤面の衛星コマのツールチップの文（持ち主・衛星の名前・燃料・向き）。
     * @param {number} satId
     * @returns {string}
     */
    satelliteTip(satId) {
        const found = this.findSatellite(satId);
        if (found === null) {
            return '';
        }
        const { player, sat } = found;
        const g = fuelGauge(sat.fuelUsed, sat.fuelCapacity);
        return [
            `${satelliteName(sat)} · ${player.name}`,
            g.outOfFuel ? `${_('Fuel')}: ${_('Out of fuel')}` : `${_('Fuel')} ${g.remaining}/${sat.fuelCapacity}`,
            sat.dir === null || sat.dir === undefined ? _('Standby') : format(_('Active, heading ${direction}'), { direction: directionLabel(sat.dir) }),
        ].join('\n');
    }

    /**
     * 持ち主の衛星を探す。
     * @param {number} satId
     * @returns {{ player: import('./normalize.js').PlayerModel, sat: import('../cards/SatelliteView.js').SatelliteData } | null}
     */
    findSatellite(satId) {
        for (const id of this.m.playerOrder) {
            const player = this.m.players[id];
            const sat = player.satellites.find((s) => s.satId === satId);
            if (sat !== undefined) {
                return { player, sat };
            }
        }
        return null;
    }
}
