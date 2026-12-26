package cz.servisnadalku.client

import android.media.projection.MediaProjectionConfig
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Bundle
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.getSystemService
import androidx.core.view.isVisible
import cz.servisnadalku.R
import cz.servisnadalku.databinding.ActivityConsentBinding
import cz.servisnadalku.keepInsideBars

/** Ptá se klienta: souhlasí kód při párování? Smí se technik teď připojit? */
class ConsentActivity : AppCompatActivity() {
    private lateinit var ui: ActivityConsentBinding

    private val askProjection = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        HelpService.answer(result.resultCode == RESULT_OK && result.data != null, result.data)
        finish()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        ui = ActivityConsentBinding.inflate(layoutInflater)
        setContentView(ui.root)
        ui.root.keepInsideBars()

        ClientState.question.observe(this) { if (it == null) finish() else show(it) }
        ui.no.setOnClickListener { decline() }
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() = decline()
        })
    }

    private fun show(question: Question) {
        when (question) {
            is Question.Pair -> {
                ui.title.text = getString(R.string.pair_title, question.techName)
                ui.text.setText(R.string.pair_text)
                ui.code.isVisible = true
                ui.code.text = question.code.chunked(3).joinToString("\u00A0")
                ui.code.contentDescription = question.code.toList().joinToString(" ")
                ui.points.setText(R.string.pair_points)
                ui.yes.setText(R.string.pair_yes)
                ui.no.setText(R.string.pair_no)
                ui.yes.setOnClickListener {
                    HelpService.answer(true)
                    finish()
                }
            }
            is Question.Session -> {
                ui.title.text = getString(R.string.session_title, question.techName)
                ui.text.setText(R.string.session_text)
                ui.code.isVisible = false
                ui.points.setText(if (TouchService.instance != null) R.string.session_points else R.string.session_points_view_only)
                ui.yes.setText(R.string.session_yes)
                ui.no.setText(R.string.decline)
                ui.yes.setOnClickListener {
                    ui.yes.isEnabled = false
                    askProjection.launch(captureIntent())
                }
            }
        }
    }

    /** Od Androidu 14 systém nabízí sdílení jediné aplikace; technik potřebuje celou obrazovku. */
    private fun captureIntent() = getSystemService<MediaProjectionManager>()!!.run {
        if (Build.VERSION.SDK_INT >= 34) createScreenCaptureIntent(MediaProjectionConfig.createConfigForDefaultDisplay())
        else createScreenCaptureIntent()
    }

    private fun decline() {
        HelpService.answer(false)
        finish()
    }
}
