<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

declare(strict_types=1);

namespace Bga\Games\projectedgeworth\Flow\Machine;

use Bga\Games\projectedgeworth\Data\Satellite;
use Bga\Games\projectedgeworth\Material\ActionCards;
use Bga\Games\projectedgeworth\Material\ProjectCards;

/**
 * 通知の組み立て（010 §10.2 の N1〜N33）。通知名・args・ログ文言（英語原文）はここの 1 か所に集める
 * （clienttranslate のリテラルを翻訳の抽出に見つけさせるため。010 §10.1）。BGA に依存しない。
 *
 */
final class Notices
{
    /**
     * @param \Closure(int): string $nameOf プレイヤー ID => プレイヤー名
     */
    public function __construct(private readonly \Closure $nameOf)
    {
    }

    /** 衛星の表示名（形状の英語名。形状はプレイヤー内で一意） */
    public static function satName(Satellite $satellite): string
    {
        return ucfirst(strtolower($satellite->shape->value));
    }

    public static function cardName(int $cardNumber): string
    {
        return ProjectCards::get(sprintf('P%03d', $cardNumber))->nameEn;
    }

    public static function actionName(int $actionNo): string
    {
        return ActionCards::get(sprintf('A%03d', $actionNo))->nameEn;
    }

    /** N1 */
    public function launchBasePlaced(int $playerId, int $cell): Notice
    {
        return new Notice('launchBasePlaced', clienttranslate('${player_name} places their launch base'), $this->player($playerId) + [
            'cell' => $cell,
        ]);
    }

    /** N41: 盤面にない地域のため、このゲームでは使わないカード（FAQ 行 114） */
    public function cardRemoved(int $card): Notice
    {
        return new Notice('cardRemoved', clienttranslate('${card_name} is removed from the game (its regions are not on this board)'), [
            'card' => $card,
            'card_name' => self::cardName($card),
            'i18n' => ['card_name'],
        ]);
    }

    /** N2: 内容は載せない */
    public function choiceMarked(int $playerId, int $stateId): Notice
    {
        return new Notice('choiceMarked', '', ['player_id' => $playerId, 'state_id' => $stateId]);
    }

    /**
     * 【提案】全員: 確定を取り消した（II 配備のステージ / [Reset] が確定済みの人の確定を削除したとき。内容なし）。チェックマークを外す。
     */
    public function choiceUnmarked(int $playerId, int $stateId): Notice
    {
        return new Notice('choiceUnmarked', '', ['player_id' => $playerId, 'state_id' => $stateId]);
    }

    /**
     * N3: 本人だけ。
     *
     * @param array<mixed> $summary
     */
    public function choiceRecorded(int $playerId, int $stateId, array $summary): Notice
    {
        return new Notice('choiceRecorded', '', ['state_id' => $stateId, 'summary' => $summary], $playerId);
    }

    /**
     * 【提案】本人だけ: II 配備の 1 枚目をステージした（[Deploy another card]。009 追補 3）。クライアントが状態 61 の
     * 本人分の args（段・ステージ済みの 1 枚目・2 枚目の候補とコスト・[Reset] の可否）を更新するための、`_private` と同じ形。
     *
     * @param array<string, mixed> $private
     */
    public function deployStaged(int $playerId, array $private): Notice
    {
        return new Notice('deployStaged', '', ['private' => $private], $playerId);
    }

    /**
     * 【提案】本人だけ: ステージを取り消した（[Reset]。009 追補 5）。画面を戻すため、取り消し後の本人分の args と、
     * 本人の手札・マヤ・予算・衛星の絶対値を載せる。
     *
     * @param array<string, mixed> $private
     * @param array<string, mixed> $state `PublicView::playerState()` と同じ形（maya・budget・satellites ほか）
     * @param list<int> $hand
     */
    public function deployStageReset(int $playerId, array $private, array $state, array $hand): Notice
    {
        return new Notice('deployStageReset', '', ['private' => $private, 'state' => $state, 'hand' => $hand], $playerId);
    }

    /** N4 */
    public function roundStarted(int $round): Notice
    {
        return new Notice('roundStarted', clienttranslate('Round ${round_no} begins'), ['round_no' => $round]);
    }

    /**
     * N5
     *
     * @param array<int, array{toHand: list<int>, toSideways: list<int>}> $moves プレイヤー ID => 動き
     */
    public function actionCardsCollected(array $moves): Notice
    {
        return new Notice('actionCardsCollected', '', ['moves' => $moves]);
    }

    /** N6 */
    public function actionRevealed(int $playerId, int $actionNo): Notice
    {
        return new Notice('actionRevealed', clienttranslate('${player_name} chose ${action_name}'), $this->player($playerId) + [
            'action_no' => $actionNo,
            'action_name' => self::actionName($actionNo),
            'i18n' => ['action_name'],
        ]);
    }

    /** N37: 効果（EUROPA）でアクション選択ボーナスを宣言した */
    public function bonusDeclared(int $playerId, int $actionNo): Notice
    {
        return new Notice('bonusDeclared', clienttranslate('${player_name} declares the ${action_name} action bonus'), $this->player($playerId) + [
            'action_no' => $actionNo,
            'action_name' => self::actionName($actionNo),
            'i18n' => ['action_name'],
        ]);
    }

    /**
     * N7
     *
     * @param int|string $phase アクション番号 1〜5、または 'orbit'
     * @param list<int> $holders アクション選択ボーナスの保持者
     */
    public function phaseStarted(int|string $phase, array $holders): Notice
    {
        $name = is_int($phase) ? self::actionName($phase) : clienttranslate('Orbit');
        return new Notice('phaseStarted', clienttranslate('${phase_name} phase begins'), [
            'phase' => $phase,
            'phase_name' => $name,
            'holders' => $holders,
            'i18n' => ['phase_name'],
        ]);
    }

    /**
     * N8（全員。枚数だけ）と N9（本人。ID）の対。
     *
     * @param list<int> $cards
     * @param string $zone hand / drawn
     * @return list<Notice>
     */
    public function cardsDrawn(int $playerId, array $cards, string $zone, string $reason, int $deckCount, int $discardCount): array
    {
        if ($cards === []) {
            return [];
        }
        return [
            new Notice('cardsDrawn', clienttranslate('${player_name} draws ${count} card(s)'), $this->player($playerId) + [
                'count' => count($cards),
                'zone' => $zone,
                'reason' => $reason,
                'deck_count' => $deckCount,
                'discard_count' => $discardCount,
            ]),
            new Notice('handCardsAdded', '', ['cards' => $cards, 'zone' => $zone, 'reason' => $reason], $playerId),
        ];
    }

    /**
     * N9（ドラフト。本人だけ。013 §5.1）: 選んだカード、または最後に渡されたカードを手札に加える。ログも本人だけに出る。
     */
    public function draftTaken(int $playerId, int $cardId, bool $auto): Notice
    {
        $message = $auto
            ? clienttranslate('You receive ${card_name}, the last card passed to you')
            : clienttranslate('You keep ${card_name}');
        return new Notice('handCardsAdded', $message, [
            'cards' => [$cardId],
            'zone' => 'hand',
            'reason' => 'draft',
            'auto' => $auto,
            'card_name' => self::cardName($cardId),
            'i18n' => ['card_name'],
        ], $playerId);
    }

    /**
     * N38（全員。カード ID を載せない）。
     */
    public function draftPassed(int $pickNo, int $pickTotal, bool $last): Notice
    {
        $message = $last
            ? clienttranslate('Everyone received the last card passed to them')
            : clienttranslate('Everyone kept a card and passed the rest to the left (pick ${pick_no} of ${pick_total})');
        return new Notice('draftPassed', $message, ['pick_no' => $pickNo, 'pick_total' => $pickTotal, 'last' => $last]);
    }

    /**
     * N39（本人だけ）: 新しく前に来たパックの ID（並び順）と次の回。
     *
     * @param list<int> $pack
     */
    public function draftPackReceived(int $playerId, array $pack, int $nextPickNo): Notice
    {
        return new Notice('draftPackReceived', '', ['pack' => $pack, 'pick_no' => $nextPickNo], $playerId);
    }

    /**
     * N10: 捨てたカードの ID は公開（捨て札は表向き）。
     *
     * @param list<int> $cards
     * @param string $reason sell / proposal / mulligan / effect / deckRefill
     */
    public function cardsDiscarded(int $playerId, array $cards, string $reason, int $discardCount): Notice
    {
        $message = match ($reason) {
            'sell' => clienttranslate('${player_name} sold ${count} card(s)'),
            'mulligan' => clienttranslate('${player_name} mulligans ${count} card(s)'),
            'proposal', 'effect' => clienttranslate('${player_name} discards ${count} card(s)'),
            default => '',
        };
        return new Notice('cardsDiscarded', $message, $this->player($playerId) + [
            'cards' => $cards,
            'count' => count($cards),
            'reason' => $reason,
            'discard_count' => $discardCount,
        ]);
    }

    /** N11 */
    public function deckReshuffled(int $deckCount): Notice
    {
        return new Notice('deckReshuffled', clienttranslate('The discard pile is shuffled into a new deck'), [
            'deck_count' => $deckCount,
        ]);
    }

    /**
     * N12
     *
     * @param string $reason budget / bonus / sell / landing / areaBonus / cost / effect / cashOut / pioneer
     */
    public function mayaChanged(int $playerId, int $delta, int $maya, string $reason): ?Notice
    {
        if ($delta === 0) {
            return null;
        }
        // 着水のマヤは N21 のログ（「+10 Maya」）に含めるので、ここのログは出さない（空の文は BGA のログに出ない。I-27）。
        // 通知自体は送るので、所持マヤの表示と統計 maya_earned は変わらない
        $message = match (true) {
            $reason === 'landing' => '',
            $delta > 0 => clienttranslate('${player_name} gains ${amount} Maya (${reason_label})'),
            default => clienttranslate('${player_name} pays ${amount} Maya (${reason_label})'),
        };
        return new Notice('mayaChanged', $message, $this->player($playerId) + [
            'delta' => $delta,
            'amount' => abs($delta),
            'maya' => $maya,
            'reason' => $reason,
            'reason_label' => self::reasonLabel($reason),
            'i18n' => ['reason_label'],
        ]);
    }

    /** N13 */
    public function mayaTransferred(int $from, int $to, int $amount, int $mayaFrom, int $mayaTo): Notice
    {
        return new Notice('mayaTransferred', clienttranslate('${from_name} pays ${amount} Maya of pioneer cost to ${to_name}'), [
            'from_player_id' => $from,
            'from_name' => ($this->nameOf)($from),
            'to_player_id' => $to,
            'to_name' => ($this->nameOf)($to),
            'amount' => $amount,
            'maya_from' => $mayaFrom,
            'maya_to' => $mayaTo,
        ]);
    }

    /** N14 */
    public function budgetChanged(int $playerId, int $delta, int $budget, string $reason): Notice
    {
        return new Notice('budgetChanged', clienttranslate('${player_name} raises Budget by ${delta} (${reason_label})'), $this->player($playerId) + [
            'delta' => $delta,
            'budget' => $budget,
            'reason_label' => self::reasonLabel($reason),
            'i18n' => ['reason_label'],
        ]);
    }

    /** N15 */
    public function cardDeployed(int $playerId, int $card, Satellite $sat, int $level, int $fuelCapacity, int $cost, bool $fromHand): Notice
    {
        return new Notice('cardDeployed', clienttranslate('${player_name} deploys ${card_name} to ${sat_name}'), $this->player($playerId) + [
            'card' => $card,
            'card_name' => self::cardName($card),
            'sat_id' => $sat->id,
            'sat_name' => self::satName($sat),
            'level' => $level,
            'fuel_used' => $sat->fuelUsed,
            'fuel_capacity' => $fuelCapacity,
            'cost' => $cost,
            'from_hand' => $fromHand,
            'i18n' => ['card_name', 'sat_name'],
        ]);
    }

    /** N16 */
    public function satelliteLaunched(int $playerId, Satellite $sat, int $cell, string $dir, int $cost): Notice
    {
        return new Notice('satelliteLaunched', clienttranslate('${player_name} launches ${sat_name}'), $this->player($playerId) + [
            'sat_id' => $sat->id,
            'sat_name' => self::satName($sat),
            'cell' => $cell,
            'dir' => $dir,
            'cost' => $cost,
            'i18n' => ['sat_name'],
        ]);
    }

    /** N17 */
    public function satelliteTurned(int $playerId, Satellite $sat, string $dir, bool $same): Notice
    {
        return new Notice('satelliteTurned', clienttranslate('${player_name} turns ${sat_name}'), $this->player($playerId) + [
            'sat_id' => $sat->id,
            'sat_name' => self::satName($sat),
            'dir' => $dir,
            'same' => $same,
            'i18n' => ['sat_name'],
        ]);
    }

    /**
     * N18
     *
     * @param list<array{sat_id: int, from_cell: int, cell: int, dir: string, reflected: bool}> $moves
     */
    public function satellitesMoved(array $moves): Notice
    {
        return new Notice('satellitesMoved', clienttranslate('Satellites move one area'), ['moves' => $moves]);
    }

    /**
     * N19
     *
     * @param int $delta 消費は正、回復は負
     */
    public function fuelChanged(Satellite $sat, int $delta, int $fuelUsed, int $fuelCapacity, string $reason): ?Notice
    {
        if ($delta === 0) {
            return null;
        }
        $message = $delta > 0
            ? clienttranslate('${sat_name} uses ${amount} fuel (${reason_label})')
            : clienttranslate('${sat_name} recovers ${amount} fuel (${reason_label})');
        return new Notice('fuelChanged', $message, [
            'player_id' => $sat->playerId,
            'player_name' => ($this->nameOf)($sat->playerId),
            'sat_id' => $sat->id,
            'sat_name' => self::satName($sat),
            'delta' => $delta,
            'amount' => abs($delta),
            'fuel_used' => $fuelUsed,
            'fuel_capacity' => $fuelCapacity,
            'reason' => $reason,
            'reason_label' => self::reasonLabel($reason),
            'i18n' => ['sat_name', 'reason_label'],
        ]);
    }

    /**
     * N20
     *
     * @param list<int> $satIds
     * @param list<int> $playerIds ニアミスした衛星の持ち主（統計用。重複なし）
     */
    public function nearMiss(int $cell, array $satIds, array $playerIds = []): Notice
    {
        return new Notice('nearMiss', clienttranslate('Near miss! The satellites in the same area use 2 extra fuel'), [
            'cell' => $cell,
            'sats' => $satIds,
            'players' => $playerIds,
        ]);
    }

    /** N21 */
    public function satelliteLanded(Satellite $sat, int $cell, bool $sea, int $maya): Notice
    {
        // 持ち主を入れ、海は獲得マヤも同じ 1 行に出す（直後の N12 はログを出さない。I-27）
        $message = $sea
            ? clienttranslate('${player_name}\'s ${sat_name} splashes down on a Sea area (+${maya} Maya)')
            : clienttranslate('${player_name}\'s ${sat_name} lands on a Land area');
        return new Notice('satelliteLanded', $message, [
            'player_id' => $sat->playerId,
            'player_name' => ($this->nameOf)($sat->playerId),
            'sat_id' => $sat->id,
            'sat_name' => self::satName($sat),
            'cell' => $cell,
            'sea' => $sea,
            'maya' => $maya,
            'i18n' => ['sat_name'],
        ]);
    }

    /**
     * N23
     *
     * @param string $areaLabel 区域の種類の英語名（翻訳対象）
     */
    public function linkEstablished(
        int $playerId,
        int $cell,
        string $areaLabel,
        int $slot,
        int $level,
        int $satId,
        bool $special,
        int $commit,
        int $cubesLeft,
    ): Notice {
        return new Notice('linkEstablished', clienttranslate('${player_name} establishes a link at ${area_label}'), $this->player($playerId) + [
            'cell' => $cell,
            'area_label' => $areaLabel,
            'slot' => $slot,
            'level' => $level,
            'sat_id' => $satId,
            'special' => $special,
            'commit' => $commit,
            'cubes_left' => $cubesLeft,
            'i18n' => ['area_label'],
        ]);
    }

    /**
     * N24
     *
     * @param string $kind deploy / launch / link / bonus / keep
     */
    public function actionPassed(int $playerId, string $kind, bool $auto): Notice
    {
        if ($auto) {
            $message = clienttranslate('${player_name} has no available action');
        } elseif ($kind === 'link') {
            $message = clienttranslate('${player_name} abandons the link action');
        } else {
            $message = clienttranslate('${player_name} passes');
        }
        return new Notice('actionPassed', $message, $this->player($playerId) + ['kind' => $kind, 'auto' => $auto]);
    }

    /**
     * N24b: 企画で選ぶ余地がなく、引いたカードを全部残した人（公開。枚数は公開情報）。
     */
    public function proposalKeptAll(int $playerId, int $count): Notice
    {
        return new Notice('proposalKeptAll', clienttranslate('${player_name} keeps all ${n} drawn card(s)'), $this->player($playerId) + ['n' => $count]);
    }

    /**
     * N25: 本人だけ。
     *
     * @param list<int> $kept
     */
    public function drawnCardsKept(int $playerId, array $kept): Notice
    {
        return new Notice('drawnCardsKept', '', ['kept' => $kept], $playerId);
    }

    /**
     * N26
     *
     * @param list<int> $events
     */
    public function windowClosed(string $windowId, array $events): Notice
    {
        return new Notice('windowClosed', '', ['window_id' => $windowId, 'events' => $events]);
    }

    /**
     * N34: 窓（状態 31）の本人の残りの問い。答えるたびに本人だけへ送る（状態 31 の args は入場時のものなので、クライアントが残りの問いを知るため）。
     * `private` は 31 の args の `_private[playerId]` と同じ形（windowId・pending・questions・hand・sellValue）。
     *
     * @param array<string, mixed> $private
     */
    public function effectQuestions(int $playerId, array $private): Notice
    {
        return new Notice('effectQuestions', '', $private, $playerId);
    }

    /**
     * N35: 窓（状態 31）の待機表示（誰が・どのカードの選択中か。カードは公開情報。008 §5-1）。答えるたびに全員へ送る。
     *
     * @param list<array{player_id: int, sources: list<string>}> $waiting
     */
    public function effectWaiting(array $waiting): Notice
    {
        return new Notice('effectWaiting', '', ['waiting' => $waiting]);
    }

    /**
     * N30
     *
     * @param list<int> $cards
     */
    public function handCashedOut(int $playerId, array $cards, int $mayaGain, int $maya): Notice
    {
        return new Notice('handCashedOut', clienttranslate('${player_name}\'s hand was sold for ${maya_gain} Maya at game end'), $this->player($playerId) + [
            'cards' => $cards,
            'maya_gain' => $mayaGain,
            'maya' => $maya,
        ]);
    }

    /**
     * N31
     *
     * @param list<int> $players
     * @param list<string> $reasons satellites / links
     */
    public function gameEndTriggered(array $players, array $reasons): Notice
    {
        return new Notice('gameEndTriggered', clienttranslate('The game ends after this round'), [
            'players' => $players,
            'reasons' => $reasons,
        ]);
    }

    /**
     * N32
     *
     * @param array<mixed> $detail
     * @param array<mixed> $missions
     */
    public function finalScore(int $playerId, int $fame, array $detail, array $missions): Notice
    {
        return new Notice('finalScore', clienttranslate('${player_name} scores ${fame} fame'), $this->player($playerId) + [
            'fame' => $fame,
            'detail' => $detail,
            'missions' => $missions,
        ]);
    }

    /**
     * N33
     *
     * @param array<int, array{handCount: int, packCount: int, drawnCount: int, cubesLeft: int, rewardValues: array<string, int>}> $players
     */
    public function countersUpdate(int $deckCount, int $discardCount, array $players): Notice
    {
        return new Notice('countersUpdate', '', [
            'deck_count' => $deckCount,
            'discard_count' => $discardCount,
            'players' => $players,
        ]);
    }

    /**
     * N36: ミッション以外の名声の再同期（ゲームオプション 105 が Visible のときだけ。全員宛て）。
     *
     * @param array<int, array{total: int, detail: array<string, mixed>}> $fame
     */
    public function publicFameUpdated(array $fame): Notice
    {
        return new Notice('publicFameUpdated', '', ['fame' => $fame]);
    }

    /**
     * N22: 窓の中のカード効果による通信確立をステージに積んだ（本人にだけ。予約額と残り）。
     */
    public function linkStaged(int $playerId, int $stageId, int $cell, int $satId, bool $special, int $reserved, int $mayaAvailable, int $cubesLeft): Notice
    {
        return new Notice('linkStaged', '', [
            'stage_id' => $stageId,
            'cell' => $cell,
            'sat_id' => $satId,
            'special' => $special,
            'reserved' => $reserved,
            'maya_available' => $mayaAvailable,
            'cubes_left' => $cubesLeft,
        ], $playerId);
    }

    /**
     * N27（保留）: [Use]・自動の強制効果。使用済みマークを付ける。
     */
    public function effectUsed(int $playerId, string $sourceName, ?int $satId, bool $markUsed): Notice
    {
        return new Notice('effectUsed', self::heldMessage('effectUsed', ''), $this->player($playerId) + [
            'source_name' => $sourceName,
            'sat_id' => $satId,
            'mark_used' => $markUsed,
            'i18n' => ['source_name'],
        ]);
    }

    /**
     * N40（保留）: 番が来た効果が使えず、問いを出さずに捨てた（使用済みにならない。011 追補 I-27）。
     *
     * @param string $reason `cannotPay` / `noTarget`
     */
    public function effectDropped(int $playerId, int|string $card, string $cardName, ?int $satId, string $reason): Notice
    {
        return new Notice('effectDropped', self::heldMessage('effectDropped', $reason), $this->player($playerId) + [
            'card' => $card,
            'card_name' => $cardName,
            'sat_id' => $satId,
            'reason' => $reason,
            'reason_label' => self::reasonLabel($reason),
            'i18n' => ['card_name', 'reason_label'],
        ]);
    }

    /**
     * N28（保留）: [Skip]（使用済みにしない）。
     */
    public function effectSkipped(int $playerId, string $sourceName): Notice
    {
        return new Notice('effectSkipped', self::heldMessage('effectSkipped', ''), $this->player($playerId) + [
            'source_name' => $sourceName,
            'i18n' => ['source_name'],
        ]);
    }

    /**
     * N29（保留）: 付け替え・入れ替え・移動など、個別の通知にしにくい衛星の変化。衛星 1 機の変化後の状態（絶対値）を載せる。
     *
     * @param list<int> $cardIds 配備されているカード（下の段から）
     * @param bool $rearranged カードの付け替え・衛星の入れ替えか。偽ならログの文は空（画面の値の更新だけ）
     */
    public function satelliteChanged(Satellite $sat, array $cardIds, int $fuelCapacity, bool $rearranged = false): Notice
    {
        $message = self::heldMessage('satelliteChanged', $rearranged ? 'rearrange' : '');

        return new Notice('satelliteChanged', $message, $this->player($sat->playerId) + [
            'rearranged' => $rearranged,
            'sat_id' => $sat->id,
            'sat_name' => self::satName($sat),
            'sats' => [[
                'sat_id' => $sat->id,
                'cell' => $sat->cell,
                'dir' => $sat->direction?->value,
                'fuel_used' => $sat->fuelUsed,
                'fuel_capacity' => $fuelCapacity,
                'cards' => $cardIds,
            ]],
            'i18n' => ['sat_name'],
        ]);
    }

    /**
     * 保留通知（010 §10.5）の種類（held_variant）。メッセージが符号や理由で変わるものだけ値を持つ。
     */
    public static function heldVariant(Notice $notice): string
    {
        return match ($notice->name) {
            'mayaChanged' => ((int) ($notice->args['delta'] ?? 0)) > 0 ? 'gain' : 'pay',
            'fuelChanged' => ((int) ($notice->args['delta'] ?? 0)) > 0 ? 'use' : 'recover',
            'cardsDiscarded', 'effectDropped' => (string) ($notice->args['reason'] ?? ''),
            'satelliteChanged' => ($notice->args['rearranged'] ?? false) ? 'rearrange' : '',
            default => '',
        };
    }

    /**
     * 保留通知のメッセージ（英語原文。held_notif には文字列を保存せず、種類から引く）。
     */
    public static function heldMessage(string $name, string $variant): string
    {
        return match ($name) {
            'effectUsed' => clienttranslate('${player_name} uses ${source_name}'),
            'effectSkipped' => clienttranslate('${player_name} skips ${source_name}'),
            'effectDropped' => $variant === 'cannotPay'
                ? clienttranslate('${player_name} cannot use ${card_name} (not enough Maya)')
                : clienttranslate('${player_name} cannot use ${card_name} (no target)'),
            'satelliteChanged' => $variant === 'rearrange' ? clienttranslate('${player_name} rearranges ${sat_name}') : '',
            'cardsDrawn' => clienttranslate('${player_name} draws ${count} card(s)'),
            'deckReshuffled' => clienttranslate('The discard pile is shuffled into a new deck'),
            'budgetChanged' => clienttranslate('${player_name} raises Budget by ${delta} (${reason_label})'),
            'cardDeployed' => clienttranslate('${player_name} deploys ${card_name} to ${sat_name}'),
            'satelliteTurned' => clienttranslate('${player_name} turns ${sat_name}'),
            'mayaChanged' => $variant === 'gain'
                ? clienttranslate('${player_name} gains ${amount} Maya (${reason_label})')
                : clienttranslate('${player_name} pays ${amount} Maya (${reason_label})'),
            'fuelChanged' => $variant === 'use'
                ? clienttranslate('${sat_name} uses ${amount} fuel (${reason_label})')
                : clienttranslate('${sat_name} recovers ${amount} fuel (${reason_label})'),
            'cardsDiscarded' => match ($variant) {
                'sell' => clienttranslate('${player_name} sold ${count} card(s)'),
                'mulligan' => clienttranslate('${player_name} mulligans ${count} card(s)'),
                'proposal', 'effect' => clienttranslate('${player_name} discards ${count} card(s)'),
                default => '',
            },
            default => '',
        };
    }

    /** 区域の種類の英語名（N23 の area_label。翻訳の抽出用にリテラルで持つ） */
    public static function areaLabel(string $areaType): string
    {
        return match ($areaType) {
            'sea' => clienttranslate('Sea'),
            'land' => clienttranslate('Land'),
            'deep_sea' => clienttranslate('Deep sea'),
            'reef' => clienttranslate('Reef'),
            'forest' => clienttranslate('Forest'),
            'mountain' => clienttranslate('Mountain'),
            'snow' => clienttranslate('Snowfield'),
            default => $areaType,
        };
    }

    /** N12・N14・N19 の reason_label（翻訳の抽出用にリテラルで持つ） */
    public static function reasonLabel(string $reason): string
    {
        return match ($reason) {
            'budget' => clienttranslate('Budget'),
            'bonus' => clienttranslate('Action bonus'),
            'sell' => clienttranslate('selling cards'),
            'landing' => clienttranslate('splashdown'),
            'areaBonus' => clienttranslate('area bonus'),
            'cost' => clienttranslate('cost'),
            'effect' => clienttranslate('effect'),
            'cashOut' => clienttranslate('game end'),
            'pioneer' => clienttranslate('pioneer cost'),
            'launch' => clienttranslate('launch'),
            'orbit' => clienttranslate('orbit'),
            'nearMiss' => clienttranslate('near miss'),
            'deepSea' => clienttranslate('deep sea'),
            'cannotPay' => clienttranslate('not enough Maya'),
            'noTarget' => clienttranslate('no target'),
            default => $reason,
        };
    }

    /**
     * @return array{player_id: int, player_name: string}
     */
    private function player(int $playerId): array
    {
        return ['player_id' => $playerId, 'player_name' => ($this->nameOf)($playerId)];
    }
}
