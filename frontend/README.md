# Frontend Salera — Tahap 3

## Status

- **Pelanggan (selesai, Tahap 3 langkah 1):** React + Vite di `src/features/customer/`,
  terhubung ke API backend di port 8080. Pelanggan tanpa login lewat
  `/order?table=N`: lihat menu, cari/filter kategori, pilih varian dan
  catatan, keranjang, checkout berkali-kali per meja, dan tagihan sesi
  dari jawaban checkout.
- **Dapur, kasir, admin (belum ada):** folder `src/features/kitchen/`,
  `src/features/cashier/`, dan `src/features/admin/` masih kerangka
  `.gitkeep`. Dibuat di langkah Tahap 3 berikutnya, satu fitur satu branch.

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

Kalau halaman dibuka tanpa `?table=N`, tampil pemilih meja. Berhentikan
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
  (disimpan di `sessionStorage` per meja), karena backend belum punya
  endpoint publik untuk membaca tagihan meja. Kasir tetap bisa membuka
  tagihan dari tampilan kasir nanti.
- Pelanggan hanya bisa membatalkan item selagi masih di keranjang
  (hapus baris / ubah jumlah). Setelah checkout tidak ada tombol batal
  di tampilan ini, sesuai aturan backend.

File `.gitkeep` di tiap folder hanya penanda supaya folder kosong
ini ikut terlacak Git. Hapus `.gitkeep` itu saat file aslinya
sudah dibuat di folder tersebut.
