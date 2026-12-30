# Kifna

"Kifna" (كيفنا) means "how are we". It's a small mood meter for two people. Each of you taps a face, and both moods show on both phones.

- Live: https://mohammoudca.github.io/kifna/
- Try it with made-up moods: https://mohammoudca.github.io/kifna/?demo

The moods are kept in a private Google Sheet in your own Google account. There's no other server.

## Make your own

You need a GitHub account, a Google account and about 15 minutes.

### 1. The sheet
1. Create an empty Google Sheet and name it Kifna.
2. Open Extensions > Apps Script. Delete what's there and paste in all of [`google/Code.gs`](google/Code.gs).
3. Put your two names in `PEOPLE`, near the top, and save.
4. Next to Run, choose `setup`, then press Run. Google asks for permission. It warns that the app isn't verified, because it's your own script: choose Advanced, then "Go to ...".
5. Open Project Settings (the gear) > Script Properties > Add script property. Property: `password`. Value: one password the two of you share, 6 characters or more. Save it. Never put it in the code.
6. Press Deploy > New deployment, and pick Web app as the type. Set "Execute as" to Me and "Who has access" to Anyone, then Deploy. Copy the web app link, which ends in `/exec`.

"Anyone" only means the link can be reached. Without the password, the script answers nothing. After 10 wrong tries, signing in is paused until the next hour. A longer password is still safer.

### 2. The page
1. Fork this repository.
2. In `src/config.js`, set `sheetUrl` to your link, and change the names, looks and moods. Names must match `PEOPLE` in the script.
3. If you changed a look, a name or a mood, run `npm install` and `npm run faces` to draw the pictures again.
4. In your fork: Settings > Pages > Source: GitHub Actions. Then open the Actions tab and run the deploy.

### 3. The iPhone widget
1. Install Scriptable from the App Store.
2. In [`widget/kifna.js`](widget/kifna.js), set `SHEET_URL`, `PAGE` and `PEOPLE` to yours.
3. In Scriptable, tap +, paste the file, and name it Kifna. Run it once, type the password and tap your name.
4. Hold the home screen, add a small or medium Scriptable widget, hold the widget, tap Edit Widget, and choose Kifna as the script.

iOS decides when widgets refresh, so a new mood can take a while to show there. The page is always up to date.

### 4. The Android widget
The app is in [`android/`](android). GitHub builds it on every change and puts the unsigned file, with pictures from its test, on the `android-build` branch.

1. After changing `src/config.js`, run `npm run faces` and push. In `android/app/build.gradle`, use an `applicationId` of your own.
2. Take `kifna-unsigned.apk` from the `android-build` branch and sign it with your own key, using `zipalign` and `apksigner` from the Android build tools. Raise `versionCode` for each update.
3. Open the signed file on the phone and allow the install. Open Kifna, sign in, and tap "Add the widget".

It looks for new moods about every 15 minutes, and right after each tap.

## Good to know
- **Lost phone:** change the password in Script Properties. Both phones then ask for the new one.
- **Changing the script:** paste the new version, then Deploy > Manage deployments > edit > New version. That way the link stays the same.
- **Privacy:** both people see every mood. A phone can only change or delete the moods of the person it's signed in as, but the password is shared, so nothing stops someone who has it from picking the other name. Whoever owns the sheet can open it, and any other site on the same `github.io` address can read what this one saves in the browser, so only host code you trust there.

## Working on it
```
npm install
npm run dev     # open with ?demo for made-up moods
npm test
npm run test:pages   # builds the site and uses it in Chrome, with a pretend sheet
npm run build
tests/android.sh   # needs an emulator; GitHub runs it for you
```
