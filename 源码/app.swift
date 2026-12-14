import Cocoa
import WebKit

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
class AppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKUIDelegate, WKNavigationDelegate {
    var window: NSWindow!
    var webView: WKWebView!

    func applicationDidFinishLaunching(_ notification: Notification) {
        buildMenu()

        let cfg = WKWebViewConfiguration()
        cfg.websiteDataStore = .default()          // 保留 localStorage
        cfg.defaultWebpagePreferences.allowsContentJavaScript = true
        let uc = WKUserContentController()
        uc.add(self, name: "store")
        uc.add(self, name: "export")

        if let data = try? Data(contentsOf: dataFile),
           let text = String(data: data, encoding: .utf8),
           let quoted = try? JSONSerialization.data(withJSONObject: [text], options: []),
           var literal = String(data: quoted, encoding: .utf8) {
            literal.removeFirst(); literal.removeLast()   // 去掉数组方括号，得到 JS 字符串字面量
            let js = "window.__SEED_TEXT__ = \(literal);"
            uc.addUserScript(WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        cfg.userContentController = uc

        webView = WKWebView(frame: .zero, configuration: cfg)
        webView.uiDelegate = self
        webView.navigationDelegate = self
        webView.setValue(false, forKey: "drawsBackground")

        window = NSWindow(
            contentRect: NSRect(x: 0, y: 0, width: 1240, height: 920),
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered, defer: false)
        window.title = "面试记录小助手"
        window.minSize = NSSize(width: 1000, height: 620)
        window.appearance = nil   // 跟随系统，深色模式下标题栏也会变深
        window.backgroundColor = NSColor.windowBackgroundColor
        window.titlebarAppearsTransparent = false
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

    func applicationWillTerminate(_ notification: Notification) {
        // 最后再落一次盘（页面内的 store 消息已经实时写入）
    }

    // MARK: - 保存
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        switch message.name {
        case "store":
            guard let text = message.body as? String, let data = text.data(using: .utf8) else { return }
            try? data.write(to: dataFile, options: .atomic)
        case "export":
            guard let dict = message.body as? [String: Any],
                  let name = dict["name"] as? String,
                  let content = dict["content"] as? String else { return }
            saveToDownloads(name: name, content: content)
        default: break
        }
    }

    func saveToDownloads(name: String, content: String) {
        let dl = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask)[0]
        var target = dl.appendingPathComponent(name)
        let base = (name as NSString).deletingPathExtension
        let ext = (name as NSString).pathExtension
        var i = 1
        while FileManager.default.fileExists(atPath: target.path) {
            target = dl.appendingPathComponent(ext.isEmpty ? "\(base) (\(i))" : "\(base) (\(i)).\(ext)")
            i += 1
        }
        try? content.write(to: target, atomically: true, encoding: .utf8)
    }

    // MARK: - 文件选择（导入 CSV）
    func webView(_ webView: WKWebView,
                 runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo,
                 completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = false
        panel.canChooseDirectories = false
        panel.allowedFileTypes = ["csv", "txt"]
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
        appMenu.addItem(withTitle: "关于 面试记录小助手", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "隐藏 面试记录小助手", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "退出 面试记录小助手", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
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

    @objc func reload(_ s: Any?) { webView.reload() }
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
