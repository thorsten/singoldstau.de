<?php

declare(strict_types=1);

namespace App\Board;

use App\Crossing\Train;

/** Departures and the time their data is from; null: never fetched */
final readonly class Board
{
    /**
     * @param list<Train> $trains
     */
    public function __construct(
        public ?int $fetchedAt = null,
        public array $trains = [],
    ) {}
}
