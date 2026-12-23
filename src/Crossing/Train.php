<?php

declare(strict_types=1);

namespace App\Crossing;

/** One departure at Schwabmünchen. Times are Unix timestamps. */
final readonly class Train
{
    public function __construct(
        public string $type,
        public string $number,
        public string $destination,
        public Direction $direction,
        public int $planned,
        /** Best known time, null as long as there is only the timetable */
        public ?int $expected,
        public bool $canceled = false,
    ) {}

    public function departure(): int
    {
        return $this->expected ?? $this->planned;
    }

    public function delayMinutes(): int
    {
        return intdiv($this->departure() - $this->planned, 60);
    }

    /** The same run keeps its key when the delay changes */
    public function key(): string
    {
        return $this->number . '@' . $this->planned;
    }
}
