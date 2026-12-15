package app.quicknotes

import android.app.Application
import android.content.Context
import android.net.Uri
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

data class Snack(val text: String, val undoId: Long? = null, val stamp: Long = System.nanoTime())

class NotesViewModel(app: Application) : AndroidViewModel(app) {
    private val db = NoteDb(app)
    @OptIn(kotlinx.coroutines.ExperimentalCoroutinesApi::class)
    private val io = Dispatchers.IO.limitedParallelism(1)
    private val prefs = app.getSharedPreferences("prefs", Context.MODE_PRIVATE)

    var notes by mutableStateOf<List<Note>>(emptyList()); private set
    var loaded by mutableStateOf(false); private set

    var grid by mutableStateOf(prefs.getBoolean("grid", true)); private set
    var query by mutableStateOf("")
    var labelFilter by mutableStateOf<String?>(null)
    var showTrash by mutableStateOf(false)
    var editingId by mutableStateOf<Long?>(null); private set
    var snack by mutableStateOf<Snack?>(null)

    /** Id of a note that was just created and is still empty: opens the keyboard on the body. */
    var freshId by mutableStateOf<Long?>(null); private set

    private val pending = mutableMapOf<Long, Job>()

    init {
        viewModelScope.launch {
            val all = withContext(io) {
                db.purgeTrash(System.currentTimeMillis() - TRASH_DAYS * DAY)
                db.all()
            }
            val known = all.map { it.id }.toSet()
            notes = all + notes.filter { it.id !in known }
            loaded = true
        }
    }

    val labels: List<String>
        get() = notes.asSequence().filter { !it.inTrash && it.label.isNotBlank() }
            .map { it.label }.distinct().sortedBy { it.lowercase() }.toList()

    fun note(id: Long?) = notes.firstOrNull { it.id == id }

    fun toggleGrid() { grid = !grid; prefs.edit().putBoolean("grid", grid).apply() }

    // ---------- create / open / close ----------

    fun newNote(checklist: Boolean = false, text: String = "", title: String = "") {
        closeEditor()
        val body = if (checklist) (if (text.isBlank()) "[ ] " else textToItemsBody(text)) else text
        val n = Note(
            id = newNoteId(), title = title, body = body, checklist = checklist,
            label = if (showTrash) "" else labelFilter.orEmpty(),
        )
        notes = notes + n
        showTrash = false
        freshId = n.id
        editingId = n.id
        if (!n.isBlank) save(n, 0)
    }

    fun open(id: Long) { freshId = null; editingId = id }

    fun closeEditor() {
        val id = editingId ?: return
        editingId = null
        freshId = null
        val n = note(id) ?: return
        if (n.isBlank) {
            pending.remove(id)?.cancel()
            notes = notes.filter { it.id != id }
            viewModelScope.launch(io) { db.delete(id) }
        } else flush(id)
    }

    // ---------- edit ----------

    /** Applies [change] to the note with [id] and saves it (debounced). */
    fun edit(id: Long, touch: Boolean = true, change: (Note) -> Note) {
        var saved: Note? = null
        notes = notes.map {
            if (it.id == id) change(it).let { c -> if (touch) c.copy(updated = System.currentTimeMillis()) else c }
                .also { c -> saved = c } else it
        }
        saved?.let { if (!it.isBlank) save(it) }
    }

    fun togglePin(id: Long) = edit(id, touch = false) { it.copy(pinned = !it.pinned) }
    fun setColor(id: Long, c: Int) = edit(id, touch = false) { it.copy(color = c) }
    fun setLabel(id: Long, l: String) = edit(id, touch = false) { it.copy(label = l.trim()) }

    fun toggleChecklist(id: Long) = edit(id) {
        if (it.checklist) it.copy(checklist = false, body = itemsBodyToText(it.body))
        else it.copy(checklist = true, body = textToItemsBody(it.body).ifEmpty { "[ ] " })
    }

    fun duplicate(id: Long) {
        val n = note(id) ?: return
        val now = System.currentTimeMillis()
        val copy = n.copy(id = newNoteId(), pinned = false, created = now, updated = now)
        notes = notes + copy
        save(copy, 0)
        snack = Snack("Δημιουργήθηκε αντίγραφο")
    }

    // ---------- trash ----------

    fun trash(id: Long) {
        if (editingId == id) { editingId = null; freshId = null }
        val n = note(id) ?: return
        if (n.isBlank) { deleteForever(id); return }
        edit(id, touch = false) { it.copy(deletedAt = System.currentTimeMillis(), pinned = false) }
        flush(id)
        snack = Snack("Μεταφέρθηκε στον κάδο", undoId = id)
    }

    fun restore(id: Long) {
        edit(id, touch = false) { it.copy(deletedAt = 0) }
        flush(id)
    }

    fun deleteForever(id: Long) {
        pending.remove(id)?.cancel()
        notes = notes.filter { it.id != id }
        viewModelScope.launch(io) { db.delete(id) }
    }

    fun emptyTrash() {
        val ids = notes.filter { it.inTrash }.map { it.id }
        ids.forEach { deleteForever(it) }
        snack = Snack("Ο κάδος άδειασε")
    }

    // ---------- persistence ----------

    private fun save(n: Note, delayMs: Long = 400) {
        pending.remove(n.id)?.cancel()
        pending[n.id] = viewModelScope.launch {
            if (delayMs > 0) delay(delayMs)
            val latest = note(n.id) ?: return@launch
            withContext(io) { db.upsert(latest) }
            pending.remove(n.id)
        }
    }

    private fun flush(id: Long) {
        pending.remove(id)?.cancel()
        val n = note(id) ?: return
        if (n.isBlank) return
        viewModelScope.launch(io) { db.upsert(n) }
    }

    /** Called when the app goes to the background: write everything now. */
    fun flushAll() { pending.keys.toList().forEach { flush(it) } }

    // ---------- backup ----------

    fun export(uri: Uri) {
        flushAll()
        val ctx = getApplication<Application>()
        val snapshot = notes.filter { !it.isBlank }
        viewModelScope.launch {
            val ok = withContext(Dispatchers.IO) {
                runCatching {
                    ctx.contentResolver.openOutputStream(uri, "wt")!!.use {
                        it.write(Backup.toJson(snapshot).toByteArray())
                    }
                }.isSuccess
            }
            snack = Snack(if (ok) "Εξήχθησαν ${snapshot.size} σημειώσεις" else "Η εξαγωγή απέτυχε")
        }
    }

    fun import(uri: Uri) {
        val ctx = getApplication<Application>()
        viewModelScope.launch {
            val imported = withContext(Dispatchers.IO) {
                runCatching {
                    val text = ctx.contentResolver.openInputStream(uri)!!.use { it.readBytes().decodeToString() }
                    Backup.fromJson(text).also { db.upsertAll(it) }
                }.getOrNull()
            }
            if (imported == null) { snack = Snack("Μη έγκυρο αρχείο αντιγράφου"); return@launch }
            val ids = imported.map { it.id }.toSet()
            notes = notes.filter { it.id !in ids } + imported
            snack = Snack("Εισήχθησαν ${imported.size} σημειώσεις")
        }
    }

    companion object {
        const val DAY = 24L * 60 * 60 * 1000
        const val TRASH_DAYS = 30L
    }
}
