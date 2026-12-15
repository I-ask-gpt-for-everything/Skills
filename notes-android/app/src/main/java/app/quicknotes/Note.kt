package app.quicknotes

import java.text.Normalizer
import java.util.Locale
import java.util.concurrent.atomic.AtomicLong

/**
 * A note. The body is Markdown, one block after another:
 *  - plain text with **bold**, *italic*, __underline__, ~~strike~~, # headings, - bullets, 1. numbers
 *  - checklist items:  "- [ ] text" / "- [x] text"
 *  - images:           "![name](att:file.jpg)"
 *  - files:            "[name](att:file.pdf)"
 *  - tables:           GitHub pipe tables
 */
data class Note(
    val id: Long,
    val title: String = "",
    val body: String = "",
    val pinned: Boolean = false,
    val color: Int = 0,
    val labels: List<String> = emptyList(),
    val created: Long = System.currentTimeMillis(),
    val updated: Long = created,
    val deletedAt: Long = 0L,
    val reminderAt: Long = 0L,
    val position: Double = created.toDouble(),
) {
    val inTrash get() = deletedAt > 0

    val blocks: List<Block> by lazy { parseBlocks(body) }

    val isBlank: Boolean get() = title.isBlank() && blocks.all { it.isEmpty }

    val attachments: List<String>
        get() = blocks.mapNotNull {
            when (it) { is Block.Image -> it.file; is Block.File -> it.file; else -> null }
        }

    /** Plain text, for sharing / copying / the widget. */
    fun asText(): String =
        listOf(title.trim(), blocksToPlain(blocks).trim()).filter { it.isNotEmpty() }.joinToString("\n\n")

    /** Folded text used by search (no accents, no case). */
    val searchText: String by lazy {
        fold(title + "\n" + blocksToPlain(blocks) + "\n" + labels.joinToString(" "))
    }
}

sealed class Block {
    abstract val key: Long
    open val isEmpty: Boolean get() = false

    data class Text(override val key: Long, val text: String) : Block() {
        override val isEmpty get() = text.isBlank()
    }
    data class Check(override val key: Long, val text: String, val checked: Boolean) : Block() {
        override val isEmpty get() = text.isBlank()
    }
    data class Image(override val key: Long, val file: String, val name: String) : Block()
    data class File(override val key: Long, val file: String, val name: String) : Block()
    data class Table(override val key: Long, val rows: List<List<String>>) : Block() {
        override val isEmpty get() = rows.all { r -> r.all { it.isBlank() } }
    }
}

private val keyGen = AtomicLong(1)
fun newKey() = keyGen.getAndIncrement()

private val idGen = AtomicLong(System.currentTimeMillis() * 1000)
fun newNoteId(): Long = idGen.incrementAndGet()

// ---------------- parsing / serialising ----------------

private val checkRe = Regex("""^\s*[-*] \[([ xX])\](?: (.*))?$""")
private val imageRe = Regex("""^!\[([^\]\n]*)\]\(att:([^)\s]+)\)\s*$""")
private val fileRe = Regex("""^\[([^\]\n]*)\]\(att:([^)\s]+)\)\s*$""")
private val tableSepRe = Regex("""^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$""")

fun parseBlocks(body: String): List<Block> {
    if (body.isEmpty()) return emptyList()
    val lines = body.split('\n')
    val out = ArrayList<Block>()
    val text = StringBuilder()
    var hasText = false
    fun flush() {
        if (hasText) { out += Block.Text(newKey(), text.toString()); text.clear(); hasText = false }
    }
    var i = 0
    while (i < lines.size) {
        val l = lines[i]
        val check = checkRe.matchEntire(l)
        val img = if (check == null) imageRe.matchEntire(l) else null
        val file = if (check == null && img == null) fileRe.matchEntire(l) else null
        when {
            check != null -> {
                flush(); out += Block.Check(newKey(), check.groupValues[2], check.groupValues[1] != " "); i++
            }
            img != null -> { flush(); out += Block.Image(newKey(), img.groupValues[2], img.groupValues[1]); i++ }
            file != null -> { flush(); out += Block.File(newKey(), file.groupValues[2], file.groupValues[1]); i++ }
            l.trimStart().startsWith("|") && i + 1 < lines.size && tableSepRe.matches(lines[i + 1]) -> {
                flush()
                val rows = mutableListOf(splitRow(l))
                i += 2
                while (i < lines.size && lines[i].trimStart().startsWith("|")) { rows += splitRow(lines[i]); i++ }
                val cols = rows.maxOf { it.size }
                out += Block.Table(newKey(), rows.map { r -> r + List(cols - r.size) { "" } })
            }
            else -> {
                if (hasText) text.append('\n')
                text.append(l); hasText = true; i++
            }
        }
    }
    flush()
    return out
}

private fun splitRow(line: String): List<String> {
    var s = line.trim()
    if (s.startsWith("|")) s = s.substring(1)
    if (s.endsWith("|") && !s.endsWith("\\|")) s = s.dropLast(1)
    val cells = ArrayList<String>()
    val cur = StringBuilder()
    var j = 0
    while (j < s.length) {
        val c = s[j]
        if (c == '\\' && j + 1 < s.length && s[j + 1] == '|') { cur.append('|'); j += 2; continue }
        if (c == '|') { cells += cur.toString().trim(); cur.clear() } else cur.append(c)
        j++
    }
    cells += cur.toString().trim()
    return cells
}

private fun cell(s: String) = s.replace("\n", " ").replace("|", "\\|").trim()

fun cleanName(s: String) = s.replace(Regex("""[\[\]()\n\r]"""), " ").trim().ifEmpty { "αρχείο" }

fun serializeBlocks(blocks: List<Block>): String = blocks.joinToString("\n") { b ->
    when (b) {
        is Block.Text -> b.text
        is Block.Check -> (if (b.checked) "- [x] " else "- [ ] ") + b.text.replace('\n', ' ')
        is Block.Image -> "![${cleanName(b.name)}](att:${b.file})"
        is Block.File -> "[${cleanName(b.name)}](att:${b.file})"
        is Block.Table -> {
            val rows = b.rows.ifEmpty { listOf(listOf("")) }
            val head = "| " + rows[0].joinToString(" | ") { cell(it) } + " |"
            val sep = "|" + rows[0].joinToString("|") { " --- " } + "|"
            (listOf(head, sep) + rows.drop(1).map { r -> "| " + r.joinToString(" | ") { cell(it) } + " |" })
                .joinToString("\n")
        }
    }
}

fun blocksToPlain(blocks: List<Block>): String = blocks.joinToString("\n") { b ->
    when (b) {
        is Block.Text -> Md.plain(b.text)
        is Block.Check -> (if (b.checked) "☑ " else "☐ ") + Md.plain(b.text)
        is Block.Image -> "🖼 " + b.name
        is Block.File -> "📎 " + b.name
        is Block.Table -> b.rows.joinToString("\n") { it.joinToString(" | ") }
    }
}

/** Old (v1) checklist notes stored "[ ] text" lines. */
fun legacyChecklistToMarkdown(body: String): String =
    body.split('\n').joinToString("\n") { l ->
        when {
            l.startsWith("[x] ") || l.startsWith("[X] ") -> "- [x] " + l.substring(4)
            l.startsWith("[ ] ") -> "- [ ] " + l.substring(4)
            else -> "- [ ] $l"
        }
    }

// ---------------- search ----------------

private val marks = Regex("\\p{Mn}+")
private val greek = Locale.forLanguageTag("el")

/** "Σημείωση" → "σημειωση": no accents, lower case, final sigma = sigma. */
fun fold(s: String): String =
    marks.replace(Normalizer.normalize(s, Normalizer.Form.NFD), "").lowercase(greek).replace('ς', 'σ')
