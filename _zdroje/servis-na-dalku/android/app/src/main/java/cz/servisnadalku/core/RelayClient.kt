package cz.servisnadalku.core

import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import okio.ByteString
import okio.ByteString.Companion.toByteString
import org.json.JSONObject
import java.nio.ByteBuffer
import java.util.concurrent.Executor
import java.util.concurrent.Executors
import java.util.concurrent.ScheduledFuture
import java.util.concurrent.TimeUnit

/** Udržuje spojení s přepojovacím serverem a po výpadku ho sám obnoví. */
class RelayClient(
    private val host: String,
    private val role: String,
    private val identity: Identity,
    private val techKey: String?,
    private val callbacks: Executor,
    private val listener: Listener,
) {
    enum class Status { OFF, CONNECTING, READY, WAITING, BAD_TECH_KEY }

    /** Volá se vždy přes [callbacks]. */
    interface Listener {
        fun onStatus(status: Status)
        fun onOnlineClients(ids: Set<Int>) {}
        fun onPresence(id: Int, online: Boolean) {}
        fun onPeerMessage(from: Int, message: ByteArray)
    }

    private val worker = Executors.newSingleThreadScheduledExecutor { r ->
        Thread(r, "relay").apply { isDaemon = true }
    }

    // Měněno jen z vlákna worker.
    private var retry: ScheduledFuture<*>? = null
    private var pongDeadline: ScheduledFuture<*>? = null
    private var failures = 0
    private var closed = false

    @Volatile private var socket: WebSocket? = null
    @Volatile private var ready = false

    fun start() = onWorker { connect() }

    /** Síť se vrátila nebo přepnula: nečekat na další pokus a ověřit, že staré spojení ještě žije. */
    fun networkChanged() {
        ping()
        onWorker {
            if (retry?.isDone == false) {
                failures = 0
                connect()
            }
        }
    }

    /** Ověří, že spojení žije. Když server neodpoví, naváže se nové. */
    fun ping() = onWorker {
        val ws = socket
        if (!ready || ws == null || pongDeadline != null) return@onWorker
        ws.send("ping")
        pongDeadline = worker.schedule({ lost(ws) }, 10, TimeUnit.SECONDS)
    }

    fun send(peer: Int, message: ByteArray): Boolean {
        if (!ready) return false
        val packet = ByteBuffer.allocate(4 + message.size).putInt(peer).put(message).array()
        return socket?.send(packet.toByteString()) ?: false
    }

    fun stop() {
        onWorker {
            closed = true
            retry?.cancel(false)
            pongDeadline?.cancel(false)
            ready = false
            socket?.close(1000, null)
            socket = null
        }
        worker.shutdown()
    }

    private fun connect() {
        if (closed) return
        retry?.cancel(false)
        retry = null
        socket?.cancel()
        ready = false
        report(Status.CONNECTING)
        val url = if ("://" in host) "$host/ws" else "wss://$host/ws"
        val request = runCatching { Request.Builder().url(url).build() }.getOrNull()
            ?: return report(Status.WAITING)
        socket = http.newWebSocket(request, SocketListener())
    }

    private fun lost(ws: WebSocket) {
        if (closed || ws !== socket) return
        ws.cancel()
        socket = null
        ready = false
        pongDeadline?.cancel(false)
        pongDeadline = null
        report(Status.WAITING)
        val delay = minOf(60L, 1L shl minOf(failures++, 6))
        retry?.cancel(false)
        retry = worker.schedule({ connect() }, delay, TimeUnit.SECONDS)
    }

    private fun onText(ws: WebSocket, text: String) {
        if (closed || ws !== socket) return
        if (text == "pong") {
            pongDeadline?.cancel(false)
            pongDeadline = null
            return
        }
        val json = JSONObject(text)
        when (json.getString("t")) {
            "challenge" -> ws.send(authMessage(json.getString("nonce")).toString())
            "ready" -> {
                ready = true
                failures = 0
                report(Status.READY)
                json.optJSONArray("online")?.let { list ->
                    val ids = (0 until list.length()).map(list::getInt).toSet()
                    callbacks.execute { listener.onOnlineClients(ids) }
                }
            }
            "online", "offline" -> {
                val id = json.getInt("id")
                val online = json.getString("t") == "online"
                callbacks.execute { listener.onPresence(id, online) }
            }
            "error" -> if (json.getString("code") == "tech-key") {
                socket = null
                ws.cancel()
                report(Status.BAD_TECH_KEY)
            }
        }
    }

    private fun authMessage(nonce: String): JSONObject {
        val signature = identity.sign("servis-na-dalku/relay/$role/$nonce".toByteArray())
        return JSONObject()
            .put("t", "auth").put("role", role)
            .put("pub", identity.publicKey.b64()).put("sig", signature.b64())
            .apply { techKey?.let { put("techProof", Crypto.hmac(it.toByteArray(), nonce.toByteArray()).b64()) } }
    }

    private fun report(status: Status) = callbacks.execute { listener.onStatus(status) }

    private fun onWorker(task: () -> Unit) {
        if (!worker.isShutdown) runCatching { worker.execute(task) }
    }

    private inner class SocketListener : WebSocketListener() {
        override fun onMessage(webSocket: WebSocket, text: String) = onWorker { onText(webSocket, text) }

        override fun onMessage(webSocket: WebSocket, bytes: ByteString) {
            if (webSocket !== socket || bytes.size < 5) return
            val from = bytes.asByteBuffer().int
            val message = bytes.substring(4).toByteArray()
            callbacks.execute { listener.onPeerMessage(from, message) }
        }

        override fun onClosing(webSocket: WebSocket, code: Int, reason: String) = onWorker { lost(webSocket) }
        override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) = onWorker { lost(webSocket) }
    }

    companion object {
        private val http: OkHttpClient by lazy {
            OkHttpClient.Builder().connectTimeout(10, TimeUnit.SECONDS).build()
        }

        /** Z toho, co člověk zkopíruje z prohlížeče, nechá jen adresu serveru. */
        fun cleanHost(input: String) = input.trim().removePrefix("https://").removeSuffix("/").removeSuffix("/ws")

        /** Je na adrese náš server? Na obyčejný dotaz odpovídá 426 (chce WebSocket). Volat mimo hlavní vlákno. */
        fun probe(host: String): Boolean = runCatching {
            val url = if ("://" in host) host.replaceFirst("ws", "http") else "https://$host"
            http.newCall(Request.Builder().url("$url/ws").build()).execute().use { it.code == 426 }
        }.getOrDefault(false)
    }
}
