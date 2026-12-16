#!/bin/bash
# 构建「菜鱼面试小助手」Mac 应用
set -e
cd "$(dirname "$0")"

APP_NAME="菜鱼面试小助手"
BUNDLE="../${APP_NAME}.app"
BUILD=".build"
rm -rf "$BUILD" "$BUNDLE"
mkdir -p "$BUILD" "$BUNDLE/Contents/MacOS" "$BUNDLE/Contents/Resources"

echo "→ 编译主程序"
for architecture in arm64 x86_64; do
  swiftc -O -target "$architecture-apple-macos13.0" app.swift -o "$BUILD/InterviewHelper-$architecture" \
    -framework Cocoa -framework WebKit
done
lipo -create "$BUILD/InterviewHelper-arm64" "$BUILD/InterviewHelper-x86_64" \
  -output "$BUNDLE/Contents/MacOS/InterviewHelper"

echo "→ 拷贝页面"
cp index.html "$BUNDLE/Contents/Resources/index.html"

echo "→ 生成图标"
mkdir -p "$BUILD/AppIcon.iconset"
swiftc -O icon.swift -o "$BUILD/mkicon" -framework Cocoa
"$BUILD/mkicon" ../design/app-icon.svg "$BUILD/icon_1024.png"
for s in 16 32 64 128 256 512 1024; do
  sips -z $s $s "$BUILD/icon_1024.png" --out "$BUILD/AppIcon.iconset/icon_${s}x${s}.png" >/dev/null
done
cp "$BUILD/AppIcon.iconset/icon_256x256.png"   "$BUILD/AppIcon.iconset/icon_128x128@2x.png"
cp "$BUILD/AppIcon.iconset/icon_512x512.png"   "$BUILD/AppIcon.iconset/icon_256x256@2x.png"
cp "$BUILD/AppIcon.iconset/icon_1024x1024.png" "$BUILD/AppIcon.iconset/icon_512x512@2x.png"
iconutil -c icns "$BUILD/AppIcon.iconset" -o "$BUNDLE/Contents/Resources/AppIcon.icns"

cat > "$BUNDLE/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key><string>$APP_NAME</string>
  <key>CFBundleDisplayName</key><string>$APP_NAME</string>
  <key>CFBundleExecutable</key><string>InterviewHelper</string>
  <key>CFBundleIdentifier</key><string>com.kasa.interviewhelper</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>1.11.0</string>
  <key>CFBundleVersion</key><string>12</string>
  <key>LSMinimumSystemVersion</key><string>13.0</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSPrincipalClass</key><string>NSApplication</string>
  <key>NSRequiresAquaSystemAppearance</key><false/>
</dict>
</plist>
PLIST

echo "→ 签名（本地临时签名）"
codesign --force --deep --sign - "$BUNDLE"
xattr -cr "$BUNDLE" 2>/dev/null || true

echo "✅ 完成：$(cd .. && pwd)/${APP_NAME}.app"
