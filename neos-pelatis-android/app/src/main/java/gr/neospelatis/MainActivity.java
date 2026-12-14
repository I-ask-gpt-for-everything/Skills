package gr.neospelatis;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.ContactsContract;
import android.provider.Settings;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Switch;
import android.widget.TextView;
import android.widget.Toast;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/** Setup checklist, settings, and the list of prospective clients. */
public class MainActivity extends Activity {
    private static final int REQ_PERMS = 1;

    private LinearLayout setupBox;
    private LinearLayout listBox;
    private EditText search;
    private float d;
    private int asked = 0;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        d = getResources().getDisplayMetrics().density;
        int pad = dp(16);

        ScrollView scroll = new ScrollView(this);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(pad, pad, pad, pad);
        scroll.addView(root);
        scroll.setOnApplyWindowInsetsListener((v, ins) -> {
            v.setPadding(0, ins.getSystemWindowInsetTop(), 0, ins.getSystemWindowInsetBottom());
            return ins.consumeSystemWindowInsets();
        });

        TextView title = new TextView(this);
        title.setText("Νέος Πελάτης");
        title.setTextSize(28);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setTextColor(0xFF1B5E20);
        root.addView(title);

        setupBox = new LinearLayout(this);
        setupBox.setOrientation(LinearLayout.VERTICAL);
        root.addView(setupBox);

        SharedPreferences settings = getSharedPreferences(CallReceiver.SETTINGS, MODE_PRIVATE);
        root.addView(toggle("Αυτόματα μετά από κλήση με άγνωστο αριθμό", "enabled", true, settings));
        root.addView(toggle("Και όταν καλώ εγώ άγνωστο αριθμό", "outgoing", false, settings));
        root.addView(toggle("Δυνατή φωνή (ανεβάζει την ένταση όσο ρωτάει)", "loud", true, settings));

        LinearLayout actions = new LinearLayout(this);
        actions.setOrientation(LinearLayout.HORIZONTAL);
        Button test = button("🎤 Νέα σημείωση", 0xFF2E7D32);
        test.setOnClickListener(v -> startActivity(new Intent(this, VoiceNoteActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                .putExtra(VoiceNoteActivity.EXTRA_TYPE, "manual")));
        Button share = button("📤 Αποστολή λίστας", 0xFF1565C0);
        share.setOnClickListener(v -> shareAll());
        LinearLayout.LayoutParams a1 = new LinearLayout.LayoutParams(0, dp(56), 1);
        a1.rightMargin = dp(8);
        actions.addView(test, a1);
        actions.addView(share, new LinearLayout.LayoutParams(0, dp(56), 1));
        LinearLayout.LayoutParams alp = new LinearLayout.LayoutParams(-1, -2);
        alp.topMargin = dp(12);
        alp.bottomMargin = dp(12);
        root.addView(actions, alp);

        search = new EditText(this);
        search.setHint("🔍 Αναζήτηση (όνομα, τηλέφωνο, περιοχή)");
        search.setSingleLine(true);
        search.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
            @Override public void onTextChanged(CharSequence s, int a, int b, int c) {}
            @Override public void afterTextChanged(Editable s) { refreshList(); }
        });
        root.addView(search);

        listBox = new LinearLayout(this);
        listBox.setOrientation(LinearLayout.VERTICAL);
        root.addView(listBox);

        setContentView(scroll);
    }

    @Override
    protected void onResume() {
        super.onResume();
        refreshSetup();
        refreshList();
    }

    // ---------------------------------------------------------------- setup

    private String[] runtimePerms() {
        List<String> l = new ArrayList<>();
        l.add(Manifest.permission.READ_PHONE_STATE);
        l.add(Manifest.permission.READ_CALL_LOG);
        l.add(Manifest.permission.READ_CONTACTS);
        l.add(Manifest.permission.RECORD_AUDIO);
        if (Build.VERSION.SDK_INT >= 33) l.add(Manifest.permission.POST_NOTIFICATIONS);
        return l.toArray(new String[0]);
    }

    private String permLabel(String p) {
        switch (p) {
            case Manifest.permission.READ_PHONE_STATE: return "Κατάσταση κλήσης";
            case Manifest.permission.READ_CALL_LOG: return "Αρχείο κλήσεων (για τον αριθμό)";
            case Manifest.permission.READ_CONTACTS: return "Επαφές (για να μη ρωτάει για γνωστούς)";
            case Manifest.permission.RECORD_AUDIO: return "Μικρόφωνο";
            default: return "Ειδοποιήσεις";
        }
    }

    private void refreshSetup() {
        setupBox.removeAllViews();
        List<String> missing = new ArrayList<>();
        for (String p : runtimePerms()) {
            if (checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) missing.add(p);
        }
        boolean overlay = Settings.canDrawOverlays(this);

        if (missing.isEmpty() && overlay) {
            setupBox.addView(card("✅ Όλα έτοιμα. Μετά από κάθε κλήση με άγνωστο αριθμό θα σε ρωτάει όνομα, διεύθυνση και σημείωση.", 0xFFE8F5E9));
            return;
        }

        StringBuilder sb = new StringBuilder("⚠ Ρύθμιση (μία φορά, χωρίς γάντια):\n");
        for (String p : runtimePerms()) {
            boolean ok = !missing.contains(p);
            sb.append(ok ? "✅ " : "❌ ").append(permLabel(p)).append('\n');
        }
        sb.append(overlay ? "✅ " : "❌ ").append("Εμφάνιση πάνω από άλλες εφαρμογές");
        setupBox.addView(card(sb.toString(), 0xFFFFF3E0));

        Button fix = button(missing.isEmpty() ? "Άνοιγμα: εμφάνιση πάνω από εφαρμογές" : "Δώσε τις άδειες", 0xFFE65100);
        fix.setOnClickListener(v -> {
            if (!missing.isEmpty()) {
                if (asked >= 2) {
                    openAppDetails();
                } else {
                    asked++;
                    requestPermissions(missing.toArray(new String[0]), REQ_PERMS);
                }
            } else {
                try {
                    startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                            Uri.parse("package:" + getPackageName())));
                } catch (ActivityNotFoundException ex) {
                    openAppDetails();
                }
            }
        });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, dp(56));
        lp.topMargin = dp(8);
        setupBox.addView(fix, lp);

        TextView hint = new TextView(this);
        hint.setText("Αν κάποια άδεια είναι γκρι ή γράφει «περιορισμένη ρύθμιση»: Ρυθμίσεις → Εφαρμογές → Νέος Πελάτης → ⋮ (πάνω δεξιά) → «Να επιτρέπονται οι περιορισμένες ρυθμίσεις», και ξαναπάτα το κουμπί.");
        hint.setTextSize(14);
        hint.setTextColor(0xFF6D4C41);
        hint.setPadding(0, dp(6), 0, dp(6));
        setupBox.addView(hint);
    }

    private void openAppDetails() {
        startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                Uri.parse("package:" + getPackageName())));
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] results) {
        super.onRequestPermissionsResult(code, perms, results);
        refreshSetup();
    }

    // ---------------------------------------------------------------- list

    private void refreshList() {
        listBox.removeAllViews();
        String q = search.getText().toString().trim();
        String qn = VoiceNoteActivity.norm(q);
        String qd = q.replaceAll("[^0-9]", "");
        List<Note> all = NoteStore.all(this);
        int shown = 0;
        for (Note n : all) {
            if (!q.isEmpty()) {
                String hay = VoiceNoteActivity.norm(n.name + " " + n.address + " " + n.note);
                boolean hit = hay.contains(qn) || (!qd.isEmpty() && n.number.replaceAll("[^0-9]", "").contains(qd));
                if (!hit) continue;
            }
            listBox.addView(noteCard(n));
            shown++;
        }
        if (shown == 0) {
            TextView t = new TextView(this);
            t.setText(all.isEmpty() ? "Δεν υπάρχουν ακόμα σημειώσεις." : "Δεν βρέθηκε τίποτα.");
            t.setTextSize(16);
            t.setTextColor(0xFF888888);
            t.setPadding(0, dp(24), 0, 0);
            t.setGravity(Gravity.CENTER);
            listBox.addView(t);
        }
    }

    private View noteCard(Note n) {
        LinearLayout c = new LinearLayout(this);
        c.setOrientation(LinearLayout.VERTICAL);
        c.setPadding(dp(14), dp(12), dp(14), dp(10));
        GradientDrawable g = new GradientDrawable();
        g.setColor(0xFFF5F5F5);
        g.setCornerRadius(dp(12));
        g.setStroke(dp(1), 0xFFDDDDDD);
        c.setBackground(g);

        TextView name = new TextView(this);
        name.setText(n.name.isEmpty() ? "(χωρίς όνομα)" : n.name);
        name.setTextSize(20);
        name.setTypeface(Typeface.DEFAULT_BOLD);
        name.setTextColor(0xFF212121);
        c.addView(name);

        StringBuilder sb = new StringBuilder();
        if (!n.number.isEmpty()) sb.append("📞 ").append(n.number).append('\n');
        if (!n.address.isEmpty()) sb.append("📍 ").append(n.address).append('\n');
        if (!n.note.isEmpty()) sb.append("📝 ").append(n.note).append('\n');
        String when = new SimpleDateFormat("EEE dd/MM/yyyy HH:mm", new Locale("el", "GR")).format(new Date(n.created));
        String kind = "in".equals(n.type) ? "εισερχόμενη" : "out".equals(n.type) ? "εξερχόμενη" : "χειροκίνητη";
        sb.append(when).append(" · ").append(kind);
        TextView body = new TextView(this);
        body.setText(sb.toString());
        body.setTextSize(16);
        body.setTextColor(0xFF424242);
        body.setTextIsSelectable(true);
        c.addView(body);

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setPadding(0, dp(8), 0, 0);
        addSmall(row, "Κλήση", 0xFF2E7D32, v -> {
            if (!n.number.isEmpty()) startActivity(new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + Uri.encode(n.number))));
        });
        addSmall(row, "Χάρτης", 0xFF1565C0, v -> openMap(n));
        addSmall(row, "Επαφή", 0xFF6A1B9A, v -> addContact(n));
        addSmall(row, "✎", 0xFF616161, v -> edit(n));
        addSmall(row, "🗑", 0xFFB71C1C, v -> confirmDelete(n));
        c.addView(row);

        LinearLayout wrap = new LinearLayout(this);
        wrap.setPadding(0, dp(10), 0, 0);
        wrap.addView(c, new LinearLayout.LayoutParams(-1, -2));
        return wrap;
    }

    private void addSmall(LinearLayout row, String text, int color, View.OnClickListener l) {
        Button b = button(text, color);
        b.setTextSize(14);
        b.setPadding(0, 0, 0, 0);
        b.setOnClickListener(l);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, dp(44), text.length() <= 2 ? 0.6f : 1f);
        lp.rightMargin = dp(4);
        row.addView(b, lp);
    }

    private void openMap(Note n) {
        if (n.address.isEmpty()) {
            Toast.makeText(this, "Δεν υπάρχει διεύθυνση", Toast.LENGTH_SHORT).show();
            return;
        }
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("geo:0,0?q=" + Uri.encode(n.address))));
        } catch (ActivityNotFoundException ex) {
            startActivity(new Intent(Intent.ACTION_VIEW,
                    Uri.parse("https://www.google.com/maps/search/?api=1&query=" + Uri.encode(n.address))));
        }
    }

    private void addContact(Note n) {
        Intent i = new Intent(ContactsContract.Intents.Insert.ACTION);
        i.setType(ContactsContract.RawContacts.CONTENT_TYPE);
        i.putExtra(ContactsContract.Intents.Insert.NAME, n.name);
        i.putExtra(ContactsContract.Intents.Insert.PHONE, n.number);
        if (!n.address.isEmpty()) i.putExtra(ContactsContract.Intents.Insert.POSTAL, n.address);
        if (!n.note.isEmpty()) i.putExtra(ContactsContract.Intents.Insert.NOTES, n.note);
        try {
            startActivity(i);
        } catch (ActivityNotFoundException ex) {
            Toast.makeText(this, "Δεν βρέθηκε εφαρμογή επαφών", Toast.LENGTH_SHORT).show();
        }
    }

    private void edit(Note n) {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(20), dp(8), dp(20), 0);
        EditText phone = field(box, "Τηλέφωνο", n.number, InputType.TYPE_CLASS_PHONE);
        EditText name = field(box, "Όνομα", n.name, InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS);
        EditText addr = field(box, "Διεύθυνση", n.address, InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS);
        EditText note = field(box, "Σημείωση", n.note, InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);
        ScrollView sv = new ScrollView(this);
        sv.addView(box);
        new AlertDialog.Builder(this)
                .setTitle("Επεξεργασία")
                .setView(sv)
                .setPositiveButton("Αποθήκευση", (dlg, w) -> {
                    n.number = phone.getText().toString().trim();
                    n.name = name.getText().toString().trim();
                    n.address = addr.getText().toString().trim();
                    n.note = note.getText().toString().trim();
                    NoteStore.put(this, n);
                    refreshList();
                })
                .setNegativeButton("Άκυρο", null)
                .show();
    }

    private EditText field(LinearLayout box, String label, String value, int type) {
        TextView l = new TextView(this);
        l.setText(label);
        l.setTextColor(0xFF666666);
        box.addView(l);
        EditText e = new EditText(this);
        e.setText(value);
        e.setInputType(type);
        box.addView(e);
        return e;
    }

    private void confirmDelete(Note n) {
        new AlertDialog.Builder(this)
                .setMessage("Διαγραφή: " + (n.name.isEmpty() ? n.number : n.name) + ";")
                .setPositiveButton("Διαγραφή", (dlg, w) -> {
                    NoteStore.delete(this, n.id);
                    refreshList();
                })
                .setNegativeButton("Άκυρο", null)
                .show();
    }

    private void shareAll() {
        List<Note> all = NoteStore.all(this);
        if (all.isEmpty()) {
            Toast.makeText(this, "Η λίστα είναι άδεια", Toast.LENGTH_SHORT).show();
            return;
        }
        SimpleDateFormat f = new SimpleDateFormat("dd/MM/yyyy HH:mm", Locale.getDefault());
        StringBuilder sb = new StringBuilder("Υποψήφιοι πελάτες\n\n");
        for (Note n : all) {
            sb.append(f.format(new Date(n.created))).append('\n');
            if (!n.name.isEmpty()) sb.append(n.name).append('\n');
            if (!n.number.isEmpty()) sb.append("Τηλ: ").append(n.number).append('\n');
            if (!n.address.isEmpty()) sb.append("Διεύθυνση: ").append(n.address).append('\n');
            if (!n.note.isEmpty()) sb.append("Σημείωση: ").append(n.note).append('\n');
            sb.append('\n');
        }
        Intent i = new Intent(Intent.ACTION_SEND);
        i.setType("text/plain");
        i.putExtra(Intent.EXTRA_SUBJECT, "Υποψήφιοι πελάτες");
        i.putExtra(Intent.EXTRA_TEXT, sb.toString());
        startActivity(Intent.createChooser(i, "Αποστολή λίστας"));
    }

    // ---------------------------------------------------------------- helpers

    private Switch toggle(String label, String key, boolean def, SharedPreferences sp) {
        Switch s = new Switch(this);
        s.setText(label);
        s.setTextSize(16);
        s.setChecked(sp.getBoolean(key, def));
        s.setPadding(0, dp(10), 0, dp(10));
        s.setOnCheckedChangeListener((v, on) -> sp.edit().putBoolean(key, on).apply());
        return s;
    }

    private TextView card(String text, int bg) {
        TextView t = new TextView(this);
        t.setText(text);
        t.setTextSize(16);
        t.setTextColor(0xFF212121);
        t.setPadding(dp(14), dp(12), dp(14), dp(12));
        GradientDrawable g = new GradientDrawable();
        g.setColor(bg);
        g.setCornerRadius(dp(12));
        t.setBackground(g);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.topMargin = dp(12);
        t.setLayoutParams(lp);
        return t;
    }

    private Button button(String text, int color) {
        Button b = new Button(this);
        b.setText(text);
        b.setAllCaps(false);
        b.setTextSize(16);
        b.setTextColor(Color.WHITE);
        GradientDrawable g = new GradientDrawable();
        g.setColor(color);
        g.setCornerRadius(dp(12));
        b.setBackground(g);
        return b;
    }

    private int dp(int v) {
        return (int) (v * d);
    }
}
