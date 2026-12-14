# Frontend Salira — Tahap 3

## Status

- **Pelanggan (selesai, Tahap 3 langkah 1):** React + Vite di `src/features/customer/`,
  terhubung ke API backend di port 8080. Pelanggan tanpa login lewat
  `/order?table=N`: lihat menu, cari/filter kategori, pilih varian dan
  catatan, keranjang, checkout berkali-kali per meja, dan tagihan sesi
  dari jawaban checkout.
- **Dapur (selesai, Tahap 3 langkah 2):** React + Vite di
  `src/features/kitchen/`, terhubung ke API backend di port 8080 lewat
  rute `/kitchen`. Login staf dulu (akun admin/kasir dari backend;
  backend belum punya role dapur sendiri), lalu daftar pesanan aktif
  diperbarui otomatis lewat SSE. Tombol Mulai Masak (baru → dimasak)
  dan Siap (dimasak → siap); pesanan yang sudah Siap hilang dari layar.
  Batal hanya selagi masih baru, stok dikembalikan backend. Batch D:
  pesanan baru berbunyi (dua bip Web Audio, tombol Suara Nyala/Mati per
  layar, tersimpan di localStorage) dan tiket dapur tercetak otomatis
  lewat cetak browser kalau saklar printer dapur ON, plus tombol Cetak
  tiket per pesanan; barcode di tiket adalah pola visual dari kode
  tagihan dan belum dijamin bisa di-scan sampai diuji dengan hardware.
- **Kasir (selesai, Tahap 3 langkah 3):** React + Vite di
  `src/features/cashier/`, terhubung ke API backend di port 8080 lewat
  rute `/cashier`. Login staf dulu (token yang sama dengan dapur),
  lalu tiga tab: Tagihan, Pesanan Manual, History. Bayar tunai
  melunasi seluruh tagihan satu meja sekaligus, dengan Tax yang boleh
  diubah untuk tagihan itu saja. Batch D: pesanan baru yang routing-nya
  ke kasir berbunyi (tombol Suara Nyala/Mati per layar), dan struk
  tercetak otomatis lewat cetak browser kalau saklar printer kasir ON,
  plus tombol Cetak struk di panel sukses; struk memuat item, Tax,
  dibayar/kembalian, waktu bayar, waktu cetak, dan "Terima kasih sudah
  makan di Salira". Cetak fisik ESC/POS dan buka laci diuji terpisah
  dengan hardware HS-KH80UL. Pesanan manual hanya untuk role
  kasir; admin yang login hanya bisa membuka tagihan, membayar, dan
  melihat history (tanpa tombol hapus history). Filter history lengkap:
  semua, hari, minggu, bulan, tahun, dan rentang tanggal; waktu bayar
  ditampilkan lengkap dengan jam.
- **Admin (selesai, Tahap 3 langkah 4 + rapikan):** React + Vite di
  `src/features/admin/`, terhubung ke API backend di port 8080 lewat
  rute `/admin`. Khusus role admin (akun kasir hanya melihat pesan
  khusus admin). Lima tab: Meja (tambah meja, ubah nama, nonaktifkan/
  aktifkan lagi, hapus permanen hanya untuk meja tanpa history, QR,
  salin link, unduh QR), Menu (tambah/ubah/nonaktifkan, varian, stok,
  upload foto dengan preview), Pengaturan (routing + Tax + printer &
  laci), User (tambah user, ubah role, nonaktifkan/aktifkan, reset
  password, ganti password sendiri), dan History (filter lengkap +
  hapus history; hanya admin, hapus catatan pembayaran saja, pesanan
  tetap lunas). Semua tampilan Tahap 3 sudah selesai; yang belum ada:
  tambah kategori, dan cetak fisik ke printer (pengaturan printer sudah
  ada, cetak fisik diuji di tahap hardware).
- **Pelanggan (rapikan + Batch B):** halaman pelanggan tidak lagi menampilkan
  link Dapur/Kasir/Admin dan tidak ada lagi strip demo. Pelanggan
  datang ke meja kosong dan scan QR meja itu; link QR membawa kode
  rahasia meja (`/order?table=N&key=K`) dan diverifikasi backend
  sebelum menu ditampilkan — link yang diubah nomor mejanya menampilkan
  halaman 404. Harga ditampilkan dalam yen (`¥1.000`). Semua konfirmasi
  penting di dapur, kasir, dan Admin memakai popup buatan Salira, bukan
  popup bawaan browser. Alamat `/kitchen`, `/cashier`, dan `/admin`
  tetap bisa dibuka staf dengan login lewat ketik alamat atau bookmark.

## Cara menjalankan (di VS Code)

Jalankan backend dulu (`go run .` di folder `backend`, port 8080),
lalu di terminal baru, dari folder `frontend`:

```bash
# Cek Node dulu (butuh Node 18 atau lebih baru)
node -v
npm -v

# Pertama kali saja: unduh dependensi (butuh internet sekali)
npm install

# Jalankan frontend di http://localhost:5173
npm run dev
```

Buka di browser, misal Meja 5:

```
http://localhost:5173/order?table=5
```

Layar dapur ada di:

```
http://localhost:5173/kitchen
```

Tablet kasir ada di:

```
http://localhost:5173/cashier
```

Halaman Admin ada di:

```
http://localhost:5173/admin
```

Login dengan akun staf dari backend (mis. akun kasir; lihat akun awal
di README backend dan ganti password/secret sebelum dipakai beneran).
Token login disimpan di `localStorage` layar itu dan berlaku 12 jam;
tombol Keluar menghapusnya. Kalau halaman dibuka tanpa `?table=N`, tampil pemilih meja. Berhentikan
dengan `Ctrl+C` di terminal frontend.

Pengaturan API ada di `.env` frontend (salin dari `.env.example`):

```
VITE_API_BASE_URL=http://localhost:8080
```

## Foto menu

Foto dipakai ulang dari prototype, dipetakan berdasarkan ID menu di
`src/api/menuPhotos.js` (ID 1–13, sama dengan seed backend). Foto
ditaruh di `public/menu-photos/` dengan nama persis seperti di
`public/menu-photos/README.md`. Kalau foto belum disalin, aplikasi
tetap jalan dan menampilkan placeholder huruf awal nama menu.

Backend belum menyimpan `image_url` (semua kosong), jadi pemetaan ini
dipegang frontend. Kalau suatu saat backend mengisi `image_url`,
`photoForMenu()` memakai `image_url` itu dulu.

Sejak Batch C, Admin bisa meng-upload foto menu dari form menu (pilih
file + preview, JPG/PNG/WebP maks 2 MB). Foto disimpan backend di
folder `uploads/` (tidak masuk Git) dan `image_url`-nya menjadi
`/uploads/<nama-acak>`; `photoForMenu()` mengubahnya menjadi alamat
backend lengkap. Foto lama yang diganti/dihapus dibersihkan dari disk
backend. Foto bawaan prototype di `public/menu-photos/` tetap dipakai
untuk menu contoh yang belum punya foto upload.

## Aturan yang diikuti di tampilan pelanggan

- API di `src/api/`, satu tempat untuk base URL dan penanganan error.
- Komponen yang dipakai bersama taruh di `src/components/`.
- Varian hanya tampil untuk menu yang dikembalikan API (saat ini hanya
  Nasi Ayam Geprek yang punya varian di data awal). Grup varian dengan
  banyak opsi tampil sebagai pilihan tunggal; grup satu opsi (topping)
  tampil sebagai centang.
- Stok: `stock = -1` tidak dilacak, `stock = 0` habis dan tombol
  dinonaktifkan, `stock > 0` dibatasi jumlahnya. Harga dihitung ulang
  server saat checkout; jawaban checkout (subtotal, Tax, total,
  `bill_code`, `routing_mode`) yang ditampilkan di tagihan.
- `routing_mode` (dapur/kasir/keduanya) dibaca dari jawaban order dan
  ditampilkan sebagai teks di tagihan. Server belum menyaringnya.
- Tagihan dihitung dari jawaban checkout yang dibuat dari HP ini
  (disimpan di `sessionStorage` per meja); status tiap pesanan
  diperbarui lewat polling `GET /api/tables/{id}/orders?key=K` tiap
  20 detik, jadi pesanan yang dibatalkan dapur tampil dicoret dengan
  total 0 dan tidak masuk total tagihan. Kasir tetap bisa membuka
  tagihan dari tampilan kasir.
- Bar kategori nempel di bawah header saat scroll (kotak pencarian
  tetap di hero dan ikut hilang); tombol Tambah di HP melebar selebar
  kartu di bawah harga. Pil kategori digeser mendatar; selama masih ada
  pil tersembunyi di kanan, ujung kanan bar menampilkan pudar + panah,
  dan tandanya hilang begitu pil terakhir kelihatan. Grid menu HP
  memakai `minmax(0,1fr)` dan kolom grid boleh menyusut sampai 0,
  supaya 2 kolom selalu pas dan halaman tidak bisa digeser ke kanan;
  hanya pil kategori yang boleh digeser mendatar.
- Tombol **Selesai & Bayar di Kasir** di bagian Tagihan (sidebar dan tab
  Tagihan di sheet HP) mengunci meja di server lewat `POST
  /api/tables/{id}/finish`, lalu menghapus keranjang + riwayat pesanan
  HANYA di HP itu dan menampilkan halaman "Terima kasih sudah makan di
  Salira" menggantikan menu; link lama tidak bisa dipakai pesan lagi
  sampai kasir melunasi atau membuka kunci meja (tombol Buka kunci meja
  ada di kasir dan Admin). Tagihan di kasir dan history Admin tetap utuh.
  HP yang baru scan QR saat meja sudah terisi dan bertagihan melihat
  gerbang peringatan dulu ("Meja ini sedang ada pesanan berjalan") dan
  harus menekan "Ya, saya satu meja dengan mereka" sebelum melihat menu.
  Pesanan yang sudah lunas di kasir tidak lagi dihitung di total yang
  belum dibayar dan tampil dicoret dengan keterangan sudah dibayar.
  Setelah checkout, tampil popup Salira "Pesanan terkirim" (kode tagihan,
  total, dan bayar di kasir); sheet TIDAK langsung pindah ke tab Tagihan,
  supaya pelanggan yang masih mau pesan lagi tidak salah tekan tombol
  Selesai & Bayar di Kasir. Dari popup, pelanggan memilih Lanjut Pesan
  (sheet tertutup, langsung kembali ke daftar menu) atau Lihat Tagihan.
  Sidebar laptop nempel dengan tinggi maksimal layar dan bisa di-scroll
  sendiri, dan daftar keranjang/tagihan dibatasi tingginya, supaya total
  dan tombol Selesai & Bayar di Kasir cepat terlihat tanpa scroll halaman
  sampai bawah.
- Di HP/tablet (≤900px), keranjang hanya lewat sheet: tombol Keranjang
  di kanan atas header yang selalu terlihat, atau bar bawah, membuka
  panel keranjang dengan tombol Checkout di dalamnya, jadi checkout
  tidak perlu scroll melewati daftar menu. Kartu keranjang di bawah
  daftar menu disembunyikan di ukuran itu; di layar besar keranjang
  tetap di sidebar kanan.
- Di HP/tablet yang sama, tombol Tagihan di sebelah Keranjang di kanan
  atas header membuka sheet yang sama langsung di tab Tagihan, dan
  sheet punya dua tab Keranjang/Tagihan. Setelah checkout, sheet
  langsung pindah ke tab Tagihan supaya totalnya terlihat tanpa scroll.
  Di layar besar tagihan tetap di sidebar kanan.
- Pelanggan hanya bisa membatalkan item selagi masih di keranjang
  (hapus baris / ubah jumlah). Setelah checkout tidak ada tombol batal
  di tampilan ini, sesuai aturan backend.

File `.gitkeep` di tiap folder hanya penanda supaya folder kosong
ini ikut terlacak Git. Hapus `.gitkeep` itu saat file aslinya
sudah dibuat di folder tersebut.

## Aturan yang diikuti di tampilan dapur

- Login memakai `POST /api/auth/login`; token dikirim sebagai header
  `Authorization: Bearer <token>` untuk `GET /api/orders` dan
  `GET /api/settings`, dan lewat query `?token=` untuk SSE
  (`GET /api/events`), karena `EventSource` tidak bisa set header.
  Kalau API menjawab 401 (token habis/tidak valid), tampilan kembali
  ke layar login.
- Pesanan yang tampil hanya yang routing-nya `dapur` atau `keduanya`
  dan statusnya belum `siap`. Server belum menyaring routing, jadi
  penyaringan ini dilakukan frontend dari field `routing_mode` tiap
  order dan pengaturan saat ini. Kalau mode saat ini `kasir`, tampil
  peringatan bahwa pesanan baru tidak masuk dapur.
- Urutan: pesanan `baru` dulu, lalu `dimasak`; di dalam tiap status
  yang paling lama menunggu tampil pertama. Waktu tunggu dihitung
  dari `created_at` (RFC3339 UTC dari backend).
- Update otomatis lewat SSE (`order_created`, `order_status`,
  `order_paid`, `table_cleared`), dengan muat ulang tiap 30 detik
  sebagai cadangan. Pesanan yang baru muncul ditandai menonjol selama
  30 detik. Belum ada bunyi pesanan baru.
- Tombol mengikuti alur yang disepakati: `baru → dimasak → siap`.
  Tombol Batal hanya tampil untuk status `baru` dan memakai konfirmasi
  browser; pembatalan mengembalikan stok lewat backend.

## Aturan yang diikuti di tampilan kasir

- Login dan token sama dengan dapur (`localStorage`, 12 jam). Kalau API
  menjawab 401, tampilan kembali ke layar login.
- Tagihan diambil dari `GET /api/bills` dan diperbarui lewat SSE yang
  sama dengan dapur, plus muat ulang tiap 30 detik. Tagihan yang
  semua order-nya routing `dapur` disembunyikan; tagihan yang
  setidaknya satu order-nya routing `kasir`/`keduanya` ditampilkan.
  Kalau mode saat ini `dapur`, tampil peringatan bahwa pesanan baru
  tidak masuk kasir.
- Angka tagihan (subtotal, Tax, total) diambil apa adanya dari jawaban
  tagihan backend, karena backend menghitung ulang Tax dari
  pengaturan saat ini. Preview Tax/kembalian di frontend memakai
  rumus yang sama dengan `CalcTax` backend, tapi angka yang sah
  tetap jawaban pembayaran backend.
- Buka tagihan lewat `GET /api/bills/{bill_code}` (kode struk/scan
  barcode) atau `GET /api/tables/{id}/bill` (pilih meja, untuk struk
  hilang). Bayar lewat `POST /api/bills/{bill_code}/pay` dengan
  `amount_paid` dan `method: "tunai"`; uang kurang ditolak backend
  dan kekurangannya ditampilkan dari field `shortfall` jawaban error.
- Tax per tagihan: field `tax_percent`/`tax_enabled`/`tax_note`
  hanya dikirim kalau kasir mengubah Tax dari angka tagihan; kalau
  tidak diubah, backend memakai pengaturan saat ini dan tidak
  mencatatnya sebagai override.
- Pesanan manual lewat `POST /api/orders/manual`, hanya role kasir.
  `send_to_kitchen=true` membuat status `baru` (masuk dapur),
  `false` membuat status `siap` (langsung bisa dibayar). Varian,
  catatan, dan batas stok mengikuti pola yang sama dengan pelanggan.
- History lewat `GET /api/history` dengan filter nomor meja dan
  tanggal (`from`/`to`, format YYYY-MM-DD); frontend menghitung
  rentang dari mode semua/hari/minggu/bulan/tahun/rentang. Hapus
  history hanya di Admin (`DELETE /api/history/{id}` per item dan
  `DELETE /api/history` per rentang/`scope=all`); kasir tidak punya
  tombol hapus. Saklar printer & laci
  (aktif/nonaktif) bisa diubah kasir dan admin lewat
  `PUT /api/settings/printer`; pengaturan lengkapnya di Admin. Cetak
  fisik ke printer USB (HS-KH80UL, 80mm, ESC/POS) dan buka laci
  otomatis belum ada di langkah ini: pengaturan sudah ada, cetak
  fisik diuji di tahap hardware berikutnya.

## Aturan yang diikuti di tampilan Admin

- Khusus role admin. Kalau token yang tersimpan adalah akun kasir,
  halaman menampilkan pesan khusus admin dan tombol keluar, tanpa
  memanggil endpoint Admin. Kalau API menjawab 401, tampilan kembali
  ke layar login, sama seperti dapur/kasir.
- Meja: tambah lewat `POST /api/tables` (nomor unik, nama opsional).
  QR diambil dari `GET /api/tables/{id}/qr` sebagai gambar, link
  pelanggan dari field `qr_code` daftar meja, unduh QR lewat fetch
  blob. Nama meja diubah dan meja dinonaktifkan/diaktifkan lagi lewat
  `PATCH /api/tables/{id}`; nomor meja tidak bisa diubah. Meja
  nonaktif tidak tampil di daftar pelanggan dan QR/pesanannya ditolak
  backend; meja yang masih ada tagihan belum lunas tidak bisa
  dinonaktifkan. Hapus permanen lewat `DELETE /api/tables/{id}`,
  hanya untuk meja tanpa pesanan/history (field `has_orders` di
  daftar meja); meja dengan history ditolak backend.
- Menu: daftar lewat `GET /api/menu?all=1` supaya menu nonaktif tetap
  terlihat. Tambah/ubah lewat `POST`/`PUT /api/menu` dengan varian
  lengkap (grup + opsi + tambahan harga); kalau varian dikirim, backend
  mengganti varian lama semua. Hapus di UI berarti `DELETE /api/menu`
  (soft delete: nonaktif), dan menu bisa diaktifkan lagi lewat
  `PUT` dengan `is_active: true`. Foto di-upload lewat
  `POST /api/uploads` (JPG/PNG/WebP, maks 2 MB) dan path hasilnya
  disimpan di `image_url`; kolom teks foto sudah tidak ada. Kategori
  baru belum bisa dibuat; pakai 4 kategori dari seed.
- Pengaturan: baca lewat `GET /api/settings`, simpan lewat
  `PUT /api/settings` dengan field yang dikirim saja. Berlaku langsung
  untuk pesanan baru. Pengaturan printer & laci (saklar utama, mode
  gabung/pisah, printer kasir HS-KH80UL 80mm ESC/POS USB, printer
  dapur, laci) disimpan lewat `PUT /api/settings/printer`, boleh
  diubah admin dan kasir; printer dapur masih rencana dan default-nya
  nonaktif.
- User: daftar/tambah/ubah lewat `GET`/`POST`/`PATCH /api/users`
  (admin saja, jawaban tidak membawa hash password). Tidak ada hapus
  permanen: nonaktifkan/aktifkan lewat `is_active`. Tombol role/status
  untuk akun sendiri dinonaktifkan di UI dan ditolak backend; backend
  juga menolak menonaktifkan/menurunkan admin aktif terakhir. Reset
  password user lain lewat `PATCH /api/users/{id}/password`, ganti
  password sendiri lewat `POST /api/auth/change-password` dengan
  password lama. Password minimal 6 karakter.
