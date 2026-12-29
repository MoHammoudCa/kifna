package io.github.mohammoudca.kifna;

import android.app.Activity;
import android.app.AlertDialog;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.TextView;

/** Signing in, and adding the widget. Everything else is on the widget and the page. */
public final class MainActivity extends Activity {
    private static final int[][] WHO = {{R.id.who0, R.id.who0_face, R.id.who0_name}, {R.id.who1, R.id.who1_face, R.id.who1_name}};
    private String picked = "";

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        setContentView(R.layout.main);
        if (state != null) picked = state.getString("picked", "");
        Config config = Config.get(this);
        for (int i = 0; i < 2; i++) {
            String name = config.people.optJSONObject(i).optString("name");
            ((TextView) findViewById(WHO[i][2])).setText(name);
            findViewById(WHO[i][0]).setOnClickListener(v -> { picked = name; showPicked(); });
        }
        EditText password = findViewById(R.id.password);
        password.setOnEditorActionListener((v, action, event) -> {
            if (action == EditorInfo.IME_ACTION_DONE) signIn();
            return false;
        });
        findViewById(R.id.open).setOnClickListener(v -> signIn());
        findViewById(R.id.page).setOnClickListener(v -> startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(config.pageUrl))));
        findViewById(R.id.add_widget).setOnClickListener(v -> {
            AppWidgetManager widgets = getSystemService(AppWidgetManager.class);
            if (!widgets.isRequestPinAppWidgetSupported() || !widgets.requestPinAppWidget(new ComponentName(this, MoodWidget.class), null, null))
                say("Hold an empty spot on your home screen, tap Widgets, and look for Kifna.");
        });
        findViewById(R.id.sign_out).setOnClickListener(v -> new AlertDialog.Builder(this)
            .setMessage(new Moods(this).waiting() > 0 ? "Sign out? Moods not sent yet will be lost." : "Sign out? Your moods stay in the sheet.")
            .setPositiveButton("Sign out", (d, w) -> { new Moods(this).signOut(); MoodWidget.draw(this); show(); })
            .setNegativeButton("Cancel", null).show());
        show();
    }

    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); out.putString("picked", picked); }

    private void say(String text) { ((TextView) findViewById(R.id.message)).setText(text); }

    private void show() {
        Moods moods = new Moods(this);
        boolean in = moods.signedIn();
        findViewById(R.id.sign_in).setVisibility(in ? View.GONE : View.VISIBLE);
        findViewById(R.id.signed_in).setVisibility(in ? View.VISIBLE : View.GONE);
        say(in ? "Signed in as " + moods.who() + ". The widget logs your mood with one tap." : "Who are you?");
        showPicked();
    }

    private void showPicked() {
        Config config = Config.get(this);
        for (int i = 0; i < 2; i++) {
            String name = config.people.optJSONObject(i).optString("name");
            boolean on = name.equals(picked);
            View box = findViewById(WHO[i][0]);
            box.setSelected(on);
            if (on) box.setBackgroundResource(R.drawable.picked); else box.setBackground(null);
            box.setPadding(24, 24, 24, 24);
            ((ImageView) findViewById(WHO[i][1])).setImageResource(config.face(this, name, on ? "great" : "okay"));
        }
    }

    private void signIn() {
        EditText box = findViewById(R.id.password);
        Button open = findViewById(R.id.open);
        String typed = box.getText().toString().trim();
        if (picked.isEmpty()) { say("Pick who you are first."); return; }
        if (typed.isEmpty()) { say("Type the password."); return; }
        open.setEnabled(false);
        open.setText("Checking…");
        new Thread(() -> {
            String problem = new Moods(this).signIn(picked, typed);
            MoodWidget.draw(this);
            runOnUiThread(() -> {
                if (isDestroyed()) return;
                open.setEnabled(true);
                open.setText("Sign in");
                if (problem != null) { say(problem); return; }
                box.setText("");
                SyncJob.everyQuarterHour(this);
                show();
            });
        }).start();
    }
}
