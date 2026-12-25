// Trivia: seven questions a day. trivia.html?set=christmas asks the Christmas ones.
(function () {
  "use strict";
  var MANY = 7;
  var $ = function (id) { return document.getElementById(id); };
  var festive = /set=christmas/.test(location.search), NAME = festive ? "Christmas Trivia" : "Trivia";
  document.title = document.querySelector("h1").textContent = NAME;
  var SET = festive ? "TRIVIA_CHRISTMAS" : "TRIVIA", MORE = 20813; // the day the newer questions join in
  var ALL = (window[SET].trim() + (window.daily.today < MORE ? "" : window[SET + "_MORE"] || "")).trim().split("\n").map(function (line) { return line.split("|"); });

  // answers: what was picked for each question so far, as a place in its line, so 1 is the right one.
  var game = window.play({ key: festive ? "trivia-christmas" : "trivia", url: "trivia.html" + (festive ? "?set=christmas" : ""),
    game: NAME, thing: "questions", fresh: function () { return { answers: [] }; }, draw: draw });
  var questions, at;

  function shuffle(list, random) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(random() * (i + 1)), swap = list[i];
      list[i] = list[j];
      list[j] = swap;
    }
    return list;
  }
  // On a holiday, the day's own questions. The extra ones are from the usual list.
  function special() {
    var today = !festive && !game.state.round && window.holidayOn && window.holidayOn(new Date()), sets = window.TRIVIA_HOLIDAYS;
    return today && today.today && sets && sets[today.name] ? { name: today.title || today.name, list: sets[today.name].trim().split("\n").map(function (line) { return line.split("|"); }) } : null;
  }
  // Each day takes the next seven, so nothing is asked again until all of them have been.
  function choose() {
    var own = special();
    document.title = document.querySelector("h1").textContent = (own ? own.name + " " : "") + NAME;
    if (own) {
      var mix = game.random(1000);
      return shuffle(own.list, mix).map(function (line) { return { line: line, order: shuffle([1, 2, 3, 4], mix) }; });
    }
    var sets = Math.floor(ALL.length / MANY), turn = game.turn(), order = shuffle(ALL.map(function (q, i) { return i; }), window.daily.from(Math.floor(turn / sets) + 40));
    var random = game.random(1000 + (festive ? 50 : 0));
    return order.slice(turn % sets * MANY, (turn % sets + 1) * MANY).map(function (i) {
      return { line: ALL[i], order: shuffle([1, 2, 3, 4], random) };
    });
  }

  // An owl sits on the edge of the card. It hops for a right answer, and tilts its head at a wrong one.
  var owl = $("board").appendChild(document.createElement("div"));
  owl.className = "owl";
  owl.setAttribute("aria-hidden", "true");
  owl.innerHTML = '<svg viewBox="0 0 48 48" width="48" height="48"><path d="M17 42v5M21 42v5M27 42v5M31 42v5" stroke="#D99A4A" stroke-width="2.6" stroke-linecap="round"/><path d="M10 28c0-12 28-12 28 0 0 10-5 16-14 16s-14-6-14-16z" fill="#8E5A2E"/><path d="M16 30c0-6 16-6 16 0 0 7-3 11-8 11s-8-4-8-11z" fill="#EAD3AE"/><path d="M19 32l2.5 2 2.5-2 2.5 2 2.5-2M20.5 36.500l1.7 1.5 1.8-1.5 1.8 1.5 1.7-1.5" fill="none" stroke="#B98350" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path class="wing" d="M11 25c-5 5-5 11-1 15 4-3 5-9 4-14z" fill="#6B3F25"/><path class="wing other" d="M37 25c5 5 5 11 1 15-4-3-5-9-4-14z" fill="#6B3F25"/>' +
    '<g class="head"><path d="M9 6c4 0 7 1.5 9 3.500h12C32 7.5 35 6 39 6c-1 3-1 5-.5 8 1.5 9-5 15-14.5 15S8 23 9.5 14c.5-3 .5-5-.5-8z" fill="#A9743F"/><circle cx="17.5" cy="17" r="6.8" fill="#FFF9EF"/><circle cx="30.5" cy="17" r="6.8" fill="#FFF9EF"/>' +
    '<g class="eyes" fill="#43291D"><circle cx="18.5" cy="17.3" r="3.3"/><circle cx="29.5" cy="17.3" r="3.3"/><g fill="#FFF9EF"><circle cx="19.6" cy="16.2" r="1"/><circle cx="30.6" cy="16.2" r="1"/></g></g><path class="glad" d="M14.5 18.500c1.5-3 4.5-3 6 0M27.5 18.500c1.5-3 4.5-3 6 0" fill="none" stroke="#43291D" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M21.5 20.500h5L24 25.500z" fill="#DD7F35"/>' + (game.christmas ? '<path d="M12 8C14-2 32-4 38 7l-3 1c-1-1-2-2-4-2l3 3z" fill="#AE2F2A"/><path d="M11 9.500c7-3 19-3 26 0" fill="none" stroke="#FFFDF8" stroke-width="4" stroke-linecap="round"/><circle cx="38" cy="8" r="3" fill="#FFFDF8"/>' : "") + "</g></svg>";

  function draw() {
    questions = choose();
    at = Math.min(game.state.answers.length, MANY);
    show();
  }
  function right() { return game.state.answers.filter(function (a) { return a === 1; }).length; }

  function stars() {
    $("stars").textContent = "";
    questions.forEach(function (q, i) {
      var star = document.createElement("i"), picked = game.state.answers[i];
      star.className = picked === undefined ? i === at ? "now" : "" : picked === 1 ? "hit" : "miss";
      $("stars").appendChild(star);
    });
    $("stars").setAttribute("aria-label", "Question " + Math.min(at + 1, MANY) + " of " + MANY + ", " + right() + " right so far");
  }

  function show(now) {
    var over = at >= MANY, question = questions[at];
    stars();
    if (now && !over) away();
    $("board").hidden = over;
    $("board").setAttribute("data-left", Math.min(MANY - 1 - at, 2)); // the cards still under this one
    owl.className = "owl";
    if (over) {
      var good = right();
      return game.finish(good === MANY ? "All seven right!" : "You got " + good + " of " + MANY + "!", [
        game.state.answers.map(function (a) { return a === 1 ? "⭐" : "▫️"; }).join(""), good + " of " + MANY + " right"], now);
    }
    $("question").textContent = question.line[0];
    $("tell").textContent = "";
    $("on").className = "play wait"; // keeps its room, so nothing jumps
    $("answers").textContent = "";
    question.order.forEach(function (place) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = question.line[place];
      b.addEventListener("click", function () { answer(place, b); });
      $("answers").appendChild(b);
      if (place === 1) question.button = b;
    });
    game.moveAll($("answers").children, "drop", 45);
  }

  // The card that's been answered slides off the pile, and the next is there under it. Only a picture of it goes.
  function away() {
    var card = $("board"), box = card.getBoundingClientRect();
    if (!card.animate || document.documentElement.classList.contains("still")) return;
    var old = card.cloneNode(true);
    [old].concat([].slice.call(old.querySelectorAll("[id]"))).forEach(function (n) { n.removeAttribute("id"); });
    old.setAttribute("aria-hidden", "true");
    old.classList.add("leaving");
    old.style.cssText = "position:fixed;z-index:5;pointer-events:none;box-sizing:border-box;margin:0;left:" + box.left + "px;top:" + box.top + "px;width:" + box.width + "px;height:" + box.height + "px";
    document.body.appendChild(old);
    old.animate([{ transform: "none", opacity: 1 }, { opacity: 1, offset: .65 }, { transform: "translate(-" + (box.left + box.width) + "px,14px) rotate(-9deg)", opacity: 0 }], { duration: 420, easing: "ease-in", fill: "both" }).onfinish = old.remove.bind(old);
  }
  // A star for a right answer flies up to its place in the row.
  function star(button, to) {
    if (!button.animate || document.documentElement.classList.contains("still")) return;
    var from = button.getBoundingClientRect(), there = to.getBoundingClientRect(), bit = document.createElement("i");
    var x = from.left + from.width / 2 - 14, y = from.top + from.height / 2 - 14, dx = there.left + there.width / 2 - 14 - x, dy = there.top + there.height / 2 - 14 - y;
    bit.className = "flying-star";
    bit.setAttribute("aria-hidden", "true");
    bit.style.cssText = "left:" + x + "px;top:" + y + "px";
    document.body.appendChild(bit);
    bit.animate([{ transform: "scale(.3)", opacity: 0 }, { transform: "translate(" + dx * .15 + "px," + (dy * .3 - 16) + "px) scale(1.5) rotate(-40deg)", opacity: 1, offset: .35 }, { transform: "translate(" + dx + "px," + dy + "px) scale(.8) rotate(144deg)", opacity: 1 }],
      { duration: 620, easing: "ease-in-out", fill: "both" }).onfinish = bit.remove.bind(bit);
    to.animate([{ transform: "scale(0)" }, { transform: "scale(0)", offset: .75 }, { transform: "scale(1.5)", offset: .88 }, { transform: "scale(1)" }], { duration: 820, easing: "ease-out" });
  }

  function answer(place, button) {
    if (game.state.answers.length > at) return;
    game.state.answers.push(place);
    game.save();
    var won = place === 1;
    [].forEach.call($("answers").children, function (b) { b.setAttribute("aria-disabled", "true"); });
    question(won, button);
    stars();
    if (won) star(button, $("stars").children[at]); else game.move($("stars").children[at], "pop");
    owl.className = "owl " + (won ? "yes" : "hmm");
    $("on").textContent = at === MANY - 1 ? "See how you did" : "Next question";
    $("on").className = "play";
    $("on").scrollIntoView({ block: "nearest" });
  }
  function question(won, button) {
    var best = questions[at].button;
    best.className = "right";
    if (!won) button.className = "wrong";
    game.move(button, won ? "pop" : "shake");
    if (won && game.sparkle) game.sparkle(button);
    $("tell").textContent = won ? ["That’s it!", "You knew it!", "Right you are!", "Yes!"][at % 4] : "Not quite. It’s " + questions[at].line[1].replace(/^(The|A|An|In|Down|From|Her|By|Some) /, function (w) { return w.toLowerCase(); }) + ".";
  }

  $("on").addEventListener("click", function () {
    at++;
    show(true);
  });

  game.start();
})();
