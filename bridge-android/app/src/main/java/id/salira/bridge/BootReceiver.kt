package id.salira.bridge

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

// Autostart: begitu tablet selesai boot, hidupkan BridgeService.
// Membutuhkan izin RECEIVE_BOOT_COMPLETED di manifest. Kalau produsen
// tablet menahan autostart aplikasi sideload, langkah ini harus
// dilengkapi pengaturan autostart di Pengaturan tablet (lihat README).
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED) {
            try {
                BridgeService.start(context)
            } catch (_: Exception) {
                // Boot tidak boleh gagal karena bridge: pengguna masih
                // bisa membuka aplikasi dan menekan "Mulai bridge".
            }
        }
    }
}
