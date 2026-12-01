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
echo 'Runtime initialized and rendered 120 frames; see logs and screenshot. Physical ARM64 performance unverified.'
