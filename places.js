// Pin the Place: six places a day to find on a map, first in the United States and then round the world.
(function () {
  "use strict";
  var MORE = 20813; // the day the newer places join in
  var MANY = 6, MOST = 6, NEAR = { us: [75, 220], world: [400, 1100] }; // miles that count as spot on, and as close. MOST: how many times closer the map goes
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
    $("on").textContent = "Pin it here";
    $("on").className = "play wait"; // keeps its room, so nothing jumps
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
    var by = keep(1, at[2], MOST), above = 44 / (board.offsetHeight || 300) * map.size[1] / by * Math.min(1, by - 1); // a little sea above, so a pin in the far north shows whole
    view = [keep(0, at[0], map.size[0] * (1 - 1 / by)), keep(-above, at[1], map.size[1] * (1 - 1 / by)), by];
    // In this order, the map and its pins keep together all the way there.
    land.style.transform = "translate(" + -view[0] * by + "px," + -view[1] * by + "px) scale(" + by + ")";
    if (spot) stand(pin, spot);
    if (told) stand(truth, told);
    hold();
    offer();
  }
  function stand(thing, where) {
    thing.style.left = (where[0] - view[0]) * view[2] / map.size[0] * 100 + "%";
    thing.style.top = (where[1] - view[1]) * view[2] / map.size[1] * 100 + "%";
  }
  function keep(low, value, high) { return Math.max(low, Math.min(high, value)); }
  // A finger on the map moves the map and never the page, unless the whole map is showing and the page has farther to go.
  function hold() { board.classList.toggle("held", view[2] > 1 || document.documentElement.scrollHeight <= innerHeight + 1); }
  // One button, for closer or back out. It keeps its room, so nothing jumps.
  function offer() {
    $("out").textContent = view[2] > 1 ? "Whole map" : "Closer";
    $("out").className = view[2] > 1 || spot ? "quiet" : "quiet wait";
    if (!told) $("tell").textContent = !spot ? at || view[2] > 1 ? "" : "Tap the map where you think it is." : "Tap again to move the pin" + (view[2] > 1 ? ", or slide the map." : ".");
  }
  // Where a point on the page is: across and down the board, from 0 to 1, and then the spot on the map there.
  function across(e) {
    var r = board.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  }
  function under(p) { return [view[0] + p[0] * map.size[0] / view[2], view[1] + p[1] * map.size[1] / view[2]]; }
  // Shows the map by times bigger than whole, with this spot of it at p on the board.
  function bring(where, p, by) {
    by = keep(1, by, MOST);
    look([where[0] - p[0] * map.size[0] / by, where[1] - p[1] * map.size[1] / by, by]);
  }
  function closer() { bring(told || spot, [.5, .5], map === window.MAPS.world ? 3 : 2.2); }
  function put(where) {
    if (told || at >= MANY) return;
    var first = pin.hidden, soon = view[2] === 1 && board.offsetWidth <= 560;
    spot = [keep(0, where[0], map.size[0]), keep(0, where[1], map.size[1])];
    pin.hidden = false;
    pin.style.transition = first ? "none" : "";
    stand(pin, spot);
    game.move(pin.firstChild, first ? "drop" : "pop");
    // On a phone a tap on the whole map brings that part closer, so the pin can be put just so.
    setTimeout(function () { pin.style.transition = ""; if (soon && !told && spot && view[2] === 1 && !hands.length) closer(); }, 180);
    $("on").className = "play";
    if (!soon) offer();
  }
  // Sliding, pinching and the wheel. hands: the fingers on the map. slid: they've moved it, so letting go isn't a tap.
  var hands = [], slid = false, from, speed, when, rolling;
  function middle() {
    var a = hands[0].at, b = (hands[1] || hands[0]).at, r = board.getBoundingClientRect();
    return { at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], apart: Math.max(20, Math.hypot((a[0] - b[0]) * r.width, (a[1] - b[1]) * r.height)) };
  }
  board.addEventListener("pointerdown", function (e) {
    if (e.button || hands.length > 1) return;
    if (!hands.length) { slid = false; from = [e.clientX, e.clientY]; }
    hands.push({ id: e.pointerId, at: across(e) });
    speed = [0, 0];
    when = e.timeStamp;
    try { board.setPointerCapture(e.pointerId); } catch (x) {}
  });
  board.addEventListener("pointermove", function (e) {
    var hand = hands.filter(function (h) { return h.id === e.pointerId; })[0];
    if (!hand) return;
    var before = middle(), where = under(before.at), was = hand.at;
    hand.at = across(e);
    if (hands.length < 2 && !slid && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 10) return; // a tap that wobbled
    slid = true;
    board.classList.add("moving");
    var after = middle(), time = Math.max(1, e.timeStamp - when);
    speed = hands.length > 1 ? [0, 0] : [0, 1].map(function (i) { return speed[i] * .6 + (hand.at[i] - was[i]) / time * .4; });
    when = e.timeStamp;
    bring(where, after.at, view[2] * after.apart / before.apart);
  });
  function lift(e) {
    var many = hands.length;
    hands = hands.filter(function (h) { return h.id !== e.pointerId; });
    if (hands.length || !many) return;
    board.classList.remove("moving");
    if (!slid) return;
    if (view[2] < 1.08) look([0, 0, 1]);
    // Let go while it's moving, and it glides on a little.
    else if (e.type === "pointerup" && e.timeStamp - when < 60 && !document.documentElement.classList.contains("still")) bring(under([0, 0]), [speed[0] * 160, speed[1] * 160], view[2]);
  }
  board.addEventListener("pointerup", lift);
  board.addEventListener("pointercancel", lift);
  function roll(e, by) {
    e.preventDefault();
    board.classList.add("rolling");
    clearTimeout(rolling);
    rolling = setTimeout(function () { board.classList.remove("rolling"); }, 250);
    by *= view[2];
    if (by < 1.02) look([0, 0, 1]); else bring(under(across(e)), across(e), by);
  }
  // The wheel, or two fingers on a trackpad. A pinch there comes as a wheel with Ctrl.
  board.addEventListener("wheel", function (e) {
    if (!e.ctrlKey && !board.classList.contains("held")) return;
    roll(e, Math.exp(-keep(-100, e.deltaY * (e.deltaMode ? 30 : 1), 100) * (e.ctrlKey ? .01 : .003)));
  }, { passive: false });
  // Safari on a Mac has its own name for a trackpad pinch. An iPhone sends it as well as its fingers, which are enough.
  var pinch = 1;
  board.addEventListener("gesturestart", function (e) { e.preventDefault(); pinch = 1; });
  board.addEventListener("gesturechange", function (e) {
    if (hands.length) return e.preventDefault();
    roll(e, e.scale / pinch);
    pinch = e.scale;
  });
  window.addEventListener("resize", function () { if (view) hold(); });

  board.addEventListener("click", function (e) {
    if (slid || !e.detail && !e.clientX) return;
    put(under(across(e)));
  });
  board.addEventListener("keydown", function (e) {
    var by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], size = { "+": 1.5, "=": 1.5, "-": 1 / 1.5 }[e.key];
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Enter" && spot && !told) pinned();
    if (size) bring(told || spot || under([.5, .5]), [.5, .5], view[2] * size);
    if (!by) return;
    e.preventDefault();
    var start = spot || under([.5, .5]), step = 10 / Math.sqrt(view[2]);
    put([start[0] + by[0] * step, start[1] + by[1] * step]);
    // The map follows a pin that's leaving it.
    if (!told && view[2] > 1) look([0, 1].map(function (i) { var wide = map.size[i] / view[2]; return keep(spot[i] - wide * .8, view[i], spot[i] - wide * .2); }).concat(view[2]));
  });
  $("out").addEventListener("click", function () { if (view[2] > 1) look([0, 0, 1]); else if (spot) closer(); });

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
    truth.style.transition = "none";
    truth.hidden = false;
    look([0, 0, 1]);
    thread.setAttribute("d", "M" + spot.join(" ") + "L" + told.join(" "));
    game.move(truth.firstChild, "drop", 350);
    if (how === "hit" && game.sparkle) game.sparkle(truth, 650); // once the map has settled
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
