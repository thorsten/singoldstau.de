<?php

declare(strict_types=1);

namespace App\Board;

use App\Crossing\Train;
use Symfony\Component\Cache\Adapter\AdapterInterface;
use Symfony\Component\Clock\ClockInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Contracts\Cache\CacheInterface;
use Symfony\Contracts\Cache\ItemInterface;

/**
 * The current board. However many visitors there are, Singoldtakt gets at most one request per minute, also while it
 * is down. Then the last good board stays, and the page says how old it is.
 */
final readonly class BoardProvider
{
    /** Trains that just left the board are kept this long: towards Buchloe the barrier is still down then */
    private const int KEEP_DEPARTED = 300;
    /** The board drops a train a little before its departure, because it knows full minutes only */
    private const int LEAD = 60;

    public function __construct(
        private BoardClient $client,
        #[Autowire(service: 'cache.board')]
        private AdapterInterface&CacheInterface $cache,
        private ClockInterface $clock,
        #[Autowire('%app.board.ttl%')]
        private int $ttl,
    ) {}

    public function board(): Board
    {
        return $this->cache->get('current', function (ItemInterface $item): Board {
            $item->expiresAfter($this->ttl);

            return $this->refresh();
        });
    }

    private function refresh(): Board
    {
        $item = $this->cache->getItem('last-good');
        $value = $item->isHit() ? $item->get() : null;
        $last = $value instanceof Board ? $value : new Board();
        $fresh = $this->client->fetch();
        if (null === $fresh) {
            return $last;
        }

        $now = $this->clock->now()->getTimestamp();
        // An answer can carry old data: then the board is as old as that, so the page can say so. Never younger than
        // our own request, should the clock of Singoldtakt be ahead
        $board = new Board(min($now, $fresh->fetchedAt ?? $now), self::merge($fresh->trains, $last->trains, $now));
        $this->cache->save($item->set($board));

        return $board;
    }

    /**
     * @param list<Train> $fresh
     * @param list<Train> $known
     *
     * @return list<Train>
     */
    private static function merge(array $fresh, array $known, int $now): array
    {
        $trains = [];
        foreach ($known as $train) {
            $departure = $train->departure();
            if ($departure <= ($now + self::LEAD) && $departure > ($now - self::KEEP_DEPARTED)) {
                $trains[$train->key()] = $train;
            }
        }
        foreach ($fresh as $train) {
            $trains[$train->key()] = $train;
        }

        return array_values($trains);
    }
}
