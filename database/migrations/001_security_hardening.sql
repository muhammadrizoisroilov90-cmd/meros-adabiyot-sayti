-- ============================================================================
-- MEROS — 001 xavfsizlikni kuchaytirish migratsiyasi
--
-- Eski (schema.sql ning avvalgi versiyasi bilan yaratilgan) bazani yangilaydi:
--   1) test_natijalari jadvaliga `foydalanuvchi_id` ustuni va indeksini qo‘shadi;
--   2) urinishlarni cheklash uchun `test_urinishlari` jadvalini yaratadi.
--
-- Ishlatish (bir marta, mavjud ma’lumotlar saqlanadi):
--   mysql -u root -p meros < database/migrations/001_security_hardening.sql
--
-- Yangi bazani noldan yaratayotgan bo‘lsangiz, bu fayl kerak emas —
-- database/schema.sql yangilangan tuzilmani allaqachon o‘z ichiga oladi.
-- ============================================================================

USE meros;

SET NAMES utf8mb4;

ALTER TABLE test_natijalari
  ADD COLUMN foydalanuvchi_id VARCHAR(36) NOT NULL DEFAULT ''
    COMMENT 'Mijozning doimiy UUID v4 identifikatori' AFTER id,
  ADD KEY idx_natijalar_foydalanuvchi (foydalanuvchi_id, yaratilgan_vaqt);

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
