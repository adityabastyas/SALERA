// Template cetak Batch D: tiket dapur dan struk kasir, dicetak lewat
// cetak browser (iframe tersembunyi + window.print) ke printer yang
// terhubung ke tablet/layar itu. Ini BUKAN perintah ESC/POS mentah dan
// BUKAN buka laci otomatis: cetak fisik ke HS-KH80UL dan buka laci
// diuji terpisah di tahap hardware, begitu juga apakah barcode di
// bawah ini bisa dibaca scanner fisik.
//
// Barcode di bawah tiket/struk adalah pola batang visual yang dibuat
// dari kode tagihan (setiap karakter menjadi 5 modul batang), dengan
// kode tagihannya tertulis di bawah pola. Pola ini belum dijamin bisa
// dibaca scanner sampai diuji dengan printer dan scanner fisik;
// kasir tetap bisa mengetik kode tagihan secara manual.
import { formatYen } from './client.js'

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function barcodeSvg(code) {
  // Pola visual deterministik: tiap karakter -> 5 modul, bit 1 batang
  // lebar, bit 0 batang tipis, diselingi spasi.
  let x = 0
  const rects = []
  const pushBar = (w) => {
    rects.push(`<rect x="${x}" y="0" width="${w}" height="48"/>`)
    x += w
  }
  for (const ch of String(code)) {
    let bits = ch.charCodeAt(0)
    for (let i = 0; i < 5; i += 1) {
      pushBar(bits % 2 === 1 ? 3 : 1)
      x += 2
      bits = Math.floor(bits / 2)
    }
    x += 4
  }
  const width = Math.max(x, 1)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="48" viewBox="0 0 ${width} 48" role="img" aria-label="Kode ${escapeHtml(code)}">${rects.join('')}</svg>`
}

function variantText(item) {
  const variants = (item.variants || [])
    .map((v) => {
      if (typeof v === 'string') return v
      if (v && typeof v === 'object') return v.option || v.name || ''
      return ''
    })
    .filter(Boolean)
  return variants.join(', ')
}

function itemsRows(items) {
  return (items || [])
    .map((item) => {
      const variants = variantText(item)
      const note = item.note ? ` <span class="note">(catatan: ${escapeHtml(item.note)})</span>` : ''
      return `<tr><td>${item.qty}× ${escapeHtml(item.name)}${variants ? ` <span class="note">(${escapeHtml(variants)})</span>` : ''}${note}</td><td class="r">${formatYen(item.subtotal)}</td></tr>`
    })
    .join('')
}

function printTimeLabel() {
  return new Date().toLocaleString('id-ID')
}

function documentHtml(title, body) {
  return `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; color: #111; margin: 0; padding: 12px; width: 80mm; }
    h1 { font-size: 20px; margin: 0 0 4px; text-align: center; }
    h2 { font-size: 15px; margin: 0 0 8px; text-align: center; }
    p { font-size: 13px; margin: 4px 0; }
    .center { text-align: center; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin: 8px 0; }
    td { padding: 4px 0; border-bottom: 1px dashed #999; vertical-align: top; }
    td.r, th.r { text-align: right; }
    .total { font-size: 16px; font-weight: bold; }
    .note { color: #555; }
    .barcode { margin: 14px 0 2px; text-align: center; }
    .barcode svg { max-width: 100%; }
    .barcode-code { text-align: center; font-size: 13px; letter-spacing: 2px; margin: 0 0 8px; }
    hr { border: 0; border-top: 1px dashed #999; margin: 8px 0; }
  </style></head><body>${body}</body></html>`
}

// Antrean cetak: satu dokumen dicetak sampai selesai sebelum dokumen
// berikutnya, supaya dua pesanan yang datang bersamaan tidak saling
// menimpa iframe cetak yang sama.
let printQueue = Promise.resolve()

function enqueuePrint(html) {
  printQueue = printQueue.then(
    () =>
      new Promise((resolve) => {
        try {
          const iframe = document.createElement('iframe')
          iframe.style.position = 'fixed'
          iframe.style.right = '0'
          iframe.style.bottom = '0'
          iframe.style.width = '0'
          iframe.style.height = '0'
          iframe.style.border = '0'
          document.body.appendChild(iframe)
          const finish = () => {
            window.setTimeout(() => {
              iframe.remove()
              resolve()
            }, 400)
          }
          const doc = iframe.contentDocument || iframe.contentWindow.document
          doc.open()
          doc.write(html)
          doc.close()
          const win = iframe.contentWindow
          win.addEventListener('afterprint', finish, { once: true })
          window.setTimeout(() => {
            try {
              win.focus()
              win.print()
            } catch {
              finish()
            }
          }, 250)
          // Pengaman: kalau afterprint tidak pernah terpanggil, antrean
          // tetap jalan setelah 3 detik.
          window.setTimeout(finish, 3000)
        } catch {
          resolve()
        }
      }),
  )
  return printQueue
}

// Tiket dapur: meja, item, total, barcode di tengah bawah + kode
// tagihan, dan waktu cetak. Waktu pesan (created_at) tidak ditampilkan
// di sini; yang tampil adalah waktu tiket dicetak.
export function printKitchenTicket(order) {
  const body = `
    <h1>Salera — DAPUR</h1>
    <p class="center"><strong>Meja ${order.table_number}</strong> · ${escapeHtml(order.bill_code)}</p>
    <hr>
    <table>${itemsRows(order.items)}</table>
    <p class="total">Total: ${formatYen(order.total)}</p>
    ${order.note ? `<p>Catatan pesanan: ${escapeHtml(order.note)}</p>` : ''}
    <div class="barcode">${barcodeSvg(order.bill_code)}</div>
    <p class="barcode-code">${escapeHtml(order.bill_code)}</p>
    <p class="center note">Dicetak: ${printTimeLabel()}</p>`
  return enqueuePrint(documentHtml(`Tiket dapur ${order.bill_code}`, body))
}

// Struk kasir: item, subtotal/Tax/total, dibayar/kembalian, kode
// tagihan, waktu bayar, waktu cetak, dan ucapan terima kasih.
// paymentTimeLabel diambil saat pembayaran berhasil, supaya cetak ulang
// struk nanti tetap menampilkan waktu bayar yang sebenarnya, bukan
// waktu cetak ulang.
export function printReceipt(bill, payment, paymentTimeLabel) {
  const paid = payment.amount_paid ?? payment.amountPaid ?? 0
  const change = payment.change ?? 0
  const body = `
    <h1>Salera</h1>
    <h2>Struk Pembayaran</h2>
    <p class="center"><strong>Meja ${bill.table_number}</strong> · ${escapeHtml(bill.bill_code)}</p>
    <hr>
    <table>${itemsRows((bill.orders || []).flatMap((o) => o.items || []))}</table>
    <p>Subtotal: ${formatYen(bill.subtotal)}</p>
    <p>${escapeHtml(bill.tax_label || 'Tax')}${bill.tax_enabled ? ` (${bill.tax_percent}%)` : ' (tidak aktif)'}: ${formatYen(payment.tax_amount ?? bill.tax_amount)}</p>
    <p class="total">Total: ${formatYen(payment.total ?? bill.total)}</p>
    <p>Dibayar (tunai): ${formatYen(paid)}</p>
    <p>Kembalian: ${formatYen(change)}</p>
    <div class="barcode">${barcodeSvg(bill.bill_code)}</div>
    <p class="barcode-code">${escapeHtml(bill.bill_code)}</p>
    <p class="center note">Waktu bayar: ${escapeHtml(paymentTimeLabel || printTimeLabel())}</p>
    <p class="center note">Waktu cetak: ${printTimeLabel()}</p>
    <p class="center"><strong>Terima kasih sudah makan di Salera</strong></p>`
  return enqueuePrint(documentHtml(`Struk ${bill.bill_code}`, body))
}
