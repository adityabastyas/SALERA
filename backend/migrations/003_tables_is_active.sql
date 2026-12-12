-- Migrasi 003: kolom is_active untuk tabel tables.
-- Meja dinonaktifkan (bukan dihapus permanen) supaya history pesanan dan
-- pembayaran di meja itu tetap utuh, dan meja bisa diaktifkan lagi.
-- Seperti migrasi 002 untuk users, file ini HANYA dijalankan kalau kolom
-- is_active belum ada (dicek lewat PRAGMA table_info di db.go).
-- Database baru tidak butuh file ini: kolomnya sudah ada di 001_schema.sql.
ALTER TABLE tables ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1;
