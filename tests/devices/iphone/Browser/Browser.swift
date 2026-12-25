// Adds a page to the Home Screen the way other browsers on an iPhone do. SITE, and NAME for Firefox's way, come from the test.
// Chrome gives the iPhone the page itself: github.com/chromium/chromium, activityItem in ios/web/web_state/ui/crw_web_controller.mm.
// Firefox gives it an empty web view that only knows the address and the title: github.com/mozilla-mobile/firefox-ios, HomePageActivity.swift.
import SwiftUI
import WebKit

final class OnlyAddressAndTitle: WKWebView {
  let address: URL, name: String
  init(_ address: URL, _ name: String) {
    (self.address, self.name) = (address, name)
    super.init(frame: .zero, configuration: .init())
  }
  required init?(coder: NSCoder) { fatalError() }
  override var url: URL? { address }
  override var title: String? { name }
}

final class Tab: UIViewController, WKNavigationDelegate {
  var given: WKWebView? // kept, because the iPhone goes on asking it things after the list of actions has closed
  let page = WKWebView(), share = UIButton(type: .system)
  let address = URL(string: ProcessInfo.processInfo.environment["SITE"] ?? "about:blank")!
  let name = ProcessInfo.processInfo.environment["NAME"]
  override func viewDidLoad() {
    page.navigationDelegate = self
    share.setTitle("Share this page", for: .normal)
    share.isEnabled = false
    share.addAction(UIAction { [unowned self] _ in
      let item = name.map { OnlyAddressAndTitle(address, $0) as WKWebView } ?? page
      given = item
      let sheet = UIActivityViewController(activityItems: [address, item], applicationActivities: nil)
      sheet.popoverPresentationController?.sourceView = share
      present(sheet, animated: true)
    }, for: .touchUpInside)
    let all = UIStackView(arrangedSubviews: [share, page])
    all.axis = .vertical
    all.translatesAutoresizingMaskIntoConstraints = false
    view.backgroundColor = .white
    view.addSubview(all)
    let safe = view.safeAreaLayoutGuide
    NSLayoutConstraint.activate([all.topAnchor.constraint(equalTo: safe.topAnchor), all.bottomAnchor.constraint(equalTo: safe.bottomAnchor),
      all.leadingAnchor.constraint(equalTo: safe.leadingAnchor), all.trailingAnchor.constraint(equalTo: safe.trailingAnchor),
      share.heightAnchor.constraint(equalToConstant: 50)])
    page.load(URLRequest(url: address))
  }
  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { share.isEnabled = true }
}

struct Page: UIViewControllerRepresentable {
  func makeUIViewController(context: Context) -> Tab { Tab() }
  func updateUIViewController(_ tab: Tab, context: Context) {}
}

@main struct Browser: App {
  var body: some Scene { WindowGroup { Page() } }
}
