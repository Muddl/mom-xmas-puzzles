Feature: Hide and Seek

  @tablet @android
  Scenario: Hide and Seek
    Given the phone can share
    And it is 10 AM on April 7, 2027
    And they open the home page
    And they open Hide and Seek from the "Pictures and places" menu
    Then eight things are on the list, and hiding in the picture
    And tapping a hidden thing circles it and crosses it off
    And a tap on nothing does no harm
    And a hint says what to look for, and circles where
    And what's found is still found after leaving
    And finding all eight things finishes it

  Scenario: Finding something else in Hide and Seek leaves it clear what the circle is for
    Given it is 10 AM on April 7, 2027
    And they open Hide and Seek
    And they tap "Hint"
    Then finding another thing keeps the circle, and the words say what it's for

  Scenario: Holidays have hunts of their own
    Then each holiday hides ten of its own thing
    And Christmas and New Year's Eve have hunts among today's games
    And finding all ten candy canes fills the row

  @slow
  Scenario: Everything in Hide and Seek can be seen and tapped, all year
    Given the phone asks for less motion
    Then sixty pictures through the year have every thing in sight and big enough to tap

  Scenario: No name on the list is cut in two, however large the text
    Given it is 10 AM on February 3, 2027
    And they open Hide and Seek
    Then every name fits on the list, at any size of text
