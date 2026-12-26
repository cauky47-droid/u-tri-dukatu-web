package cz.servisnadalku.client

import android.view.accessibility.AccessibilityNodeInfo

/** Převede obrazovku na očíslovaný seznam prvků. Hesla do něj nikdy nedává. */
class ScreenReader {
    private val targets = ArrayList<AccessibilityNodeInfo>()

    /** Prvek podle čísla z posledního [read]. */
    fun element(number: Int): AccessibilityNodeInfo? = targets.getOrNull(number - 1)

    fun read(root: AccessibilityNodeInfo): List<String> {
        targets.clear()
        val lines = ArrayList<String>()
        visit(root, lines, insideTarget = false)
        return lines
    }

    private fun visit(node: AccessibilityNodeInfo, lines: MutableList<String>, insideTarget: Boolean) {
        if (lines.size >= MAX_LINES || !node.isVisibleToUser) return
        val target = node.isClickable || node.isEditable || node.isCheckable || node.isLongClickable
        if (target) {
            targets.add(node)
            lines.add("[${targets.size}] ${describe(node)}")
        } else if (!insideTarget) {
            label(node)?.let { lines.add(it) }
        }
        // Text uvnitř tlačítka už je v jeho popisu, dál se hledají jen další ovládací prvky.
        node.children().forEach { visit(it, lines, insideTarget || target) }
    }

    private fun describe(node: AccessibilityNodeInfo): String {
        val type = node.className?.toString().orEmpty()
        val kind = when {
            node.isPassword -> return "pole s heslem, vyplní ho člověk"
            node.isEditable -> "pole"
            node.isCheckable -> "přepínač"
            type.endsWith("Button") -> "tlačítko"
            else -> "položka"
        }
        val name = label(node) ?: ArrayList<String>().also { innerText(node, it) }.joinToString(", ").take(MAX_TEXT)
        val state = listOfNotNull(
            (if (node.isChecked) "zapnuto" else "vypnuto").takeIf { node.isCheckable },
            "vybráno".takeIf { node.isSelected },
            "je v něm kurzor".takeIf { node.isEditable && node.isFocused },
            "neaktivní".takeIf { !node.isEnabled },
        )
        return kind + (if (name.isBlank()) " bez popisku" else " „$name“") +
            if (state.isEmpty()) "" else state.joinToString(", ", " (", ")")
    }

    private fun label(node: AccessibilityNodeInfo): String? {
        if (node.isPassword) return null
        val text = node.text?.takeIf { it.isNotBlank() } ?: node.contentDescription
        return text?.toString()?.replace(whitespace, " ")?.trim()?.take(MAX_TEXT)?.ifEmpty { null }
    }

    private fun innerText(node: AccessibilityNodeInfo, out: MutableList<String>) {
        node.children().filter { it.isVisibleToUser && out.size < 8 }.forEach { child ->
            label(child)?.let(out::add) ?: innerText(child, out)
        }
    }

    private fun AccessibilityNodeInfo.children() = (0 until childCount).mapNotNull(::getChild)

    private companion object {
        const val MAX_LINES = 200
        const val MAX_TEXT = 200
        val whitespace = Regex("\\s+")
    }
}
