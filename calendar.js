// Calendar Blocks: nine wooden blocks cover the whole calendar, all but one month and one day. Today's puzzle is today's date.
// It's the old idea of a wooden date puzzle, with blocks of our own. Each one is the same on both sides, so it only ever needs
// turning, never flipping. They were picked because every date, February 29 too, has at least thirteen ways. A test works out every one of the 366 days.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); }, board = $("board"), tray = $("blocks");
  var WIDE = 7, MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  // A block is its name, its color, the color of its grain, and its squares. The order is the one hints go in: the awkward ones first.
  // The order also matters to games that are saved, so a change here needs a new name to save under.
  var BLOCKS = [
    ["zigzag", "#8A5A3C", "#5E3823", ["#..", "##.", ".##"]],
    ["big corner", "#6F8C99", "#4C6773", ["#..", "#..", "###"]],
    ["tall T", "#B9603F", "#873F25", ["###", ".#.", ".#."]],
    ["cup", "#D9A441", "#A87420", ["#.#", "###"]],
    ["brick", "#7F8F6A", "#596845", ["###", "###"]],
    ["small T", "#8C5A6B", "#643A49", ["###", ".#."]],
    ["stick", "#C98B5A", "#985F33", ["####"]],
    ["square", "#4F6B57", "#34493B", ["##", "##"]],
    ["small corner", "#A8452F", "#762A19", ["##", "#."]]
  ].map(function (b) {
    var turns = [[]], last;
    b[3].forEach(function (row, r) { row.split("").forEach(function (c, i) { if (c === "#") turns[0].push([r, i]); }); });
    for (var t = 0; t < 4; t++) {
      last = turns[t];
      last.tall = 1 + Math.max.apply(null, last.map(function (s) { return s[0]; }));
      last.wide = 1 + Math.max.apply(null, last.map(function (s) { return s[1]; }));
      if (t < 3) turns.push(last.map(function (s) { return [s[1], last.tall - 1 - s[0]]; })); // a quarter turn to the right
    }
    return { name: b[0], color: b[1], grain: b[2], turns: turns };
  });
  var MANY = BLOCKS.length;

  // ---- The calendar. A square is its row times seven plus its column. ----
  var squares = []; // squares[place] is what's written there, or undefined where the board has none
  MONTHS.forEach(function (name, i) { squares[Math.floor(i / 6) * WIDE + i % 6] = name; });
  for (var d = 1; d <= 31; d++) squares[2 * WIDE + d - 1] = String(d);
  function monthAt(m) { return Math.floor(m / 6) * WIDE + m % 6; }
  function dayAt(day) { return 2 * WIDE + day - 1; }
  // Every square a block covers with its top left at a place, or null if it would hang over the side.
  function covers(block, turn, place) {
    var row = Math.floor(place / WIDE), col = place % WIDE, out = [];
    var good = BLOCKS[block].turns[turn].every(function (s) {
      var at = (row + s[0]) * WIDE + col + s[1];
      out.push(at);
      return col + s[1] < WIDE && squares[at] !== undefined;
    });
    return good ? out : null;
  }

  // ---- Working it out, for the hints ----
  // Squares are kept as two numbers of bits, since there are more than one number can hold. ways[block][square] is every way that block
  // can lie with that as its first square. Filling the first empty square each time means nothing is tried twice.
  function low(at) { return at < 25 ? 1 << at : 0; }
  function high(at) { return at < 25 ? 0 : 1 << at - 25; }
  var ways = null;
  function allWays() {
    return BLOCKS.map(function (b, block) {
      var from = [], seen = {};
      for (var turn = 0; turn < 4; turn++) for (var place = 0; place < 49; place++) {
        var on = covers(block, turn, place), key = on && on.slice().sort(function (a, b) { return a - b; });
        if (!on || seen[key]) continue;
        seen[key] = true;
        (from[key[0]] = from[key[0]] || []).push({ turn: turn, place: place, low: on.reduce(function (n, s) { return n | low(s); }, 0), high: on.reduce(function (n, s) { return n | high(s); }, 0) });
      }
      return from;
    });
  }
  // Where every block could go, given the ones that are down: a list of [turn, place], or null if there's no way.
  function solve(at, turns, goal) {
    ways = ways || allWays();
    var lows = 0, highs = 0, out = [], left = [];
    for (var s = 0; s < 49; s++) if (squares[s] === undefined || goal.indexOf(s) >= 0) { lows |= low(s); highs |= high(s); }
    for (var b = 0; b < MANY; b++) {
      if (at[b] < 0) { left.push(b); continue; }
      covers(b, turns[b], at[b]).forEach(function (s) { lows |= low(s); highs |= high(s); });
      out[b] = [turns[b], at[b]];
    }
    function fill(lows, highs, left) {
      if (!left.length) return true;
      var first = 0;
      while (first < 25 ? lows >> first & 1 : highs >> first - 25 & 1) first++;
      return left.some(function (b, i) {
        return (ways[b][first] || []).some(function (w) {
          if (w.low & lows || w.high & highs) return false;
          out[b] = [w.turn, w.place];
          return fill(lows | w.low, highs | w.high, left.slice(0, i).concat(left.slice(i + 1)));
        });
      });
    }
    return fill(lows, highs, left) ? out : null;
  }

  // ---- What a block looks like: one piece of wood, with a little gap round it. Each square is 100 across. ----
  var GAP = 4, ROUND = 13;
  function outline(on, inset) {
    var has = {}, next = {}, path = [], start, here;
    on.forEach(function (s) { has[s] = true; });
    function edge(a, b) { next[a] = b; }
    on.forEach(function (s) { // round the outside, with the wood always on the right
      var r = s[0], c = s[1];
      if (!has[[r - 1, c]]) edge([c, r], [c + 1, r]);
      if (!has[[r, c + 1]]) edge([c + 1, r], [c + 1, r + 1]);
      if (!has[[r + 1, c]]) edge([c + 1, r + 1], [c, r + 1]);
      if (!has[[r, c - 1]]) edge([c, r + 1], [c, r]);
    });
    start = here = Object.keys(next)[0];
    do { path.push(here.split(",").map(Number)); here = String(next[here]); } while (here !== start);
    return "M" + path.map(function (p, i) {
      var a = path[(i || path.length) - 1], b = path[(i + 1) % path.length], x1 = p[0] - a[0], y1 = p[1] - a[1], x2 = b[0] - p[0], y2 = b[1] - p[1];
      if (x1 === x2 && y1 === y2) return null; // straight on
      return [p[0] * 100 + (-y1 - y2) * inset, p[1] * 100 + (x1 + x2) * inset].join(" ");
    }).filter(Boolean).join("L") + "z";
  }
  var drawn = [];
  function wood(block) {
    if (drawn[block]) return drawn[block];
    var b = BLOCKS[block], on = b.turns[0], random = window.daily.from(block + 7), wide = on.wide * 100, grain = "";
    for (var y = 9; y < on.tall * 100; y += 13 + random() * 12) {
      var sway = random() * 12 - 6, turn = (.2 + random() * .6) * wide;
      grain += "M0 " + Math.round(y) + "C" + [turn * .6, y + sway, turn, y - sway, wide, y + sway * .7].map(Math.round).join(" ");
    }
    var knot = on[Math.floor(random() * on.length)], x = knot[1] * 100 + 50, k = knot[0] * 100 + 48, path = outline(on, GAP + ROUND);
    function shape(fill, more) { return '<path d="' + path + '" fill="' + fill + '" stroke="' + fill + '" stroke-width="' + ROUND * 2 + '" stroke-linejoin="round"' + (more || "") + "/>"; }
    return drawn[block] = shape(b.grain) + '<g transform="translate(0 -5)">' + shape(b.color, ' class="face"') + "</g>" +
      '<clipPath id="wood' + block + '"><path d="' + outline(on, GAP + 5) + '"/></clipPath><g clip-path="url(#wood' + block + ')" fill="none" stroke="' + b.grain + '" stroke-width="2.6" opacity=".42"><path d="' + grain + '"/>' +
      '<ellipse cx="' + x + '" cy="' + k + '" rx="17" ry="8"/><ellipse cx="' + x + '" cy="' + k + '" rx="8" ry="3.500"/></g>' +
      '<path d="' + outline(on, GAP + 9) + '" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="3.500" stroke-linejoin="round"/>';
  }
  function draw(block, turn) {
    var on = BLOCKS[block].turns[turn], first = BLOCKS[block].turns[0], w = first.wide * 100, h = first.tall * 100;
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 " + on.wide * 100 + " " + on.tall * 100);
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = '<g transform="' + ["", "translate(" + h + " 0) rotate(90)", "translate(" + w + " " + h + ") rotate(180)", "translate(0 " + w + ") rotate(270)"][turn] + '">' + wood(block) + "</g>";
    return svg;
  }

  // ---- The page ----
  // at is where each block's top left is, or -1 while it's in the tray, and turns is how many quarters it's turned.
  var game = window.play({
    key: "calendar", url: "calendar.html", game: "Calendar Blocks", thing: "date",
    fresh: function () { return { at: [], turns: [], moves: 0, hints: 0 }; }, draw: start
  });
  var goal = [], words = "", cells = [], slots = [], down = [], chosen = -1, drag = null, dragged = false;

  // Today's own date, or for an extra one, another a good way round the year. None comes up twice.
  function date() {
    var today = new Date(game.state.day * 86400000);
    if (!game.state.round) return [today.getUTCMonth(), today.getUTCDate()];
    var there = new Date(Date.UTC(2028, today.getUTCMonth(), today.getUTCDate())), first = Date.UTC(2028, 0, 1), day = 86400000; // 2028 has a February 29
    there = new Date(first + ((there - first) / day + game.state.round * 131) % 366 * day);
    return [there.getUTCMonth(), there.getUTCDate()];
  }
  function start() {
    var s = game.state, when = date(), taken = {}, random = game.random(4100), first = BLOCKS.map(function () { return Math.floor(random() * 4); });
    goal = [monthAt(when[0]), dayAt(when[1])];
    words = MONTHS[when[0]] + " " + when[1];
    chosen = -1;
    // Anything saved that can't be right goes back to the tray.
    if (s.turns.length !== MANY || !s.turns.every(function (t) { return t === 0 || t === 1 || t === 2 || t === 3; })) { s.turns = first; s.at = []; }
    s.at = BLOCKS.map(function (_, b) {
      var place = s.at[b], on = place >= 0 && place < 49 && place % 1 === 0 && covers(b, s.turns[b], place);
      if (!on || on.some(function (c) { return taken[c] || goal.indexOf(c) >= 0; })) return -1;
      on.forEach(function (c) { taken[c] = true; });
      return place;
    });
    $("how").innerHTML = "Cover everything except <b></b>. Slide the blocks on, and tap one to turn it.";
    $("how").querySelector("b").textContent = words;

    board.textContent = "";
    var top = document.createElement("div");
    top.className = "squares";
    board.appendChild(top);
    cells = [];
    for (var i = 0; i < 49; i++) {
      if (squares[i] === undefined) continue;
      var b = document.createElement("button"), text = document.createElement("span");
      b.type = "button";
      b.className = i < 2 * WIDE ? "name" : "number";
      b.style.gridArea = Math.floor(i / WIDE) + 1 + "/" + (i % WIDE + 1);
      b.setAttribute("data-at", i);
      if (goal.indexOf(i) >= 0) b.classList.add("goal");
      text.textContent = i < 2 * WIDE ? squares[i].slice(0, 3) : squares[i];
      b.appendChild(text);
      top.appendChild(b);
      cells[i] = b;
    }
    tray.textContent = "";
    slots = BLOCKS.map(function (_, n) {
      var slot = document.createElement("button");
      slot.type = "button";
      slot.setAttribute("data-block", n);
      tray.appendChild(slot);
      return slot;
    });
    down = [];
    show();
    if (finished()) end(false);
    else {
      tell();
      game.moveAll(slots.map(function (slot) { return slot.firstChild; }).concat(down).filter(Boolean), "drop", 25);
    }
  }

  function left() { return game.state.at.filter(function (p) { return p < 0; }).length; }
  function finished() { return !left(); }
  function tell() {
    var n = left();
    game.say(n === MANY ? "Nine blocks to fit." : n === 1 ? "One block to go." : n + " blocks to go.");
  }
  function over(place) { // which block is on a square, or -1
    for (var b = 0; b < MANY; b++) if (game.state.at[b] >= 0 && covers(b, game.state.turns[b], game.state.at[b]).indexOf(place) >= 0) return b;
    return -1;
  }
  function fits(block, turn, place) { // against the others, and leaving the date to show
    var on = place >= 0 && covers(block, turn, place);
    return !!on && on.every(function (c) { var b = over(c); return goal.indexOf(c) < 0 && (b < 0 || b === block); });
  }
  function show() {
    var s = game.state;
    BLOCKS.forEach(function (block, b) {
      var slot = slots[b], on = block.turns[s.turns[b]], out = s.at[b] >= 0, key = s.turns[b] + "," + s.at[b];
      if (slot.getAttribute("data-now") !== key) {
        slot.setAttribute("data-now", key);
        slot.textContent = "";
        if (down[b]) down[b].remove();
        down[b] = null;
        var svg = draw(b, s.turns[b]);
        if (out) {
          svg.style.left = s.at[b] % WIDE / WIDE * 100 + "%";
          svg.style.top = Math.floor(s.at[b] / WIDE) / WIDE * 100 + "%";
          svg.style.width = on.wide / WIDE * 100 + "%";
          svg.setAttribute("data-down", b);
          board.firstChild.appendChild(svg);
          down[b] = svg;
        } else {
          svg.style.width = "calc(var(--unit)*" + on.wide + ")";
          slot.appendChild(svg);
        }
      }
      slot.disabled = out;
      slot.setAttribute("aria-label", "The " + block.name + (out ? ", on the board" : ", " + on.wide + " across and " + on.tall + " down" + ["", ", turned a quarter", ", turned halfway", ", turned three quarters"][s.turns[b]]));
      slot.setAttribute("aria-pressed", String(b === chosen));
    });
    cells.forEach(function (cell, i) {
      var b = over(i);
      cell.classList.toggle("covered", b >= 0);
      cell.setAttribute("aria-label", cell.textContent + (b >= 0 ? ", under the " + BLOCKS[b].name : goal.indexOf(i) >= 0 ? ", leave this one showing" : ""));
    });
    board.classList.toggle("over", finished());
    tray.hidden = $("hint").hidden = $("again").hidden = finished();
  }
  function picture(b) { return down[b] || slots[b].firstChild; }
  // A block goes from where it was to where it is now.
  function glide(b, from) {
    var svg = picture(b), to = svg.getBoundingClientRect();
    if (!svg.animate || !to.width || document.documentElement.classList.contains("still")) return;
    svg.style.zIndex = 2;
    svg.animate([{ transformOrigin: "0 0", transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px) scale(" + from.width / to.width + ")" }, { transformOrigin: "0 0", transform: "none" }],
      { duration: 240, easing: "cubic-bezier(.2,.8,.3,1)" }).onfinish = function () { svg.style.zIndex = ""; };
  }

  function put(b, turn, place, from) {
    var s = game.state;
    s.turns[b] = turn;
    s.at[b] = place;
    chosen = -1;
    show();
    game.save();
    glide(b, from);
    if (finished()) end(true, b); else tell();
  }
  function takeBack(b, from) {
    game.state.at[b] = -1;
    show();
    game.save();
    glide(b, from);
  }
  function end(now, last) {
    var s = game.state;
    show();
    if (now) {
      setTimeout(function () { game.ripple(down, down[last]); }, 240);
      goal.forEach(function (c, i) { game.sparkle(cells[c], 420 + i * 260); });
    }
    game.finish("That’s " + words + "!", ["🪵 " + (s.round ? words + ", in " : "Every block fitted, in ") + s.moves + (s.moves === 1 ? " move, " : " moves, ") + (s.hints ? s.hints + (s.hints === 1 ? " hint" : " hints") : "no hints")], now);
  }

  // ---- Tapping: a block in the tray turns, then a square takes it. One on the board comes back. ----
  tray.addEventListener("click", function (e) {
    var slot = e.target.closest("[data-block]");
    if (!slot || dragged) return;
    var b = Number(slot.getAttribute("data-block")), s = game.state;
    chosen = b;
    s.turns[b] = (s.turns[b] + 1) % 4;
    show();
    game.save();
    var svg = slot.firstChild;
    if (svg.animate && !document.documentElement.classList.contains("still")) svg.animate([{ transform: "rotate(-90deg)" }, { transform: "none" }], { duration: 200, easing: "cubic-bezier(.3,1.4,.6,1)" });
    game.say("Slide it onto the board, or tap where it goes.");
  });
  function no(words) {
    game.say(words);
    if (chosen >= 0) game.move(slots[chosen].firstChild, "shake");
  }
  board.addEventListener("click", function (e) {
    var cell = e.target.closest("[data-at]");
    if (!cell || dragged || finished()) return;
    var place = Number(cell.getAttribute("data-at")), b = over(place);
    if (b >= 0) {
      var from = down[b].getBoundingClientRect();
      chosen = b;
      takeBack(b, from);
      return game.say("The " + BLOCKS[b].name + " is back with the others.");
    }
    if (goal.indexOf(place) >= 0) return no("Leave " + words + " showing.");
    if (chosen < 0) return no("Slide a block here, or tap one first.");
    // Of the ways it could cover that square, the one with the square nearest its middle.
    var turn = game.state.turns[chosen], on = BLOCKS[chosen].turns[turn], best = -1, least = Infinity;
    on.forEach(function (s) {
      var row = Math.floor(place / WIDE) - s[0], col = place % WIDE - s[1], off = Math.abs(s[0] - (on.tall - 1) / 2) + Math.abs(s[1] - (on.wide - 1) / 2);
      if (row >= 0 && col >= 0 && off < least && fits(chosen, turn, row * WIDE + col)) { best = row * WIDE + col; least = off; }
    });
    if (best < 0) return no("It doesn’t fit there. Try turning it.");
    game.state.moves++;
    put(chosen, turn, best, picture(chosen).getBoundingClientRect());
  });

  // ---- Sliding ----
  function pick(e) {
    dragged = false;
    if (drag || e.button || finished()) return;
    var slot = e.target.closest("[data-block]"), cell = e.target.closest("[data-at]"), b = slot ? Number(slot.getAttribute("data-block")) : cell ? over(Number(cell.getAttribute("data-at"))) : -1;
    if (b < 0) return;
    drag = { id: e.pointerId, b: b, x: e.clientX, y: e.clientY, was: game.state.at[b], thing: slot || cell, up: slot && e.pointerType !== "mouse" };
    try { drag.thing.setPointerCapture(e.pointerId); } catch (err) {}
  }
  function lift(d) {
    var box = picture(d.b).getBoundingClientRect(), on = BLOCKS[d.b].turns[game.state.turns[d.b]], size = board.firstChild.getBoundingClientRect().width / WIDE;
    d.size = size;
    // The same spot on the block stays under the finger. One from the tray also rises a little, so the finger doesn't hide it.
    d.dx = Math.max(.1, Math.min(.9, (d.x - box.left) / box.width)) * on.wide * size;
    d.dy = Math.max(.1, Math.min(.9, (d.y - box.top) / box.height)) * on.tall * size + (d.up ? size * .9 : 0);
    d.svg = draw(d.b, game.state.turns[d.b]);
    d.svg.setAttribute("class", "flying");
    d.svg.style.width = on.wide * size + "px";
    document.body.appendChild(d.svg);
    picture(d.b).style.visibility = "hidden";
    chosen = -1;
    slots.forEach(function (slot) { slot.setAttribute("aria-pressed", "false"); });
    if (d.svg.firstChild.animate && !document.documentElement.classList.contains("still")) d.svg.animate([{ opacity: .6 }, { opacity: 1 }], { duration: 120 });
  }
  // Where it would land: the nearest place it fits, if that's less than a square away.
  function landing(d) {
    var top = board.firstChild.getBoundingClientRect(), x = (d.left - top.left) / d.size, y = (d.top - top.top) / d.size, best = -1, least = .8;
    for (var row = Math.max(0, Math.floor(y)); row <= Math.ceil(y) && row < WIDE; row++) for (var col = Math.max(0, Math.floor(x)); col <= Math.ceil(x) && col < WIDE; col++) {
      var far = Math.sqrt((x - col) * (x - col) + (y - row) * (y - row));
      if (far < least && fits(d.b, game.state.turns[d.b], row * WIDE + col)) { least = far; best = row * WIDE + col; }
    }
    return best;
  }
  function shade(on) { cells.forEach(function (cell, i) { cell.classList.toggle("landing", !!on && on.indexOf(i) >= 0); }); }
  function slide(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.svg) {
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 7) return;
      lift(drag);
    }
    drag.left = e.clientX - drag.dx;
    drag.top = e.clientY - drag.dy;
    drag.svg.style.transform = "translate(" + drag.left + "px," + drag.top + "px)";
    drag.land = landing(drag);
    shade(drag.land >= 0 && covers(drag.b, game.state.turns[drag.b], drag.land));
  }
  function letGo(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    if (!d.svg) return; // a tap, which the click takes care of
    dragged = true;
    setTimeout(function () { dragged = false; }, 60); // the click that follows a slide isn't a tap
    var from = d.svg.getBoundingClientRect(), box = board.getBoundingClientRect(), x = from.left + from.width / 2, y = from.top + from.height / 2;
    d.svg.remove();
    shade(null);
    picture(d.b).style.visibility = "";
    if (e.type === "pointercancel") return glide(d.b, from);
    if (d.land >= 0) {
      if (d.land !== d.was) game.state.moves++;
      return put(d.b, game.state.turns[d.b], d.land, from);
    }
    if (x > box.left && x < box.right && y > box.top && y < box.bottom) { // it was meant for the board, so it goes back where it came from
      glide(d.b, from);
      return game.say("It doesn’t fit there. Leave " + words + " showing.");
    }
    if (d.was >= 0) { takeBack(d.b, from); tell(); } else glide(d.b, from);
  }
  [tray, board].forEach(function (place) {
    place.addEventListener("pointerdown", pick);
    place.addEventListener("pointermove", slide);
    place.addEventListener("pointerup", letGo);
    place.addEventListener("pointercancel", letGo);
  });

  // ---- The buttons ----
  // A hint fits one block, in a way that leaves room for the rest. If there's no way from here, it takes back what's in the way.
  $("hint").addEventListener("click", function () {
    var s = game.state;
    if (finished() || drag) return;
    s.hints++;
    chosen = -1;
    var answer = solve(s.at, s.turns, goal), b;
    if (answer) {
      for (b = 0; s.at[b] >= 0; b++);
      var turn = answer[b][0], same = covers(b, s.turns[b], answer[b][1]);
      if (same && String(same.slice().sort()) === String(covers(b, turn, answer[b][1]).sort())) turn = s.turns[b]; // no need to turn a square
      s.moves++;
      put(b, turn, answer[b][1], picture(b).getBoundingClientRect());
      if (!finished()) game.say("The " + BLOCKS[b].name + " can go there.");
    } else {
      var out = blockers(), from = out.map(function (b) { return down[b].getBoundingClientRect(); });
      out.forEach(function (b, i) { takeBack(b, from[i]); });
      game.say(out.length === 1 ? "The rest can’t fit with the " + BLOCKS[out[0]].name + " there, so it’s back with the others." : "The rest can’t fit that way, so " + out.length + " blocks are back with the others.");
    }
    if (window.daily.reveal) window.daily.reveal(board);
  });
  // The fewest blocks to take back so that the others can stay.
  function blockers() {
    var s = game.state, on = BLOCKS.map(function (_, b) { return b; }).filter(function (b) { return s.at[b] >= 0; });
    function without(out) { return solve(s.at.map(function (p, b) { return out.indexOf(b) >= 0 ? -1 : p; }), s.turns, goal); }
    function some(many, from, out) {
      if (!many) return without(out) ? out : null;
      for (var i = from; i < on.length; i++) { var found = some(many - 1, i + 1, out.concat(on[i])); if (found) return found; }
      return null;
    }
    for (var many = 1; many < on.length; many++) { var found = some(many, 0, []); if (found) return found; }
    return on;
  }
  $("again").addEventListener("click", function () {
    var s = game.state, on = down.map(function (svg) { return svg && svg.getBoundingClientRect(); });
    if (drag) return;
    s.at = s.at.map(function () { return -1; });
    chosen = -1;
    show();
    game.save();
    on.forEach(function (from, b) { if (from) glide(b, from); });
    tell();
  });

  window.calendarBlocks = { solve: solve, goal: function (m, day) { return [monthAt(m), dayAt(day)]; }, covers: covers, blocks: BLOCKS }; // for the tests
  game.start();
})();
