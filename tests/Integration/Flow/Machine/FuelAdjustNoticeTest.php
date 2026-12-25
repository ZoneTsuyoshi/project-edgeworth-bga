<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

declare(strict_types=1);

namespace ProjectEdgeworthTests\Integration\Flow\Machine;

use Bga\Games\projectedgeworth\Board\Direction;
use Bga\Games\projectedgeworth\Data\FlowPhase;
use Bga\Games\projectedgeworth\Data\PlayerValues;
use Bga\Games\projectedgeworth\Data\ProjectCardRepository;
use Bga\Games\projectedgeworth\Data\SatelliteRepository;
use Bga\Games\projectedgeworth\Effects\Runtime\EffectRuntime;
use Bga\Games\projectedgeworth\Flow\Action\ActionServices;
use Bga\Games\projectedgeworth\Flow\Machine\FlowContext;
use Bga\Games\projectedgeworth\Flow\Machine\Machine;
use Bga\Games\projectedgeworth\Flow\Machine\Notice;
use Bga\Games\projectedgeworth\Flow\StateId;
use Bga\Games\projectedgeworth\Material\SatelliteShape;
use ProjectEdgeworthTests\Support\SeededRandom;
use ProjectEdgeworthTests\Support\StateWalker;

/**
 * 効果で燃料庫の数に合わせて消費量を直すとき（`setFuelUsed`）は、燃料を使った・戻したことにしない（N19 を出さない。N-33）。
 * 画面の値は N29 の `fuel_used`・`fuel_capacity` で届ける。配備の通知（II 配備の P024・P022・P011）から窓 DE のバリアまでを通す。
 * N29 のログ（rearranges）は、付け替え・入れ替えで変わった衛星にだけ出す（N-34）。
 */
final class FuelAdjustNoticeTest extends MachineTestCase
{
    private function startEffects(): void
    {
        $this->runSetup(2);
        $this->machine = new Machine(new FlowContext(
            $this->db,
            $this->globals,
            new SeededRandom(5),
            static fn(int $id): string => "Player$id",
            effects: new EffectRuntime($this->db, $this->globals),
        ));
        $this->walker = new StateWalker($this->machine);
        $this->playerValues = new PlayerValues($this->db);
        $this->cards = new ProjectCardRepository($this->db, new SeededRandom(1));
        $this->globals->setRoundNo(1);
        $this->globals->setFlowPhase(FlowPhase::Deploy);
        $this->globals->setFlowStep(0);
        $this->globals->setFlowContext([]);
        $this->globals->setBonusHolders([2 => [102]]);
        $this->playerValues->setMaya(101, 60);
        $this->playerValues->setMaya(102, 60);
    }

    private function satId(SatelliteShape $shape): int
    {
        foreach ((new SatelliteRepository($this->db))->forPlayer(101) as $sat) {
            if ($sat->shape === $shape) {
                return $sat->id;
            }
        }
        throw new \LogicException('no satellite');
    }

    private function toHand(int ...$cardNos): void
    {
        foreach ($cardNos as $no) {
            $this->db->execute("UPDATE `project_card` SET `card_location` = 'hand', `card_location_arg` = 101, `card_order` = 900 + $no WHERE `card_id` = $no");
        }
    }

    private function deployTo(int $satId, int ...$cardNos): void
    {
        foreach ($cardNos as $i => $no) {
            $this->db->execute("UPDATE `project_card` SET `card_location` = 'satellite', `card_location_arg` = $satId, `card_order` = " . ($i + 1) . " WHERE `card_id` = $no");
        }
    }

    /** 稼働中にして消費量を書く */
    private function activate(int $satId, int $cell, int $fuelUsed): void
    {
        $satellites = new SatelliteRepository($this->db);
        $satellites->launch($satId, $cell, Direction::NE);
        $satellites->addFuelUsed($satId, $fuelUsed, $this->capacity($satId));
        self::assertSame($fuelUsed, $this->fuelUsed($satId));
    }

    private function capacity(int $satId): int
    {
        return $this->machine->ctx->services->fuelCapacity($satId);
    }

    private function fuelUsed(int $satId): int
    {
        return (new SatelliteRepository($this->db))->get($satId)->fuelUsed;
    }

    /**
     * II で 1 枚配備して窓 DE の問いに答え、バリアまで進める。
     *
     * @param array<string, mixed> $fields 窓の問いへの答え
     * @return list<Notice> 流れた通知の全部
     */
    private function deployAndUse(int $card, int $satId, array $fields): array
    {
        $deploy = static fn(int $p): array => $p === 101 ? ['op' => 'deploy', 'card' => $card, 'sat' => $satId] : ['op' => 'pass'];
        $waiting = $this->walker->play($this->walker->run(StateId::DEPLOY_DRIVER), [StateId::DEPLOY_MAIN_CHOOSE => $deploy], [StateId::EFFECT_WINDOW_RESOLVE]);
        self::assertSame(StateId::EFFECT_WINDOW_RESOLVE, $waiting);
        $windows = $this->machine->windows();
        $entry = (int) $windows->resolveArgs()['_private'][101]['questions'][0]['entryId'];
        $notices = $windows->use(101, $entry, $fields, []);
        self::assertSame([], $windows->playersNeedingInput());

        return [...$this->walker->notices, ...$notices, ...$windows->barrier()->notices];
    }

    /**
     * @param list<Notice> $notices
     * @return list<Notice>
     */
    private static function named(array $notices, string $name): array
    {
        return array_values(array_filter($notices, static fn(Notice $n): bool => $n->name === $name));
    }

    /**
     * 全員に流れる N29 の衛星の状態。
     *
     * @param list<Notice> $notices
     * @return array<int, array{int, int}> 衛星 ID => [fuel_used, fuel_capacity]
     */
    private static function changedFuel(array $notices): array
    {
        $result = [];
        foreach (self::named($notices, 'satelliteChanged') as $notice) {
            if ($notice->to !== null) {
                continue;
            }
            foreach ($notice->args['sats'] as $sat) {
                $result[$sat['sat_id']] = [$sat['fuel_used'], $sat['fuel_capacity'] ?? null];
            }
        }

        return $result;
    }

    /**
     * 全員に流れる N29 のログの文（保留から戻した後）。
     *
     * @param list<Notice> $notices
     * @return array<int, string> 衛星 ID => 文
     */
    private static function changedMessages(array $notices): array
    {
        $result = [];
        foreach (self::named($notices, 'satelliteChanged') as $notice) {
            if ($notice->to === null) {
                $result[$notice->args['sat_id']] = $notice->message;
            }
        }
        ksort($result);

        return $result;
    }

    private const REARRANGES = '${player_name} rearranges ${sat_name}';

    /**
     * 窓の中の問いに 1 つ答えてバリアまで進める。
     *
     * @param array<string, mixed> $fields
     * @return list<Notice>
     */
    private function useInWindow(string $cardKey, array $fields): array
    {
        $windows = $this->machine->windows();
        $questions = $windows->resolveArgs()['_private'][101]['questions'];
        $question = array_values(array_filter($questions, static fn(array $q): bool => $q['cardKey'] === $cardKey))[0];
        $notices = $windows->use(101, (int) $question['entryId'], $fields, []);
        self::assertSame([], $windows->playersNeedingInput());

        return [...$notices, ...$windows->barrier()->notices];
    }

    /** P004 の移動と燃料の消費は付け替えではないので、画面の値は届くがログの文は空 */
    public function testEffectMoveDoesNotLogRearrange(): void
    {
        $this->startEffects();
        $this->globals->setFlowPhase(FlowPhase::Budget);
        $this->globals->setBonusHolders([1 => [102]]);
        $host = $this->satId(SatelliteShape::Hammer);
        $this->deployTo($host, 4);
        $this->activate($host, 26, 0);

        $waiting = $this->walker->run(StateId::BUDGET_DRIVER);
        self::assertSame(StateId::EFFECT_WINDOW_RESOLVE, $waiting);
        $notices = $this->useInWindow('course_corrector', ['satellite' => $host]);

        self::assertSame([$host => ''], self::changedMessages($notices));
        self::assertSame([14, 1], [(new SatelliteRepository($this->db))->get($host)->cell, $this->fuelUsed($host)], '前提: 窓 B3 の移動で 1 区域進んで 1 使う');
        self::assertSame([1, $this->capacity($host)], self::changedFuel($notices)[$host]);
        self::assertCount(1, array_filter(self::named($notices, 'fuelChanged'), static fn(Notice $n): bool => $n->to === null && $n->message !== ''));
    }

    /** P044 の効果による転回もログの文は空（転回のログは N17 が出す） */
    public function testEffectTurnDoesNotLogRearrange(): void
    {
        $this->startEffects();
        $this->globals->setFlowPhase(FlowPhase::LaunchTurn);
        $this->globals->setBonusHolders([3 => [102]]);
        $host = $this->satId(SatelliteShape::Hammer);
        $other = $this->satId(SatelliteShape::Retro);
        $this->deployTo($host, 44);
        $this->activate($host, 26, 0);
        $this->activate($other, 14, 0);

        $turn = static fn(int $p): array => $p === 101 ? ['op' => 'turn', 'sat' => $other, 'dir' => Direction::SW->value] : ['op' => 'pass'];
        $waiting = $this->walker->play($this->walker->run(StateId::LAUNCH_DRIVER), [StateId::LAUNCH_MAIN_CHOOSE => $turn], [StateId::EFFECT_WINDOW_RESOLVE]);
        self::assertSame(StateId::EFFECT_WINDOW_RESOLVE, $waiting);
        $notices = $this->useInWindow('formation_sync_unit', ['direction' => Direction::SW->value]);

        self::assertSame([$host => ''], self::changedMessages($notices));
        self::assertNotSame([], array_filter(self::named($notices, 'satelliteTurned'), static fn(Notice $n): bool => $n->to === null && $n->message !== ''));
    }

    /** 本当の消費・回復（P038 の燃料交換の `spendFuel` / `recoverFuel`）では、今までどおり N19 が出る */
    public function testRealSpendAndRecoverStillLogFuel(): void
    {
        $this->startEffects();
        $this->globals->setFlowPhase(FlowPhase::LaunchTurn);
        $this->globals->setBonusHolders([3 => [102]]);
        $launched = $this->satId(SatelliteShape::Hammer);
        $other = $this->satId(SatelliteShape::Retro);
        $this->deployTo($other, 48);
        $this->activate($other, 26, 3);
        $this->deployTo($launched, 38);
        (new PlayerValues($this->db))->setPadCell(101, 14);

        $launch = static fn(int $p): array => $p === 101 ? ['op' => 'launch', 'sat' => $launched, 'dir' => Direction::NE->value] : ['op' => 'pass'];
        $waiting = $this->walker->play($this->walker->run(StateId::LAUNCH_DRIVER), [StateId::LAUNCH_MAIN_CHOOSE => $launch], [StateId::EFFECT_WINDOW_RESOLVE]);
        self::assertSame(StateId::EFFECT_WINDOW_RESOLVE, $waiting);
        $windows = $this->machine->windows();
        $questions = $windows->resolveArgs()['_private'][101]['questions'];
        $question = array_values(array_filter($questions, static fn(array $q): bool => $q['cardKey'] === 'fuel_transfer_pipe'))[0];
        $notices = $windows->use(101, (int) $question['entryId'], ['amount' => 2, 'satellite' => $other], []);

        // use() が返すのは本人への先送り（全員にはバリアで流れる）
        $logged = [];
        foreach (self::named($notices, 'fuelChanged') as $notice) {
            $logged[] = [$notice->to, $notice->args['sat_id'], $notice->args['delta']];
        }
        self::assertSame([[101, $launched, 2], [101, $other, -2]], $logged);
        self::assertSame([2, 1], [$this->fuelUsed($launched), $this->fuelUsed($other)]);
    }

    /** P024: 移った先の燃料庫より消費量が大きい入れ替え。c は移った先の C で止まるが、燃料を使った・戻したログは出ない */
    public function testSwapClampsFuelWithoutFuelLog(): void
    {
        $this->startEffects();
        $host = $this->satId(SatelliteShape::Hammer);
        $source = $this->satId(SatelliteShape::Retro);
        $this->deployTo($source, 48, 49, 50);
        $sourceCapacity = $this->capacity($source);
        $this->activate($source, 14, $sourceCapacity - 1);
        $this->toHand(24);

        $notices = $this->deployAndUse(24, $host, ['satellite' => $source]);

        $hostCapacity = $this->capacity($host);
        self::assertGreaterThan($hostCapacity, $sourceCapacity - 1, '前提: 消費量が移った先の燃料庫より大きい');
        self::assertSame([$hostCapacity, 0], [$this->fuelUsed($host), $this->fuelUsed($source)]);
        self::assertSame([], self::named($notices, 'fuelChanged'));
        $changed = self::changedFuel($notices);
        self::assertSame([$hostCapacity, $hostCapacity], $changed[$host]);
        self::assertSame([0, $sourceCapacity], $changed[$source]);
        self::assertSame([$host => self::REARRANGES, $source => self::REARRANGES], self::changedMessages($notices));
    }

    /** P011 の追加の配備で、燃料切れの稼働中の衛星の燃料庫が増える。燃料切れのままで、燃料を使ったログは出ない */
    public function testEffectDeployToOutOfFuelSatelliteHasNoFuelLog(): void
    {
        $this->startEffects();
        $host = $this->satId(SatelliteShape::Hammer);
        $empty = $this->satId(SatelliteShape::Retro);
        $this->activate($host, 26, 0);
        $this->deployTo($host, 11);
        $before = $this->capacity($empty);
        $this->activate($empty, 14, $before);
        $this->toHand(48, 49);

        $notices = $this->deployAndUse(48, $host, ['pairs' => [[49, $empty]]]);

        $after = $this->capacity($empty);
        self::assertGreaterThan($before, $after, '前提: 配備で燃料庫が増える');
        self::assertSame($after, $this->fuelUsed($empty), '燃料切れのまま');
        self::assertSame([], self::named($notices, 'fuelChanged'));
        self::assertSame([$after, $after], self::changedFuel($notices)[$empty]);
        // 効果による配備は付け替えではない。ログは N15 の配備だけ
        self::assertSame([$empty => ''], self::changedMessages($notices));
        $deployed = array_filter(self::named($notices, 'cardDeployed'), static fn(Notice $n): bool => $n->to === null && $n->args['sat_id'] === $empty);
        self::assertCount(1, $deployed);
        self::assertNotSame('', array_values($deployed)[0]->message);
    }

    /** P022: 非稼働の衛星どうしの付け替えでは、両方の燃料庫の数が N29 で届く（画面の「n/n」が古いまま残らない） */
    public function testRearrangeSendsFuelCapacityOfStandbySatellites(): void
    {
        $this->startEffects();
        $from = $this->satId(SatelliteShape::Hammer);
        $into = $this->satId(SatelliteShape::Retro);
        $this->deployTo($from, 48);
        $this->toHand(22);
        $intoBefore = $this->capacity($into);

        $notices = $this->deployAndUse(22, $from, ['assignment' => [22 => $from, 48 => $into]]);

        self::assertGreaterThan($intoBefore, $this->capacity($into), '前提: 付け替えで燃料庫が増える');
        self::assertSame([], self::named($notices, 'fuelChanged'));
        $changed = self::changedFuel($notices);
        self::assertSame([0, $this->capacity($from)], $changed[$from]);
        self::assertSame([0, $this->capacity($into)], $changed[$into]);
        // 待機中の 5 機すべての値が届き、ログの文はカードが変わった 2 機にだけ出る
        $messages = self::changedMessages($notices);
        self::assertCount(5, $messages);
        self::assertSame(
            [$from => self::REARRANGES, $into => self::REARRANGES],
            array_filter($messages, static fn(string $m): bool => $m !== ''),
        );
    }
}
