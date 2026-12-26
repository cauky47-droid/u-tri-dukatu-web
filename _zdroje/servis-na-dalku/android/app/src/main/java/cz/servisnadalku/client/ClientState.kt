package cz.servisnadalku.client

import androidx.lifecycle.MutableLiveData
import cz.servisnadalku.core.RelayClient

/** Na co se klienta právě ptáme. */
sealed interface Question {
    val techName: String
    val viaClaude: Boolean

    data class Pair(override val techName: String, override val viaClaude: Boolean, val code: String) : Question
    data class Session(override val techName: String, override val viaClaude: Boolean) : Question
}

/** Stav klientské části pro obrazovky; mění ho jen HelpService. */
object ClientState {
    val connection = MutableLiveData(RelayClient.Status.OFF)
    val question = MutableLiveData<Question?>()
    /** Jméno technika, který teď vidí obrazovku. */
    val activeTech = MutableLiveData<String?>()
    /** Změnil se seznam techniků nebo historie. */
    val stored = MutableLiveData(Unit)
}
