#!/bin/bash
set -euo pipefail

fail() {
  printf 'Android 构建失败：%s\n' "$*" >&2
  exit 1
}

android_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
repo_dir=$(dirname -- "$android_dir")
default_apk="$repo_dir/build/android/CaiyuInterview-debug.apk"

usage() {
  printf '用法：bash 安卓/build_android.sh [输出.apk]\n默认输出：%s\n需要 JDK 17+、Android SDK platforms;android-35 和 build-tools;36.0.0。\n只构建独立包（com.kasa.caiyu.debug），不接触正式签名。CAIYU_PREVIEW=1 禁用调试。\n' "$default_apk"
}

case "${1:-}" in
  -h|--help) usage; exit 0 ;;
  -*) usage >&2; exit 2 ;;
esac
if [[ $# -gt 1 ]]; then
  usage >&2
  exit 2
fi

output=${1:-$default_apk}
[[ "$output" == *.apk ]] || fail '输出文件名必须以 .apk 结尾。'
case "$output" in /*) ;; *) output="$PWD/$output" ;; esac
[[ ! -d "$output" ]] || fail "输出路径是目录：$output"

sdk_dir=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}
tools="$sdk_dir/build-tools/36.0.0"
platform="$sdk_dir/platforms/android-35/android.jar"
[[ -r "$platform" ]] || fail "缺少 ${platform}；请检查 ANDROID_HOME 或安装 platforms;android-35。"
for tool in aapt2 d8 zipalign apksigner; do
  [[ -x "$tools/$tool" ]] || fail "缺少 $tools/${tool}；请安装 build-tools;36.0.0。"
done

if [[ -z "${JAVA_HOME:-}" && -x /usr/libexec/java_home ]]; then
  JAVA_HOME=$(/usr/libexec/java_home -F -v '17+' 2>/dev/null || true)
  if [[ -z "$JAVA_HOME" ]]; then
    for candidate in /Applications/Android\ Studio.app/Contents/jbr/Contents/Home \
      /opt/homebrew/opt/openjdk/libexec/openjdk.jdk/Contents/Home \
      /usr/local/opt/openjdk/libexec/openjdk.jdk/Contents/Home; do
      if [[ -x "$candidate/bin/javac" ]]; then
        JAVA_HOME=$candidate
        break
      fi
    done
  fi
fi
if [[ -n "${JAVA_HOME:-}" ]]; then
  [[ -x "$JAVA_HOME/bin/java" && -x "$JAVA_HOME/bin/javac" && -x "$JAVA_HOME/bin/jar" && -x "$JAVA_HOME/bin/keytool" ]] \
    || fail "JAVA_HOME 不是完整的 JDK：$JAVA_HOME"
  export JAVA_HOME
  export PATH="$JAVA_HOME/bin:$PATH"
fi
javac_version=$(javac -version 2>/dev/null) || fail '未找到 javac；请将 JAVA_HOME 指向 JDK 17 或更高版本。'
if [[ ! "$javac_version" =~ ^javac[[:space:]]+([0-9]+) ]] || (( BASH_REMATCH[1] < 17 )); then
  fail "需要 JDK 17 或更高版本，当前为 $javac_version。"
fi
for tool in java jar keytool zip; do
  command -v "$tool" >/dev/null || fail "未找到 ${tool}。"
done

source_html="$repo_dir/源码/index.html"
[[ -s "$source_html" ]] || fail "找不到网页源码或源码为空：$source_html"
output_dir=$(dirname -- "$output")
mkdir -p -- "$output_dir"
work=$(mktemp -d "$output_dir/.caiyu-build.XXXXXXXX")
key_work=
cleanup() {
  rm -rf -- "$work"
  if [[ -n "$key_work" ]]; then rm -rf -- "$key_work"; fi
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

if [[ ${CAIYU_PREVIEW:-0} == 1 ]]; then
  manifest_mode=()
  dex_mode=--release
else
  manifest_mode=(--debug-mode)
  dex_mode=--debug
fi
printf '构建 Android 独立包：%s，API 35，Build Tools 36.0.0\n' "$javac_version"
mkdir "$work/assets" "$work/classes" "$work/dex" "$work/gen"
cp -- "$source_html" "$work/assets/index.html"

"$tools/aapt2" compile --dir "$android_dir/res" -o "$work/res.zip"
"$tools/aapt2" link -o "$work/base.apk" -I "$platform" --manifest "$android_dir/AndroidManifest.xml" \
  -A "$work/assets" --java "$work/gen" ${manifest_mode[@]+"${manifest_mode[@]}"} --rename-manifest-package com.kasa.caiyu.debug "$work/res.zip"
min_sdk=$("$tools/aapt2" dump badging "$work/base.apk" | sed -n -e "s/^minSdkVersion:'\([0-9][0-9]*\)'$/\1/p" -e "s/^sdkVersion:'\([0-9][0-9]*\)'$/\1/p")
[[ "$min_sdk" =~ ^[0-9]+$ ]] || fail '未能从 APK 确定 minSdkVersion。'

javac -g --release 17 -encoding UTF-8 -classpath "$platform" -sourcepath "$work/gen" \
  -d "$work/classes" "$android_dir/java/com/kasa/caiyu/"*.java
jar --create --file "$work/classes.jar" -C "$work/classes" .
"$tools/d8" "$dex_mode" --lib "$platform" --min-api "$min_sdk" --output "$work/dex" "$work/classes.jar"

(cd -- "$work/dex" && export TZ=UTC && touch -t 198001010000 classes*.dex && zip -X -q ../base.apk classes*.dex)
"$tools/zipalign" 4 "$work/base.apk" "$work/aligned.apk"

debug_dir="$HOME/.android/caiyu-interview"
debug_key="$debug_dir/debug.p12"
debug_alias=caiyu-interview-debug
if [[ ! -e "$debug_key" && ! -L "$debug_key" ]]; then
  (umask 077; mkdir -p -- "$debug_dir")
  key_work=$(mktemp -d "$debug_dir/.key.XXXXXXXX")
  (umask 077; keytool -genkeypair -keystore "$key_work/debug.p12" -storetype PKCS12 \
    -alias "$debug_alias" -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass android -keypass android -dname 'CN=Caiyu Interview Debug,O=Android,C=US')
  if ! ln "$key_work/debug.p12" "$debug_key" 2>/dev/null && [[ ! -f "$debug_key" ]]; then
    fail "无法保存本地调试密钥：$debug_key"
  fi
fi
[[ -f "$debug_key" && ! -L "$debug_key" ]] || fail "调试密钥路径不是普通文件：$debug_key"

"$tools/apksigner" sign --ks "$debug_key" --ks-type PKCS12 --ks-key-alias "$debug_alias" \
  --ks-pass pass:android --key-pass pass:android --v4-signing-enabled false \
  --out "$work/signed.apk" "$work/aligned.apk"
"$tools/apksigner" verify --verbose "$work/signed.apk"
"$tools/zipalign" -c 4 "$work/signed.apk"
mv -f -- "$work/signed.apk" "$output"
printf '调试 APK：%s\n' "$output"
