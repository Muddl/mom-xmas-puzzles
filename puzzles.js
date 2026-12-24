/* ------------------------------------------------------------------
   THIS IS THE ONLY FILE YOU NEED TO EDIT.
   Change words between the quote marks. Keep the quotes and commas.
   ------------------------------------------------------------------ */

window.APP = {

  // Names aren't set here. Each person types their own, and it stays on their device.

  // Who to text when asking for a puzzle. They pick the contact, so no number is stored here.
  helper: "Wade",

  // The Christmas look comes on by itself between these dates (month-day), every year.
  // For no Christmas look at all, change this to: christmasLook: null,
  christmasLook: { from: "12-01", to: "01-06" },

  // Say "Merry Christmas" instead of "Good morning" on these days.
  merryChristmas: ["12-24", "12-25"],

  // Greetings for other days, every year. "05 Sunday 2" means the second Sunday in May.
  greetings: {
    "01-01": "Happy New Year",
    "02-14": "Happy Valentine’s Day",
    "05 Sunday 2": "Happy Mother’s Day",
    "06 Sunday 3": "Happy Father’s Day",
    "07-04": "Happy Fourth of July",
    "10-31": "Happy Halloween",
    "11 Thursday 4": "Happy Thanksgiving"
  },

  // Force a certain puzzle on a certain day (month-day: puzzle name). The word search has its own words on these holidays.
  specialDays: {
    "12-24": "Christmas Word Search",
    "12-25": "Jigsaw Puzzle",
    "12-26": "Matching Tiles",
    "12-27": "Solitaire",
    "12-28": "Little Crossword",
    "12-29": "Hidden Pictures",
    "02-14": "Word Search",
    "05 Sunday 2": "Word Search",
    "06 Sunday 3": "Word Search",
    "07-04": "Word Search",
    "10-31": "Word Search",
    "11 Thursday 4": "Word Search"
  },

  // The drawing on each menu (see pictures.js for the names, or use an emoji).
  groupPictures: {
    "Christmas": "tree",
    "Words": "letters",
    "Pictures and places": "picture",
    "Trivia and logic": "bulb",
    "Card games": "cards",
    "Just for fun": "balloon"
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
       daily  (optional) false for one that isn't the same for everyone each day. It stays out of "Today's puzzle"
       christmas  (optional) true shows it only while the Christmas look is on, false only while it's off
     To add one, copy a whole { ... }, block. To remove one, delete its block. */
  puzzles: [

    { name: "Christmas Word Search", group: "Christmas", picture: "search", christmas: true,
      url: "word-search.html",
      time: "10 minutes", level: "Medium",
      about: "Made just for you. Find eight Christmas words, with new ones every day." },

    { name: "Christmas Trivia", group: "Christmas", picture: "ornament", christmas: true,
      url: "https://giftlist.com/tools/christmas-trivia",
      time: "5 minutes", level: "Gentle", daily: false,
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

    { name: "Little Crossword", group: "Words", picture: "little", url: "crossword.html",
      time: "5 minutes", level: "Gentle",
      about: "Made just for you. A small crossword with friendly clues, and a new one every day." },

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
      about: "Make twelve words from the letters on a flower’s petals.",
      tip: "Tap Play to begin." },

    { name: "The Missing Letter", group: "Words", picture: "crossword",
      url: "https://www.merriam-webster.com/games/missing-letter",
      time: "10 minutes", level: "Medium",
      about: "A small crossword with one letter of the alphabet left over at the end.",
      tip: "Tap “Play Today’s Puzzle”." },

    { name: "Ninefold", group: "Words", picture: "nine",
      url: "https://playninefold.com/",
      time: "10 minutes", level: "Medium",
      about: "Make words from nine letters, and find the one that uses them all.",
      tip: "Tap “Play”." },

    { name: "Squaredle", group: "Words", picture: "trail",
      url: "https://squaredle.app/",
      time: "15 minutes", level: "Medium",
      about: "Slide your finger from letter to letter to find the hidden words.",
      tip: "A short practice comes first." },

    { name: "Word Search", group: "Words", picture: "magnifier", christmas: false,
      url: "word-search.html",
      time: "10 minutes", level: "Medium",
      about: "Made just for you. Find eight words that go together, with a new theme every day." },

    { name: "Jigsaw Puzzle", group: "Pictures and places", picture: "jigsaw",
      url: "jigsaw.html",
      time: "10 minutes", level: "Gentle",
      about: "Slide the pieces into place to finish the picture. There are several to choose from." },

    { name: "Hidden Pictures", group: "Pictures and places", picture: "pixels", url: "hidden-pictures.html",
      time: "5 minutes", level: "Gentle",
      about: "Made just for you. Follow the numbers to fill in the squares, and see what picture comes out." },

    { name: "Matching Tiles", group: "Pictures and places", picture: "pair", url: "tiles.html",
      time: "10 minutes", level: "Gentle",
      about: "Made just for you. Clear the tiles two at a time, like mahjong solitaire. You can’t get stuck." },

    { name: "TimeGuessr", group: "Pictures and places", picture: "camera",
      url: "https://timeguessr.com/",
      time: "10 minutes", level: "Medium",
      about: "Look at a photograph and guess where and when it was taken.",
      tip: "Tap “Daily”." },

    { name: "Farflung", group: "Pictures and places", picture: "pin",
      url: "https://farflung.game/",
      time: "5 minutes", level: "Medium",
      about: "Five questions, each answered by dropping a pin on a map. Unusual answers go farther.",
      tip: "Tap “Play Daily Expedition”." },

    { name: "Flower Beds", group: "Trivia and logic", picture: "beds", url: "flower-beds.html",
      time: "10 minutes", level: "Medium",
      about: "Made just for you. Plant a flower in every row, column and garden bed." },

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
      tip: "Tap “Play today”." },

    { name: "Mini Murdle", group: "Trivia and logic", picture: "detective",
      url: "https://murdle.com/?mode=tutorial",
      time: "10 minutes", level: "Medium",
      about: "A tiny whodunit. Use the clues to work out who, how and where." },

    { name: "Clues by Sam", group: "Trivia and logic", picture: "suspects",
      url: "https://cluesbysam.com/",
      time: "15 minutes", level: "A challenge",
      about: "Work out which of twenty people are innocent, one clue at a time.",
      tip: "Tap “Start”, then tap a person." },

    { name: "Solitaire", group: "Card games", picture: "solitaire",
      url: "cards.html?game=solitaire",
      time: "10 minutes", level: "Gentle",
      about: "The classic card game. Every deal can be won, and there’s a hint if you get stuck." },

    { name: "FreeCell", group: "Card games", picture: "freecell",
      url: "cards.html?game=freecell",
      time: "15 minutes", level: "Medium",
      about: "Solitaire with every card face up and four spaces to park cards." },

    { name: "Tri Peaks", group: "Card games", picture: "peaks",
      url: "cards.html?game=peaks",
      time: "5 minutes", level: "Gentle",
      about: "Clear three little mountains of cards by going one up or one down." },

    { name: "Size of Life", group: "Just for fun", picture: "butterfly",
      url: "https://neal.fun/size-of-life/",
      time: "10 minutes", level: "Gentle", daily: false,
      about: "Beautiful drawings of living things, from the tiniest to the largest.",
      tip: "Tap “Enter”, then the arrow." },

    { name: "The Deep Sea", group: "Just for fun", picture: "whale",
      url: "https://neal.fun/deep-sea/",
      time: "10 minutes", level: "Gentle", daily: false,
      about: "Scroll down through the ocean and meet what lives at each depth." },

    { name: "Infinite Craft", group: "Just for fun", picture: "potion",
      url: "https://neal.fun/infinite-craft/",
      time: "As long as you like", level: "Gentle", daily: false,
      about: "Mix water, fire, wind and earth and see what you can make.",
      tip: "Drag one word up, then drop another on top of it." },

    { name: "Draw a Perfect Circle", group: "Just for fun", picture: "circle",
      url: "https://neal.fun/perfect-circle/",
      time: "1 minute", level: "Gentle",
      about: "Draw a circle with your finger and get a score.",
      tip: "Tap “Go”." },

    { name: "The Auction Game", group: "Just for fun", picture: "gavel",
      url: "https://neal.fun/auction-game/",
      time: "5 minutes", level: "Medium", daily: false,
      about: "Guess what nine works of art sold for.",
      tip: "Type a price, then tap the green gavel." }

  ]
};
