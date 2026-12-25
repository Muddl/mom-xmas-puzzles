Feature: Hidden Pictures

  @tablet
  Scenario: Hidden Pictures
    Given the phone can share
    And it is 10 AM on December 26, 2026
    And they open the home page
    And they open Hidden Pictures from the "Pictures and places" menu
    Then the whole picture game is on the screen
    And one tap fills a square, two makes a dot, three empties it
    And sliding fills squares, and back again empties them
    And a hint points out a square that shouldn't be filled
    And otherwise a hint finds squares that have to be filled
    When they fill in one square
    And they open the page again
    Then the picture is just as they left it
    And the last square brings the picture up in color, and says what it is
    And the picture and its name are on the screen together
    And sharing doesn't give the picture away
    And there is always another picture
    When they open the home page
    And they open the "Pictures and places" menu
    Then the menu remembers they finished today's picture

  Scenario: Every hidden picture is fair
    Then every picture can be worked out from its numbers, all year
    When they haven't finished today's picture
    And they open the page again
    Then hints alone can finish a picture
