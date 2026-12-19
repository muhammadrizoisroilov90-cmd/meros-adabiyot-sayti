<?php
declare(strict_types=1);

/**
 * Barcha modellar uchun umumiy CRUD qatlami.
 *
 * Xavfsizlik:
 *  - jadval va ustun nomlari faqat class ichidagi oq ro‘yxatdan olinadi;
 *  - barcha qiymatlar PDO prepared statement orqali uzatiladi;
 *  - JSON maydonlar saqlashda kodlanadi, o‘qishda dekodlanadi.
 */
abstract class BaseModel
{
    /** @var PDO */
    protected $db;

    /** @var string */
    protected $table = '';

    /** @var string */
    protected $primaryKey = 'id';

    /** @var array<int, string> Yozishga ruxsat etilgan ustunlar */
    protected $fillable = [];

    /** @var array<int, string> JSON sifatida saqlanadigan ustunlar */
    protected $jsonFields = [];

    /** @var array<int, string> JSON qiymati albatta massiv bo‘lishi kerak bo‘lgan ustunlar */
    protected $arrayJsonFields = [];

    /** @var array<int, string> Majburiy maydonlar */
    protected $required = [];

    /** @var array<string, string> DB ustuni => API kaliti */
    protected $outputMap = [];

    /** @var array<string, string> API kaliti => DB ustuni */
    protected $inputMap = [];

    /** @var array<int, string> Matn bo‘yicha qidiriladigan ustunlar */
    protected $searchable = [];

    /** @var array<int, string> Butun son sifatida qaytariladigan ustunlar */
    protected $intFields = [];

    /** @var array<int, string> O‘nlik son sifatida qaytariladigan ustunlar */
    protected $floatFields = [];

    /** @var string Standart tartiblash (xavfsiz, qattiq yozilgan) */
    protected $defaultOrder = '`id` ASC';

    /** @var bool true bo‘lsa, API `id` o‘rniga slug qaytariladi va `db_id` qo‘shiladi */
    protected $slugAsId = false;

    public function __construct(?PDO $db = null)
    {
        $this->db = $db ?: Database::connection();
    }

    /**
     * Ro‘yxatni filtrlash, tartiblash va sahifalash bilan qaytaradi.
     */
    public function all(array $query = []): array
    {
        list($where, $params) = $this->buildFilters($query);
        $order = $this->resolveOrder($query);
        $limit = $this->resolveLimit($query);
        $offset = max(0, (int) ($query['offset'] ?? 0));

        $sql = 'SELECT * FROM `' . $this->table . '`' . $where . ' ORDER BY ' . $order;

        if ($limit > 0) {
            $sql .= ' LIMIT ' . $limit . ' OFFSET ' . $offset;
        }

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        $rows = $stmt->fetchAll();
        $items = [];
        foreach ($rows as $row) {
            $items[] = $this->hydrate($row);
        }

        return $items;
    }

    public function count(array $query = []): int
    {
        list($where, $params) = $this->buildFilters($query);

        $stmt = $this->db->prepare('SELECT COUNT(*) FROM `' . $this->table . '`' . $where);
        $stmt->execute($params);

        return (int) $stmt->fetchColumn();
    }

    /**
     * @return array|null
     */
    public function find(int $id)
    {
        $stmt = $this->db->prepare(
            'SELECT * FROM `' . $this->table . '` WHERE `' . $this->primaryKey . '` = :id LIMIT 1'
        );
        $stmt->bindValue(':id', $id, PDO::PARAM_INT);
        $stmt->execute();

        $row = $stmt->fetch();
        return $row ? $this->hydrate($row) : null;
    }

    /**
     * @return array|null
     */
    public function findBySlug(string $slug)
    {
        if (!in_array('slug', $this->fillable, true)) {
            return null;
        }

        $stmt = $this->db->prepare('SELECT * FROM `' . $this->table . '` WHERE `slug` = :slug LIMIT 1');
        $stmt->bindValue(':slug', $slug, PDO::PARAM_STR);
        $stmt->execute();

        $row = $stmt->fetch();
        return $row ? $this->hydrate($row) : null;
    }

    public function create(array $data): array
    {
        $record = $this->dehydrate($data, true);
        $record = $this->beforeSave($record, true);
        $this->validate($record, true);

        if ($record === []) {
            throw new ApiException('validation_error', 'Yozish uchun maydonlar ko‘rsatilmagan.', 422);
        }

        $columns = array_keys($record);
        $placeholders = [];
        foreach ($columns as $column) {
            $placeholders[] = ':' . $column;
        }

        $sql = 'INSERT INTO `' . $this->table . '` (`' . implode('`, `', $columns) . '`) '
            . 'VALUES (' . implode(', ', $placeholders) . ')';

        $stmt = $this->db->prepare($sql);
        $this->bindRecord($stmt, $record);

        try {
            $stmt->execute();
        } catch (PDOException $e) {
            $this->handlePdoException($e);
        }

        $id = (int) $this->db->lastInsertId();
        $created = $this->find($id);

        if ($created === null) {
            throw new ApiException('server_error', 'Yozuv yaratildi, lekin o‘qib bo‘lmadi.', 500);
        }

        return $created;
    }

    public function update(int $id, array $data): array
    {
        $existing = $this->find($id);

        if ($existing === null) {
            throw new ApiException('not_found', 'Yozuv topilmadi.', 404);
        }

        $record = $this->dehydrate($data, false);
        $record = $this->beforeSave($record, false);
        $this->validate($record, false);

        if ($record === []) {
            return $existing;
        }

        $sets = [];
        foreach (array_keys($record) as $column) {
            $sets[] = '`' . $column . '` = :' . $column;
        }

        $sql = 'UPDATE `' . $this->table . '` SET ' . implode(', ', $sets)
            . ' WHERE `' . $this->primaryKey . '` = :__id';

        $stmt = $this->db->prepare($sql);
        $this->bindRecord($stmt, $record);
        $stmt->bindValue(':__id', $id, PDO::PARAM_INT);

        try {
            $stmt->execute();
        } catch (PDOException $e) {
            $this->handlePdoException($e);
        }

        return $this->find($id) ?: $existing;
    }

    public function delete(int $id): bool
    {
        $stmt = $this->db->prepare(
            'DELETE FROM `' . $this->table . '` WHERE `' . $this->primaryKey . '` = :id'
        );
        $stmt->bindValue(':id', $id, PDO::PARAM_INT);
        $stmt->execute();

        return $stmt->rowCount() > 0;
    }

    /**
     * DB qatorini API ko‘rinishiga o‘tkazadi.
     */
    public function hydrate(array $row): array
    {
        $out = [];

        foreach ($row as $column => $value) {
            if (in_array($column, $this->jsonFields, true)) {
                $decoded = is_string($value) ? json_decode($value, true) : $value;
                if (is_string($decoded)) {
                    $again = json_decode($decoded, true);
                    if (json_last_error() === JSON_ERROR_NONE) {
                        $decoded = $again;
                    }
                }
                $value = is_array($decoded) ? $decoded : [];
            } elseif (in_array($column, $this->intFields, true)) {
                $value = (int) $value;
            } elseif (in_array($column, $this->floatFields, true)) {
                $value = (float) $value;
            }

            $key = isset($this->outputMap[$column]) ? $this->outputMap[$column] : $column;
            $out[$key] = $value;
        }

        if ($this->slugAsId && isset($row[$this->primaryKey])) {
            $out['db_id'] = (int) $row[$this->primaryKey];
        }

        return $out;
    }

    /**
     * API ma’lumotlarini DB ustunlariga o‘tkazadi.
     */
    protected function dehydrate(array $data, bool $creating): array
    {
        $record = [];

        foreach ($data as $key => $value) {
            if ($key === 'db_id' || $key === 'token') {
                continue;
            }

            $column = isset($this->inputMap[$key]) ? $this->inputMap[$key] : $key;

            if (!in_array($column, $this->fillable, true)) {
                continue;
            }

            if (array_key_exists($column, $record)) {
                continue;
            }

            $record[$column] = $this->prepareValue($column, $value);
        }

        if (!$creating) {
            // Bo‘sh satrlarni NULL ga aylantirmaymiz; faqat kelgan maydonlarni yangilaymiz.
            return $record;
        }

        return $record;
    }

    /**
     * Bitta ustun qiymatini saqlashga tayyorlaydi.
     *
     * @param mixed $value
     * @return mixed
     */
    protected function prepareValue(string $column, $value)
    {
        if (in_array($column, $this->jsonFields, true)) {
            if ($value === null || $value === '') {
                $value = [];
            } elseif (is_string($value)) {
                $decoded = json_decode($value, true);
                if (json_last_error() === JSON_ERROR_NONE && (is_array($decoded) || is_object($decoded))) {
                    $value = $decoded;
                }
            } elseif (is_object($value)) {
                $value = json_decode((string) json_encode($value), true);
            }

            if (in_array($column, $this->arrayJsonFields, true)) {
                if (!is_array($value)) {
                    throw new ApiException(
                        'validation_error',
                        'Maydon massiv (JSON array) bo‘lishi kerak.',
                        422,
                        [$column => 'Massiv bo‘lishi kerak.']
                    );
                }
                $value = array_values($value);
            }

            return (string) json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        }

        if (in_array($column, $this->intFields, true)) {
            if ($value === null || $value === '') {
                return 0;
            }
            if (!is_numeric($value)) {
                throw new ApiException(
                    'validation_error',
                    'Sonli maydon noto‘g‘ri kiritilgan.',
                    422,
                    [$column => 'Butun son bo‘lishi kerak.']
                );
            }
            return (int) $value;
        }

        if (is_array($value) || is_object($value)) {
            return (string) json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        }

        if ($value === null) {
            return null;
        }

        return trim((string) $value);
    }

    /**
     * Kiritishdan oldin slug kabi maydonlarni to‘ldirish uchun hook.
     */
    protected function beforeSave(array $record, bool $creating): array
    {
        return $record;
    }

    protected function validate(array $record, bool $creating): void
    {
        $errors = [];

        foreach ($this->required as $column) {
            if (!$creating && !array_key_exists($column, $record)) {
                continue;
            }

            $value = isset($record[$column]) ? $record[$column] : null;

            if ($value === null || (is_string($value) && trim($value) === '')) {
                $errors[$column] = 'Bu maydon to‘ldirilishi shart.';
            }
        }

        if ($errors !== []) {
            throw new ApiException(
                'validation_error',
                'Kiritilgan ma’lumotlar to‘liq emas yoki noto‘g‘ri.',
                422,
                $errors
            );
        }
    }

    /**
     * @return array{0: string, 1: array<string, mixed>}
     */
    protected function buildFilters(array $query): array
    {
        $clauses = [];
        $params = [];

        if ($this->searchable !== [] && isset($query['q']) && trim((string) $query['q']) !== '') {
            $needle = trim((string) $query['q']);
            $like = '%' . str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $needle) . '%';
            $parts = [];

            foreach ($this->searchable as $index => $column) {
                $key = ':q' . $index;
                $parts[] = '`' . $column . '` LIKE ' . $key;
                $params[$key] = $like;
            }

            $clauses[] = '(' . implode(' OR ', $parts) . ')';
        }

        $where = $clauses !== [] ? ' WHERE ' . implode(' AND ', $clauses) : '';

        return [$where, $params];
    }

    protected function resolveOrder(array $query): string
    {
        $allowed = $this->fillable;
        $allowed[] = $this->primaryKey;
        $allowed[] = 'yaratilgan_vaqt';
        $allowed[] = 'yangilangan_vaqt';
        $allowed = array_values(array_unique($allowed));

        $order = isset($query['order']) ? (string) $query['order'] : '';

        if ($order !== '' && in_array($order, $allowed, true)) {
            $dir = isset($query['dir']) && strtolower((string) $query['dir']) === 'desc' ? 'DESC' : 'ASC';
            return '`' . $order . '` ' . $dir;
        }

        return $this->defaultOrder;
    }

    protected function resolveLimit(array $query): int
    {
        $default = property_exists($this, 'defaultLimit') ? (int) $this->defaultLimit : 0;
        $max = property_exists($this, 'maxLimit') ? (int) $this->maxLimit : 500;

        $limit = array_key_exists('limit', $query) ? (int) $query['limit'] : $default;

        if ($limit < 0) {
            $limit = 0;
        }

        return min($limit, $max);
    }

    protected function bindRecord(PDOStatement $stmt, array $record): void
    {
        foreach ($record as $column => $value) {
            if ($value === null) {
                $stmt->bindValue(':' . $column, null, PDO::PARAM_NULL);
            } elseif (in_array($column, $this->intFields, true) || is_int($value)) {
                $stmt->bindValue(':' . $column, (int) $value, PDO::PARAM_INT);
            } else {
                $stmt->bindValue(':' . $column, (string) $value, PDO::PARAM_STR);
            }
        }
    }

    protected function handlePdoException(PDOException $e): void
    {
        $sqlState = (string) $e->getCode();
        $driverCode = isset($e->errorInfo[1]) ? (int) $e->errorInfo[1] : 0;

        if ($sqlState === '23000' || $driverCode === 1062) {
            throw new ApiException(
                'conflict',
                'Bunday unikal qiymat allaqachon mavjud.',
                409,
                ['slug' => 'Bu slug band. Boshqa slug tanlang.']
            );
        }

        if ($driverCode === 1406) {
            throw new ApiException(
                'validation_error',
                'Kiritilgan matn ruxsat etilgan uzunlikdan oshib ketdi.',
                422
            );
        }

        throw $e;
    }

    protected function slugify(string $value): string
    {
        $value = str_replace(
            ["\u{2018}", "\u{2019}", "\u{02BB}", "\u{02BC}", '`', "'"],
            '',
            $value
        );
        $value = strtolower($value);
        $value = (string) preg_replace('/[^a-z0-9]+/', '-', $value);

        return trim($value, '-');
    }
}
