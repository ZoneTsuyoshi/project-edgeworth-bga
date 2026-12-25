<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

declare(strict_types=1);

namespace Bga\Games\projectedgeworth\Flow\Action;

use Bga\Games\projectedgeworth\Data\ActionCardRepository;

/**
 * 計画フェイズ（001 §6-1、008 §3-1、009 の 21〜23）。
 *
 * 1. collect(): アクションカードの回収（横 → 手札、縦の I → 手札、残りの縦 → 横）。操作は不要。
 * 2. 全員が手札のアクションカードを 1 枚選ぶ（ActionStep の枠組み。choice_data は {"action": 1〜5}）。
 * 3. resolve(): 一斉に公開（縦向きにする）。誰かが選んだアクション = このラウンドに行うフェイズ、
 *    各アクションを選んだプレイヤー = アクション選択ボーナスの保持者を決めて bonus_holders に保存する。
 *
 * 2 人用オプションルール（`$actionPicks` = 2。仕様書 019）では次が違う。
 * - 回収で I も横向きになる（縦の I → 手札を行わない）。
 * - 2 枚選ぶ。手札に加えて、横向き（前のラウンドに選んだカード）のうち 1 枚まで選べる。choice_data は {"actions": [n, m]}（昇順）。
 * - zombie は I の 1 枚だけ。
 */
final class PlanningPhase implements ActionStep
{
    public function __construct(
        private readonly ActionServices $services,
        private readonly int $actionPicks = 1,
    ) {
    }

    /**
     * 回収（21）。第 1 ラウンドは全員が手札なので何も変わらない。
     */
    public function collect(): void
    {
        $this->services->actionCards->retrieve($this->actionPicks === 1);
    }

    /**
     * 選べるアクション（手札にあるもの。昇順）。横向きのカードは含まない。
     * 1 枚ずつ選ぶときは、I は毎ラウンド手札に戻るので常に含まれる（2 枚ずつのときは I も横向きになる）。
     *
     * @return list<int>
     */
    public function selectable(int $playerId): array
    {
        return $this->services->actionCards->handOf($playerId);
    }

    /**
     * 横向きのまま、もう一度選べるアクション（昇順。この中から 1 枚まで）。1 枚ずつ選ぶときは空。
     *
     * @return list<int>
     */
    public function reusable(int $playerId): array
    {
        return $this->actionPicks === 2 ? $this->services->actionCards->sidewaysOf($playerId) : [];
    }

    public function participants(StepMode $mode): array
    {
        return $this->services->players->playerIds();
    }

    public function canAct(int $playerId, StepMode $mode): bool
    {
        return $this->selectable($playerId) !== [];
    }

    public function validate(int $playerId, StepMode $mode, array $data): void
    {
        if ($this->actionPicks === 2) {
            $this->validatePair($playerId, $data);
            return;
        }
        $action = $data['action'] ?? null;
        if (!is_int($action) || !in_array($action, ActionCardRepository::ACTION_NUMBERS, true)) {
            throw new RuleViolation(clienttranslate('Select an action card'));
        }
        if (!in_array($action, $this->selectable($playerId), true)) {
            throw new RuleViolation(clienttranslate('Used last round. Returns to your hand next round.'));
        }
    }

    /**
     * @param array<mixed> $data
     * @throws RuleViolation
     */
    private function validatePair(int $playerId, array $data): void
    {
        $actions = $data['actions'] ?? null;
        $valid = is_array($actions) && count($actions) === 2
            && array_filter($actions, static fn(mixed $a): bool => is_int($a) && in_array($a, ActionCardRepository::ACTION_NUMBERS, true)) === $actions
            && count(array_unique($actions)) === 2;
        if (!$valid) {
            throw new RuleViolation(clienttranslate('Choose 2 different Action Cards'));
        }
        $reusable = $this->reusable($playerId);
        if (array_diff($actions, $this->selectable($playerId), $reusable) !== []) {
            throw new RuleViolation(clienttranslate('Select an action card'));
        }
        if (count(array_intersect($actions, $reusable)) > 1) {
            throw new RuleViolation(clienttranslate('You can choose only 1 Action Card used last round. Cancel it to choose this one.'));
        }
    }

    /** zombie: I 予算発行（常に選べて、コストも失敗のリスクもない。008 §3-1）。2 枚ずつ選ぶときも I の 1 枚だけ（仕様書 019 §4.4） */
    public function defaultChoice(int $playerId, StepMode $mode): array
    {
        $budget = ActionCardRepository::BUDGET_ACTION;
        return $this->actionPicks === 2 ? ['actions' => [$budget]] : ['action' => $budget];
    }

    /**
     * 公開（23）。全員分の選択を縦向きにし、選ばれたフェイズと保持者を保存する。
     */
    public function resolve(StepMode $mode, array $choices): StepResult
    {
        $order = $this->services->players->playerIds();
        $plots = [];
        foreach ($order as $playerId) {
            $default = $this->defaultChoice($playerId, $mode);
            $data = $choices[$playerId] ?? $default;
            // 2 枚ずつのときの既定の選択（I の 1 枚。横向きでもよい）は、人の確定の検証を通らないので検証しない
            if ($this->actionPicks !== 2 || $data !== $default) {
                $this->validate($playerId, $mode, $data);
            }
            $numbers = $this->actionPicks === 2 ? array_map('intval', array_values((array) $data['actions'])) : [(int) $data['action']];
            sort($numbers);
            $plots[$playerId] = $numbers;
        }
        $holders = [];
        $outcomes = [];
        foreach ($plots as $playerId => $numbers) {
            foreach ($numbers as $action) {
                $this->services->actionCards->reveal($playerId, $action, $this->actionPicks);
                $holders[$action][] = $playerId;
                $outcomes[] = new StepOutcome($playerId, 'plot', false, ['action' => $action]);
            }
        }
        ksort($holders);
        $this->services->globals->setBonusHolders($holders);
        return new StepResult($outcomes, ['phases' => array_keys($holders)]);
    }

    /**
     * このラウンドに行うアクション（昇順 = I → V の順）。公開後に使う。
     *
     * @return list<int>
     */
    public function phasesToRun(): array
    {
        return $this->services->globals->selectedActions();
    }

    /**
     * $after の次に行うアクション。$after が null なら最初。残りがなければ null（循環フェイズへ。009 の 40）。
     */
    public function nextPhase(?int $after): ?int
    {
        foreach ($this->phasesToRun() as $action) {
            if ($after === null || $action > $after) {
                return $action;
            }
        }
        return null;
    }
}
