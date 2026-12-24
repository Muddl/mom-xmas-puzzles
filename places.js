// Pin the Place: six places a day to find on a map, first in the United States and then round the world.
(function () {
  "use strict";
  var MORE = 20813; // the day the newer places join in
  var MANY = 6, NEAR = { us: [75, 220], world: [400, 1100] }; // miles that count as spot on, and as close
  var $ = function (id) { return document.getElementById(id); };
  // miles: how far off each pin was, so far.
  var game = window.play({ key: "places", url: "places.html", game: "Pin the Place", thing: "places",
    fresh: function () { return { miles: [] }; }, draw: draw });
  var board = $("board"), rounds, at, map, view, spot, told, land, thread, pin, truth;

  function shuffle(list, random) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(random() * (i + 1)), swap = list[i];
      list[i] = list[j];
      list[j] = swap;
    }
    return list;
  }
  // The next few of a list, so nowhere is asked again until everywhere has been.
  function take(name, many, more) {
    var all = (window[name].trim() + (game.state.day < MORE ? "" : window[name + "_MORE"] || "")).trim().split("\n"), sets = Math.floor(all.length / many), turn = game.turn();
    return shuffle(all, window.daily.from(Math.floor(turn / sets) + 1200 + more)).slice(turn % sets * many, (turn % sets + 1) * many)
      .map(function (line) {
        var part = line.split("|");
        return { name: part[0], area: part[1], lat: Number(part[2]), lon: Number(part[3]), map: name === "PLACES_WORLD" ? "world" : "us" };
      });
  }

  function draw() {
    rounds = game.christmas ? take("PLACES_CHRISTMAS", 2, 0).concat(take("PLACES", 2, 100), take("PLACES_WORLD", 2, 200)) : take("PLACES", 3, 100).concat(take("PLACES_WORLD", 3, 200));
    game.state.miles = game.state.miles.filter(function (m) { return typeof m === "number"; }).slice(0, MANY);
    at = game.state.miles.length;
    show();
  }

  function mark(miles, i) { var near = NEAR[rounds[i].map]; return miles <= near[0] ? "hit" : miles <= near[1] ? "close" : "miss"; }
  function stars() {
    $("stars").textContent = "";
    rounds.forEach(function (r, i) {
      var star = document.createElement("i"), miles = game.state.miles[i];
      star.className = miles === undefined ? i === at ? "now" : "" : mark(miles, i);
      $("stars").appendChild(star);
    });
    $("stars").setAttribute("aria-label", "Place " + Math.min(at + 1, MANY) + " of " + MANY);
  }

  function show(now) {
    var over = at >= MANY, round = rounds[at];
    stars();
    $("round").hidden = over;
    if (over) {
      var marks = game.state.miles.map(mark), hits = marks.filter(function (m) { return m === "hit"; }).length, best = Math.min.apply(null, game.state.miles);
      return game.finish(hits === MANY ? "Six out of six!" : (hits > 2 ? "You know your way around! " : "What a trip! ") + (hits ? hits + " of " + MANY + " spot on." : "Your nearest was " + tell(best) + " away."), [
        marks.map(function (m) { return m === "hit" ? "📍" : m === "close" ? "🟡" : "▫️"; }).join(""),
        hits + " of " + MANY + " spot on, the best within " + tell(best)], now);
    }
    $("place").textContent = "Where is " + round.name + "?";
    $("place").appendChild(document.createElement("small")).textContent = round.area;
    $("tell").textContent = at ? "" : "Tap the map where you think it is.";
    $("on").textContent = "Pin it here";
    $("on").className = "play wait"; // keeps its room, so nothing jumps
    $("out").className = "quiet wait";
    $("out").hidden = board.offsetWidth > 560; // a big map never moves closer, so there's no way back to offer
    told = false;
    spot = null;
    if (!board.firstChild || map !== window.MAPS[round.map]) unfold(round.map);
    pin.hidden = truth.hidden = true;
    thread.setAttribute("d", "");
    look([0, 0, 1]);
    game.move($("place"), "drop");
  }
  function tell(miles) { return miles < 1 ? "a mile" : miles === 1 ? "1 mile" : miles.toLocaleString("en-US") + " miles"; }

  function marker(look, fill) {
    var thing = document.createElement("span");
    thing.className = "pin " + look;
    thing.hidden = true;
    thing.innerHTML = '<svg viewBox="0 0 30 40" aria-hidden="true"><path d="M15 39C12 30 2 25 2 14a13 13 0 0 1 26 0c0 11-10 16-13 25z" fill="' + fill + '" stroke="#fff" stroke-width="2"/>' +
      (look ? '<path d="M15 6.5l2.3 5 5.4.6-4 3.7 1.1 5.4L15 18.5l-4.8 2.7 1.1-5.4-4-3.7 5.4-.6z" fill="#fff"/>' : '<circle cx="15" cy="14" r="4.5" fill="#fff"/>') + "</svg>";
    return board.appendChild(thing);
  }
  function unfold(name) {
    map = window.MAPS[name];
    board.innerHTML = '<svg viewBox="0 0 ' + map.size.join(" ") + '" aria-hidden="true"><g><path class="land" d="' + map.land + '"/><path class="borders" d="' + map.borders + '"/><path class="thread"/></g></svg>';
    board.classList.toggle("wide", name === "world");
    land = board.querySelector("g");
    thread = board.querySelector(".thread");
    pin = marker("", "#A8452F");
    truth = marker("truth", "#55643F");
  }

  // view: the spot on the map in the top left corner, and how many times bigger than whole it's shown.
  function look(at) {
    view = at;
    land.style.transform = "scale(" + view[2] + ") translate(" + -view[0] + "px," + -view[1] + "px)";
    if (spot) stand(pin, spot);
    if (told) stand(truth, told);
  }
  function stand(thing, where) {
    thing.style.left = (where[0] - view[0]) * view[2] / map.size[0] * 100 + "%";
    thing.style.top = (where[1] - view[1]) * view[2] / map.size[1] * 100 + "%";
  }
  function keep(low, value, high) { return Math.max(low, Math.min(high, value)); }
  // On a phone the first tap brings that part of the map closer, so the pin can be put just so.
  function closer() {
    if (view[2] > 1 || board.offsetWidth > 560) return;
    var by = map === window.MAPS.world ? 3 : 2.2, wide = map.size[0] / by, high = map.size[1] / by;
    look([keep(0, spot[0] - wide / 2, map.size[0] - wide), keep(0, spot[1] - high / 2, map.size[1] - high), by]);
    $("out").className = "quiet";
    $("out").hidden = false;
  }
  function put(where) {
    if (told || at >= MANY) return;
    var first = pin.hidden;
    spot = [keep(0, where[0], map.size[0]), keep(0, where[1], map.size[1])];
    pin.hidden = false;
    pin.style.transition = first ? "none" : "";
    stand(pin, spot);
    game.move(pin.firstChild, first ? "drop" : "pop");
    if (first && view[2] === 1) setTimeout(function () { pin.style.transition = ""; if (!told && spot) closer(); }, 180);
    $("on").className = "play";
    $("tell").textContent = "Tap again to move the pin.";
  }
  board.addEventListener("click", function (e) {
    if (!e.detail && !e.clientX) return;
    var r = board.getBoundingClientRect();
    put([view[0] + (e.clientX - r.left) / r.width * map.size[0] / view[2], view[1] + (e.clientY - r.top) / r.height * map.size[1] / view[2]]);
  });
  board.addEventListener("keydown", function (e) {
    var by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (e.key === "Enter" && spot && !told) pinned();
    if (!by) return;
    e.preventDefault();
    var from = spot || [map.size[0] / 2, map.size[1] / 2];
    put([from[0] + by[0] * 10, from[1] + by[1] * 10]);
  });
  $("out").addEventListener("click", function () {
    look([0, 0, 1]);
    pin.hidden = true; // so the next tap brings the map closer again
    spot = null;
    $("on").className = "play wait";
    $("out").className = "quiet wait";
    $("tell").textContent = "Tap the map where you think it is.";
  });

  function miles(a, b) {
    var rad = Math.PI / 180, up = Math.sin((b[0] - a[0]) * rad / 2), over = Math.sin((b[1] - a[1]) * rad / 2);
    return 7918 * Math.asin(Math.sqrt(up * up + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * over * over));
  }
  function pinned() {
    var round = rounds[at], off = Math.round(miles(map.from(spot[0], spot[1]), [round.lat, round.lon]));
    game.state.miles.push(off);
    game.save();
    told = map.to(round.lat, round.lon);
    var how = mark(off, at);
    $("out").hidden = true;
    truth.style.transition = "none";
    truth.hidden = false;
    look([0, 0, 1]);
    thread.setAttribute("d", "M" + spot.join(" ") + "L" + told.join(" "));
    game.move(truth.firstChild, "drop", 350);
    setTimeout(function () { truth.style.transition = ""; }, 0);
    $("tell").textContent = how === "hit" ? ["Spot on!", "Right there!", "You found it!"][at % 3] + " Only " + tell(off) + " away." :
      how === "close" ? "So close! It’s " + tell(off) + " from your pin." : "It’s over here, " + tell(off) + " from your pin.";
    stars();
    game.move($("stars").children[at], "pop");
    $("on").textContent = at === MANY - 1 ? "See how you did" : "Next place";
    $("on").scrollIntoView({ block: "nearest" });
    // It's the same button, so a double tap would go straight past the answer.
    $("on").setAttribute("aria-disabled", "true");
    setTimeout(function () { $("on").removeAttribute("aria-disabled"); }, 700);
  }
  $("on").addEventListener("click", function () {
    if ($("on").getAttribute("aria-disabled")) return;
    if (!told) { if (spot) pinned(); return; }
    at++;
    show(true);
  });

  game.start();
})();
