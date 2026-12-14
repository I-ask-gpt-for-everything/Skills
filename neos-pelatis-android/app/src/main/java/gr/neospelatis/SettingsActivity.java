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
    private Button calButton, remButton;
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

    static boolean ready(Context c) {
        return missing(c).isEmpty() && Settings.canDrawOverlays(c);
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
        title.setText("Ρυθμίσεις");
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
        root.addView(Ui.heading(this, "Μετά την κλήση"));
        root.addView(toggle("Να ρωτάει μετά από κλήση με άγνωστο αριθμό", "enabled", true, sp));
        root.addView(toggle("Και όταν καλώ εγώ άγνωστο αριθμό", "outgoing", false, sp));
        root.addView(toggle("Να ρωτάει και για ραντεβού", "askAppt", true, sp));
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
    }

    private void refreshSetup() {
        setupBox.removeAllViews();
        List<String> miss = missing(this);
        boolean overlay = Settings.canDrawOverlays(this);
        if (miss.isEmpty() && overlay) {
            setupBox.addView(Ui.card(this, "✅ Όλα έτοιμα", 0xFFE8F5E9));
            return;
        }
        StringBuilder sb = new StringBuilder("Λείπουν:\n");
        for (String p : miss) sb.append("❌ ").append(label(p)).append('\n');
        if (!overlay) sb.append("❌ Εμφάνιση πάνω από άλλες εφαρμογές\n");
        setupBox.addView(Ui.card(this, sb.toString().trim(), 0xFFFFF3E0));

        Button fix = Ui.button(this, miss.isEmpty() ? "Άνοιγμα ρύθμισης: εμφάνιση πάνω από εφαρμογές" : "Δώσε τις άδειες", 0xFFE65100);
        fix.setOnClickListener(v -> {
            if (!miss.isEmpty()) {
                if (asked >= 2) openAppDetails();
                else {
                    asked++;
                    requestPermissions(miss.toArray(new String[0]), REQ_PERMS);
                }
            } else {
                try {
                    startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())));
                } catch (ActivityNotFoundException ex) {
                    openAppDetails();
                }
            }
        });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.topMargin = Ui.dp(this, 8);
        setupBox.addView(fix, lp);

        TextView hint = new TextView(this);
        hint.setText("Αν η ρύθμιση είναι γκρι: Ρυθμίσεις → Εφαρμογές → Νέος Πελάτης → ⋮ πάνω δεξιά → «Να επιτρέπονται οι περιορισμένες ρυθμίσεις».");
        hint.setTextSize(14);
        hint.setTextColor(0xFF6D4C41);
        hint.setPadding(0, Ui.dp(this, 6), 0, 0);
        setupBox.addView(hint);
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
