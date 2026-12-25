Feature: Updates and damaged saves
  New and old files can meet halfway through an update. Nothing saved should be lost.

  Scenario: A new home page beside files saved before it
    Then the home page works with an older list of puzzles, that doesn't say which are warm-ups
    And it works in an older page, without the places for the new parts
    And it works with an older garden

  @first-visit
  Scenario: Caught halfway through an update
    Given the styles and the page are from before the update
    And the app is on the Home Screen
    And they open the home page
    Then the welcome still works and still closes

  @first-visit
  Scenario: Updating an app that is already in use
    Given they open the jigsaw
    And they have used the app since before the welcome
    And they open the home page
    Then the welcome shows once, even for someone who had the app before
    And favorites and everything else saved are still there

  Scenario: Games caught halfway through an update
    Then games still open beside files from before the update

  # Whatever is saved on the device, a page has to open: nobody would know how to clear it.
  @slow
  Scenario: Every page opens even when what it saved is damaged
    Given they are about to check every page
    And they open the home page
    Then whatever is damaged, every page still opens
