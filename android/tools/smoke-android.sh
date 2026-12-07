#!/usr/bin/env bash
set -euo pipefail
pkg=com.urbanpixel.gtanative
mkdir -p android-smoke
evidence() {
  adb logcat -d -s GTA:I > android-smoke/game.log || true
  adb logcat -d > android-smoke/logcat.log || true
  adb exec-out screencap -p > android-smoke/last.png || true
  adb shell pidof "$pkg" > android-smoke/pid.txt || true
}
trap evidence EXIT
adb install -r android-smoke/emulator.apk
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb logcat -c
adb shell am start -W -n "$pkg/.MainActivity"
wait_log() {
 local pattern="$1" count="$2"
 for i in $(seq 1 "$count"); do
  adb logcat -d -s GTA:I > android-smoke/game.log
  if grep -q "$pattern" android-smoke/game.log; then return 0; fi
  sleep 2
 done
 echo "ERROR: did not observe $pattern"; cat android-smoke/game.log; return 1
}
button_bounds() {
 adb shell uiautomator dump /sdcard/gta-ui.xml >/dev/null
 adb pull /sdcard/gta-ui.xml android-smoke/ui.xml >/dev/null
 python3 - "$1" <<'PY'
import sys,re,xml.etree.ElementTree as ET
needle=sys.argv[1]
for n in ET.parse('android-smoke/ui.xml').iter('node'):
    if needle in (n.get('text'),n.get('content-desc')):
        x1,y1,x2,y2=map(int,re.findall(r'\d+',n.get('bounds')))
        print((x1+x2)//2,(y1+y2)//2,x1,y1,x2,y2)
        break
else: raise SystemExit('UI element not found: '+needle)
PY
}
tap_button() {
 local coords
 coords=$(button_bounds "$1")
 read -r x y x1 y1 x2 y2 <<< "$coords"
 adb shell input tap "$x" "$y"
}
wait_log 'RUNTIME_READY' 100
wait_log 'TEXTURES_READY .*missing=0' 5
wait_log 'AUDIO_READY 13' 15
wait_log 'ENGINE_AUDIO_READY 8' 15
adb exec-out screencap -p > android-smoke/title.png
tap_button 'Jogar Agora'
wait_log 'GAMEPLAY_START' 40
wait_log 'PLAY_STATE' 25
expected_rig="${EXPECTED_RIG:-approved-prototype}"
wait_log 'ADRIAN_MESH_READY vertices=7932' 20
wait_log 'ADRIAN_MESH_RENDER vertices=7932 triangles=2644 frames=27' 20
adb exec-out screencap -p > android-smoke/free-roam.png
wait_log 'CAMERA_3D pitch=22 fov=50 scale=0.76' 20
adb exec-out screencap -p > android-smoke/perspective.png
tap_button 'Girar'
wait_log 'UI_ACTION 23' 10
sleep 2
adb exec-out screencap -p > android-smoke/orbit.png
tap_button 'Agachar'
wait_log 'POSTURE action=18 crouch=1' 20
wait_log 'ADRIAN_3D_ACTIONS mask=1' 20
sleep 1
adb exec-out screencap -p > android-smoke/crouch.png
tap_button 'Agachar'
wait_log 'POSTURE action=18 crouch=0' 20
sleep 1
tap_button 'Pular'
wait_log 'POSTURE action=17 crouch=0' 20
wait_log 'ADRIAN_3D_ACTIONS mask=3' 20
sleep 2
coords=$(button_bounds 'Atirar')
read -r x y x1 y1 x2 y2 <<< "$coords"
adb shell input swipe "$x" "$y" "$x" "$y" 900
wait_log 'FIRE_OBSERVED' 40
# Movement uses the actual touch joystick, not a keyboard event.
coords=$(button_bounds 'Joystick')
read -r x y x1 y1 x2 y2 <<< "$coords"
adb shell input swipe "$x" "$y" "$((x2-8))" "$y" 1600
sleep 2
adb exec-out screencap -p > android-smoke/gameplay.png
adb logcat -d -s GTA:I > android-smoke/game.log
python3 - <<'PY'
import re
from pathlib import Path
s=Path('android-smoke/game.log').read_text()
start=re.findall(r'GAMEPLAY_START x=([\d.]+) y=([\d.]+) ammo=(\d+)',s)
end=re.findall(r'PLAY_STATE x=([\d.]+) y=([\d.]+) ammo=(\d+)',s)
assert start and end, 'No gameplay telemetry'
assert 'UI_ACTION 13' in s and 'UI_HOLD 2' in s and 'FIRE_OBSERVED' in s
masks=[int(v) for v in re.findall(r'ADRIAN_3D_ACTIONS mask=(\d+)',s)]
assert masks and (masks[-1] & 15)==15, '3D crouch, jump, aim and recoil not all observed'
dx=float(end[-1][0])-float(start[-1][0]);dy=float(end[-1][1])-float(start[-1][1])
assert dx*dx+dy*dy>25, 'Joystick did not move player'
print('Touch start, shooting and movement verified:',dx,dy)
PY
tap_button 'Recarga'
sleep 5
adb logcat -d -s GTA:I > android-smoke/game.log
python3 - <<'PY'
import re
from pathlib import Path
s=Path('android-smoke/game.log').read_text()
v=re.findall(r'PLAY_STATE .*?ammo=(\d+) hp=\d+ fps=[\d.]+ reserve=(\d+)',s)
assert v and int(v[-1][0])==12 and int(v[-1][1])<60,'Reload did not restore magazine and consume reserve'
PY
tap_button 'Pausa'
wait_log 'PHASE_CHANGE 2' 20
sleep 3
adb exec-out screencap -p > android-smoke/pause.png
tap_button 'Continuar'
wait_log 'PHASE_CHANGE 0' 20
sleep 3
adb logcat -d -s GTA:I > android-smoke/game.log
python3 - <<'PY'
import re
from pathlib import Path
s=Path('android-smoke/game.log').read_text()
a=re.findall(r'PHASE_CHANGE (\d+) elapsed=([\d.]+)',s)
assert len(a)>=2 and a[-2][0]=='2' and a[-1][0]=='0' and abs(float(a[-1][1])-float(a[-2][1]))<.05,'Simulation advanced while paused'
PY
# Observe a live city for 45 seconds, then verify a fresh restart.
sleep 45
adb shell pidof "$pkg" > android-smoke/pid.txt
tap_button 'Reiniciar'
sleep 5
adb logcat -d -s GTA:I > android-smoke/game.log
python3 - <<'PY'
import re
from pathlib import Path
s=Path('android-smoke/game.log').read_text()
a=re.findall(r'GAMEPLAY_START x=([\d.]+) y=([\d.]+) ammo=(\d+)',s)
assert len(a)>=2 and a[0]==a[-1], 'Restart did not restore starting position and ammo'
PY
adb exec-out screencap -p > android-smoke/restart.png
adb shell dumpsys meminfo "$pkg" > android-smoke/memory.txt
adb shell dumpsys gfxinfo "$pkg" > android-smoke/gfxinfo.txt
echo 'Touch start, movement, fire, reload, pause timing and restart smoke passed. 45-second live observation; physical ARM64 performance unverified.'
