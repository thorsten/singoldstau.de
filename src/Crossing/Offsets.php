<?php

declare(strict_types=1);

namespace App\Crossing;

/**
 * When the barrier closes and opens, in seconds relative to the departure of the train at the platform.
 */
final readonly class Offsets
{
    /**
     * Estimates, not measurements (docs/DECISIONS.md). Reports from the crossing replace them step by step.
     */
    public const int AUGSBURG_CLOSE = -270;
    public const int AUGSBURG_OPEN = -60;
    public const int SOUTH_CLOSE = -210;
    public const int SOUTH_OPEN = 30;

    public function __construct(
        public int $augsburgClose = self::AUGSBURG_CLOSE,
        public int $augsburgOpen = self::AUGSBURG_OPEN,
        public int $southClose = self::SOUTH_CLOSE,
        public int $southOpen = self::SOUTH_OPEN,
    ) {}

    public function of(Direction $direction, Edge $edge): int
    {
        return match ($direction) {
            Direction::Augsburg => Edge::Close === $edge ? $this->augsburgClose : $this->augsburgOpen,
            Direction::South => Edge::Close === $edge ? $this->southClose : $this->southOpen,
        };
    }
}
