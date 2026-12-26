package cz.servisnadalku.tech

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.os.Handler
import android.os.Looper
import android.util.Log
import androidx.core.content.ContextCompat
import androidx.core.content.getSystemService
import androidx.lifecycle.MutableLiveData
import cz.servisnadalku.App
import cz.servisnadalku.core.Msg
import cz.servisnadalku.core.PairingTech
import cz.servisnadalku.core.Peer
import cz.servisnadalku.core.Reason
import cz.servisnadalku.core.RelayClient

sealed interface PairState {
    data object Waiting : PairState
    data class Compare(val code: String) : PairState
    data class Done(val peer: Peer) : PairState
    data object Declined : PairState
    data object Busy : PairState
    data object Offline : PairState
}

/** Spojení technika se serverem. Žije, dokud je otevřená některá jeho obrazovka. */
object TechLink : RelayClient.Listener {
    val status = MutableLiveData(RelayClient.Status.OFF)
    val online = MutableLiveData<Set<Int>>(emptySet())
    val pairing = MutableLiveData<PairState?>()
    var viewer: ViewerSession? = null

    private val main = Handler(Looper.getMainLooper())
    private var relay: RelayClient? = null
    private var holders = 0
    private var pair: Triple<Int, String, PairingTech>? = null
    private lateinit var network: ConnectivityManager

    private val disconnect = Runnable {
        relay?.stop()
        relay = null
        network.unregisterNetworkCallback(networkCallback)
        status.value = RelayClient.Status.OFF
        online.value = emptySet()
    }

    private val networkCallback = object : ConnectivityManager.NetworkCallback() {
        override fun onAvailable(network: Network) { relay?.networkChanged() }
    }

    fun hold(context: Context) {
        holders++
        main.removeCallbacks(disconnect)
        if (relay != null) return relay!!.ping()
        val app = context.applicationContext
        network = app.getSystemService()!!
        relay = RelayClient(
            App.store.host.orEmpty(), "tech", App.identity, App.store.techKey, ContextCompat.getMainExecutor(app), this,
        ).also { it.start() }
        network.registerDefaultNetworkCallback(networkCallback)
    }

    fun release() {
        // Krátké odskočení do jiné aplikace relaci nepřeruší.
        if (--holders == 0) main.postDelayed(disconnect, 60_000)
    }

    /** Znovu se přihlásí, třeba po opravě klíče technika. */
    fun restart(context: Context) {
        if (relay != null) disconnect.run()
        holders--
        hold(context)
    }

    fun isOnline(id: Int) = id in online.value.orEmpty()
    fun ping() = relay?.ping()
    fun send(id: Int, message: ByteArray) { relay?.send(id, message) }

    fun startPairing(id: Int, label: String) {
        val attempt = PairingTech(App.identity, App.store.myName.orEmpty())
        pair = Triple(id, label, attempt)
        pairing.value = PairState.Waiting
        if (relay?.send(id, attempt.commit()) != true) finishPairing(PairState.Offline)
    }

    fun cancelPairing() {
        pair?.let { send(it.first, Msg.pack(Msg.CANCEL)) }
        pair = null
        pairing.value = null
    }

    private fun finishPairing(state: PairState) {
        pair = null
        pairing.value = state
    }

    override fun onStatus(status: RelayClient.Status) {
        this.status.value = status
        if (status != RelayClient.Status.READY) online.value = emptySet()
    }

    override fun onOnlineClients(ids: Set<Int>) {
        online.value = ids
        viewer?.let { it.onPresence(it.peer.id in ids) }
    }

    override fun onPresence(id: Int, online: Boolean) {
        this.online.value = this.online.value.orEmpty().let { if (online) it + id else it - id }
        if (!online && pair?.first == id) finishPairing(PairState.Offline)
        viewer?.takeIf { it.peer.id == id }?.onPresence(online)
    }

    override fun onPeerMessage(from: Int, message: ByteArray) {
        try {
            when (message[0].toInt()) {
                Msg.PAIR_REPLY -> pair?.takeIf { it.first == from }?.let { (_, _, attempt) ->
                    val (code, reveal) = attempt.onReply(message, from)
                    send(from, reveal)
                    pairing.value = PairState.Compare(code)
                }
                Msg.PAIR_RESULT -> pair?.takeIf { it.first == from }?.let { (_, label, attempt) ->
                    val key = attempt.onResult(message) ?: return
                    val now = System.currentTimeMillis()
                    val peer = Peer(from, label, key, now, now)
                    App.store.savePeer(peer)
                    finishPairing(PairState.Done(peer))
                }
                Msg.REJECT -> {
                    val reason = Msg.json(message).getString("reason")
                    if (pair?.first == from) finishPairing(if (reason == Reason.BUSY) PairState.Busy else PairState.Declined)
                    else viewer?.takeIf { it.peer.id == from }?.onReject(reason)
                }
                else -> viewer?.takeIf { it.peer.id == from }?.onMessage(message)
            }
        } catch (e: Exception) {
            Log.w("TechLink", "Neplatná zpráva od $from", e)
        }
    }
}
