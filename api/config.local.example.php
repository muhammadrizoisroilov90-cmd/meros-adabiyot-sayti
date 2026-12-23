<?php
declare(strict_types=1);

/**
 * MEROS API — lokal maxfiy konfiguratsiya namunasi.
 *
 * Ishlatish:
 *   1) Shu faylni `api/config.local.php` nomi bilan nusxalang
 *      (u .gitignore orqali git’ga qo‘shilmaydi).
 *   2) `admin_token` qiymatiga kamida 32 belgili tasodifiy, bo‘sh joysiz
 *      token yozing. Masalan, PowerShell’da:
 *        [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
 *      yoki PHP’da:
 *        php -r "echo bin2hex(random_bytes(32)), PHP_EOL;"
 *   3) Tokenni hech kimga oshkor qilmang va repoga qo‘shmang.
 *
 * Diqqat: `CHANGE_ME` ataylab juda qisqa — o‘zgartirilmaguncha admin
 * amallari 503 `admin_not_configured` bilan yopiq qoladi.
 */

if (!defined('MEROS_API')) {
    http_response_code(404);
    exit;
}

return [
    'admin_token' => 'CHANGE_ME',

    // Majburiy emas: standart qiymatlarni lokal ravishda almashtirish mumkin.
    // 'db' => [
    //     'host' => '127.0.0.1',
    //     'port' => 3306,
    //     'name' => 'meros',
    //     'user' => 'root',
    //     'pass' => '',
    // ],
    // 'rate_limit' => [
    //     'user_limit' => 5,
    //     'user_window' => 600,
    //     'ip_limit' => 20,
    //     'ip_window' => 600,
    // ],
];
