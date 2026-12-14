-- Migrasi 002: kolom is_active untuk tabel users.
-- Database yang dibuat dari 001_schema.sql sebelum kolom ini ada
-- (salira.db lama di komputer yang sudah jalan) belum punya kolom ini,
-- karena CREATE TABLE IF NOT EXISTS tidak mengubah tabel yang sudah ada.
-- File ini dijalankan oleh EnsureUsersActiveColumn di internal/db/db.go
-- HANYA kalau kolom is_active belum ada (dicek lewat PRAGMA table_info),
-- jadi aman dijalankan berulang kali.
ALTER TABLE users ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1;
