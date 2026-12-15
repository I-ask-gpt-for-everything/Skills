package app.quicknotes

import java.util.concurrent.atomic.AtomicLong

data class Note(
    val id: Long,
    val title: String = "",
    val body: String = "",
    val checklist: Boolean = false,
    val pinned: Boolean = false,
    val color: Int = 0,
    val label: String = "",
    val created: Long = System.currentTimeMillis(),
    val updated: Long = created,
    val deletedAt: Long = 0L,
) {
    val inTrash get() = deletedAt > 0

    val isBlank: Boolean
        get() = title.isBlank() &&
            (if (checklist) parseItems(body).all { it.text.isBlank() } else body.isBlank())

    /** Plain text, for sharing / copying. */
    fun asText(): String {
        val content = if (checklist)
            parseItems(body).filter { it.text.isNotBlank() }
                .joinToString("\n") { (if (it.checked) "☑ " else "☐ ") + it.text }
        else body
        return listOf(title.trim(), content.trim()).filter { it.isNotEmpty() }.joinToString("\n\n")
    }
}

data class CheckItem(val key: Long, val text: String, val checked: Boolean)

private val keyGen = AtomicLong(1)
fun newKey() = keyGen.getAndIncrement()

private val idGen = AtomicLong(System.currentTimeMillis() * 1000)
fun newNoteId(): Long = idGen.incrementAndGet()

/** Checklist storage format: one item per line, "[ ] text" or "[x] text". */
fun parseItems(body: String): List<CheckItem> {
    if (body.isEmpty()) return emptyList()
    return body.split('\n').map { line ->
        when {
            line.startsWith("[x] ") || line.startsWith("[X] ") -> CheckItem(newKey(), line.substring(4), true)
            line.startsWith("[ ] ") -> CheckItem(newKey(), line.substring(4), false)
            else -> CheckItem(newKey(), line, false)
        }
    }
}

fun itemsToBody(items: List<CheckItem>): String =
    items.joinToString("\n") { (if (it.checked) "[x] " else "[ ] ") + it.text.replace('\n', ' ') }

fun textToItemsBody(text: String): String =
    text.split('\n').filter { it.isNotBlank() }.joinToString("\n") { "[ ] " + it.trim() }

fun itemsBodyToText(body: String): String =
    parseItems(body).filter { it.text.isNotBlank() }.joinToString("\n") { it.text }
