Feature: Small phones, tablets and large text
  Everything fits, however big the words or small the screen.

  Scenario: Holding a button doesn't select its words
    Then in every game, holding a button selects nothing

  Scenario: The clues stay in sight on a small phone
    Given the screen is 375 by 560
    And they open Cozy Mystery
    Then the last clue is in sight at the bottom of the page, and never covers what's being tapped

  Scenario: Games that fit on a phone don't slide about
    Then the games that fit hold still under a finger, and the others scroll

  Scenario Outline: Text set to <size>
    Given the phone's text is set to <size>
    And the phone asks for less motion
    And the bigger text reaches the app
    And they open the home page
    Then the words really are bigger
    And the home page fits
    And Options fits, and the switch is clear of its words
    And a menu of puzzles fits
    And every game fits
    And the jigsaw pictures to choose from fit, two across

    Examples:
      | size        |
      | large       |
      | very large  |
      | the largest |

  @android @slow @one-to-one
  Scenario Outline: Every size of tablet, in the <look>
    Given tablets are showing the <look>
    Then the home page and every game fit on small, medium and large tablets, held either way

    Examples:
      | look           |
      | Christmas look |
      | everyday look  |

  Scenario: A hint is brought into sight on a small screen
    Given the screen is 320 by 420
    And it is 10 AM on December 24, 2026
    Then a hint scrolls to where it helped

  Scenario Outline: A new one starts at the top of the page, in <game>
    Given the screen shows <game>
    And the screen is 375 by 380
    Then the button for a new one is down at the bottom
    And the new puzzle is in sight from its top

    Examples:
      | game             |
      | the word search  |
      | the jigsaw       |
      | Flower Beds      |
      | Hidden Pictures  |
      | Matching Tiles   |
      | Little Crossword |
      | Word Quilt       |
      | Word Wreath      |
      | Secret Saying    |
      | Sudoku           |
      | Cozy Mystery     |
      | Picture Pairs    |
      | Untangle         |
      | Calendar Blocks  |
      | Sudoku on Harder |
      | Hide and Seek    |
      | Pin the Place    |
      | Trivia           |
      | Christmas Trivia |

  Scenario: Large text and small phones
    Given it is 10 AM on December 24, 2026
    And the screen is 320 by 568
    And they open the home page
    Then nothing runs off the side of the screen
    And the menus fit too
    And every game fits at that size

  Scenario Outline: The boards show on an older tablet, <way>
    Given an older tablet is held <way>
    Then every board shows, in a browser that skips newer styles

    Examples:
      | way      |
      | sideways |
      | upright  |

  Scenario: The board stays big with large text and the phone sideways
    Given the screen is 667 by 331
    And the phone's text is large
    And it is 10 AM on December 26, 2026
    Then the board is still big in five of the games

  Scenario: Cozy Mystery's squares can be reached with large text on a small phone
    Given the screen is 375 by 553
    And the phone's text is very large, on a small phone
    And it is 10 AM on December 26, 2026
    And they open Cozy Mystery
    Then several squares are in sight at once, clear of the clues

  Scenario: Games fit a small phone without scrolling
    Given the screen is 320 by 568
    And it is 10 AM on December 25, 2026
    Then four of the bigger boards fit without scrolling

  Scenario: On a tablet held sideways, every game's buttons are on the right
    Given the screen is 1180 by 820
    And it is 10 AM on December 25, 2026
    Then the buttons are to the right of the board
