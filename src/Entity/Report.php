<?php

declare(strict_types=1);

namespace App\Entity;

use App\Crossing\Direction;
use App\Crossing\Edge;
use App\Crossing\Measurement;
use App\Repository\ReportRepository;
use DateTimeImmutable;
use DateTimeZone;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

/**
 * Someone at the crossing said that the barrier closes or opens right now. If a known train fits, the row also holds
 * the train and how far from its departure that was. Nothing about the person is stored.
 */
#[ORM\Entity(repositoryClass: ReportRepository::class)]
#[ORM\Table(name: 'reports')]
#[ORM\Index(name: 'idx_reports_time', columns: ['reported_at'])]
#[ORM\Index(name: 'idx_reports_learning', columns: ['direction', 'edge', 'reported_at'])]
class Report
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column(type: Types::INTEGER, options: ['unsigned' => true])]
    public ?int $id = null;

    #[ORM\Column(type: Types::STRING, length: 10, nullable: true, enumType: Direction::class)]
    public readonly ?Direction $direction;

    /** Seconds from the departure of the train, negative: before it */
    #[ORM\Column(type: Types::INTEGER, nullable: true)]
    public readonly ?int $offsetSeconds;

    /** Offset the forecast expected when the report came in. Null also for rows from before this was kept */
    #[ORM\Column(type: Types::INTEGER, nullable: true)]
    public readonly ?int $predictedSeconds;

    #[ORM\Column(type: Types::STRING, length: 10, nullable: true)]
    public readonly ?string $trainType;

    #[ORM\Column(type: Types::STRING, length: 20, nullable: true)]
    public readonly ?string $trainNumber;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE, nullable: true)]
    public readonly ?DateTimeImmutable $trainPlanned;

    /** Whether the departure was a live time; otherwise the offset may contain an unknown delay */
    #[ORM\Column(type: Types::BOOLEAN)]
    public readonly bool $live;

    public function __construct(
        #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
        public readonly DateTimeImmutable $reportedAt,
        #[ORM\Column(type: Types::STRING, length: 5, enumType: Edge::class)]
        public readonly Edge $edge,
        ?Measurement $measurement = null,
        /** The train data was too old to assign a train, so a missing train says nothing about the timetable */
        #[ORM\Column(type: Types::BOOLEAN, options: ['default' => false])]
        public readonly bool $stale = false,
    ) {
        $train = $measurement?->train;
        $this->direction = $train?->direction;
        $this->offsetSeconds = $measurement?->offset;
        $this->predictedSeconds = $measurement?->predicted;
        $this->trainType = null === $train ? null : mb_substr($train->type, 0, 10);
        $this->trainNumber = null === $train ? null : mb_substr($train->number, 0, 20);
        $this->trainPlanned = null === $train
            ? null
            : new DateTimeImmutable('@' . $train->planned)->setTimezone(new DateTimeZone('UTC'));
        $this->live = null !== $train?->expected;
    }
}
