package cz.servisnadalku.client

import android.content.Context
import android.view.accessibility.AccessibilityNodeInfo

/**
 * Pozná banku, peněženku nebo správce hesel, aby na ně telefon klienta upozornil.
 * Rozhoduje podle názvu, balíčku a u prohlížečů podle adresy, takže úplná jistota to není.
 */
object SensitiveApps {
    private val packages = Regex(
        "bank|wallet|paypal|\\.spay|revolut|number26|transferwise|coinbase|binance|trezor|" +
            "^cz\\.(csas|csob|kb|rb|fio|moneta|unicredit|creditas|partners)|inmite\\.prj\\.kb|" +
            "authenticator|bitwarden|lastpass|onepassword|agilebits|dashlane|keepass|enpass|proton\\.android\\.pass",
        RegexOption.IGNORE_CASE,
    )
    private val labels = Regex("bank|peněženka|wallet|smart klíč|kb klíč|authenticator|správce hesel|password", RegexOption.IGNORE_CASE)
    private val sites = Regex(
        "(^|[./])([a-z0-9-]*bank[a-z0-9-]*|csas|csob|kb|rb|fio|moneta|mojebanka|george|creditas|paypal|revolut|wise)\\.(cz|sk|com|eu|cloud)",
        RegexOption.IGNORE_CASE,
    )
    private val addressBars = mapOf(
        "com.android.chrome" to "url_bar",
        "com.brave.browser" to "url_bar",
        "com.microsoft.emmx" to "url_bar",
        "com.sec.android.app.sbrowser" to "location_bar_edit_text",
        "org.mozilla.firefox" to "mozac_browser_toolbar_url_view",
    )

    /** Čím klienta upozornit, nebo null, když nejde o nic citlivého. */
    fun nameOf(context: Context, root: AccessibilityNodeInfo): String? {
        val id = root.packageName?.toString() ?: return null
        val label = labelOf(context, id)
        if (packages.containsMatchIn(id) || labels.containsMatchIn(label)) return label
        val bar = addressBars[id] ?: return null
        val address = root.findAccessibilityNodeInfosByViewId("$id:id/$bar").firstOrNull()?.text?.toString() ?: return null
        val host = address.substringAfter("://").substringBefore('/')
        return host.takeIf { sites.containsMatchIn(it) }
    }

    fun labelOf(context: Context, packageName: String): String = runCatching {
        context.packageManager.run { getApplicationLabel(getApplicationInfo(packageName, 0)).toString() }
    }.getOrDefault(packageName)
}
