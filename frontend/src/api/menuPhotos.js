import { API_BASE_URL } from './client.js'

// Pemetaan foto menu dari prototype ke menu backend, berdasarkan ID menu.
// ID-nya sama dengan urutan seed di backend/internal/db/seed.go (1-13).
// Backend belum menyimpan image_url (semua ""), jadi frontend yang
// memegang pemetaan ini. Jangan ubah nama file / ekstensinya: .webp
// tetap .webp, .jpg tetap .jpg.
//
// Foto-foto ini ditaruh di frontend/public/menu-photos/ (bukan di
// src/assets) supaya aplikasi tetap jalan walau fotonya belum disalin:
// kalau file-nya belum ada, MenuPhoto menampilkan placeholder.
// Salin 13 file prototype ke public/menu-photos/ dengan nama persis
// seperti di bawah ini, tanpa mengubah nama atau isinya.
export const PHOTO_BY_MENU_ID = {
  1: 'geprek.jpg', // Nasi Ayam Geprek
  2: 'mie.jpg', // Mie Goreng Spesial
  3: 'rendang.webp', // Nasi Rendang Sapi
  4: 'ayambakar.jpg', // Ayam Bakar Madu
  5: 'esteh.jpg', // Es Teh Manis
  6: 'esjeruk.webp', // Es Jeruk Segar
  7: 'kopi.jpg', // Kopi Susu Gula Aren
  8: 'alpukat.webp', // Jus Alpukat
  9: 'puding.jpg', // Puding Cokelat
  10: 'eskrim.webp', // Es Krim Vanilla
  11: 'kentang.jpg', // Kentang Goreng
  12: 'pisang.webp', // Pisang Goreng Cokelat Keju
  13: 'risoles.jpg', // Risoles Mayo
}

export function photoForMenu(menu) {
  // Kalau suatu saat backend sudah mengisi image_url, pakai itu dulu.
  // Foto hasil upload disimpan backend di /uploads/...: alamat lengkapnya
  // harus diawali alamat backend, karena halaman pelanggan jalan di port
  // Vite (5173) yang berbeda dari backend (8080).
  if (menu?.image_url) {
    if (menu.image_url.startsWith('/uploads/')) return `${API_BASE_URL}${menu.image_url}`
    return menu.image_url
  }
  const file = PHOTO_BY_MENU_ID[menu?.id]
  if (!file) return null
  return `/menu-photos/${file}`
}
