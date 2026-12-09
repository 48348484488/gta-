#!/usr/bin/env bash
# Device smoke test: actual first-frame synchronization, ongoing rendering and visual evidence.
set -euo pipefail
OUT=build/android-smoke
mkdir -p "$OUT"
adb install -r build/filament-android/Vale-Filament-Lab.apk
adb shell getprop > "$OUT/device-properties.txt"
adb shell dumpsys SurfaceFlinger > "$OUT/surfaceflinger.txt"
run_case(){
  local name="$1" pose="$2" weather="$3" reflection="${4:-1}" quality="${5:-3}" backend="${6:-vulkan}"
  adb shell am force-stop dev.valepaz.experimental
  adb logcat -c
  adb shell am start -W -n dev.valepaz.experimental/.FilamentActivity --es backend "$backend" --ei pose "$pose" --ei weather "$weather" --ei reflection "$reflection" --ei quality "$quality" | tee "$OUT/$name-start.txt"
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
  grep 'SKY_ATMOSPHERE single triangle' "$OUT/$name-progress.txt"
  grep 'MOON_STATE elevation=' "$OUT/$name-progress.txt"
  grep 'EYE_ADAPTATION inside=' "$OUT/$name-progress.txt"
  grep 'CASCADE_MATERIAL attached' "$OUT/$name-progress.txt"
  if [[ "$quality" == 0 ]]; then grep -E "QUALITY mode=0 tier=[12]" "$OUT/$name-progress.txt"; else grep -E "QUALITY mode=$quality tier=$quality" "$OUT/$name-progress.txt"; fi
  grep -E "PERF fps=" "$OUT/$name-progress.txt"
  grep -E "WORLD_SECTORS vegetation=[1-9][0-9]*" "$OUT/$name-progress.txt"
  grep -E "WIND_TARGETS simple=[1-9][0-9]* exact=0" "$OUT/$name-progress.txt"
  grep -E "STAGE_CPU_MS" "$OUT/$name-progress.txt"
  grep -E "FRAME_PACING accepted=" "$OUT/$name-progress.txt"
  grep -E "CAMERA_PACING transforms=" "$OUT/$name-progress.txt"
  grep -E "LOD_NODES [1-9][0-9]*" "$OUT/$name-progress.txt"
  grep -E "LOD_FAST_MATERIALS [1-9][0-9]*" "$OUT/$name-progress.txt"
  grep -E "INTERIOR_CHANNEL materials=[1-9][0-9]*" "$OUT/$name-progress.txt"
  grep -E "SUN_HORIZON lake=" "$OUT/$name-progress.txt"
  grep -q "LAKE_BATHYMETRY 256x256 terrain-derived" "$OUT/$name-progress.txt"
  grep -E "PUDDLE_SITES [1-9][0-9]*" "$OUT/$name-progress.txt"
  if [[ "$weather" == 4 ]]; then grep -q "PUDDLES_VISIBLE true" "$OUT/$name-progress.txt"; else ! grep -q "PUDDLES_VISIBLE true" "$OUT/$name-progress.txt"; fi
  if [[ "$weather" == 4 ]]; then grep -E "SURFACE_WETNESS value=1\.000 materials=[1-9]" "$OUT/$name-progress.txt"; else grep -E "SURFACE_WETNESS value=0\.000 materials=[1-9]" "$OUT/$name-progress.txt"; fi
  grep -E "LOD_VISIBLE high=[0-9]+ low=[1-9][0-9]*" "$OUT/$name-progress.txt"
  if [[ "$name" == day ]]; then grep -E 'FAUNA_UPLOAD count=[1-9][0-9]* updates=[1-9][0-9]*' "$OUT/$name-progress.txt"; fi
  if [[ "$name" == rain ]]; then grep -E 'RAIN_UPLOAD drops=[1-9][0-9]* updates=[1-9][0-9]*' "$OUT/$name-progress.txt"; else ! grep -q RAIN_UPLOAD "$OUT/$name-progress.txt"; fi
  if [[ "$name" == lake ]]; then
    grep -E 'REFLECTION_FORMAT color=RGBA8 depth=DEPTH(16|24|32F)' "$OUT/$name-progress.txt"
    grep -E "REFLECTION_PASS size=320x180 updates=[1-9][0-9]*" "$OUT/$name-progress.txt"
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
read -r dw dh < <(sed -nE 's/.*RENDER_BUFFER [0-9]+x[0-9]+ display=([0-9]+)x([0-9]+).*/\1 \2/p' "$OUT/day-progress.txt" | tail -1)
w="$dw"; h="$dh"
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
# Reported device regression: sustained idle -> actual walking -> idle recovery, automatic quality.
run_case stable-auto 0 1 0 0
sleep 20
adb logcat -d -s ValeFilament:I > "$OUT/stable-idle.txt"
for step in $(seq 1 4); do
  adb shell input swipe "$((w/5))" "$((h*4/5))" "$((w/5))" "$((h/3))" 4500
  sleep 1
done
sleep 12
adb logcat -d -s ValeFilament:I > "$OUT/stable-after-walk.txt"
adb exec-out screencap -p > "$OUT/stable-after-walk.png"
/usr/bin/python3 - "$OUT/stable-idle.txt" "$OUT/stable-after-walk.txt" <<'PY'
import re,sys,json
from pathlib import Path
idle,after=[Path(p).read_text() for p in sys.argv[1:]]
def frames(s):return [int(x) for x in re.findall(r'FPS.*submitted=(\d+)',s)]
assert frames(idle) and frames(after) and frames(after)[-1]>frames(idle)[-1], "Rendering stopped during movement"
assert not re.search(r'QUALITY mode=0 tier=3',after), "Automatic high-quality escalation"
assert len(set(re.findall(r'RENDER_BUFFER (\d+x\d+)',after)))==1,"Automatic surface resize"
moves=re.findall(r'WALK_RELEASE .*?meters=([\d.]+)',after)
assert len(moves)>=4 and sum(map(float,moves))>.05,"No walking evidence"
pacing=re.findall(r'FRAME_PACING accepted=(\d+) rejected=(\d+) maxRejectRun=(\d+) moving=(\w+) walkCpuMs=([\d.]+) surfaces=(\d+)',after)
assert pacing,"Missing pacing evidence"
Path("build/android-smoke/stability.json").write_text(json.dumps({"idle_submitted":frames(idle)[-1],"after_submitted":frames(after)[-1],"movement_meters":sum(map(float,moves)),"pacing":pacing},indent=2))
print("Sustained auto walking and frame progress PASS")
PY
# Contextual controls: find and tap actual Android accessibility bounds.
tap_label(){
  local label="$1"
  adb shell uiautomator dump /sdcard/vale-ui.xml >/dev/null
  adb exec-out cat /sdcard/vale-ui.xml > "$OUT/ui.xml"
  read -r x y < <(/usr/bin/python3 - "$OUT/ui.xml" "$label" <<'PY'
import sys,re,xml.etree.ElementTree as ET
for n in ET.parse(sys.argv[1]).iter("node"):
    if n.get("text")==sys.argv[2] and n.get("clickable")=="true":
        x,y,X,Y=map(int,re.findall(r'\d+',n.get("bounds")))
        print((x+X)//2,(y+Y)//2);break
else: raise SystemExit("Contextual button not found: "+sys.argv[2])
PY
)
  adb shell input tap "$x" "$y"
}
wait_log(){
  local pattern="$1" name="$2"
  for i in $(seq 1 40); do
    adb logcat -d -s ValeFilament:I > "$OUT/$name.txt"
    if grep -Eq "$pattern" "$OUT/$name.txt"; then return 0; fi
    if ! adb shell pidof dev.valepaz.experimental >/dev/null; then return 1; fi
    sleep 1
  done
  echo "Missing interaction evidence: $pattern"; return 1
}
# Camera-only regression, no movement input. Verify frames during and after repeated rotations.
run_case camera-vulkan 0 1 0 1 vulkan
camera_rotation(){
  local name="$1"
  adb logcat -d -s ValeFilament:I > "$OUT/$name-before.txt"
  for step in $(seq 1 6); do
    adb shell input swipe "$((w*9/10))" "$((h/2))" "$((w/2))" "$((h/2))" 1500
    sleep 1
  done
  sleep 6
  adb logcat -d -s ValeFilament:I > "$OUT/$name-after.txt"
  adb exec-out screencap -p > "$OUT/$name-after.png"
  /usr/bin/python3 - "$OUT/$name-before.txt" "$OUT/$name-after.txt" <<'PY'
import re,sys,json
from pathlib import Path
before,after=[Path(p).read_text() for p in sys.argv[1:]]
def frames(s):return [int(v) for v in re.findall(r'FPS.*submitted=(\d+)',s)]
assert frames(before) and frames(after) and frames(after)[-1]>frames(before)[-1]
moves=re.findall(r'LOOK_RELEASE yawDelta=([-\d.]+) pitchDelta=([-\d.]+) submitted=(\d+)',after)
assert len(moves)>=6 and sum(abs(float(m[0])) for m in moves)>1.0,moves
pacing=re.findall(r'CAMERA_PACING transforms=(\d+) accepted=(\d+) turning=(\w+) api=(\w+)',after)
assert pacing and any(int(a)>0 and int(b)>0 for a,b,_,_ in pacing)
# Each accepted main frame may commit at most one new camera transform.
assert all(int(a)<=int(b)+1 for a,b,_,_ in pacing),pacing
Path(sys.argv[2]).with_suffix(".json").write_text(json.dumps({"frames_before":frames(before)[-1],"frames_after":frames(after)[-1],"rotation":moves,"pacing":pacing},indent=2))
print("Camera rotation PASS",len(moves),"gestures")
PY
}
camera_rotation camera-vulkan
run_case door 4 1 0
tap_label "Fechar porta"
wait_log 'DOOR_ENDPOINT 0' door-closed
adb exec-out screencap -p > "$OUT/door-closed.png"
tap_label "Abrir porta"
wait_log 'DOOR_ENDPOINT 1' door-reopened
adb exec-out screencap -p > "$OUT/door-reopened.png"
run_case seat 5 1 0
tap_label "Sentar"
wait_log 'SEAT_ACTION 2 seated=true' seated
adb exec-out screencap -p > "$OUT/seated.png"
tap_label "Levantar"
wait_log 'SEAT_ACTION 4 seated=false' standing
/usr/bin/python3 - "$OUT/standing.txt" <<'PY'
import sys,re,math
s=open(sys.argv[1]).read()
a=re.search(r'SEAT_ACTION 2 seated=true x=([-0-9.]+) z=([-0-9.]+)',s)
b=re.search(r'SEAT_ACTION 4 seated=false x=([-0-9.]+) z=([-0-9.]+)',s)
assert a and b
assert math.hypot(float(a[1])+31.39,float(a[2])-6.12)<.02
assert math.hypot(float(b[1])+30.6,float(b[2])-6.12)<.02
print("Real contextual seat and standing position PASS")
PY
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

# Run the known software-driver compatibility check after the rest of the suite.
run_case camera-opengl 0 1 0 1 opengl
camera_rotation camera-opengl
