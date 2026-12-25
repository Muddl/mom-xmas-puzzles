Feature: Holidays

  Scenario: A finished puzzle says what fits the day
    Then each day has its own wish in the finished note

  @slow
  Scenario: Every holiday has its greeting, its look and its own word search
    Given they open the home page
    Then each holiday has its greeting, its look and its own word search, on the right day every year
    And an extra word search that day has an ordinary theme
    And an ordinary day has none of it

  @tablet @android
  Scenario: Halloween in the games
    Given it is 10 AM on October 20, 2027
    And they open the home page
    Then the look comes on ahead of the day, with an ordinary greeting
    And Flower Beds grows pumpkins, and says so
    And Matching Tiles has a pumpkin, a bat, a ghost and candy corn, two of each
    And the jigsaw has a Halloween picture to choose before the day, and starts with it on the day
    And on the day, the hidden picture is a pumpkin

  Scenario: Holidays in dark colors
    Then every holiday is dark too

  Scenario: Every holiday's drawings and pictures are there
    Given they open Hidden Pictures
    Then each holiday has its drawings, enough words, and a hidden picture that exists

  Scenario: The confetti suits the day
    Given they open Trivia
    Then each holiday has its own drawings in the confetti, some have fireworks, and quiet days have neither
