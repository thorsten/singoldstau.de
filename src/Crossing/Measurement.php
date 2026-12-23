<?php

declare(strict_types=1);

namespace App\Crossing;

/** A report that fits a known train: how many seconds from its departure the barrier really moved */
final readonly class Measurement
{
    public function __construct(
        public Train $train,
        public int $offset,
    ) {}
}
