Feature: Today's puzzle for everyone
  The same for the whole family each day, and remembered only on each person's own device.

  Scenario: A finished puzzle leads on to another of ours
    Given it is 10 AM on February 2, 2027
    And they open Trivia
    Then each of our other games is offered once, and then there are no more
    And the ones offered are of different kinds, as long as there are any

  @tablet @slow
  Scenario: Two people get the same puzzles
    Given a brother has a computer in Los Angeles
    And it is 9 PM on December 26, 2026
    Then every daily puzzle is the same on both, all day
    And the three at the top are the same too
    When the brother puts his computer away
    And it is 9 AM on December 27, 2026
    Then every daily puzzle is different from yesterday's

  @tablet
  Scenario Outline: Finishing today's puzzle, in the <look>
    Given the phone can share, on a day with the <look>
    And they open the jigsaw
    Then finishing the jigsaw shows a note, with a little confetti
    And sharing sends the result, the date and the link, but no name
    And the note is still there later that day, without the confetti
    And the menus say it's finished
    And the next day starts fresh

    Examples:
      | look           |
      | Christmas look |
      | everyday look  |

  @tablet
  Scenario: Finishing today's three
    Given it is 10 AM on December 25, 2026
    And they open the home page
    And they remember today's three
    And they open the jigsaw
    Then a finished puzzle offers the next of the three
    And the home page shows which is finished, and keeps the others ready
    And with all three finished, it says so and offers three more
    And those three are different ones
    And once everything is finished, the page still opens

  @tablet
  Scenario: Coming back to a game left halfway
    Given it is 10 AM on December 24, 2026
    And they open the home page
    And they open Christmas Word Search from today's three
    And they tap "Hint"
    Then the button offers to carry on, and only on that one
    And the next time that puzzle comes, it's a new one

  @tablet @android
  Scenario: A garden that grows with every day of puzzles
    Given they are looking at the garden
    And it is 10 AM on December 30, 2026
    And they open the home page
    Then the garden is bare grass before the first puzzle is finished
    And finishing one grows a flower
    And taking it back takes the flower away
    And one of our own games grows one too, even when the home page isn't opened that day
    And the garden shows this month, with a flower on the right day
    And the garden shows the month before too

  @tablet
  Scenario Outline: Going back to today's <game>
    Given they are playing the <game>
    Then today's puzzle is one tap away from an extra one
    And today's puzzle is as they left it
    And the next extra one is a different one

    Examples:
      | game             |
      | the word search  |
      | Flower Beds      |
      | Little Crossword |
      | Word Quilt       |
      | Word Wreath      |
      | Secret Saying    |
      | Pin the Place    |
      | Sudoku           |
      | Hide and Seek    |
      | Picture Pairs    |
      | Untangle         |
      | Calendar Blocks  |
      | Cozy Mystery     |
      | Trivia           |
      | Hidden Pictures  |

  Scenario: A double tap on the last move doesn't skip the note
    Given it is 10 AM on February 2, 2027
    Then in Trivia, the second touch doesn't start new questions or answer one
    And the second touch doesn't press the note's button either, wherever it lands
