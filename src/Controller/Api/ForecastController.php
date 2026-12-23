<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Board\BoardProvider;
use App\Crossing\Accuracy;
use App\Crossing\Closure;
use App\Crossing\Forecast;
use App\Crossing\OffsetLearner;
use App\Crossing\Train;
use App\Crossing\UnknownClosing;
use App\Crossing\UnknownClosingFinder;
use App\Entity\Report;
use App\Repository\ReportRepository;
use Symfony\Component\Clock\ClockInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Everything the page needs: the closings of the next hours and the latest reports. All times are Unix timestamps in
 * seconds, because the page only calculates with them.
 */
final readonly class ForecastController
{
    public function __construct(
        private BoardProvider $boards,
        private OffsetLearner $learner,
        private ReportRepository $reports,
        private ClockInterface $clock,
        #[Autowire('%app.report.recent%')]
        private int $recentSeconds,
        #[Autowire('%app.accuracy.window%')]
        private int $accuracyWindow,
        private UnknownClosingFinder $unknown,
    ) {}

    #[Route('/api/forecast', name: 'api_forecast', methods: ['GET'])]
    public function __invoke(): JsonResponse
    {
        $now = $this->clock->now();
        $board = $this->boards->board();
        $forecast = new Forecast($board->trains, $this->learner->offsets());
        $accuracy = new Accuracy($this->reports->latestErrors($this->accuracyWindow));
        $recent = $this->reports->since($now->modify(sprintf('-%d seconds', $this->recentSeconds)));

        $response = new JsonResponse([
            'now' => $now->getTimestamp(),
            'fetchedAt' => $board->fetchedAt,
            'closures' => array_map(static fn(Closure $closure): array => [
                'from' => $closure->from,
                'to' => $closure->to,
                'early' => $closure->early,
                'late' => $closure->late,
                'trains' => array_map(static fn(Train $train): array => [
                    'type' => $train->type,
                    'number' => $train->number,
                    'destination' => $train->destination,
                    'direction' => $train->direction->value,
                    'live' => null !== $train->expected,
                    'delayMin' => $train->delayMinutes(),
                    'crossesAt' => $forecast->crossesAt($train),
                ], $closure->trains),
            ], $forecast->closures),
            'unknown' => array_map(static fn(UnknownClosing $closing): array => [
                'from' => $closing->from,
                'to' => $closing->to,
                'days' => $closing->days,
                'of' => $closing->of,
            ], $this->unknown->upcoming($now)),
            'measured' => $this->reports->countMeasured(),
            'accuracy' => ['reports' => $accuracy->reports, 'medianError' => $accuracy->medianError],
            'reports' => array_map(static fn(Report $report): array => [
                'edge' => $report->edge->value,
                'at' => $report->reportedAt->getTimestamp(),
            ], $recent),
        ]);
        $response->headers->set('Cache-Control', 'no-store');

        return $response;
    }
}
