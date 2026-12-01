#!/usr/bin/env bash
set -euo pipefail
pkg=com.urbanpixel.gtanative
adb install -r android-smoke/emulator.apk
adb logcat -c
adb shell am start -W -n "$pkg/.MainActivity"
ready=0
for i in $(seq 1 90); do
  adb logcat -d -s GTA:I > android-smoke/game.log
  if grep -q 'RUNTIME_READY' android-smoke/game.log; then ready=1; break; fi
  sleep 2
done
adb logcat -d > android-smoke/logcat.log
adb exec-out screencap -p > android-smoke/opening.png
test "$ready" = 1
grep -q 'TEXTURES_READY .*missing=0' android-smoke/game.log
adb shell pidof "$pkg" > android-smoke/pid.txt
adb shell dumpsys meminfo "$pkg" > android-smoke/memory.txt
adb shell dumpsys gfxinfo "$pkg" > android-smoke/gfxinfo.txt
adb exec-out screencap -p > android-smoke/title.png
adb shell input keyevent KEYCODE_ENTER
sleep 5
adb exec-out screencap -p > android-smoke/cutscene.png
adb shell input keyevent KEYCODE_ESCAPE
for i in $(seq 1 15); do adb logcat -d -s GTA:I > android-smoke/game.log; grep -q GAMEPLAY_START android-smoke/game.log && break; sleep 1; done
grep -q GAMEPLAY_START android-smoke/game.log
adb shell input keyevent --longpress KEYCODE_SPACE
for i in $(seq 1 40); do
  adb logcat -d -s GTA:I > android-smoke/game.log
  grep -q FIRE_OBSERVED android-smoke/game.log && break
  sleep 1
done
adb shell input keyevent --longpress KEYCODE_D
sleep 8
adb exec-out screencap -p > android-smoke/gameplay.png
adb logcat -d -s GTA:I > android-smoke/game.log
adb logcat -d > android-smoke/logcat.log
adb shell pidof "$pkg" > android-smoke/pid.txt
python3 - <<'PY'
import re
from pathlib import Path
s=Path('android-smoke/game.log').read_text()
start=re.findall(r'GAMEPLAY_START x=([\d.]+) y=([\d.]+) ammo=(\d+)',s)
end=re.findall(r'PLAY_STATE x=([\d.]+) y=([\d.]+) ammo=(\d+)',s)
assert start and end, 'No gameplay telemetry'
assert 'FIRE_OBSERVED' in s, 'Fire input not observed'
print('Gameplay start and weapon input verified. Movement delta:',float(end[-1][0])-float(start[-1][0]),float(end[-1][1])-float(start[-1][1]))
PY
echo 'Runtime and gameplay weapon input smoke passed. Physical ARM64 performance unverified.'
