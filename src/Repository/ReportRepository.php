<?php

declare(strict_types=1);

namespace App\Repository;

use App\Crossing\Direction;
use App\Crossing\Edge;
use App\Entity\Report;
use DateTimeImmutable;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Report>
 */
final class ReportRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Report::class);
    }

    public function add(Report $report): void
    {
        $this->getEntityManager()->persist($report);
        $this->getEntityManager()->flush();
    }

    /**
     * Measured offsets, newest first. Only from trains with a live time: a delay nobody knew would look like a wrong
     * offset.
     *
     * @param ?string $type only trains of this type, null: all
     *
     * @return list<int>
     */
    public function latestOffsets(Direction $direction, Edge $edge, int $limit, ?string $type = null): array
    {
        $query = $this
            ->createQueryBuilder('r')
            ->select('r.offsetSeconds')
            ->where('r.direction = :direction')
            ->andWhere('r.edge = :edge')
            ->andWhere('r.live = true')
            ->setParameter('direction', $direction->value)
            ->setParameter('edge', $edge->value)
            ->orderBy('r.reportedAt', 'DESC')
            ->addOrderBy('r.id', 'DESC')
            ->setMaxResults($limit);
        if (null !== $type) {
            $query->andWhere('r.trainType = :type')->setParameter('type', $type);
        }
        /** @var list<array{offsetSeconds: int}> $rows */
        $rows = $query->getQuery()->getArrayResult();

        return array_column($rows, 'offsetSeconds');
    }

    /**
     * How many seconds later (positive) or earlier than forecast the barrier moved, newest first. Like the offsets
     * only from trains with a live time.
     *
     * @return list<int>
     */
    public function latestErrors(int $limit): array
    {
        /** @var list<array{offsetSeconds: int, predictedSeconds: int}> $rows */
        $rows = $this
            ->createQueryBuilder('r')
            ->select('r.offsetSeconds', 'r.predictedSeconds')
            ->where('r.predictedSeconds IS NOT NULL')
            ->andWhere('r.live = true')
            ->orderBy('r.reportedAt', 'DESC')
            ->addOrderBy('r.id', 'DESC')
            ->setMaxResults($limit)
            ->getQuery()
            ->getArrayResult();

        return array_map(static fn(array $row): int => $row['offsetSeconds'] - $row['predictedSeconds'], $rows);
    }

    /**
     * When the barrier moved for a train the board did not know, as Unix timestamps. Reports that found no train
     * only because the train data was old are left out.
     *
     * @return list<int>
     */
    public function withoutTrainSince(DateTimeImmutable $since): array
    {
        /** @var list<array{reportedAt: DateTimeImmutable}> $rows */
        $rows = $this
            ->createQueryBuilder('r')
            ->select('r.reportedAt')
            ->where('r.direction IS NULL')
            ->andWhere('r.stale = false')
            ->andWhere('r.reportedAt > :since')
            ->setParameter('since', $since, 'datetime_immutable')
            ->getQuery()
            ->getArrayResult();

        return array_map(static fn(array $row): int => $row['reportedAt']->getTimestamp(), $rows);
    }

    /**
     * Train types with at least one report that teaches something, sorted.
     *
     * @return list<string>
     */
    public function measuredTypes(): array
    {
        /** @var list<array{trainType: string}> $rows */
        $rows = $this
            ->createQueryBuilder('r')
            ->select('DISTINCT r.trainType')
            ->where('r.live = true')
            ->andWhere('r.trainType IS NOT NULL')
            ->orderBy('r.trainType', 'ASC')
            ->getQuery()
            ->getArrayResult();

        return array_column($rows, 'trainType');
    }

    public function countMeasured(): int
    {
        return $this->count(['live' => true]);
    }

    /**
     * @return list<Report> oldest first
     */
    public function since(DateTimeImmutable $since): array
    {
        /** @var list<Report> */
        return $this
            ->createQueryBuilder('r')
            ->where('r.reportedAt > :since')
            ->setParameter('since', $since, 'datetime_immutable')
            ->orderBy('r.reportedAt', 'ASC')
            ->addOrderBy('r.id', 'ASC')
            ->getQuery()
            ->getResult();
    }
}
