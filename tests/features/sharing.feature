Feature: Sharing

  Scenario: Sharing a result from a computer that can't share
    Given the computer can only copy a result
    And it is 10 AM on December 24, 2026
    And they open the jigsaw
    Then the result is copied instead

  Scenario: Link preview
    Then Messages can show a picture, a title and a few words, with nobody's name in them

  Scenario: Share with family
    Given the phone can share
    And they open the home page
    Then it opens the phone's own share sheet with the link

  Scenario: Sharing from a computer that can't share
    Given the computer can only copy a link
    And they open the home page
    Then it copies the link instead, and says so
