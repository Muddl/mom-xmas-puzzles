Feature: Card games

  @tablet
  Scenario: FreeCell
    Given it is 10 AM on December 24, 2026
    And they open the home page
    Then FreeCell opens in the app with all 52 cards
    And tapping a card moves it where it can go
    And Undo takes the move back
    And the hint points at a card that can move
    And sliding a card moves it too
    And FreeCell remembers the game next time
    And FreeCell can be played all the way to a win
    And there is always another game of FreeCell

  @tablet
  Scenario: Solitaire plays the ending itself
    Given it is 10 AM on December 29, 2026
    And a game of Solitaire is nearly over
    And they open Solitaire
    Then it waits while a card is still face down
    And once every card is face up, the rest go home one after another

  @tablet
  Scenario: Solitaire
    Given it is 10 AM on December 24, 2026
    And they open the home page
    Then Solitaire opens in the app with all 52 cards
    And tapping the pile turns over a card, and Undo puts it back
    And the hint points the way
    And face-down cards stay a secret
    And the pile can be gone through again and again
    And Solitaire remembers the game next time
    And Solitaire can be played all the way to a win
    And there is always another game of Solitaire

  Scenario: Card games on a phone
    Given it is 10 AM on December 24, 2026
    Then in every card game, Undo and Hint are on the screen

  @android @sharp-android-tablet
  Scenario Outline: Card games on a <size> Android tablet
    Given the Android tablet is a <size> one
    Then every card game fits, held either way

    Examples:
      | size   |
      | small  |
      | medium |
      | large  |

  @tablet
  Scenario: Tri Peaks
    Given it is 10 AM on December 24, 2026
    And they open Tri Peaks
    Then it starts with three mountains and a card to match
    And a card that doesn’t match stays put, and says what to look for
    And a card can be turned over, and Undo turns it back
    And the hint points at a card that matches
    And Tri Peaks can be played all the way to a win

  @tablet
  Scenario: A card game already under way
    Given it is 10 AM on December 24, 2026
    And they open Tri Peaks
    And a card game was left halfway before every day had its own
    And they open the page again
    Then it is still there after the update
    And today's game is one tap away, and Undo brings the old one back

  @tablet
  Scenario: Winning a card game
    Given the phone can share the result
    And the phone asks for less motion
    And it is 10 AM on December 24, 2026
    And they open Tri Peaks
    Then the result counts the moves and hints
    And animations are off, so there's no confetti
    And the note waits there until a new game is wanted
    And winning an extra one says so, and shares no date
