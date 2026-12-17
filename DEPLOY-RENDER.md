# Deploy Gratis Salira ke Render

Deploy gratis ini untuk **coba online dulu**, bukan untuk operasional resto.
Alasannya: service gratis Render tidur setelah 15 menit tidak ada traffic,
dan file database SQLite-nya hilang setiap deploy ulang / restart, jadi
semua perubahan lewat Admin kembali ke data awal. Untuk resto yang sedang
buka, nanti pindah ke VPS (lihat obrolan soal biaya deploy).

## Yang kamu butuhkan

- Repo GitHub `adityabastyas/SALIRA`, branch `main` sudah berisi semua
  kode terbaru (pelanggan, dapur, kasir, Admin) **dan** file `render.yaml`
  di root repo.
- Akun Render gratis, daftar/login dengan GitHub di https://render.com

## Langkah 1 — Masukkan `render.yaml` ke `main`

Dari folder `SALIRA`, di branch baru supaya `main` tetap aman:

```bash
git checkout main
git pull
git checkout -b feature/deploy-render
```

Ekstrak zip deploy ke root `SALIRA` (file `render.yaml` harus langsung di
`SALIRA/render.yaml`, bukan `SALIRA/render.yaml/render.yaml`), lalu:

```bash
git add render.yaml DEPLOY-RENDER.md
git commit -m "chore: blueprint deploy gratis Render"
git push -u origin feature/deploy-render
```

Lalu merge ke `main` seperti biasa (pull, merge, push), atau lewat Pull
Request di GitHub. Render akan deploy dari `main`.

## Langkah 2 — Buat Blueprint di Render

1. Di Dashboard Render, klik **New > Blueprint**.
2. Pilih repo `adityabastyas/SALIRA`, branch `main`.
3. Render mendeteksi `render.yaml` dan menampilkan 2 service:
   `salira-backend` (Go) dan `salira-frontend` (static).
4. Render akan meminta 2 environment variable:
   - `CUSTOMER_BASE_URL` (backend)
   - `VITE_API_BASE_URL` (frontend)

   URL aslinya belum ada saat pertama kali dibuat, jadi isi dulu keduanya
   dengan placeholder `https://isi-nanti.onrender.com`, lalu klik
   **Apply / Create**. `JWT_SECRET` dibuat otomatis oleh Render
   (`generateValue: true` di `render.yaml`), jangan diisi manual.
5. Tunggu kedua deploy selesai (status **Live**). Catat URL asli dari
   Dashboard, misal:
   - Backend: `https://salira-backend-xxxx.onrender.com`
   - Frontend: `https://salira-frontend-xxxx.onrender.com`

## Langkah 3 — Sambungkan URL asli (wajib, kalau tidak, frontend tidak jalan)

1. Buka service `salira-backend` > **Environment**, ubah
   `CUSTOMER_BASE_URL` menjadi URL frontend asli (tanpa `/` di akhir),
   klik **Save Changes**. Backend akan deploy ulang otomatis.
2. Buka service `salira-frontend` > **Environment**, ubah
   `VITE_API_BASE_URL` menjadi URL backend asli (tanpa `/` di akhir),
   klik **Save Changes**. Frontend akan build ulang otomatis.
   `VITE_API_BASE_URL` dibaca saat build, jadi mengubahnya di Dashboard
   saja tidak cukup tanpa build ulang — Render melakukannya otomatis
   saat kamu Save.
3. Tunggu keduanya **Live** lagi.

## Langkah 4 — Tes

1. Buka URL frontend, tambahkan `?table=5`, misal
   `https://salira-frontend-xxxx.onrender.com/order?table=5`.
   Kalau backend masih tidur, tunggu sekitar semenit lalu muat ulang.
2. Pesan dari HP, cek muncul di `/kitchen` (login `kasir` / `kasir123`).
3. Bayar di `/cashier`, cek history.
4. Buka `/admin` (login `admin` / `admin123`), cek QR meja mengarah ke
   URL frontend asli, bukan `localhost`.

## Mengedit dan menyempurnakan deployan

Bisa, dan ini alur normalnya. Setiap perbaikan dilakukan di komputermu,
bukan di Dashboard Render:

1. Edit kode di VS Code seperti biasa, di branch fitur.
2. Tes lokal dulu (`go run .` dan `npm run dev`).
3. Commit, merge ke `main`, push ke GitHub.
4. Render mendeteksi push ke `main` dan **deploy ulang otomatis**
   kedua service. Tidak perlu buat Blueprint lagi, dan URL-nya tetap sama,
   jadi QR yang sudah dicetak tetap jalan selama URL frontend tidak berubah.

Yang **tidak** ikut tersimpan saat deploy ulang di plan gratis adalah isi
database (menu/meja/user/pengaturan yang diubah lewat Admin), karena
SQLite-nya di filesystem sementara. Perubahan yang ditulis di kode
(misal data awal di `seed.go`) akan ikut deploy ulang dan tetap ada.
Karena itu, untuk versi gratis ini, perbaikan tampilan dan logika bisa
disempurnakan lewat push seperti di atas, tapi jangan jadikan Admin online
sebagai tempat menyimpan data asli resto sampai pindah ke VPS/Postgres.

## Kalau deploy gagal

- **Build backend gagal (Go):** buka log deploy backend di Dashboard,
  kirim pesan errornya. Kemungkinan umum: versi Go di Render belum
  mendukung `go 1.26` di `go.mod` — solusinya nanti pakai Docker.
- **Frontend tampil tapi menu kosong / "Tidak bisa terhubung":**
  `VITE_API_BASE_URL` di frontend belum diisi URL backend asli, atau
  backend belum Live. Perbaiki di Langkah 3, lalu tunggu build ulang.
- **Buka `/kitchen` langsung 404:** rewrite SPA di `render.yaml`
  belum terpakai (misal service frontend dibuat manual, bukan dari
  Blueprint). Buat ulang dari Blueprint, atau tambahkan rewrite
  `/* -> /index.html` di pengaturan Redirects/Rewrites service frontend.
- **Login admin/kasir gagal di online, tapi lokal jalan:** cek
  `JWT_SECRET` di backend tidak kosong dan backend sudah deploy ulang
  setelah URL diisi. Password default tetap `admin123` / `kasir123`
  sampai diubah lewat Admin.
