/* ==========================================================================
   MEROS — kutubxona PDF ma'lumotnomalarini yaratish
   Ishlatish: node tools/generate-pdfs.js
   Natija: assets/pdf/*.pdf
   ========================================================================== */
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const root = path.resolve(__dirname, "..");
const dataPath = path.join(__dirname, "pdf-data.json");
const buildDir = path.join(__dirname, "pdf-build");
const pdfDir = path.join(root, "assets", "pdf");
const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const port = 9400 + Math.floor(Math.random() * 400);
const profile = path.join(__dirname, "pdf-chrome-profile");

fs.mkdirSync(buildDir, { recursive: true });
fs.mkdirSync(pdfDir, { recursive: true });

const books = JSON.parse(fs.readFileSync(dataPath, "utf8"));

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function hexToRgba(hex, alpha) {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function coverStyles(book) {
  return `--from:${book.cover.from};--to:${book.cover.to};--accent:${book.cover.accent};--accent-soft:${hexToRgba(book.cover.accent, 0.2)};`;
}

function buildHtml(book) {
  const titleSize = book.title.length > 16 ? 37 : book.title.length > 12 ? 43 : 52;
  const themes = book.themes.map(t => `<span>${escapeHtml(t)}</span>`).join("");
  const paragraphs = book.about.map(p => `<p>${escapeHtml(p)}</p>`).join("");
  const authorInitial = book.author.replace(/[“”‘’]/g, "").charAt(0).toUpperCase();

  return `<!DOCTYPE html>
<html lang="uz">
<head>
<meta charset="UTF-8">
<title>${escapeHtml(book.title)} — ${escapeHtml(book.author)} | Meros</title>
<link rel="stylesheet" href="../../assets/fonts/fonts.css">
<style>
  @page { size: A4; margin: 0; }
  *, *::before, *::after { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    font-family: "Manrope", "Segoe UI", sans-serif;
    color: #1a2a22;
    background: #fff;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    font-size: 10.2pt;
    line-height: 1.58;
  }
  .page {
    position: relative;
    width: 210mm;
    height: 297mm;
    overflow: hidden;
    background: #fffdf8;
    break-after: page;
    page-break-after: always;
  }
  .page:last-child { break-after: auto; page-break-after: auto; }

  /* ---------- Muqova ---------- */
  .cover {
    padding: 17mm 18mm 15mm;
    color: #f8f2e5;
    background:
      radial-gradient(circle at 84% 14%, var(--accent-soft), transparent 36%),
      radial-gradient(circle at 8% 92%, rgba(255, 255, 255, 0.06), transparent 42%),
      linear-gradient(155deg, var(--from), var(--to));
    display: flex;
    flex-direction: column;
  }
  .cover::before {
    content: "";
    position: absolute;
    inset: 0;
    opacity: 0.22;
    background-image: radial-gradient(rgba(255, 255, 255, 0.42) 0.55px, transparent 0.55px);
    background-size: 6.4mm 6.4mm;
    -webkit-mask-image: linear-gradient(180deg, #000, transparent 72%);
    mask-image: linear-gradient(180deg, #000, transparent 72%);
  }
  .cover::after {
    content: "";
    position: absolute;
    inset: 8.5mm;
    border: 0.3mm solid rgba(255, 255, 255, 0.2);
    border-radius: 2.2mm;
    pointer-events: none;
  }
  .cover-top {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10mm;
  }
  .brand { display: flex; align-items: center; gap: 4mm; }
  .brand-seal {
    display: grid;
    place-items: center;
    width: 13mm;
    height: 13mm;
    border-radius: 3.4mm;
    background: linear-gradient(145deg, #f3d99c, #d3a755);
    color: #1c1609;
    font-family: "Fraunces", Georgia, serif;
    font-size: 24pt;
    line-height: 1;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.55);
  }
  .brand-copy { display: flex; flex-direction: column; line-height: 1.05; }
  .brand-copy strong {
    font-family: "Fraunces", Georgia, serif;
    font-size: 19pt;
    font-weight: 500;
    letter-spacing: -0.03em;
  }
  .brand-copy span {
    margin-top: 2mm;
    color: rgba(248, 242, 229, 0.62);
    font-size: 6.4pt;
    font-weight: 700;
    letter-spacing: 0.22em;
    text-transform: uppercase;
  }
  .cover-label {
    padding: 2.2mm 3.4mm;
    border: 0.3mm solid rgba(255, 255, 255, 0.24);
    border-radius: 999px;
    color: rgba(248, 242, 229, 0.76);
    font-family: "JetBrains Mono", monospace;
    font-size: 6pt;
    letter-spacing: 0.13em;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .cover-main {
    position: relative;
    z-index: 2;
    margin-top: 37mm;
    max-width: 148mm;
  }
  .genre {
    display: inline-flex;
    padding: 2mm 3.6mm;
    border: 0.3mm solid var(--accent);
    border-radius: 999px;
    color: var(--accent);
    font-size: 6.6pt;
    font-weight: 800;
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }
  .cover h1 {
    margin: 7mm 0 0;
    font-family: "Fraunces", Georgia, serif;
    font-size: ${titleSize}pt;
    font-weight: 400;
    line-height: 0.98;
    letter-spacing: -0.045em;
    color: #fffaf0;
  }
  .cover-author {
    margin: 7mm 0 0;
    color: var(--accent);
    font-family: "Fraunces", Georgia, serif;
    font-size: 18pt;
    font-style: italic;
    line-height: 1.2;
  }
  .cover-years {
    margin: 3mm 0 0;
    color: rgba(248, 242, 229, 0.62);
    font-family: "JetBrains Mono", monospace;
    font-size: 7pt;
    letter-spacing: 0.09em;
  }
  .cover-watermark {
    position: absolute;
    top: 64mm;
    right: 10mm;
    z-index: 1;
    color: var(--accent);
    font-family: "Fraunces", Georgia, serif;
    font-size: 190pt;
    font-weight: 600;
    line-height: 0.8;
    opacity: 0.1;
    letter-spacing: -0.05em;
    pointer-events: none;
  }
  .cover-rule {
    position: relative;
    z-index: 2;
    width: 34mm;
    height: 0.5mm;
    margin-top: auto;
    margin-bottom: 8mm;
    background: linear-gradient(90deg, var(--accent), transparent);
  }
  .cover-bottom {
    position: relative;
    z-index: 2;
    display: grid;
    grid-template-columns: 1fr 32mm;
    gap: 10mm;
    align-items: end;
    padding-top: 7mm;
    border-top: 0.3mm solid rgba(255, 255, 255, 0.18);
  }
  .cover-annotation {
    max-width: 122mm;
    margin: 0;
    color: rgba(248, 242, 229, 0.82);
    font-size: 10.4pt;
    line-height: 1.62;
  }
  .cover-meta {
    display: flex;
    flex-direction: column;
    gap: 2mm;
    text-align: right;
    color: rgba(248, 242, 229, 0.52);
    font-family: "JetBrains Mono", monospace;
    font-size: 6pt;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .cover-meta strong { color: var(--accent); font-weight: 500; }

  /* ---------- Ma'lumot varaqasi ---------- */
  .sheet {
    padding: 16mm 18mm 13mm;
    display: flex;
    flex-direction: column;
    background:
      radial-gradient(circle at 100% 0%, rgba(226, 189, 118, 0.13), transparent 30%),
      #fffdf8;
  }
  .sheet-head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 10mm;
    padding-bottom: 5mm;
    border-bottom: 0.35mm solid #e1d9c8;
  }
  .sheet-kicker {
    display: block;
    margin-bottom: 1.6mm;
    color: #a97b2d;
    font-family: "JetBrains Mono", monospace;
    font-size: 6.2pt;
    letter-spacing: 0.17em;
    text-transform: uppercase;
  }
  .sheet-head h1 {
    margin: 0;
    font-family: "Fraunces", Georgia, serif;
    font-size: 22pt;
    font-weight: 500;
    line-height: 1.05;
    letter-spacing: -0.035em;
  }
  .sheet-head h1 span {
    color: #7c8b82;
    font-size: 10pt;
    font-style: italic;
    font-weight: 400;
  }
  .sheet-author {
    flex: none;
    padding-bottom: 1mm;
    color: #5d6d64;
    font-size: 8pt;
    text-align: right;
    line-height: 1.45;
  }
  .sheet-author strong { display: block; color: #1a2a22; font-size: 9.4pt; }

  .sheet-body { padding-top: 7mm; }
  .block { margin-bottom: 7mm; }
  .block:last-child { margin-bottom: 0; }
  .block h2 {
    display: flex;
    align-items: center;
    gap: 2.6mm;
    margin: 0 0 3mm;
    color: #1a2a22;
    font-size: 8.4pt;
    font-weight: 800;
    letter-spacing: 0.13em;
    text-transform: uppercase;
  }
  .block h2 span {
    display: grid;
    place-items: center;
    width: 6.4mm;
    height: 6.4mm;
    border: 0.3mm solid #d8c69e;
    border-radius: 50%;
    background: #f7efdc;
    color: #9a6f24;
    font-family: "JetBrains Mono", monospace;
    font-size: 5.8pt;
    letter-spacing: 0;
  }
  .block p { margin: 0 0 2.6mm; color: #40534a; text-align: justify; }
  .block p:last-child { margin-bottom: 0; }
  .block p::first-letter { font-weight: 700; color: #1a2a22; }

  .themes { display: flex; flex-wrap: wrap; gap: 2mm; }
  .themes span {
    padding: 1.8mm 3.2mm;
    border: 0.3mm solid #ddd2ba;
    border-radius: 999px;
    background: #fbf6e9;
    color: #6d5525;
    font-size: 7.8pt;
    font-weight: 600;
  }

  .why {
    padding: 5mm 5.5mm;
    border-left: 1mm solid #c9a45c;
    border-radius: 0 2mm 2mm 0;
    background: linear-gradient(90deg, #fbf4e3, #fffdf8);
  }
  .why h2 { margin-bottom: 2mm; }
  .why p { font-family: "Fraunces", Georgia, serif; font-size: 11.2pt; font-style: italic; line-height: 1.55; color: #2a3d33; }
  .why p::first-letter { font-weight: 400; }

  .author-box {
    display: grid;
    grid-template-columns: 13mm 1fr;
    gap: 4.5mm;
    padding: 5mm;
    border: 0.3mm solid #e1d9c8;
    border-radius: 2.4mm;
    background: #fcf8ee;
  }
  .author-mark {
    display: grid;
    place-items: center;
    width: 13mm;
    height: 13mm;
    border-radius: 50%;
    background: linear-gradient(145deg, #1a4d3a, #0d2b20);
    color: #e2bd76;
    font-family: "Fraunces", Georgia, serif;
    font-size: 17pt;
  }
  .author-box strong { display: block; font-size: 10pt; }
  .author-box .author-years {
    display: block;
    margin: 0.8mm 0 1.8mm;
    color: #9a6f24;
    font-family: "JetBrains Mono", monospace;
    font-size: 6.4pt;
    letter-spacing: 0.06em;
  }
  .author-box p { margin: 0; color: #52655b; font-size: 8.6pt; line-height: 1.55; text-align: left; }

  .sheet-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10mm;
    margin-top: auto;
    padding-top: 4mm;
    border-top: 0.3mm solid #e1d9c8;
    color: #8a978f;
    font-family: "JetBrains Mono", monospace;
    font-size: 6pt;
    letter-spacing: 0.07em;
    text-transform: uppercase;
  }
  .sheet-foot strong { color: #a97b2d; font-weight: 500; }

  @media screen {
    body { background: #ded8cb; padding: 16px; }
    .page { margin: 0 auto 18px; box-shadow: 0 18px 50px rgba(30, 40, 30, 0.22); }
  }
</style>
</head>
<body>
  <section class="page cover" style="${coverStyles(book)}">
    <div class="cover-top">
      <div class="brand">
        <span class="brand-seal">M</span>
        <span class="brand-copy"><strong>Meros</strong><span>kutubxona · pdf</span></span>
      </div>
      <span class="cover-label">Asar haqida ma’lumotnoma</span>
    </div>

    <span class="cover-watermark">${escapeHtml(book.cover.emblem)}</span>

    <div class="cover-main">
      <span class="genre">${escapeHtml(book.genre)}</span>
      <h1>${escapeHtml(book.title)}</h1>
      <p class="cover-author">${escapeHtml(book.author)}</p>
      <p class="cover-years">${escapeHtml(book.authorYears)} · ASAR: ${escapeHtml(book.year)}</p>
    </div>

    <div class="cover-rule"></div>

    <div class="cover-bottom">
      <p class="cover-annotation">${escapeHtml(book.annotation)}</p>
      <div class="cover-meta">
        <span><strong>PDF</strong> · 2 bet</span>
        <span>Meros · 2026</span>
        <span>Ta’limiy loyiha</span>
      </div>
    </div>
  </section>

  <section class="page sheet">
    <header class="sheet-head">
      <div>
        <span class="sheet-kicker">Meros kutubxonasi · adabiy portret</span>
        <h1>${escapeHtml(book.title)} <span>— ${escapeHtml(book.author)}</span></h1>
      </div>
      <div class="sheet-author">
        <strong>${escapeHtml(book.author)}</strong>
        ${escapeHtml(book.authorYears)} · ${escapeHtml(book.genre)}
      </div>
    </header>

    <div class="sheet-body">
      <section class="block">
        <h2><span>01</span> Asar haqida</h2>
        ${paragraphs}
      </section>

      <section class="block">
        <h2><span>02</span> Asosiy mavzular</h2>
        <div class="themes">${themes}</div>
      </section>

      <section class="block why">
        <h2><span>03</span> Nega o‘qish kerak?</h2>
        <p>${escapeHtml(book.why)}</p>
      </section>

      <section class="block author-box">
        <div class="author-mark">${escapeHtml(authorInitial)}</div>
        <div>
          <strong>${escapeHtml(book.author)}</strong>
          <span class="author-years">${escapeHtml(book.authorYears)} · ${escapeHtml(book.authorRole)}</span>
          <p>${escapeHtml(book.authorBio)}</p>
        </div>
      </section>
    </div>

    <footer class="sheet-foot">
      <span><strong>Meros</strong> · O‘zbek tili va adabiyoti</span>
      <span>${escapeHtml(book.genre)} · ${escapeHtml(book.year)}</span>
      <span>2 / 2</span>
    </footer>
  </section>
</body>
</html>`;
}

/* ---------- Chrome CDP orqali PDF chop etish ---------- */
const chrome = spawn(chromePath, [
  "--headless=new",
  "--disable-gpu",
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-extensions",
  "--mute-audio",
  "--remote-debugging-port=" + port,
  "--user-data-dir=" + profile,
  "about:blank"
], { stdio: "ignore" });

function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

async function getTarget() {
  for (let i = 0; i < 100; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await res.json();
      const page = list.find(item => item.type === "page");
      if (page && page.webSocketDebuggerUrl) return page;
    } catch (err) { /* Chrome hali tayyor emas */ }
    await sleep(150);
  }
  throw new Error("Chrome CDP endpoint javob bermadi.");
}

(async () => {
  const target = await getTarget();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  const pending = new Map();
  const waiters = new Map();
  let msgId = 0;

  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

  ws.onmessage = event => {
    const data = JSON.parse(event.data);
    if (data.id && pending.has(data.id)) {
      const { resolve, reject } = pending.get(data.id);
      pending.delete(data.id);
      if (data.error) reject(new Error(data.error.message));
      else resolve(data.result);
      return;
    }
    if (data.method && waiters.has(data.method)) {
      const list = waiters.get(data.method);
      waiters.delete(data.method);
      list.forEach(resolve => resolve(data.params));
    }
  };

  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++msgId;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  function waitFor(method, timeout = 15000) {
    return new Promise((resolve, reject) => {
      if (!waiters.has(method)) waiters.set(method, []);
      waiters.get(method).push(resolve);
      setTimeout(() => reject(new Error(method + " timeout")), timeout);
    });
  }

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 794,
    height: 1123,
    deviceScaleFactor: 1,
    mobile: false
  });

  for (const book of books) {
    const htmlPath = path.join(buildDir, book.id + ".html");
    fs.writeFileSync(htmlPath, buildHtml(book), "utf8");

    const url = `http://127.0.0.1:5500/tools/pdf-build/${book.id}.html?v=${Date.now()}`;
    const loaded = waitFor("Page.loadEventFired");
    await send("Page.navigate", { url });
    await loaded;
    await send("Runtime.evaluate", {
      expression: "document.fonts.ready.then(() => true)",
      awaitPromise: true,
      returnByValue: true
    });
    await sleep(350);

    // Print rejimini har bir kitob uchun alohida yoqish kerak: oldingi
    // sikldagi "screen" emulyatsiyasi aks holda ortiqcha bo'sh bet chiqaradi.
    await send("Emulation.setEmulatedMedia", { media: "print" });
    await sleep(120);

    const pdf = await send("Page.printToPDF", {
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: false,
      marginTop: 0,
      marginBottom: 0,
      marginLeft: 0,
      marginRight: 0,
      paperWidth: 8.2677,
      paperHeight: 11.6929
    });

    const buffer = Buffer.from(pdf.data, "base64");
    const pdfPath = path.join(pdfDir, book.id + ".pdf");
    fs.writeFileSync(pdfPath, buffer);
    const pageCount = (buffer.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
    console.log(`${book.id}.pdf — ${(buffer.length / 1024).toFixed(1)} KB, ${pageCount} bet`);

    // Vizual tekshirish uchun print rejimidagi PNG nusxalar
    await send("Emulation.setEmulatedMedia", { media: "print" });
    const shot1 = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
    fs.writeFileSync(path.join(buildDir, book.id + "-p1.png"), Buffer.from(shot1.data, "base64"));
    await send("Runtime.evaluate", {
      expression: "document.querySelector('.sheet').scrollIntoView({block:'start'})"
    });
    await sleep(200);
    const shot2 = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
    fs.writeFileSync(path.join(buildDir, book.id + "-p2.png"), Buffer.from(shot2.data, "base64"));
    await send("Emulation.setEmulatedMedia", { media: "screen" });
  }

  console.log("Tayyor: " + pdfDir);
  ws.close();
  chrome.kill();
  setTimeout(() => process.exit(0), 300);
})().catch(error => {
  console.error("PDF yaratishda xato:", error);
  try { chrome.kill(); } catch (err) { /* ignore */ }
  process.exit(1);
});
