<?php

declare(strict_types=1);

namespace App\Crossing;

/**
 * Turns departures into closings of the barrier. Pure calculation, no I/O.
 */
final readonly class Forecast
{
    /** The barrier does not open between two trains for less than this many seconds */
    public const int MIN_GAP = 60;
    /** Uncertainty before every closing and after it with a live time */
    private const int FUZZ = 40;
    /** Without a live time the train may well be late, never early */
    private const int FUZZ_TIMETABLE = 180;
    /** A report further away from every known edge than this belongs to a train the data does not know */
    private const int MATCH = 240;
    /** A train is on the crossing about this many seconds before the barrier opens */
    private const int CLEARING = 15;

    /** @var list<Closure> */
    public array $closures;

    /**
     * @param list<Train> $trains
     */
    public function __construct(
        array $trains,
        private Offsets $offsets = new Offsets(),
    ) {
        $single = [];
        foreach ($trains as $train) {
            if ($train->canceled) {
                continue;
            }
            $from = $train->departure() + $offsets->of($train->direction, Edge::Close);
            $to = $train->departure() + $offsets->of($train->direction, Edge::Open);
            $after = null === $train->expected ? self::FUZZ_TIMETABLE : self::FUZZ;
            $single[] = new Closure($from, $to, $from - self::FUZZ, $to + $after, [$train], $train);
        }
        usort($single, static fn(Closure $a, Closure $b): int => $a->from <=> $b->from);

        $this->closures = self::join($single);
    }

    /**
     * @param list<Closure> $single by closing time
     *
     * @return list<Closure>
     */
    private static function join(array $single): array
    {
        $current = array_shift($single);
        if (null === $current) {
            return [];
        }
        $joined = [];
        foreach ($single as $next) {
            if (($next->from - $current->to) < self::MIN_GAP) {
                $current = $current->merge($next);
                continue;
            }
            $joined[] = $current;
            $current = $next;
        }
        $joined[] = $current;

        return $joined;
    }

    public function crossesAt(Train $train): int
    {
        return $train->departure() + $this->offsets->of($train->direction, Edge::Open) - self::CLEARING;
    }

    /**
     * Assigns a report to the nearest matching edge. Null: no known train fits, so probably a freight train or one
     * that does not stop.
     */
    public function measure(Edge $edge, int $at): ?Measurement
    {
        $best = null;
        foreach ($this->closures as $closure) {
            $distance = abs($closure->at($edge) - $at);
            if ($distance <= self::MATCH && (null === $best || $distance < abs($best->at($edge) - $at))) {
                $best = $closure;
            }
        }
        if (null === $best) {
            return null;
        }
        $train = $best->trainAt($edge);

        return new Measurement($train, $at - $train->departure(), $best->at($edge) - $train->departure());
    }
}
