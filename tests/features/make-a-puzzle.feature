Feature: Puzzles made for someone
  A word search in someone's own words, with a note inside. The whole puzzle is in the link.

  @tablet @android
  Scenario: Making a puzzle for someone
    Given the phone can share
    And they open the home page
    Then the name on this device is already filled in
    And it says what's missing
    And it says which word won't work, and why
    And the Return key goes on to the next word
    When they open the page again
    Then nothing they typed is lost
    And the puzzle is sent as a link with everything inside
    And it arrives in an envelope, with no welcome in the way
    And opening it shows the grid, with every word in it just once
    And a hint helps, and the puzzle keeps its place
    And the note comes out at the end, just as it was written
    And it grows a flower, and leaves the word search of the day alone
    And they can make one too, starting empty

  Scenario: Sending a puzzle from a computer that can't share, and trying it first
    Given the computer can copy but not share
    And they open Make a puzzle
    Then the link is copied instead
    And trying the puzzle opens it as the other person will see it, and coming back keeps the words
    And playing it to the end goes back to sending it as well
    And on someone else's phone the same link says it was sent

  Scenario: A long note keeps the link in one piece
    Then however long the note is, the link has no long stretch that Messages would cut
    And long links sent before this still open

  Scenario: A link that got damaged on the way
    Then every damaged link says kindly that it got cut off
    And a note is only ever words, whatever is in it
    And an old word search left from before an update says to try again

  Scenario: Links already sent keep opening the same grid
    Given they open a link sent some time ago
    And they tap "Open it"
    Then the grid is the same, letter for letter

  Scenario: Words of all kinds fit together
    Given they open Make a puzzle
    Then ordinary words fit together quickly, and hard ones never leave it stuck

  Scenario: Someone's pick on the home page
    Given there is no pick
    And it is 8 AM on January 4, 2027
    And they open the home page
    Then the home page leaves the pick out
    When there are picks for different days, and some with mistakes in them
    And they open the home page
    Then a pick shows from its first day
    And a newer pick takes its place, and goes away after its days
    And the pick opens here, and the home page knows when it's finished
    And nobody can pass off a link of their own as a pick
    And nobody can open one early as a pick
    And a pick can be a game from the list instead
    And that game opens on what to know first, then the website
    And saying it's finished shows on the home page, and a flower grows
    And the day after, that game is gone from the top but still in its menu
    And every pick in the real list can be opened

  Scenario: Putting a pick on the home page, from a phone
    Given it is 8 AM on January 4, 2027
    Then the page for sending a puzzle never mentions picks
    And the page for making a pick asks for a sensible number of days
    And it copies the whole file, and says what to do with it
    And once that's pasted in, the pick is on the home page that day only
