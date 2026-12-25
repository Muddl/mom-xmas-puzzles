// Picture Pairs: twenty cards face down, two of each picture. Turn over two at a time until they're all found.
// The pictures are the ones hidden in Hide and Seek (seek-things.js), with a holiday's own (holidays.js) or Christmas ones first.
(function () {
  "use strict";
  var PAIRS = 10, LOOK = 1300, PEEK = 2600; // how long two that don't match stay up, and how long a peek lasts
  var $ = function (id) { return document.getElementById(id); }, board = $("board");
  var game = window.play({
    key: "pairs", url: "pairs.html", game: "Picture Pairs", thing: "set",
    fresh: function () { return { up: [], found: [], turns: 0, peeks: 0 }; }, draw: draw
  });
  var deck = [], cards = [], timer = 0, peeking = false;

  function mixed(list, random) {
    list = list.slice();
    for (var i = list.length - 1; i > 0; i--) { var j = Math.floor(random() * (i + 1)), o = list[i]; list[i] = list[j]; list[j] = o; }
    return list;
  }
  function named(all) { return Object.keys(all).map(function (name) { return { name: name, art: all[name] }; }); }
  function deal(random) {
    var own = [], day = window.holiday;
    if (game.christmas) own = mixed(named(window.SEEK_FESTIVE), random).slice(0, 8);
    else if (day && window.holidayArt) own = day.art.map(function (a) { return { name: window.holidayArtName(a), art: window.holidayArt(a) }; });
    // A holiday can leave some pictures out, and never has the same thing twice, such as two kinds of tulip.
    var rest = named(window.SEEK_THINGS).filter(function (t) {
      return !(day && day.without && day.without.indexOf(t.name) >= 0) && own.every(function (o) { return o.name !== t.name; });
    });
    var chosen = own.concat(mixed(rest, random)).slice(0, PAIRS);
    return mixed(chosen.concat(chosen), random);
  }

  var BACK = game.christmas ? '<g fill="none" stroke="#F7E3C0" stroke-width="3" stroke-linecap="round">' + [0, 60, 120, 180, 240, 300].map(function (n) { return '<path transform="rotate(' + n + ' 24 24)" d="M24 24V6M19 9l5 5 5-5"/>'; }).join("") + "</g>" :
    [0, 90, 180, 270].map(function (n) { return '<path transform="rotate(' + n + ' 24 24)" d="M24 22c-7-5-7-12 0-18 7 6 7 13 0 18z" fill="#F7E3C0"/>'; }).join("") + '<circle cx="24" cy="24" r="3" fill="#E3B24A"/>';
  function svg(art) { return '<svg viewBox="0 0 48 48" aria-hidden="true">' + art + "</svg>"; }

  function isCard(i) { return typeof i === "number" && i >= 0 && i < PAIRS * 2 && i % 1 === 0; }
  function draw() {
    var s = game.state;
    clearTimeout(timer);
    peeking = false;
    deck = deal(game.random(2000));
    // Anything saved that doesn't add up starts over.
    if (!s.up.concat(s.found).every(isCard) || s.up.length > 2 || s.found.some(function (i) { return s.found.filter(function (j) { return deck[j].name === deck[i].name; }).length !== 2; })) { s.up = []; s.found = []; }
    board.innerHTML = "";
    cards = deck.map(function (thing) {
      var b = document.createElement("button");
      b.type = "button";
      b.innerHTML = '<span class="turner"><span class="reverse">' + svg(BACK) + '</span><span class="face">' + svg(thing.art) + "</span></span>";
      return board.appendChild(b);
    });
    show();
    if (over()) end(false);
    else {
      tell();
      if (s.up.length === 2) timer = setTimeout(putBack, LOOK);
    }
    game.moveAll(cards, "drop", 18);
  }
  function over() { return game.state.found.length === PAIRS * 2; }
  function show() {
    var s = game.state;
    cards.forEach(function (b, i) {
      var found = s.found.indexOf(i) >= 0, up = found || peeking || s.up.indexOf(i) >= 0;
      b.classList.toggle("up", up);
      b.classList.toggle("found", found);
      b.disabled = over();
      b.setAttribute("aria-label", "Card " + (i + 1) + ", " + (up ? deck[i].name + (found ? ", found" : "") : "face down"));
    });
    $("peek").hidden = over();
  }
  function tell() {
    var left = PAIRS - game.state.found.length / 2;
    game.say(left === 1 ? "One pair to find." : left + " pairs to find.");
  }
  function putBack() {
    clearTimeout(timer);
    game.state.up = [];
    game.save();
    show();
    tell();
  }
  board.addEventListener("click", function (e) {
    var b = e.target.closest("button"), i = cards.indexOf(b), s = game.state;
    if (i < 0 || over() || peeking) return;
    if (s.up.length === 2) putBack(); // no need to wait for the last two
    if (s.found.indexOf(i) >= 0 || s.up.indexOf(i) >= 0) return;
    s.up.push(i);
    if (s.up.length < 2) {
      game.save();
      show();
      return game.say(deck[i].name + ". Where’s the other one?");
    }
    s.turns++;
    var pair = s.up;
    if (deck[pair[0]].name === deck[pair[1]].name) {
      s.found = s.found.concat(pair);
      s.up = [];
      game.save();
      show();
      if (over()) return end(true, cards[i]);
      setTimeout(function () { game.moveAll(pair.map(function (n) { return cards[n]; }), "pop", 1); }, 260);
      if (game.sparkle) pair.forEach(function (n) { game.sparkle(cards[n], 330); });
      var left = PAIRS - s.found.length / 2;
      return game.say("A pair! " + (left === 1 ? "Just one more." : left + " to go."));
    }
    game.save();
    show();
    game.say(deck[pair[0]].name + " and " + deck[pair[1]].name.toLowerCase() + ". Not a pair.");
    setTimeout(function () { if (s.up === pair) game.moveAll(pair.map(function (n) { return cards[n]; }), "shake", 1); }, 380); // once both can be seen
    timer = setTimeout(putBack, LOOK);
  });
  $("peek").addEventListener("click", function () {
    if (peeking || over()) return;
    putBack();
    game.state.peeks++;
    game.save();
    peeking = true;
    show();
    game.say("Take a good look!");
    timer = setTimeout(function () {
      peeking = false;
      show();
      tell();
    }, PEEK);
  });
  // All twenty turn right round, one after another from the last.
  function spin(last) {
    if (!last.animate || document.documentElement.classList.contains("still")) return;
    var from = last.getBoundingClientRect();
    cards.forEach(function (b) {
      var to = b.getBoundingClientRect(), far = Math.sqrt(Math.pow(to.left - from.left, 2) + Math.pow(to.top - from.top, 2)) / from.width;
      b.firstChild.animate([{ transform: "rotateY(180deg)" }, { transform: "rotateY(540deg)" }], { duration: 620, delay: 330 + far * 110, easing: "ease-in-out" });
    });
  }
  function end(now, last) {
    var s = game.state;
    show();
    if (now && game.ripple) game.ripple(cards, last);
    if (now) spin(last);
    game.finish("You found them all!", [(game.christmas ? "🎄" : "🔎") + " " + PAIRS + " pairs in " + s.turns + " turns, " + (s.peeks ? s.peeks + (s.peeks === 1 ? " peek" : " peeks") : "no peeks")], now);
  }

  game.start();
})();
