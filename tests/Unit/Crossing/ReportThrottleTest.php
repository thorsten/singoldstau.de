<?php

declare(strict_types=1);

namespace App\Tests\Unit\Crossing;

use App\Crossing\Edge;
use App\Crossing\ReportThrottle;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Cache\Adapter\ArrayAdapter;
use Symfony\Component\Cache\Adapter\FilesystemAdapter;
use Symfony\Component\Clock\MockClock;
use Symfony\Component\Filesystem\Filesystem;
use Symfony\Component\Finder\Finder;

final class ReportThrottleTest extends TestCase
{
    public function testOneReportPerAddressAndNoAddressOnDisk(): void
    {
        $directory = sys_get_temp_dir() . '/singoldstau-throttle-' . bin2hex(random_bytes(4));
        $throttle = new ReportThrottle(new FilesystemAdapter('', 0, $directory), 'secret', 1, 1);
        try {
            static::assertTrue($throttle->allows('192.0.2.1', Edge::Close));
            static::assertFalse($throttle->allows('192.0.2.1', Edge::Close));
            static::assertTrue($throttle->allows('192.0.2.2', Edge::Close));
            foreach (new Finder()->files()->in($directory) as $file) {
                static::assertStringNotContainsString('192.0.2', $file->getContents());
            }

            usleep(2_100_000);
            // Expired entries are gone, only the two of the new report are left (pause and edge)
            static::assertTrue($throttle->allows('192.0.2.1', Edge::Close));
            static::assertCount(2, new Finder()->files()->in($directory));
        } finally {
            new Filesystem()->remove($directory);
        }
    }

    public function testTheSameEdgeAgainHasToWaitUntilTheFirstReportNoLongerCounts(): void
    {
        $clock = new MockClock('2026-12-23 12:00:00');
        $throttle = new ReportThrottle(new ArrayAdapter(clock: $clock), 'secret', 20, 240);

        static::assertTrue($throttle->allows('192.0.2.1', Edge::Close));
        $clock->sleep(21);
        // One connection alone must not look like two people who agree
        static::assertFalse($throttle->allows('192.0.2.1', Edge::Close));
        static::assertTrue($throttle->allows('192.0.2.1', Edge::Open));
        // The refused report did not start a new pause
        static::assertTrue($throttle->allows('192.0.2.2', Edge::Close));
        $clock->sleep(220);
        static::assertTrue($throttle->allows('192.0.2.1', Edge::Close));
    }

    public function testAnIpv6ConnectionIsItsWholeNetwork(): void
    {
        $throttle = new ReportThrottle(new ArrayAdapter(), 'secret', 20, 240);

        static::assertTrue($throttle->allows('2001:db8:1:2:aaaa::1', Edge::Close));
        // Devices pick new addresses inside their /64 whenever they like
        static::assertFalse($throttle->allows('2001:db8:1:2:bbbb::2', Edge::Close));
        static::assertTrue($throttle->allows('2001:db8:1:3::1', Edge::Close));
    }
}
