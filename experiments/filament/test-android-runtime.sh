#!/usr/bin/env bash
# Device smoke test: actual first-frame synchronization, ongoing rendering and visual evidence.
set -euo pipefail
OUT=build/android-smoke
mkdir -p "$OUT"
adb install -r build/filament-android/Vale-Filament-Lab.apk
adb shell getprop > "$OUT/device-properties.txt"
adb shell dumpsys SurfaceFlinger > "$OUT/surfaceflinger.txt"
run_case(){
  local name="$1" pose="$2" weather="$3" reflection="${4:-1}" quality="${5:-3}"
  adb shell am force-stop dev.valepaz.experimental
  adb logcat -c
  adb shell am start -W -n dev.valepaz.experimental/.FilamentActivity --es backend vulkan --ei pose "$pose" --ei weather "$weather" --ei reflection "$reflection" --ei quality "$quality" | tee "$OUT/$name-start.txt"
  for i in $(seq 1 60); do
    adb logcat -d -s ValeFilament:I > "$OUT/$name-progress.txt"
    if grep -q 'Initialization failed' "$OUT/$name-progress.txt"; then break; fi
    if ! adb shell pidof dev.valepaz.experimental >/dev/null; then
      echo "Application process exited during $name"; break
    fi
    if grep -q FIRST_FRAME_COMPLETE "$OUT/$name-progress.txt" &&
       grep -Eq 'FPS.*submitted=([2-9]|[1-9][0-9]+)($|[^0-9])' "$OUT/$name-progress.txt"; then break; fi
    sleep 2
  done
  adb logcat -d > "$OUT/$name-logcat.txt"
  adb exec-out screencap -p > "$OUT/$name.png"
  adb shell dumpsys meminfo dev.valepaz.experimental > "$OUT/$name-memory.txt"
  adb shell pidof dev.valepaz.experimental > "$OUT/$name-pid.txt" || true
  if ! test -s "$OUT/$name-pid.txt"; then
    grep -E 'FATAL EXCEPTION|Fatal signal|Precondition|reason:|Initialization failed' "$OUT/$name-logcat.txt" | tail -30 || true
    echo "Application failed in $name"; return 1
  fi
  grep FIRST_FRAME_COMPLETE "$OUT/$name-progress.txt"
  grep -E 'FPS.*submitted=([2-9]|[1-9][0-9]+)($|[^0-9])' "$OUT/$name-progress.txt"
  ! grep -q 'Initialization failed' "$OUT/$name-progress.txt"
  grep -E "QUALITY mode=$quality tier=$quality" "$OUT/$name-progress.txt"
  grep -E "PERF fps=" "$OUT/$name-progress.txt"
  if [[ "$name" == day ]]; then grep -E 'FAUNA_UPLOAD count=[1-9][0-9]* updates=[1-9][0-9]*' "$OUT/$name-progress.txt"; fi
  if [[ "$name" == rain ]]; then grep -E 'RAIN_UPLOAD drops=[1-9][0-9]* updates=[1-9][0-9]*' "$OUT/$name-progress.txt"; else ! grep -q RAIN_UPLOAD "$OUT/$name-progress.txt"; fi
  if [[ "$name" == lake ]]; then
    grep -E 'REFLECTION_FORMAT color=RGBA8 depth=DEPTH(16|24|32F)' "$OUT/$name-progress.txt"
    grep -E "REFLECTION_PASS.*updates=[1-9][0-9]*" "$OUT/$name-progress.txt"
  fi
  if [[ "$name" == lake-no-reflection || "$name" == economy ]]; then ! grep -q REFLECTION_PASS "$OUT/$name-progress.txt"; fi
  /usr/bin/python3 - "$OUT/$name.png" <<'PY'
from PIL import Image
import numpy as np,sys
a=np.asarray(Image.open(sys.argv[1]).convert('RGB'),dtype=np.float32)
c=a[a.shape[0]//4:3*a.shape[0]//4,a.shape[1]//4:3*a.shape[1]//4]
assert min(c.shape[:2])>64
assert c.std(axis=(0,1)).mean()>2,'Uniform central scene'
print(sys.argv[1], 'image variation', c.std(axis=(0,1)).mean())
PY
}
run_case day 0 1
# Drive the actual touchscreen input path, not a debug movement command.
read -r w h < <(sed -nE 's/.*FIRST_FRAME_COMPLETE ([0-9]+)x([0-9]+).*/\1 \2/p' "$OUT/day-progress.txt" | head -1)
adb shell input swipe "$((w/5))" "$((h*4/5))" "$((w/5))" "$((h/3))" 4500
for i in $(seq 1 15); do
  adb logcat -d -s ValeFilament:I > "$OUT/walk-progress.txt"
  if grep -q WALK_RELEASE "$OUT/walk-progress.txt"; then break; fi
  sleep 1
done
adb exec-out screencap -p > "$OUT/day-after-walk.png"
/usr/bin/python3 - "$OUT/walk-progress.txt" <<'PY'
import re, sys
s=open(sys.argv[1]).read()
m=re.findall(r'WALK_RELEASE dx=([-0-9.]+) dz=([-0-9.]+) meters=([0-9.]+)',s)
assert m, "No real touchscreen movement release"
dx,dz,meters=map(float,m[-1])
assert meters>.05 and dz<-.03, (dx,dz,meters)
print("Real touchscreen walking PASS",dx,dz,meters)
PY
run_case night 2 3
run_case lake 3 1
run_case lake-no-reflection 3 1 0
run_case rain 0 4
run_case economy 3 1 1 1
/usr/bin/python3 - <<'PY'
from PIL import Image
import numpy as np,json
from pathlib import Path
root=Path('build/android-smoke')
frames=[np.asarray(Image.open(root/(n+'.png')).convert('RGB'),dtype=np.float32) for n in ('day','night','lake')]
assert frames[0].shape==frames[1].shape==frames[2].shape
delta=[float(np.abs(frames[0]-f).mean()) for f in frames[1:]]
assert min(delta)>3,'Camera/weather captures insufficiently distinct'
(root/'comparison.json').write_text(json.dumps({'night_vs_day_mae':delta[0],'lake_vs_day_mae':delta[1]},indent=2))
print('Android scenario image differences',delta)
PY
