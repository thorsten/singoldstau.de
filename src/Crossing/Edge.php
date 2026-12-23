<?php

declare(strict_types=1);

namespace App\Crossing;

/** What a report says about the barrier */
enum Edge: string
{
    case Close = 'close';
    case Open = 'open';
}
