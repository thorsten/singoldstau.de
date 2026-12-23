<?php

declare(strict_types=1);

namespace App\Tests\Unit\Crossing;

use App\Crossing\Accuracy;
use PHPUnit\Framework\TestCase;

final class AccuracyTest extends TestCase
{
    public function testTooFewReportsGiveNoNumber(): void
    {
        $accuracy = new Accuracy([10, -20, 30, -40]);
        static::assertSame([4, null], [$accuracy->reports, $accuracy->medianError]);
        static::assertSame([0, null], [new Accuracy([])->reports, new Accuracy([])->medianError]);
    }

    public function testEarlyAndLateCountAlikeAndOneOutlierChangesLittle(): void
    {
        static::assertSame(30, new Accuracy([-30, 10, 240, -20, 40])->medianError);
        // Even count: between the two in the middle
        static::assertSame(25, new Accuracy([-30, 10, 240, -20, 40, 5])->medianError);
    }
}
