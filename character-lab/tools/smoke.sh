#!/usr/bin/env bash
set -euo pipefail
pkg=com.urbanpixel.characterlab
mkdir -p character-lab/evidence
trap 'adb logcat -d -s LAB:I > character-lab/evidence/lab.log || true; adb exec-out screencap -p > character-lab/evidence/last.png || true' EXIT
adb install -r character-lab/evidence/lab-emulator.apk
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
capture(){
 local name="$1" animation="$2" view="$3" debug="$4" yaw="$5" time="$6" scene="$7"
 adb shell am force-stop "$pkg"
 adb logcat -c
 adb shell am start -W -n "$pkg/.MainActivity" --ei anim "$animation" --ei view "$view" --ei debug "$debug" --ef yaw "$yaw" --ef time "$time" --ei scene "$scene"
 for i in $(seq 1 40); do
  adb logcat -d -s LAB:I > "character-lab/evidence/$name.log"
  if grep -q 'LAB_TEXTURES 176 missing=0' "character-lab/evidence/$name.log" && grep -q "LAB_RENDER anim=$animation view=$view debug=$debug yaw=$yaw" "character-lab/evidence/$name.log"; then
   sleep 1
   adb exec-out screencap -p > "character-lab/evidence/$name.png"
   python3 - "$name" <<'PY'
import sys,struct,pathlib
p=pathlib.Path("character-lab/evidence")/(sys.argv[1]+".png")
b=p.read_bytes()
assert b[:8]==b"\x89PNG\r\n\x1a\n" and len(b)>10000, "Empty or invalid screenshot"
w,h=struct.unpack(">II",b[16:24]);assert w>100 and h>100
PY
   adb shell pidof "$pkg" >/dev/null
   echo "CAPTURE $name OK";return
  fi
  sleep 1
 done
 echo "Render verification failed: $name";cat "character-lab/evidence/$name.log";return 1
}
capture idle_front 0 0 0 0 0.0 0
capture idle_profile 0 0 0 90 0.0 0
capture idle_back 0 0 0 180 0.0 0
capture walk_comparison 1 3 0 90 0.3 0
capture run_skeleton 2 0 1 45 0.25 0
capture crouch 4 0 0 90 0.3 1
capture jump 3 0 0 90 0.45 1
capture aim 5 0 0 90 0.4 0
capture reload 6 0 0 0 0.4 0
capture reference 0 2 0 0 0.0 0
capture gait_contact_compare 1 4 0 90 0.0 0
capture gait_passing_compare 1 4 0 90 0.275 0
capture gait_opposite_compare 1 4 0 90 0.55 0
capture run_compare 2 4 1 45 0.18 0
capture crouch_compare 4 4 0 90 0.35 0
for angle in 0 45 90 135 180 225 270 315; do
 capture art_compare_$angle 0 5 0 "$angle" 0.0 0
done
adb shell dumpsys meminfo "$pkg" > character-lab/evidence/memory.txt
capture joint_walk 1 6 0 90 0.275 0
capture joint_crouch 4 6 0 90 0.35 0
capture joint_aim 5 6 0 90 0.4 0
echo "26 fixed-pose screenshots collected. Visual approval remains manual."
