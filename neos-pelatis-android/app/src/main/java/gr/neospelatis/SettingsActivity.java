package gr.neospelatis;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.Switch;
import android.widget.TextView;

import java.util.ArrayList;
import java.util.List;

/** Everything that is set once: permissions, switches, calendar and reminder. */
public class SettingsActivity extends Activity {
    private static final int REQ_PERMS = 1;
    private static final int[] REMINDERS = {15, 30, 60, 120, 1440};
    private static final String[] REMINDER_LABELS = {"15 λεπτά πριν", "30 λεπτά πριν", "1 ώρα πριν", "2 ώρες πριν", "1 μέρα πριν"};

    private LinearLayout setupBox;
    private Button calButton, remButton, modeButton;
    private static final String[] MODES = {CallReceiver.MODE_VOICE_AFTER, CallReceiver.MODE_FORM_DURING, CallReceiver.MODE_FORM_AFTER};
    private static final String[] MODE_LABELS = {
            "🗣 Μετά την κλήση — με φωνή\n(ρωτάει και απαντάς, χωρίς να αγγίξεις)",
            "✍ Κατά την κλήση — γράφω\n(ανοίγει φόρμα μόλις σηκώσεις, χωρίς φωνή)",
            "✍ Μετά την κλήση — γράφω\n(ανοίγει φόρμα όταν κλείσεις, χωρίς φωνή)"};
    private int asked = 0;

    static String[] runtimePerms() {
        List<String> l = new ArrayList<>();
        l.add(Manifest.permission.READ_PHONE_STATE);
        l.add(Manifest.permission.READ_CALL_LOG);
        l.add(Manifest.permission.READ_CONTACTS);
        l.add(Manifest.permission.RECORD_AUDIO);
        l.add(Manifest.permission.READ_CALENDAR);
        l.add(Manifest.permission.WRITE_CALENDAR);
        if (Build.VERSION.SDK_INT >= 33) l.add(Manifest.permission.POST_NOTIFICATIONS);
        return l.toArray(new String[0]);
    }

    static List<String> missing(Context c) {
        List<String> m = new ArrayList<>();
        for (String p : runtimePerms()) {
            if (c.checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) m.add(p);
        }
        return m;
    }

    /** The permissions without which nothing works (the overlay one only makes the screen open by itself). */
    static boolean ready(Context c) {
        return missing(c).isEmpty();
    }

    private static String label(String p) {
        switch (p) {
            case Manifest.permission.READ_PHONE_STATE: return "Κατάσταση κλήσης";
            case Manifest.permission.READ_CALL_LOG: return "Αρχείο κλήσεων";
            case Manifest.permission.READ_CONTACTS: return "Επαφές";
            case Manifest.permission.RECORD_AUDIO: return "Μικρόφωνο";
            case Manifest.permission.READ_CALENDAR: return "Ημερολόγιο (ανάγνωση)";
            case Manifest.permission.WRITE_CALENDAR: return "Ημερολόγιο (εγγραφή)";
            default: return "Ειδοποιήσεις";
        }
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        LinearLayout root = Ui.page(this);

        LinearLayout top = new LinearLayout(this);
        top.setOrientation(LinearLayout.HORIZONTAL);
        top.setGravity(android.view.Gravity.CENTER_VERTICAL);
        Button back = Ui.button(this, "←", 0xFF616161);
        back.setOnClickListener(v -> finish());
        top.addView(back, new LinearLayout.LayoutParams(Ui.dp(this, 56), -2));
        TextView title = new TextView(this);
        title.setText(android.text.Html.fromHtml("Ρυθμίσεις <small><small><font color='#888888'>έκδ. "
                + BuildInfo.version(this) + "</font></small></small>", android.text.Html.FROM_HTML_MODE_LEGACY));
        title.setTextSize(26);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setTextColor(0xFF1B5E20);
        title.setPadding(Ui.dp(this, 14), 0, 0, 0);
        top.addView(title);
        root.addView(top);

        setupBox = new LinearLayout(this);
        setupBox.setOrientation(LinearLayout.VERTICAL);
        root.addView(setupBox);

        SharedPreferences sp = getSharedPreferences(CallReceiver.SETTINGS, MODE_PRIVATE);
        root.addView(Ui.heading(this, "Τρόπος"));
        modeButton = Ui.button(this, "", 0xFF2E7D32);
        modeButton.setGravity(android.view.Gravity.START | android.view.Gravity.CENTER_VERTICAL);
        modeButton.setOnClickListener(v -> chooseMode());
        root.addView(modeButton, new LinearLayout.LayoutParams(-1, -2));
        root.addView(toggle("Να ανοίγει σε κλήση με άγνωστο αριθμό", "enabled", true, sp));
        root.addView(toggle("Και όταν καλώ εγώ άγνωστο αριθμό", "outgoing", false, sp));
        root.addView(toggle("Και για αριθμούς που είναι στις επαφές (π.χ. για δοκιμή)", "contactsToo", false, sp));
        root.addView(toggle("Με φωνή: να ρωτάει και για ραντεβού", "askAppt", true, sp));
        root.addView(toggle("Δυνατή φωνή (ανεβάζει την ένταση όσο ρωτάει)", "loud", true, sp));

        root.addView(Ui.heading(this, "Ημερολόγιο"));
        calButton = Ui.button(this, "", 0xFF1565C0);
        calButton.setOnClickListener(v -> chooseCalendar());
        root.addView(calButton, new LinearLayout.LayoutParams(-1, -2));
        remButton = Ui.button(this, "", 0xFF1565C0);
        remButton.setOnClickListener(v -> chooseReminder());
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.topMargin = Ui.dp(this, 8);
        root.addView(remButton, lp);

        root.addView(Ui.heading(this, "🔎 Έλεγχος"));
        Button test = Ui.button(this, "🧪 Δοκιμή αυτόματου ανοίγματος", 0xFF455A64);
        test.setOnClickListener(v -> runTest());
        root.addView(test, new LinearLayout.LayoutParams(-1, -2));
        Button log = Ui.button(this, "📋 Τι έγινε στις τελευταίες κλήσεις", 0xFF455A64);
        log.setOnClickListener(v -> showLog());
        LinearLayout.LayoutParams llp = new LinearLayout.LayoutParams(-1, -2);
        llp.topMargin = Ui.dp(this, 8);
        root.addView(log, llp);

        root.addView(Ui.heading(this, "Φωνητικές εντολές"));
        TextView help = new TextView(this);
        help.setText("«τίποτα» → προσπερνάει την ερώτηση\n«τέλος» → αποθηκεύει αμέσως\n«άκυρο» → πετάει τη σημείωση\n"
                + "Ραντεβού: «αύριο στις 10», «Τρίτη στις 5», «15 Δεκεμβρίου στις 9 και μισή». "
                + "Στο «Σωστά;» πες «όχι» για να το ξαναπείς.");
        help.setTextSize(16);
        help.setTextColor(0xFF424242);
        root.addView(help);
    }

    @Override
    protected void onResume() {
        super.onResume();
        refreshSetup();
        refreshCalendar();
        refreshMode();
    }

    /** Opens the note screen from the background after a few seconds, exactly as after a call. */
    private void runTest() {
        new AlertDialog.Builder(this)
                .setMessage("Πάτα ΟΚ και μετά πήγαινε στην αρχική οθόνη (ή κλείδωσε το κινητό).\n\n"
                        + "Σε 8 δευτερόλεπτα η εφαρμογή θα προσπαθήσει να ανοίξει μόνη της, όπως μετά από κλήση. "
                        + "Η δοκιμή δεν αποθηκεύει τίποτα.")
                .setPositiveButton("ΟΚ", (d, w) -> {
                    Context app = getApplicationContext();
                    DebugLog.add(app, "— δοκιμή ξεκίνησε —");
                    new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() ->
                            CallReceiver.launch(app, "", "test",
                                    !CallReceiver.MODE_VOICE_AFTER.equals(CallReceiver.mode(app)), null), 8000);
                })
                .setNegativeButton("Άκυρο", null).show();
    }

    private void showLog() {
        TextView t = new TextView(this);
        t.setText(DebugLog.tail(this, 60));
        t.setTextSize(13);
        t.setTextIsSelectable(true);
        t.setPadding(Ui.dp(this, 16), Ui.dp(this, 8), Ui.dp(this, 16), 0);
        android.widget.ScrollView sv = new android.widget.ScrollView(this);
        sv.addView(t);
        new AlertDialog.Builder(this).setTitle("Τελευταίες κλήσεις (νεότερη πάνω)")
                .setView(sv)
                .setPositiveButton("Αποστολή", (d, w) -> {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType("text/plain");
                    i.putExtra(Intent.EXTRA_TEXT, "Νέος Πελάτης " + BuildInfo.version(this) + "\n" + status(this) + "\n\n" + DebugLog.tail(this, 120));
                    startActivity(Intent.createChooser(i, "Αποστολή"));
                })
                .setNeutralButton("Καθαρισμός", (d, w) -> DebugLog.clear(this))
                .setNegativeButton("Κλείσιμο", null).show();
    }

    /** One line with every switch that matters, for the shared log. */
    static String status(Context c) {
        return "Android " + Build.VERSION.RELEASE + ", " + Build.MANUFACTURER + " " + Build.MODEL
                + " | τρόπος=" + CallReceiver.mode(c)
                + " | ενεργή=" + c.getSharedPreferences(CallReceiver.SETTINGS, MODE_PRIVATE).getBoolean("enabled", true)
                + " | και επαφές=" + CallReceiver.contactsToo(c)
                + " | άδειες που λείπουν=" + missing(c).size()
                + " | πάνω από εφαρμογές=" + Settings.canDrawOverlays(c)
                + " | πλήρης οθόνη=" + CallReceiver.canFullScreen(c);
    }

    private void refreshMode() {
        String m = CallReceiver.mode(this);
        for (int i = 0; i < MODES.length; i++) if (MODES[i].equals(m)) modeButton.setText(MODE_LABELS[i]);
    }

    private void chooseMode() {
        new AlertDialog.Builder(this).setTitle("Πώς θέλεις να κρατάς σημείωση;")
                .setItems(MODE_LABELS, (d, w) -> {
                    getSharedPreferences(CallReceiver.SETTINGS, MODE_PRIVATE).edit().putString("mode", MODES[w]).apply();
                    refreshMode();
                }).show();
    }

    private void refreshSetup() {
        setupBox.removeAllViews();
        List<String> miss = missing(this);
        boolean overlay = Settings.canDrawOverlays(this);
        if (miss.isEmpty() && overlay) {
            setupBox.addView(Ui.card(this, "✅ Όλα έτοιμα", 0xFFE8F5E9));
            return;
        }
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.topMargin = Ui.dp(this, 8);

        if (!miss.isEmpty()) {
            StringBuilder sb = new StringBuilder("Λείπουν άδειες:\n");
            for (String p : miss) sb.append("❌ ").append(label(p)).append('\n');
            setupBox.addView(Ui.card(this, sb.toString().trim(), 0xFFFFF3E0));
            Button fix = Ui.button(this, "Δώσε τις άδειες", 0xFFE65100);
            fix.setOnClickListener(v -> {
                if (asked >= 2) openAppDetails();
                else {
                    asked++;
                    requestPermissions(miss.toArray(new String[0]), REQ_PERMS);
                }
            });
            setupBox.addView(fix, lp);
            return;
        }

        // Only the overlay permission is missing.
        if (!CallReceiver.canFullScreen(this) && Build.VERSION.SDK_INT >= 34) {
            setupBox.addView(Ui.card(this,
                    "Πρώτα δοκίμασε αυτό (πιο εύκολο): «Ειδοποιήσεις πλήρους οθόνης». "
                            + "Με αυτό, αν το κινητό είναι κλειδωμένο όταν κλείνεις, η οθόνη ανοίγει μόνη της.", 0xFFFFF3E0));
            Button fs = Ui.button(this, "Άνοιγμα: ειδοποιήσεις πλήρους οθόνης", 0xFFE65100);
            fs.setOnClickListener(v -> {
                try {
                    startActivity(new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT,
                            Uri.parse("package:" + getPackageName())));
                } catch (ActivityNotFoundException ex) {
                    openAppDetails();
                }
            });
            LinearLayout.LayoutParams fl = new LinearLayout.LayoutParams(-1, -2);
            fl.topMargin = Ui.dp(this, 8);
            setupBox.addView(fs, fl);
        }
        setupBox.addView(Ui.card(this,
                "Το κινητό δεν σε αφήνει ακόμα να ανοίγει η οθόνη μόνη της. Μέχρι τότε θα βγαίνει ειδοποίηση "
                        + "«📝 Νέος πελάτης» και την πατάς.\n\nΓια να ανοίγει μόνη της (μία φορά):\n"
                        + "1. Πάτα το κουμπί 1 και προσπάθησε να ενεργοποιήσεις τον διακόπτη. Θα βγει μήνυμα «Περιορισμένη ρύθμιση» → OK.\n"
                        + "2. Πάτα το κουμπί 2 → ⋮ πάνω δεξιά → «Να επιτρέπονται οι περιορισμένες ρυθμίσεις» → PIN ή δακτυλικό.\n"
                        + "3. Ξαναπάτα το κουμπί 1 και άναψε τον διακόπτη.\n\n"
                        + "Το ⋮ μενού εμφανίζεται μόνο αφού γίνει το βήμα 1.", 0xFFFFF3E0));
        Button b1 = Ui.button(this, "1. Εμφάνιση πάνω από εφαρμογές", 0xFFE65100);
        b1.setOnClickListener(v -> {
            try {
                startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())));
            } catch (ActivityNotFoundException ex) {
                openAppDetails();
            }
        });
        setupBox.addView(b1, lp);
        Button b2 = Ui.button(this, "2. Στοιχεία εφαρμογής (για το ⋮)", 0xFFE65100);
        b2.setOnClickListener(v -> openAppDetails());
        LinearLayout.LayoutParams lp2 = new LinearLayout.LayoutParams(-1, -2);
        lp2.topMargin = Ui.dp(this, 8);
        setupBox.addView(b2, lp2);
    }

    private void refreshCalendar() {
        String name = CalendarHelper.chosenName(this);
        calButton.setText("📅 Ημερολόγιο: " + (name == null ? (CalendarHelper.allowed(this) ? "δεν βρέθηκε" : "χρειάζεται άδεια") : name));
        int min = CalendarHelper.reminderMinutes(this);
        String rl = min + " λεπτά πριν";
        for (int i = 0; i < REMINDERS.length; i++) if (REMINDERS[i] == min) rl = REMINDER_LABELS[i];
        remButton.setText("🔔 Ειδοποίηση: " + rl);
    }

    private void chooseCalendar() {
        List<CalendarHelper.Cal> cals = CalendarHelper.writable(this);
        if (cals.isEmpty()) {
            new AlertDialog.Builder(this).setMessage("Δώσε πρώτα άδεια για το ημερολόγιο (πάνω).").setPositiveButton("OK", null).show();
            return;
        }
        String[] names = new String[cals.size()];
        for (int i = 0; i < names.length; i++) names[i] = cals.get(i).name + "\n" + cals.get(i).account;
        new AlertDialog.Builder(this).setTitle("Σε ποιο ημερολόγιο;")
                .setItems(names, (d, w) -> {
                    getSharedPreferences(CallReceiver.SETTINGS, MODE_PRIVATE).edit().putLong("calendarId", cals.get(w).id).apply();
                    refreshCalendar();
                }).show();
    }

    private void chooseReminder() {
        new AlertDialog.Builder(this).setTitle("Ειδοποίηση πριν το ραντεβού")
                .setItems(REMINDER_LABELS, (d, w) -> {
                    getSharedPreferences(CallReceiver.SETTINGS, MODE_PRIVATE).edit().putInt("reminderMin", REMINDERS[w]).apply();
                    refreshCalendar();
                }).show();
    }

    private void openAppDetails() {
        startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] results) {
        super.onRequestPermissionsResult(code, perms, results);
        refreshSetup();
        refreshCalendar();
    }

    private Switch toggle(String label, String key, boolean def, SharedPreferences sp) {
        Switch s = new Switch(this);
        s.setText(label);
        s.setTextSize(16);
        s.setChecked(sp.getBoolean(key, def));
        s.setPadding(0, Ui.dp(this, 10), 0, Ui.dp(this, 10));
        s.setOnCheckedChangeListener((v, on) -> sp.edit().putBoolean(key, on).apply());
        return s;
    }
}
