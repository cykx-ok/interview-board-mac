#!/bin/bash
set -euo pipefail

root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
name='菜鱼面试小助手'
app="$root/$name.app"
version=$(/usr/libexec/PlistBuddy -c 'Print CFBundleShortVersionString' "$app/Contents/Info.plist")
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ && "${1:-$version}" == "$version" ]] || {
  printf 'DMG 版本必须与已构建 App 的版本一致（%s）。\n' "$version" >&2
  exit 1
}
codesign --verify --deep --strict "$app"
stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT
ditto "$app" "$stage/$name.app"
ln -s /Applications "$stage/Applications"
out="$root/build/release/CaiyuInterview-$version.dmg"
mkdir -p "$(dirname -- "$out")"
hdiutil create -quiet -ov -srcfolder "$stage" -volname "$name" -fs HFS+ -format UDZO "$out"
hdiutil verify "$out"
printf '已生成 %s\n' "$out"
