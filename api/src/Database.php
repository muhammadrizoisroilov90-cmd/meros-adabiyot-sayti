<?php
declare(strict_types=1);

/**
 * PDO ulanishini boshqaruvchi singleton.
 *
 * Barcha so‘rovlar prepared statement orqali bajariladi.
 */
final class Database
{
    /** @var PDO|null */
    private static $pdo = null;

    /** @var array */
    private static $config = [];

    private function __construct()
    {
    }

    public static function configure(array $config): void
    {
        self::$config = $config;
    }

    public static function connection(): PDO
    {
        if (self::$pdo instanceof PDO) {
            return self::$pdo;
        }

        $config = self::$config;

        $host = (string) ($config['host'] ?? '127.0.0.1');
        $port = (int) ($config['port'] ?? 3306);
        $name = (string) ($config['name'] ?? 'meros');
        $charset = (string) ($config['charset'] ?? 'utf8mb4');
        $user = (string) ($config['user'] ?? 'root');
        $pass = (string) ($config['pass'] ?? '');

        $dsn = sprintf(
            'mysql:host=%s;port=%d;dbname=%s;charset=%s',
            $host,
            $port,
            $name,
            $charset
        );

        try {
            self::$pdo = new PDO($dsn, $user, $pass, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
                PDO::ATTR_STRINGIFY_FETCHES => false,
            ]);

            self::$pdo->exec('SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci');
        } catch (PDOException $e) {
            throw new RuntimeException(
                'Ma’lumotlar bazasiga ulanib bo‘lmadi. database/schema.sql import qilinganini tekshiring.',
                0,
                $e
            );
        }

        return self::$pdo;
    }
}
