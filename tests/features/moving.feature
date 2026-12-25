Feature: Moving to another device
  A copy of everything travels in a link, or in a code for a camera.

  @tablet @slow
  Scenario: Everything moves to another device
    Given the phone can share
    And two devices are side by side
    And they open the home page
    Then every game is started on this one
    When they remember everything that's saved
    And they open the home page
    Then Options has a way to move
    And it says what will go along
    When they tap "Send a copy"
    Then Messages can keep the link whole
    And the link is short enough to text
    And the other device shows what's in it before saving anything
    And the name, colors, garden and favorites are there
    And every game carries on where it was
    And the other device opens every game without a hitch

  Scenario: Today's card game comes along while an extra one is on the table
    Then in Solitaire turning three, and in Scorpion, today's game comes along

  Scenario: On an iPhone the copy hops from Safari to the app
    Then Safari says how to get it to the app
    And an app with nothing in it only offers to bring one in
    And it's all in the app
    And the copy can stay in Safari instead

  Scenario: When the phone won't let it paste, there's a box
    Then it says which button to tap, since the iPhone's big blue one is “Don’t Allow Paste”
    And there's a box to paste into by hand

  @tablet
  Scenario: A code another camera can read
    Given there's a year of garden to send
    And they open the page again
    And they tap "Show a code to scan"
    Then the code holds a year of flowers and a game
    And the code leaves out what doesn't fit, and says so

  Scenario: Nothing already on the device is lost
    Given this device has plenty saved already
    And they open the page again
    Then the two are added together
    And a game started on both stays as it was here
    And Undo puts everything back
    And the copy's game comes in when they pick it
    And bringing it in twice changes nothing more

  Scenario: With no room left, nothing changes
    Given this device has a garden and a favorite
    And they open the page again
    And a copy arrives
    And they tap "Use it here in Safari"
    And the phone runs out of room partway
    And they tap "Bring it in"
    Then it says so, and everything is as it was

  Scenario: Copies that arrive damaged, old or wrapped in other words
    Given this device has one flower
    And they open the page again
    Then every damaged copy is turned down kindly, and nothing changes
    And a copy wrapped in other words still works
    And so does a copy made with the very first version

  Scenario: An older device can send and take in a copy
    Given this is an older device that can't squeeze a copy small
    And they open the page again
    Then a squeezed copy and a plain one say the same

  # Someone who wants to do harm can send any link they like. The most it can do is offer some odd puzzles, by name and website.
  @slow
  Scenario: A stranger's copy can't do any harm
    Given someone is watching for errors, pop-ups and requests
    And they open the page again
    Then opening the link saves nothing by itself
    And it shows plain words, and which website the added ones go to
    When they tap "Bring it in"
    Then only what passed the checks was saved
    And the home page and its menus still work
    And every game checks its own part, whatever is in it
    And a small copy that would swell up to fill the memory is stopped
    And nothing about the copy was sent to any website

  Scenario: A copy from another day keeps the garden and leaves that day's puzzles
    Given a copy from yesterday arrives
    And they tap "Use it here in Safari"
    Then the page says which day the copy is from
    When they tap "Bring it in"
    And they open the home page
    Then yesterday's flower stays, and nothing counts as finished today
