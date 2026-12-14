# Salira

Sistem pemesanan restoran Salira. Pelanggan scan QR di tiap meja dan pesan
dari HP, pesanan masuk ke layar dapur dan/atau kasir, kasir memproses
pembayaran tunai dan history-nya. Admin mengelola meja, menu, dan pengguna.

Dibangun bertahap bersama Muse, langkah demi langkah. Bahasa antarmuka:
Bahasa Indonesia.

## Status

- **Prototype UI:** sudah jadi sebagai Space "Salira UI Prototype"
  (satu file HTML, data contoh). Dipakai untuk melihat tampilan dulu.
- **Backend Tahap 2:** sudah jadi dan dites di `backend/` (Go + SQLite,
  tanpa Docker). Lihat `backend/README.md`.
- **Frontend Tahap 3:** belum ada kode React-nya. Folder `frontend/`
  di repo ini baru kerangka folder saja (lihat `frontend/README.md`).
  Tahap 3 nanti membangun ulang UI sebagai React (Vite) dan
  mengganti data contoh dengan API backend.

## Struktur repo (monorepo)

```
salira/
  README.md            # File ini.
  .gitignore           # Aturan abaikan untuk seluruh repo.
  backend/             # API Go + SQLite. Lihat backend/README.md.
    main.go
    go.mod
    migrations/
    internal/
      db/              # Buka DB, migrasi, seed data awal.
      auth/            # Bcrypt + JWT.
      sse/             # Realtime SSE dapur/kasir.
      handlers/        # Endpoint per domain: auth, catalog,
                       # orders, bills, settings, events.
  frontend/            # React + Vite (Tahap 3, belum ada kodenya).
    src/
      api/             # Panggil API backend (base URL, token JWT).
      features/
        customer/      # Tampilan pelanggan: menu, keranjang, checkout.
        kitchen/       # Tampilan dapur: status baru -> dimasak -> siap.
        cashier/       # Tampilan kasir: tagihan, bayar, history, manual.
        admin/         # Tampilan admin: meja, menu, user, pengaturan.
      components/      # Komponen dipakai bersama.
      assets/          # Foto menu (dipakai ulang dari prototype).
    public/
```

Catatan: `feature/` dipakai sebagai nama **branch Git**, bukan sebagai
nama folder di backend. Di backend, kode sudah terpisah rapi per domain
di `internal/handlers/`. Di frontend, folder per fitur memang dipakai,
sesuai kebiasaan React.

## Cara menjalankan

### Backend (sudah bisa jalan)

Butuh Go terbaru (1.26 atau lebih baru, sesuai `backend/go.mod`).
Detail lengkap ada di `backend/README.md`.

```bash
cd backend
go mod tidy
go run .
# Cek: http://localhost:8080/api/health
```

### Frontend (belum ada, Tahap 3)

Rencananya Vite di port 5173, API di `http://localhost:8080`.
Detailnya menyusul saat Tahap 3 dimulai, di `frontend/README.md`.

## Alur Git — biar GitHub selalu rapi

Repo ini satu repo untuk frontend dan backend. Branch `main` harus
selalu dalam keadaan bisa jalan. Jangan coding langsung di `main`.

1. Buat branch baru untuk satu fitur saja, dari `main`:

   ```bash
   git checkout main
   git pull origin main
   git checkout -b feature/nama-fitur
   ```

   Contoh nama branch:
   `feature/frontend-customer`, `feature/backend-pay`,
   `feature/frontend-kasir`, `fix/backend-tax`, `docs/readme`.

2. Kerjakan, tes sampai jalan, lalu commit dengan pesan yang jelas:

   ```bash
   git add .
   git commit -m "feat(frontend): halaman pelanggan"
   ```

   Awalan pesan yang dipakai: `feat:` fitur baru, `fix:` perbaikan bug,
   `docs:` dokumen saja, `refactor:` rapikan kode tanpa ubah perilaku.

3. Selesai, merge kembali ke `main`, push, lalu hapus branch-nya:

   ```bash
   git checkout main
   git merge feature/nama-fitur
   git push origin main
   git branch -d feature/nama-fitur
   ```

4. Ulangi dari langkah 1 untuk fitur berikutnya. Satu fitur, satu
   branch, satu commit yang jelas. Itu saja kuncinya.

Yang tidak boleh ikut ter-commit (sudah ada di `.gitignore`):
`.env`, file database `*.db`, `node_modules/`, dan folder hasil build.

## Alur copas dari Muse ke VS Code

Muse tidak bisa push langsung ke GitHub Aditya. Jadi alurnya:

1. Muse buatkan file per fitur, lengkap dengan path-nya,
   misalnya `frontend/src/features/customer/CustomerPage.jsx`.
2. Aditya salin/download file itu ke folder yang sama di VS Code,
   di branch fitur yang sedang dikerjakan.
3. Aditya jalankan dan tes sampai jalan di komputernya.
4. Aditya commit dan push dari VS Code seperti alur di atas.

## Pertama kali di komputer baru (VS Code + GitHub)

Jalankan sekali saja, di folder `salira/` di komputermu. Ganti
`USERNAME` dan `NAMA-REPO` dengan punyamu. Kalau repo GitHub-nya
sudah dibuat kosong, pakai perintah ini:

```bash
git init
git add .
git commit -m "chore: struktur awal salira (backend tahap 2 + kerangka frontend)"
git branch -M main
git remote add origin https://github.com/USERNAME/NAMA-REPO.git
git push -u origin main
```

Kalau repo-nya sudah ada isinya di GitHub, clone dulu, lalu salin
file-file dari Muse ke dalam folder hasil clone, baru commit dan push.

## Yang belum ada

- Kelola user dan ganti password lewat API.
- Print thermal dan buka laci uang otomatis (butuh hardware fisik).
- Pembayaran non-tunai (QRIS/e-money), saat ini hanya tunai.
- Docker/Postgres, hanya kalau nanti deploy ke server.
