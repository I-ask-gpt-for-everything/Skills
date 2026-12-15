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
    private val ctx: Context get() = getApplication()
    private val db = NoteDb.get(app)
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

    /** Id of a note that was just created: the editor puts the cursor in it. */
    var freshId by mutableStateOf<Long?>(null); private set

    private val pending = mutableMapOf<Long, Job>()
    private var widgetJob: Job? = null
    private var openWhenLoaded: Long? = null

    init {
        viewModelScope.launch {
            val all = withContext(io) {
                db.purgeTrash(System.currentTimeMillis() - TRASH_DAYS * DAY)
                db.all()
            }
            val known = all.map { it.id }.toSet()
            notes = all + notes.filter { it.id !in known }
            loaded = true
            openWhenLoaded?.let { open(it); openWhenLoaded = null }
            withContext(Dispatchers.IO) {
                Reminders.rescheduleAll(ctx, all)
                Attachments.cleanup(ctx, all.flatMap { it.attachments }.toSet())
            }
        }
    }

    val labels: List<String>
        get() = notes.asSequence().filter { !it.inTrash }.flatMap { it.labels }
            .distinct().sortedBy { it.lowercase() }.toList()

    fun note(id: Long?) = notes.firstOrNull { it.id == id }

    fun toggleGrid() { grid = !grid; prefs.edit().putBoolean("grid", grid).apply() }

    // ---------- create / open / close ----------

    private fun topPosition() = maxOf(System.currentTimeMillis().toDouble(), (notes.maxOfOrNull { it.position } ?: 0.0) + 1)

    fun newNote(checklist: Boolean = false, text: String = "", title: String = "", blocks: List<Block> = emptyList()) {
        closeEditor()
        val body = buildList {
            if (text.isNotBlank()) add(Block.Text(newKey(), text.trim()))
            addAll(blocks)
            if (checklist) add(Block.Check(newKey(), "", false))
        }.let(::serializeBlocks)
        val n = Note(
            id = newNoteId(), title = title, body = body, position = topPosition(),
            labels = listOfNotNull(labelFilter.takeIf { !showTrash }),
        )
        notes = notes + n
        showTrash = false
        freshId = n.id
        editingId = n.id
        if (!n.isBlank) save(n, 0)
    }

    /** Shared images / files from another app. */
    fun newNoteFromShare(uris: List<Uri>, text: String, title: String) {
        viewModelScope.launch {
            val blocks = uris.mapNotNull { Attachments.import(ctx, it) }
            if (blocks.isEmpty() && text.isBlank() && title.isBlank()) { snack = Snack("Δεν ήταν δυνατή η εισαγωγή"); return@launch }
            newNote(text = text, title = title, blocks = blocks)
        }
    }

    fun open(id: Long) {
        if (!loaded) { openWhenLoaded = id; return }
        val n = note(id) ?: return
        closeEditor()
        if (n.inTrash) { showTrash = true; return }
        freshId = null
        editingId = id
    }

    fun closeEditor() {
        val id = editingId ?: return
        editingId = null
        freshId = null
        val n = note(id) ?: return
        if (n.isBlank) deleteForever(id) else flush(id)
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

    fun togglePin(id: Long) = edit(id, touch = false) { it.copy(pinned = !it.pinned, position = topPosition()) }
    fun setColor(id: Long, c: Int) = edit(id, touch = false) { it.copy(color = c) }
    fun setLabels(id: Long, l: List<String>) =
        edit(id, touch = false) { it.copy(labels = l.map { s -> s.trim() }.filter { s -> s.isNotEmpty() }.distinct()) }

    fun setReminder(id: Long, at: Long) {
        edit(id, touch = false) { it.copy(reminderAt = at) }
        note(id)?.let { n -> if (at > 0) Reminders.schedule(ctx, n) else Reminders.cancel(ctx, id) }
        if (at > 0) snack = Snack("Υπενθύμιση: " + Reminders.label(at))
    }

    fun duplicate(id: Long) {
        val n = note(id) ?: return
        val now = System.currentTimeMillis()
        val copy = n.copy(id = newNoteId(), pinned = false, created = now, updated = now, reminderAt = 0, position = topPosition())
        notes = notes + copy
        save(copy, 0)
        snack = Snack("Δημιουργήθηκε αντίγραφο")
    }

    /** Drag & drop in the list: put [fromId] where [toId] is. */
    fun move(fromId: Long, toId: Long) {
        val a = note(fromId) ?: return
        val b = note(toId) ?: return
        if (a.pinned != b.pinned || a.inTrash || b.inTrash || a.id == b.id) return
        val group = notes.filter { !it.inTrash && it.pinned == a.pinned }.sortedByDescending { it.position }
        val down = group.indexOf(a) < group.indexOf(b)
        val rest = group.filter { it.id != a.id }
        val at = rest.indexOf(b) + if (down) 1 else 0
        val prev = rest.getOrNull(at - 1)?.position
        val next = rest.getOrNull(at)?.position
        val pos = when {
            prev == null && next == null -> a.position
            prev == null -> next!! + 1
            next == null -> prev - 1
            else -> (prev + next) / 2
        }
        if (prev != null && next != null && prev - next < 1e-6) {
            // positions got too close: spread the whole group out again
            val ordered = rest.toMutableList().apply { add(at, a) }
            val top = ordered.first().position
            val newPos = ordered.mapIndexed { i, n -> n.id to top - i }.toMap()
            notes = notes.map { n -> newPos[n.id]?.let { n.copy(position = it) } ?: n }
            ordered.forEach { save(note(it.id)!!) }
            return
        }
        edit(fromId, touch = false) { it.copy(position = pos) }
    }

    // ---------- trash ----------

    fun trash(id: Long) {
        if (editingId == id) { editingId = null; freshId = null }
        val n = note(id) ?: return
        if (n.isBlank) { deleteForever(id); return }
        edit(id, touch = false) { it.copy(deletedAt = System.currentTimeMillis(), pinned = false) }
        Reminders.cancel(ctx, id)
        flush(id)
        snack = Snack("Μεταφέρθηκε στον κάδο", undoId = id)
    }

    fun restore(id: Long) {
        edit(id, touch = false) { it.copy(deletedAt = 0) }
        note(id)?.let { Reminders.schedule(ctx, it) }
        flush(id)
    }

    fun deleteForever(id: Long) {
        pending.remove(id)?.cancel()
        Reminders.cancel(ctx, id)
        notes = notes.filter { it.id != id }
        viewModelScope.launch(io) { db.delete(id) }
        refreshWidget()
    }

    fun emptyTrash() {
        notes.filter { it.inTrash }.map { it.id }.forEach { deleteForever(it) }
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
            refreshWidget()
        }
    }

    private fun flush(id: Long) {
        pending.remove(id)?.cancel()
        val n = note(id) ?: return
        if (n.isBlank) return
        viewModelScope.launch(io) { db.upsert(n) }
        refreshWidget()
    }

    private fun refreshWidget() {
        widgetJob?.cancel()
        widgetJob = viewModelScope.launch {
            delay(1200)
            withContext(io) { }   // wait for queued writes
            NotesWidget.refresh(ctx)
        }
    }

    /** Called when the app goes to the background: write everything now. */
    fun flushAll() { pending.keys.toList().forEach { flush(it) } }

    // ---------- backup ----------

    fun export(uri: Uri) {
        flushAll()
        val snapshot = notes.filter { !it.isBlank }
        viewModelScope.launch {
            val ok = withContext(Dispatchers.IO) {
                runCatching {
                    ctx.contentResolver.openOutputStream(uri, "wt")!!.use {
                        Backup.writeZip(it, snapshot, Attachments.dir(ctx))
                    }
                }.isSuccess
            }
            snack = Snack(if (ok) "Εξήχθησαν ${snapshot.size} σημειώσεις" else "Η εξαγωγή απέτυχε")
        }
    }

    fun import(uri: Uri) {
        viewModelScope.launch {
            val imported = withContext(Dispatchers.IO) {
                runCatching {
                    ctx.contentResolver.openInputStream(uri)!!.use { Backup.read(it, Attachments.dir(ctx)) }
                        .also { db.upsertAll(it) }
                }.getOrNull()
            }
            if (imported == null) { snack = Snack("Μη έγκυρο αρχείο αντιγράφου"); return@launch }
            val ids = imported.map { it.id }.toSet()
            notes = notes.filter { it.id !in ids } + imported
            Reminders.rescheduleAll(ctx, imported)
            refreshWidget()
            snack = Snack("Εισήχθησαν ${imported.size} σημειώσεις")
        }
    }

    companion object {
        const val DAY = 24L * 60 * 60 * 1000
        const val TRASH_DAYS = 30L
    }
}
