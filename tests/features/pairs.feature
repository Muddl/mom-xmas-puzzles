Feature: Picture Pairs

  @tablet @android
  Scenario: Picture Pairs
    Given it is 10 AM on February 2, 2027
    And the phone can share
    And they open the home page
    And they open Picture Pairs from the "Just for fun" menu
    Then there are twenty cards, all face down, and all on the screen
    And a peek shows them all for a moment
    And two cards that don't match turn back over
    And two cards that match stay, and are still there after coming back
    And finding all the pairs finishes the game
    And another kind of puzzle is one tap away

  Scenario: Picture Pairs has a holiday's own pictures
    Then Christmas and other holidays have their own pictures on the cards

  Scenario: Picture Pairs keeps up with quick taps
    Given they open Picture Pairs
    Then tapping quickly through every card never leaves one stuck
