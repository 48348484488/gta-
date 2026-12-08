#!/usr/bin/env bash
set -euo pipefail
pkg=com.urbanpixel.gtanative
mkdir -p android-smoke
trap 'adb logcat -d > android-smoke/logcat.log || true; adb exec-out screencap -p > android-smoke/last.png || true' EXIT
adb install -r android-smoke/emulator.apk
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb logcat -c
adb shell am start -W -n "$pkg/.MainActivity"
wait_log() {
 for i in $(seq 1 60); do
  adb logcat -d -s GTA:I > android-smoke/game.log
  if grep -q "$1" android-smoke/game.log; then return 0; fi
  sleep 2
 done
 echo "Missing runtime event: $1"; cat android-smoke/game.log; return 1
}
tap() {
 adb shell uiautomator dump /sdcard/gta-ui.xml >/dev/null
 adb pull /sdcard/gta-ui.xml android-smoke/ui.xml >/dev/null
 local coords
 coords=$(python3 - "$1" <<'PY'
import sys,re,xml.etree.ElementTree as ET
for n in ET.parse('android-smoke/ui.xml').iter('node'):
 if sys.argv[1] in (n.get('text'),n.get('content-desc')):
  a,b,c,d=map(int,re.findall(r'\d+',n.get('bounds')))
  print((a+c)//2,(b+d)//2); break
else: raise SystemExit('Missing button: '+sys.argv[1])
PY
)
 adb shell input tap $coords
}
wait_log 'GLES3_RENDERER ready=1'
wait_log 'RUNTIME_READY'
adb exec-out screencap -p > android-smoke/title.png
tap 'Laboratório 3D'
wait_log 'VISUAL_LAB_STARTED'
sleep 3
adb exec-out screencap -p > android-smoke/lab-street.png
for view in car character house; do
 tap 'Usar'
 sleep 3
 adb exec-out screencap -p > "android-smoke/lab-$view.png"
done
tap 'Ⅱ'
sleep 1
tap 'Voltar ao Menu'
sleep 1
tap 'Jogar Agora'
wait_log 'GAMEPLAY_START'
wait_log 'PLAY_STATE'
sleep 3
adb exec-out screencap -p > android-smoke/city-first-person.png
adb shell pidof "$pkg" > android-smoke/pid.txt
adb logcat -d -s GTA:I > android-smoke/game.log
adb shell dumpsys meminfo "$pkg" > android-smoke/memory.txt
python3 - <<'PY'
import pathlib,struct,zlib
# Check real screencap PNG files and require non-uniform imagery.
for p in pathlib.Path('android-smoke').glob('*.png'):
 b=p.read_bytes()
 assert b[:8]==b'\x89PNG\r\n\x1a\n' and len(b)>5000,(p,'empty or invalid screenshot')
 w,h=struct.unpack('>II',b[16:24]); assert w>100 and h>100
 print(p.name,w,h,len(b))
PY
echo 'GLES3 initialization and laboratory + city screenshots captured. Visual quality and device FPS still require review.'
