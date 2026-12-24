// Moving to another device, on Apple's own iPhone software: the real Safari, Home Screen, clipboard and Messages.
// Run by .github/workflows/devices.yml. LINK, LONG_LINK and SITE come from there.
import XCTest

final class MovingTests: XCTestCase {
  let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  let home = XCUIApplication(bundleIdentifier: "com.apple.springboard")
  let puzzles = XCUIApplication(bundleIdentifier: "com.apple.webapp") // what iPhones open Home Screen websites in
  let messages = XCUIApplication(bundleIdentifier: "com.apple.MobileSMS")
  func setting(_ name: String) -> String { ProcessInfo.processInfo.environment[name] ?? "" }

  override func setUp() { continueAfterFailure = false }

  // Whatever is on the screen under any of these names, whichever comes first.
  func find(_ app: XCUIApplication, _ names: [String], wait: Double = 20) -> XCUIElement? {
    let until = Date().addingTimeInterval(wait)
    repeat {
      for name in names {
        let found = app.descendants(matching: .any).matching(NSPredicate(format: "label ==[c] %@ OR identifier == %@", name, name))
        for i in 0..<min(found.count, 4) where found.element(boundBy: i).isHittable { return found.element(boundBy: i) }
      }
      RunLoop.current.run(until: Date().addingTimeInterval(0.5))
    } while Date() < until
    return nil
  }
  func tap(_ app: XCUIApplication, _ names: String..., wait: Double = 20) {
    guard let it = find(app, names, wait: wait) else { return lost(app, "Couldn't find \(names)") }
    print("STEP tapped \(names[0])")
    it.tap()
  }
  func see(_ app: XCUIApplication, _ words: String, wait: Double = 30) {
    let there = app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", words)).firstMatch
    if !there.waitForExistence(timeout: wait) { return lost(app, "Never saw “\(words)”") }
    print("STEP saw \(words)")
  }
  // Says in the log what was on the screen, since that's the first thing anyone will ask.
  func lost(_ app: XCUIApplication, _ why: String) {
    print("LOST \(why)")
    for line in app.debugDescription.split(separator: "\n") where line.contains("label:") || line.contains("identifier:") { print("SCREEN \(line)") }
    XCTFail(why)
  }
  func open(_ link: String) {
    XCUIDevice.shared.system.open(URL(string: link)!) // as if it had been tapped in another app
    XCTAssert(safari.wait(for: .runningForeground, timeout: 60), "Safari didn't open")
  }

  func test1TheHopFromSafariToTheApp() {
    open(setting("SITE") + "/")
    see(safari, "Puzzle")
    tap(safari, "Not now", wait: 30)
    if find(safari, ["Share", "ShareButton"], wait: 3) == nil { tap(safari, "MoreMenuButton", "More", "Page Menu") }
    tap(safari, "Share", "ShareButton")
    if find(safari, ["Add to Home Screen"], wait: 5) == nil { safari.swipeUp() }
    tap(safari, "Add to Home Screen", "View More")
    tap(safari, "Add")
    sleep(3)
    XCUIDevice.shared.press(.home)
    see(home, "Puzzles")

    open(setting("LINK"))
    see(safari, "Your puzzles are here")
    tap(safari, "Copy it")
    see(safari, "Copied.")

    XCUIDevice.shared.press(.home)
    tap(home, "Puzzles")
    XCTAssert(puzzles.wait(for: .runningForeground, timeout: 30), "The Home Screen app didn't open")
    paste()
    see(puzzles, "2 favorites")
    tap(puzzles, "Bring it in")
    see(puzzles, "All here")

    puzzles.terminate() // and it's still there the next time
    XCUIDevice.shared.press(.home)
    tap(home, "Puzzles")
    tap(puzzles, "Options")
    tap(puzzles, "Move to another device")
    see(puzzles, "2 favorites")
    tap(puzzles, "Show a code to scan")
    see(puzzles, "Scan this")
    sleep(3) // the workflow takes a picture of the code here
  }
  func paste() {
    tap(puzzles, "Continue") // the welcome
    tap(puzzles, "Let’s play")
    tap(puzzles, "Options")
    tap(puzzles, "Move to another device")
    tap(puzzles, "Paste a copy")
    tap(puzzles, "Paste") // the iPhone's own question
  }

  func test2ALongLinkInMessages() {
    let body = setting("LONG_LINK").addingPercentEncoding(withAllowedCharacters: .alphanumerics)!
    XCUIDevice.shared.system.open(URL(string: "sms:8885551212&body=" + body)!)
    XCTAssert(messages.wait(for: .runningForeground, timeout: 60), "Messages didn't open")
    if find(messages, ["Continue"], wait: 5) != nil { tap(messages, "Continue") } // a new phone explains its keyboard
    tap(messages, "Send", "sendButton")
    sleep(5)
    lost(messages, "Looking at what Messages shows")
  }
}
