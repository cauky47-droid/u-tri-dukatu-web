package cz.servisnadalku.client

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.AccessibilityService.ScreenshotResult
import android.accessibilityservice.AccessibilityService.TakeScreenshotCallback
import android.accessibilityservice.GestureDescription
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Path
import android.graphics.RectF
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.util.DisplayMetrics
import android.view.Display
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import androidx.annotation.RequiresApi
import java.util.concurrent.Executor
import org.json.JSONArray
import org.json.JSONObject

/**
 * Přehrává dotyky technika. Pokyny dostává jen od HelpService během odsouhlasené relace.
 * Události z telefonu neodebírá; text z obrazovky čte jen AgentControl při připojení přes Claude.
 */
class TouchService : AccessibilityService() {
    private val windowManager by lazy { getSystemService(WINDOW_SERVICE) as WindowManager }
    private val overlay by lazy { SessionOverlay(this, ::sensitiveApp) }

    override fun onServiceConnected() {
        instance = this
        ClientState.activeTech.value?.let(::showBadge)
        // Systém tuhle službu po restartu spouští sám a dřív, než rozešle BOOT_COMPLETED.
        runCatching { HelpService.startIfEnabled(this) }
    }

    override fun onUnbind(intent: Intent?): Boolean {
        hideBadge()
        instance = null
        return super.onUnbind(intent)
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) = Unit
    override fun onInterrupt() = Unit

    /** Tahy: [{t: začátek ms, d: délka ms, p: [x, y, x, y, …]}], souřadnice 0–1 z celé obrazovky. */
    fun play(strokes: JSONArray) {
        val (width, height) = screenSize()
        val gesture = GestureDescription.Builder()
        val area = RectF()
        for (i in 0 until minOf(strokes.length(), GestureDescription.getMaxStrokeCount())) {
            val stroke = strokes.getJSONObject(i)
            val points = stroke.getJSONArray("p")
            val path = Path()
            for (at in 0 until points.length() - 1 step 2) {
                val x = points.getDouble(at).coerceIn(0.0, 1.0).toFloat() * (width - 1)
                val y = points.getDouble(at + 1).coerceIn(0.0, 1.0).toFloat() * (height - 1)
                if (i == 0 && at == 0) area.set(x, y, x + 1, y + 1) else area.union(x, y)
                if (at == 0) path.moveTo(x, y) else path.lineTo(x, y)
            }
            if (points.length() == 2) path.rLineTo(0f, 0f) // klepnutí
            val start = stroke.getLong("t").coerceIn(0, 20_000)
            val duration = stroke.getLong("d").coerceIn(1, 20_000)
            gesture.addStroke(GestureDescription.StrokeDescription(path, start, duration))
        }
        overlay.letThrough(area) { done ->
            val callback = object : GestureResultCallback() {
                override fun onCompleted(description: GestureDescription?) = done()
                override fun onCancelled(description: GestureDescription?) = done()
            }
            if (!dispatchGesture(gesture.build(), callback, null)) done()
        }
    }

    fun screenSize(): Pair<Int, Int> {
        val metrics = DisplayMetrics()
        @Suppress("DEPRECATION") windowManager.defaultDisplay.getRealMetrics(metrics)
        return metrics.widthPixels to metrics.heightPixels
    }

    /** Souřadnice 0–1. */
    fun tapAt(x: Double, y: Double, long: Boolean) = play(
        JSONArray().put(JSONObject().put("t", 0).put("d", if (long) 800 else 60).put("p", JSONArray(listOf(x, y)))),
    )

    /**
     * Jeden snímek obrazovky přes accessibility, bez MediaProjection a bez systémového dialogu.
     * [error] 0 = v pořádku; nenulové = systém snímek nedal (chráněné okno banky s FLAG_SECURE,
     * příliš častý požadavek a podobně). Callback přijde na vlákno z [executor].
     */
    @RequiresApi(Build.VERSION_CODES.R)
    fun capture(executor: Executor, done: (bitmap: Bitmap?, error: Int) -> Unit) {
        runCatching {
            takeScreenshot(Display.DEFAULT_DISPLAY, executor, object : TakeScreenshotCallback {
                override fun onSuccess(result: ScreenshotResult) {
                    val software = runCatching {
                        val hardware = Bitmap.wrapHardwareBuffer(result.hardwareBuffer, result.colorSpace)
                        hardware?.copy(Bitmap.Config.ARGB_8888, false).also { hardware?.recycle() }
                    }.getOrNull()
                    result.hardwareBuffer.close()
                    done(software, if (software != null) 0 else 1)
                }

                override fun onFailure(errorCode: Int) = done(null, errorCode)
            })
        }.onFailure { done(null, 1) }
    }

    /** Banka, peněženka nebo správce hesel na obrazovce, i v rozděleném zobrazení. */
    fun sensitiveApp(): String? {
        val roots = windows.mapNotNull { it.root } + listOfNotNull(rootInActiveWindow)
        return roots.firstNotNullOfOrNull { SensitiveApps.nameOf(this, it) }
    }

    fun press(key: String) {
        when (key) {
            "back" -> performGlobalAction(GLOBAL_ACTION_BACK)
            "home" -> performGlobalAction(GLOBAL_ACTION_HOME)
            "recents" -> performGlobalAction(GLOBAL_ACTION_RECENTS)
            "shade" -> performGlobalAction(GLOBAL_ACTION_QUICK_SETTINGS)
            "power" -> performGlobalAction(GLOBAL_ACTION_POWER_DIALOG)
            "settings" -> startActivity(Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            "backspace" -> focusedField()?.edit { text, start, end ->
                if (start != end) Edit(text.removeRange(start, end), start)
                else if (start > 0) Edit(text.removeRange(start - 1, start), start - 1)
                else null
            }
            "enter" -> if (Build.VERSION.SDK_INT >= 30) {
                focusedField()?.performAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_IME_ENTER.id)
            }
        }
    }

    fun type(text: String) {
        if (Build.VERSION.SDK_INT >= 33) {
            val connection = inputMethod?.currentInputConnection
            if (connection != null) {
                connection.commitText(text, 1, null)
                return
            }
        }
        focusedField()?.let { insert(it, text) }
    }

    fun insert(field: AccessibilityNodeInfo, text: String) =
        field.edit { old, start, end -> Edit(old.replaceRange(start, end, text), start + text.length) }

    fun setText(field: AccessibilityNodeInfo, text: String) = field.edit { _, _, _ -> Edit(text, text.length) }

    private class Edit(val text: String, val cursor: Int)

    fun focusedField(): AccessibilityNodeInfo? = findFocus(AccessibilityNodeInfo.FOCUS_INPUT)

    private fun AccessibilityNodeInfo.edit(change: (text: String, start: Int, end: Int) -> Edit?) {
        val field = this
        // Heslo systém nevydá (jen tečky), proto se do něj píše vždy celé znovu.
        val empty = field.isPassword || field.text == null || (Build.VERSION.SDK_INT >= 26 && field.isShowingHintText)
        val old = if (empty) "" else field.text.toString()
        val start = field.textSelectionStart.takeIf { it in 0..old.length } ?: old.length
        val end = field.textSelectionEnd.takeIf { it in start..old.length } ?: start
        val edit = change(old, start, end) ?: return
        field.performAction(
            AccessibilityNodeInfo.ACTION_SET_TEXT,
            Bundle().apply { putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, edit.text) },
        )
        field.performAction(
            AccessibilityNodeInfo.ACTION_SET_SELECTION,
            Bundle().apply {
                putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_SELECTION_START_INT, edit.cursor)
                putInt(AccessibilityNodeInfo.ACTION_ARGUMENT_SELECTION_END_INT, edit.cursor)
            },
        )
    }

    fun showBadge(techName: String) = overlay.show(techName)

    fun hideBadge() = overlay.hide()

    companion object {
        /** Běžící služba, nebo null, když ji klient v nastavení nezapnul. */
        var instance: TouchService? = null
            private set
    }
}
