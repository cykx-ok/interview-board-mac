#!/bin/bash
# 打 dmg 安装包：./make-dmg.sh 1.2
set -e
VER="${1:-1.3.1}"
NAME="菜鱼面试小助手"
APP="$(cd "$(dirname "$0")/.." && pwd)/$NAME.app"
OUT="$(cd "$(dirname "$0")/.." && pwd)/CaiyuInterview-$VER.dmg"
BG="/tmp/bg11.png"          # 640x360 @72dpi 背景图
STAGE="/tmp/dmgstage_$VER"
MNT="/Volumes/$NAME"
RW="/tmp/rw_$VER.dmg"

rm -rf "$STAGE" "$RW" "$OUT"
mkdir -p "$STAGE"
cp -R "$APP" "$STAGE/"
ln -s /Applications "$STAGE/Applications"
mkdir -p "$STAGE/.background"
cp "$BG" "$STAGE/.background/bg.png"

hdiutil create -quiet -srcfolder "$STAGE" -volname "$NAME" -fs HFS+ -format UDRW -ov "$RW"
hdiutil attach -quiet "$RW"
mkdir -p "$MNT/.background"
cp "$BG" "$MNT/.background/bg.png"
SetFile -a V "$MNT/.background"

osascript <<EOF
tell application "Finder"
  set d to disk "$NAME"
  open d
  set w to container window of d
  set current view of w to icon view
  set toolbar visible of w to false
  set statusbar visible of w to false
  set pathbar visible of w to false
  set bounds of w to {200, 200, 840, 588}
  set opts to icon view options of w
  set arrangement of opts to not arranged
  set icon size of opts to 96
  set background picture of opts to file ".background:bg.png" of d
  set position of item "$NAME.app" of d to {170, 205}
  set position of item "Applications" of d to {470, 205}
  update d
  delay 1
  close w
  delay 0.5
  open d
  delay 1.2
  set w2 to container window of d
  set bounds of w2 to {200, 200, 840, 588}
  update d
  delay 0.8
end tell
EOF

sync
hdiutil detach -quiet "$MNT" || hdiutil detach -force "$MNT" || true
hdiutil convert -quiet "$RW" -format UDZO -imagekey zlib-level=9 -o "$OUT"
rm -rf "$STAGE" "$RW"
echo "✅ $OUT"
