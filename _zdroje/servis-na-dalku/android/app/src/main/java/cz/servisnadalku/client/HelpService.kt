package cz.servisnadalku.client

import android.annotation.SuppressLint
import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.projection.MediaProjectionManager
import android.net.ConnectivityManager
import android.net.Network
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.provider.Settings
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import androidx.core.content.getSystemService
import cz.servisnadalku.App
import cz.servisnadalku.R
import cz.servisnadalku.core.Inner
import cz.servisnadalku.core.Msg
import cz.servisnadalku.core.PairingClient
import cz.servisnadalku.core.Peer
import cz.servisnadalku.core.Reason
import cz.servisnadalku.core.RelayClient
import cz.servisnadalku.core.SecureChannel
import cz.servisnadalku.core.SessionAnswer
import cz.servisnadalku.core.Visit
import org.json.JSONObject

/**
 * Běží, dokud má klient pomoc zapnutou. Drží spojení se serverem, předkládá klientovi žádosti
 * a po jeho souhlasu posílá obraz a přijímá dotyky. Bez souhlasu se nepřenáší nic.
 */
class HelpService : Service(), RelayClient.Listener {
    private val main = Handler(Looper.getMainLooper())
    private lateinit var relay: RelayClient

    private var pairing: Pair<Int, PairingClient>? = null
    private var request: Request? = null
    private var session: Session? = null
    private var destroyed = false
    /** Po odmítnutí nebo ukončení klientem ho technik chvíli nemůže znovu vyzvat. */
    private val quietUntil = mutableMapOf<Int, Long>()

    private class Request(val peer: Peer, val ephemeral: ByteArray)

    private class Session(
        val peer: Peer,
        val channel: SecureChannel,
        val streamer: Streamer,
        val agent: AgentControl?,
        /** true: obraz jde přes MediaProjection (záloha pro Android < 11), ne přes accessibility. */
        val usesProjection: Boolean,
    ) {
        val startedAt = System.currentTimeMillis()
        val sensitive = LinkedHashSet<String>()
        var lastHeard = SystemClock.elapsedRealtime()
    }

    /** Na nevyřízenou žádost o připojení technik nedostane odpověď a sám pozná, že klient mlčí. */
    private val questionTimeout = Runnable {
        if (ClientState.question.value is Question.Pair) answer(false) else clearQuestion()
    }

    private val networkCallback = object : ConnectivityManager.NetworkCallback() {
        override fun onAvailable(network: Network) = relay.networkChanged()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        running = this
        goForeground(sharing = false)
        relay = RelayClient(
            App.store.host.orEmpty(), "client", App.identity, null, ContextCompat.getMainExecutor(this), this,
        )
        relay.start()
        getSystemService<ConnectivityManager>()?.registerDefaultNetworkCallback(networkCallback)
        schedulePing(this)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        // startForegroundService vyžaduje startForeground při každém volání.
        goForeground(sharing = session != null)
        when (intent?.action) {
            ACTION_DECLINE -> answer(false)
            ACTION_END -> endSession(byClient = true)
        }
        return START_STICKY
    }

    override fun onDestroy() {
        destroyed = true
        running = null
        endSession(byClient = true)
        clearQuestion()
        getSystemService<ConnectivityManager>()?.unregisterNetworkCallback(networkCallback)
        relay.stop()
        ClientState.connection.value = RelayClient.Status.OFF
        super.onDestroy()
    }

    // --- Zprávy od technika -------------------------------------------------------------------

    override fun onStatus(status: RelayClient.Status) {
        ClientState.connection.value = status
        goForeground(sharing = session != null)
    }

    override fun onPeerMessage(from: Int, message: ByteArray) {
        try {
            when (message[0].toInt()) {
                Msg.PAIR_COMMIT -> onPairCommit(from, message)
                Msg.PAIR_REVEAL -> onPairReveal(from, message)
                Msg.REQUEST -> onRequest(from, message)
                Msg.CANCEL -> if (pairing?.first == from || request?.peer?.id == from) clearQuestion()
                Msg.DATA -> onData(from, message)
            }
        } catch (e: Exception) {
            Log.w(TAG, "Neplatná zpráva od $from", e)
        }
    }

    private fun onPairCommit(from: Int, message: ByteArray) {
        if (isQuiet(from)) return reject(from, Reason.DECLINED)
        if (session != null || ClientState.question.value != null) return reject(from, Reason.BUSY)
        val client = PairingClient(App.identity, Msg.body(message), deviceName())
        pairing = from to client
        relay.send(from, client.reply())
    }

    private fun onPairReveal(from: Int, message: ByteArray) {
        val client = pairing?.takeIf { it.first == from }?.second ?: return
        client.onReveal(message, from)
        ask(Question.Pair(client.techName, client.viaClaude, client.code!!))
    }

    private fun onRequest(from: Int, message: ByteArray) {
        val peer = App.store.peer(from) ?: return reject(from, Reason.NOT_PAIRED)
        val ephemeral = SessionAnswer.verify(message, peer.publicKey, App.identity.publicKey) ?: return
        if (isQuiet(from)) return reject(from, Reason.DECLINED)
        val current = session
        if (current != null) {
            if (current.peer.id != from) return reject(from, Reason.BUSY)
            endSession(byClient = false) // technik začal znovu, starou relaci zavřít
        }
        if (ClientState.question.value != null && request?.peer?.id != from) return reject(from, Reason.BUSY)
        val asked = Request(peer, ephemeral)
        // Trvalý souhlas: připojit rovnou, bez otázky i bez doteku. Jen když jde obraz bez dialogu.
        if (peer.standing && canUnattended()) {
            clearQuestion()
            return startSession(asked, projection = null, standing = true)
        }
        request = asked
        ask(Question.Session(peer.name, peer.viaClaude))
    }

    private fun onData(from: Int, message: ByteArray) {
        val active = session?.takeIf { it.peer.id == from }
            ?: return reject(from, if (isQuiet(from)) Reason.ENDED else Reason.NO_SESSION)
        val plain = active.channel.open(Msg.body(message)) ?: return
        active.lastHeard = SystemClock.elapsedRealtime()
        when (plain[0].toInt()) {
            Inner.ACK -> active.streamer.onAck(Inner.seq(plain))
            Inner.JSON -> onCommand(active, Msg.json(plain))
        }
    }

    private fun onCommand(active: Session, command: JSONObject) {
        val kind = command.getString("k")
        // Claude smí jen přes AgentControl, kde platí zákaz bank a hesel.
        if (active.agent != null && kind != "end") {
            if (kind == "do") active.agent.perform(command)
            return
        }
        val touch = TouchService.instance
        when (kind) {
            "gesture" -> touch?.play(command.getJSONArray("s"))
            "key" -> touch?.press(command.getString("v"))
            "text" -> touch?.type(command.getString("v"))
            "end" -> endSession(byClient = false)
        }
    }

    // --- Otázka klientovi ----------------------------------------------------------------------

    private fun ask(question: Question) {
        ClientState.question.value = question
        main.removeCallbacks(questionTimeout)
        main.postDelayed(questionTimeout, QUESTION_TIMEOUT)
        remind(question)
        // Se zapnutým ovládáním smí systém otevřít okno i z pozadí; jinak zůstane oznámení.
        runCatching { (TouchService.instance ?: this).startActivity(consentIntent()) }
    }

    private fun remind(question: Question) =
        notifications.notify(NOTIFICATION_QUESTION, questionNotification(question))

    private fun answer(yes: Boolean, standing: Boolean = false, projection: Intent? = null) {
        val question = ClientState.question.value ?: return
        val pair = pairing
        val asked = request
        clearQuestion()
        when (question) {
            is Question.Pair -> {
                val (id, client) = pair ?: return
                if (!yes) return decline(id)
                App.store.savePeer(Peer(id, client.techName, client.techKey, System.currentTimeMillis(), viaClaude = client.viaClaude))
                ClientState.stored.value = Unit
                relay.send(id, client.accept())
            }
            is Question.Session -> {
                asked ?: return
                if (!yes) return decline(asked.peer.id)
                // Bez accessibility snímání je potřeba souhlas se sdílením obrazovky (MediaProjection).
                if (!canUnattended() && projection == null) return decline(asked.peer.id)
                startSession(asked, projection, standing)
            }
        }
    }

    private fun decline(id: Int) {
        quietUntil[id] = SystemClock.elapsedRealtime() + QUIET_TIME
        reject(id, Reason.DECLINED)
    }

    private fun clearQuestion() {
        main.removeCallbacks(questionTimeout)
        notifications.cancel(NOTIFICATION_QUESTION)
        pairing = null
        request = null
        ClientState.question.value = null
    }

    private fun isQuiet(id: Int) = (quietUntil[id] ?: 0) > SystemClock.elapsedRealtime()

    private fun reject(id: Int, reason: String) {
        relay.send(id, Msg.pack(Msg.REJECT, JSONObject().put("reason", reason)))
    }

    // --- Relace --------------------------------------------------------------------------------

    /** projection != null jen jako záloha pro Android < 11; jinak snímá accessibility služba. */
    private fun startSession(asked: Request, projection: Intent?, standing: Boolean) {
        val touch = TouchService.instance
        val viaAccessibility = projection == null && canUnattended()
        goForeground(sharing = true, techName = asked.peer.name, mediaProjection = !viaAccessibility)

        val media = if (viaAccessibility) null else runCatching {
            getSystemService<MediaProjectionManager>()!!.getMediaProjection(android.app.Activity.RESULT_OK, projection!!)
        }.onFailure { Log.w(TAG, "Snímání obrazovky nešlo spustit", it) }.getOrNull()
        if (!viaAccessibility && media == null) {
            goForeground(sharing = false, mediaProjection = false)
            return decline(asked.peer.id)
        }

        // Zapamatovat trvalý souhlas, ať se příště a po restartu připojí bez ptaní.
        val peer = if (standing && !asked.peer.standing) asked.peer.copy(standing = true) else asked.peer
        if (peer.standing != asked.peer.standing) App.store.savePeer(peer)

        val (accept, channel) = SessionAnswer.accept(App.identity, peer.publicKey, asked.ephemeral)
        val id = peer.id
        val continuous = !peer.viaClaude
        val streamer: Streamer = if (viaAccessibility) {
            AccessibilityStreamer(
                touch!!, continuous,
                send = { seq, jpeg -> channel.seal(Inner.frame(seq, jpeg)) { relay.send(id, Msg.pack(Msg.DATA, it)) } },
                onSecure = { hidden -> main.post { if (session?.peer?.id == id) sendJson(JSONObject().put("k", "secure").put("on", hidden)) } },
            )
        } else {
            ScreenStreamer(
                this, media!!, continuous,
                send = { seq, jpeg -> channel.seal(Inner.frame(seq, jpeg)) { relay.send(id, Msg.pack(Msg.DATA, it)) } },
                onStopped = { main.post { endSession(byClient = true) } },
            )
        }
        val agent = if (!peer.viaClaude) null else AgentControl(this, streamer) { request, image, result ->
            image?.let { channel.seal(Inner.frame(request, it)) { data -> relay.send(id, Msg.pack(Msg.DATA, data)) } }
            channel.seal(Inner.json(result)) { data -> relay.send(id, Msg.pack(Msg.DATA, data)) }
        }
        relay.send(id, accept)
        session = Session(peer, channel, streamer, agent, usesProjection = !viaAccessibility)
        ClientState.activeTech.value = peer.name
        App.store.touchPeer(id)
        TouchService.instance?.showBadge(peer.name)
        if (agent == null) sendState()
        streamer.start()
        main.postDelayed(watchdog, WATCHDOG)
    }

    /** Lze snímat obrazovku bez systémového dialogu (accessibility, Android 11+)? */
    private fun canUnattended() = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && TouchService.instance != null

    /** Hlídá, jestli je technik pořád na drátě, a drží spojení čerstvé. */
    private val watchdog = object : Runnable {
        override fun run() {
            val active = session ?: return
            // Claude se mezi kroky odmlčí, než technik v chatu odpoví.
            val limit = if (active.agent == null) TECH_LOST else CLAUDE_IDLE
            if (SystemClock.elapsedRealtime() - active.lastHeard > limit) return endSession(byClient = false)
            relay.ping()
            if (active.agent == null) sendState()
            main.postDelayed(this, WATCHDOG)
        }
    }

    private fun sendState() = sendJson(
        JSONObject().put("k", "state").put("touch", TouchService.instance != null).put("model", deviceName()),
    )

    private fun sendJson(json: JSONObject) {
        val active = session ?: return
        active.channel.seal(Inner.json(json)) { relay.send(active.peer.id, Msg.pack(Msg.DATA, it)) }
    }

    private fun endSession(byClient: Boolean) {
        val ended = session ?: return
        if (byClient) quietUntil[ended.peer.id] = SystemClock.elapsedRealtime() + QUIET_TIME
        sendJson(JSONObject().put("k", "end"))
        session = null
        main.removeCallbacks(watchdog)
        ended.agent?.stop()
        ended.streamer.stop()
        TouchService.instance?.hideBadge()
        App.store.addVisit(Visit(ended.peer.name, ended.startedAt, System.currentTimeMillis(), ended.sensitive.joinToString(", ")))
        ClientState.activeTech.value = null
        ClientState.stored.value = Unit
        goForeground(sharing = false)
    }

    private fun deviceName(): String {
        val given = if (Build.VERSION.SDK_INT >= 25) {
            Settings.Global.getString(contentResolver, Settings.Global.DEVICE_NAME)
        } else null
        return given?.takeIf { it.isNotBlank() } ?: "${Build.MANUFACTURER.replaceFirstChar(Char::uppercase)} ${Build.MODEL}"
    }

    // --- Oznámení ------------------------------------------------------------------------------

    private val notifications by lazy { getSystemService<NotificationManager>()!! }

    private fun goForeground(
        sharing: Boolean,
        techName: String? = ClientState.activeTech.value,
        mediaProjection: Boolean = session?.usesProjection == true,
    ) {
        if (destroyed) return
        val type = when {
            Build.VERSION.SDK_INT < 29 -> 0
            Build.VERSION.SDK_INT < 34 -> if (sharing && mediaProjection) ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION else 0
            sharing && mediaProjection -> ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE or ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION
            sharing -> ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
            else -> ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
        }
        try {
            ServiceCompat.startForeground(this, NOTIFICATION_STATUS, statusNotification(sharing, techName), type)
        } catch (e: IllegalStateException) {
            // Android 12+ může start z pozadí odmítnout; služba naběhne při dalším otevření aplikace.
            Log.w(TAG, "Službu teď nejde spustit", e)
            stopSelf()
        }
    }

    private fun statusNotification(sharing: Boolean, techName: String?): Notification {
        val builder = NotificationCompat.Builder(this, App.CHANNEL_READY)
            .setSmallIcon(R.drawable.ic_stat)
            .setOngoing(true)
            .setSilent(true)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .setContentIntent(activityIntent(Intent(this, ClientActivity::class.java), 1))
        if (sharing) {
            builder.setColor(ContextCompat.getColor(this, R.color.stop)).setColorized(true)
                .setContentTitle(getString(R.string.notif_active, techName.orEmpty()))
                .setContentText(getString(R.string.notif_active_text))
                .addAction(0, getString(R.string.end_session), serviceIntent(ACTION_END, 2))
        } else {
            val ready = ClientState.connection.value == RelayClient.Status.READY
            builder.setContentTitle(getString(if (ready) R.string.notif_ready else R.string.notif_connecting))
                .setContentText(getString(R.string.notif_ready_text))
        }
        return builder.build()
    }

    private fun questionNotification(question: Question): Notification {
        val open = activityIntent(consentIntent(), 3)
        return NotificationCompat.Builder(this, App.CHANNEL_REQUEST)
            .setSmallIcon(R.drawable.ic_stat)
            .setColor(ContextCompat.getColor(this, R.color.ink))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setAutoCancel(true)
            .setTimeoutAfter(QUESTION_TIMEOUT)
            .setContentTitle(getString(if (question is Question.Pair) R.string.ask_pair_title else R.string.ask_session_title, question.techName))
            .setContentText(getString(R.string.ask_notif_text))
            .setContentIntent(open)
            .addAction(0, getString(R.string.decline), serviceIntent(ACTION_DECLINE, 4))
            .addAction(0, getString(R.string.review), open)
            .build()
    }

    private fun consentIntent() = Intent(this, ConsentActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

    private fun activityIntent(intent: Intent, code: Int) =
        PendingIntent.getActivity(this, code, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

    private fun serviceIntent(action: String, code: Int) = PendingIntent.getService(
        this, code, Intent(this, HelpService::class.java).setAction(action), PendingIntent.FLAG_IMMUTABLE,
    )

    companion object {
        private const val TAG = "HelpService"
        private const val ACTION_DECLINE = "decline"
        private const val ACTION_END = "end"
        private const val NOTIFICATION_STATUS = 1
        private const val NOTIFICATION_QUESTION = 2
        private const val QUESTION_TIMEOUT = 90_000L
        private const val QUIET_TIME = 30_000L
        private const val WATCHDOG = 10_000L
        private const val TECH_LOST = 45_000L
        private const val CLAUDE_IDLE = 10 * 60_000L
        private const val PING_INTERVAL = 5 * 60_000L

        private var running: HelpService? = null

        fun setEnabled(context: Context, enabled: Boolean) {
            App.store.enabled = enabled
            val intent = Intent(context, HelpService::class.java)
            if (enabled) ContextCompat.startForegroundService(context, intent) else context.stopService(intent)
        }

        /** Spustí službu, jen pokud ji má klient zapnutou. */
        fun startIfEnabled(context: Context) {
            if (App.store.role == "client" && App.store.enabled) {
                ContextCompat.startForegroundService(context, Intent(context, HelpService::class.java))
            }
        }

        /** Odpověď klienta na [ClientState.question]; projection je jeho souhlas se sdílením obrazovky. */
        fun answer(yes: Boolean, standing: Boolean = false, projection: Intent? = null) =
            running?.answer(yes, standing, projection)

        /** Dokud klient otázku vidí na obrazovce, oznámení by ji jen překrývalo. */
        fun questionVisible(visible: Boolean) {
            val service = running ?: return
            val question = ClientState.question.value
            if (visible) service.notifications.cancel(NOTIFICATION_QUESTION) else if (question != null) service.remind(question)
        }

        /** Zapíše do historie spojení, že se otevřela banka nebo něco podobného. */
        fun sensitiveOpened(name: String) {
            running?.session?.sensitive?.add(name)
        }

        fun endSession() = running?.endSession(byClient = true)

        /** Pravidelná kontrola spojení. Když systém službu mezitím ukončil, zkusí ji spustit znovu. */
        fun keepAlive(context: Context) {
            val service = running ?: return startIfEnabled(context)
            service.relay.ping()
            schedulePing(context)
        }

        /** Budík místo časovače, protože v hlubokém spánku telefonu časovače stojí. */
        @SuppressLint("ShortAlarm")
        private fun schedulePing(context: Context) {
            val intent = PendingIntent.getBroadcast(
                context, 5, Intent(context, PingReceiver::class.java), PendingIntent.FLAG_IMMUTABLE,
            )
            context.getSystemService<AlarmManager>()?.setAndAllowWhileIdle(
                AlarmManager.ELAPSED_REALTIME_WAKEUP, SystemClock.elapsedRealtime() + PING_INTERVAL, intent,
            )
        }
    }
}

/** Po zapnutí telefonu nebo aktualizaci aplikace obnoví spojení, pokud měl klient pomoc zapnutou. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED || intent.action == Intent.ACTION_MY_PACKAGE_REPLACED) {
            HelpService.startIfEnabled(context)
        }
    }
}

class PingReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        // Chvíli nenechat telefon usnout, ať stihne dorazit odpověď serveru.
        context.getSystemService<PowerManager>()
            ?.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "servis:ping")?.acquire(12_000)
        runCatching { HelpService.keepAlive(context) }
    }
}
