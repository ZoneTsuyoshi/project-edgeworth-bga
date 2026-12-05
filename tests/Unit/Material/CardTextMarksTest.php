<?php

declare(strict_types=1);

namespace ProjectEdgeworthTests\Unit\Material;

use Bga\Games\projectedgeworth\Material\ActionCards;
use Bga\Games\projectedgeworth\Material\CardTextMarks;
use Bga\Games\projectedgeworth\Material\ProjectCards;
use Bga\Games\projectedgeworth\Material\RewardCards;
use PHPUnit\Framework\TestCase;

/** 通知の i18n に入れるカード名が、翻訳の辞書に載る（CardTextMarks に clienttranslate で並ぶ）ことの検査 */
final class CardTextMarksTest extends TestCase
{
    public function testEveryNotifiedCardNameIsRegistered(): void
    {
        $marks = CardTextMarks::all();
        self::assertSame(array_values(array_unique($marks)), $marks, '同じ文は 1 回だけ並べる');
        foreach (ProjectCards::all() as $card) {
            self::assertContains($card->nameEn, $marks, $card->id);
        }
        foreach (ActionCards::all() as $card) {
            self::assertContains($card->nameEn, $marks, $card->id);
        }
        foreach (RewardCards::all() as $card) {
            self::assertContains($card->nameEn, $marks, $card->id);
        }
    }
}
