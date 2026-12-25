Feature: Untangle

  @tablet @android
  Scenario: Untangle
    Given it is 10 AM on April 9, 2027
    And the phone can share
    And they open the home page
    And they open Untangle from the "Just for fun" menu
    Then it starts in a tangle, with nothing in bloom
    And a flower slides to where it's let go, and its strings follow
    And a flower can be tapped, and then its new place
    And it never leaves the board
    And the tangle is as they left it after coming back
    And once every flower is in its place, everything blooms
    And the finished tangle glides into a drawing
    And the drawing is still there after coming back
    And a new tangle puts it away

  Scenario: Every drawing in Untangle can be made from its flowers and strings
    Given it is 10 AM on April 9, 2027
    And they open Untangle
    Then every drawing uses each flower and string, and each is used on some day

  Scenario Outline: Untangle ends with a drawing for <day>
    Given the day is <day>
    And they open Untangle
    Then the finished tangle turns into the drawing

    Examples:
      | day               |
      | Christmas morning |
      | Valentine’s Day   |
      | Halloween         |

  Scenario: Untangle joins in on a holiday
    Given it is 10 AM on October 31, 2027
    And they open Untangle
    Then on Halloween every flower turns into a pumpkin

  Scenario: Every tangle can be untangled, all year
    Then twenty-five tangles through the year can all be untangled with hints

  Scenario: A hint in Untangle never hides one flower under another
    Then after every hint the flowers are still apart
