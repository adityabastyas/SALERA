import AdminPage from './features/admin/AdminPage.jsx'
import CashierPage from './features/cashier/CashierPage.jsx'
import CustomerPage from './features/customer/CustomerPage.jsx'
import KitchenPage from './features/kitchen/KitchenPage.jsx'
import NotFoundPage from './components/NotFoundPage.jsx'

// Pembagian rute sederhana berdasarkan path (tanpa library router):
// /kitchen -> layar dapur (login staf), /cashier -> tablet kasir,
// /admin -> halaman Admin (khusus role admin), / dan /order -> tampilan
// pelanggan (link QR meja yang valid). Alamat lain menampilkan 404.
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
  if (path === '/' || path === '/order' || path.startsWith('/order/')) {
    return <CustomerPage />
  }
  return <NotFoundPage />
}
