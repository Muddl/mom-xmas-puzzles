Feature: Pin the Place

  @tablet
  Scenario: Pin the Place
    Given it is 10 AM on December 26, 2026
    And the phone can share
    And they open the home page
    And they open Pin the Place from the "Pictures and places" menu
    Then the map and everything under it fits on the screen
    And a tap drops a pin, and on a phone brings the map closer
    And the pin can be moved before it's pinned, and then it says how near it was
    And far off, it shows the way from the pin to the place
    And it carries on from the next place after coming back
    And four more places finish it

  Scenario: A double tap in Pin the Place doesn't skip the answer
    Given it is 10 AM on February 2, 2027
    And they open Pin the Place
    Then a double tap on the button shows the answer, and stops there
    When they tap "Next place"
    Then the next place is waiting for a pin

  @tablet
  Scenario: The map in Pin the Place slides and zooms, and the page stays put
    Given it is 10 AM on February 2, 2027
    And they open Pin the Place
    Then sliding across the whole map doesn't drop a pin
    And the first way in goes closer to the pin
    And sliding moves the map with its pin, and leaves the pin on the same spot
    And it stops at the edge of the map
    And two fingers zoom in and out, and the wheel does too
    And “Whole map” goes back out and keeps the pin
    And with a keyboard, the map follows the pin
    And the page never moved

  Scenario: A finger on the map in Pin the Place never moves the page behind it
    Given the browser lets a test use a real finger
    And the screen is 375 by 553
    And it is 10 AM on February 2, 2027
    And they open Pin the Place
    Then up close, the map moves and the page doesn't
    And with the whole map showing, the rest of a taller page can still be reached

  Scenario: Every place is on its map, on land, and asked before any comes round again
    Given they open Pin the Place
    Then every place on both maps is on land, and none is asked again until they've all had a turn
