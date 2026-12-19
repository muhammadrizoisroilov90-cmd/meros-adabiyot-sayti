<?php
declare(strict_types=1);

/**
 * API uchun boshqariladigan xatolik.
 *
 * Router ushbu xatolikni ushlab, tegishli HTTP status va JSON javob qaytaradi.
 */
final class ApiException extends RuntimeException
{
    /** @var string */
    private $errorCode;

    /** @var int */
    private $status;

    /** @var array */
    private $details;

    public function __construct(string $errorCode, string $message, int $status = 400, array $details = [])
    {
        parent::__construct($message);
        $this->errorCode = $errorCode;
        $this->status = $status;
        $this->details = $details;
    }

    public function getErrorCode(): string
    {
        return $this->errorCode;
    }

    public function getStatus(): int
    {
        return $this->status;
    }

    public function getDetails(): array
    {
        return $this->details;
    }
}
