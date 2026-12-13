# Salera Bridge — Protokol (Salera web ↔ APK Android)

Dokumen ini adalah kontrak antara frontend web Salera (VPS, HTTPS)
dan APK **Salera Bridge** yang jalan di tablet Android yang sama
dengan printer thermal. Bridge TIDAK menyimpan pesanan, riwayat,
atau akun apa pun. Bridge hanya menerima perintah cetak, mengubahnya
menjadi perintah ESC/POS, mengirimkannya lewat USB ke printer, dan
melaporkan hasilnya.

> **Jujur soal status:** protokol dan kode APK di sini BELUM pernah
> diuji dengan printer HS-KH80UL asli, hub USB ELECOM, tablet Android
> asli, maupun Chrome tablet asli. Semua yang menyangkut perangkat
> keras (penemuan USB di balik hub, encoding karakter ¥, barcode
> Code128 yang bisa di-scan, tendangan laci, perilaku HTTPS→localhost
> di Chrome) ditandai UNTESTED sampai daftar uji di
> `bridge-android/README.md` dijalankan di restoran.

## Ringkasan arsitektur

```
HP pelanggan ──internet──► VPS (backend Go + frontend React)
                                │ SSE
                 ┌──────────────┼──────────────┐
                 ▼              ▼              ▼
         Layar dapur     Tablet kasir    (admin)
         (browser)       (browser Chrome)
                 │              │
                 │ localhost    │ localhost
                 ▼              ▼
         Bridge (APK)    Bridge (APK)
         peran=dapur     peran=kasir
                 │ USB          │ USB
                 ▼              ▼
         Printer dapur   Printer HS-KH80UL
         (rencana)       + laci uang
```

- Bridge hanya mendengarkan di perangkatnya sendiri (`127.0.0.1`).
  Server VPS tidak pernah memanggil bridge dan tidak bisa menjangkau
  printer USB di restoran — memang tidak perlu.
- Setiap perangkat mencetak dari printernya sendiri. Bridge kasir
  tidak mencetak tiket dapur, dan sebaliknya.
- Kalau bridge tidak ada/tidak jalan, frontend jatuh kembali ke
  cetak browser Batch D (dialog pilih printer). Pemesanan dan
  pembayaran tidak pernah diblokir oleh bridge.

## Endpoint

Base URL default: `http://127.0.0.1:8765`. Frontend boleh menimpa
dengan `localStorage` key `salera_bridge_url` (dipakai untuk
pengujian; di tablet produksi biarkan default).

### GET /status

Jawaban 200, JSON:

```json
{
  "ok": true,
  "role": "kasir",
  "printer_connected": true,
  "printer_name": "HS-KH80UL",
  "version": "1.0.0",
  "last_job_id": "receipt-SLR-5-001-42",
  "last_error": null
}
```

- `role`: `"kasir"` atau `"dapur"`, sesuai pilihan peran di APK.
- `printer_connected`: `true` hanya kalau perangkat USB printer
  sedang terbuka dan siap ditulis.
- `last_error`: string error terakhir, atau `null`.

### POST /print

Request: JSON, `Content-Type: application/json`. Jawaban selalu JSON.

Sukses (pekerjaan dicetak):

```json
{ "status": "printed", "job_id": "receipt-SLR-5-001-42" }
```

Duplikat (job_id sudah pernah selesai, tidak dicetak ulang):

```json
{ "status": "duplicate", "printed": false, "job_id": "receipt-SLR-5-001-42" }
```

Gagal peran (409):

```json
{ "error": "role_mismatch", "expected_role": "dapur", "role": "kasir" }
```

Printer tidak siap (503):

```json
{ "error": "printer_not_connected", "detail": "..." }
```

```json
{ "error": "printer_error", "detail": "..." }
```

Payload tidak valid (400): `{ "error": "invalid_payload", "detail": "..." }`.

### OPTIONS (preflight)

Semua jawaban (termasuk preflight) HARUS membawa header CORS/PNA:

```
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET, POST, OPTIONS
Access-Control-Allow-Headers: Content-Type
Access-Control-Max-Age: 86400
Access-Control-Allow-Private-Network: true
```

`OPTIONS` dijawab `204` tanpa body. Header
`Access-Control-Allow-Private-Network: true` dibutuhkan karena
Chrome (Private Network Access) menganggap panggilan dari halaman
publik (VPS, HTTPS) ke alamat lokal sebagai jaringan privat dan
menolaknya tanpa header ini — dan tanpa jawaban preflight yang
benar. Perilaku ini UNTESTED di Chrome tablet asli sampai diuji di
restoran; kalau Chrome tetap memblokir, fallback cetak browser
yang akan dipakai, dan itu bukan kegagalan yang memblokir kasir.

## Skema payload POST /print

Semua jumlah uang adalah integer yen. Frontend mengirim angka
SEKALIGUS string yang sudah diformat (mis. `¥1.000`) supaya layout
APK sederhana dan konsisten dengan yang ditampilkan di layar.
APK memakai `formatted_amounts` untuk mencetak angka, dan memakai
angka mentah hanya untuk validasi.

| Field | Tipe | Keterangan |
|---|---|---|
| `job_id` | string, wajib | Idempotency key (lihat di bawah). |
| `kind` | `"receipt"` \| `"ticket"`, wajib | Struk kasir atau tiket dapur. |
| `expected_role` | `"kasir"` \| `"dapur"`, wajib | Peran bridge yang boleh mencetak. |
| `force` | bool | `true` untuk cetak manual (tombol Cetak). |
| `manual` | bool | Sama dengan `force`; penanda cetak manual. |
| `table_number` | integer | Nomor meja. |
| `bill_code` | string | Kode tagihan, mis. `SLR-5-001`. Dipakai untuk barcode Code128. |
| `items` | array | Lihat di bawah. |
| `subtotal` | integer | Subtotal yen. |
| `tax_label` | string | Mis. `"Tax"`. |
| `tax_percent` | integer | Persen Tax yang dipakai tagihan ini. |
| `tax_enabled` | bool | Apakah Tax aktif untuk tagihan ini. |
| `tax_amount` | integer | Nilai Tax yen. |
| `total` | integer | Total yen. |
| `amount_paid` | integer | Dibayar (tunai). 0 untuk tiket dapur. |
| `change` | integer | Kembalian. 0 untuk tiket dapur. |
| `payment_time_label` | string | Label waktu bayar, mis. dari `toLocaleString('id-ID')`. Kosong untuk tiket. |
| `printed_at_label` | string | Label waktu cetak (saat frontend mengirim). |
| `note` | string | Catatan pesanan / catatan gabungan. |
| `kick_drawer` | bool | Tendang laci. Hanya dihormati untuk `kind=receipt`, peran kasir. |
| `cut` | bool | Potong kertas setelah mencetak (selalu `true` dari frontend). |
| `formatted_amounts` | object | `{subtotal, tax_amount, total, amount_paid, change}` — string `¥…` siap cetak. |

Item:

```json
{
  "qty": 2,
  "name": "Ayam Geprek",
  "variants": ["Level: Pedas"],
  "note": "tanpa bawang",
  "subtotal": 3000,
  "formatted_subtotal": "¥3.000"
}
```

Contoh payload struk lengkap:

```json
{
  "job_id": "receipt-SLR-5-001-42",
  "kind": "receipt",
  "expected_role": "kasir",
  "force": false,
  "manual": false,
  "table_number": 5,
  "bill_code": "SLR-5-001",
  "items": [
    { "qty": 2, "name": "Ayam Geprek", "variants": ["Level: Pedas"], "note": "", "subtotal": 3000, "formatted_subtotal": "¥3.000" }
  ],
  "subtotal": 3000,
  "tax_label": "Tax",
  "tax_percent": 10,
  "tax_enabled": true,
  "tax_amount": 300,
  "total": 3300,
  "amount_paid": 5000,
  "change": 1700,
  "payment_time_label": "13/12/2026, 15.30.00",
  "printed_at_label": "13/12/2026, 15.30.05",
  "note": "",
  "kick_drawer": true,
  "cut": true,
  "formatted_amounts": { "subtotal": "¥3.000", "tax_amount": "¥300", "total": "¥3.300", "amount_paid": "¥5.000", "change": "¥1.700" }
}
```

Contoh payload tiket dapur: sama, dengan `kind: "ticket"`,
`expected_role: "dapur"`, `amount_paid`/`change`/`tax_amount` = 0,
`tax_enabled: false`, `kick_drawer: false`, dan `total` = total
pesanan (di `formatted_amounts.total`).

## Idempotensi

- Cetak otomatis memakai `job_id` deterministik:
  - Tiket: `ticket-<bill_code>-<order id>`.
  - Struk: `receipt-<bill_code>-<payment_id>` (payment_id dari
    backend stabil untuk satu pembayaran; kalau tidak ada, frontend
    memakai sidik `total-dibayar`).
- Bridge menyimpan 200 `job_id` terakhir yang selesai dicetak
  (persisten di SharedPreferences/file). Permintaan dengan `job_id`
  yang sama dijawab `duplicate` TANPA mencetak ulang — sekalipun
  `force` bernilai `true`. Ini melindungi dari SSE/polling ganda
  yang memanggil cetak otomatis dua kali.
- Cetak manual (tombol "Cetak tiket"/"Cetak struk") memakai
  `job_id` unik (sufiks `manual-<waktu>`) dan `force: true`,
  sehingga memang tercetak lagi. Cetak ulang struk manual TIDAK
  menendang laci (`kick_drawer: false` dari frontend).
- Kalau bridge menjawab `printer_error` dan status cetaknya tidak
  jelas (mis. kertas setengah keluar), frontend TIDAK mencetak
  ulang diam-diam: kasir memeriksa printer, lalu menekan cetak
  manual secara sadar.

## Aturan peran

| Bridge role | `kind=receipt` | `kind=ticket` |
|---|---|---|
| `kasir` | dicetak (+ laci kalau `kick_drawer`) | 409 `role_mismatch` |
| `dapur` | 409 `role_mismatch` | dicetak (tanpa laci) |

Frontend selalu mengirim `expected_role` yang benar untuk
halamannya (`kasir` dari CashierPage, `dapur` dari KitchenPage),
jadi mismatch menandakan APK di perangkat itu salah peran — kasir
harus mengganti peran di APK, bukan mengulang cetak.

## Encoding teks — UNTESTED

- Teks struk/tiket hanya bahasa Indonesia untuk sekarang (keputusan
  yang disetujui). Tidak ada huruf Jepang di payload.
- Simbol `¥` (U+00A5) TIDAK dijamin ada di codepage printer
  HS-KH80UL. Implementasi APK mengonversi teks dengan
  `windows-1252` (ISO-8859-1): karakter yang tidak bisa dikodekan
  diganti `?`. Karena `formatted_amounts` berisi `¥`, hasil cetak
  simbol yen di printer asli HARUS diperiksa di restoran; kalau
  tercetak `?` atau karakter aneh, solusinya (teks pengganti atau
  mengubah codepage printer dengan `ESC t`) diputuskan setelah
  melihat hasil cetak asli. Jangan menebak: uji dulu.
- Baris dibatasi 42 kolom (kertas 80mm). APK membungkus (wrap)
  nama item yang panjang dan meratakan jumlah ke kanan.

## Barcode — UNTESTED

Barcode dicetak dengan perintah ESC/POS `GS k 73` (Code128) dari
`bill_code`, tinggi ~60, lebar modul 2, teks HRI di bawahnya, plus
kode tagihan dicetak lagi sebagai teks biasa. Ini barcode printer
yang sesungguhnya, BUKAN pola visual Batch D — tetapi apakah
barcode ini bisa dibaca scanner kasir yang ada, hanya bisa
dibuktikan dengan memindai struk asli di restoran.

## Keamanan

- Bridge hanya mendengarkan `127.0.0.1` (loopback). Tidak ada
  autentikasi: siapa pun yang bisa menjalankan kode di tablet itu
  sudah bisa mencetak. Itu disengaja dan memadai karena jangkauan
  bridge memang hanya perangkat itu sendiri; bridge tidak boleh
  diikat ke `0.0.0.0` atau dibuka ke jaringan.
- Tidak ada data pelanggan/pembayaran yang disimpan bridge selain
  log pekerjaan terakhir (job_id + status + error) untuk
  troubleshooting di layar APK.
