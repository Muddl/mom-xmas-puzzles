Feature: Matching Tiles

  @tablet
  Scenario: Matching Tiles
    Given the phone can share
    And it is 10 AM on December 28, 2026
    And they open the home page
    And they open Matching Tiles from the "Cards and tiles" menu
    Then the tiles are all on the screen
    And a tile with others on both sides says it's held in
    And two different tiles don't go, and the second is the one picked
    And two the same are cleared away
    And Safari doesn't focus what's tapped, and no other tile gets a ring for it
    And with a keyboard, they carry on from the nearest tile
    And a hint shows two that match
    When they remember how the tiles lie
    And they open the page again
    Then the tiles are just as they left them
    And clearing the rest finishes it
    When they open the page again
    Then the note about the tiles is still there when they come back
    And there are always more tiles
    When they open the home page
    And they open the "Cards and tiles" menu
    Then the menu remembers they finished today's set of tiles

  Scenario: Going back to today's tiles
    Given it is 10 AM on December 26, 2026
    And they open Matching Tiles
    Then today's tiles are one tap away from an extra set, even after leaving

  Scenario Outline: Nobody can get stuck in Matching Tiles <season>
    Given it is a day for tiles <season>
    And Matching Tiles is already finished for today
    And they open Matching Tiles
    Then twenty tables can each be cleared in any old order

    Examples:
      | season       |
      | at Christmas |
      | in spring    |
