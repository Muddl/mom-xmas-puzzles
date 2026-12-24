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

  Scenario: Untangle joins in on a holiday
    Given it is 10 AM on October 31, 2027
    And they open Untangle
    Then on Halloween every flower turns into a pumpkin

  Scenario: Every tangle can be untangled, all year
    Then twenty-five tangles through the year can all be untangled with hints

  Scenario: A hint in Untangle never hides one flower under another
    Then after every hint the flowers are still apart
