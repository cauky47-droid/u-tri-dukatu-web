package cz.servisnadalku.core

import okio.ByteString.Companion.decodeBase64
import okio.ByteString.Companion.toByteString
import org.json.JSONObject
import java.nio.ByteBuffer
import java.security.KeyPair

/** Zprávy mezi telefony: první bajt je typ, zbytek tělo. */
object Msg {
    const val PAIR_COMMIT = 1
    const val PAIR_REPLY = 2
    const val PAIR_REVEAL = 3
    const val PAIR_RESULT = 4
    const val REQUEST = 5
    const val ACCEPT = 6
    const val REJECT = 7
    const val CANCEL = 8
    const val DATA = 16

    fun pack(type: Int, body: ByteArray = ByteArray(0)) = byteArrayOf(type.toByte()) + body
    fun pack(type: Int, body: JSONObject) = pack(type, body.toString().toByteArray())
    fun body(message: ByteArray): ByteArray = message.copyOfRange(1, message.size)
    fun json(message: ByteArray): JSONObject = JSONObject(String(message, 1, message.size - 1))
}

/** Důvody odmítnutí v Msg.REJECT. */
object Reason {
    const val DECLINED = "declined"
    const val ENDED = "ended"
    const val BUSY = "busy"
    const val NOT_PAIRED = "not-paired"
    const val NO_SESSION = "no-session"
}

/** Obsah šifrovaného kanálu. */
object Inner {
    const val FRAME = 1
    const val JSON = 2
    const val ACK = 3

    fun frame(seq: Int, jpeg: ByteArray): ByteArray =
        ByteBuffer.allocate(5 + jpeg.size).put(FRAME.toByte()).putInt(seq).put(jpeg).array()

    fun ack(seq: Int): ByteArray = ByteBuffer.allocate(5).put(ACK.toByte()).putInt(seq).array()
    fun json(body: JSONObject) = Msg.pack(JSON, body)
    fun seq(message: ByteArray) = ByteBuffer.wrap(message, 1, 4).int
}

fun ByteArray.b64(): String = toByteString().base64()
fun String.unb64(): ByteArray = requireNotNull(decodeBase64()) { "base64" }.toByteArray()

/**
 * Párování. Technik pošle nejdřív jen otisk (commit), klíč a nonce odhalí až po odpovědi klienta.
 * Kdo sedí uprostřed, má tak na trefení šestimístného kódu jediný pokus z milionu.
 */
class PairingTech(private val identity: Identity, private val name: String, private val via: String = "") {
    private val nonce = Crypto.randomBytes(32)
    private var transcript: ByteArray? = null
    private var clientKey: ByteArray? = null

    fun commit() = Msg.pack(Msg.PAIR_COMMIT, commitment(identity.publicKey, nonce, name, via))

    /** Vrací kód k porovnání a zprávu pro klienta. */
    fun onReply(message: ByteArray, clientId: Int): Pair<String, ByteArray> {
        check(transcript == null)
        val json = Msg.json(message)
        val key = json.getString("pub").unb64()
        require(Crypto.deviceId(key) == clientId)
        val t = pairTranscript(identity.publicKey, key, nonce, json.getString("nonce").unb64(), name, via)
        clientKey = key
        transcript = t
        val reveal = JSONObject()
            .put("pub", identity.publicKey.b64()).put("nonce", nonce.b64()).put("name", name).put("via", via)
        return Crypto.shortCode(t) to Msg.pack(Msg.PAIR_REVEAL, reveal)
    }

    /** Veřejný klíč klienta, pokud párování opravdu potvrdil; jinak null. */
    fun onResult(message: ByteArray): ByteArray? {
        val key = clientKey ?: return null
        val signature = Msg.json(message).optString("sig").ifEmpty { return null }.unb64()
        return key.takeIf { Crypto.verify(it, Crypto.hash("pair-ok", transcript!!), signature) }
    }
}

class PairingClient(private val identity: Identity, private val commitment: ByteArray, private val model: String) {
    private val nonce = Crypto.randomBytes(32)
    private var transcript: ByteArray? = null
    lateinit var techKey: ByteArray private set
    lateinit var techName: String private set
    /** Telefon nebude ovládat člověk, ale Claude podle jeho pokynů. */
    var viaClaude = false
        private set
    val code get() = transcript?.let(Crypto::shortCode)

    fun reply() = Msg.pack(
        Msg.PAIR_REPLY,
        JSONObject().put("pub", identity.publicKey.b64()).put("nonce", nonce.b64()).put("model", model),
    )

    fun onReveal(message: ByteArray, techId: Int) {
        check(transcript == null)
        val json = Msg.json(message)
        val key = json.getString("pub").unb64()
        val theirNonce = json.getString("nonce").unb64()
        val name = json.getString("name")
        val via = json.optString("via")
        require(Crypto.deviceId(key) == techId)
        require(commitment(key, theirNonce, name, via).contentEquals(commitment))
        techKey = key
        techName = name.take(60)
        viaClaude = via == VIA_CLAUDE
        transcript = pairTranscript(key, identity.publicKey, theirNonce, nonce, name, via)
    }

    fun accept() = Msg.pack(
        Msg.PAIR_RESULT,
        JSONObject().put("sig", identity.sign(Crypto.hash("pair-ok", transcript!!)).b64()),
    )
}

/** Hodnota „via“ při párování s konektorem (agent.js na serveru). */
const val VIA_CLAUDE = "claude"

private fun commitment(techKey: ByteArray, nonce: ByteArray, name: String, via: String) =
    Crypto.hash("pair-commit", techKey, nonce, name.toByteArray(), via.toByteArray())

private fun pairTranscript(
    tech: ByteArray, client: ByteArray, nonceT: ByteArray, nonceC: ByteArray, name: String, via: String,
) = Crypto.hash("pair", tech, client, nonceT, nonceC, name.toByteArray(), via.toByteArray())

/** Žádost technika o jedno připojení. Každé má vlastní jednorázové klíče podepsané identitou. */
class SessionRequest(private val identity: Identity, private val clientKey: ByteArray) {
    private val ephemeral: KeyPair = Crypto.newKeyPair()

    fun message(): ByteArray {
        val eph = ephemeral.public.encoded
        val signature = identity.sign(Crypto.hash("request", clientKey, eph))
        return Msg.pack(Msg.REQUEST, JSONObject().put("eph", eph.b64()).put("sig", signature.b64()))
    }

    /** Kanál, pokud odpověď podepsal spárovaný telefon a patří k této žádosti. */
    fun onAccept(message: ByteArray): SecureChannel? {
        val json = Msg.json(message)
        val theirs = json.getString("eph").unb64()
        val transcript = Crypto.hash("accept", identity.publicKey, clientKey, ephemeral.public.encoded, theirs)
        if (!Crypto.verify(clientKey, transcript, json.getString("sig").unb64())) return null
        return Crypto.channel(ephemeral, theirs, transcript, isTech = true)
    }
}

object SessionAnswer {
    /** Jednorázový klíč technika, pokud žádost opravdu podepsal. */
    fun verify(message: ByteArray, techKey: ByteArray, myKey: ByteArray): ByteArray? = runCatching {
        val json = Msg.json(message)
        val eph = json.getString("eph").unb64()
        eph.takeIf { Crypto.verify(techKey, Crypto.hash("request", myKey, eph), json.getString("sig").unb64()) }
    }.getOrNull()

    fun accept(identity: Identity, techKey: ByteArray, techEphemeral: ByteArray): Pair<ByteArray, SecureChannel> {
        val mine = Crypto.newKeyPair()
        val transcript = Crypto.hash("accept", techKey, identity.publicKey, techEphemeral, mine.public.encoded)
        val message = Msg.pack(
            Msg.ACCEPT,
            JSONObject().put("eph", mine.public.encoded.b64()).put("sig", identity.sign(transcript).b64()),
        )
        return message to Crypto.channel(mine, techEphemeral, transcript, isTech = false)
    }
}
