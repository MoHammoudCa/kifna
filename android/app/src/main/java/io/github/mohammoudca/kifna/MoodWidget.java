package io.github.mohammoudca.kifna;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.text.format.DateFormat;
import android.text.format.DateUtils;
import android.util.SizeF;
import android.view.View;
import android.widget.RemoteViews;
import java.util.ArrayList;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/** Both moods on the home screen. Tapping a face logs it straight away. */
public final class MoodWidget extends AppWidgetProvider {
    enum Size {
        SMALL(100, 70), WIDE(240, 70), ONE_ROW(240, 135), TWO_ROWS(240, 195);
        final int width, height;
        Size(int w, int h) { width = w; height = h; }
    }

    private static final String LOG = "log", UNDO = "undo", REFRESH = "refresh";
    private static final long OLD = 12 * 3_600_000L;
    private static final int[] FACES = {R.id.m0, R.id.m1, R.id.m2, R.id.m3, R.id.m4, R.id.m5, R.id.m6, R.id.m7, R.id.m8, R.id.m9, R.id.m10, R.id.m11};

    @Override public void onReceive(Context c, Intent intent) {
        String action = String.valueOf(intent.getAction());
        Moods moods = new Moods(c);
        if (!action.equals(LOG) && !action.equals(UNDO) && !action.equals(REFRESH)) {
            super.onReceive(c, intent);
            return;
        }
        if (!moods.signedIn()) { draw(c); return; }
        if (action.equals(REFRESH)) {
            if (moods.refresh() != Moods.CHECKING) refresh(c, moods);
            return;
        }
        if (action.equals(LOG)) {
            moods.log(intent.getStringExtra("mood"));
            SyncJob.whenUndoEnds(c);
        }
        if (action.equals(UNDO)) moods.undo();
        draw(c);
        syncNow(c);
    }

    /** Spins while it checks, says how it went, then goes back to the arrow. */
    private void refresh(Context c, Moods moods) {
        PendingResult result = goAsync();
        moods.setRefresh(Moods.CHECKING);
        draw(c);
        new Thread(() -> {
            try {
                long began = System.currentTimeMillis();
                boolean worked = moods.sync();
                // long enough to be seen, even when the answer is quick
                Thread.sleep(Math.max(0, 700 - (System.currentTimeMillis() - began)));
                moods.setRefresh(worked ? Moods.DONE : Moods.FAILED);
                draw(c);
                Thread.sleep(2500);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            } finally {
                moods.setRefresh(Moods.NOTHING);
                draw(c);
                if (moods.waiting() > 0) SyncJob.whenOnline(c);
                result.finish();
            }
        }).start();
    }

    private void syncNow(Context c) {
        PendingResult result = goAsync();
        // Android gives a tap about 10 seconds. If the sheet is slower, the job below finishes it.
        SyncJob.whenOnline(c);
        new Thread(() -> {
            try {
                if (new Moods(c).sync()) draw(c);
            } finally {
                result.finish();
            }
        }).start();
    }

    @Override public void onUpdate(Context c, AppWidgetManager manager, int[] ids) {
        SyncJob.everyQuarterHour(c);
        draw(c);
        syncNow(c);
    }

    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager manager, int id, Bundle options) { draw(c); }

    @Override public void onDisabled(Context c) { SyncJob.stop(c); }

    static void draw(Context c) {
        AppWidgetManager manager = AppWidgetManager.getInstance(c);
        for (int id : manager.getAppWidgetIds(new ComponentName(c, MoodWidget.class))) {
            if (Build.VERSION.SDK_INT >= 31) {
                Map<SizeF, RemoteViews> all = new LinkedHashMap<>();
                for (Size s : Size.values()) all.put(new SizeF(s.width, s.height), views(c, s));
                manager.updateAppWidget(id, new RemoteViews(all));
            } else {
                Bundle now = manager.getAppWidgetOptions(id);
                int w = now.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250), h = now.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 200);
                Size best = Size.SMALL;
                for (Size s : Size.values()) if (s.width <= w && s.height <= h) best = s;
                manager.updateAppWidget(id, views(c, best));
            }
        }
    }

    static RemoteViews views(Context c, Size size) {
        Config config = Config.get(c);
        Moods moods = new Moods(c);
        RemoteViews v = new RemoteViews(c.getPackageName(), size == Size.SMALL ? R.layout.widget_small : R.layout.widget_big);
        boolean big = size != Size.SMALL;

        if (!moods.signedIn()) {
            v.setInt(R.id.card, "setColorFilter", Color.parseColor("#F3EEF1"));
            v.setImageViewResource(R.id.their_face, config.face(c, config.people.optJSONObject(1).optString("name"), "good"));
            v.setTextViewText(R.id.their_mood, "Kifna");
            v.setTextViewText(R.id.their_detail, "Tap to sign in");
            v.setOnClickPendingIntent(android.R.id.background, PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE));
            if (big) for (int id : new int[] {R.id.their_name, R.id.their_note, R.id.my_face, R.id.my_detail, R.id.undo_box, R.id.refresh, R.id.checking, R.id.row1, R.id.row2}) v.setViewVisibility(id, View.GONE);
            return v;
        }

        String me = moods.who(), other = config.other(me);
        JSONObject theirs = moods.theirs(), mine = moods.mine();
        boolean current = theirs != null && !old(theirs);
        JSONObject mood = theirs == null ? null : Config.find(config.moods, "id", theirs.optString("mood"));
        JSONObject tag = current ? Config.find(config.tags, "id", theirs.optString("tag")) : null;

        v.setInt(R.id.card, "setColorFilter", Color.parseColor(current && mood != null ? mood.optString("tint") : "#F3EEF1"));
        v.setImageViewResource(R.id.their_face, config.face(c, other, theirs == null ? "okay" : theirs.optString("mood")));
        v.setInt(R.id.their_face, "setImageAlpha", current ? 255 : 115);
        v.setTextViewText(R.id.their_mood, mood == null ? "Nothing yet" : mood.optString("word"));
        String time = theirs == null ? "" : when(c, theirs.optLong("at"));
        String detail = big ? (tag == null ? time : time + "  " + tag.optString("word")) : tag != null ? tag.optString("word") : (other + " " + time).trim();
        v.setTextViewText(R.id.their_detail, detail);
        v.setOnClickPendingIntent(R.id.them, PendingIntent.getActivity(c, 1, new Intent(Intent.ACTION_VIEW, Uri.parse(config.pageUrl)), PendingIntent.FLAG_IMMUTABLE));
        if (!big) return v;

        v.setTextViewText(R.id.their_name, other);
        String note = current ? theirs.optString("note") : "";
        v.setTextViewText(R.id.their_note, "“" + note + "”");
        v.setViewVisibility(R.id.their_note, note.isEmpty() || size != Size.TWO_ROWS ? View.GONE : View.VISIBLE);

        v.setViewVisibility(R.id.my_face, mine == null ? View.GONE : View.VISIBLE);
        if (mine != null) {
            v.setImageViewResource(R.id.my_face, config.face(c, me, mine.optString("mood")));
            v.setInt(R.id.my_face, "setImageAlpha", old(mine) ? 115 : 255);
        }
        int state = moods.refresh();
        v.setTextViewText(R.id.my_detail, state == Moods.CHECKING ? "Checking…" : state == Moods.DONE ? "Up to date" : state == Moods.FAILED ? "No signal"
            : moods.waiting() > 0 ? "Sending" : mine == null ? "You" : "You " + shortWhen(c, mine.optLong("at")));
        v.setViewVisibility(R.id.my_detail, size == Size.WIDE ? View.GONE : View.VISIBLE);
        boolean undo = state == Moods.NOTHING && moods.canUndo(), checking = state == Moods.CHECKING;
        v.setViewVisibility(R.id.undo_box, undo ? View.VISIBLE : View.GONE);
        v.removeAllViews(R.id.undo_box);
        if (undo) {
            RemoteViews flip = new RemoteViews(c.getPackageName(), R.layout.widget_undo);
            flip.setInt(R.id.undo_flip, "setFlipInterval", (int) Math.max(500, mine.optLong("at") + Moods.UNDO_FOR - System.currentTimeMillis()));
            flip.setOnClickPendingIntent(R.id.undo, tap(c, 100, UNDO, null));
            flip.setOnClickPendingIntent(R.id.refresh_after, tap(c, 101, REFRESH, null));
            v.addView(R.id.undo_box, flip);
        }
        v.setViewVisibility(R.id.checking, checking ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.refresh, undo || checking ? View.GONE : View.VISIBLE);
        v.setImageViewResource(R.id.refresh, state == Moods.DONE ? R.drawable.done : state == Moods.FAILED ? R.drawable.failed : R.drawable.refresh);
        v.setContentDescription(R.id.refresh, state == Moods.DONE ? "Up to date" : state == Moods.FAILED ? "No signal. Try again" : "Refresh");
        v.setOnClickPendingIntent(R.id.refresh, tap(c, 101, REFRESH, null));

        int rows = size == Size.TWO_ROWS ? 2 : size == Size.ONE_ROW ? 1 : 0;
        v.setViewVisibility(R.id.row1, rows > 0 ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.row2, rows > 1 ? View.VISIBLE : View.GONE);
        List<Integer> shown = mostUsed(config.moods, moods, rows * 6);
        for (int i = 0; i < rows * 6; i++) {
            v.setViewVisibility(FACES[i], i < shown.size() ? View.VISIBLE : View.INVISIBLE);
            if (i >= shown.size()) continue;
            JSONObject m = config.moods.optJSONObject(shown.get(i));
            v.setImageViewResource(FACES[i], config.face(c, me, m.optString("id")));
            boolean now = mine != null && !old(mine) && mine.optString("mood").equals(m.optString("id"));
            v.setInt(FACES[i], "setBackgroundResource", now ? R.drawable.tap_now : R.drawable.tap);
            v.setContentDescription(FACES[i], "Log " + m.optString("word"));
            v.setOnClickPendingIntent(FACES[i], tap(c, shown.get(i), LOG, m.optString("id")));
        }
        return v;
    }

    private static PendingIntent tap(Context c, int number, String action, String mood) {
        Intent intent = new Intent(c, MoodWidget.class).setAction(action).putExtra("mood", mood);
        return PendingIntent.getBroadcast(c, number, intent, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** The ones you use most, as many as fit, kept in their usual order so they don't jump around. */
    private static List<Integer> mostUsed(JSONArray list, Moods moods, int room) {
        List<Integer> out = new ArrayList<>();
        for (int i = 0; i < list.length(); i++) out.add(i);
        out.sort((a, b) -> score(list, moods, b) - score(list, moods, a));
        out = new ArrayList<>(out.subList(0, Math.min(room, out.size())));
        out.sort(null);
        return out;
    }

    // until you have logged a few, the common moods come first
    private static int score(JSONArray list, Moods moods, int i) {
        String id = " " + list.optJSONObject(i).optString("id") + " ";
        int start = " great good hungry sleepy tired stressed ".contains(id) ? 2 : " okay loved bored annoyed low excited ".contains(id) ? 1 : 0;
        return moods.timesUsed(id.trim()) * 3 + start;
    }

    private static boolean old(JSONObject entry) { return System.currentTimeMillis() - entry.optLong("at") > OLD; }

    // a clock time stays true between refreshes, "5 min ago" wouldn't
    private static String when(Context c, long at) {
        if (DateUtils.isToday(at)) return DateFormat.getTimeFormat(c).format(new Date(at));
        return DateUtils.formatDateTime(c, at, DateUtils.FORMAT_SHOW_WEEKDAY | DateUtils.FORMAT_SHOW_DATE | DateUtils.FORMAT_ABBREV_ALL | DateUtils.FORMAT_NO_YEAR);
    }

    private static String shortWhen(Context c, long at) {
        return DateUtils.isToday(at) ? DateFormat.format(DateFormat.is24HourFormat(c) ? "H:mm" : "h:mm", at).toString()
            : DateUtils.formatDateTime(c, at, DateUtils.FORMAT_SHOW_WEEKDAY | DateUtils.FORMAT_ABBREV_ALL);
    }
}
