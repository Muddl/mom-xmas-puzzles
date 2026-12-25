// Word Wreath: six letters round a wreath, and nine or so words hidden in them. Slide through the letters, or tap them.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  // found and extra: words spelled so far, on the list and not. shown: how many letters hints have given of each word.
  var game = window.play({ key: "wreath", url: "wreath.html", game: "Word Wreath", thing: "wreath",
    fresh: function () { return { found: [], extra: [], shown: [], hints: 0 }; }, draw: draw });
  var board = $("board"), words, letters, path = [], drag = null, thread, middle;

  function lines(name) { return (window[name] || "").trim().split("\n"); }
  var LIST = lines(game.christmas && window.WREATH_CHRISTMAS ? "WREATH_CHRISTMAS" : "WREATH");
  // Any word on a line of the lists is a real one, wherever it turns up.
  var REAL = {};
  ["WREATH", "WREATH_CHRISTMAS", "WREATH_HOLIDAYS", "WREATH_EXTRA"].forEach(function (name) {
    (window[name] || "").split(/[\s|]+/).forEach(function (w) { REAL[w] = true; });
  });

  function make(tag, look, words) {
    var thing = document.createElement(tag);
    if (tag === "button") thing.type = "button";
    if (look) thing.className = look;
    if (words) thing.textContent = words;
    return thing;
  }
  function shuffle(list, random) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(random() * (i + 1)), swap = list[i];
      list[i] = list[j];
      list[j] = swap;
    }
    return list;
  }

  // Leaves all the way round, berries among them, and a bow at the foot.
  function greenery() {
    var art = "", places = [], greens = ["#5F7350", "#7C8F66", "#4C6044"], berry = game.christmas ? "#B23A2E" : "#D9A441";
    for (var i = 0; i < 60; i++) {
      var turn = i * 6, out = 36 + (i % 3 - 1) * 5.5;
      art += '<ellipse cx="50" cy="' + (50 - out) + '" rx="2.1" ry="5.6" fill="' + greens[i * 7 % 3] + '" transform="rotate(' + turn + ' 50 50) rotate(' + (i % 2 ? 58 : 122) + " 50 " + (50 - out) + ')"/>';
    }
    [12, 78, 102, 138, 222, 258, 282, 348].forEach(function (turn, i) {
      art += '<circle cx="50" cy="' + (i % 2 ? 8.5 : 21) + '" r="1.8" fill="' + berry + '" transform="rotate(' + turn + ' 50 50)"/>';
    });
    art += '<g fill="#A8452F"><path d="M50 87C41 78 34 80 35 87s8 9 15 0c9-9 16-7 15 0s-8 9-15 0z"/><path d="M48 88 42 99l5-1 3-7 3 7 5 1-6-11z"/></g><circle cx="50" cy="87.5" r="2.8" fill="#8A3423"/>';
    // A flower opens for each word found.
    [0, 60, 300, 120, 240].forEach(function (turn) {
      [[-8, 42.5], [8, 29.5], [9, 42], [-9, 30]].forEach(function (at) {
        var a = (turn + at[0]) * Math.PI / 180;
        places.push([50 + Math.sin(a) * at[1], 50 - Math.cos(a) * at[1]]);
      });
    });
    // One in each gap first, then round again.
    for (var k = 0; k < 20; k++) {
      var p = places[k % 5 * 4 + Math.floor(k / 5)], petals = "";
      for (var n = 0; n < 5; n++) petals += '<ellipse cy="-2.7" rx="1.9" ry="2.7" transform="rotate(' + n * 72 + ')"/>';
      art += '<g class="bud" transform="translate(' + p[0].toFixed(1) + " " + p[1].toFixed(1) + ')" opacity="0"><g fill="' + ["#FFF9EF", "#F0B7A6", "#F6DD9C"][k % 3] + '" stroke="#43291D" stroke-width=".35">' + petals + '<circle r="1.5" fill="' + (k % 3 === 2 ? "#B4502F" : "#D9A441") + '"/></g></g>';
    }
    return '<svg viewBox="0 0 100 100" aria-hidden="true">' + art + '<polyline class="thread" points=""/></svg>';
  }
  // Where a letter sits, in parts of a hundred. None is at the very top or foot, where the bow is.
  function spot(i) {
    var angle = (i * 60 - 60) * Math.PI / 180;
    return [50 + Math.cos(angle) * 36, 50 + Math.sin(angle) * 36];
  }
  function place() {
    letters.forEach(function (box, i) {
      box.style.left = spot(i)[0] + "%";
      box.style.top = spot(i)[1] + "%";
    });
  }

  function draw() {
    var random = game.random(1200), state = game.state, day = !state.round && window.holiday, line = LIST[game.turn() % LIST.length].split("|");
    if (day && day.today) lines("WREATH_HOLIDAYS").forEach(function (own) { // name|letters|words
      if (own.split("|")[0] === day.name) line = own.split("|").slice(1);
    });
    words = line[1].split(" ");
    state.found = state.found.filter(function (w, i, all) { return words.indexOf(w) >= 0 && all.indexOf(w) === i; });
    state.extra = state.extra.filter(function (w, i, all) { return typeof w === "string" && all.indexOf(w) === i; });
    words.forEach(function (w, n) { state.shown[n] = Math.min(Number(state.shown[n]) || 0, w.length - 1); });
    path = [];
    drag = null;
    board.innerHTML = greenery();
    thread = board.querySelector(".thread");
    var order = line[0].split("");
    do shuffle(order, random); while (order.join("") === line[0]);
    letters = order.map(function (letter) { return board.appendChild(make("button", "letter", letter)); });
    place();
    middle = board.appendChild(make("button", "middle", "Mix"));
    $("words").textContent = "";
    words.forEach(function (w) {
      var row = $("words").appendChild(make("li"));
      for (var i = 0; i < w.length; i++) row.appendChild(make("b"));
    });
    // On a small phone there's no room for the how-to at the top, so it's here until the first move.
    var first = !state.found.length && !state.extra.length && !state.hints;
    tell(first && getComputedStyle(document.querySelector(".how")).display === "none" ? "Slide or tap letters to spell a word." : "");
    show();
    game.moveAll(letters, "drop", 50);
  }

  function show(now) {
    var state = game.state, won = state.found.length === words.length;
    words.forEach(function (w, n) {
      var row = $("words").children[n], found = state.found.indexOf(w) >= 0, seen = found ? w.length : state.shown[n];
      row.className = found ? "found" : "";
      row.setAttribute("aria-label", found ? w : w.length + " letters" + (seen ? ", starting " + w.slice(0, seen) : ""));
      [].forEach.call(row.children, function (b, i) { b.textContent = i < seen ? w[i] : ""; });
    });
    [].forEach.call(board.querySelectorAll(".bud"), function (bud, n) {
      var open = n < state.found.length;
      if (open && now && bud.getAttribute("opacity") === "0") game.move(bud.firstChild, "drop", 200);
      bud.setAttribute("opacity", open ? 1 : 0);
    });
    $("hint").hidden = won;
    if (won) {
      var extra = state.extra.length;
      game.finish("Every word found!", ["🌿 " + words.length + " words" + (extra ? " and " + extra + " extra" : ""),
        state.hints ? state.hints + (state.hints === 1 ? " hint" : " hints") : "No hints"], now);
    }
  }
  // What the line above the wreath says when no word is being spelled.
  function tell(words) {
    $("word").className = "spelling";
    $("word").textContent = words;
  }
  function spell() {
    var word = path.map(function (i) { return letters[i].textContent; }).join("");
    letters.forEach(function (box, i) { box.classList.toggle("on", path.indexOf(i) >= 0); });
    middle.textContent = path.length ? "Done" : "Mix";
    middle.classList.toggle("go", path.length > 0);
    if (path.length) {
      $("word").className = "spelling typed";
      $("word").textContent = word;
    }
    pull();
    return word;
  }
  // The golden thread through the letters so far, and on to the finger.
  function pull(to) {
    thread.setAttribute("points", path.map(function (i) { return spot(i); }).concat(to ? [to] : []).join(" "));
  }
  function add(i) {
    path.push(i);
    spell();
    game.move(letters[i], "pop");
  }

  // The letters of a found word go from the wreath to their places in the list.
  function send(from, row) {
    if (!row.animate || document.documentElement.classList.contains("still")) return 0;
    from.forEach(function (i, n) {
      var a = letters[i].getBoundingClientRect(), b = row.children[n].getBoundingClientRect(), flying = make("b", "flying", letters[i].textContent);
      flying.setAttribute("aria-hidden", "true");
      flying.style.cssText = "position:absolute;z-index:50;pointer-events:none;display:grid;place-items:center;border-radius:5px;background:var(--good);color:#fff;font:700 " + getComputedStyle(row.children[n]).fontSize + "/1 'Alegreya Sans',sans-serif;width:" + b.width + "px;height:" + b.height + "px;left:" + (b.left + pageXOffset) + "px;top:" + (b.top + pageYOffset) + "px";
      document.body.appendChild(flying);
      flying.animate([{ transform: "translate(" + (a.left + a.width / 2 - b.left - b.width / 2) + "px," + (a.top + a.height / 2 - b.top - b.height / 2) + "px) scale(1.3)", opacity: .9 }, { transform: "none", opacity: 1 }],
        { duration: 340, delay: n * 35, easing: "cubic-bezier(.3,.7,.3,1)", fill: "both" }).onfinish = function () { flying.remove(); };
      row.children[n].animate([{ opacity: 0 }, { opacity: 0 }], { duration: 340 + n * 35 });
    });
    return 340;
  }

  function check() {
    var word = spell(), state = game.state, from = path;
    path = [];
    spell();
    var row = $("words").children[words.indexOf(word)];
    if (word.length < 3) return tell(word ? "Three letters or more" : "");
    if (state.found.indexOf(word) >= 0) { game.moveAll(row.children, "pop", 40); return tell("You have " + word + " already"); }
    if (state.extra.indexOf(word) >= 0) return tell("You have " + word + " already, as an extra");
    if (row) {
      state.found.push(word);
      game.save();
      tell(state.found.length === words.length ? "" : ["Lovely", "Yes", "Well spotted", "There it is"][state.found.length % 4] + ": " + word);
      show(true);
      var wait = send(from, row), all = state.found.length === words.length;
      game.sparkle(row, wait + 120);
      [].forEach.call(all ? $("words").querySelectorAll("b") : row.children, function (b, n) { game.move(b, "pop", wait + n * (all ? 25 : 45)); });
      // A finished wreath swings a little, as if it had just been hung on a door.
      if (all && wait) board.animate([0, 5, -4, 2.5, -1.2, 0].map(function (turn) { return { transform: "rotate(" + turn + "deg)", transformOrigin: "50% 0", easing: "ease-in-out" }; }), { duration: 2600, delay: 700 });
      return;
    }
    if (REAL[word]) {
      state.extra.push(word);
      game.save();
      tell(word + " is an extra word. That makes " + state.extra.length + ".");
      if (state.found.length === words.length) show(); // so the note counts it
      return game.move($("word"), "pop");
    }
    tell(word + " isn’t in our list");
    game.move($("word"), "shake");
  }
  function tap(i) {
    if (path[path.length - 1] === i) { path.pop(); return path.length ? spell() : (spell(), tell("")); }
    if (path.indexOf(i) < 0) add(i);
  }
  function press() {
    if (path.length) return check();
    // Mix: the letters glide to new places, which often shows a word nobody had seen.
    var before = letters.slice();
    do shuffle(letters, Math.random); while (letters.some(function (b, i) { return b === before[i]; }));
    place();
  }

  // Slide through the letters. Going back to the one before lets go of the last.
  function where(e) {
    var r = board.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100];
  }
  function near(at) {
    for (var i = 0; i < letters.length; i++) if (Math.hypot(spot(i)[0] - at[0], spot(i)[1] - at[1]) < 12.5) return i;
    return -1;
  }
  board.addEventListener("pointerdown", function (e) {
    if (drag || e.button) return;
    var i = near(where(e));
    if (i < 0) return;
    drag = { id: e.pointerId, from: i, slid: false };
    board.setPointerCapture(e.pointerId);
  });
  board.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var at = where(e), i = near(at);
    if (i >= 0 && !drag.slid && i !== drag.from) {
      drag.slid = true;
      path = [];
      add(drag.from);
    }
    if (!drag.slid) return;
    if (i >= 0 && path.length > 1 && path[path.length - 2] === i) { path.pop(); spell(); }
    else if (i >= 0 && path.indexOf(i) < 0) add(i);
    pull(at);
  });
  function lift(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var was = drag;
    drag = null;
    if (e.type === "pointercancel") { if (was.slid) { path = []; spell(); tell(""); } }
    else if (was.slid) check();
    else tap(was.from);
  }
  board.addEventListener("pointerup", lift);
  board.addEventListener("pointercancel", lift);
  board.addEventListener("click", function (e) {
    var box = e.target.closest("button"), i = letters.indexOf(box);
    if (box === middle) press();
    else if (i >= 0 && !e.detail) tap(i); // from a keyboard or a screen reader; a finger's tap was dealt with above
  });
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Backspace" && path.length) { path.pop(); spell(); if (!path.length) tell(""); }
    else if (e.key === "Enter" && path.length) { e.preventDefault(); check(); }
    else if (/^[a-z]$/i.test(e.key)) {
      for (var i = 0; i < letters.length; i++) if (letters[i].textContent === e.key.toUpperCase() && path.indexOf(i) < 0) return add(i);
    }
  });

  // A hint gives the next letter of the first word still missing. The last letter of a word finds it.
  $("hint").addEventListener("click", function () {
    var state = game.state, n = 0;
    while (state.found.indexOf(words[n]) >= 0) n++;
    state.hints++;
    state.shown[n]++;
    if (state.shown[n] >= words[n].length) state.found.push(words[n]);
    game.save();
    path = [];
    spell();
    tell("");
    show(true);
    var row = $("words").children[n];
    if (state.found.indexOf(words[n]) >= 0) game.moveAll(row.children, "pop", 50);
    else game.move(row.children[state.shown[n] - 1], "drop");
  });

  game.start();
})();
