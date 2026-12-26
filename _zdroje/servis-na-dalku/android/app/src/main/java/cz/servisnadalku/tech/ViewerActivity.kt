package cz.servisnadalku.tech

import android.content.pm.ActivityInfo
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.os.Bundle
import android.os.Handler
import android.os.HandlerThread
import android.view.WindowManager
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.core.view.isVisible
import com.google.android.material.bottomsheet.BottomSheetDialog
import cz.servisnadalku.App
import cz.servisnadalku.R
import cz.servisnadalku.databinding.ActivityViewerBinding
import cz.servisnadalku.databinding.SheetTypeBinding
import java.util.concurrent.ConcurrentLinkedQueue
import java.util.concurrent.atomic.AtomicReference

/** Obrazovka klientova telefonu s ovládáním. */
class ViewerActivity : AppCompatActivity() {
    private lateinit var ui: ActivityViewerBinding
    private lateinit var session: ViewerSession

    private val decoderThread = HandlerThread("decoder").apply { start() }
    private val decoder = Handler(decoderThread.looper)
    private val newest = AtomicReference<Pair<Int, ByteArray>?>()
    private val spare = ConcurrentLinkedQueue<Bitmap>()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val peer = App.store.peer(intent.getIntExtra(EXTRA_PEER, 0)) ?: return finish()
        session = ViewerSession(peer)
        TechLink.viewer = session

        ui = ActivityViewerBinding.inflate(layoutInflater)
        setContentView(ui.root)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        WindowCompat.setDecorFitsSystemWindows(window, false)

        ui.keyBack.setOnClickListener { session.key("back") }
        ui.keyHome.setOnClickListener { session.key("home") }
        ui.keyRecents.setOnClickListener { session.key("recents") }
        ui.keyShade.setOnClickListener { session.key("shade") }
        ui.keySettings.setOnClickListener { session.key("settings") }
        ui.keyPower.setOnClickListener { session.key("power") }
        ui.keyText.setOnClickListener { openKeyboard() }
        ui.end.setOnClickListener { finish() }
        ui.again.setOnClickListener { session.ask() }
        ui.leave.setOnClickListener { finish() }

        session.onFrame = ::onFrame
        session.state.observe(this) { show(it) }
        session.touchAllowed.observe(this) { updateControls() }
        session.secureHidden.observe(this) { updateControls() }
    }

    /** Lišty se schovají při každém návratu, dialog s klávesnicí je totiž znovu ukáže. */
    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (!hasFocus) return
        WindowInsetsControllerCompat(window, window.decorView).run {
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            hide(WindowInsetsCompat.Type.systemBars())
        }
    }

    override fun onStart() {
        super.onStart()
        TechLink.hold(this)
        if (session.state.value == ViewState.OFFLINE) session.ask()
    }

    override fun onStop() {
        super.onStop()
        TechLink.release()
    }

    override fun onDestroy() {
        super.onDestroy()
        decoderThread.quitSafely()
        if (::session.isInitialized) {
            session.onFrame = null
            session.close()
            if (TechLink.viewer === session) TechLink.viewer = null
        }
    }

    // --- Obraz ---------------------------------------------------------------------------------

    private fun onFrame(seq: Int, message: ByteArray) {
        // Když dekodér nestíhá, starší snímek se přeskočí.
        if (newest.getAndSet(seq to message) == null) decoder.post(::decodeNewest)
    }

    private fun decodeNewest() {
        val (seq, message) = newest.getAndSet(null) ?: return
        val options = BitmapFactory.Options().apply {
            inMutable = true
            inBitmap = spare.poll()
        }
        val image = runCatching { BitmapFactory.decodeByteArray(message, FRAME_HEADER, message.size - FRAME_HEADER, options) }
            .getOrElse { // po otočení telefonu má starý bitmap jiný rozměr
                options.inBitmap = null
                BitmapFactory.decodeByteArray(message, FRAME_HEADER, message.size - FRAME_HEADER, options)
            } ?: return
        runOnUiThread {
            ui.screen.show(image)?.let { if (spare.size < 2) spare.add(it) }
            session.acknowledge(seq)
            followOrientation(image.width > image.height)
        }
    }

    private fun followOrientation(landscape: Boolean) {
        val wanted = if (landscape) ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE else ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
        if (requestedOrientation != wanted) requestedOrientation = wanted
    }

    // --- Stavy ---------------------------------------------------------------------------------

    private fun show(state: ViewState) {
        val name = session.peer.name
        ui.overlay.isVisible = state != ViewState.LIVE
        ui.progress.isVisible = !state.finished
        ui.again.isVisible = state.finished && state != ViewState.NOT_PAIRED
        ui.stateTitle.text = when (state) {
            ViewState.OFFLINE -> getString(R.string.view_offline, name)
            ViewState.ASKING -> getString(R.string.view_asking)
            ViewState.INTERRUPTED -> getString(R.string.view_interrupted)
            ViewState.DECLINED -> getString(R.string.view_declined)
            ViewState.ENDED -> getString(R.string.view_ended)
            ViewState.NO_ANSWER -> getString(R.string.view_no_answer)
            ViewState.BUSY -> getString(R.string.view_busy)
            ViewState.NOT_PAIRED -> getString(R.string.view_not_paired)
            ViewState.LIVE -> ""
        }
        ui.stateText.text = when (state) {
            ViewState.OFFLINE -> getString(R.string.view_offline_text)
            ViewState.ASKING -> getString(R.string.view_asking_text, name)
            ViewState.INTERRUPTED -> getString(R.string.view_interrupted_text)
            ViewState.NOT_PAIRED -> getString(R.string.view_not_paired_text)
            else -> ""
        }
        ui.stateText.isVisible = ui.stateText.text.isNotEmpty()
        updateControls()
    }

    private fun updateControls() {
        val live = session.state.value == ViewState.LIVE
        val touch = live && session.touchAllowed.value == true
        for (key in listOf(ui.keyBack, ui.keyHome, ui.keyRecents, ui.keyShade, ui.keySettings, ui.keyPower, ui.keyText)) {
            key.isEnabled = touch
            key.alpha = if (touch) 1f else 0.35f
        }
        val banner = when {
            live && session.secureHidden.value == true -> getString(R.string.secure_hidden)
            live && !touch -> getString(R.string.view_only)
            else -> null
        }
        ui.viewOnly.text = banner
        ui.viewOnly.isVisible = banner != null
        ui.screen.onGesture = if (touch) session::gesture else null
    }

    private fun openKeyboard() {
        val sheet = SheetTypeBinding.inflate(layoutInflater)
        BottomSheetDialog(this).apply {
            setContentView(sheet.root)
            window?.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_VISIBLE or WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)
            sheet.send.setOnClickListener {
                val text = sheet.input.text.toString()
                if (text.isNotEmpty()) session.text(text)
                sheet.input.text = null
            }
            sheet.backspace.setOnClickListener { session.key("backspace") }
            sheet.enter.setOnClickListener { session.key("enter") }
            show()
        }
        sheet.input.requestFocus()
    }

    companion object {
        const val EXTRA_PEER = "peer"
        /** Typ zprávy (1 B) a pořadové číslo (4 B) před JPEG daty. */
        private const val FRAME_HEADER = 5
    }
}
