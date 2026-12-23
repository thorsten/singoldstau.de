<?php

declare(strict_types=1);

namespace App\Board;

use App\Crossing\Direction;
use App\Crossing\Train;
use DateTimeImmutable;
use Exception;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Contracts\HttpClient\Exception\ExceptionInterface;
use Symfony\Contracts\HttpClient\HttpClientInterface;

/**
 * Reads the departures of the next three hours from Singoldtakt (/api/board), which collects them from DB OpenBoards.
 */
class BoardClient
{
    public function __construct(
        private readonly HttpClientInterface $httpClient,
        #[Autowire(env: 'BOARD_URL')]
        private readonly string $url,
    ) {}

    /**
     * @return Board|null null when Singoldtakt gives no usable answer. fetchedAt is when Singoldtakt answered
     *                    (generatedAt), not when its collector last ran; null when it does not say
     */
    public function fetch(): ?Board
    {
        try {
            $data = $this->httpClient->request('GET', $this->url, [
                'timeout' => 6,
                'max_duration' => 10,
                'headers' => ['User-Agent' => 'SingoldStau'],
            ])->toArray();
        } catch (ExceptionInterface) {
            return null;
        }
        $departures = $data['departures'] ?? null;
        if (!is_array($departures)) {
            return null;
        }

        return new Board(
            self::time($data['generatedAt'] ?? null),
            array_values(array_filter(array_map(self::train(...), $departures))),
        );
    }

    private static function train(mixed $row): ?Train
    {
        if (!is_array($row)) {
            return null;
        }
        $planned = self::time($row['planned'] ?? null);
        $direction = Direction::tryFrom(self::text($row['direction'] ?? null));
        if (null === $planned || null === $direction) {
            return null;
        }

        return new Train(
            self::text($row['type'] ?? null, 'Zug'),
            self::text($row['number'] ?? null, '?'),
            self::text($row['destination'] ?? null, '?'),
            $direction,
            $planned,
            self::time($row['expected'] ?? null),
            true === ($row['canceled'] ?? false),
        );
    }

    private static function text(mixed $value, string $fallback = ''): string
    {
        return is_string($value) && '' !== $value ? $value : $fallback;
    }

    private static function time(mixed $value): ?int
    {
        if (!is_string($value) || '' === $value) {
            return null;
        }
        try {
            return new DateTimeImmutable($value)->getTimestamp();
        } catch (Exception) {
            return null;
        }
    }
}
