<?php
declare(strict_types=1);

/**
 * Adiblar modeli.
 *
 * API `id` sifatida slug qaytariladi (frontend `data/adiblar.json` bilan mos),
 * DB’dagi raqamli kalit esa `db_id` maydonida beriladi.
 */
final class Adib extends BaseModel
{
    /** @var string */
    protected $table = 'adiblar';

    /** @var array<int, string> */
    protected $fillable = [
        'slug',
        'ism',
        'yillar',
        'davr',
        'kasb',
        'qisqa',
        'batafsil',
        'iqtibos',
        'iqtibos_manba',
        'asarlar',
        'faktlar',
        'manba',
        'rasm',
    ];

    /** @var array<int, string> */
    protected $jsonFields = ['asarlar', 'faktlar'];

    /** @var array<int, string> */
    protected $arrayJsonFields = ['asarlar', 'faktlar'];

    /** @var array<int, string> */
    protected $required = ['ism', 'yillar', 'davr', 'qisqa', 'batafsil', 'rasm'];

    /** @var array<string, string> */
    protected $outputMap = [
        'slug' => 'id',
        'iqtibos_manba' => 'iqtibosManba',
    ];

    /** @var array<string, string> */
    protected $inputMap = [
        'id' => 'slug',
        'iqtibosManba' => 'iqtibos_manba',
    ];

    /** @var array<int, string> */
    protected $searchable = ['ism', 'kasb', 'qisqa'];

    /** @var string */
    protected $defaultOrder = '`ism` ASC';

    /** @var bool */
    protected $slugAsId = true;

    /**
     * @return array{0: string, 1: array<string, mixed>}
     */
    protected function buildFilters(array $query): array
    {
        list($where, $params) = parent::buildFilters($query);
        $clauses = [];

        if (isset($query['davr']) && trim((string) $query['davr']) !== '') {
            $clauses[] = '`davr` = :davr';
            $params[':davr'] = trim((string) $query['davr']);
        }

        if ($clauses !== []) {
            $where .= ($where === '' ? ' WHERE ' : ' AND ') . implode(' AND ', $clauses);
        }

        return [$where, $params];
    }

    protected function beforeSave(array $record, bool $creating): array
    {
        if ($creating && (!isset($record['slug']) || trim((string) $record['slug']) === '')) {
            $slug = $this->slugify((string) ($record['ism'] ?? ''));

            if ($slug === '') {
                throw new ApiException(
                    'validation_error',
                    'Slug yaratib bo‘lmadi. Ismni lotin harflarida kiriting.',
                    422,
                    ['slug' => 'Slug bo‘sh bo‘lishi mumkin emas.']
                );
            }

            $record['slug'] = $slug;
        }

        if (isset($record['slug'])) {
            $record['slug'] = $this->slugify((string) $record['slug']);
        }

        return $record;
    }
}
