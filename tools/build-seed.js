/* ============================================================================
   MEROS — MySQL seed generator
   data/adiblar.json, data/asarlar.json va data/test-savollari.json asosida
   database/seed.sql faylini qayta yaratadi.

   Ishlatish:
     node tools/build-seed.js
   ========================================================================== */
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const readJson = (name) => JSON.parse(fs.readFileSync(path.join(root, "data", name), "utf8"));

const adiblar = readJson("adiblar.json");
const asarlar = readJson("asarlar.json");
const savollar = readJson("test-savollari.json");

function sqlString(value) {
  if (value === null || value === undefined) return "NULL";
  const text = String(value)
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "''")
    .replace(/\0/g, "\\0")
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r")
    .replace(/\x1a/g, "\\Z");
  return "'" + text + "'";
}

function jsonString(value) {
  return sqlString(JSON.stringify(value === undefined ? null : value));
}

function rows(values) {
  return values.map((row) => "  (" + row.join(", ") + ")").join(",\n");
}

const lines = [];
lines.push("-- ============================================================================");
lines.push("-- MEROS — boshlang‘ich ma’lumotlar (seed)");
lines.push("-- Avtomatik yaratilgan: node tools/build-seed.js");
lines.push("-- Ishlatish: mysql -u root -p < database/seed.sql");
lines.push("-- ============================================================================");
lines.push("");
lines.push("USE meros;");
lines.push("SET NAMES utf8mb4;");
lines.push("");

// ---------------------------------------------------------------------------
// Adiblar
// ---------------------------------------------------------------------------
lines.push("-- Adiblar: " + adiblar.length + " ta");
lines.push("INSERT INTO adiblar");
lines.push("  (slug, ism, yillar, davr, kasb, qisqa, batafsil, iqtibos, iqtibos_manba, asarlar, faktlar, manba, rasm)");
lines.push("VALUES");
lines.push(rows(adiblar.map((a) => [
  sqlString(a.id),
  sqlString(a.ism),
  sqlString(a.yillar),
  sqlString(a.davr),
  sqlString(a.kasb || ""),
  sqlString(a.qisqa || ""),
  sqlString(a.batafsil || ""),
  sqlString(a.iqtibos || null),
  sqlString(a.iqtibosManba || null),
  jsonString(a.asarlar || []),
  jsonString(a.faktlar || []),
  sqlString(a.manba || null),
  sqlString(a.rasm)
])));
lines.push("ON DUPLICATE KEY UPDATE");
lines.push("  ism = VALUES(ism),");
lines.push("  yillar = VALUES(yillar),");
lines.push("  davr = VALUES(davr),");
lines.push("  kasb = VALUES(kasb),");
lines.push("  qisqa = VALUES(qisqa),");
lines.push("  batafsil = VALUES(batafsil),");
lines.push("  iqtibos = VALUES(iqtibos),");
lines.push("  iqtibos_manba = VALUES(iqtibos_manba),");
lines.push("  asarlar = VALUES(asarlar),");
lines.push("  faktlar = VALUES(faktlar),");
lines.push("  manba = VALUES(manba),");
lines.push("  rasm = VALUES(rasm);");
lines.push("");

// ---------------------------------------------------------------------------
// Asarlar
// ---------------------------------------------------------------------------
lines.push("-- Asarlar: " + asarlar.length + " ta");
lines.push("INSERT INTO asarlar");
lines.push("  (slug, nom, muallif, yil, janr, annotatsiya, davr, mavzular, nega_oqish, pdf_fayl, tartib, qoshimcha)");
lines.push("VALUES");
lines.push(rows(asarlar.map((a) => [
  sqlString(a.id),
  sqlString(a.nom),
  sqlString(a.muallif),
  sqlString(a.yil),
  sqlString(a.janr),
  sqlString(a.annotatsiya || ""),
  sqlString(a.davr || ""),
  jsonString(a.mavzular || []),
  sqlString(a.nega_oqish || null),
  sqlString(a.pdf_fayl),
  Number(a.tartib) || 0,
  jsonString(a.qoshimcha || {})
])));
lines.push("ON DUPLICATE KEY UPDATE");
lines.push("  nom = VALUES(nom),");
lines.push("  muallif = VALUES(muallif),");
lines.push("  yil = VALUES(yil),");
lines.push("  janr = VALUES(janr),");
lines.push("  annotatsiya = VALUES(annotatsiya),");
lines.push("  davr = VALUES(davr),");
lines.push("  mavzular = VALUES(mavzular),");
lines.push("  nega_oqish = VALUES(nega_oqish),");
lines.push("  pdf_fayl = VALUES(pdf_fayl),");
lines.push("  tartib = VALUES(tartib),");
lines.push("  qoshimcha = VALUES(qoshimcha);");
lines.push("");

// ---------------------------------------------------------------------------
// Test savollari
// ---------------------------------------------------------------------------
lines.push("-- Test savollari: " + savollar.length + " ta");
lines.push("INSERT INTO test_savollari");
lines.push("  (id, savol, variantlar, togri_javob, izoh, tartib, faol)");
lines.push("VALUES");
lines.push(rows(savollar.map((s, i) => [
  i + 1,
  sqlString(s.savol),
  jsonString(s.variantlar || []),
  Number(s.togri_javob) || 0,
  sqlString(s.izoh || null),
  Number(s.tartib) || i + 1,
  s.faol === 0 ? 0 : 1
])));
lines.push("ON DUPLICATE KEY UPDATE");
lines.push("  savol = VALUES(savol),");
lines.push("  variantlar = VALUES(variantlar),");
lines.push("  togri_javob = VALUES(togri_javob),");
lines.push("  izoh = VALUES(izoh),");
lines.push("  tartib = VALUES(tartib),");
lines.push("  faol = VALUES(faol);");
lines.push("");

fs.writeFileSync(path.join(root, "database", "seed.sql"), lines.join("\n") + "\n", "utf8");
console.log("database/seed.sql yaratildi:", adiblar.length, "adib,", asarlar.length, "asar,", savollar.length, "savol");
