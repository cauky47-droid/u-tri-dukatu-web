package cz.servisnadalku

import cz.servisnadalku.core.*
import org.junit.Assert.*
import org.junit.Assume.assumeTrue
import org.junit.Test
import java.security.Signature
import java.util.concurrent.LinkedBlockingQueue
import java.util.concurrent.TimeUnit

class TestIdentity : Identity {
    private val pair = Crypto.newKeyPair()
    override val publicKey: ByteArray = pair.public.encoded
    val id = Crypto.deviceId(publicKey)
    override fun sign(data: ByteArray): ByteArray =
        Signature.getInstance("SHA256withECDSA").run { initSign(pair.private); update(data); sign() }
}

class ProtocolTest {
    private val tech = TestIdentity()
    private val client = TestIdentity()

    private fun SecureChannel.seal(text: String): ByteArray {
        lateinit var out: ByteArray
        seal(text.toByteArray()) { out = it }
        return out
    }

    @Test fun `parovani da obema stejny kod a klient ho podepise`() {
        val t = PairingTech(tech, "Servis Novák")
        val c = PairingClient(client, Msg.body(t.commit()), "Pixel")
        val (code, reveal) = t.onReply(c.reply(), client.id)
        c.onReveal(reveal, tech.id)
        assertEquals(6, code.length)
        assertEquals(code, c.code)
        assertEquals("Servis Novák", c.techName)
        assertArrayEquals(client.publicKey, t.onResult(c.accept()))
    }

    @Test fun `podvrzeny klic nebo jmeno technika pri parovani neprojde`() {
        val real = PairingTech(tech, "Servis Novák")
        val evil = TestIdentity()
        val c = PairingClient(client, Msg.body(real.commit()), "Pixel")
        val (_, evilReveal) = PairingTech(evil, "Servis Novák").onReply(c.reply(), client.id)
        assertThrows(IllegalArgumentException::class.java) { c.onReveal(evilReveal, evil.id) }
        assertThrows(IllegalArgumentException::class.java) { c.onReveal(evilReveal, tech.id) }
    }

    @Test fun `prostrednik zpusobi rozdilne kody`() {
        val evil = TestIdentity()
        val t = PairingTech(tech, "Servis")
        val toEvil = PairingClient(evil, Msg.body(t.commit()), "Pixel")
        val fromEvil = PairingTech(evil, "Servis")
        val c = PairingClient(client, Msg.body(fromEvil.commit()), "Pixel")
        val (techCode, _) = t.onReply(toEvil.reply(), evil.id)
        val (_, reveal) = fromEvil.onReply(c.reply(), client.id)
        c.onReveal(reveal, evil.id)
        assertNotEquals(techCode, c.code)
    }

    @Test fun `relace sifruje obousmerne a odmitne prehrani i cizi podpis`() {
        val request = SessionRequest(tech, client.publicKey)
        val eph = SessionAnswer.verify(request.message(), tech.publicKey, client.publicKey)!!
        val (accept, clientSide) = SessionAnswer.accept(client, tech.publicKey, eph)
        val techSide = request.onAccept(accept)!!

        val sealed = clientSide.seal("obraz")
        assertEquals("obraz", String(techSide.open(sealed)!!))
        assertNull("přehrání", techSide.open(sealed))
        assertEquals("dotyk", String(clientSide.open(techSide.seal("dotyk"))!!))
        val damaged = clientSide.seal("x").also { it[it.size - 1] = (it.last() + 1).toByte() }
        assertNull("poškozená zpráva", techSide.open(damaged))
        assertEquals("další zpráva po poškozené projde", "y", String(techSide.open(clientSide.seal("y"))!!))

        val stranger = TestIdentity()
        assertNull(SessionAnswer.verify(SessionRequest(stranger, client.publicKey).message(), tech.publicKey, client.publicKey))
        val (forged, _) = SessionAnswer.accept(stranger, tech.publicKey, eph)
        assertNull(request.onAccept(forged))
    }

    /** Běží jen s -Drelay=ws://127.0.0.1:8787 a spuštěným `npm run dev` (TECH_KEY=test-key). */
    @Test fun `cele spojeni pres skutecny server`() {
        val relay = System.getProperty("relay").orEmpty()
        assumeTrue(relay.isNotEmpty())
        val t = Node(relay, "tech", tech, "test-key")
        val c = Node(relay, "client", client, null)
        t.awaitStatus(RelayClient.Status.READY)
        c.awaitStatus(RelayClient.Status.READY)

        val pairing = PairingTech(tech, "Servis")
        t.relay.send(client.id, pairing.commit())
        val answering = PairingClient(client, Msg.body(c.next(Msg.PAIR_COMMIT)), "Pixel")
        c.relay.send(tech.id, answering.reply())
        val (code, reveal) = pairing.onReply(t.next(Msg.PAIR_REPLY), client.id)
        t.relay.send(client.id, reveal)
        answering.onReveal(c.next(Msg.PAIR_REVEAL), tech.id)
        assertEquals(code, answering.code)

        val request = SessionRequest(tech, client.publicKey)
        t.relay.send(client.id, request.message())
        val eph = SessionAnswer.verify(c.next(Msg.REQUEST), tech.publicKey, client.publicKey)!!
        val (accept, clientSide) = SessionAnswer.accept(client, tech.publicKey, eph)
        c.relay.send(tech.id, accept)
        val techSide = request.onAccept(t.next(Msg.ACCEPT))!!

        val jpeg = Crypto.randomBytes(300_000)
        clientSide.seal(Inner.frame(7, jpeg)) { c.relay.send(tech.id, Msg.pack(Msg.DATA, it)) }
        val frame = techSide.open(Msg.body(t.next(Msg.DATA)))!!
        assertEquals(7, Inner.seq(frame))
        assertArrayEquals(jpeg, frame.copyOfRange(5, frame.size))

        // Restart telefonu: staré spojení zmizí, nové se stejnou identitou je zase dostupné.
        c.relay.stop()
        assertEquals(client.id to false, t.presence.poll(5, TimeUnit.SECONDS))
        val again = Node(relay, "client", client, null)
        assertEquals(client.id to true, t.presence.poll(5, TimeUnit.SECONDS))
        again.relay.stop()

        val wrong = Node(relay, "tech", TestIdentity(), "spatny")
        wrong.awaitStatus(RelayClient.Status.BAD_TECH_KEY)
        wrong.relay.stop()
        t.relay.stop()
    }

    private class Node(url: String, role: String, identity: Identity, techKey: String?) : RelayClient.Listener {
        val messages = LinkedBlockingQueue<ByteArray>()
        val statuses = LinkedBlockingQueue<RelayClient.Status>()
        val presence = LinkedBlockingQueue<Pair<Int, Boolean>>()
        val relay = RelayClient(url, role, identity, techKey, Runnable::run, this).also { it.start() }

        override fun onStatus(status: RelayClient.Status) { statuses.add(status) }
        override fun onPresence(id: Int, online: Boolean) { presence.add(id to online) }
        override fun onPeerMessage(from: Int, message: ByteArray) { messages.add(message) }

        fun awaitStatus(wanted: RelayClient.Status) {
            while (true) if (statuses.poll(8, TimeUnit.SECONDS).also { assertNotNull("čekám na $wanted", it) } == wanted) return
        }

        fun next(type: Int): ByteArray = messages.poll(8, TimeUnit.SECONDS)
            .also { assertNotNull(it); assertEquals(type, it!![0].toInt()) }!!
    }
}
