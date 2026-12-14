import Cocoa
import WebKit
import UniformTypeIdentifiers

let appName = Bundle.main.object(forInfoDictionaryKey: "CFBundleDisplayName") as? String ?? "菜鱼面试小助手"

// MARK: - 路径
let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
let appSupport: URL = {
    let dir = base.appendingPathComponent("面试记录小助手", isDirectory: true)
    try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
    return dir
}()
let dataFile = appSupport.appendingPathComponent("data.json")

// 从旧版本（面试看板）平滑迁移数据
if !FileManager.default.fileExists(atPath: dataFile.path) {
    let legacy = base.appendingPathComponent("面试看板/data.json")
    if FileManager.default.fileExists(atPath: legacy.path) {
        try? FileManager.default.copyItem(at: legacy, to: dataFile)
    }
}

// MARK: - AppDelegate
class AppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandlerWithReply, WKUIDelegate, WKNavigationDelegate {
    var window: NSWindow!
    var webView: WKWebView!

    func seed(_ uc: WKUserContentController) {
        uc.removeAllUserScripts()
        if let data = try? Data(contentsOf: dataFile),
           let text = String(data: data, encoding: .utf8),
           let quoted = try? JSONSerialization.data(withJSONObject: [text], options: []),
           var literal = String(data: quoted, encoding: .utf8) {
            literal.removeFirst(); literal.removeLast()   // 去掉数组方括号，得到 JS 字符串字面量
            let js = "window.__SEED_TEXT__ = \(literal);"
            uc.addUserScript(WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        buildMenu()
        let cfg = WKWebViewConfiguration()
        let controller = cfg.userContentController
        controller.addScriptMessageHandler(self, contentWorld: .page, name: "store")
        controller.addScriptMessageHandler(self, contentWorld: .page, name: "export")
        controller.addScriptMessageHandler(self, contentWorld: .page, name: "appearance")
        seed(controller)

        webView = WKWebView(frame: .zero, configuration: cfg)
        webView.uiDelegate = self
        webView.navigationDelegate = self
        webView.setValue(false, forKey: "drawsBackground")

        window = NSWindow(
            contentRect: NSRect(x: 0, y: 0, width: 1240, height: 800),
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered, defer: false)
        window.title = appName
        window.minSize = NSSize(width: 1000, height: 620)
        window.appearance = NSAppearance(named: .darkAqua)
        window.backgroundColor = NSColor(name: nil) { appearance in
            appearance.bestMatch(from: [.darkAqua, .aqua]) == .darkAqua
                ? NSColor(srgbRed: 18/255, green: 26/255, blue: 50/255, alpha: 1)
                : NSColor(srgbRed: 247/255, green: 249/255, blue: 252/255, alpha: 1)
        }
        window.titlebarAppearsTransparent = true
        window.contentView = webView
        window.center()
        window.setFrameAutosaveName("InterviewHelperMain")
        window.makeKeyAndOrderFront(nil)

        if let html = Bundle.main.url(forResource: "index", withExtension: "html") {
            webView.loadFileURL(html, allowingReadAccessTo: html.deletingLastPathComponent())
        }

        NSApp.activate(ignoringOtherApps: true)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        webView.evaluateJavaScript("document.activeElement.blur()") { _, _ in
            sender.reply(toApplicationShouldTerminate: true)
        }
        return .terminateLater
    }

    // MARK: - 保存
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        do {
            if message.name == "appearance", let theme = message.body as? String {
                window.appearance = theme == "auto" ? nil : NSAppearance(named: theme == "dark" ? .darkAqua : .aqua)
                replyHandler(true, nil)
            } else if message.name == "store", let text = message.body as? String {
                try Data(text.utf8).write(to: dataFile, options: .atomic)
                replyHandler(true, nil)
            } else if message.name == "export", let dict = message.body as? [String: String],
                      let name = dict["name"], let content = dict["content"] {
                replyHandler(try saveToDownloads(name: name, content: content), nil)
            } else {
                replyHandler(nil, "无法识别数据")
            }
        } catch {
            replyHandler(nil, error.localizedDescription)
        }
    }

    func saveToDownloads(name: String, content: String) throws -> String {
        let dl = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask)[0]
        var target = dl.appendingPathComponent(name)
        let base = (name as NSString).deletingPathExtension
        let ext = (name as NSString).pathExtension
        var i = 1
        while FileManager.default.fileExists(atPath: target.path) {
            target = dl.appendingPathComponent(ext.isEmpty ? "\(base) (\(i))" : "\(base) (\(i)).\(ext)")
            i += 1
        }
        try content.write(to: target, atomically: true, encoding: .utf8)
        return target.lastPathComponent
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert = NSAlert()
        alert.messageText = "确认替换数据？"
        alert.informativeText = message
        alert.addButton(withTitle: "取消")
        alert.addButton(withTitle: "确认替换").hasDestructiveAction = true
        alert.beginSheetModal(for: window) { completionHandler($0 == .alertSecondButtonReturn) }
    }

    // MARK: - 文件选择（导入 CSV）
    func webView(_ webView: WKWebView,
                 runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo,
                 completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = false
        panel.canChooseDirectories = false
        panel.allowedContentTypes = [.commaSeparatedText, .plainText]
        panel.begin { resp in
            completionHandler(resp == .OK ? panel.urls : nil)
        }
    }

    // MARK: - 菜单（编辑菜单保证输入框可复制粘贴撤销）
    func buildMenu() {
        let main = NSMenu()

        let appItem = NSMenuItem()
        main.addItem(appItem)
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: "关于 \(appName)", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "隐藏 \(appName)", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "退出 \(appName)", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        appItem.submenu = appMenu

        let editItem = NSMenuItem()
        main.addItem(editItem)
        let edit = NSMenu(title: "编辑")
        edit.addItem(withTitle: "撤销", action: Selector(("undo:")), keyEquivalent: "z")
        edit.addItem(withTitle: "重做", action: Selector(("redo:")), keyEquivalent: "Z")
        edit.addItem(.separator())
        edit.addItem(withTitle: "剪切", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        edit.addItem(withTitle: "复制", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        edit.addItem(withTitle: "粘贴", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        edit.addItem(withTitle: "全选", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        editItem.submenu = edit

        let viewItem = NSMenuItem()
        main.addItem(viewItem)
        let view = NSMenu(title: "显示")
        view.addItem(withTitle: "重新载入", action: #selector(reload(_:)), keyEquivalent: "r")
        view.addItem(.separator())
        view.addItem(withTitle: "实际大小", action: #selector(zoomReset(_:)), keyEquivalent: "0")
        view.addItem(withTitle: "放大", action: #selector(zoomIn(_:)), keyEquivalent: "+")
        view.addItem(withTitle: "缩小", action: #selector(zoomOut(_:)), keyEquivalent: "-")
        viewItem.submenu = view

        let winItem = NSMenuItem()
        main.addItem(winItem)
        let win = NSMenu(title: "窗口")
        win.addItem(withTitle: "最小化", action: #selector(NSWindow.miniaturize(_:)), keyEquivalent: "m")
        win.addItem(withTitle: "缩放", action: #selector(NSWindow.zoom(_:)), keyEquivalent: "")
        winItem.submenu = win

        NSApp.mainMenu = main
    }

    @objc func reload(_ s: Any?) {
        webView.evaluateJavaScript("document.activeElement.blur()") { _, _ in
            self.seed(self.webView.configuration.userContentController)
            self.webView.reload()
        }
    }
    @objc func zoomReset(_ s: Any?) { webView.pageZoom = 1.0 }
    @objc func zoomIn(_ s: Any?) { webView.pageZoom = min(webView.pageZoom + 0.1, 1.6) }
    @objc func zoomOut(_ s: Any?) { webView.pageZoom = max(webView.pageZoom - 0.1, 0.7) }
}

// MARK: - main
let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
