# Windows native build for the GTA Android ARM64 APK.
# Run from a dedicated non-administrator runner account.
$ErrorActionPreference = 'Stop'
Set-Location (Resolve-Path "$PSScriptRoot/../..")
function Invoke-Checked {
  param([string]$Program,[string[]]$Arguments)
  & $Program @Arguments
  if ($LASTEXITCODE -ne 0) { throw "$Program failed with exit code $LASTEXITCODE" }
}
$sdk = $env:ANDROID_HOME
if (!$sdk) { $sdk = $env:ANDROID_SDK_ROOT }
if (!$sdk) { throw 'Android SDK not configured' }
$env:ANDROID_HOME = $sdk
$env:ANDROID_SDK_ROOT = $sdk
foreach ($component in @('platforms/android-35','build-tools/35.0.0','ndk/27.2.12479018','cmake/3.22.1')) {
  if (!(Test-Path (Join-Path $sdk $component))) { throw "Missing SDK component $component" }
}
New-Item -ItemType Directory -Force android-validation | Out-Null
Invoke-Checked bun @('install','--frozen-lockfile')
Invoke-Checked bun @('add','--no-save','playwright@1.56.1')
Invoke-Checked bunx @('playwright','install','chromium')
Invoke-Checked bun @('run','build')
$preview = Start-Process -FilePath (Get-Command node).Source -ArgumentList @('node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort') -PassThru -RedirectStandardOutput 'android-validation/preview.log' -RedirectStandardError 'android-validation/preview-error.log' -NoNewWindow
try {
  $ready = $false
  for ($i=0;$i -lt 60;$i++) {
    if ($preview.HasExited) { throw 'Vite preview exited; inspect preview-error.log' }
    try { $response = Invoke-WebRequest -Uri 'http://127.0.0.1:4173/' -UseBasicParsing -TimeoutSec 2; if ($response.StatusCode -eq 200) { $ready=$true; break } } catch {}
    Start-Sleep -Seconds 1
  }
  if (!$ready) { throw 'Vite preview failed to start' }
  Invoke-Checked bun @('android/tools/export-city.ts')
  Invoke-Checked python @('-m','pip','install','Pillow==11.3.0')
  Invoke-Checked python @('android/adrian-assets/build-v10.py')
  $env:ADRIAN_ATLAS = 'android/adrian-assets/atlas-v10.json'
  $env:ADRIAN_PIXEL_SCALE = '1'
  Invoke-Checked bun @('android/tools/export-original.ts')
  Invoke-Checked python @('android/tools/export-audio.py')
  Invoke-Checked gradle @('-p','android',':app:assembleDebug','--no-daemon','--max-workers=2','--stacktrace')
  $apk = 'android/app/build/outputs/apk/debug/app-debug.apk'
  if (!(Test-Path $apk)) { throw 'APK not generated' }
  Invoke-Checked (Join-Path $sdk 'build-tools/35.0.0/apksigner.bat') @('verify','--verbose',$apk)
  Invoke-Checked python @('-c','import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); required=["lib/arm64-v8a/libgtanative.so","assets/adrian_mesh.bin","assets/original_names.txt"]; assert all(n in z.namelist() and z.getinfo(n).file_size>0 for n in required); assert z.testzip() is None',$apk)
  New-Item -ItemType Directory -Force android-dist | Out-Null
  $dest = 'android-dist/GTA-3D-arm64-debug.apk'
  Copy-Item $apk $dest -Force
  $hash=(Get-FileHash -Path $dest -Algorithm SHA256).Hash.ToLowerInvariant()
  "$hash  GTA-3D-arm64-debug.apk" | Set-Content -Encoding ascii 'android-dist/SHA256SUMS.txt'
  $local = Join-Path $env:USERPROFILE 'GTA-builds'
  New-Item -ItemType Directory -Force $local | Out-Null
  Copy-Item 'android-dist/*' $local -Force
  Write-Host "APK verified and saved: $local\GTA-3D-arm64-debug.apk"
} finally {
  if (!$preview.HasExited) { Stop-Process -Id $preview.Id -ErrorAction SilentlyContinue }
}
