<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Board\BoardProvider;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Basic facts about the deployment. The deploy workflow uses it as smoke test.
 */
final readonly class MetaController
{
    public function __construct(
        private BoardProvider $boards,
        #[Autowire(env: 'default::APP_BUILD_ID')]
        private ?string $buildId,
    ) {}

    #[Route('/api/meta', name: 'api_meta', methods: ['GET'])]
    public function __invoke(): JsonResponse
    {
        $response = new JsonResponse([
            'name' => 'SingoldStau',
            'build' => null === $this->buildId || '' === $this->buildId ? null : $this->buildId,
            'fetchedAt' => $this->boards->board()->fetchedAt,
        ]);
        $response->headers->set('Cache-Control', 'no-store');

        return $response;
    }
}
