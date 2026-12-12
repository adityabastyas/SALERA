// Satu tempat untuk semua panggilan API backend Salera.
// Pelanggan tidak login, jadi tidak ada token di sini. Endpoint staf
// (tagihan, settings, SSE) sengaja tidak dipakai di tampilan pelanggan.

// Alamat backend dibaca dari .env frontend (VITE_API_BASE_URL).
// Kalau .env tidak ada, pakai default http://localhost:8080.
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request(path, options = {}) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    })
  } catch {
    // Backend belum jalan / alamat salah: beri pesan yang bisa ditindaklanjuti.
    throw new ApiError(
      'Tidak bisa terhubung ke backend. Pastikan backend jalan di ' +
        `${API_BASE_URL} (go run . di folder backend), lalu muat ulang halaman ini.`,
      0,
    )
  }

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    // Backend selalu menjawab {error: "..."} kalau gagal (lihat handlers/helpers.go).
    throw new ApiError(data?.error || `Backend menjawab HTTP ${response.status}`, response.status)
  }
  return data
}

export function getTables() {
  return request('/api/tables')
}

export function getCategories() {
  return request('/api/categories')
}

export function getMenu() {
  return request('/api/menu')
}

// Buat pesanan pelanggan (POST /api/orders, publik, tanpa login).
// items: [{ menu_id, qty, note, variant_option_ids }]
export function createOrder({ tableId, items, note = '' }) {
  return request('/api/orders', {
    method: 'POST',
    body: JSON.stringify({ table_id: tableId, items, note }),
  })
}

// Uang dalam Rupiah, integer (backend tidak memakai float).
export function formatRupiah(amount) {
  return 'Rp' + Number(amount || 0).toLocaleString('id-ID')
}
