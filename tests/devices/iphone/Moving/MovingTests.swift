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

  // Whatever is on the screen under any of these names, whichever comes first. Buttons and links win over words that only mention them.
  func find(_ app: XCUIApplication, _ names: [String], wait: Double = 20) -> XCUIElement? {
    let until = Date().addingTimeInterval(wait)
    repeat {
      for name in names {
        for kind in [app.buttons, app.links, app.descendants(matching: .any)] {
          let found = kind.matching(NSPredicate(format: "label ==[c] %@ OR identifier == %@", name, name))
          for i in 0..<min(found.count, 4) where found.element(boundBy: i).isHittable { return found.element(boundBy: i) }
        }
      }
      RunLoop.current.run(until: Date().addingTimeInterval(0.5))
    } while Date() < until
    return nil
  }
  // Only Safari's own buttons. Our page explains these very steps, so the same words are on it too.
  func tapSafari(_ names: String..., wait: Double = 30) {
    let until = Date().addingTimeInterval(wait)
    repeat {
      for name in names {
        for kind in [safari.buttons, safari.cells] {
          let it = kind.matching(NSPredicate(format: "label == %@ OR identifier == %@", name, name)).firstMatch
          if it.exists && it.isHittable {
            print("STEP tapped Safari’s \(name)")
            return it.tap()
          }
        }
      }
      RunLoop.current.run(until: Date().addingTimeInterval(0.5))
    } while Date() < until
    lost(safari, "Safari has no \(names)")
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
    see(safari, "Not now", wait: 90)
    if let tip = find(safari, ["xmark.circle.fill"], wait: 5) { tip.tap() } // Safari's own tip about the button
    tapSafari("MoreMenuButton", "More")
    sleep(2) // each list slides in, and a tap on the way misses
    tapSafari("Share")
    sleep(3)
    for _ in 0..<3 where !(safari.cells["Add to Home Screen"].exists && safari.cells["Add to Home Screen"].isHittable) { safari.swipeUp(); sleep(1) }
    picture("share")
    tapSafari("Add to Home Screen")
    sleep(4) // it needs a moment to fetch the icon
    picture("add")
    tapSafari("Add")
    sleep(4)
    XCUIDevice.shared.press(.home)
    see(home, "Puzzles")
    picture("icon")

    open(setting("LINK"))
    see(safari, "Your puzzles are here")
    tap(safari, "Copy it")
    see(safari, "Copied.")

    XCUIDevice.shared.press(.home)
    openFromHome()
    XCTAssert(puzzles.wait(for: .runningForeground, timeout: 30), "The Home Screen app didn't open")
    paste()
    see(puzzles, "2 favorites")
    tap(puzzles, "Bring it in")
    see(puzzles, "All here")

    puzzles.terminate() // and it's still there the next time
    XCUIDevice.shared.press(.home)
    openFromHome()
    options()
    tap(puzzles, "Move to another device")
    see(puzzles, "2 favorites")
    tap(puzzles, "Show a code to scan")
    see(puzzles, "Scan this")
    sleep(3) // the workflow takes a picture of the code here
  }
  func openFromHome() { // it lands on the second page of a new phone
    XCUIDevice.shared.press(.home)
    sleep(2)
    let icon = home.icons["Puzzles"].firstMatch
    for _ in 0..<4 where !(icon.waitForExistence(timeout: 4) && icon.isHittable) { home.swipeLeft() }
    if !icon.isHittable { return lost(home, "Puzzles isn't on the Home Screen") }
    print("STEP tapped the icon")
    icon.tap()
  }
  func options() { // at the foot of the home page
    see(puzzles, "Options")
    for _ in 0..<8 where !puzzles.buttons["Options"].firstMatch.isHittable { puzzles.swipeUp() }
    sleep(2) // a tap while the page is still gliding only stops it
    tap(puzzles, "Options")
    if find(puzzles, ["Move to another device"], wait: 5) == nil { tap(puzzles, "Options") }
  }
  func paste() {
    tap(puzzles, "Continue") // the welcome
    tap(puzzles, "Let’s play")
    options()
    tap(puzzles, "Move to another device")
    // The iPhone asks with a small "Paste" of its own beside the finger. Looking for it by name hangs until it's gone, so this taps
    // where it comes up: just above, or just below when there's no room. A miss closes it, and the page offers its box instead.
    let button = find(puzzles, ["Paste a copy"])
    guard let place = button?.frame else { return lost(puzzles, "No Paste a copy") }
    for (n, offset) in [-45.0, 45, -65, 65].enumerated() {
      button?.tap()
      sleep(2)
      picture("paste-\(n)")
      home.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: place.midX, dy: place.midY + offset)).tap()
      sleep(3)
      picture("pasted-\(n)")
      if puzzles.staticTexts["2 favorites"].firstMatch.waitForExistence(timeout: 5) { return print("STEP pasted, \(offset) from the button") }
    }
    lost(puzzles, "It never pasted")
  }

  func test2ALongLinkInMessages() {
    let detector = try! NSDataDetector(types: NSTextCheckingResult.CheckingType.link.rawValue)
    for length in [300, 1000, 2000, 3000, 5000, 10000] {
      let link = "https://puzzles.wkaiser.com/move.html#1z" + String(repeating: "aB3_x-9Q", count: length / 8)
      let found = detector.matches(in: link, range: NSRange(location: 0, length: link.utf16.count))
      print("STEP Apple's link finder, \(link.count) letters: \(found.map { $0.range.length })")
    }
    let real = "https://puzzles.wkaiser.com"
    openConversation()
    // Messages finds the link in what's pasted. When it finds only part, the box keeps the rest as words.
    // A dash or an underline every so many letters, or never.
    func filler(_ length: Int, every: Int = 9999) -> String {
      var text = "1z", n = 7
      while text.count < length {
        n = n * 16807 % 2147483647
        text += text.count % every == 0 ? "-" : String(Array("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789")[n % 62])
      }
      return text
    }
    var links = [("unbroken-300", real + "/letter.html#" + filler(300)), ("unbroken-400", real + "/letter.html#" + filler(400)), ("every-100", real + "/letter.html#" + filler(1700, every: 100))]
    links += [("copy", setting("REAL_LINK")), ("note", "I made a puzzle. Find the words, and there’s a note inside.\n" + setting("NOTE_LINK"))]
    for (name, link) in links {
      UIPasteboard.general.string = link
      tap(messages, "messageBodyField")
      if let keyboard = find(messages, ["Continue"], wait: 2) { keyboard.tap() } // a new phone explains its keyboard
      messages.descendants(matching: .any)["messageBodyField"].firstMatch.press(forDuration: 1.2)
      tap(messages, "Paste")
      sleep(2)
      print("STEP \(name): pasted \(link.count) letters, \(left()) left as words")
      if name == "note" { XCTAssertLessThan(left(), 70, "Messages cut the link to a made puzzle") }
      if name == "every-100" || name == "copy" { XCTAssertLessThan(left(), 10, "Messages cut the link") }
      if name == "copy" { picture(name) }
      tap(messages, "sendButton")
      sleep(3)
    }
  }
  func left() -> Int { // how much is still words in the box, not part of a link's card
    (messages.descendants(matching: .any)["messageBodyField"].firstMatch.value as? String ?? "").count
  }

  // From the page's Send button, through the iPhone's share list, into a message, and back out of it with a tap.
  // The simulator's list doesn't offer Messages, so this goes by way of Copy.
  func test3SendingFromThePage() {
    // The simulator's Safari once drew an empty page after this tap, and then not once in six tries. So it gets a second one.
    for go in 1...2 {
      open(setting("LONG_LINK"))
      see(safari, "Your puzzles are here", wait: 90)
      tap(safari, "Use it here in Safari")
      if find(safari, ["Bring it in"], wait: 15) != nil { break }
      print("STEP the page came up empty, try \(go)")
      open(setting("SITE") + "/404.html")
      sleep(2)
    }
    tap(safari, "Bring it in")
    see(safari, "All here")
    open(setting("SITE") + "/move.html")
    see(safari, "Send from this device", wait: 60)
    tap(safari, "Send a copy")
    sleep(4)
    picture("share-copy")
    safari.cells["Copy"].firstMatch.tap()
    sleep(2)
    openConversation()
    tap(messages, "messageBodyField")
    if let keyboard = find(messages, ["Continue"], wait: 3) { keyboard.tap() }
    messages.descendants(matching: .any)["messageBodyField"].firstMatch.press(forDuration: 1.2)
    tap(messages, "Paste")
    sleep(3)
    print("STEP from the page: \(left()) left as words")
    XCTAssertLessThan(left(), 10, "Messages cut what the page sent")
  }

  // And back out of a message with a tap. The simulator never delivers a link to its own Mac, so this one is to the real site.
  func test4TappingWhatArrives() {
    openConversation()
    UIPasteboard.general.string = setting("SHORT_NOTE_LINK")
    tap(messages, "messageBodyField")
    if let keyboard = find(messages, ["Continue"], wait: 3) { keyboard.tap() }
    messages.descendants(matching: .any)["messageBodyField"].firstMatch.press(forDuration: 1.2)
    tap(messages, "Paste")
    sleep(5)
    tap(messages, "sendButton")
    sleep(12)
    picture("sent")
    transcript("sent")
    let screen = messages.collectionViews["TranscriptCollectionView"], cards = screen.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] 'puzzles.wkaiser.com' OR label CONTAINS[c] 'puzzle to open'"))
    if !cards.firstMatch.waitForExistence(timeout: 30) { return lost(messages, "The message never showed up") }
    cards.element(boundBy: cards.count - 1).coordinate(withNormalizedOffset: CGVector(dx: 0.6, dy: 0.5)).tap()
    if !safari.wait(for: .runningForeground, timeout: 20) { return lost(messages, "Tapping what was sent didn't open Safari") }
    see(safari, "A puzzle from A friend", wait: 60) // the whole link came through, or it would say it got cut short
    picture("opened")
  }
  func openConversation() {
    messages.launch()
    for _ in 0..<3 { if let hello = find(messages, ["Continue", "OK", "Not Now"], wait: 5) { hello.tap() } } // what's new, on a new phone
    sleep(3)
    // The simulator comes with two made-up people. It may also still have a conversation open.
    if find(messages, ["messageBodyField"], wait: 2) == nil {
      let someone = messages.cells.firstMatch
      if !someone.waitForExistence(timeout: 30) { return lost(messages, "Nobody to write to") }
      someone.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
    }
  }
  func transcript(_ name: String) {
    for line in messages.collectionViews["TranscriptCollectionView"].debugDescription.split(separator: "\n") where line.contains("label:") || line.contains("Link") { print("SCREEN \(name) \(line.trimmingCharacters(in: .whitespaces).prefix(230))") }
  }
}
