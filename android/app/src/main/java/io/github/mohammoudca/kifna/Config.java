package io.github.mohammoudca.kifna;

import android.content.Context;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The names, moods, tags and links. They come from src/config.js, through `npm run faces`. */
final class Config {
    private static Config loaded;

    final String sheetUrl, pageUrl;
    final JSONArray people, moods, tags;

    private Config(JSONObject o) throws JSONException {
        sheetUrl = o.getString("sheetUrl");
        pageUrl = o.getString("pageUrl");
        people = o.getJSONArray("people");
        moods = o.getJSONArray("moods");
        tags = o.getJSONArray("tags");
    }

    static synchronized Config get(Context c) {
        if (loaded == null) {
            try (InputStream in = c.getAssets().open("kifna.json")) {
                byte[] all = new byte[in.available()];
                int at = 0, n;
                while (at < all.length && (n = in.read(all, at, all.length - at)) > 0) at += n;
                loaded = new Config(new JSONObject(new String(all, StandardCharsets.UTF_8)));
            } catch (Exception e) {
                throw new IllegalStateException("kifna.json is missing or broken", e);
            }
        }
        return loaded;
    }

    static JSONObject find(JSONArray list, String key, String value) {
        for (int i = 0; i < list.length(); i++) {
            JSONObject o = list.optJSONObject(i);
            if (o.optString(key).equals(value)) return o;
        }
        return null;
    }

    String other(String who) {
        String first = people.optJSONObject(0).optString("name");
        return first.equals(who) ? people.optJSONObject(1).optString("name") : first;
    }

    int face(Context c, String who, String mood) {
        JSONObject person = find(people, "name", who);
        String id = person == null ? "" : person.optString("id");
        int res = c.getResources().getIdentifier(id + "_" + mood, "drawable", "io.github.mohammoudca.kifna");
        return res != 0 ? res : c.getResources().getIdentifier(id + "_okay", "drawable", "io.github.mohammoudca.kifna");
    }
}
