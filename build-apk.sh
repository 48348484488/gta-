#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
BT=${ANDROID_BUILD_TOOLS:-"$PWD/toolchain/android-15"}
JAR=${ANDROID_JAR:-"$PWD/toolchain/android-35/android.jar"}
KEYTOOL=${KEYTOOL:-keytool}
mkdir -p build/{classes,dex} dist
"$BT/aapt2" compile --dir res -o build/resources.zip
"$BT/aapt2" link -I "$JAR" --manifest AndroidManifest.xml -A assets -o build/unsigned.apk build/resources.zip
mapfile -t sources < <(find src -type f -name '*.java' | sort)
java -m jdk.compiler/com.sun.tools.javac.Main -encoding UTF-8 -source 8 -target 8 -Xlint:-options -classpath "$JAR" -d build/classes "${sources[@]}"
(cd build/classes && zip -q -r ../classes.jar dev)
"$BT/d8" --min-api 23 --lib "$JAR" --output build/dex build/classes.jar
(cd build/dex && zip -q -X ../unsigned.apk classes.dex)
"$BT/zipalign" -f 4 build/unsigned.apk build/aligned.apk
if [ ! -f build/vale-bruma.keystore ]; then
 "$KEYTOOL" -genkeypair -alias valebruma -keyalg RSA -keysize 2048 -validity 10000 -keystore build/vale-bruma.keystore -storepass valebruma-test-01 -keypass valebruma-test-01 -dname 'CN=Vale Bruma Prototype'
fi
"$BT/apksigner" sign --ks build/vale-bruma.keystore --ks-pass pass:valebruma-test-01 --key-pass pass:valebruma-test-01 --out dist/Vale-da-Bruma-v0.17.apk build/aligned.apk
"$BT/apksigner" verify --verbose dist/Vale-da-Bruma-v0.17.apk
"$BT/zipalign" -c 4 dist/Vale-da-Bruma-v0.17.apk
"$BT/aapt" dump badging dist/Vale-da-Bruma-v0.17.apk | sed -n '1,25p'
sha256sum dist/Vale-da-Bruma-v0.17.apk
