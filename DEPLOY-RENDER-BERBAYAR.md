# Deploy Berbayar Salira ke Render (sekitar $7,25/bulan)

Varian ini sama seperti deploy gratis, tapi backend-nya tidak tidur dan
database-nya awet. Cocok untuk 1 resto yang sedang buka. Render berbayar
butuh kartu (debit/kredit) di akunnya.

Biaya: Starter sekitar $7/bulan + disk 1 GB $0,25/bulan = sekitar
$7,25/bulan. Frontend static tetap gratis.

## Opsi A — Belum pernah deploy sama sekali

1. Salin isi `render-berbayar.yaml` menjadi `render.yaml` di root repo
   (timpa versi gratisnya), commit, merge ke `main`, push.
2. Ikuti langkah Blueprint di `DEPLOY-RENDER.md`, tapi saat Blueprint
   dibuat, isi `CUSTOMER_BASE_URL` dan `VITE_API_BASE_URL` dengan
   placeholder dulu, lalu ganti dengan URL asli setelah deploy pertama,
   sama seperti versi gratis.
3. Database pertama kali dibuat kosong di `/var/data/salira.db` di disk,
   lalu diisi data awal (seed) otomatis. Perubahan lewat Admin setelah
   itu tersimpan di disk dan tidak hilang saat deploy ulang.

## Opsi B — Service gratisnya sudah jalan

Tidak perlu buat Blueprint baru:

1. Di Dashboard Render, buka `salira-backend` > **Settings**, ubah
   **Instance Type** ke Starter, dan tambah **Persistent Disk**:
   nama `salira-data`, mount path `/var/data`, ukuran 1 GB.
2. Di **Environment**, tambah `DATABASE_PATH` = `/var/data/salira.db`,
   lalu Save. Service akan deploy ulang.
3. PERHATIAN: database lama yang ada di filesystem gratis TIDAK ikut
   pindah ke disk. Setelah pindah, database mulai dari seed lagi.
   Kalau sudah ada data pesanan/history yang mau disimpan, catat/ekspor
   dulu sebelum pindah, lalu isi ulang lewat Admin setelah pindah.
   Jangan pindah di tengah jam ramai.

## Setelah berbayar

- Backend selalu jalan, tidak ada jeda bangun sekitar semenit seperti
  di plan gratis.
- Edit kode tetap lewat push ke `main` seperti biasa; Render deploy
  ulang otomatis dan URL tetap sama.
- Backup: unduh salinan database secara berkala. Di plan ini belum ada
  backup otomatis file SQLite; jangan andalkan disk saja untuk data
  yang tidak boleh hilang. Nanti, kalau sudah pindah ke Postgres,
  backup-nya dari database itu.
- Kalau mau berhenti, ubah lagi plan-nya ke Free di Dashboard, tapi
  disk harus dilepas dulu dan data di disk tidak ikut kembali ke
  filesystem gratis.
