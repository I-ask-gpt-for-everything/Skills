package gr.neospelatis;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.DatePickerDialog;
import android.app.TimePickerDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.provider.ContactsContract;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/** The list of prospective clients. Settings live behind the ⚙ button. */
public class MainActivity extends Activity {
    private LinearLayout warnBox;
    private LinearLayout listBox;
    private EditText search;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        LinearLayout root = Ui.page(this);

        LinearLayout top = new LinearLayout(this);
        top.setOrientation(LinearLayout.HORIZONTAL);
        top.setGravity(Gravity.CENTER_VERTICAL);
        TextView title = new TextView(this);
        title.setText(android.text.Html.fromHtml("Νέος Πελάτης <small><small><font color='#888888'>έκδ. "
                + BuildInfo.version(this) + "</font></small></small>", android.text.Html.FROM_HTML_MODE_LEGACY));
        title.setTextSize(26);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setTextColor(0xFF1B5E20);
        top.addView(title, new LinearLayout.LayoutParams(0, -2, 1));
        Button share = Ui.button(this, "📤", 0xFF1565C0);
        share.setOnClickListener(v -> shareAll());
        LinearLayout.LayoutParams slp = new LinearLayout.LayoutParams(Ui.dp(this, 56), -2);
        slp.rightMargin = Ui.dp(this, 8);
        top.addView(share, slp);
        Button gear = Ui.button(this, "⚙", 0xFF616161);
        gear.setOnClickListener(v -> startActivity(new Intent(this, SettingsActivity.class)));
        top.addView(gear, new LinearLayout.LayoutParams(Ui.dp(this, 56), -2));
        root.addView(top);

        warnBox = new LinearLayout(this);
        warnBox.setOrientation(LinearLayout.VERTICAL);
        root.addView(warnBox);

        Button add = Ui.button(this, "🎤 Νέα σημείωση", 0xFF2E7D32);
        add.setTextSize(18);
        add.setOnClickListener(v -> startActivity(new Intent(this, VoiceNoteActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                .putExtra(VoiceNoteActivity.EXTRA_TYPE, "manual")));
        LinearLayout.LayoutParams alp = new LinearLayout.LayoutParams(-1, -2);
        alp.topMargin = Ui.dp(this, 12);
        root.addView(add, alp);

        search = new EditText(this);
        search.setHint("🔍 Αναζήτηση");
        search.setSingleLine(true);
        search.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int a, int b, int c) {}
            @Override public void onTextChanged(CharSequence s, int a, int b, int c) {}
            @Override public void afterTextChanged(Editable s) { refreshList(); }
        });
        LinearLayout.LayoutParams qlp = new LinearLayout.LayoutParams(-1, -2);
        qlp.topMargin = Ui.dp(this, 8);
        root.addView(search, qlp);

        listBox = new LinearLayout(this);
        listBox.setOrientation(LinearLayout.VERTICAL);
        root.addView(listBox);
    }

    @Override
    protected void onResume() {
        super.onResume();
        warnBox.removeAllViews();
        if (!SettingsActivity.ready(this)) {
            TextView w = Ui.card(this, "⚠ Λείπει μια ρύθμιση — πάτα εδώ", 0xFFFFF3E0);
            w.setOnClickListener(v -> startActivity(new Intent(this, SettingsActivity.class)));
            warnBox.addView(w);
        }
        refreshList();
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
            t.setPadding(0, Ui.dp(this, 24), 0, 0);
            t.setGravity(Gravity.CENTER);
            listBox.addView(t);
        }
    }

    private View noteCard(Note n) {
        LinearLayout c = new LinearLayout(this);
        c.setOrientation(LinearLayout.VERTICAL);
        c.setPadding(Ui.dp(this, 14), Ui.dp(this, 12), Ui.dp(this, 14), Ui.dp(this, 10));
        GradientDrawable g = new GradientDrawable();
        g.setColor(0xFFF5F5F5);
        g.setCornerRadius(Ui.dp(this, 12));
        g.setStroke(Ui.dp(this, 1), 0xFFDDDDDD);
        c.setBackground(g);

        TextView name = new TextView(this);
        name.setText(n.name.isEmpty() ? "(χωρίς όνομα)" : n.name);
        name.setTextSize(20);
        name.setTypeface(Typeface.DEFAULT_BOLD);
        name.setTextColor(0xFF212121);
        c.addView(name);

        if (n.apptStart != 0) {
            boolean upcoming = n.apptStart > System.currentTimeMillis();
            TextView a = new TextView(this);
            a.setText("📅 " + DateParser.format(n.apptStart));
            a.setTextSize(17);
            a.setTypeface(upcoming ? Typeface.DEFAULT_BOLD : Typeface.DEFAULT);
            a.setTextColor(upcoming ? 0xFF1565C0 : 0xFF9E9E9E);
            c.addView(a);
        }

        StringBuilder sb = new StringBuilder();
        if (!n.number.isEmpty()) sb.append("📞 ").append(n.number).append('\n');
        if (!n.address.isEmpty()) sb.append("📍 ").append(n.address).append('\n');
        if (!n.note.isEmpty()) sb.append("📝 ").append(n.note).append('\n');
        sb.append(new SimpleDateFormat("EEE dd/MM HH:mm", new Locale("el", "GR")).format(new Date(n.created)));
        TextView body = new TextView(this);
        body.setText(sb.toString());
        body.setTextSize(16);
        body.setTextColor(0xFF424242);
        c.addView(body);

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setPadding(0, Ui.dp(this, 8), 0, 0);
        icon(row, "📞", 0xFF2E7D32, v -> {
            if (!n.number.isEmpty()) startActivity(new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + Uri.encode(n.number))));
        });
        icon(row, "🗺", 0xFF1565C0, v -> openMap(n));
        icon(row, "📅", 0xFFEF6C00, v -> appointment(n));
        icon(row, "👤", 0xFF6A1B9A, v -> addContact(n));
        icon(row, "✎", 0xFF616161, v -> edit(n));
        icon(row, "🗑", 0xFFB71C1C, v -> confirmDelete(n));
        c.addView(row);

        LinearLayout wrap = new LinearLayout(this);
        wrap.setPadding(0, Ui.dp(this, 10), 0, 0);
        wrap.addView(c, new LinearLayout.LayoutParams(-1, -2));
        return wrap;
    }

    private void icon(LinearLayout row, String text, int color, View.OnClickListener l) {
        Button b = Ui.button(this, text, color);
        b.setTextSize(18);
        b.setPadding(0, 0, 0, 0);
        b.setMinimumWidth(0);
        b.setMinWidth(0);
        b.setOnClickListener(l);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, -2, 1);
        lp.rightMargin = Ui.dp(this, 4);
        row.addView(b, lp);
    }

    // ---------------------------------------------------------------- actions

    private void appointment(Note n) {
        if (n.apptStart == 0) {
            pickAppointment(n);
            return;
        }
        String[] opts = n.apptEventId != 0
                ? new String[]{"Άνοιγμα στο ημερολόγιο", "Αλλαγή ημέρας/ώρας", "Διαγραφή ραντεβού"}
                : new String[]{"Βάλε το στο ημερολόγιο", "Αλλαγή ημέρας/ώρας", "Διαγραφή ραντεβού"};
        new AlertDialog.Builder(this).setTitle("📅 " + DateParser.format(n.apptStart))
                .setItems(opts, (d, w) -> {
                    if (w == 0) {
                        if (n.apptEventId != 0) {
                            try {
                                startActivity(new Intent(Intent.ACTION_VIEW, CalendarHelper.eventUri(n.apptEventId)));
                            } catch (ActivityNotFoundException ex) {
                                Toast.makeText(this, "Δεν βρέθηκε εφαρμογή ημερολογίου", Toast.LENGTH_SHORT).show();
                            }
                        } else {
                            storeAppointment(n, n.apptStart);
                        }
                    } else if (w == 1) {
                        pickAppointment(n);
                    } else {
                        CalendarHelper.delete(this, n.apptEventId);
                        n.apptEventId = 0;
                        n.apptStart = 0;
                        NoteStore.put(this, n);
                        refreshList();
                    }
                }).show();
    }

    private void pickAppointment(Note n) {
        Calendar c = Calendar.getInstance();
        if (n.apptStart > System.currentTimeMillis()) c.setTimeInMillis(n.apptStart);
        else {
            c.add(Calendar.DAY_OF_YEAR, 1);
            c.set(Calendar.HOUR_OF_DAY, 9);
            c.set(Calendar.MINUTE, 0);
        }
        new DatePickerDialog(this, (dp, y, m, d) -> {
            c.set(y, m, d);
            new TimePickerDialog(this, (tp, h, mi) -> {
                c.set(Calendar.HOUR_OF_DAY, h);
                c.set(Calendar.MINUTE, mi);
                c.set(Calendar.SECOND, 0);
                c.set(Calendar.MILLISECOND, 0);
                storeAppointment(n, c.getTimeInMillis());
            }, c.get(Calendar.HOUR_OF_DAY), c.get(Calendar.MINUTE), true).show();
        }, c.get(Calendar.YEAR), c.get(Calendar.MONTH), c.get(Calendar.DAY_OF_MONTH)).show();
    }

    private void storeAppointment(Note n, long start) {
        n.apptStart = start;
        long id = CalendarHelper.save(this, n);
        if (id != 0) n.apptEventId = id;
        NoteStore.put(this, n);
        Toast.makeText(this, id != 0 ? "Μπήκε στο ημερολόγιο" : "Δεν μπήκε στο ημερολόγιο — δες τις ρυθμίσεις ⚙",
                Toast.LENGTH_LONG).show();
        refreshList();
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
        box.setPadding(Ui.dp(this, 20), Ui.dp(this, 8), Ui.dp(this, 20), 0);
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
                    if (n.apptEventId != 0) CalendarHelper.save(this, n); // keep the calendar entry in step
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
        String msg = "Διαγραφή: " + (n.name.isEmpty() ? n.number : n.name) + ";";
        if (n.apptEventId != 0) msg += "\n(σβήνεται και το ραντεβού από το ημερολόγιο)";
        new AlertDialog.Builder(this)
                .setMessage(msg)
                .setPositiveButton("Διαγραφή", (dlg, w) -> {
                    CalendarHelper.delete(this, n.apptEventId);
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
            if (n.apptStart != 0) sb.append("Ραντεβού: ").append(DateParser.format(n.apptStart)).append('\n');
            if (!n.note.isEmpty()) sb.append("Σημείωση: ").append(n.note).append('\n');
            sb.append('\n');
        }
        Intent i = new Intent(Intent.ACTION_SEND);
        i.setType("text/plain");
        i.putExtra(Intent.EXTRA_SUBJECT, "Υποψήφιοι πελάτες");
        i.putExtra(Intent.EXTRA_TEXT, sb.toString());
        startActivity(Intent.createChooser(i, "Αποστολή λίστας"));
    }
}
