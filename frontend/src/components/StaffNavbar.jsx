import { useState } from 'react'
import { clearStaffAuth, loadStaffAuth } from '../api/client.js'
import './StaffNavbar.css'

// Navbar staf bersama, mengikuti akun yang sedang login di perangkat
// ini (bukan mengikuti halaman):
// - admin: Admin, Dapur, Kasir, Pelanggan (bisa ke mana-mana).
// - kasir: Dapur, Kasir, Pelanggan + tombol "Masuk sebagai Admin".
//   Tidak ada link Admin polos untuk kasir; masuk Admin berarti ganti
//   akun (keluar dari kasir dulu, lalu login admin di /admin).
// - belum login di halaman staf (allowWhenLoggedOut): Dapur, Kasir,
//   Pelanggan + "Masuk sebagai Admin".
// - belum login di halaman pelanggan: TIDAK menampilkan apa-apa.
//   HP pelanggan tidak punya sesi staf, jadi tidak ada link staf yang
//   terlihat; hanya merek Salira seperti sebelumnya. Staf yang membuka
//   halaman pelanggan dari tabletnya (sesi staf ada di browser itu)
//   melihat navbar ini dan bisa kembali ke halaman staf.
//
// Link di sini hanya soal tampilan. Pengamannya tetap di halaman staf
// dan backend: /admin tetap menolak akun kasir.

const LINKS = {
  admin: { key: 'admin', label: 'Admin', href: '/admin' },
  kitchen: { key: 'kitchen', label: 'Dapur', href: '/kitchen' },
  cashier: { key: 'cashier', label: 'Kasir', href: '/cashier' },
  customer: { key: 'customer', label: 'Pelanggan', href: '/order' },
}

export default function StaffNavbar({ current, allowWhenLoggedOut = false }) {
  const [auth] = useState(() => loadStaffAuth())
  const [confirmingSwitch, setConfirmingSwitch] = useState(false)

  if (!auth && !allowWhenLoggedOut) return null

  const role = auth?.user?.role
  const isAdmin = role === 'admin'
  const links = isAdmin
    ? [LINKS.admin, LINKS.kitchen, LINKS.cashier, LINKS.customer]
    : [LINKS.kitchen, LINKS.cashier, LINKS.customer]

  function handleAdminEntry() {
    if (!auth) {
      window.location.href = '/admin'
      return
    }
    setConfirmingSwitch(true)
  }

  function confirmSwitchToAdmin() {
    clearStaffAuth()
    window.location.href = '/admin'
  }

  return (
    <nav
      className={`staff-navbar${current === 'customer' ? ' staff-navbar--customer' : ''}`}
      aria-label="Tampilan"
    >
      {links.map((link) =>
        link.key === current ? (
          <span
            key={link.key}
            className="staff-navbar-item staff-navbar-item--active"
            aria-current="page"
          >
            {link.label}
          </span>
        ) : (
          <a key={link.key} className="staff-navbar-item" href={link.href}>
            {link.label}
          </a>
        ),
      )}
      {!isAdmin && (
        <button
          type="button"
          className="staff-navbar-item staff-navbar-item--admin-entry"
          onClick={handleAdminEntry}
        >
          Masuk sebagai Admin
        </button>
      )}
      {auth && current === 'customer' && (
        <span className="staff-navbar-user">
          {auth.user.username} ({auth.user.role})
        </span>
      )}
      {confirmingSwitch && (
        <span className="staff-navbar-confirm" role="group" aria-label="Konfirmasi ganti akun">
          <span className="staff-navbar-confirm-text">
            Ganti akun? Keluar dari kasir lalu masuk admin.
          </span>
          <button
            type="button"
            className="staff-navbar-confirm-yes"
            onClick={confirmSwitchToAdmin}
          >
            Ya
          </button>
          <button
            type="button"
            className="staff-navbar-confirm-no"
            onClick={() => setConfirmingSwitch(false)}
          >
            Batal
          </button>
        </span>
      )}
    </nav>
  )
}
