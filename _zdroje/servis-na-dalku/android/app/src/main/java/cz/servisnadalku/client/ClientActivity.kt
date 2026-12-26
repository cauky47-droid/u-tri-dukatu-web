package cz.servisnadalku.client

import android.Manifest
import android.annotation.SuppressLint
import android.content.ComponentName
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.Settings
import android.view.LayoutInflater
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.annotation.StringRes
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.content.getSystemService
import androidx.core.view.isVisible
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import cz.servisnadalku.App
import cz.servisnadalku.R
import cz.servisnadalku.core.Crypto
import cz.servisnadalku.core.RelayClient.Status
import cz.servisnadalku.databinding.ActivityClientBinding
import cz.servisnadalku.databinding.RowLineBinding
import cz.servisnadalku.databinding.RowStepBinding
import cz.servisnadalku.formatId
import cz.servisnadalku.formatTime
import cz.servisnadalku.keepInsideBars

/** Domovská obrazovka klienta: číslo telefonu, vypínač, co je potřeba povolit, kdo má přístup. */
class ClientActivity : AppCompatActivity() {
    private lateinit var ui: ActivityClientBinding
    private val id by lazy { Crypto.deviceId(App.identity.publicKey) }
    private var touchAttempted = false

    private val askNotifications = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        // Po druhém odmítnutí už se systém neptá, zbývá nastavení aplikace.
        if (!granted && !shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)) openAppDetails()
        refreshSteps()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        ui = ActivityClientBinding.inflate(layoutInflater)
        setContentView(ui.root)
        ui.root.keepInsideBars()
        touchAttempted = savedInstanceState?.getBoolean("touchAttempted") ?: false

        ui.number.text = formatId(id)
        ui.number.contentDescription = id.toString().toList().joinToString(" ")
        ui.share.setOnClickListener {
            val text = getString(R.string.share_text, formatId(id))
            startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null))
        }
        ui.end.setOnClickListener { HelpService.endSession() }
        ui.enabled.isChecked = App.store.enabled
        ui.enabled.setOnCheckedChangeListener { _, checked ->
            if (checked != App.store.enabled) HelpService.setEnabled(this, checked)
            refreshStatus()
        }

        ClientState.connection.observe(this) { refreshStatus() }
        ClientState.activeTech.observe(this) { refreshStatus() }
        ClientState.stored.observe(this) { refreshLists() }
        ClientState.question.observe(this) { if (it != null) startActivity(Intent(this, ConsentActivity::class.java)) }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putBoolean("touchAttempted", touchAttempted)
    }

    override fun onResume() {
        super.onResume()
        HelpService.startIfEnabled(this)
        refreshSteps()
    }

    private fun refreshStatus() {
        val tech = ClientState.activeTech.value
        val status = ClientState.connection.value
        ui.end.isVisible = tech != null
        ui.share.isVisible = tech == null
        ui.tag.setBackgroundResource(if (tech != null) R.drawable.tag_active else R.drawable.tag)
        val text = when {
            tech != null -> getString(R.string.status_active, tech)
            !App.store.enabled -> getString(R.string.status_off)
            status == Status.READY -> getString(R.string.status_ready)
            status == Status.CONNECTING -> getString(R.string.status_connecting)
            else -> getString(R.string.status_waiting)
        }
        if (ui.status.text.toString() != text) ui.status.text = text
    }

    // --- Oprávnění -----------------------------------------------------------------------------

    private fun refreshSteps() {
        ui.steps.removeAllViews()
        if (Build.VERSION.SDK_INT >= 33) {
            val granted = ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
            addStep(R.string.step_notifications, R.string.step_notifications_why, granted) {
                askNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
        }

        val touch = touchEnabled()
        addStep(R.string.step_touch, R.string.step_touch_why, touch) { explainTouch() }
        // Android 13+ u aplikací mimo obchod přepínač nejdřív zamkne a pustí ho až po pokusu.
        if (!touch && touchAttempted && Build.VERSION.SDK_INT >= 33) {
            addStep(R.string.step_restricted, R.string.step_restricted_why, false) { openAppDetails() }
        }

        val unrestricted = getSystemService<PowerManager>()!!.isIgnoringBatteryOptimizations(packageName)
        addStep(R.string.step_battery, R.string.step_battery_why, unrestricted) { askBattery() }

        if (Build.MANUFACTURER.lowercase() in autostartBrands) {
            addStep(R.string.step_autostart, R.string.step_autostart_why, null) { openAppDetails() }
        }
    }

    /** done == null: stav nejde zjistit, jen připomenout. */
    private fun addStep(@StringRes title: Int, @StringRes why: Int, done: Boolean?, action: () -> Unit) {
        val row = RowStepBinding.inflate(LayoutInflater.from(this), ui.steps, true)
        row.title.setText(title)
        row.why.setText(why)
        row.why.isVisible = done != true
        row.done.isVisible = done == true
        row.action.isVisible = done != true
        row.action.setText(if (done == null) R.string.check else R.string.allow)
        row.action.contentDescription = "${row.action.text}: ${row.title.text}"
        row.action.setOnClickListener { action() }
    }

    private fun touchEnabled(): Boolean {
        val service = ComponentName(this, TouchService::class.java)
        return Settings.Secure.getString(contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES)
            .orEmpty().split(':').any { ComponentName.unflattenFromString(it) == service }
    }

    private fun explainTouch() {
        MaterialAlertDialogBuilder(this)
            .setTitle(R.string.touch_dialog_title)
            .setMessage(R.string.touch_dialog_text)
            .setPositiveButton(R.string.open_settings) { _, _ ->
                touchAttempted = true
                startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))
            }
            .setNegativeButton(R.string.not_now, null)
            .show()
    }

    @SuppressLint("BatteryLife")
    private fun askBattery() {
        val ask = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:$packageName"))
        runCatching { startActivity(ask) }.onFailure { openAppDetails() }
    }

    private fun openAppDetails() {
        startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))
    }

    // --- Technici a historie -------------------------------------------------------------------

    private fun refreshLists() {
        val peers = App.store.peers
        ui.techsEmpty.isVisible = peers.isEmpty()
        ui.techs.removeAllViews()
        for (peer in peers) {
            val row = RowLineBinding.inflate(layoutInflater, ui.techs, true)
            row.title.text = peer.name
            row.detail.text = if (peer.standing) getString(R.string.paired_standing, formatTime(peer.pairedAt))
                else getString(R.string.paired_at, formatTime(peer.pairedAt))
            row.action.setText(R.string.remove)
            row.action.contentDescription = getString(R.string.remove_who, peer.name)
            row.action.setOnClickListener {
                MaterialAlertDialogBuilder(this)
                    .setTitle(getString(R.string.remove_tech_title, peer.name))
                    .setMessage(R.string.remove_tech_text)
                    .setPositiveButton(R.string.remove) { _, _ ->
                        if (ClientState.activeTech.value == peer.name) HelpService.endSession()
                        App.store.removePeer(peer.id)
                        refreshLists()
                    }
                    .setNegativeButton(R.string.cancel, null)
                    .show()
            }
        }

        val visits = App.store.visits
        ui.visitsTitle.isVisible = visits.isNotEmpty()
        ui.visits.removeAllViews()
        for (visit in visits) {
            val row = RowLineBinding.inflate(layoutInflater, ui.visits, true)
            val minutes = ((visit.to - visit.from) / 60_000).toInt()
            row.title.text = visit.name
            row.detail.text = getString(
                R.string.visit, formatTime(visit.from),
                if (minutes == 0) getString(R.string.under_minute) else getString(R.string.minutes, minutes),
            )
            if (visit.sensitive.isNotEmpty()) row.detail.append("\n" + getString(R.string.visit_sensitive, visit.sensitive))
            row.action.isVisible = false
        }
    }

    private companion object {
        /** Značky, které aplikacím na pozadí brání ve startu a mají na to vlastní nastavení. */
        val autostartBrands = setOf("xiaomi", "redmi", "poco", "huawei", "honor", "oppo", "realme", "vivo", "oneplus")
    }
}
