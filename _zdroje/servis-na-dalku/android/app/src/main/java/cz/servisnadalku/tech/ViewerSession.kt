package cz.servisnadalku.tech

import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import androidx.lifecycle.MutableLiveData
import cz.servisnadalku.App
import cz.servisnadalku.core.Inner
import cz.servisnadalku.core.Msg
import cz.servisnadalku.core.Peer
import cz.servisnadalku.core.Reason
import cz.servisnadalku.core.SecureChannel
import cz.servisnadalku.core.SessionRequest
import org.json.JSONArray
import org.json.JSONObject

enum class ViewState {
    /** Telefon není připojený; jakmile se ohlásí, žádost odejde sama. */
    OFFLINE,
    ASKING, LIVE,
    /** Relace běžela a telefon zmizel (restart, výpadek sítě). Čeká na návrat. */
    INTERRUPTED,
    DECLINED, ENDED, NO_ANSWER, BUSY, NOT_PAIRED;

    val finished get() = ordinal >= DECLINED.ordinal
}

/** Jedno sezení technika s telefonem včetně obnovení po restartu. */
class ViewerSession(val peer: Peer) {
    val state = MutableLiveData(ViewState.OFFLINE)
    val touchAllowed = MutableLiveData(true)
    /** Telefon ukázal chráněnou obrazovku (banka), obraz systém skrývá. */
    val secureHidden = MutableLiveData(false)
    var onFrame: ((seq: Int, frame: ByteArray) -> Unit)? = null

    private val main = Handler(Looper.getMainLooper())
    private var request: SessionRequest? = null
    private var channel: SecureChannel? = null
    private var lastHeard = 0L

    private val noAnswer = Runnable { finish(ViewState.NO_ANSWER) }

    private val heartbeat = object : Runnable {
        override fun run() {
            if (channel == null) return
            if (state.value == ViewState.LIVE && SystemClock.elapsedRealtime() - lastHeard > SILENCE) {
                state.value = ViewState.INTERRUPTED
            }
            TechLink.ping()
            command(JSONObject().put("k", "ping"))
            main.postDelayed(this, HEARTBEAT)
        }
    }

    /** Požádá klienta o připojení; bez jeho potvrzení se nic nespustí. */
    fun ask() {
        reset()
        if (!TechLink.isOnline(peer.id)) {
            state.value = ViewState.OFFLINE
            return
        }
        val fresh = SessionRequest(App.identity, peer.publicKey)
        request = fresh
        state.value = ViewState.ASKING
        TechLink.send(peer.id, fresh.message())
        main.postDelayed(noAnswer, ANSWER_TIMEOUT)
    }

    fun onPresence(online: Boolean) {
        when (state.value) {
            ViewState.OFFLINE -> if (online) ask()
            ViewState.ASKING -> if (!online) {
                reset()
                state.value = ViewState.OFFLINE
            }
            ViewState.LIVE -> if (!online) state.value = ViewState.INTERRUPTED
            // Po výpadku sítě relace pokračuje, po restartu telefon odpoví NO_SESSION.
            ViewState.INTERRUPTED -> if (online) command(JSONObject().put("k", "ping"))
            else -> Unit
        }
    }

    fun onReject(reason: String) {
        if (state.value?.finished == true) return
        when (reason) {
            Reason.NO_SESSION -> if (channel != null) ask()
            Reason.ENDED -> finish(ViewState.ENDED)
            Reason.BUSY -> finish(ViewState.BUSY)
            Reason.NOT_PAIRED -> finish(ViewState.NOT_PAIRED)
            else -> finish(ViewState.DECLINED)
        }
    }

    fun onMessage(message: ByteArray) {
        when (message[0].toInt()) {
            Msg.ACCEPT -> {
                channel = request?.onAccept(message) ?: return
                request = null
                main.removeCallbacks(noAnswer)
                App.store.touchPeer(peer.id)
                heard()
                main.postDelayed(heartbeat, HEARTBEAT)
            }
            Msg.DATA -> {
                val plain = channel?.open(Msg.body(message)) ?: return
                heard()
                when (plain[0].toInt()) {
                    Inner.FRAME -> onFrame?.invoke(Inner.seq(plain), plain)
                    Inner.JSON -> onInfo(Msg.json(plain))
                }
            }
        }
    }

    private fun onInfo(info: JSONObject) {
        when (info.getString("k")) {
            "state" -> info.getBoolean("touch").let { if (touchAllowed.value != it) touchAllowed.value = it }
            "secure" -> secureHidden.value = info.optBoolean("on")
            "end" -> finish(ViewState.ENDED)
        }
    }

    private fun heard() {
        lastHeard = SystemClock.elapsedRealtime()
        if (state.value != ViewState.LIVE) state.value = ViewState.LIVE
    }

    fun acknowledge(seq: Int) = seal(Inner.ack(seq))
    fun gesture(strokes: JSONArray) = command(JSONObject().put("k", "gesture").put("s", strokes))
    fun key(name: String) = command(JSONObject().put("k", "key").put("v", name))
    fun text(value: String) = command(JSONObject().put("k", "text").put("v", value))

    private fun command(json: JSONObject) = seal(Inner.json(json))

    private fun seal(plain: ByteArray) {
        channel?.seal(plain) { TechLink.send(peer.id, Msg.pack(Msg.DATA, it)) }
    }

    private fun finish(result: ViewState) {
        reset()
        state.value = result
    }

    private fun reset() {
        main.removeCallbacksAndMessages(null)
        request = null
        channel = null
        if (secureHidden.value == true) secureHidden.value = false
    }

    fun close() {
        if (request != null) TechLink.send(peer.id, Msg.pack(Msg.CANCEL))
        command(JSONObject().put("k", "end"))
        reset()
    }

    private companion object {
        const val HEARTBEAT = 5_000L
        const val SILENCE = 25_000L
        const val ANSWER_TIMEOUT = 95_000L
    }
}
