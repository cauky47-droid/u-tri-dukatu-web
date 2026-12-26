package cz.servisnadalku.client

import android.accessibilityservice.AccessibilityService
import android.annotation.SuppressLint
import android.graphics.PixelFormat
import android.graphics.Rect
import android.graphics.RectF
import android.os.Handler
import android.os.Looper
import android.os.Vibrator
import android.view.Gravity
import android.view.LayoutInflater
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.WindowManager
import android.view.WindowManager.LayoutParams
import androidx.core.view.isVisible
import cz.servisnadalku.R
import cz.servisnadalku.databinding.BadgeBinding
import cz.servisnadalku.databinding.NoticeBinding
import kotlin.math.abs

/**
 * Co klient vidí přes ostatní aplikace, dokud je technik připojený: červený štítek s tlačítkem
 * Ukončit a upozornění na banku. Štítek se po chvíli sbalí do proužku na kraji a rozbalí se,
 * když na něj klient sáhne. Technikovy dotyky jím procházejí, viz [letThrough].
 */
class SessionOverlay(private val service: AccessibilityService, private val sensitiveApp: () -> String?) {
    private val windowManager = service.getSystemService(AccessibilityService.WINDOW_SERVICE) as WindowManager
    private val main = Handler(Looper.getMainLooper())
    private val slop = ViewConfiguration.get(service).scaledTouchSlop

    private var badge: BadgeBinding? = null
    private var notice: View? = null
    private var techName = ""

    /** Citlivá aplikace, na kterou už je klient upozorněný. */
    private var warnedAbout: String? = null

    /** Kolik technikových tahů právě prochází skrz. */
    private var passing = 0

    fun show(name: String) {
        hide()
        techName = name
        val view = BadgeBinding.inflate(LayoutInflater.from(service))
        view.badgeName.text = service.getString(R.string.badge, name)
        view.badgeStrip.contentDescription = service.getString(R.string.badge_strip, name)
        view.badgeEnd.setOnClickListener { HelpService.endSession() }
        val params = params(LayoutParams.WRAP_CONTENT, PixelFormat.TRANSLUCENT).apply {
            gravity = Gravity.TOP or Gravity.END
            y = service.resources.displayMetrics.heightPixels / 3
        }
        listOf(view.badgeStrip, view.badgeName).forEach { movable(it, view, params) }
        view.badgeStrip.setOnClickListener { expand() }
        windowManager.addView(view.root, params)
        badge = view
        expand()
        main.postDelayed(watch, WATCH_INTERVAL)
    }

    fun hide() {
        main.removeCallbacksAndMessages(null)
        badge?.let { runCatching { windowManager.removeView(it.root) } }
        badge = null
        passing = 0
        hideNotice()
        warnedAbout = null
    }

    /**
     * Pustí technikův tah na aplikaci pod štítkem nebo upozorněním. Klientovi obojí dál funguje,
     * technik ani Claude je za něj odklepnout nemůžou.
     */
    fun letThrough(area: RectF, dispatch: (done: () -> Unit) -> Unit) {
        if (listOfNotNull(badge?.root, notice).none { RectF(boundsOf(it)).let { box -> RectF.intersects(box, area) } }) {
            return dispatch {}
        }
        passing++
        applyTouchable()
        var finished = false
        val done = {
            if (!finished) {
                finished = true
                passing = (passing - 1).coerceAtLeast(0)
                applyTouchable()
            }
        }
        // Systém si změnu okna převezme až s dalším snímkem.
        main.postDelayed({ dispatch(done) }, FLAG_DELAY)
        main.postDelayed(done, MAX_PASSING)
    }

    private fun applyTouchable() {
        listOfNotNull(badge?.root, notice).forEach { view ->
            val params = view.layoutParams as LayoutParams
            val flags = if (passing > 0) params.flags or LayoutParams.FLAG_NOT_TOUCHABLE
            else params.flags and LayoutParams.FLAG_NOT_TOUCHABLE.inv()
            if (flags == params.flags) return@forEach
            params.flags = flags
            runCatching { windowManager.updateViewLayout(view, params) }
        }
    }

    private fun expand() = setExpanded(true)

    private val collapse = Runnable { setExpanded(false) }

    private fun setExpanded(expanded: Boolean) {
        val view = badge ?: return
        view.badgeStrip.isVisible = !expanded
        view.badgeFull.isVisible = expanded
        main.removeCallbacks(collapse)
        if (expanded) main.postDelayed(collapse, EXPANDED_FOR)
    }

    /** Posouvání po kraji nahoru a dolů; krátký dotyk zůstává klepnutím. */
    @SuppressLint("ClickableViewAccessibility")
    private fun movable(handle: View, view: BadgeBinding, params: LayoutParams) {
        var grabbed = 0f
        var start = 0
        var moving = false
        handle.setOnTouchListener { _, event ->
            when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    grabbed = event.rawY
                    start = params.y
                    moving = false
                }
                MotionEvent.ACTION_MOVE -> {
                    moving = moving || abs(event.rawY - grabbed) > slop
                    if (moving) {
                        params.y = (start + event.rawY - grabbed).toInt().coerceAtLeast(0)
                        windowManager.updateViewLayout(view.root, params)
                    }
                }
                MotionEvent.ACTION_UP -> if (!moving) handle.performClick()
            }
            true
        }
    }

    /** Po dobu spojení hlídá, jestli se neotevřelo něco citlivého. */
    private val watch = object : Runnable {
        override fun run() {
            val app = sensitiveApp()
            if (app != null && app != warnedAbout) warn(app)
            if (app == null) hideNotice()
            warnedAbout = app
            main.postDelayed(this, WATCH_INTERVAL)
        }
    }

    private val dismissNotice = Runnable { hideNotice() }

    private fun warn(app: String) {
        hideNotice()
        HelpService.sensitiveOpened(app)
        val view = NoticeBinding.inflate(LayoutInflater.from(service))
        view.noticeTitle.text = service.getString(R.string.notice_title, app)
        view.noticeText.text = service.getString(R.string.notice_text, techName)
        view.noticeEnd.setOnClickListener { HelpService.endSession() }
        view.noticeOk.setOnClickListener { hideNotice() }
        windowManager.addView(
            view.root,
            params(LayoutParams.MATCH_PARENT, PixelFormat.OPAQUE).apply { gravity = Gravity.TOP },
        )
        notice = view.root
        main.postDelayed(dismissNotice, NOTICE_FOR)
        val vibrator = service.getSystemService(AccessibilityService.VIBRATOR_SERVICE) as Vibrator
        @Suppress("DEPRECATION") vibrator.vibrate(longArrayOf(0, 250, 150, 250), -1)
    }

    private fun hideNotice() {
        main.removeCallbacks(dismissNotice)
        notice?.let { runCatching { windowManager.removeView(it) } }
        notice = null
    }

    private fun params(width: Int, format: Int) = LayoutParams(
        width, LayoutParams.WRAP_CONTENT, LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
        LayoutParams.FLAG_NOT_FOCUSABLE or LayoutParams.FLAG_KEEP_SCREEN_ON, format,
    )

    private fun boundsOf(view: View): Rect {
        val corner = IntArray(2).also(view::getLocationOnScreen)
        return Rect(corner[0], corner[1], corner[0] + view.width, corner[1] + view.height)
    }

    private companion object {
        const val WATCH_INTERVAL = 1000L
        const val EXPANDED_FOR = 6000L
        const val NOTICE_FOR = 12_000L
        const val FLAG_DELAY = 60L

        /** Pojistka, kdyby systém konec tahu neohlásil: klient musí mít Ukončit zase po ruce. */
        const val MAX_PASSING = 25_000L
    }
}
