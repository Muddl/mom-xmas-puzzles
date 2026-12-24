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

  # Found while writing these: the copy opened first saves its own, older game over the newer one.
  @fail
  Scenario: Going back to another copy of the same game
    Given someone has the crossword open twice
    And they get further in one copy
    When they carry on in the other copy
    Then nothing from the first copy is lost
