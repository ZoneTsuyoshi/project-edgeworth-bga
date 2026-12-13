<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

declare(strict_types=1);

namespace Bga\Games\projectedgeworth\Effects;

/**
 * 番が来た効果が使えず、問いを出さずに捨てた理由（010 N40 `effectDropped` の `reason`。011 追補 I-27）。
 */
enum DropReason: string
{
    /** 対象・候補がない */
    case NoTarget = 'noTarget';

    /** 対象・候補はあるが、売却込みでも払えない（R09・R11） */
    case CannotPay = 'cannotPay';
}
