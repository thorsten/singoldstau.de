<?php

declare(strict_types=1);

namespace App\Crossing;

use App\Repository\ReportRepository;
use DateTimeImmutable;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * Reads the reports without a train and hands them to UnknownClosings, which does the calculation.
 */
final readonly class UnknownClosingFinder
{
    public function __construct(
        private ReportRepository $reports,
        #[Autowire('%app.unknown.days%')]
        private int $days,
        #[Autowire('%app.unknown.min_days%')]
        private int $minDays,
        #[Autowire('%app.unknown.horizon%')]
        private int $horizon,
    ) {}

    /**
     * @return list<UnknownClosing>
     */
    public function upcoming(DateTimeImmutable $now): array
    {
        return new UnknownClosings(
            $this->reports->withoutTrainSince($now->modify(sprintf('-%d days', $this->days))),
            $now->getTimestamp(),
            $this->horizon,
            $this->days,
            $this->minDays,
        )->closings;
    }
}
