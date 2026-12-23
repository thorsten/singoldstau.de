<?php

declare(strict_types=1);

namespace App\Crossing;

/**
 * The median of measured offsets for one group of trains, without any estimate mixed in. Used to compare train types,
 * not to forecast.
 */
final readonly class OffsetSummary
{
    public int $reports;
    /** Seconds from the departure, null: too few reports (Accuracy::MIN_REPORTS) */
    public ?int $median;

    /**
     * @param list<int> $offsets seconds from the departure, negative: before it
     */
    public function __construct(array $offsets)
    {
        $this->reports = count($offsets);
        if ($this->reports < Accuracy::MIN_REPORTS) {
            $this->median = null;

            return;
        }
        sort($offsets);
        $this->median = (int) round(
            ($offsets[intdiv($this->reports - 1, 2)] + $offsets[intdiv($this->reports, 2)]) / 2,
        );
    }
}
