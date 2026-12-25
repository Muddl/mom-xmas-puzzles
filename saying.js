// Secret Saying: an old saying where every letter has been swapped for a number. A few letters are given to start with.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  // guesses: the letter put on each number, "" for none.
  var game = window.play({ key: "saying", url: "saying.html", game: "Secret Saying", thing: "saying",
    fresh: function () { return { guesses: [], hints: 0 }; }, draw: draw });
  var board = $("board"), answer, order, given, chosen, typed = [];

  function lines(name) { return (window[name] || "").trim().split("\n"); }
  var LIST = lines(game.christmas && window.SAYINGS_CHRISTMAS ? "SAYINGS_CHRISTMAS" : "SAYINGS");

  function shuffle(list, random) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(random() * (i + 1)), swap = list[i];
      list[i] = list[j];
      list[j] = swap;
    }
    return list;
  }

  // On a holiday, the day's own.
  function special() {
    var today = !game.state.round && window.holidayOn && window.holidayOn(new Date());
    return today && today.today && window.SAYINGS_HOLIDAYS ? window.SAYINGS_HOLIDAYS[today.name] : "";
  }
  function draw() {
    var random = game.random(1300), line = (special() || LIST[game.turn() % LIST.length]).split("|"), saying = line[0].toUpperCase();
    var code = shuffle("ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""), random), seen = {};
    answer = {}; // number to letter, for the letters in this saying
    order = [];  // its numbers, as they come up
    saying.replace(/[A-Z]/g, function (letter) {
      var n = code.indexOf(letter) + 1;
      seen[n] = (seen[n] || 0) + 1;
      if (answer[n]) return;
      answer[n] = letter;
      order.push(n);
    });
    // Three in ten of the letters are given, and one of them is a letter that comes up a lot.
    var often = order.slice().sort(function (a, b) { return seen[b] - seen[a] || a - b; }).slice(0, 4);
    given = [often[Math.floor(random() * often.length)]];
    shuffle(order.slice(), random).forEach(function (n) {
      if (given.length < Math.round(order.length * .3) && given.indexOf(n) < 0) given.push(n);
    });
    var saved = game.state.guesses;
    game.state.guesses = [];
    for (var n = 0; n <= 26; n++) game.state.guesses[n] = given.indexOf(n) >= 0 ? answer[n] : answer[n] && /^[A-Z]$/.test(saved[n]) ? saved[n] : "";

    board.textContent = "";
    saying.split(" ").forEach(function (word) {
      var row = board.appendChild(document.createElement("span"));
      row.className = "word";
      word.split("").forEach(function (sign) {
        var n = code.indexOf(sign) + 1, box = row.appendChild(document.createElement(n ? "button" : "i"));
        if (!n) { box.textContent = sign; return; }
        box.type = "button";
        box.setAttribute("data-n", n);
        box.appendChild(document.createElement("b"));
        box.appendChild(document.createTextNode(" "));
        box.appendChild(document.createElement("small")).textContent = n;
      });
    });
    board.classList.toggle("long", saying.length > 48);
    $("meaning").textContent = line[1];
    choose(empties()[0] || order[0]);
    typed = [];
    // On a small phone there's no room for the how-to at the top, so it's here until the first move.
    if (empties().length === order.length - given.length && getComputedStyle(document.querySelector(".how")).display === "none") game.say("Each number stands for one letter.");
    show();
    game.moveAll(board.children, "drop", 45);
  }

  function boxes(n) { return board.querySelectorAll('[data-n="' + n + '"]'); }
  function empties() { return order.filter(function (n) { return !game.state.guesses[n]; }); }
  function wrong() { return order.filter(function (n) { return game.state.guesses[n] !== answer[n]; }); }
  function choose(n, box) {
    chosen = n;
    if (!box || box.getAttribute("data-n") !== String(n)) box = boxes(n)[0];
    [].forEach.call(board.querySelectorAll("button"), function (b) {
      b.classList.toggle("same", b.getAttribute("data-n") === String(n));
      b.classList.toggle("on", b === box);
    });
  }

  function show(now) {
    var guesses = game.state.guesses, won = !wrong().length;
    [].forEach.call(board.querySelectorAll("button"), function (b) {
      var n = Number(b.getAttribute("data-n"));
      b.firstChild.textContent = guesses[n];
      b.classList.toggle("given", given.indexOf(n) >= 0);
      b.setAttribute("aria-label", won ? guesses[n] : guesses[n] ? guesses[n] + " " + n : "Number " + n + ", empty"); // the words on it, as voice control hears them
    });
    [].forEach.call($("keys").children, function (key) { key.classList.toggle("used", !!key.textContent && guesses.indexOf(key.textContent) >= 0); });
    board.classList.toggle("solved", won);
    board.classList.toggle("opening", won && !!now); // the seal breaks just the once
    $("keys").hidden = $("hint").hidden = won;
    $("meaning").hidden = !won;
    if (won) {
      choose(0);
      var hints = game.state.hints;
      game.finish("You cracked it!", ["🗝️ Solved with " + (hints ? hints + (hints === 1 ? " hint" : " hints") : "no hints")], now);
    }
  }

  function put(letter) {
    var guesses = game.state.guesses;
    if (!wrong().length) return;
    if (given.indexOf(chosen) >= 0) return refuse("That letter was given. It’s right.");
    if (given.some(function (n) { return answer[n] === letter; })) return refuse(letter + " is already " + guesses.indexOf(letter) + ".");
    guesses.forEach(function (g, n) { if (g === letter) guesses[n] = ""; }); // a letter is only ever one number
    guesses[chosen] = letter;
    typed.push(chosen);
    fill(chosen);
  }
  function fill(n) {
    game.save();
    game.say("");
    show(true);
    if (!wrong().length) return game.ripple && game.ripple(board.querySelectorAll("button"), boxes(n)[0]);
    game.moveAll(boxes(n), "pop", 40);
    // On to the next empty number after this one, or say that it isn't right yet.
    var left = empties(), next = left.filter(function (m) { return order.indexOf(m) > order.indexOf(n); })[0] || left[0];
    if (next) return choose(next);
    game.say(wrong().length === 2 ? "So close! Two letters aren’t right yet." : wrong().length + " letters aren’t right yet.");
  }
  function refuse(words) {
    game.say(words);
    game.moveAll(boxes(chosen), "shake", 1);
  }
  function rub() {
    if (!wrong().length) return;
    // Typing moves on to the next number, so erasing goes back to the last one typed.
    while (typed.length && !game.state.guesses[chosen]) choose(typed.pop());
    if (given.indexOf(chosen) >= 0) return;
    game.state.guesses[chosen] = "";
    game.save();
    game.say("");
    show();
  }
  game.keys(put, rub);

  board.addEventListener("click", function (e) {
    var box = e.target.closest("button");
    if (!box || !wrong().length) return;
    choose(Number(box.getAttribute("data-n")), box);
    game.say("");
  });
  $("hint").addEventListener("click", function () {
    var off = wrong(), n = off.indexOf(chosen) >= 0 ? chosen : off[0], guesses = game.state.guesses;
    game.state.hints++;
    guesses.forEach(function (g, m) { if (g === answer[n]) guesses[m] = ""; });
    guesses[n] = answer[n];
    typed = typed.filter(function (m) { return m !== n; }); // it's right, so erasing passes it by
    fill(n);
  });

  game.start();
})();
