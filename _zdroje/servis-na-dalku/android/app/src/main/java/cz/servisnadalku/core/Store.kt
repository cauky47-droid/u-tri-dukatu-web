package cz.servisnadalku.core

import android.content.Context
import android.content.SharedPreferences
import androidx.core.content.edit
import cz.servisnadalku.BuildConfig
import org.json.JSONArray
import org.json.JSONObject

/** Spárovaný protějšek: u klienta technik, u technika telefon klienta. */
data class Peer(
    val id: Int,
    val name: String,
    val publicKey: ByteArray,
    val pairedAt: Long,
    val lastSeen: Long = 0,
    /** U klienta: za technikem je Claude. */
    val viaClaude: Boolean = false,
    /** Klient povolil připojovat se kdykoli bez dalšího ptaní (i po restartu). */
    val standing: Boolean = false,
) {
    override fun equals(other: Any?) = other is Peer && other.id == id && other.name == name && other.lastSeen == lastSeen
    override fun hashCode() = id
}

data class Visit(val name: String, val from: Long, val to: Long, val sensitive: String = "")

class Store(context: Context) {
    private val prefs: SharedPreferences = context.getSharedPreferences("servis", Context.MODE_PRIVATE)

    /** "client", "tech", nebo null před nastavením. */
    var role by text("role")
    var techKey by text("techKey")
    var myName by text("name")
    private var savedHost by text("host")

    var host: String?
        get() = savedHost ?: BuildConfig.RELAY_HOST.ifEmpty { null }
        set(value) { savedHost = value }

    /** Klient má vzdálenou pomoc zapnutou; podle toho se služba spustí i po restartu. */
    var enabled: Boolean
        get() = prefs.getBoolean("enabled", false)
        set(value) = prefs.edit { putBoolean("enabled", value) }

    var peers: List<Peer>
        get() = list("peers") {
            Peer(it.getInt("id"), it.getString("name"), it.getString("pub").unb64(), it.getLong("at"), it.optLong("seen"), it.optBoolean("claude"), it.optBoolean("standing"))
        }
        private set(value) = save("peers", value) {
            JSONObject().put("id", it.id).put("name", it.name).put("pub", it.publicKey.b64())
                .put("at", it.pairedAt).put("seen", it.lastSeen).put("claude", it.viaClaude).put("standing", it.standing)
        }

    var visits: List<Visit>
        get() = list("visits") { Visit(it.getString("name"), it.getLong("from"), it.getLong("to"), it.optString("sensitive")) }
        private set(value) = save("visits", value) {
            JSONObject().put("name", it.name).put("from", it.from).put("to", it.to).put("sensitive", it.sensitive)
        }

    fun peer(id: Int) = peers.find { it.id == id }
    fun savePeer(peer: Peer) { peers = peers.filter { it.id != peer.id } + peer }
    fun removePeer(id: Int) { peers = peers.filter { it.id != id } }
    fun touchPeer(id: Int) { peers = peers.map { if (it.id == id) it.copy(lastSeen = System.currentTimeMillis()) else it } }
    fun addVisit(visit: Visit) { visits = (listOf(visit) + visits).take(10) }

    private fun text(key: String) = object : kotlin.properties.ReadWriteProperty<Any?, String?> {
        override fun getValue(thisRef: Any?, property: kotlin.reflect.KProperty<*>) = prefs.getString(key, null)
        override fun setValue(thisRef: Any?, property: kotlin.reflect.KProperty<*>, value: String?) =
            prefs.edit { putString(key, value) }
    }

    private fun <T> list(key: String, read: (JSONObject) -> T): List<T> {
        val array = JSONArray(prefs.getString(key, null) ?: return emptyList())
        return (0 until array.length()).map { read(array.getJSONObject(it)) }
    }

    private fun <T> save(key: String, items: List<T>, write: (T) -> JSONObject) =
        prefs.edit { putString(key, JSONArray(items.map(write)).toString()) }
}
