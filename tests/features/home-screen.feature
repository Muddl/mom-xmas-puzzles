Feature: Putting Puzzle Nook on the Home Screen
  Most people do this once, from a QR code or a link, in whichever browser their phone uses.

  @first-visit
  Scenario: Adding it to an iPhone
    Given they open the home page
    Then the steps slide up on a first visit
    And once they're put away, they don't come back by themselves
    And they can be opened again from the bottom of the page

  # Safari follows the page's own link to the icon. Firefox on an iPhone passes on only the address, so the iPhone looks at the top of the site.
  @first-visit
  Scenario: The icon for the Home Screen
    Given they open the home page
    Then the page says where its icon is, and how big
    And the same icon is at the top of the site, for browsers that don't pass that on

  @first-visit
  Scenario: Opened from the Home Screen
    Given it's opened as an iPhone app
    And they open the home page
    Then the guide doesn't appear, or its button

  @first-visit @windows
  Scenario: Opened on a computer
    Given they open the home page
    Then the guide doesn't appear

  @tablet @android @first-visit @android-tablet
  Scenario: Installing with one tap in Chrome
    Given they open the home page
    Then it offers one button instead of steps
    And the button asks Chrome to install it, then the page says where to find it

  @tablet @android @first-visit @android-tablet
  Scenario: Saying no to Chrome
    Given they open the home page
    Then saying no to Chrome goes on to the welcome

  @tablet @android @first-visit @android-tablet
  Scenario: Chrome's offer arriving late
    Given they open the home page
    Then the steps show first
    And the button takes their place once Chrome is ready

  Scenario: An installed copy asks the phone to keep what's saved
    Then it doesn't ask in a browser tab
    And it asks once it's on the Home Screen
    And a phone too old to be asked still opens the game

  Scenario: Ready to install
    Given they open the home page
    Then it has everything an installable app needs
