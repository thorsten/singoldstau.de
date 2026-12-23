<?php

declare(strict_types=1);

namespace App\Crossing;

use App\Repository\ReportRepository;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * Learns from the reports when the barrier really moves: the median of the latest ones per direction and edge, pulled
 * towards the estimate. So one wrong tap changes little, and after a few dozen reports the measurement decides.
 */
final readonly class OffsetLearner
{
    /** Shorter than this a closing makes no sense, then the reports are not trusted */
    private const int MIN_CLOSING = 60;

    public function __construct(
        private ReportRepository $reports,
        #[Autowire('%app.learn.window%')]
        private int $window,
        #[Autowire('%app.learn.prior_weight%')]
        private int $priorWeight,
    ) {}

    public function offsets(): Offsets
    {
        [$augsburgClose, $augsburgOpen] = $this->pair(Direction::Augsburg);
        [$southClose, $southOpen] = $this->pair(Direction::South);

        return new Offsets($augsburgClose, $augsburgOpen, $southClose, $southOpen);
    }

    /**
     * @return array{int, int} close, open
     */
    private function pair(Direction $direction): array
    {
        $estimate = new Offsets();
        $close = $this->learn($direction, Edge::Close, $estimate->of($direction, Edge::Close));
        $open = $this->learn($direction, Edge::Open, $estimate->of($direction, Edge::Open));

        return (
            ($open - $close) < self::MIN_CLOSING
                ? [$estimate->of($direction, Edge::Close), $estimate->of($direction, Edge::Open)]
                : [$close, $open]
        );
    }

    private function learn(Direction $direction, Edge $edge, int $estimate): int
    {
        $values = $this->reports->latestOffsets($direction, $edge, $this->window);
        $count = count($values);
        if (0 === $count) {
            return $estimate;
        }
        sort($values);
        $median = ($values[intdiv($count - 1, 2)] + $values[intdiv($count, 2)]) / 2;

        return (int) round((($this->priorWeight * $estimate) + ($count * $median)) / ($this->priorWeight + $count));
    }
}
