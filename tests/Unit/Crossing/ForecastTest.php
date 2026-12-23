<?php

declare(strict_types=1);

namespace App\Tests\Unit\Crossing;

use App\Crossing\Direction;
use App\Crossing\Edge;
use App\Crossing\Forecast;
use App\Crossing\Offsets;
use App\Crossing\Train;
use PHPUnit\Framework\TestCase;

final class ForecastTest extends TestCase
{
    private const int T = 1_798_027_200;

    private function train(int $at, Direction $direction, ?int $delay = 0, bool $canceled = false): Train
    {
        $planned = self::T + $at;

        return new Train(
            'RE',
            (string) $at,
            'Ziel',
            $direction,
            $planned,
            null === $delay ? null : $planned + $delay,
            $canceled,
        );
    }

    public function testTowardsAugsburgItOpensBeforeTheDepartureTowardsBuchloeAfterwards(): void
    {
        $augsburg = new Forecast([$this->train(1000, Direction::Augsburg)])->closures[0];
        $south = new Forecast([$this->train(1000, Direction::South)])->closures[0];

        static::assertSame([self::T + 730, self::T + 940], [$augsburg->from, $augsburg->to]);
        static::assertSame([self::T + 790, self::T + 1030], [$south->from, $south->to]);
    }

    public function testDelayMovesTheClosingAndACanceledTrainHasNone(): void
    {
        $late = new Forecast([$this->train(1000, Direction::South, 300)]);
        static::assertSame(self::T + 1330, $late->closures[0]->to);
        static::assertSame([], new Forecast([$this->train(1000, Direction::South, 0, true)])->closures);
    }

    public function testWithoutLiveTimeTheEndIsLessCertain(): void
    {
        $live = new Forecast([$this->train(1000, Direction::South)])->closures[0];
        $timetable = new Forecast([$this->train(1000, Direction::South, null)])->closures[0];

        static::assertSame($live->to, $timetable->to);
        static::assertSame(140, $timetable->late - $live->late);
    }

    public function testTrainsInQuickSuccessionAreOneClosing(): void
    {
        // Coupled parts leave at the same time
        static::assertCount(
            1,
            new Forecast([$this->train(1000, Direction::South), $this->train(1000, Direction::South)])->closures,
        );
        // 50 seconds between them: it stays down. 60 seconds: it opens
        $gap50 = new Forecast([$this->train(1200, Direction::South), $this->train(1000, Direction::Augsburg)]);
        static::assertCount(1, $gap50->closures);
        static::assertSame('1000', $gap50->closures[0]->trainAt(Edge::Close)->number);
        static::assertSame('1200', $gap50->closures[0]->trainAt(Edge::Open)->number);
        static::assertCount(
            2,
            new Forecast([$this->train(1000, Direction::Augsburg), $this->train(1210, Direction::South)])->closures,
        );
    }

    public function testInAMergedClosingTheTrainThatKeepsItDownLongestOpensIt(): void
    {
        // Towards Buchloe it opens at 1030, the train to Augsburg 70 seconds later would let it open at 1010 already
        $forecast = new Forecast([$this->train(1070, Direction::Augsburg), $this->train(1000, Direction::South)]);
        static::assertCount(1, $forecast->closures);
        static::assertSame(self::T + 1030, $forecast->closures[0]->to);

        $measurement = $forecast->measure(Edge::Open, self::T + 1030);
        static::assertSame(['1000', 30], [$measurement?->train->number, $measurement?->offset]);
        static::assertSame('1000', $forecast->measure(Edge::Close, self::T + 790)?->train->number);
    }

    public function testAReportBelongsToTheNearestEdge(): void
    {
        $forecast = new Forecast([$this->train(1000, Direction::Augsburg), $this->train(2500, Direction::South)]);

        $open = $forecast->measure(Edge::Open, self::T + 2550);
        static::assertSame(['2500', 50, Offsets::SOUTH_OPEN], [
            $open?->train->number,
            $open?->offset,
            $open?->predicted,
        ]);
        $close = $forecast->measure(Edge::Close, self::T + 700);
        static::assertSame(['1000', -300, Offsets::AUGSBURG_CLOSE], [
            $close?->train->number,
            $close?->offset,
            $close?->predicted,
        ]);
        static::assertNull($forecast->measure(Edge::Close, self::T + 1700));
    }

    public function testTheTrainCrossesShortlyBeforeTheBarrierOpens(): void
    {
        $train = $this->train(1000, Direction::South);
        static::assertSame(self::T + 1005, new Forecast([$train], new Offsets(southOpen: 20))->crossesAt($train));
    }
}
