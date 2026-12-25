<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

declare(strict_types=1);

namespace Bga\Games\projectedgeworth\Effects\Condition;

use Bga\Games\projectedgeworth\Material\EffectCondition;

/**
 * K10 `NO_ACTION_OVERLAP`: 公開されたアクション選択が、他のどのプレイヤーとも被らないこと（P003）。
 * `PLANNING_REVEAL` のイベントの `data['choices']`（プレイヤー ID => アクション番号 1〜5 の一覧）で判定する。全員の判定は同じ公開結果で行う。
 * 2 枚ずつ選ぶとき（仕様書 019）は、自分の 1 枚でも相手の 1 枚と同じなら成立しない。番号が整数のままの形（記録済みのイベント）も受ける。
 * 自分の選択が公開結果に無ければ成立しない。
 */
final class NoActionOverlapCondition implements ConditionHandler
{
    public function holds(EffectCondition $condition, ConditionContext $context): bool
    {
        $choices = $context->event->data['choices'] ?? [];
        $mine = $choices[$context->host->playerId] ?? null;
        if ($mine === null) {
            return false;
        }
        $mine = array_map('intval', (array) $mine);
        foreach ($choices as $playerId => $actions) {
            if ((int) $playerId !== $context->host->playerId && array_intersect($mine, array_map('intval', (array) $actions)) !== []) {
                return false;
            }
        }

        return true;
    }
}
