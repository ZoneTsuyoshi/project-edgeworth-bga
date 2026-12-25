<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

declare(strict_types=1);

namespace Bga\Games\projectedgeworth\Setup;

/**
 * 計画フェイズで 1 人が選ぶアクションカードの枚数（ゲームオプション 106。仕様書 019 §2）。2 枚は 2 人の卓だけ。
 */
enum ActionPicks: int
{
    case One = 1;
    case Two = 2;
}
