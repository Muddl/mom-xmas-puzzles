Feature: The home page
  A greeting, today's three puzzles, and every game in sight below them.

  Scenario: Greeting
    Given it is 9 AM on January 5, 2027
    And they open the home page
    Then it says good morning at 9 AM
    When it is 8 PM on January 5, 2027
    And they open the page again
    Then it says good evening at 8 PM

  Scenario: Christmas look
    Given it is 10 AM on December 24, 2026
    And they open the home page
    Then it says Merry Christmas on Christmas Eve
    And it has the Christmas decorations
    And it has a menu of Christmas puzzles
    When it is 10 AM on February 2, 2027
    And they go back to the top
    And they open the page again
    Then the everyday look is back by February

  Scenario: Today's three
    Given it is 9 AM on January 5, 2027
    And they open the home page
    Then there's a warm-up, a thinker and a wind-down
    And they stay the same all day
    And they're all new the next day

  Scenario: Special days
    Given they open the home page
    Then each special day has its own puzzle at the top

  @tablet @android
  Scenario: Every puzzle in sight
    Given it is 10 AM on February 2, 2027
    And they open the home page
    Then each of our games is there once, under its kind, and no other website is
    And one tap opens a game
    And one that's finished today has a check mark, for the eye and the ear
    And the check mark is gone the next day
    And the games on other websites are together in a menu of their own

  @slow
  Scenario: A different three each day
    Given it is 10 AM on April 1, 2027
    And they open the home page
    Then there are three each day for three weeks
    And every daily puzzle of ours gets its turn, and no other website does
    And none of them comes two days running
    And the same three never meet twice

  @computer
  Scenario: Desktop layout
    Given they open the home page
    Then today's three and the puzzles sit side by side
    And today's three stay in view while the list goes by
    And menus open in the middle of the screen
    And the Escape key closes them

  Scenario: Coming back from a game opens the home page where it was left
    Given it is 10 AM on December 24, 2026
    And they open the home page
    Then the same games are in sight after playing one
    And a new day starts at the top

  Scenario: A wrong address
    Then the page says so kindly, and leads back to the puzzles

  Scenario: The small print
    Given they open the home page
    Then the footer says nothing is tracked, and links to the code
    And robots.txt lets pages load

  Scenario: Using the app sends nothing anywhere
    Then every request is for one of the app's own files

  Scenario: A typo in puzzles.js
    Given someone made a typing mistake in the list of puzzles
    And they open the home page
    Then it shows a friendly message, not a blank page

  Scenario: What's new
    Given they open the home page
    Then a dot shows that something was added
    And the list starts with the newest few, and a button shows them all
    And the list says what, newest first, with a way to try it
    And the dot goes away once it's been read, and stays away
