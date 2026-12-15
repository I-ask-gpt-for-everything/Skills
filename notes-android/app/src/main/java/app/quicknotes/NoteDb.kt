package app.quicknotes

import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.InputStream
import java.io.OutputStream
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream

class NoteDb private constructor(ctx: Context) : SQLiteOpenHelper(ctx, "notes.db", null, 2) {

    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            """CREATE TABLE notes(
                id INTEGER PRIMARY KEY,
                title TEXT NOT NULL DEFAULT '',
                body TEXT NOT NULL DEFAULT '',
                checklist INTEGER NOT NULL DEFAULT 0,
                pinned INTEGER NOT NULL DEFAULT 0,
                color INTEGER NOT NULL DEFAULT 0,
                label TEXT NOT NULL DEFAULT '',
                created INTEGER NOT NULL,
                updated INTEGER NOT NULL,
                deleted_at INTEGER NOT NULL DEFAULT 0,
                reminder_at INTEGER NOT NULL DEFAULT 0,
                position REAL NOT NULL DEFAULT 0)"""
        )
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        if (oldVersion < 2) {
            db.execSQL("ALTER TABLE notes ADD COLUMN reminder_at INTEGER NOT NULL DEFAULT 0")
            db.execSQL("ALTER TABLE notes ADD COLUMN position REAL NOT NULL DEFAULT 0")
            // keep the old order (newest edit first)
            db.execSQL("UPDATE notes SET position = updated")
            // old checklists "[ ] x" → Markdown "- [ ] x"
            db.rawQuery("SELECT id, body FROM notes WHERE checklist = 1", null).use { c ->
                while (c.moveToNext()) {
                    val v = ContentValues().apply {
                        put("body", legacyChecklistToMarkdown(c.getString(1))); put("checklist", 0)
                    }
                    db.update("notes", v, "id=?", arrayOf(c.getLong(0).toString()))
                }
            }
        }
    }

    private fun read(c: Cursor) = Note(
        id = c.getLong(c.getColumnIndexOrThrow("id")),
        title = c.getString(c.getColumnIndexOrThrow("title")),
        body = c.getString(c.getColumnIndexOrThrow("body")),
        pinned = c.getInt(c.getColumnIndexOrThrow("pinned")) == 1,
        color = c.getInt(c.getColumnIndexOrThrow("color")),
        labels = splitLabels(c.getString(c.getColumnIndexOrThrow("label"))),
        created = c.getLong(c.getColumnIndexOrThrow("created")),
        updated = c.getLong(c.getColumnIndexOrThrow("updated")),
        deletedAt = c.getLong(c.getColumnIndexOrThrow("deleted_at")),
        reminderAt = c.getLong(c.getColumnIndexOrThrow("reminder_at")),
        position = c.getDouble(c.getColumnIndexOrThrow("position")),
    )

    fun all(): List<Note> = readableDatabase.rawQuery("SELECT * FROM notes", null).use { c ->
        val out = ArrayList<Note>(c.count)
        while (c.moveToNext()) out += read(c)
        out
    }

    fun get(id: Long): Note? =
        readableDatabase.rawQuery("SELECT * FROM notes WHERE id=?", arrayOf(id.toString())).use { c ->
            if (c.moveToFirst()) read(c) else null
        }

    fun upsert(n: Note) {
        val v = ContentValues().apply {
            put("id", n.id); put("title", n.title); put("body", n.body); put("checklist", 0)
            put("pinned", if (n.pinned) 1 else 0); put("color", n.color)
            put("label", n.labels.joinToString("\n")); put("created", n.created)
            put("updated", n.updated); put("deleted_at", n.deletedAt)
            put("reminder_at", n.reminderAt); put("position", n.position)
        }
        writableDatabase.insertWithOnConflict("notes", null, v, SQLiteDatabase.CONFLICT_REPLACE)
    }

    fun upsertAll(notes: List<Note>) {
        val db = writableDatabase
        db.beginTransaction()
        try { notes.forEach { upsert(it) }; db.setTransactionSuccessful() } finally { db.endTransaction() }
    }

    fun delete(id: Long) { writableDatabase.delete("notes", "id=?", arrayOf(id.toString())) }

    fun purgeTrash(before: Long) {
        writableDatabase.delete("notes", "deleted_at>0 AND deleted_at<?", arrayOf(before.toString()))
    }

    companion object {
        @Volatile private var instance: NoteDb? = null
        fun get(ctx: Context): NoteDb =
            instance ?: synchronized(this) { instance ?: NoteDb(ctx.applicationContext).also { instance = it } }

        fun splitLabels(s: String): List<String> = s.split('\n').map { it.trim() }.filter { it.isNotEmpty() }.distinct()
    }
}

object Backup {
    fun toJson(notes: List<Note>): String {
        val arr = JSONArray()
        notes.forEach { n ->
            arr.put(JSONObject().apply {
                put("id", n.id); put("title", n.title); put("body", n.body)
                put("pinned", n.pinned); put("color", n.color)
                put("labels", JSONArray(n.labels)); put("created", n.created); put("updated", n.updated)
                put("deletedAt", n.deletedAt); put("reminderAt", n.reminderAt); put("position", n.position)
            })
        }
        return JSONObject().put("app", "simeioseis").put("version", 2).put("notes", arr).toString(2)
    }

    fun fromJson(text: String): List<Note> {
        val arr = JSONObject(text).getJSONArray("notes")
        return (0 until arr.length()).map { i ->
            val o = arr.getJSONObject(i)
            val created = o.optLong("created", System.currentTimeMillis())
            val labels = o.optJSONArray("labels")?.let { a -> (0 until a.length()).map { a.getString(it) } }
                ?: NoteDb.splitLabels(o.optString("label"))
            val rawBody = o.optString("body")
            Note(
                id = o.optLong("id", newNoteId()), title = o.optString("title"),
                body = if (o.optBoolean("checklist")) legacyChecklistToMarkdown(rawBody) else rawBody,
                pinned = o.optBoolean("pinned"), color = o.optInt("color"), labels = labels,
                created = created, updated = o.optLong("updated", created), deletedAt = o.optLong("deletedAt"),
                reminderAt = o.optLong("reminderAt"),
                position = o.optDouble("position", o.optLong("updated", created).toDouble()),
            )
        }
    }

    /** ZIP: notes.json + att/<files>. */
    fun writeZip(out: OutputStream, notes: List<Note>, attDir: File) {
        ZipOutputStream(out).use { zip ->
            zip.putNextEntry(ZipEntry("notes.json"))
            zip.write(toJson(notes).toByteArray())
            zip.closeEntry()
            notes.flatMap { it.attachments }.distinct().forEach { name ->
                val f = File(attDir, name)
                if (f.isFile) {
                    zip.putNextEntry(ZipEntry("att/$name"))
                    f.inputStream().use { it.copyTo(zip) }
                    zip.closeEntry()
                }
            }
        }
    }

    /** Reads a ZIP (or a plain JSON backup from version 1). Attachments go to [attDir]. */
    fun read(input: InputStream, attDir: File): List<Note> {
        val bytes = input.readBytes()
        if (bytes.size < 2 || bytes[0] != 'P'.code.toByte() || bytes[1] != 'K'.code.toByte()) {
            return fromJson(bytes.decodeToString())
        }
        var notes: List<Note>? = null
        ZipInputStream(bytes.inputStream()).use { zip ->
            while (true) {
                val e = zip.nextEntry ?: break
                when {
                    e.name == "notes.json" -> notes = fromJson(zip.readBytes().decodeToString())
                    e.name.startsWith("att/") && !e.isDirectory -> {
                        val name = e.name.removePrefix("att/")
                        if (name.isNotEmpty() && !name.contains('/') && !name.contains("..")) {
                            val f = File(attDir, name)
                            if (!f.exists()) f.outputStream().use { zip.copyTo(it) }
                        }
                    }
                }
            }
        }
        return notes ?: error("no notes.json")
    }
}
