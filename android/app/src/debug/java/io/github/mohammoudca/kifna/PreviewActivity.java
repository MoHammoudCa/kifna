package io.github.mohammoudca.kifna;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.LinearLayout;

/** Test builds only. Shows the widget in all its sizes and taps it when tests/android.sh asks. */
public final class PreviewActivity extends Activity {
    @Override protected void onCreate(Bundle b) { super.onCreate(b); step(getIntent()); }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); step(i); }

    private void step(Intent i) {
        String password = i.getStringExtra("password"), tap = i.getStringExtra("tap");
        if (tap != null) {
            View target = tap.equals("undo") ? findViewById(R.id.undo) : described(getWindow().getDecorView(), "Log " + tap);
            Log.i("KifnaTest", "tap " + tap + " " + (target != null && target.performClick()));
        }
        new Thread(() -> {
            if (password != null) Log.i("KifnaTest", "sign in: " + new Moods(this).signIn("Mhmd", password));
            runOnUiThread(this::render);
            try { Thread.sleep(3000); } catch (InterruptedException e) { return; }
            runOnUiThread(this::render);
        }).start();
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
