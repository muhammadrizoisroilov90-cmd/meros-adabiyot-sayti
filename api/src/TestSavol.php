<?php
declare(strict_types=1);

/**
 * Test savollari modeli.
 *
 * `variantlar` — JSON massiv (kamida 2 ta variant),
 * `togri_javob` — to‘g‘ri variantning 0 dan boshlanuvchi indeksi.
 */
final class TestSavol extends BaseModel
{
    /** @var string */
    protected $table = 'test_savollari';

    /** @var array<int, string> */
    protected $fillable = [
        'savol',
        'variantlar',
        'togri_javob',
        'izoh',
        'tartib',
        'faol',
    ];

    /** @var array<int, string> */
    protected $jsonFields = ['variantlar'];

    /** @var array<int, string> */
    protected $arrayJsonFields = ['variantlar'];

    /** @var array<int, string> */
    protected $required = ['savol', 'variantlar', 'togri_javob'];

    /** @var array<int, string> */
    protected $searchable = ['savol', 'izoh'];

    /** @var array<int, string> */
    protected $intFields = ['togri_javob', 'tartib', 'faol'];

    /** @var string */
    protected $defaultOrder = '`tartib` ASC, `id` ASC';

    /**
     * Faqat faol savollarni qaytaradi (ommaviy test uchun).
     */
    public function active(): array
    {
        return $this->all(['faol' => 1]);
    }

    /**
     * Ommaviy API uchun xavfsiz ko‘rinish: to‘g‘ri javob va izoh
     * test yakunigacha (natija POST qilinmaguncha) oshkor qilinmaydi.
     *
     * @param array<string, mixed> $item
     * @return array<string, mixed>
     */
    public function toPublic(array $item): array
    {
        $variants = isset($item['variantlar']) && is_array($item['variantlar'])
            ? array_values(array_map('strval', $item['variantlar']))
            : [];

        return [
            'id' => isset($item['id']) ? (int) $item['id'] : 0,
            'savol' => (string) ($item['savol'] ?? ''),
            'variantlar' => $variants,
            'tartib' => isset($item['tartib']) ? (int) $item['tartib'] : 0,
        ];
    }

    /**
     * Qisman yangilashda `variantlar` va `togri_javob` juftligini saqlab qoladi,
     * shunda indeks har doim joriy variantlar soniga nisbatan tekshiriladi.
     */
    public function update(int $id, array $data): array
    {
        $existing = $this->find($id);

        if ($existing === null) {
            throw new ApiException('not_found', 'Savol topilmadi.', 404);
        }

        if (array_key_exists('variantlar', $data) && !array_key_exists('togri_javob', $data)) {
            $data['togri_javob'] = (int) $existing['togri_javob'];
        } elseif (array_key_exists('togri_javob', $data) && !array_key_exists('variantlar', $data)) {
            $data['variantlar'] = $existing['variantlar'];
        }

        return parent::update($id, $data);
    }

    /**
     * @return array{0: string, 1: array<string, mixed>}
     */
    protected function buildFilters(array $query): array
    {
        list($where, $params) = parent::buildFilters($query);
        $clauses = [];

        if (isset($query['faol']) && $query['faol'] !== '') {
            $clauses[] = '`faol` = :faol';
            $params[':faol'] = (int) $query['faol'] === 1 ? 1 : 0;
        }

        if ($clauses !== []) {
            $where .= ($where === '' ? ' WHERE ' : ' AND ') . implode(' AND ', $clauses);
        }

        return [$where, $params];
    }

    protected function beforeSave(array $record, bool $creating): array
    {
        if (array_key_exists('variantlar', $record)) {
            $variants = json_decode((string) $record['variantlar'], true);

            if (!is_array($variants) || count($variants) < 2) {
                throw new ApiException(
                    'validation_error',
                    'Kamida 2 ta javob varianti kiritilishi kerak.',
                    422,
                    ['variantlar' => 'Kamida 2 ta variant kiriting.']
                );
            }

            $clean = [];
            foreach ($variants as $variant) {
                if (!is_scalar($variant) || trim((string) $variant) === '') {
                    throw new ApiException(
                        'validation_error',
                        'Javob variantlari bo‘sh bo‘lishi mumkin emas.',
                        422,
                        ['variantlar' => 'Har bir variant matn bo‘lishi kerak.']
                    );
                }
                $clean[] = trim((string) $variant);
            }

            $record['variantlar'] = (string) json_encode($clean, JSON_UNESCAPED_UNICODE);
        }

        return $record;
    }

    protected function validate(array $record, bool $creating): void
    {
        parent::validate($record, $creating);

        if (array_key_exists('variantlar', $record) && array_key_exists('togri_javob', $record)) {
            $variants = json_decode((string) $record['variantlar'], true);
            $count = is_array($variants) ? count($variants) : 0;
            $correct = (int) $record['togri_javob'];

            if ($count > 0 && ($correct < 0 || $correct >= $count)) {
                throw new ApiException(
                    'validation_error',
                    'To‘g‘ri javob indeksi variantlar soniga mos emas.',
                    422,
                    ['togri_javob' => '0 va ' . ($count - 1) . ' oralig‘ida bo‘lishi kerak.']
                );
            }
        }
    }
}
