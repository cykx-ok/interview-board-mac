import AppKit
import Foundation

func fail(_ message: String) -> Never {
    fputs("图标生成失败：\(message)\n", stderr)
    exit(1)
}

guard CommandLine.arguments.count == 3 else {
    fail("用法：mkicon <icon.svg> <output.png>")
}

let sourceURL = URL(fileURLWithPath: CommandLine.arguments[1])
let outputURL = URL(fileURLWithPath: CommandLine.arguments[2])
let temporaryURL = FileManager.default.temporaryDirectory
    .appendingPathComponent("caiyu-icon-\(UUID().uuidString).png")
let converter = Process()
converter.executableURL = URL(fileURLWithPath: "/usr/bin/sips")
converter.arguments = ["-s", "format", "png", sourceURL.path, "--out", temporaryURL.path]
do {
    try converter.run()
    converter.waitUntilExit()
} catch {
    fail("无法启动系统 SVG 转换工具：\(error.localizedDescription)")
}
guard converter.terminationStatus == 0 else {
    fail("无法将 SVG 母版转换为 PNG：\(sourceURL.path)")
}
defer { try? FileManager.default.removeItem(at: temporaryURL) }

guard let image = NSImage(contentsOf: temporaryURL),
      let tiff = image.tiffRepresentation,
      let bitmap = NSBitmapImageRep(data: tiff),
      bitmap.pixelsWide == 1024, bitmap.pixelsHigh == 1024,
      let pngData = bitmap.representation(using: .png, properties: [:]) else {
    fail("无法读取并编码 1024×1024 PNG 母版。")
}
do {
    try pngData.write(to: outputURL, options: .atomic)
} catch {
    fail("无法写入 \(outputURL.path)：\(error.localizedDescription)")
}
