Feature: The jigsaw

  @tablet
  Scenario: Jigsaw
    Given it is 10 AM on December 25, 2026
    And they open the home page
    Then the jigsaw is one of today's three on Christmas Day, with a Christmas picture
    And a piece slid to its place stays there
    And in the wrong place it sits loose, and can be moved again
    And tapping a piece and then its place works too
    And “Place one for me” helps out
    And they can have another picture, and bigger pieces
    And the first picture is just as they left it
    When they open the page again
    Then the first picture is still as they left it
    And finishing it shows the whole picture
    When it is 10 AM on February 2, 2027
    And they open the page again
    Then the Christmas pictures go away after the season

  @tablet
  Scenario: Choosing a jigsaw picture
    Given it is 10 AM on December 24, 2026
    And they open the jigsaw
    And the jigsaw is ready
    And they tap "Place one for me"
    Then every picture can be seen before choosing, with today's first
    And “Done” changes nothing
    And choosing the same picture changes nothing either
    And choosing another puts it on the table
    And the first picture is still there, partly done

  Scenario: A jigsaw picture that's slow to come
    Given it is 10 AM on December 24, 2026
    And they open the jigsaw
    And they tap "Place one for me"
    Then until the new picture comes, nothing on the table can be moved
    And then it's there to play, and the first picture is as it was

  Scenario: A jigsaw left overnight
    Given it is 8 PM on December 24, 2026
    And they open the jigsaw
    Then the same jigsaw is there later that evening
    And Christmas morning starts with its own picture
    And last night's jigsaw is kept under Pictures, marked Started

  Scenario: The jigsaw on a phone
    Given it is 10 AM on December 25, 2026
    And the screen is 393 by 760
    And they open the jigsaw
    Then the picture, the pieces and the buttons all fit without scrolling

  Scenario: The jigsaw pictures
    Then every picture can be done, all through the year, and no two pieces look alike

  Scenario: The jigsaw picture changes every day at Christmas
    Then there's a new picture every day from December 24 to 29

  @android
  Scenario: Turning a tablet mid-jigsaw
    Given the screen is 800 by 1280
    And they open the jigsaw
    And one piece is in its place on a tablet held upright
    And the screen is 1280 by 800
    Then sideways, the loose pieces sit beside the picture
    And nothing is lost, and pieces still slide into place

  Scenario: A jigsaw picture opens in the size it was started in
    Given the phone asks for less motion
    And they open the jigsaw
    And they tap "Bigger pieces"
    And they tap "Place one for me"
    And they choose another picture
    And they tap "Smaller pieces"
    Then the first picture still has its bigger pieces, and the second its smaller ones

  Scenario: The page stays put while the pieces go in
    Given it is 10 AM on October 31, 2027
    And the screen is 430 by 932
    And they open the jigsaw
    Then the page never slides sideways while the pieces go in
