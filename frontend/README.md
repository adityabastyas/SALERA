# Frontend Salera — Tahap 3 (belum ada kodenya)

Folder ini baru kerangka saja. Belum ada aplikasi React di sini.

Tahap 3 nanti membangun ulang UI sebagai React (Vite, port 5173)
dan mengganti data contoh dari prototype dengan API backend
di port 8080. Empat tampilan yang akan dibuat, sesuai prototype:

- `src/features/customer/` — pelanggan: menu, keranjang, checkout,
  tanpa login, lewat URL `?table=N`.
- `src/features/kitchen/` — dapur: daftar pesanan lewat SSE,
  status `baru -> dimasak -> siap`.
- `src/features/cashier/` — kasir: tagihan, bayar manual tanpa kertas,
  pembayaran tunai + kembalian, history, pesanan manual.
- `src/features/admin/` — admin: meja, menu, stok, user,
  pengaturan mode kirim pesanan dan Tax.

Aturan yang sudah disepakati dan harus diikuti saat Tahap 3:

- API di `src/api/`, satu tempat untuk base URL dan token JWT.
- Komponen yang dipakai bersama taruh di `src/components/`.
- Foto menu dipakai ulang dari prototype, taruh di `src/assets/`,
  dipetakan berdasarkan nama/id menu. Data awal backend belum
  punya `image_url`, jadi frontend yang memegang pemetaannya.
- Varian hanya tampil untuk menu yang dikembalikan API
  (saat ini hanya Nasi Ayam Geprek yang punya varian di data awal).
- `routing_mode` (dapur/kasir/keduanya) hanya dibawa di payload
  order/SSE dan harus disaring di frontend, server belum menyaringnya.

File `.gitkeep` di tiap folder hanya penanda supaya folder kosong
ini ikut terlacak Git. Hapus `.gitkeep` itu saat file aslinya
sudah dibuat di folder tersebut.
