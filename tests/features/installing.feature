Feature: Putting Puzzle Nook on the Home Screen
  Most people do this once, from a QR code or a link, in whichever browser their phone uses.

  Scenario Outline: The steps suit <browser> on <device>
    Given someone new opens Puzzle Nook in <browser> on <device>
    Then the steps for the Home Screen appear, starting with "<first step>"

    Examples: iPhone and iPad
      | browser   | device    | first step                                 |
      | Safari 18 | an iPhone | Tap the Share button                       |
      | Safari 26 | an iPhone | Tap the three dots beside the web address  |
      | Safari 27 | an iPhone | Tap the three lines beside the web address |
      | Firefox   | an iPhone | Tap the Share button                       |
      | Chrome    | an iPhone | Tap the Share button                       |
      | Edge      | an iPhone | Tap the Share button                       |
      | Safari 18 | an iPad   | Tap the Share button                       |

    @android
    Examples: Android
      | browser           | device                            | first step                    |
      | Chrome            | an Android phone                  | Tap the three dots at the top |
      | Firefox           | an Android phone                  | Tap the three dots at the top |
      | Samsung's browser | an Android phone                  | Tap the three lines           |
      | Chrome            | an Android tablet                 | Tap the three dots at the top |
      | Samsung's browser | an Android tablet                 | Tap the three lines           |
      | Chrome            | a tablet asking for desktop sites | Tap the three dots at the top |

  # Chrome and Firefox keep Share beside the address on every iPhone, whatever Safari does. On an iPad they can ask for the computer version of a page.
  Scenario Outline: <browser> on <device> says where Share is, and where to look after it
    Given someone new opens Puzzle Nook in <browser> on <device>
    Then the first step says Share is at the end of the web address
    And the next is Add to Home Screen, which can be under More

    Examples:
      | browser | device    |
      | Chrome  | an iPhone |
      | Firefox | an iPhone |
      | Chrome  | an iPad   |

  Scenario: On a newer iPhone, the button in the list can say More or View More
    Given someone new opens Puzzle Nook in Safari 26 on an iPhone
    Then the third step says the button may just say More

  Scenario Outline: No steps when they aren't needed, <where>
    Given someone new opens Puzzle Nook <where>
    Then the welcome appears instead

    Examples:
      | where                                    |
      | in Safari 18 on a Mac                    |
      | from the Home Screen of an iPhone        |
      | from the Home Screen of an Android phone |

  # Firefox on an iPhone once gave it only the address and the name, so the icon was a plain letter.
  # The phone then looks for a picture at two addresses of its own choosing.
  Scenario: The icon shows when a browser doesn't pass it on
    When an iPhone looks for the icon by itself
    Then it finds a square picture at least 180 wide
