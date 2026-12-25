<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

declare(strict_types=1);

namespace Bga\Games\projectedgeworth\Setup;

use Bga\Games\projectedgeworth\Data\Database;
use Bga\Games\projectedgeworth\Data\GlobalValues;
use Bga\Games\projectedgeworth\Data\Sql;

/**
 * 進行中の卓の DB のカード番号を入れ替える（P048 ↔ P049、P056 ↔ P057。002 追補 2026-12-25「進行中の卓への影響」。
 * 番号を持つ列とキーの表もそこ）。番号を持つ所だけを変え、ほかの数は変えない。BGA に依存しない。
 *
 * 呼ぶのは `Game::upgradeTableDb()`。2 回入れ替えると元に戻るので、版の番号の境目に加えて、入れ替え済みの印
 * （グローバル値 `cards_renumbered`）も見る。新しい版で立てた卓は、セットアップがこの印を付ける。
 *
 * 書き込みの SQL は表の名前に `DBPREFIX_` を付けて `$write` に渡す（取り消し用・リプレイ用の控えの表にも当てるため）。
 * JSON の列は本体の表から読んで書き直し、控えの表は中身が本体と同じ行だけを書き換える。
 */
final class CardRenumberUpgrade
{
    /**
     * 入れ替える前の定義で配備した最後の公開版（261225-0953）。この番号以下の版で立てた卓が対象。
     * 配備の直前に公開版の番号を確かめて合わせる（docs/development/cicd.md）。
     */
    public const LAST_OLD_VERSION = 2612250953;

    private const MAP = [48 => 49, 49 => 48, 56 => 57, 57 => 56];

    /** `project_card.card_id` は主キーなので、入れ替えの途中で使う空き番号（カードは 1〜99） */
    private const SPARE = 1000;

    /**
     * @param \Closure(string): void $write `DBPREFIX_` を含む SQL を実行する
     */
    public function __construct(
        private readonly Database $db,
        private readonly GlobalValues $globals,
        private readonly \Closure $write,
    ) {
    }

    public function run(int $fromVersion): void
    {
        if ($fromVersion > self::LAST_OLD_VERSION || $this->globals->cardsRenumbered()) {
            return;
        }
        // 読み出して組み立てるのを先に済ませる（途中で失敗しても、書き込みが半端に残らないように）
        $statements = [...$this->numberColumns(), ...$this->jsonColumns()];
        $context = self::rewrite($this->globals->flowContext(), self::flowContext(...));
        $snapshot = $this->globals->windowSnapshot();
        $snapshot = $snapshot === null ? null : self::rewrite($snapshot, self::publicData(...));

        foreach ($statements as $sql) {
            ($this->write)($sql);
        }
        if ($context !== null) {
            $this->globals->setFlowContext($context);
        }
        if ($snapshot !== null) {
            $this->globals->setWindowSnapshot($snapshot);
        }
        $this->globals->setCardsRenumbered();
    }

    /**
     * 番号そのものを持つ列。
     *
     * @return list<string>
     */
    private function numberColumns(): array
    {
        $statements = [];
        foreach ([[48, 49], [56, 57]] as [$a, $b]) {
            foreach ([[$a, self::SPARE], [$b, $a], [self::SPARE, $b]] as [$from, $to]) {
                $statements[] = "UPDATE `DBPREFIX_project_card` SET `card_id` = $to WHERE `card_id` = $from";
            }
        }
        $numbers = implode(',', array_keys(self::MAP));
        $case = '';
        $keyCase = '';
        foreach (self::MAP as $from => $to) {
            $case .= " WHEN $from THEN $to";
            $keyCase .= " WHEN 'P:$from' THEN 'P:$to'";
        }
        $keys = implode(',', array_map(static fn(int $n): string => "'P:$n'", array_keys(self::MAP)));
        $statements[] = "UPDATE `DBPREFIX_deploy_stage` SET `ds_card` = CASE `ds_card`$case END WHERE `ds_card` IN ($numbers)";
        // `pool_kind` が S の行の `pool_src` は衛星の ID
        $statements[] = "UPDATE `DBPREFIX_pool` SET `pool_src` = CASE `pool_src`$case END "
            . "WHERE `pool_kind` = 'P' AND `pool_src` IN ($numbers)";
        $statements[] = "UPDATE `DBPREFIX_staged_link` SET `stage_source` = CASE `stage_source`$keyCase END "
            . "WHERE `stage_source` IN ($keys)";

        return $statements;
    }

    /**
     * JSON の中に番号を持つ列。
     *
     * @return list<string>
     */
    private function jsonColumns(): array
    {
        $columns = [
            ['pool', ['pool_id'], 'pool_context', self::event(...)],
            ['pool', ['pool_id'], 'pool_state', self::poolState(...)],
            ['choice', ['choice_player', 'choice_state'], 'choice_data', self::choice(...)],
            ['held_notif', ['held_id'], 'held_args', self::noticeArgs(...)],
            ['deploy_stage', ['ds_player'], 'ds_sold', self::numbers(...)],
            ['deploy_stage', ['ds_player'], 'ds_snapshot', self::stageSnapshot(...)],
            ['deploy_stage', ['ds_player'], 'ds_public_before', self::publicData(...)],
            ['deploy_stage', ['ds_player'], 'ds_resolved', self::events(...)],
        ];
        $statements = [];
        foreach ($columns as [$table, $keys, $column, $transform]) {
            $select = implode(', ', array_map(static fn(string $c): string => "`$c`", [...$keys, $column]));
            foreach ($this->db->rows("SELECT $select FROM `$table` WHERE `$column` IS NOT NULL") as $row) {
                $old = (string) $row[$column];
                $before = json_decode($old, false, 512, JSON_THROW_ON_ERROR);
                $encoded = self::encode($before);
                // 変換は値を直接書き換えるので、比べる元の文字列を先に作っておく
                $after = self::encode($transform($before));
                if ($after === $encoded) {
                    continue;
                }
                $where = implode(' AND ', array_map(static fn(string $c): string => "`$c` = " . (int) $row[$c], $keys));
                $statements[] = "UPDATE `DBPREFIX_$table` SET `$column` = " . Sql::str($this->db, $after)
                    . " WHERE $where AND `$column` = " . Sql::str($this->db, $old);
            }
        }

        return $statements;
    }

    private static function encode(mixed $value): string
    {
        return json_encode($value, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    }

    /**
     * グローバル値（配列）を変換する。変わらなければ null。`{}` と `[]` の区別を保つため、いったん JSON を通す。
     *
     * @param array<mixed> $value
     * @param \Closure(mixed): mixed $transform
     * @return array<mixed>|null
     */
    private static function rewrite(array $value, \Closure $transform): ?array
    {
        $encoded = self::encode($value);
        $after = self::encode($transform(json_decode($encoded, false, 512, JSON_THROW_ON_ERROR)));

        return $after === $encoded ? null : (array) json_decode($after, true, 512, JSON_THROW_ON_ERROR);
    }

    // ---- 形ごとの変換（番号を持つキーだけを触る） ----

    /** 番号 1 つ（数か、DB の行から来た数字の文字列。型は保つ）。対象でなければそのまま */
    private static function number(mixed $value): mixed
    {
        if (is_int($value)) {
            return self::MAP[$value] ?? $value;
        }
        if (is_string($value) && isset(self::MAP[$value])) {
            return (string) self::MAP[$value];
        }

        return $value;
    }

    /** 宿主の鍵 `P:n`（`S:n` は衛星の ID なので変えない） */
    private static function hostKey(mixed $value): mixed
    {
        if (is_string($value) && preg_match('/^P:(\d+)$/', $value, $m) === 1) {
            return 'P:' . self::number((int) $m[1]);
        }

        return $value;
    }

    /**
     * 番号の並び。PHP の配列の添字が飛んでいると JSON ではオブジェクトになるので、両方を受ける。
     */
    private static function numbers(mixed $value): mixed
    {
        return self::each($value, self::number(...));
    }

    /**
     * @param \Closure(mixed): mixed $transform
     */
    private static function each(mixed $value, \Closure $transform): mixed
    {
        if (is_array($value)) {
            return array_map($transform, $value);
        }
        if ($value instanceof \stdClass) {
            foreach (get_object_vars($value) as $key => $item) {
                $value->{$key} = $transform($item);
            }
        }

        return $value;
    }

    /**
     * オブジェクトの、あるキーの値だけを変換する（無ければ何もしない）。
     *
     * @param \Closure(mixed): mixed $transform
     */
    private static function at(mixed $value, string $key, \Closure $transform): mixed
    {
        if ($value instanceof \stdClass && property_exists($value, $key)) {
            $value->{$key} = $transform($value->{$key});
        }

        return $value;
    }

    /** `GameEvent::toArray()` */
    private static function event(mixed $event): mixed
    {
        self::at($event, 'card', self::number(...));

        return self::at($event, 'data', static fn(mixed $data): mixed => self::at(
            $data,
            'resolved',
            static fn(mixed $keys): mixed => self::each($keys, self::hostKey(...)),
        ));
    }

    private static function events(mixed $events): mixed
    {
        return self::each($events, self::event(...));
    }

    /** `flow_ctx`。`evIds`（通知の通し番号）と `declared`（プレイヤー ID）は番号ではない */
    private static function flowContext(mixed $context): mixed
    {
        return self::at($context, 'events', self::events(...));
    }

    private static function poolState(mixed $state): mixed
    {
        return self::at($state, 'memo', static fn(mixed $memo): mixed => self::at($memo, 'drawn', self::numbers(...)));
    }

    /** `choice_data`（`ChoiceData` と各ステップの選択） */
    private static function choice(mixed $data): mixed
    {
        self::at($data, 'card', self::number(...));
        foreach (['sell', 'keep', 'handDiscard', 'discard'] as $key) {
            self::at($data, $key, self::numbers(...));
        }
        self::at($data, 'useMods', static fn(mixed $keys): mixed => self::each($keys, self::hostKey(...)));
        // 宿主の鍵 => 値。値はカード番号（P070 の捨て札）か払う額（4 / 7 / 10。入れ替える番号と重ならない）
        self::at($data, 'optionUses', static function (mixed $uses): mixed {
            if (!$uses instanceof \stdClass) {
                return $uses;
            }
            $result = new \stdClass();
            foreach (get_object_vars($uses) as $key => $value) {
                $result->{self::hostKey((string) $key)} = self::number($value);
            }

            return $result;
        });

        return self::at($data, 'extra', self::choice(...));
    }

    /** 保留した通知の args */
    private static function noticeArgs(mixed $args): mixed
    {
        self::at($args, 'card', self::number(...));
        self::at($args, 'cards', self::numbers(...));

        return self::at($args, 'sats', static fn(mixed $sats): mixed => self::each(
            $sats,
            static fn(mixed $sat): mixed => self::at($sat, 'cards', self::numbers(...)),
        ));
    }

    /** `DeployStageSnapshot`（`cards[].card_memo` に書く処理は無い） */
    private static function stageSnapshot(mixed $snapshot): mixed
    {
        return self::at($snapshot, 'cards', static fn(mixed $rows): mixed => self::each(
            $rows,
            static fn(mixed $row): mixed => self::at($row, 'card_id', self::number(...)),
        ));
    }

    /**
     * `PublicView::snapshotData()`（`window_snapshot` と `ds_public_before`）。`satellites[].card` は衛星カードの ID。
     */
    private static function publicData(mixed $data): mixed
    {
        self::at($data, 'discard', self::numbers(...));

        return self::at($data, 'playerData', static fn(mixed $players): mixed => self::each(
            $players,
            static fn(mixed $player): mixed => self::at($player, 'satellites', static fn(mixed $sats): mixed => self::each(
                $sats,
                static fn(mixed $sat): mixed => self::at($sat, 'cards', static fn(mixed $cards): mixed => self::each(
                    $cards,
                    static fn(mixed $card): mixed => self::at($card, 'id', self::number(...)),
                )),
            )),
        ));
    }
}
