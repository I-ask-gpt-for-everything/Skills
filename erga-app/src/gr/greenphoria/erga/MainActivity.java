package gr.greenphoria.erga;

import android.Manifest;
import android.location.Address;
import android.location.Geocoder;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Handler;
import android.os.Looper;
import android.app.Activity;
import android.content.ContentResolver;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.provider.OpenableColumns;
import android.provider.ContactsContract;
import android.util.Base64;
import android.widget.LinearLayout;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.CalendarContract;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * The app is a local web page (assets/index.html) inside a WebView.
 * This class gives the page what a browser page cannot do on its own:
 * pick or take photos, print to PDF, share to other apps (Claude, Viber, mail),
 * save files where the user chooses, and add appointments to the phone calendar.
 */
public class MainActivity extends Activity {
    private static final int REQ_PICK = 1;
    private static final int REQ_SAVE = 2;

    private WebView web;
    private ValueCallback<Uri[]> pickCallback;
    private Uri cameraUri;
    private byte[] pendingSave;
    private String pendingShare;
    private String contactsGroup;
    private final ArrayList<Uri> outgoing = new ArrayList<>();
    private static final int REQ_CONTACTS = 3;
    private static final int REQ_LOCATION = 4;
    private boolean locationSent;
    private int locationReq;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.parseColor("#2f5d3a"));
        getWindow().setNavigationBarColor(Color.parseColor("#f6f4ee"));

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#f6f4ee"));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        // No setTextZoom: the page follows the phone's own font size setting.

        // Android 15 draws apps edge to edge, under the status bar, the navigation bar
        // and the keyboard. Two coloured spacers keep the page between them.
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.parseColor("#f6f4ee"));
        View topBar = new View(this);
        topBar.setBackgroundColor(Color.parseColor("#2f5d3a"));
        View bottomBar = new View(this);
        bottomBar.setBackgroundColor(Color.parseColor("#f6f4ee"));
        root.addView(topBar, new LinearLayout.LayoutParams(-1, 0));
        root.addView(web, new LinearLayout.LayoutParams(-1, 0, 1f));
        root.addView(bottomBar, new LinearLayout.LayoutParams(-1, 0));
        root.setOnApplyWindowInsetsListener((View v, WindowInsets insets) -> {
            int top, bottom, left, right;
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                android.graphics.Insets ime = insets.getInsets(WindowInsets.Type.ime());
                top = bars.top; left = bars.left; right = bars.right;
                bottom = Math.max(bars.bottom, ime.bottom);
            } else {
                return insets; // Android 8-10: the system already keeps the window clear (adjustResize)
            }
            topBar.getLayoutParams().height = top;
            bottomBar.getLayoutParams().height = bottom;
            v.setPadding(left, 0, right, 0);
            topBar.requestLayout();
            bottomBar.requestLayout();
            return WindowInsets.CONSUMED;
        });

        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if ("file".equals(u.getScheme())) return false;
                openExternal(u);
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (pickCallback != null) pickCallback.onReceiveValue(null);
                pickCallback = cb;
                cameraUri = null;
                if (p.isCaptureEnabled()) {
                    try {
                        File dir = new File(getCacheDir(), "share");
                        dir.mkdirs();
                        File f = new File(dir, "cam_" + System.currentTimeMillis() + ".jpg");
                        f.createNewFile();
                        cameraUri = ShareProvider.uriFor(f.getName());
                        Intent cam = new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE);
                        cam.putExtra(android.provider.MediaStore.EXTRA_OUTPUT, cameraUri);
                        cam.setClipData(ClipData.newRawUri("photo", cameraUri));
                        cam.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        startActivityForResult(cam, REQ_PICK);
                        return true;
                    } catch (Exception e) {
                        cameraUri = null; // fall back to the picker
                    }
                }
                Intent pick = pickIntent(p);
                if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) {
                    pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                }
                try {
                    startActivityForResult(pick, REQ_PICK);
                } catch (ActivityNotFoundException e) {
                    pickCallback = null;
                    return false;
                }
                return true;
            }
        });

        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        setContentView(root);
        pendingShare = sharedJson(getIntent());
        web.loadUrl("file:///android_asset/index.html");
    }

    /** WebView's own createIntent() keeps only the first accept type, and ".csv"-style
     *  extensions are not mime types, so build the picker intent with every type. */
    private static Intent pickIntent(WebChromeClient.FileChooserParams p) {
        java.util.LinkedHashSet<String> mimes = new java.util.LinkedHashSet<>();
        String[] acc = p.getAcceptTypes();
        if (acc != null) for (String a0 : acc) for (String a : a0.split(",")) {
            a = a.trim().toLowerCase(java.util.Locale.ROOT);
            if (a.isEmpty()) continue;
            if (a.startsWith(".")) {
                String m = android.webkit.MimeTypeMap.getSingleton().getMimeTypeFromExtension(a.substring(1));
                if (m != null) mimes.add(m);
                if (a.equals(".csv")) { mimes.add("text/csv"); mimes.add("text/comma-separated-values"); }
                if (a.equals(".xlsx")) mimes.add("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
            } else if (a.contains("/")) mimes.add(a);
        }
        Intent i = new Intent(Intent.ACTION_GET_CONTENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        if (mimes.isEmpty() || mimes.contains("*/*")) { i.setType("*/*"); return i; }
        if (mimes.size() == 1) { i.setType(mimes.iterator().next()); return i; }
        boolean allImg = true;
        for (String m : mimes) if (!m.startsWith("image/")) allImg = false;
        i.setType(allImg ? "image/*" : "*/*");
        i.putExtra(Intent.EXTRA_MIME_TYPES, mimes.toArray(new String[0]));
        return i;
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        String json = sharedJson(intent);
        if (json != null) web.evaluateJavascript("window.onShared && window.onShared(" + json + ")", null);
    }

    /** Text and images another app shared to this one, as JSON {text, images:[data URLs]}. */
    private String sharedJson(Intent i) {
        if (i == null) return null;
        String a = i.getAction();
        if (!Intent.ACTION_SEND.equals(a) && !Intent.ACTION_SEND_MULTIPLE.equals(a) && !Intent.ACTION_VIEW.equals(a)) return null;
        try {
            JSONObject o = new JSONObject();
            CharSequence t = i.getCharSequenceExtra(Intent.EXTRA_TEXT);
            CharSequence subj = i.getCharSequenceExtra(Intent.EXTRA_SUBJECT);
            StringBuilder sb = new StringBuilder((subj != null ? subj + "\n" : "") + (t != null ? t : ""));
            JSONArray imgs = new JSONArray(), files = new JSONArray();
            java.util.List<Uri> uris = new ArrayList<>();
            if (Intent.ACTION_VIEW.equals(a)) {
                if (i.getData() != null) uris.add(i.getData());
            } else if (Intent.ACTION_SEND.equals(a)) {
                Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM);
                if (u != null) uris.add(u);
            } else {
                ArrayList<Uri> l = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
                if (l != null) uris.addAll(l);
            }
            for (Uri u : uris) {
                String mime = getContentResolver().getType(u);
                if (mime == null) mime = i.getType();
                String name = displayName(u);
                // Λίστες (Excel, CSV): πάνε ως αρχεία στη σελίδα, για εισαγωγή φυτών.
                if (isSheet(name, mime)) {
                    try (InputStream in = getContentResolver().openInputStream(u)) {
                        ByteArrayOutputStream buf = new ByteArrayOutputStream();
                        byte[] b = new byte[65536];
                        int n;
                        while ((n = in.read(b)) > 0 && buf.size() < 8000000) buf.write(b, 0, n);
                        JSONObject f = new JSONObject();
                        f.put("name", name == null ? "" : name);
                        f.put("mime", mime == null ? "" : mime);
                        f.put("data", Base64.encodeToString(buf.toByteArray(), Base64.NO_WRAP));
                        files.put(f);
                    } catch (Exception ignored) { }
                    continue;
                }
                // A chat exported from WhatsApp arrives as a .txt file: its text goes into the message.
                if (mime != null && mime.startsWith("text/")) {
                    try (InputStream in = getContentResolver().openInputStream(u)) {
                        ByteArrayOutputStream buf = new ByteArrayOutputStream();
                        byte[] b = new byte[65536];
                        int n;
                        while ((n = in.read(b)) > 0 && buf.size() < 400000) buf.write(b, 0, n);
                        sb.append(sb.length() > 0 ? "\n\n" : "").append(new String(buf.toByteArray(), StandardCharsets.UTF_8));
                    } catch (Exception ignored) { }
                    continue;
                }
                if (mime == null || !mime.startsWith("image/")) {
                    JSONObject f = new JSONObject();
                    f.put("name", name == null ? "" : name); f.put("mime", mime == null ? "" : mime); f.put("data", "");
                    files.put(f);
                    continue;
                }
                try (InputStream in = getContentResolver().openInputStream(u)) {
                    ByteArrayOutputStream buf = new ByteArrayOutputStream();
                    byte[] b = new byte[65536];
                    int n;
                    while ((n = in.read(b)) > 0) buf.write(b, 0, n);
                    imgs.put("data:" + mime + ";base64," + Base64.encodeToString(buf.toByteArray(), Base64.NO_WRAP));
                } catch (Exception ignored) { }
            }
            String text = sb.toString().trim();
            o.put("text", text);
            o.put("images", imgs);
            o.put("files", files);
            if (text.isEmpty() && imgs.length() == 0 && files.length() == 0) return null;
            return o.toString();
        } catch (Exception e) {
            return null;
        }
    }

    private String displayName(Uri u) {
        try (Cursor c = getContentResolver().query(u, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            if (c != null && c.moveToFirst() && !c.isNull(0)) return c.getString(0);
        } catch (Exception ignored) { }
        String p = u.getLastPathSegment();
        return p == null ? "" : p.substring(p.lastIndexOf('/') + 1);
    }

    private static boolean isSheet(String name, String mime) {
        String n = name == null ? "" : name.toLowerCase(java.util.Locale.ROOT);
        if (n.endsWith(".csv") || n.endsWith(".tsv") || n.endsWith(".xlsx") || n.endsWith(".xls") || n.endsWith(".ods")) return true;
        if (mime == null) return false;
        return mime.contains("csv") || mime.contains("tab-separated") || mime.contains("spreadsheet") || mime.contains("ms-excel")
            || mime.contains("opendocument.spreadsheet");
    }

    private static String jsString(String s) {
        StringBuilder b = new StringBuilder("\"");
        for (char c : s.toCharArray()) {
            switch (c) {
                case '"': b.append("\\\""); break;
                case '\\': b.append("\\\\"); break;
                case '\n': b.append("\\n"); break;
                case '\r': break;
                case ' ': b.append("\\u2028"); break;
                case ' ': b.append("\\u2029"); break;
                default:
                    if (c < 0x20) b.append(String.format("\\u%04x", (int) c)); else b.append(c);
            }
        }
        return b.append('"').toString();
    }

    private void openExternal(Uri u) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u));
        } catch (ActivityNotFoundException e) {
            toast("Δεν βρέθηκε εφαρμογή για αυτό");
        }
    }

    /* ---------- θέση (για τη διεύθυνση του έργου) ---------- */
    private boolean hasLocationPermission() {
        return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    @SuppressWarnings({"MissingPermission", "deprecation"})
    private void fetchLocation() {
        locationSent = false;
        final int my = ++locationReq;
        LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        if (lm == null) { sendLocation(null, "off"); return; }
        Location last = null;
        for (String pr : lm.getProviders(true)) {
            try {
                Location l = lm.getLastKnownLocation(pr);
                if (l != null && (last == null || l.getTime() > last.getTime())) last = l;
            } catch (SecurityException e) { /* no permission for this provider */ }
        }
        final Location fallback = last;
        // A fix from the last two minutes is good enough and answers at once.
        if (last != null && System.currentTimeMillis() - last.getTime() < 120000) { sendLocation(last, null); return; }
        String prov = lm.isProviderEnabled(LocationManager.GPS_PROVIDER) ? LocationManager.GPS_PROVIDER
            : lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER) ? LocationManager.NETWORK_PROVIDER : null;
        if (prov == null) { sendLocation(fallback, fallback == null ? "off" : null); return; }
        Handler h = new Handler(Looper.getMainLooper());
        LocationListener ll = new LocationListener() {
            @Override public void onLocationChanged(Location l) { if (my == locationReq) sendLocation(l, null); }
            @Override public void onStatusChanged(String p, int st, Bundle b) { }
            @Override public void onProviderEnabled(String p) { }
            @Override public void onProviderDisabled(String p) { }
        };
        h.postDelayed(() -> { lm.removeUpdates(ll); if (my == locationReq) sendLocation(fallback, fallback == null ? "timeout" : null); }, 25000);
        try {
            lm.requestSingleUpdate(prov, ll, Looper.getMainLooper());
        } catch (SecurityException | IllegalArgumentException e) {
            sendLocation(fallback, fallback == null ? "off" : null);
        }
    }

    private synchronized void sendLocation(Location l, String error) {
        if (locationSent) return;
        locationSent = true;
        if (l == null) {
            web.post(() -> web.evaluateJavascript("window.onLocation && window.onLocation({error:'" + error + "'})", null));
            return;
        }
        final double lat = l.getLatitude(), lng = l.getLongitude();
        new Thread(() -> {
            JSONObject o = new JSONObject();
            try {
                o.put("lat", lat); o.put("lng", lng); o.put("acc", l.getAccuracy());
                // Street address when the phone can look it up (needs internet); the coordinates work without it.
                if (Geocoder.isPresent()) {
                    @SuppressWarnings("deprecation")
                    java.util.List<Address> a = new Geocoder(this, new java.util.Locale("el", "GR")).getFromLocation(lat, lng, 1);
                    if (a != null && !a.isEmpty()) {
                        Address ad = a.get(0);
                        String street = ad.getThoroughfare() == null ? "" : ad.getThoroughfare() + (ad.getSubThoroughfare() == null ? "" : " " + ad.getSubThoroughfare());
                        String area = ad.getLocality() != null ? ad.getLocality() : ad.getSubAdminArea() != null ? ad.getSubAdminArea() : "";
                        o.put("street", street); o.put("area", area);
                        o.put("line", ad.getMaxAddressLineIndex() >= 0 ? ad.getAddressLine(0) : "");
                    }
                }
            } catch (Exception e) { /* coordinates only */ }
            String js = "window.onLocation && window.onLocation(" + o + ")";
            web.post(() -> web.evaluateJavascript(js, null));
        }).start();
    }

    private void toast(String m) {
        Toast.makeText(this, m, Toast.LENGTH_SHORT).show();
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == REQ_PICK) {
            Uri[] result = null;
            if (cameraUri != null) {
                if (res == RESULT_OK) result = new Uri[]{cameraUri};
                cameraUri = null;
            } else if (res == RESULT_OK && data != null) {
                ClipData clip = data.getClipData();
                if (clip != null) {
                    result = new Uri[clip.getItemCount()];
                    for (int i = 0; i < result.length; i++) result[i] = clip.getItemAt(i).getUri();
                } else if (data.getData() != null) {
                    result = new Uri[]{data.getData()};
                }
            }
            if (pickCallback != null) pickCallback.onReceiveValue(result);
            pickCallback = null;
        } else if (req == REQ_SAVE) {
            if (res == RESULT_OK && data != null && data.getData() != null && pendingSave != null) {
                try (OutputStream out = getContentResolver().openOutputStream(data.getData())) {
                    out.write(pendingSave);
                    toast("Αποθηκεύτηκε");
                } catch (Exception e) {
                    toast("Η αποθήκευση απέτυχε");
                }
            }
            pendingSave = null;
        }
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] results) {
        if (req == REQ_LOCATION) {
            boolean ok = false;
            for (int r : results) ok |= r == PackageManager.PERMISSION_GRANTED;
            if (ok) fetchLocation(); else sendLocation(null, "denied");
            return;
        }
        if (req != REQ_CONTACTS) return;
        if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) {
            new Thread(() -> deliverContacts(contactsGroup)).start();
        } else {
            web.evaluateJavascript("window.onContacts && window.onContacts({denied:true})", null);
        }
    }

    private void deliverContacts(String group) {
        JSONObject out = new JSONObject();
        try {
            ContentResolver cr = getContentResolver();
            JSONArray groups = new JSONArray();
            java.util.Set<String> seenGroups = new java.util.LinkedHashSet<>();
            java.util.List<String> groupIds = new ArrayList<>();
            try (Cursor c = cr.query(ContactsContract.Groups.CONTENT_URI,
                    new String[]{ContactsContract.Groups._ID, ContactsContract.Groups.TITLE},
                    ContactsContract.Groups.DELETED + "=0", null, null)) {
                while (c != null && c.moveToNext()) {
                    String title = c.getString(1);
                    if (title == null) continue;
                    if (seenGroups.add(title)) groups.put(title);
                    if (title.trim().equalsIgnoreCase(group.trim())) groupIds.add(c.getString(0));
                }
            }
            out.put("groups", groups);
            java.util.Map<String, JSONObject> people = new java.util.LinkedHashMap<>();
            if (!groupIds.isEmpty()) {
                java.util.List<String> contactIds = new ArrayList<>();
                try (Cursor c = cr.query(ContactsContract.Data.CONTENT_URI,
                        new String[]{ContactsContract.Data.CONTACT_ID},
                        ContactsContract.Data.MIMETYPE + "=? AND "
                                + ContactsContract.CommonDataKinds.GroupMembership.GROUP_ROW_ID
                                + " IN (" + String.join(",", groupIds) + ")",
                        new String[]{ContactsContract.CommonDataKinds.GroupMembership.CONTENT_ITEM_TYPE}, null)) {
                    while (c != null && c.moveToNext()) {
                        String id = c.getString(0);
                        if (!contactIds.contains(id)) contactIds.add(id);
                    }
                }
                if (!contactIds.isEmpty()) {
                    try (Cursor c = cr.query(ContactsContract.Data.CONTENT_URI,
                            new String[]{ContactsContract.Data.CONTACT_ID, ContactsContract.Data.DISPLAY_NAME,
                                    ContactsContract.Data.MIMETYPE, ContactsContract.Data.DATA1,
                                    ContactsContract.Data.DATA2, ContactsContract.Data.DATA3},
                            ContactsContract.Data.CONTACT_ID + " IN (" + String.join(",", contactIds) + ")",
                            null, ContactsContract.Data.DISPLAY_NAME)) {
                        while (c != null && c.moveToNext()) {
                            String id = c.getString(0);
                            JSONObject p = people.get(id);
                            if (p == null) {
                                p = new JSONObject();
                                p.put("id", id);
                                p.put("name", c.getString(1) == null ? "" : c.getString(1));
                                p.put("phones", new JSONArray());
                                p.put("emails", new JSONArray());
                                people.put(id, p);
                            }
                            String mime = c.getString(2), v = c.getString(3);
                            if (v == null || v.trim().isEmpty()) continue;
                            if (ContactsContract.CommonDataKinds.Phone.CONTENT_ITEM_TYPE.equals(mime)) p.getJSONArray("phones").put(v);
                            else if (ContactsContract.CommonDataKinds.Email.CONTENT_ITEM_TYPE.equals(mime)) p.getJSONArray("emails").put(v);
                            else if (ContactsContract.CommonDataKinds.StructuredPostal.CONTENT_ITEM_TYPE.equals(mime)) p.put("address", v);
                            else if (ContactsContract.CommonDataKinds.Organization.CONTENT_ITEM_TYPE.equals(mime)) p.put("company", v);
                            else if (ContactsContract.CommonDataKinds.Note.CONTENT_ITEM_TYPE.equals(mime)) p.put("note", v);
                            else if (ContactsContract.CommonDataKinds.StructuredName.CONTENT_ITEM_TYPE.equals(mime)) {
                                // DATA1 is the display name; read given and family names from their own columns.
                                if (c.getString(4) != null) p.put("given", c.getString(4));
                                if (c.getString(5) != null) p.put("family", c.getString(5));
                            }
                        }
                    }
                }
            }
            out.put("found", !groupIds.isEmpty());
            out.put("contacts", new JSONArray(people.values()));
        } catch (Exception e) {
            try { out.put("error", String.valueOf(e.getMessage())); } catch (Exception ignored) { }
        }
        String js = "window.onContacts && window.onContacts(" + out + ")";
        runOnUiThread(() -> web.evaluateJavascript(js, null));
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.goBack ? window.goBack() : false", v -> {
            if (!"true".equals(v)) MainActivity.super.onBackPressed();
        });
    }

    /** Methods the page calls as Android.method(...). They run off the UI thread. */
    private class Bridge {
        @JavascriptInterface
        public String takeShared() {
            String t = pendingShare;
            pendingShare = null;
            return t;
        }

        /** Reads the contacts in the phone's contact group (label) with this name. Answers via window.onContacts. */
        @JavascriptInterface
        public void loadContacts(String group) {
            contactsGroup = group;
            if (checkSelfPermission(Manifest.permission.READ_CONTACTS) != PackageManager.PERMISSION_GRANTED) {
                runOnUiThread(() -> requestPermissions(new String[]{Manifest.permission.READ_CONTACTS}, REQ_CONTACTS));
                return;
            }
            new Thread(() -> deliverContacts(group)).start();
        }

        /** Where the phone is now. Answers via window.onLocation({lat, lng, street, area, line} or {error}). */
        @JavascriptInterface
        public void getLocation() {
            runOnUiThread(() -> {
                if (!hasLocationPermission()) {
                    requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, REQ_LOCATION);
                    return;
                }
                fetchLocation();
            });
        }

        /** Outgoing share with pictures: start, add each picture, then send. */
        @JavascriptInterface
        public void shareStart() {
            outgoing.clear();
        }

        @JavascriptInterface
        public void shareAdd(String name, String mime, String base64OrText, boolean isText) {
            try {
                File dir = new File(getCacheDir(), "share");
                dir.mkdirs();
                File f = new File(dir, ShareProvider.safeName(name));
                byte[] bytes = isText ? base64OrText.getBytes(StandardCharsets.UTF_8)
                        : Base64.decode(base64OrText, Base64.DEFAULT);
                try (FileOutputStream out = new FileOutputStream(f)) {
                    out.write(bytes);
                }
                outgoing.add(ShareProvider.uriFor(f.getName()));
            } catch (Exception ignored) { }
        }

        @JavascriptInterface
        public void shareSend(String subject, String text) {
            runOnUiThread(() -> {
                Intent i;
                if (outgoing.isEmpty()) {
                    i = new Intent(Intent.ACTION_SEND).setType("text/plain");
                } else {
                    i = new Intent(outgoing.size() == 1 ? Intent.ACTION_SEND : Intent.ACTION_SEND_MULTIPLE);
                    boolean allImages = true;
                    for (Uri u : outgoing) if (!u.getLastPathSegment().endsWith(".jpg")) allImages = false;
                    i.setType(allImages ? "image/jpeg" : "*/*");
                    if (outgoing.size() == 1) i.putExtra(Intent.EXTRA_STREAM, outgoing.get(0));
                    else i.putParcelableArrayListExtra(Intent.EXTRA_STREAM, new ArrayList<>(outgoing));
                    ClipData clip = ClipData.newRawUri("files", outgoing.get(0));
                    for (int k = 1; k < outgoing.size(); k++) clip.addItem(new ClipData.Item(outgoing.get(k)));
                    i.setClipData(clip);
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                }
                i.putExtra(Intent.EXTRA_SUBJECT, subject);
                if (text != null && !text.isEmpty()) i.putExtra(Intent.EXTRA_TEXT, text);
                startActivity(Intent.createChooser(i, "Αποστολή σε…"));
            });
        }

        @JavascriptInterface
        public void shareText(String subject, String text) {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
                i.putExtra(Intent.EXTRA_SUBJECT, subject);
                i.putExtra(Intent.EXTRA_TEXT, text);
                startActivity(Intent.createChooser(i, "Αποστολή σε…"));
            });
        }

        /** Writes a file to the app cache and shares it (e.g. ΕΡΓΟ.md to Claude). */
        @JavascriptInterface
        public void shareFile(String name, String mime, String text) {
            try {
                File dir = new File(getCacheDir(), "share");
                dir.mkdirs();
                File f = new File(dir, ShareProvider.safeName(name));
                try (FileOutputStream out = new FileOutputStream(f)) {
                    out.write(text.getBytes(StandardCharsets.UTF_8));
                }
                Uri u = ShareProvider.uriFor(f.getName());
                runOnUiThread(() -> {
                    Intent i = new Intent(Intent.ACTION_SEND);
                    i.setType(mime);
                    i.putExtra(Intent.EXTRA_STREAM, u);
                    i.putExtra(Intent.EXTRA_SUBJECT, name);
                    i.setClipData(ClipData.newRawUri(name, u));
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivity(Intent.createChooser(i, "Αποστολή σε…"));
                });
            } catch (Exception e) {
                runOnUiThread(() -> toast("Η κοινοποίηση απέτυχε"));
            }
        }

        /** Asks where to save, then writes the text there (backups, CSV, ΕΡΓΟ.md). */
        @JavascriptInterface
        public void saveFile(String name, String mime, String text) {
            pendingSave = text.getBytes(StandardCharsets.UTF_8);
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType(mime);
                i.putExtra(Intent.EXTRA_TITLE, name);
                startActivityForResult(i, REQ_SAVE);
            });
        }

        /** Prints the page as it is now; the system dialog offers "Save as PDF". */
        @JavascriptInterface
        public void printPdf(String title) {
            runOnUiThread(() -> {
                PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                PrintDocumentAdapter a = web.createPrintDocumentAdapter(title);
                pm.print(title, a, new PrintAttributes.Builder()
                        .setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
            });
        }

        @JavascriptInterface
        public void addToCalendar(String title, double startMs, double endMs, String place, String notes) {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_INSERT)
                        .setData(CalendarContract.Events.CONTENT_URI)
                        .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, (long) startMs)
                        .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, (long) endMs)
                        .putExtra(CalendarContract.Events.TITLE, title)
                        .putExtra(CalendarContract.Events.EVENT_LOCATION, place)
                        .putExtra(CalendarContract.Events.DESCRIPTION, notes);
                try {
                    startActivity(i);
                } catch (ActivityNotFoundException e) {
                    toast("Δεν βρέθηκε ημερολόγιο");
                }
            });
        }

        @JavascriptInterface
        public void open(String url) {
            runOnUiThread(() -> openExternal(Uri.parse(url)));
        }

        @JavascriptInterface
        public void toast(String m) {
            runOnUiThread(() -> MainActivity.this.toast(m));
        }
    }
}
