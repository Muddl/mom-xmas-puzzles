Feature: Things to decorate
  Free play, with no right answer.

  @tablet @android
  Scenario: Trim the Tree
    Given the phone can share pictures
    And it is 10 AM on December 24, 2026
    And they open the home page
    And they open Trim the Tree from the "Christmas" menu
    Then tapping hangs things on the tree, each in its own place
    And a decoration can be made bigger, turned, or taken off
    And the color of the lights can change
    And the tree is just as they left it, even the next day
    And “All done” lights it up, and the picture can be sent
    And they can change something, or start again and think better of it

  @tablet
  Scenario: Things to decorate can be slid into place, and off again
    Given they open Trim the Tree
    Then a decoration slides straight from the tray to where it goes
    And it slides from one place to another
    And it moves with the arrow keys
    And sliding it off the side takes it away

  Scenario: There's something to decorate for each time of year
    Then there's a cake, an egg, a pumpkin or a tree, in the right season

  Scenario: The snowman's things go where they belong
    Given it is 10 AM on January 12, 2027
    And they open Build a Snowman
    Then a tap puts the hat on the head, and the buttons down the front
    And a second hat goes beside it, not on top
    And the snowman's evening is lit once it's done

  @tablet
  Scenario: A gingerbread house to decorate, as well as the tree
    Given it is 10 AM on December 24, 2026
    And they open Trim the Tree
    And they tap "Add: Gold star"
    And they open the home page
    And they open Gingerbread House from the "Christmas" menu
    Then every candy has a drawing, and goes on the house
    And “All done” lights the windows, and it counts for the day
    And the tree and the house are each kept
