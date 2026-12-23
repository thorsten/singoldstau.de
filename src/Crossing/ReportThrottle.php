<?php

declare(strict_types=1);

namespace App\Crossing;

use Psr\Cache\CacheItemPoolInterface;
use SensitiveParameter;
use Symfony\Component\Cache\PruneableInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * One report per connection every few seconds, and the same edge only once for as long as a report counts on the page:
 * there two reports that agree change the display for everyone, so they must come from two connections. Only keyed
 * hashes of the address are kept, in the cache and never next to the report, so the reports in the database stay
 * anonymous.
 */
final readonly class ReportThrottle
{
    public function __construct(
        #[Autowire(service: 'cache.throttle')]
        private CacheItemPoolInterface $cache,
        #[Autowire('%kernel.secret%')]
        #[SensitiveParameter]
        private string $secret,
        #[Autowire('%app.report.throttle%')]
        private int $seconds,
        #[Autowire('%app.report.repeat%')]
        private int $repeatSeconds,
    ) {}

    public function allows(string $address, Edge $edge): bool
    {
        $connection = self::connection($address);
        $pause = $this->cache->getItem($this->key($connection));
        $repeat = $this->cache->getItem($this->key($connection . ' ' . $edge->value));
        if ($pause->isHit() || $repeat->isHit()) {
            return false;
        }
        // The filesystem keeps expired entries until someone removes them
        if ($this->cache instanceof PruneableInterface) {
            $this->cache->prune();
        }
        $this->cache->save($pause->set(true)->expiresAfter($this->seconds));
        $this->cache->save($repeat->set(true)->expiresAfter($this->repeatSeconds));

        return true;
    }

    /** IPv6 devices change their address inside their network at will, so there the /64 is the connection */
    private static function connection(string $address): string
    {
        if (false === filter_var($address, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6)) {
            return $address;
        }
        $packed = (string) inet_pton($address);
        // IPv4 written as IPv6 (::ffff:192.0.2.1) shares its first half with every other such address
        if (str_starts_with($packed, str_repeat("\0", 10) . "\xff\xff")) {
            return $address;
        }

        return bin2hex(substr($packed, 0, 8));
    }

    private function key(string $value): string
    {
        return hash_hmac('sha256', $value, $this->secret);
    }
}
