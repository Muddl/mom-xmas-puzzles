Feature: Trivia

  Scenario: New Year's Eve asks its own trivia
    Given it is 10 AM on December 31, 2026
    And they open the home page
    Then today's three start with Trivia
    When it is 10 AM on December 24, 2026
    And they open the home page
    Then today's three start with Christmas Trivia

  @tablet
  Scenario: Trivia
    Given they know the answers
    And it is 10 AM on December 26, 2026
    And the phone can share
    And they open the home page
    And they open Christmas Trivia from the "Christmas" menu
    Then it opens on the first of seven questions, with four answers
    And a right answer turns green, and all of it fits on the screen
    And changing their mind afterwards doesn't count
    And a wrong answer shows the right one
    And coming back goes on with the next question
    And the end says how many were right, and can be shared
    And the home page knows it's finished

  Scenario: The longest trivia questions fit on a small tablet held sideways
    Given the screen is 960 by 600
    And they open Trivia
    Then every question and its answers fit

  @slow
  Scenario: Every trivia question is asked before one comes round again
    Then every line has a question and four different answers
    And none is asked again until they've all had a turn, at Christmas and all year

  Scenario: The newer questions and places wait until after Christmas Day, so nobody's puzzle changes
    Then on Christmas Eve and Christmas Day only the older ones are asked, and the newer ones join in afterwards

  @slow
  Scenario: Every holiday has trivia and a secret saying of its own
    Then each holiday has seven good questions, none of them asked anywhere else
    When they open Trivia
    Then each asks its own seven questions on the day, and has its own saying
    And an extra round, and the day before, are from the usual list

  Scenario: Trivia fits a tablet held sideways, whatever bars the browser shows
    Given it is 10 AM on December 25, 2026
    Then trivia fits at six heights, from the whole screen down to one with every bar showing
