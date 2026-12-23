<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Board\BoardProvider;
use App\Crossing\Edge;
use App\Crossing\Forecast;
use App\Crossing\OffsetLearner;
use App\Crossing\ReportThrottle;
use App\Entity\Report;
use App\Repository\ReportRepository;
use JsonException;
use Symfony\Component\Clock\ClockInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Takes "it closes right now" and "it opens right now" from the crossing. The body is only {"edge": "close"}: time,
 * train and offset come from the server, so a report cannot claim them.
 */
final readonly class ReportController
{
    /**
     * With older train data a report is kept, but assigned to no train: the delays may be outdated, and the offset
     * would be wrong by as much. Same limit as the note on the page (AGE_WARNING in frontend/src/crossing/state.ts).
     */
    private const int MAX_BOARD_AGE = 600;

    public function __construct(
        private BoardProvider $boards,
        private OffsetLearner $learner,
        private ReportRepository $reports,
        private ReportThrottle $throttle,
        private ClockInterface $clock,
    ) {}

    #[Route('/api/reports', name: 'api_reports', methods: ['POST'])]
    public function __invoke(Request $request): JsonResponse
    {
        // Other sites cannot send this content type without asking first (CORS), a plain form can not at all
        if ('json' !== $request->getContentTypeFormat()) {
            return new JsonResponse(['error' => 'JSON expected'], 415);
        }
        $edge = self::edge($request);
        if (null === $edge) {
            return new JsonResponse(['error' => 'edge must be "open" or "close"'], 422);
        }
        if (!$this->throttle->allows((string) $request->getClientIp(), $edge)) {
            return new JsonResponse(['error' => 'Too many reports'], 429);
        }

        $now = $this->clock->now();
        $board = $this->boards->board();
        $current = null !== $board->fetchedAt && ($now->getTimestamp() - $board->fetchedAt) <= self::MAX_BOARD_AGE;
        $measurement = $current
            ? new Forecast($board->trains, $this->learner->offsets())->measure($edge, $now->getTimestamp())
            : null;
        $this->reports->add(new Report($now, $edge, $measurement, !$current));

        return new JsonResponse(['at' => $now->getTimestamp(), 'matched' => null !== $measurement], 201);
    }

    private static function edge(Request $request): ?Edge
    {
        try {
            $data = json_decode($request->getContent(), true, 4, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            return null;
        }
        $edge = is_array($data) ? $data['edge'] ?? null : null;

        return is_string($edge) ? Edge::tryFrom($edge) : null;
    }
}
