package app.quicknotes

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import org.json.JSONArray
import org.json.JSONObject

class NoteDb(ctx: Context) : SQLiteOpenHelper(ctx, "notes.db", null, 1) {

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
                deleted_at INTEGER NOT NULL DEFAULT 0)"""
        )
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {}

    fun all(): List<Note> = readableDatabase.rawQuery("SELECT * FROM notes", null).use { c ->
        val out = ArrayList<Note>(c.count)
        while (c.moveToNext()) {
            out += Note(
                id = c.getLong(0), title = c.getString(1), body = c.getString(2),
                checklist = c.getInt(3) == 1, pinned = c.getInt(4) == 1, color = c.getInt(5),
                label = c.getString(6), created = c.getLong(7), updated = c.getLong(8),
                deletedAt = c.getLong(9),
            )
        }
        out
    }

    fun upsert(n: Note) {
        val v = ContentValues().apply {
            put("id", n.id); put("title", n.title); put("body", n.body)
            put("checklist", if (n.checklist) 1 else 0); put("pinned", if (n.pinned) 1 else 0)
            put("color", n.color); put("label", n.label); put("created", n.created)
            put("updated", n.updated); put("deleted_at", n.deletedAt)
        }
        writableDatabase.insertWithOnConflict("notes", null, v, SQLiteDatabase.CONFLICT_REPLACE)
    }

    fun upsertAll(notes: List<Note>) {
        val db = writableDatabase
        db.beginTransaction()
        try { notes.forEach { upsert(it) }; db.setTransactionSuccessful() } finally { db.endTransaction() }
    }

    fun delete(id: Long) { writableDatabase.delete("notes", "id=?", arrayOf(id.toString())) }

    /** Removes notes that have been in the trash since before [before]. Returns their ids. */
    fun purgeTrash(before: Long) {
        writableDatabase.delete("notes", "deleted_at>0 AND deleted_at<?", arrayOf(before.toString()))
    }
}

object Backup {
    fun toJson(notes: List<Note>): String {
        val arr = JSONArray()
        notes.forEach { n ->
            arr.put(JSONObject().apply {
                put("id", n.id); put("title", n.title); put("body", n.body)
                put("checklist", n.checklist); put("pinned", n.pinned); put("color", n.color)
                put("label", n.label); put("created", n.created); put("updated", n.updated)
                put("deletedAt", n.deletedAt)
            })
        }
        return JSONObject().put("app", "simeioseis").put("version", 1).put("notes", arr).toString(2)
    }

    fun fromJson(text: String): List<Note> {
        val arr = JSONObject(text).getJSONArray("notes")
        return (0 until arr.length()).map { i ->
            val o = arr.getJSONObject(i)
            val created = o.optLong("created", System.currentTimeMillis())
            Note(
                id = o.optLong("id", newNoteId()), title = o.optString("title"), body = o.optString("body"),
                checklist = o.optBoolean("checklist"), pinned = o.optBoolean("pinned"),
                color = o.optInt("color"), label = o.optString("label"), created = created,
                updated = o.optLong("updated", created), deletedAt = o.optLong("deletedAt"),
            )
        }
    }
}
