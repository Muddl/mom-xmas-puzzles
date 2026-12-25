Feature: The word search

  @tablet
  Scenario: Christmas word search
    Given it is 10 AM on December 24, 2026
    And they open the home page
    Then the Christmas word search is one of today's three on Christmas Eve, and opens in the app
    And sliding across a word finds it
    And tapping the first and last letters works too
    When they open the page again
    Then the words they found are still marked
    And the hint circles a first letter
    And finding every word says Merry Christmas
    And the result to share shows which word needed the hint
    And there is always another word search
    And the link at the top goes back

  Scenario Outline: The word search is a fair challenge <season>
    Given it is an ordinary morning for word searches, <season>
    And the word search is already finished for today
    And they open the word search
    Then in sixty word searches, every word is there once, in all directions, and the words cross

    Examples:
      | season       |
      | at Christmas |
      | all year     |

  Scenario: No rude words by accident
    Then no rude word shows on the days that once had one
    And none hides inside a word on the list, which could then never be used

  Scenario: Christmas words in the word search take turns
    Then through December, a word stays away for days once it's been used

  @tablet
  Scenario: The word search after Christmas
    Given it is 10 AM on December 24, 2026
    And they open the home page
    Then at Christmas there's only the Christmas one
    When it is 10 AM on February 2, 2027
    And they open the page again
    Then the word search now has an everyday theme
    And it can be finished and shared like the others
    And another day has another theme

  Scenario: A word search saved before they got harder
    Given it is 10 AM on December 24, 2026
    And an older word search is half done
    And they open the word search
    Then it starts the new puzzle fresh, with no stray marks

  Scenario: A second hint in the word search shows where the word ends
    Given it is 10 AM on December 24, 2026
    And they open the word search
    Then the first hint circles where a word starts, and marks it in the list
    And the second hint circles its last letter too, and tapping both finds it

  Scenario: A word search hint says which word it is
    Given it is 10 AM on December 26, 2026
    And they open the word search
    Then the line at the top says the puzzle is the same for everyone
    When they tap "Hint"
    Then the line says which word starts there
    When they tap "Hint"
    Then the line goes back once the word is found
    And a screen reader isn't told the same line again with every word
