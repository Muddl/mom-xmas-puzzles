(function () {
  "use strict";
  var rules = window.CARD_RULES, free = rules.freecell, peaks = rules.peaks;
  var christmas = window.dressPage(); // from look.js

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

  var past = [], state = null, finished = false;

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
  var spots = {};
  function put(card, x, y, z, faceUp, usable, label) {
    var b = cards[card];
    spots[card] = { x: x, y: y, z: z };
    b.hidden = false;
    b.style.transform = "translate(" + x + "px," + y + "px)";
    b.style.zIndex = z;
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
  function clear() {
    [].slice.call(table.querySelectorAll(".space")).forEach(function (n) { n.remove(); });
    cards.forEach(function (b) { b.hidden = true; b.classList.remove("nudge"); });
  }

  // ---- FreeCell ----
  var freecellGame = {
    title: "FreeCell",
    how: "Build each suit up from the ace. Tap a card to move it, or slide it where you like.",
    start: function () {
      for (;;) { // only offer deals we know how to win
        var s = free.newDeal(Math.random), up;
        while ((up = free.tidy(s))) s = up;
        if (free.solve(s, 6000)) return s;
      }
    },
    draw: function () {
      var W = table.clientWidth, gap = W < 420 ? 3 : 6, w = (W - gap * 7) / 8, h = w * 1.42;
      var top = h + 14, step = w + gap, normal = h * .5, room = h + normal * 9;
      size(w, h);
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
      var from = this.find(card), to = from && free.best(state, from);
      if (to) return this.go(from, to);
      shake(card);
      say(free.lift(state, from) ? "That card can’t go anywhere just now." : "The cards on top of it need to move first.");
    },
    go: function (from, to) {
      change(free.move(state, from, to));
      this.tidyUp();
    },
    tidyUp: function () {
      var next = free.tidy(state), self = this;
      if (!next) return;
      busy = true;
      setTimeout(function () {
        busy = false;
        state = next; // part of the same move, so Undo takes it all back
        refresh();
        self.tidyUp();
      }, quick ? 0 : 160);
    },
    lifted: function (card) { return free.lift(state, this.find(card)); },
    drop: function (card, x, y) { // x and y: the middle of the card she let go of
      var s = this.shape, from = this.find(card), c = Math.max(0, Math.min(7, Math.floor(x / s.step))), to;
      if (y < s.top - 4) to = c < 4 ? { cell: c } : { home: true };
      else to = { col: c };
      if (!free.can(state, from, to)) return false;
      this.go(from, to);
      return true;
    },
    won: function () { return free.won(state); },
    hint: function () {
      var path = free.solve(state, 12000);
      if (!path) return say("This one has become tricky. Undo a few moves and try another way.");
      var m = path[0], card = m.from.cell !== undefined ? state.cells[m.from.cell] : state.cols[m.from.col][m.from.at];
      var where = m.to.home ? "home" : m.to.cell !== undefined ? "to a free space" :
        state.cols[m.to.col].length ? "onto the " + name(state.cols[m.to.col].slice(-1)[0]) : "to an empty column";
      nudge(card);
      say("Move the " + name(card) + " " + where + ".");
    }
  };

  // ---- Tri Peaks ----
  var ROWS = [3, 6, 9, 10];
  var peaksGame = {
    title: "Tri Peaks",
    how: "Tap a card one higher or one lower than the card at the bottom. Kings and aces go together.",
    start: function () { return peaks.newDeal(Math.random); },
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
      var y = rise * 3 + h + 22, big = 1.5, middle = W / 2;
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
          return say("Look for one higher or lower than the " + name(state.pile[state.pile.length - 1]) + ".");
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
      say("Play the " + name(state.peaks[path[0]]) + ".");
    }
  };

  // ---- What both games share ----
  var which = /[?&]game=peaks/.test(location.search) ? "peaks" : "freecell";
  var game = which === "peaks" ? peaksGame : freecellGame;
  var quick = matchMedia("(prefers-reduced-motion: reduce)").matches, busy = false;

  function save() { try { localStorage.setItem("cards-" + which, JSON.stringify({ state: state, past: past.slice(-200) })); } catch (e) {} }
  function change(next) {
    past.push(state);
    state = next;
    say("");
    refresh();
  }
  function refresh() {
    clear();
    game.draw();
    finished = game.won();
    if (finished) {
      var who = window.APP && window.APP.name;
      say("You won! " + (christmas ? "Merry Christmas" : "Well done") + (who ? ", " + who : "") + ".");
    }
    $("say").classList.toggle("won", finished);
    $("undo").disabled = !past.length;
    $("hint").hidden = finished;
    save();
  }
  function say(words) { $("say").textContent = words; }
  function nudge(card) { cards.forEach(function (b, c) { b.classList.toggle("nudge", c === card); }); }
  function shake(card) {
    var b = cards[card];
    b.classList.remove("shake");
    void b.offsetWidth;
    b.classList.add("shake");
  }

  $("undo").addEventListener("click", function () {
    if (busy || !past.length) return;
    state = past.pop();
    say("");
    refresh();
  });
  $("hint").addEventListener("click", function () { if (!busy) game.hint(); });
  $("new").addEventListener("click", function () {
    if (busy) return;
    var before = state, played = past.length && !finished;
    past = played ? [before] : []; // so a tap by mistake can be undone
    state = game.start();
    say(played ? "Here’s a new game. Undo brings the last one back." : "");
    refresh();
  });

  // Tap a card, or slide it.
  var drag = null;
  table.addEventListener("pointerdown", function (e) {
    var b = e.target.closest(".card");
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
    if (!d.group) return game.lifted ? undefined : game.tap(d.card);
    var spot = spots[d.card], s = game.shape;
    putBack(d);
    game.drop(d.card, spot.x + e.clientX - d.x + s.w / 2, spot.y + e.clientY - d.y + s.h / 2);
  });
  table.addEventListener("pointercancel", function () { if (drag) putBack(drag); drag = null; });
  // Keyboards and VoiceOver click without a pointer.
  table.addEventListener("click", function (e) {
    var b = e.target.closest(".card");
    if (e.detail === 0 && b && !busy && !finished) game.tap(Number(b.getAttribute("data-card")));
  });

  $("title").textContent = document.title = game.title;
  $("how").textContent = game.how;
  makeCards();
  try {
    var saved = JSON.parse(localStorage.getItem("cards-" + which));
    if (saved && saved.state) { state = saved.state; past = saved.past || []; }
  } catch (e) {}
  if (!state || game.won()) { state = game.start(); past = []; }
  refresh();
  if (game.tidyUp) game.tidyUp(); // in case she left mid-move
  var width = table.clientWidth;
  addEventListener("resize", function () {
    if (table.clientWidth === width || busy) return;
    width = table.clientWidth;
    refresh();
  });
})();
