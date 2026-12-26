package cz.servisnadalku.client

import android.content.Context
import android.content.Intent
import android.graphics.Rect
import android.os.Handler
import android.os.Looper
import android.view.accessibility.AccessibilityNodeInfo
import org.json.JSONArray
import org.json.JSONObject
import java.text.Normalizer

/**
 * Plní pokyny Claude během potvrzeného spojení. Po každém odpoví, co je na obrazovce.
 * Do políček s heslem nepíše: heslo by zůstalo v historii chatu, zadá ho člověk.
 */
class AgentControl(
    private val context: Context,
    private val streamer: Streamer,
    private val reply: (id: Int, image: ByteArray?, result: JSONObject) -> Unit,
) {
    private val main = Handler(Looper.getMainLooper())
    private val reader = ScreenReader()

    private class Refused(message: String) : Exception(message)

    fun perform(command: JSONObject) {
        val id = command.getInt("id")
        val action = command.getString("a")
        val problem = try {
            if (action != "look" && action != "wait") act(action, command)
            null
        } catch (e: Refused) {
            e.message
        }
        val delay = when {
            action == "wait" -> command.optLong("ms").coerceIn(0, 15_000)
            action == "look" || problem != null -> 0L
            action == "open" -> 2000L
            else -> SETTLE
        }
        main.postDelayed({ report(id, problem) }, delay)
    }

    fun stop() = main.removeCallbacksAndMessages(null)

    private fun report(id: Int, problem: String?) {
        val result = JSONObject().put("k", "done").put("id", id)
        problem?.let { result.put("error", it) }
        val touch = TouchService.instance
        if (touch == null) {
            result.put("note", "Klient v aplikaci nepovolil „Ovládání technikem“. Vidíš jen snímek a ovládat telefon nejde.")
            return streamer.snapshot { reply(id, it, result) }
        }
        touch.sensitiveApp()?.let {
            result.put("note", "Pozor, je otevřené: $it. Na telefonu se kvůli tomu ukázalo upozornění.")
        }
        val root = touch.rootInActiveWindow
        if (root != null) {
            result.put("app", SensitiveApps.labelOf(context, root.packageName?.toString().orEmpty()))
                .put("lines", JSONArray(reader.read(root)))
        }
        streamer.snapshot { reply(id, it, result) }
    }

    private fun act(action: String, command: JSONObject) {
        val touch = TouchService.instance ?: throw Refused("Klient nepovolil ovládání technikem.")
        when (action) {
            "tap" -> tap(touch, command)
            "swipe" -> swipe(touch, command.getString("dir"))
            "type" -> type(touch, command)
            "press" -> touch.press(command.getString("key"))
            "open" -> open(touch, command.getString("name"))
            else -> throw Refused("Neznámý pokyn.")
        }
    }

    private fun tap(touch: TouchService, command: JSONObject) {
        val long = command.optBoolean("long")
        if (!command.has("n")) {
            return touch.tapAt(command.getDouble("x") / 1000, command.getDouble("y") / 1000, long)
        }
        val node = element(command)
        val click = if (long) AccessibilityNodeInfo.ACTION_LONG_CLICK else AccessibilityNodeInfo.ACTION_CLICK
        if (!node.performAction(click)) {
            val box = Rect().also(node::getBoundsInScreen)
            val (width, height) = touch.screenSize()
            touch.tapAt(box.exactCenterX() / width.toDouble(), box.exactCenterY() / height.toDouble(), long)
        }
    }

    private fun element(command: JSONObject): AccessibilityNodeInfo {
        val node = reader.element(command.getInt("n"))
        if (node == null || !node.refresh()) throw Refused("Tenhle prvek už na obrazovce není. Vyber podle nové obrazovky.")
        return node
    }

    private fun swipe(touch: TouchService, direction: String) {
        val points = when (direction) {
            "down" -> listOf(0.5, 0.72, 0.5, 0.28)
            "up" -> listOf(0.5, 0.28, 0.5, 0.72)
            "left" -> listOf(0.85, 0.5, 0.15, 0.5)
            else -> listOf(0.15, 0.5, 0.85, 0.5)
        }
        touch.play(JSONArray().put(JSONObject().put("t", 0).put("d", 350).put("p", JSONArray(points))))
    }

    private fun type(touch: TouchService, command: JSONObject) {
        val field = if (command.has("n")) element(command) else touch.focusedField()
        if (field == null || !field.isEditable) throw Refused("Nikde není kurzor. Klepni nejdřív do textového pole.")
        if (field.isPassword) throw Refused("Heslo zadá ten, kdo má telefon v ruce. Řekni o něj technikovi a pak zavolej wait.")
        val text = command.getString("text")
        if (!field.isFocused) field.performAction(AccessibilityNodeInfo.ACTION_CLICK)
        if (command.optBoolean("replace")) touch.setText(field, text) else touch.insert(field, text)
        if (command.optBoolean("enter")) main.postDelayed({ touch.press("enter") }, 400)
    }

    private fun open(touch: TouchService, name: String) {
        val launcher = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val manager = context.packageManager
        val apps = manager.queryIntentActivities(launcher, 0)
            .map { it.loadLabel(manager).toString() to it.activityInfo.packageName }
            .sortedBy { it.first }
        val wanted = simplify(name)
        val (label, id) = apps.find { simplify(it.first) == wanted } ?: apps.find { wanted in simplify(it.first) }
            ?: throw Refused("Aplikace „$name“ tu není. Nainstalované: ${apps.joinToString(", ") { it.first }}")
        val intent = manager.getLaunchIntentForPackage(id) ?: throw Refused("Aplikaci $label nejde otevřít.")
        touch.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    /** Bez diakritiky a velikosti písmen, ať „nastaveni“ najde Nastavení. */
    private fun simplify(text: String) =
        Normalizer.normalize(text.trim().lowercase(), Normalizer.Form.NFD).replace(Regex("\\p{M}+"), "")

    private companion object {
        const val SETTLE = 1000L
    }
}
