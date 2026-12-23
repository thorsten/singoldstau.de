<?php

declare(strict_types=1);

namespace App\Crossing;

/**
 * Where a train goes. The crossing lies just south of the platforms, so this decides the order: towards Augsburg the
 * train crosses first and stops then, towards Buchloe it stops first and crosses then.
 * Values as in the board of Singoldtakt.
 */
enum Direction: string
{
    case Augsburg = 'augsburg';
    case South = 'sued';
}
