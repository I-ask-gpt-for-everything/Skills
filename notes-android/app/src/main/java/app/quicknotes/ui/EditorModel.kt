package app.quicknotes.ui

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.input.TextFieldValue
import app.quicknotes.Block
import app.quicknotes.Format
import app.quicknotes.Note
import app.quicknotes.newKey
import app.quicknotes.parseBlocks
import app.quicknotes.serializeBlocks

/** Where to put the cursor: block [key] at [pos] (-1 = end). For tables [pos] is the cell index. */
data class FocusReq(val key: Long, val pos: Int = -1, val stamp: Long = System.nanoTime())

/** The blocks of the note being edited. Text and checklist blocks keep their cursor in [values]. */
class EditorModel(note: Note) {
    val blocks = mutableStateListOf<Block>()
    val values = mutableStateMapOf<Long, TextFieldValue>()
    var focused by mutableStateOf<Long?>(null)
    var lastFocused: Long? = null
    var focusRequest by mutableStateOf<FocusReq?>(null)
    var onChange: () -> Unit = {}

    init {
        parseBlocks(note.body).forEach { add(it) }
        if (blocks.isEmpty()) add(Block.Text(newKey(), ""))
    }

    fun body() = serializeBlocks(blocks)
    fun index(key: Long) = blocks.indexOfFirst { it.key == key }

    private fun add(b: Block, at: Int = blocks.size) {
        blocks.add(at, b)
        track(b)
    }

    private fun track(b: Block) {
        when (b) {
            is Block.Text -> values[b.key] = TextFieldValue(b.text, TextRange(b.text.length))
            is Block.Check -> values[b.key] = TextFieldValue(b.text, TextRange(b.text.length))
            else -> {}
        }
    }

    private fun replaceAt(i: Int, with: List<Block>) {
        val old = blocks.removeAt(i)
        if (with.none { it.key == old.key }) values.remove(old.key)
        blocks.addAll(i, with)
        with.forEach { track(it) }
    }

    fun onFocus(key: Long, focused: Boolean) {
        if (focused) { this.focused = key; lastFocused = key } else if (this.focused == key) this.focused = null
    }

    // ---------- text ----------

    fun onText(key: Long, v: TextFieldValue) {
        val i = index(key)
        if (i < 0) return
        val old = values[key] ?: TextFieldValue("")
        when (val b = blocks[i]) {
            is Block.Text -> {
                var nv = v
                if (v.text.length == old.text.length + 1 && v.selection.collapsed) {
                    val p = v.selection.start - 1
                    if (p >= 0 && v.text[p] == '\n' && v.text.removeRange(p, p + 1) == old.text) nv = Format.continueList(v, p)
                }
                values[key] = nv
                if (nv.text != b.text) { blocks[i] = b.copy(text = nv.text); onChange() }
            }
            is Block.Check -> {
                if ('\n' in v.text) { splitCheck(i, b, v.text); return }
                values[key] = v
                if (v.text != b.text) { blocks[i] = b.copy(text = v.text); onChange() }
            }
            else -> {}
        }
    }

    /** Formatting-bar command on the focused block. */
    fun format(f: (TextFieldValue) -> TextFieldValue) {
        val k = focused ?: lastFocused ?: return
        val i = index(k)
        if (i < 0) return
        val v = values[k] ?: return
        val nv = f(v)
        values[k] = nv
        when (val b = blocks[i]) {
            is Block.Text -> blocks[i] = b.copy(text = nv.text)
            is Block.Check -> blocks[i] = b.copy(text = nv.text.replace('\n', ' '))
            else -> {}
        }
        onChange()
    }

    fun focusedBlock(): Block? = (focused ?: lastFocused)?.let { k -> blocks.firstOrNull { it.key == k } }

    // ---------- checklist ----------

    private fun splitCheck(i: Int, b: Block.Check, text: String) {
        val parts = text.split('\n')
        if (b.text.isEmpty() && parts.all { it.isEmpty() }) {
            // Enter on an empty item ends the list
            val t = Block.Text(b.key, "")
            replaceAt(i, listOf(t))
            focusRequest = FocusReq(t.key)
            onChange(); return
        }
        blocks[i] = b.copy(text = parts.first())
        values[b.key] = TextFieldValue(parts.first(), TextRange(parts.first().length))
        val added = parts.drop(1).map { Block.Check(newKey(), it, false) }
        added.forEachIndexed { j, c -> add(c, i + 1 + j) }
        added.lastOrNull()?.let { focusRequest = FocusReq(it.key, 0) }
        onChange()
    }

    fun setChecked(key: Long, checked: Boolean) {
        val i = index(key)
        (blocks.getOrNull(i) as? Block.Check)?.let { blocks[i] = it.copy(checked = checked); onChange() }
    }

    fun addCheckAfter(key: Long) {
        val i = index(key)
        val c = Block.Check(newKey(), "", false)
        add(c, i + 1)
        focusRequest = FocusReq(c.key)
        onChange()
    }

    /** ☑ on the format bar: text lines ⇄ checklist items. */
    fun toggleChecklist() {
        val k = focused ?: lastFocused ?: return
        val i = index(k)
        when (val b = blocks.getOrNull(i)) {
            is Block.Check -> {
                val t = Block.Text(b.key, b.text)
                replaceAt(i, listOf(t))
                focusRequest = FocusReq(t.key)
            }
            is Block.Text -> {
                val v = values[k] ?: return
                val lines = v.text.split('\n')
                val r = Format.selectedLines(v)
                val before = lines.subList(0, r.first)
                val mid = lines.subList(r.first, r.last + 1)
                val after = lines.subList(r.last + 1, lines.size)
                val checks = mid.map { Block.Check(newKey(), Format.stripListMarker(it), false) }
                val repl = buildList {
                    if (before.isNotEmpty()) add(Block.Text(b.key, before.joinToString("\n")))
                    addAll(checks)
                    if (after.isNotEmpty()) add(Block.Text(newKey(), after.joinToString("\n")))
                }
                replaceAt(i, repl)
                focusRequest = FocusReq(checks.last().key)
            }
            else -> return
        }
        onChange()
    }

    fun deleteBlock(key: Long) {
        val i = index(key)
        if (i < 0) return
        blocks.removeAt(i)
        values.remove(key)
        if (blocks.isEmpty()) add(Block.Text(newKey(), ""))
        blocks.take(i).lastOrNull { it is Block.Text || it is Block.Check }?.let { focusRequest = FocusReq(it.key) }
        onChange()
    }

    // ---------- insert / move ----------

    /** Inserts after block [anchor]; inside a text block it is split at [pos]. */
    fun insert(newBlocks: List<Block>, anchor: Long?, pos: Int?) {
        if (newBlocks.isEmpty()) return
        val i = anchor?.let { index(it) } ?: -1
        if (i < 0) {
            val last = blocks.lastOrNull()
            if (blocks.size == 1 && last is Block.Text && last.text.isEmpty()) replaceAt(0, newBlocks)
            else newBlocks.forEach { add(it) }
        } else when (val b = blocks[i]) {
            is Block.Text -> {
                val text = values[b.key]?.text ?: b.text
                val c = (pos ?: text.length).coerceIn(0, text.length)
                val before = text.substring(0, c).removeSuffix("\n")
                val after = text.substring(c).removePrefix("\n")
                replaceAt(i, buildList {
                    if (before.isNotEmpty()) add(Block.Text(b.key, before))
                    addAll(newBlocks)
                    if (after.isNotEmpty()) add(Block.Text(newKey(), after))
                })
            }
            else -> newBlocks.forEachIndexed { j, nb -> add(nb, i + 1 + j) }
        }
        when (val first = newBlocks.first()) {
            is Block.Check, is Block.Text -> focusRequest = FocusReq(first.key)
            is Block.Table -> focusRequest = FocusReq(first.key, 0)
            else -> {}
        }
        onChange()
    }

    fun move(from: Int, to: Int) {
        if (from == to || from !in blocks.indices || to !in blocks.indices) return
        blocks.add(to, blocks.removeAt(from))
        onChange()
    }

    /** Tap on the empty space under the note: continue writing at the end. */
    fun focusEnd() {
        val last = blocks.lastOrNull()
        if (last is Block.Text) focusRequest = FocusReq(last.key)
        else {
            val t = Block.Text(newKey(), "")
            add(t)
            focusRequest = FocusReq(t.key)
        }
    }

    // ---------- tables ----------

    private fun table(key: Long, f: (List<List<String>>) -> List<List<String>>) {
        val i = index(key)
        (blocks.getOrNull(i) as? Block.Table)?.let { blocks[i] = it.copy(rows = f(it.rows)); onChange() }
    }

    fun setCell(key: Long, r: Int, c: Int, text: String) = table(key) { rows ->
        rows.mapIndexed { ri, row -> if (ri != r) row else row.mapIndexed { ci, v -> if (ci == c) text else v } }
    }

    fun addRow(key: Long, after: Int) = table(key) { rows ->
        val cols = rows.firstOrNull()?.size ?: 1
        rows.toMutableList().apply { add((after + 1).coerceIn(0, size), List(cols) { "" }) }
    }

    fun addCol(key: Long, after: Int) = table(key) { rows ->
        rows.map { it.toMutableList().apply { add((after + 1).coerceIn(0, size), "") } }
    }

    fun deleteRow(key: Long, r: Int) = table(key) { rows ->
        if (rows.size <= 1) rows else rows.filterIndexed { i, _ -> i != r }
    }

    fun deleteCol(key: Long, c: Int) = table(key) { rows ->
        if ((rows.firstOrNull()?.size ?: 0) <= 1) rows else rows.map { it.filterIndexed { i, _ -> i != c } }
    }
}
