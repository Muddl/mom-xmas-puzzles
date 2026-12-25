// Hide and Seek: small things hidden in one of the jigsaw's pictures. On some holidays it's a hunt for ten of the same thing instead.
// The drawings are in seek-things.js. Where each can hide is in seek-places.js, which tests/find-hiding-places.mjs works out.
(function () {
  "use strict";
  var MANY = 8, HUNTED = 10; // how many things to find
  var HIGH = 600, SIZE = 58; // a picture is 800 by 600, and the board shows a square part of it. SIZE is how big a thing is
  var EVERYDAY = { garden: "A flower garden", teatime: "A table set for tea", sea: "A whale under the sea", balloons: "Hot air balloons", fox: "A fox asleep in the woods",
    lighthouse: "A lighthouse by the sea", desert: "A camper under the desert stars", cottage: "A cottage and its garden", owls: "Four owls in the moonlight", farm: "A farm with a red barn",
    beach: "A sandcastle at the beach", knitting: "A kitten in the knitting basket", train: "A steam train on a bridge", pond: "Frogs on a pond", bakery: "A kitchen full of pies", flowershop: "A flower shop",
    cabin: "A log cabin in the snow", rain: "Umbrellas outside a bookshop", carousel: "A carousel at the fair", orchard: "Apple picking in the fall" };
  var CHRISTMAS = { gingerbread: "A gingerbread house", penguins: "Penguins on the ice", reindeer: "Reindeer in the snow", village: "A snowy village", fireside: "A cat by the fire", cardinals: "Two cardinals in the snow" };

  var $ = function (id) { return document.getElementById(id); }, board = $("board"), list = $("list");
  var hunt = window.huntOn && window.huntOn(new Date()); // ["Egg Hunt", "egg", "eggs", "🥚"], from holidays.js
  if (hunt) {
    document.title = $("title").textContent = hunt[0];
    $("list").parentNode.classList.add("hunting");
    $("how").textContent = "Ten " + hunt[2] + " are hiding in the picture. Tap each one you find.";
  }
  var game = window.play({
    key: "seek", url: "seek.html", game: hunt ? hunt[0] : "Hide and Seek", thing: hunt ? "hunt" : "picture",
    fresh: function () { return { found: [], hints: 0 }; }, draw: draw
  });
  var hidden = [], buttons = [], ring = null; // hidden: [{ name, art, x, y, turn, size }], in the picture's own numbers

  function shuffle(things, random) {
    for (var i = things.length - 1; i > 0; i--) {
      var j = Math.floor(random() * (i + 1)), swap = things[i];
      things[i] = things[j];
      things[j] = swap;
    }
    return things;
  }
  function spots(words) { return words.split(" ").map(function (s) { return s.split(",").map(Number); }); }
  function apart(a, b) { return Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1])); }

  // Hides things in one square part of the picture, and gives back as many as fit.
  function hide(places, left, random) {
    var used = [], inside = function (s) { return s[0] >= left + 34 && s[0] <= left + HIGH - 34; };
    var room = function (far) { return function (s) { return inside(s) && used.every(function (u) { return apart(u, s) > far; }); }; };
    var put = function (name, art, s, size) {
      used.push(s);
      return { name: name, art: art, x: s[0] - left, y: s[1], turn: Math.round(random() * 56 - 28), size: size };
    };
    if (hunt) return shuffle(spots(places[hunt[1]]), random).filter(function (s) { return used.length < HUNTED && room(72)(s) && used.push(s); })
      .map(function (s) { return put(hunt[1], window.holidayArt(hunt[1]), s, 44 + Math.round(random() * 8)); });
    var out = [], art = function (name) { return window.SEEK_THINGS[name] || window.SEEK_FESTIVE[name]; };
    shuffle(Object.keys(places).filter(function (name) { return art(name); }), random).forEach(function (name) {
      var spot = out.length < MANY && shuffle(spots(places[name]), random).filter(room(96))[0];
      if (spot) out.push(put(name, art(name), spot, SIZE));
    });
    return out;
  }
  function make() {
    var random = game.random(1900), pictures = game.christmas ? CHRISTMAS : EVERYDAY;
    var names = Object.keys(pictures).filter(function (p) { return !hunt || window.SEEK_PLACES[p][hunt[1]]; }), name = names[game.turn() % names.length];
    var best = { hidden: [] }, parts = shuffle([0, 100, 200], random);
    for (var tries = 0; tries < 30 && best.hidden.length < (hunt ? HUNTED : MANY); tries++) {
      var found = hide(window.SEEK_PLACES[name], parts[tries % 3], random);
      if (found.length > best.hidden.length) best = { hidden: found, left: parts[tries % 3] };
    }
    return { picture: name, about: pictures[name], left: best.left, hidden: best.hidden };
  }

  function svg(art) { return '<svg viewBox="0 0 48 48" aria-hidden="true">' + art + "</svg>"; }
  function draw() {
    var puzzle = make();
    hidden = puzzle.hidden;
    ring = null;
    game.state.found = game.state.found.filter(function (n, i, all) { return hidden[n] && all.indexOf(n) === i; });
    board.textContent = list.textContent = "";
    var picture = board.appendChild(document.createElement("img"));
    picture.alt = puzzle.about;
    picture.src = "jigsaw/" + puzzle.picture + ".svg";
    picture.style.left = -puzzle.left / HIGH * 100 + "%";
    picture.draggable = false;
    // The buttons go in from left to right, so the order gives nothing away.
    buttons = hidden.map(function (thing, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.style.left = thing.x / HIGH * 100 + "%";
      b.style.top = thing.y / HIGH * 100 + "%";
      b.style.width = b.style.height = thing.size / HIGH * 100 + "%";
      b.innerHTML = svg('<g transform="rotate(' + thing.turn + ' 24 24)">' + thing.art + "</g>");
      b.addEventListener("click", function () { find(i); });
      return b;
    });
    buttons.slice().sort(function (a, b) { return parseFloat(a.style.left) - parseFloat(b.style.left); }).forEach(function (b) { board.appendChild(b); });
    hidden.forEach(function (thing) {
      var li = list.appendChild(document.createElement("li"));
      li.innerHTML = svg(thing.art);
      if (!hunt) li.appendChild(document.createElement("span")).textContent = thing.name.replace(/er(?=melon|bread)/, "er\u00ad"); // where a long name may break
    });
    list.className = hunt ? "wanted hunt" : "wanted";
    show();
    if (finished()) end(false);
  }

  function has(i) { return game.state.found.indexOf(i) >= 0; }
  function finished() { return game.state.found.length === hidden.length; }
  function show() {
    buttons.forEach(function (b, i) {
      b.classList.toggle("found", has(i));
      b.setAttribute("aria-label", has(i) ? called(i) + ", found" : "Something hidden");
    });
    [].forEach.call(list.children, function (li, i) {
      var got = hunt ? i < game.state.found.length : has(i); // a hunt fills up from the left
      li.classList.toggle("got", got);
      if (hunt) li.setAttribute("aria-label", got ? "Found" : "Still hiding");
      else li.setAttribute("aria-label", hidden[i].name + (got ? ", found" : ""));
    });
    $("hint").hidden = finished();
  }
  function called(i) { return hunt ? window.holidayArtName(hidden[i].name) : hidden[i].name; }
  function circled() { return "Look for " + (hunt ? "one" : "the " + hidden[ring.i].name.toLowerCase()) + " inside the circle."; }
  function find(i) {
    if (has(i)) return;
    game.state.found.push(i);
    game.save();
    if (ring && ring.i === i) { ring.mark.remove(); ring = null; }
    show();
    game.move(buttons[i].firstChild, "pop");
    if (game.sparkle) game.sparkle(buttons[i]);
    game.move(list.children[hunt ? game.state.found.length - 1 : i], "pop");
    var left = hidden.length - game.state.found.length;
    game.say(left ? "You found " + (hunt ? "one" : "the " + hidden[i].name.toLowerCase()) + "! " + left + " to go." + (ring ? " " + circled() : "") : "");
    if (!finished()) return;
    if (game.ripple) game.ripple(buttons.map(function (b) { return b.firstChild; }), buttons[i]); // all of them wave, from the last one found
    end(true);
  }
  function end(now) {
    var s = game.state;
    game.finish("You found them all!", [(hunt ? hunt[3] : game.christmas ? "🎄" : "🔍") + " Found all " + hidden.length + ", " +
      (s.hints ? s.hints + (s.hints === 1 ? " hint" : " hints") : "no hints")], now);
  }

  // A tap on nothing leaves a small ripple, so it's clear it was felt.
  board.addEventListener("click", function (e) {
    if (e.target.closest("button") || finished() || document.documentElement.classList.contains("still")) return;
    var box = board.getBoundingClientRect(), mark = board.appendChild(document.createElement("i"));
    mark.className = "ripple";
    mark.style.left = (e.clientX - box.left) / box.width * 100 + "%";
    mark.style.top = (e.clientY - box.top) / box.height * 100 + "%";
    setTimeout(function () { mark.remove(); }, 500);
  });

  // A hint draws a wide circle with one of them somewhere inside. Another hint moves in closer.
  $("hint").addEventListener("click", function () {
    if (finished()) return;
    if (!ring) {
      var i = 0;
      while (has(i)) i++;
      ring = { i: i, mark: board.appendChild(document.createElement("i")), wide: 34 };
      ring.mark.className = "around";
    } else ring.wide = Math.max(14, ring.wide - 10);
    var thing = hidden[ring.i], off = (ring.wide - 12) / 4, side = ring.i % 2 ? 1 : -1; // a little off the middle
    ring.mark.style.width = ring.mark.style.height = ring.wide + "%";
    ring.mark.style.left = thing.x / HIGH * 100 + off * side + "%";
    ring.mark.style.top = thing.y / HIGH * 100 - off * side + "%";
    game.state.hints++;
    game.save();
    game.say(circled());
    game.move(ring.mark, "pop");
  });
  game.start();
})();
