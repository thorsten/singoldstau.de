<?php

declare(strict_types=1);

namespace App\Crossing;

/**
 * A report that fits a known train: how many seconds from its departure the barrier really moved, and how many the
 * forecast expected at that moment.
 */
final readonly class Measurement
{
    public function __construct(
        public Train $train,
        public int $offset,
        public int $predicted,
    ) {}
}
