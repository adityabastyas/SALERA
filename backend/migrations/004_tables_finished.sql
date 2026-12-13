-- Migrasi 004: kolom finished di tabel tables (Paket B, 2026-12-13).
-- finished=1 berarti pelanggan meja itu sudah menekan "Selesai & Bayar
-- di Kasir": server menolak pesanan baru untuk meja itu sampai kasir
-- melunasi tagihannya atau membuka kunci meja, supaya link lama yang
-- tersimpan di HP tidak bisa dipakai pesan lagi setelah tamu pergi.
-- Database lama mendapat kolom ini lewat EnsureTablesFinishedColumn
-- di db.go (ALTER TABLE hanya kalau kolom belum ada), seperti 002/003.
ALTER TABLE tables ADD COLUMN finished INTEGER NOT NULL DEFAULT 0;
