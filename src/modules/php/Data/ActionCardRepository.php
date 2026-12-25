<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

declare(strict_types=1);

namespace Bga\Games\projectedgeworth\Data;

/**
 * action_card テーブル（010 §6.1）。常に公開情報。プロット中のカードは ChoiceRepository が持ち、公開（23）までここは変えない。
 */
final class ActionCardRepository
{
    /** I 予算発行（A001）〜 V 企画（A005） */
    public const ACTION_NUMBERS = [1, 2, 3, 4, 5];
    /**
     * 回収しても手札に戻る（横にならない）I 予算発行。2 枚ずつ選ぶオプション（仕様書 019）では I も横向きになる。
     */
    public const BUDGET_ACTION = 1;

    public function __construct(private readonly Database $db)
    {
    }

    /**
     * プレイヤーの 5 枚を手札として作る（setupNewGame 用）。
     */
    public function createFor(int $playerId): void
    {
        $values = array_map(static fn(int $no): string => "($playerId, $no, 0)", self::ACTION_NUMBERS);
        $this->db->execute('INSERT INTO `action_card` (`action_player`, `action_no`, `action_state`) VALUES ' . implode(', ', $values));
    }

    public function state(int $playerId, int $actionNo): ActionCardState
    {
        $value = $this->db->value(
            "SELECT `action_state` FROM `action_card` WHERE `action_player` = $playerId AND `action_no` = $actionNo",
        );
        if ($value === null) {
            throw new \InvalidArgumentException("action card not found: player $playerId, action $actionNo");
        }
        return ActionCardState::from((int) $value);
    }

    /**
     * 手札にあるアクションの番号（昇順）。
     *
     * @return list<int>
     */
    public function handOf(int $playerId): array
    {
        return $this->numbersIn($playerId, ActionCardState::Hand);
    }

    /**
     * 横向き（前のラウンドに選んだ）アクションの番号（昇順）。
     *
     * @return list<int>
     */
    public function sidewaysOf(int $playerId): array
    {
        return $this->numbersIn($playerId, ActionCardState::Sideways);
    }

    /**
     * 全員分の状態。
     *
     * @return array<int, array<int, ActionCardState>> プレイヤー ID => (アクション番号 => 状態)
     */
    public function all(): array
    {
        $map = [];
        $rows = $this->db->rows(
            'SELECT `action_player`, `action_no`, `action_state` FROM `action_card` ORDER BY `action_player`, `action_no`',
        );
        foreach ($rows as $r) {
            $map[(int) $r['action_player']][(int) $r['action_no']] = ActionCardState::from((int) $r['action_state']);
        }
        return $map;
    }

    /**
     * 公開（23）。カードを縦にする。縦のカードが `$picks` 枚あるプレイヤーは例外。
     * `$picks` が 1 なら手札のカードだけ。2（仕様書 019）なら横向きのカードからも公開できる（横向きを 1 枚までにする検査は PlanningPhase が行う）。
     */
    public function reveal(int $playerId, int $actionNo, int $picks = 1): void
    {
        $state = $this->state($playerId, $actionNo);
        if ($state !== ActionCardState::Hand && !($picks === 2 && $state === ActionCardState::Sideways)) {
            throw new \DomainException("action $actionNo is not in the hand of player $playerId");
        }
        if (count($this->numbersIn($playerId, ActionCardState::Upright)) >= $picks) {
            throw new \DomainException("player $playerId already has $picks upright action card(s)");
        }
        $this->setState($playerId, $actionNo, ActionCardState::Upright);
    }

    /**
     * 計画フェイズの回収（21。001 §6-1）。この順に: 横 → 手札、縦の I → 手札、残りの縦 → 横。
     * `$returnBudget` が false（仕様書 019 §3）なら「縦の I → 手札」を行わず、I も横向きになる。
     */
    public function retrieve(bool $returnBudget = true): void
    {
        $sideways = ActionCardState::Sideways->value;
        $upright = ActionCardState::Upright->value;
        $hand = ActionCardState::Hand->value;
        $this->db->execute("UPDATE `action_card` SET `action_state` = $hand WHERE `action_state` = $sideways");
        if ($returnBudget) {
            $this->db->execute(
                "UPDATE `action_card` SET `action_state` = $hand WHERE `action_state` = $upright AND `action_no` = "
                . self::BUDGET_ACTION,
            );
        }
        $this->db->execute("UPDATE `action_card` SET `action_state` = $sideways WHERE `action_state` = $upright");
    }

    /**
     * アクションカードを手札に戻す（R15。P001・P002 が回収の後に、横向きになったカードを手札に戻す）。
     */
    public function returnToHand(int $playerId, int $actionNo): void
    {
        $this->setState($playerId, $actionNo, ActionCardState::Hand);
    }

    private function setState(int $playerId, int $actionNo, ActionCardState $state): void
    {
        $this->db->execute(
            "UPDATE `action_card` SET `action_state` = {$state->value} "
            . "WHERE `action_player` = $playerId AND `action_no` = $actionNo",
        );
    }

    /**
     * @return list<int>
     */
    private function numbersIn(int $playerId, ActionCardState $state): array
    {
        $rows = $this->db->rows(
            "SELECT `action_no` FROM `action_card` WHERE `action_player` = $playerId AND `action_state` = {$state->value} "
            . 'ORDER BY `action_no`',
        );
        return array_map(static fn(array $r): int => (int) $r['action_no'], $rows);
    }
}
