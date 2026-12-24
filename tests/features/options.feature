Feature: Options
  The name, the little animations, and light or dark colors.

  Scenario: Changing the name
    Given they open the home page
    Then the name can be changed in Options
    And “How it works” is there to read again

  Scenario Outline: Animations in the <look>
    Given the season has the <look>
    And they open the home page
    Then snowflakes or petals drift by
    And they never get in the way of a tap
    And one switch in Options stops everything
    And it stays off next time
    And the animations can be turned back on

    Examples:
      | look           |
      | Christmas look |
      | everyday look  |

  Scenario: With the phone's Reduce Motion on
    Given the phone asks for less motion
    And they open the home page
    Then animations start off
    And they can still be switched on in Options

  # Playwright's own switch for this darkens every page, so this starts a browser with Chrome's real setting, on a device in dark mode.
  @android
  Scenario: Chrome's setting to darken websites leaves the colors alone
    Then the pages stay light in Chrome, even when it darkens websites

  Scenario: The same small movements in every game, and none with animations off
    Given it is 10 AM on December 26, 2026
    Then every game makes the same small movements, and none when animations are off

  Scenario: No two movements in the styles share a name
    Then every movement has a name of its own

  @tablet @android
  Scenario: Dark colors
    Given it is 7 PM on February 2, 2027
    And they open the home page
    Then the app is light until someone picks otherwise
    And picking Dark in Options changes the page at once
    And every game is dark too
    And Christmas has dark colors of its own
    And picking Light changes it back

  Scenario: Colors that follow the phone
    Given the phone is in dark mode
    And they open the home page
    Then a dark phone doesn't change the app by itself
    And “Same as phone” makes it dark on a dark phone
    And it turns light again when the phone does

  Scenario: A dark page never flashes light first
    Then it's dark before the rest of the page has loaded

  Scenario: The page of pieces
    Given they open the page of pieces
    Then it shows the shared pieces, and can switch between the looks
    And the page can put on any holiday, and take it off again
    And none of that changes the app itself
