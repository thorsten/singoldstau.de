<?php

declare(strict_types=1);

namespace App\Crossing;

/**
 * One closing of the barrier, for one train or several in a row. Unix timestamps; between $early and $from it may
 * already be down, between $to and $late it may still be.
 */
final readonly class Closure
{
    /**
     * @param non-empty-list<Train> $trains by closing time
     * @param Train $opener the train that keeps it down longest, which need not be the last one to close it
     */
    public function __construct(
        public int $from,
        public int $to,
        public int $early,
        public int $late,
        public array $trains,
        private Train $opener,
    ) {}

    public function merge(self $next): self
    {
        return new self(
            min($this->from, $next->from),
            max($this->to, $next->to),
            min($this->early, $next->early),
            max($this->late, $next->late),
            [...$this->trains, ...$next->trains],
            $next->to > $this->to ? $next->opener : $this->opener,
        );
    }

    /** The train that an edge belongs to: the first one closes, the one with the latest opening of its own opens */
    public function trainAt(Edge $edge): Train
    {
        return Edge::Close === $edge ? $this->trains[0] : $this->opener;
    }

    public function at(Edge $edge): int
    {
        return Edge::Close === $edge ? $this->from : $this->to;
    }
}
