<?php

declare(strict_types=1);

namespace App\Crossing;

/**
 * How far the forecast was from the reports: the median of the absolute errors. A report only counts if it was
 * assigned to a train, so misses beyond Forecast::MATCH never show up here.
 */
final readonly class Accuracy
{
    /** With fewer reports the median says nothing yet */
    public const int MIN_REPORTS = 5;

    public int $reports;
    /** Seconds, null: too few reports */
    public ?int $medianError;

    /**
     * @param list<int> $errors seconds between report and forecast, either sign
     */
    public function __construct(array $errors)
    {
        $this->reports = count($errors);
        if ($this->reports < self::MIN_REPORTS) {
            $this->medianError = null;

            return;
        }
        $absolute = array_map(abs(...), $errors);
        sort($absolute);
        $this->medianError = (int) round(
            ($absolute[intdiv($this->reports - 1, 2)] + $absolute[intdiv($this->reports, 2)]) / 2,
        );
    }
}
