package cz.servisnadalku.tech

import android.app.Dialog
import android.content.DialogInterface
import android.os.Bundle
import androidx.core.view.isVisible
import androidx.fragment.app.DialogFragment
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import cz.servisnadalku.R
import cz.servisnadalku.databinding.DialogAddPhoneBinding

/** Spárování nového telefonu: číslo od klienta, pak porovnání kódu po telefonu. */
class AddPhoneDialog : DialogFragment() {
    private lateinit var ui: DialogAddPhoneBinding

    override fun onCreateDialog(savedInstanceState: Bundle?): Dialog {
        ui = DialogAddPhoneBinding.inflate(layoutInflater)
        ui.go.setOnClickListener { submit() }
        ui.close.setOnClickListener { dismiss() }
        TechLink.pairing.observe(this, ::show)
        return MaterialAlertDialogBuilder(requireContext()).setView(ui.root).create()
            .apply { setCanceledOnTouchOutside(false) }
    }

    private fun submit() {
        val id = ui.idInput.text.toString().filter(Char::isDigit)
        val label = ui.labelInput.text.toString().trim()
        ui.idField.error = getString(R.string.id_error).takeIf { id.length != 9 }
        ui.labelField.error = getString(R.string.required).takeIf { label.isEmpty() }
        if (id.length == 9 && label.isNotEmpty()) TechLink.startPairing(id.toInt(), label)
    }

    private fun show(state: PairState?) {
        val form = state == null || state is PairState.Offline || state is PairState.Declined || state is PairState.Busy
        ui.form.isVisible = form
        ui.go.isVisible = form
        ui.code.isVisible = state is PairState.Compare
        ui.progress.isVisible = state is PairState.Waiting || state is PairState.Compare
        ui.close.setText(if (state is PairState.Done) R.string.done else R.string.cancel)
        ui.title.setText(
            when (state) {
                is PairState.Waiting -> R.string.add_waiting
                is PairState.Compare -> R.string.add_compare
                is PairState.Done -> R.string.add_done
                else -> R.string.add_phone
            },
        )
        ui.text.text = when (state) {
            null -> getString(R.string.add_text)
            is PairState.Waiting -> getString(R.string.add_waiting_text)
            is PairState.Compare -> {
                ui.code.text = state.code.chunked(3).joinToString("\u00A0")
                getString(R.string.add_compare_text)
            }
            is PairState.Done -> getString(R.string.add_done_text, state.peer.name)
            is PairState.Offline -> getString(R.string.add_offline)
            is PairState.Declined -> getString(R.string.add_declined)
            is PairState.Busy -> getString(R.string.add_busy)
        }
    }

    override fun onDismiss(dialog: DialogInterface) {
        super.onDismiss(dialog)
        if (activity?.isChangingConfigurations != true) TechLink.cancelPairing()
    }
}
