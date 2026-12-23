<?php

declare(strict_types=1);

namespace App\Crossing;

use DateTimeImmutable;
use DateTimeZone;

/**
 * Finds the times of day at which the barrier keeps moving without a known train, most likely for freight trains.
 * Pure calculation, no I/O. Days are counted instead of reports: closing and opening of one train are two reports, and
 * one person on one day should not make a habit.
 */
final readonly class UnknownClosings
{
    /** The day is cut into pieces of this many seconds; freight trains are not punctual to the minute */
    public const int SLOT = 900;
    private const int DAY = 86_400;

    /** @var list<UnknownClosing> upcoming ones by time, neighbours joined */
    public array $closings;

    /**
     * @param list<int> $reportedAt Unix timestamps of reports without a train
     * @param int $horizon look this many seconds ahead of $now
     * @param int $days look this many days back
     * @param int $minDays a slot counts from this many different days on
     */
    public function __construct(
        array $reportedAt,
        int $now,
        int $horizon,
        int $days,
        int $minDays,
        DateTimeZone $zone = new DateTimeZone('Europe/Berlin'),
    ) {
        $seen = [];
        foreach ($reportedAt as $at) {
            if ($at > $now || $at <= ($now - ($days * self::DAY))) {
                continue;
            }
            $local = new DateTimeImmutable('@' . $at)->setTimezone($zone);
            $seen[self::slot($local)][$local->format('Y-m-d')] = true;
        }

        $closings = [];
        // Time zones differ from UTC by a multiple of a slot, so slots start at the same instants in both
        for ($from = $now - ($now % self::SLOT); $from < ($now + $horizon); $from += self::SLOT) {
            $count = count($seen[self::slot(new DateTimeImmutable('@' . $from)->setTimezone($zone))] ?? []);
            if ($count < $minDays) {
                continue;
            }
            $last = array_last($closings);
            if (null !== $last && $last->to === $from) {
                array_pop($closings);
                $closings[] = new UnknownClosing($last->from, $from + self::SLOT, max($last->days, $count), $days);
                continue;
            }
            $closings[] = new UnknownClosing($from, $from + self::SLOT, $count, $days);
        }
        $this->closings = $closings;
    }

    /** Number of the slot within the local day */
    private static function slot(DateTimeImmutable $local): int
    {
        $seconds = ((int) $local->format('G') * 3600) + ((int) $local->format('i') * 60) + (int) $local->format('s');

        return intdiv($seconds, self::SLOT);
    }
}
