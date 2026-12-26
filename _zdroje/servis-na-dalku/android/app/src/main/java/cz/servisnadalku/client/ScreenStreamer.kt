package cz.servisnadalku.client

import android.content.Context
import android.graphics.Bitmap
import android.graphics.PixelFormat
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.Image
import android.media.ImageReader
import android.media.projection.MediaProjection
import android.os.Handler
import android.os.HandlerThread
import android.os.SystemClock
import android.util.DisplayMetrics
import android.view.Display
import androidx.core.content.getSystemService
import java.io.ByteArrayOutputStream
import kotlin.math.min

/**
 * Snímá obrazovku a posílá ji jako JPEG. Další snímek odejde, až technik potvrdí předchozí,
 * takže pomalá síť sníží počet snímků, ale nenaroste zpoždění. Statická obrazovka nic neposílá.
 */
class ScreenStreamer(
    context: Context,
    private val projection: MediaProjection,
    /** false: nic neposílat samo, jen odpovídat na [snapshot]. */
    private val continuous: Boolean,
    private val send: (seq: Int, jpeg: ByteArray) -> Unit,
    private val onStopped: () -> Unit,
) : Streamer {
    private val thread = HandlerThread("screen").apply { start() }
    private val handler = Handler(thread.looper)
    private val displays = context.getSystemService<DisplayManager>()!!
    private val screen: Display = displays.getDisplay(Display.DEFAULT_DISPLAY)

    // Vše níže se používá jen na vlákně handler.
    private var virtualDisplay: VirtualDisplay? = null
    private var reader: ImageReader? = null
    private var held: Image? = null
    private var bitmap: Bitmap? = null
    private var size = 0 to 0
    private var seq = 0
    private val sentAt = LinkedHashMap<Int, Long>()
    private var roundTrip = 200f
    private var lastSent = 0L
    private var stopped = false

    private val sendHeld = Runnable { trySend() }

    /** Když se obraz ustálí, dopošle ho v plné kvalitě, aby byl čitelný drobný text. */
    private val sharpen = Runnable { bitmap?.let { if (sentAt.isEmpty()) sendBitmap(it, 88) } }

    private val projectionCallback = object : MediaProjection.Callback() {
        override fun onStop() = onStopped()
    }

    private val displayListener = object : DisplayManager.DisplayListener {
        override fun onDisplayAdded(displayId: Int) = Unit
        override fun onDisplayRemoved(displayId: Int) = Unit
        override fun onDisplayChanged(displayId: Int) {
            if (displayId == Display.DEFAULT_DISPLAY && !stopped && realSize() != size) resize()
        }
    }

    override fun start() {
        handler.post {
            projection.registerCallback(projectionCallback, handler)
            displays.registerDisplayListener(displayListener, handler)
            resize()
        }
    }

    override fun onAck(acknowledged: Int) {
        handler.post {
            sentAt[acknowledged]?.let { roundTrip = roundTrip * 0.8f + (SystemClock.elapsedRealtime() - it) * 0.2f }
            sentAt.keys.removeAll { it <= acknowledged }
            trySend()
        }
    }

    override fun snapshot(done: (ByteArray?) -> Unit) = snapshot(5, done)

    /** Aktuální obrazovka jako JPEG, nebo null, když ji systém zatím nedodal. */
    private fun snapshot(retries: Int, done: (ByteArray?) -> Unit) {
        handler.post {
            held?.use(::copy)
            held = null
            val frame = bitmap
            if (frame == null && retries > 0 && !stopped) {
                handler.postDelayed({ snapshot(retries - 1, done) }, 300)
                return@post
            }
            val jpeg = frame?.let { ByteArrayOutputStream().also { out -> it.compress(Bitmap.CompressFormat.JPEG, 70, out) } }
            done(jpeg?.toByteArray())
        }
    }

    override fun stop() {
        handler.post {
            stopped = true
            handler.removeCallbacksAndMessages(null)
            displays.unregisterDisplayListener(displayListener)
            projection.unregisterCallback(projectionCallback)
            virtualDisplay?.release()
            held?.close()
            reader?.close()
            projection.stop()
            thread.quitSafely()
        }
    }

    private fun realSize(): Pair<Int, Int> {
        val metrics = DisplayMetrics()
        @Suppress("DEPRECATION") screen.getRealMetrics(metrics)
        return metrics.widthPixels to metrics.heightPixels
    }

    /** Volá se na začátku a při otočení telefonu; souhlas platí jen pro jeden VirtualDisplay. */
    private fun resize() {
        size = realSize()
        val scale = min(1f, SHORT_SIDE / min(size.first, size.second).toFloat())
        val width = (size.first * scale).toInt() / 8 * 8
        val height = (size.second * scale).toInt() / 8 * 8
        held?.close()
        held = null
        bitmap = null
        val old = reader
        val next = ImageReader.newInstance(width, height, PixelFormat.RGBA_8888, 3)
        next.setOnImageAvailableListener({ onImage(it) }, handler)
        reader = next
        val display = virtualDisplay
        if (display == null) {
            virtualDisplay = projection.createVirtualDisplay(
                "servis", width, height, DisplayMetrics.DENSITY_MEDIUM,
                DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR, next.surface, null, handler,
            )
        } else {
            display.resize(width, height, DisplayMetrics.DENSITY_MEDIUM)
            display.surface = next.surface
        }
        old?.close()
    }

    private fun onImage(from: ImageReader) {
        if (stopped || from !== reader) return
        val image = from.acquireLatestImage() ?: return
        held?.close()
        held = image
        trySend()
    }

    private fun trySend() {
        if (stopped || !continuous) return
        val image = held ?: return
        val now = SystemClock.elapsedRealtime()
        // Potvrzení se mohla ztratit při přepnutí sítě, po chvíli to zkusit znovu.
        sentAt.values.removeAll { now - it > ACK_TIMEOUT }
        handler.removeCallbacks(sendHeld)
        if (sentAt.size >= MAX_IN_FLIGHT) {
            handler.postDelayed(sendHeld, ACK_TIMEOUT)
            return
        }
        val wait = lastSent + MIN_INTERVAL - now
        if (wait > 0) {
            handler.postDelayed(sendHeld, wait)
            return
        }
        held = null
        val frame = image.use(::copy)
        sendBitmap(frame, quality())
        handler.removeCallbacks(sharpen)
        handler.postDelayed(sharpen, SHARPEN_AFTER)
    }

    private fun quality() = when {
        roundTrip < 250 -> 70
        roundTrip < 600 -> 55
        roundTrip < 1200 -> 42
        else -> 30
    }

    private fun sendBitmap(frame: Bitmap, quality: Int) {
        val out = ByteArrayOutputStream(120_000)
        frame.compress(Bitmap.CompressFormat.JPEG, quality, out)
        lastSent = SystemClock.elapsedRealtime()
        sentAt[++seq] = lastSent
        send(seq, out.toByteArray())
    }

    private fun copy(image: Image): Bitmap {
        val plane = image.planes[0]
        val paddedWidth = plane.rowStride / plane.pixelStride
        val padded = bitmap?.takeIf { it.width == paddedWidth }
            ?: Bitmap.createBitmap(paddedWidth, image.height, Bitmap.Config.ARGB_8888)
        padded.copyPixelsFromBuffer(plane.buffer)
        if (paddedWidth == image.width) return padded.also { bitmap = it }
        return Bitmap.createBitmap(padded, 0, 0, image.width, image.height).also { bitmap = it }
    }

    private companion object {
        const val SHORT_SIDE = 720f
        const val MAX_IN_FLIGHT = 3
        const val MIN_INTERVAL = 50L
        const val ACK_TIMEOUT = 3000L
        const val SHARPEN_AFTER = 450L
    }
}
