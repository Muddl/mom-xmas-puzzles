Feature: Flower Beds

  @tablet
  Scenario: Flower Beds
    Given the phone can share
    And it is 10 AM on December 28, 2026
    And they open the home page
    And they open Flower Beds from the "Trivia and logic" menu
    Then the whole garden game is on the screen
    And one tap is a dot, two a flower, three takes it out
    And sliding across squares dots them, and back again clears them
    And a flower can't go beside another
    And a hint notices a dot where a flower belongs
    When they open the page again
    Then the garden is just as they left it
    And the last flower finishes it
    And there is always another garden
    When they open the home page
    And they open the "Trivia and logic" menu
    Then the menu remembers they finished today's garden

  Scenario: Every garden is fair
    Given it is 10 AM on April 3, 2027
    And Flower Beds is already finished for today
    And they open Flower Beds
    Then thirty gardens each have exactly one answer, and beds in one piece
    And the hints alone lead to the end, giving a reason each time and never a guess
