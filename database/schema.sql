-- ============================================================================
-- MEROS — o‘zbek tili va adabiyoti ta’limiy platformasi
-- MySQL / MariaDB sxemasi
--
-- Ishlatish:
--   mysql -u root -p < database/schema.sql
--   mysql -u root -p < database/seed.sql
--
-- Yoki phpMyAdmin’da avval schema.sql, keyin seed.sql faylini import qiling.
--
-- Mavjud (eski) bazani yangilash uchun bir marta:
--   mysql -u root -p meros < database/migrations/001_security_hardening.sql
-- ============================================================================

CREATE DATABASE IF NOT EXISTS meros
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE meros;

SET NAMES utf8mb4;
SET time_zone = '+05:00';

-- ----------------------------------------------------------------------------
-- 1. Adiblar
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS adiblar (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug VARCHAR(64) NOT NULL,
  ism VARCHAR(160) NOT NULL,
  yillar VARCHAR(40) NOT NULL,
  davr VARCHAR(60) NOT NULL,
  kasb VARCHAR(200) NOT NULL DEFAULT '',
  qisqa TEXT NOT NULL,
  batafsil MEDIUMTEXT NOT NULL,
  iqtibos TEXT NULL,
  iqtibos_manba VARCHAR(200) NULL,
  asarlar LONGTEXT NULL COMMENT 'JSON massiv: asar nomlari',
  faktlar LONGTEXT NULL COMMENT 'JSON massiv: qisqa faktlar',
  manba VARCHAR(255) NULL,
  rasm VARCHAR(255) NOT NULL,
  yaratilgan_vaqt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  yangilangan_vaqt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_adiblar_slug (slug),
  KEY idx_adiblar_davr (davr),
  KEY idx_adiblar_ism (ism)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. Asarlar (kitoblar)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS asarlar (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug VARCHAR(64) NOT NULL,
  nom VARCHAR(160) NOT NULL,
  muallif VARCHAR(160) NOT NULL,
  yil VARCHAR(40) NOT NULL,
  janr VARCHAR(80) NOT NULL,
  annotatsiya TEXT NOT NULL,
  davr VARCHAR(80) NOT NULL DEFAULT '',
  mavzular LONGTEXT NULL COMMENT 'JSON massiv: asosiy mavzular',
  nega_oqish TEXT NULL,
  pdf_fayl VARCHAR(255) NOT NULL,
  tartib INT NOT NULL DEFAULT 0,
  qoshimcha LONGTEXT NULL COMMENT 'JSON obyekt: about, context, style, legacy, faktlar, savollar, iqtibos, muqova',
  yaratilgan_vaqt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  yangilangan_vaqt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_asarlar_slug (slug),
  KEY idx_asarlar_janr (janr),
  KEY idx_asarlar_tartib (tartib),
  KEY idx_asarlar_muallif (muallif)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. Test savollari
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS test_savollari (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  savol TEXT NOT NULL,
  variantlar LONGTEXT NOT NULL COMMENT 'JSON massiv: 4 ta javob varianti',
  togri_javob TINYINT UNSIGNED NOT NULL COMMENT '0 dan 3 gacha indeks',
  izoh TEXT NULL,
  tartib INT NOT NULL DEFAULT 0,
  faol TINYINT(1) NOT NULL DEFAULT 1,
  yaratilgan_vaqt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  yangilangan_vaqt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_savollar_faol_tartib (faol, tartib)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. Test natijalari
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS test_natijalari (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  foydalanuvchi_id VARCHAR(36) NOT NULL DEFAULT '' COMMENT 'Mijozning doimiy UUID v4 identifikatori',
  ism VARCHAR(80) NULL,
  ball TINYINT UNSIGNED NOT NULL,
  jami TINYINT UNSIGNED NOT NULL,
  foiz DECIMAL(5,2) NOT NULL,
  javoblar LONGTEXT NULL COMMENT 'JSON massiv: foydalanuvchi javoblari va server tahlili',
  sarflangan_vaqt INT UNSIGNED NULL COMMENT 'soniyalarda',
  yaratilgan_vaqt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_natijalar_vaqt (yaratilgan_vaqt),
  KEY idx_natijalar_ball (ball),
  KEY idx_natijalar_foydalanuvchi (foydalanuvchi_id, yaratilgan_vaqt)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. Test natijasini saqlashga urinishlar (rate limiting)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS test_urinishlari (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  foydalanuvchi_id VARCHAR(36) NOT NULL DEFAULT '' COMMENT 'Yaroqli UUID v4 yoki bo‘sh',
  ip_manzil VARCHAR(45) NOT NULL DEFAULT '' COMMENT 'REMOTE_ADDR manzili',
  muvaffaqiyatli TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1 — natija saqlandi, 0 — rad etilgan/xato',
  yaratilgan_vaqt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_urinishlar_foydalanuvchi (foydalanuvchi_id, yaratilgan_vaqt),
  KEY idx_urinishlar_ip (ip_manzil, yaratilgan_vaqt),
  KEY idx_urinishlar_vaqt (yaratilgan_vaqt)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Foydali ko‘rinish: test bo‘yicha umumiy statistika
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_test_statistika AS
SELECT
  COUNT(*) AS urinishlar,
  ROUND(AVG(ball), 2) AS ortacha_ball,
  ROUND(AVG(foiz), 2) AS ortacha_foiz,
  MAX(ball) AS eng_yaxshi_ball,
  MIN(ball) AS eng_past_ball,
  MAX(jami) AS savollar_soni
FROM test_natijalari;
