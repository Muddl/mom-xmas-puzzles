// Untangle: slide the flowers, or the lights at Christmas, until none of their strings cross.
// Each tangle starts as a picture with no crossings, which is then mixed up. So there's always a way, and the hints follow it.
// Once it's finished, everything glides into a drawing from untangle-pictures.js. What's saved is still how they left it.
(function () {
  "use strict";
  var MANY = 11, STRINGS = 17, EDGE = .07; // how many flowers and strings, and how close to the side one can go
  var $ = function (id) { return document.getElementById(id); }, board = $("board");
  var game = window.play({
    key: "untangle", url: "untangle.html", game: "Untangle", thing: "tangle",
    fresh: function () { return { spots: [], moves: 0, hints: 0 }; }, draw: draw
  });
  var christmas = game.christmas, puzzle, lines = [], knobs = [], chosen = -1, moving = 0;

  // ---- Strings and crossings. A spot is [x, y], from 0 to 1. ----
  function side(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); }
  function far(a, b) { return Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1])); }
  function fromString(p, a, b) { // how far p is from the string between a and b
    var long = far(a, b), t = long ? ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (long * long) : 0;
    t = Math.max(0, Math.min(1, t));
    return far(p, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
  }
  function cross(spots, s, t) {
    if (s[0] === t[0] || s[0] === t[1] || s[1] === t[0] || s[1] === t[1]) return false;
    var a = spots[s[0]], b = spots[s[1]], c = spots[t[0]], d = spots[t[1]];
    return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  }
  // Which strings cross another, or run behind a flower they don't belong to, where a crossing could hide.
  function tangled(spots, strings, room) {
    return strings.map(function (s) {
      return strings.some(function (t) { return cross(spots, s, t); }) ||
        spots.some(function (p, i) { return i !== s[0] && i !== s[1] && fromString(p, spots[s[0]], spots[s[1]]) < room; });
    });
  }
  function count(list) { return list.filter(Boolean).length; }

  function make(random) {
    for (;;) {
      var home = [], strings = [], tries = 0;
      while (home.length < MANY && tries++ < 400) {
        var p = [EDGE + .03 + random() * (.94 - 2 * EDGE), EDGE + .03 + random() * (.94 - 2 * EDGE)];
        if (home.every(function (q) { return far(p, q) > .2; })) home.push(p);
      }
      if (home.length < MANY) continue;
      // Shortest strings first, as long as nothing crosses.
      var pairs = [];
      home.forEach(function (a, i) { home.forEach(function (b, j) { if (j > i) pairs.push([i, j, far(a, b) + random() * .15]); }); });
      pairs.sort(function (a, b) { return a[2] - b[2]; });
      var ends = home.map(function () { return 0; });
      pairs.forEach(function (s) {
        if (strings.length >= STRINGS || ends[s[0]] > 3 || ends[s[1]] > 3 || strings.some(function (t) { return cross(home, s, t); })) return;
        if (home.some(function (q, i) { return i !== s[0] && i !== s[1] && fromString(q, home[s[0]], home[s[1]]) < .07; })) return;
        strings.push([s[0], s[1]]);
        ends[s[0]]++;
        ends[s[1]]++;
      });
      if (strings.length < STRINGS || ends.some(function (n) { return n < 2; })) continue;
      // Mixed up: around a ring, in any order.
      var order = home.map(function (_, i) { return i; });
      for (var i = MANY - 1; i > 0; i--) { var j = Math.floor(random() * (i + 1)), o = order[i]; order[i] = order[j]; order[j] = o; }
      var start = home.map(function (_, i) {
        var turn = order[i] / MANY * 2 * Math.PI;
        return [round(.5 + .41 * Math.sin(turn)), round(.5 - .41 * Math.cos(turn))];
      });
      if (count(tangled(start, strings, 0)) === STRINGS) return { home: home.map(function (h) { return h.map(round); }), strings: strings, start: start };
    }
  }
  function round(n) { return Math.round(n * 1000) / 1000; }

  // ---- What they look like ----
  var COLORS = ["#C8553D", "#D99A4A", "#5E8262", "#A8557A", "#4F7CA6"];
  function each(n, make) { for (var i = 0, all = ""; i < n; i++) all += make(i * 360 / n); return all; }
  var crop = !christmas && window.holidayArt && window.holiday && window.holiday.flower; // a holiday's own, such as pumpkins, from holidays.js
  function drawing(i) {
    var color = COLORS[i % COLORS.length];
    if (christmas) return '<g class="glow"><circle cx="24" cy="26" r="21" fill="' + color + '" opacity=".38"/></g><path d="M24 11c9 8 11 14 11 19a11 11 0 0 1-22 0c0-5 2-11 11-19z" class="unlit"/><path d="M24 11c9 8 11 14 11 19a11 11 0 0 1-22 0c0-5 2-11 11-19z" class="glass" fill="' + color + '" stroke="#fffaf0" stroke-width="2"/>' +
      '<path d="M19.5 7h9v7h-9z" fill="#3C4A2F" stroke="#fffaf0" stroke-width="1.5"/><path class="glow" d="M19 27c0-3 1.5-5 3-7" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>';
    return '<circle class="bud" cx="24" cy="24" r="11" fill="#6F8455" stroke="#fffaf0" stroke-width="2"/><g class="bloom">' + (crop ? window.holidayArt(crop[1]) :
      each(7, function (turn) { return '<ellipse transform="rotate(' + turn + ' 24 24)" cx="24" cy="11.5" rx="6.5" ry="9.5" fill="' + color + '" stroke="#fffaf0" stroke-width="1.3"/>'; }) +
      '<circle cx="24" cy="24" r="6.5" fill="#F3D48E" stroke="#8E5A2B" stroke-width="1.2"/>') + "</g>";
  }
  var ONE = christmas ? "light" : "flower";
  if (crop) $("how").textContent = "Slide the buds until no strings cross. Each one turns into a " + crop[0] + " when its strings are free.";
  if (christmas) $("how").textContent = "Slide the lights until no strings cross. Each one lights up when its strings are free.";

  // ---- Playing ----
  function finished() { return !count(tangled(game.state.spots, puzzle.strings, .03)); }
  function draw() {
    puzzle = make(game.random(1800));
    chosen = -1;
    moving++;
    var saved = game.state.spots;
    if (saved.length !== MANY || !saved.every(function (p) { return Array.isArray(p) && p[0] >= 0 && p[0] <= 1 && p[1] >= 0 && p[1] <= 1; })) game.state.spots = puzzle.start.slice();
    board.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg>';
    board.classList.remove("drawn");
    board.setAttribute("aria-label", "The tangle");
    lines = puzzle.strings.map(function () {
      var line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      board.firstChild.appendChild(line);
      return line;
    });
    knobs = game.state.spots.map(function (_, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("data-knob", i);
      b.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true">' + drawing(i) + "</svg>";
      board.appendChild(b);
      return b;
    });
    show();
    if (finished()) end(false); else tell();
    game.moveAll(knobs.map(function (b) { return b.firstChild; }), "drop", 25);
  }
  function set(knob, spot) {
    knob.style.left = spot[0] * 100 + "%";
    knob.style.top = spot[1] * 100 + "%";
  }
  function stretch(line, a, b) {
    line.setAttribute("x1", a[0] * 100);
    line.setAttribute("y1", a[1] * 100);
    line.setAttribute("x2", b[0] * 100);
    line.setAttribute("y2", b[1] * 100);
  }
  function show() {
    var spots = game.state.spots, bad = tangled(spots, puzzle.strings, .03), over = !count(bad);
    lines.forEach(function (line, n) {
      stretch(line, spots[puzzle.strings[n][0]], spots[puzzle.strings[n][1]]);
      line.setAttribute("class", bad[n] ? "knot" : "");
    });
    knobs.forEach(function (b, i) {
      var free = !puzzle.strings.some(function (s, n) { return bad[n] && (s[0] === i || s[1] === i); });
      set(b, spots[i]);
      b.classList.toggle("free", free);
      b.classList.toggle("chosen", i === chosen);
      b.setAttribute("aria-label", ONE.charAt(0).toUpperCase() + ONE.slice(1) + " " + (i + 1) + (free ? ", free" : ", tangled"));
    });
    board.classList.toggle("over", over);
    $("hint").hidden = over;
    return count(bad);
  }
  function tell() {
    var left = show();
    if (left) game.say(left === 1 ? "One string is still crossed." : left + " strings are crossed.");
  }
  function put(i, x, y) {
    game.state.spots[i] = [x, y].map(function (n) { return round(Math.max(EDGE, Math.min(1 - EDGE, n))); });
  }
  function moved() {
    game.state.moves++;
    game.save();
    tell();
    if (finished()) end(true);
  }
  function crossed() { return lines.map(function (line) { return line.getAttribute("class") === "knot"; }); }
  // A string that has just come free hums for a moment, like one that's been plucked.
  function hum(was) {
    if (finished() || document.documentElement.classList.contains("still")) return;
    crossed().forEach(function (knot, n) {
      if (!knot && was[n] && lines[n].animate) lines[n].animate([3.5, 8, 2.5, 6, 3, 3.5].map(function (w) { return { strokeWidth: w + "px" }; }), { duration: 420, easing: "ease-out" });
    });
  }
  function end(now) {
    var s = game.state;
    chosen = -1;
    show();
    if (now) game.moveAll(knobs.map(function (b) { return b.firstChild; }), "pop", 60);
    game.finish(christmas ? "All the lights are on!" : crop ? "All untangled!" : "Everything’s in bloom!", [(christmas ? "🎄" : crop ? crop[2] : "🌸") + " Untangled in " + s.moves + (s.moves === 1 ? " move, " : " moves, ") +
      (s.hints ? s.hints + (s.hints === 1 ? " hint" : " hints") : "no hints")], false);
    picture(now);
  }

  // ---- The drawing a finished tangle turns into ----
  function between(a, b, t) { return t === 1 ? b : [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  // Which place in the drawing each one takes: as many strings as can be stay tied to the same two, and nobody goes far.
  function places(spots, at, joined) {
    var random = window.daily.from(1), best = null, least = Infinity;
    function cost(take) {
      return puzzle.strings.reduce(function (sum, s) { return sum - (joined[take[s[0]] + "-" + take[s[1]]] ? 1 : 0); }, 0) +
        spots.reduce(function (sum, p, i) { return sum + far(p, at[take[i]]) * .25; }, 0);
    }
    for (var go = 0; go < 12; go++) {
      var take = spots.map(function (_, i) { return i; }), now, better = true;
      for (var i = MANY - 1; i > 0; i--) swap(take, i, Math.floor(random() * (i + 1)));
      now = cost(take);
      while (better) {
        better = false;
        for (var a = 0; a < MANY; a++) for (var b = 0; b < a; b++) {
          swap(take, a, b);
          var then = cost(take);
          if (then < now - 1e-9) { now = then; better = true; } else swap(take, a, b);
        }
      }
      if (now < least) { least = now; best = take; }
    }
    return best;
  }
  function swap(list, a, b) { var was = list[a]; list[a] = list[b]; list[b] = was; }

  function picture(now) {
    var pictures = window.TANGLE_PICTURES; // not there beside an older copy of the page
    if (!pictures) return now && window.daily.celebrate();
    var state = game.state, holiday = window.holiday, date = new Date(), eve = christmas && date.getMonth() === 11 && (date.getDate() === 24 || date.getDate() === 25);
    var it = pictures.pick(christmas, holiday, game.turn(), !state.round && (eve || !!holiday && holiday.today));
    var at = it.at.map(function (p) { return [p[0] / 100, p[1] / 100]; }), joins = [], joined = {}, shapes = "";
    it.parts.forEach(function (part) {
      var path = part[1].split(" ").map(Number);
      if (path[0] === path[path.length - 1]) shapes += '<path d="M' + path.map(function (p) { return it.at[p].join(" "); }).join("L") + 'z" fill="' + part[0] + '" opacity=".38"/>';
      path.slice(1).forEach(function (b, n) {
        var a = path[n];
        if (joined[a + "-" + b]) return;
        joined[a + "-" + b] = joined[b + "-" + a] = true;
        joins.push([a, b, part[0]]);
      });
    });
    var from = state.spots.map(function (p) { return p.slice(); }), take = places(from, at, joined), who = [];
    take.forEach(function (place, i) { who[place] = i; });
    // Each string gets a join. The ones that fit already go first, then the ones that keep an end. Any left over double up.
    var wanted = joins.map(function (j) { return [who[j[0]], who[j[1]], j[2]]; }), left = wanted.slice(), ends = [];
    function same(s, w) { return Math.max((s[0] === w[0]) + (s[1] === w[1]), (s[0] === w[1]) + (s[1] === w[0])); }
    [2, 1, 0].forEach(function (many) {
      puzzle.strings.forEach(function (s, n) {
        if (ends[n]) return;
        var list = left.length ? left : wanted;
        for (var i = 0; i < list.length; i++) if (same(s, list[i]) >= many) {
          var w = list[i];
          ends[n] = s[0] === w[1] || s[1] === w[0] ? [w[1], w[0], w[2]] : w;
          if (left.length) left.splice(i, 1);
          return;
        }
      });
    });
    var shape = document.createElementNS("http://www.w3.org/2000/svg", "g");
    shape.setAttribute("class", "shape");
    shape.innerHTML = shapes + (it.more || "");

    function pose(t) { // from how they left it, at 0, to the drawing, at 1
      var spots = from.map(function (p, i) { return between(p, at[take[i]], t); });
      knobs.forEach(function (b, i) { set(b, spots[i]); });
      lines.forEach(function (line, n) {
        var s = puzzle.strings[n], e = ends[n];
        stretch(line, between(spots[s[0]], spots[e[0]], t), between(spots[s[1]], spots[e[1]], t));
      });
    }
    function drawn() {
      board.firstChild.insertBefore(shape, board.firstChild.firstChild);
      board.classList.add("drawn");
      lines.forEach(function (line, n) { line.style.stroke = ends[n][2]; });
      board.setAttribute("aria-label", "The tangle, now " + it.name);
    }
    var mine = ++moving, start = 0;
    if (!now || document.documentElement.classList.contains("still")) { pose(1); drawn(); return now && window.daily.celebrate(); }
    // A moment to see everything in bloom, and then away it goes. The confetti, which brings the note into sight, waits until it's been seen.
    requestAnimationFrame(function on(time) {
      if (mine !== moving) return;
      start = start || time + 900;
      var t = Math.max(0, Math.min(1, (time - start) / 1800));
      pose(t < .5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2);
      if (t < 1) return requestAnimationFrame(on);
      drawn();
      setTimeout(function () { if (mine === moving) window.daily.celebrate(); }, 1100);
    });
  }

  // Slide one, or tap it and then tap where it goes.
  var drag = null;
  function spotAt(e) {
    var box = board.getBoundingClientRect();
    return [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height];
  }
  board.addEventListener("pointerdown", function (e) {
    if (drag || finished()) return;
    var b = e.target.closest("[data-knob]"), at = spotAt(e);
    if (!b) {
      if (chosen < 0) return;
      put(chosen, at[0], at[1]);
      chosen = -1;
      return moved();
    }
    var i = Number(b.getAttribute("data-knob")), spot = game.state.spots[i];
    moving++;
    drag = { id: e.pointerId, i: i, was: crossed(), x: e.clientX, y: e.clientY, by: [spot[0] - at[0], spot[1] - at[1]], moved: false };
    b.setPointerCapture(e.pointerId);
    b.classList.add("held");
  });
  board.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 5) return;
    var at = spotAt(e);
    drag.moved = true;
    chosen = -1;
    put(drag.i, at[0] + drag.by[0], at[1] + drag.by[1]);
    show();
  });
  function letGo(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    knobs[d.i].classList.remove("held");
    if (d.moved) { moved(); return hum(d.was); }
    if (e.type === "pointercancel") return;
    chosen = chosen === d.i ? -1 : d.i;
    tell();
  }
  board.addEventListener("pointerup", letGo);
  board.addEventListener("pointercancel", letGo);
  board.addEventListener("keydown", function (e) {
    var b = e.target.closest("[data-knob]"), by = { ArrowLeft: [-.05, 0], ArrowRight: [.05, 0], ArrowUp: [0, -.05], ArrowDown: [0, .05] }[e.key];
    if (!b || !by || finished()) return;
    e.preventDefault();
    var i = Number(b.getAttribute("data-knob")), spot = game.state.spots[i];
    put(i, spot[0] + by[0], spot[1] + by[1]);
    moved();
  });

  // A hint slides one to its place in the picture the tangle was made from: the one with the most to put right.
  // One whose place is taken waits its turn, and if they all are, two trade places. So no flower hides under another.
  $("hint").addEventListener("click", function () {
    if (finished() || drag) return;
    var spots = game.state.spots, bad = tangled(spots, puzzle.strings, .03), best = -1, most = 0, there = -1;
    puzzle.home.forEach(function (home, i) {
      if (far(home, spots[i]) < .01) return;
      var knots = puzzle.strings.filter(function (s, n) { return bad[n] && (s[0] === i || s[1] === i); }).length;
      var near = -1;
      spots.forEach(function (p, j) { if (j !== i && far(p, home) < .12 && (near < 0 || far(p, home) < far(spots[near], home))) near = j; });
      if (near >= 0) knots -= STRINGS;
      if (best < 0 || knots > most) { most = knots; best = i; there = near; }
    });
    game.state.hints++;
    chosen = -1;
    glide(there < 0 ? [[best, puzzle.home[best]]] : [[best, puzzle.home[best]], [there, spots[best]]]);
  });
  function glide(list) { // each is which one, and where to
    var from = list.map(function (g) { return game.state.spots[g[0]]; }), step = 0, mine = ++moving, steps = document.documentElement.classList.contains("still") ? 1 : 18;
    (function on() {
      if (mine !== moving) return;
      var t = ++step / steps, ease = 1 - Math.pow(1 - t, 3);
      list.forEach(function (g, n) { put(g[0], from[n][0] + (g[1][0] - from[n][0]) * ease, from[n][1] + (g[1][1] - from[n][1]) * ease); });
      if (step >= steps) return moved();
      show();
      requestAnimationFrame(on);
    })();
  }

  game.start();
})();
