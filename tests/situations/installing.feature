Feature: Putting Puzzle Nook on the Home Screen
  Most people do this once, from a QR code or a link, in whichever browser their phone uses.

  Scenario Outline: The steps suit <browser> on <device>
    Given someone new opens Puzzle Nook in <browser> on <device>
    Then the steps for the Home Screen appear, starting with "<first step>"

    Examples: iPhone and iPad
      | browser   | device             | first step                                |
      | Safari 18 | an iPhone          | Tap the Share button                      |
      | Safari 26 | an iPhone          | Tap the three dots beside the web address |
      | Firefox   | an iPhone          | Tap the Share button                      |
      | Chrome    | an iPhone          | Tap the Share button                      |
      | Edge      | an iPhone          | Tap the Share button                      |
      | Safari 18 | an iPad            | Tap the Share button                      |

    Examples: Android
      | browser   | device             | first step                      |
      | Chrome    | an Android phone   | Tap the three dots at the top   |
      | Firefox   | an Android phone   | Tap the three dots at the top   |
      | Samsung   | an Android phone   | Tap the three lines             |
      | Chrome    | an Android tablet  | Tap the three dots at the top   |

  Scenario Outline: No steps when they aren't needed, <where>
    Given someone new opens Puzzle Nook <where>
    Then the welcome appears instead

    Examples:
      | where                                   |
      | in Safari 18 on a Mac                   |
      | from the Home Screen of an iPhone       |
      | from the Home Screen of an Android phone |

  # Wade's iPhone, December 24: Firefox gave the iPhone only the address and the name, so the icon was a plain "W".
  # The phone then looks for a picture at two addresses of its own choosing.
  # Expected to fail until the icon fix is merged. Then this says so, and @fail comes off.
  @fail
  Scenario: The icon shows when a browser doesn't pass it on
    When an iPhone looks for the icon by itself
    Then it finds a square picture at least 180 wide
