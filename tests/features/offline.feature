Feature: No signal, and no room

  @can-go-offline
  Scenario: A phone with no room left
    Given the browser lets a test look inside its storage
    And they open the home page
    And the phone is full, and the crossword was never saved
    And they open Little Crossword
    Then a new puzzle still opens from the internet
    When the saved copies can't be reached at all
    And they open Flower Beds
    Then everything still opens from the internet

  @can-go-offline
  Scenario: Opening with no signal
    Given the home page has been opened once, and then the signal goes
    And they open the page again
    Then the app still opens and shows today's three
    And the word search works offline too
    And a puzzle someone made works offline too
    And every one of our games works offline
    And every jigsaw picture works offline

  @can-go-offline
  Scenario: A weak signal is only waited for once
    Given the app is saved for later, and the signal is very weak
    Then the first page still opens, from the saved copy
    And the next pages don't wait at all
    And a page whose files each take a second doesn't wait for them all
    And with a good signal again, a change shows once more
