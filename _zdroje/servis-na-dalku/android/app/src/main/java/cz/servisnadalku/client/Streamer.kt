package cz.servisnadalku.client

/** Zdroj obrazu pro technika. Dvě podoby: accessibility snímky (bez dialogu) a MediaProjection. */
interface Streamer {
    fun start()

    /** Technik potvrdil snímek s tímto pořadovým číslem. */
    fun onAck(seq: Int)

    /** Jeden aktuální snímek jako JPEG, nebo null, když obrazovku nelze zachytit. */
    fun snapshot(done: (ByteArray?) -> Unit)

    fun stop()
}
