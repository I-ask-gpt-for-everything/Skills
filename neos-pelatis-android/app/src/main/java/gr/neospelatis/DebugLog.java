package gr.neospelatis;

import android.content.Context;

import java.io.File;
import java.io.FileOutputStream;
import java.io.RandomAccessFile;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** A short on-phone diary of what the app saw and decided, to find out why a screen did not open. */
final class DebugLog {
    private static final String FILE = "log.txt";
    private static final int MAX = 48 * 1024;

    private DebugLog() {}

    static synchronized void add(Context ctx, String msg) {
        try {
            File f = new File(ctx.getFilesDir(), FILE);
            if (f.length() > MAX) {
                byte[] tail = new byte[MAX / 2];
                try (RandomAccessFile r = new RandomAccessFile(f, "r")) {
                    r.seek(f.length() - tail.length);
                    r.readFully(tail);
                }
                try (FileOutputStream o = new FileOutputStream(f, false)) {
                    o.write(tail);
                }
            }
            String line = new SimpleDateFormat("dd/MM HH:mm:ss", Locale.US).format(new Date()) + "  " + msg + "\n";
            try (FileOutputStream o = new FileOutputStream(f, true)) {
                o.write(line.getBytes(StandardCharsets.UTF_8));
            }
        } catch (Exception ignored) {
        }
    }

    /** The last lines, newest first. */
    static synchronized String tail(Context ctx, int lines) {
        try {
            File f = new File(ctx.getFilesDir(), FILE);
            if (!f.exists()) return "(άδειο — δεν έχει καταγραφεί καμία κλήση)";
            byte[] b = java.nio.file.Files.readAllBytes(f.toPath());
            String[] all = new String(b, StandardCharsets.UTF_8).split("\n");
            StringBuilder sb = new StringBuilder();
            for (int i = all.length - 1, n = 0; i >= 0 && n < lines; i--, n++) sb.append(all[i]).append('\n');
            return sb.toString();
        } catch (Exception ex) {
            return "(σφάλμα ανάγνωσης)";
        }
    }

    static synchronized void clear(Context ctx) {
        //noinspection ResultOfMethodCallIgnored
        new File(ctx.getFilesDir(), FILE).delete();
    }

    /** Last 4 digits only, so a shared log does not carry full numbers. */
    static String mask(String number) {
        if (number == null || number.isEmpty()) return "(χωρίς αριθμό)";
        String d = number.replaceAll("[^0-9]", "");
        return d.length() <= 4 ? "…" + d : "…" + d.substring(d.length() - 4);
    }
}
