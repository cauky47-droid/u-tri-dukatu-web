package cz.servisnadalku.client

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.annotation.SuppressLint
import android.content.Intent
import android.graphics.Path
import android.graphics.PixelFormat
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.util.DisplayMetrics
import android.view.Gravity
import android.view.LayoutInflater
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import cz.servisnadalku.R
import cz.servisnadalku.databinding.BadgeBinding
import org.json.JSONArray

/**
 * Přehrává dotyky technika. Pokyny dostává jen od HelpService během odsouhlasené relace;
 * události z telefonu neodebírá a obsah aplikací nečte.
 */
class TouchService : AccessibilityService() {
    private val windows by lazy { getSystemService(WINDOW_SERVICE) as WindowManager }
    private var badge: View? = null

    override fun onServiceConnected() {
        instance = this
        ClientState.activeTech.value?.let(::showBadge)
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
        val metrics = DisplayMetrics()
        @Suppress("DEPRECATION") windows.defaultDisplay.getRealMetrics(metrics)
        val gesture = GestureDescription.Builder()
        for (i in 0 until minOf(strokes.length(), GestureDescription.getMaxStrokeCount())) {
            val stroke = strokes.getJSONObject(i)
            val points = stroke.getJSONArray("p")
            val path = Path()
            for (at in 0 until points.length() - 1 step 2) {
                val x = points.getDouble(at).coerceIn(0.0, 1.0).toFloat() * (metrics.widthPixels - 1)
                val y = points.getDouble(at + 1).coerceIn(0.0, 1.0).toFloat() * (metrics.heightPixels - 1)
                if (at == 0) path.moveTo(x, y) else path.lineTo(x, y)
            }
            if (points.length() == 2) path.rLineTo(0f, 0f) // klepnutí
            val start = stroke.getLong("t").coerceIn(0, 20_000)
            val duration = stroke.getLong("d").coerceIn(1, 20_000)
            gesture.addStroke(GestureDescription.StrokeDescription(path, start, duration))
        }
        dispatchGesture(gesture.build(), null, null)
    }

    fun press(key: String) {
        when (key) {
            "back" -> performGlobalAction(GLOBAL_ACTION_BACK)
            "home" -> performGlobalAction(GLOBAL_ACTION_HOME)
            "recents" -> performGlobalAction(GLOBAL_ACTION_RECENTS)
            "shade" -> performGlobalAction(GLOBAL_ACTION_QUICK_SETTINGS)
            "power" -> performGlobalAction(GLOBAL_ACTION_POWER_DIALOG)
            "settings" -> startActivity(Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            "backspace" -> edit { text, start, end ->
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
        edit { old, start, end -> Edit(old.replaceRange(start, end, text), start + text.length) }
    }

    private class Edit(val text: String, val cursor: Int)

    private fun focusedField(): AccessibilityNodeInfo? = findFocus(AccessibilityNodeInfo.FOCUS_INPUT)

    private fun edit(change: (text: String, start: Int, end: Int) -> Edit?) {
        val field = focusedField() ?: return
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

    /** Štítek přes všechny aplikace: kdo se dívá a tlačítko na okamžité ukončení. Jde přetáhnout. */
    @SuppressLint("ClickableViewAccessibility")
    fun showBadge(techName: String) {
        hideBadge()
        val view = BadgeBinding.inflate(LayoutInflater.from(this))
        view.badgeName.text = getString(R.string.badge, techName)
        view.badgeEnd.setOnClickListener { HelpService.endSession() }
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON,
            PixelFormat.TRANSLUCENT,
        ).apply { gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL }
        var grabbedAt = 0f
        var startY = 0
        view.badgeName.setOnTouchListener { _, event ->
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> { grabbedAt = event.rawY; startY = params.y }
                MotionEvent.ACTION_MOVE -> {
                    params.y = (startY + event.rawY - grabbedAt).toInt().coerceAtLeast(0)
                    windows.updateViewLayout(view.root, params)
                }
            }
            true
        }
        windows.addView(view.root, params)
        badge = view.root
    }

    fun hideBadge() {
        badge?.let { runCatching { windows.removeView(it) } }
        badge = null
    }

    companion object {
        /** Běžící služba, nebo null, když ji klient v nastavení nezapnul. */
        var instance: TouchService? = null
            private set
    }
}
