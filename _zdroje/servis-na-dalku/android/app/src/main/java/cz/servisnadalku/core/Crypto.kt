package cz.servisnadalku.core

import java.nio.ByteBuffer
import java.security.KeyFactory
import java.security.KeyPair
import java.security.KeyPairGenerator
import java.security.MessageDigest
import java.security.PublicKey
import java.security.SecureRandom
import java.security.Signature
import java.security.spec.ECGenParameterSpec
import java.security.spec.X509EncodedKeySpec
import javax.crypto.Cipher
import javax.crypto.KeyAgreement
import javax.crypto.Mac
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

/** Trvalá identita telefonu: podpisový klíč P-256, v aplikaci uložený v Android Keystore. */
interface Identity {
    val publicKey: ByteArray
    fun sign(data: ByteArray): ByteArray
}

object Crypto {
    private val random = SecureRandom()

    fun randomBytes(size: Int) = ByteArray(size).also(random::nextBytes)

    /** Každá část je uvozená délkou, takže dva různé vstupy nedají stejný otisk. */
    fun hash(label: String, vararg parts: ByteArray): ByteArray =
        MessageDigest.getInstance("SHA-256").run {
            for (part in listOf(label.toByteArray(), *parts)) {
                update(ByteBuffer.allocate(4).putInt(part.size).array())
                update(part)
            }
            digest()
        }

    /** Devítimístné ID telefonu; stejný výpočet je na serveru (worker.js). */
    fun deviceId(publicKey: ByteArray): Int {
        val digest = MessageDigest.getInstance("SHA-256").digest(publicKey)
        return (ByteBuffer.wrap(digest).long.toULong() % 900_000_000UL).toInt() + 100_000_000
    }

    /** Šest číslic, které si technik s klientem porovnají při párování. */
    fun shortCode(transcript: ByteArray): String =
        (ByteBuffer.wrap(transcript).long.toULong() % 1_000_000UL).toString().padStart(6, '0')

    fun verify(publicKey: ByteArray, data: ByteArray, signature: ByteArray): Boolean = runCatching {
        Signature.getInstance("SHA256withECDSA").run {
            initVerify(decode(publicKey))
            update(data)
            verify(signature)
        }
    }.getOrDefault(false)

    fun hmac(key: ByteArray, data: ByteArray): ByteArray =
        Mac.getInstance("HmacSHA256").run {
            init(SecretKeySpec(key, "HmacSHA256"))
            doFinal(data)
        }

    fun newKeyPair(): KeyPair = KeyPairGenerator.getInstance("EC").run {
        initialize(ECGenParameterSpec("secp256r1"), random)
        generateKeyPair()
    }

    /** Jednorázové ECDH a HKDF: jeden klíč pro směr klient → technik, druhý pro opačný. */
    fun channel(mine: KeyPair, theirs: ByteArray, transcript: ByteArray, isTech: Boolean): SecureChannel {
        val secret = KeyAgreement.getInstance("ECDH").run {
            init(mine.private)
            doPhase(decode(theirs), true)
            generateSecret()
        }
        val prk = hmac(transcript, secret)
        val fromClient = hmac(prk, "client".toByteArray() + 1)
        val fromTech = hmac(prk, "tech".toByteArray() + 1)
        return if (isTech) SecureChannel(fromTech, fromClient) else SecureChannel(fromClient, fromTech)
    }

    private fun decode(publicKey: ByteArray): PublicKey =
        KeyFactory.getInstance("EC").generatePublic(X509EncodedKeySpec(publicKey))
}

/**
 * AES-256-GCM s čítačem místo náhodné nonce. Příjemce bere jen rostoucí čítače, takže zprávu
 * nejde přehrát znovu; ztráta zpráv při přepnutí sítě nevadí.
 */
class SecureChannel(sendKey: ByteArray, receiveKey: ByteArray) {
    private val sendKey = SecretKeySpec(sendKey, "AES")
    private val receiveKey = SecretKeySpec(receiveKey, "AES")
    private var sent = 0L
    private var received = 0L

    /** Zašifruje a rovnou odešle pod jedním zámkem, aby zprávy odešly v pořadí čítače. */
    @Synchronized
    fun seal(plain: ByteArray, send: (ByteArray) -> Unit) {
        val counter = ++sent
        val cipher = Cipher.getInstance(ALGORITHM)
        cipher.init(Cipher.ENCRYPT_MODE, sendKey, GCMParameterSpec(128, nonce(counter)))
        val out = ByteBuffer.allocate(8 + cipher.getOutputSize(plain.size)).putLong(counter)
        out.put(cipher.doFinal(plain))
        send(out.array())
    }

    fun open(sealed: ByteArray): ByteArray? {
        if (sealed.size < 8 + 16) return null
        val counter = ByteBuffer.wrap(sealed).long
        if (counter <= received) return null
        return runCatching {
            val cipher = Cipher.getInstance(ALGORITHM)
            cipher.init(Cipher.DECRYPT_MODE, receiveKey, GCMParameterSpec(128, nonce(counter)))
            cipher.doFinal(sealed, 8, sealed.size - 8)
        }.getOrNull()?.also { received = counter }
    }

    private fun nonce(counter: Long) = ByteBuffer.allocate(12).putInt(0).putLong(counter).array()

    private companion object {
        const val ALGORITHM = "AES/GCM/NoPadding"
    }
}
