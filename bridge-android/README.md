# Salera Bridge (APK Android)

APK kecil yang menjadi perantara antara browser Salera di tablet
Android dan printer thermal USB di tablet yang sama. Salera web
(VPS) tidak bisa berbicara langsung ke printer USB, dan browser
tidak bisa mengirim perintah ESC/POS mentah — bridge inilah yang
menerima perintah cetak JSON dari browser lewat alamat lokal
(`http://127.0.0.1:8765`), mengubahnya menjadi perintah ESC/POS,
dan mengirimkannya lewat USB ke printer.

## APK ini apa, dan apa bukan

- **Adalah:** server HTTP loopback + penerjemah ESC/POS + pengirim
  USB, dengan pilihan peran Kasir/Dapur, layanan foreground,
  autostart saat boot, dan tombol tes cetak.
- **Bukan:** aplikasi kasir, aplikasi dapur, penyimpan pesanan atau
  riwayat. Semua urusan kasir/dapur tetap di browser Salera. Bridge
  tidak menyimpan data apa pun selain 200 `job_id` terakhir (untuk
  idempotensi) dan status pekerjaan terakhir.
- **Peran:** Kasir mencetak struk + membuka laci; Dapur mencetak
  tiket saja, tanpa laci. Peran dipilih di layar APK dan bertahan
  di SharedPreferences. Satu perangkat, satu peran.
- **Fallback:** kalau bridge tidak jalan, tidak terjangkau, atau
  printer tidak siap, Salera web jatuh kembali ke cetak browser
  Batch D (dialog pilih printer). Pemesanan dan pembayaran tidak
  pernah diblokir oleh bridge.

> **Jujur soal status:** APK ini BELUM pernah dipasang, dijalankan,
> atau diuji dengan printer HS-KH80UL asli, hub USB ELECOM, maupun
> tablet Android asli. Jangan dipakai untuk pelanggan sungguhan
> sebelum daftar uji di restoran di bawah ini lolos. Encoding
> karakter `¥`, barcode Code128, penemuan USB di balik hub, dan
> perilaku HTTPS→localhost di Chrome tablet semuanya UNTESTED.

## Cara Salera berbicara dengan bridge

Kontrak lengkapnya ada di [`PROTOCOL.md`](PROTOCOL.md): endpoint
`GET /status`, `POST /print`, `OPTIONS` preflight, header
CORS/PNA, skema payload, idempotensi `job_id`, dan aturan peran.
Frontend web memanggil bridge lewat `frontend/src/api/bridge.js`
dan `frontend/src/api/print.js` (coba bridge dulu, fallback ke
cetak browser kalau gagal).

## Memasang di tablet (sideload)

1. Salin file APK (`app-debug.apk`, lihat "Membangun APK") ke
   tablet, mis. lewat USB/kabel atau unduhan dari laptop.
2. Di tablet, buka file APK-nya. Kalau Android menolak pemasangan
   dari sumber tak dikenal, izinkan "Instal aplikasi tak dikenal"
   untuk aplikasi berkas/browser yang membukanya, lalu ulangi.
3. Buka **Salera Bridge**. Pilih peran perangkat ini:
   **Kasir** di tablet kasir, **Dapur** di perangkat dapur (nanti,
   kalau printer dapur sudah ada).
4. Tekan **Cari printer**. Pilih perangkat USB printer dari daftar
   (nama + vendorId/productId). Kalau printer tidak muncul, periksa
   kabel USB dan hub ELECOM, lalu coba lagi.
5. Saat popup izin USB muncul, tekan **Izinkan**. Tanpa izin ini
   bridge tidak bisa menulis ke printer.
6. Tekan **Tes cetak**. Struk/tiket tes harus keluar dari printer.
   Tes cetak TIDAK membuka laci.
7. Tekan **Buka pengaturan baterai** dan kecualikan Salera Bridge
   dari penghemat baterai, supaya Android tidak mematikan
   bridge-nya diam-diam.
8. Pastikan bridge jalan otomatis setelah restart: restart tablet,
   tunggu sampai notifikasi "Salera Bridge berjalan" muncul, lalu
   buka Salera Bridge dan tekan **Muat ulang status** — harus
   tertulis "Bridge jalan".
9. Di layar Kasir/Dapur Salera, indikator status harus tertulis
   **Printer: Bridge**. Kalau tertulis **Printer: Browser**, bridge
   belum terjangkau atau printer belum terhubung; cetak tetap
   jalan lewat dialog browser.

## Membangun APK

Perkakas yang dibutuhkan (versi yang dipakai saat kode ini ditulis):

- JDK 17 (Temurin/Adoptium atau setara)
- Android SDK Command-line Tools, lalu lewat `sdkmanager`:
  `platform-tools`, `platforms;android-34`, `build-tools;34.0.0`
- Gradle 8.5 (atau pakai Gradle Wrapper yang dihasilkan proyek)

Perintah (dari folder `bridge-android/`):

```sh
export ANDROID_HOME="$HOME/Android/Sdk"   # sesuaikan dengan lokasi SDK
./gradlew assembleDebug
```

Hasilnya: `app/build/outputs/apk/debug/app-debug.apk`.

Catatan:

- Proyek ini sengaja tanpa dependensi eksternal (stdlib Kotlin,
  `org.json` bawaan Android, `UsbManager` bawaan), jadi yang
  diunduh hanya plugin Android Gradle + Kotlin dari repositori
  Google/Maven.
- `gradlew` di proyek ini memakai Gradle yang terpasang di sistem
  kalau ada, dan mengunduh distribusi Gradle 8.5 kalau belum ada
  (lihat `gradle/wrapper/gradle-wrapper.properties`).
- Build Gradle BELUM pernah berhasil dijalankan di VM Muse ini:
  komunikasi daemon Gradle gagal di VM itu ("Could not receive a
  message from the daemon", bahkan untuk `gradle help` di folder
  kosong), jadi build Gradle belum terverifikasi di sini. APK
  debug yang disertakan dibangun dengan jalur manual di bawah ini
  dari kode sumber yang sama, dan jalur Gradle tetap cara utama
  yang harus dicoba di mesin build normal.
- Jalur manual (tanpa Gradle): `manual-build/build-apk.sh`, dengan
  `JAVA_HOME` (JDK 17), `ANDROID_HOME`, dan `KOTLINC_HOME`
  (kotlinc 1.9.22) yang sudah terpasang. Skrip itu memakai
  `BuildConfig.java` di `manual-build/` (bukan di `src/main`,
  supaya tidak bentrok dengan BuildConfig hasil AGP) dan
  menghasilkan APK di lokasi yang sama dengan keluaran Gradle.
- Build di mesin tanpa Android SDK akan gagal — itu wajar; pasang
  SDK dulu sesuai perintah `sdkmanager` di atas. Tidak ada APK
  yang boleh dipalsukan: kalau build gagal, tidak ada biner yang
  diklaim jadi.

## Troubleshooting

| Gejala | Kemungkinan penyebab / langkah |
|---|---|
| Salera menulis "Printer: Browser" | Bridge belum jalan (buka APK, tekan Mulai bridge), port tidak cocok, atau printer belum terhubung. Periksa status di layar APK. |
| "Printer: Bridge" tapi tidak tercetak | Peran APK salah (kasir vs dapur) — bridge menjawab `role_mismatch` dan web jatuh ke browser. Ganti peran di APK. |
| Printer tidak ditemukan di "Cari printer" | Kabel/hub lepas, tablet tidak mendukung USB host/OTG lewat hub itu, atau perangkat butuh colok langsung tanpa hub untuk percobaan pertama. Coba colok printer langsung ke tablet (tanpa hub) untuk mengisolasi. |
| Popup izin USB tidak muncul / ditolak | Buka APK, tekan Cari printer, pilih lagi, dan tekan Izinkan. Kalau pernah menekan "tolak", hapus data aplikasi atau cabut-colok USB-nya. |
| Bridge mati setelah tablet restart | Autostart ditahan produsen tablet. Periksa pengaturan autostart/peluncuran aplikasi di Pengaturan tablet, dan pastikan pengecualian baterai sudah diberikan. |
| Struk tercetak tapi `¥` jadi `?`/aneh | Codepage printer tidak memuat `¥` (UNTESTED). Catat hasil cetaknya, jangan ubah kode di tempat: laporkan apa yang tercetak supaya encoding/codepage diputuskan dari bukti. |
| Barcode tidak bisa di-scan | Barcode Code128 UNTESTED dengan scanner kasir. Coba pindai struk tes; kalau gagal, catat jarak/ukuran dan laporkan. Jangan ganti ke pola visual Batch D tanpa keputusan. |
| Laci tidak terbuka | Laci hanya terbuka untuk struk kasir, peran kasir, `kick_drawer=true`, dan saklar laci ON di pengaturan Salera. Tes cetak memang tidak membuka laci. Periksa kabel laci ke printer (port DK). |
| Struk tercetak dua kali | Seharusnya tidak: job_id otomatis deterministik dan dideduplikasi bridge. Kalau terjadi, catat job_id dari log APK dan laporkan; jangan menekan Cetak berulang tanpa memeriksa printer. |
| Halaman Salera HTTPS memblokir bridge | Chrome Private Network Access. Bridge sudah mengirim header PNA, tetapi perilaku di Chrome tablet asli UNTESTED. Kalau terblokir, fallback cetak browser yang dipakai sampai solusinya dibuktikan. |

## Daftar uji di restoran (wajib sebelum dipakai sungguhan)

Jalankan berurutan, di tablet + printer asli, dan catat lolos/gagal
per nomor:

1. Pasang APK, pilih peran **Kasir**, beri izin USB, tekan Tes
   cetak — struk tes keluar, terpotong, teks terbaca, `¥` benar.
2. Buka Salera di Chrome tablet, login kasir — indikator tertulis
   **Printer: Bridge**.
3. Bayar satu tagihan sampai lunas — struk keluar otomatis tanpa
   dialog, terpotong, isi benar (item, Tax, dibayar/kembalian,
   waktu bayar, ucapan terima kasih), barcode terpindai scanner
   dan membuka tagihan yang benar, laci terbuka.
4. Tekan **Cetak struk** (cetak ulang manual) — struk tercetak
   lagi dengan waktu bayar yang sama, laci TIDAK terbuka lagi.
5. Cabut kabel USB printer, bayar tagihan lain — harus ada pesan
   error yang jelas + tombol coba lagi (atau fallback cetak
   browser), dan tidak ada struk setengah yang menggantung tanpa
   keterangan. Colokkan lagi, tekan coba lagi — struk tercetak
   sekali.
6. Hentikan bridge dari layar APK, bayar satu tagihan — cetak
   harus jatuh ke cetak browser (dialog), pembayaran tetap
   berhasil.
7. Restart tablet — notifikasi bridge muncul sendiri, indikator
   Salera kembali **Printer: Bridge**, tanpa membuka APK.
8. (Nanti, kalau printer dapur ada) Pasang APK yang sama di
   perangkat dapur dengan peran **Dapur**, checkout dari HP
   pelanggan — tiket keluar di printer dapur, laci kasir TIDAK
   terbuka, dan struk kasir tetap hanya dari tablet kasir.
