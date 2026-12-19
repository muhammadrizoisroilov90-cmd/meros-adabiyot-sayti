# Meros — o‘zbek tili va adabiyoti ta’limiy platformasi

**Meros** — o‘zbek adabiyotining 33 nafar yirik adibi, 16 ta tanlangan asari, interaktiv test, AJAX materiallari va VS Code uslubidagi kod oynasini bir joyda jamlagan ta’limiy sayt. Dizayn iPhone’ga xos shisha (glassmorphism), yumshoq blur, emerald-oltin ranglar va tungi/kunduzgi rejimga tayangan.

## Asosiy imkoniyatlar

- 33 nafar adib kartasi (10 mumtoz, 6 jadid, 9 sovet, 8 mustaqillik); bosilganda JSON’dan to‘liq ma’lumot yuklanadigan modal oyna. Har bir portret 800×1000 px JPG formatida.
- 16 ta kitob muqovasi, har biri uchun 4 betlik PDF ma’lumotnoma. Har bir kartada asar davri, asosiy mavzular va “nega o‘qish kerak” izohi ko‘rsatilgan.
- Har bir kitobning **muqovasi** yoki ostidagi **“PDF yuklab olish”** tugmasi orqali mos PDF’ni yuklab olish.
- Adiblarni davr bo‘yicha filtrlash va ism bo‘yicha qidirish.
- 5 savolli interaktiv test, darhol izoh va natija; PHP backend ishlaganda savollar API’dan olinadi va natijani ism bilan serverga saqlash mumkin.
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
| `test_natijalari` | Saqlangan test natijalari: ism, ball, jami, foiz, `javoblar` (JSON), sarflangan vaqt, sana. |

Qo‘shimcha ravishda `v_test_statistika` ko‘rinishi urinishlar soni, o‘rtacha ball/foiz va eng yaxshi/past ballni hisoblaydi.

### Talablar

- PHP **8.1+** (`pdo_mysql` kengaytmasi yoqilgan bo‘lishi kerak)
- MySQL **8.0+** yoki MariaDB **10.5+**
- Apache 2.4 (`mod_rewrite` bilan) yoki PHP’ning ichki serveri (`php -S`)

### 1. Ma’lumotlar bazasini yaratish

```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS meros CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p meros < database/schema.sql
mysql -u root -p meros < database/seed.sql
```

- `database/schema.sql` — jadvallar, indekslar va statistika ko‘rinishi.
- `database/seed.sql` — 33 adib, 16 asar va 5 savolning boshlang‘ich ma’lumotlari (`ON DUPLICATE KEY UPDATE` bilan idempotent).

Seed faylini JSON manbalardan qayta yaratish:

```bash
node tools/build-seed.js
```

Skript `data/adiblar.json`, `data/asarlar.json` va `data/test-savollari.json` fayllarini o‘qib, `database/seed.sql` ni yangilaydi. Har bir JSON o‘zgartirilgandan so‘ng skriptni qayta ishga tushirib, seed’ni bazaga qayta import qiling.

### 2. Konfiguratsiya

`api/config.php` standart qiymatlarni qaytaradi; ularni muhit o‘zgaruvchilari orqali o‘zgartirish mumkin:

| O‘zgaruvchi | Standart | Izoh |
|---|---|---|
| `MEROS_DB_HOST` | `127.0.0.1` | MySQL server manzili |
| `MEROS_DB_PORT` | `3306` | Port |
| `MEROS_DB_NAME` | `meros` | Baza nomi |
| `MEROS_DB_USER` | `root` | Foydalanuvchi |
| `MEROS_DB_PASS` | bo‘sh | Parol |
| `MEROS_ADMIN_TOKEN` | `meros-admin-2026` | Admin yozuvlari uchun token — **productionda albatta o‘zgartiring** |
| `MEROS_ALLOWED_ORIGINS` | localhost manzillari | CORS uchun ruxsat etilgan origin’lar (vergul bilan) |
| `MEROS_TIMEZONE` | `Asia/Tashkent` | Vaqt zonasi (PHP timezone ID yoki `+05:00` offset) |
| `MEROS_DEBUG` | `0` | `1` bo‘lsa 500 xatoliklar matni ko‘rinadi |

PowerShell’da muhit o‘zgaruvchilari bilan ishga tushirish misoli:

```powershell
$env:MEROS_DB_PASS = "sizning_parolingiz"
$env:MEROS_ADMIN_TOKEN = "kuchli-maxfiy-token"
php -S 127.0.0.1:8000
```

So‘ng brauzerda:

- Sayt: `http://127.0.0.1:8000/index.html`
- Admin panel: `http://127.0.0.1:8000/admin.html`
- API holati: `http://127.0.0.1:8000/api/index.php?resource=health`

Apache’da loyiha ildizini document root qilib ko‘rsating. `api/.htaccess` `mod_rewrite` yoqilganda qisqa URL’larni qo‘llaydi (`/api/adiblar`, `/api/adiblar/5`, `/api/adiblar/navoiy`). `api/src/.htaccess` va `database/.htaccess` klass hamda SQL fayllariga to‘g‘ridan-to‘g‘ri kirishni yopadi. `php -S` bilan ishlaganda `.htaccess` o‘qilmaydi — `api/index.php?resource=...` ko‘rinishidagi URL’lardan foydalaning (frontend aynan shunday ishlaydi).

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
| `GET` | `api/index.php?resource=test-savollari` | Faol savollar (`all=1` + token — barchasi) | ochiq / admin |
| `POST`/`PUT`/`DELETE` | `api/index.php?resource=test-savollari` | Savol CRUD | admin |
| `POST` | `api/index.php?resource=test-natijalari` | Natijani saqlash (ball serverda hisoblanadi) | ochiq |
| `GET` | `api/index.php?resource=test-natijalari&stats=1` yoki `resource=stats` | Statistika | admin |
| `GET` | `api/index.php?resource=test-natijalari` | Natijalar (`q`, `from`, `to`, `limit`, `offset`) | admin |
| `DELETE` | `api/index.php?resource=test-natijalari&id=1` | Natijani o‘chirish | admin |

**Admin himoyasi:** yozuv amallari `X-Admin-Token: <token>` sarlavhasini talab qiladi (`Authorization: Bearer <token>` ham qabul qilinadi). Token `hash_equals()` bilan tekshiriladi. Admin panel tokenni faqat `sessionStorage`da saqlaydi.

**Natija yuborish misoli** (`POST api/index.php?resource=test-natijalari`):

```json
{
  "ism": "Aziza",
  "javoblar": [
    { "savol_id": 1, "tanlov": 0 },
    { "savol_id": 2, "tanlov": 3 }
  ],
  "sarflangan_vaqt": 42
}
```

Server faol savollarni bazadan oladi, har bir `tanlov`ni `togri_javob` bilan solishtiradi, `ball`, `jami`, `foiz` va batafsil `javoblar`ni o‘zi hisoblab saqlaydi. Mijoz yuborgan ballga ishonilmaydi. `javoblar` massiv yoki `{ "savol_id": tanlov }` obyekti ko‘rinishida ham qabul qilinadi.

### 4. Kod tuzilishi (PHP OOP)

| Fayl | Vazifasi |
|---|---|
| `api/index.php` | Front controller: CORS, marshrutlash, JSON tanani o‘qish, endpointlar. |
| `api/bootstrap.php` | Konfiguratsiya, avtoyuklash (`spl_autoload_register`), xatoliklar handleri. |
| `api/config.php` | DB, token, CORS va boshqa sozlamalar. |
| `api/src/Database.php` | PDO singleton, `utf8mb4`, `ERRMODE_EXCEPTION`. |
| `api/src/BaseModel.php` | Umumiy CRUD: oq ro‘yxat (`fillable`), filtr/qidiruv/tartiblash/sahifalash, JSON ustunlar, validatsiya, 1062 xatolikni 409 ga aylantirish. |
| `api/src/Adib.php`, `Asar.php`, `TestSavol.php`, `TestNatija.php` | Model klasslari; `TestNatija` ballni serverda qayta hisoblaydi va statistika beradi. |
| `api/src/Auth.php` | `X-Admin-Token` / Bearer tekshiruvi. |
| `api/src/Response.php` | Yagona JSON javob formati. |
| `api/src/ApiException.php` | HTTP status va `details` bilan boshqariladigan xatolik. |

Barcha SQL so‘rovlar PDO prepared statement orqali bajariladi; jadval/ustun nomlari faqat klasslardagi oq ro‘yxatdan olinadi.

### 5. Frontend integratsiyasi va GitHub Pages

- `assets/js/api.js` — yengil API mijozi. `*.github.io` va `file:` protokolida API butunlay o‘chiriladi, shuning uchun GitHub Pages’dagi statik sayt avvalgidek JSON fayllardan ishlaydi va konsolda tarmoq xatolari chiqmaydi.
- Backend mavjud bo‘lganda (`MerosApi.enabled === true`):
  - adib modali ma’lumotni API’dan (`adiblar`), xato bo‘lsa `data/adiblar.json` dan oladi;
  - test savollari API’dan (`test-savollari`) olinadi, `jami` va progress shkalasi savollar soniga moslashadi;
  - test natijasini “Natijani saqlash” tugmasi bilan serverga yuborish mumkin;
  - asar kartalari (`data-book-id`) API’dagi `asarlar` bilan sinxronlanadi.
- `admin.html` + `assets/js/admin.js` + `assets/css/admin.css` — token orqali kirish, adiblar/asarlar/savollar uchun jadval, qidiruv, qo‘shish/tahrirlash/o‘chirish, natijalar ro‘yxati va statistika.

> **Muhim:** GitHub Pages faqat statik fayllarni xizmat qiladi va PHP’ni bajarmaydi. Jonli sayt `https://muhammadrizoisroilov90-cmd.github.io/meros-adabiyot-sayti/` da backend’siz ishlaydi; `admin.html` va API faqat PHP/MySQL o‘rnatilgan serverda (lokal yoki hostingda) ishlaydi.

## Papka tuzilishi

```text
.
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
│   ├── config.php           # DB, token, CORS sozlamalari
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
│   ├── schema.sql          # Jadvallar va v_test_statistika ko‘rinishi
│   └── seed.sql            # Boshlang‘ich ma’lumotlar (generatsiya qilinadi)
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
| `index.html` | Saytning semantik tuzilishi: header, hero, adiblar, kutubxona, test (natija saqlash formasi bilan), AJAX materiallari, kod oynasi, modal va toast. |
| `admin.html` | PHP/MySQL backend uchun admin panel sahifasi: token bilan kirish, tablar, jadval, statistikata va tahrirlash oynasi. |
| `assets/css/style.css` | Asosiy dizayn tizimi: ranglar, glassmorphism, tungi/kunduzgi mavzu, layout, kartalar (`.book-facts`, asarlar sinxroni), `quiz-save` natija formasi, animatsiyalar va responsive qoidalar. |
| `assets/css/lesson6.css` | 7-amaliy ish uchun AJAX paneli, skelet yuklanish, holat qatori va material kartochkalari stillari. |
| `assets/css/admin.css` | Admin panel uslublari: kirish kartasi, tablar, statistika, jadval, tahrirlash dialogi va toast. |
| `assets/js/api.js` | API mijozi (`window.MerosApi`): `list/get/create/update/remove`, `writers/books/quiz/saveResult/results/stats/health`; `*.github.io` va `file:` da o‘chadi. |
| `assets/js/app.js` | Asosiy interfeys: mavzu, mobil menyu, scroll, reveal animatsiyalari, adib filtri/qidiruvi, adib modali (API + JSON fallback), test (API savollari va natija saqlash), asarlar sinxroni, kod oynasi va PDF toast. |
| `assets/js/lesson6.js` | jQuery + AJAX: `GET` so‘rovi, `.done()`, `.fail()`, `.always()`, JSON tekshiruvi, event delegation va `slideToggle`. |
| `assets/js/admin.js` | Admin panel mantiqi: token bilan kirish, CRUD jadvallari, dinamik maydonlar, JSON validatsiya, statistika va natijalarni o‘chirish. |
| `data/adiblar.json` | 33 nafar adib haqidagi ma’lumotlar; backend bo‘lmaganda modal oyna va seed manbasi. |
| `data/asarlar.json` | 16 ta asar haqidagi normalizatsiyalangan ma’lumotlar; API va seed manbasi. |
| `data/test-savollari.json` | 5 ta test savoli; backend bo‘lmaganda fallback va seed manbasi. |
| `data/materiallar.json` | 6 ta qo‘shimcha o‘quv materiali; AJAX bo‘limi shu fayldan yuklaydi. |
| `database/schema.sql` | `adiblar`, `asarlar`, `test_savollari`, `test_natijalari` jadvallari va `v_test_statistika` ko‘rinishi. |
| `database/seed.sql` | `tools/build-seed.js` orqali JSON’lardan yaratilgan boshlang‘ich SQL ma’lumotlari. |
| `api/` | PHP OOP backend: front controller, bootstrap, config va `src/` klasslari (`Database`, `BaseModel`, `Adib`, `Asar`, `TestSavol`, `TestNatija`, `Auth`, `Response`, `ApiException`). |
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
9. **Bilim testi** — savollar API’dan yoki `data/test-savollari.json`dan; dinamik savollar soni, javob tekshiruvi, ball, natija va natijani serverga saqlash.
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
