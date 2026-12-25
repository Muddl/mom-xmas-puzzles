(function begin() {
  "use strict";
  // Right after an update, a saved copy of the page may not ask for daily.js yet.
  if (!window.daily) {
    var missing = document.createElement("script");
    missing.src = "daily.js";
    missing.onload = begin;
    return document.head.appendChild(missing);
  }

  // Add or remove words here: 4 to 8 letters, capitals, no spaces, at least a dozen to a theme.
  // The Christmas ones are used while the Christmas look is on. After that, each day takes the next theme.
  var CHRISTMAS = "SANTA SLEIGH HOLLY CANDLE ANGEL STAR TINSEL COCOA CAROLS MITTENS REINDEER STOCKING WREATH GARLAND SNOWMAN " +
    "COOKIES PRESENT RIBBON BELLS CANDY ELVES JOLLY MERRY NUTMEG EGGNOG PINECONE ICICLE CHIMNEY SPRUCE SCARF NOEL GIFTS COZY " +
    "FAMILY DRUMMER TURTLE YULETIDE PUDDING";
  // From December 26, 2026 these join in, and each word is used one day in four, so the same few don't keep coming back.
  var CHRISTMAS_MORE = " ORNAMENT SNOWFALL FROSTY BLITZEN DASHER PRANCER VIXEN COMET CUPID RUDOLPH WRAPPING GUMDROP LANTERN FIREWOOD HEARTH CHESTNUT WORKSHOP " +
    "NORTH POLAR BLANKET SWEATER PAJAMAS SLIPPERS TEDDY TRAIN BAUBLE MANGER SHEPHERD GLORIA TRUMPET CHOIR HYMN CHORUS KINGS CAMEL CINNAMON GINGER CLOVES " +
    "PECAN TURKEY FEAST CIDER TRUFFLE FUDGE TOFFEE MARZIPAN ALMOND ORANGE HOLIDAY WINTER SNOWBALL SLEDDING SKATES SKIING IGLOO PENGUIN FLURRY BALLET " +
    "TREETOP LIGHTS BOUGHS PEAR SWANS GEESE LORDS PIPERS MAIDS DOVES RINGS SILVER GOLD PEACE WONDER MAGIC JOYFUL BRIGHT GRANDMA COUSINS FRIENDS TOGETHER POSTCARD";
  var THEMES = {
    Garden: "DAISY TULIP ROSE TROWEL SEEDS BLOOM PETAL LILAC PANSY ZINNIA SPROUT BASKET LADYBUG WATERING MARIGOLD LAVENDER SUNSHINE HEDGE PEONY IRIS",
    Breakfast: "WAFFLES PANCAKE BAGEL TOAST OMELET CEREAL GRANOLA BACON SYRUP YOGURT MUFFIN COFFEE JUICE OATMEAL HONEY JELLY CREPES",
    Bird: "ROBIN WREN FINCH CARDINAL BLUEBIRD SPARROW HERON PUFFIN PELICAN FEATHER WARBLER ORIOLE FALCON SWAN GOOSE EAGLE STORK NEST THRUSH",
    Library: "NOVEL CHAPTER AUTHOR POETRY MYSTERY SHELVES READER BOOKMARK MEMOIR FICTION STORY PAGES SERIES CLASSIC COVER EDITOR LEGEND",
    Seaside: "SHELLS SEAGULL LAGOON BEACH OCEAN TIDES DOLPHIN STARFISH SANDALS UMBRELLA PEBBLES HARBOR SAILBOAT SURF CORAL ANCHOR LOBSTER BREEZE",
    Dance: "WALTZ TANGO BALLET POLKA FOXTROT RUMBA SALSA SWING TWIST BALLROOM STEPS PARTNER RHYTHM MUSIC TWIRL JIVE COSTUME",
    Kitchen: "SPOON WHISK KETTLE APRON RECIPE SKILLET PANTRY SPICES TEACUP PLATTER LADLE BAKING TIMER OVEN COLANDER BLENDER SAUCEPAN TOASTER GRATER",
    "Night Sky": "STARS PLANET COMET GALAXY SATURN JUPITER VENUS MARS ECLIPSE ORBIT METEOR ROCKET MOONBEAM TWILIGHT COSMOS NEPTUNE MERCURY ASTEROID",
    Woodland: "ACORN MAPLE WILLOW BIRCH FERN MOSS SQUIRREL HEDGEHOG TRAIL CABIN BROOK CHIPMUNK MUSHROOM TIMBER MEADOW BADGER CEDAR BRANCH",
    Jewelry: "NECKLACE BRACELET LOCKET PEARL DIAMOND EMERALD RUBY OPAL SAPPHIRE BROOCH EARRING CHARM TOPAZ GARNET JADE AMBER PENDANT GOLD",
    Fruit: "APPLE PEACH CHERRY MANGO BANANA LEMON KIWI PAPAYA APRICOT COCONUT RHUBARB CURRANT ORANGE PLUM MELON LIME QUINCE GUAVA",
    Music: "PIANO VIOLIN MELODY GUITAR RHYTHM CHORUS TRUMPET BALLAD HARMONY CELLO FLUTE BANJO TEMPO LYRICS DRUMS HARP CLARINET SONG",
    Picnic: "SANDWICH LEMONADE COOLER BLANKET BASKET NAPKIN PICKLES SALAD COOKIES THERMOS FRISBEE SUNSHINE CHEESE CRACKERS MEADOW SHADE",
    Weather: "RAINBOW THUNDER BREEZE DRIZZLE SUNNY CLOUDS FROST BLIZZARD HUMID FOGGY SHOWERS TORNADO SLEET WINDY PUDDLE MIST FORECAST HAIL",
    Movie: "POPCORN SCREEN TICKET ACTOR DIRECTOR COMEDY MYSTERY MUSICAL SCRIPT CAMERA PREMIERE SEQUEL WESTERN DRAMA TRAILER MATINEE",
    Baking: "FLOUR SUGAR BUTTER VANILLA MUFFIN SCONE BISCUIT BROWNIE CINNAMON FROSTING PASTRY DOUGH COOKIE CUPCAKE CARAMEL YEAST GINGER TART",
    Farm: "TRACTOR BARN ROOSTER HORSE PASTURE ORCHARD HAYSTACK CHICKEN SHEEP LAMB PIGLET FENCE SILO CORN GOAT PONY WAGON CALF",
    Color: "SCARLET CRIMSON YELLOW PURPLE ORANGE INDIGO VIOLET MAROON SILVER GOLDEN IVORY AMBER CORAL TEAL LAVENDER EMERALD MAGENTA CREAM",
    Travel: "SUITCASE PASSPORT TICKET AIRPLANE TRAIN HOTEL MUSEUM POSTCARD COMPASS LUGGAGE CAMERA JOURNEY ISLAND VOYAGE CRUISE DETOUR SOUVENIR",
    Vegetable: "CARROT CELERY SPINACH BROCCOLI CABBAGE ONION PEPPER RADISH TURNIP SQUASH ZUCCHINI POTATO LETTUCE GARLIC PARSNIP BEETS PUMPKIN KALE",
    Crafting: "QUILT THREAD NEEDLE CROCHET KNITTING RIBBON BUTTON FABRIC POTTERY SEWING SCISSORS YARN PATCHES FELT BEADS WEAVING THIMBLE CANVAS",
    Animal: "RABBIT TURTLE GIRAFFE ELEPHANT KITTEN PUPPY PANDA KOALA OTTER ZEBRA PENGUIN LLAMA HAMSTER MONKEY DONKEY LEOPARD BEAVER CAMEL",
    Dessert: "TRIFLE SUNDAE PUDDING COBBLER ECLAIR SORBET GELATO MOUSSE CUSTARD SHERBET TRUFFLE PARFAIT FUDGE TOFFEE MERINGUE STRUDEL",
    "Game Night": "CHECKERS CHESS DOMINO CARDS DICE BINGO JIGSAW RIDDLE TRIVIA SCORE WINNER TEAMS BOARD TOKEN SPINNER CHARADES PUZZLE RUMMY",
    Cozy: "BLANKET SLIPPERS TEAPOT CANDLE PILLOW NOVEL SWEATER COCOA QUILT CUSHION ARMCHAIR LANTERN PAJAMAS NAPS SOUP COTTAGE"
  };
  var SIZE = 8;
  // Which way each of the eight words runs, as [down, right]: mostly straight, some backwards, and only two on a slant.
  var ACROSS = [0, 1], BACK = [0, -1], DOWN = [1, 0], UP = [-1, 0], SLANTS = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
  var ENOUGH = 4; // at least this many squares belong to two words
  // Rude words that mustn't turn up by accident, in any direction. They're spelled backwards here.
  var NEVER = ["TIHS", "KCUF", "TNUC", "KCOC", "KCID", "GGIN", "TULS", "EPAR", "SSIP", "STIT", "ESRA", "NOOC", "EKIK", "KOOG", "XES", "TAHS", "DAED", "SEID", "KKK", "IZAN",
    "OMOH", "EKYD", "NMAD", "PARC", "DRUT", "SUNA", "BOOB", "TILC", "TAWT", "KNAW", "NROP", "TUMS", "EBUP", "ZZIJ", "EROHW", "HCTIB", "SINEP", "TRAF"];
  var LAYOUT = 2; // change this when the puzzles are made differently, so a saved one from before isn't mixed in

  // In letter.html the words come from someone's link instead: { words, from, note, seed, state, keep, found }, set by letter.js.
  var letter = window.letter;
  var christmas = window.dressPage(), emoji = christmas ? "🎄" : "🌼", name; // from look.js
  var $ = function (id) { return document.getElementById(id); };
  var grid = $("letters");
  var daily = window.daily, day = daily.today, URL_HERE = "word-search.html";
  // round 0 is the day's own puzzle. found: [word, first cell, last cell]. hinted: words a hint pointed at.
  function fresh(round) { return { day: day, round: round, found: [], layout: LAYOUT }; }
  var state = fresh(0);
  try {
    var saved = JSON.parse(localStorage.getItem("wordSearch"));
    if (saved && saved.day === day && saved.layout === LAYOUT) state = saved;
  } catch (e) {}
  function save() { if (letter) letter.keep(state); else try { localStorage.setItem("wordSearch", JSON.stringify(state)); } catch (e) {} }
  // From an extra one, the button goes back to today's until that's finished. kept: today's, as it was left.
  function toTodays() { return state.round > 0 && !daily.done(URL_HERE); }
  function another() {
    var before = state;
    if (toTodays()) state = before.kept || fresh(0);
    else {
      state = fresh(Math.max(before.round, before.last || 0) + 1);
      if (!before.round) state.kept = before;
    }
    state.last = Math.max(before.round, state.round); // so an extra one never comes up twice
  }

  var puzzle; // { letters: [64], places: { WORD: [cells] } }
  // tries: for words of someone's own, which might not fit together. It gives up after that many, with null.
  function build(random, list, tries) {
    function pick(list) { return list[Math.floor(random() * list.length)]; }
    function shuffled(list) {
      var from = list.slice(), to = [];
      while (from.length) to.push(from.splice(Math.floor(random() * from.length), 1)[0]);
      return to;
    }
    // Every place a word fits, with how many letters it would share with the words already there.
    function fits(word, way, letters) {
      var all = [];
      for (var i = 0; i < SIZE * SIZE; i++) {
        var row = Math.floor(i / SIZE) + way[0] * (word.length - 1), col = i % SIZE + way[1] * (word.length - 1), cells = [], shares = 0;
        if (row < 0 || row >= SIZE || col < 0 || col >= SIZE) continue;
        for (var n = 0; n < word.length; n++) {
          var cell = i + n * (way[0] * SIZE + way[1]);
          if (letters[cell] && letters[cell] !== word[n]) break;
          if (letters[cell]) shares++;
          cells.push(cell);
        }
        if (n === word.length) all.push({ cells: cells, shares: shares });
      }
      return all;
    }
    function count(word, letters) {
      return [ACROSS, BACK, DOWN, UP].concat(SLANTS).reduce(function (sum, way) { return sum + fits(word, way, letters).length; }, 0);
    }

    // Someone's own words can hold one of the others by accident, as GRAPE does. MOM reads the same both ways, so it counts twice.
    var never = tries ? NEVER.filter(function (n) { return !list.some(function (w) { return (w + " " + turned(w)).indexOf(n) >= 0; }); }) : NEVER;
    for (var tried = 0; !tries || tried < tries; tried++) {
      var ways = shuffled([ACROSS, ACROSS, BACK, DOWN, DOWN, UP, pick(SLANTS), pick(SLANTS)]);
      if (tries) ways = ways.slice(0, list.length);
      var words = shuffled(list).slice(0, ways.length), letters = [], places = {}, uses = [];
      var placed = words.every(function (word, w) {
        var all = fits(word, ways[w], letters), most = Math.max.apply(null, all.map(function (f) { return f.shares; }));
        if (!all.length) return false;
        var spot = pick(all.filter(function (f) { return f.shares === most; })); // crossing the others where it can
        spot.cells.forEach(function (c, i) { letters[c] = word[i]; uses[c] = (uses[c] || 0) + 1; });
        places[word] = spot.cells;
        return true;
      });
      if (!placed || uses.filter(function (n) { return n > 1; }).length < (tries ? 0 : ENOUGH)) continue;
      // The gaps get letters from the same words, so there are some false starts.
      var spare = words.join("");
      for (var c = 0; c < SIZE * SIZE; c++) letters[c] = letters[c] || pick(spare);
      var clear = words.every(function (word) { return count(word, letters) === (word === turned(word) ? 2 : 1); }) && !never.some(function (word) { return count(word, letters); });
      if (clear) return { letters: letters, places: places };
    }
    return null;
  }
  function turned(word) { return word.split("").reverse().join(""); }
  if (letter) {
    letter.build = function (seed, words) { return build(daily.from(seed), words, 4000); };
    letter.rude = function (words) { return words.filter(function (w) { return NEVER.indexOf(turned(w)) >= 0; })[0]; };
    if (!letter.words) return; // one is being written, so there's nothing to play yet
    state = letter.state;
  }

  function lineBetween(from, to) {
    var r = Math.floor(to / SIZE) - Math.floor(from / SIZE), c = to % SIZE - from % SIZE;
    var steps = Math.max(Math.abs(r), Math.abs(c));
    if (r && c && Math.abs(r) !== Math.abs(c)) return null;
    var cells = [];
    for (var i = 0; i <= steps; i++) cells.push(from + (steps ? (r / steps * SIZE + c / steps) * i : 0));
    return cells;
  }

  var svg, live, buttons = [], start = null, current = null;
  function mark(from, to, className) {
    var line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("class", className);
    stretch(line, from, to);
    svg.appendChild(line);
    return line;
  }
  function stretch(line, from, to) {
    line.setAttribute("x1", from % SIZE + .5); line.setAttribute("y1", Math.floor(from / SIZE) + .5);
    line.setAttribute("x2", to % SIZE + .5 + .001); line.setAttribute("y2", Math.floor(to / SIZE) + .5);
  }

  // Each word has a color of its own, the same on the letters as in the list.
  function ribbon(word) { return "ribbon-" + Object.keys(puzzle.places).indexOf(word) % 8; }
  function isFound(word) { return state.found.some(function (f) { return f[0] === word; }); }

  function draw() {
    var themes = Object.keys(THEMES), theme = themes[(state.day + state.round) % themes.length], list = THEMES[theme];
    var special = !state.round && window.holiday && window.holiday.today && window.holiday; // the day's own puzzle, from holidays.js
    if (christmas) {
      theme = "Christmas";
      list = CHRISTMAS;
      if (state.day >= 20813) list = (CHRISTMAS + CHRISTMAS_MORE).split(" ").filter(function (w, i) { return (i + state.day + state.round) % 4 === 0; }).join(" ");
    }
    if (special) { theme = special.title || special.name; list = special.words; }
    name = theme + " Word Search";
    document.title = document.querySelector("h1").textContent = name;
    // The same day and round always give the same puzzle.
    puzzle = letter ? letter.build(letter.seed, letter.words) : build(daily.from(state.day * 1000 + state.round), list.split(" "));
    if (letter) document.title = document.querySelector("h1").textContent = letter.title;
    grid.textContent = "";
    svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 " + SIZE + " " + SIZE);
    svg.setAttribute("aria-hidden", "true");
    grid.appendChild(svg);
    buttons = puzzle.letters.map(function (letter, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = letter;
      b.setAttribute("data-cell", i);
      b.setAttribute("aria-label", letter + ", row " + (Math.floor(i / SIZE) + 1) + ", column " + (i % SIZE + 1));
      grid.appendChild(b);
      return b;
    });
    grid.classList.remove("solved");
    state.found.forEach(function (f) { mark(f[1], f[2], "found " + ribbon(f[0])); });
    start = current = live = null;
    showWords();
  }

  // Small movements. A daily.js saved before an update may not have them yet.
  var move = window.daily.move || function () {}, moveAll = window.daily.moveAll || function () {}, sparkle = window.daily.sparkle || function () {};
  function showWords(just) {
    var list = $("words"), all = Object.keys(puzzle.places);
    list.textContent = "";
    all.forEach(function (word) {
      var li = document.createElement("li");
      li.textContent = word;
      if (isFound(word)) { li.className = "got " + ribbon(word); li.setAttribute("aria-label", word + ", found"); }
      list.appendChild(li);
      if (word === just) move(li, "pop");
    });
    var finished = all.every(isFound);
    if (!finished) $("done").textContent = "";
    else if (letter) letter.found($("done"));
    else {
      var hinted = state.hinted || [];
      if (!state.round) daily.finish(URL_HERE);
      daily.note($("done"), { game: name, url: URL_HERE, title: "You found them all!", today: !state.round, result: [
        state.found.map(function (f) { return hinted.indexOf(f[0]) < 0 ? emoji : "💡"; }).join(""),
        "All " + all.length + " words, " + (hinted.length ? hinted.length + (hinted.length === 1 ? " hint" : " hints") : "no hints")] });
    }
    $("hint").hidden = finished;
    if (finished) {
      var used = [].concat.apply([], all.map(function (w) { return puzzle.places[w]; }));
      buttons.forEach(function (b, i) { b.classList.toggle("spare", used.indexOf(i) < 0); }); // the words stay, and the rest steps back
      grid.classList.add("solved");
    }
    today();
    if ($("next")) $("next").textContent = toTodays() ? "Today’s word search" : "New word search";
  }

  // The line above the letters says which puzzle this is, until a hint needs it.
  function today(hint) {
    var line = $("day"), words = hint || (state.round ? toTodays() ? "An extra one. Today’s is saved" : "An extra one" : "Today’s word search" + (document.documentElement.classList.contains("knows") ? "" : ", the same for everyone"));
    if (line && line.textContent !== words) line.textContent = words; // or a screen reader says it again with every word found
  }

  function choose(from, to) {
    var cells = lineBetween(from, to);
    if (!cells) return;
    var text = cells.map(function (c) { return puzzle.letters[c]; }).join("");
    var backwards = text.split("").reverse().join("");
    Object.keys(puzzle.places).forEach(function (word) {
      if ((word !== text && word !== backwards) || isFound(word)) return;
      state.found.push([word, from, to]);
      save();
      mark(from, to, "found new " + ribbon(word)).setAttribute("pathLength", 1); // drawn along the word
      showWords(word);
      if (Object.keys(puzzle.places).every(isFound) && window.daily.ripple) window.daily.ripple(buttons, buttons[to]);
      else moveAll(cells.map(function (c) { return buttons[c]; }), "pop", 40);
      sparkle(buttons[cells[cells.length - 1]], cells.length * 40);
      if (!Object.keys(puzzle.places).every(isFound)) return;
      if (letter) daily.finish("letter.html"); // a flower for the garden
      daily.celebrate();
    });
  }

  function setStart(cell) {
    buttons.forEach(function (b, i) { b.classList.toggle("start", i === cell); b.classList.remove("nudge"); });
    start = cell;
  }
  // One tap picks the first letter, the next picks the last.
  function tap(cell) {
    if (start === null) return setStart(cell);
    var from = start;
    setStart(null);
    if (from !== cell) choose(from, cell);
  }

  function cellAt(event) {
    var box = svg.getBoundingClientRect();
    var c = Math.floor((event.clientX - box.left) / box.width * SIZE);
    var r = Math.floor((event.clientY - box.top) / box.height * SIZE);
    return c < 0 || r < 0 || c >= SIZE || r >= SIZE ? null : r * SIZE + c;
  }
  function drop() {
    var line = live;
    live = current = null;
    light();
    if (!line) return;
    if (!line.animate || document.documentElement.classList.contains("still")) return line.remove();
    line.setAttribute("class", "going"); // it fades, rather than being snatched away
    line.animate([{ opacity: .55 }, { opacity: 0 }], { duration: 220, fill: "forwards" }).onfinish = line.remove.bind(line);
  }
  // The letters under the line being drawn stand up a little.
  function light(from, to) {
    var under = from === undefined ? [] : lineBetween(from, to) || [];
    buttons.forEach(function (b, i) { b.classList.toggle("lit", under.indexOf(i) >= 0); });
  }

  grid.addEventListener("pointerdown", function (e) {
    var cell = cellAt(e);
    if (cell === null) return;
    grid.setPointerCapture(e.pointerId);
    current = { from: cell, to: cell };
  });
  grid.addEventListener("pointermove", function (e) {
    var cell = current && cellAt(e);
    if (cell === null || !current || cell === current.to || !lineBetween(current.from, cell)) return;
    setStart(null);
    current.to = cell;
    if (!live) live = mark(current.from, cell, "live"); else stretch(live, current.from, cell);
    light(current.from, cell);
  });
  grid.addEventListener("pointerup", function () {
    var c = current, dragged = live;
    drop();
    if (!c) return;
    if (dragged) choose(c.from, c.to); else tap(c.from);
  });
  grid.addEventListener("pointercancel", drop);
  // Keyboards and VoiceOver click without a pointer.
  grid.addEventListener("click", function (e) {
    var cell = e.target.getAttribute("data-cell");
    if (e.detail === 0 && cell !== null) tap(Number(cell));
  });

  $("hint").addEventListener("click", function () {
    var word = Object.keys(puzzle.places).filter(function (w) { return !isFound(w); })[0], cells = puzzle.places[word];
    var again = buttons[cells[0]].classList.contains("nudge"); // a second hint for a word circles its last letter too
    setStart(null);
    state.hinted = (state.hinted || []).filter(function (w) { return w !== word; }).concat(word);
    save();
    var circled = again ? [cells[0], cells[cells.length - 1]] : [cells[0]];
    circled.forEach(function (c) { buttons[c].classList.add("nudge"); });
    [].forEach.call($("words").children, function (li) { li.classList.toggle("asked", li.textContent === word); });
    today(word + (again ? " starts and ends here" : " starts here"));
    move(buttons[circled[circled.length - 1]], "pop");
    if (window.daily.reveal) window.daily.reveal(buttons[circled[circled.length - 1]]);
  });
  if ($("next")) $("next").addEventListener("click", function () {
    another();
    save();
    draw();
    move(grid, "drop");
    scrollTo(0, 0);
  });

  draw();
  document.documentElement.classList.remove("waiting"); // drawn, so nothing will jump
})();
