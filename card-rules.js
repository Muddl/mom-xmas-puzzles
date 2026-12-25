/* The rules of each card game, with nothing about how it looks.
   A card is a number: its rank (0 = ace ... 12 = king) times 4, plus its suit (clubs, diamonds, hearts, spades). */
window.CARD_RULES = (function () {
  "use strict";

  function rank(card) { return card >> 2; }
  function suit(card) { return card & 3; }
  function isRed(card) { return suit(card) === 1 || suit(card) === 2; }
  // Working out a deal copies the game thousands of times, so it has to be quick. The columns themselves are shared with the
  // old game: put a new one in cols, and never change one in place.
  function copy(state) {
    var next = Object.assign({}, state);
    for (var name in next) if (typeof next[name] === "object") next[name] = next[name].slice();
    return next;
  }
  // Takes the cards from a place in a column onwards off it, and returns them.
  function take(state, from) {
    var col = state.cols[from.col];
    state.cols[from.col] = col.slice(0, from.at);
    return col.slice(from.at);
  }
  // The columns as one short string: for each card, the one it lies on, or how many are face down if it's the first in its column.
  // It's the same whatever order the columns are in, since that makes no difference to the game.
  function columnsKey(s) {
    var under = new Array(52);
    for (var i = 0; i < 52; i++) under[i] = 99; // not in a column
    for (var c = 0; c < s.cols.length; c++) {
      var col = s.cols[c];
      for (var at = 0; at < col.length; at++) under[col[at]] = at ? col[at - 1] : 60 + s.down[c];
    }
    return String.fromCharCode.apply(null, under);
  }
  function shuffled(random) {
    var deck = [];
    for (var i = 0; i < 52; i++) deck.push(i);
    for (i = 51; i > 0; i--) {
      var j = Math.floor(random() * (i + 1)), swap = deck[i];
      deck[i] = deck[j];
      deck[j] = swap;
    }
    return deck;
  }
  // Once a column's last card is a face-down one, it's turned over.
  function turnUp(s, col) { s.down[col] = Math.max(0, Math.min(s.down[col], s.cols[col].length - 1)); }
  // Can this card go home for good, because nothing left could still need to sit on it?
  function safe(homes, card) {
    var r = rank(card);
    if (homes[suit(card)] !== r) return false;
    return r <= 1 || (isRed(card) ? Math.min(homes[0], homes[3]) : Math.min(homes[1], homes[2])) >= r;
  }

  // ---- FreeCell ----
  var freecell = {
    // The classic numbered deals. Of the first 32,000, only number 11982 can't be won.
    deal: function (number) {
      var deck = [], cols = [[], [], [], [], [], [], [], []], seed = number;
      for (var i = 0; i < 52; i++) deck.push(i);
      for (i = 0; i < 52; i++) {
        seed = (seed * 214013 + 2531011) % 2147483648;
        var pick = Math.floor(seed / 65536) % deck.length;
        cols[i % 8].push(deck[pick]);
        deck[pick] = deck[deck.length - 1];
        deck.pop();
      }
      return { cells: [-1, -1, -1, -1], homes: [0, 0, 0, 0], cols: cols }; // homes: how many of each suit are up
    },
    newDeal: function (random) {
      var number = 1 + Math.floor(random() * 32000);
      return freecell.deal(number === 11982 ? 1 : number);
    },
    won: function (s) { return s.homes[0] + s.homes[1] + s.homes[2] + s.homes[3] === 52; },
    fits: function (card, under) { return rank(under) === rank(card) + 1 && isRed(under) !== isRed(card); },
    // The cards that would move together if she picked up this one, or null if it is stuck under others.
    lift: function (s, from) {
      if (from.cell !== undefined) return s.cells[from.cell] < 0 ? null : [s.cells[from.cell]];
      var col = s.cols[from.col];
      for (var i = from.at; i < col.length - 1; i++) if (!freecell.fits(col[i + 1], col[i])) return null;
      return col.slice(from.at);
    },
    can: function (s, from, to) {
      var cards = freecell.lift(s, from);
      if (!cards || !cards.length) return false;
      if (to.home) return cards.length === 1 && s.homes[suit(cards[0])] === rank(cards[0]);
      if (to.cell !== undefined) return cards.length === 1 && s.cells[to.cell] < 0;
      if (to.col === from.col) return false;
      var target = s.cols[to.col];
      if (target.length && !freecell.fits(cards[0], target[target.length - 1])) return false;
      var spaces = s.cells.filter(function (c) { return c < 0; }).length;
      var empty = s.cols.filter(function (c, i) { return !c.length && i !== to.col; }).length;
      return cards.length <= (spaces + 1) * Math.pow(2, empty);
    },
    move: function (s, from, to) {
      var next = copy(s), cards;
      if (from.cell !== undefined) { cards = [next.cells[from.cell]]; next.cells[from.cell] = -1; }
      else cards = take(next, from);
      if (to.home) next.homes[suit(cards[0])]++;
      else if (to.cell !== undefined) next.cells[to.cell] = cards[0];
      else next.cols[to.col] = next.cols[to.col].concat(cards);
      return next;
    },
    // Send up a card that nothing could still need. Returns null when there isn't one.
    tidy: function (s) {
      var tops = freecell.tops(s);
      for (var i = 0; i < tops.length; i++) {
        if (safe(s.homes, tops[i].card)) return freecell.move(s, tops[i].from, { home: true });
      }
      return null;
    },
    tops: function (s) {
      var tops = [];
      s.cells.forEach(function (c, i) { if (c >= 0) tops.push({ card: c, from: { cell: i } }); });
      s.cols.forEach(function (col, i) { if (col.length) tops.push({ card: col[col.length - 1], from: { col: i, at: col.length - 1 } }); });
      return tops;
    },
    // Where a tapped card should go: home, then onto a card, then a free space, then an empty column.
    best: function (s, from) {
      var places = [{ home: true }], i;
      for (i = 0; i < 8; i++) if (s.cols[i].length) places.push({ col: i });
      if (from.cell === undefined) for (i = 0; i < 4; i++) places.push({ cell: i });
      for (i = 0; i < 8; i++) if (!s.cols[i].length && from.at !== 0) places.push({ col: i });
      return places.filter(function (to) { return freecell.can(s, from, to); })[0] || null;
    },
    moves: function (s) {
      var list = [], space = s.cells.indexOf(-1), empty = -1, i;
      for (i = 0; i < 8; i++) if (!s.cols[i].length) { empty = i; break; }
      function tryIt(from, to) { if (freecell.can(s, from, to)) list.push({ from: from, to: to }); }
      freecell.tops(s).forEach(function (t) { tryIt(t.from, { home: true }); });
      var starts = [];
      s.cells.forEach(function (c, i) { if (c >= 0) starts.push({ cell: i }); });
      s.cols.forEach(function (col, i) {
        for (var at = col.length - 1; at >= 0; at--) {
          if (at < col.length - 1 && !freecell.fits(col[at + 1], col[at])) break;
          starts.push({ col: i, at: at });
        }
      });
      starts.forEach(function (from) {
        for (var i = 0; i < 8; i++) if (s.cols[i].length) tryIt(from, { col: i });
        if (empty >= 0 && from.at !== 0) tryIt(from, { col: empty });
        if (space >= 0 && from.cell === undefined && from.at === s.cols[from.col].length - 1) tryIt(from, { cell: space });
      });
      return list;
    },
    // Lower is closer to finished: cards still out, and cards sitting on top of ones needed sooner.
    distance: function (s) {
      var score = 0;
      s.homes.forEach(function (h) { score += (13 - h) * 4; });
      s.cols.forEach(function (col) {
        var low = 99;
        for (var i = 0; i < col.length; i++) {
          if (rank(col[i]) > low) score += 3;
          low = Math.min(low, rank(col[i]));
          if (i && !freecell.fits(col[i], col[i - 1])) score += 1;
        }
        if (!col.length) score -= 3;
      });
      s.cells.forEach(function (c) { if (c >= 0) score += 2; });
      return score;
    },
    key: function (s) { return s.cells.slice().sort().join() + "|" + s.cols.map(function (c) { return c.join(); }).sort().join("/"); }
  };

  freecell.solve = function (start, tries) { return search(freecell, start, tries); };

  // ---- Solitaire (Klondike), turning one card at a time or three, as many times round as she likes ----
  var klondike = {
    deal: function (random, three) {
      var deck = shuffled(random), s = { homes: [0, 0, 0, 0], cols: [], down: [0, 1, 2, 3, 4, 5, 6], waste: [] };
      if (three) s.three = true; // turns over three at a time. Games saved before there was a choice don't have this
      for (var i = 0; i < 7; i++) s.cols.push(deck.splice(0, i + 1));
      s.stock = deck; // down: how many cards at the start of each column are face down
      return s;
    },
    // Keep dealing until there is one that we know how to win.
    newDeal: function (random, three) {
      for (;;) {
        var s = klondike.deal(random, three), up;
        while ((up = klondike.tidy(s))) s = up;
        if (klondike.solve(s, 1500)) return s;
      }
    },
    won: freecell.won,
    // from is { col, at }, or { talon: card } for a card in the pile she turns over, with turns: how many times to turn over first.
    lift: function (s, from) {
      if (from.talon !== undefined) return [from.talon];
      return from.at < s.down[from.col] ? null : s.cols[from.col].slice(from.at);
    },
    can: function (s, from, to) {
      var cards = klondike.lift(s, from);
      if (!cards || !cards.length) return false;
      if (to.home) return cards.length === 1 && s.homes[suit(cards[0])] === rank(cards[0]);
      if (to.col === from.col) return false;
      var target = s.cols[to.col];
      return target.length ? freecell.fits(cards[0], target[target.length - 1]) : rank(cards[0]) === 12;
    },
    move: function (s, from, to) {
      var next = copy(s), cards;
      for (var i = 0; i < (from.turns || 0); i++) next = klondike.draw(next);
      if (from.talon !== undefined) {
        cards = [from.talon];
        [next.waste, next.stock].forEach(function (pile) {
          var at = pile.indexOf(from.talon);
          if (at >= 0) pile.splice(at, 1);
        });
      } else {
        cards = take(next, from);
        turnUp(next, from.col);
      }
      if (to.home) next.homes[suit(cards[0])]++;
      else next.cols[to.col] = next.cols[to.col].concat(cards);
      return next;
    },
    // Turn over the next card (or three), or pick the whole pile up again when there are none left.
    draw: function (s) {
      var next = copy(s);
      if (next.stock.length) for (var i = 0; i < (next.three ? 3 : 1) && next.stock.length; i++) next.waste.push(next.stock.pop());
      else { next.stock = next.waste.reverse(); next.waste = []; }
      return next;
    },
    // Send up a card that nothing could still need. Returns null when there isn't one.
    tidy: function (s) {
      for (var i = 0; i < 7; i++) {
        var from = { col: i, at: s.cols[i].length - 1 };
        if (from.at >= 0 && safe(s.homes, s.cols[i][from.at])) return klondike.move(s, from, { home: true });
      }
      return null;
    },
    // Every card that comes to the top by turning over, and how many turns it takes, once through and then round again.
    // Turning one at a time, that's all of them. Turning three, the ones in between have to wait.
    reach: function (s) {
      var list = [], seen = {}, rounds = 0;
      for (var turns = 0; rounds < 3; turns++) {
        var card = s.waste[s.waste.length - 1];
        if (card !== undefined && !seen[card]) { seen[card] = true; list.push({ talon: card, turns: turns }); }
        if (!s.stock.length) rounds++;
        s = klondike.draw(s);
      }
      return list;
    },
    // Once every card is face up, a game turning one at a time is certain to be won. This sends up the next card from the turned-over pile.
    finish: function (s) {
      if (s.three || s.down.some(Boolean)) return null;
      var ready = s.waste.concat(s.stock).filter(function (c) { return s.homes[suit(c)] === rank(c); });
      return ready.length ? klondike.move(s, { talon: ready[0] }, { home: true }) : null;
    },
    // Where a tapped card should go: home, then onto a card, then (kings) an empty column.
    best: function (s, from) {
      var places = [{ home: true }], i;
      for (i = 0; i < 7; i++) if (s.cols[i].length) places.push({ col: i });
      for (i = 0; i < 7; i++) if (!s.cols[i].length && from.at !== 0) places.push({ col: i });
      return places.filter(function (to) { return klondike.can(s, from, to); })[0] || null;
    },
    // Every card in the pile that can be reached counts as ready to play.
    moves: function (s) {
      var list = [];
      function tryIt(from) {
        if (klondike.can(s, from, { home: true })) list.push({ from: from, to: { home: true } });
        var emptied = false;
        for (var i = 0; i < 7; i++) {
          if (!s.cols[i].length) { if (emptied || from.at === 0) continue; emptied = true; }
          if (klondike.can(s, from, { col: i })) list.push({ from: from, to: { col: i } });
        }
      }
      s.cols.forEach(function (col, c) { for (var at = s.down[c]; at < col.length; at++) tryIt({ col: c, at: at }); });
      if (s.three) klondike.reach(s).forEach(tryIt);
      else s.waste.concat(s.stock).sort().forEach(function (card) { tryIt({ talon: card }); }); // sorted, so turning cards over never changes the answer
      return list;
    },
    distance: function (s) {
      var score = (s.stock.length + s.waste.length) * 2;
      s.homes.forEach(function (h) { score += (13 - h) * 3; });
      for (var c = 0; c < 7; c++) score += klondike.score(s.cols[c], s.down[c]);
      return score;
    },
    score: function (col, down) {
      var score = down * 7;
      for (var i = 0; i < down; i++) for (var j = i + 1; j < col.length; j++) // a low card buried by higher ones of its suit
        if (suit(col[i]) === suit(col[j]) && col[i] < col[j]) { score += 2; break; }
      return score;
    },
    pile: function (s) { return s.three ? s.waste.join() + "/" + s.stock.join() : s.waste.concat(s.stock).sort().join(); }, // turning three, the order matters
    key: function (s) { return klondike.pile(s) + "|" + columnsKey(s); }
  };
  klondike.solve = function (start, tries) { return search(klondike, start, tries); };

  // ---- Scorpion: each suit is put in order inside the columns, from the king down to the ace ----
  var scorpion = {
    deal: function (random) {
      var deck = shuffled(random), s = { homes: [0, 0, 0, 0], cols: [], down: [3, 3, 3, 3, 0, 0, 0] };
      for (var i = 0; i < 7; i++) s.cols.push(deck.splice(0, 7));
      s.stock = deck; // the last three cards, for the first three columns
      return s;
    },
    // Keep dealing until there is one that we know how to win.
    newDeal: function (random) {
      for (;;) {
        var s = scorpion.deal(random);
        if (scorpion.solve(s, 300)) return s;
      }
    },
    won: freecell.won,
    fits: function (card, under) { return suit(under) === suit(card) && rank(under) === rank(card) + 1; },
    // Any card that is face up can move, and everything on top of it comes along, in order or not.
    lift: function (s, from) { return from.stock || from.at < s.down[from.col] ? null : s.cols[from.col].slice(from.at); },
    can: function (s, from, to) {
      if (from.stock) return s.stock.length > 0;
      var cards = scorpion.lift(s, from);
      if (!cards || !cards.length || to.col === undefined || to.col === from.col) return false;
      var target = s.cols[to.col];
      return target.length ? scorpion.fits(cards[0], target[target.length - 1]) : rank(cards[0]) === 12;
    },
    move: function (s, from, to) {
      var next = copy(s);
      if (from.stock) next.stock.splice(0).forEach(function (card, i) { next.cols[i] = next.cols[i].concat(card); });
      else {
        var cards = take(next, from);
        turnUp(next, from.col);
        next.cols[to.col] = next.cols[to.col].concat(cards);
      }
      return next;
    },
    // A whole suit in order goes home. Returns null when there isn't one.
    tidy: function (s) {
      for (var c = 0; c < 7; c++) {
        if (s.cols[c].length < 13 || rank(s.cols[c][s.cols[c].length - 1])) continue;
        var start = s.cols[c].length - 13, run = s.cols[c].slice(-13);
        if (start < s.down[c] || !run.every(function (card, i) { return i ? scorpion.fits(card, run[i - 1]) : rank(card) === 12; })) continue;
        var next = copy(s);
        take(next, { col: c, at: start });
        turnUp(next, c);
        next.homes[suit(run[0])] = 13;
        return next;
      }
      return null;
    },
    // A card only ever has one place to go: the next one up in its suit, or an empty column for a king.
    best: function (s, from) {
      for (var i = 0; i < 7; i++) if ((s.cols[i].length || from.at !== 0) && scorpion.can(s, from, { col: i })) return { col: i };
      return null;
    },
    moves: function (s) {
      var list = [];
      // The same as asking best() about every card, only quicker: each column's last card says which card it's waiting for.
      var waiting = {}, empty = -1;
      for (var i = 6; i >= 0; i--) {
        if (!s.cols[i].length) empty = i;
        else if (rank(s.cols[i][s.cols[i].length - 1])) waiting[s.cols[i][s.cols[i].length - 1] - 4] = i;
      }
      s.cols.forEach(function (col, c) {
        for (var at = s.down[c]; at < col.length; at++) {
          var to = rank(col[at]) === 12 ? (at ? empty : -1) : waiting[col[at]];
          if (to >= 0 && to !== c) list.push({ from: { col: c, at: at }, to: { col: to } });
        }
      });
      if (s.stock.length) list.push({ from: { stock: true }, to: {} });
      return list;
    },
    distance: function (s) {
      var score = s.stock.length * 2;
      for (var c = 0; c < 7; c++) score += scorpion.score(s.cols[c], s.down[c]);
      return score;
    },
    score: function (col, down) {
      var score = down * 5 + Math.max(0, col.length - 10) * 2; // shorter columns are easier to read, so hints lead that way
      for (var i = 0; i < col.length; i++) if (!i ? rank(col[i]) !== 12 : !scorpion.fits(col[i], col[i - 1])) score += 3;
      return score;
    },
    key: function (s) { return s.stock.length + "|" + columnsKey(s); }
  };
  scorpion.solve = function (start, tries) { return search(scorpion, start, tries); };

  // Look ahead for a way to win, always trying the most promising position first.
  // Returns every move of the way there, or null if it runs out of tries.
  function search(game, start, tries) {
    var buckets = [], seen = new Set(), count = 0;
    function add(node) {
      var key = game.key(node.s);
      if (seen.has(key)) return;
      seen.add(key);
      var d = Math.max(0, game.distance(node.s) * 2 + node.depth * .2 | 0);
      (buckets[d] = buckets[d] || []).push(node);
    }
    add({ s: start, depth: 0 });
    while (count++ < tries) {
      var node = null;
      for (var i = 0; i < buckets.length; i++) if (buckets[i] && buckets[i].length) { node = buckets[i].pop(); break; }
      if (!node) return null;
      if (game.won(node.s)) {
        var path = [];
        for (; node.move; node = node.parent) path.unshift(node.move);
        return path;
      }
      game.moves(node.s).forEach(function (m) {
        var next = game.move(node.s, m.from, m.to), up;
        while ((up = game.tidy(next))) next = up;
        add({ s: next, depth: node.depth + 1, parent: node, move: m });
      });
    }
    return null;
  }

  // ---- Tri Peaks ----
  // 28 places in four rows (3, 6, 9 and 10 cards). COVERS[i] is the two places lying on top of place i.
  var COVERS = [];
  for (var p = 0; p < 3; p++) COVERS[p] = [3 + p * 2, 4 + p * 2];
  for (p = 0; p < 6; p++) COVERS[3 + p] = [9 + p + (p >> 1), 10 + p + (p >> 1)];
  for (p = 0; p < 9; p++) COVERS[9 + p] = [18 + p, 19 + p];
  for (p = 18; p < 28; p++) COVERS[p] = [];

  var peaks = {
    COVERS: COVERS,
    deal: function (random) {
      var deck = shuffled(random);
      return { peaks: deck.slice(0, 28), pile: [deck[28]], stock: deck.slice(29) };
    },
    // Keep dealing until there is one that can be won.
    newDeal: function (random) {
      for (;;) {
        var s = peaks.deal(random);
        if (peaks.solve(s, 20000)) return s;
      }
    },
    won: function (s) { return s.peaks.every(function (c) { return c < 0; }); },
    open: function (s, i) { return s.peaks[i] >= 0 && COVERS[i].every(function (j) { return s.peaks[j] < 0; }); },
    can: function (s, i) {
      if (!peaks.open(s, i)) return false;
      var gap = Math.abs(rank(s.peaks[i]) - rank(s.pile[s.pile.length - 1]));
      return gap === 1 || gap === 12; // an ace goes with a king
    },
    play: function (s, i) {
      var next = copy(s);
      next.pile.push(next.peaks[i]);
      next.peaks[i] = -1;
      return next;
    },
    draw: function (s) {
      var next = copy(s);
      next.pile.push(next.stock.pop());
      return next;
    },
    stuck: function (s) {
      return !s.stock.length && !s.peaks.some(function (c, i) { return peaks.can(s, i); });
    },
    // Every step to a win ("draw" or a place), null if there isn't one, or undefined if it ran out of tries.
    solve: function (start, tries) {
      var seen = {}, path = [], left = tries;
      function go(s) {
        if (peaks.won(s)) return true;
        var key = s.stock.length + ":" + rank(s.pile[s.pile.length - 1]) + ":" + s.peaks.map(function (c) { return c < 0 ? 0 : 1; }).join("");
        if (seen[key] || left-- <= 0) return false;
        seen[key] = true;
        for (var i = 0; i < 28; i++) {
          if (!peaks.can(s, i)) continue;
          path.push(i);
          if (go(peaks.play(s, i))) return true;
          path.pop();
        }
        if (!s.stock.length) return false;
        path.push("draw");
        if (go(peaks.draw(s))) return true;
        path.pop();
        return false;
      }
      return go(start) ? path : left > 0 ? null : undefined;
    }
  };

  return { rank: rank, suit: suit, isRed: isRed, freecell: freecell, klondike: klondike, peaks: peaks, scorpion: scorpion };
})();
