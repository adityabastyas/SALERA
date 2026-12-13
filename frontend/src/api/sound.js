// Bunyi pesanan baru untuk layar dapur dan kasir, tanpa file suara:
// dua bip pendek dari Web Audio API, dibuat saat pertama kali dibutuhkan.
//
// Browser hanya mengizinkan suara setelah ada interaksi pengguna
// (klik/tombol), jadi unlockSound() dipanggil dari aksi login dan dari
// tombol bisu. Kalau suara belum dibuka (mis. pesanan datang sebelum
// ada klik apa pun), bip pertama dilewati diam-diam dan percobaan
// berikutnya yang akan berbunyi, begitu konteks audio sudah jalan.
// Tombol bisu disimpan per layar di localStorage, bukan di backend.
let audioCtx = null

export function unlockSound() {
  try {
    if (!audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (!AudioCtx) return
      audioCtx = new AudioCtx()
    }
    if (audioCtx.state === 'suspended') void audioCtx.resume()
  } catch {
    // Browser tanpa Web Audio: halaman tetap jalan tanpa bunyi.
  }
}

function beep(atSeconds, durationSeconds = 0.16) {
  const ctx = audioCtx
  if (!ctx) return
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.value = 880
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + atSeconds)
  gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + atSeconds + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + atSeconds + durationSeconds)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(ctx.currentTime + atSeconds)
  osc.stop(ctx.currentTime + atSeconds + durationSeconds + 0.05)
}

// Dua bip: bip — jeda singkat — bip. Dipanggil sekali per pesanan baru
// yang terdeteksi (deduplikasi dilakukan di halaman yang memanggil).
export function playOrderSound(muted) {
  if (muted) return
  try {
    unlockSound()
    if (!audioCtx || audioCtx.state !== 'running') return
    beep(0)
    beep(0.28)
  } catch {
    // Gagal bunyi tidak boleh merusak halaman.
  }
}
