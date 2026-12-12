import AdminPage from './features/admin/AdminPage.jsx'
import CashierPage from './features/cashier/CashierPage.jsx'
import CustomerPage from './features/customer/CustomerPage.jsx'
import KitchenPage from './features/kitchen/KitchenPage.jsx'

// Pembagian rute sederhana berdasarkan path (tanpa library router):
// /kitchen -> layar dapur (login staf), /cashier -> tablet kasir,
// /admin -> halaman Admin (khusus role admin), path lain -> tampilan
// pelanggan. Vite dev server melayani index.html untuk path ini, jadi
// membuka http://localhost:5173/admin langsung di browser tetap jalan.
export default function App() {
  const path = window.location.pathname
  if (path === '/kitchen' || path.startsWith('/kitchen/')) {
    return <KitchenPage />
  }
  if (path === '/cashier' || path.startsWith('/cashier/')) {
    return <CashierPage />
  }
  if (path === '/admin' || path.startsWith('/admin/')) {
    return <AdminPage />
  }
  return <CustomerPage />
}
