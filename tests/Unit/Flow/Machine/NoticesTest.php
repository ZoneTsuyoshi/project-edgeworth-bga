<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

declare(strict_types=1);

namespace ProjectEdgeworthTests\Unit\Flow\Machine;

use Bga\Games\projectedgeworth\Board\Direction;
use Bga\Games\projectedgeworth\Data\Satellite;
use Bga\Games\projectedgeworth\Flow\Machine\ChoiceData;
use Bga\Games\projectedgeworth\Flow\Machine\Notices;
use Bga\Games\projectedgeworth\Material\SatelliteColor;
use Bga\Games\projectedgeworth\Material\SatellitePlan;
use Bga\Games\projectedgeworth\Material\SatelliteShape;
use PHPUnit\Framework\TestCase;

/** 010 §10.2 の通知名・args（I-10 のクライアントとの約束）。 */
final class NoticesTest extends TestCase
{
    private function notices(): Notices
    {
        return new Notices(static fn(int $id): string => "Player$id");
    }

    public function testChoiceMarkedHasNoContent(): void
    {
        $n = $this->notices()->choiceMarked(5, 22);
        self::assertSame('choiceMarked', $n->name);
        self::assertSame(['player_id' => 5, 'state_id' => 22], $n->args);
        self::assertNull($n->to);
        self::assertSame('', $n->message);
    }

    public function testChoiceRecordedIsPrivate(): void
    {
        $n = $this->notices()->choiceRecorded(5, 22, ['action' => 3]);
        self::assertSame(5, $n->to);
        self::assertSame(['state_id' => 22, 'summary' => ['action' => 3]], $n->args);
    }

    public function testDrawIsAPairOfPublicCountAndPrivateIds(): void
    {
        [$public, $private] = $this->notices()->cardsDrawn(5, [7, 8], 'hand', 'bonus', 50, 3);
        self::assertSame('cardsDrawn', $public->name);
        self::assertNull($public->to);
        self::assertArrayNotHasKey('cards', $public->args);
        self::assertSame(2, $public->args['count']);
        self::assertSame(50, $public->args['deck_count']);
        self::assertSame('handCardsAdded', $private->name);
        self::assertSame(5, $private->to);
        self::assertSame([7, 8], $private->args['cards']);
        self::assertSame([], $this->notices()->cardsDrawn(5, [], 'hand', 'bonus', 50, 3));
    }

    public function testEffectWindowProgressNoticesCarryQuestionsPrivatelyAndWaitingPublicly(): void
    {
        $private = ['windowId' => 'B3', 'pending' => [], 'questions' => [], 'hand' => [1], 'sellValue' => 3];
        $questions = $this->notices()->effectQuestions(5, $private);
        self::assertSame('effectQuestions', $questions->name);
        self::assertSame(5, $questions->to);
        self::assertSame($private, $questions->args);

        $waiting = $this->notices()->effectWaiting([['player_id' => 6, 'sources' => ['lanchester']]]);
        self::assertSame('effectWaiting', $waiting->name);
        self::assertNull($waiting->to);
        self::assertSame(['waiting' => [['player_id' => 6, 'sources' => ['lanchester']]]], $waiting->args);
    }

    public function testMayaChangedPicksMessageBySign(): void
    {
        $gain = $this->notices()->mayaChanged(5, 6, 26, 'bonus');
        $pay = $this->notices()->mayaChanged(5, -4, 22, 'cost');
        self::assertNotNull($gain);
        self::assertNotNull($pay);
        self::assertStringContainsString('gains', $gain->message);
        self::assertStringContainsString('pays', $pay->message);
        self::assertSame(4, $pay->args['amount']);
        self::assertSame(22, $pay->args['maya']);
        self::assertSame(['reason_label'], $pay->args['i18n']);
        self::assertNull($this->notices()->mayaChanged(5, 0, 22, 'cost'));
    }

    public function testMayaChangedForLandingHasNoLogMessage(): void
    {
        $landing = $this->notices()->mayaChanged(5, 10, 30, 'landing');
        self::assertNotNull($landing);
        self::assertSame('', $landing->message);
        self::assertSame(10, $landing->args['delta']);
        self::assertSame(30, $landing->args['maya']);
        self::assertStringContainsString('gains', $this->notices()->mayaChanged(5, 10, 30, 'budget')?->message ?? '');
    }

    public function testSatelliteLandedMessages(): void
    {
        $sat = new Satellite(3, 5, SatelliteColor::Red, SatelliteShape::Hammer, SatellitePlan::Moon, 'R001R', 7, Direction::NE, 0, false, 0);
        $sea = $this->notices()->satelliteLanded($sat, 7, true, 10);
        self::assertSame("\${player_name}'s \${sat_name} splashes down on a Sea area (+\${maya} Maya)", $sea->message);
        $land = $this->notices()->satelliteLanded($sat, 7, false, 0);
        self::assertSame("\${player_name}'s \${sat_name} lands on a Land area", $land->message);
        self::assertSame(5, $land->args['player_id']);
        self::assertArrayHasKey('player_name', $land->args);
    }

    public function testActionPassedMessages(): void
    {
        self::assertStringContainsString('passes', $this->notices()->actionPassed(1, 'deploy', false)->message);
        self::assertStringContainsString('abandons', $this->notices()->actionPassed(1, 'link', false)->message);
        $auto = $this->notices()->actionPassed(1, 'link', true);
        self::assertStringContainsString('no available action', $auto->message);
        self::assertTrue($auto->args['auto']);
    }

    public function testCardAndActionNamesAreEnglish(): void
    {

        self::assertNotSame('', Notices::cardName(1));
        self::assertNotSame('', Notices::actionName(5));
    }

    public function testEffectDroppedIsAHeldNoticeWhoseMessageFollowsTheReason(): void
    {
        $pay = $this->notices()->effectDropped(5, 96, 'Link Name', null, 'cannotPay');
        $none = $this->notices()->effectDropped(5, 'stealth_phobos', 'Stealth Phobos', 3, 'noTarget');

        self::assertSame('effectDropped', $pay->name);
        self::assertNull($pay->to);
        self::assertSame('${player_name} cannot use ${card_name} (not enough Maya)', $pay->message);
        self::assertSame('${player_name} cannot use ${card_name} (no target)', $none->message);
        self::assertSame(['cannotPay', 'not enough Maya', ['card_name', 'reason_label']], [$pay->args['reason'], $pay->args['reason_label'], $pay->args['i18n']]);
        self::assertSame([3, 'Player5'], [$none->args['sat_id'], $none->args['player_name']]);
        self::assertSame('cannotPay', Notices::heldVariant($pay));
        self::assertSame($none->message, Notices::heldMessage('effectDropped', Notices::heldVariant($none)));
    }

    public function testSatelliteChangedLogsOnlyWhenRearranged(): void
    {
        $sat = new Satellite(3, 5, SatelliteColor::Blue, SatelliteShape::Hammer, SatellitePlan::Moon, 'R001', 14, Direction::NE, 1, false, 0);
        $moved = $this->notices()->satelliteChanged($sat, [], 4);
        $rearranged = $this->notices()->satelliteChanged($sat, [], 4, true);

        self::assertSame('', $moved->message);
        self::assertSame('${player_name} rearranges ${sat_name}', $rearranged->message);
        self::assertSame([false, true], [$moved->args['rearranged'], $rearranged->args['rearranged']]);
        self::assertSame($moved->args['sats'], $rearranged->args['sats']);
        foreach ([$moved, $rearranged] as $notice) {
            self::assertLessThanOrEqual(16, strlen(Notices::heldVariant($notice)));
            self::assertSame($notice->message, Notices::heldMessage($notice->name, Notices::heldVariant($notice)));
        }
    }

    public function testChoiceDataBuildsTheShapeOf010(): void
    {
        self::assertSame(
            ['op' => 'deploy', 'card' => 3, 'sat' => 11, 'sell' => [4]],
            ChoiceData::deploy('deploy', 3, 11, [4]),
        );
        self::assertSame(['op' => 'deploy', 'card' => 3, 'sat' => 11], ChoiceData::deploy('deploy', 3, 11, null));
        self::assertSame(['op' => 'draw'], ChoiceData::deploy('draw', 0, 0, null));
        self::assertSame(['op' => 'launch', 'sat' => 11, 'dir' => 'NE'], ChoiceData::launch('launch', 11, 'NE', []));
        self::assertSame(['op' => 'turn', 'sat' => 11, 'dir' => 'SW'], ChoiceData::launch('turn', 11, 'SW', [9]));
        self::assertSame(['op' => 'budget'], ChoiceData::launch('budget', 0, '', null));
        self::assertSame(['op' => 'link', 'cell' => 20, 'sat' => 11], ChoiceData::link('link', 20, 11, null));
        self::assertSame(['op' => 'pass'], ChoiceData::link('pass', 0, 0, null));
        self::assertSame([], ChoiceData::ids(null));
    }
}
