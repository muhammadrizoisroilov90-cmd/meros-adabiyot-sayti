<?php
declare(strict_types=1);

/**
 * MEROS API konfiguratsiyasi.
 *
 * Barcha qiymatlarni muhit o‘zgaruvchilari orqali berish mumkin:
 *   MEROS_DB_HOST, MEROS_DB_PORT, MEROS_DB_NAME, MEROS_DB_USER, MEROS_DB_PASS
 *   MEROS_ADMIN_TOKEN, MEROS_DEBUG, MEROS_TIMEZONE
 *
 * Diqqat: productionda MEROS_ADMIN_TOKEN ni albatta o‘zgartiring!
 */

if (!defined('MEROS_API')) {
    http_response_code(404);
    exit;
}

$allowedOrigins = array_values(array_filter(array_map('trim', explode(',', (string) (getenv('MEROS_ALLOWED_ORIGINS') ?: implode(',', [
    'http://localhost:5500',
    'http://127.0.0.1:5500',
    'http://localhost:8000',
    'http://127.0.0.1:8000',
    'http://localhost:8080',
    'http://127.0.0.1:8080',
]))))));

return [
    'db' => [
        'host' => getenv('MEROS_DB_HOST') ?: '127.0.0.1',
        'port' => (int) (getenv('MEROS_DB_PORT') ?: 3306),
        'name' => getenv('MEROS_DB_NAME') ?: 'meros',
        'user' => getenv('MEROS_DB_USER') ?: 'root',
        'pass' => getenv('MEROS_DB_PASS') ?: '',
        'charset' => 'utf8mb4',
    ],
    'admin_token' => getenv('MEROS_ADMIN_TOKEN') ?: 'meros-admin-2026',
    'allowed_origins' => $allowedOrigins,
    'timezone' => getenv('MEROS_TIMEZONE') ?: 'Asia/Tashkent',
    'debug' => filter_var(getenv('MEROS_DEBUG') ?: '0', FILTER_VALIDATE_BOOLEAN),
];
