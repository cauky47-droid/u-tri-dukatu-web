package cz.servisnadalku.tech

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.util.AttributeSet
import android.util.SparseArray
import android.view.MotionEvent
import android.view.View
import androidx.core.content.ContextCompat
import androidx.core.util.forEach
import cz.servisnadalku.R
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.hypot
import kotlin.math.min

/** Obraz klientova telefonu. Tahy prstů sbírá a po zvednutí posledního prstu předá celé gesto. */
class RemoteScreenView(context: Context, attrs: AttributeSet?) : View(context, attrs) {
    var onGesture: ((JSONArray) -> Unit)? = null

    private var frame: Bitmap? = null
    private val target = RectF()
    private val smooth = Paint(Paint.FILTER_BITMAP_FLAG)
    private val finger = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = ContextCompat.getColor(context, R.color.signal)
        alpha = 150
    }
    private val fingerRadius = 14 * resources.displayMetrics.density

    private class Stroke(val startedAt: Long) {
        var endedAt = 0L
        val points = ArrayList<Float>()
    }

    private val strokes = SparseArray<Stroke>()
    private val finished = ArrayList<Stroke>()
    private var gestureStart = 0L

    /** Ukáže nový snímek a vrátí předchozí k opakovanému použití. */
    fun show(next: Bitmap): Bitmap? {
        val old = frame
        frame = next
        if (old == null || old.width != next.width || old.height != next.height) place()
        invalidate()
        return old
    }

    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) = place()

    private fun place() {
        val image = frame ?: return
        val scale = min(width / image.width.toFloat(), height / image.height.toFloat())
        val w = image.width * scale
        val h = image.height * scale
        target.set((width - w) / 2, (height - h) / 2, (width + w) / 2, (height + h) / 2)
    }

    override fun onDraw(canvas: Canvas) {
        frame?.let { canvas.drawBitmap(it, null, target, smooth) }
        strokes.forEach { _, stroke ->
            val at = stroke.points.size - 2
            canvas.drawCircle(
                target.left + stroke.points[at] * target.width(),
                target.top + stroke.points[at + 1] * target.height(), fingerRadius, finger,
            )
        }
    }

    @SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(event: MotionEvent): Boolean {
        if (frame == null || onGesture == null) return false
        val index = event.actionIndex
        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN, MotionEvent.ACTION_POINTER_DOWN -> {
                if (event.actionMasked == MotionEvent.ACTION_DOWN) {
                    if (!target.contains(event.x, event.y)) return false
                    gestureStart = event.eventTime
                    finished.clear()
                    strokes.clear()
                }
                val stroke = Stroke(event.eventTime)
                add(stroke, event.getX(index), event.getY(index), always = true)
                strokes.put(event.getPointerId(index), stroke)
            }
            MotionEvent.ACTION_MOVE -> for (i in 0 until event.pointerCount) {
                val stroke = strokes[event.getPointerId(i)] ?: continue
                for (h in 0 until event.historySize) add(stroke, event.getHistoricalX(i, h), event.getHistoricalY(i, h))
                add(stroke, event.getX(i), event.getY(i))
            }
            MotionEvent.ACTION_POINTER_UP, MotionEvent.ACTION_UP -> {
                strokes[event.getPointerId(index)]?.let {
                    it.endedAt = event.eventTime
                    finished.add(it)
                }
                strokes.remove(event.getPointerId(index))
                if (event.actionMasked == MotionEvent.ACTION_UP) deliver()
            }
            MotionEvent.ACTION_CANCEL -> {
                strokes.clear()
                finished.clear()
            }
        }
        invalidate()
        return true
    }

    private fun add(stroke: Stroke, px: Float, py: Float, always: Boolean = false) {
        val x = ((px - target.left) / target.width()).coerceIn(0f, 1f)
        val y = ((py - target.top) / target.height()).coerceIn(0f, 1f)
        val p = stroke.points
        // Drobné chvění prstu by z klepnutí udělalo tah.
        val slop = if (p.size == 2) TAP_SLOP else MIN_STEP
        if (always || hypot(x - p[p.size - 2], y - p[p.size - 1]) >= slop) {
            p.add(x)
            p.add(y)
        }
    }

    private fun deliver() {
        val out = JSONArray()
        for (stroke in finished) {
            val points = JSONArray()
            stroke.points.forEach { points.put(Math.round(it * 10_000) / 10_000.0) }
            out.put(
                JSONObject().put("t", stroke.startedAt - gestureStart)
                    .put("d", (stroke.endedAt - stroke.startedAt).coerceAtLeast(40)).put("p", points),
            )
        }
        finished.clear()
        if (out.length() > 0) onGesture?.invoke(out)
    }

    private companion object {
        const val TAP_SLOP = 0.012f
        const val MIN_STEP = 0.004f
    }
}
