Feature: Sudoku

  @slow
  Scenario: Every sudoku has one answer, and never needs a guess
    Then in every level, each has one answer and can be worked out

  @tablet @android
  Scenario: Sudoku
    Given it is 10 AM on December 26, 2026
    And the phone can share
    And they open the home page
    And they open Sudoku from the "Trivia and logic" menu
    Then tapping a square and then a number fills it in
    And the numbers it came with stay put
    And two of the same in a line show at once, and one can be erased
    And notes keep small numbers in a square, and tidy themselves
    And a hint points to a certain square and says why
    And the sudoku is as they left it after coming back
    And the last number finishes it
    And the other levels have puzzles of their own, still to do

  Scenario: Hints alone can finish the hardest sudoku
    Given it is 10 AM on March 3, 2027
    And they open Sudoku on Harder
    Then following the hints one at a time fills it in

  Scenario: Tapping the chosen Sudoku square again keeps it chosen
    Given it is 10 AM on December 24, 2026
    And they open Sudoku
    Then a square tapped twice still takes a number

  Scenario: Any level of Sudoku counts for today, and the level is remembered
    Given it is 10 AM on February 2, 2027
    And they open Sudoku
    Then Sudoku opens on the level played last
    And finishing Medium marks Sudoku finished on the home page
    And Gentle can be picked again

  Scenario: A sudoku hint is for a number, not a small note
    Given they open Sudoku
    And they tap "Notes"
    And they tap "Hint"
    Then the hint turns notes off, and the number it names fills the square

  Scenario: Sudoku's small notes grow with the text
    Then the small notes are easy to read, and bigger when the phone's text is
