package cz.servisnadalku

import android.content.Intent
import android.os.Bundle
import android.view.View
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.isVisible
import cz.servisnadalku.client.ClientActivity
import cz.servisnadalku.client.HelpService
import cz.servisnadalku.core.RelayClient
import cz.servisnadalku.databinding.ActivitySetupBinding
import cz.servisnadalku.tech.TechActivity
import kotlin.concurrent.thread

/** První spuštění: kdo jsem, přes jaký server, a u klienta souhlas. Pak už jen přepne dál. */
class SetupActivity : AppCompatActivity() {
    private lateinit var ui: ActivitySetupBinding
    private var role = "client"
    private var host = ""

    private val back = object : OnBackPressedCallback(false) {
        override fun handleOnBackPressed() = show(ui.pageRole)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (App.store.role != null && linkedHost(intent) == null) return openHome()

        enableEdgeToEdge()
        ui = ActivitySetupBinding.inflate(layoutInflater)
        setContentView(ui.root)
        ui.root.keepInsideBars()
        onBackPressedDispatcher.addCallback(this, back)

        ui.chooseClient.setOnClickListener { choose("client") }
        ui.chooseTech.setOnClickListener { choose("tech") }
        ui.serverNext.setOnClickListener { checkServer() }
        ui.agree.setOnClickListener { finishClient() }
        ui.disagree.setOnClickListener { finish() }

        savedInstanceState?.let {
            role = it.getString("role", role)
            host = it.getString("host", host)
        }
        if (!openLink(intent)) {
            when (savedInstanceState?.getInt("page")) {
                R.id.page_server -> choose(role)
                R.id.page_consent -> showConsent()
                else -> show(ui.pageRole)
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        if (::ui.isInitialized) openLink(intent) else recreate()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        if (!::ui.isInitialized) return
        outState.putString("role", role)
        outState.putString("host", host)
        listOf(ui.pageServer, ui.pageConsent).find { it.isVisible }?.let { outState.putInt("page", it.id) }
    }

    /** Odkaz od technika předvyplní server; nic se neuloží, dokud člověk nesouhlasí. */
    private fun openLink(intent: Intent): Boolean {
        host = linkedHost(intent) ?: return false
        role = "client"
        showConsent()
        return true
    }

    private fun linkedHost(intent: Intent): String? {
        if (intent.action != Intent.ACTION_VIEW || App.store.role == "tech") return null
        val server = intent.data?.getQueryParameter("server") ?: return null
        return server.takeIf { it.matches(Regex("[A-Za-z0-9.-]+(:\\d+)?")) }
    }

    private fun choose(chosen: String) {
        role = chosen
        val builtIn = BuildConfig.RELAY_HOST
        if (role == "client" && builtIn.isNotEmpty()) {
            host = builtIn
            return showConsent()
        }
        val tech = role == "tech"
        ui.techFields.isVisible = tech
        ui.serverHelp.setText(if (tech) R.string.server_help_tech else R.string.server_help_client)
        if (ui.hostInput.text.isNullOrEmpty()) ui.hostInput.setText(builtIn)
        show(ui.pageServer)
    }

    private fun checkServer() {
        val typed = RelayClient.cleanHost(ui.hostInput.text.toString())
        val name = ui.nameInput.text.toString().trim()
        val key = ui.keyInput.text.toString().trim()
        val tech = role == "tech"
        ui.hostField.error = getString(R.string.required).takeIf { typed.isEmpty() }
        ui.nameField.error = getString(R.string.required).takeIf { tech && name.isEmpty() }
        ui.keyField.error = getString(R.string.required).takeIf { tech && key.isEmpty() }
        if (typed.isEmpty() || tech && (name.isEmpty() || key.isEmpty())) return

        ui.serverNext.isEnabled = false
        ui.serverNext.setText(R.string.checking)
        thread {
            val found = RelayClient.probe(typed)
            runOnUiThread {
                if (isDestroyed) return@runOnUiThread
                ui.serverNext.isEnabled = true
                ui.serverNext.setText(R.string.next)
                if (!found) {
                    ui.hostField.error = getString(R.string.server_not_found)
                    return@runOnUiThread
                }
                host = typed
                if (!tech) return@runOnUiThread showConsent()
                App.store.run {
                    host = typed
                    techKey = key
                    myName = name
                    role = "tech"
                }
                openHome()
            }
        }
    }

    private fun showConsent() {
        ui.consentServer.text = getString(R.string.consent_server, host)
        show(ui.pageConsent)
    }

    private fun finishClient() {
        val serverChanged = App.store.host != host
        App.store.host = host
        App.store.role = "client"
        if (serverChanged && App.store.enabled) HelpService.setEnabled(this, false)
        HelpService.setEnabled(this, true)
        openHome()
    }

    private fun show(page: View) {
        for (each in listOf(ui.pageRole, ui.pageServer, ui.pageConsent)) each.isVisible = each === page
        back.isEnabled = page !== ui.pageRole
        WindowCompat.getInsetsController(window, ui.root).hide(WindowInsetsCompat.Type.ime())
        ui.root.scrollTo(0, 0)
    }

    private fun openHome() {
        val home = if (App.store.role == "tech") TechActivity::class.java else ClientActivity::class.java
        startActivity(Intent(this, home))
        finish()
    }
}
