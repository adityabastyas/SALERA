import './NotFoundPage.css'

// Halaman 404 Salira. Ditampilkan kalau link meja tidak valid (mis.
// nomor meja diubah di URL sehingga kode QR-nya tidak cocok), atau
// alamat yang dibuka memang tidak ada. Sengaja tidak ada pilihan meja
// dan tidak ada link staf: pelanggan yang sampai di sini harus kembali
// lewat QR di mejanya.
export default function NotFoundPage() {
  return (
    <div className="notfound-page">
      <header className="notfound-topbar">
        <span className="notfound-brand">Salira</span>
      </header>
      <main className="notfound-main">
        <p className="notfound-code">404</p>
        <h1>Halaman tidak ditemukan</h1>
        <p>
          Link yang kamu buka tidak valid atau sudah tidak berlaku. Scan QR
          yang ada di mejamu untuk memesan.
        </p>
      </main>
    </div>
  )
}
