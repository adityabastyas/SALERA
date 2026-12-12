import CustomerPage from './features/customer/CustomerPage.jsx'
import KitchenPage from './features/kitchen/KitchenPage.jsx'

// Pembagian rute sederhana berdasarkan path (tanpa library router):
// /kitchen -> layar dapur (login staf), path lain -> tampilan pelanggan.
// Kasir dan admin menyusul di langkah Tahap 3 berikutnya dengan pola yang
// sama. Vite dev server melayani index.html untuk path ini, jadi
// membuka http://localhost:5173/kitchen langsung di browser tetap jalan.
export default function App() {
  const path = window.location.pathname
  if (path === '/kitchen' || path.startsWith('/kitchen/')) {
    return <KitchenPage />
  }
  return <CustomerPage />
}
