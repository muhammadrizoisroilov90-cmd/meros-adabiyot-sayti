# Meros — o‘zbek tili va adabiyoti ta’limiy platformasi

**Meros** — o‘zbek adabiyotining 33 nafar yirik adibi, 16 ta tanlangan asari, interaktiv test, AJAX materiallari va VS Code uslubidagi kod oynasini bir joyda jamlagan ta’limiy sayt. Dizayn iPhone’ga xos shisha (glassmorphism), yumshoq blur, emerald-oltin ranglar va tungi/kunduzgi rejimga tayangan.

## Asosiy imkoniyatlar

- 33 nafar adib kartasi (10 mumtoz, 6 jadid, 9 sovet, 8 mustaqillik); bosilganda JSON’dan to‘liq ma’lumot yuklanadigan modal oyna. Har bir portret 800×1000 px JPG formatida.
- 16 ta kitob muqovasi, har biri uchun 4 betlik PDF ma’lumotnoma. Har bir kartada asar davri, asosiy mavzular va “nega o‘qish kerak” izohi ko‘rsatilgan.
- Har bir kitobning **muqovasi** yoki ostidagi **“PDF yuklab olish”** tugmasi orqali mos PDF’ni yuklab olish.
- Adiblarni davr bo‘yicha filtrlash va ism bo‘yicha qidirish.
- 5 savolli interaktiv test, darhol izoh va natija.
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

## Papka tuzilishi

```text
.
├── .gitignore
├── .vscode
│   └── settings.json
├── index.html
├── README.md
├── assets
│   ├── css
│   │   ├── style.css
│   │   └── lesson6.css
│   ├── js
│   │   ├── app.js
│   │   └── lesson6.js
│   ├── fonts
│   ├── images
│   ├── pdf                 # 16 ta tayyor 4 betlik PDF ma’lumotnoma
│   └── vendor              # jQuery 3.7.1 va litsenziya
├── data
│   ├── adiblar.json
│   └── materiallar.json
└── tools
    ├── generate-pdfs.js    # PDF’larni qayta yaratish
    ├── pdf-data.json       # PDF matnlari
    └── serve.js            # mahalliy server
```

> `tools/pdf-build/` va `tools/pdf-chrome-profile/` — PDF yaratish paytida hosil bo‘ladigan vaqtinchalik fayllar. Ular `.gitignore` orqali repoga qo‘shilmaydi.

## Fayllar va ularning vazifalari

| Fayl | Vazifasi |
|---|---|
| `index.html` | Saytning semantik tuzilishi: header, hero, adiblar, kutubxona, test, AJAX materiallari, kod oynasi, modal va toast. |
| `assets/css/style.css` | Asosiy dizayn tizimi: ranglar, glassmorphism, tungi/kunduzgi mavzu, layout, kartalar, animatsiyalar va responsive qoidalar. |
| `assets/css/lesson6.css` | 7-amaliy ish uchun AJAX paneli, skelet yuklanish, holat qatori va material kartochkalari stillari. |
| `assets/js/app.js` | Asosiy interfeys: mavzu, mobil menyu, scroll, reveal animatsiyalari, adib filtri/qidiruvi, adib modali, test, kod oynasi va PDF toast. |
| `assets/js/lesson6.js` | jQuery + AJAX: `GET` so‘rovi, `.done()`, `.fail()`, `.always()`, JSON tekshiruvi, event delegation va `slideToggle`. |
| `data/adiblar.json` | 33 nafar adib haqidagi ma’lumotlar; modal oyna shu fayldan yuklaydi. |
| `data/materiallar.json` | 6 ta qo‘shimcha o‘quv materiali; AJAX bo‘limi shu fayldan yuklaydi. |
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
8. **Adib oynasi** — `data/adiblar.json`dan ma’lumot yuklab, modalda ko‘rsatish.
9. **Bilim testi** — 5 savol, javob tekshiruvi, ball va natija ekrani.
10. **Kod oynasi** — HTML/CSS/JS/JSON fayllarini yoritish va tablar orqali almashtirish.
11. **AJAX maslahatlari** — 404/empty holatlarini qanday tekshirish haqida yordam.
12. **PDF yuklab olish** — muqova va tugma bosilganda toast va yuklab olish.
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
