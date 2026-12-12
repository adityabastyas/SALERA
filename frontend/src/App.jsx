import CustomerPage from './features/customer/CustomerPage.jsx'

// Tahap 3, langkah 1: hanya tampilan pelanggan.
// Tampilan dapur, kasir, dan admin menyusul di branch/fitur berikutnya,
// dan saat itu App ini yang akan membagi rute berdasarkan path-nya.
export default function App() {
  return <CustomerPage />
}
