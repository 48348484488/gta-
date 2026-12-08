#!/usr/bin/env bash
# Reproducible ARM64 build, usable on GitHub runners or a local Linux/WSL PC.
# Requires JDK 17, Bun, Node 22+, Gradle 8.9, Android command-line tools and Python 3.
set -euo pipefail
cd "$(dirname "$0")/../.."
for tool in bun node java gradle python3 curl; do
  command -v "$tool" >/dev/null || { echo "Missing required tool: $tool" >&2; exit 2; }
done
sdk="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}"
if [[ -z "$sdk" ]]; then echo "Set ANDROID_HOME or ANDROID_SDK_ROOT" >&2; exit 2; fi
export ANDROID_HOME="$sdk" ANDROID_SDK_ROOT="$sdk"
for dir in platforms/android-35 build-tools/35.0.0 ndk/27.2.12479018 cmake/3.22.1; do
  [[ -d "$sdk/$dir" ]] || { echo "Missing Android SDK component: $dir" >&2; exit 2; }
done
mkdir -p android-validation
echo '=== Metric geometry and locomotion regression ==='
g++ -std=c++17 -O2 -Wall -Wextra android/tests/metric_test.cpp -o /tmp/gta-metric-test
/tmp/gta-metric-test | tee android-validation/metric-test.txt
echo '=== Install locked dependencies and browser ==='
bun install --frozen-lockfile
bun add --no-save playwright@1.56.1
bunx playwright install chromium
echo '=== Export world and assets ==='
bun run build
bun run preview --host 127.0.0.1 --port 4173 --strictPort > android-validation/preview.log 2>&1 &
preview_pid=$!
trap 'kill "$preview_pid" 2>/dev/null || true' EXIT
ready=0
for i in $(seq 1 60); do
  if curl -fsS http://127.0.0.1:4173/ >/dev/null 2>&1; then ready=1; break; fi
  if ! kill -0 "$preview_pid" 2>/dev/null; then cat android-validation/preview.log >&2; exit 1; fi
  sleep 1
done
[[ "$ready" = 1 ]] || { cat android-validation/preview.log >&2; exit 1; }
bun android/tools/export-city.ts
python3 -m venv /tmp/gta-build-rig-venv
/tmp/gta-build-rig-venv/bin/python -m pip install Pillow==11.3.0
/tmp/gta-build-rig-venv/bin/python android/adrian-assets/build-v10.py
ADRIAN_ATLAS=android/adrian-assets/atlas-v10.json ADRIAN_PIXEL_SCALE=1 bun android/tools/export-original.ts
/tmp/gta-build-rig-venv/bin/python android/tools/import-materials.py
python3 android/tools/export-audio.py
for f in android/app/src/main/cpp/generated/{city,original,fixtures}.hpp android/app/src/main/assets/{original_names.txt,adrian_mesh.bin}; do
  [[ -s "$f" ]] || { echo "Missing export: $f" >&2; exit 1; }
done
echo '=== 3D door and daylight regression ==='
g++ -std=c++17 -O2 android/tests/free_roam_realism_test.cpp -o /tmp/gta-realism-test
/tmp/gta-realism-test | tee android-validation/realism-test.txt
echo '=== Compile ARM64 APK ==='
gradle -p android :app:assembleDebug --no-daemon --stacktrace
apk=android/app/build/outputs/apk/debug/app-debug.apk
[[ -s "$apk" ]]
echo '=== Verify APK signature, architecture and required assets ==='
"$sdk/build-tools/35.0.0/apksigner" verify --verbose "$apk"
python3 - "$apk" <<'PY'
import sys, zipfile
with zipfile.ZipFile(sys.argv[1]) as z:
    for name in ('lib/arm64-v8a/libgtanative.so','assets/adrian_mesh.bin','assets/original_names.txt','assets/engine_0_0.wav','assets/arch_asphalt.png'):
        if name not in z.namelist() or z.getinfo(name).file_size == 0:
            raise SystemExit('Missing APK entry: '+name)
    assert z.testzip() is None
print('APK ZIP and required assets OK')
PY
mkdir -p android-dist
cp "$apk" android-dist/GTA-3D-arm64-debug.apk
(cd android-dist && sha256sum GTA-3D-arm64-debug.apk > SHA256SUMS.txt)
echo 'APK: android-dist/GTA-3D-arm64-debug.apk'
