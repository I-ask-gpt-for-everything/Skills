package gr.neospelatis;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.PixelFormat;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.provider.CallLog;
import android.provider.ContactsContract;
import android.provider.Settings;
import android.telephony.TelephonyManager;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.TextView;

/**
 * Watches the phone state. When a call that was actually connected ends and the
 * number is not in the contacts, it opens the voice-note screen.
 */
public class CallReceiver extends BroadcastReceiver {
    static final String STATE_PREFS = "callstate";
    static final String SETTINGS = "settings";
    static final String CHANNEL = "calls";
    static final int NOTIF_ID = 1;

    /** How the note is taken (chosen in settings). */
    static final String MODE_VOICE_AFTER = "voice_after";   // after the call, asks out loud
    static final String MODE_FORM_DURING = "form_during";   // during the call, silent form to type into
    static final String MODE_FORM_AFTER = "form_after";     // after the call, silent form

    static String mode(Context ctx) {
        return ctx.getSharedPreferences(SETTINGS, Context.MODE_PRIVATE).getString("mode", MODE_VOICE_AFTER);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (!TelephonyManager.ACTION_PHONE_STATE_CHANGED.equals(intent.getAction())) return;
        String state = intent.getStringExtra(TelephonyManager.EXTRA_STATE);
        if (state == null) return;
        @SuppressWarnings("deprecation")
        String num = intent.getStringExtra(TelephonyManager.EXTRA_INCOMING_NUMBER);
        boolean hasNum = num != null && !num.isEmpty();

        SharedPreferences sp = ctx.getSharedPreferences(STATE_PREFS, Context.MODE_PRIVATE);
        String last = sp.getString("state", TelephonyManager.EXTRA_STATE_IDLE);
        SharedPreferences.Editor e = sp.edit();
        DebugLog.add(ctx, "κλήση: " + last + " → " + state + (hasNum ? " " + DebugLog.mask(num) : ""));

        // Android sends every change twice (with and without the number): only the first counts.
        if (state.equals(last)) {
            if (hasNum) e.putString("num", num).commit();
            return;
        }
        e.putString("state", state);
        long now = System.currentTimeMillis();

        if (TelephonyManager.EXTRA_STATE_RINGING.equals(state)) {
            e.putBoolean("incoming", true).putBoolean("connected", false).putBoolean("shown", false).putLong("started", now);
            e.putString("num", hasNum ? num : "");
        } else if (TelephonyManager.EXTRA_STATE_OFFHOOK.equals(state)) {
            boolean answered = TelephonyManager.EXTRA_STATE_RINGING.equals(last);
            if (TelephonyManager.EXTRA_STATE_IDLE.equals(last)) {
                e.putBoolean("incoming", false).putBoolean("shown", false).putLong("started", now);
                e.putString("num", hasNum ? num : "");
            } else if (hasNum) {
                e.putString("num", num);
            }
            e.putBoolean("connected", true);
            if (answered && MODE_FORM_DURING.equals(mode(ctx))
                    && ctx.getSharedPreferences(SETTINGS, Context.MODE_PRIVATE).getBoolean("enabled", true)) {
                e.putBoolean("shown", true).commit();
                onCallAnswered(ctx, hasNum ? num : sp.getString("num", ""));
                return;
            }
        } else { // IDLE: the call is over
            boolean connected = sp.getBoolean("connected", false) && !sp.getBoolean("shown", false);
            boolean incoming = sp.getBoolean("incoming", false);
            String stored = sp.getString("num", "");
            long started = sp.getLong("started", now);
            e.putBoolean("connected", false).commit();
            if (connected) onCallEnded(ctx, incoming, stored, started);
            else if (TelephonyManager.EXTRA_STATE_RINGING.equals(last)) DebugLog.add(ctx, "αναπάντητη — δεν ανοίγει τίποτα");
            else if (sp.getBoolean("shown", false)) DebugLog.add(ctx, "τέλος κλήσης — η φόρμα είχε ήδη ανοίξει");
            return;
        }
        e.commit();
    }

    /** Incoming call just answered, "form during the call" mode: open the silent form now. */
    private void onCallAnswered(Context ctx, String num) {
        final PendingResult pr = goAsync();
        final Context app = ctx.getApplicationContext();
        new Thread(() -> {
            String number = num == null ? "" : num;
            String who = number.isEmpty() || contactsToo(app) ? null : contactInfo(app, number);
            if (who != null) {
                DebugLog.add(app, "σήκωσες γνωστή επαφή " + who + " — τίποτα");
                pr.finish();
                return;
            }
            DebugLog.add(app, "σήκωσες άγνωστο " + DebugLog.mask(number) + " — ανοίγω φόρμα");
            new Handler(Looper.getMainLooper()).post(() -> launch(app, number, "in", true, pr));
        }).start();
    }

    private void onCallEnded(Context ctx, boolean incoming, String storedNum, long started) {
        SharedPreferences settings = ctx.getSharedPreferences(SETTINGS, Context.MODE_PRIVATE);
        if (!settings.getBoolean("enabled", true)) {
            DebugLog.add(ctx, "τέλος κλήσης — η εφαρμογή είναι απενεργοποιημένη στις ρυθμίσεις");
            return;
        }
        if (!incoming && !settings.getBoolean("outgoing", false)) {
            DebugLog.add(ctx, "τέλος εξερχόμενης — οι εξερχόμενες είναι κλειστές στις ρυθμίσεις");
            return;
        }

        final PendingResult pr = goAsync();
        final Context app = ctx.getApplicationContext();
        new Thread(() -> {
            String number = storedNum;
            try {
                String fromLog = null;
                // The call log entry is written a moment after the call ends.
                for (int i = 0; i < 4 && fromLog == null; i++) {
                    Thread.sleep(800);
                    fromLog = lastCallNumber(app, started);
                }
                if (fromLog != null) number = fromLog;
                if (number == null) number = "";
                DebugLog.add(app, "τέλος κλήσης, αριθμός " + DebugLog.mask(number)
                        + (fromLog != null ? " (από αρχείο κλήσεων)" : " (χωρίς αρχείο κλήσεων)"));
                String who = number.isEmpty() || contactsToo(app) ? null : contactInfo(app, number);
                if (who != null) {
                    DebugLog.add(app, "είναι στις επαφές: " + who + " — τίποτα");
                    pr.finish();
                    return;
                }
            } catch (Exception ex) {
                DebugLog.add(app, "σφάλμα: " + ex);
            }
            final String n = number;
            boolean silent = !MODE_VOICE_AFTER.equals(mode(app));
            new Handler(Looper.getMainLooper()).post(() -> launch(app, n, incoming ? "in" : "out", silent, pr));
        }).start();
    }

    /** Number of the most recent call-log entry, if it belongs to the call that just ended. */
    static String lastCallNumber(Context ctx, long started) {
        if (ctx.checkSelfPermission(Manifest.permission.READ_CALL_LOG) != PackageManager.PERMISSION_GRANTED) return null;
        try (Cursor c = ctx.getContentResolver().query(CallLog.Calls.CONTENT_URI,
                new String[]{CallLog.Calls.NUMBER, CallLog.Calls.DATE},
                null, null, CallLog.Calls.DATE + " DESC")) {
            if (c != null && c.moveToFirst()) {
                long date = c.getLong(1);
                if (date >= started - 10_000) {
                    String num = c.getString(0);
                    return num == null ? "" : num;
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    /** Setting "also for numbers in my contacts" (handy for testing with someone you know). */
    static boolean contactsToo(Context ctx) {
        return ctx.getSharedPreferences(SETTINGS, Context.MODE_PRIVATE).getBoolean("contactsToo", false);
    }

    /**
     * Null if the number is not in the contacts; otherwise a short description of the matching contact
     * for the log: first letter of the name and where the contact comes from (Google, SIM, WhatsApp, …).
     */
    static String contactInfo(Context ctx, String number) {
        if (ctx.checkSelfPermission(Manifest.permission.READ_CONTACTS) != PackageManager.PERMISSION_GRANTED) return null;
        Uri uri = Uri.withAppendedPath(ContactsContract.PhoneLookup.CONTENT_FILTER_URI, Uri.encode(number));
        try (Cursor c = ctx.getContentResolver().query(uri,
                new String[]{ContactsContract.PhoneLookup._ID, ContactsContract.PhoneLookup.DISPLAY_NAME,
                        ContactsContract.PhoneLookup.NUMBER}, null, null, null)) {
            if (c == null || !c.moveToFirst()) return null;
            long id = c.getLong(0);
            String name = c.getString(1);
            String saved = c.getString(2);
            StringBuilder sb = new StringBuilder("«");
            sb.append(name == null || name.isEmpty() ? "?" : name.substring(0, 1)).append("…»");
            sb.append(" αποθηκευμένος ως ").append(DebugLog.mask(saved));
            try (Cursor r = ctx.getContentResolver().query(ContactsContract.RawContacts.CONTENT_URI,
                    new String[]{ContactsContract.RawContacts.ACCOUNT_TYPE},
                    ContactsContract.RawContacts.CONTACT_ID + "=?", new String[]{String.valueOf(id)}, null)) {
                java.util.Set<String> types = new java.util.TreeSet<>();
                while (r != null && r.moveToNext()) types.add(r.getString(0) == null ? "τοπική" : r.getString(0));
                if (!types.isEmpty()) sb.append(" ").append(types);
            } catch (Exception ignored) {
            }
            return sb.toString();
        } catch (Exception ex) {
            return null;
        }
    }

    static boolean isContact(Context ctx, String number) {
        if (ctx.checkSelfPermission(Manifest.permission.READ_CONTACTS) != PackageManager.PERMISSION_GRANTED) return false;
        Uri uri = Uri.withAppendedPath(ContactsContract.PhoneLookup.CONTENT_FILTER_URI, Uri.encode(number));
        try (Cursor c = ctx.getContentResolver().query(uri,
                new String[]{ContactsContract.PhoneLookup._ID}, null, null, null)) {
            return c != null && c.moveToFirst();
        } catch (Exception ex) {
            return false;
        }
    }

    /** Opens the note screen from the background; also used by the test button (pr = null). */
    static void launch(Context ctx, String number, String type, boolean silent, PendingResult pr) {
        Intent a = new Intent(ctx, VoiceNoteActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP)
                .putExtra(VoiceNoteActivity.EXTRA_NUMBER, number)
                .putExtra(VoiceNoteActivity.EXTRA_TYPE, type)
                .putExtra(VoiceNoteActivity.EXTRA_SILENT, silent);

        boolean overlay = Settings.canDrawOverlays(ctx);
        boolean fullScreen = canFullScreen(ctx);
        DebugLog.add(ctx, "άνοιγμα (" + (silent ? "φόρμα" : "φωνή") + "): πάνω από εφαρμογές=" + (overlay ? "ναι" : "όχι")
                + ", πλήρης οθόνη=" + (fullScreen ? "ναι" : "όχι"));

        // The notification goes first: with full-screen permission it opens the screen by itself on a
        // locked phone, otherwise it stays at the top to be tapped. The screen removes it when it opens.
        notifyFallback(ctx, a);

        Handler h = new Handler(Looper.getMainLooper());
        if (overlay) {
            // Android 15 lets an app open a screen from the background only while one of its
            // overlay windows is visible: show a short banner, open the screen, remove the banner.
            View banner = showBanner(ctx);
            try {
                ctx.startActivity(a);
            } catch (Exception ex) {
                DebugLog.add(ctx, "σφάλμα ανοίγματος: " + ex);
            }
            h.postDelayed(() -> {
                removeBanner(ctx, banner);
                if (pr != null) pr.finish();
            }, 2500);
        } else {
            try {
                ctx.startActivity(a); // usually blocked by Android without the overlay permission
            } catch (Exception ex) {
                DebugLog.add(ctx, "σφάλμα ανοίγματος: " + ex);
            }
            if (pr != null) pr.finish();
        }
    }

    static boolean canFullScreen(Context ctx) {
        if (android.os.Build.VERSION.SDK_INT < 34) return true;
        try {
            return ctx.getSystemService(NotificationManager.class).canUseFullScreenIntent();
        } catch (Exception ex) {
            return false;
        }
    }

    private static View showBanner(Context ctx) {
        try {
            WindowManager wm = ctx.getSystemService(WindowManager.class);
            TextView tv = new TextView(ctx);
            tv.setText("📞 Σημείωση κλήσης…");
            tv.setTextSize(18);
            tv.setTextColor(0xFFFFFFFF);
            tv.setBackgroundColor(0xEE1B5E20);
            int pad = (int) (12 * ctx.getResources().getDisplayMetrics().density);
            tv.setPadding(pad * 2, pad, pad * 2, pad);
            WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                    WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT,
                    WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE,
                    PixelFormat.TRANSLUCENT);
            lp.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
            lp.y = pad * 6;
            wm.addView(tv, lp);
            return tv;
        } catch (Exception ex) {
            return null;
        }
    }

    private static void removeBanner(Context ctx, View v) {
        if (v == null) return;
        try {
            ctx.getSystemService(WindowManager.class).removeView(v);
        } catch (Exception ignored) {
        }
    }

    /** If the screen could not be opened, at least leave a notification to tap. */
    static void notifyFallback(Context ctx, Intent a) {
        try {
            NotificationManager nm = ctx.getSystemService(NotificationManager.class);
            nm.createNotificationChannel(new NotificationChannel(CHANNEL, "Κλήσεις", NotificationManager.IMPORTANCE_HIGH));
            PendingIntent pi = PendingIntent.getActivity(ctx, 0, a,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            Notification n = new Notification.Builder(ctx, CHANNEL)
                    .setSmallIcon(android.R.drawable.ic_menu_call)
                    .setContentTitle("📝 Νέος πελάτης" + (number(a).isEmpty() ? "" : " " + number(a)))
                    .setContentText("Πάτα για να γράψεις τα στοιχεία")
                    .setCategory(Notification.CATEGORY_CALL)
                    .setContentIntent(pi)
                    .setFullScreenIntent(pi, true)
                    .setAutoCancel(true)
                    .build();
            nm.notify(NOTIF_ID, n);
        } catch (Exception ex) {
            DebugLog.add(ctx, "σφάλμα ειδοποίησης: " + ex);
        }
    }

    private static String number(Intent a) {
        String n = a.getStringExtra(VoiceNoteActivity.EXTRA_NUMBER);
        return n == null ? "" : n;
    }
}
