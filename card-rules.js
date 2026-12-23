/* The rules of each card game, with nothing about how it looks.
   A card is a number: its rank (0 = ace ... 12 = king) times 4, plus its suit (clubs, diamonds, hearts, spades). */
window.CARD_RULES = (function () {
  "use strict";

  function rank(card) { return card >> 2; }
  function suit(card) { return card & 3; }
  function isRed(card) { return suit(card) === 1 || suit(card) === 2; }
  function copy(state) { return JSON.parse(JSON.stringify(state)); }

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
      else cards = next.cols[from.col].splice(from.at);
      if (to.home) next.homes[suit(cards[0])]++;
      else if (to.cell !== undefined) next.cells[to.cell] = cards[0];
      else next.cols[to.col] = next.cols[to.col].concat(cards);
      return next;
    },
    // Send up a card that nothing could still need. Returns null when there isn't one.
    tidy: function (s) {
      var tops = freecell.tops(s);
      for (var i = 0; i < tops.length; i++) {
        var card = tops[i].card, r = rank(card), h = s.homes;
        if (h[suit(card)] !== r) continue;
        var others = isRed(card) ? Math.min(h[0], h[3]) : Math.min(h[1], h[2]);
        if (r <= 1 || others >= r) return freecell.move(s, tops[i].from, { home: true });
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

  // Look ahead for a way to win, always trying the most promising position first.
  // Returns every move of the way there, or null if it runs out of tries.
  freecell.solve = function (start, tries) {
    var buckets = [], seen = {}, count = 0;
    function add(node) {
      var key = freecell.key(node.s);
      if (seen[key]) return;
      seen[key] = true;
      var d = Math.max(0, freecell.distance(node.s) * 2 + node.depth * .2 | 0);
      (buckets[d] = buckets[d] || []).push(node);
    }
    add({ s: start, depth: 0 });
    while (count++ < tries) {
      var node = null;
      for (var i = 0; i < buckets.length; i++) if (buckets[i] && buckets[i].length) { node = buckets[i].pop(); break; }
      if (!node) return null;
      if (freecell.won(node.s)) {
        var path = [];
        for (; node.move; node = node.parent) path.unshift(node.move);
        return path;
      }
      freecell.moves(node.s).forEach(function (m) {
        var next = freecell.move(node.s, m.from, m.to), up;
        while ((up = freecell.tidy(next))) next = up;
        add({ s: next, depth: node.depth + 1, parent: node, move: m });
      });
    }
    return null;
  };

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
      var deck = [];
      for (var i = 0; i < 52; i++) deck.push(i);
      for (i = 51; i > 0; i--) {
        var j = Math.floor(random() * (i + 1)), swap = deck[i];
        deck[i] = deck[j];
        deck[j] = swap;
      }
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

  return { rank: rank, suit: suit, isRed: isRed, freecell: freecell, peaks: peaks };
})();
