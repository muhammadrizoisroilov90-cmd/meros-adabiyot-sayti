<?php
declare(strict_types=1);

/**
 * MEROS API — yagona kirish nuqtasi (front controller).
 *
 * Misollar:
 *   GET    api/index.php?resource=adiblar
 *   GET    api/index.php?resource=adiblar&slug=navoiy
 *   POST   api/index.php?resource=adiblar          (X-Admin-Token)
 *   PUT    api/index.php?resource=adiblar&id=5     (X-Admin-Token)
 *   DELETE api/index.php?resource=adiblar&id=5     (X-Admin-Token)
 *   GET    api/index.php?resource=test-savollari
 *   POST   api/index.php?resource=test-natijalari
 *   GET    api/index.php?resource=test-natijalari&stats=1 (X-Admin-Token)
 *
 * Pretty URL (.htaccess yoqilgan bo‘lsa):
 *   GET api/adiblar, GET api/asarlar/5, GET api/test-savollari
 */

define('MEROS_API', true);

$config = require __DIR__ . '/bootstrap.php';

/* -------------------------------------------------------------------------
 * CORS
 * ---------------------------------------------------------------------- */
$origin = isset($_SERVER['HTTP_ORIGIN']) ? (string) $_SERVER['HTTP_ORIGIN'] : '';
$allowedOrigins = isset($config['allowed_origins']) && is_array($config['allowed_origins'])
    ? $config['allowed_origins']
    : [];
$isLocalOrigin = $origin !== '' && preg_match('#^https?://(localhost|127\.0\.0\.1)(:\d+)?$#i', $origin) === 1;

if ($origin !== '' && (in_array($origin, $allowedOrigins, true) || $isLocalOrigin)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
}

header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Admin-Token, Authorization');
header('Access-Control-Max-Age: 86400');

$method = strtoupper(isset($_SERVER['REQUEST_METHOD']) ? (string) $_SERVER['REQUEST_METHOD'] : 'GET');

if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

/* -------------------------------------------------------------------------
 * Resurs va identifikatorni aniqlash
 * ---------------------------------------------------------------------- */
$path = trim(isset($_SERVER['PATH_INFO']) ? (string) $_SERVER['PATH_INFO'] : '', '/');

if ($path !== '') {
    $segments = explode('/', $path);
    if (!isset($_GET['resource']) || $_GET['resource'] === '') {
        $_GET['resource'] = $segments[0];
    }
    if (isset($segments[1]) && $segments[1] !== '') {
        if (ctype_digit((string) $segments[1])) {
            if (!isset($_GET['id'])) {
                $_GET['id'] = $segments[1];
            }
        } elseif (!isset($_GET['slug'])) {
            $_GET['slug'] = $segments[1];
        }
    }
}

$resource = strtolower(trim(isset($_GET['resource']) ? (string) $_GET['resource'] : 'health'));
$idParam = isset($_GET['id']) ? (string) $_GET['id'] : '';
$id = ($idParam !== '' && ctype_digit($idParam)) ? (int) $idParam : null;
$slug = isset($_GET['slug']) ? trim((string) $_GET['slug']) : '';

if ($slug === '' && $idParam !== '' && $id === null) {
    $slug = $idParam;
}

try {
    $body = read_json_body($method);

    switch ($resource) {
        case '':
        case 'health':
            health_check();
            break;

        case 'adiblar':
        case 'adib':
            handle_crud(new Adib(), $method, $id, $slug, $body);
            break;

        case 'asarlar':
        case 'asar':
            handle_crud(new Asar(), $method, $id, $slug, $body);
            break;

        case 'test-savollari':
        case 'savollar':
        case 'quiz':
            handle_savollar($method, $id, $body);
            break;

        case 'test-natijalari':
        case 'natijalar':
        case 'results':
            handle_natijalar($method, $id, $body);
            break;

        case 'stats':
        case 'statistika':
            Auth::requireAdmin();
            Response::success((new TestNatija())->stats());
            break;

        default:
            Response::error(
                'not_found',
                'Noma’lum resurs: ' . $resource . '. Mavjud resurslar: adiblar, asarlar, test-savollari, test-natijalari, stats.',
                404
            );
    }
} catch (ApiException $e) {
    Response::error($e->getErrorCode(), $e->getMessage(), $e->getStatus(), $e->getDetails());
}

/* =========================================================================
 * Yordamchi funksiyalar
 * ====================================================================== */

/**
 * @return array<string, mixed>
 */
function read_json_body(string $method): array
{
    if (!in_array($method, ['POST', 'PUT', 'PATCH'], true)) {
        return [];
    }

    $raw = file_get_contents('php://input');

    if ($raw === false || trim($raw) === '') {
        return $_POST !== [] ? $_POST : [];
    }

    $contentType = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));
    $isJsonContentType = strpos($contentType, 'application/json') !== false || strpos($contentType, '+json') !== false;
    $data = json_decode($raw, true);

    if (json_last_error() !== JSON_ERROR_NONE) {
        $trimmed = ltrim($raw);
        $looksLikeJson = $trimmed !== '' && ($trimmed[0] === '{' || $trimmed[0] === '[');

        if ($isJsonContentType || $looksLikeJson) {
            throw new ApiException('invalid_json', 'So‘rov tanasi to‘g‘ri JSON emas.', 400);
        }

        $parsed = [];
        parse_str($raw, $parsed);

        if ($parsed !== []) {
            return $parsed;
        }

        throw new ApiException('invalid_json', 'So‘rov tanasi to‘g‘ri JSON emas.', 400);
    }

    if (!is_array($data)) {
        throw new ApiException('invalid_json', 'So‘rov tanasi JSON obyekt yoki massiv bo‘lishi kerak.', 400);
    }

    return $data;
}

function health_check(): void
{
    $database = 'ok';

    try {
        Database::connection()->query('SELECT 1');
    } catch (Throwable $e) {
        $database = 'error';
    }

    $payload = [
        'ok' => $database === 'ok',
        'data' => [
            'status' => $database === 'ok' ? 'ok' : 'degraded',
            'database' => $database,
            'admin_configured' => Auth::isConfigured(),
            'php' => PHP_VERSION,
            'time' => date('c'),
            'resources' => [
                'adiblar' => '/api/index.php?resource=adiblar',
                'asarlar' => '/api/index.php?resource=asarlar',
                'test-savollari' => '/api/index.php?resource=test-savollari',
                'test-natijalari' => '/api/index.php?resource=test-natijalari',
                'stats' => '/api/index.php?resource=stats',
            ],
        ],
    ];

    Response::json($payload, $database === 'ok' ? 200 : 503);
}

function handle_crud(BaseModel $model, string $method, ?int $id, string $slug, array $body): void
{
    if ($method === 'GET') {
        if ($id !== null) {
            $item = $model->find($id);
            if ($item === null) {
                Response::error('not_found', 'Yozuv topilmadi.', 404);
            }
            Response::success($item);
        }

        if ($slug !== '') {
            $item = $model->findBySlug($slug);
            if ($item === null) {
                Response::error('not_found', 'Yozuv topilmadi.', 404);
            }
            Response::success($item);
        }

        $items = $model->all($_GET);
        Response::success($items, list_meta($model, $items, $_GET));
    }

    Auth::requireAdmin();

    if ($method === 'POST') {
        Response::success($model->create($body), [], 201);
    }

    if ($method === 'PUT' || $method === 'PATCH') {
        if ($id === null) {
            Response::error('validation_error', 'Yangilash uchun id ko‘rsatilishi shart.', 422);
        }
        Response::success($model->update($id, $body));
    }

    if ($method === 'DELETE') {
        if ($id === null) {
            Response::error('validation_error', 'O‘chirish uchun id ko‘rsatilishi shart.', 422);
        }
        if (!$model->delete($id)) {
            Response::error('not_found', 'Yozuv topilmadi.', 404);
        }
        Response::success(['deleted' => true, 'id' => $id]);
    }

    Response::error('method_not_allowed', 'Bu HTTP metod qo‘llab-quvvatlanmaydi.', 405);
}

function handle_savollar(string $method, ?int $id, array $body): void
{
    $model = new TestSavol();

    if ($method === 'GET') {
        // Admin faqat haqiqiy token bilan barcha savollarni to‘liq ko‘radi.
        $showAll = !empty($_GET['all']) && Auth::check();

        if ($id !== null) {
            $item = $model->find($id);
            if ($item === null || (!$showAll && (int) $item['faol'] !== 1)) {
                Response::error('not_found', 'Savol topilmadi.', 404);
            }

            // Ommaviy javobda `togri_javob` va `izoh` test yakunigacha yashiriladi.
            Response::success($showAll ? $item : $model->toPublic($item));
        }

        if ($showAll) {
            $query = $_GET;
            $items = $model->all($query);
        } else {
            // Ommaviy so‘rovda qidiruv/tartiblash orqali izoh yoki javobni
            // bilvosita aniqlashga yo‘l qo‘ymaslik uchun faqat faol savollar.
            $query = ['faol' => 1];
            $items = array_map(static function (array $item) use ($model): array {
                return $model->toPublic($item);
            }, $model->all($query));
        }

        Response::success($items, list_meta($model, $items, $query));
    }

    Auth::requireAdmin();

    if ($method === 'POST') {
        Response::success($model->create($body), [], 201);
    }

    if ($method === 'PUT' || $method === 'PATCH') {
        if ($id === null) {
            Response::error('validation_error', 'Yangilash uchun id ko‘rsatilishi shart.', 422);
        }
        Response::success($model->update($id, $body));
    }

    if ($method === 'DELETE') {
        if ($id === null) {
            Response::error('validation_error', 'O‘chirish uchun id ko‘rsatilishi shart.', 422);
        }
        if (!$model->delete($id)) {
            Response::error('not_found', 'Savol topilmadi.', 404);
        }
        Response::success(['deleted' => true, 'id' => $id]);
    }

    Response::error('method_not_allowed', 'Bu HTTP metod qo‘llab-quvvatlanmaydi.', 405);
}

function handle_natijalar(string $method, ?int $id, array $body): void
{
    $model = new TestNatija();

    if ($method === 'POST') {
        Response::success($model->saveResult($body, client_ip()), [], 201);
    }

    Auth::requireAdmin();

    if ($method === 'GET') {
        if ($id !== null) {
            $item = $model->find($id);
            if ($item === null) {
                Response::error('not_found', 'Natija topilmadi.', 404);
            }
            Response::success($item);
        }

        if (!empty($_GET['stats'])) {
            Response::success($model->stats());
        }

        $items = $model->all($_GET);
        Response::success($items, list_meta($model, $items, $_GET));
    }

    if ($method === 'DELETE') {
        if ($id === null) {
            Response::error('validation_error', 'O‘chirish uchun id ko‘rsatilishi shart.', 422);
        }
        if (!$model->delete($id)) {
            Response::error('not_found', 'Natija topilmadi.', 404);
        }
        Response::success(['deleted' => true, 'id' => $id]);
    }

    Response::error('method_not_allowed', 'Bu HTTP metod qo‘llab-quvvatlanmaydi.', 405);
}

/**
 * Mijoz IP manzilini faqat ishonchli `REMOTE_ADDR` dan oladi.
 * `X-Forwarded-For` kabi mijoz yuboradigan sarlavhalarga ishonilmaydi.
 */
function client_ip(): string
{
    $ip = isset($_SERVER['REMOTE_ADDR']) ? trim((string) $_SERVER['REMOTE_ADDR']) : '';

    return ($ip !== '' && filter_var($ip, FILTER_VALIDATE_IP) !== false) ? $ip : '';
}

/**
 * @param array<int, array<string, mixed>> $items
 * @param array<string, mixed> $query
 * @return array<string, mixed>
 */
function list_meta(BaseModel $model, array $items, array $query): array
{
    return [
        'total' => $model->count($query),
        'count' => count($items),
        'offset' => max(0, (int) ($query['offset'] ?? 0)),
        'limit' => array_key_exists('limit', $query) ? (int) $query['limit'] : null,
    ];
}
