Feature: Small movements
  Finishing something feels good. The movements end, and they're never in the way.

  Background:
    Given it is 12 PM on March 3, 2027
    And a note is kept of everything that moves

  @tablet
  Scenario: A new game of cards is dealt out, and one on the go isn't
    Then every card game is dealt out in about a second
    And a touch in the middle of the deal still counts
    And a real tap during the deal lands on the card that belongs under the finger
    And a game already begun is just there
    And with animations off, so is a new one

  Scenario: The last card home is a small occasion
    Given they are back at a game of Solitaire they have just won
    Then there are petals for the suit, and the four kings bow
    And every card ends up square on its pile
    And coming back to it doesn't start it over

  @tablet
  Scenario: The last move of a puzzle spreads across the board
    Then finishing Word Quilt spreads out from the last patch
    And finishing Picture Pairs spreads out from the last pair

  Scenario: Two matching tiles meet and are gone, and the next tap doesn't wait
    Given they open Matching Tiles
    When they match three pairs without waiting
    Then all three pairs are gone

  Scenario: A light passes over a finished jigsaw
    Given they open the jigsaw
    Then no light passes over it yet
    When they put in every piece
    Then a light passes over it
    And with animations off, no light does

  @tablet
  Scenario: The hill is never quite still, unless animations are off
    Given they have a full garden, in the dark look
    Then there is smoke, a breeze, wings, stars and the sun
    And nothing leans off the side of the page
    And one switch stops it all
