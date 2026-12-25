Feature: How to play
  Every game of ours has a guide, a tap away.

  Scenario: How to play talks about the hunt on the day of one
    Given it is 10 AM on December 25, 2026
    And they open Hide and Seek
    And they tap "How to play"
    Then the guide says ten candy canes are hiding
    When it is 10 AM on December 26, 2026
    And they open Hide and Seek
    And they tap "How to play"
    Then the guide talks about the things on the list

  @tablet @android @timeout:240000
  Scenario: Every game of ours says how to play
    Then every guide has a few short steps and a drawing, and names buttons that are really there

  Scenario: Reading how to play leaves the game as it was
    Given they open Little Crossword
    Then typing with the guide open doesn't reach the crossword behind it
    And the Escape key, or a tap beside it, puts the guide away

  @timeout:240000
  Scenario: How to play on a small phone with large text
    Given the screen is 320 by 568
    Then in every game, both buttons share a line and the guide fits

  Scenario: How to play in a puzzle someone sent
    Then the guide says how a word search goes
    And there's no guide where there's nothing to play
