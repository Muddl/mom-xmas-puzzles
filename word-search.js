(function begin() {
  "use strict";
  // Right after an update, a saved copy of the page may not ask for daily.js yet.
  if (!window.daily) {
    var missing = document.createElement("script");
    missing.src = "daily.js";
    missing.onload = begin;
    return document.head.appendChild(missing);
  }

  // Add or remove words here: 4 to 8 letters, capitals, no spaces.
  var WORDS = ["SANTA", "SLEIGH", "HOLLY", "CANDLE", "ANGEL", "STAR", "TINSEL", "COCOA", "CAROLS",
    "MITTENS", "REINDEER", "STOCKING", "WREATH", "GARLAND", "SNOWMAN", "COOKIES", "PRESENT", "RIBBON",
    "BELLS", "CANDY", "ELVES", "JOLLY", "MERRY", "NUTMEG", "EGGNOG", "PINECONE", "ICICLE", "CHIMNEY",
    "SPRUCE", "SCARF", "NOEL", "GIFTS", "COZY", "FAMILY", "DRUMMER", "TURTLE", "YULETIDE", "PUDDING"];
  var SIZE = 8, HOW_MANY = 6;
  var DIRECTIONS = [[0, 1], [1, 0], [1, 1]]; // across, down, slanting down: never backwards

  var $ = function (id) { return document.getElementById(id); };
  var grid = $("letters");
  var daily = window.daily, day = daily.today, URL_HERE = "word-search.html";
  // round 0 is the day's own puzzle. found: [word, first cell, last cell]. hinted: words a hint pointed at.
  var state = { day: day, round: 0, found: [] };
  try {
    var saved = JSON.parse(localStorage.getItem("wordSearch"));
    if (saved && saved.day === day) state = saved;
  } catch (e) {}
  function save() { try { localStorage.setItem("wordSearch", JSON.stringify(state)); } catch (e) {} }

  var puzzle; // { letters: [64], places: { WORD: [cells] } }
  function build(random) {
    for (;;) {
      var pool = WORDS.slice(), letters = [], places = {}, left = HOW_MANY;
      while (left && pool.length) {
        var word = pool.splice(Math.floor(random() * pool.length), 1)[0];
        for (var tries = 0; tries < 60; tries++) {
          var d = DIRECTIONS[Math.floor(random() * 3)];
          var row = Math.floor(random() * (SIZE - d[0] * (word.length - 1)));
          var col = Math.floor(random() * (SIZE - d[1] * (word.length - 1)));
          var cells = word.split("").map(function (_, i) { return (row + d[0] * i) * SIZE + col + d[1] * i; });
          if (cells.every(function (c, i) { return !letters[c] || letters[c] === word[i]; })) {
            cells.forEach(function (c, i) { letters[c] = word[i]; });
            places[word] = cells;
            left--;
            break;
          }
        }
      }
      if (left) continue;
      for (var c = 0; c < SIZE * SIZE; c++) letters[c] = letters[c] || "AEIOULNRSTDGBCMPHY"[Math.floor(random() * 18)];
      return { letters: letters, places: places };
    }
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

  function isFound(word) { return state.found.some(function (f) { return f[0] === word; }); }

  function draw() {
    puzzle = build(daily.from(state.day * 1000 + state.round)); // the same day and round always give the same puzzle
    if ($("day")) $("day").textContent = state.round ? "An extra one" : "Today’s puzzle, the same for everyone";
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
    state.found.forEach(function (f) { mark(f[1], f[2], "found"); });
    start = current = live = null;
    showWords();
  }

  function showWords() {
    var list = $("words"), all = Object.keys(puzzle.places);
    list.textContent = "";
    all.forEach(function (word) {
      var li = document.createElement("li");
      li.textContent = word;
      if (isFound(word)) { li.className = "got"; li.setAttribute("aria-label", word + ", found"); }
      list.appendChild(li);
    });
    var finished = all.every(isFound);
    if (!finished) $("done").textContent = "";
    else {
      var hinted = state.hinted || [];
      if (!state.round) daily.finish(URL_HERE);
      daily.note($("done"), { game: "Christmas Word Search", url: URL_HERE, title: "You found them all!", today: !state.round, result: [
        state.found.map(function (f) { return hinted.indexOf(f[0]) < 0 ? "🎄" : "💡"; }).join(""),
        "All " + all.length + " words, " + (hinted.length ? hinted.length + (hinted.length === 1 ? " hint" : " hints") : "no hints")] });
    }
    $("hint").hidden = finished;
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
      mark(from, to, "found");
      showWords();
      if (Object.keys(puzzle.places).every(isFound)) daily.celebrate();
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
  function drop() { if (live) live.remove(); live = current = null; }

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
    var word = Object.keys(puzzle.places).filter(function (w) { return !isFound(w); })[0];
    setStart(null);
    state.hinted = (state.hinted || []).filter(function (w) { return w !== word; }).concat(word);
    save();
    buttons[puzzle.places[word][0]].classList.add("nudge");
  });
  $("next").addEventListener("click", function () {
    state = { day: day, round: state.round + 1, found: [] };
    save();
    draw();
  });

  draw();
  document.documentElement.classList.remove("waiting"); // drawn, so nothing will jump
})();
