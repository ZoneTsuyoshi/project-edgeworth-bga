<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

declare(strict_types=1);

namespace ProjectEdgeworthTests\Unit\Effects;

use Bga\Games\projectedgeworth\Board\Direction;
use Bga\Games\projectedgeworth\Effects\Context\GameEvent;
use Bga\Games\projectedgeworth\Effects\LogEntry;
use Bga\Games\projectedgeworth\Effects\Question\Answer;
use Bga\Games\projectedgeworth\Effects\Question\Question;
use Bga\Games\projectedgeworth\Effects\Question\QuestionType;
use Bga\Games\projectedgeworth\Material\CardEffects;
use Bga\Games\projectedgeworth\Material\Hook;
use Bga\Games\projectedgeworth\Material\PartId;
use Bga\Games\projectedgeworth\Material\ProjectCards;
use Bga\Games\projectedgeworth\Material\ResourceSymbol;
use Bga\Games\projectedgeworth\Effects\Runtime\StepMods;
use PHPUnit\Framework\TestCase;
use ProjectEdgeworthTests\Support\Effects\E5Fixture;
use ProjectEdgeworthTests\Support\Effects\E6Fixture;

/**
 * 番が来て使えない効果を捨てたときのログ（010 N40 `effectDropped`）と `ORDER` の `paysMaya`、R09・R11 の問いの起動の修正（011 追補 I-27）。
 */
final class EffectDropLogTest extends TestCase
{
    private const P1 = 1;

    /** @param list<LogEntry> $logs @return list<array<string, mixed>> */
    private function dropped(array $logs): array
    {
        return array_values(array_map(
            static fn(LogEntry $l): array => $l->args,
            array_filter($logs, static fn(LogEntry $l): bool => $l->key === 'effectDropped'),
        ));
    }

    private function linked(int $sat): GameEvent
    {
        return new GameEvent(Hook::Linked, self::P1, $sat, cell: 26);
    }

    /** @param list<Question> $questions */
    private function ask(array $questions, string $cardKey): Question
    {
        foreach ($questions as $q) {
            if ($q->cardKey === $cardKey) {
                return $q;
            }
        }
        $this->fail("no question for $cardKey");
    }

    /** 12 マヤで P057・P056（どちらも特殊通信確立 10 マヤ）。順番を決めて先の効果を使うと、後の効果は払えなくなる */
    private function twoLinks(): array
    {
        $f = new E6Fixture(12);
        $sat = $f->active(26, Direction::NE, ['P057', 'P056'], 4);
        $engine = $f->engine();
        $engine->openWindow('KE', [$this->linked($sat)]);

        return [$f, $engine, $sat];
    }

    public function testOrderEntriesTellWhichEffectsPayMaya(): void
    {
        [, $engine] = $this->twoLinks();
        $order = $engine->questionsFor(self::P1)[0];

        $this->assertSame(QuestionType::Order, $order->type);
        $this->assertSame([true, true], array_column($order->entries, 'paysMaya'));
    }

    public function testAnEffectThatCannotBePaidAtItsTurnIsDroppedWithACannotPayLog(): void
    {
        [$f, $engine] = $this->twoLinks();
        $order = $engine->questionsFor(self::P1)[0];
        $engine->orderEffects(self::P1, $order->defaultOrder);
        $first = $engine->questionsFor(self::P1)[0];
        $engine->takeLogs();

        $engine->useEffect(self::P1, (int) $first->entryId, new Answer());
        $logs = $engine->takeLogs();

        $dropped = $this->dropped($logs);
        $this->assertCount(1, $dropped);
        $this->assertSame([self::P1, 'cannotPay'], [$dropped[0]['player_id'], $dropped[0]['reason']]);
        $this->assertNotSame($first->cardKey, $dropped[0]['card_key']);
        $this->assertContains($dropped[0]['host'], ['P:57', 'P:56']);
        $this->assertCount(1, $f->game->used, '捨てた効果は使用済みにならない');
        $this->assertSame([], $engine->questionsFor(self::P1));
    }

    public function testAnEffectWithNoTargetIsDroppedWithANoTargetLog(): void
    {
        $f = new E6Fixture(60);
        $sat = $f->active(26, Direction::NE, ['P047'], 4);
        $f->game->linkedCells[self::P1] = [26];      // 直下にすでに自分のキューブがある
        $engine = $f->engine();
        $engine->openWindow('TE', [new GameEvent(Hook::Turned, self::P1, $sat)]);

        $dropped = $this->dropped($engine->takeLogs());
        $this->assertCount(1, $dropped);
        $this->assertSame(['noTarget', 'P:47'], [$dropped[0]['reason'], $dropped[0]['host']]);
        $this->assertSame([], $f->game->used);
    }

    public function testAnEffectDroppedByTheRecheckLeavesNoLog(): void
    {
        [$f, $engine] = $this->twoLinks();
        $order = $engine->questionsFor(self::P1)[0];
        $engine->orderEffects(self::P1, $order->defaultOrder);
        $first = $engine->questionsFor(self::P1)[0];
        $other = $first->cardKey === 'forward_wide_area_transmitter' ? 'P:56' : 'P:57';
        $f->game->used[$other] = true;                // 番が来る前に使用済みになった（再確認で捨てる）
        $engine->takeLogs();

        $engine->useEffect(self::P1, (int) $first->entryId, new Answer());

        $this->assertSame([], $this->dropped($engine->takeLogs()));
    }

    public function testEveryEffectWithADeployOrLinkPartPaysMaya(): void
    {
        $checked = 0;
        foreach (CardEffects::all() as $spec) {
            if ($spec->part !== PartId::DeployFromHand && $spec->part !== PartId::EstablishLink) {
                continue;
            }
            $symbols = array_map(static fn($t) => $t->symbol, $spec->touches);
            $this->assertContains(ResourceSymbol::MayaPay, $symbols, $spec->cardKey);
            $checked++;
        }
        $this->assertGreaterThanOrEqual(18, $checked);
    }

    public function testTheLinkQuestionCarriesTheActivatedModifierOptionsPerPair(): void
    {
        $f = new E6Fixture(60);
        $sat = $f->active(26, Direction::NE, ['P047'], 4);
        $f->game->setSatelliteKey($sat, 'stealth_ganymede');   // R025: 通信確立コスト -2
        $engine = $f->engine();
        $engine->openWindow('TE', [new GameEvent(Hook::Turned, self::P1, $sat)]);
        $q = $this->ask($engine->questionsFor(self::P1), 'tornado_bit');

        $link = $q->preview['links'][0];
        $this->assertSame(10, $link['cost']);
        $mods = $link['useMods'];
        $this->assertSame([8, 10], [$mods['all'], $mods['total']]);
        $this->assertSame([['hostKey' => 'S:' . $sat, 'cardKey' => 'stealth_ganymede', 'reduction' => 2, 'cost' => 8]], $mods['options']);
    }

    public function testTheDeployQuestionCarriesTheActivatedModifierOptionsPerPair(): void
    {
        $f = new E5Fixture(30);
        $a = $f->active(26, Direction::NE, ['P011', 'P020', 'P034'], 4);
        $b = $f->satellite(self::P1, [], false);
        $f->game->hand[self::P1] = [40];
        $engine = $f->engine();
        $engine->openWindow('DE', [new GameEvent(Hook::Deployed, self::P1, $a, 34, ProjectCards::get('P034')->type)]);
        $q = $this->ask($engine->questionsFor(self::P1), 'twin_deploy_technician');

        $cost = array_values(array_filter($q->preview['costs'], static fn(array $c): bool => $c['sat'] === $b))[0];
        $this->assertSame(40, $cost['card']);
        $mods = $cost['useMods'];
        $this->assertSame(['P:20'], array_column($mods['options'], 'hostKey'));
        $this->assertSame($cost['cost'] - 2, $mods['options'][0]['cost']);
        $this->assertSame(2, $mods['options'][0]['reduction']);
        $this->assertSame($cost['cost'], $mods['total'], 'total は使わないときの合計');
    }

    public function testDescribeCarriesTheTotalWithoutModifiers(): void
    {
        $described = StepMods::describe([['hostKey' => 'P:20', 'cardKey' => 'fleet_engineer', 'reduction' => 2]], 0);

        $this->assertSame([0, 0], [$described['total'], $described['all']]);
        $this->assertSame(0, $described['options'][0]['cost']);
        $this->assertSame(1, StepMods::describe([['hostKey' => 'P:20', 'cardKey' => 'x', 'reduction' => 2]], 1)['total']);
    }
}
