package cz.servisnadalku.client

import android.media.projection.MediaProjectionConfig
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.view.View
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
        HelpService.answer(result.resultCode == RESULT_OK && result.data != null, standing = false, projection = result.data)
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
        ui.once.setOnClickListener {
            HelpService.answer(yes = true, standing = false)
            finish()
        }
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() = decline()
        })
    }

    override fun onStart() {
        super.onStart()
        HelpService.questionVisible(true)
    }

    override fun onStop() {
        super.onStop()
        if (!isFinishing && !isChangingConfigurations) HelpService.questionVisible(false)
    }

    private fun show(question: Question) {
        when (question) {
            is Question.Pair -> {
                ui.title.text = getString(R.string.pair_title, question.techName)
                ui.text.setText(R.string.pair_text)
                ui.code.isVisible = true
                ui.code.text = question.code.chunked(3).joinToString("\u00A0")
                ui.code.contentDescription = question.code.toList().joinToString(" ")
                ui.points.setText(if (question.viaClaude) R.string.pair_points_claude else R.string.pair_points)
                ui.once.visibility = View.GONE
                ui.yes.setText(R.string.pair_yes)
                ui.no.setText(R.string.pair_no)
                ui.yes.setOnClickListener {
                    HelpService.answer(true)
                    finish()
                }
            }
            is Question.Session -> {
                ui.title.text = getString(R.string.session_title, question.techName)
                ui.code.isVisible = false
                ui.no.setText(R.string.decline)
                // Android 11+ se zapnutým ovládáním: snímání bez dialogu → nabídnout trvalý souhlas.
                val unattended = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && TouchService.instance != null
                if (unattended) {
                    ui.text.setText(if (question.viaClaude) R.string.session_text_claude else R.string.session_text)
                    ui.points.setText(if (question.viaClaude) R.string.session_points_standing_claude else R.string.session_points_standing)
                    ui.yes.setText(R.string.session_yes_always)
                    ui.once.visibility = View.VISIBLE
                    ui.once.setText(R.string.session_yes_once)
                    ui.yes.setOnClickListener {
                        HelpService.answer(yes = true, standing = true)
                        finish()
                    }
                } else {
                    // Android < 11 nebo bez ovládání: obraz jen přes systémový dialog, bez trvalého souhlasu.
                    ui.text.setText(if (question.viaClaude) R.string.session_text_claude else R.string.session_text)
                    ui.points.setText(if (TouchService.instance == null) R.string.session_points_view_only else R.string.session_points)
                    ui.once.visibility = View.GONE
                    ui.yes.setText(R.string.session_yes)
                    ui.yes.setOnClickListener {
                        ui.yes.isEnabled = false
                        askProjection.launch(captureIntent())
                    }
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
