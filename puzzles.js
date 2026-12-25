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

  // The other holidays, with their greetings, looks and words, are in holidays.js.
  // A greeting for a day of your own (month-day), such as a birthday: "06-30": "Happy Birthday"
  greetings: {},

  // One of today's three on a certain day (month-day: puzzle name). On other holidays it's the word search, in the holiday's own words.
  specialDays: {
    "12-24": "Christmas Word Search",
    "12-25": "Jigsaw Puzzle",
    "12-26": "Matching Tiles",
    "12-27": "Solitaire",
    "12-28": "Little Crossword",
    "12-29": "Hidden Pictures",
    "01-01": "Hide and Seek"
  },

  // The drawing on each menu (see pictures.js for the names, or use an emoji).
  groupPictures: {
    "Christmas": "tree",
    "Words": "letters",
    "Pictures and places": "picture",
    "Trivia and logic": "bulb",
    "Cards": "cards",
    "Just for fun": "balloon"
  },

  /* Each puzzle:
       name   what it is called
       url    where the button goes
       group  the menu it sits under (a new name makes a new menu)
       picture  a drawing named in pictures.js, or an emoji
       when   (our own daily ones) "warm-up", "thinker" or "wind-down": its place in "Today's three"
       time   rough length
       level  "Gentle", "Medium" or "A challenge"
       about  one plain sentence
       short  the same in six words or so, for the menus
       tip    (optional) what to tap or know when it opens
       daily  (optional) false for one that isn't the same for everyone each day, or is hard. It stays out of "Today's three"
       since  (optional) the first day it can be one of "Today's three", such as "2027-03-01". It keeps a new puzzle from changing the days before then
       christmas  (optional) true shows it only while the Christmas look is on, false only while it's off
     To add one, copy a whole { ... }, block. To remove one, delete its block. */
  puzzles: [

    { name: "Christmas Word Search", group: "Christmas", picture: "search", christmas: true,
      url: "word-search.html",
      when: "thinker", time: "10 minutes", level: "Medium",
      short: "Eight Christmas words to find",
      about: "Made just for you. Find eight Christmas words, with new ones every day." },

    { name: "Christmas Trivia", group: "Christmas", picture: "ornament", christmas: true,
      url: "trivia.html?set=christmas",
      when: "warm-up", time: "3 minutes", level: "Gentle",
      short: "Movies, songs, food and traditions",
      about: "Made just for you. Seven questions about Christmas movies, songs, food and traditions." },

    { name: "Trim the Tree", group: "Christmas", picture: "tree", christmas: true, daily: false,
      url: "decorate.html",
      time: "5 minutes", level: "Gentle",
      short: "Decorate it, and send the picture",
      about: "Made just for you. Hang what you like on a Christmas tree, light it up, and send the picture." },

    { name: "Gingerbread House", group: "Christmas", picture: "gingerbread", christmas: true, daily: false,
      url: "decorate.html?scene=house",
      time: "5 minutes", level: "Gentle",
      short: "Candy, icing and lit-up windows",
      about: "Made just for you. Cover a gingerbread house in candy, light the windows, and send the picture." },

    { name: "Krillion Christmas", group: "Christmas", picture: "sleigh", christmas: true,
      url: "https://krillionchristmas.com/",
      time: "5 minutes", level: "Medium",
      short: "Seven things to name, and rare answers climb highest",
      about: "Name a carol, a cookie, a toy and more. The rarer your answer, the higher the sleigh climbs.",
      tip: "Scroll down and tap Daily Climb for the same seven as everyone. There’s no need to sign in." },

    { name: "Santa’s Village", group: "Christmas", picture: "santa", christmas: true, daily: false,
      url: "https://santatracker.google.com/",
      time: "As long as you like", level: "Gentle",
      short: "Google’s Santa Tracker and little games",
      about: "Google’s Santa Tracker, with little games and a map of the sleigh on Christmas Eve.",
      tip: "Tap Play to begin." },

    { name: "Little Crossword", group: "Words", picture: "little", url: "crossword.html",
      when: "warm-up", time: "5 minutes", level: "Gentle",
      short: "A small one, with friendly clues",
      about: "Made just for you. A small crossword with friendly clues, and a new one every day." },

    { name: "Connections", group: "Words", picture: "groups",
      url: "https://www.nytimes.com/games/connections",
      time: "5 minutes", level: "Medium",
      short: "Sort words into four groups",
      about: "Sort sixteen words into four groups that belong together." },

    { name: "Strands", group: "Words", picture: "strands",
      url: "https://www.nytimes.com/games/strands",
      time: "10 minutes", level: "Gentle",
      short: "A word search with a theme",
      about: "A word search with a theme, where every letter gets used." },

    { name: "Word Quilt", group: "Words", picture: "quilt", url: "quilt.html",
      when: "thinker", time: "5 minutes", level: "Medium",
      short: "Swap letters until every word is right",
      about: "Made just for you. Swap the letters on a little quilt until every word reads right." },

    { name: "Word Wreath", group: "Words", picture: "wreath", url: "wreath.html",
      when: "warm-up", time: "5 minutes", level: "Gentle",
      short: "Find the words in six letters",
      about: "Made just for you. Slide through six letters round a wreath to find the hidden words." },

    { name: "Secret Saying", group: "Words", picture: "saying", url: "saying.html",
      when: "thinker", time: "5 minutes", level: "Medium",
      short: "An old saying in a number code",
      about: "Made just for you. An old saying in a number code: work out which letter each number is." },

    { name: "Ninefold", group: "Words", picture: "nine",
      url: "https://playninefold.com/",
      time: "10 minutes", level: "Medium",
      short: "Make words from nine letters",
      about: "Make words from nine letters, and find the one that uses them all.",
      tip: "Tap “Play”." },

    { name: "Word Search", group: "Words", picture: "magnifier", christmas: false,
      url: "word-search.html",
      when: "thinker", time: "10 minutes", level: "Medium",
      short: "Eight words with a new theme each day",
      about: "Made just for you. Find eight words that go together, with a new theme every day." },

    { name: "Jigsaw Puzzle", group: "Pictures and places", picture: "jigsaw",
      url: "jigsaw.html",
      when: "wind-down", time: "10 minutes", level: "Gentle",
      short: "Slide the pieces into place",
      about: "Slide the pieces into place to finish the picture. There are several to choose from." },

    { name: "Hidden Pictures", group: "Pictures and places", picture: "pixels", url: "hidden-pictures.html",
      when: "warm-up", time: "5 minutes", level: "Gentle",
      short: "Follow the numbers to a picture",
      about: "Made just for you. Follow the numbers to fill in the squares, and see what picture comes out." },

    { name: "Hide and Seek", group: "Pictures and places", picture: "seek", url: "seek.html",
      when: "warm-up", time: "3 minutes", level: "Gentle",
      short: "Spot what’s hidden in the picture",
      about: "Made just for you. Find the small things hidden in a picture, with a new one every day." },

    { name: "TimeGuessr", group: "Pictures and places", picture: "camera",
      url: "https://timeguessr.com/",
      time: "10 minutes", level: "Medium",
      short: "Where and when was the photo taken?",
      about: "Look at a photograph and guess where and when it was taken.",
      tip: "Tap “Daily”." },

    { name: "Pin the Place", group: "Pictures and places", picture: "pin", url: "places.html",
      when: "warm-up", time: "5 minutes", level: "Gentle",
      short: "Tap the map where each place is",
      about: "Made just for you. Tap the map where you think each place is. Six a day, near and far." },

    { name: "Flower Beds", group: "Trivia and logic", picture: "beds", url: "flower-beds.html",
      when: "thinker", time: "10 minutes", level: "Medium",
      short: "One flower in every row and bed",
      about: "Made just for you. Plant a flower in every row, column and garden bed." },

    { name: "Sudoku", group: "Trivia and logic", picture: "sudoku", url: "sudoku.html",
      when: "thinker", time: "15 minutes", level: "Gentle",
      short: "The numbers one to nine, in three levels",
      about: "Made just for you. The numbers one to nine, in three levels, and never a need to guess." },

    { name: "Calendar Blocks", group: "Trivia and logic", picture: "blocks", url: "calendar.html",
      when: "thinker", since: "2026-12-30", time: "10 minutes", level: "Medium",
      short: "Fit the blocks around today’s date",
      about: "Made just for you. Fit nine wooden blocks on a calendar, so only today’s date still shows." },

    { name: "Pips", group: "Trivia and logic", picture: "domino",
      url: "https://www.nytimes.com/games/pips",
      time: "5 minutes", level: "Gentle",
      short: "Place dominoes to fit the rules",
      about: "Place dominoes so the dots follow the rules on the board." },

    { name: "Trivia", group: "Trivia and logic", picture: "question", url: "trivia.html",
      when: "warm-up", time: "3 minutes", level: "Gentle",
      short: "Seven friendly questions a day",
      about: "Made just for you. Seven questions about a little of everything, with new ones every day." },

    { name: "Cozy Mystery", group: "Trivia and logic", picture: "mystery", url: "mystery.html",
      when: "thinker", time: "10 minutes", level: "Medium",
      short: "Follow the clues to who did it",
      about: "Made just for you. Who ate the last slice of pie? Follow the clues to find out." },

    { name: "Mini Murdle", group: "Trivia and logic", picture: "detective",
      url: "https://murdle.com/?mode=tutorial",
      time: "10 minutes", level: "Medium",
      short: "A tiny whodunit",
      about: "A tiny whodunit. Use the clues to work out who, how and where." },

    { name: "Clues by Sam", group: "Trivia and logic", picture: "suspects",
      url: "https://cluesbysam.com/",
      time: "15 minutes", level: "A challenge",
      short: "Who’s innocent? One clue at a time",
      about: "Work out which of twenty people are innocent, one clue at a time.",
      tip: "Tap “Start”, then tap a person." },

    { name: "Solitaire", group: "Cards", picture: "solitaire",
      url: "cards.html?game=solitaire",
      when: "wind-down", time: "10 minutes", level: "Gentle",
      short: "Klondike, and every deal can be won",
      about: "The classic card game, also called Klondike. Turn over one card at a time, or three. Every deal can be won." },

    { name: "FreeCell", group: "Cards", picture: "freecell",
      url: "cards.html?game=freecell",
      when: "wind-down", time: "15 minutes", level: "Medium",
      short: "Every card face up, and four free spaces",
      about: "Solitaire with every card face up and four spaces to park cards." },

    { name: "Tri Peaks", group: "Cards", picture: "peaks",
      url: "cards.html?game=peaks",
      when: "wind-down", time: "5 minutes", level: "Gentle",
      short: "Clear the cards, one up or one down",
      about: "Clear three little mountains of cards by going one up or one down." },

    // Kept out of "Today's three": it's a hard one to be handed, and one more there would change every day's three.
    { name: "Scorpion", group: "Cards", picture: "scorpion",
      url: "cards.html?game=scorpion",
      daily: false, time: "15 minutes", level: "A challenge",
      short: "Whole piles move, suit by suit",
      about: "A trickier solitaire. Put each suit in order, moving whole piles at once. Every deal can be won." },

    { name: "Matching Tiles", group: "Just for fun", picture: "pair", url: "tiles.html",
      when: "wind-down", time: "10 minutes", level: "Gentle",
      short: "Clear them two at a time",
      about: "Made just for you. Clear the tiles two at a time, like mahjong solitaire. You can’t get stuck." },

    { name: "Picture Pairs", group: "Just for fun", picture: "twins", url: "pairs.html",
      when: "wind-down", time: "3 minutes", level: "Gentle",
      short: "Turn over two that match",
      about: "Made just for you. Turn over two cards at a time and remember where the matching pictures are." },

    { name: "Untangle", group: "Just for fun", picture: "tangle", url: "untangle.html",
      when: "wind-down", time: "5 minutes", level: "Gentle",
      short: "Slide things until no strings cross",
      about: "Made just for you. Slide things around until no strings cross, and watch them bloom." },

    // A snowman in January, an egg at Easter and a pumpkin at Halloween: see craftOn in holidays.js.
    { name: "Decorate a Cake", group: "Just for fun", picture: "cake", christmas: false, daily: false,
      url: "decorate.html",
      time: "5 minutes", level: "Gentle",
      short: "Dress it up, and send the picture",
      about: "Made just for you. Dress up a cake just how you like it, and send the picture." },

    { name: "Size of Life", group: "Just for fun", picture: "butterfly",
      url: "https://neal.fun/size-of-life/",
      time: "10 minutes", level: "Gentle", daily: false,
      short: "Living things, tiniest to largest",
      about: "Beautiful drawings of living things, from the tiniest to the largest.",
      tip: "Tap “Enter”, then the arrow." },

    { name: "The Deep Sea", group: "Just for fun", picture: "whale",
      url: "https://neal.fun/deep-sea/",
      time: "10 minutes", level: "Gentle", daily: false,
      short: "Scroll down through the ocean",
      about: "Scroll down through the ocean and meet what lives at each depth." },

    { name: "Infinite Craft", group: "Just for fun", picture: "potion",
      url: "https://neal.fun/infinite-craft/",
      time: "As long as you like", level: "Gentle", daily: false,
      short: "Mix water, fire, wind and earth",
      about: "Mix water, fire, wind and earth and see what you can make.",
      tip: "Drag one word up, then drop another on top of it." },

    { name: "Draw a Perfect Circle", group: "Just for fun", picture: "circle",
      url: "https://neal.fun/perfect-circle/",
      time: "1 minute", level: "Gentle",
      short: "Use your finger, and get a score",
      about: "Draw a circle with your finger and get a score.",
      tip: "Tap “Go”." },

    { name: "The Auction Game", group: "Just for fun", picture: "gavel",
      url: "https://neal.fun/auction-game/",
      time: "5 minutes", level: "Medium", daily: false,
      short: "Guess what works of art sold for",
      about: "Guess what nine works of art sold for.",
      tip: "Type a price, then tap the green gavel." }

  ]
};
