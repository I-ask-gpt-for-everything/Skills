#!/usr/bin/env bash
# Builds ErgaKipou.apk without Gradle: aapt2 -> javac -> d8 -> zipalign -> apksigner.
# Needs: JDK 17+, Android build-tools 35 and platform android-35.
#   ANDROID_BT   folder of build-tools (has aapt2, d8, zipalign, apksigner)
#   ANDROID_JAR  path to platforms/android-35/android.jar
#   KEYSTORE     signing keystore (made once if missing; keep it, or updates won't install over the old app)
set -euo pipefail
cd "$(dirname "$0")"

BT="${ANDROID_BT:?set ANDROID_BT to the build-tools folder}"
JAR="${ANDROID_JAR:?set ANDROID_JAR to android.jar}"
KS="${KEYSTORE:-$HOME/.erga-app/release.jks}"
KS_PASS="${KS_PASS:-erga-app}"
OUT=build
rm -rf "$OUT" && mkdir -p "$OUT"/{res,gen,classes,dex}

if [ ! -f "$KS" ]; then
  mkdir -p "$(dirname "$KS")"
  keytool -genkeypair -keystore "$KS" -storepass "$KS_PASS" -keypass "$KS_PASS" \
    -alias erga -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Erga Kipou" >/dev/null
fi

"$BT/aapt2" compile --dir res -o "$OUT/res/res.zip"
"$BT/aapt2" link -o "$OUT/base.apk" -I "$JAR" --manifest AndroidManifest.xml \
  -A assets --java "$OUT/gen" "$OUT/res/res.zip"

javac -nowarn --release 11 -classpath "$JAR" -d "$OUT/classes" \
  $(find src "$OUT/gen" -name '*.java')
"$BT/d8" --release --min-api 26 --lib "$JAR" --output "$OUT/dex" $(find "$OUT/classes" -name '*.class')

cp "$OUT/base.apk" "$OUT/unsigned.apk"
(cd "$OUT/dex" && zip -q -j ../unsigned.apk classes.dex)
"$BT/zipalign" -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"
"$BT/apksigner" sign --ks "$KS" --ks-pass "pass:$KS_PASS" --out ErgaKipou.apk "$OUT/aligned.apk"
"$BT/apksigner" verify ErgaKipou.apk
echo "OK: $(pwd)/ErgaKipou.apk"
