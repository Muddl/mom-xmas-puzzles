// Moving to another device, on Apple's own iPhone software: the real Safari, Home Screen, clipboard and Messages.
// Run by .github/workflows/devices.yml. LINK, LONG_LINK and SITE come from there.
import UIKit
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
  // Says and shows in the log what was on the screen, since that's the first thing anyone will ask.
  func lost(_ app: XCUIApplication, _ why: String) {
    print("LOST \(why)")
    picture("lost")
    for line in app.debugDescription.split(separator: "\n") where line.contains("label:") && !line.contains("Key,") && !line.contains("scroll bar") { print("SCREEN \(line)") }
    XCTFail(why)
  }
  func picture(_ name: String) { // small enough to go in the log
    let image = XCUIScreen.main.screenshot().image, size = CGSize(width: 402, height: 874), format = UIGraphicsImageRendererFormat()
    format.scale = 1
    let small = UIGraphicsImageRenderer(size: size, format: format).jpegData(withCompressionQuality: 0.5) { _ in image.draw(in: CGRect(origin: .zero, size: size)) }
    print("PICTURE \(name) \(small.base64EncodedString())")
  }
  func open(_ link: String) {
    XCUIDevice.shared.system.open(URL(string: link)!) // as if it had been tapped in another app
    XCTAssert(safari.wait(for: .runningForeground, timeout: 60), "Safari didn't open")
  }

  func test1TheHopFromSafariToTheApp() {
    open(setting("SITE") + "/")
    if find(safari, ["Not now"], wait: 90) == nil { open(setting("SITE") + "/") } // a new phone's first page can take very long
    tap(safari, "Not now", wait: 90)
    if find(safari, ["Share", "ShareButton"], wait: 3) == nil { tap(safari, "MoreMenuButton", "More", "Page Menu") }
    tap(safari, "Share", "ShareButton")
    if find(safari, ["Add to Home Screen"], wait: 5) == nil { safari.swipeUp() }
    sleep(2) // the list slides in, and a tap on the way misses
    tap(safari, "Add to Home Screen", "View More")
    guard let add = find(safari, ["Add"], wait: 30) else { return lost(safari, "No Add button") }
    sleep(4) // it needs a moment to fetch the icon
    picture("add")
    add.tap()
    XCTAssert(add.waitForNonExistence(timeout: 20), "Add didn't add it")
    XCUIDevice.shared.press(.home)
    see(home, "Puzzles")
    picture("icon")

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
    let detector = try! NSDataDetector(types: NSTextCheckingResult.CheckingType.link.rawValue)
    for length in [300, 1000, 2000, 3000, 5000, 10000] {
      let link = "https://puzzles.wkaiser.com/move.html#1z" + String(repeating: "aB3_x-9Q", count: length / 8)
      let found = detector.matches(in: link, range: NSRange(location: 0, length: link.utf16.count))
      print("STEP Apple's link finder, \(link.count) letters: \(found.map { $0.range.length })")
    }
    let real = "https://puzzles.wkaiser.com"
    let local = setting("SITE")
    messages.launch()
    if let hello = find(messages, ["Continue"], wait: 5) { hello.tap() }
    sleep(3)
    // The simulator comes with two made-up people. It may also still have a conversation open.
    if find(messages, ["messageBodyField"], wait: 2) == nil {
      let someone = messages.cells.firstMatch
      if !someone.waitForExistence(timeout: 30) { return lost(messages, "Nobody to write to") }
      someone.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
    }
    for (name, link) in [("short-local", setting("LINK")), ("short", setting("LINK").replacingOccurrences(of: local, with: real)), ("long", setting("LONG_LINK").replacingOccurrences(of: local, with: real))] {
      UIPasteboard.general.string = link
      tap(messages, "messageBodyField")
      if let keyboard = find(messages, ["Continue"], wait: 3) { keyboard.tap() } // a new phone explains its keyboard
      messages.descendants(matching: .any)["messageBodyField"].firstMatch.press(forDuration: 1.2)
      tap(messages, "Paste")
      sleep(2)
      tap(messages, "sendButton")
      sleep(12)
      picture("sent-" + name)
      for line in messages.collectionViews["TranscriptCollectionView"].debugDescription.split(separator: "\n") where line.contains("Link") || line.contains("Button") || line.contains("Sticker") { print("SCREEN \(name) \(line.prefix(200))") }
    }
  }
}
