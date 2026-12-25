<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

declare(strict_types=1);

namespace ProjectEdgeworthTests\Unit\Setup;

use Bga\Games\projectedgeworth\Material\CardTexts;
use Bga\Games\projectedgeworth\Material\Region;
use Bga\Games\projectedgeworth\Setup\UnusableProjectCards;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * 盤面に地域がなく、絶対に働かないプロジェクトカード（FAQ 行 114。作者回答 2026-12-25）。
 */
final class UnusableProjectCardsTest extends TestCase
{
    private const REGION_CARDS = [50, 51, 58, 59, 60, 61, 62, 63, 79, 80, 83, 84, 96, 97];

    /** @return array<string, array{string, list<int>}> 盤面の地域 => 抜くカード */
    public static function boards(): array
    {
        return [
            'Earth 2x2' => ['ABEF', []],
            'Earth 2x3' => ['ABCEFG', []],
            '2x4' => ['ABCDEFGH', []],
            'A-D だけの 2x2' => ['ABCD', [62, 63]],
            'E-H だけの 2x2' => ['EFGH', []],
            'CDGH の 2x2' => ['CDGH', [80]],
            '地域なし' => ['', self::REGION_CARDS],
        ];
    }

    /** @param list<int> $expected */
    #[DataProvider('boards')]
    public function testCardsWhoseRegionsAreAllOffTheBoard(string $regions, array $expected): void
    {
        $this->assertSame($expected, UnusableProjectCards::forRegions(self::regions($regions)));
    }

    /** 条件の地域が、効果文の [A] などと一致する */
    public function testRegionsOfEachCardMatchTheEffectText(): void
    {
        $textRegions = [];
        foreach (CardTexts::PROJECT as $cardId => $text) {
            foreach (['ja', 'en'] as $lang) {
                preg_match_all('/\[([A-H])\]/', $text[$lang], $m);
                if ($m[1] !== []) {
                    $textRegions[$lang][(int) substr($cardId, 1)] = array_values(array_unique($m[1]));
                }
            }
        }
        $this->assertSame($textRegions['en'], $textRegions['ja']);
        $this->assertSame(self::REGION_CARDS, array_keys($textRegions['en']));

        // 地域が 1 つでも盤面にあれば残り、書かれた地域がすべてなければ抜く
        foreach (Region::cases() as $only) {
            $removed = UnusableProjectCards::forRegions([$only]);
            foreach ($textRegions['en'] as $card => $regions) {
                $this->assertSame(!in_array($only->value, $regions, true), in_array($card, $removed, true), "P$card / {$only->value}");
            }
        }
    }

    /** @return list<Region> */
    private static function regions(string $letters): array
    {
        return $letters === '' ? [] : array_map(Region::from(...), str_split($letters));
    }
}
