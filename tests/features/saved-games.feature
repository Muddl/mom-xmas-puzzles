Feature: A game left halfway is still there
  Nobody should lose their place, whatever happens in between.

  Scenario Outline: <game>, after <what happens>
    Given someone is halfway through the <game>
    When <what happens>
    Then the <game> is just as they left it

    Examples:
      | game      | what happens                      |
      | crossword | they close it and open it again   |
      | crossword | the signal goes                   |
      | crossword | they fly to California            |
      | crossword | they switch to dark colors        |
      | jigsaw    | they close it and open it again   |
      | jigsaw    | the signal goes                   |
      | jigsaw    | they fly to California            |
      | jigsaw    | they turn the phone sideways      |

  Scenario: The same game open twice keeps what was done in both
    Given it is 10 AM on February 2, 2027
    And they have Little Crossword open twice
    And they get further in the second copy, with the first out of sight
    When they go back to the first copy
    Then it shows what was done in the second, and they can carry on
    And it stays as it is when nothing else changed
    And a page Safari kept in memory catches up too, on swiping back to it
