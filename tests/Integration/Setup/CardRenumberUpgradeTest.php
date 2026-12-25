<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

declare(strict_types=1);

namespace ProjectEdgeworthTests\Integration\Setup;

use Bga\Games\projectedgeworth\Data\CardLocation;
use Bga\Games\projectedgeworth\Data\DeployStage;
use Bga\Games\projectedgeworth\Data\DeployStageRepository;
use Bga\Games\projectedgeworth\Data\DeployStageSnapshot;
use Bga\Games\projectedgeworth\Data\GlobalValues;
use Bga\Games\projectedgeworth\Data\HeldNotificationRepository;
use Bga\Games\projectedgeworth\Data\PoolRepository;
use Bga\Games\projectedgeworth\Effects\Context\GameEvent;
use Bga\Games\projectedgeworth\Flow\Machine\ChoiceData;
use Bga\Games\projectedgeworth\Material\Hook;
use Bga\Games\projectedgeworth\Setup\CardRenumberUpgrade;
use ProjectEdgeworthTests\Support\ArrayGlobals;

/**
 * 進行中の卓の番号の入れ替え（002 追補 2026-12-25）。同じ中身の卓を「番号 n で作って入れ替えた」ものと
 * 「初めから入れ替えた番号で作った」ものが一致することを確かめる。番号でない数（48・49・56・57 を含む）はそのまま書くので、
 * 触ってしまうと一致しなくなる。定義（Material/）には依存しない。
 */
final class CardRenumberUpgradeTest extends SetupTestCase
{
    private const OLD = CardRenumberUpgrade::LAST_OLD_VERSION;

    /** @var list<string> */
    private array $written = [];

    /** 入れ替えの前の版で立てた卓（印が無い）を、番号を $n で変えながら作る */
    private function seedOldTable(bool $swapped): void
    {
        $n = static fn(int $c): int => $swapped ? ([48 => 49, 49 => 48, 56 => 57, 57 => 56][$c] ?? $c) : $c;
        $k = static fn(int $c): string => 'P:' . $n($c);

        $this->runSetup(2);
        $this->globals = new GlobalValues(new ArrayGlobals());

        // 手札・山札・捨て札・配備済み・引いた直後。起動済みの印つき。47・55 は対象外
        foreach (
            [
                [48, 'hand', 101, 3, 0], [56, 'deck', 0, 500, 0], [49, 'discard', 0, 7, 0], [57, 'satellite', 1, 1, 1],
                [47, 'satellite', 1, 2, 1], [55, 'hand', 102, 4, 0],
            ] as [$card, $location, $arg, $order, $activation]
        ) {
            $this->db->execute(
                "UPDATE `project_card` SET `card_location` = '$location', `card_location_arg` = $arg, "
                . "`card_order` = $order, `card_activation` = $activation WHERE `card_id` = {$n($card)}",
            );
        }
        // 番号と同じ数の、番号でない値
        $this->db->execute('UPDATE `player` SET `maya` = 48, `budget` = 49 WHERE `player_id` = 101');

        // 解決の途中（pool）。S の行の pool_src は衛星の ID
        $event = (new GameEvent(Hook::Deployed, 101, 48, $n(48), null, 56, 0, ['resolved' => [$k(57), 'S:48']]))->toArray();
        $pool = new PoolRepository($this->db);
        $pool->add(101, 'DE', 'P', $n(49), 'solar_panel', 'DEPLOYED', $event, 0);
        $pool->add(101, 'DE', 'S', 48, 'phobos_hammer', 'DEPLOYED', ['card' => null, 'data' => [], 'sat' => 49], 1);
        $pool->setState(1, ['stage' => 2, 'memo' => ['drawn' => [$n(56), $n(57), 50]]]);
        $pool->setState(2, ['stage' => 1, 'memo' => []]);

        $this->db->execute(
            'INSERT INTO `staged_link` (`stage_player`, `stage_cell`, `stage_sat`, `stage_source`) VALUES '
            . "(101, 48, 49, '{$k(56)}'), (101, 49, 48, 'S:57')",
        );

        // 確定済みの選択
        $choices = [
            [101, 61, ChoiceData::deploy('deploy', $n(48), 48, [$n(49), 50], [$k(56), 'S:49'], [
                'op' => 'deploy', 'card' => $n(57), 'sat' => 57, 'sell' => [$n(56)], 'useMods' => [$k(48)],
            ])],
            [102, 91, ['keep' => [1 => $n(56), 3 => 50], 'handDiscard' => [$n(48)], 'optionUses' => [$k(49) => $n(57), 'P:72' => 7], 'sell' => [$n(49)]]],
            [101, 11, ['discard' => [$n(57), 58]]],
            [102, 21, ['actions' => [4, 5]]],
            [101, 81, ['op' => 'link', 'cell' => 48, 'sat' => 49]],
        ];
        foreach ($choices as [$player, $state, $data]) {
            $this->db->execute(
                'INSERT INTO `choice` (`choice_player`, `choice_state`, `choice_data`) VALUES '
                . "($player, $state, '" . json_encode($data) . "')",
            );
        }

        // 止めている通知
        $held = new HeldNotificationRepository($this->db);
        $held->push(101, 'cardDeployed', '', ['card' => $n(56), 'sat_id' => 48, 'level' => 1, 'cost' => 49, 'ev_id' => 57]);
        $held->push(101, 'cardsDiscarded', 'sell', ['cards' => [$n(48), 50], 'count' => 2, 'discard_count' => 48, 'ev_id' => 48]);
        $held->push(101, 'satelliteChanged', '', ['sat_id' => 49, 'sats' => [['sat_id' => 49, 'cell' => 56, 'fuel_used' => 48, 'cards' => [$n(57), $n(49)]]]]);
        $held->push(101, 'effectDropped', 'noTarget', ['card' => 'R001B', 'ev_id' => 49]);
        $held->push(101, 'actionCardsCollected', '', ['moves' => [101 => ['toHand' => [4], 'toSideways' => []]]]);

        // 配備の途中（控え）。DB の行は文字列で来るので、文字列の番号にする
        $snapshot = [
            'maya' => 48, 'budget' => 49,
            'sats' => [['sat_id' => '48', 'sat_cell' => '49', 'sat_dir' => null, 'sat_fuel_used' => '56', 'sat_grace' => '0', 'sat_activation' => '0', 'sat_memo' => null]],
            'cards' => [
                ['card_id' => (string) $n(48), 'card_location' => 'hand', 'card_location_arg' => '101', 'card_order' => '56', 'card_activation' => '0', 'card_memo' => null],
                ['card_id' => (string) $n(57), 'card_location' => 'hand', 'card_location_arg' => '101', 'card_order' => '57', 'card_activation' => '1', 'card_memo' => null],
            ],
        ];
        $public = [
            'deckCount' => 48,
            'discard' => [$n(49), 50],
            'playerData' => [101 => [
                'maya' => 56, 'handCount' => 57, 'actionCards' => [1 => 0],
                'satellites' => [['satId' => 48, 'card' => 'R001B', 'cell' => 49, 'fuelUsed' => 56, 'cards' => [['id' => $n(57), 'activation' => 1]]]],
                'links' => [['cell' => 48, 'slot' => 0, 'level' => 0]],
            ]],
            'publicFame' => [101 => ['total' => 48, 'detail' => ['III' => ['cells' => [48, 49, 56, 57]]]]],
        ];
        $resolved = [(new GameEvent(Hook::Deployed, 101, 57, $n(56), null, 48, 0, ['resolved' => [$k(56)]]))->toArray()];
        (new DeployStageRepository($this->db))->save(
            new DeployStage(101, $n(49), 49, 1, 56, [$n(57), 58], false, $snapshot, $public, $resolved),
        );

        $this->globals->setFlowContext([
            'events' => [$event, (new GameEvent(Hook::Linked, 102, 56, null, null, 57, 0, []))->toArray()],
            'evIds' => [48, 49, 56, 57],
            'declared' => ['launch' => [56]],
        ]);
        $this->globals->setWindowSnapshot($public);
        $this->written = [];
    }

    private function upgrade(int $fromVersion): void
    {
        (new CardRenumberUpgrade($this->db, $this->globals, function (string $sql): void {
            self::assertStringContainsString('`DBPREFIX_', $sql);
            $this->written[] = $sql;
            $this->db->execute(str_replace('DBPREFIX_', '', $sql));
        }))->run($fromVersion);
    }

    /**
     * @return array<string, mixed>
     */
    private function dump(): array
    {
        $tables = [
            'project_card' => 'card_id', 'satellite' => 'sat_id', 'pool' => 'pool_id', 'staged_link' => 'stage_id',
            'choice' => 'choice_player, choice_state', 'held_notif' => 'held_id', 'deploy_stage' => 'ds_player', 'player' => 'player_id',
        ];
        $dump = [];
        foreach ($tables as $table => $order) {
            $dump[$table] = $this->db->rows("SELECT * FROM `$table` ORDER BY $order");
        }
        $dump['flow_ctx'] = $this->globals->flowContext();
        $dump['window_snapshot'] = $this->globals->windowSnapshot();

        return $dump;
    }

    public function testOnlyTheFourCardNumbersAreSwapped(): void
    {
        $this->seedOldTable(true);
        $expected = $this->dump();
        $this->seedOldTable(false);
        self::assertNotSame($expected, $this->dump());

        $this->upgrade(self::OLD);

        self::assertSame($expected, $this->dump());
        self::assertTrue($this->globals->cardsRenumbered());
    }

    public function testSecondRunDoesNotSwapBack(): void
    {
        $this->seedOldTable(false);
        $this->upgrade(self::OLD);
        $once = $this->dump();
        $this->written = [];

        $this->upgrade(self::OLD);

        self::assertSame([], $this->written);
        self::assertSame($once, $this->dump());
    }

    public function testTableFromNewerVersionIsUntouched(): void
    {
        $this->seedOldTable(false);
        $before = $this->dump();

        $this->upgrade(self::OLD + 1);

        self::assertSame([], $this->written);
        self::assertSame($before, $this->dump());
    }

    public function testTableSetUpByNewCodeIsUntouchedEvenWithOldVersion(): void
    {
        $this->runSetup(2);
        $before = $this->dump();

        $this->upgrade(self::OLD);

        self::assertSame([], $this->written);
        self::assertSame($before, $this->dump());
    }

    public function testResetRestoresTheSameCardsAfterUpgrade(): void
    {
        $this->seedOldTable(false);
        $this->upgrade(self::OLD);
        $stage = (new DeployStageRepository($this->db))->find(101);
        self::assertNotNull($stage);

        DeployStageSnapshot::restore($this->db, 101, $stage->snapshot);

        // 控えの 48（起動なし、順 56）は 49 に、57（起動済み、順 57）は 56 になって手札に戻る
        $rows = $this->db->rows(
            'SELECT `card_id`, `card_order`, `card_activation` FROM `project_card` WHERE `card_id` IN (49, 56) ORDER BY `card_id`',
        );
        self::assertSame(
            [[49, 56, 0], [56, 57, 1]],
            array_map(static fn(array $r): array => array_map('intval', array_values($r)), $rows),
        );
    }

    /** 控えの表（取り消し用・リプレイ用）は、中身が本体と同じ行だけを書き換える */
    public function testCopyTableRowsThatDifferAreNotOverwritten(): void
    {
        $this->seedOldTable(false);
        $this->db->execute('DROP TABLE IF EXISTS `zz_choice`');
        $this->db->execute('CREATE TABLE `zz_choice` AS SELECT * FROM `choice`');
        $this->db->execute("UPDATE `zz_choice` SET `choice_data` = '{\"card\":48}' WHERE `choice_state` = 11");

        (new CardRenumberUpgrade($this->db, $this->globals, function (string $sql): void {
            $this->db->execute(str_replace('DBPREFIX_', '', $sql));
            if (str_contains($sql, '`DBPREFIX_choice`')) {
                $this->db->execute(str_replace('DBPREFIX_', 'zz_', $sql));
            }
        }))->run(self::OLD);

        $data = static fn(array $rows): array => array_column($rows, 'choice_data', 'choice_state');
        $main = $data($this->db->rows('SELECT * FROM `choice`'));
        $copy = $data($this->db->rows('SELECT * FROM `zz_choice`'));
        $this->db->execute('DROP TABLE `zz_choice`');
        self::assertSame('{"card":48}', $copy[11]);
        self::assertSame($main[61], $copy[61]);
    }

    public function testCardLocationsStayWithTheSameCard(): void
    {
        $this->seedOldTable(false);
        $this->upgrade(self::OLD);

        $where = [];
        foreach ([48, 49, 56, 57] as $card) {
            $at = $this->db->rows("SELECT `card_location`, `card_activation` FROM `project_card` WHERE `card_id` = $card");
            $where[$card] = [CardLocation::from((string) $at[0]['card_location']), (int) $at[0]['card_activation']];
        }
        self::assertSame(
            [
                48 => [CardLocation::Discard, 0],
                49 => [CardLocation::Hand, 0],
                56 => [CardLocation::Satellite, 1],
                57 => [CardLocation::Deck, 0],
            ],
            $where,
        );
    }
}
