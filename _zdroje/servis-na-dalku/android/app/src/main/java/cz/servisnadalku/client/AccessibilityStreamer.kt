package cz.servisnadalku.client

import android.graphics.Bitmap
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.SystemClock
import androidx.annotation.RequiresApi
import java.io.ByteArrayOutputStream
import java.util.concurrent.Executor
import kotlin.math.min

/**
 * Snímá obrazovku přes [TouchService.capture] (accessibility API 30+). Nepotřebuje MediaProjection
 * ani systémový dialog, takže funguje i po restartu bez jediného doteku klienta. Banku a jiný
 * chráněný obsah systém nezachytí vůbec; takový snímek se neposílá a technik dostane poznámku.
 *
 * Posílá jen při změně obrazu a jen tak rychle, jak dovolí potvrzování a limit snímkování.
 */
@RequiresApi(Build.VERSION_CODES.R)
class AccessibilityStreamer(
    private val touch: TouchService,
    private val continuous: Boolean,
    private val send: (seq: Int, jpeg: ByteArray) -> Unit,
    private val onSecure: (hidden: Boolean) -> Unit,
) : Streamer {
    private val thread = HandlerThread("screen-a11y").apply { start() }
    private val handler = Handler(thread.looper)
    private val executor = Executor { handler.post(it) }

    private var stopped = false
    private var capturing = false
    private var seq = 0
    private var lastFingerprint = 0L
    private var secureHidden = false
    private var lastCapture = 0L
    private val sentAt = LinkedHashMap<Int, Long>()
    private var roundTrip = 200f

    override fun start() {
        handler.post { loop() }
    }

    override fun onAck(seq: Int) {
        handler.post {
            sentAt[seq]?.let { roundTrip = roundTrip * 0.8f + (SystemClock.elapsedRealtime() - it) * 0.2f }
            sentAt.keys.removeAll { it <= seq }
            loop()
        }
    }

    override fun snapshot(done: (ByteArray?) -> Unit) {
        handler.post {
            capture { bitmap, secure ->
                onSecureChanged(secure)
                done(bitmap?.let { jpeg(it, 72) })
            }
        }
    }

    override fun stop() {
        handler.post {
            stopped = true
            handler.removeCallbacksAndMessages(null)
            thread.quitSafely()
        }
    }

    // vše níže běží na vlákně handleru

    private fun loop() {
        if (stopped || !continuous || capturing) return
        val now = SystemClock.elapsedRealtime()
        // Potvrzení se při přepnutí sítě ztratí; po chvíli zkusit dál.
        sentAt.values.removeAll { now - it > ACK_TIMEOUT }
        if (sentAt.size >= MAX_IN_FLIGHT) return retry(ACK_TIMEOUT)
        val wait = lastCapture + minInterval() - now
        if (wait > 0) return retry(wait)
        lastCapture = now
        capture { bitmap, secure ->
            onSecureChanged(secure)
            if (bitmap != null) {
                val mark = fingerprint(bitmap)
                if (mark != lastFingerprint) {
                    lastFingerprint = mark
                    sendBitmap(bitmap, quality())
                }
            }
            if (!stopped) retry(POLL_INTERVAL)
        }
    }

    private fun retry(delay: Long) {
        handler.removeCallbacks(loopAgain)
        handler.postDelayed(loopAgain, delay.coerceAtLeast(1))
    }

    private val loopAgain = Runnable { loop() }

    private fun capture(done: (Bitmap?, secure: Boolean) -> Unit) {
        capturing = true
        touch.capture(executor) { bitmap, error ->
            capturing = false
            done(bitmap, error == ERROR_SECURE_WINDOW)
        }
    }

    private fun onSecureChanged(secure: Boolean) {
        if (secure != secureHidden) {
            secureHidden = secure
            onSecure(secure)
        }
    }

    private fun sendBitmap(bitmap: Bitmap, quality: Int) {
        val jpeg = jpeg(bitmap, quality)
        sentAt[++seq] = SystemClock.elapsedRealtime()
        send(seq, jpeg)
    }

    private fun jpeg(bitmap: Bitmap, quality: Int): ByteArray {
        val scaled = downscale(bitmap)
        val out = ByteArrayOutputStream(120_000)
        scaled.compress(Bitmap.CompressFormat.JPEG, quality, out)
        if (scaled !== bitmap) scaled.recycle()
        return out.toByteArray()
    }

    private fun downscale(bitmap: Bitmap): Bitmap {
        val scale = min(1f, SHORT_SIDE / min(bitmap.width, bitmap.height).toFloat())
        if (scale >= 1f) return bitmap
        return Bitmap.createScaledBitmap(bitmap, (bitmap.width * scale).toInt(), (bitmap.height * scale).toInt(), true)
    }

    /** Levný otisk pár desítek bodů; při statické obrazovce se nic neposílá. */
    private fun fingerprint(bitmap: Bitmap): Long {
        var hash = 1125899906842597L
        val stepX = (bitmap.width / 12).coerceAtLeast(1)
        val stepY = (bitmap.height / 24).coerceAtLeast(1)
        var y = 0
        while (y < bitmap.height) {
            var x = 0
            while (x < bitmap.width) {
                hash = 31 * hash + bitmap.getPixel(x, y)
                x += stepX
            }
            y += stepY
        }
        return hash
    }

    private fun quality() = when {
        roundTrip < 250 -> 72
        roundTrip < 600 -> 58
        roundTrip < 1200 -> 44
        else -> 32
    }

    /** API 30 snese jeden snímek za sekundu, od API 31 víc. */
    private fun minInterval() = if (Build.VERSION.SDK_INT >= 31) 350L else 1100L

    private companion object {
        const val SHORT_SIDE = 720f
        const val MAX_IN_FLIGHT = 3
        const val ACK_TIMEOUT = 3000L
        const val POLL_INTERVAL = 120L

        /** AccessibilityService.ERROR_TAKE_SCREENSHOT_SECURE_WINDOW (API 34). */
        const val ERROR_SECURE_WINDOW = 5
    }
}
