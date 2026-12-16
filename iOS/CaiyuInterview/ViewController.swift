import UIKit
import WebKit
import UserNotifications

/// 菜鱼面试小助手 · iOS 外壳
/// 页面本体是 Bundle 里的 index.html，数据存在 WebView 的 localStorage 里，全程离线。
final class ViewController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, UNUserNotificationCenterDelegate {

    private var web: WKWebView!

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0x15/255.0, green: 0x1D/255.0, blue: 0x38/255.0, alpha: 1)

        let config = WKWebViewConfiguration()
        config.defaultWebpagePreferences.allowsContentJavaScript = true
        let controller = config.userContentController
        controller.add(self, name: "bridge")
        let shim = """
        window.caiyu = {
          saveBase64: function(n, m, b){ try{ window.webkit.messageHandlers.bridge.postMessage({act:'saveBase64', name:String(n||''), mime:String(m||''), base64:String(b||'')}); }catch(e){} },
          copyText: function(t){ try{ window.webkit.messageHandlers.bridge.postMessage({act:'copy', text:String(t == null ? '' : t)}); }catch(e){} },
          openUrl: function(u){ try{ window.webkit.messageHandlers.bridge.postMessage({act:'open', url:String(u == null ? '' : u)}); }catch(e){} },
          setNext: function(j){ try{ window.webkit.messageHandlers.bridge.postMessage({act:'next', payload:String(j)}); }catch(e){} }
        };
        """
        controller.addUserScript(WKUserScript(source: shim, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        config.userContentController = controller
        UNUserNotificationCenter.current().delegate = self
        if #available(iOS 14.0, *) {
            config.defaultWebpagePreferences.preferredContentMode = .mobile
        }
        // 独立数据目录，保证 localStorage 稳定落盘
        let dataDir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("WebKit", isDirectory: true)
        try? FileManager.default.createDirectory(at: dataDir, withIntermediateDirectories: true)
        config.websiteDataStore = .default()

        web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.isOpaque = false
        web.backgroundColor = UIColor(red: 0x15/255.0, green: 0x1D/255.0, blue: 0x38/255.0, alpha: 1)
        web.scrollView.backgroundColor = web.backgroundColor
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(web)
        NSLayoutConstraint.activate([
            web.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor),
            web.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            web.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor)
        ])

        guard let url = Bundle.main.url(forResource: "index", withExtension: "html") else { return }
        web.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())

        NotificationCenter.default.addObserver(self, selector: #selector(flushPendingEdit),
                                               name: UIApplication.willResignActiveNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(flushPendingEdit),
                                               name: UIApplication.didEnterBackgroundNotification, object: nil)
    }

    /// 退出前让正在编辑的单元格提交，避免最后一条记录丢失。
    @objc private func flushPendingEdit() {
        web.evaluateJavaScript("document.activeElement && document.activeElement.blur()") { _, _ in }
    }

    override var preferredStatusBarStyle: UIStatusBarStyle {
        if #available(iOS 13.0, *), traitCollection.userInterfaceStyle == .light {
            return .darkContent
        }
        return .lightContent
    }

    override var prefersHomeIndicatorAutoHidden: Bool { false }

    // MARK: - 原生桥接
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "bridge", let body = message.body as? [String: Any],
              let act = body["act"] as? String else { return }
        switch act {
        case "copy":
            UIPasteboard.general.string = body["text"] as? String ?? ""
        case "open":
            if let text = body["url"] as? String, let url = URL(string: text),
               ["http", "https"].contains(url.scheme?.lowercased() ?? "") {
                UIApplication.shared.open(url)
            }
        case "saveBase64":
            guard let name = body["name"] as? String, let base64 = body["base64"] as? String,
                  let data = Data(base64Encoded: base64) else { return }
            let safe = name.replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: ":", with: "_")
            let dir = FileManager.default.temporaryDirectory.appendingPathComponent("caiyu-export", isDirectory: true)
            try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
            let file = dir.appendingPathComponent(safe)
            do {
                try data.write(to: file, options: .atomic)
                let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
                if let pop = sheet.popoverPresentationController {
                    pop.sourceView = view
                    pop.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
                    pop.permittedArrowDirections = []
                }
                present(sheet, animated: true)
            } catch {
                showAlert("导出失败，请重试")
            }
        case "next":
            if let payload = body["payload"] as? String { scheduleNext(payload) }
        default:
            break
        }
    }

    private func showAlert(_ text: String) {
        let alert = UIAlertController(title: nil, message: text, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "好", style: .default))
        present(alert, animated: true)
    }

    private func scheduleNext(_ json: String) {
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: ["caiyu-next"])
        guard let data = json.data(using: .utf8),
              let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let whenMs = (obj["when"] as? NSNumber)?.doubleValue, whenMs > 0 else { return }
        let when = whenMs / 1000.0
        let interval = when - Date().timeIntervalSince1970
        if interval <= 0 || interval > 30 * 24 * 3600 { return }
        let title = obj["title"] as? String ?? "下一场面试"
        let text = obj["text"] as? String ?? ""
        center.requestAuthorization(options: [.alert, .sound]) { granted, _ in
            guard granted else { return }
            let content = UNMutableNotificationContent()
            content.title = title
            content.body = text
            content.sound = .default
            content.userInfo = ["url": obj["url"] as? String ?? "", "code": obj["code"] as? String ?? ""]
            let trigger = UNTimeIntervalNotificationTrigger(timeInterval: max(1, interval), repeats: false)
            center.add(UNNotificationRequest(identifier: "caiyu-next", content: content, trigger: trigger))
        }
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification,
                                withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.banner, .sound, .list])
    }

    // MARK: - WKNavigationDelegate
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let url = navigationAction.request.url,
           let scheme = url.scheme?.lowercased(),
           scheme != "file", scheme != "about" {
            if UIApplication.shared.canOpenURL(url) {
                UIApplication.shared.open(url)
            }
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        webView.evaluateJavaScript("document.documentElement.dataset.theme || ''") { _, _ in }
    }

    // MARK: - WKUIDelegate
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo,
                 completionHandler: @escaping (Bool) -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "取消", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "确认", style: .destructive) { _ in completionHandler(true) })
        present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo,
                 completionHandler: @escaping () -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "好", style: .default) { _ in completionHandler() })
        present(alert, animated: true)
    }
}
