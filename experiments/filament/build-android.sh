#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:?Set Android SDK}}"
BT="$SDK/build-tools/35.0.0"
JAR="$SDK/platforms/android-35/android.jar"
OUT="$PWD/build/filament-android"
mkdir -p "$OUT"/{assets,classes,dex,package,aar}
test -s build/host/mesh5.bin
cp build/filament/vale.glb "$OUT/assets/"
cp build/host/obstacles.bin "$OUT/assets/"
python3 tools/prepare_recorded_audio.py "$OUT/assets/recorded"
python3 tools/prepare_animal_models.py "$OUT/assets/animals"
curl -fL --retry 3 https://github.com/google/filament/releases/download/v1.56.0/filament-v1.56.0-linux.tgz -o "$OUT/filament-linux.tgz"
mkdir -p "$OUT/filament-sdk"
tar -xzf "$OUT/filament-linux.tgz" -C "$OUT/filament-sdk"
MATC="$(find "$OUT/filament-sdk" -type f -name matc -print -quit)"
test -x "$MATC"
"$MATC" -p mobile -a all -o "$OUT/assets/lake.filamat" experiments/filament/lake-mobile.mat
test -s "$OUT/assets/lake.filamat"
"$MATC" -p mobile -a all -o "$OUT/assets/puddles.filamat" experiments/filament/puddles.mat
test -s "$OUT/assets/puddles.filamat"
"$MATC" -p mobile -a all -o "$OUT/assets/sky.filamat" experiments/filament/sky.mat
test -s "$OUT/assets/sky.filamat"
"$MATC" -p mobile -a all -o "$OUT/assets/fauna.filamat" experiments/filament/fauna.mat
test -s "$OUT/assets/fauna.filamat"
"$MATC" -p mobile -a all -o "$OUT/assets/rain.filamat" experiments/filament/rain.mat
test -s "$OUT/assets/rain.filamat"
"$MATC" -p mobile -a all -o "$OUT/assets/cascade.filamat" experiments/filament/cascade.mat
test -s "$OUT/assets/cascade.filamat"
for artifact in filament-android gltfio-android; do
  name="${artifact%-android}"
  curl -fL --retry 3 "https://github.com/google/filament/releases/download/v1.56.0/$name-v1.56.0-android.aar" -o "$OUT/$artifact.aar"
  unzip -oq "$OUT/$artifact.aar" -d "$OUT/aar/$artifact"
  mkdir -p "$OUT/package/lib"
  test -d "$OUT/aar/$artifact/jni/arm64-v8a"
  cp -a "$OUT/aar/$artifact/jni/." "$OUT/package/lib/"
done
cat > "$OUT/AndroidManifest.xml" <<'XML'
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="dev.valepaz.experimental" android:versionCode="1" android:versionName="0.1">
 <uses-sdk android:minSdkVersion="26" android:targetSdkVersion="34"/>
 <uses-feature android:glEsVersion="0x00030000" android:required="true"/>
 <application android:label="Vale Filament Lab" android:allowBackup="false" android:theme="@android:style/Theme.Material.NoActionBar.Fullscreen" android:extractNativeLibs="true">
  <activity android:name=".FilamentActivity" android:screenOrientation="sensorLandscape" android:exported="true">
   <intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter>
  </activity>
 </application>
</manifest>
XML
CP="$OUT/aar/filament-android/classes.jar:$OUT/aar/gltfio-android/classes.jar"
javac -cp build/host -d build/host src/dev/valepaz/game/{FilamentWalk,FilamentSteps,FilamentRain,FilamentReflectionMath,FilamentQuality,FilamentSunVisibility,FilamentWetness,FilamentPuddles,FilamentMoon,FilamentExposure,FilamentLakeDepth,FilamentWaterSteps,FilamentAcoustics}.java tests/{CheckFilamentWalk,CheckFilamentSteps,CheckFauna,CheckFilamentRain,CheckFilamentReflection,CheckFilamentQuality,CheckTerrainCache,CheckFilamentSunVisibility,CheckFilamentWetness,CheckFilamentPuddles,CheckFilamentMoon,CheckFilamentExposure,CheckFilamentLakeDepth,CheckFilamentWaterSteps,CheckFilamentAcoustics}.java
java -cp build/host dev.valepaz.game.CheckFilamentWalk
java -cp build/host dev.valepaz.game.CheckFilamentSteps
java -cp build/host dev.valepaz.game.CheckFilamentRain
java -cp build/host dev.valepaz.game.CheckFilamentReflection
java -cp build/host dev.valepaz.game.CheckFilamentQuality
java -cp build/host dev.valepaz.game.CheckTerrainCache
java -cp build/host dev.valepaz.game.CheckFilamentSunVisibility
java -cp build/host dev.valepaz.game.CheckFilamentWetness
java -cp build/host dev.valepaz.game.CheckFilamentPuddles
java -cp build/host dev.valepaz.game.CheckFilamentMoon
java -cp build/host dev.valepaz.game.CheckFilamentExposure
java -cp build/host dev.valepaz.game.CheckFilamentLakeDepth
java -cp build/host dev.valepaz.game.CheckFilamentWaterSteps
java -cp build/host dev.valepaz.game.CheckFilamentAcoustics
mkdir -p build/fauna-check
java -cp build/host dev.valepaz.game.CheckFauna build/fauna-check
javac -source 8 -target 8 -Xlint:-options -cp "$JAR:$CP" -d "$OUT/classes" experiments/filament/{ValeFilamentWorld,FilamentActivity,ValeLake,ValeFauna,ValeAnimalModels,ValeRain,ValeReflection,ValePuddles,ValeSky}.java src/dev/valepaz/game/{FilamentWalk,FilamentSteps,FilamentRain,FilamentReflectionMath,FilamentQuality,FilamentSunVisibility,FilamentWetness,FilamentPuddles,FilamentMoon,FilamentExposure,FilamentLakeDepth,FilamentWaterSteps,FilamentAcoustics,Ambience,Mesh,AssetPack,Terrain,Vegetation,Cabin,Climate,SurfaceDetail,SceneChunks,Waterfall,Fauna}.java
jar cf "$OUT/classes.jar" -C "$OUT/classes" .
"$BT/d8" --min-api 26 --lib "$JAR" --output "$OUT/dex" "$OUT/classes.jar" "$OUT/aar/filament-android/classes.jar" "$OUT/aar/gltfio-android/classes.jar"
"$BT/aapt2" link -I "$JAR" --manifest "$OUT/AndroidManifest.xml" -A "$OUT/assets" -0 glb -o "$OUT/unsigned.apk"
cp "$OUT"/dex/*.dex "$OUT/package/"
(cd "$OUT/package" && zip -q -r -0 "$OUT/unsigned.apk" .)
"$BT/zipalign" -f -P 16 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"
keytool -genkeypair -alias valelab -keyalg RSA -keysize 2048 -validity 10000 -keystore "$OUT/lab.keystore" -storepass valelab-test -keypass valelab-test -dname 'CN=Vale Filament Lab'
"$BT/apksigner" sign --ks "$OUT/lab.keystore" --ks-pass pass:valelab-test --key-pass pass:valelab-test --out "$OUT/Vale-Filament-Lab.apk" "$OUT/aligned.apk"
"$BT/apksigner" verify --verbose "$OUT/Vale-Filament-Lab.apk"
"$BT/aapt" dump badging "$OUT/Vale-Filament-Lab.apk" | head -25
unzip -l "$OUT/Vale-Filament-Lab.apk" | grep -E 'assets/vale.glb|assets/lake.filamat|lib/arm64-v8a/|classes.*dex'
sha256sum "$OUT/Vale-Filament-Lab.apk"
