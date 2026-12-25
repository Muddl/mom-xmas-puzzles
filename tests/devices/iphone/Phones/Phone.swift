// What every check on the iPhone simulator uses: finding things on the screen, tapping them, and showing what was there when one goes wrong.
import UIKit
import XCTest

class Phone: XCTestCase {
  let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
  let home = XCUIApplication(bundleIdentifier: "com.apple.springboard")
  func setting(_ name: String) -> String { ProcessInfo.processInfo.environment[name] ?? "" }

  override func setUp() { continueAfterFailure = false }

  // A button or a row in a list under any of these names, whichever comes first. Only those, because our own
  // install steps have the words Share, Add to Home Screen and Add on the page.
  func find(_ app: XCUIApplication, _ names: [String], wait: Double = 20, enabled: Bool = false) -> XCUIElement? {
    let until = Date().addingTimeInterval(wait)
    repeat {
      for name in names {
        let named = NSPredicate(format: "label ==[c] %@ OR identifier == %@", name, name)
        for kind in [app.buttons, app.cells] {
          let found = kind.matching(named)
          for i in 0..<min(found.count, 4) {
            let one = found.element(boundBy: i)
            if ready(one, enabled) { return one }
          }
        }
      }
      RunLoop.current.run(until: Date().addingTimeInterval(0.5))
    } while Date() < until
    return nil
  }
  // Asking about a button that has just gone, or has no place on the screen, fails the test. Here it only means "not that one":
  // Apple's sheet is another program's, comes up empty now and then, and closes by itself.
  func ready(_ one: XCUIElement, _ enabled: Bool) -> Bool {
    let gone = XCTExpectedFailure.Options()
    gone.isStrict = false
    gone.issueMatcher = { $0.compactDescription.contains("matching snapshot") || $0.compactDescription.contains("hittability") }
    return XCTExpectFailure("The button may have just gone", options: gone) {
      guard one.exists, let look = try? one.snapshot(), look.frame.width > 0, look.frame.width < 2000 else { return false }
      return (!enabled || look.isEnabled) && one.isHittable
    }
  }
  // A new phone explains Safari's buttons and the keyboard, on top of them, and in its own time.
  func putTipsAway(_ app: XCUIApplication) {
    for tip in ["xmark.circle.fill", "Continue"] {
      if let it = find(app, [tip], wait: 0) {
        print("STEP put a tip away")
        it.tap()
        sleep(1)
      }
    }
  }
  func tap(_ app: XCUIApplication, _ names: String..., wait: Double = 20) {
    let until = Date().addingTimeInterval(wait)
    var found = find(app, names, wait: 2)
    while found == nil && Date() < until {
      putTipsAway(app)
      found = find(app, names, wait: 2)
    }
    guard let it = found else { return lost(app, "Couldn't find \(names)") }
    print("STEP tapped \(names[0])")
    it.tap()
  }
  // Says and shows in the log what was on the screen, since that's the first thing anyone will ask.
  func lost(_ app: XCUIApplication, _ why: String) {
    print("LOST \(why)")
    picture("lost")
    for line in app.debugDescription.split(separator: "\n") where line.contains("label:") && !line.contains("Key,") && !line.contains("scroll bar") { print("SCREEN \(line)") }
    XCTFail(why)
  }
  func picture(_ name: String) { // small enough to go in the log
    let image = XCUIScreen.main.screenshot().image, size = CGSize(width: 402, height: 402 * image.size.height / image.size.width)
    let format = UIGraphicsImageRendererFormat()
    format.scale = 1
    let small = UIGraphicsImageRenderer(size: size, format: format).jpegData(withCompressionQuality: 0.5) { _ in image.draw(in: CGRect(origin: .zero, size: size)) }
    print("PICTURE \(name) \(small.base64EncodedString())")
  }
}
