package io.github.mohammoudca.kifna;

import android.content.Context;
import android.content.SharedPreferences;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * What this phone knows, and talking to the sheet's script.
 * A mood is saved here first and sent after, so logging works without signal.
 */
final class Moods {
    static final long UNDO_FOR = 2 * 60_000;
    static final int NOTHING = 0, CHECKING = 1, DONE = 2, FAILED = 3;
    private static final Object NETWORK = new Object();

    private final Context context;
    private final SharedPreferences saved;

    Moods(Context c) {
        context = c.getApplicationContext();
        saved = context.getSharedPreferences("kifna", Context.MODE_PRIVATE);
    }

    String who() { return saved.getString("who", ""); }
    boolean signedIn() { return !saved.getString("token", "").isEmpty(); }
    int waiting() { return queue().length(); }

    /** What the refresh button shows. It wears off, so a stopped check can't leave it spinning. */
    void setRefresh(int state) { saved.edit().putInt("refresh", state).putLong("refreshAt", System.currentTimeMillis()).commit(); }
    int refresh() {
        int state = saved.getInt("refresh", NOTHING);
        long age = System.currentTimeMillis() - saved.getLong("refreshAt", 0);
        return age >= 0 && age < (state == CHECKING ? 40_000 : 4_000) ? state : NOTHING;
    }

    private JSONArray queue() {
        try { return new JSONArray(saved.getString("queue", "[]")); } catch (JSONException e) { return new JSONArray(); }
    }

    private JSONObject object(String key) {
        try { return new JSONObject(saved.getString(key, "{}")); } catch (JSONException e) { return new JSONObject(); }
    }

    JSONObject theirs() { return object("latest").optJSONObject(Config.get(context).other(who())); }

    /** My latest mood, with the changes that haven't been sent yet. */
    JSONObject mine() {
        JSONObject mine = object("latest").optJSONObject(who());
        JSONArray queue = queue();
        for (int i = 0; i < queue.length(); i++) {
            JSONObject op = queue.optJSONObject(i);
            if (op.optString("t").equals("add")) mine = op.optJSONObject("entry");
            else if (mine != null && op.optString("id").equals(mine.optString("id"))) {
                JSONObject before = object("before");
                mine = before.has("id") ? before : null;
            }
        }
        return mine;
    }

    boolean canUndo() {
        JSONObject mine = mine();
        return mine != null && mine.optString("id").equals(saved.getString("logged", ""))
            && System.currentTimeMillis() - mine.optLong("at") < UNDO_FOR;
    }

    int timesUsed(String mood) { return object("used").optInt(mood); }

    synchronized void log(String mood) {
        try {
            JSONObject before = mine();
            JSONObject entry = new JSONObject().put("id", UUID.randomUUID().toString()).put("mood", mood)
                .put("tag", "").put("note", "").put("at", System.currentTimeMillis());
            JSONObject used = object("used");
            used.put(mood, used.optInt(mood) + 1);
            saved.edit().putString("before", before == null ? "{}" : before.toString()).putString("logged", entry.getString("id"))
                .putString("used", used.toString()).commit();
            add(new JSONObject().put("t", "add").put("entry", entry));
        } catch (JSONException e) { throw new IllegalStateException(e); }
    }

    synchronized void undo() {
        String id = saved.getString("logged", "");
        if (id.isEmpty()) return;
        try { add(new JSONObject().put("t", "remove").put("id", id)); } catch (JSONException e) { throw new IllegalStateException(e); }
        saved.edit().remove("logged").commit();
    }

    private void add(JSONObject op) {
        synchronized (saved) { saved.edit().putString("queue", queue().put(op).toString()).commit(); }
    }

    /** Sends what's waiting, then reads both moods. False means it should be tried again later. */
    boolean sync() {
        synchronized (NETWORK) {
            if (!signedIn()) return true;
            try {
                String token = saved.getString("token", "");
                int sending = queue().length();
                if (sending > 0) {
                    JSONArray ops = queue();
                    post(new JSONObject().put("token", token).put("action", "push").put("ops", ops));
                    synchronized (saved) {
                        JSONArray now = queue(), left = new JSONArray();
                        for (int i = sending; i < now.length(); i++) left.put(now.get(i));
                        // the sent ones stay visible until the sheet's own answer arrives below
                        JSONObject latest = object("latest"), mine = mineAfter(ops);
                        if (mine == null) latest.remove(who()); else latest.put(who(), mine);
                        saved.edit().putString("queue", left.toString()).putString("latest", latest.toString()).commit();
                    }
                }
                JSONObject answer = post(new JSONObject().put("token", token).put("action", "now"));
                saved.edit().putString("latest", answer.getJSONObject("latest").toString()).commit();
                return true;
            } catch (Refused e) {
                if (e.getMessage().equals("signin") || e.getMessage().equals("setup")) {
                    saved.edit().remove("token").commit();   // what's waiting is kept for the next sign-in
                    return true;
                }
                return false;
            } catch (IOException | JSONException e) {
                return false;
            }
        }
    }

    private JSONObject mineAfter(JSONArray sent) {
        JSONObject last = sent.optJSONObject(sent.length() - 1);
        if (last.optString("t").equals("add")) return last.optJSONObject("entry");
        JSONObject before = object("before");
        return before.has("id") ? before : null;
    }

    /** Returns null when it worked, or what to tell the person. */
    String signIn(String who, String password) {
        synchronized (NETWORK) {
            try {
                JSONObject answer = post(new JSONObject().put("action", "hello").put("who", who).put("password", password));
                SharedPreferences.Editor edit = saved.edit();
                if (!who.equals(who())) edit.clear();
                edit.putString("who", who).putString("token", answer.getString("token")).commit();
            } catch (Refused e) {
                switch (e.getMessage()) {
                    case "password": return "That password isn't right.";
                    case "wait": return "Too many wrong tries. Signing in opens again at the next full hour.";
                    case "setup": return "The script has no password yet.";
                    default: return "The script didn't accept that. Try again.";
                }
            } catch (IOException | JSONException e) {
                return "Couldn't reach the sheet. Check your connection and try again.";
            }
        }
        sync();
        return null;
    }

    void signOut() { saved.edit().clear().commit(); }

    private static final class Refused extends IOException {
        Refused(String why) { super(why); }
    }

    private JSONObject post(JSONObject body) throws IOException, JSONException {
        HttpURLConnection to = (HttpURLConnection) new URL(Config.get(context).sheetUrl).openConnection();
        try {
            to.setRequestMethod("POST");
            to.setDoOutput(true);
            to.setConnectTimeout(8000);
            to.setReadTimeout(20000);
            to.setUseCaches(false);
            // Google answers with a redirect to another address, which is read with a plain GET
            to.setInstanceFollowRedirects(false);
            to.setRequestProperty("Content-Type", "text/plain;charset=utf-8");
            try (OutputStream out = to.getOutputStream()) { out.write(body.toString().getBytes(StandardCharsets.UTF_8)); }
            for (int hops = 0; to.getResponseCode() / 100 == 3; hops++) {
                URL next = new URL(to.getURL(), to.getHeaderField("Location"));
                if (hops == 5 || !next.getProtocol().equals(to.getURL().getProtocol())) throw new IOException("redirect");
                to.disconnect();
                to = (HttpURLConnection) next.openConnection();
                to.setInstanceFollowRedirects(false);
                to.setConnectTimeout(8000);
                to.setReadTimeout(20000);
            }
            if (to.getResponseCode() != 200) throw new IOException("http " + to.getResponseCode());
            ByteArrayOutputStream all = new ByteArrayOutputStream();
            try (InputStream in = to.getInputStream()) {
                byte[] part = new byte[8192];
                for (int n; (n = in.read(part)) > 0; ) all.write(part, 0, n);
            }
            JSONObject answer = new JSONObject(all.toString("UTF-8"));
            if (answer.has("error")) throw new Refused(answer.getString("error"));
            return answer;
        } finally {
            to.disconnect();
        }
    }
}
