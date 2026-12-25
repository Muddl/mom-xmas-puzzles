Feature: The first visit
  The welcome asks what to call someone, shows how it works, and never comes back by itself.

  @first-visit
  Scenario Outline: The welcome in the <look>
    Given it is a morning with the <look>
    And the app is on the Home Screen
    And they open the home page
    Then the welcome opens by itself the first time
    And it asks for a name without assuming one, and no keyboard pops up
    And the greeting uses the name they type
    And three short notes say how it works
    And “Let’s play” shows the puzzles
    And next time it remembers the name and goes straight in

    Examples:
      | look           |
      | Christmas look |
      | everyday look  |

  @tablet @android @first-visit
  Scenario: The first visit, in motion
    Given the app is on the Home Screen
    And someone is watching everything that moves
    And they open the home page
    Then the page puts itself together, then the welcome slides up
    And the page behind says hello while the name is typed
    And the next step slides in
    And a little confetti starts things off, and cleans up after itself
    And the next visit opens without any of that

  @first-visit
  Scenario: The first visit with Reduce Motion on
    Given the phone asks for less motion
    And the app is on the Home Screen
    And they open the home page
    Then the welcome has the same steps, with nothing moving

  @first-visit
  Scenario: Skipping the welcome
    Given the app is on the Home Screen
    And they open the home page
    Then tapping beside it goes straight to the puzzles, with a greeting that needs no name
    And it doesn't come back by itself
    And continuing with no name is fine too

  @first-visit
  Scenario: Welcome in Safari
    Given they open the home page
    Then in Safari, the Home Screen steps come first
    And “Not now” is the one way on, and leads to the welcome

  @first-visit
  Scenario: Leaving Safari after installing
    Given they open the home page
    Then tapping beside the steps puts them away without asking for a name in Safari too
    And coming back in Safari brings the welcome there

  @first-visit
  Scenario: The name in the games
    Then the name they chose is known in the games

  @first-visit
  Scenario: Welcome with large text and a long name
    Given it is 10 AM on December 24, 2026
    And the app is on the Home Screen
    And the screen is 320 by 568
    And they open the home page
    Then the name step fits a small phone
    And so do the notes, and the longest name
