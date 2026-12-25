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
  Scenario Outline: Solitaire plays the ending itself, turning <cards>
    Given today's Solitaire turns <cards>
    And a game of Solitaire is nearly over
    And it is 10 AM on December 29, 2026
    Then it waits while a card is still face down
    And once every card is face up, the rest go home one after another

    Examples:
      | cards |
      | one   |
      | three |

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

  @tablet
  Scenario: Solitaire, turning three at a time
    Given it is 10 AM on December 29, 2026
    Then Solitaire turns one card at a time until someone chooses three
    And three cards turn over, side by side, and only the top one can be played
    And going round the pile again gives the same threes
    And the game that turns one card is just as it was left
    And following the hints wins the game

  @tablet
  Scenario: Scorpion
    Given it is 10 AM on December 24, 2026
    And they open the home page
    Then it opens in the app with all 52 cards
    And cards that are face down in Scorpion stay a secret
    And a card that can't move says where it goes
    And a card slides over with everything on top of it, and Undo puts them back
    And the last three cards go on the first three columns
    And a hint in Scorpion points the way
    And it remembers the game next time
    And it can be played all the way to a win
    And there is always another game

  Scenario: Scorpion is never one of today's three
    Given it is 10 AM on December 25, 2026
    And they open the home page
    Then Christmas Day has the crossword, Sudoku and a jigsaw
    And it's a choice in the menu, and marked as a hard one

  Scenario: A day's card game stays the same when its rules are tidied up
    Given they open Scorpion
    Then the games of days gone by are still dealt just the same

  Scenario: Scorpion says when there are no more moves
    Given it is 10 AM on December 29, 2026
    And a game of Scorpion has almost run out of moves
    And they open Scorpion
    Then it says so, and Undo goes back

  Scenario: Card games beside rules saved before Scorpion
    Then Solitaire opens for now in place of the new ones

  Scenario: Leaving today's card game for another, and coming back
    Given it is 10 AM on December 29, 2026
    And the phone asks for less motion
    And they open Scorpion
    And they are in the middle of today's Scorpion
    And they tap "Hint"
    Then Undo brings a game back, with its own moves to undo
    And today's game carries on where it was left, even after closing the app

  Scenario: A tap on the card a hint lights up makes the hint's move
    Given it is 10 AM on December 29, 2026
    And the phone asks for less motion
    And they open FreeCell
    Then twenty hints in a row can be taken with one tap each

  Scenario: A card slid somewhere it can't go says so
    Given it is 10 AM on December 29, 2026
    Then in three of the card games, a card that can't go there goes back, and the words say why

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
    And the space where the cards were closes up, and there's nothing to undo
    And animations are off, so there's no confetti
    And the note waits there until a new game is wanted
    And winning an extra one says so, and shares no date

  @slow
  Scenario: Solitaire's hints work on Christmas Day, three cards at a time
    Given the phone asks for less motion
    And it is 10 AM on December 25, 2026
    And they open Solitaire turning three
    Then following the hints finishes it, and they never go round in circles

  Scenario: The last card of Solitaire's pile stays in sight after a touch
    Given it is 10 AM on December 25, 2026
    And they open Solitaire
    Then the last card is in sight, and another touch goes round again

  Scenario: A card game's words are like the other games'
    Given it is 10 AM on December 25, 2026
    And they open Tri Peaks
    Then the hint is in bold, with the card's name in small letters
    And an extra game says today's is kept

  Scenario: With a phone on its side, a card game's buttons are in sight
    Given the screen is 844 by 390
    And it is 10 AM on December 25, 2026
    Then the buttons are in sight in each card game
