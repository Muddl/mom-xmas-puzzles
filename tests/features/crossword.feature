Feature: Little Crossword

  @tablet
  Scenario: Little Crossword
    Given the phone can share
    And it is 10 AM on December 28, 2026
    And they open the home page
    And they open Little Crossword from the "Words" menu
    Then the whole crossword game is on the screen
    And letters go in one after another
    And each letter is big, and inside its square
    And a hint finds a wrong letter first
    And then a hint fills one in
    And Erase takes a letter out
    When they remember the letters so far
    And they open the page again
    Then the letters are just as they left them
    And typing on a keyboard finishes it
    When they open the page again
    Then the note about the crossword is still there when they come back
    And there is always another crossword

  Scenario: Every word in the crossword is ready to use
    Then each is three to five capital letters, with a clue that doesn't give it away

  Scenario: An answer in the crossword stays away for two weeks
    Then over twenty days, no answer comes back within two weeks

  Scenario: A Christmas clue in the crossword stays away for days
    Then through December, a clue stays away for days once it's been used

  Scenario: A holiday has its own words in the crossword
    Given it is 10 AM on February 2, 2027
    And they open Little Crossword
    Then every holiday has some words, ready to use
    And each holiday uses some of its own words on the day

  Scenario: Typing over a wrong word in the crossword goes along it
    Given it is 10 AM on December 24, 2026
    And they open Little Crossword
    Then each letter lands in the next square of the same word
    And the buttons stay where they are when a hint speaks, on a phone with the room

  Scenario Outline: Every crossword can be solved from its clues <season>
    Given it is a day for crosswords <season>
    And Little Crossword is already finished for today
    And they open Little Crossword
    Then six in a row can be solved, with every word crossing and none used twice

    Examples:
      | season       |
      | at Christmas |
      | in spring    |

  Scenario: Every letter key is in sight in the crossword on the smallest iPhones
    Given it is 10 AM on December 25, 2026
    Then every key is in sight on two sizes of small iPhone
