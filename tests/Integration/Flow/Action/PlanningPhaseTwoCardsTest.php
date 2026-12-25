<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

declare(strict_types=1);

namespace ProjectEdgeworthTests\Integration\Flow\Action;

use Bga\Games\projectedgeworth\Data\ActionCardState;
use Bga\Games\projectedgeworth\Flow\Action\RuleViolation;
use Bga\Games\projectedgeworth\Flow\Action\StepMode;

/** 2 人用オプションルール（アクションカードを 2 枚ずつ選ぶ。仕様書 019 §3・§4）の計画フェイズ。 */
final class PlanningPhaseTwoCardsTest extends ActionTestCase
{
    private const PLOT_STATE = 22;

    protected function setUp(): void
    {
        parent::setUp();
        $this->startGame(2, actionPicks: 2);
    }

    /** @param array<int, list<int>> $plots プレイヤー ID => 選ぶ 2 枚 */
    private function playRound(array $plots): void
    {
        $planning = $this->phases->planning();
        $planning->collect();
        $this->confirmAndResolve($plots);
    }

    /** @param array<int, list<int>> $plots */
    private function confirmAndResolve(array $plots): void
    {
        $planning = $this->phases->planning();
        $runner = $this->phases->runner();
        $runner->enter($planning, self::PLOT_STATE);
        foreach ($plots as $playerId => $actions) {
            $runner->confirm($planning, self::PLOT_STATE, $playerId, ['actions' => $actions]);
        }
        $runner->resolve($planning, self::PLOT_STATE);
    }

    /**
     * §3 の表のとおりに、101 の手札と横向きが 4 ラウンド変わる。102 は毎回 I・II のうち選べるものに合わせる。
     *
     * @param list<array{hand: list<int>, sideways: list<int>, plot: list<int>|null}> $rounds
     */
    private function assertTable(array $rounds): void
    {
        $planning = $this->phases->planning();
        foreach ($rounds as $i => $round) {
            $planning->collect();
            $label = 'round ' . ($i + 1);
            $this->assertSame($round['hand'], $planning->selectable(101), "$label hand");
            $this->assertSame($round['sideways'], $planning->reusable(101), "$label sideways");
            if ($round['plot'] !== null) {
                // 102 は手札の先頭 2 枚（常に 3 枚以上ある）
                $this->confirmAndResolve([101 => $round['plot'], 102 => array_slice($planning->selectable(102), 0, 2)]);
            }
        }
    }

    public function testSpecTableWithoutBudget(): void
    {
        $this->assertTable([
            ['hand' => [1, 2, 3, 4, 5], 'sideways' => [], 'plot' => [2, 3]],
            ['hand' => [1, 4, 5], 'sideways' => [2, 3], 'plot' => [2, 4]],
            ['hand' => [1, 3, 5], 'sideways' => [2, 4], 'plot' => [3, 5]],
            ['hand' => [1, 2, 4], 'sideways' => [3, 5], 'plot' => [2, 5]],
        ]);
    }

    public function testSpecTableWithBudget(): void
    {
        $this->assertTable([
            ['hand' => [1, 2, 3, 4, 5], 'sideways' => [], 'plot' => [1, 4]],
            ['hand' => [2, 3, 5], 'sideways' => [1, 4], 'plot' => [1, 2]],
            ['hand' => [3, 4, 5], 'sideways' => [1, 2], 'plot' => [3, 4]],
            ['hand' => [1, 2, 5], 'sideways' => [3, 4], 'plot' => null],
        ]);
    }

    public function testOnlyOneOfTheCardsUsedLastRoundCanBeChosenAgain(): void
    {
        $this->playRound([101 => [1, 4], 102 => [2, 3]]);
        $planning = $this->phases->planning();
        $planning->collect();
        $this->assertSame(ActionCardState::Sideways, $this->phases->services()->actionCards->state(101, 1), 'I も横向きになる');

        $planning->validate(101, StepMode::Main, ['actions' => [1, 2]]);
        $planning->validate(101, StepMode::Main, ['actions' => [2, 4]]);
        $this->expectException(RuleViolation::class);
        $this->expectExceptionMessage('You can choose only 1 Action Card used last round. Cancel it to choose this one.');
        $planning->validate(101, StepMode::Main, ['actions' => [1, 4]]);
    }

    public function testInvalidChoicesAreRejected(): void
    {
        $this->phases->planning()->collect();
        $choose2 = 'Choose 2 different Action Cards';
        $cases = [
            [['actions' => [1]], $choose2],
            [['actions' => [1, 2, 3]], $choose2],
            [['actions' => [2, 2]], $choose2],
            [['actions' => [0, 2]], $choose2],
            [['actions' => [2, 6]], $choose2],
            [['actions' => [1, 'x']], $choose2],
            [['actions' => 3], $choose2],
            [['action' => 3], $choose2],
            [[], $choose2],
        ];
        foreach ($cases as [$data, $message]) {
            try {
                $this->phases->planning()->validate(101, StepMode::Main, $data);
                $this->fail('expected RuleViolation: ' . json_encode($data));
            } catch (RuleViolation $e) {
                $this->assertSame($message, $e->getMessage(), (string) json_encode($data));
            }
        }
        // 縦向き（このラウンドに公開済み）のカードは、手札にも横向きにも無い
        $this->phases->services()->actionCards->reveal(101, 3, 2);
        $this->expectException(RuleViolation::class);
        $this->expectExceptionMessage('Select an action card');
        $this->phases->planning()->validate(101, StepMode::Main, ['actions' => [3, 4]]);
    }

    public function testRevealTurnsBothCardsUpAndCollectsTheUnionOfPhases(): void
    {
        $this->playRound([101 => [2, 1], 102 => [2, 4]]);
        $actions = $this->phases->services()->actionCards;
        foreach ([[101, 1], [101, 2], [102, 2], [102, 4]] as [$playerId, $no]) {
            $this->assertSame(ActionCardState::Upright, $actions->state($playerId, $no));
        }
        $this->assertSame([1, 2, 4], $this->phases->planning()->phasesToRun());
        $this->assertSame([1 => [101], 2 => [101, 102], 4 => [102]], $this->globals->bonusHolders());
    }

    public function testZombieDefaultRevealsOnlyBudgetEvenWhenItIsSideways(): void
    {
        $planning = $this->phases->planning();
        $this->assertSame(['actions' => [1]], $planning->defaultChoice(102, StepMode::Main));
        for ($round = 1; $round <= 3; $round++) {
            $planning->collect();
            $runner = $this->phases->runner();
            $runner->enter($planning, self::PLOT_STATE);
            $runner->confirm($planning, self::PLOT_STATE, 101, ['actions' => [3 + ($round % 2), 2 + 3 * ($round % 2)]]);
            $this->assertTrue($runner->zombie($planning, self::PLOT_STATE, 102));
            $runner->resolve($planning, self::PLOT_STATE);
            $this->assertSame([102], $this->globals->bonusHolders()[1], "round $round");
            $this->assertSame(ActionCardState::Upright, $this->phases->services()->actionCards->state(102, 1));
        }
    }

    public function testClientCannotConfirmASingleCard(): void
    {
        $planning = $this->phases->planning();
        $planning->collect();
        $this->phases->runner()->enter($planning, self::PLOT_STATE);
        $this->expectException(RuleViolation::class);
        $this->phases->runner()->confirm($planning, self::PLOT_STATE, 101, ['actions' => [1]]);
    }
}
