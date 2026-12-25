Feature: The Petal Shop
  Finished puzzles earn petals, and petals buy things for the garden.

  @tablet
  Scenario: Earning petals, and the first thing from the shop
    Then before anything is finished, it says how to earn some
    And finishing one of today's three earns two
    And finishing any other puzzle earns one
    And looking at a finished puzzle again earns nothing more
    And another day's puzzles add to them
    And the shop is one tap away
    And the shop shows a birdbath in the garden before anything is spent
    And after they get it, it's theirs
    And something that costs more says how many petals are left to earn, with nothing to press
    And the birdbath stands on the hill at the bottom of the home page

  Scenario: Putting things out and away
    Given they have petals from a week of puzzles
    And they open the Petal Shop
    Then any number of things fit in the garden
    And a thing put away is still theirs, and costs nothing to put back
    And there's only one rainbow at a time
    And the home page wears the rainbow, and the garden has both things
    And the backs of the cards change in the card games and in Picture Pairs
    And chosen confetti comes down, right away and after a puzzle
    And everything can go back to how it was

  Scenario: A day's petals are fair
    Then the first three still earned two each after asking for three more
    And eight petals is the most in a day, and the note doesn't mention petals after that
    And a new day starts again, and yesterday's stay
    And a missed week takes nothing away and isn't mentioned

  Scenario: The day's pick earns two, and taking back a tap can't earn more
    Given it is noon on an ordinary day in March
    And they open the home page
    And a game on another website is Wade's pick
    And they open the home page
    And the pick has been opened
    And they open the page again
    Then saying it's finished earns two
    And taking it back and saying so again is still two

  Scenario: Someone who has played for a while starts with petals
    Then they have a petal for each puzzle finished before, up to eight a day

  Scenario: The shop moves to another device
    Given they have a birdbath from the shop
    And they open Moving to another device
    Then an empty device gets the shop just as it was
    And bringing it in a second time changes nothing
    And when both spent the same petals, both things stay and nobody owes any
    And a made-up copy can't bring in anything odd

  Scenario: Damaged or unknown things in the shop's memory do no harm
    Then the garden and the shop still open, whatever was saved

  Scenario: The shop beside files saved before it
    Then an older home page works without the shop's file
    And the shop works beside an older daily.js and garden.js

  @tablet
  Scenario: The shop fits, with large text and on its side
    Given they have been playing for a while
    And they open the Petal Shop
    Then the shop fits on four kinds of screen

  Scenario: Something is in season every day of the year, and it always comes back
    Given it is noon in the Petal Shop
    And they open the Petal Shop
    Then each thing is drawn, with a name and a price of its own
    And something is in season every day for four years, and all of it comes back

  @tablet
  Scenario: Something from a holiday is kept when the holiday is over
    Then on Halloween there's a ghost, and it says when it goes and that it comes back
    And on the last evening the jack-o’-lantern is still there
    And past midnight, tapping its button on a page left open does no harm
    And the ghost is still theirs, to put away and take out
    And the jack-o’-lantern is back the next year, at the same price

  Scenario: Everything in the garden can be seen, seven at a time
    Then any seven stand apart from each other, on the hill
    And an eighth takes the place of the one that's been out longest, and says so

  @tablet
  Scenario: Everything in the garden and the shop looks right together
    Then seven things stand clear of the cottage, and the flowers hide no more than their feet
    And they stay there with very large text
    And the pinwheel turns, and stops with animations off
    And the grass is green on every holiday, in light and dark
    And the moon is only out in dark colors
    And no name in the shop breaks in the middle of a word
    And beside an older list of things, they still stand apart in the shop
    And a patterned back is left plain in Picture Pairs, and the usual one keeps its picture

  Scenario: On a wide screen, today's three stops above the list at the bottom
    Given the screen is 1280 by 800
    Then today's three stay in view on the way down
    And at the bottom, nothing covers Options

  Scenario: A card turns over, and is plain to see afterward
    Given they use the cards with tulips on the back
    And they open Solitaire
    Then a card's own back narrows away
    And only its face is left afterward

  @tablet
  Scenario: Petals open out when something is right, and only then
    Given someone is counting each burst of petals
    And they open Trivia
    Then a right answer in Trivia opens a burst of petals
    And a wrong answer brings none
    And a pair in Picture Pairs opens one too

  @tablet
  Scenario: The garden comes up as you reach it, and a new tick lands
    Then the flowers wait while they're out of sight
    And every flower comes up once it's in sight
    And nothing lands on a page that's only opened again
    And the tick for a puzzle just finished lands, once
    And with animations off, the flowers are simply there

  Scenario: Something new lands on the hill, and the petals count down
    Given they have sixteen petals
    And they open the Petal Shop
    Then the number of petals counts down and stops where it should
    And the new thing stays on the hill
