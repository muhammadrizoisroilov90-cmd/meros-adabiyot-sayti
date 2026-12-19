<?php
declare(strict_types=1);

/**
 * JSON javoblarni yagona formatda qaytarish.
 *
 * Muvaffaqiyat:  { "ok": true,  "data": ..., "meta": {...} }
 * Xatolik:       { "ok": false, "error": { "code": "...", "message": "..." } }
 */
final class Response
{
    private function __construct()
    {
    }

    /**
     * @param mixed $payload
     */
    public static function json($payload, int $status = 200): void
    {
        if (!headers_sent()) {
            http_response_code($status);
            header('Content-Type: application/json; charset=utf-8');
            header('X-Content-Type-Options: nosniff');
            header('Cache-Control: no-store, max-age=0');
        }

        echo json_encode(
            $payload,
            JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE
        );
        exit;
    }

    /**
     * @param mixed $data
     */
    public static function success($data = null, array $meta = [], int $status = 200): void
    {
        $payload = [
            'ok' => true,
            'data' => $data,
        ];

        if ($meta !== []) {
            $payload['meta'] = $meta;
        }

        self::json($payload, $status);
    }

    public static function error(string $code, string $message, int $status = 400, array $details = []): void
    {
        $payload = [
            'ok' => false,
            'error' => [
                'code' => $code,
                'message' => $message,
            ],
        ];

        if ($details !== []) {
            $payload['error']['details'] = $details;
        }

        self::json($payload, $status);
    }

    public static function noContent(): void
    {
        http_response_code(204);
        exit;
    }
}
