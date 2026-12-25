@accessibility
Feature: Everyone can use it
  People who use a screen reader, a keyboard or larger text, or have trouble seeing or tapping.
  The rules are WCAG 2.2, A and AA, as far as a computer can check them. The rest is what those rules can't see.

  Scenario Outline: With the <look> look and <colors> colors, <what> follows the rules
    Given it is <time of year>, with <colors> colors
    Then <what> follows the rules

    Examples: Every page
      | what       | look      | time of year             | colors |
      | every page | Christmas | Christmas Eve            | light  |
      | every page | Christmas | Christmas Eve            | dark   |
      | every page | everyday  | an ordinary day in March | light  |
      | every page | everyday  | an ordinary day in March | dark   |

    Examples: Menus, and everything else that slides up
      | what                      | look      | time of year             | colors |
      | everything that slides up | Christmas | Christmas Eve            | light  |
      | everything that slides up | Christmas | Christmas Eve            | dark   |
      | everything that slides up | everyday  | an ordinary day in March | light  |
      | everything that slides up | everyday  | an ordinary day in March | dark   |

    Examples: Games being played, and finished
      | what                             | look      | time of year             | colors |
      | every game, played and finished, | Christmas | Christmas Eve            | light  |
      | every game, played and finished, | Christmas | Christmas Eve            | dark   |
      | every game, played and finished, | everyday  | an ordinary day in March | light  |
      | every game, played and finished, | everyday  | an ordinary day in March | dark   |

    Examples: How to play
      | what                      | look      | time of year             | colors |
      | how to play in every game | Christmas | Christmas Eve            | light  |
      | how to play in every game | Christmas | Christmas Eve            | dark   |
      | how to play in every game | everyday  | an ordinary day in March | light  |
      | how to play in every game | everyday  | an ordinary day in March | dark   |

  Scenario: Every holiday's colors can be read
    Then the home page follows the rules on every holiday, in light and dark colors

  Scenario: The shop's colors can be read, all year
    Then the shop follows the rules on every holiday and in every season

  Scenario: Everyone can use the shop
    Then the shop follows the rules, with things to get, too dear, and in use

  Scenario: Everyone can move to another device
    Then moving to another device follows the rules at every step

  Scenario: Buttons are big enough for a thumb
    Given it is an ordinary day in March, with light colors
    Then no page has a button smaller than a thumb

  Scenario: Everything can be reached and seen from a keyboard
    Given it is an ordinary day in March, with light colors
    Then the Tab key reaches the buttons on every page, and shows where it is

  Scenario: A sheet keeps the keyboard inside, and gives its place back
    Given it is an ordinary day in March, with light colors
    When they open Options from the keyboard
    Then the Tab key stays in the sheet
    And the Escape key closes it, and goes back to the button

  Scenario: Nothing runs off the side on a narrow screen, or with more room between letters
    Given it is an ordinary day in March, with light colors
    And the screen is 320 by 640
    Then no page runs off the side, even with more room between letters

  Scenario: Nothing moves for people who asked their phone for less motion
    Given it is Christmas Eve, with light colors
    Then nothing on any page moves
