Feature: Menus, favorites and asking for a puzzle

  @tablet
  Scenario: Surprise me
    Given it is 10 AM on May 20, 2027
    And they open the home page
    Then the button opens one of our own games, never another website
    And each time it's one that hasn't been opened today
    And with every one opened, it picks one that isn't finished
    And with every one finished, it still opens one
    And the button works again after going back

  @tablet
  Scenario: Menus
    Given they open the home page
    Then tapping a menu slides up its puzzles
    And “Done” puts it away
    When they open the "Pictures and places" menu
    Then pulling the menu down puts it away
    When they open the "Trivia and logic" menu
    Then tapping outside the menu puts it away

  @tablet
  Scenario: Opening a puzzle
    Given it is 9 AM on January 5, 2027
    And they open the home page
    Then each of today's three opens the puzzle it names
    And a puzzle on another website opens in a new tab
    And in every menu, each puzzle has a picture and the right link

  Scenario: A drawing that isn't there
    Given some puzzles name a drawing that doesn't exist, and some use an emoji
    And they open the home page
    And they open the "Words" menu
    Then it shows a puzzle piece, never the name itself, and emoji still work

  @tablet
  Scenario: Favorites
    Given it is 10 AM on February 2, 2027
    And they open the home page
    Then tapping a heart saves the puzzle
    When they open the page again
    Then the puzzle is waiting in favorites
    And tapping the heart again removes it

  Scenario: Asking for a puzzle
    Given they open the home page
    Then asking in plain words makes a text message to send
    And a link offers to add it, with a name filled in
    And the new puzzle goes straight into their favorites
    When they open the page again
    Then the new puzzle is still there
    And a puzzle the app already has isn't added twice

  Scenario: Something not working? writes a text that says which phone it is
    Given it's an iPhone, in Chrome
    And they open the home page
    And the text message is kept instead of sent
    And they tap "Options"
    Then the text says it's an iPhone in Chrome, and asks what happened

  Scenario: Something not working? on an Android tablet lets them pick how to send it
    Given it's an Android tablet, in Chrome, that can share
    And they open the home page
    And they tap "Options"
    Then the words say it's Android in Chrome, and go wherever they pick

  @tablet
  Scenario: Favorites are the first row of games
    Given it is 10 AM on February 2, 2027
    And they open the home page
    Then the page behind a menu stays where it was as favorites come and go
    And favorites are in the order they were picked

  Scenario: Other websites are listed once
    Given it is 10 AM on February 2, 2027
    And they open the home page
    Then the other websites are together, kind by kind, with a word about ads first

  @tablet @android @first-visit @android-tablet
  Scenario: Asking for a puzzle without Messages
    Given it's an Android tablet that knows them, and can share
    And they open the home page
    Then it opens the tablet's own choice of apps, with the words filled in
