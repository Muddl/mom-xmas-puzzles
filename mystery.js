// Cozy Mystery: who did it? Four neighbors, four places and four things, and clues that leave only one way it can have been.
// A mystery is only used if it can be worked out one clue at a time, and the same steps give the hints.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); }, board = $("board");
  var PEOPLE = ["Hazel", "Otis", "Pearl", "Gus", "Ivy", "Hank", "Dot", "Walter", "Mabel", "Earl", "Opal", "Clyde"];
  // Each place as the grid names it, and as a clue says it.
  var PLACES = { Kitchen: "in the kitchen", Garden: "in the garden", Porch: "on the porch", Library: "in the library", Attic: "in the attic",
    Barn: "in the barn", Pond: "by the pond", Hallway: "in the hallway", Stairs: "on the stairs", Cellar: "in the cellar" };
  var THINGS = ["Teacup", "Umbrella", "Lantern", "Basket", "Straw hat", "Blanket", "Fiddle", "Scarf", "Book", "Kite", "Camera", "Mittens"];
  // What happened, and what was left behind. The end of each is a place, or "beside the umbrella".
  var CASES = [
    ["Who ate the last slice of pie?", "Crumbs were found"], ["Who left the gate open?", "The gate key was found"],
    ["Who finished the crossword?", "The pencil was found"], ["Who picked the prize rose?", "One red petal was found"],
    ["Who let the hens out?", "Three feathers were found"], ["Who taught the parrot to sing?", "The songbook was found"],
    ["Who borrowed the good scissors?", "The scissors were found"], ["Who baked the surprise cake?", "A dusting of flour was found"],
    ["Who hid the last puzzle piece?", "The puzzle piece was found"], ["Who wound the old clock?", "The winding key was found"],
    ["Who fed the cat a second supper?", "The empty dish was found"], ["Who drank all the lemonade?", "A lemon seed was found"],
    ["Who left the mystery bouquet?", "A bit of ribbon was found"], ["Who moved the garden gnome?", "The gnome’s little hat was found"],
    ["Who ate the first strawberry?", "The green stem was found"], ["Who mended the quilt?", "A needle and thread were found"],
    ["Who ate the last cookie?", "The empty jar was found"], ["Who painted the mailbox red?", "A dripping brush was found"],
    ["Who left the thank-you note?", "An inky pen was found"], ["Who watered the tulips twice?", "A puddle was found"],
    ["Who rang the dinner bell early?", "The bell’s cord was found"], ["Who let the kite string go?", "A ball of string was found"],
    ["Who peeked at the birthday gifts?", "Torn wrapping paper was found"], ["Who won at checkers?", "The winning checker was found"],
    ["Who taught the dog to dance?", "A dog biscuit was found"], ["Who took the ripest tomato?", "A tomato leaf was found"],
    ["Who swept the front steps?", "The broom was found"], ["Who hid the TV remote?", "The remote was found"],
    ["Who built the birdhouse?", "A little hammer was found"], ["Who left muddy boot prints?", "The muddy boots were found"],
    ["Who ate the leftover pizza?", "A crust was found"], ["Who tuned the old piano?", "The tuning fork was found"],
    ["Who dozed off at the picnic?", "A pillow was found"], ["Who set out food for the birds?", "Sunflower seeds were found"],
    ["Who knitted the tiny sweater?", "A ball of yarn was found"], ["Who took a bite of the cheese?", "A cracker was found"],
    ["Who polished all the silver?", "A shiny spoon was found"], ["Who wrote the love poem?", "The first draft was found"],
    ["Who planted the giant pumpkin?", "The seed packet was found"], ["Who changed the radio station?", "The radio’s knob was found"],
    ["Who blew out all the candles?", "One candle was found"], ["Who snored through the movie?", "A ticket stub was found"],
    ["Who made the snow angel?", "A melting snowball was found"], ["Who popped all the popcorn?", "A few kernels were found"],
    ["Who gave the horse a carrot?", "The carrot top was found"], ["Who folded a hundred cranes?", "One paper crane was found"],
    ["Who filled the cookie tin?", "The recipe was found"], ["Who took the goldfish for a ride?", "The fishbowl was found"],
    ["Who wore the king’s crown?", "A paper jewel was found"], ["Who sent the secret valentine?", "A paper heart was found"],
    ["Who won the pie contest?", "The blue ribbon was found"], ["Who found the four-leaf clover?", "The clover was found"],
    ["Who put salt in the sugar bowl?", "The salt shaker was found"], ["Who fixed the squeaky door?", "The oil can was found"],
    ["Who skated on the frozen puddle?", "A skate lace was found"], ["Who told the big fish story?", "A fishing hook was found"],
    ["Who tied the balloons to the fence?", "A balloon was found"], ["Who started the pillow fight?", "A pile of feathers was found"],
    ["Who hummed all through dinner?", "A sheet of music was found"], ["Who had the last cup of cocoa?", "A marshmallow was found"]
  ], CHRISTMAS_CASES = [
    ["Who ate Santa’s cookies?", "Crumbs were found"], ["Who shook the presents?", "A loose ribbon was found"],
    ["Who hung the mistletoe?", "A white berry was found"], ["Who peeked in the stockings?", "A candy wrapper was found"],
    ["Who hid the star for the tree?", "The star was found"], ["Who drank the last of the eggnog?", "The empty cup was found"],
    ["Who nibbled the gingerbread house?", "Two gumdrops were found"], ["Who sang carols at midnight?", "The songbook was found"]
  ];

  // ---- Making a mystery ----
  function shuffle(list, random) {
    list = list.slice();
    for (var i = list.length - 1; i > 0; i--) { var j = Math.floor(random() * (i + 1)), t = list[i]; list[i] = list[j]; list[j] = t; }
    return list;
  }
  var ORDERS = []; // every way to give four things to four people
  (function add(done) {
    if (done.length === 4) ORDERS.push(done);
    else [0, 1, 2, 3].forEach(function (n) { if (done.indexOf(n) < 0) add(done.concat(n)); });
  })([]);
  // Every way it could have been: way[0][person] is a place, way[1][person] a thing.
  var WAYS = [];
  ORDERS.forEach(function (a) { ORDERS.forEach(function (b) { WAYS.push([a, b]); }); });

  function thing(name) { return "the " + name.toLowerCase(); }
  function list(words, join) { return words.join(" " + join + " "); }

  // The clues that are true of the answer, as { words, fits(way) }. The plainest kind gives an answer away, so only a few of those are used.
  function allClues(answer, names, random) {
    var clues = [], four = [0, 1, 2, 3], people = names.people, places = names.places.map(function (p) { return PLACES[p]; }), things = names.things.map(thing);
    function clue(sort, words, fits) { clues.push({ sort: sort, words: words, fits: fits }); }
    function whoHas(way, t) { return way[1].indexOf(t); }
    four.forEach(function (p) {
      clue("plain", people[p] + " was " + places[answer[0][p]] + ".", function (w) { return w[0][p] === answer[0][p]; });
      clue("plain", people[p] + " had " + things[answer[1][p]] + ".", function (w) { return w[1][p] === answer[1][p]; });
      clue("plain", "Whoever was " + places[answer[0][p]] + " had " + things[answer[1][p]] + ".", function (w) { return w[0][whoHas(w, answer[1][p])] === answer[0][p]; });
      four.forEach(function (n) {
        if (n !== answer[0][p]) {
          clue("either", people[p] + " was either " + list(shuffle([places[n], places[answer[0][p]]], random), "or") + ".", function (w) { return w[0][p] === n || w[0][p] === answer[0][p]; });
          clue("not", "Whoever had " + things[answer[1][p]] + " wasn’t " + places[n] + ".", function (w) { return w[0][whoHas(w, answer[1][p])] !== n; });
        }
        if (n !== answer[1][p]) clue("either", people[p] + " had either " + list(shuffle([things[n], things[answer[1][p]]], random), "or") + ".", function (w) { return w[1][p] === n || w[1][p] === answer[1][p]; });
        if (n <= p) return;
        four.forEach(function (x) {
          if (answer[0][p] !== x && answer[0][n] !== x) clue("neither", "Neither " + people[p] + " nor " + people[n] + " was " + places[x] + ".", function (w) { return w[0][p] !== x && w[0][n] !== x; });
          if (answer[1][p] !== x && answer[1][n] !== x) clue("neither", "Neither " + people[p] + " nor " + people[n] + " had " + things[x] + ".", function (w) { return w[1][p] !== x && w[1][n] !== x; });
        });
      });
      // One of two people was somewhere, and the other had something.
      four.forEach(function (q) {
        if (q === p) return;
        var place = answer[0][p], had = answer[1][q], two = shuffle([p, q], random);
        clue("of", "Of " + people[two[0]] + " and " + people[two[1]] + ", one was " + places[place] + " and the other had " + things[had] + ".", function (w) {
          return w[0][p] === place && w[1][q] === had || w[0][q] === place && w[1][p] === had;
        });
      });
    });
    return clues;
  }

  // What the grid can hold: a fact is one person with one place or thing. ways: those still possible.
  function facts(use) { for (var kind = 0; kind < 2; kind++) for (var p = 0; p < 4; p++) for (var n = 0; n < 4; n++) if (use(kind, p, n)) return true; return false; }
  // One step from what's known: a clue that settles something new on its own. known[kind][p][n] is true, false, or undefined.
  function step(known, clues) {
    var found = null;
    var open = WAYS.filter(function (w) { return !facts(function (k, p, n) { return known[k][p][n] !== undefined && known[k][p][n] !== (w[k][p] === n); }); });
    [null].concat(clues).some(function (clue) {
      var left = clue ? open.filter(clue.fits) : open, news = [];
      facts(function (k, p, n) {
        if (known[k][p][n] !== undefined) return;
        var yes = left.filter(function (w) { return w[k][p] === n; }).length;
        if (!yes || yes === left.length) news.push({ kind: k, person: p, item: n, is: !!yes });
      });
      if (!news.length) return false;
      found = { clue: clue, news: news };
      return true;
    });
    return found;
  }
  function nothing() { return [0, 1].map(function () { return [0, 1, 2, 3].map(function () { return []; }); }); }
  function solves(clues) {
    for (var known = nothing(), next; (next = step(known, clues)); ) next.news.forEach(function (f) { known[f.kind][f.person][f.item] = f.is; });
    return !facts(function (k, p, n) { return known[k][p][n] === undefined; });
  }

  function make(random) {
    var names = { people: shuffle(PEOPLE, random).slice(0, 4), places: shuffle(Object.keys(PLACES), random).slice(0, 4), things: shuffle(THINGS, random).slice(0, 4) };
    for (;;) {
      var answer = [shuffle([0, 1, 2, 3], random), shuffle([0, 1, 2, 3], random)], all = shuffle(allClues(answer, names, random), random), clues = [], used = {};
      // Up to six clues, one plain at most and two of any other sort, and each says something new.
      var left = WAYS;
      all.forEach(function (c) {
        if (left.length === 1 || clues.length >= 6 || used[c.sort] >= (c.sort === "plain" ? 1 : 2)) return;
        var fewer = left.filter(c.fits);
        if (fewer.length > left.length * .7) return;
        left = fewer;
        clues.push(c);
        used[c.sort] = (used[c.sort] || 0) + 1;
      });
      // Leave out any that the others already say.
      if (left.length === 1) clues = clues.filter(function (c) {
        var others = clues.filter(function (o) { return o !== c && !o.out; });
        c.out = WAYS.filter(function (w) { return others.every(function (o) { return o.fits(w); }); }).length === 1;
        return !c.out;
      });
      if (left.length === 1 && clues.length > 3 && solves(clues)) return { names: names, answer: answer, clues: clues };
    }
  }

  // ---- Playing ----
  // state.marks: 32 letters, by kind, person and item. "-" nothing, "x" no, "o" yes. state.read: clues crossed off.
  var EMPTY = new Array(33).join("-");
  var game = window.play({
    key: "mystery", url: "mystery.html", game: "Cozy Mystery", thing: "mystery",
    fresh: function () { return { marks: EMPTY, read: {}, hints: 0 }; }, draw: draw
  });
  var puzzle, cells = [], clueButtons = [], ART = window.MYSTERY_ART; // no pictures beside files saved before there were any

  function at(kind, p, n) { return kind * 16 + p * 4 + n; }
  function yes(kind, p, n) { return game.state.marks.charAt(at(kind, p, n)) === "o"; }
  // A ✓ fills in the ✕s beside it, and they go again if it does.
  function crossed(kind, p, n) { return !yes(kind, p, n) && [0, 1, 2, 3].some(function (i) { return yes(kind, p, i) || yes(kind, i, n); }); }
  function mark(kind, p, n) { return crossed(kind, p, n) ? "x" : game.state.marks.charAt(at(kind, p, n)); }
  function right(kind, p, n) { return puzzle.answer[kind][p] === n; }
  function finished() { return !facts(function (k, p, n) { return right(k, p, n) && !yes(k, p, n); }) && !facts(function (k, p, n) { return yes(k, p, n) && !right(k, p, n); }); }

  function draw() {
    var random = game.random(1700), cases = game.christmas ? CHRISTMAS_CASES : CASES, what = cases[game.turn() % cases.length];
    var day = !game.state.round && window.holiday && window.holiday.today && window.holiday.mystery; // a holiday has a case of its own
    if (day) what = day;
    if (!/^[-xo]{32}$/.test(game.state.marks)) game.state.marks = EMPTY;
    puzzle = make(random);
    var by = Math.floor(random() * 4), where = random() < .5;
    puzzle.who = by;
    $("ask").textContent = what[0];
    $("evidence").textContent = what[1] + " " + (where ? PLACES[puzzle.names.places[puzzle.answer[0][by]]] : "beside " + thing(puzzle.names.things[puzzle.answer[1][by]])) + ".";

    $("clues").textContent = "";
    clueButtons = puzzle.clues.map(function (clue, i) {
      var li = document.createElement("li"), b = document.createElement("button");
      b.type = "button";
      var words = document.createElement("span"); // the line through it is drawn along the words
      words.textContent = clue.words;
      b.appendChild(document.createElement("span")).appendChild(words);
      b.addEventListener("click", function () {
        game.state.read[i] = !game.state.read[i];
        game.save();
        show();
      });
      li.appendChild(b);
      $("clues").appendChild(li);
      return b;
    });

    board.textContent = "";
    cells = [];
    [puzzle.names.places, puzzle.names.things].forEach(function (items, kind) {
      label("", kind ? "gap" : "corner");
      if (!kind) puzzle.names.people.forEach(function (name) { label(name, "who", ART && ART.person(name)); });
      items.forEach(function (item, n) {
        label(item, "item", ART && (kind ? ART.thing(item) : ART.place(item)));
        puzzle.names.people.forEach(function (name, p) {
          var b = document.createElement("button");
          b.type = "button";
          b.addEventListener("click", function () { tap(kind, p, n); });
          b.say = name + (kind ? ", " + item.toLowerCase() : ", " + PLACES[item]);
          b.facts = [kind, p, n];
          board.appendChild(b);
          cells[at(kind, p, n)] = b;
        });
      });
    });
    show();
    if (finished()) end(false); else tell();
  }
  function tell(words) { game.say(words || "Tap once for ✕, twice for ✓."); }
  function label(text, className, picture) {
    var s = document.createElement("span"), name = document.createElement("span");
    s.className = className;
    s.innerHTML = picture || "";
    name.textContent = text;
    s.appendChild(name);
    board.appendChild(s);
  }

  var SIGNS = {
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    o: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M7 12.5l3.5 3.5L17 9" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    "-": ""
  };
  // from: the square just marked. The ✕s that a ✓ fills in spread out from it.
  function show(looking, from) {
    var over = finished();
    cells.forEach(function (b) {
      var m = mark.apply(null, b.facts);
      if (b.shown !== m) {
        b.innerHTML = SIGNS[m];
        b.shown = m;
        if (from && m === "x" && b !== from) game.move(b.firstChild, "drop", 60 + 55 * (Math.abs(b.facts[1] - from.facts[1]) + Math.abs(b.facts[2] - from.facts[2])));
      }
      b.className = (m === "o" ? "yes" : m === "x" ? "no" : "") + (looking && looking.indexOf(b) >= 0 ? " look" : "") + (over && b.facts[1] === puzzle.who ? " did" : "");
      b.setAttribute("aria-label", b.say + ": " + { o: "yes", x: "no", "-": "not marked" }[m]);
    });
    clueButtons.forEach(function (b, i) { b.setAttribute("aria-pressed", String(!!game.state.read[i])); });
    [].forEach.call(board.querySelectorAll(".who"), function (s, i) { s.classList.toggle("did", over && i === puzzle.who); });
    $("hint").hidden = over;
    document.querySelector(".mystery").classList.toggle("solved", over);
  }

  // Nothing, then ✕, then ✓.
  function tap(kind, p, n) {
    if (finished()) return;
    var m = mark(kind, p, n);
    set(kind, p, n, crossed(kind, p, n) ? "o" : { "-": "x", x: "o", o: "-" }[m]);
    tell();
    show(null, cells[at(kind, p, n)]);
    after(kind, p, n);
  }
  function set(kind, p, n, to) {
    var marks = game.state.marks.split("");
    // Only one ✓ fits in a row or a column, so a new one takes the place of the old.
    if (to === "o") [0, 1, 2, 3].forEach(function (i) { [at(kind, p, i), at(kind, i, n)].forEach(function (c) { if (marks[c] === "o") marks[c] = "-"; }); });
    marks[at(kind, p, n)] = to;
    game.state.marks = marks.join("");
    game.save();
  }
  function after(kind, p, n) {
    game.move(cells[at(kind, p, n)].firstChild, "pop");
    if (yes(kind, p, n)) game.move(board.querySelectorAll(".who svg")[p], "nod"); // whoever it's about nods
    if (finished()) return end(true);
    // Every ✓ is in, and something's off: say which clue doesn't fit.
    var ways = [0, 1].map(function (k) { return [0, 1, 2, 3].map(function (q) { return [0, 1, 2, 3].filter(function (i) { return yes(k, q, i); })[0]; }); });
    if (ways[0].concat(ways[1]).indexOf(undefined) >= 0) return;
    for (var i = 0; i < puzzle.clues.length; i++) if (!puzzle.clues[i].fits(ways)) {
      game.say("Almost. That doesn’t fit clue " + (i + 1) + ".");
      return game.move(clueButtons[i], "shake");
    }
  }
  function end(now) {
    show();
    var hints = game.state.hints;
    if (now) game.moveAll(cells.filter(function (b) { return b.facts[1] === puzzle.who; }), "pop", 45);
    // the note's under the grid
    game.finish("It was " + puzzle.names.people[puzzle.who] + "!", ["🔎 " + (hints ? "Solved with " + hints + (hints === 1 ? " hint" : " hints") : "Solved with no hints")], now);
    // Whoever it was takes the place of the badge.
    var badge = $("say").querySelector("svg"), culprit = ART && ART.person(puzzle.names.people[puzzle.who]);
    if (badge && culprit) badge.outerHTML = culprit.replace("<svg ", '<svg class="culprit" ');
    if (now) { reach($("say")); game.sparkle($("say").querySelector(".culprit"), 700); }
  }

  // ---- Hints: the next thing that's certain, and the clue that says so. ----
  $("hint").addEventListener("click", function () {
    if (finished()) return;
    game.state.hints++;
    game.save();
    var wrong = cells.filter(function (b) { var m = mark.apply(null, b.facts); return m !== "-" && !crossed.apply(null, b.facts) && (m === "o") !== right.apply(null, b.facts); });
    if (wrong.length) return point(wrong.slice(0, 1), "This mark isn’t right. Tap it to change it.");
    var known = nothing();
    cells.forEach(function (b) { var f = b.facts, m = mark.apply(null, f); if (m !== "-") known[f[0]][f[1]][f[2]] = m === "o"; });
    var next = step(known, puzzle.clues), sure = next.news.filter(function (f) { return f.is; })[0] || next.news[0];
    var name = puzzle.names.people[sure.person], item = sure.item;
    var words = sure.kind ? name + (sure.is ? " had " : " didn’t have ") + thing(puzzle.names.things[item]) : name + (sure.is ? " was " : " wasn’t ") + PLACES[puzzle.names.places[item]];
    point([cells[at(sure.kind, sure.person, item)]], (next.clue ? "Clue " + (puzzle.clues.indexOf(next.clue) + 1) + " tells us " : "From the marks so far, ") + words + ".");
    set(sure.kind, sure.person, item, sure.is ? "o" : "x");
    show([cells[at(sure.kind, sure.person, item)]], cells[at(sure.kind, sure.person, item)]);
    if (next.clue) game.move(clueButtons[puzzle.clues.indexOf(next.clue)], "pop");
    after(sure.kind, sure.person, item);
  });
  // With large text the clues can fill a small phone, so then they slide away with the rest, and the squares have room.
  function room() {
    document.querySelector(".mystery").classList.toggle("long", innerHeight - document.querySelector(".case").offsetHeight - $("say").offsetHeight < 190);
  }
  addEventListener("resize", room);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(room);
  var touched = false;
  ["touchmove", "wheel"].forEach(function (how) { addEventListener(how, function () { touched = true; }, { passive: true }); });
  // Scrolls until something is in sight, between the clues and the words when those stay put.
  function reach(thing, again) {
    var box = thing.getBoundingClientRect(), stays = function (n) { return getComputedStyle(n).position === "sticky"; }, clues = document.querySelector(".case");
    var top = (stays(clues) ? clues.getBoundingClientRect().bottom : 0) + 8, low = (stays($("say")) ? $("say").getBoundingClientRect().top : innerHeight) - 8;
    var by = box.top < top ? box.top - top : box.bottom > low ? Math.min(box.bottom - low, box.top - top) : 0;
    // Even when there's nowhere to go, so a quick second hint stops the slide from the first.
    scrollTo({ top: pageYOffset + by, behavior: document.documentElement.classList.contains("still") ? "auto" : "smooth" });
    // A browser can drop a slide that starts just as another ends, so look once more, unless a finger has moved the page since.
    touched = false;
    if (by && !again) setTimeout(function () { if (!touched) reach(thing, true); }, 700);
  }
  function point(which, words) {
    show(which);
    game.say(words);
    reach(which[0]);
    which.forEach(function (b) { game.move(b, "pop"); });
  }

  game.start();
})();
