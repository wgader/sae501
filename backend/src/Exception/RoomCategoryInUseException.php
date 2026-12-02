<?php

declare(strict_types=1);

namespace App\Exception;

final class RoomCategoryInUseException extends \RuntimeException
{
    public function __construct(public readonly int $roomCount)
    {
        parent::__construct('Cette typologie est utilisée par une ou plusieurs salles.');
    }
}
