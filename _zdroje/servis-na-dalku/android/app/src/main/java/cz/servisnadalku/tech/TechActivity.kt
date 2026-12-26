package cz.servisnadalku.tech

import android.content.Intent
import android.os.Bundle
import android.view.View
import android.widget.PopupMenu
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.isVisible
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import cz.servisnadalku.App
import cz.servisnadalku.R
import cz.servisnadalku.core.Peer
import cz.servisnadalku.core.RelayClient.Status
import cz.servisnadalku.databinding.ActivityTechBinding
import cz.servisnadalku.databinding.DialogRenameBinding
import cz.servisnadalku.databinding.RowPhoneBinding
import cz.servisnadalku.formatId
import cz.servisnadalku.formatTime
import cz.servisnadalku.keepInsideBars

/** Domovská obrazovka technika: seznam spárovaných telefonů. */
class TechActivity : AppCompatActivity() {
    private lateinit var ui: ActivityTechBinding

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        ui = ActivityTechBinding.inflate(layoutInflater)
        setContentView(ui.root)
        ui.root.keepInsideBars()
        ui.add.setOnClickListener { addPhone() }
        ui.fixKey.setOnClickListener { editKey() }

        TechLink.status.observe(this) { showStatus(it) }
        TechLink.online.observe(this) { refresh() }
        TechLink.pairing.observe(this) { if (it is PairState.Done) refresh() }
        if (TechLink.pairing.value != null) addPhone()
    }

    override fun onStart() {
        super.onStart()
        TechLink.hold(this)
        refresh()
    }

    override fun onStop() {
        super.onStop()
        TechLink.release()
    }

    private fun addPhone() {
        if (supportFragmentManager.findFragmentByTag("add") == null) AddPhoneDialog().show(supportFragmentManager, "add")
    }

    private fun showStatus(status: Status) {
        ui.status.setText(
            when (status) {
                Status.READY -> R.string.tech_ready
                Status.BAD_TECH_KEY -> R.string.tech_bad_key
                Status.WAITING -> R.string.status_waiting
                else -> R.string.status_connecting
            },
        )
        ui.fixKey.isVisible = status == Status.BAD_TECH_KEY
        ui.add.isEnabled = status == Status.READY
    }

    private fun refresh() {
        val online = TechLink.online.value.orEmpty()
        val peers = App.store.peers.sortedWith(compareByDescending<Peer> { it.id in online }.thenByDescending { it.lastSeen })
        ui.empty.isVisible = peers.isEmpty()
        ui.phones.removeAllViews()
        for (peer in peers) {
            val row = RowPhoneBinding.inflate(layoutInflater, ui.phones, true)
            val isOnline = peer.id in online
            row.name.text = peer.name
            row.detail.text = if (isOnline) getString(R.string.phone_online, formatId(peer.id))
            else getString(R.string.phone_offline, formatTime(peer.lastSeen))
            row.dot.setBackgroundResource(if (isOnline) R.drawable.dot_on else R.drawable.dot_off)
            row.connect.setText(if (isOnline) R.string.connect else R.string.wait_for)
            row.connect.contentDescription = "${row.connect.text}: ${peer.name}"
            row.connect.setOnClickListener {
                startActivity(Intent(this, ViewerActivity::class.java).putExtra(ViewerActivity.EXTRA_PEER, peer.id))
            }
            row.more.contentDescription = getString(R.string.more_for, peer.name)
            row.more.setOnClickListener { showMenu(it, peer) }
        }
    }

    private fun showMenu(anchor: View, peer: Peer) {
        PopupMenu(this, anchor).apply {
            menu.add(R.string.rename).setOnMenuItemClickListener { rename(peer); true }
            menu.add(R.string.remove).setOnMenuItemClickListener { remove(peer); true }
            show()
        }
    }

    private fun rename(peer: Peer) = editText(R.string.rename, peer.name) {
        App.store.savePeer(peer.copy(name = it))
        refresh()
    }

    private fun editKey() = editText(R.string.tech_key, App.store.techKey.orEmpty()) {
        App.store.techKey = it
        TechLink.restart(this)
    }

    private fun editText(title: Int, value: String, save: (String) -> Unit) {
        val form = DialogRenameBinding.inflate(layoutInflater)
        form.input.setText(value)
        form.input.setSelection(value.length)
        MaterialAlertDialogBuilder(this)
            .setTitle(title)
            .setView(form.root)
            .setPositiveButton(R.string.save) { _, _ ->
                form.input.text.toString().trim().takeIf { it.isNotEmpty() }?.let(save)
            }
            .setNegativeButton(R.string.cancel, null)
            .show()
    }

    private fun remove(peer: Peer) {
        MaterialAlertDialogBuilder(this)
            .setTitle(getString(R.string.remove_phone_title, peer.name))
            .setMessage(R.string.remove_phone_text)
            .setPositiveButton(R.string.remove) { _, _ ->
                App.store.removePeer(peer.id)
                refresh()
            }
            .setNegativeButton(R.string.cancel, null)
            .show()
    }
}
