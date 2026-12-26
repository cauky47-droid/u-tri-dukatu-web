package cz.servisnadalku.client

import androidx.lifecycle.MutableLiveData
import cz.servisnadalku.core.RelayClient

/** Na co se klienta právě ptáme. */
sealed interface Question {
    val techName: String

    data class Pair(override val techName: String, val code: String) : Question
    data class Session(override val techName: String) : Question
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
