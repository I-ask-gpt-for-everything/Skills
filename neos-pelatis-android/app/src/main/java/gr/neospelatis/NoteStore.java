package gr.neospelatis;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/** Keeps the notes in a JSON file inside the app's private storage (on the phone only). */
public final class NoteStore {
    private static final String FILE = "notes.json";

    private NoteStore() {}

    /** All notes, newest first. */
    public static synchronized List<Note> all(Context ctx) {
        List<Note> out = new ArrayList<>();
        File f = new File(ctx.getFilesDir(), FILE);
        if (!f.exists()) return out;
        try (FileInputStream in = new FileInputStream(f)) {
            byte[] buf = new byte[(int) f.length()];
            int off = 0;
            while (off < buf.length) {
                int r = in.read(buf, off, buf.length - off);
                if (r < 0) break;
                off += r;
            }
            JSONArray arr = new JSONArray(new String(buf, 0, off, StandardCharsets.UTF_8));
            for (int i = 0; i < arr.length(); i++) out.add(Note.fromJson(arr.getJSONObject(i)));
        } catch (Exception ignored) {
        }
        out.sort((a, b) -> Long.compare(b.updated, a.updated));
        return out;
    }

    private static void write(Context ctx, List<Note> notes) {
        try {
            JSONArray arr = new JSONArray();
            for (Note n : notes) arr.put(n.toJson());
            File dir = ctx.getFilesDir();
            File tmp = new File(dir, FILE + ".tmp");
            try (FileOutputStream out = new FileOutputStream(tmp)) {
                out.write(arr.toString().getBytes(StandardCharsets.UTF_8));
                out.getFD().sync();
            }
            //noinspection ResultOfMethodCallIgnored
            tmp.renameTo(new File(dir, FILE));
        } catch (Exception ignored) {
        }
    }

    public static synchronized void put(Context ctx, Note note) {
        List<Note> notes = all(ctx);
        long now = System.currentTimeMillis();
        if (note.id == 0) {
            note.id = now;
            note.created = now;
        }
        note.updated = now;
        boolean replaced = false;
        for (int i = 0; i < notes.size(); i++) {
            if (notes.get(i).id == note.id) {
                notes.set(i, note);
                replaced = true;
                break;
            }
        }
        if (!replaced) notes.add(note);
        write(ctx, notes);
    }

    public static synchronized void delete(Context ctx, long id) {
        List<Note> notes = all(ctx);
        notes.removeIf(n -> n.id == id);
        write(ctx, notes);
    }

    /** Most recent note for the same phone number, or null. */
    public static synchronized Note findByNumber(Context ctx, String number) {
        String key = key(number);
        if (key.length() < 6) return null;
        for (Note n : all(ctx)) {
            if (key.equals(key(n.number))) return n;
        }
        return null;
    }

    /** Last 10 digits: matches 69xxxxxxxx with +3069xxxxxxxx. */
    static String key(String number) {
        if (number == null) return "";
        String d = number.replaceAll("[^0-9]", "");
        return d.length() > 10 ? d.substring(d.length() - 10) : d;
    }
}
