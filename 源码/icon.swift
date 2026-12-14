import Cocoa

func color(_ hex: Int) -> NSColor {
    NSColor(srgbRed: CGFloat(hex >> 16) / 255, green: CGFloat((hex >> 8) & 255) / 255,
            blue: CGFloat(hex & 255) / 255, alpha: 1)
}

func disc(_ center: CGPoint, _ radius: CGFloat, _ tint: NSColor) {
    tint.setFill()
    NSBezierPath(ovalIn: CGRect(x: center.x - radius, y: center.y - radius,
                                width: radius * 2, height: radius * 2)).fill()
}

let image = NSImage(size: NSSize(width: 1024, height: 1024))
image.lockFocusFlipped(true)
let tile = NSBezierPath(roundedRect: CGRect(x: 72, y: 72, width: 880, height: 880), xRadius: 198, yRadius: 198)
NSGradient(colors: [color(0x111a32), color(0x393973)])!.draw(in: tile, angle: 30)
tile.addClip()
disc(CGPoint(x: 585, y: 503), 292, color(0x494982))
color(0x8994dc).withAlphaComponent(0.43).setStroke()
let orbit = NSBezierPath(ovalIn: CGRect(x: 259, y: 177, width: 652, height: 652))
orbit.lineWidth = 4
orbit.stroke()
color(0x80edda).withAlphaComponent(0.32).setStroke()
for offset in stride(from: CGFloat(0), through: 128, by: 32) {
    let wave = NSBezierPath()
    wave.move(to: CGPoint(x: 0, y: 670 + offset))
    wave.curve(to: CGPoint(x: 1024, y: 590 + offset), controlPoint1: CGPoint(x: 380, y: 270 + offset),
               controlPoint2: CGPoint(x: 640, y: 930 + offset))
    wave.lineWidth = 6
    wave.stroke()
}

let context = NSGraphicsContext.current!.cgContext
context.translateBy(x: -134, y: 208)
context.scaleBy(x: 6.4, y: 6.4)
let fins = CGMutablePath()
fins.move(to: CGPoint(x: 81, y: 61))
fins.addQuadCurve(to: CGPoint(x: 43, y: 48), control: CGPoint(x: 61, y: 48))
fins.addQuadCurve(to: CGPoint(x: 53, y: 88), control: CGPoint(x: 59, y: 59))
fins.addQuadCurve(to: CGPoint(x: 81, y: 61), control: CGPoint(x: 71, y: 78))
fins.move(to: CGPoint(x: 92, y: 44))
fins.addQuadCurve(to: CGPoint(x: 111, y: 23), control: CGPoint(x: 87, y: 29))
fins.addLine(to: CGPoint(x: 126, y: 34))
context.addPath(fins)
context.setFillColor(color(0x62bdd9).cgColor)
context.fillPath()

let body = CGMutablePath()
body.move(to: CGPoint(x: 77, y: 61))
body.addQuadCurve(to: CGPoint(x: 159, y: 40), control: CGPoint(x: 102, y: 10))
body.addQuadCurve(to: CGPoint(x: 77, y: 61), control: CGPoint(x: 125, y: 96))
context.saveGState()
context.addPath(body)
context.clip()
NSGradient(colors: [color(0x62bdd9), color(0x9ef6d7)])!.draw(in: body.boundingBox, angle: 5)
context.move(to: CGPoint(x: 77, y: 61))
context.addQuadCurve(to: CGPoint(x: 159, y: 40), control: CGPoint(x: 126, y: 71))
context.addLine(to: CGPoint(x: 159, y: 90))
context.addLine(to: CGPoint(x: 77, y: 90))
context.setFillColor(color(0xc0fae9).cgColor)
context.fillPath()
context.move(to: CGPoint(x: 120, y: 29))
context.addQuadCurve(to: CGPoint(x: 131, y: 71), control: CGPoint(x: 112, y: 54))
context.setStrokeColor(color(0x24375c).cgColor)
context.setLineWidth(3)
context.strokePath()
context.restoreGState()
disc(CGPoint(x: 140, y: 42), 4.6, color(0x151d38))
disc(CGPoint(x: 141, y: 40.5), 1.5, .white)
let peach = color(0xffbf8e)
disc(CGPoint(x: 153, y: 23), 3.5, peach)
disc(CGPoint(x: 158, y: 14), 2, peach)
context.move(to: CGPoint(x: 65, y: 0))
for point in [CGPoint(x: 76, y: 11), CGPoint(x: 65, y: 22), CGPoint(x: 54, y: 11), CGPoint(x: 65, y: 0)] {
    context.addQuadCurve(to: point, control: CGPoint(x: 65, y: 11))
}
context.setFillColor(peach.cgColor)
context.fillPath()
image.unlockFocus()

guard let tiff = image.tiffRepresentation,
      let bitmap = NSBitmapImageRep(data: tiff),
      let png = bitmap.representation(using: .png, properties: [:]) else { exit(1) }
try png.write(to: URL(fileURLWithPath: CommandLine.arguments[1]))
