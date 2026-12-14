package gr.neospelatis;

import java.text.Normalizer;
import java.util.Calendar;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Understands spoken Greek appointment phrases such as
 * "αύριο στις 10", "Τρίτη στις 9 και μισή", "15 Δεκεμβρίου στις 6 το απόγευμα",
 * "μεθαύριο 11:30", "16/12 στις 10:00". Plain Java, no Android classes, so it can be tested anywhere.
 */
public final class DateParser {

    public static final class Result {
        public long start;
        public boolean hasTime;
    }

    private static final Locale EL = new Locale("el", "GR");

    private static final Map<String, Integer> NUM = new HashMap<>();
    private static final Map<String, Integer> WEEKDAY = new HashMap<>();
    private static final Map<String, Integer> MONTH = new HashMap<>();

    static {
        String[][] nums = {
                {"ενα", "1"}, {"μια", "1"}, {"μιαν", "1"}, {"δυο", "2"}, {"τρεισ", "3"}, {"τρια", "3"},
                {"τεσσερισ", "4"}, {"τεσσερα", "4"}, {"πεντε", "5"}, {"εξι", "6"}, {"επτα", "7"},
                {"εφτα", "7"}, {"οκτω", "8"}, {"οχτω", "8"}, {"εννια", "9"}, {"εννεα", "9"},
                {"δεκα", "10"}, {"εντεκα", "11"}, {"δωδεκα", "12"}};
        for (String[] n : nums) NUM.put(n[0], Integer.parseInt(n[1]));

        Object[][] days = {
                {"δευτερα", Calendar.MONDAY}, {"δευτερασ", Calendar.MONDAY},
                {"τριτη", Calendar.TUESDAY}, {"τριτησ", Calendar.TUESDAY},
                {"τεταρτη", Calendar.WEDNESDAY}, {"τεταρτησ", Calendar.WEDNESDAY},
                {"πεμπτη", Calendar.THURSDAY}, {"πεμπτησ", Calendar.THURSDAY},
                {"παρασκευη", Calendar.FRIDAY}, {"παρασκευησ", Calendar.FRIDAY},
                {"σαββατο", Calendar.SATURDAY}, {"σαββατου", Calendar.SATURDAY},
                {"κυριακη", Calendar.SUNDAY}, {"κυριακησ", Calendar.SUNDAY}};
        for (Object[] d : days) WEEKDAY.put((String) d[0], (Integer) d[1]);

        String[][] months = {
                {"ιανουαριου", "0"}, {"ιανουαριοσ", "0"}, {"φεβρουαριου", "1"}, {"φεβρουαριοσ", "1"},
                {"μαρτιου", "2"}, {"μαρτιοσ", "2"}, {"απριλιου", "3"}, {"απριλιοσ", "3"},
                {"μαιου", "4"}, {"μαιοσ", "4"}, {"μαη", "4"}, {"ιουνιου", "5"}, {"ιουνιοσ", "5"},
                {"ιουλιου", "6"}, {"ιουλιοσ", "6"}, {"αυγουστου", "7"}, {"αυγουστοσ", "7"},
                {"σεπτεμβριου", "8"}, {"σεπτεμβριοσ", "8"}, {"οκτωβριου", "9"}, {"οκτωβριοσ", "9"},
                {"νοεμβριου", "10"}, {"νοεμβριοσ", "10"}, {"δεκεμβριου", "11"}, {"δεκεμβριοσ", "11"}};
        for (String[] m : months) MONTH.put(m[0], Integer.parseInt(m[1]));
    }

    private static final Pattern HHMM = Pattern.compile("(?<![\\p{L}\\p{N}])(\\d{1,2})[:.](\\d{2})(?![\\p{L}\\p{N}])");
    private static final Pattern NUMERIC_DATE = Pattern.compile("(?<![\\p{L}\\p{N}])(\\d{1,2})/(\\d{1,2})(?:/(\\d{2,4}))?(?![\\p{L}\\p{N}])");
    private static final Pattern NAMED_DATE = Pattern.compile("(?<![\\p{L}\\p{N}])(\\d{1,2}) (\\p{L}+)");
    private static final Pattern AT_HOUR = Pattern.compile("(?<![\\p{L}\\p{N}])στισ (\\d{1,2})(?![\\p{L}\\p{N}])");
    private static final Pattern HOUR_WITH_PERIOD = Pattern.compile(
            "(?<![\\p{L}\\p{N}])(\\d{1,2}) (?:η ωρα|ακριβως|το πρωι|το μεσημερι|το απογευμα|το βραδυ|πμ|μμ)");

    private DateParser() {}

    /** Lower case, no accents, final sigma as plain sigma, number words as digits. */
    static String normalize(String s) {
        String n = Normalizer.normalize(s.toLowerCase(EL), Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        n = n.replace('ς', 'σ');
        n = n.replaceAll("[^\\p{L}\\p{N}:/. ]", " ").replaceAll("\\.(?!\\d)", " ");
        StringBuilder out = new StringBuilder();
        for (String w : n.trim().split("\\s+")) {
            Integer v = NUM.get(w);
            if (out.length() > 0) out.append(' ');
            out.append(v != null ? String.valueOf(v) : w);
        }
        return out.toString();
    }

    /** Returns null when no day and no time could be found. */
    public static Result parse(String text, Calendar now) {
        if (text == null) return null;
        String s = normalize(text);

        Calendar c = (Calendar) now.clone();
        c.set(Calendar.SECOND, 0);
        c.set(Calendar.MILLISECOND, 0);
        boolean haveDay = false;

        // ---- time first, then blank it out so its digits are not mistaken for a date
        int hour = -1, minute = 0;
        Matcher m = HHMM.matcher(s);
        if (m.find()) {
            int hh = Integer.parseInt(m.group(1)), mm = Integer.parseInt(m.group(2));
            if (hh <= 24 && mm < 60) {
                hour = hh;
                minute = mm;
                s = s.substring(0, m.start()) + " στισ_ " + s.substring(m.end());
            }
        }
        if (hour < 0) {
            m = AT_HOUR.matcher(s);
            boolean found = false;
            while (m.find()) {
                // "στις 15 Δεκεμβρίου" is a day, not a time
                String rest = s.substring(m.end()).trim();
                String nextWord = rest.isEmpty() ? "" : rest.split(" ")[0];
                if (!MONTH.containsKey(nextWord) && !rest.startsWith("του μηνα")) {
                    found = true;
                    break;
                }
            }
            if (!found) {
                m = HOUR_WITH_PERIOD.matcher(s);
                found = m.find();
            }
            if (found) {
                int hh = Integer.parseInt(m.group(1));
                if (hh <= 24) {
                    hour = hh;
                    s = s.substring(0, m.start()) + " στισ_ " + s.substring(m.end());
                }
            }
        }
        if (hour >= 0) {
            if (s.contains("και μιση")) minute = 30;
            else if (s.contains("και τεταρτο")) minute = 15;
            else if (s.contains("παρα τεταρτο")) {
                minute = 45;
                hour = hour == 0 ? 23 : hour - 1;
            }
            boolean pm = s.contains("απογευμα") || s.contains("βραδυ") || s.contains(" μμ");
            boolean noon = s.contains("μεσημερι");
            boolean am = s.contains("πρωι") || s.contains(" πμ");
            if (pm && hour < 12) hour += 12;
            else if (noon && hour <= 5) hour += 12;
            else if (!am && !noon && hour >= 1 && hour <= 7) hour += 12; // work hours: "στις 5" means 17:00
            if (hour == 24) hour = 0;
        }

        // ---- day
        m = NUMERIC_DATE.matcher(s);
        Matcher named = NAMED_DATE.matcher(s);
        Integer namedMonth = null;
        int namedDay = 0;
        while (named.find()) {
            Integer mo = MONTH.get(named.group(2));
            if (mo != null) {
                namedMonth = mo;
                namedDay = Integer.parseInt(named.group(1));
                break;
            }
        }
        if (m.find()) {
            int day = Integer.parseInt(m.group(1)), mon = Integer.parseInt(m.group(2)) - 1;
            if (day >= 1 && day <= 31 && mon >= 0 && mon <= 11) {
                setDate(c, now, day, mon, m.group(3));
                haveDay = true;
            }
        } else if (namedMonth != null && namedDay >= 1 && namedDay <= 31) {
            setDate(c, now, namedDay, namedMonth, null);
            haveDay = true;
        } else if (s.contains("μεθαυριο")) {
            c.add(Calendar.DAY_OF_YEAR, 2);
            haveDay = true;
        } else if (s.contains("αυριο")) {
            c.add(Calendar.DAY_OF_YEAR, 1);
            haveDay = true;
        } else if (s.contains("σημερα")) {
            haveDay = true;
        } else {
            for (String w : s.split(" ")) {
                Integer wd = WEEKDAY.get(w);
                if (wd != null) {
                    int diff = (wd - now.get(Calendar.DAY_OF_WEEK) + 7) % 7;
                    if (diff == 0) diff = 7;
                    if (s.contains("αλλη") || s.contains("επομενη")) diff += 7;
                    c.add(Calendar.DAY_OF_YEAR, diff);
                    haveDay = true;
                    break;
                }
            }
        }

        if (!haveDay && hour < 0) return null;

        Result r = new Result();
        r.hasTime = hour >= 0;
        c.set(Calendar.HOUR_OF_DAY, r.hasTime ? hour : 9);
        c.set(Calendar.MINUTE, r.hasTime ? minute : 0);
        if (!haveDay && c.getTimeInMillis() <= now.getTimeInMillis()) {
            c.add(Calendar.DAY_OF_YEAR, 1); // "στις 10" said in the afternoon means tomorrow
        }
        r.start = c.getTimeInMillis();
        return r;
    }

    private static void setDate(Calendar c, Calendar now, int day, int month, String year) {
        c.set(Calendar.DAY_OF_MONTH, 1);
        c.set(Calendar.MONTH, month);
        if (year != null) {
            int y = Integer.parseInt(year);
            c.set(Calendar.YEAR, y < 100 ? 2000 + y : y);
        }
        c.set(Calendar.DAY_OF_MONTH, Math.min(day, c.getActualMaximum(Calendar.DAY_OF_MONTH)));
        if (year == null) {
            Calendar today = (Calendar) now.clone();
            today.set(Calendar.HOUR_OF_DAY, 0);
            today.set(Calendar.MINUTE, 0);
            today.set(Calendar.SECOND, 0);
            today.set(Calendar.MILLISECOND, 0);
            if (c.before(today)) c.add(Calendar.YEAR, 1);
        }
    }

    // ---------------------------------------------------------------- formatting

    private static final String[] DAYS = {"", "Κυριακή", "Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο"};
    private static final String[] MONTHS_GEN = {"Ιανουαρίου", "Φεβρουαρίου", "Μαρτίου", "Απριλίου", "Μαΐου",
            "Ιουνίου", "Ιουλίου", "Αυγούστου", "Σεπτεμβρίου", "Οκτωβρίου", "Νοεμβρίου", "Δεκεμβρίου"};

    /** Short form shown in the field and the list; parse() reads it back. */
    public static String format(long t) {
        Calendar c = Calendar.getInstance();
        c.setTimeInMillis(t);
        return String.format(Locale.US, "%s %d/%d στις %d:%02d", DAYS[c.get(Calendar.DAY_OF_WEEK)],
                c.get(Calendar.DAY_OF_MONTH), c.get(Calendar.MONTH) + 1,
                c.get(Calendar.HOUR_OF_DAY), c.get(Calendar.MINUTE));
    }

    /** Form read out loud. */
    public static String spoken(long t) {
        Calendar c = Calendar.getInstance();
        c.setTimeInMillis(t);
        int h = c.get(Calendar.HOUR_OF_DAY), mi = c.get(Calendar.MINUTE);
        String time = mi == 0 ? String.valueOf(h) : mi == 30 ? h + " και μισή" : h + " και " + mi;
        return DAYS[c.get(Calendar.DAY_OF_WEEK)] + " " + c.get(Calendar.DAY_OF_MONTH) + " "
                + MONTHS_GEN[c.get(Calendar.MONTH)] + ", στις " + time;
    }
}
