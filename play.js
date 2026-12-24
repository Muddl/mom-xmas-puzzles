// Shared by our newer games: saving, today's puzzle and extra ones, the letter keys, and small movements.
// play({ key, url, game, thing, fresh, draw }) gives back what a game needs. thing: "puzzle" makes "New puzzle" and "Today’s puzzle".
// state.round 0 is the day's own puzzle, the same for everyone, and round counts the extra ones.
window.play = function (what) {
  "use strict";
  var daily = window.daily, christmas = window.dressPage(); // from look.js
  var $ = function (id) { return document.getElementById(id); };
  function fresh(round) {
    var state = what.fresh();
    state.day = daily.today;
    state.round = round;
    return state;
  }
  var saved = null, game = { christmas: christmas, state: null };
  try { saved = JSON.parse(localStorage.getItem(what.key)); } catch (e) {}
  // Anything damaged, or from a shape we no longer use, starts again.
  function fits(state) {
    var shape = what.fresh();
    return Object.keys(shape).every(function (k) {
      return typeof state[k] === typeof shape[k] && Array.isArray(state[k]) === Array.isArray(shape[k]) && (state[k] !== null || shape[k] === null);
    });
  }
  game.state = saved && saved.day === daily.today && typeof saved.round === "number" && fits(saved) ? saved : fresh(daily.done(what.url) ? 1 : 0);

  game.save = function () { try { localStorage.setItem(what.key, JSON.stringify(game.state)); } catch (e) {} };
  // Random numbers for this puzzle. from: a number of its own for each game, so they don't run alike.
  game.random = function (from) { return daily.from(game.state.day * 1000 + from + game.state.round); };
  // Which one of a list to use: a day takes the next one, and extra ones come from farther along.
  game.turn = function () { return game.state.day + game.state.round * 11; };
  game.say = function (words) { $("say").textContent = words; };

  // From an extra one, the button goes back to today's until that's finished.
  function toTodays() { return game.state.round > 0 && !daily.done(what.url); }
  $("next").addEventListener("click", function () {
    var before = game.state;
    if (toTodays()) game.state = before.kept || fresh(0);
    else {
      game.state = fresh(Math.max(before.round, before.last || 0) + 1);
      if (!before.round) game.state.kept = before;
    }
    game.state.last = Math.max(before.round, game.state.round); // so an extra one never comes up twice
    game.save();
    game.start();
    scrollTo(0, 0);
  });
  game.start = function () {
    game.say("");
    $("day").textContent = game.state.round ? "An extra one" : "Today’s " + what.thing + ", the same for everyone";
    what.draw();
    game.label();
    document.documentElement.classList.remove("waiting"); // drawn, so nothing will jump
  };
  game.label = function () { $("next").textContent = (toTodays() ? "Today’s " : "New ") + what.thing; };

  // Shows the finished note. now: true the moment it's finished, for the confetti.
  game.finish = function (title, result, now) {
    if (!game.state.round) daily.finish(what.url);
    game.label();
    daily.note($("say"), { game: what.game, url: what.url, title: title, today: !game.state.round, result: result });
    if (now) daily.celebrate();
  };

  // Small movements, off with the animations switch: "pop" when something fits, "shake" when it doesn't, "drop" to arrive.
  game.move = function (thing, how, delay) {
    if (!thing || !thing.animate || document.documentElement.classList.contains("still")) return;
    var steps = {
      pop: [{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }],
      shake: [0, -5, 5, -3, 0].map(function (x) { return { transform: "translateX(" + x + "px)" }; }),
      drop: [{ transform: "translateY(-10px)", opacity: 0 }, { transform: "none", opacity: 1 }],
      flip: [{ transform: "scaleY(1)" }, { transform: "scaleY(.1)" }, { transform: "scaleY(1)" }]
    }[how];
    thing.animate(steps, { duration: how === "shake" ? 320 : 260, delay: delay || 0, easing: "ease-out", fill: "backwards" });
  };
  game.moveAll = function (things, how, apart) {
    [].forEach.call(things, function (t, i) { game.move(t, how, i * (apart || 30)); });
  };

  // Our own letter keys, which leave more room than the phone's. put(letter) and rub() are the game's.
  game.keys = function (put, rub) {
    ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"].forEach(function (row) {
      row.split("").forEach(function (letter) {
        var key = document.createElement("button");
        key.type = "button";
        key.textContent = letter;
        if (letter === "A" || letter === "Z") key.className = letter.toLowerCase();
        key.addEventListener("click", function () { put(letter); });
        $("keys").appendChild(key);
      });
    });
    var eraser = document.createElement("button");
    eraser.type = "button";
    eraser.className = "rub";
    eraser.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M8.5 5.5H21v13H8.5L2.5 12zM12 9l6 6M18 9l-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    eraser.setAttribute("aria-label", "Erase");
    eraser.addEventListener("click", rub);
    $("keys").appendChild(eraser);
    document.addEventListener("keydown", function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey || $("keys").hidden) return;
      if (/^[a-z]$/i.test(e.key)) put(e.key.toUpperCase());
      else if (e.key === "Backspace") rub();
      else return;
      e.preventDefault();
    });
  };
  return game;
};
