/* ------------------------------------------------------------------
   THIS IS THE ONLY FILE YOU NEED TO EDIT.
   Change words between the quote marks. Keep the quotes and commas.
   ------------------------------------------------------------------ */

window.APP = {

  // The greeting reads "Good morning, Amy".
  name: "Amy",

  // Who she texts when she asks for a puzzle. She picks the contact, so no number is stored here.
  helper: "Wade",

  // The Christmas look comes on by itself between these dates (month-day), every year.
  // For no Christmas look at all, change this to: christmasLook: null,
  christmasLook: { from: "12-01", to: "01-06" },

  // Say "Merry Christmas" instead of "Good morning" on these days.
  merryChristmas: ["12-24", "12-25"],

  // Force a certain puzzle on a certain day (month-day: puzzle name).
  specialDays: {
    "12-24": "Christmas Word Search",
    "12-25": "Jigsaw Explorer"
  },

  // The drawing on each menu (see pictures.js for the names, or use an emoji).
  groupPictures: {
    "Christmas": "tree",
    "Words": "letters",
    "Pictures and places": "picture",
    "Trivia and logic": "bulb"
  },

  /* Each puzzle:
       name   what it is called
       url    where the button goes
       group  the menu it sits under (a new name makes a new menu)
       picture  a drawing named in pictures.js, or an emoji
       time   rough length
       level  "Gentle", "Medium" or "A challenge"
       about  one plain sentence
       tip    (optional) what to tap or know when it opens
       daily  (optional) false keeps it out of "Today's puzzle"
       christmas  (optional) true shows it only while the Christmas look is on
     To add one, copy a whole { ... }, block. To remove one, delete its block. */
  puzzles: [

    { name: "Christmas Word Search", group: "Christmas", picture: "search", christmas: true,
      url: "word-search.html",
      time: "5 minutes", level: "Gentle",
      about: "Made just for you. Find six Christmas words, with new ones every day." },

    { name: "Christmas Trivia", group: "Christmas", picture: "ornament", christmas: true,
      url: "https://giftlist.com/tools/christmas-trivia",
      time: "5 minutes", level: "Gentle",
      about: "Ten questions about Christmas movies, music, food and traditions.",
      tip: "Tap “Start the Quiz”." },

    { name: "Naughty or Nice?", group: "Christmas", picture: "stocking", christmas: true,
      url: "https://www.merriam-webster.com/games/naughty-or-nice",
      time: "5 minutes", level: "Medium",
      about: "A playful word quiz from the dictionary people.",
      tip: "Tap “Start the Quiz”." },

    { name: "Santa’s Village", group: "Christmas", picture: "santa", christmas: true, daily: false,
      url: "https://santatracker.google.com/",
      time: "As long as you like", level: "Gentle",
      about: "Google’s Santa Tracker, with little games and a map of the sleigh on Christmas Eve.",
      tip: "Tap Play to begin." },

    { name: "Connections", group: "Words", picture: "groups",
      url: "https://www.nytimes.com/games/connections",
      time: "5 minutes", level: "Medium",
      about: "Sort sixteen words into four groups that belong together." },

    { name: "Strands", group: "Words", picture: "strands",
      url: "https://www.nytimes.com/games/strands",
      time: "10 minutes", level: "Gentle",
      about: "A word search with a theme, where every letter gets used." },

    { name: "Waffle", group: "Words", picture: "waffle",
      url: "https://wafflegame.net/daily",
      time: "5 minutes", level: "Gentle",
      about: "Swap letters around until every word in the waffle is spelled right." },

    { name: "Blossom", group: "Words", picture: "flower",
      url: "https://www.merriam-webster.com/games/blossom-word-game/",
      time: "10 minutes", level: "Gentle",
      about: "Make twelve words from the letters on a flower's petals.",
      tip: "Tap Play to begin." },

    { name: "The Missing Letter", group: "Words", picture: "crossword",
      url: "https://www.merriam-webster.com/games/missing-letter",
      time: "10 minutes", level: "Medium",
      about: "A small crossword with one letter of the alphabet left over at the end.",
      tip: "Tap “Play Today’s Puzzle”." },

    { name: "Chainle", group: "Words", picture: "chain",
      url: "https://chainle.io/",
      time: "5 minutes", level: "Medium",
      about: "Find the word that links two others, like tomato between pizza and pasta.",
      tip: "Tap “Play today’s game”." },

    { name: "Semantle", group: "Words", picture: "magnifier",
      url: "https://semantle.com/",
      time: "20 minutes", level: "A challenge", daily: false,
      about: "Hunt for a secret word by meaning. Each guess tells you how close you are." },

    { name: "Jigsaw Explorer", group: "Pictures and places", picture: "jigsaw",
      url: "https://www.jigsawexplorer.com/",
      time: "As long as you like", level: "Gentle",
      about: "A real jigsaw on your screen, with fresh pictures every morning.",
      tip: "Tap any picture to start." },

    { name: "Framed", group: "Pictures and places", picture: "film",
      url: "https://framed.wtf/",
      time: "3 minutes", level: "Medium",
      about: "Name the movie from a single picture. Each miss shows you another one." },

    { name: "Globle", group: "Pictures and places", picture: "globe",
      url: "https://globle-game.com/",
      time: "5 minutes", level: "Medium",
      about: "Find the mystery country. The globe glows warmer as you get closer.",
      tip: "Tap the globe to begin." },

    { name: "TimeGuessr", group: "Pictures and places", picture: "camera",
      url: "https://timeguessr.com/",
      time: "10 minutes", level: "Medium",
      about: "Look at a photograph and guess where and when it was taken.",
      tip: "Tap “Daily”." },

    { name: "Pips", group: "Trivia and logic", picture: "domino",
      url: "https://www.nytimes.com/games/pips",
      time: "5 minutes", level: "Gentle",
      about: "Place dominoes so the dots follow the rules on the board." },

    { name: "Krillion", group: "Trivia and logic", picture: "waves",
      url: "https://krillion.io/",
      time: "4 minutes", level: "Medium",
      about: "Seven quick questions against the clock. Unusual answers score the most.",
      tip: "Tap “Begin Descent”." },

    { name: "Catfishing", group: "Trivia and logic", picture: "fish",
      url: "https://catfishing.net/",
      time: "10 minutes", level: "A challenge",
      about: "Guess ten people, places and things from the categories they belong to.",
      tip: "Tap “Play today”." }

  ]
};
