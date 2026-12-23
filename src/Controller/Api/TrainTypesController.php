<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Crossing\Direction;
use App\Crossing\Edge;
use App\Crossing\OffsetLearner;
use App\Crossing\OffsetSummary;
use App\Repository\ReportRepository;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;

/**
 * When the barrier moved per train type, next to what the forecast uses. Shows whether RE and BRB differ; the forecast
 * itself does not tell them apart (docs/DECISIONS.md).
 */
final readonly class TrainTypesController
{
    public function __construct(
        private ReportRepository $reports,
        private OffsetLearner $learner,
        #[Autowire('%app.learn.window%')]
        private int $window,
    ) {}

    #[Route('/api/train-types', name: 'api_train_types', methods: ['GET'])]
    public function __invoke(): JsonResponse
    {
        $offsets = $this->learner->offsets();
        $model = [];
        $types = [];
        $measured = $this->reports->measuredTypes();
        foreach (Direction::cases() as $direction) {
            $model[$direction->value] = [
                'close' => $offsets->of($direction, Edge::Close),
                'open' => $offsets->of($direction, Edge::Open),
            ];
            foreach ($measured as $type) {
                $close = $this->summary($direction, Edge::Close, $type);
                $open = $this->summary($direction, Edge::Open, $type);
                // A type that never runs in this direction gets no row
                if (0 === ($close['reports'] + $open['reports'])) {
                    continue;
                }
                $types[] = ['type' => $type, 'direction' => $direction->value, 'close' => $close, 'open' => $open];
            }
        }

        $response = new JsonResponse(['model' => $model, 'types' => $types]);
        $response->headers->set('Cache-Control', 'public, max-age=300');

        return $response;
    }

    /**
     * @return array{reports: int, median: ?int}
     */
    private function summary(Direction $direction, Edge $edge, string $type): array
    {
        $summary = new OffsetSummary($this->reports->latestOffsets($direction, $edge, $this->window, $type));

        return ['reports' => $summary->reports, 'median' => $summary->median];
    }
}
