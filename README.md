# Meros — o‘zbek tili va adabiyoti ta’limiy platformasi

**Meros** — o‘zbek adabiyotining 33 nafar yirik adibi, 16 ta tanlangan asari, interaktiv test, AJAX materiallari va VS Code uslubidagi kod oynasini bir joyda jamlagan ta’limiy sayt. Dizayn iPhone’ga xos shisha (glassmorphism), yumshoq blur, emerald-oltin ranglar va tungi/kunduzgi rejimga tayangan.

## Asosiy imkoniyatlar

- 33 nafar adib kartasi (10 mumtoz, 6 jadid, 9 sovet, 8 mustaqillik); bosilganda JSON’dan to‘liq ma’lumot yuklanadigan modal oyna. Har bir portret 800×1000 px JPG formatida.
- 16 ta kitob muqovasi, har biri uchun 4 betlik PDF ma’lumotnoma. Har bir kartada asar davri, asosiy mavzular va “nega o‘qish kerak” izohi ko‘rsatilgan.
- Har bir kitobning **muqovasi** yoki ostidagi **“PDF yuklab olish”** tugmasi orqali mos PDF’ni yuklab olish.
- Adiblarni davr bo‘yicha filtrlash va ism bo‘yicha qidirish.
- 5 savolli interaktiv test; PHP/MySQL backend ishlaganda savollar ommaviy API’dan javoblarsiz olinadi, ball serverda hisoblanadi, natija bazaga saqlanadi va yakunda har bir javob tahlili (`izoh` bilan) ko‘rsatiladi. GitHub Pages’da test statik JSON asosida ishlaydi.
- **PHP OOP + MySQL backend:** adiblar, asarlar, test savollari va test natijalari uchun JSON API hamda `admin.html` boshqaruv paneli (to‘liq CRUD, statistika).
- jQuery + AJAX asosidagi “Qo‘shimcha o‘quv materiallari” bo‘limi: loading, empty va 404 holatlari.
- HTML, CSS, JavaScript, jQuery, JSON va AJAX fayllarini ko‘rsatuvchi VS Code uslubidagi kod oynasi.
- Mobil menyu, `prefers-reduced-motion` qo‘llab-quvvatlashi va kichik ekranlar uchun moslashuv.

## Ishga tushirish

AJAX ishlashi uchun saytni `file://` orqali emas, server orqali ochish kerak.

**1-usul — VS Code Live Server:** `index.html` faylini ochib, **Live Server** orqali ishga tushiring.

**2-usul — Node server:**

```bash
node tools/serve.js
```

So‘ng brauzerda oching:

```text
http://127.0.0.1:5500/index.html
```

> Python mavjud muhitda muammo bersa ham, sayt Node server orqali ishlaydi.

### Telefon yoki boshqa kompyuterdan ochish

Server `0.0.0.0` manzilida tinglaydi, shuning uchun bir xil Wi-Fi tarmog‘idagi qurilmalar ham saytni ocha oladi. Kompyuterning IPv4 manzilini toping:

```powershell
Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '127.*' }
```

So‘ng telefondan quyidagi ko‘rinishdagi manzilni oching (IP o‘zingiznikiga mos bo‘ladi):

```text
http://192.168.137.71:5500/index.html
```

Windows Firewall so‘rasa, Node.js uchun **Private networks** ruxsatini bering. Agar sayt ochilmasa, `HOST=127.0.0.1` bilan faqat shu kompyuterga cheklangan holda ishga tushirish mumkin.

## PHP + MySQL backend (API va admin panel)

Sayt statik ko‘rinishda ham, PHP/MySQL backend bilan ham ishlay oladi. Backend **PHP OOP** (PDO prepared statements) asosida yozilgan va quyidagi ma’lumotlarni MySQL’da saqlaydi:

| Jadval | Vazifasi |
|---|---|
| `adiblar` | 33 nafar adib: ism, yillar, davr, kasb, qisqa/batafsil tavsif, iqtibos, asarlar va faktlar (JSON). |
| `asarlar` | 16 ta asar: nom, muallif, yil, janr, annotatsiya, davr, mavzular (JSON), “nega o‘qish”, PDF fayl va `qoshimcha` (JSON). |
| `test_savollari` | Test savollari: savol matni, `variantlar` (JSON massiv), `togri_javob` indeksi, izoh, tartib, faollik. |
| `test_natijalari` | Saqlangan test natijalari: `foydalanuvchi_id` (UUID v4), ism, server hisoblagan ball, jami, foiz, `javoblar` (JSON tahlil), sarflangan vaqt, sana. |
| `test_urinishlari` | Natija saqlashga qilingan har bir urinish (muvaffaqiyatli va rad etilgan): foydalanuvchi UUID, IP manzil, holat, vaqt — urinishlarni cheklash uchun. |

Qo‘shimcha ravishda `v_test_statistika` ko‘rinishi urinishlar soni, o‘rtacha ball/foiz va eng yaxshi/past ballni hisoblaydi.

> **Muhim:** GitHub Pages faqat statik saytni xizmat qiladi — u PHP yoki MySQL bajarmaydi, shuning uchun API, admin panel va natijalarni bazaga saqlash faqat XAMPP kabi PHP/MySQL muhitida ishlaydi.

### Talablar

- PHP **8.1+** (`pdo_mysql` kengaytmasi yoqilgan bo‘lishi kerak)
- MySQL **8.0+** yoki MariaDB **10.4+** (XAMPP 8.2.12 tarkibidagi MariaDB 10.4.32’da tekshirilgan)
- Apache 2.4 (`mod_rewrite` bilan) yoki PHP’ning ichki serveri (`php -S`)

### 1. Ma’lumotlar bazasini yaratish

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p meros < database/seed.sql
```

- `database/schema.sql` — `meros` bazasi, jadvallar (`test_urinishlari` bilan), indekslar va statistika ko‘rinishi.
- `database/seed.sql` — 33 adib, 16 asar va 5 savolning boshlang‘ich ma’lumotlari (`ON DUPLICATE KEY UPDATE` bilan idempotent).

Mavjud (eski) bazani yangilash uchun migratsiyani bir marta qo‘llang — u ma’lumotlarni o‘chirmaydi:

```bash
mysql -u root -p meros < database/migrations/001_security_hardening.sql
```

Migratsiya `test_natijalari` jadvaliga `foydalanuvchi_id` ustuni/indeksini qo‘shadi va `test_urinishlari` jadvalini yaratadi. Yangi bazada `schema.sql` allaqachon shu tuzilmani beradi, migratsiya kerak emas.

**XAMPP (Windows) da import:** XAMPP Control Panel’da MySQL’ni ishga tushiring, so‘ng phpMyAdmin → **Import** orqali avval `database/schema.sql`, keyin `database/seed.sql` faylini yuklang (yoki `cmd` orqali `C:\xampp\mysql\bin\mysql.exe -u root < database\schema.sql` va keyin `C:\xampp\mysql\bin\mysql.exe -u root meros < database\seed.sql`). PowerShell’da `<` yo‘naltirish ishlamaydi — `cmd /c` yoki phpMyAdmin’dan foydalaning.

Seed faylini JSON manbalardan qayta yaratish:

```bash
node tools/build-seed.js
```

Skript `data/adiblar.json`, `data/asarlar.json` va `data/test-savollari.json` fayllarini o‘qib, `database/seed.sql` ni yangilaydi. Har bir JSON o‘zgartirilgandan so‘ng skriptni qayta ishga tushirib, seed’ni bazaga qayta import qiling.

### 2. Konfiguratsiya

`api/config.php` standart qiymatlarni qaytaradi; ularni muhit o‘zgaruvchilari yoki git’ga qo‘shilmaydigan `api/config.local.php` fayli orqali o‘zgartirish mumkin:

| O‘zgaruvchi | Standart | Izoh |
|---|---|---|
| `MEROS_DB_HOST` | `127.0.0.1` | MySQL server manzili |
| `MEROS_DB_PORT` | `3306` | Port |
| `MEROS_DB_NAME` | `meros` | Baza nomi |
| `MEROS_DB_USER` | `root` | Foydalanuvchi |
| `MEROS_DB_PASS` | bo‘sh | Parol |
| `MEROS_ADMIN_TOKEN` | **yo‘q** | Majburiy maxfiy admin token: kamida 32 belgi, bo‘sh joysiz. Sozlanmasa admin amallari 503 `admin_not_configured` bilan yopiladi. |
| `MEROS_RESULT_USER_LIMIT` | `5` | Bitta foydalanuvchi UUID uchun natija saqlash urinishlari chegarasi |
| `MEROS_RESULT_USER_WINDOW` | `600` | Foydalanuvchi urinishlari oynasi (soniya) |
| `MEROS_RESULT_IP_LIMIT` | `20` | Bitta IP manzil uchun urinishlar chegarasi |
| `MEROS_RESULT_IP_WINDOW` | `600` | IP urinishlari oynasi (soniya) |
| `MEROS_ALLOWED_ORIGINS` | localhost manzillari | CORS uchun ruxsat etilgan origin’lar (vergul bilan) |
| `MEROS_TIMEZONE` | `Asia/Tashkent` | Vaqt zonasi (PHP timezone ID yoki `+05:00` offset) |
| `MEROS_DEBUG` | `0` | `1` bo‘lsa 500 xatoliklar matni ko‘rinadi |

**Admin tokenini sozlash (ochiq standart token ishlatilmaydi):**

1. Kamida 32 belgili tasodifiy token yarating:

   ```powershell
   php -r "echo bin2hex(random_bytes(32)), PHP_EOL;"
   ```

   yoki PowerShell’da:

   ```powershell
   [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
   ```

2. `api/config.local.example.php` faylini `api/config.local.php` nomi bilan nusxalang va `admin_token` qiymatiga tokenni yozing. Bu fayl `.gitignore` orqali git’ga qo‘shilmaydi, `api/.htaccess` esa unga Apache’dan to‘g‘ridan-to‘g‘ri kirishni yopadi.
3. Muqobil: `MEROS_ADMIN_TOKEN` muhit o‘zgaruvchisini o‘rnating (u lokal fayldan ustun turadi).

Token 32 belgidan qisqa bo‘lsa, bo‘sh joy/tab/satr ko‘chirishni o‘z ichiga olsa yoki umuman sozlanmagan bo‘lsa — barcha admin yozuv amallari **503 `admin_not_configured`** bilan rad etiladi. Noto‘g‘ri yoki ko‘rsatilmagan token **401 `unauthorized`** oladi.

PowerShell’da muhit o‘zgaruvchilari bilan ishga tushirish misoli:

```powershell
$env:MEROS_DB_PASS = "sizning_parolingiz"
$env:MEROS_ADMIN_TOKEN = (php -r "echo bin2hex(random_bytes(32));")
php -S 127.0.0.1:8000
```

So‘ng brauzerda:

- Sayt: `http://127.0.0.1:8000/index.html`
- Admin panel: `http://127.0.0.1:8000/admin.html`
- API holati: `http://127.0.0.1:8000/api/index.php?resource=health` (`admin_configured` maydoni admin token sozlanganini ko‘rsatadi)

Apache’da loyiha ildizini document root qilib ko‘rsating. Ildizdagi `.htaccess` papka ro‘yxatini (`Options -Indexes`) hamda `.git`, `.vscode`, `.gitignore` kabi yashirin fayl-papkalarni, `tools/` va `README.md` faylini tashqaridan ochishni yopadi. `api/.htaccess` `mod_rewrite` yoqilganda qisqa URL’larni qo‘llaydi (`/api/adiblar`, `/api/adiblar/5`, `/api/adiblar/navoiy`), `api/src/.htaccess` va `database/.htaccess` klass hamda SQL fayllariga, `api/.htaccess` esa `config.local.php` fayliga to‘g‘ridan-to‘g‘ri kirishni to‘sadi (Apache’da ular 403 qaytaradi). `php -S` bilan ishlaganda `.htaccess` o‘qilmaydi — `api/index.php?resource=...` ko‘rinishidagi URL’lardan foydalaning (frontend aynan shunday ishlaydi).

### 3. API endpointlari

Barcha javoblar yagona formatda: muvaffaqiyatda `{ "ok": true, "data": ..., "meta": {...} }`, xatolikda `{ "ok": false, "error": { "code": "...", "message": "..." } }`.

| Metod | URL | Vazifasi | Himoya |
|---|---|---|---|
| `GET` | `api/index.php?resource=health` | API va DB holati | ochiq |
| `GET` | `api/index.php?resource=adiblar` | Adiblar ro‘yxati (`q`, `davr`, `order`, `dir`, `limit`, `offset`) | ochiq |
| `GET` | `api/index.php?resource=adiblar&slug=navoiy` yoki `&id=5` | Bitta adib | ochiq |
| `POST` | `api/index.php?resource=adiblar` | Yangi adib | admin |
| `PUT`/`PATCH` | `api/index.php?resource=adiblar&id=5` | Adibni yangilash | admin |
| `DELETE` | `api/index.php?resource=adiblar&id=5` | Adibni o‘chirish | admin |
| `GET` | `api/index.php?resource=asarlar` | Asarlar ro‘yxati (`q`, `janr`, `muallif`, `order`, `dir`) | ochiq |
| `GET` | `api/index.php?resource=asarlar&slug=xamsa` yoki `&id=1` | Bitta asar | ochiq |
| `POST`/`PUT`/`DELETE` | `api/index.php?resource=asarlar` | Asar CRUD | admin |
| `GET` | `api/index.php?resource=test-savollari` | Ommaviy faol savollar: faqat `id`, `savol`, `variantlar`, `tartib` (javob va izohsiz). `all=1` + token — admin uchun barcha maydonlar | ochiq / admin |
| `POST`/`PUT`/`DELETE` | `api/index.php?resource=test-savollari` | Savol CRUD | admin |
| `POST` | `api/index.php?resource=test-natijalari` | Natijani saqlash (ball serverda hisoblanadi) | ochiq |
| `GET` | `api/index.php?resource=test-natijalari&stats=1` yoki `resource=stats` | Statistika | admin |
| `GET` | `api/index.php?resource=test-natijalari` | Natijalar (`q`, `from`, `to`, `limit`, `offset`) | admin |
| `DELETE` | `api/index.php?resource=test-natijalari&id=1` | Natijani o‘chirish | admin |

**Admin himoyasi:** yozuv amallari `X-Admin-Token: <token>` sarlavhasini talab qiladi (`Authorization: Bearer <token>` ham qabul qilinadi; URL’dagi `?token=` **qabul qilinmaydi**). Token `hash_equals()` bilan tekshiriladi va kamida 32 belgili, bo‘sh joysiz sozlangan maxfiy qiymat bo‘lishi shart. Standart/ochiq token yo‘q: sozlanmagan yoki juda qisqa token bo‘lsa, admin amallari `503 admin_not_configured` bilan yopiladi; noto‘g‘ri token `401 unauthorized` qaytaradi. Admin panel tokenni faqat `sessionStorage`da saqlaydi.

**Ommaviy test savollari:** `GET ...?resource=test-savollari` javobida `togri_javob` va `izoh` umuman qaytmaydi. Ommaviy so‘rovda `q`, `order`, `dir` kabi parametrlar e’tiborsiz qoldiriladi (javob yoki izohni bilvosita aniqlashga yo‘l qo‘ymaslik uchun). To‘liq savollar faqat `all=1` va haqiqiy admin tokeni bilan olinadi.

**Natija yuborish misoli** (`POST api/index.php?resource=test-natijalari`):

```json
{
  "foydalanuvchi_id": "6f1c2a9e-3b4d-4c5e-8f01-23456789abcd",
  "ism": "Aziza",
  "javoblar": [
    { "savol_id": 1, "tanlov": 0 },
    { "savol_id": 2, "tanlov": 3 }
  ],
  "sarflangan_vaqt": 42
}
```

Server faol savollarni bazadan oladi, har bir `tanlov`ni `togri_javob` bilan solishtiradi, `ball`, `jami`, `foiz` va batafsil `javoblar`ni (savol, variantlar, tanlov, to‘g‘ri javob, `izoh`) o‘zi hisoblab saqlaydi. Mijoz yuborgan `ball`, `jami`, `foiz` maydonlari e’tiborga olinmaydi; ularsiz ham, javobsiz esa umuman natija qabul qilinmaydi. `javoblar` obyektlar ro‘yxati, `{ "savol_id": tanlov }` obyekti yoki savollar tartibidagi oddiy ro‘yxat ko‘rinishida bo‘lishi mumkin.

Validatsiya va cheklovlar:

- `foydalanuvchi_id` — qat’iy **UUID v4** (frontend uni `localStorage`dagi `meros-foydalanuvchi-id` kalitida saqlaydi). Yo‘q yoki noto‘g‘ri bo‘lsa — `422 validation_error`.
- `javoblar` bo‘sh bo‘lsa, savol ID musbat butun son bo‘lmasa, savol faol bo‘lmasa, bir savol takrorlansa yoki `tanlov` kasr son / mantiqiy qiymat / noto‘g‘ri matn bo‘lsa — `422 validation_error`. `tanlov` shu savolning haqiqiy `variantlar` sonidan kichik bo‘lishi shart (`0..N-1`).
- Natija saqlash urinishlari (muvaffaqiyatli va rad etilgan) `test_urinishlari` jadvalida qayd etiladi. Standart cheklov: bitta UUID uchun 10 daqiqada **5** urinish, bitta IP (`REMOTE_ADDR`, `X-Forwarded-For`ga ishonilmaydi) uchun 10 daqiqada **20** urinish. Oshsa — `429 rate_limited`, `Retry-After` sarlavhasi va `details.retry_after` qaytadi. Limitlar `MEROS_RESULT_*` muhit o‘zgaruvchilari orqali sozlanadi.
- Faol savollar umuman bo‘lmasa — `409 test_unavailable`.

### 4. Kod tuzilishi (PHP OOP)

| Fayl | Vazifasi |
|---|---|
| `api/index.php` | Front controller: CORS, marshrutlash, JSON tanani o‘qish, endpointlar, `REMOTE_ADDR` asosidagi `client_ip()` va ommaviy savollar proyeksiyasi. |
| `api/bootstrap.php` | Konfiguratsiya, avtoyuklash (`spl_autoload_register`), xatoliklar handleri, rate-limit sozlamalarini uzatish. |
| `api/config.php` | DB, token (muhit yoki `config.local.php`), rate-limit, CORS va boshqa sozlamalar. |
| `api/config.local.example.php` | Git’ga qo‘shilmaydigan `api/config.local.php` uchun namuna (ataylab qisqa `CHANGE_ME` bilan). |
| `api/src/Database.php` | PDO singleton, `utf8mb4`, `ERRMODE_EXCEPTION`. |
| `api/src/BaseModel.php` | Umumiy CRUD: oq ro‘yxat (`fillable`), filtr/qidiruv/tartiblash/sahifalash, JSON ustunlar, validatsiya, 1062 xatolikni 409 ga aylantirish. |
| `api/src/Adib.php`, `Asar.php`, `TestSavol.php`, `TestNatija.php` | Model klasslari; `TestSavol::toPublic()` javob va izohni yashiradi; `TestNatija` ballni serverda qayta hisoblaydi, javoblarni qat’iy tekshiradi, urinishlarni cheklaydi va statistika beradi. |
| `api/src/Auth.php` | Kuchli admin tokenini tekshirish (`X-Admin-Token` / Bearer), sozlanmaganlikda 503 va `hash_equals()`. |
| `api/src/Response.php` | Yagona JSON javob formati. |
| `api/src/ApiException.php` | HTTP status va `details` bilan boshqariladigan xatolik. |

Barcha SQL so‘rovlar PDO prepared statement orqali bajariladi; jadval/ustun nomlari faqat klasslardagi oq ro‘yxatdan olinadi.

### 5. Frontend integratsiyasi va GitHub Pages

- `assets/js/api.js` — yengil API mijozi. `*.github.io` va `file:` protokolida API butunlay o‘chiriladi, shuning uchun GitHub Pages’dagi statik sayt avvalgidek JSON fayllardan ishlaydi va konsolda tarmoq xatolari chiqmaydi.
- Backend mavjud bo‘lganda (`MerosApi.enabled === true`):
  - adib modali ma’lumotni API’dan (`adiblar`), xato bo‘lsa `data/adiblar.json` dan oladi;
  - test savollari API’dan (`test-savollari`) javob va izohlarsiz olinadi, `jami` va progress shkalasi savollar soniga moslashadi;
  - test paytida variant tanlanganda faqat “tanlandi” holati ko‘rinadi (erta javob oshkor bo‘lmaydi); test yakunida javoblar avtomatik ravishda serverga yuboriladi, server hisoblagan ball/foiz va har bir savol tahlili (`izoh` bilan) ko‘rsatiladi;
  - foydalanuvchi UUID’si `localStorage`da (`meros-foydalanuvchi-id`) saqlanadi; ism ixtiyoriy maydon test kartasi ichida ko‘rsatiladi;
  - asar kartalari (`data-book-id`) API’dagi `asarlar` bilan sinxronlanadi.
- Statik rejimda (GitHub Pages yoki API mavjud bo‘lmaganda) test `data/test-savollari.json` asosida avvalgidek darhol izoh bilan ishlaydi va natijani serverga saqlash mumkin emasligini bildiradi.
- `admin.html` + `assets/js/admin.js` + `assets/css/admin.css` — token orqali kirish, adiblar/asarlar/savollar uchun jadval, qidiruv, qo‘shish/tahrirlash/o‘chirish, natijalar ro‘yxati (foydalanuvchi UUID ustuni bilan) va statistika. Token sozlanmagan bo‘lsa, health javobidagi `admin_configured: false` sababli kirish formasi o‘chiriladi.

> **Muhim:** GitHub Pages faqat statik fayllarni xizmat qiladi va PHP’ni bajarmaydi. Jonli sayt `https://muhammadrizoisroilov90-cmd.github.io/meros-adabiyot-sayti/` da backend’siz ishlaydi; `admin.html` va API faqat PHP/MySQL o‘rnatilgan serverda (lokal yoki hostingda) ishlaydi.

### 6. XAMPP’da tekshirish natijalari

Quyidagi tekshiruvlar **XAMPP 8.2.12** (Apache 2.4.58 + PHP 8.2.12 + MariaDB 10.4.32) da, loyiha ildizi `DocumentRoot` qilib ko‘rsatilgan holda amalda o‘tkazildi:

- **SQL import:** `database/schema.sql` va `database/seed.sql` muvaffaqiyatli import qilindi — 33 adib, 16 asar, 5 test savoli, bo‘sh `test_natijalari` va `test_urinishlari`, `foydalanuvchi_id` ustuni va indeksi mavjud.
- **Migratsiya:** eski sxema nusxasida `database/migrations/001_security_hardening.sql` qo‘llanib, mavjud natija saqlanib qoldi va yangi ustun/indeks/jadval qo‘shildi.
- **Admin panel va CRUD:** `admin.html` da ochiq eski token rad etildi (401), 64 belgili tasodifiy token bilan kirish ishladi; adib CRUD API orqali, test savolini qo‘shish/tahrirlash/o‘chirish esa admin panelning brauzer interfeysida ham tekshirildi.
- **Natija bazada:** brauzerda 5 savollik test topshirilganda javoblar `POST ...?resource=test-natijalari` orqali yuborildi; server 3/5 (60%) hisoblab, natijani `foydalanuvchi_id` (UUID v4), `javoblar` tahlili va `izoh` bilan `test_natijalari` jadvaliga saqladi; admin panel “Natijalar” bo‘limida qator ko‘rindi.
- **Noto‘g‘ri so‘rovlar:** javobsiz/soxta `ball`, kasr yoki diapazondan tashqari `tanlov`, noto‘g‘ri UUID, noma’lum yoki takroriy savol ID kabi 20 ta noto‘g‘ri so‘rov 422 `validation_error` bilan rad etildi va bazaga natija yozilmadi.
- **Rate limiting:** bitta UUID’dan 6-urinish va bitta IP’dan 21-urinish 429 `rate_limited` + `Retry-After` oldi; `X-Forwarded-For` sarlavhasi cheklovni chetlab o‘tmadi.
- **Ommaviy API va Apache himoyasi:** `/api/test-savollari` javobida `togri_javob` va `izoh` yo‘q; `/api/config.local.php`, `/api/src/Auth.php`, `/database/schema.sql`, `/.git/HEAD`, `/.gitignore`, `/README.md`, `/tools/serve.js` Apache orqali 403 qaytardi; `/api/adiblar`, `/api/adiblar/navoiy`, `/api/test-savollari` qisqa URL’lari ishladi.
- **Brauzer tekshiruvi:** API rejimida test davomida DOM’da javob yo‘q, tanlov neytral ko‘rinadi, yakunda avtomatik saqlash va server tahlili ishlaydi; statik rejimda (Node server, API mavjud emas) test JSON’dan ishladi, 3/5 natija va izohlar darhol ko‘rsatildi, konsolda xatolik bo‘lmadi.

> Eslatma: GitHub Pages — faqat statik demo; u yuqoridagi PHP/MySQL amallarini bajarmaydi.

## Papka tuzilishi

```text
.
├── .htaccess                # Apache ildiz himoyasi (.git, tools, README.md, Indexes)
├── .gitignore
├── .vscode
│   └── settings.json
├── index.html
├── admin.html               # Admin panel (token bilan himoyalangan)
├── README.md
├── api
│   ├── .htaccess            # Apache: pretty URL va xavfsizlik
│   ├── index.php            # Front controller / router
│   ├── bootstrap.php        # Avtoyuklash va xatoliklar
│   ├── config.php           # DB, token, rate-limit, CORS sozlamalari
│   ├── config.local.example.php  # config.local.php uchun namuna
│   ├── config.local.php     # Git’ga qo‘shilmaydigan maxfiy token (lokalda yaratiladi)
│   └── src
│       ├── .htaccess
│       ├── ApiException.php
│       ├── Response.php
│       ├── Database.php
│       ├── Auth.php
│       ├── BaseModel.php
│       ├── Adib.php
│       ├── Asar.php
│       ├── TestSavol.php
│       └── TestNatija.php
├── assets
│   ├── css
│   │   ├── style.css
│   │   ├── lesson6.css
│   │   └── admin.css
│   ├── js
│   │   ├── api.js
│   │   ├── app.js
│   │   ├── lesson6.js
│   │   └── admin.js
│   ├── fonts
│   ├── images
│   ├── pdf                 # 16 ta tayyor 4 betlik PDF ma’lumotnoma
│   └── vendor              # jQuery 3.7.1 va litsenziya
├── data
│   ├── adiblar.json
│   ├── asarlar.json
│   ├── test-savollari.json
│   └── materiallar.json
├── database
│   ├── .htaccess
│   ├── schema.sql          # Jadvallar (test_urinishlari bilan) va v_test_statistika ko‘rinishi
│   ├── seed.sql            # Boshlang‘ich ma’lumotlar (generatsiya qilinadi)
│   └── migrations
│       └── 001_security_hardening.sql  # Eski bazaga foydalanuvchi_id va test_urinishlari
└── tools
    ├── build-seed.js       # JSON → database/seed.sql
    ├── generate-pdfs.js    # PDF’larni qayta yaratish
    ├── pdf-data.json       # PDF matnlari
    └── serve.js            # mahalliy statik server
```

> `tools/pdf-build/` va `tools/pdf-chrome-profile/` — PDF yaratish paytida hosil bo‘ladigan vaqtinchalik fayllar. Ular `.gitignore` orqali repoga qo‘shilmaydi.

## Fayllar va ularning vazifalari

| Fayl | Vazifasi |
|---|---|
| `.htaccess` | Apache ildiz himoyasi: papka ro‘yxatini o‘chirish, `.git`/`.vscode`/`.gitignore` kabi yashirin fayllarni, `tools/` va `README.md` ni tashqaridan ochishni taqiqlash (loyiha ildizi document root bo‘lganda). |
| `api/.htaccess` | Apache: `mod_rewrite` orqali qisqa API URL’lari; `config.local.php` va manba fayllariga to‘g‘ridan-to‘g‘ri kirishni taqiqlash. |
| `api/config.local.example.php` | `api/config.local.php` uchun namuna; haqiqiy maxfiy token faqat lokal git’ga qo‘shilmaydigan faylda yoki muhitda saqlanadi. |
| `index.html` | Saytning semantik tuzilishi: header, hero, adiblar, kutubxona, test (ixtiyoriy ism maydoni, natija holati va javoblar tahlili bilan), AJAX materiallari, kod oynasi, modal va toast. |
| `admin.html` | PHP/MySQL backend uchun admin panel sahifasi: kuchli token bilan kirish, tablar, jadval, statistika va tahrirlash oynasi. |
| `assets/css/style.css` | Asosiy dizayn tizimi: ranglar, glassmorphism, tungi/kunduzgi mavzu, layout, kartalar (`.book-facts`, asarlar sinxroni), test tanlov/tahlil uslublari, animatsiyalar va responsive qoidalar. |
| `assets/css/lesson6.css` | 7-amaliy ish uchun AJAX paneli, skelet yuklanish, holat qatori va material kartochkalari stillari. |
| `assets/css/admin.css` | Admin panel uslublari: kirish kartasi, tablar, statistika, jadval, tahrirlash dialogi va toast. |
| `assets/js/api.js` | API mijozi (`window.MerosApi`): `list/get/create/update/remove`, `writers/books/quiz/saveResult/results/stats/health`; `*.github.io` va `file:` da o‘chadi. |
| `assets/js/app.js` | Asosiy interfeys: mavzu, mobil menyu, scroll, reveal animatsiyalari, adib filtri/qidiruvi, adib modali (API + JSON fallback), test (server baholaydigan API rejimi + statik fallback), UUID identifikatsiya, asarlar sinxroni, kod oynasi va PDF toast. |
| `assets/js/lesson6.js` | jQuery + AJAX: `GET` so‘rovi, `.done()`, `.fail()`, `.always()`, JSON tekshiruvi, event delegation va `slideToggle`. |
| `assets/js/admin.js` | Admin panel mantiqi: token bilan kirish, CRUD jadvallari, dinamik maydonlar, JSON validatsiya, statistika va natijalarni o‘chirish. |
| `data/adiblar.json` | 33 nafar adib haqidagi ma’lumotlar; backend bo‘lmaganda modal oyna va seed manbasi. |
| `data/asarlar.json` | 16 ta asar haqidagi normalizatsiyalangan ma’lumotlar; API va seed manbasi. |
| `data/test-savollari.json` | 5 ta test savoli; backend bo‘lmaganda fallback va seed manbasi. |
| `data/materiallar.json` | 6 ta qo‘shimcha o‘quv materiali; AJAX bo‘limi shu fayldan yuklaydi. |
| `database/schema.sql` | `adiblar`, `asarlar`, `test_savollari`, `test_natijalari` (foydalanuvchi UUID bilan), `test_urinishlari` jadvallari va `v_test_statistika` ko‘rinishi. |
| `database/migrations/001_security_hardening.sql` | Mavjud eski bazani yangilash: `foydalanuvchi_id` ustuni/indeksi va `test_urinishlari` jadvali. |
| `database/seed.sql` | `tools/build-seed.js` orqali JSON’lardan yaratilgan boshlang‘ich SQL ma’lumotlari. |
| `api/` | PHP OOP backend: front controller, bootstrap, config va `src/` klasslari (`Database`, `BaseModel`, `Adib`, `Asar`, `TestSavol`, `TestNatija`, `Auth`, `Response`, `ApiException`). `config.local.php` faqat lokalda yaratiladi va git’ga qo‘shilmaydi. |
| `tools/build-seed.js` | `data/*.json` → `database/seed.sql` generatori. |
| `assets/vendor/jquery-3.7.1.min.js` | Loyiha ichida saqlangan jQuery 3.7.1 (CDN’siz ishlash uchun). |
| `assets/fonts/` | Fraunces, Manrope va JetBrains Mono shriftlari hamda `fonts.css`. |
| `assets/images/` | 33 nafar adibning 800×1000 px JPG portretlari (Wikimedia Commons va ziyouz.uz manbalaridan) hamda sayt favicon’i. |
| `assets/pdf/` | Har bir kitob uchun 4 betlik tayyor PDF ma’lumotnomalar. |
| `tools/serve.js` | Node.js statik server: MIME turlari, `0.0.0.0` tarmoq manzili va `/tools` papkasini yopish. |
| `tools/generate-pdfs.js` | Chrome headless orqali PDF’larni qayta yaratish; har bir asar uchun 4 bet va ichki statik server. |
| `tools/pdf-data.json` | PDF’lar uchun matn, muqova rangi va asar ma’lumotlari. |
| `.vscode/settings.json` | VS Code Live Server portini 5501 qilib belgilash. |

### `app.js` ichidagi bo‘limlar

1. **Yordamchilar** — matnni normallashtirish, raqamlash va toast bildirishnomalari.
2. **Mavzu** — tungi/kunduzgi rejimni `localStorage` bilan saqlash.
3. **Mobil menyu** — menyuni ochish/yopish va fokusni boshqarish.
4. **Scroll holati** — header soyasi va o‘qish progressi.
5. **Reveal animatsiyalari** — `IntersectionObserver` orqali elementlarni ko‘rsatish.
6. **Faol navigatsiya** — joriy bo‘limga mos menyu havolasini belgilash.
7. **Adiblar filtri** — davr bo‘yicha filtrlash va ism/asar bo‘yicha qidirish.
8. **Adib oynasi** — backend bo‘lsa API’dan (`adiblar`), aks holda `data/adiblar.json`dan ma’lumot yuklab, modalda ko‘rsatish.
9. **Bilim testi** — savollar API’dan (javob/izohsiz) yoki `data/test-savollari.json`dan; API rejimida tanlov neytral ko‘rinadi, yakunda avtomatik server so‘rovi, server hisoblagan ball va javoblar tahlili; statik rejimda darhol izoh va lokal ball.
10. **Kod oynasi** — HTML/CSS/JS/JSON fayllarini yoritish va tablar orqali almashtirish.
11. **AJAX maslahatlari** — 404/empty holatlarini qanday tekshirish haqida yordam.
12. **PDF yuklab olish** — muqova va tugma bosilganda toast va yuklab olish.
12.1. **Asarlarni API’dan sinxronlash** — `data-book-id` orqali 16 ta asar kartasi ma’lumotlarini backend bilan yangilash.
13. **Tashqi havolalar** — xavfsiz `noopener` bilan ochish.

### `lesson6.js` ichidagi bosqichlar

1. **01** — DOM tayyor bo‘lganda ishga tushish.
2. **02** — panel va `slideToggle` animatsiyasini boshqarish.
3. **03** — JSON massivini va maydonlarini tekshirish.
4. **04** — kartochkalarni xavfsiz DOM usulida yaratish.
5. **05** — dinamik “Batafsil” tugmalari uchun event delegation.
6. **06** — `$.ajax` bilan `GET`, `.done()`, `.fail()`, `.always()`, timeout va 404 holatlari.
7. **07** — tayyorlik funksiyasining yakuni.

## PDF ma’lumotnomalar

`assets/pdf/` papkasida har bir kitob uchun alohida PDF bor:

| Kitob | Fayl |
|---|---|
| Xamsa | `xamsa.pdf` |
| O‘tkan kunlar | `otkan-kunlar.pdf` |
| Kecha va kunduz | `kecha-va-kunduz.pdf` |
| Shum bola | `shum-bola.pdf` |
| Navoiy | `navoiy.pdf` |
| Yulduzli tunlar | `yulduzli-tunlar.pdf` |
| Ikki eshik orasi | `ikki-eshik-orasi.pdf` |
| Ruhlar isyoni | `ruhlar-isyoni.pdf` |
| Boburnoma | `boburnoma.pdf` |
| Mehrobdan chayon | `mehrobdan-chayon.pdf` |
| Qutlug‘ qon | `qutlug-qon.pdf` |
| Sarob | `sarob.pdf` |
| Ufq | `ufq.pdf` |
| Dunyoning ishlari | `dunyoning-ishlari.pdf` |
| Shaytanat | `shaytanat.pdf` |
| O‘zbegim | `ozbegim.pdf` |

Har bir PDF 4 betdan iborat:

1. **Muqova** — asar nomi, muallif, janr va qisqa annotatsiya.
2. **Asar tahlili** — asar haqida, asosiy mavzular, nega o‘qish kerak va muallif portreti.
3. **Davr va uslub** — yaratilish muhiti, badiiy uslub va adabiy meros.
4. **Faktlar va savollar** — qisqa faktlar, tahliliy savollar va esda qoladigan iqtibos.

Yuklab olingan fayl nomi kitob nomiga mos bo‘ladi, masalan `Xamsa — Meros.pdf`.

PDF’larni qayta yaratish:

```bash
node tools/generate-pdfs.js
```

Skript o‘zining ichki statik serverini ishga tushiradi, shuning uchun alohida `serve.js` kerak emas. Chrome headless rejimda ishlashi yetarli.

## 7-amaliy ish bo‘yicha texnik eslatma

- jQuery 3.7.1 loyiha ichida saqlangan: `assets/vendor/jquery-3.7.1.min.js`.
- Materiallar `data/materiallar.json` faylidan `GET` so‘rovi orqali olinadi.
- `.done()`, `.fail()` va `.always()` holatlari ishlatilgan.
- Dinamik yaratilgan “Batafsil” tugmalari uchun event delegation qo‘llangan.
- `slideToggle`, skelet yuklanish, empty va 404 holatlari mavjud.
- Harakat kamaytirilganda animatsiyalar `prefers-reduced-motion` orqali o‘chiriladi.

### AJAX holatlarini tekshirish

1. **Muvaffaqiyat:** “Materiallarni yuklash” tugmasini bosing — 6 ta karta chiqadi.
2. **Bo‘sh javob:** `data/materiallar.json` ichidagi massivni vaqtincha `[]` qilib qo‘ying — “Hozircha material yo‘q” holati chiqadi.
3. **404:** `data/materiallar.json` nomini vaqtincha o‘zgartiring — `Yuklash bajarilmadi. HTTP holati: 404` xabari chiqadi.
4. **Buzilgan JSON:** JSON’dagi vergulni olib tashlang — parser xatosi ushlanadi.
5. Testdan so‘ng faylni asl holatiga qaytarishni unutmang.

## GitHub

Loyiha repozitoriyasi:

```text
https://github.com/muhammadrizoisroilov90-cmd/meros-adabiyot-sayti
```

Reponi klonlab, lokal serverda ochish:

```bash
git clone https://github.com/muhammadrizoisroilov90-cmd/meros-adabiyot-sayti.git
cd meros-adabiyot-sayti
node tools/serve.js
```

So‘ng brauzerda `http://127.0.0.1:5500/index.html` manzilini oching.

## Qisqa tushuntirish (5 gap)

Meros — o‘zbek tili va adabiyotini zamonaviy interfeys orqali o‘rganish uchun yaratilgan ta’limiy sayt. Saytda 33 nafar adib, 16 ta mashhur asar, interaktiv test va qo‘shimcha materiallar bir joyda jamlangan. Har bir asar muqovasi ustiga bosilganda yoki “PDF yuklab olish” tugmasi tanlanganda kitob nomiga mos 4 betlik PDF ma’lumotnoma yuklanadi. Texnik qism HTML, CSS, JavaScript, jQuery, JSON va AJAX texnologiyalariga asoslangan bo‘lib, 7-amaliy ish talablarini qamrab oladi. Dizayn shisha effektlari, yumshoq animatsiyalar va mobil qurilmalarga moslashuv orqali foydalanuvchiga qulay mutolaa muhitini yaratadi.

## Manbalar

- Adib portretlari: Wikimedia Commons, Wikipedia va ziyouz.uz ochiq ta’limiy galereyalari.
- jQuery 3.7.1 — MIT litsenziyasi (`assets/vendor/JQUERY-LICENSE.txt`).
- Sayt ta’limiy maqsadda yaratilgan; 2026.

### Adib portretlari: manba va litsenziya izohi

Barcha 33 portret `assets/images/adiblar/` papkasida bir xil **800×1000 px JPG** formatida saqlanadi. Rasmlar Wikimedia Commons/Wikipedia hamda ziyouz.uz saytidan olindi; ayrim suratlar keraksiz hoshiya, logotip va yozuvlardan tozalanib, yagona nisbatga keltirildi.

- Wikimedia Commons’dan olingan suratlar o‘z fayl sahifasida ko‘rsatilgan litsenziya (public domain, CC BY yoki CC BY-SA) ostida ishlatiladi.
- ziyouz.uz’dan olingan portretlar ta’limiy, notijorat maqsadda saytda joylashtirildi.
- Portretlar faqat adibni tanishtirish uchun ishlatilgan; tijorat maqsadida qayta tarqatishdan oldin asl manba va litsenziyani tekshiring.

Asosiy manba sifatida ishlatilgan portretlar: Alisher Navoiy, Zahiriddin Muhammad Bobur, Abdulla Qodiriy, Cho‘lpon, G‘afur G‘ulom, Oybek, Abdulla Qahhor, O‘tkir Hoshimov, Erkin Vohidov, Abdulla Oripov, Pirimqul Qodirov (Wikimedia Commons); Mashrab, Nodira, Muqimiy, Furqat, Zavqiy, Gulxaniy, Uvaysiy, Ogahiy, Behbudiy, Avloniy, Hamza, Fitrat, Hamid Olimjon, Maqsud Shayxzoda, Zulfiya, Said Ahmad, Odil Yoqubov, Tohir Malik, Xurshid Davron, Muhammad Yusuf, Isajon Sulton, Asqad Muxtor (ziyouz.uz va Wikipedia).
