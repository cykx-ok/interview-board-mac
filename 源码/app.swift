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
class AppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandlerWithReply, WKScriptMessageHandler, WKUIDelegate, WKNavigationDelegate {
    var window: NSWindow!
    var webView: WKWebView!
    var statusItem: NSStatusItem!
    var nextTimer: Timer?
    var nextInfo: [String: Any] = [:]
    let nextFile = appSupport.appendingPathComponent("next.json")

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
        let shim = """
        window.caiyu = {
          copyText: function(t){ try{ window.webkit.messageHandlers.copy.postMessage(String(t == null ? '' : t)); }catch(e){} },
          openUrl: function(u){ try{ window.webkit.messageHandlers.open.postMessage(String(u == null ? '' : u)); }catch(e){} },
          setNext: function(){ return true; }
        };
        """
        uc.addUserScript(WKUserScript(source: shim, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }

    // MARK: - 菜单栏「下一场」
    func prepareNextState() {
        // 默认不创建菜单栏图标；开启「下一场常驻倒计时」后由网页通知原生外壳再创建
        if let data = try? Data(contentsOf: nextFile),
           let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any] {
            nextInfo = obj
            if let w = whenSeconds(), w < Date().timeIntervalSince1970 - 5400 {
                nextInfo = [:]
                try? FileManager.default.removeItem(at: nextFile)
            }
        }
    }

    func ensureStatusItem() {
        if statusItem == nil {
            let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
            if let button = item.button {
                if #available(macOS 11.0, *), let img = NSImage(systemSymbolName: "clock.badge.checkmark", accessibilityDescription: "下一场") {
                    img.isTemplate = true
                    button.image = img
                    button.imagePosition = .imageLeading
                }
                button.title = ""
                button.toolTip = "菜鱼面试小助手"
            }
            statusItem = item
            let timer = Timer(timeInterval: 1.0, repeats: true) { [weak self] _ in self?.refreshStatusTitle() }
            RunLoop.main.add(timer, forMode: .common)
            nextTimer = timer
        }
        refreshStatusTitle()
        rebuildStatusMenu()
    }

    func removeStatusItem() {
        nextTimer?.invalidate()
        nextTimer = nil
        if let item = statusItem {
            NSStatusBar.system.removeStatusItem(item)
            statusItem = nil
        }
    }

    func handleNext(_ body: Any) {
        var dict: [String: Any]?
        if let d = body as? [String: Any] { dict = d }
        else if let s = body as? String, let data = s.data(using: .utf8) {
            dict = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any]
        }
        guard let payload = dict else { return }
        let isEnabled = (payload["enabled"] as? Bool) ?? (((payload["when"] as? NSNumber)?.doubleValue ?? 0) > 0)
        if !isEnabled {
            nextInfo = [:]
            try? FileManager.default.removeItem(at: nextFile)
            removeStatusItem()
            return
        }
        nextInfo = payload
        if let when = (payload["when"] as? NSNumber)?.doubleValue, when > 0 {
            if let data = try? JSONSerialization.data(withJSONObject: payload) { try? data.write(to: nextFile, options: .atomic) }
        } else {
            try? FileManager.default.removeItem(at: nextFile)
        }
        ensureStatusItem()
        refreshStatusTitle()
        rebuildStatusMenu()
    }

    func whenSeconds() -> Double? {
        guard let when = (nextInfo["when"] as? NSNumber)?.doubleValue, when > 0 else { return nil }
        return when / 1000.0
    }

    func refreshStatusTitle() {
        guard let button = statusItem?.button else { return }
        guard let when = whenSeconds() else {
            button.title = ""
            button.toolTip = "菜鱼面试小助手 · 暂无下一场"
            return
        }
        let now = Date().timeIntervalSince1970
        let diff = when - now
        let head = (nextInfo["co"] as? String) ?? "下一场"
        if diff <= 0 {
            button.title = diff > -5400 ? " 即将开始" : ""
            button.toolTip = "下一场已开始：\(head)"
            return
        }
        if diff < 3600 {
            let m = Int(diff) / 60, sec = Int(diff) % 60
            button.title = String(format: " %02d:%02d", m, sec)
        } else if diff < 86400 {
            let h = Int(diff) / 3600, m = (Int(diff) % 3600) / 60
            button.title = String(format: " %d:%02d", h, m)
        } else {
            let d = Int(diff) / 86400
            button.title = " \(d) 天后"
        }
        let title = (nextInfo["title"] as? String) ?? "下一场"
        let text = (nextInfo["text"] as? String) ?? ""
        button.toolTip = "\(title)\n\(text)"
    }

    func rebuildStatusMenu() {
        guard let item = statusItem else { return }
        let menu = NSMenu()
        if whenSeconds() != nil {
            let title = (nextInfo["title"] as? String) ?? "下一场"
            let text = (nextInfo["text"] as? String) ?? ""
            let header = NSMenuItem(title: title + (text.isEmpty ? "" : " · " + text), action: nil, keyEquivalent: "")
            header.isEnabled = false
            menu.addItem(header)
            if let url = nextInfo["url"] as? String, let u = URL(string: url), ["http", "https"].contains(u.scheme?.lowercased() ?? "") {
                let join = NSMenuItem(title: "一键入会", action: #selector(openNextUrl), keyEquivalent: "")
                join.target = self
                menu.addItem(join)
            }
            if let code = nextInfo["code"] as? String, !code.isEmpty {
                let copy = NSMenuItem(title: "复制会议号 \(code)", action: #selector(copyNextCode), keyEquivalent: "")
                copy.target = self
                menu.addItem(copy)
            }
            menu.addItem(.separator())
        } else {
            let none = NSMenuItem(title: "暂无下一场面试", action: nil, keyEquivalent: "")
            none.isEnabled = false
            menu.addItem(none)
            menu.addItem(.separator())
        }
        let show = NSMenuItem(title: "打开主窗口", action: #selector(showMainWindow), keyEquivalent: "")
        show.target = self
        menu.addItem(show)
        menu.addItem(.separator())
        let quit = NSMenuItem(title: "退出 \(appName)", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        menu.addItem(quit)
        item.menu = menu
    }

    @objc func openNextUrl() {
        if let url = nextInfo["url"] as? String, let u = URL(string: url), ["http", "https"].contains(u.scheme?.lowercased() ?? "") {
            NSWorkspace.shared.open(u)
        }
    }
    @objc func copyNextCode() {
        if let code = nextInfo["code"] as? String, !code.isEmpty {
            NSPasteboard.general.clearContents()
            NSPasteboard.general.setString(code, forType: .string)
        }
    }
    @objc func showMainWindow() {
        NSApp.activate(ignoringOtherApps: true)
        window.makeKeyAndOrderFront(nil)
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        buildMenu()
        prepareNextState()
        let cfg = WKWebViewConfiguration()
        let controller = cfg.userContentController
        controller.addScriptMessageHandler(self, contentWorld: .page, name: "store")
        controller.addScriptMessageHandler(self, contentWorld: .page, name: "export")
        controller.addScriptMessageHandler(self, contentWorld: .page, name: "appearance")
        controller.addScriptMessageHandler(self, contentWorld: .page, name: "next")
        controller.addScriptMessageHandler(self, contentWorld: .page, name: "copy")
        controller.addScriptMessageHandler(self, contentWorld: .page, name: "open")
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
        window.isReleasedWhenClosed = false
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

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { statusItem == nil }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        if !flag { window.makeKeyAndOrderFront(nil) }
        NSApp.activate(ignoringOtherApps: true)
        return true
    }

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
            } else if message.name == "export", let dict = message.body as? [String: Any],
                      let name = dict["name"] as? String {
                if let content = dict["content"] as? String {
                    replyHandler(try saveDataToDownloads(name: name, data: Data(content.utf8)), nil)
                } else if let base64 = dict["base64"] as? String, let data = Data(base64Encoded: base64) {
                    replyHandler(try saveDataToDownloads(name: name, data: data), nil)
                } else {
                    replyHandler(nil, "无法识别导出内容")
                }
            } else if message.name == "next" {
                handleNext(message.body)
                replyHandler(true, nil)
            } else if message.name == "copy", let text = message.body as? String {
                NSPasteboard.general.clearContents()
                NSPasteboard.general.setString(text, forType: .string)
                replyHandler(true, nil)
            } else if message.name == "open", let text = message.body as? String,
                      let url = URL(string: text), ["http", "https"].contains(url.scheme?.lowercased() ?? "") {
                NSWorkspace.shared.open(url)
                replyHandler(true, nil)
            } else {
                replyHandler(nil, "无法识别数据")
            }
        } catch {
            replyHandler(nil, error.localizedDescription)
        }
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        if message.name == "next" { handleNext(message.body) }
    }

    func saveDataToDownloads(name: String, data: Data) throws -> String {
        let dl = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask)[0]
        let safe = name.replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: ":", with: "_")
        var target = dl.appendingPathComponent(safe)
        let base = (safe as NSString).deletingPathExtension
        let ext = (safe as NSString).pathExtension
        var i = 1
        while FileManager.default.fileExists(atPath: target.path) {
            target = dl.appendingPathComponent(ext.isEmpty ? "\(base) (\(i))" : "\(base) (\(i)).\(ext)")
            i += 1
        }
        try data.write(to: target, options: .atomic)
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
