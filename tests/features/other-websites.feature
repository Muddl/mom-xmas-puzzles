Feature: Games on other websites

  @tablet
  Scenario Outline: Which games open another website, in the <look>
    Given the page is wearing the <look>
    And they open the home page
    Then every outside game names its website, and our own don't
    And today's three are all our own

    Examples:
      | look           |
      | Christmas look |
      | everyday look  |

  @tablet
  Scenario: Going to an outside game and back
    Given they open the home page
    Then the game opens on its own page, and the menu is still there afterwards

  @tablet
  Scenario: Tapping an outside game with no signal
    Given they open the home page
    Then the app says there's no signal, and offers the games that still work

  @tablet
  Scenario: A puzzle on another website
    Given it is 10 AM on December 24, 2026
    And they open the home page
    Then there's nothing extra to tap until the game has been opened
    And after that there's a button to say it's finished
    And a tap by mistake can be taken back
    And it's remembered that day, and forgotten the next
