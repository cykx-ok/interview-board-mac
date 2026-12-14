import Cocoa

// 面试记录小助手 图标：深蓝渐变底 + 白色记录卡 + 三条彩色状态点 + 绿色对勾徽章
let S: CGFloat = 1024
let img = NSImage(size: NSSize(width: S, height: S))
img.lockFocus()

// 背景圆角方块
let rect = NSRect(x: 24, y: 24, width: S - 48, height: S - 48)
let bg = NSBezierPath(roundedRect: rect, xRadius: 226, yRadius: 226)
let grad = NSGradient(colors: [
    NSColor(calibratedRed: 0.29, green: 0.35, blue: 0.83, alpha: 1),
    NSColor(calibratedRed: 0.10, green: 0.12, blue: 0.42, alpha: 1)
])!
grad.draw(in: bg, angle: -74)

// 左上柔和光（用独立渐变，边缘不可见）
let halo = NSGradient(colors: [NSColor(calibratedWhite: 1, alpha: 0.14), NSColor(calibratedWhite: 1, alpha: 0)])!
NSGraphicsContext.saveGraphicsState()
bg.addClip()
halo.draw(fromCenter: NSPoint(x: 190, y: 880), radius: 0,
          toCenter: NSPoint(x: 190, y: 880), radius: 620, options: [])
NSGraphicsContext.restoreGraphicsState()

// 卡片阴影
let shadow = NSShadow()
shadow.shadowColor = NSColor(calibratedWhite: 0, alpha: 0.30)
shadow.shadowBlurRadius = 60
shadow.shadowOffset = NSSize(width: 0, height: -14)
NSGraphicsContext.saveGraphicsState()
shadow.set()

// 白色卡片
let card = NSBezierPath(roundedRect: NSRect(x: 208, y: 276, width: 500, height: 470), xRadius: 56, yRadius: 58)
NSColor(calibratedWhite: 1, alpha: 0.98).setFill()
card.fill()
NSGraphicsContext.restoreGraphicsState()

// 卡片里的三行：彩点 + 灰条
let rows: [(CGFloat, NSColor, CGFloat)] = [
    (640, NSColor(calibratedRed: 0.78, green: 0.16, blue: 0.16, alpha: 1), 296),
    (556, NSColor(calibratedRed: 0.91, green: 0.35, blue: 0.05, alpha: 1), 232),
    (472, NSColor(calibratedRed: 0.18, green: 0.49, blue: 0.20, alpha: 1), 170)
]
for (y, color, w) in rows {
    let dot = NSBezierPath(ovalIn: NSRect(x: 262, y: y - 20, width: 40, height: 40))
    color.setFill(); dot.fill()

    let bar = NSBezierPath(roundedRect: NSRect(x: 324, y: y - 14, width: w, height: 28), xRadius: 15, yRadius: 15)
    NSColor(calibratedRed: 0.84, green: 0.86, blue: 0.90, alpha: 1).setFill()
    bar.fill()
}

// 右下角对勾徽章
let badgeC = NSPoint(x: 742, y: 286)
let badgeR: CGFloat = 146
let ring = NSBezierPath(ovalIn: NSRect(x: badgeC.x - badgeR - 18, y: badgeC.y - badgeR - 18,
                                       width: (badgeR + 18) * 2, height: (badgeR + 18) * 2))
NSColor(calibratedRed: 0.10, green: 0.12, blue: 0.42, alpha: 1).setFill()
ring.fill()

let badge = NSBezierPath(ovalIn: NSRect(x: badgeC.x - badgeR, y: badgeC.y - badgeR, width: badgeR*2, height: badgeR*2))
NSColor(calibratedRed: 0.13, green: 0.66, blue: 0.44, alpha: 1).setFill()
badge.fill()

let check = NSBezierPath()
check.move(to: NSPoint(x: badgeC.x - 66, y: badgeC.y + 4))
check.line(to: NSPoint(x: badgeC.x - 16, y: badgeC.y - 48))
check.line(to: NSPoint(x: badgeC.x + 70, y: badgeC.y + 48))
check.lineWidth = 40
check.lineCapStyle = .round
check.lineJoinStyle = .round
NSColor.white.setStroke()
check.stroke()

img.unlockFocus()

guard let tiff = img.tiffRepresentation,
      let rep = NSBitmapImageRep(data: tiff),
      let png = rep.representation(using: .png, properties: [:]) else { exit(1) }
try! png.write(to: URL(fileURLWithPath: CommandLine.arguments[1]))
