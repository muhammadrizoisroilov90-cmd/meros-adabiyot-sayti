<?php
declare(strict_types=1);

/**
 * Admin yozuv amallarini himoyalash.
 *
 * Token faqat `X-Admin-Token` sarlavhasi yoki `Authorization: Bearer ...`
 * orqali beriladi (URL’dagi `?token=` qabul qilinmaydi). Taqqoslash
 * vaqt-bardosh (hash_equals) orqali amalga oshiriladi.
 *
 * Xavfsizlik: standart (ochiq) token ishlatilmaydi. Token kamida 32 belgi
 * bo‘lishi shart; aks holda admin amallari 503 `admin_not_configured` bilan
 * butunlay yopiladi.
 */
final class Auth
{
    private const MIN_TOKEN_LENGTH = 32;

    /** @var string */
    private static $expectedToken = '';

    /** @var bool */
    private static $configured = false;

    /** @var string */
    private static $configurationError = '';

    private function __construct()
    {
    }

    public static function configure(array $config): void
    {
        $token = trim((string) ($config['admin_token'] ?? ''));

        self::$expectedToken = '';
        self::$configured = false;
        self::$configurationError = '';

        if ($token === '') {
            self::$configurationError = 'Admin token sozlanmagan. MEROS_ADMIN_TOKEN muhit o‘zgaruvchisini yoki api/config.local.php faylini belgilang.';
            return;
        }

        if (strlen($token) < self::MIN_TOKEN_LENGTH) {
            self::$configurationError = 'Admin token juda qisqa. Kamida ' . self::MIN_TOKEN_LENGTH . ' belgili tasodifiy token kiriting.';
            return;
        }

        if (preg_match('/\s/', $token) === 1) {
            self::$configurationError = 'Admin token bo‘sh joylar yoki satr ko‘chirishlarni o‘z ichiga olmasligi kerak.';
            return;
        }

        self::$expectedToken = $token;
        self::$configured = true;
    }

    public static function isConfigured(): bool
    {
        return self::$configured;
    }

    public static function configurationError(): string
    {
        return self::$configurationError;
    }

    public static function tokenFromRequest(): string
    {
        $adminHeader = self::headerValue('X-Admin-Token');
        if ($adminHeader !== '') {
            return $adminHeader;
        }

        $authorization = self::headerValue('Authorization');
        if ($authorization !== '' && stripos($authorization, 'Bearer ') === 0) {
            return trim(substr($authorization, 7));
        }

        return '';
    }

    /**
     * Sarlavhani turli SAPI’larda (Apache mod_php, CGI/FPM, PHP built-in) oladi.
     * Ba’zi Apache sozlamalarida `Authorization` `$_SERVER`ga tushmaydi,
     * shuning uchun `getallheaders()` orqali ham tekshiramiz.
     */
    private static function headerValue(string $name): string
    {
        $serverKey = 'HTTP_' . strtoupper(str_replace('-', '_', $name));

        if (!empty($_SERVER[$serverKey])) {
            return trim((string) $_SERVER[$serverKey]);
        }

        if ($name === 'Authorization' && !empty($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
            return trim((string) $_SERVER['REDIRECT_HTTP_AUTHORIZATION']);
        }

        if (function_exists('getallheaders')) {
            $headers = getallheaders();
            if (is_array($headers)) {
                foreach ($headers as $headerName => $value) {
                    if (strcasecmp((string) $headerName, $name) === 0 && is_scalar($value)) {
                        return trim((string) $value);
                    }
                }
            }
        }

        return '';
    }

    public static function check(): bool
    {
        if (!self::$configured) {
            return false;
        }

        $given = self::tokenFromRequest();

        return $given !== '' && hash_equals(self::$expectedToken, $given);
    }

    public static function requireAdmin(): void
    {
        if (!self::$configured) {
            Response::error(
                'admin_not_configured',
                self::$configurationError !== '' ? self::$configurationError : 'Admin token sozlanmagan.',
                503
            );
        }

        if (!self::check()) {
            Response::error(
                'unauthorized',
                'Admin token noto‘g‘ri yoki ko‘rsatilmagan.',
                401
            );
        }
    }
}
