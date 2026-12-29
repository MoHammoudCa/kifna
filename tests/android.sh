#!/bin/bash
# Runs the test build on an emulator against a stand-in sheet: sign in, log, undo, and no signal.
set -eu
APP=io.github.mohammoudca.kifna
mkdir -p shots
SERVER=
finish() {
  code=$?
  [ -n "$SERVER" ] && kill $SERVER 2>/dev/null
  [ $code = 0 ] || { echo "stopped at: $BASH_COMMAND"; timeout 20 adb shell settings put global animator_duration_scale 1; sleep 1
tap_refresh() { adb shell am start -n $APP/.PreviewActivity --es tap refresh --es stay yes > /dev/null; }
curl -s localhost:8787/slow > /dev/null
tap_refresh; sleep 1; shot 8-checking; sleep 0.4; shot 8-checking-b; adb logcat -d | grep "KifnaTest: tap"
adb logcat -d | grep "tap refresh true" > /dev/null
for i in 1 2 3 4 5 6 7 8; do sleep 0.7; shot 9-after-$i; done
kill $SERVER; sleep 5
tap_refresh; sleep 2; shot 10-no-signal; sleep 5; shot 11-arrow-again
serve
adb shell am start -W --activity-clear-task -n $APP/.MainActivity > /dev/null; sleep 3; shot 12-app
if adb logcat -d | grep -A15 "FATAL EXCEPTION"; then exit 1; fi
adb shell dumpsys jobscheduler $APP | grep -q "$APP" && echo "refresh is scheduled"
echo "android checks passed"
