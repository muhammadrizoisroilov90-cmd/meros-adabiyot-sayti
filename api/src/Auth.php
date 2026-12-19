<?php
declare(strict_types=1);

/**
 * Admin yozuv amallarini himoyalash.
 *
 * Token `X-Admin-Token` sarlavhasi, `Authorization: Bearer ...` yoki
 * `?token=...` orqali berilishi mumkin. Taqqoslash vaqt-bardosh (hash_equals).
 */
final class Auth
{
    /** @var string */
    private static $expectedToken = '';

    private function __construct()
    {
    }

    public static function configure(array $config): void
    {
        self::$expectedToken = (string) ($config['admin_token'] ?? '');
    }

    public static function tokenFromRequest(): string
    {
        if (!empty($_SERVER['HTTP_X_ADMIN_TOKEN'])) {
            return trim((string) $_SERVER['HTTP_X_ADMIN_TOKEN']);
        }

        if (!empty($_SERVER['HTTP_AUTHORIZATION'])) {
            $header = trim((string) $_SERVER['HTTP_AUTHORIZATION']);
            if (stripos($header, 'Bearer ') === 0) {
                return trim(substr($header, 7));
            }
        }

        if (!empty($_GET['token'])) {
            return trim((string) $_GET['token']);
        }

        return '';
    }

    public static function check(): bool
    {
        $given = self::tokenFromRequest();

        return self::$expectedToken !== ''
            && $given !== ''
            && hash_equals(self::$expectedToken, $given);
    }

    public static function requireAdmin(): void
    {
        if (!self::check()) {
            Response::error(
                'unauthorized',
                'Admin token noto‘g‘ri yoki ko‘rsatilmagan.',
                401
            );
        }
    }
}
