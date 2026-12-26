package cz.servisnadalku

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.os.Build
import cz.servisnadalku.core.Identity
import cz.servisnadalku.core.KeystoreIdentity
import cz.servisnadalku.core.Store

class App : Application() {
    override fun onCreate() {
        super.onCreate()
        store = Store(this)
        if (Build.VERSION.SDK_INT >= 26) {
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(
                NotificationChannel(CHANNEL_READY, getString(R.string.channel_ready), NotificationManager.IMPORTANCE_LOW)
                    .apply { setShowBadge(false) },
            )
            manager.createNotificationChannel(
                NotificationChannel(CHANNEL_REQUEST, getString(R.string.channel_request), NotificationManager.IMPORTANCE_HIGH),
            )
        }
    }

    companion object {
        const val CHANNEL_READY = "ready"
        const val CHANNEL_REQUEST = "request"

        lateinit var store: Store private set
        val identity: Identity by lazy { KeystoreIdentity() }
    }
}
