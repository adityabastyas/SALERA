import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Frontend Salira berjalan di port 5173, sesuai CUSTOMER_BASE_URL
// di backend (.env). strictPort: true supaya port-nya tidak pindah
// sendiri ke 5174 kalau 5173 sedang dipakai — QR meja mengarah ke 5173.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
  },
})
