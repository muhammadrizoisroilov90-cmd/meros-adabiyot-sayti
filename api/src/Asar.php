<?php
declare(strict_types=1);

/**
 * Asarlar (kitoblar) modeli.
 *
 * `qoshimcha` maydonida PDF ma’lumotnomasi uchun boyitilgan tafsilotlar
 * (about, context, style, legacy, faktlar, savollar, iqtibos, muqova) saqlanadi.
 */
final class Asar extends BaseModel
{
    /** @var string */
    protected $table = 'asarlar';

    /** @var array<int, string> */
    protected $fillable = [
        'slug',
        'nom',
        'muallif',
        'yil',
        'janr',
        'annotatsiya',
        'davr',
        'mavzular',
        'nega_oqish',
        'pdf_fayl',
        'tartib',
        'qoshimcha',
    ];

    /** @var array<int, string> */
    protected $jsonFields = ['mavzular', 'qoshimcha'];

    /** @var array<int, string> */
    protected $arrayJsonFields = ['mavzular'];

    /** @var array<int, string> */
    protected $required = ['nom', 'muallif', 'yil', 'janr', 'annotatsiya', 'pdf_fayl'];

    /** @var array<string, string> */
    protected $outputMap = ['slug' => 'id'];

    /** @var array<string, string> */
    protected $inputMap = ['id' => 'slug'];

    /** @var array<int, string> */
    protected $searchable = ['nom', 'muallif', 'janr', 'annotatsiya'];

    /** @var array<int, string> */
    protected $intFields = ['tartib'];

    /** @var string */
    protected $defaultOrder = '`tartib` ASC, `nom` ASC';

    /** @var bool */
    protected $slugAsId = true;

    /**
     * @return array{0: string, 1: array<string, mixed>}
     */
    protected function buildFilters(array $query): array
    {
        list($where, $params) = parent::buildFilters($query);
        $clauses = [];

        if (isset($query['janr']) && trim((string) $query['janr']) !== '') {
            $clauses[] = '`janr` = :janr';
            $params[':janr'] = trim((string) $query['janr']);
        }

        if (isset($query['muallif']) && trim((string) $query['muallif']) !== '') {
            $clauses[] = '`muallif` = :muallif';
            $params[':muallif'] = trim((string) $query['muallif']);
        }

        if ($clauses !== []) {
            $where .= ($where === '' ? ' WHERE ' : ' AND ') . implode(' AND ', $clauses);
        }

        return [$where, $params];
    }

    protected function beforeSave(array $record, bool $creating): array
    {
        if ($creating && (!isset($record['slug']) || trim((string) $record['slug']) === '')) {
            $slug = $this->slugify((string) ($record['nom'] ?? ''));

            if ($slug === '') {
                throw new ApiException(
                    'validation_error',
                    'Slug yaratib bo‘lmadi. Asar nomini lotin harflarida kiriting.',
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
