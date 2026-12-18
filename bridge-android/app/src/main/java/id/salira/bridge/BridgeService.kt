package id.salira.bridge

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.hardware.usb.UsbManager
import android.os.Build
import android.os.IBinder

// Foreground service yang menghidupkan server HTTP bridge selama
// tablet menyala. START_STICKY supaya Android menghidupkannya lagi
// kalau service dimatikan sistem; autostart saat boot ditangani
// BootReceiver. Notifikasi foreground wajib di Android 8+.
class BridgeService : Service() {

    private lateinit var store: BridgeStore
    private lateinit var printer: UsbPrinter
    private var server: BridgeHttpServer? = null
    private var detachReceiver: BroadcastReceiver? = null

    override fun onCreate() {
        super.onCreate()
        store = BridgeStore(this)
        printer = UsbPrinter(this)
        createChannel()
        try {
            startForeground(NOTIFICATION_ID, buildNotification())
            server = BridgeHttpServer(this, store, printer).also { it.start() }
        } catch (e: Exception) {
            // Jangan crash: catat penyebabnya supaya terlihat di UI/log.
            BridgeLog.add("Bridge gagal mulai: ${e.javaClass.simpleName}: ${e.message}")
            store.recordError(store.lastJobId, "bridge_start_failed: ${e.message}")
            stopSelf()
            return
        }
        registerDetachReceiver()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        // Kalau peran/port diubah dari UI, service di-restart dan
        // server dibuat ulang dari onCreate dengan nilai terbaru.
        return START_STICKY
    }

    override fun onDestroy() {
        try { unregisterReceiver(detachReceiver) } catch (_: Exception) { }
        server?.stop()
        server = null
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Salira Bridge",
                NotificationManager.IMPORTANCE_LOW,
            ).apply { description = "Bridge cetak ESC/POS Salira sedang berjalan" }
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(): Notification {
        val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, CHANNEL_ID)
        } else {
            @Suppress("DEPRECATION")
            Notification.Builder(this)
        }
        return builder
            .setContentTitle("Salira Bridge berjalan")
            .setContentText("Peran ${store.role} · port ${store.port} · siap menerima perintah cetak")
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setOngoing(true)
            .build()
    }

    private fun registerDetachReceiver() {
        val receiver = object : BroadcastReceiver() {
            override fun onReceive(ctx: Context, intent: Intent) {
                if (intent.action == UsbManager.ACTION_USB_DEVICE_DETACHED) {
                    BridgeLog.add("Perangkat USB dilepas")
                    store.recordError(store.lastJobId, "printer_not_connected: perangkat USB dilepas")
                }
            }
        }
        detachReceiver = receiver
        val filter = IntentFilter(UsbManager.ACTION_USB_DEVICE_DETACHED)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(receiver, filter, RECEIVER_NOT_EXPORTED)
        } else {
            @Suppress("UnspecifiedRegisterReceiverFlag")
            registerReceiver(receiver, filter)
        }
    }

    companion object {
        const val CHANNEL_ID = "salira_bridge"
        const val NOTIFICATION_ID = 1

        fun start(context: Context) {
            val intent = Intent(context, BridgeService::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        fun stop(context: Context) {
            context.stopService(Intent(context, BridgeService::class.java))
        }
    }
}
