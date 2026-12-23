<?php

declare(strict_types=1);

namespace App\Tests\Unit\Crossing;

use App\Crossing\OffsetSummary;
use PHPUnit\Framework\TestCase;

final class OffsetSummaryTest extends TestCase
{
    public function testTooFewReportsGiveNoMedian(): void
    {
        $summary = new OffsetSummary([-270, -260, -280, -250]);
        static::assertSame([4, null], [$summary->reports, $summary->median]);
        static::assertSame([0, null], [new OffsetSummary([])->reports, new OffsetSummary([])->median]);
    }

    public function testMedianKeepsTheSignAndIgnoresOneOutlier(): void
    {
        static::assertSame(-270, new OffsetSummary([-270, -300, 120, -260, -280])->median);
        // Even count: between the two in the middle
        static::assertSame(-275, new OffsetSummary([-270, -300, 120, -260, -280, -290])->median);
    }
}
