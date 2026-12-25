<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

declare(strict_types=1);

namespace Bga\Games\projectedgeworth\Flow;

use Bga\Games\projectedgeworth\Material\ProjectCards;
use Bga\Games\projectedgeworth\Material\SatelliteCards;

/** 燃料の表現（001 §4-4）。c は消費量、C は燃料庫の数。 */
final class FuelMath
{
    private function __construct()
    {
    }

    /**
     * 燃料庫の数 C = 衛星カード + 配備されているプロジェクトカード
     *
     * @param list<string> $deployedCardIds
     */
    public static function capacity(string $satelliteCardId, array $deployedCardIds): int
    {
        $sum = SatelliteCards::get($satelliteCardId)->fuelSlots;
        foreach ($deployedCardIds as $id) {
            $sum += ProjectCards::get($id)->fuelSlots;
        }
        return $sum;
    }

    /**
     * 燃料切れ（c >= C）。c = C − 1 が 1 番上の燃料庫で、燃料庫の数だけ消費すると外に出る（FAQ 行 97）。
     */
    public static function isOutOfFuel(int $used, int $capacity): bool
    {
        return $used >= $capacity;
    }

    /**
     * 燃料の増減（delta > 0 で消費、< 0 で回復）。0 〜 C に丸める。
     * 庫外（c >= C）の衛星は増減しない（燃料庫に戻らず、それ以上進まない）。受け取った `$used` をそのまま返すのは、
     * 以前の実装で c = C + 1 を保存したゲームで、C に丸めた差が「1 回復」のログと統計にならないようにするため。
     */
    public static function change(int $used, int $delta, int $capacity): int
    {
        if (self::isOutOfFuel($used, $capacity)) {
            return $used;
        }
        return max(0, min($capacity, $used + $delta));
    }

    /**
     * 燃料庫の数が変わったとき（配備・除去・付け替え）の消費量。庫外だった衛星は庫外のまま（U-6）。
     * 庫外は c = C で保存するため、C が増えると c < C になって庫内に戻ってしまう。それを防ぐ。
     */
    public static function afterCapacityChange(int $used, int $oldCapacity, int $newCapacity): int
    {
        if (self::isOutOfFuel($used, $oldCapacity)) {
            return $newCapacity;
        }
        return min($used, $newCapacity);
    }
}
