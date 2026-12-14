package gr.neospelatis;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.provider.CalendarContract;

import java.util.ArrayList;
import java.util.List;
import java.util.TimeZone;

/** Writes appointments straight into the phone's calendar, with a reminder. */
public final class CalendarHelper {
    static final long DURATION_MS = 60 * 60 * 1000L;

    private CalendarHelper() {}

    public static final class Cal {
        public long id;
        public String name;
        public String account;
        public boolean primary;
    }

    static boolean allowed(Context ctx) {
        return ctx.checkSelfPermission(Manifest.permission.WRITE_CALENDAR) == PackageManager.PERMISSION_GRANTED
                && ctx.checkSelfPermission(Manifest.permission.READ_CALENDAR) == PackageManager.PERMISSION_GRANTED;
    }

    /** Calendars the user can write to. */
    static List<Cal> writable(Context ctx) {
        List<Cal> out = new ArrayList<>();
        if (!allowed(ctx)) return out;
        String[] proj = {CalendarContract.Calendars._ID, CalendarContract.Calendars.CALENDAR_DISPLAY_NAME,
                CalendarContract.Calendars.ACCOUNT_NAME, CalendarContract.Calendars.IS_PRIMARY,
                CalendarContract.Calendars.ACCOUNT_TYPE};
        String sel = CalendarContract.Calendars.VISIBLE + "=1 AND "
                + CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL + ">=" + CalendarContract.Calendars.CAL_ACCESS_CONTRIBUTOR;
        try (Cursor c = ctx.getContentResolver().query(CalendarContract.Calendars.CONTENT_URI, proj, sel, null, null)) {
            while (c != null && c.moveToNext()) {
                Cal k = new Cal();
                k.id = c.getLong(0);
                k.name = c.getString(1);
                k.account = c.getString(2);
                k.primary = c.getInt(3) == 1 && "com.google".equals(c.getString(4));
                out.add(k);
            }
        } catch (Exception ignored) {
        }
        return out;
    }

    /** The calendar chosen in settings, else the main Google calendar, else the first writable one. */
    static long chosen(Context ctx) {
        SharedPreferences sp = ctx.getSharedPreferences(CallReceiver.SETTINGS, Context.MODE_PRIVATE);
        long want = sp.getLong("calendarId", -1);
        List<Cal> cals = writable(ctx);
        for (Cal k : cals) if (k.id == want) return k.id;
        for (Cal k : cals) if (k.primary) return k.id;
        return cals.isEmpty() ? -1 : cals.get(0).id;
    }

    static String chosenName(Context ctx) {
        long id = chosen(ctx);
        for (Cal k : writable(ctx)) if (k.id == id) return k.name;
        return null;
    }

    static int reminderMinutes(Context ctx) {
        return ctx.getSharedPreferences(CallReceiver.SETTINGS, Context.MODE_PRIVATE).getInt("reminderMin", 60);
    }

    static String title(Note n) {
        String who = !n.name.isEmpty() ? n.name : !n.number.isEmpty() ? n.number : "πελάτης";
        return "Ραντεβού: " + who;
    }

    static String description(Note n) {
        StringBuilder sb = new StringBuilder();
        if (!n.number.isEmpty()) sb.append("Τηλ: ").append(n.number).append('\n');
        if (!n.note.isEmpty()) sb.append(n.note).append('\n');
        sb.append("(από την εφαρμογή Νέος Πελάτης)");
        return sb.toString();
    }

    /** Creates or moves the event for this note. Returns the event id, or 0 on failure. */
    static long save(Context ctx, Note n) {
        if (!allowed(ctx) || n.apptStart == 0) return 0;
        ContentResolver cr = ctx.getContentResolver();
        ContentValues v = new ContentValues();
        v.put(CalendarContract.Events.DTSTART, n.apptStart);
        v.put(CalendarContract.Events.DTEND, n.apptStart + DURATION_MS);
        v.put(CalendarContract.Events.TITLE, title(n));
        v.put(CalendarContract.Events.EVENT_LOCATION, n.address);
        v.put(CalendarContract.Events.DESCRIPTION, description(n));
        try {
            if (n.apptEventId != 0) {
                Uri u = ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, n.apptEventId);
                if (cr.update(u, v, null, null) > 0) return n.apptEventId;
            }
            long cal = chosen(ctx);
            if (cal < 0) return 0;
            v.put(CalendarContract.Events.CALENDAR_ID, cal);
            v.put(CalendarContract.Events.EVENT_TIMEZONE, TimeZone.getDefault().getID());
            v.put(CalendarContract.Events.HAS_ALARM, 1);
            Uri u = cr.insert(CalendarContract.Events.CONTENT_URI, v);
            if (u == null) return 0;
            long id = ContentUris.parseId(u);
            ContentValues r = new ContentValues();
            r.put(CalendarContract.Reminders.EVENT_ID, id);
            r.put(CalendarContract.Reminders.MINUTES, reminderMinutes(ctx));
            r.put(CalendarContract.Reminders.METHOD, CalendarContract.Reminders.METHOD_ALERT);
            cr.insert(CalendarContract.Reminders.CONTENT_URI, r);
            return id;
        } catch (Exception ex) {
            return 0;
        }
    }

    static void delete(Context ctx, long eventId) {
        if (eventId == 0 || !allowed(ctx)) return;
        try {
            ctx.getContentResolver().delete(
                    ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, eventId), null, null);
        } catch (Exception ignored) {
        }
    }

    static Uri eventUri(long eventId) {
        return ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, eventId);
    }
}
