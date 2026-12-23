<?php

declare(strict_types=1);

namespace App\Tests\Unit\Crossing;

use App\Crossing\UnknownClosing;
use App\Crossing\UnknownClosings;
use DateTimeImmutable;
use PHPUnit\Framework\TestCase;

final class UnknownClosingsTest extends TestCase
{
    private const int HOUR = 3600;

    private static function at(string $local): int
    {
        return new DateTimeImmutable($local . ' Europe/Berlin')->getTimestamp();
    }

    /**
     * @param list<string> $reports local times
     *
     * @return list<UnknownClosing>
     */
    private static function closings(array $reports, string $now, int $horizon = 3 * self::HOUR): array
    {
        return new UnknownClosings(array_map(self::at(...), $reports), self::at($now), $horizon, 28, 3)->closings;
    }

    public function testThreeDaysInTheSameQuarterOfAnHourMakeAHint(): void
    {
        $closings = self::closings(
            ['2026-12-10 14:02', '2026-12-15 14:14:59', '2026-12-21 14:07'],
            '2026-12-23 13:15:54',
        );

        static::assertEquals(
            [new UnknownClosing(self::at('2026-12-23 14:00'), self::at('2026-12-23 14:15'), 3, 28)],
            $closings,
        );
    }

    public function testClosingAndOpeningOnOneDayAreOneDay(): void
    {
        $reports = ['2026-12-21 14:02', '2026-12-21 14:06', '2026-12-22 14:03', '2026-12-22 14:07'];

        static::assertSame([], self::closings($reports, '2026-12-23 13:15:54'));
    }

    public function testOldReportsAndOtherTimesOfDayDoNotCount(): void
    {
        // 24 November is 29 days back and out, 14:15 is the next slot
        $reports = ['2026-11-24 14:05', '2026-12-21 14:05', '2026-12-22 14:05', '2026-12-22 14:15'];

        static::assertSame([], self::closings($reports, '2026-12-23 13:15:54'));
    }

    public function testNeighbouringSlotsAreOneHintWithTheBetterCount(): void
    {
        $reports = [
            '2026-12-18 14:10',
            '2026-12-19 14:12',
            '2026-12-20 14:14',
            '2026-12-21 14:13',
            '2026-12-19 14:16',
            '2026-12-20 14:18',
            '2026-12-21 14:17',
        ];

        static::assertEquals(
            [new UnknownClosing(self::at('2026-12-23 14:00'), self::at('2026-12-23 14:30'), 4, 28)],
            self::closings($reports, '2026-12-23 13:15:54'),
        );
    }

    public function testOnlyLooksAsFarAsTheHorizonAndIncludesTheRunningSlot(): void
    {
        $reports = ['2026-12-20 13:20', '2026-12-21 13:20', '2026-12-22 13:20', '2026-12-23 13:16'];

        static::assertEquals(
            [new UnknownClosing(self::at('2026-12-23 13:15'), self::at('2026-12-23 13:30'), 4, 28)],
            self::closings($reports, '2026-12-23 13:17'),
        );
        static::assertSame([], self::closings($reports, '2026-12-23 12:00', self::HOUR));
    }

    public function testTheTimeOfDayIsLocalAcrossTheChangeToSummerTime(): void
    {
        // 14:05 local is 13:05 UTC before 28 March 2027 and 12:05 UTC after it
        $reports = ['2027-03-25 14:05', '2027-03-26 14:05', '2027-03-27 14:05'];

        static::assertEquals(
            [new UnknownClosing(self::at('2027-03-29 14:00'), self::at('2027-03-29 14:15'), 3, 28)],
            self::closings($reports, '2027-03-29 13:10'),
        );
    }
}
