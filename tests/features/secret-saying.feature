Feature: Secret Saying

  @tablet
  Scenario: Secret Saying
    Given it is 10 AM on December 26, 2026
    And the phone can share
    And they open the home page
    And they open Secret Saying from the "Words" menu
    Then some letters are given, a number is the same letter all through, and it all fits
    And a letter goes in every box with that number
    And two letters the wrong way round are counted once every box is full
    And the saying is as they left it after coming back
    And two hints put them right, and it says what the saying is from

  Scenario: Erase takes back the letter just typed in Secret Saying
    Given it is 10 AM on February 2, 2027
    And they open Secret Saying
    Then each tap on Erase takes back the last letter typed, and then stops

  @slow
  Scenario: Every secret saying fits on a phone and a small tablet, and can be solved
    Then all 215 of them fit and can be solved

  @slow
  Scenario: On a tall phone, the small letters and numbers use the room
    Then the letters and numbers are bigger on a tall phone, and still fit
