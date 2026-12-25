<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

declare(strict_types=1);

namespace ProjectEdgeworthTests\Unit\Flow;

use Bga\Games\projectedgeworth\Flow\FuelMath;
use PHPUnit\Framework\TestCase;

/** 001 §4-4 と FAQ 行 13〜15・18・19。 */
final class FuelMathTest extends TestCase
{
    public function testCapacityIsSatelliteCardPlusDeployedCards(): void
    {
        // R004B（CONCORDE）の燃料庫 2 + P004 の 2 + P007 の 4（FAQ 行 18 の考え方）
        self::assertSame(2, FuelMath::capacity('R004B', []));
        self::assertSame(8, FuelMath::capacity('R004B', ['P004', 'P007']));
    }

    public function testOutOfFuelWhenUsedReachesCapacity(): void
    {
        // FAQ 行 97: 燃料庫の数（初期燃料庫も含む）と同じだけ消費したら燃料切れ
        self::assertFalse(FuelMath::isOutOfFuel(7, 8), '7 消費で 1 番上の燃料庫');
        self::assertTrue(FuelMath::isOutOfFuel(8, 8));
        // FAQ 行 15: 燃料コマが上から 3 番目（燃料庫 8・消費 5）なら 2 消費では庫内、3 消費で庫外
        self::assertSame(7, FuelMath::change(5, 2, 8));
        self::assertSame(8, FuelMath::change(5, 3, 8));
        self::assertSame(8, FuelMath::change(5, 10, 8), '庫外に出たら c = C で止まる');
    }

    public function testOutOfFuelDoesNotChange(): void
    {
        // FAQ 行 14: 庫外では回復しても庫内に戻らない。消費でも増えない
        self::assertSame(6, FuelMath::change(6, -2, 6));
        self::assertSame(6, FuelMath::change(6, 3, 6));
    }

    public function testValueBeyondCapacityLeftByGamesInProgressIsReadAsOutOfFuel(): void
    {
        // 以前の実装で c = C + 1 を保存したゲーム。値は変えない（丸めると「1 回復」のログと統計になる）
        self::assertTrue(FuelMath::isOutOfFuel(9, 8));
        self::assertSame(9, FuelMath::change(9, 1, 8));
        self::assertSame(9, FuelMath::change(9, -2, 8));
    }

    public function testRecoveryStopsAtInitialFuelTank(): void
    {
        // FAQ 行 19: 初期燃料庫より下には動かない
        self::assertSame(0, FuelMath::change(1, -5, 8));
        self::assertSame(0, FuelMath::change(0, -1, 8));
    }

    public function testCapacityIncreaseKeepsOutOfFuel(): void
    {
        // FAQ 行 13・U-6: 庫外の衛星に配備して容量が増えても庫外のまま
        self::assertSame(10, FuelMath::afterCapacityChange(6, 6, 10));
        self::assertSame(10, FuelMath::afterCapacityChange(7, 6, 10), '以前の実装の c = C + 1');
        // 庫内（1 番上の燃料庫）なら消費量はそのまま
        self::assertSame(5, FuelMath::afterCapacityChange(5, 6, 10));
        // 容量が減る場合は C を超えない
        self::assertSame(4, FuelMath::afterCapacityChange(5, 8, 4));
    }
}
