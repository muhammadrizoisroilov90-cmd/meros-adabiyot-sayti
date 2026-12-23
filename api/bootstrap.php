<?php
declare(strict_types=1);

/**
 * MEROS API — bootstrap.
 *
 * Konfiguratsiyani yuklaydi, classlarni avtomatik yuklaydi,
 * vaqt zonasini o‘rnatadi va kutilmagan xatoliklarni JSON ko‘rinishida qaytaradi.
 */

if (!defined('MEROS_API')) {
    http_response_code(404);
    exit;
}

$config = require __DIR__ . '/config.php';

spl_autoload_register(static function (string $class): void {
    $file = __DIR__ . '/src/' . $class . '.php';
    if (is_file($file)) {
        require $file;
    }
});

ini_set('display_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);

// Vaqt zonasi: PHP timezone identifikatori (masalan, Asia/Tashkent) yoki
// +05:00 / +0500 ko‘rinishidagi offset. Noto‘g‘ri qiymatda UTC ga tushadi.
$timezone = trim((string) ($config['timezone'] ?? 'Asia/Tashkent'));
if ($timezone === '') {
    $timezone = 'UTC';
}

if (@date_default_timezone_set($timezone) === false) {
    $resolved = 'UTC';

    if (preg_match('/^([+-])(\d{1,2})(?::?(\d{2}))?$/', $timezone, $matches) === 1) {
        $minutes = (int) $matches[2] * 60 + (isset($matches[3]) ? (int) $matches[3] : 0);
        $seconds = ($matches[1] === '-' ? -1 : 1) * $minutes * 60;
        $name = timezone_name_from_abbr('', $seconds, 0);

        if (is_string($name) && $name !== '') {
            $resolved = $name;
        }
    }

    date_default_timezone_set($resolved);
}

Database::configure($config['db']);
Auth::configure($config);
TestNatija::configureRateLimit(isset($config['rate_limit']) && is_array($config['rate_limit']) ? $config['rate_limit'] : []);

set_exception_handler(static function (Throwable $e) use ($config): void {
    error_log('[MEROS API] ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());

    if ($e instanceof ApiException) {
        Response::error($e->getErrorCode(), $e->getMessage(), $e->getStatus(), $e->getDetails());
    }

    $message = !empty($config['debug'])
        ? $e->getMessage()
        : 'Serverda kutilmagan xatolik yuz berdi.';

    Response::error('server_error', $message, 500);
});

return $config;
