<?php

declare(strict_types=1);

namespace DesignLila\Support;

use RuntimeException;

final class MailDeliveryException extends RuntimeException
{
    public function __construct(string $message, ?\Throwable $previous = null)
    {
        parent::__construct($message, 0, $previous);
    }
}
