// Sudoku, in three levels, each with its own puzzle a day. Every one can be worked out a certain step at a time, never by guessing,
// and the same steps give the hints.
(function () {
  "use strict";
  var LEVELS = { gentle: { name: "Gentle", leave: 38, how: 1 }, medium: { name: "Medium", leave: 30, how: 2 }, hard: { name: "Harder", leave: 24, how: 3 } };
  var level = (/level=(\w+)/.exec(location.search) || [])[1];
  // The level picked last is where it opens from then on.
  try {
    if (LEVELS[level]) localStorage.setItem("sudoku-level", JSON.stringify(level));
    else level = JSON.parse(localStorage.getItem("sudoku-level"));
  } catch (e) {}
  if (!LEVELS[level]) level = "gentle";
  var URL_HERE = "sudoku.html" + (level === "gentle" ? "" : "?level=" + level);
  var $ = function (id) { return document.getElementById(id); }, board = $("board");
  var ALL = [], GROUPS = [], NEAR = [];
  for (var n = 0; n < 81; n++) ALL.push(n);
  function rowOf(i) { return Math.floor(i / 9); }
  function columnOf(i) { return i % 9; }
  function boxOf(i) { return Math.floor(rowOf(i) / 3) * 3 + Math.floor(columnOf(i) / 3); }
  [["row", rowOf], ["column", columnOf], ["box", boxOf]].forEach(function (kind) {
    for (var g = 0; g < 9; g++) GROUPS.push({ kind: kind[0], cells: ALL.filter(function (i) { return kind[1](i) === g; }) });
  });
  ALL.forEach(function (i) {
    NEAR[i] = ALL.filter(function (j) { return j !== i && (rowOf(i) === rowOf(j) || columnOf(i) === columnOf(j) || boxOf(i) === boxOf(j)); });
  });

  // ---- Working one out ----
  // Which numbers each empty square could still be, as bits: 1 is bit 0.
  function open(cells) {
    return cells.map(function (value, i) {
      if (value) return 0;
      var can = 511;
      NEAR[i].forEach(function (j) { if (cells[j]) can &= ~(1 << cells[j] - 1); });
      return can;
    });
  }
  function count(bits) { var c = 0; for (; bits; bits &= bits - 1) c++; return c; }
  function numberOf(bit) { return Math.round(Math.log(bit) / Math.LN2) + 1; }

  // The next square that's certain: { cell, value, group } where it's the number's only place in the group, or without a group, its only number.
  function certain(cells, can) {
    for (var g = 26; g >= 0; g--) for (var v = 0; v < 9; v++) { // boxes first, the easiest to see
      var spots = GROUPS[g].cells.filter(function (i) { return can[i] & 1 << v; });
      if (spots.length === 1) return { cell: spots[0], value: v + 1, group: GROUPS[g] };
    }
    for (var i = 0; i < 81; i++) if (!cells[i] && count(can[i]) === 1) return { cell: i, value: numberOf(can[i]) };
    return null;
  }
  // The harder steps rule numbers out: two squares that share the same two, and a number held to one line of a box.
  function narrow(can) {
    var changed = false;
    function rule(i, bits) { if (can[i] & bits) { can[i] &= ~bits; changed = true; } }
    GROUPS.forEach(function (g) {
      g.cells.forEach(function (a) {
        if (count(can[a]) !== 2) return;
        g.cells.forEach(function (b) {
          if (b > a && can[b] === can[a]) g.cells.forEach(function (c) { if (c !== a && c !== b) rule(c, can[a]); });
        });
      });
      for (var v = 0; v < 9; v++) {
        var spots = g.cells.filter(function (i) { return can[i] & 1 << v; });
        if (spots.length < 2 || spots.length > 3) continue;
        GROUPS.forEach(function (other) {
          if (other === g || !spots.every(function (i) { return other.cells.indexOf(i) >= 0; })) return;
          other.cells.forEach(function (i) { if (spots.indexOf(i) < 0) rule(i, 1 << v); });
        });
      }
    });
    return changed;
  }
  // how: 1 only looks for a number's one place in a box, row or column, 2 also for a square's one number, 3 also narrows down.
  function solves(start, how) {
    var cells = start.slice(), can = open(cells), left = cells.filter(function (v) { return !v; }).length;
    while (left) {
      var step = certain(cells, can);
      if (step && how === 1 && !step.group) step = null;
      if (!step) { if (how > 2 && narrow(can)) continue; return false; }
      cells[step.cell] = step.value;
      can[step.cell] = 0;
      NEAR[step.cell].forEach(function (j) { can[j] &= ~(1 << step.value - 1); });
      left--;
    }
    return true;
  }

  // ---- Making one ----
  function shuffle(list, random) {
    for (var i = list.length - 1; i > 0; i--) { var j = Math.floor(random() * (i + 1)), t = list[i]; list[i] = list[j]; list[j] = t; }
    return list;
  }
  // A full grid: one that fits, with its numbers, rows, columns and boxes mixed up in ways that keep it right.
  function full(random) {
    function order() {
      return [].concat.apply([], shuffle([0, 1, 2], random).map(function (b) { return shuffle([0, 1, 2], random).map(function (r) { return b * 3 + r; }); }));
    }
    var rows = order(), columns = order(), names = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], random), turned = random() < .5;
    return ALL.map(function (i) {
      var r = rows[turned ? columnOf(i) : rowOf(i)], c = columns[turned ? rowOf(i) : columnOf(i)];
      return names[(r * 3 + Math.floor(r / 3) + c) % 9];
    });
  }
  // Takes numbers away two at a time, opposite each other, for as long as it can still be worked out.
  function make(random) {
    var answer = full(random), cells = answer.slice(), left = 81, want = LEVELS[level];
    shuffle(ALL.slice(0, 41), random).forEach(function (i) {
      if (left <= want.leave) return;
      var j = 80 - i, was = [cells[i], cells[j]];
      cells[i] = cells[j] = 0;
      if (solves(cells, want.how)) left -= i === j ? 1 : 2; else { cells[i] = was[0]; cells[j] = was[1]; }
    });
    return { answer: answer, given: cells };
  }

  // ---- Playing ----
  // state.put: the numbers filled in, by square. state.notes: small ones, as bits. notes stay when a number is rubbed out.
  var game = window.play({
    key: "sudoku-" + level, url: URL_HERE, game: "Sudoku" + (level === "gentle" ? "" : ", " + LEVELS[level].name.toLowerCase()), thing: "sudoku",
    fresh: function () { return { put: {}, notes: {}, hints: 0 }; }, draw: draw
  });
  var puzzle, squares = [], chosen = -1, noting = false, keys = [];

  function value(i) { var v = puzzle.given[i] || game.state.put[i]; return v >= 1 && v <= 9 ? v : 0; }
  function clashes(i) { var v = value(i); return v && NEAR[i].some(function (j) { return value(j) === v; }); }
  function finished() { return ALL.every(function (i) { return value(i) === puzzle.answer[i]; }); }

  function draw() {
    puzzle = make(game.random(1400 + 100 * (LEVELS[level].how - 1)));
    board.textContent = "";
    board.classList.remove("solved");
    squares = ALL.map(function (i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("data-cell", i);
      b.className = ((Math.floor(rowOf(i) / 3) + Math.floor(columnOf(i) / 3)) % 2 ? "" : "patch ") + (columnOf(i) % 3 === 2 && columnOf(i) < 8 ? "right " : "") + (rowOf(i) % 3 === 2 && rowOf(i) < 8 ? "low" : "");
      b.edges = b.className;
      b.addEventListener("click", function () { choose(i); });
      board.appendChild(b);
      return b;
    });
    chosen = -1;
    show();
    if (finished()) end(false);
  }

  function show(marked) {
    var on = chosen >= 0 ? value(chosen) : 0, over = finished();
    squares.forEach(function (b, i) {
      var v = value(i), notes = !v && game.state.notes[i];
      b.className = b.edges + (puzzle.given[i] ? " given" : "") + (!over && clashes(i) ? " clash" : "") + (over || chosen < 0 ? "" :
        i === chosen ? " here" : on && v === on ? " same" : NEAR[chosen].indexOf(i) >= 0 ? " near" : "") + (marked && marked.indexOf(i) >= 0 ? " look" : "");
      var text = "";
      if (v) text = "<b>" + v + "</b>";
      else if (notes) for (var n = 1; n <= 9; n++) text += "<small>" + (notes & 1 << n - 1 ? n : "") + "</small>";
      if (b.shown !== text) b.innerHTML = b.shown = text;
      b.setAttribute("aria-label", "Row " + (rowOf(i) + 1) + ", column " + (columnOf(i) + 1) + ", " + (v || "empty") +
        (puzzle.given[i] ? ", given" : "") + (clashes(i) ? ", there’s another in line with it" : ""));
      b.setAttribute("aria-pressed", String(i === chosen));
    });
    keys.forEach(function (key, n) {
      var used = ALL.filter(function (i) { return value(i) === n + 1; }).length;
      if (used >= 9 && !key.classList.contains("used") && marked === undefined && chosen >= 0) game.move(key, "pop");
      key.classList.toggle("used", used >= 9);
      key.setAttribute("aria-label", n + 1 + (used >= 9 ? ", all nine are in" : ""));
    });
    ["keys", "notes", "erase", "hint"].forEach(function (id) { $(id).hidden = over; });
  }
  function choose(i) { chosen = i; game.say(""); show(); }

  // A number typed or tapped goes into the chosen square, or into its notes.
  function put(n) {
    if (finished()) return;
    if (chosen < 0) return game.say("Tap a square first, then a number.");
    if (puzzle.given[chosen]) return game.say("That one came with the puzzle, so it stays.");
    var state = game.state, bit = 1 << n - 1;
    if (noting) {
      if (value(chosen)) return game.say("Erase the number first, and then add notes.");
      state.notes[chosen] = (state.notes[chosen] || 0) ^ bit;
      game.save();
      return show();
    }
    if (value(chosen) === n) return erase();
    place(chosen, n);
  }
  function place(i, n) {
    var state = game.state;
    state.put[i] = n;
    NEAR[i].forEach(function (j) { if (state.notes[j]) state.notes[j] &= ~(1 << n - 1); }); // it can't be these any more
    game.save();
    game.say("");
    show();
    var bad = clashes(i);
    game.move(squares[i].firstChild, bad ? "shake" : "pop");
    if (finished()) return end(true, squares[i]);
    // A row, column or box that's just been filled ripples.
    if (!bad) GROUPS.forEach(function (g) {
      if (g.cells.indexOf(i) >= 0 && g.cells.every(function (c) { return value(c) && !clashes(c); }))
        fill(g.cells);
    });
  }
  // It ripples, and color washes over it.
  function fill(cells) {
    game.moveAll(cells.map(function (c) { return squares[c].firstChild; }), "pop", 35);
    if (!board.animate || document.documentElement.classList.contains("still")) return;
    cells.forEach(function (c, n) {
      squares[c].animate([{ backgroundColor: getComputedStyle(board).getPropertyValue("--wash").trim() || "#EDBC55" }, { backgroundColor: getComputedStyle(squares[c]).backgroundColor }],
        { duration: 700, delay: n * 35, easing: "ease-out" });
    });
  }
  function erase() {
    if (chosen < 0 || puzzle.given[chosen]) return;
    if (game.state.put[chosen]) delete game.state.put[chosen]; else delete game.state.notes[chosen];
    game.save();
    game.say("");
    show();
  }
  function end(now, last) {
    chosen = -1;
    show();
    board.classList.add("solved");
    if (now && game.ripple) game.ripple(squares.map(function (b) { return b.firstChild; }), last);
    var hints = game.state.hints;
    game.finish("Every number’s in place!", ["🔢 " + (hints ? "Solved with " + hints + (hints === 1 ? " hint" : " hints") : "Solved with no hints")], now);
  }

  // ---- Hints ----
  $("hint").addEventListener("click", function () {
    if (finished()) return;
    game.state.hints++;
    game.save();
    var wrong = ALL.filter(function (i) { return value(i) && value(i) !== puzzle.answer[i]; })[0];
    if (wrong !== undefined) return point(wrong, "This " + value(wrong) + " belongs somewhere else. Tap Erase.");
    var cells = ALL.map(value), can = open(cells), step = certain(cells, can);
    while (!step && narrow(can)) step = certain(cells, can);
    if (step.group) return point(step.cell, "In this " + step.group.kind + ", " + a(step.value) + " can only go here.", step.group.cells);
    point(step.cell, "Only " + a(step.value) + " fits here. Every other number is ruled out.");
  });
  function a(n) { return (n === 8 ? "an " : "a ") + n; }
  function point(i, words, group) {
    if (noting) note(); // the hint is for a number, not a small note
    chosen = i;
    show(group);
    game.say(words);
    game.move(squares[i], "pop");
    if (window.daily.reveal) window.daily.reveal(squares[i]); // an older daily.js has none
  }

  // ---- The number keys ----
  for (var k = 1; k <= 9; k++) (function (n) {
    var key = document.createElement("button");
    key.type = "button";
    key.textContent = n;
    key.addEventListener("click", function () { put(n); });
    $("keys").appendChild(key);
    keys.push(key);
  })(k);
  $("erase").addEventListener("click", erase);
  function note() { noting = !noting; $("notes").setAttribute("aria-pressed", String(noting)); $("keys").classList.toggle("noting", noting); }
  $("notes").addEventListener("click", note);
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }[e.key];
    if (/^[1-9]$/.test(e.key)) put(Number(e.key));
    else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") erase();
    else if (by) { choose(chosen < 0 ? 40 : (chosen + by + 81) % 81); squares[chosen].focus(); }
    else return;
    e.preventDefault();
  });
  [].forEach.call(document.querySelectorAll("#levels a"), function (a) {
    if (a.textContent === LEVELS[level].name) a.setAttribute("aria-current", "page");
  });

  game.start();
})();
