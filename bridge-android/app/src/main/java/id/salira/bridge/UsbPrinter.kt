package id.salira.bridge

import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.hardware.usb.UsbConstants
import android.hardware.usb.UsbDevice
import android.hardware.usb.UsbManager
import android.os.Build
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

// Akses USB printer thermal lewat UsbManager (USB host).
//
// ID vendor/product HS-KH80UL TIDAK diketahui (belum pernah dibaca
// dari tablet asli) dan printer duduk di balik hub USB ELECOM, jadi
// kode ini TIDAK mengasumsikan ID apa pun: perangkat dipilih lewat
// UI (daftar semua perangkat USB), disimpan vendorId/productId-nya,
// dan penemuan otomatis lebih memilih interface kelas printer (7)
// atau interface apa pun yang punya endpoint bulk OUT.
// Semua ini UNTESTED sampai diuji di tablet + printer asli.
class UsbPrinter(private val context: Context) {

    sealed class UsbError(message: String) : Exception(message) {
        class NoDevice(message: String) : UsbError(message)
        class PermissionDenied(message: String) : UsbError(message)
        class WriteFailed(message: String) : UsbError(message)
    }

    companion object {
        const val ACTION_USB_PERMISSION = "id.salira.bridge.USB_PERMISSION"
        const val WRITE_TIMEOUT_MS = 3000
    }

    private val usbManager: UsbManager =
        context.getSystemService(Context.USB_SERVICE) as UsbManager

    fun listDevices(): List<UsbDevice> = usbManager.deviceList.values.toList()

    fun findDevice(store: BridgeStore): UsbDevice? {
        val devices = listDevices()
        if (devices.isEmpty()) return null
        // 1) Perangkat yang dipilih & disimpan di UI.
        if (store.vendorId >= 0) {
            devices.firstOrNull { it.vendorId == store.vendorId && it.productId == store.productId }
                ?.let { return it }
        }
        // 2) Interface kelas printer (7).
        devices.firstOrNull { device ->
            (0 until device.interfaceCount).any { i ->
                device.getInterface(i).interfaceClass == UsbConstants.USB_CLASS_PRINTER
            }
        }?.let { return it }
        // 3) Perangkat apa pun yang punya endpoint bulk OUT.
        devices.firstOrNull { device ->
            (0 until device.interfaceCount).any { i ->
                val iface = device.getInterface(i)
                (0 until iface.endpointCount).any { e ->
                    val ep = iface.getEndpoint(e)
                    ep.type == UsbConstants.USB_ENDPOINT_XFER_BULK &&
                        ep.direction == UsbConstants.USB_DIR_OUT
                }
            }
        }?.let { return it }
        // 4) Satu-satunya perangkat USB yang ada.
        return devices.firstOrNull()
    }

    fun hasPermission(device: UsbDevice): Boolean = usbManager.hasPermission(device)

    // Meminta izin USB. Menunggu jawaban popup sistem sampai 15 detik.
    // Dipanggil dari thread worker server, BUKAN dari thread UI.
    // Mengembalikan true kalau diizinkan.
    fun ensurePermission(device: UsbDevice): Boolean {
        if (hasPermission(device)) return true
        val latch = CountDownLatch(1)
        val granted = BooleanArray(1)
        val receiver = object : BroadcastReceiver() {
            override fun onReceive(ctx: Context, intent: Intent) {
                if (intent.action != ACTION_USB_PERMISSION) return
                val dev: UsbDevice? =
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                        intent.getParcelableExtra(UsbManager.EXTRA_DEVICE, UsbDevice::class.java)
                    } else {
                        @Suppress("DEPRECATION")
                        intent.getParcelableExtra(UsbManager.EXTRA_DEVICE) as? UsbDevice
                    }
                if (dev?.deviceId == device.deviceId) {
                    granted[0] = intent.getBooleanExtra(UsbManager.EXTRA_PERMISSION_GRANTED, false)
                    latch.countDown()
                }
            }
        }
        val filter = IntentFilter(ACTION_USB_PERMISSION)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            context.registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED)
        } else {
            @Suppress("UnspecifiedRegisterReceiverFlag")
            context.registerReceiver(receiver, filter)
        }
        try {
            val flags = PendingIntent.FLAG_UPDATE_CURRENT or
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0
            // setPackage wajib: Android 14+ (targetSdk 34) menolak
            // PendingIntent FLAG_MUTABLE dengan intent implisit, dan
            // penolakan itu membuat popup izin USB tidak pernah muncul.
            val intent = Intent(ACTION_USB_PERMISSION).setPackage(context.packageName)
            val pi = PendingIntent.getBroadcast(context, 0, intent, flags)
            usbManager.requestPermission(device, pi)
            latch.await(15, TimeUnit.SECONDS)
        } catch (e: Exception) {
            BridgeLog.add("Minta izin USB gagal: ${e.javaClass.simpleName}: ${e.message}")
        } finally {
            try { context.unregisterReceiver(receiver) } catch (_: Exception) { }
        }
        // Cadangan: izin bisa saja sudah tercatat sistem walau
        // broadcast jawabannya tidak sampai ke receiver.
        return granted[0] || hasPermission(device)
    }

    // Menulis seluruh byte ke printer dalam satu koneksi: buka,
    // klaim interface, tulis lewat bulk OUT (diulang untuk sisa
    // byte kalau transfer parsial), lepas, tutup. Melempar UsbError
    // yang membedakan tidak ada perangkat / izin ditolak / tulis gagal,
    // supaya server bisa menjawab printer_not_connected vs printer_error.
    @Throws(UsbError::class)
    fun write(device: UsbDevice, data: ByteArray) {
        if (!ensurePermission(device)) {
            throw UsbError.PermissionDenied("Izin USB untuk printer ditolak/belum diberikan.")
        }
        val connection = usbManager.openDevice(device)
            ?: throw UsbError.WriteFailed("Tidak bisa membuka perangkat USB.")
        try {
            var claimed: android.hardware.usb.UsbInterface? = null
            var outEndpoint: android.hardware.usb.UsbEndpoint? = null
            // Cari interface bulk OUT, utamakan kelas printer.
            val interfaces = (0 until device.interfaceCount).map { device.getInterface(it) }
            val ordered = interfaces.sortedByDescending { it.interfaceClass == UsbConstants.USB_CLASS_PRINTER }
            for (iface in ordered) {
                for (e in 0 until iface.endpointCount) {
                    val ep = iface.getEndpoint(e)
                    if (ep.type == UsbConstants.USB_ENDPOINT_XFER_BULK &&
                        ep.direction == UsbConstants.USB_DIR_OUT
                    ) {
                        claimed = iface; outEndpoint = ep; break
                    }
                }
                if (outEndpoint != null) break
            }
            val iface = claimed ?: throw UsbError.WriteFailed("Interface bulk OUT printer tidak ditemukan.")
            val endpoint = outEndpoint!!
            if (!connection.claimInterface(iface, true)) {
                throw UsbError.WriteFailed("Tidak bisa mengklaim interface USB printer.")
            }
            try {
                var offset = 0
                var guard = 0
                while (offset < data.size) {
                    guard += 1
                    if (guard > 100) throw UsbError.WriteFailed("Transfer USB tidak selesai.")
                    val chunk = data.copyOfRange(offset, data.size)
                    val sent = connection.bulkTransfer(endpoint, chunk, chunk.size, WRITE_TIMEOUT_MS)
                    if (sent < 0) throw UsbError.WriteFailed("bulkTransfer gagal (timeout/putus).")
                    if (sent == 0) throw UsbError.WriteFailed("bulkTransfer mengirim 0 byte.")
                    offset += sent
                }
            } finally {
                try { connection.releaseInterface(iface) } catch (_: Exception) { }
            }
        } finally {
            try { connection.close() } catch (_: Exception) { }
        }
    }
}
