# Salira Backend — Stage 2

Backend untuk sistem restoran Salira: pelanggan pesan dari HP lewat QR meja,
pesanan masuk ke dapur dan kasir, kasir bayar tunai, history tersimpan.

**Stack:** Go (stdlib `net/http` saja, tanpa Gin), SQL polos (tanpa ORM),
SQLite (`modernc.org/sqlite`, tanpa CGO), bcrypt + JWT, SSE untuk realtime,
QR meja (`go-qrcode`). **Tanpa Docker** di tahap ini, sengaja.

> Ini data beneran yang tersimpan di file `salira.db`, bukan data contoh
> seperti di prototype UI. Kalau file `salira.db` dihapus, database dibuat
> ulang dari nol beserta data awalnya saat server dijalankan lagi.

---

## 1. Yang harus terpasang di komputermu

1. **Go terbaru (1.26 atau lebih baru, sesuai `go.mod`)** — unduh di <https://go.dev/dl>, lalu cek:
   ```bash
   go version
   ```
2. **Node.js** — hanya kalau mau menjalankan frontend React nanti (tahap 3).
3. **VS Code** — buka folder `salira` ini. Pasang extension **Go** dari
   marketplace VS Code supaya ada autocomplete dan error yang jelas.

Tidak perlu install database terpisah. SQLite sudah ikut di dalam program Go.

## 2. Cara menjalankan (di VS Code)

Buka terminal di VS Code (`Terminal > New Terminal`), pastikan kamu ada di
folder `backend`, lalu:

```bash
cd backend

# Pertama kali saja: unduh library yang dipakai (butuh internet sekali)
go mod tidy

# Jalankan server
go run .
```

Kalau berhasil, terminal menampilkan kurang lebih:

```
Salira backend jalan addr=":8080" db="salira.db"
```

Coba buka di browser: <http://localhost:8080/api/health>
Harusnya muncul: `{"status":"ok","service":"salira-backend","version":"0.1.0"}`

Berhentikan server dengan `Ctrl+C` di terminal.

### Pengaturan (.env)

Salin `.env.example` menjadi `.env`, lalu ubah `JWT_SECRET` dengan teks acak
yang panjang. Kalau `.env` tidak ada, server tetap jalan dengan nilai default,
tapi ada peringatan di terminal. Jangan pakai secret default untuk resto beneran.

| Variabel | Default | Artinya |
|---|---|---|
| `PORT` | `8080` | Port backend |
| `DATABASE_PATH` | `salira.db` | Lokasi file database SQLite |
| `JWT_SECRET` | (default, jangan dipakai beneran) | Rahasia tanda tangan token login |
| `TABLE_QR_SECRET` | (kosong = pakai `JWT_SECRET`) | Rahasia kode QR meja; ganti secret = cetak ulang semua QR |
| `CUSTOMER_BASE_URL` | `http://localhost:5173` | Alamat frontend pelanggan, dipakai untuk QR meja |
| `UPLOAD_DIR` | `uploads` | Folder foto menu hasil upload (Batch C); tidak masuk Git, backup bersama database |

## 3. Login default — GANTI SETELAH DEMO

Akun ini dibuat otomatis **hanya kalau database masih kosong**:

| Username | Password | Role |
|---|---|---|
| `admin` | `admin123` | Admin: kelola meja, menu, user, dan pengaturan |
| `kasir` | `kasir123` | Kasir: pesanan manual, pembayaran, history |

> ⚠️ Password default ini hanya untuk demo. Ganti passwordnya sebelum
> dipakai di resto beneran: login sebagai admin, buka halaman Admin di
> frontend dan ganti password lewat tab User, atau pakai endpoint
> `POST /api/auth/change-password`. Jangan lupa ganti `JWT_SECRET` di
> `.env` juga.

Cara login lewat terminal (curl):

```bash
# 1. Login, simpan tokennya
curl -s -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"kasir","password":"kasir123"}'

# 2. Pakai token itu untuk endpoint staf, contoh lihat tagihan:
curl -s http://localhost:8080/api/bills \
  -H "Authorization: Bearer TOKEN_YANG_DIDAPAT"
```

## 4. File per file — baca dari sini kalau mau belajar ulang

```
backend/
├── main.go                  # Titik masuk: baca .env, buka DB, migrasi,
│                            # seed, daftarkan route, jalankan server.
│                            # Mulai baca dari sini, lalu ke handlers.
├── go.mod                   # Nama modul + daftar library (versi terkunci di go.sum).
├── migrations/
│   ├── 001_schema.sql       # Semua tabel. Dibaca otomatis saat start (go:embed).
│   ├── 002_users_is_active.sql # Kolom is_active untuk database lama;
│   │                         # dijalankan hanya kalau kolomnya belum ada.
│   └── 003_tables_is_active.sql # Kolom is_active untuk tabel tables;
│                            # dijalankan hanya kalau kolomnya belum ada.
├── internal/
│   ├── db/
│   │   ├── db.go            # Open(), Migrate(), EnsureUsersActiveColumn(),
│   │   │                    # EnsureTablesActiveColumn(), Get/SetSetting(),
│   │   │                    # CalcTax().
│   │   └── seed.go          # Data awal: 2 user, meja 1-8, 4 kategori,
│   │                        # 13 menu prototype, 1 contoh varian, pengaturan.
│   ├── auth/
│   │   └── auth.go          # Hash/check password (bcrypt) + buat/periksa JWT.
│   ├── sse/
│   │   └── broker.go        # Broker SSE: Publish() + Subscribe().
│   └── handlers/
│       ├── helpers.go       # Server, RequireAuth, parse token, taxSettings().
│       ├── util.go          # nowStr() dan helper JSON kecil.
│       ├── auth_handlers.go # POST /api/auth/login, GET /api/me.
│       ├── users.go         # Kelola user (admin) + ganti password sendiri.
│       ├── catalog.go       # Meja, kategori, menu, QR meja.
│       ├── orders.go        # Buat pesanan, status dapur, batal, manual.
│       ├── bills.go         # Tagihan per meja, bayar, history.
│       ├── settings.go      # Pengaturan mode + Tax, pengaturan printer
│       │                    # & laci, dan /api/health.
│       └── events.go        # GET /api/events (SSE realtime).
├── .env.example             # Contoh pengaturan, salin jadi .env.
└── .gitignore               # .env dan salira.db tidak ikut ke git.
```

**Alur baca yang disarankan:** `main.go` → `handlers/helpers.go` →
`handlers/catalog.go` → `handlers/orders.go` → `handlers/bills.go`.
`internal/db/seed.go` bagus dibaca untuk melihat isi data awal.

## 5. Aturan penting yang sudah diterapkan di kode

- **Uang integer yen.** Harga `22000` = ¥22.000. Tidak ada float,
  supaya tidak ada selisih sen. Frontend menampilkan `¥` dengan pemisah
  ribuan titik; angka contohnya masih angka demo sampai data asli
  Salira dimasukkan.
- **Link QR meja bertanda.** URL QR membawa `?table=N&key=K`, dengan `K`
  kode HMAC-SHA256 untuk nomor meja itu (secret `TABLE_QR_SECRET`,
  default-nya `JWT_SECRET`). Mengubah nomor meja di URL membuat kodenya
  tidak cocok: `GET /api/tables/verify` menjawab 404 dan frontend
  menampilkan halaman 404. `POST /api/orders` pelanggan wajib membawa
  `table_key` yang cocok; pesanan manual kasir tidak perlu kode ini
  karena sudah lewat login staf. Mengganti secret membuat semua QR lama
  tidak berlaku dan harus dicetak ulang.
- **Tax terpisah.** Labelnya `Tax`, dihitung dari subtotal:
  `Tax = round(subtotal × persen / 100)`, lalu `total = subtotal + Tax`.
  Default: aktif, 10%. Admin mengatur defaultnya; kasir boleh mengubah
  persen/on-off **untuk satu tagihan saja**, dan perubahannya dicatat
  di `tax_note` pada pembayaran.
- **Satu meja boleh pesan berkali-kali.** Setiap checkout = 1 order baru
  dengan `bill_code` sendiri (misal `SLR-5-001`). Pembayaran di kasir
  melunasi **semua** order yang belum dibayar di meja itu sekaligus.
- **Stok.** `stock = -1` berarti tidak dilacak. `stock = 0` berarti habis
  dan pesanan ditolak. Kalau dilacak, stok berkurang saat order dibuat
  dan kembali lagi kalau order dibatalkan selagi status `baru`.
- **Batal.** Pelanggan tidak bisa batal setelah checkout (tidak ada
  endpoint publiknya). Hanya admin/kasir yang bisa batal, dan hanya
  selagi status `baru`.
- **Status dapur.** `baru → dimasak → siap`. Saat `siap`, order tidak
  lagi muncul di daftar aktif dapur (layar kembali kosong).
- **Mode kirim pesanan.** Pengaturan `routing_mode`: `dapur`, `kasir`,
  atau `keduanya` (default). Nilai ini dikirim di setiap event SSE dan
  di tiap order (`routing_mode`), frontend yang menyaring tampilannya.
- **Meja kosong lagi setelah lunas.** Setelah pembayaran berhasil, semua
  order di meja itu `lunas` dan status meja kembali `kosong`. History
  tetap tersimpan dan bisa dicari.
- **Bayar manual tanpa kertas.** Kasir bisa membuka tagihan lewat
  `GET /api/tables/{id}/bill` (pilih meja) atau
  `GET /api/bills/{bill_code}` (kode di struk), tanpa harus scan.
- **Meja.** Admin boleh tambah meja kapan saja, tanpa jumlah tetap.
  Nama meja bisa diubah; nomor meja tidak bisa diubah karena nomor itu
  identitas QR dan kode tagihan. Tidak ada hapus meja permanen: meja
  dinonaktifkan (`is_active=0`) supaya history tetap utuh, dan bisa
  diaktifkan lagi. Meja nonaktif tidak tampil di daftar pelanggan dan
  QR/pesanannya ditolak. Meja yang masih ada tagihan belum lunas
  tidak bisa dinonaktifkan; lunasi dulu sampai meja kosong.
- **Print & laci uang: pengaturan saja di tahap ini.** Saklar utama,
  mode gabung/pisah, printer kasir, printer dapur, dan laci disimpan
  di pengaturan backend dan boleh diubah admin dan kasir. Printer
  kasir yang ada: HS-KH80UL, 80mm, ESC/POS, USB, di atas laci uang,
  tersambung ke tablet kasir lewat hub USB. Cetak fisik dan buka laci
  beneran belum ada: diuji di tahap hardware berikutnya, setelah
  jembatan cetak dari tablet dites dengan printer fisiknya.

## 6. Daftar API (semua berawalan `/api`, jawaban JSON)

Header untuk endpoint staf: `Authorization: Bearer <token>`

| Method & Path | Siapa | Keterangan |
|---|---|---|
| `GET /api/health` | Publik | Cek server hidup |
| `POST /api/auth/login` | Publik | `{username, password}` → `{token, user}` |
| `POST /api/auth/change-password` | Staf | Ganti password sendiri `{current_password, new_password}` |
| `GET /api/users` | Admin | Daftar user (tanpa hash password) |
| `POST /api/users` | Admin | Tambah user `{username, password, role}` |
| `PATCH /api/users/{id}` | Admin | Ubah role / status aktif `{role?, is_active?}` |
| `PATCH /api/users/{id}/password` | Admin | Reset password user lain `{password}` |
| `GET /api/me` | Staf | User dari token |
| `GET /api/tables` | Publik | Daftar meja aktif + URL QR (`?all=1` untuk admin: termasuk nonaktif) |
| `GET /api/tables/verify?table=N&key=K` | Publik | Periksa link QR meja; 404 kalau kode tidak cocok atau meja nonaktif; jawaban membawa `finished` (meja sudah Selesai/terkunci) dan `has_unpaid` (masih ada tagihan berjalan) |
| `POST /api/tables/{id}/finish` | Publik + `table_key` | Kunci meja setelah Selesai & Bayar di Kasir; pesanan pelanggan baru ditolak sampai lunas/dibuka kunci; ditolak kalau tidak ada pesanan belum lunas |
| `POST /api/tables/{id}/unlock` | Staf (kasir/admin) | Buka kunci meja yang sudah Selesai (salah tekan); pembayaran dan pembatalan semua pesanan juga membuka kunci otomatis |
| `POST /api/tables` | Admin | Tambah meja `{number, name?}` |
| `PATCH /api/tables/{id}` | Admin | Ubah nama / aktif-nonaktif `{name?, is_active?}`; nonaktifkan diblokir kalau masih ada tagihan belum lunas |
| `DELETE /api/tables/{id}` | Admin | Hapus permanen, hanya meja tanpa pesanan/history; meja dengan history ditolak 409 |
| `GET /api/tables/{id}/qr` | Publik | Gambar PNG QR meja (meja nonaktif: 404) |
| `GET /api/tables/{id}/orders?key=K` | Publik | Status pesanan meja itu (termasuk `batal`) untuk HP pelanggan; 404 kalau kode QR tidak cocok |
| `GET /api/tables/{id}/bill` | Staf | Tagihan meja (bayar manual) |
| `GET /api/categories` | Publik | Daftar kategori |
| `GET /api/menu?category_id=&q=` | Publik | Daftar menu aktif, beserta varian (`?all=1` untuk admin: termasuk nonaktif) |
| `POST /api/menu` | Admin | Tambah menu (+ varian) |
| `PUT /api/menu/{id}` | Admin | Ubah menu |
| `DELETE /api/menu/{id}` | Admin | Nonaktifkan menu (soft delete) |
| `PATCH /api/menu/{id}/stock` | Admin | Ubah stok `{stock}` |
| `POST /api/orders` | Publik | Buat pesanan pelanggan (tanpa login); ditolak kalau meja sudah Selesai/terkunci |
| `POST /api/orders/manual` | Kasir | Pesanan manual `{table_id, items, send_to_kitchen}` |
| `GET /api/orders?status=&table_id=` | Staf | Daftar pesanan aktif (default) |
| `GET /api/orders/{id}` | Staf | Satu pesanan lengkap |
| `PATCH /api/orders/{id}/status` | Staf | `{status: dimasak\|siap}` |
| `POST /api/orders/{id}/cancel` | Staf | Batal, hanya selagi `baru` |
| `POST /api/orders/{id}/pay` | Staf | Bayar tagihan meja dari order itu |
| `GET /api/bills` | Staf | Tagihan belum lunas per meja |
| `GET /api/bills/{bill_code}` | Staf | Tagihan lewat kode struk |
| `POST /api/bills/{bill_code}/pay` | Staf | Bayar `{amount_paid, tax_percent?, tax_enabled?, tax_note?}` |
| `GET /api/history?table=&from=&to=` | Staf | History pembayaran (lunas); waktu bayar = `created_at` |
| `DELETE /api/history/{id}` | Admin | Hapus 1 catatan pembayaran; pesanan tetap lunas |
| `DELETE /api/history?table=&from=&to=` | Admin | Hapus history dalam rentang filter; hapus semua hanya dengan `scope=all` |
| `POST /api/uploads` | Admin | Upload foto menu (multipart `file`, JPG/PNG/WebP, maks 2 MB) → `{image_url: "/uploads/..."}` |
| `GET /uploads/{filename}` | Publik | Sajikan foto menu hasil upload |
| `GET /api/settings` | Staf | Mode + Tax + printer & laci saat ini |
| `PUT /api/settings` | Admin | Ubah mode / Tax |
| `PUT /api/settings/printer` | Staf | Ubah printer & laci saja `{printer_enabled?, printer_mode?, cashier_printer_enabled?, cashier_printer_model?, cashier_printer_connection?, cashier_printer_width_mm?, kitchen_printer_enabled?, kitchen_printer_model?, kitchen_printer_connection?, kitchen_printer_width_mm?, drawer_enabled?}` |
| `GET /api/events?token=` | Staf | SSE realtime |

### Contoh body buat pesanan (pelanggan)

```json
POST /api/orders
{
  "table_id": 5,
  "items": [
    {"menu_id": 1, "qty": 2, "variant_option_ids": [1, 4], "note": "Pedas banget"},
    {"menu_id": 5, "qty": 1}
  ]
}
```

`variant_option_ids` adalah id dari `variant_options` yang didapat dari
`GET /api/menu`. Harga varian (`price_delta`) otomatis ditambahkan.
Jawabannya berisi `bill_code`, `subtotal`, `tax_amount`, dan `total`.

### Contoh bayar (kasir)

```json
POST /api/bills/SLR-5-001/pay
{
  "amount_paid": 50000
}
```

Kalau uang kurang, server menjawab error `uang kurang` beserta `total`
dan `shortfall`. Kalau cukup, jawabannya berisi `change` (kembalian),
dan meja langsung kembali `kosong`.

### Realtime (SSE)

```js
const es = new EventSource("/api/events?token=" + token);
es.addEventListener("order_created", (e) => console.log(JSON.parse(e.data)));
es.addEventListener("order_status", (e) => console.log(JSON.parse(e.data)));
es.addEventListener("order_paid", (e) => console.log(JSON.parse(e.data)));
es.addEventListener("table_cleared", (e) => console.log(JSON.parse(e.data)));
```

Token lewat query `?token=` karena `EventSource` di browser tidak bisa
mengirim header `Authorization`.

## 7. Yang belum ada (tahap berikutnya)

- **Cetak thermal & buka laci uang beneran** dari tablet (pengaturan
  dan saklarnya sudah ada; perlu jembatan cetak ESC/POS dan tes
  dengan printer HS-KH80UL + laci fisik).
- **Pembayaran non-tunai** (QRIS/e-money) — saat ini hanya `tunai`.
- **Docker / Postgres** — hanya kalau nanti deploy ke server.

### Aturan kelola user

- Tidak ada hapus user permanen: user dinonaktifkan (`is_active=0`)
  supaya history pembayaran tetap utuh; user nonaktif tidak bisa login
  dan token lamanya ditolak, karena status/role selalu dibaca ulang
  dari database di setiap request staf.
- Admin tidak bisa mengubah role/status akunnya sendiri, dan tidak bisa
  menonaktifkan atau menurunkan role admin aktif terakhir.
- Password minimal 6 karakter, username minimal 3 karakter dan unik.
- Database lama (dibuat sebelum kolom `is_active` ada) ditambah kolomnya
  otomatis saat server start, lewat `EnsureUsersActiveColumn`.
