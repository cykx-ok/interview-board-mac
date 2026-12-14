#!/bin/bash
# 菜鱼面试小助手 · Android 打包（不依赖 gradle）
set -e
export JAVA_HOME="${JAVA_HOME:-/tmp/jdk/jdk-21.0.13.1+2/Contents/Home}"
export PATH="$JAVA_HOME/bin:$PATH"
BT="$HOME/Library/Android/sdk/build-tools/36.0.0"
PLAT="$HOME/Library/Android/sdk/platforms/android-36/android.jar"
SRC_DIR="${1:-/tmp/iblatest2/源码}"
OUT="${2:-/tmp/android/CaiyuInterview-1.4.0.apk}"

cd "$(dirname "$0")"
rm -rf work && mkdir -p work/classes work/dex
cp "$SRC_DIR/index.html" assets/index.html

"$BT/aapt2" compile --dir res -o work/res.zip
"$BT/aapt2" link -o work/base.apk -I "$PLAT" --manifest AndroidManifest.xml \
  -A assets --min-sdk-version 24 --target-sdk-version 34 \
  --version-code 17 --version-name 1.5.0 work/res.zip

javac -nowarn -source 17 -target 17 -encoding UTF-8 -classpath "$PLAT" \
  -d work/classes java/com/kasa/caiyu/MainActivity.java

"$BT/d8" --lib "$PLAT" --min-api 24 --output work/dex $(find work/classes -name '*.class')

cp work/base.apk work/work.apk
(cd work/dex && zip -q ../work.apk classes.dex)
"$BT/zipalign" -f -p 4 work/work.apk work/aligned.apk

if [ ! -f caiyu.jks ]; then
  keytool -genkeypair -keystore caiyu.jks -alias caiyu -keyalg RSA -keysize 2048 \
    -validity 10950 -storepass caiyu2026 -keypass caiyu2026 \
    -dname "CN=Caiyu Interview, OU=Caiyu, O=Caiyu, L=Beijing, C=CN"
fi

"$BT/apksigner" sign --ks caiyu.jks --ks-pass pass:caiyu2026 --key-pass pass:caiyu2026 \
  --out "$OUT" work/aligned.apk
"$BT/apksigner" verify "$OUT"
echo "✅ $OUT"