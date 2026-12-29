#!/bin/bash
# Runs the test build on an emulator against a stand-in sheet: sign in, log, undo, and no signal.
set -eu
APP=io.github.mohammoudca.kifna
mkdir -p shots
SERVER=
finish() {
  code=$?
  [ -n "$SERVER" ] && kill $SERVER 2>/dev/null
  [ $code = 0 ] || { echo "stopped at: $BASH_COMMAND"; timeout 20 adb logcat -d | grep -E 'KifnaTest|AndroidRuntime|appwidget' | tail -40; }
  exit $code
}
trap finish EXIT
serve() { node tests/fake-server.mjs > server.log 2>&1 & SERVER=$!; sleep 2; }
shot() { adb exec-out screencap -p > "shots/$1.png"; }
step() { timeout 60 adb shell am start -W -n $APP/.PreviewActivity "$@" > /dev/null; sleep 6; }
rows() { curl -s localhost:8787/rows; }
check() { if rows | grep -q "$2"; then found=yes; else found=no; fi; echo "$1: $found"; [ "$found" = "$3" ] || { rows; exit 1; }; }

serve
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb shell am start -W -n $APP/.MainActivity > /dev/null; sleep 4; shot 1-signin
step; shot 2-signed-out
step --es password wrong; adb logcat -d | grep -q "sign in: That password" && echo "wrong password refused"
step --es password sahlab; shot 3-widget
step --es tap Sleepy; check "a tap saves the mood" '"Mhmd","sleepy"' yes; shot 4-logged
step --es tap undo; check "undo takes it back" '"Mhmd","sleepy"' no

kill $SERVER; sleep 1
step --es tap Good; shot 5-no-signal
serve
adb shell cmd jobscheduler run -f $APP 2; sleep 6
check "a mood logged without signal is sent later" '"Mhmd","good"' yes
adb shell appwidget grantbind --package $APP --user 0
step --es host yes; sleep 4; shot 6-placed
adb logcat -d | grep "KifnaTest: placed"
sleep 135; shot 7-undo-over
adb logcat -d | grep -E " Kifna *:" || true
adb shell dumpsys jobscheduler | grep -A45 'JOB #u0a[0-9]*/3:.*kifna' | head -60 || true
date; adb shell date
tap_refresh() { adb shell am start -n $APP/.PreviewActivity --es tap refresh --es stay yes > /dev/null; }
curl -s localhost:8787/slow > /dev/null
tap_refresh; sleep 1; shot 8-checking; adb logcat -d | grep "KifnaTest: tap"
adb logcat -d | grep "tap refresh true" > /dev/null
for i in 1 2 3 4 5 6 7 8; do sleep 0.7; shot 9-after-$i; done
kill $SERVER; sleep 5
tap_refresh; sleep 2; shot 10-no-signal; sleep 5; shot 11-arrow-again
serve
adb shell am start -W --activity-clear-task -n $APP/.MainActivity > /dev/null; sleep 3; shot 12-app
if adb logcat -d | grep -A15 "FATAL EXCEPTION"; then exit 1; fi
adb shell dumpsys jobscheduler $APP | grep -q "$APP" && echo "refresh is scheduled"
echo "android checks passed"
