<?php
declare(strict_types=1);

/**
 * MEROS API konfiguratsiyasi.
 *
 * Barcha qiymatlarni muhit o‘zgaruvchilari orqali berish mumkin:
 *   MEROS_DB_HOST, MEROS_DB_PORT, MEROS_DB_NAME, MEROS_DB_USER, MEROS_DB_PASS
 *   MEROS_ADMIN_TOKEN, MEROS_DEBUG, MEROS_TIMEZONE
 *   MEROS_RESULT_USER_LIMIT, MEROS_RESULT_USER_WINDOW
 *   MEROS_RESULT_IP_LIMIT, MEROS_RESULT_IP_WINDOW
 *
 * Admin token uchun standart (ochiq) qiymat YO‘Q. Uni quyidagilardan biri orqali:
 *   1) MEROS_ADMIN_TOKEN muhit o‘zgaruvchisi;
 *   2) git’ga qo‘shilmaydigan api/config.local.php fayli
 * orqali kamida 32 belgili tasodifiy token sifatida belgilang.
 */

if (!defined('MEROS_API')) {
    http_response_code(404);
    exit;
}

$allowedOrigins = array_values(array_filter(array_map('trim', explode(',', (string) (getenv('MEROS_ALLOWED_ORIGINS') ?: implode(',', [
    'http://localhost',
    'http://127.0.0.1',
    'http://localhost:5500',
    'http://127.0.0.1:5500',
    'http://localhost:8000',
    'http://127.0.0.1:8000',
    'http://localhost:8080',
    'http://127.0.0.1:8080',
]))))));

$config = [
    'db' => [
        'host' => getenv('MEROS_DB_HOST') ?: '127.0.0.1',
        'port' => (int) (getenv('MEROS_DB_PORT') ?: 3306),
        'name' => getenv('MEROS_DB_NAME') ?: 'meros',
        'user' => getenv('MEROS_DB_USER') ?: 'root',
        'pass' => getenv('MEROS_DB_PASS') ?: '',
        'charset' => 'utf8mb4',
    ],
    // Standart token yo‘q: bo‘sh qiymatda admin amallari 503 bilan yopiladi.
    'admin_token' => trim((string) (getenv('MEROS_ADMIN_TOKEN') ?: '')),
    'allowed_origins' => $allowedOrigins,
    'timezone' => getenv('MEROS_TIMEZONE') ?: 'Asia/Tashkent',
    'debug' => filter_var(getenv('MEROS_DEBUG') ?: '0', FILTER_VALIDATE_BOOLEAN),
    'rate_limit' => [
        // Bitta foydalanuvchi ID uchun urinishlar soni va oynasi (soniyalarda).
        'user_limit' => max(1, (int) (getenv('MEROS_RESULT_USER_LIMIT') ?: 5)),
        'user_window' => max(10, (int) (getenv('MEROS_RESULT_USER_WINDOW') ?: 600)),
        // Bitta IP manzil uchun urinishlar soni va oynasi.
        'ip_limit' => max(1, (int) (getenv('MEROS_RESULT_IP_LIMIT') ?: 20)),
        'ip_window' => max(10, (int) (getenv('MEROS_RESULT_IP_WINDOW') ?: 600)),
    ],
];

// Ixtiyoriy lokal konfiguratsiya (git’ga qo‘shilmaydi): api/config.local.php
$localConfigFile = __DIR__ . '/config.local.php';
if (is_file($localConfigFile)) {
    $local = require $localConfigFile;
    if (is_array($local)) {
        $config = array_replace_recursive($config, $local);
    }
}

// Admin token uchun muhit o‘zgaruvchisi lokal fayldan ustun turadi.
$envToken = trim((string) (getenv('MEROS_ADMIN_TOKEN') ?: ''));
if ($envToken !== '') {
    $config['admin_token'] = $envToken;
}

return $config;
