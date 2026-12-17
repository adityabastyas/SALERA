// Bunyi pesanan baru untuk layar dapur dan kasir, tanpa file suara,
// dibuat dari Web Audio API saat pertama kali dibutuhkan. Dapur dan
// kasir sengaja beda bunyi supaya staf tahu layar mana yang dipanggil:
// dapur = tiga bip naik yang tegas, kasir = pin-pon lembut dua nada.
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

function beep(atSeconds, durationSeconds = 0.16, frequency = 880, volume = 0.25) {
  const ctx = audioCtx
  if (!ctx) return
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.value = frequency
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + atSeconds)
  gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + atSeconds + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + atSeconds + durationSeconds)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(ctx.currentTime + atSeconds)
  osc.stop(ctx.currentTime + atSeconds + durationSeconds + 0.05)
}

// Dipanggil sekali per pesanan baru yang terdeteksi (deduplikasi
// dilakukan di halaman yang memanggil). kind: 'dapur' | 'kasir'.
export function playOrderSound(muted, kind = 'kasir') {
  if (muted) return
  try {
    unlockSound()
    if (!audioCtx || audioCtx.state !== 'running') return
    if (kind === 'dapur') {
      beep(0, 0.14, 988, 0.3)
      beep(0.2, 0.14, 988, 0.3)
      beep(0.4, 0.22, 1319, 0.3)
    } else {
      beep(0, 0.28, 659, 0.22)
      beep(0.32, 0.42, 523, 0.22)
    }
  } catch {
    // Gagal bunyi tidak boleh merusak halaman.
  }
}
