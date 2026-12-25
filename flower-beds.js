// Flower Beds: one flower in each row, column and bed, and no two flowers touching.
(function () {
  "use strict";
  var SIZE = 8, ALL = SIZE * SIZE, URL_HERE = "flower-beds.html";
  var daily = window.daily, christmas = window.dressPage(); // from look.js
  var $ = function (id) { return document.getElementById(id); };
  var garden = $("garden");

  function row(i) { return Math.floor(i / SIZE); }
  function column(i) { return i % SIZE; }
  function each(n) { var list = []; for (var i = 0; i < n; i++) list.push(i); return list; }
  function beside(i) {
    return [i - SIZE, i + SIZE, column(i) ? i - 1 : -1, column(i) < SIZE - 1 ? i + 1 : -1].filter(function (n) { return n >= 0 && n < ALL; });
  }
  // In the same row or column, or touching.
  function near(a, b) {
    var down = Math.abs(row(a) - row(b)), over = Math.abs(column(a) - column(b));
    return !down || !over || (down < 2 && over < 2);
  }
  // Would a flower on a rule out one on b?
  function clash(beds, a, b) { return a !== b && (beds[a] === beds[b] || near(a, b)); }

  // ---- Making a garden ----
  // Every way to plant it, up to a limit. An answer lists the square of the flower in each row.
  function answers(beds, limit) {
    var found = [], planted = [];
    (function plant(r) {
      if (r === SIZE) return found.push(planted.slice());
      for (var i = r * SIZE; i < (r + 1) * SIZE && found.length < limit; i++) {
        if (planted.some(function (f) { return clash(beds, f, i); })) continue;
        planted.push(i);
        plant(r + 1);
        planted.pop();
      }
    })(0);
    return found;
  }

  // The next step someone could work out without guessing, from the flowers planted and the squares still open.
  // Either { flower: square, only: group } or { dot: square, room: group }.
  function groups(beds) {
    var all = [];
    ["bed", "row", "column"].forEach(function (kind) {
      each(SIZE).forEach(function (n) {
        all.push({ kind: kind, squares: each(ALL).filter(function (i) { return (kind === "bed" ? beds[i] : kind === "row" ? row(i) : column(i)) === n; }) });
      });
    });
    return all;
  }
  function nextStep(beds, all, flowers, open) {
    var waiting = all.filter(function (g) { return !g.squares.some(function (i) { return flowers.indexOf(i) >= 0; }); })
      .map(function (g) { return { group: g, left: g.squares.filter(function (i) { return open[i]; }) }; })
      .sort(function (a, b) { return a.left.length - b.left.length; });
    if (!waiting.length || !waiting[0].left.length) return null;
    if (waiting[0].left.length === 1) return { flower: waiting[0].left[0], only: waiting[0].group };
    for (var w = 0; w < waiting.length; w++) for (var i = 0; i < ALL; i++) {
      if (open[i] && waiting[w].left.every(function (s) { return clash(beds, i, s); })) return { dot: i, room: waiting[w].group };
    }
    return null;
  }
  // How many squares have to be ruled out by thinking ahead, or -1 if it takes a guess.
  function effort(beds) {
    var all = groups(beds), open = each(ALL).map(function () { return true; }), flowers = [], steps = 0, step;
    while (flowers.length < SIZE) {
      step = nextStep(beds, all, flowers, open);
      if (!step) return -1;
      if (step.dot !== undefined) { open[step.dot] = false; steps++; continue; }
      flowers.push(step.flower);
      for (var i = 0; i < ALL; i++) if (i === step.flower || clash(beds, i, step.flower)) open[i] = false;
    }
    return steps;
  }

  function build(random) {
    function pick(list) { return list[Math.floor(random() * list.length)]; }
    function plant() {
      for (;;) {
        var flowers = [];
        for (var r = 0; r < SIZE; r++) {
          var free = each(SIZE).map(function (c) { return r * SIZE + c; })
            .filter(function (i) { return !flowers.some(function (f) { return near(f, i); }); });
          if (!free.length) break;
          flowers.push(pick(free));
        }
        if (flowers.length === SIZE) return flowers;
      }
    }
    // Each bed starts as one flower's square and spreads, some faster than others, until the garden is full.
    function spread(flowers) {
      var beds = [], bare = ALL - SIZE, eager = flowers.map(function () { return .3 + random(); });
      flowers.forEach(function (f, b) { beds[f] = b; });
      while (bare) {
        var i = Math.floor(random() * ALL);
        if (beds[i] !== undefined) continue;
        var by = beside(i).filter(function (n) { return beds[n] !== undefined; });
        if (!by.length) continue;
        var bed = beds[pick(by)];
        if (random() < eager[bed]) { beds[i] = bed; bare--; }
      }
      return beds;
    }
    function staysWhole(beds, without) { // the rest of that square's bed is still in one piece
      var rest = each(ALL).filter(function (i) { return beds[i] === beds[without] && i !== without; }), seen = rest.slice(0, 1);
      for (var n = 0; n < seen.length; n++) beside(seen[n]).forEach(function (i) {
        if (rest.indexOf(i) >= 0 && seen.indexOf(i) < 0) seen.push(i);
      });
      return rest.length > 0 && seen.length === rest.length;
    }

    for (;;) {
      var flowers = plant(), beds = spread(flowers);
      for (var tries = 0; tries < 60; tries++) {
        var other = answers(beds, 2).filter(function (a) { return a.join() !== flowers.join(); })[0];
        if (!other) {
          var steps = effort(beds);
          if (steps < 4 || steps > 24) break; // too easy, too long, or needs a guess
          return { beds: beds, flowers: flowers };
        }
        // Another answer works too. Give one of its squares to the bed next door, so that it doesn't.
        var moves = [];
        other.forEach(function (i) {
          if (flowers.indexOf(i) >= 0 || !staysWhole(beds, i)) return;
          beside(i).forEach(function (n) { if (beds[n] !== beds[i]) moves.push([i, beds[n]]); });
        });
        if (!moves.length) break;
        var move = pick(moves);
        beds[move[0]] = move[1];
      }
    }
  }

  // ---- Playing ----
  // state.marks: "dot" or "flower" by square. Everyone gets the same garden each day, and round counts the extra ones.
  function fresh(round) { return { day: daily.today, round: round, marks: {}, hints: 0 }; }
  var state = null, puzzle, all, buttons = [], slide = null;
  try { state = JSON.parse(localStorage.getItem("flowers")); } catch (e) {}
  if (!state || state.day !== daily.today || !state.marks) state = fresh(daily.done(URL_HERE) ? 1 : 0);
  function save() { try { localStorage.setItem("flowers", JSON.stringify(state)); } catch (e) {} }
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

  function planted() { return each(ALL).filter(function (i) { return state.marks[i] === "flower"; }); }
  // The flowers that rule a square out. One being moved doesn't count.
  function inTheWay(i) { return planted().filter(function (f) { return !(slide && slide.lifted && f === slide.from) && clash(puzzle.beds, f, i); }); }
  function shaded(i) { return inTheWay(i).length > 0; }
  // A dot on a square that a flower rules out steps back, and is there again when the flower comes out.
  function dotted(i) { return state.marks[i] === "dot" && !shaded(i); }
  function finished() { return planted().length === SIZE; } // flowers can't clash, and there's only one answer
  function say(words) { // a hint, or else how to play
    $("say").textContent = named(words || (planted().length ? "Slide a flower to move it, or tap it to take it out." :
      "Tap once for a dot, where a flower can’t go. Tap again for a flower."));
    $("say").classList.toggle("hinting", !!words);
  }

  // A holiday can plant something of its own, from holidays.js, and then the words follow: "a pumpkin" instead of "a flower".
  var crop = !christmas && window.holidayArt && window.holiday && window.holiday.flower;
  function named(words) {
    return crop ? words.replace(/(f)lower(s?)/gi, function (all, f, many) {
      var name = f === "F" ? crop[0].charAt(0).toUpperCase() + crop[0].slice(1) : crop[0];
      return many ? name.replace(/y$/, "ie") + "s" : name;
    }) : words;
  }
  var FLOWER = crop ? window.holidayArt(crop[1]) : christmas ? // a poinsettia in season, a daisy the rest of the year
    each(6).map(function (n) { return '<path transform="rotate(' + n * 60 + ' 24 24)" d="M24 24C15 17 17 8 24 2c7 6 9 15 0 22z" fill="#AE2F2A" stroke="#7A1717"/>'; }).join("") +
      '<circle cx="24" cy="20.5" r="2.6" fill="#F3D48E"/><circle cx="20.8" cy="26" r="2.6" fill="#F3D48E"/><circle cx="27.2" cy="26" r="2.6" fill="#F3D48E"/>' :
    each(8).map(function (n) { return '<ellipse transform="rotate(' + n * 45 + ' 24 24)" cx="24" cy="11" rx="5.6" ry="9.5" fill="#FFFDF8" stroke="#8E3318"/>'; }).join("") +
      '<circle cx="24" cy="24" r="6.5" fill="#D99A4A" stroke="#8E3318"/>';

  if (crop) document.querySelector("header p").textContent = named(document.querySelector("header p").textContent);

  function draw() {
    slide = null;
    puzzle = build(daily.from(state.day * 1000 + 700 + state.round));
    all = groups(puzzle.beds);
    $("day").textContent = state.round ? toTodays() ? "An extra one. Today’s is saved" : "An extra one" : "Today’s garden" + (document.documentElement.classList.contains("knows") ? "" : ", the same for everyone");
    garden.textContent = "";
    buttons = puzzle.beds.map(function (bed, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("data-cell", i);
      garden.appendChild(b);
      return b;
    });
    // A line wherever two beds meet, so the colors aren't the only way to tell them apart.
    var fence = "";
    puzzle.beds.forEach(function (bed, i) {
      if (column(i) < SIZE - 1 && puzzle.beds[i + 1] !== bed) fence += "M" + (column(i) + 1) + " " + row(i) + "v1";
      if (row(i) < SIZE - 1 && puzzle.beds[i + SIZE] !== bed) fence += "M" + column(i) + " " + (row(i) + 1) + "h1";
    });
    garden.insertAdjacentHTML("beforeend", '<svg class="fence" viewBox="0 0 8 8" aria-hidden="true"><path d="' + fence + '"/></svg>');
    say("");
    show();
  }
  function show() {
    buttons.forEach(function (b, i) {
      var mark = state.marks[i] === "flower" ? "flower" : shaded(i) ? "shade" : state.marks[i] || "";
      b.className = "bed-" + puzzle.beds[i] + (mark ? " " + mark : "") +
        (slide && slide.lifted ? i === slide.from ? " lifted" : i === slide.at && fits(i) ? " target" : "" : "");
      if ((mark === "flower") !== !!b.firstChild) b.innerHTML = mark === "flower" ? '<svg viewBox="0 0 48 48" aria-hidden="true">' + FLOWER + "</svg>" : "";
      b.setAttribute("aria-label", "Row " + (row(i) + 1) + ", column " + (column(i) + 1) + ", bed " + (puzzle.beds[i] + 1) +
        (mark ? ", " + named({ dot: "dot", flower: "flower", shade: "ruled out" }[mark]) : ""));
    });
    var won = finished();
    $("hint").hidden = won;
    if (won && !state.round) daily.finish(URL_HERE);
    $("next").textContent = toTodays() ? "Today’s garden" : "New garden";
    garden.classList.toggle("grown", won);
    if (!won) return;
    daily.note($("say"), { game: "Flower Beds", url: URL_HERE, title: "Your garden is planted!", today: !state.round, result: [
      each(SIZE).map(function () { return crop ? crop[2] : christmas ? "🌺" : "🌼"; }).join(""),
      named("All 8 flowers, ") + (state.hints ? state.hints + (state.hints === 1 ? " hint" : " hints") : "no hints")] });
  }
  // Small movements. A daily.js saved before an update may not have them yet.
  var move = window.daily.move || function () {};
  function set(i, mark) {
    if (mark) state.marks[i] = mark; else delete state.marks[i];
    save();
  }

  function refuse(i) {
    inTheWay(i).forEach(function (f) { move(buttons[f].firstChild, "shake"); });
    say("A flower can’t go there. It’s in line with another, touching it, or in the same bed.");
  }

  // Empty, then a dot, then a flower, then empty again.
  function tap(i) {
    if (finished()) return;
    var mark = state.marks[i];
    if (mark !== "flower" && shaded(i)) return refuse(i);
    set(i, !mark ? "dot" : mark === "dot" ? "flower" : "");
    say("");
    show();
    if (mark === "dot") dig(buttons[i]);
    if (!finished()) return;
    if (daily.ripple) daily.ripple(planted().map(function (f) { return buttons[f].firstChild; }), buttons[i]);
    visit(i);
    daily.celebrate();
  }
  function still() { return !document.body.animate || document.documentElement.classList.contains("still"); }
  function middle(thing) { var b = thing.getBoundingClientRect(); return [b.left + b.width / 2 + pageXOffset, b.top + b.height / 2 + pageYOffset, b.width]; }
  // A few crumbs of earth hop up where a flower goes in. They're the same for a right one and a wrong one.
  function dig(square) {
    if (still()) return;
    var at = middle(square);
    for (var n = 0; n < 7; n++) {
      var bit = document.createElement("i"), x = (n - 3) * at[2] * .13, size = 4 + n % 3 * 1.5;
      bit.className = "earth";
      bit.setAttribute("aria-hidden", "true");
      bit.style.cssText = "position:absolute;z-index:50;pointer-events:none;border-radius:50%;background:" + ["#6B3F25", "#8E5A2E", "#A9743F"][n % 3] + ";width:" + size + "px;height:" + size + "px;left:" + (at[0] + x - 3) + "px;top:" + (at[1] + at[2] * .28) + "px";
      document.body.appendChild(bit);
      bit.animate([{ transform: "none", opacity: 1, easing: "ease-out" }, { transform: "translate(" + x * .8 + "px,-" + at[2] * (.3 + n % 2 * .16) + "px)", opacity: 1, offset: .45, easing: "ease-in" }, { transform: "translate(" + x * 1.5 + "px," + at[2] * .12 + "px)", opacity: 0 }],
        { duration: 430, fill: "both" }).onfinish = bit.remove.bind(bit);
    }
  }
  // A butterfly stops at every flower of a finished garden, and flies off.
  function visit(from) {
    if (still()) return;
    var stops = planted().map(function (f) { return buttons[f]; }), first = stops.indexOf(buttons[from]), size = 34;
    stops = stops.slice(first).concat(stops.slice(0, first));
    var guest = document.createElement("div"), at = stops.map(middle), steps = [], many = stops.length;
    guest.className = "visitor";
    guest.setAttribute("aria-hidden", "true");
    guest.style.cssText = "position:absolute;z-index:60;pointer-events:none;left:0;top:0;width:" + size + "px;height:" + size + "px";
    guest.innerHTML = '<svg viewBox="0 0 48 48" width="' + size + '" height="' + size + '"><g class="flutter"><path d="M23 22C17 7 4 6 5 17c0 7 8 10 18 8zM25 22C31 7 44 6 43 17c0 7-8 10-18 8z" fill="#DD7F35"/><path d="M23 25C12 25 8 32 12 38c5 5 11-3 11-13zM25 25c11 0 15 7 11 13-5 5-11-3-11-13z" fill="#E0AE3C"/></g><path d="M24 14v26" stroke="#43291D" stroke-width="3.5" stroke-linecap="round"/></svg>';
    function put(p, offset, extra) { steps.push({ transform: "translate(" + (p[0] - size / 2) + "px," + (p[1] - size / 2) + "px) " + (extra || ""), offset: offset, opacity: offset === 0 || offset === 1 ? 0 : 1, easing: "ease-in-out" }); }
    put([at[0][0] - 40, at[0][1] - 120], 0);
    at.forEach(function (p, n) { // there, and a moment on each
      put([p[0], p[1] - 6], (n + .6) / (many + 1), "rotate(" + (n % 2 ? 14 : -14) + "deg)");
      put([p[0], p[1] - 3], (n + .85) / (many + 1), "rotate(" + (n % 2 ? 6 : -6) + "deg)");
      move(stops[n].firstChild, "pop", 5200 * (n + .6) / (many + 1));
    });
    put([at[many - 1][0] + 70, at[many - 1][1] - 170], 1);
    document.body.appendChild(guest);
    guest.animate(steps, { duration: 5200, fill: "both" }).onfinish = guest.remove.bind(guest);
  }

  // Sliding across squares dots them, or clears them when it starts on a dot. Sliding a flower moves it.
  // slide: { id: the finger, x and y: where it came down, from and at: squares, moved, dots, lifted: a flower is being moved }
  function cellAt(e) {
    var box = garden.getBoundingClientRect();
    var c = Math.floor((e.clientX - box.left) / box.width * SIZE), r = Math.floor((e.clientY - box.top) / box.height * SIZE);
    return c < 0 || r < 0 || c >= SIZE || r >= SIZE ? null : r * SIZE + c;
  }
  function paint(i) {
    if (state.marks[i] === "flower" || shaded(i)) return;
    set(i, slide.dots ? "dot" : "");
  }
  function fits(i) { return i !== null && i !== slide.from && state.marks[i] !== "flower" && !shaded(i); }
  function carry(e) {
    slide.at = cellAt(e);
    show();
    buttons[slide.from].firstChild.style.transform = "translate(" + (e.clientX - slide.x) + "px," + (e.clientY - slide.y) + "px) scale(1.15)";
  }
  // Let go of a flower: it settles where it fits, and otherwise goes home.
  function letGo(cancelled) {
    if (!slide.lifted) return void (slide = null);
    var s = slide, to = !cancelled && fits(s.at) ? s.at : s.from, flower = buttons[s.from].firstChild;
    var before = flower.getBoundingClientRect(), blocked = !cancelled && to === s.from && s.at !== null && s.at !== s.from;
    slide = null;
    if (to !== s.from) { set(s.from, ""); set(to, "flower"); }
    say("");
    show();
    flower = buttons[to].firstChild;
    flower.style.animation = "none"; // it's already grown
    flower.style.transition = "none";
    flower.style.transform = "";
    var after = flower.getBoundingClientRect();
    flower.style.transform = "translate(" + (before.left + before.width / 2 - after.left - after.width / 2) + "px," +
      (before.top + before.height / 2 - after.top - after.height / 2) + "px) scale(1.15)";
    flower.getBoundingClientRect(); // so it starts from the finger
    flower.style.transition = flower.style.transform = "";
    if (blocked && state.marks[s.at] !== "flower") refuse(s.at);
  }
  garden.addEventListener("pointerdown", function (e) {
    var i = cellAt(e);
    if (slide && e.isPrimary) letGo(true); // the last finger went without a word, so don't wait for it
    if (i === null || finished() || slide) return;
    garden.setPointerCapture(e.pointerId);
    slide = { id: e.pointerId, x: e.clientX, y: e.clientY, from: i, at: i, moved: false, dots: !dotted(i), lifted: false };
  });
  garden.addEventListener("pointermove", function (e) {
    if (!slide || e.pointerId !== slide.id) return;
    // A tap often wobbles a little, sometimes over a line, so it takes a third of a square to be a slide.
    if (!slide.moved && Math.max(Math.abs(e.clientX - slide.x), Math.abs(e.clientY - slide.y)) < garden.clientWidth / SIZE / 3) return;
    if (!slide.moved && state.marks[slide.from] === "flower") slide.moved = slide.lifted = true;
    if (slide.lifted) return carry(e);
    var i = cellAt(e);
    if (i === null || i === slide.at) return;
    if (!slide.moved) paint(slide.from);
    slide.moved = true;
    // A quick slide only reports some of the squares, so fill in the ones on the way.
    var down = row(i) - row(slide.at), over = column(i) - column(slide.at), steps = Math.max(Math.abs(down), Math.abs(over));
    for (var n = 1; n <= steps; n++) paint((row(slide.at) + Math.round(down * n / steps)) * SIZE + column(slide.at) + Math.round(over * n / steps));
    slide.at = i;
    say("");
    show();
  });
  garden.addEventListener("pointerup", function (e) {
    var s = slide;
    if (!s || e.pointerId !== s.id) return;
    if (s.lifted) return letGo();
    slide = null;
    if (!s.moved) tap(s.from);
  });
  garden.addEventListener("pointercancel", function (e) {
    if (slide && e.pointerId === slide.id) letGo(true);
  });
  // Keyboards and VoiceOver click without a pointer.
  garden.addEventListener("click", function (e) {
    var cell = e.target.closest("[data-cell]");
    if (e.detail === 0 && cell) tap(Number(cell.getAttribute("data-cell")));
  });

  function point(i, words, group) {
    show();
    if (group) group.squares.forEach(function (s) { buttons[s].classList.add("look"); });
    buttons[i].classList.remove("look");
    buttons[i].classList.add("nudge");
    say(words);
  }
  $("hint").addEventListener("click", function () {
    var flowers = planted();
    state.hints++;
    save();
    var wrong = flowers.filter(function (i) { return puzzle.flowers.indexOf(i) < 0; })[0];
    if (wrong !== undefined) return point(wrong, "This flower belongs somewhere else. Tap it to take it out.");
    var hidden = puzzle.flowers.filter(dotted)[0];
    if (hidden !== undefined) return point(hidden, "This dot is on a square that needs a flower. Tap it.");
    var open = each(ALL).map(function (i) { return !state.marks[i] && !shaded(i); });
    var step = nextStep(puzzle.beds, all, flowers, open);
    if (step.flower !== undefined) return point(step.flower, "There’s only one square left for a flower in this " + step.only.kind + ".", step.only);
    point(step.dot, "A flower here would leave no room for one in the marked " + step.room.kind + ". Give it a dot.", step.room);
  });
  $("next").addEventListener("click", function () {
    another();
    save();
    draw();
    move(garden, "drop");
    scrollTo(0, 0);
  });

  draw();
  document.documentElement.classList.remove("waiting"); // drawn, so nothing will jump
})();
