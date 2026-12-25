// Little Crossword: eight or ten short words, with a new one every day. The words and clues are in crossword-words.js.
(function () {
  "use strict";
  var SIZE = 7, URL_HERE = "crossword.html";

  // Where the letters go. Every word is 3 to 5 letters and crosses at least two others.
  var SHAPES = [
    "..ooooo ..o...o ..o.ooo o.o.o.o ooo.o.. o...o.. ooooo..",
    "....ooo ....o.o o.ooooo o.o.o.o ooooo.o o.o.... ooo....",
    "...oooo ....o.o ..ooooo o.o.o.o ooooo.. o.o.... oooo...",
    "..ooooo ....o.o o.ooooo o.o.o.o ooooo.o o.o.... ooooo..",
    "ooooo.. o...o.. ooo.ooo o.o.o.o ooo.ooo ..o...o ..ooooo",
    "ooooo.. o...o.. o..oooo o.o.o.o oooo..o ..o...o ..ooooo",
    "oooo... o.o.... o.ooooo o.o.o.o ooooo.o ....o.o ...oooo",
    "ooooo.. o...o.. o...ooo o.o.o.o ooo...o ..o...o ..ooooo",
    "ooo.... o.o.... o.ooooo o.o.o.o ooooo.o ....o.o ....ooo"
  ];

  var daily = window.daily, christmas = window.dressPage(); // from look.js
  var $ = function (id) { return document.getElementById(id); };
  var grid = $("grid");

  // ---- Making a crossword ----
  function read(text) {
    var clues = {};
    text.trim().split("\n").forEach(function (line) {
      var parts = line.split("|");
      if (parts.length === 2) clues[parts[0].trim()] = parts[1].trim();
    });
    return clues;
  }
  var many = daily.today >= 20813 && window.CROSSWORD_MORE; // the day the newer words join in
  var CLUES = read(window.CROSSWORD + (many || "")), OWN = window.holiday && (window.CROSSWORD_HOLIDAYS || {})[window.holiday.name];
  var FESTIVE = OWN ? read(OWN) : christmas ? read(window.CROSSWORD_CHRISTMAS + (many && window.CROSSWORD_CHRISTMAS_MORE || "")) : {};
  function clueFor(word) { return FESTIVE[word] || CLUES[word]; }
  function shuffle(list, random) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(random() * (i + 1)), swap = list[i];
      list[i] = list[j];
      list[j] = swap;
    }
    return list;
  }

  // The places for words: { across: true, cells: [square numbers], number }.
  function places(open) {
    var found = [];
    [true, false].forEach(function (across) {
      for (var line = 0; line < SIZE; line++) {
        var cells = [];
        for (var n = 0; n <= SIZE; n++) {
          var i = across ? line * SIZE + n : n * SIZE + line;
          if (n < SIZE && open[i]) { cells.push(i); continue; }
          if (cells.length > 1) found.push({ across: across, cells: cells });
          cells = [];
        }
      }
    });
    var number = 0, numbers = {};
    open.forEach(function (o, i) {
      if (found.some(function (p) { return p.cells[0] === i; })) numbers[i] = ++number;
    });
    found.forEach(function (p) { p.number = numbers[p.cells[0]]; });
    return found;
  }
  // BELL and BELLS, or SNOW and SNOWY, shouldn't meet.
  function alike(a, b) { return a.indexOf(b) === 0 || b.indexOf(a) === 0; }

  // Each word is in one day of every fifteen, so none comes back too soon. There are fewer for Christmas, so those are in one
  // day of eight, and a holiday's own always are.
  function isIn(word, turn) {
    if (OWN && word in FESTIVE) return true;
    var days = !many ? 3 : !(word in FESTIVE) ? 15 : window.CROSSWORD_CHRISTMAS_MORE ? 8 : 3;
    var sum = turn;
    for (var i = 0; i < word.length; i++) sum += word.charCodeAt(i) * (i + 1);
    return sum % days === 0;
  }

  function build(random, turn) {
    var festive = Object.keys(FESTIVE);
    for (var tried = 0; ; tried++) {
      if (tried > 60) turn += many ? 4 : 1, tried = 0; // the day's words don't fit together, so try those of a day that isn't close
      var open = SHAPES[Math.floor(random() * SHAPES.length)].replace(/ /g, "").split("").map(function (c) { return c === "o"; });
      var all = places(open), letters = [], used = [], tries = 0;
      var words = shuffle(Object.keys(CLUES).filter(function (w) { return !(w in FESTIVE); }).concat(festive).filter(function (w) { return isIn(w, turn); }), random);
      var fits = function (place, word) {
        return word.length === place.cells.length && !used.some(function (u) { return alike(u, word); }) &&
          place.cells.every(function (i, n) { return !letters[i] || letters[i] === word[n]; });
      };
      // Fill the place with the fewest choices first, and step back when one has none.
      var fill = function (left) {
        if (!left.length) return true;
        if (++tries > 400) return false;
        var best = null, choices = null;
        left.forEach(function (p) {
          // At Christmas and on holidays, two that don't cross are festive for certain.
          var some = words.filter(function (w) { return fits(p, w) && (!p.festive || w in FESTIVE); });
          if (!choices || some.length < choices.length) { best = p; choices = some; }
        });
        return choices.some(function (word) {
          var before = best.cells.map(function (i) { return letters[i]; });
          best.cells.forEach(function (i, n) { letters[i] = word[n]; });
          used.push(word);
          best.word = word;
          if (fill(left.filter(function (p) { return p !== best; }))) return true;
          used.pop();
          best.cells.forEach(function (i, n) { letters[i] = before[n]; });
          return false;
        });
      };
      if (festive.length) shuffle(all.filter(function (p) { return p.across; }), random).slice(0, 2).forEach(function (p) { p.festive = true; });
      if (!fill(all)) continue;
      // Start over if a clue has another answer in it.
      var clues = " " + all.map(function (p) { return clueFor(p.word); }).join(" ").toUpperCase().replace(/[^A-Z]+/g, " ") + " ";
      if (!used.some(function (w) { return clues.indexOf(" " + w + " ") >= 0; })) return { places: all, letters: letters };
    }
  }

  // ---- Playing ----
  // state.letters: what's been typed, by square. Everyone gets the same one each day, and round counts the extra ones.
  function fresh(round) { return { day: daily.today, round: round, letters: {}, hints: 0 }; }
  var state = null, puzzle, cells = {}, here = 0, word = null, asked = null, wrong = -1;
  try { state = JSON.parse(localStorage.getItem("crossword")); } catch (e) {}
  if (!state || state.day !== daily.today || !state.letters) state = fresh(daily.done(URL_HERE) ? 1 : 0);
  function save() { try { localStorage.setItem("crossword", JSON.stringify(state)); } catch (e) {} }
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

  function squares() { return Object.keys(cells).map(Number); }
  function isEmpty(i) { return !state.letters[i]; }
  function isRight(i) { return state.letters[i] === puzzle.letters[i]; }
  function finished() { return squares().every(isRight); }
  function wordsAt(i) { return puzzle.places.filter(function (p) { return p.cells.indexOf(i) >= 0; }); }
  function named(p) { return p.number + " " + (p.across ? "across" : "down"); }
  function say(words) { $("say").textContent = words; }

  function go(i, place) {
    here = i;
    word = place || wordsAt(i).filter(function (p) { return p === word || (word && p.across === word.across); })[0] || wordsAt(i)[0];
    show();
  }
  // Start a word at its first empty square.
  function begin(place) {
    var empty = place.cells.filter(isEmpty);
    go(empty.length ? empty[0] : place.cells[0], place);
  }
  function step(by) {
    var all = puzzle.places;
    begin(all[(all.indexOf(word) + by + all.length) % all.length]);
  }

  // What grows in the squares with no letter: a flower, a leaf or a berry twig, in some of them.
  var PETALS = ["#D9776F", "#E0AE3C", "#7B4B6E", "#4F86A0"];
  function sprig(i) {
    var kind = (i * 5 + Math.floor(i / SIZE) * 4 + state.day + state.round) % 7, c = PETALS[(i * 3 + state.day) % 4];
    if (kind > 3) return "";
    return '<svg viewBox="0 0 48 48">' + (kind < 2 ? '<g fill="' + c + '">' + [0, 72, 144, 216, 288].map(function (n) { return '<circle cx="24" cy="14" r="7.5" transform="rotate(' + n + ' 24 24)"/>'; }).join("") + '</g><circle cx="24" cy="24" r="5.5" fill="' + (c === PETALS[1] ? "#8E5A2E" : "#E0AE3C") + '"/>' :
      kind === 2 ? '<path d="M24 42C10 34 12 16 24 7c12 9 14 27 0 35z" fill="#7FA083"/><path d="M24 41V16M24 32l6-6M24 27l-6-6" fill="none" stroke="#55704F" stroke-width="2.4" stroke-linecap="round"/>' :
      '<path d="M14 42C18 30 24 20 36 10M21 29l-8-5M27 21l-5-9M24 25l11 3" fill="none" stroke="#7FA083" stroke-width="3" stroke-linecap="round"/><g fill="' + c + '"><circle cx="37" cy="9" r="5"/><circle cx="12" cy="23" r="5"/><circle cx="21" cy="10" r="5"/><circle cx="36" cy="29" r="5"/></g>') + "</svg>";
  }

  function draw() {
    puzzle = build(daily.from(state.day * 1000 + 900 + state.round), state.day + state.round);
    $("day").textContent = state.round ? toTodays() ? "An extra one. Today’s is saved" : "An extra one" : "Today’s crossword" + (document.documentElement.classList.contains("knows") ? "" : ", the same for everyone");
    grid.textContent = "";
    grid.classList.remove("solved", "blooming");
    asked = null;
    cells = {};
    for (var i = 0; i < SIZE * SIZE; i++) {
      var open = !!puzzle.letters[i], box = document.createElement(open ? "button" : "i");
      grid.appendChild(box);
      if (!open) {
        box.setAttribute("aria-hidden", "true");
        box.innerHTML = sprig(i); // a bud between the words, in flower once it's solved
        continue;
      }
      box.type = "button";
      box.setAttribute("data-cell", i);
      box.innerHTML = "<b></b>";
      cells[i] = box;
    }
    puzzle.places.forEach(function (p) { cells[p.cells[0]].setAttribute("data-number", p.number); });
    wrong = -1;
    say("");
    word = null;
    begin(puzzle.places.filter(function (p) { return p.cells.some(isEmpty); })[0] || puzzle.places[0]);
  }

  function show() {
    squares().forEach(function (i) {
      var box = cells[i], letter = state.letters[i] || "";
      box.lastChild.textContent = letter;
      box.className = i === here ? "here" : word.cells.indexOf(i) >= 0 ? "word" : "";
      if (i === wrong) box.className += " wrong";
      box.setAttribute("aria-pressed", String(i === here));
      box.setAttribute("aria-label", (letter || "Empty") + ", row " + (Math.floor(i / SIZE) + 1) + ", column " + (i % SIZE + 1) + ", " +
        wordsAt(i).map(named).join(" and "));
    });
    $("clue").textContent = "";
    var label = document.createElement("b");
    label.textContent = named(word).replace("a", "A").replace("d", "D");
    $("clue").appendChild(label);
    $("clue").appendChild(document.createTextNode(clueFor(word.word)));
    if (asked && asked !== word) move($("clue"), "drop"); // a new clue arrives
    asked = word;

    var won = finished();
    $("clues").hidden = $("keys").hidden = $("hint").hidden = won;
    if (won && !state.round) daily.finish(URL_HERE);
    $("next").textContent = toTodays() ? "Today’s crossword" : "New crossword";
    if (!won) return;
    squares().forEach(function (i) { cells[i].className = ""; });
    grid.classList.add("solved");
    daily.note($("say"), { game: "Little Crossword", url: URL_HERE, title: "You solved it!", today: !state.round, result: [
      puzzle.places.map(function () { return christmas ? "🎄" : "✏️"; }).join(""),
      "All " + puzzle.places.length + " words, " + (state.hints ? state.hints + (state.hints === 1 ? " hint" : " hints") : "no hints")] });
  }

  // Small movements. A daily.js saved before an update may not have them yet.
  var move = window.daily.move || function () {}, moveAll = window.daily.moveAll || function () {}, reveal = window.daily.reveal || function () {};
  // A letter lands, and a word that's now full ripples, right or not.
  function land(i) {
    move(cells[i].lastChild, "pop");
    wordsAt(i).forEach(function (p) { if (!p.cells.some(isEmpty)) moveAll(p.cells.map(function (c) { return cells[c].lastChild; }), "pop", 45); });
  }

  // Put a letter in the square, and go on to the next one that's empty. Typing over a letter goes along the word, so it can be put right.
  function put(letter) {
    if (finished()) return;
    var over = !isEmpty(here) && word.cells[word.cells.indexOf(here) + 1];
    if (here === wrong) wrong = -1;
    state.letters[here] = letter;
    save();
    say("");
    cells[here].lastChild.textContent = letter;
    land(here);
    if (finished()) {
      var last = here;
      [].forEach.call(grid.querySelectorAll("i svg"), function (s) { // the nearest flower opens first
        var n = [].indexOf.call(grid.children, s.parentNode), x = n % SIZE - last % SIZE, y = Math.floor(n / SIZE) - Math.floor(last / SIZE);
        s.style.animationDelay = Math.round(Math.sqrt(x * x + y * y) * 90 + 150) + "ms";
      });
      grid.classList.add("blooming");
      show();
      if (daily.ripple) daily.ripple(squares().map(function (i) { return cells[i]; }), cells[here]);
      return daily.celebrate();
    }
    var after = word.cells.slice(word.cells.indexOf(here) + 1).concat(word.cells), next = after.filter(isEmpty)[0];
    if (over || next !== undefined) go(over || next, word);
    if (next !== undefined) return;
    var order = puzzle.places, from = order.indexOf(word);
    var open = order.slice(from).concat(order).filter(function (p) { return p.cells.some(isEmpty); })[0];
    if (open) return over || begin(open);
    show();
    say("It’s full, but a letter or two isn’t right. A hint will find it.");
  }
  function rub() {
    if (finished()) return;
    say("");
    if (isEmpty(here)) here = word.cells[Math.max(0, word.cells.indexOf(here) - 1)];
    if (here === wrong) wrong = -1;
    delete state.letters[here];
    save();
    show();
  }

  grid.addEventListener("click", function (e) {
    var box = e.target.closest("[data-cell]");
    if (!box || finished()) return;
    var i = Number(box.getAttribute("data-cell")), other = wordsAt(i).filter(function (p) { return p !== word; })[0];
    say("");
    go(i, i === here ? other || word : null); // a second tap turns the corner
  });

  ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"].forEach(function (row) {
    row.split("").forEach(function (letter) {
      var key = document.createElement("button");
      key.type = "button";
      key.textContent = letter;
      if (letter === "A" || letter === "Z") key.className = letter.toLowerCase();
      key.addEventListener("click", function () { put(letter); });
      $("keys").appendChild(key);
    });
  });
  var eraser = document.createElement("button");
  eraser.type = "button";
  eraser.className = "rub";
  eraser.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M8.5 5.5H21v13H8.5L2.5 12zM12 9l6 6M18 9l-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  eraser.setAttribute("aria-label", "Erase");
  eraser.addEventListener("click", rub);
  $("keys").appendChild(eraser);

  // A computer's or tablet's own keyboard works too.
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || finished()) return;
    var arrow = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -SIZE, ArrowDown: SIZE }[e.key];
    if (/^[a-z]$/i.test(e.key)) put(e.key.toUpperCase());
    else if (e.key === "Backspace") rub();
    else if (arrow) {
      var to = here + arrow, across = Math.abs(arrow) === 1;
      if (!cells[to] || (across && Math.floor(to / SIZE) !== Math.floor(here / SIZE))) return;
      go(to, wordsAt(to).filter(function (p) { return p.across === across; })[0]);
    } else return;
    e.preventDefault();
  });

  $("back").addEventListener("click", function () { step(-1); });
  $("on").addEventListener("click", function () { step(1); });
  $("hint").addEventListener("click", function () {
    state.hints++;
    var bad = squares().filter(function (i) { return !isEmpty(i) && !isRight(i); })[0];
    if (bad !== undefined) {
      save();
      wrong = bad;
      go(bad);
      reveal(cells[bad]);
      return say("This letter isn’t right. Type another over it.");
    }
    if (!isEmpty(here)) begin(word.cells.some(isEmpty) ? word : puzzle.places.filter(function (p) { return p.cells.some(isEmpty); })[0]);
    var filled = here;
    put(puzzle.letters[here]);
    reveal(cells[filled]);
  });
  $("next").addEventListener("click", function () {
    another();
    save();
    draw();
    move(grid, "drop");
    scrollTo(0, 0);
  });

  draw();
  document.documentElement.classList.remove("waiting"); // drawn, so nothing will jump
})();
