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

  Scenario: Each holiday's drawing moves a little under the rainbow
    Then the drawing moves a little on every holiday, and stays under the rainbow
    And with animations off, the holiday's drawing is still

  Scenario: The cat on the hill breathes, and the snowy owl blinks
    Given the cat, the snowy owl, the barbecue and the rocket are out in the garden
    Then each of them has something that moves

  Scenario: The home page rests when nobody is touching it, to save the battery
    Given they have a full garden, in the dark look
    Then nothing out of sight is moving
    When twenty seconds go by without a touch
    Then everything finishes what it was doing and rests
    And it all starts again when they touch the page

  @tablet
  Scenario: The neighbors in Cozy Mystery have faces
    Given it is 12 PM on February 3, 2027
    And they open Cozy Mystery
    Then every neighbor, place and thing has its picture, in any mystery
    And the crosses that a check fills in come one after another
    And a line is drawn through a clue they cross off
    And whoever did it is on the finished note, with the same face as in the grid

  Scenario: Cozy Mystery beside files saved before it had pictures
    Given the drawings for Cozy Mystery don't arrive
    And they open Cozy Mystery
    Then it can still be finished, and says who it was

  @tablet
  Scenario: The seal on a Secret Saying breaks once it's solved
    Given it is 12 PM on February 3, 2027
    And they open Secret Saying
    Then it is sealed, and says nothing of what it means
    When hints solve the saying
    Then the two halves of the seal fall away
    And what it means hangs from the bottom of the saying
    And coming back to the saying, it's open already

  @tablet
  Scenario: Filling a row, a box or all of a number in Sudoku shows it
    Given it is 12 PM on February 3, 2027
    And they open Sudoku
    When they work out every number of the Sudoku
    Then color washes over a row they have just filled
    And the key of a number that's all in steps back with a check
    And a finished Sudoku is a patchwork

  @tablet
  Scenario: Trivia's owl, its stars, and its pile of cards
    Given it is 12 PM on February 3, 2027
    And they open Trivia
    Then for a right answer, a star flies up to the row and the owl hops
    And the answered card slides off, and nothing of it is left behind
    And at a wrong answer, the owl only tilts its head
    And the pile of cards is gone by the last question
    And with animations off, no star flies

  @tablet
  Scenario: The empty squares of a solved Little Crossword come into flower
    Given it is 12 PM on February 3, 2027
    And they open Little Crossword
    Then the empty squares have only faint buds
    And a new clue drops in
    When hints solve the crossword
    Then the buds open one after another
    And coming back to the crossword, they're simply in flower

  @tablet
  Scenario: Words found in the word search have ribbons of their own
    Given it is 12 PM on February 3, 2027
    And they open the word search
    When they spot every word in the grid
    Then the letters stand up under a finger, and a line that's no word fades away
    And each word they find has its own color, on the letters and in the list
    And once all the words are found, the letters left over step back

  @tablet
  Scenario: The sea in Pin the Place has a little life, away from every place
    Given it is 12 PM on February 3, 2027
    And they open Pin the Place
    Then no boat or whale is in the way on the map of the United States
    And a ring opens where a pin goes in, and a thread runs to the place
    And no boat or whale is in the way on the map of the world

  @tablet
  Scenario: A found hidden picture is hung in a frame
    Given it is 12 PM on February 3, 2027
    And they open Hidden Pictures
    When they fill in every square of the picture
    Then it's in a frame that swings a little, and its colors spread from the last square
    And the frame stays inside the page, and off the note
    And coming back to the picture, it hangs still

  @tablet
  Scenario: Planting in Flower Beds turns the earth, and a butterfly visits a finished garden
    Given it is 12 PM on February 3, 2027
    And they open Flower Beds
    When they work out where every flower goes
    Then a few crumbs of earth hop up where they plant one
    And a butterfly comes once it's all planted, and flies off again
    And no butterfly comes to a garden finished before, or with animations off

  @tablet
  Scenario: A patch that fits is stitched in, and a needle hems a finished quilt
    Given it is 12 PM on February 3, 2027
    And they open Word Quilt
    Then stitches go in round a patch that has just found its place
    And a needle goes once round the finished quilt, and leaves its thread
    And coming back to the quilt, the hem is there without the needle
    And a new quilt has no hem yet

  @tablet
  Scenario: Each word found opens a flower on the wreath, and its letters fly to the list
    Given it is 12 PM on February 3, 2027
    And they open Word Wreath
    When they work out every word in the wreath
    Then the first word opens one flower
    And the same word again, or one that's too short, opens nothing
    And the flower is still open after coming back, and a finished wreath is full of them
    And with animations off, no letters fly

  @tablet
  Scenario: An ornament swings when it's hung
    Given it is 12 PM on December 24, 2026
    Then on the tree, an ornament swings from its top
    And on a snowman in January, a button only lands

  @tablet
  Scenario: Everything found in Hide and Seek waves at the end
    Given it is 12 PM on February 3, 2027
    And they open Hide and Seek
    Then finding the last thing sets them all waving, from that one outward

  @tablet
  Scenario: A string that comes free in Untangle hums
    Given it is 12 PM on February 3, 2027
    And they open Untangle
    Then a string hums when it comes free, and no other string does
