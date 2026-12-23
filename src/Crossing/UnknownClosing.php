<?php

declare(strict_types=1);

namespace App\Crossing;

/**
 * A stretch of the day in which the barrier was often reported without a train on the board. A hint, not a closing:
 * nobody knows whether that train runs today.
 */
final readonly class UnknownClosing
{
    /**
     * @param int $days on how many of the latest $of days a report fell into it
     */
    public function __construct(
        public int $from,
        public int $to,
        public int $days,
        public int $of,
    ) {}
}
