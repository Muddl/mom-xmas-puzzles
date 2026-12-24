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

  Scenario: Every place is on its map, on land, and asked before any comes round again
    Given they open Pin the Place
    Then every place on both maps is on land, and none is asked again until they've all had a turn
