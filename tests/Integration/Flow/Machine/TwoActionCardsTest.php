<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

declare(strict_types=1);

namespace ProjectEdgeworthTests\Integration\Flow\Machine;

use Bga\Games\projectedgeworth\Board\Direction;
use Bga\Games\projectedgeworth\Data\ActionCardState;
use Bga\Games\projectedgeworth\Data\Satellite;
use Bga\Games\projectedgeworth\Data\SatelliteRepository;
use Bga\Games\projectedgeworth\Effects\Runtime\EffectRuntime;
use Bga\Games\projectedgeworth\Flow\Machine\FlowContext;
use Bga\Games\projectedgeworth\Flow\Machine\Machine;
use Bga\Games\projectedgeworth\Flow\Machine\Notice;
use Bga\Games\projectedgeworth\Flow\Machine\PublicView;
use Bga\Games\projectedgeworth\Flow\StateId;
use Bga\Games\projectedgeworth\Material\OptionId;
use Bga\Games\projectedgeworth\Material\SatellitePlan;
use Bga\Games\projectedgeworth\Material\SatelliteShape;
use Bga\Games\projectedgeworth\Setup\StartingHand;
use Bga\Games\projectedgeworth\Stats\StatsRecorder;
use ProjectEdgeworthTests\Support\ArrayStatStore;
use ProjectEdgeworthTests\Support\SeededRandom;
use ProjectEdgeworthTests\Support\StateWalker;

/** 2 人用オプションルール（アクションカードを 2 枚ずつ選ぶ。仕様書 019）を状態機械で通す。 */
final class TwoActionCardsTest extends MachineTestCase
{
    private function startTwoCards(): int
    {
        $this->startGame(StartingHand::None, 5, [OptionId::ACTION_CARDS => 2]);
        return $this->walker->autoPlay(StateId::SETUP_LAUNCH_PAD_NEXT, [], [StateId::PLANNING_PLOT]);
    }

    /** 効果エンジンを結線した状態機械にする */
    private function withEffects(): void
    {
        $this->runSetup(2, [OptionId::ACTION_CARDS => 2]);
        $this->machine = new Machine(new FlowContext(
            $this->db,
            $this->globals,
            new SeededRandom(5),
            static fn(int $id): string => "Player$id",
            effects: new EffectRuntime($this->db, $this->globals),
            actionPicks: 2,
        ));
        $this->walker = new StateWalker($this->machine);
    }

    /** 衛星 1 機を打ち上げ、カードを配備する */
    private function deployCards(int $playerId, int ...$cardNos): void
    {
        $sat = (new SatelliteRepository($this->db))->forPlayer($playerId)[0]->id;
        (new SatelliteRepository($this->db))->launch($sat, 14, Direction::NE);
        foreach ($cardNos as $i => $no) {
            $this->db->execute("UPDATE `project_card` SET `card_location` = 'satellite', `card_location_arg` = $sat, `card_order` = " . ($i + 1) . " WHERE `card_id` = $no");
        }
    }

    /** 計画フェイズの選択から次の計画フェイズまで。アクションは zombie の既定（パス）、窓の効果はすべて使う */
    private function playRound(int $waiting, array $plot101, ?array $plot102): int
    {
        $choices = [
            StateId::PLANNING_PLOT => static fn(int $id): ?array => $id === 101
                ? ['actions' => $plot101]
                : ($plot102 === null ? null : ['actions' => $plot102]),
            StateId::EFFECT_WINDOW_RESOLVE => static fn(int $p, array $private): ?array => ($private['questions'] ?? []) === []
                ? null
                : ['use' => [(int) $private['questions'][0]['entryId']]],
        ];
        $waiting = $this->walker->play($waiting, $choices, [StateId::PLANNING_PLOT]);
        self::assertSame(StateId::PLANNING_PLOT, $waiting);
        return $waiting;
    }

    private function state(int $playerId, int $no): ActionCardState
    {
        return $this->machine->ctx->services->actionCards->state($playerId, $no);
    }

    public function testTwoRoundsRevealFourCardsAndCountBothInStats(): void
    {
        $waiting = $this->startTwoCards();
        self::assertSame(StateId::PLANNING_PLOT, $waiting);

        $waiting = $this->playRound($waiting, [1, 4], [1, 5]);
        $revealed = $this->walker->noticesNamed('actionRevealed');
        self::assertSame(
            [[101, 1], [101, 4], [102, 1], [102, 5]],
            array_map(static fn(Notice $n): array => [$n->args['player_id'], $n->args['action_no']], $revealed),
        );
        // I も横向きになる
        self::assertSame(ActionCardState::Sideways, $this->state(101, 1));
        self::assertSame(ActionCardState::Sideways, $this->state(101, 4));

        $this->playRound($waiting, [1, 2], [2, 3]);
        self::assertCount(8, $this->walker->noticesNamed('actionRevealed'));

        $stats = new StatsRecorder($store = new ArrayStatStore());
        $stats->init();
        $stats->recordNotices($this->walker->notices);
        foreach ([1 => 2, 2 => 1, 3 => 0, 4 => 1, 5 => 0] as $no => $count) {
            self::assertEquals($count, $store->player("actions_chosen_$no", 101), "101 actions_chosen_$no");
        }
    }

    public function testZombiePlaysOnlyBudgetInConsecutiveRounds(): void
    {
        $waiting = $this->startTwoCards();
        $waiting = $this->playRound($waiting, [2, 3], null);
        $waiting = $this->playRound($waiting, [4, 5], null);
        $this->playRound($waiting, [2, 3], null);

        $of102 = array_values(array_filter($this->walker->noticesNamed('actionRevealed'), static fn(Notice $n): bool => $n->args['player_id'] === 102));
        self::assertSame([1, 1, 1], array_map(static fn(Notice $n): int => $n->args['action_no'], $of102));
    }

    public function testUnrevealedChoiceStaysPrivate(): void
    {
        $this->startTwoCards();
        $flow = $this->machine->choice(StateId::PLANNING_PLOT);
        $result = $flow->confirm(101, ['actions' => [2, 3]]);

        foreach ($result->notices as $notice) {
            if ($notice->to === 101) {
                self::assertSame(['actions' => [2, 3]], $notice->args['summary']);
                continue;
            }
            self::assertSame(['player_id', 'state_id'], array_keys($notice->args));
        }
        $args = $flow->args();
        self::assertSame(['participants', 'confirmed', '_private'], array_keys($args));
        self::assertSame([101], $args['confirmed']);
        self::assertSame(['actions' => [2, 3]], $args['_private'][101]['myChoice']);
        self::assertNull($args['_private'][102]['myChoice']);
        self::assertSame([], $args['_private'][102]['reusable']);
        self::assertSame([1, 2, 3, 4, 5], $args['_private'][102]['selectable']);

        $view = (new PublicView($this->machine->ctx))->build(102);
        self::assertSame(2, $view['actionPicks']);
        self::assertSame([], $view['bonusHolders']);
        self::assertSame([1 => 0, 2 => 0, 3 => 0, 4 => 0, 5 => 0], $view['playerData'][101]['actionCards']);
        self::assertStringNotContainsString('"actions"', (string) json_encode($view));
    }

    public function testOneCardRuleHasNoReusableInArgs(): void
    {
        $this->startGame();
        $this->walker->autoPlay(StateId::SETUP_LAUNCH_PAD_NEXT, [], [StateId::PLANNING_PLOT]);
        $args = $this->machine->choice(StateId::PLANNING_PLOT)->args();
        self::assertArrayNotHasKey('reusable', $args['_private'][101]);
        self::assertSame(1, (new PublicView($this->machine->ctx))->build(101)['actionPicks']);
    }

    /** P001（II・III の両方を手札に戻す）と、横向きから選ぶ 1 枚は別に数える */
    public function testAviationEngineerReturnsBothCardsBesidesTheOneReused(): void
    {
        $this->withEffects();
        $this->deployCards(101, 1);
        $waiting = $this->walker->autoPlay(StateId::SETUP_LAUNCH_PAD_NEXT, [], [StateId::PLANNING_PLOT]);

        // 第 1 ラウンドで II・III を選ぶと、第 2 ラウンドの回収（PL1）で P001 が 2 枚とも手札に戻す
        $waiting = $this->playRound($waiting, [2, 3], [4, 5]);
        self::assertSame([1, 2, 3, 4, 5], $this->machine->ctx->phases->planning()->selectable(101));
        self::assertSame([], $this->machine->ctx->phases->planning()->reusable(101));

        // 第 2 ラウンドで I・II を選ぶと、第 3 ラウンドは II が戻り、I だけが横向き
        $waiting = $this->playRound($waiting, [1, 2], [2, 3]);
        self::assertSame([2, 3, 4, 5], $this->machine->ctx->phases->planning()->selectable(101));
        self::assertSame([1], $this->machine->ctx->phases->planning()->reusable(101));
        // 戻ったカードは横向きの 1 枚に数えないので、I と一緒に選べる
        $this->playRound($waiting, [1, 2], [4, 5]);
    }

    /** 2 枚を選んでいても、EUROPA は、その 2 枚のどちらでもないアクションのボーナスを宣言できる */
    public function testEuropaDeclaresAThirdBonusBesidesTheTwoChosen(): void
    {
        $this->withEffects();
        $repository = new SatelliteRepository($this->db);
        $sat = array_values(array_filter($repository->forPlayer(101), static fn(Satellite $s): bool => $s->shape === SatelliteShape::Retro))[0]->id;
        $this->db->execute("UPDATE `satellite` SET `sat_card` = 'R017', `sat_plan` = " . SatelliteRepository::planToInt(SatellitePlan::Europa) . " WHERE `sat_id` = $sat");
        $repository->launch($sat, 14, Direction::NE);
        foreach ([9, 34, 67] as $i => $no) {
            $this->db->execute("UPDATE `project_card` SET `card_location` = 'satellite', `card_location_arg` = $sat, `card_order` = " . ($i + 1) . " WHERE `card_id` = $no");
        }
        $waiting = $this->walker->autoPlay(StateId::SETUP_LAUNCH_PAD_NEXT, [], [StateId::PLANNING_PLOT]);

        $choices = [
            StateId::PLANNING_PLOT => static fn(int $id): array => ['actions' => $id === 101 ? [1, 4] : [2, 5]],
            StateId::EFFECT_WINDOW_RESOLVE => static fn(int $p, array $private): ?array => ($private['questions'] ?? []) === []
                ? null
                : ['use' => [(int) $private['questions'][0]['entryId']]],
        ];
        $waiting = $this->walker->play($waiting, $choices, [StateId::DEPLOY_MAIN_CHOOSE]);

        self::assertSame(StateId::DEPLOY_MAIN_CHOOSE, $waiting);
        $holders = $this->globals->bonusHolders();
        self::assertContains(101, $holders[1]);
        self::assertContains(101, $holders[2]);
        self::assertContains(101, $holders[4]);
    }

    /** P003 は、自分の 2 枚が 1 枚も相手の 2 枚と被らないときだけ 2 マヤ */
    public function testLonesomeRabbitNeedsNoOverlapAtAll(): void
    {
        $this->withEffects();
        $this->deployCards(101, 3);
        $waiting = $this->walker->autoPlay(StateId::SETUP_LAUNCH_PAD_NEXT, [], [StateId::PLANNING_PLOT]);
        $gains = fn(): array => array_values(array_filter(
            $this->walker->noticesNamed('effectUsed'),
            static fn(Notice $n): bool => $n->to === null && ($n->args['source_name'] ?? '') === 'Lonesome Rabbit',
        ));

        // 2 枚目（IV）だけが被る
        $waiting = $this->playRound($waiting, [2, 4], [4, 5]);
        self::assertSame([], $gains());
        // 1 枚目（III）だけが被る
        $waiting = $this->playRound($waiting, [1, 3], [1, 2]);
        self::assertSame([], $gains());
        // 被りなし
        $this->playRound($waiting, [2, 5], [3, 4]);
        self::assertCount(1, $gains());
    }
}
