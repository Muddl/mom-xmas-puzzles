Feature: Cozy Mystery

  @slow
  Scenario: Every mystery has one answer, and hints that reach it
    Then forty mysteries through the year each have one answer, and the hints get there

  Scenario: The same mystery doesn't come round for weeks
    Then forty-five days in a row ask something different

  Scenario: A holiday has a mystery of its own
    Then Halloween, Thanksgiving and Mother's Day each ask their own

  @tablet @android
  Scenario: Cozy Mystery
    Given it is 10 AM on February 2, 2027
    And the phone can share
    And they open the home page
    And they open Cozy Mystery from the "Trivia and logic" menu
    Then one tap is a cross, two a check, and three clears it
    And a clue can be crossed off, and it's all there after coming back
    And when it's filled in but not quite right, it says which clue doesn't fit
    And a hint finds the mark that's wrong
    And once that's put right, it says who did it

  Scenario: Cozy Mystery's hints and its ending are in sight on a small phone
    Then on three sizes of phone, the hints and the ending are in sight
