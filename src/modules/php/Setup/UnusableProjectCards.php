<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

declare(strict_types=1);

namespace Bga\Games\projectedgeworth\Setup;

use Bga\Games\projectedgeworth\Board\BoardLayout;
use Bga\Games\projectedgeworth\Material\CardEffects;
use Bga\Games\projectedgeworth\Material\ConditionId;
use Bga\Games\projectedgeworth\Material\EffectSpec;
use Bga\Games\projectedgeworth\Material\ProjectCards;
use Bga\Games\projectedgeworth\Material\Region;

/**
 * 効果に地域の条件があり、その地域が 1 つも盤面にないプロジェクトカード（そのゲームでは絶対に働かない）。
 * 盤面を縮小したときに、配る前に抜く（FAQ 行 114。作者回答 2026-12-25）。地域は効果の定義の条件から求める。
 * プロジェクトカードの効果の定義は 1 枚につき 1 つで、条件はすべて満たす必要があるので、地域の条件が 1 つでも満たせなければ抜く。
 */
final class UnusableProjectCards
{
    /** `regions` を持ちうる条件（K04・K06・K08） */
    private const REGION_CONDITIONS = [ConditionId::LinkAreaRegion, ConditionId::BelowRegion, ConditionId::RegionChanged];

    private function __construct()
    {
    }

    /**
     * @return list<int> 抜くカードの番号（昇順）
     */
    public static function forLayout(BoardLayout $layout): array
    {
        $regions = [];
        foreach ($layout->placements() as $row) {
            foreach ($row as $placement) {
                $regions[] = Region::from($placement['boardId']);
            }
        }

        return self::forRegions($regions);
    }

    /**
     * @param list<Region> $boardRegions 盤面にある地域
     * @return list<int> 抜くカードの番号（昇順）
     */
    public static function forRegions(array $boardRegions): array
    {
        $onBoard = array_map(static fn(Region $r): string => $r->value, $boardRegions);
        $unusable = [];
        foreach (array_keys(ProjectCards::all()) as $cardId) {
            $spec = CardEffects::forProject($cardId);
            if ($spec !== null && self::neverWorks($spec, $onBoard)) {
                $unusable[] = (int) substr($cardId, 1);
            }
        }
        sort($unusable);

        return $unusable;
    }

    /**
     * @param list<string> $onBoard
     */
    private static function neverWorks(EffectSpec $spec, array $onBoard): bool
    {
        foreach ($spec->conditions as $condition) {
            // `regions` がない条件（地域を指定しない「地域間を移動したとき」）はどの盤面でも働く
            if (
                in_array($condition->id, self::REGION_CONDITIONS, true)
                && isset($condition->params['regions'])
                && array_intersect($condition->params['regions'], $onBoard) === []
            ) {
                return true;
            }
        }

        return false;
    }
}
