Feature: Small phones, tablets and large text
  Everything fits, however big the words or small the screen.

  Scenario: The clues stay in sight on a small phone
    Given the screen is 375 by 560
    And they open Cozy Mystery
    Then the last clue is in sight at the bottom of the page, and never covers what's being tapped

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

  # Browsers from before 2022, such as on an Android 6 tablet, don't know "svh" and skip any line with it.
  Scenario: The boards show on an older tablet, upright and sideways
    Then every board shows, held either way, in a browser that skips newer styles
