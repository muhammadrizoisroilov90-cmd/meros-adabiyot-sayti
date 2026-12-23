<?php
declare(strict_types=1);

/**
 * Test natijalari modeli.
 *
 * Ommaviy POST orqali natija yuboriladi. Ball faqat serverda, faol savollar
 * va foydalanuvchi javoblari bo‘yicha hisoblanadi. Mijoz yuborgan `ball`,
 * `jami` yoki `foiz` maydonlari umuman o‘qilmaydi va hisobga olinmaydi.
 *
 * Har bir urinish (muvaffaqiyatli yoki xato) `test_urinishlari` jadvalida
 * qayd etiladi va foydalanuvchi UUID hamda IP manzil bo‘yicha cheklanadi.
 */
final class TestNatija extends BaseModel
{
    private const USER_ID_PATTERN = '/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i';

    /** @var string */
    protected $table = 'test_natijalari';

    /** @var array<int, string> */
    protected $fillable = [
        'foydalanuvchi_id',
        'ism',
        'ball',
        'jami',
        'foiz',
        'javoblar',
        'sarflangan_vaqt',
    ];

    /** @var array<int, string> */
    protected $jsonFields = ['javoblar'];

    /** @var array<int, string> */
    protected $arrayJsonFields = ['javoblar'];

    /** @var array<int, string> */
    protected $required = ['ball', 'jami'];

    /** @var array<int, string> */
    protected $searchable = ['ism', 'foydalanuvchi_id'];

    /** @var array<int, string> */
    protected $intFields = ['ball', 'jami', 'sarflangan_vaqt'];

    /** @var array<int, string> */
    protected $floatFields = ['foiz'];

    /** @var string */
    protected $defaultOrder = '`yaratilgan_vaqt` DESC, `id` DESC';

    /** @var int */
    protected $defaultLimit = 100;

    /** @var int */
    protected $maxLimit = 500;

    /** @var array{user_limit: int, user_window: int, ip_limit: int, ip_window: int} */
    private static $rateLimit = [
        'user_limit' => 5,
        'user_window' => 600,
        'ip_limit' => 20,
        'ip_window' => 600,
    ];

    /**
     * Urinishlar cheklovi sozlamalarini qabul qiladi (bootstrap orqali chaqiriladi).
     */
    public static function configureRateLimit(array $config): void
    {
        self::$rateLimit = [
            'user_limit' => max(1, (int) ($config['user_limit'] ?? 5)),
            'user_window' => max(10, (int) ($config['user_window'] ?? 600)),
            'ip_limit' => max(1, (int) ($config['ip_limit'] ?? 20)),
            'ip_window' => max(10, (int) ($config['ip_window'] ?? 600)),
        ];
    }

    /**
     * Natijani qabul qiladi, ballni serverda hisoblaydi va saqlaydi.
     *
     * Kutilayotgan tana:
     * {
     *   "foydalanuvchi_id": "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx",
     *   "ism": "Ali",                       // ixtiyoriy
     *   "javoblar": [                       // yoki {"1": 0, "2": 3}
     *     {"savol_id": 1, "tanlov": 0},
     *     {"savol_id": 2, "tanlov": 3}
     *   ],
     *   "sarflangan_vaqt": 42               // soniyalarda, ixtiyoriy
     * }
     *
     * Mijoz `ball`/`jami` yuborsa ham ular e’tiborga olinmaydi: ball har doim
     * faol savollar bo‘yicha qayta hisoblanadi.
     */
    public function saveResult(array $payload, string $clientIp = ''): array
    {
        $ip = $this->normalizeIp($clientIp);
        $rawUserId = array_key_exists('foydalanuvchi_id', $payload) ? $payload['foydalanuvchi_id'] : null;
        $userId = $this->normalizeUserId($rawUserId);

        $this->pruneAttempts();
        $this->assertRateLimit($userId, $ip);
        $attemptId = $this->recordAttempt($userId !== null ? $userId : '', $ip);

        if ($userId === null) {
            throw new ApiException(
                'validation_error',
                'Foydalanuvchi identifikatori noto‘g‘ri yoki ko‘rsatilmagan.',
                422,
                ['foydalanuvchi_id' => 'UUID v4 formatidagi foydalanuvchi identifikatori yuborilishi shart.']
            );
        }

        $savolModel = new TestSavol($this->db);
        $questions = $savolModel->active();

        if ($questions === []) {
            throw new ApiException(
                'test_unavailable',
                'Hozircha faol test savollari mavjud emas.',
                409
            );
        }

        // `ball`, `jami`, `foiz` mijozdan qabul qilinmaydi — javoblar shart.
        $answersInput = array_key_exists('javoblar', $payload) ? $payload['javoblar'] : null;
        $answers = $this->normalizeAnswers($answersInput, $questions);
        list($ball, $jami, $details) = $this->score($questions, $answers);

        $ism = $this->cleanName($payload['ism'] ?? '');
        $seconds = $this->normalizeSeconds($payload['sarflangan_vaqt'] ?? 0);
        $foiz = $jami > 0 ? round(($ball / $jami) * 100, 2) : 0.0;

        $saved = $this->create([
            'foydalanuvchi_id' => $userId,
            'ism' => $ism,
            'ball' => $ball,
            'jami' => $jami,
            'foiz' => $foiz,
            'javoblar' => $details,
            'sarflangan_vaqt' => $seconds,
        ]);

        $this->markAttemptSuccessful($attemptId);

        return $saved;
    }

    /**
     * Admin panel uchun umumiy statistika.
     */
    public function stats(): array
    {
        $summary = $this->db->query('SELECT * FROM v_test_statistika')->fetch();

        if (!is_array($summary)) {
            $summary = [];
        }

        $today = $this->db->query(
            'SELECT COUNT(*) FROM test_natijalari WHERE DATE(yaratilgan_vaqt) = CURDATE()'
        )->fetchColumn();

        $week = $this->db->query(
            'SELECT COUNT(*) FROM test_natijalari '
            . 'WHERE yaratilgan_vaqt >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)'
        )->fetchColumn();

        $leaders = $this->db->query(
            'SELECT ism, MAX(ball) AS eng_yaxshi_ball, COUNT(*) AS urinishlar '
            . 'FROM test_natijalari GROUP BY ism ORDER BY eng_yaxshi_ball DESC, urinishlar DESC LIMIT 5'
        )->fetchAll();

        return [
            'urinishlar' => (int) ($summary['urinishlar'] ?? 0),
            'ortacha_ball' => (float) ($summary['ortacha_ball'] ?? 0),
            'ortacha_foiz' => (float) ($summary['ortacha_foiz'] ?? 0),
            'eng_yaxshi_ball' => (int) ($summary['eng_yaxshi_ball'] ?? 0),
            'eng_past_ball' => (int) ($summary['eng_past_ball'] ?? 0),
            'savollar_soni' => (int) ($summary['savollar_soni'] ?? 0),
            'bugun' => (int) $today,
            'oxirgi_7_kun' => (int) $week,
            'yetakchilar' => array_map(static function (array $row): array {
                return [
                    'ism' => (string) $row['ism'],
                    'eng_yaxshi_ball' => (int) $row['eng_yaxshi_ball'],
                    'urinishlar' => (int) $row['urinishlar'],
                ];
            }, $leaders ?: []),
        ];
    }

    /**
     * @return array{0: string, 1: array<string, mixed>}
     */
    protected function buildFilters(array $query): array
    {
        list($where, $params) = parent::buildFilters($query);
        $clauses = [];

        if (!empty($query['from']) && preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) $query['from'])) {
            $clauses[] = 'DATE(`yaratilgan_vaqt`) >= :from';
            $params[':from'] = (string) $query['from'];
        }

        if (!empty($query['to']) && preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) $query['to'])) {
            $clauses[] = 'DATE(`yaratilgan_vaqt`) <= :to';
            $params[':to'] = (string) $query['to'];
        }

        if ($clauses !== []) {
            $where .= ($where === '' ? ' WHERE ' : ' AND ') . implode(' AND ', $clauses);
        }

        return [$where, $params];
    }

    /**
     * @param array<int, array<string, mixed>> $questions
     * @param array<int, int|null> $answers savol_id => tanlov
     * @return array{0: int, 1: int, 2: array<int, array<string, mixed>>}
     */
    private function score(array $questions, array $answers): array
    {
        $ball = 0;
        $details = [];

        foreach ($questions as $question) {
            $questionId = (int) $question['id'];
            $correct = (int) $question['togri_javob'];
            $variants = isset($question['variantlar']) && is_array($question['variantlar'])
                ? array_values(array_map('strval', $question['variantlar']))
                : [];
            $selected = array_key_exists($questionId, $answers) ? $answers[$questionId] : null;
            $isCorrect = $selected !== null && $selected === $correct;

            if ($isCorrect) {
                $ball++;
            }

            $details[] = [
                'savol_id' => $questionId,
                'savol' => (string) ($question['savol'] ?? ''),
                'variantlar' => $variants,
                'tanlov' => $selected,
                'togri_javob' => $correct,
                'togri' => $isCorrect,
                'izoh' => isset($question['izoh']) && $question['izoh'] !== null ? (string) $question['izoh'] : '',
            ];
        }

        return [$ball, count($questions), $details];
    }

    /**
     * Turli formatdagi javoblarni savol_id => tanlov ko‘rinishiga keltiradi
     * va barcha ID, takrorlar hamda indekslarni qat’iy tekshiradi.
     *
     * @param mixed $input
     * @param array<int, array<string, mixed>> $questions
     * @return array<int, int|null>
     */
    private function normalizeAnswers($input, array $questions): array
    {
        if (!is_array($input) || $input === []) {
            throw $this->answerError('Test javoblari ko‘rsatilmagan.');
        }

        $questionMap = [];
        $orderedIds = [];

        foreach ($questions as $question) {
            $questionId = (int) $question['id'];
            $variants = isset($question['variantlar']) && is_array($question['variantlar'])
                ? array_values($question['variantlar'])
                : [];
            $questionMap[$questionId] = count($variants);
            $orderedIds[] = $questionId;
        }

        $answers = [];

        if ($this->isList($input)) {
            $allArrays = true;
            $allScalars = true;

            foreach ($input as $item) {
                if (is_array($item)) {
                    $allScalars = false;
                } else {
                    $allArrays = false;
                }
            }

            if ($allArrays) {
                foreach ($input as $item) {
                    if (!array_key_exists('savol_id', $item) || !array_key_exists('tanlov', $item)) {
                        throw $this->answerError('Har bir javob savol_id va tanlov maydonlarini o‘z ichiga olishi kerak.');
                    }

                    $questionId = $this->normalizeQuestionId($item['savol_id']);

                    if (!array_key_exists($questionId, $questionMap)) {
                        throw $this->answerError('Noto‘g‘ri yoki faol bo‘lmagan savol ID: ' . $questionId . '.');
                    }

                    if (array_key_exists($questionId, $answers)) {
                        throw $this->answerError('Bir savol uchun javob takrorlangan: ' . $questionId . '.');
                    }

                    $answers[$questionId] = $this->normalizeChoice(
                        $item['tanlov'],
                        $questionMap[$questionId],
                        $questionId
                    );
                }
            } elseif ($allScalars) {
                if (count($input) > count($orderedIds)) {
                    throw $this->answerError('Javoblar soni faol savollar sonidan oshib ketdi.');
                }

                foreach (array_values($input) as $index => $selected) {
                    $questionId = $orderedIds[$index];
                    $answers[$questionId] = $this->normalizeChoice($selected, $questionMap[$questionId], $questionId);
                }
            } else {
                throw $this->answerError('Javoblar formati aralash yoki noto‘g‘ri.');
            }
        } else {
            foreach ($input as $rawQuestionId => $selected) {
                $questionId = $this->normalizeQuestionId($rawQuestionId);

                if (!array_key_exists($questionId, $questionMap)) {
                    throw $this->answerError('Noto‘g‘ri yoki faol bo‘lmagan savol ID: ' . $questionId . '.');
                }

                if (array_key_exists($questionId, $answers)) {
                    throw $this->answerError('Bir savol uchun javob takrorlangan: ' . $questionId . '.');
                }

                $answers[$questionId] = $this->normalizeChoice($selected, $questionMap[$questionId], $questionId);
            }
        }

        $hasChosen = false;
        foreach ($answers as $choice) {
            if ($choice !== null) {
                $hasChosen = true;
                break;
            }
        }

        if (!$hasChosen) {
            throw $this->answerError('Kamida bitta savolga javob tanlanishi kerak.');
        }

        return $answers;
    }

    /**
     * Savol ID faqat musbat butun son yoki shunday sonning matni bo‘lishi mumkin.
     *
     * @param mixed $value
     */
    private function normalizeQuestionId($value): int
    {
        if (is_int($value)) {
            $questionId = $value;
        } elseif (is_string($value) && preg_match('/^[1-9]\d*$/', $value) === 1) {
            $questionId = (int) $value;
        } else {
            throw $this->answerError('Savol ID musbat butun son bo‘lishi kerak.');
        }

        if ($questionId <= 0) {
            throw $this->answerError('Savol ID musbat butun son bo‘lishi kerak.');
        }

        return $questionId;
    }

    /**
     * Tanlovni qat’iy tekshiradi: kasr sonlar, mantiqiy qiymatlar va noto‘g‘ri
     * matnlar rad etiladi; indeks savolning haqiqiy variantlari sonidan oshmaydi.
     *
     * @param mixed $value
     * @return int|null
     */
    private function normalizeChoice($value, int $variantCount, int $questionId)
    {
        if ($value === null || $value === '') {
            return null;
        }

        if (is_int($value)) {
            $choice = $value;
        } elseif (is_string($value) && preg_match('/^(0|[1-9]\d*)$/', $value) === 1) {
            $choice = (int) $value;
        } else {
            throw new ApiException(
                'validation_error',
                'Javob varianti noto‘g‘ri formatda.',
                422,
                ['javoblar' => 'Savol #' . $questionId . ': tanlov butun son bo‘lishi kerak (kasr son yoki matn mumkin emas).']
            );
        }

        if ($choice < 0 || $choice >= $variantCount) {
            $max = max(0, $variantCount - 1);
            throw new ApiException(
                'validation_error',
                'Javob varianti indeksi noto‘g‘ri.',
                422,
                ['javoblar' => 'Savol #' . $questionId . ': tanlov 0 va ' . $max . ' oralig‘ida bo‘lishi kerak.']
            );
        }

        return $choice;
    }

    /**
     * @param mixed $value
     * @return string|null
     */
    private function normalizeUserId($value)
    {
        if (!is_string($value) || preg_match(self::USER_ID_PATTERN, $value) !== 1) {
            return null;
        }

        return strtolower($value);
    }

    private function normalizeIp(string $ip): string
    {
        $ip = trim($ip);

        if ($ip === '' || filter_var($ip, FILTER_VALIDATE_IP) === false) {
            return '';
        }

        return $ip;
    }

    private function pruneAttempts(): void
    {
        $maxWindow = max((int) self::$rateLimit['user_window'], (int) self::$rateLimit['ip_window']);
        $sql = 'DELETE FROM `test_urinishlari` '
            . 'WHERE `yaratilgan_vaqt` < DATE_SUB(NOW(), INTERVAL ' . $maxWindow . ' SECOND)';
        $this->db->exec($sql);
    }

    private function assertRateLimit(?string $userId, string $ip): void
    {
        $userLimit = (int) self::$rateLimit['user_limit'];
        $userWindow = (int) self::$rateLimit['user_window'];
        $ipLimit = (int) self::$rateLimit['ip_limit'];
        $ipWindow = (int) self::$rateLimit['ip_window'];

        $retryAfter = 0;

        if ($userId !== null && $this->recentAttemptCount('foydalanuvchi_id', $userId, $userWindow) >= $userLimit) {
            $retryAfter = max($retryAfter, $userWindow);
        }

        if ($ip !== '' && $this->recentAttemptCount('ip_manzil', $ip, $ipWindow) >= $ipLimit) {
            $retryAfter = max($retryAfter, $ipWindow);
        }

        if ($retryAfter > 0) {
            if (!headers_sent()) {
                header('Retry-After: ' . $retryAfter);
            }

            throw new ApiException(
                'rate_limited',
                'Juda ko‘p urinish yuborildi. Iltimos, birozdan so‘ng qayta urinib ko‘ring.',
                429,
                ['retry_after' => $retryAfter]
            );
        }
    }

    private function recentAttemptCount(string $column, string $value, int $window): int
    {
        if (!in_array($column, ['foydalanuvchi_id', 'ip_manzil'], true)) {
            throw new InvalidArgumentException('Ruxsat etilmagan ustun.');
        }

        $window = max(1, $window);
        $sql = 'SELECT COUNT(*) FROM `test_urinishlari` '
            . 'WHERE `' . $column . '` = :value '
            . 'AND `yaratilgan_vaqt` >= DATE_SUB(NOW(), INTERVAL ' . $window . ' SECOND)';
        $stmt = $this->db->prepare($sql);
        $stmt->bindValue(':value', $value, PDO::PARAM_STR);
        $stmt->execute();

        return (int) $stmt->fetchColumn();
    }

    private function recordAttempt(string $userId, string $ip): int
    {
        $stmt = $this->db->prepare(
            'INSERT INTO `test_urinishlari` (`foydalanuvchi_id`, `ip_manzil`, `muvaffaqiyatli`) '
            . 'VALUES (:user_id, :ip, 0)'
        );
        $stmt->bindValue(':user_id', $userId, PDO::PARAM_STR);
        $stmt->bindValue(':ip', $ip, PDO::PARAM_STR);
        $stmt->execute();

        return (int) $this->db->lastInsertId();
    }

    private function markAttemptSuccessful(int $attemptId): void
    {
        $stmt = $this->db->prepare('UPDATE `test_urinishlari` SET `muvaffaqiyatli` = 1 WHERE `id` = :id');
        $stmt->bindValue(':id', $attemptId, PDO::PARAM_INT);
        $stmt->execute();
    }

    private function answerError(string $message): ApiException
    {
        return new ApiException('validation_error', $message, 422, ['javoblar' => $message]);
    }

    /**
     * @param mixed $value
     */
    private function normalizeSeconds($value): int
    {
        if (!is_numeric($value) || is_bool($value)) {
            return 0;
        }

        $seconds = (int) $value;

        return max(0, min($seconds, 86400));
    }

    private function isList(array $value): bool
    {
        if ($value === []) {
            return true;
        }

        return array_keys($value) === range(0, count($value) - 1);
    }

    private function cleanName($value): string
    {
        $name = is_scalar($value) ? trim(strip_tags((string) $value)) : '';

        if ($name === '') {
            return 'Anonim';
        }

        if (function_exists('mb_substr')) {
            return mb_substr($name, 0, 80, 'UTF-8');
        }

        return substr($name, 0, 80);
    }
}
