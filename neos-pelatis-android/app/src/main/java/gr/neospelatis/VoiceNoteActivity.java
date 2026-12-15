package gr.neospelatis;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.text.InputType;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.text.Normalizer;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Hands-free note: the phone asks out loud for name, address and a note,
 * listens to the answers, saves, and closes. Nothing needs to be touched.
 */
public class VoiceNoteActivity extends Activity implements TextToSpeech.OnInitListener {
    static final String EXTRA_NUMBER = "number";
    static final String EXTRA_TYPE = "type";
    /** Silent form: no speaking, no listening, the user types (for example during the call). */
    static final String EXTRA_SILENT = "silent";

    private static final int PHONE = 0, NAME = 1, ADDRESS = 2, NOTE = 3, APPT = 4;
    private static final String[] LABELS = {"Τηλέφωνο", "Όνομα", "Διεύθυνση", "Σημείωση", "Ραντεβού"};
    private static final String[] PROMPTS = {"Τηλέφωνο;", "Όνομα;", "Διεύθυνση;", "Σημείωση;", "Ραντεβού;"};

    private static final Set<String> CANCEL = new HashSet<>(Arrays.asList(
            "ακυρο", "ακυρωση", "ακυρωσε", "ακυρωστε", "ακυρο ακυρο"));
    private static final Set<String> SKIP = new HashSet<>(Arrays.asList(
            "τιποτα", "τιποτε", "παραλειψη", "επομενο", "οχι", "δεν ξερω", "κανενα", "κανεις",
            "τιποτα αλλο", "δεν εχει", "παρε", "παμε"));
    private static final Set<String> WRONG = new HashSet<>(Arrays.asList(
            "οχι", "λαθος", "οχι λαθος", "ξανα", "οχι οχι", "αλλαγη"));
    private static final Set<String> DONE = new HashSet<>(Arrays.asList(
            "τελος", "αποθηκευση", "αποθηκευσε", "αποθηκευσε το", "τελειωσαμε"));

    private final Handler h = new Handler(Looper.getMainLooper());
    private final EditText[] fields = new EditText[5];
    private final List<Integer> steps = new ArrayList<>();
    private int stepIdx = 0;
    private int retries = 0;
    private boolean finished = false;   // flow over (saved or cancelled)
    private boolean saved = false;
    private boolean voicePaused = false;
    private boolean confirming = false;     // appointment read back, waiting for "σωστά;"
    private boolean misunderstood = false;  // last answer was heard but not understood as a date
    private boolean apptSaved = false, apptFailed = false;

    private String number = "";
    private String type = "manual";
    private boolean silent = false;
    private Note existing;

    private TextToSpeech tts;
    private boolean ttsOk = false;
    private SpeechRecognizer sr;
    private TextView tvMic;
    private AudioManager am;
    private int savedVolume = -1;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        setShowWhenLocked(true);
        setTurnScreenOn(true);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getSystemService(NotificationManager.class).cancel(CallReceiver.NOTIF_ID);

        Intent i = getIntent();
        number = nz(i.getStringExtra(EXTRA_NUMBER));
        type = nz(i.getStringExtra(EXTRA_TYPE));
        if (type.isEmpty()) type = "manual";
        silent = i.getBooleanExtra(EXTRA_SILENT, false);
        if (!"manual".equals(type)) DebugLog.add(this, "✅ η οθόνη άνοιξε (" + type + ")");
        existing = number.isEmpty() ? null : NoteStore.findByNumber(this, number);

        if (number.isEmpty()) steps.add(PHONE);
        if (existing == null) {
            steps.add(NAME);
            steps.add(ADDRESS);
        }
        steps.add(NOTE);
        if (silent || getSharedPreferences(CallReceiver.SETTINGS, MODE_PRIVATE).getBoolean("askAppt", true)) steps.add(APPT);

        buildUi();
        if (silent) {
            voicePaused = true;
            setMic("✍ Γράψε τα στοιχεία", 0xFF616161);
            EditText firstField = fields[steps.get(0)];
            firstField.requestFocus();
            getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE
                    | WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
            return;
        }
        raiseVolume();

        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            setMic("Χρειάζεται άδεια μικροφώνου — άνοιξε την εφαρμογή «Νέος Πελάτης» για ρύθμιση. Μπορείς να γράψεις με το χέρι.", 0xFFB71C1C);
            voicePaused = true;
            return;
        }
        tts = new TextToSpeech(this, this);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        // Another call ended while this screen was open: keep what we have, start over for the new one.
        super.onNewIntent(intent);
        // The same call can open the screen twice (notification and direct start): keep going.
        if (number.equals(nz(intent.getStringExtra(EXTRA_NUMBER)))) return;
        save();
        setIntent(intent);
        recreate();
    }

    // ---------------------------------------------------------------- UI

    private void buildUi() {
        float d = getResources().getDisplayMetrics().density;
        int pad = (int) (16 * d);

        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(pad, pad, pad, pad);
        scroll.addView(root);
        scroll.setOnApplyWindowInsetsListener((v, ins) -> {
            v.setPadding(0, ins.getSystemWindowInsetTop(), 0, ins.getSystemWindowInsetBottom());
            return ins.consumeSystemWindowInsets();
        });

        TextView title = new TextView(this);
        String head = number.isEmpty() ? "Νέα σημείωση" : "📞 " + number;
        if (existing != null && !existing.name.isEmpty()) head += "\n" + existing.name;
        title.setText(head);
        title.setTextSize(28);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setTextColor(0xFF1B5E20);
        root.addView(title);

        tvMic = new TextView(this);
        tvMic.setTextSize(24);
        tvMic.setTypeface(Typeface.DEFAULT_BOLD);
        tvMic.setTextColor(Color.WHITE);
        tvMic.setGravity(Gravity.CENTER);
        tvMic.setPadding(pad, pad, pad, pad);
        LinearLayout.LayoutParams mlp = new LinearLayout.LayoutParams(-1, -2);
        mlp.topMargin = pad;
        mlp.bottomMargin = pad;
        root.addView(tvMic, mlp);
        setMic("Ετοιμάζομαι…", 0xFF616161);

        for (int s : steps) {
            TextView lab = new TextView(this);
            lab.setText(LABELS[s]);
            lab.setTextSize(16);
            lab.setTextColor(0xFF555555);
            root.addView(lab);
            EditText et = new EditText(this);
            et.setTextSize(24);
            if (s == APPT) et.setHint("π.χ. αύριο στις 10");
            et.setInputType(s == PHONE ? InputType.TYPE_CLASS_PHONE
                    : InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
                    | (s == NOTE ? InputType.TYPE_TEXT_FLAG_MULTI_LINE : 0));
            // Typing by hand stops the voice questions.
            et.setOnTouchListener((v, ev) -> {
                if (ev.getAction() == MotionEvent.ACTION_DOWN) pauseVoice();
                return false;
            });
            fields[s] = et;
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
            lp.bottomMargin = (int) (8 * d);
            if (s == APPT) {
                // Typed appointment, or picked with the calendar button next to it.
                LinearLayout ar = new LinearLayout(this);
                ar.setOrientation(LinearLayout.HORIZONTAL);
                ar.addView(et, new LinearLayout.LayoutParams(0, -2, 1));
                Button pick = Ui.button(this, "📅", 0xFFEF6C00);
                pick.setTextSize(20);
                pick.setOnClickListener(v -> pickAppointment());
                ar.addView(pick, new LinearLayout.LayoutParams((int) (64 * d), -2));
                root.addView(ar, lp);
            } else {
                root.addView(et, lp);
            }
        }

        TextView help = new TextView(this);
        help.setText(silent ? "Ραντεβού: γράψε π.χ. «αύριο 10:00» ή πάτα 📅."
                : "Πες «τίποτα» για να το προσπεράσεις, «τέλος» για αποθήκευση, «άκυρο» για ακύρωση.");
        help.setTextSize(15);
        help.setTextColor(0xFF777777);
        root.addView(help);

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout.LayoutParams rlp = new LinearLayout.LayoutParams(-1, -2);
        rlp.topMargin = pad;
        Button cancel = bigButton("ΑΚΥΡΟ", 0xFF9E9E9E);
        cancel.setOnClickListener(v -> cancelFlow());
        Button ok = bigButton("ΑΠΟΘΗΚΕΥΣΗ", 0xFF2E7D32);
        ok.setOnClickListener(v -> finishFlow());
        cancel.setMinHeight((int) (64 * d));
        ok.setMinHeight((int) (64 * d));
        LinearLayout.LayoutParams b1 = new LinearLayout.LayoutParams(0, -2, 1);
        b1.rightMargin = (int) (8 * d);
        row.addView(cancel, b1);
        row.addView(ok, new LinearLayout.LayoutParams(0, -2, 1.4f));
        root.addView(row, rlp);

        setContentView(scroll);
    }

    private void pickAppointment() {
        pauseVoice();
        java.util.Calendar c = java.util.Calendar.getInstance();
        DateParser.Result cur = DateParser.parse(text(APPT), c);
        if (cur != null) c.setTimeInMillis(cur.start);
        else {
            c.add(java.util.Calendar.DAY_OF_YEAR, 1);
            c.set(java.util.Calendar.HOUR_OF_DAY, 9);
            c.set(java.util.Calendar.MINUTE, 0);
        }
        new android.app.DatePickerDialog(this, (dp, y, m, dd) -> {
            c.set(y, m, dd);
            new android.app.TimePickerDialog(this, (tp, hh, mi) -> {
                c.set(java.util.Calendar.HOUR_OF_DAY, hh);
                c.set(java.util.Calendar.MINUTE, mi);
                fields[APPT].setText(DateParser.format(c.getTimeInMillis()));
            }, c.get(java.util.Calendar.HOUR_OF_DAY), c.get(java.util.Calendar.MINUTE), true).show();
        }, c.get(java.util.Calendar.YEAR), c.get(java.util.Calendar.MONTH), c.get(java.util.Calendar.DAY_OF_MONTH)).show();
    }

    private Button bigButton(String text, int color) {
        Button b = new Button(this);
        b.setText(text);
        b.setTextSize(20);
        b.setTextColor(Color.WHITE);
        GradientDrawable g = new GradientDrawable();
        g.setColor(color);
        g.setCornerRadius(16 * getResources().getDisplayMetrics().density);
        b.setBackground(g);
        return b;
    }

    private void setMic(String text, int color) {
        tvMic.setText(text);
        GradientDrawable g = new GradientDrawable();
        g.setColor(color);
        g.setCornerRadius(16 * getResources().getDisplayMetrics().density);
        tvMic.setBackground(g);
    }

    private void highlight(int step) {
        for (int s : steps) {
            fields[s].setBackgroundColor(s == step ? 0xFFE8F5E9 : Color.TRANSPARENT);
        }
    }

    // ---------------------------------------------------------------- voice flow

    @Override
    public void onInit(int status) {
        if (status == TextToSpeech.SUCCESS) {
            int r = tts.setLanguage(new Locale("el", "GR"));
            ttsOk = r != TextToSpeech.LANG_MISSING_DATA && r != TextToSpeech.LANG_NOT_SUPPORTED;
            tts.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build());
            tts.setSpeechRate(1.05f);
            tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) {}
                @Override public void onDone(String id) { h.post(() -> afterSpeech(id)); }
                @Override public void onError(String id) { h.post(() -> afterSpeech(id)); }
            });
        }
        // Give the phone a moment to leave call mode before using speaker and microphone.
        h.postDelayed(this::runStep, 700);
    }

    private void runStep() {
        if (finished || voicePaused || isDestroyed()) return;
        if (stepIdx >= steps.size()) {
            finishFlow();
            return;
        }
        int s = steps.get(stepIdx);
        highlight(s);
        String p = PROMPTS[s];
        if (s == NOTE && existing != null && retries == 0) {
            p = (existing.name.isEmpty() ? "Γνωστός αριθμός." : "Ξανά: " + existing.name + ".") + " Σημείωση;";
        }
        if (s == APPT && confirming) {
            DateParser.Result r = DateParser.parse(text(APPT), java.util.Calendar.getInstance());
            p = (r == null ? text(APPT) : DateParser.spoken(r.start)) + ". Σωστά;";
        } else if (retries > 0) {
            p = (misunderstood ? "Δεν κατάλαβα την ημέρα. " : "Δεν άκουσα. ") + p;
        }
        setMic("🔊 " + (s == APPT && confirming ? "Σωστά;" : LABELS[s] + ";"), 0xFF1565C0);
        speak(p, "ask");
    }

    private void speak(String text, String id) {
        if (ttsOk) {
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, id);
        } else {
            h.postDelayed(() -> afterSpeech(id), 400);
        }
    }

    private void afterSpeech(String id) {
        if ("ask".equals(id)) {
            listen();
        } else if ("bye".equals(id)) {
            finishAndRemoveTask();
        }
    }

    private void listen() {
        if (finished || voicePaused || isDestroyed()) return;
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            setMic("Η αναγνώριση φωνής δεν είναι διαθέσιμη. Γράψε με το χέρι.", 0xFFB71C1C);
            voicePaused = true;
            return;
        }
        destroyRecognizer();
        sr = SpeechRecognizer.createSpeechRecognizer(this);
        sr.setRecognitionListener(new Listener());
        Intent ri = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        ri.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        ri.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "el-GR");
        ri.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "el-GR");
        ri.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        ri.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        ri.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1500L);
        ri.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
        setMic("🎤 ΜΙΛΑ ΤΩΡΑ — " + (confirming ? "σωστά;" : LABELS[steps.get(stepIdx)]), 0xFF2E7D32);
        try {
            sr.startListening(ri);
        } catch (Exception ex) {
            onHeardNothing();
        }
    }

    private class Listener implements RecognitionListener {
        @Override public void onReadyForSpeech(Bundle params) {}
        @Override public void onBeginningOfSpeech() {}
        @Override public void onRmsChanged(float rmsdB) {}
        @Override public void onBufferReceived(byte[] buffer) {}
        @Override public void onEndOfSpeech() { setMic("…", 0xFF616161); }
        @Override public void onEvent(int eventType, Bundle params) {}

        @Override
        public void onPartialResults(Bundle r) {
            String t = first(r);
            if (t != null && !t.isEmpty() && stepIdx < steps.size() && !confirming) {
                fields[steps.get(stepIdx)].setText(t);
            }
        }

        @Override
        public void onResults(Bundle r) {
            String t = first(r);
            if (t == null || t.trim().isEmpty()) onHeardNothing();
            else handleText(t.trim());
        }

        @Override
        public void onError(int error) {
            if (finished || voicePaused) return;
            if (error == SpeechRecognizer.ERROR_RECOGNIZER_BUSY) {
                destroyRecognizer();
                h.postDelayed(VoiceNoteActivity.this::listen, 600);
            } else if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                setMic("Χρειάζεται άδεια μικροφώνου.", 0xFFB71C1C);
                voicePaused = true;
            } else {
                onHeardNothing();
            }
        }
    }

    private static String first(Bundle r) {
        if (r == null) return null;
        ArrayList<String> l = r.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        return (l == null || l.isEmpty()) ? null : l.get(0);
    }

    private void onHeardNothing() {
        if (finished || voicePaused || stepIdx >= steps.size()) return;
        if (confirming) { // silence after the read-back counts as "yes"
            confirming = false;
            next(text(APPT));
            return;
        }
        misunderstood = false;
        if (retries < 1) {
            retries++;
            fields[steps.get(stepIdx)].setText("");
            runStep();
        } else {
            next("");
        }
    }

    private void handleText(String text) {
        if (finished || voicePaused || stepIdx >= steps.size()) return;
        String n = norm(text);
        if (CANCEL.contains(n)) {
            cancelFlow();
            return;
        }
        if (confirming) {
            confirming = false;
            if (WRONG.contains(n)) {
                fields[APPT].setText("");
                retries = 0;
                misunderstood = false;
                runStep();
            } else {
                next(text(APPT));
            }
            return;
        }
        if (DONE.contains(n)) {
            if (!confirming) fields[steps.get(stepIdx)].setText("");
            finishFlow();
            return;
        }
        if (SKIP.contains(n)) {
            next("");
            return;
        }
        if (steps.get(stepIdx) == PHONE) {
            String digits = text.replaceAll("[^0-9+]", "");
            if (digits.replace("+", "").length() < 6) {
                onHeardNothing();
                return;
            }
            text = digits;
        }
        if (steps.get(stepIdx) == APPT) {
            DateParser.Result r = DateParser.parse(text, java.util.Calendar.getInstance());
            if (r == null) {
                if (retries < 1) {
                    retries++;
                    misunderstood = true;
                    fields[APPT].setText("");
                    runStep();
                } else {
                    next(text); // kept as text in the note
                }
                return;
            }
            fields[APPT].setText(DateParser.format(r.start));
            confirming = true;
            runStep();
            return;
        }
        next(text);
    }

    private void next(String value) {
        fields[steps.get(stepIdx)].setText(value);
        stepIdx++;
        retries = 0;
        runStep();
    }

    private void pauseVoice() {
        if (voicePaused || finished || silent) return;
        voicePaused = true;
        destroyRecognizer();
        if (tts != null) tts.stop();
        setMic("✍ Γράψε και πάτα ΑΠΟΘΗΚΕΥΣΗ", 0xFF616161);
    }

    private void finishFlow() {
        if (finished) return;
        finished = true;
        destroyRecognizer();
        save();
        String name = existing != null ? existing.name : text(NAME);
        if (silent) {
            setMic(apptFailed ? "✅ Αποθηκεύτηκε — ⚠ το ραντεβού δεν μπήκε στο ημερολόγιο" : "✅ Αποθηκεύτηκε", 0xFF2E7D32);
            if (apptFailed) android.widget.Toast.makeText(this, "Το ραντεβού δεν μπήκε στο ημερολόγιο — δες ⚙", android.widget.Toast.LENGTH_LONG).show();
            h.postDelayed(this::finishAndRemoveTask, apptFailed ? 2500 : 700);
            return;
        }
        setMic(apptFailed ? "✅ Αποθηκεύτηκε — ⚠ το ραντεβού δεν μπήκε στο ημερολόγιο" : "✅ Αποθηκεύτηκε", 0xFF2E7D32);
        String bye = "Αποθηκεύτηκε." + (name.isEmpty() ? "" : " " + name + ".");
        if (apptSaved) bye += " Το ραντεβού μπήκε στο ημερολόγιο.";
        if (apptFailed) bye += " Προσοχή, το ραντεβού δεν μπήκε στο ημερολόγιο.";
        speak(bye, "bye");
        h.postDelayed(this::finishAndRemoveTask, 6000);
    }

    private void cancelFlow() {
        if (finished) return;
        finished = true;
        saved = true; // nothing to keep
        destroyRecognizer();
        setMic("Ακυρώθηκε", 0xFF616161);
        speak("Ακυρώθηκε.", "bye");
        h.postDelayed(this::finishAndRemoveTask, 4000);
    }

    // ---------------------------------------------------------------- saving

    private String text(int step) {
        EditText et = fields[step];
        return et == null ? "" : et.getText().toString().trim();
    }

    private void save() {
        if (saved) return;
        saved = true;
        if ("test".equals(type)) return; // the settings test button: nothing to keep
        String note = text(NOTE);
        Note n;
        if (existing != null) {
            n = NoteStore.findByNumber(this, number);
            if (n == null) n = existing;
            if (!note.isEmpty()) {
                String stamp = new SimpleDateFormat("dd/MM HH:mm", Locale.getDefault()).format(new Date());
                n.note = n.note.isEmpty() ? note : n.note + "\n" + stamp + ": " + note;
            }
        } else {
            n = new Note();
            n.number = steps.contains(PHONE) ? text(PHONE) : number;
            n.name = text(NAME);
            n.address = text(ADDRESS);
            n.note = note;
            n.type = type;
        }

        String appt = text(APPT);
        if (!appt.isEmpty()) {
            DateParser.Result r = DateParser.parse(appt, java.util.Calendar.getInstance());
            if (r == null) {
                n.note = (n.note.isEmpty() ? "" : n.note + "\n") + "Ραντεβού: " + appt;
            } else {
                // A repeat call before the appointment moves it; after it, a new one is made.
                if (n.apptStart < System.currentTimeMillis()) n.apptEventId = 0;
                n.apptStart = r.start;
                long id = CalendarHelper.save(this, n);
                if (id != 0) {
                    n.apptEventId = id;
                    apptSaved = true;
                } else {
                    apptFailed = true;
                }
            }
        }
        NoteStore.put(this, n);
    }

    // ---------------------------------------------------------------- housekeeping

    private void raiseVolume() {
        am = getSystemService(AudioManager.class);
        try {
            int max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
            int cur = am.getStreamVolume(AudioManager.STREAM_MUSIC);
            int want = Math.round(max * 0.8f);
            if (getSharedPreferences(CallReceiver.SETTINGS, MODE_PRIVATE).getBoolean("loud", true) && cur < want) {
                savedVolume = cur;
                am.setStreamVolume(AudioManager.STREAM_MUSIC, want, 0);
            }
        } catch (Exception ignored) {
        }
    }

    private void destroyRecognizer() {
        if (sr != null) {
            try {
                sr.cancel();
                sr.destroy();
            } catch (Exception ignored) {
            }
            sr = null;
        }
    }

    @Override
    protected void onDestroy() {
        if (!isChangingConfigurations()) save(); // leaving early still keeps the number and what was said
        h.removeCallbacksAndMessages(null);
        destroyRecognizer();
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
        if (savedVolume >= 0) {
            try {
                am.setStreamVolume(AudioManager.STREAM_MUSIC, savedVolume, 0);
            } catch (Exception ignored) {
            }
        }
        super.onDestroy();
    }

    static String norm(String s) {
        String n = Normalizer.normalize(s.toLowerCase(new Locale("el", "GR")), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
        return n.replaceAll("[^\\p{L}\\p{N} ]", " ").trim().replaceAll("\\s+", " ");
    }

    private static String nz(String s) {
        return s == null ? "" : s;
    }
}
