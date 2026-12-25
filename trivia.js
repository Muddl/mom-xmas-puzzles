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
    $("board").hidden = over;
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

  function answer(place, button) {
    if (game.state.answers.length > at) return;
    game.state.answers.push(place);
    game.save();
    var won = place === 1;
    [].forEach.call($("answers").children, function (b) { b.setAttribute("aria-disabled", "true"); });
    question(won, button);
    stars();
    game.move($("stars").children[at], "pop");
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
