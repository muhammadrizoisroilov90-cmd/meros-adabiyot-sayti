<?php
declare(strict_types=1);

/**
 * Test natijalari modeli.
 *
 * Ommaviy POST orqali natija yuboriladi. Ball serverda, faol savollar
 * bo‘yicha qayta hisoblanadi — mijoz yuborgan ballga ishonilmaydi.
 */
final class TestNatija extends BaseModel
{
    /** @var string */
    protected $table = 'test_natijalari';

    /** @var array<int, string> */
    protected $fillable = [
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
    protected $searchable = ['ism'];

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

    /**
     * Natijani qabul qiladi, ballni serverda hisoblaydi va saqlaydi.
     *
     * Kutilayotgan tana:
     * {
     *   "ism": "Ali",                       // ixtiyoriy
     *   "javoblar": [                       // yoki {"1": 0, "2": 3}
     *     {"savol_id": 1, "tanlov": 0},
     *     {"savol_id": 2, "tanlov": 3}
     *   ],
     *   "sarflangan_vaqt": 42               // soniyalarda, ixtiyoriy
     * }
     */
    public function saveResult(array $payload): array
    {
        $savolModel = new TestSavol($this->db);
        $questions = $savolModel->active();

        $answersInput = array_key_exists('javoblar', $payload) ? $payload['javoblar'] : null;
        $answers = $this->normalizeAnswers($answersInput, $questions);
        $hasAnswers = $answers !== [];
        $hasLegacyScore = array_key_exists('ball', $payload) && array_key_exists('jami', $payload);

        if ($questions !== [] && $hasAnswers) {
            list($ball, $jami, $details) = $this->score($questions, $answers);
        } elseif ($hasLegacyScore) {
            $ball = (int) $payload['ball'];
            $jami = (int) $payload['jami'];

            if ($ball < 0 || $jami <= 0 || $ball > $jami) {
                throw new ApiException(
                    'validation_error',
                    'Ball va savollar soni noto‘g‘ri.',
                    422,
                    ['ball' => '0 dan katta va jami dan oshmagan bo‘lishi kerak.']
                );
            }

            $details = is_array($answersInput) ? $answersInput : [];
        } else {
            throw new ApiException(
                'validation_error',
                'Test javoblari ko‘rsatilmagan.',
                422,
                ['javoblar' => 'Har bir savol uchun tanlov yuborilishi kerak.']
            );
        }

        $ism = $this->cleanName($payload['ism'] ?? '');
        $seconds = isset($payload['sarflangan_vaqt']) ? (int) $payload['sarflangan_vaqt'] : 0;
        $seconds = max(0, min($seconds, 86400));
        $foiz = $jami > 0 ? round(($ball / $jami) * 100, 2) : 0.0;

        return $this->create([
            'ism' => $ism,
            'ball' => $ball,
            'jami' => $jami,
            'foiz' => $foiz,
            'javoblar' => $details,
            'sarflangan_vaqt' => $seconds,
        ]);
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
            $selected = array_key_exists($questionId, $answers) ? $answers[$questionId] : null;
            $isCorrect = $selected !== null && (int) $selected === $correct;

            if ($isCorrect) {
                $ball++;
            }

            $details[] = [
                'savol_id' => $questionId,
                'tanlov' => $selected,
                'togri_javob' => $correct,
                'togri' => $isCorrect,
            ];
        }

        return [$ball, count($questions), $details];
    }

    /**
     * Turli formatdagi javoblarni savol_id => tanlov ko‘rinishiga keltiradi.
     *
     * @param mixed $input
     * @param array<int, array<string, mixed>> $questions
     * @return array<int, int|null>
     */
    private function normalizeAnswers($input, array $questions): array
    {
        if (!is_array($input) || $input === []) {
            return [];
        }

        $answers = [];
        $isList = $this->isList($input);

        if ($isList) {
            $objectsOnly = true;

            foreach ($input as $item) {
                if (!is_array($item)) {
                    $objectsOnly = false;
                    break;
                }
            }

            if ($objectsOnly) {
                foreach ($input as $item) {
                    if (!array_key_exists('savol_id', $item)) {
                        continue;
                    }
                    $answers[(int) $item['savol_id']] = $this->normalizeChoice(
                        array_key_exists('tanlov', $item) ? $item['tanlov'] : null
                    );
                }
            } else {
                $index = 0;
                foreach ($input as $selected) {
                    if (!isset($questions[$index])) {
                        break;
                    }
                    $answers[(int) $questions[$index]['id']] = $this->normalizeChoice($selected);
                    $index++;
                }
            }

            return $answers;
        }

        foreach ($input as $questionId => $selected) {
            $answers[(int) $questionId] = $this->normalizeChoice($selected);
        }

        return $answers;
    }

    /**
     * @param mixed $value
     * @return int|null
     */
    private function normalizeChoice($value)
    {
        if ($value === null || $value === '') {
            return null;
        }

        if (!is_numeric($value)) {
            throw new ApiException(
                'validation_error',
                'Javob varianti noto‘g‘ri formatda.',
                422,
                ['javoblar' => 'Tanlov butun son bo‘lishi kerak.']
            );
        }

        $choice = (int) $value;

        if ($choice < 0 || $choice > 20) {
            throw new ApiException(
                'validation_error',
                'Javob varianti indeksi noto‘g‘ri.',
                422,
                ['javoblar' => 'Tanlov 0 dan katta yoki teng bo‘lishi kerak.']
            );
        }

        return $choice;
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
        $name = trim(strip_tags((string) $value));

        if ($name === '') {
            return 'Anonim';
        }

        if (function_exists('mb_substr')) {
            return mb_substr($name, 0, 80, 'UTF-8');
        }

        return substr($name, 0, 80);
    }
}
