package gr.neospelatis;

import org.json.JSONException;
import org.json.JSONObject;

/** One prospective-client record. */
public class Note {
    public long id;
    public String number = "";
    public String name = "";
    public String address = "";
    public String note = "";
    /** "in" (incoming call), "out" (outgoing call) or "manual". */
    public String type = "manual";
    public long created;
    public long updated;

    JSONObject toJson() throws JSONException {
        JSONObject o = new JSONObject();
        o.put("id", id);
        o.put("number", number);
        o.put("name", name);
        o.put("address", address);
        o.put("note", note);
        o.put("type", type);
        o.put("created", created);
        o.put("updated", updated);
        return o;
    }

    static Note fromJson(JSONObject o) {
        Note n = new Note();
        n.id = o.optLong("id");
        n.number = o.optString("number", "");
        n.name = o.optString("name", "");
        n.address = o.optString("address", "");
        n.note = o.optString("note", "");
        n.type = o.optString("type", "manual");
        n.created = o.optLong("created");
        n.updated = o.optLong("updated", n.created);
        return n;
    }
}
