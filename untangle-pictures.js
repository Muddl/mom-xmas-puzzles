// What a finished tangle turns into in untangle.html: its eleven flowers and its strings glide into one of these.
//   name   what a screen reader calls it
//   at     where the eleven go, [across, down] from 0 to 100. Keep them 13 apart, or they touch
//   parts  [a color, the points to join, in order]. One that ends where it began is filled in. At most 17 joins in all, one for each string
//   more   (optional) small touches that fade in at the end, such as eyes
window.TANGLE_PICTURES = (function () {
  "use strict";
  var RED = "#C8553D", GOLD = "#D99A4A", GREEN = "#5E8262", PINK = "#C4607F", BLUE = "#4F7CA6", BROWN = "#9A6A45", PURPLE = "#8A6BA3", GRAY = "#7C8A93";
  function eyes(x, y, r) { return '<g class="ink"><circle cx="' + (50 - x) + '" cy="' + y + '" r="' + r + '"/><circle cx="' + (50 + x) + '" cy="' + y + '" r="' + r + '"/></g>'; }
  function star(name, color, middle) {
    return { name: name, at: [[50, 8], [61, 37], [92, 38], [68, 58], [76, 88], [50, 71], [24, 88], [32, 58], [8, 38], [39, 37], [50, 52]],
      parts: [[color, "0 1 2 3 4 5 6 7 8 9 0"], [middle, "10 1"], [middle, "10 3"], [middle, "10 5"], [middle, "10 7"], [middle, "10 9"]] };
  }
  function flower(name, color, middle) {
    return { name: name, at: [[50, 9], [73, 22], [73, 50], [50, 63], [27, 50], [27, 22], [50, 36], [50, 78], [50, 93], [80, 72], [20, 72]],
      parts: [[color, "0 1 2 3 4 5 0"], [color, "0 6 2"], [color, "6 4"], [GREEN, "3 7 8"], [GREEN, "7 9 8 7"], [GREEN, "7 10 8 7"]], more: middle };
  }
  var ALL = {
    // Christmas
    tree: { name: "a Christmas tree", at: [[50, 8], [27, 40], [40, 40], [13, 75], [43, 75], [43, 92], [57, 92], [57, 75], [87, 75], [60, 40], [73, 40]],
      parts: [[GREEN, "0 1 2 3 4 7 8 9 10 0"], [BROWN, "4 5 6 7 4"], [GOLD, "2 9"], [GOLD, "2 7"]] },
    christmasStar: star("a Christmas star", GOLD, GOLD),
    bell: { name: "a bell", at: [[50, 9], [35, 20], [29, 45], [24, 64], [11, 78], [50, 78], [89, 78], [76, 64], [71, 45], [65, 20], [50, 93]],
      parts: [[GOLD, "0 1 2 3 4 5 6 7 8 9 0"], [RED, "3 7"], [RED, "2 8"], [BROWN, "5 10"]] },
    gift: { name: "a present", at: [[12, 38], [50, 38], [88, 38], [88, 91], [50, 91], [12, 91], [50, 65], [20, 21], [38, 9], [62, 9], [80, 21]],
      parts: [[RED, "0 1 2 3 4 5 0"], [GREEN, "1 6 4"], [GREEN, "1 7 8 1"], [GREEN, "1 9 10 1"]] },
    stocking: { name: "a stocking", at: [[32, 9], [76, 9], [76, 27], [32, 27], [76, 62], [66, 82], [42, 91], [18, 88], [11, 71], [32, 58], [52, 68]],
      parts: [[GREEN, "0 1 2 3 0"], [RED, "2 4 5 6 7 8 9 3"], [GREEN, "4 10 5 4"]],
      more: '<path d="M76 27V62L66 82 42 91 18 88 11 71 32 58V27z" fill="' + RED + '" opacity=".38"/>' },
    // The other holidays
    clock: { name: "a clock at midnight", at: [[50, 8], [80, 20], [92, 50], [80, 80], [50, 92], [20, 80], [8, 50], [20, 20], [50, 50], [50, 25], [36, 31]],
      parts: [[GOLD, "0 1 2 3 4 5 6 7 0"], [BROWN, "8 9"], [BROWN, "8 10"]] },
    dove: { name: "a dove", at: [[92, 37], [78, 25], [62, 40], [38, 8], [22, 25], [36, 45], [8, 50], [12, 68], [36, 74], [62, 71], [80, 53]],
      parts: [[GRAY, "0 1 2 5 6 7 8 9 10 0"], [BLUE, "2 3 4 5 2"]], more: '<circle class="ink" cx="80" cy="35" r="2"/>' },
    heart: { name: "a heart", at: [[50, 28], [32, 11], [12, 20], [9, 44], [26, 70], [50, 91], [74, 70], [91, 44], [88, 20], [68, 11], [50, 55]],
      parts: [[PINK, "0 1 2 3 4 5 6 7 8 9 0"], [PINK, "0 10 5"], [PINK, "3 10 7"]] },
    hat: { name: "a top hat", at: [[28, 12], [50, 10], [72, 12], [70, 48], [69, 65], [31, 65], [30, 48], [8, 66], [20, 86], [80, 86], [92, 66]],
      parts: [[GRAY, "0 1 2 3 6 0"], [RED, "3 4 5 6 3"], [GRAY, "5 7 8 9 10 4 5"]] },
    shamrock: { name: "a shamrock", at: [[50, 50], [33, 13], [50, 21], [67, 13], [91, 36], [82, 55], [88, 75], [12, 75], [18, 55], [9, 36], [60, 92]],
      parts: [[GREEN, "0 1 2 3 0"], [GREEN, "0 4 5 6 0"], [GREEN, "0 7 8 9 0"], [GREEN, "0 10"], [GREEN, "0 2"], [GREEN, "0 5"], [GREEN, "0 8"]] },
    egg: { name: "an Easter egg", at: [[50, 8], [26, 25], [14, 56], [27, 82], [50, 92], [73, 82], [86, 56], [74, 25], [32, 45], [50, 59], [68, 45]],
      parts: [[PURPLE, "0 1 2 3 4 5 6 7 0"], [GOLD, "2 8 9 10 6"], [PINK, "1 7"], [GREEN, "3 5"]] },
    bunny: { name: "a bunny", at: [[27, 8], [26, 46], [43, 42], [57, 42], [74, 46], [73, 8], [87, 68], [70, 90], [30, 90], [13, 68], [50, 72]],
      parts: [[PINK, "0 1 2 0"], [PINK, "5 3 4 5"], [BROWN, "1 2 3 4 6 7 8 9 1"], [BROWN, "9 10 6"]], more: eyes(15, 59, 3) },
    tulip: { name: "a tulip", at: [[26, 14], [38, 28], [50, 10], [62, 28], [74, 14], [76, 40], [50, 56], [24, 40], [50, 75], [50, 93], [18, 66]],
      parts: [[PINK, "0 1 2 3 4 5 6 7 0"], [GREEN, "6 8 9"], [GREEN, "8 10 9 8"]] },
    poppy: flower("a poppy", RED, '<circle class="ink" cx="50" cy="36" r="9"/>'),
    freedomStar: star("a bursting star", GREEN, RED),
    tie: { name: "a necktie", at: [[36, 8], [64, 8], [58, 24], [42, 24], [39, 42], [35, 58], [31, 73], [50, 92], [69, 73], [65, 54], [61, 38]],
      parts: [[BLUE, "0 1 2 3 0"], [BLUE, "2 3 4 5 6 7 8 9 10 2"], [GOLD, "4 10"], [GOLD, "5 9"]] },
    star: star("a star", BLUE, RED),
    rocket: { name: "a rocket", at: [[50, 7], [35, 25], [35, 45], [35, 65], [65, 65], [65, 45], [65, 25], [15, 80], [85, 80], [50, 92], [50, 45]],
      parts: [[BLUE, "0 1 2 3 4 5 6 0"], [RED, "2 7 3 2"], [RED, "5 8 4 5"], [GOLD, "3 9 4 3"], [RED, "2 10 5"]] },
    basket: { name: "a picnic basket", at: [[9, 42], [27, 42], [73, 42], [91, 42], [85, 66], [80, 90], [20, 90], [15, 66], [32, 19], [50, 9], [68, 19]],
      parts: [[BROWN, "0 1 2 3 4 5 6 7 0"], [RED, "7 4"], [BROWN, "1 8 9 10 2"]] },
    pumpkin: { name: "a jack-o’-lantern", at: [[50, 26], [26, 22], [8, 44], [13, 71], [34, 90], [66, 90], [87, 71], [92, 44], [74, 22], [43, 10], [58, 8]],
      parts: [[GOLD, "0 1 2 3 4 5 6 7 8 0"], [GREEN, "0 9 10 0"]],
      more: '<path d="M27 50l8-12 8 12zM57 50l8-12 8 12zM46 60l4-7 4 7zM24 64c8 4 14 5 18 5l4 5 4-5c10 1 18-1 26-5-4 12-14 18-26 18s-22-6-26-18z" fill="#8E4A1C"/>' },
    ghost: { name: "a ghost", at: [[38, 9], [62, 9], [79, 25], [83, 56], [86, 91], [68, 77], [50, 91], [32, 77], [14, 91], [17, 56], [21, 25]],
      parts: [[PURPLE, "0 1 2 3 4 5 6 7 8 9 10 0"]], more: eyes(12, 38, 4) + '<ellipse class="ink" cx="50" cy="54" rx="5" ry="7"/>' },
    bat: { name: "a bat", at: [[39, 24], [50, 35], [61, 24], [94, 22], [83, 60], [66, 50], [50, 80], [34, 50], [17, 60], [6, 22], [50, 58]],
      parts: [[PURPLE, "0 1 2 3 4 5 6 7 8 9 0"], [PURPLE, "7 10 5"]], more: eyes(6, 45, 2.2) },
    turkey: { name: "a turkey", at: [[9, 58], [19, 25], [50, 8], [81, 25], [91, 58], [50, 38], [66, 58], [63, 83], [50, 93], [37, 83], [34, 58]],
      parts: [[BROWN, "5 6 7 8 9 10 5"], [GOLD, "9 0 1 10 9"], [RED, "1 2 5 10 1"], [RED, "2 3 6 5 2"], [GOLD, "3 4 7 6 3"]], more: eyes(5, 54, 2) + '<path d="M46 60h8l-4 7z" fill="' + GOLD + '"/>' },
    // Every day
    butterfly: { name: "a butterfly", at: [[50, 30], [28, 10], [8, 34], [50, 52], [15, 68], [32, 90], [50, 74], [68, 90], [85, 68], [92, 34], [72, 10]],
      parts: [[BLUE, "0 1 2 3 0"], [BLUE, "0 10 9 3 0"], [GOLD, "3 4 5 6 3"], [GOLD, "3 8 7 6 3"]], more: '<path d="M50 30c-1-9-4-13-8-15M50 30c1-9 4-13 8-15" fill="none" stroke="' + BROWN + '" stroke-width="1.2" stroke-linecap="round"/>' },
    boat: { name: "a sailboat", at: [[48, 7], [65, 31], [82, 55], [48, 55], [48, 31], [15, 55], [48, 70], [8, 70], [24, 91], [76, 91], [92, 70]],
      parts: [[RED, "0 1 4 0"], [GOLD, "1 2 3 4 1"], [BLUE, "0 5 3 4 0"], [BROWN, "3 6"], [BROWN, "6 7 8 9 10 6"]] },
    fish: { name: "a fish", at: [[7, 50], [27, 28], [52, 21], [72, 41], [92, 20], [84, 50], [92, 80], [72, 59], [52, 79], [27, 72], [36, 50]],
      parts: [[GOLD, "1 2 3 7 8 9 10 1"], [RED, "0 1 10 9 0"], [RED, "3 4 5 6 7 3"]], more: '<circle class="ink" cx="21" cy="45" r="2.6"/>' },
    house: { name: "a little house", at: [[50, 8], [8, 45], [22, 45], [22, 91], [42, 91], [42, 66], [58, 66], [58, 91], [78, 91], [78, 45], [92, 45]],
      parts: [[RED, "0 1 2 9 10 0"], [GOLD, "2 3 4 5 6 7 8 9 2"], [BROWN, "4 7"]], more: '<g fill="#F3D48E" stroke="' + BROWN + '"><path d="M27 52h9v9h-9zM64 52h9v9h-9z"/><circle cx="50" cy="30" r="5"/></g>' },
    cat: { name: "a cat", at: [[15, 8], [36, 26], [64, 26], [85, 8], [91, 48], [78, 77], [50, 91], [22, 77], [9, 48], [50, 59], [50, 74]],
      parts: [[GOLD, "0 1 2 3 4 5 6 7 8 0"], [BROWN, "9 10"]],
      more: eyes(19, 48, 4) + '<path d="M50 74c-3 6-10 5-11 1M50 74c3 6 10 5 11 1M28 62l-15-2M28 67l-14 4M72 62l15-2M72 67l14 4" fill="none" stroke="' + BROWN + '" stroke-width="1.2" stroke-linecap="round"/>' },
    kite: { name: "a kite", at: [[38, 7], [10, 32], [38, 66], [66, 32], [38, 32], [51, 79], [39, 91], [57, 93], [72, 85], [80, 71], [92, 60]],
      parts: [[RED, "0 1 4 0"], [GOLD, "0 3 4 0"], [BLUE, "1 2 4 1"], [GREEN, "3 2 4 3"], [BROWN, "2 5 6 7 8 9 10"]] },
    leaf: { name: "a maple leaf", at: [[50, 7], [40, 29], [9, 28], [25, 52], [27, 75], [50, 71], [73, 75], [75, 52], [91, 28], [60, 29], [50, 93]],
      parts: [[RED, "0 1 2 3 4 5 6 7 8 9 0"], [BROWN, "5 10"], [BROWN, "0 5"]] },
    umbrella: { name: "an umbrella", at: [[50, 8], [24, 19], [8, 48], [35, 43], [50, 48], [65, 43], [92, 48], [76, 19], [50, 81], [38, 92], [26, 80]],
      parts: [[BLUE, "0 1 2 3 0"], [GOLD, "0 3 4 5 0"], [BLUE, "0 5 6 7 0"], [BROWN, "4 8 9 10"]] },
    mushroom: { name: "a mushroom", at: [[36, 11], [64, 11], [84, 27], [92, 51], [62, 51], [66, 87], [50, 93], [34, 87], [38, 51], [8, 51], [16, 27]],
      parts: [[RED, "0 1 2 3 4 8 9 10 0"], [BROWN, "4 5 6 7 8 4"]], more: '<g fill="#FFFAF0"><circle cx="50" cy="25" r="6"/><circle cx="29" cy="37" r="5"/><circle cx="71" cy="37" r="5"/></g>' },
    cup: { name: "a cup of tea", at: [[10, 34], [42, 34], [74, 34], [92, 44], [87, 63], [68, 62], [56, 79], [28, 79], [16, 62], [8, 93], [76, 93]],
      parts: [[BLUE, "0 1 2 5 6 7 8 0"], [BLUE, "2 3 4 5"], [GOLD, "7 9 10 6 7"]], more: '<path d="M32 25c-5-6 5-9 0-16M52 25c-5-6 5-9 0-16" fill="none" stroke="' + GRAY + '" stroke-width="2" stroke-linecap="round"/>' }
  };
  // Which ones a day can have, by the holiday's name in holidays.js. The first is for the day itself.
  var DAYS = {
    "New Year’s Eve": "clock", "New Year’s Day": "clock", "Martin Luther King Jr. Day": "dove", "Valentine’s Day": "heart", "Presidents’ Day": "hat",
    "St. Patrick’s Day": "shamrock", "Easter": "egg bunny", "Mother’s Day": "tulip", "Memorial Day": "poppy", "Juneteenth": "freedomStar", "Father’s Day": "tie",
    "Fourth of July": "star rocket", "Labor Day": "basket", "Halloween": "pumpkin ghost bat", "Veterans Day": "poppy", "Thanksgiving": "turkey leaf",
    christmas: "tree christmasStar bell gift stocking",
    everyday: "butterfly boat fish house cat kite heart tulip leaf umbrella mushroom cup"
  };
  return {
    all: ALL, days: DAYS,
    // The one for a tangle. turn: a number that goes up by one a day. first: true for the holiday's own puzzle on the day itself
    pick: function (christmas, holiday, turn, first) {
      var list = (holiday && DAYS[holiday.name] || DAYS[christmas ? "christmas" : "everyday"]).split(" ");
      return ALL[list[first ? 0 : turn % list.length]];
    }
  };
})();
