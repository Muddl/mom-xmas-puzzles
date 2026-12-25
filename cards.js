(function begin() {
  "use strict";
  // Right after an update, a saved copy of the page may not ask for daily.js yet.
  if (!window.daily) {
    var missing = document.createElement("script");
    missing.src = "daily.js";
    missing.onload = begin;
    return document.head.appendChild(missing);
  }
  var rules = window.CARD_RULES, free = rules.freecell, klondike = rules.klondike, peaks = rules.peaks, scorpion = rules.scorpion;
  window.dressPage(); // from look.js

  var $ = function (id) { return document.getElementById(id); };
  var table = $("table");
  var RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  var RANK_NAMES = ["Ace", "2", "3", "4", "5", "6", "7", "8", "9", "10", "Jack", "Queen", "King"];
  var SUIT_NAMES = ["clubs", "diamonds", "hearts", "spades"];
  var SUITS = [ // drawn, so an iPhone doesn't swap in emoji
    "M12 2a5 5 0 0 0-4.6 7A5 5 0 1 0 10.8 16.5L9 22h6l-1.8-5.5A5 5 0 1 0 16.6 9 5 5 0 0 0 12 2z",
    "M12 1.5 20 12l-8 10.5L4 12z",
    "M12 21.5S2.5 15 2.5 8.5A5 5 0 0 1 12 6a5 5 0 0 1 9.5 2.5C21.5 15 12 21.5 12 21.5z",
    "M12 2s9 7 9 12.5a4.5 4.5 0 0 1-7.8 3L15 22H9l1.8-4.5a4.5 4.5 0 0 1-7.8-3C3 9 12 2 12 2z"];
  function suitPicture(s, className) { return '<svg class="' + className + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + SUITS[s] + '"/></svg>'; }

  // state.day is set on the day's own game, and state.moves counts the moves so far.
  var past = [], state = null, finished = false, helped = 0;
  var kept = null; // today's game, left partway for an extra one: { state, past, helped }

  // ---- The cards themselves: 52 buttons that slide from place to place ----
  var cards = [];
  function makeCards() {
    for (var c = 0; c < 52; c++) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "card" + (rules.isRed(c) ? " red" : "");
      b.setAttribute("data-card", c);
      b.innerHTML = '<span class="corner"><b>' + RANKS[rules.rank(c)] + "</b>" + suitPicture(rules.suit(c), "small") + "</span>" + suitPicture(rules.suit(c), "big");
      table.appendChild(b);
      cards.push(b);
    }
  }
  function name(card) { return RANK_NAMES[rules.rank(card)] + " of " + SUIT_NAMES[rules.suit(card)]; }
  function named(card) { return name(card).toLowerCase(); } // in the middle of a sentence
  var spots = {};
  function put(card, x, y, z, faceUp, usable, label) {
    var b = cards[card];
    spots[card] = { x: x, y: y, z: z };
    b.hidden = false;
    b.style.transform = "translate(" + x + "px," + y + "px)";
    b.style.zIndex = z;
    b.classList.toggle("turned", !!shown && faceUp && b.classList.contains("down"));
    b.classList.toggle("down", !faceUp);
    b.disabled = !usable;
    b.setAttribute("aria-label", label || (faceUp ? name(card) : "Face-down card"));
  }
  function space(x, y, inside, label) {
    var d = document.createElement("div");
    d.className = "space";
    d.style.transform = "translate(" + x + "px," + y + "px)";
    d.innerHTML = inside || "";
    if (label) { d.setAttribute("role", "img"); d.setAttribute("aria-label", label); }
    table.insertBefore(d, table.firstChild);
  }
  function size(w, h) {
    table.style.setProperty("--w", w + "px");
    table.style.setProperty("--h", h + "px");
  }
  // How much height the columns get. On a phone it's what's left of the screen, so the buttons below stay in sight.
  // Longer columns may need more than that to be readable.
  function roomFor(most, top, need) {
    table.style.height = table.style.height || "1px"; // an empty table lets the margins around it run together
    var page = table.parentNode, box = table.getBoundingClientRect();
    if (getComputedStyle(page).display === "grid") return most; // the buttons are beside the cards
    var left = innerHeight - (box.top + scrollY) - (page.getBoundingClientRect().bottom - box.bottom) - top;
    return Math.min(most, Math.max(left, need));
  }
  function clear() {
    hinted = null;
    [].slice.call(table.querySelectorAll(".space")).forEach(function (n) { n.remove(); });
    cards.forEach(function (b) { b.hidden = true; b.classList.remove("nudge"); });
  }

  // The four homes at the top right, in the games with seven columns.
  function drawHomes(step) {
    for (var i = 0; i < 4; i++) {
      space((i + 3) * step, 0, suitPicture(i, "big"), "Home for " + SUIT_NAMES[i]);
      for (var r = 0; r < state.homes[i]; r++) put(r * 4 + i, (i + 3) * step, 0, r + 1, true, false);
    }
  }
  // Seven columns, with the cards at the start of each still face down. most and least: how far apart the face-up ones may be.
  // tall: the most room they get, in cards. Without it, they get as much as the longest column needs.
  function drawColumns(shape, tall, most, least) {
    var h = shape.h, top = shape.top, tuck = h * .15;
    var need = Math.max.apply(null, state.cols.map(function (col, c) {
      return h + state.down[c] * tuck + Math.max(0, col.length - 1 - state.down[c]) * h * least;
    }));
    var room = roomFor(tall ? h * tall : Math.max(h * 4.9, need), top, need);
    table.style.height = top + room + "px";
    state.cols.forEach(function (col, c) {
      space(c * shape.step, top);
      var down = state.down[c], fan = Math.min(h * most, (room - h - down * tuck) / Math.max(1, col.length - 1 - down));
      col.forEach(function (card, at) {
        put(card, c * shape.step, top + Math.min(at, down) * tuck + Math.max(0, at - down) * fan, at + 1, at >= down, at >= down);
      });
    });
  }

  // ---- FreeCell ----
  var freecellGame = {
    title: "FreeCell", picture: "♠️♥️♣️♦️", tall: 1.16, // the height of the table for its width
    how: "Build each suit up from the ace. Tap a card to move it, or slide it where you like.",
    start: function (random) {
      for (;;) { // only offer deals we know how to win
        var s = free.newDeal(random), up;
        while ((up = free.tidy(s))) s = up;
        if (free.solve(s, 6000)) return s;
      }
    },
    draw: function () {
      var W = table.clientWidth, gap = W < 420 ? 3 : 6, w = (W - gap * 7) / 8, h = w * 1.42;
      var top = h + 14, step = w + gap, normal = h * .5;
      size(w, h);
      var longest = Math.max.apply(null, state.cols.map(function (col) { return col.length; }));
      var room = roomFor(h + normal * 9, top, h + h * .33 * (longest - 1));
      table.style.height = top + room + "px";
      this.shape = { w: w, h: h, step: step, top: top };
      for (var i = 0; i < 4; i++) {
        space(i * step, 0, "", "Free space " + (i + 1));
        space((i + 4) * step, 0, suitPicture(i, "big"), "Home for " + SUIT_NAMES[i]);
        for (var r = 0; r < state.homes[i]; r++) put(r * 4 + i, (i + 4) * step, 0, r + 1, true, false);
        if (state.cells[i] >= 0) put(state.cells[i], i * step, 0, 1, true, true);
      }
      state.cols.forEach(function (col, c) {
        space(c * step, top);
        var fan = Math.min(normal, (room - h) / Math.max(1, col.length - 1));
        col.forEach(function (card, at) { put(card, c * step, top + at * fan, at + 1, true, true); });
      });
    },
    find: function (card) {
      var cell = state.cells.indexOf(card);
      if (cell >= 0) return { cell: cell };
      for (var c = 0; c < 8; c++) {
        var at = state.cols[c].indexOf(card);
        if (at >= 0) return { col: c, at: at };
      }
      return null;
    },
    tap: function (card) {
      var from = this.find(card), to = from && (hintedMove(card) || free.best(state, from));
      if (to) return this.go(from, to);
      shake(card);
      say(free.lift(state, from) ? "That card can’t go anywhere just now." : "The cards on top of it need to move first.");
    },
    go: function (from, to) {
      change(free.move(state, from, to));
      this.tidyUp();
    },
    tidyUp: function () { tidyUp(free); },
    lifted: function (card) { return free.lift(state, this.find(card)); },
    drop: function (card, x, y) { // x and y: the middle of the card she let go of
      var s = this.shape, from = this.find(card), c = Math.max(0, Math.min(7, Math.floor(x / s.step))), to;
      if (y < s.top - 4) to = c < 4 ? { cell: c } : { home: true };
      else to = { col: c };
      if (to.col !== undefined ? to.col === from.col : to.cell !== undefined && to.cell === from.cell) return null; // put back where it was
      if (!free.can(state, from, to)) return false;
      this.go(from, to);
      return true;
    },
    won: function () { return free.won(state); },
    hint: function () {
      var m = nextMove(free);
      if (!m) return say("This one has become tricky. Undo a few moves and try another way.");
      var card = m.from.cell !== undefined ? state.cells[m.from.cell] : state.cols[m.from.col][m.from.at];
      var where = m.to.home ? "home" : m.to.cell !== undefined ? "to a free space" :
        state.cols[m.to.col].length ? "onto the " + named(state.cols[m.to.col].slice(-1)[0]) : "to an empty column";
      nudge(card, m);
      say("Move the " + named(card) + " " + where + ".");
    }
  };

  // ---- Solitaire ----
  var solitaireGame = {
    title: "Solitaire", picture: "♠️♥️♣️♦️", tall: 1.2,
    how: "Build each suit up from the ace. Tap a card to move it, or slide it where you like.",
    start: function (random) { return klondike.newDeal(random, three); },
    draw: function () {
      var W = table.clientWidth, gap = W < 420 ? 4 : 8, w = (W - gap * 6) / 7, h = w * 1.42;
      var top = h + 14, step = w + gap, self = this;
      size(w, h);
      this.shape = { w: w, h: h, step: step, top: top };

      if (state.stock.length || !state.waste.length) space(0, 0, "", state.stock.length ? "" : "No cards left to turn over");
      else {
        var again = document.createElement("button");
        again.type = "button";
        again.className = "space again";
        again.setAttribute("aria-label", "Go through the cards again");
        again.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4M17.5 2.5v4.5H13"/></svg>';
        // The touch that turns the last card ends on this circle, which wasn't there when it began.
        again.addEventListener("click", function (e) { if ((!e.detail || onAgain) && !busy && !finished) self.turn(); });
        table.insertBefore(again, table.firstChild);
      }
      state.stock.forEach(function (card, n) {
        put(card, 0, 0, n + 1, false, n === state.stock.length - 1, "Turn over " + (state.three ? "three cards. " : "a card. ") + state.stock.length + " left");
      });
      // Turning three at a time, the last three lie side by side, and the top one can be played.
      var last = state.waste.length - 1, first = state.three ? Math.max(0, last - 2) : last;
      state.waste.forEach(function (card, n) { put(card, step + Math.max(0, n - first) * step * .48, 0, n + 1, true, n === last); });
      drawHomes(step);
      drawColumns(this.shape, 4.9, .46, .33);
    },
    find: function (card) {
      if (state.waste.indexOf(card) >= 0) return { talon: card };
      for (var c = 0; c < 7; c++) {
        var at = state.cols[c].indexOf(card);
        if (at >= 0) return { col: c, at: at };
      }
      return null;
    },
    inPile: function (card) { return state.stock.indexOf(card) >= 0; },
    turn: function () { change(klondike.draw(state)); },
    tap: function (card) {
      if (this.inPile(card)) return this.turn();
      var from = this.find(card), to = from && (hintedMove(card) || klondike.best(state, from));
      if (to) return this.go(from, to);
      shake(card);
      say("That card can’t go anywhere just now.");
    },
    go: function (from, to) {
      change(klondike.move(state, from, to));
      this.tidyUp();
    },
    tidyUp: function () { tidyUp(klondike); },
    lifted: function (card) {
      var from = this.find(card);
      return from && klondike.lift(state, from);
    },
    drop: function (card, x, y) {
      var s = this.shape, from = this.find(card), c = Math.max(0, Math.min(6, Math.floor(x / s.step)));
      if (y < s.top - 4 && c < (state.three ? 3 : 2)) return from.talon !== undefined ? null : false;
      var to = y < s.top - 4 ? { home: true } : { col: c };
      if (to.col !== undefined && to.col === from.col) return null;
      if (!klondike.can(state, from, to)) return false;
      this.go(from, to);
      return true;
    },
    won: function () { return klondike.won(state); },
    hint: function () {
      var m = nextMove(klondike);
      if (!m) return say("This one has become tricky. Undo a few moves and try another way.");
      var card = m.from.talon;
      if (card === undefined) card = state.cols[m.from.col][m.from.at];
      else if (state.waste[state.waste.length - 1] !== card) {
        if (state.stock.length) { nudge(state.stock[state.stock.length - 1]); return say(state.three ? "Turn over the next three." : "Turn over the next card."); }
        table.querySelector(".again").classList.add("nudge");
        return say("Tap the circle to go through the cards again.");
      }
      nudge(card, m);
      say("Move the " + named(card) + " " + (m.to.home ? "home" : state.cols[m.to.col].length ?
        "onto the " + named(state.cols[m.to.col].slice(-1)[0]) : "to the empty column") + ".");
    }
  };

  // ---- Tri Peaks ----
  var ROWS = [3, 6, 9, 10];
  var peaksGame = {
    title: "Tri Peaks", picture: "⛰️⛰️⛰️", tall: .75,
    how: "Tap a card one higher or one lower than the card at the bottom. Kings and aces go together.",
    start: function (random) { return peaks.newDeal(random); },
    draw: function () {
      var W = table.clientWidth, gap = 2, w = (W - gap * 9) / 10, h = w * 1.6, step = w + gap, rise = h * .62;
      size(w, h);
      var i = 0, self = this;
      ROWS.forEach(function (count, row) {
        for (var n = 0; n < count; n++, i++) {
          var left = row === 0 ? 1.5 + n * 3 : row === 1 ? 1 + n + (n >> 1) : row === 2 ? .5 + n : n;
          var card = state.peaks[i];
          if (card >= 0) put(card, left * step, row * rise, row + 1, peaks.open(state, i), peaks.open(state, i));
        }
      });
      // The pile and the stock are bigger, since they matter most.
      var y = peaks.won(state) ? 0 : rise * 3 + h + 22, big = 1.5, middle = W / 2;
      state.stock.forEach(function (card, n) {
        var top = n === state.stock.length - 1;
        put(card, middle - w * big - 8 - Math.min(state.stock.length - 1 - n, 6) * 3, y, n + 1, false, top, "Turn over a card. " + state.stock.length + " left");
      });
      state.pile.forEach(function (card, n) { put(card, middle + 8, y, n + 1, true, false); });
      cards.forEach(function (b, c) { b.classList.toggle("bigger", state.stock.indexOf(c) >= 0 || state.pile.indexOf(c) >= 0); });
      if (!state.stock.length) space(middle - w * big - 8, y, "", "No cards left to turn over");
      [].forEach.call(table.querySelectorAll(".space"), function (s) { s.classList.add("bigger"); });
      table.style.height = y + h * big + 6 + "px";
      self.left = state.peaks.filter(function (c) { return c >= 0; }).length;
    },
    tap: function (card) {
      if (state.stock.indexOf(card) >= 0) change(peaks.draw(state));
      else {
        var i = state.peaks.indexOf(card);
        if (!peaks.can(state, i)) {
          shake(card);
          return say("Look for one higher or lower than the " + named(state.pile[state.pile.length - 1]) + ".");
        }
        change(peaks.play(state, i));
      }
      if (peaks.stuck(state) && !peaks.won(state)) say("No more moves. Undo a few, or start a new game.");
    },
    won: function () { return peaks.won(state); },
    hint: function () {
      var path = peaks.solve(state, 60000);
      if (!path) return say("This way won’t clear them all. Undo a few and try again.");
      if (path[0] === "draw") { nudge(state.stock[state.stock.length - 1]); return say("Turn over the next card."); }
      nudge(state.peaks[path[0]]);
      say("Play the " + named(state.peaks[path[0]]) + ".");
    }
  };

  // ---- Scorpion ----
  var scorpionGame = {
    title: "Scorpion", picture: "🦂", tall: 1.2,
    how: "Put each suit in order, from king down to ace. Tap a card to move it onto the next one up in its suit. Any cards on top come along.",
    start: function (random) { return scorpion.newDeal(random); },
    draw: function () {
      var W = table.clientWidth, gap = W < 420 ? 4 : 8, w = (W - gap * 6) / 7, h = w * 1.42, step = w + gap;
      size(w, h);
      this.shape = { w: w, h: h, step: step, top: h + 14 };
      if (!state.stock.length) space(0, 0, "", "No cards left to deal");
      state.stock.forEach(function (card, n) {
        put(card, n * step * .2, 0, n + 1, false, n === state.stock.length - 1, n === state.stock.length - 1 ? "Deal the last three cards" : "");
      });
      drawHomes(step);
      drawColumns(this.shape, null, .46, .27); // columns can get very long here, so the cards may sit closer
    },
    find: function (card) {
      for (var c = 0; c < 7; c++) {
        var at = state.cols[c].indexOf(card);
        if (at >= 0) return { col: c, at: at };
      }
      return null;
    },
    inPile: function (card) { return state.stock.indexOf(card) >= 0; },
    tap: function (card) {
      if (this.inPile(card)) return this.go({ stock: true }, {});
      var from = this.find(card), to = from && scorpion.best(state, from);
      if (to) return this.go(from, to);
      if (!from) return;
      shake(card);
      if (rules.rank(card) === 12) return say(from.at ? "A king can only move to an empty column." : "That king is in a good place already.");
      var under = from.at > state.down[from.col] ? state.cols[from.col][from.at - 1] : -1;
      say(under === card + 4 ? "That card is in the right place already." :
        "The " + named(card) + " goes on the " + named(card + 4) + ", once nothing is on top of that one.");
    },
    go: function (from, to) {
      change(scorpion.move(state, from, to));
      this.tidyUp();
      if (!busy && !finished && !scorpion.moves(state).length) say("No more moves. Undo a few, or start a new game.");
    },
    tidyUp: function () { tidyUp(scorpion); },
    lifted: function (card) {
      var from = this.find(card);
      return from && scorpion.lift(state, from);
    },
    drop: function (card, x) {
      var from = this.find(card), to = { col: Math.max(0, Math.min(6, Math.floor(x / this.shape.step))) };
      if (to.col === from.col) return null;
      if (!scorpion.can(state, from, to)) return false;
      this.go(from, to);
      return true;
    },
    won: function () { return scorpion.won(state); },
    hint: function () {
      var m = nextMove(scorpion);
      if (!m) return say("This one has become tricky. Undo a few moves and try another way.");
      if (m.from.stock) { nudge(state.stock[state.stock.length - 1]); return say("Deal the last three cards."); }
      var card = state.cols[m.from.col][m.from.at], target = state.cols[m.to.col];
      nudge(card);
      say("Move the " + named(card) + " " + (target.length ? "onto the " + named(target[target.length - 1]) : "to the empty column") + ".");
    }
  };

  // ---- What the games share ----
  var games = { solitaire: solitaireGame, freecell: freecellGame, peaks: peaksGame };
  if (scorpion) games.scorpion = scorpionGame; // a saved copy of the rules from before Scorpion won't have it, or turning three
  var which = (/[?&]game=(\w+)/.exec(location.search) || [])[1];
  if (!games[which]) which = "solitaire";
  var game = games[which], daily = window.daily, address = "cards.html?game=" + which;
  // Solitaire can turn over three cards at a time. That's a game of its own each day, saved in its own place.
  var three = which === "solitaire" && !!scorpion && /[?&]turn=3/.test(location.search), place = "cards-" + which + (three ? "-three" : "");
  if (three) address += "&turn=3";

  // Everyone gets the same first game each day. After that, every game is a new one.
  function isTodays() { return state.day === daily.today; }
  function deal() {
    var todays = !daily.done(address) && !(state && isTodays());
    state = game.start(todays ? daily.from(daily.today * 1000 + 600 + (three ? 10 : Object.keys(games).indexOf(which))) : Math.random);
    if (todays) state.day = daily.today;
    state.moves = helped = 0;
  }
  var shown = null; // the screen size, once the page is up
  var quick = document.documentElement.classList.contains("still"), busy = false;

  function save() { try { localStorage.setItem(place, JSON.stringify({ state: state, past: past.slice(-200), helped: helped, kept: kept })); } catch (e) {} }
  function change(next) {
    past.push(state);
    if (state.moves >= 0) next.moves = state.moves + 1;
    state = next;
    say("");
    refresh();
  }
  // On a big screen, make the cards as large as will fit without scrolling. Phones use the full width.
  function fit() {
    var beside = getComputedStyle(table.parentNode).display === "grid";
    table.style.maxWidth = Math.max(420, (innerHeight - (beside ? 40 : 320 + ($("turns") ? $("turns").offsetHeight : 0))) / game.tall) + "px";
  }
  function refresh() {
    var before = finished;
    clear();
    fit();
    game.draw();
    finished = game.won();
    table.style.overflow = finished && game.shape ? "hidden" : "";
    if (finished) {
      if (game.shape) table.style.height = game.shape.h + 14 + "px"; // only the four finished suits are left
      if (isTodays()) daily.finish(address);
      daily.note($("say"), { game: game.title + (three ? ", three at a time" : ""), url: address, title: "You won!", today: isTodays(), result: [game.picture,
        "Won" + (state.moves >= 0 ? " in " + state.moves + " moves" : "") + ", " + (helped ? helped + (helped === 1 ? " hint" : " hints") : "no hints")] });
      if (shown && !before) daily.celebrate();
    }
    if ($("day")) $("day").textContent = isTodays() ? "Today’s game" + (document.documentElement.classList.contains("knows") ? "" : ", the same for everyone") :
      !daily.done(address) && kept && kept.state && kept.state.day === daily.today ? "An extra one. Today’s is saved" : "An extra one";
    $("new").textContent = isTodays() || daily.done(address) ? "New game" : "Today’s game";
    $("say").classList.toggle("won", finished);
    $("undo").disabled = !past.length;
    $("hint").hidden = $("undo").hidden = finished;
    suits();
    save();
  }
  // The next step towards a win, or undefined if we can't see one. Remembers the whole way there, so hints never go in circles.
  var known = {};
  function nextMove(rules) {
    function key(s) { return JSON.stringify([s.cols, s.down, s.cells, s.waste && (rules.pile ? rules.pile(s) : s.waste.concat(s.stock).sort())]); }
    var s = state, up;
    if (!known[key(s)]) (rules.solve(s, 12000) || []).forEach(function (m) {
      // Each turn of the pile on the way to a card is remembered too, so the hint still knows the way after some of them.
      for (; m.from.turns; m = { from: { talon: m.from.talon, turns: m.from.turns - 1 }, to: m.to }) {
        known[key(s)] = m;
        s = rules.draw(s);
      }
      known[key(s)] = m;
      s = rules.move(s, m.from, m.to);
      while ((up = rules.tidy(s))) s = up;
    });
    return known[key(state)];
  }
  // Turning three at a time, the end takes some working out. Once every card is face up, this plays the way there, if there is one.
  function ending() {
    if (!state.three || finished || state.down.some(Boolean)) return null;
    var m = nextMove(klondike);
    return m && (m.from.turns ? klondike.draw(state) : klondike.move(state, m.from, m.to));
  }
  // Cards that nothing needs any more go home by themselves, one after another.
  function tidyUp(rules) {
    var next = rules.tidy(state) || (rules.finish && rules.finish(state)) || ending();
    if (!next) return;
    busy = true;
    setTimeout(function () {
      busy = false;
      state = next; // part of the same move, so Undo takes it all back
      refresh();
      tidyUp(rules);
    }, quick ? 0 : 160);
  }
  function say(words) { $("say").textContent = words; }
  // Lights up the card a hint is about. Tapping it then makes the move the hint said, even where another would fit too.
  var hinted = null;
  function hintedMove(card) { return hinted && hinted.card === card ? hinted.to : null; }
  function nudge(card, m) {
    hinted = m ? { card: card, to: m.to } : null;
    cards.forEach(function (b, c) { b.classList.toggle("nudge", c === card); });
    if (daily.reveal && cards[card]) daily.reveal(cards[card]);
  }
  function shake(card) {
    var b = cards[card];
    b.classList.remove("shake");
    void b.offsetWidth;
    b.classList.add("shake");
  }

  // A new game is dealt out from the pack, or from the middle of the top where there is none, one card after another. A touch finishes it at once.
  var dealing = [];
  function dealOut() {
    dealing.forEach(function (one) { one.cancel(); }); // a deal still going when another game is asked for
    dealing = [];
    if (document.documentElement.classList.contains("still") || !table.animate) return;
    var out = cards.map(function (b, c) { return c; }).filter(function (c) { return !cards[c].hidden && (state.stock || []).indexOf(c) < 0; });
    out.sort(function (a, b) { return spots[a].y - spots[b].y || spots[a].x - spots[b].x || spots[a].z - spots[b].z; });
    var pack = state.stock && spots[state.stock[0]], from = "translate(" + (pack ? pack.x : table.clientWidth / 2 - cards[out[0]].offsetWidth / 2) + "px," + (pack ? pack.y : 0) + "px)";
    dealing = out.map(function (c, n) {
      return cards[c].animate([{ transform: from, opacity: 0 }, { opacity: 1, offset: .3 }, { transform: cards[c].style.transform, opacity: 1 }],
        { duration: 260, delay: n / out.length * 480, easing: "cubic-bezier(.2,.7,.3,1)", fill: "backwards" });
    });
  }
  // The card under the finger is then the one that belongs there, not one that was flying past.
  var under = null;
  table.addEventListener("pointerdown", function (e) {
    var going = dealing.some(function (one) { return one.playState !== "finished"; });
    dealing.forEach(function (one) { one.cancel(); });
    dealing = [];
    // Under the deal, a card also slides from where the last game left it.
    if (going && table.getAnimations) table.getAnimations({ subtree: true }).forEach(function (one) { if (one.transitionProperty) one.finish(); });
    under = going ? document.elementFromPoint(e.clientX, e.clientY) : null;
  }, true);
  // A suit that has just reached its king, and the four of them at the end of a game.
  var homes = null;
  function suits() {
    var now = state.homes;
    if (!Array.isArray(now)) return;
    if (homes && daily.sparkle) now.forEach(function (n, i) { if (n === 13 && homes[i] < 13) daily.sparkle(cards[48 + i], 240); });
    if (homes && finished && !document.documentElement.classList.contains("still") && table.animate && homes.some(function (n) { return n < 13; })) [0, 1, 2, 3].forEach(function (i) {
      var there = cards[48 + i].style.transform;
      cards[48 + i].animate(["", " scale(1.1) rotate(" + (i % 2 ? 5 : -5) + "deg)", " scale(.98)", ""].map(function (more) { return { transform: there + more }; }), { duration: 520, delay: 300 + i * 130, easing: "ease-in-out" });
    });
    homes = now.slice();
  }

  $("undo").addEventListener("click", function () {
    if (busy || !past.length) return;
    state = past.pop();
    if (state.helped !== undefined) { helped = state.helped; delete state.helped; } // back to an earlier game
    say("");
    refresh();
  });
  $("hint").addEventListener("click", function () { if (busy) return; helped++; game.hint(); save(); });
  $("new").addEventListener("click", function () {
    if (busy) return;
    var before = state, played = past.length && !finished;
    if (isTodays() && played) kept = { state: before, past: past.slice(-200), helped: helped };
    if (!isTodays() && !daily.done(address) && kept && kept.state && kept.state.day === daily.today) { // carry on with today's
      state = kept.state;
      past = kept.past || [];
      helped = kept.helped || 0;
      kept = null;
      say("Here’s today’s game, just as you left it.");
    } else {
      past = played ? past.concat([Object.assign({}, before, { helped: helped })]) : []; // so a tap by mistake can be undone
      deal();
      say(played ? "Here’s a new game. Undo brings the last one back." : "");
    }
    homes = null;
    refresh();
    dealOut();
  });

  // Tap a card, or slide it.
  var drag = null, onAgain = false;
  table.addEventListener("pointerdown", function (e) {
    onAgain = !!e.target.closest(".again");
    var b = (under || e.target).closest(".card");
    if (!b || b.disabled || busy || drag || finished) return;
    var card = Number(b.getAttribute("data-card"));
    drag = { id: e.pointerId, card: card, x: e.clientX, y: e.clientY, moved: false, group: game.lifted ? game.lifted(card) : null };
    b.setPointerCapture(e.pointerId);
  });
  table.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 8) return;
    drag.moved = true;
    (drag.group || []).forEach(function (c, i) {
      cards[c].classList.add("held");
      cards[c].style.zIndex = 100 + i;
      cards[c].style.transform = "translate(" + (spots[c].x + dx) + "px," + (spots[c].y + dy) + "px)";
    });
  });
  function putBack(d) {
    (d.group || []).forEach(function (c) {
      cards[c].classList.remove("held");
      cards[c].style.zIndex = spots[c].z;
      cards[c].style.transform = "translate(" + spots[c].x + "px," + spots[c].y + "px)";
    });
  }
  table.addEventListener("pointerup", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    if (!d.moved) return game.tap(d.card);
    if (!d.group) return !game.lifted || (game.inPile && game.inPile(d.card)) ? game.tap(d.card) : undefined;
    var spot = spots[d.card], s = game.shape;
    putBack(d);
    // Undefined and null mean it went nowhere on purpose. False is a pile it doesn't fit.
    if (game.drop(d.card, spot.x + e.clientX - d.x + s.w / 2, spot.y + e.clientY - d.y + s.h / 2) !== false) return;
    shake(d.card);
    say("That card can’t go there.");
  });
  table.addEventListener("pointercancel", function () { if (drag) putBack(drag); drag = null; });
  // Keyboards and VoiceOver click without a pointer.
  table.addEventListener("click", function (e) {
    var b = e.target.closest(".card");
    if (e.detail === 0 && b && !busy && !finished) game.tap(Number(b.getAttribute("data-card")));
  });

  $("title").textContent = document.title = game.title;
  $("how").textContent = game.how;
  if ($("turns") && which === "solitaire" && scorpion) {
    $("turns").hidden = false;
    $("turns").children[three ? 1 : 0].setAttribute("aria-current", "page");
  }
  makeCards();
  try {
    var saved = JSON.parse(localStorage.getItem(place));
    if (saved && saved.state) { state = saved.state; past = saved.past || []; helped = saved.helped || 0; kept = saved.kept || null; }
  } catch (e) {}
  // Carry on with a game in progress, or show the one finished today. Otherwise it's time for a new one.
  if (!state || !(game.won() ? isTodays() : past.length || isTodays() || daily.done(address))) { deal(); past = []; }
  refresh();
  if (!past.length && !finished) dealOut();
  if (game.tidyUp) game.tidyUp(); // in case she left mid-move
  shown = [innerWidth, innerHeight];
  addEventListener("resize", function () {
    // A phone's address bar coming and going changes the height a little. That shouldn't move the cards.
    if (busy || drag || (innerWidth === shown[0] && Math.abs(innerHeight - shown[1]) < 120)) return;
    shown = [innerWidth, innerHeight];
    refresh();
  });
})();
