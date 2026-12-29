package io.github.mohammoudca.kifna;

import android.app.Activity;
import android.appwidget.AppWidgetHost;
import android.appwidget.AppWidgetHostView;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Intent;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.LinearLayout;

/** Test builds only. Shows the widget in all its sizes and taps it when tests/android.sh asks. */
public final class PreviewActivity extends Activity {
    // kept here, because Android only holds on to a host weakly and would stop its updates
    private AppWidgetHost host;
    private AppWidgetHostView placed;

    @Override protected void onCreate(Bundle b) { super.onCreate(b); step(getIntent()); }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); step(i); }

    private void step(Intent i) {
        if (i.hasExtra("host")) { host(); return; }
        String password = i.getStringExtra("password"), tap = i.getStringExtra("tap");
        if (tap != null) {
            View target = tap.equals("undo") ? findViewById(R.id.undo) : tap.equals("refresh") ? arrow() : described(getWindow().getDecorView(), "Log " + tap);
            Log.i("KifnaTest", "tap " + tap + " " + (target == null ? "not found" : target.getVisibility() != View.VISIBLE ? "hidden" : String.valueOf(target.performClick())));
            if (i.hasExtra("stay")) return;
        }
        new Thread(() -> {
            if (password != null) Log.i("KifnaTest", "sign in: " + new Moods(this).signIn("Mhmd", password));
            runOnUiThread(this::render);
            try { Thread.sleep(3000); } catch (InterruptedException e) { return; }
            runOnUiThread(this::render);
        }).start();
    }

    /** The arrow that shows now: its own, or the one Undo turned into. */
    private View arrow() {
        View after = placed.findViewById(R.id.refresh_after);
        return after != null && after.isShown() ? after : placed.findViewById(R.id.refresh);
    }

    /** Places the widget the way a home screen does. */
    private void host() {
        float dp = getResources().getDisplayMetrics().density;
        AppWidgetManager manager = AppWidgetManager.getInstance(this);
        host = new AppWidgetHost(getApplicationContext(), 7);
        LinearLayout all = new LinearLayout(this);
        all.setOrientation(LinearLayout.VERTICAL);
        all.setBackgroundColor(0xFF5B7A99);
        all.setPadding((int) (16 * dp), (int) (50 * dp), 0, 0);
        for (int[] size : new int[][] {{350, 230}, {350, 150}, {160, 160}}) {
            int id = host.allocateAppWidgetId();
            Log.i("KifnaTest", "placed " + manager.bindAppWidgetIdIfAllowed(id, new ComponentName(this, MoodWidget.class)));
            AppWidgetHostView view = host.createView(getApplicationContext(), id, manager.getAppWidgetInfo(id));
            view.updateAppWidgetSize(null, size[0], size[1], size[0], size[1]);
            if (placed == null) placed = view;
            all.addView(view, new LinearLayout.LayoutParams((int) (size[0] * dp), (int) (size[1] * dp)));
        }
        setContentView(all);
        host.startListening();
    }

    private void render() {
        float dp = getResources().getDisplayMetrics().density;
        LinearLayout all = new LinearLayout(this);
        all.setOrientation(LinearLayout.VERTICAL);
        all.setBackgroundColor(0xFF5B7A99);
        all.setPadding((int) (16 * dp), (int) (50 * dp), 0, 0);
        int[][] sizes = {{340, 215}, {340, 150}, {340, 90}, {150, 150}};
        MoodWidget.Size[] kinds = {MoodWidget.Size.TWO_ROWS, MoodWidget.Size.ONE_ROW, MoodWidget.Size.WIDE, MoodWidget.Size.SMALL};
        for (int k = 0; k < kinds.length; k++) {
            FrameLayout frame = new FrameLayout(this);
            LinearLayout.LayoutParams p = new LinearLayout.LayoutParams((int) (sizes[k][0] * dp), (int) (sizes[k][1] * dp));
            p.bottomMargin = (int) (12 * dp);
            frame.addView(MoodWidget.views(this, kinds[k]).apply(this, frame));
            all.addView(frame, p);
        }
        setContentView(all);
    }

    private static View described(View v, String words) {
        if (words.contentEquals(String.valueOf(v.getContentDescription()))) return v;
        if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) {
            View hit = described(((ViewGroup) v).getChildAt(i), words);
            if (hit != null) return hit;
        }
        return null;
    }
}
