Feature: Word Quilt and Word Wreath

  @tablet
  Scenario: Word Quilt
    Given it is the morning of December 26, with the finished quilt known
    And the phone can share
    And they open the home page
    And they open Word Quilt from the "Words" menu
    Then a few letters are already in place, and it all fits on the screen
    And green and gold tell the truth
    And tapping two letters swaps them
    And so does dragging one onto the other
    And a letter in its place stays there
    And the quilt is as they left it after coming back
    And the last swap finishes it

  Scenario Outline: Every quilt is made of real words <season>
    Given it is a day for quilts <season>, with every word they can use to hand
    And Word Quilt is already finished for today
    And they open Word Quilt
    Then twenty-five quilts are all different, and made of real words

    Examples:
      | season       |
      | at Christmas |
      | all year     |

  @tablet
  Scenario: Word Wreath
    Given it is 10 AM on December 26, 2026
    And the phone can share
    And they open the home page
    And they open Word Wreath from the "Words" menu
    Then there are six letters, and the words to find as empty boxes, all on one screen
    And tapping letters and Done finds a word
    And so does sliding from letter to letter
    And the same word again, and letters that aren't a word, are told apart kindly
    And “Mix” moves the letters, and keeps them all
    And the wreath is as they left it after coming back
    And a hint gives the next letter, and the last word finishes it

  Scenario: Word Wreath takes a real word that isn't on the list as an extra, and works from a keyboard
    Given it is 10 AM on February 2, 2027
    And they open Word Wreath
    Then typing a real word that isn't on the list counts it as an extra

  Scenario: Word Quilt and Word Wreath have a holiday's own words
    Given it is 10 AM on February 2, 2027
    And they open Word Quilt
    Then each holiday has its own words in both

  Scenario: Every wreath can be made from its letters
    Then every word in every wreath can be made from its six letters

  Scenario: On a small phone, Word Wreath and Secret Saying say how to start until the first move
    Given the screen is 375 by 553
    And it is 10 AM on February 2, 2027
    And they open Word Wreath
    Then Word Wreath says how to start
    When they tap "Give me a hint"
    Then the words about starting are gone
    When they open the page again
    Then they are still gone
    When they open Secret Saying
    Then Secret Saying says how to start
    When they tap "Give me a hint"
    Then those words go too
    When the screen is 390 by 797
    Then a taller phone has room to say how it works all the time
