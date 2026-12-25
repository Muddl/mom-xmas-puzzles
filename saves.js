// What this device has saved, as one small piece of text that another device can take in. move.html uses it.
// A copy comes from outside, so nothing in it is trusted: every part is checked and rebuilt here, and anything odd is left out.
//   saves.collect()        what's here now            saves.pack(copy)        a promise of the text for it
//   saves.unpack(text)     the copy in some text      saves.clashes(copy)     games already started here that differ
//   saves.merge(copy, theirs)  adds it to what's here. Gives back a way to undo it, or null if there was no room
// The text is the version, "z" (squeezed) or "p" (plain), its length, then a checksum and the copy in base64.
// Raise VERSION only if an older app couldn't read a new copy safely. Always keep reading the older ones.
window.saves = (function () {
  "use strict";
  var VERSION = "1", LONGEST = 40000, MOST = 300000;
  var daily = window.daily, today = daily.today;

  // ---- Checking. Each gives back a clean copy of what it was given, or undefined. ----
  function whole(v, low, high) { return typeof v === "number" && v % 1 === 0 && v >= low && v <= high ? v : undefined; }
  function near(v) { return typeof v === "number" && v >= -9999 && v <= 9999 ? Math.round(v * 1000) / 1000 : undefined; }
  function like(pattern) { return function (v) { return typeof v === "string" && pattern.test(v) ? v : undefined; }; }
  function upTo(high) { return function (v) { return whole(v, 0, high); }; }
  function isPlain(v) { return !!v && typeof v === "object" && !Array.isArray(v); }
  function list(v, check, most) {
    if (!Array.isArray(v) || v.length > most) return undefined;
    var out = v.map(check);
    return out.indexOf(undefined) < 0 ? out : undefined;
  }
  // An object whose names are numbers up to high, such as the squares of a puzzle.
  function squares(v, check, high) {
    if (!isPlain(v)) return undefined;
    var out = {}, good = Object.keys(v).every(function (k) {
      return /^\d{1,3}$/.test(k) && k <= high && (out[k] = check(v[k])) !== undefined;
    });
    return good ? out : undefined;
  }
  function words(v, most) { // a name someone typed: no hidden or direction-changing characters
    return typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>]/g, "").trim().slice(0, most) : "";
  }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  // ---- The games ----
  var word = like(/^[A-Z]{1,15}$/), letter = like(/^[A-Z]?$/), title = like(/^[A-Za-z’' -]{1,40}$/);
  function none(o) { return !Object.keys(o).length; }
  // A daily game: parts says how to check what it keeps besides the day, round and hints. idle(state) is true if nobody has played it yet.
  function dayGame(name, parts, idle) {
    function check(s, inside) {
      if (!isPlain(s) || s.day !== today) return undefined; // yesterday's would start again anyway
      var out = { day: today, round: whole(s.round, 0, 9999) };
      if (out.round === undefined) return undefined;
      var good = Object.keys(parts).every(function (k) { return (out[k] = parts[k](s[k])) !== undefined; });
      if (!good) return undefined;
      ["hints", "last"].forEach(function (k) { if (whole(s[k], 0, 9999) !== undefined) out[k] = s[k]; });
      var kept = !inside && out.round && check(s.kept, true); // today's, put aside for an extra one
      if (kept && !kept.round) out.kept = kept;
      return out;
    }
    return { name: name, check: function (s) { return check(s); }, idle: function (s) { return !s.round && !s.hints && idle(s); } };
  }
  function deck(cards) { // all 52, once each
    return cards.length === 52 && cards.slice().sort(function (a, b) { return a - b; }).every(function (c, i) { return c === i; });
  }
  function home(homes) { // homes: how many of each suit are up
    var up = [];
    homes.forEach(function (many, suit) { for (var r = 0; r < many; r++) up.push(r * 4 + suit); });
    return up;
  }
  function pile(v) { return list(v, upTo(51), 52); }
  function gap(v) { return whole(v, -1, 51); } // -1 is an empty place
  function columns(v, many) { return Array.isArray(v) && v.length === many ? list(v, pile, many) : undefined; }
  function isCard(c) { return c >= 0; }
  function flat(piles) { return [].concat.apply([], piles); }
  function cards(name, check) {
    function table(s) {
      var out = isPlain(s) && check(s);
      if (!out) return undefined;
      if (whole(s.day, 10000, 99999) !== undefined) out.day = s.day;
      if (whole(s.moves, 0, 99999) !== undefined) out.moves = s.moves;
      return out;
    }
    return {
      name: name,
      check: function (s) {
        var now = isPlain(s) && table(s.state);
        if (!now) return undefined;
        // The last ten steps back come along. All two hundred would make the copy too long to send.
        var past = Array.isArray(s.past) ? list(s.past.slice(-10), table, 10) || [] : [];
        var out = { state: now, past: past, helped: whole(s.helped, 0, 9999) || 0 };
        // Today's game, left partway for an extra one, waits beside it. It comes along without its steps back.
        var kept = isPlain(s.kept) && table(s.kept.state);
        if (kept && kept.day !== undefined) out.kept = { state: kept, past: [], helped: whole(s.kept.helped, 0, 9999) || 0 };
        return out;
      },
      idle: function (s) { return !s.past.length && !s.state.moves && !s.kept; }
    };
  }
  function solitaire(name, three) {
    return cards(name, function (s) {
      var out = { homes: homesOf(s), cols: columns(s.cols, 7), down: list(s.down, upTo(6), 7), waste: pile(s.waste), stock: pile(s.stock) };
      if (three) out.three = true;
      return out.homes && out.cols && out.down && out.down.length === 7 && out.waste && out.stock && deck(home(out.homes).concat(flat(out.cols), out.waste, out.stock)) &&
        out.down.every(function (n, i) { return n <= Math.max(0, out.cols[i].length - 1); }) && out;
    });
  }
  function homesOf(s) { return Array.isArray(s.homes) && s.homes.length === 4 ? list(s.homes, upTo(13), 4) : undefined; }
  function decoration(name, scenes) {
    return {
      name: name,
      check: function (s) {
        if (!isPlain(s) || scenes.indexOf(s.scene) < 0) return undefined;
        var on = list(s.on, function (t) {
          var spot = Array.isArray(t) && t.length === 5 && title(t[0]) && list(t.slice(1), near, 4);
          return spot ? [t[0]].concat(spot) : undefined;
        }, 60), color = whole(s.color, 0, 20);
        return on && color !== undefined ? { scene: s.scene, color: color, on: on, done: s.done === true } : undefined;
      },
      idle: function (s) { return !s.on.length; }
    };
  }
  function sudoku(level) {
    return dayGame("Sudoku" + level, {
      put: function (v) { return squares(v, function (n) { return whole(n, 1, 9); }, 80); }, notes: function (v) { return squares(v, upTo(511), 80); }
    }, function (s) { return none(s.put) && none(s.notes); });
  }
  function trivia(name) {
    return dayGame(name, { answers: function (v) { return list(v, upTo(9), 7); } }, function (s) { return !s.answers.length; });
  }
  // One jigsaw on the go. Finished ones and ones nobody has started stay behind.
  function table(g, count) {
    if (!isPlain(g) || !Array.isArray(g.spots) || g.spots.length !== count) return undefined;
    var spots = list(g.spots, function (s) {
      return s === null || s === "home" ? s : Array.isArray(s) && s.length === 2 ? list(s, function (n) { return n >= -5 && n <= 5 ? near(n) : undefined; }, 2) : undefined;
    }, count), tray = list(g.tray, upTo(count - 1), count), bumps = list(g.bumps, function (n) { return n === 1 || n === -1 ? n : undefined; }, count * 2);
    var order = tray && tray.slice().sort(function (a, b) { return a - b; });
    if (!spots || !tray || !bumps || bumps.length !== count * 2 || tray.length !== count || !order.every(function (n, i) { return n === i; })) return undefined;
    if (!spots.some(Boolean) || spots.every(function (s) { return s === "home"; })) return undefined;
    return { tray: tray, bumps: bumps, helped: list(g.helped, upTo(count - 1), count * 2) || [], spots: spots };
  }

  // Every game by the name it's saved under. A new game goes here too, or its progress stays behind.
  var GAMES = {
    "cards-solitaire": solitaire("Solitaire"),
    "cards-solitaire-three": solitaire("Solitaire, three at a time", true),
    "cards-scorpion": cards("Scorpion", function (s) {
      var out = { homes: homesOf(s), cols: columns(s.cols, 7), down: list(s.down, upTo(3), 7), stock: pile(s.stock) };
      return out.homes && out.cols && out.down && out.down.length === 7 && out.stock && (out.stock.length === 3 || !out.stock.length) && out.homes.every(function (n) { return !(n % 13); }) &&
        deck(home(out.homes).concat(flat(out.cols), out.stock)) && out.down.every(function (n, i) { return n <= Math.max(0, out.cols[i].length - 1); }) && out;
    }),
    "cards-freecell": cards("FreeCell", function (s) {
      var out = { cells: list(s.cells, gap, 4), homes: homesOf(s), cols: columns(s.cols, 8) };
      return out.cells && out.cells.length === 4 && out.homes && out.cols && deck(home(out.homes).concat(flat(out.cols), out.cells.filter(isCard))) && out;
    }),
    "cards-peaks": cards("Tri Peaks", function (s) {
      var out = { peaks: list(s.peaks, gap, 28), pile: pile(s.pile), stock: pile(s.stock) };
      return out.peaks && out.peaks.length === 28 && out.pile && out.pile.length && out.stock && deck(out.peaks.filter(isCard).concat(out.pile, out.stock)) && out;
    }),
    jigsaw: {
      name: "Jigsaw",
      check: function (s) {
        if (!isPlain(s) || !isPlain(s.games)) return undefined;
        var out = { games: {} };
        if (whole(s.day, 10000, 99999) !== undefined) out.day = s.day;
        if (like(/^[a-z]{1,20}$/)(s.picture)) out.picture = s.picture;
        out.count = s.count === 12 ? 12 : 24;
        Object.keys(s.games).slice(0, 80).forEach(function (k) {
          var size = /^[a-z]{1,20}-(12|24)$/.exec(k), game = size && table(s.games[k], Number(size[1]));
          if (game) out.games[k] = game;
        });
        return none(out.games) ? undefined : out;
      },
      idle: function (s) { return none(s.games); }
    },
    wordSearch: dayGame("Word Search", {
      layout: upTo(999),
      found: function (v) { return list(v, function (f) { return Array.isArray(f) && f.length === 3 && word(f[0]) && list(f.slice(1), upTo(63), 2) ? f.slice() : undefined; }, 30); },
      hinted: function (v) { return v === undefined ? [] : list(v, word, 30); }
    }, function (s) { return !s.found.length && !s.hinted.length; }),
    flowers: dayGame("Flower Beds", { marks: function (v) { return squares(v, like(/^(dot|flower)$/), 63); } }, function (s) { return none(s.marks); }),
    pictures: dayGame("Hidden Pictures", { marks: function (v) { return squares(v, like(/^(dot|fill)$/), 80); } }, function (s) { return none(s.marks); }),
    tiles: dayGame("Matching Tiles", { gone: function (v) { return list(v, title, 80); } }, function (s) { return !s.gone.length; }),
    crossword: dayGame("Little Crossword", { letters: function (v) { return squares(v, like(/^[A-Z]$/), 48); } }, function (s) { return none(s.letters); }),
    trivia: trivia("Trivia"),
    "trivia-christmas": trivia("Christmas Trivia"),
    quilt: dayGame("Word Quilt", {
      tiles: function (v) { return list(v, function (t) { return t === null ? t : letter(t); }, 25); }, swaps: upTo(9999)
    }, function (s) { return !s.swaps; }),
    wreath: dayGame("Word Wreath", {
      found: function (v) { return list(v, word, 40); }, extra: function (v) { return list(v, word, 200); }, shown: function (v) { return list(v, upTo(15), 40); }
    }, function (s) { return !s.found.length && !s.extra.length; }),
    saying: dayGame("Secret Saying", { guesses: function (v) { return list(v, letter, 27); } }, function () { return false; }),
    places: dayGame("Pin the Place", { miles: function (v) { return list(v, upTo(13000), 6); } }, function (s) { return !s.miles.length; }),
    "sudoku-gentle": sudoku(""),
    "sudoku-medium": sudoku(" (medium)"),
    "sudoku-hard": sudoku(" (hard)"),
    mystery: dayGame("Cozy Mystery", {
      marks: like(/^[-xo]{32}$/), read: function (v) { return squares(v, function (r) { return typeof r === "boolean" ? r : undefined; }, 40); }
    }, function (s) { return /^-+$/.test(s.marks) && none(s.read); }),
    untangle: dayGame("Untangle", {
      spots: function (v) { return list(v, function (p) { return Array.isArray(p) && p.length === 2 ? list(p, function (n) { return n >= 0 && n <= 1 ? near(n) : undefined; }, 2) : undefined; }, 40); },
      moves: upTo(9999)
    }, function (s) { return !s.moves; }),
    pairs: dayGame("Picture Pairs", {
      up: function (v) { return list(v, upTo(19), 2); }, found: function (v) { return list(v, upTo(19), 20); }, turns: upTo(9999), peeks: upTo(9999)
    }, function (s) { return !s.turns && !s.up.length && !s.peeks; }),
    calendar: dayGame("Calendar Blocks", {
      at: function (v) { return list(v, function (n) { return whole(n, -1, 48); }, 9); }, turns: function (v) { return list(v, upTo(3), 9); }, moves: upTo(9999)
    }, function (s) { return !s.moves; }),
    seek: dayGame("Hide and Seek", { found: function (v) { return list(v, upTo(40), 40); } }, function (s) { return !s.found.length; }),
    decorate: decoration("Trim the Tree", ["tree", "cake", "egg", "pumpkin"]),
    "decorate-house": decoration("Gingerbread House", ["house"])
  };
  var SCENES = { cake: "Decorate a Cake", egg: "Decorate an Egg", pumpkin: "Carve a Pumpkin" };
  function nameOf(key, state) { return state && SCENES[state.scene] || GAMES[key].name; }

  // ---- Everything else ----
  // An address someone added: a web page, never anything that could run as a script or hide a password.
  function page(v) {
    if (typeof v !== "string" || v.length > 500 || !/^https?:\/\//i.test(v)) return null;
    try { var url = new URL(v); return url.username || url.password ? null : url; } catch (e) { return null; }
  }
  function site(url) { return new URL(url).hostname.replace(/^www\./, ""); }
  function added(v) {
    return (Array.isArray(v) ? v : []).slice(0, 60).map(function (p) {
      var url = Array.isArray(p) && page(p[1]), name = url && words(p[0], 60);
      return name ? [name, url.href] : null;
    }).filter(Boolean);
  }
  function names(v) {
    return (Array.isArray(v) ? v : []).slice(0, 200).map(function (n) { return words(n, 60); }).filter(function (n, i, all) { return n && all.indexOf(n) === i; });
  }
  // The garden goes as its first day, then one letter or digit for each day after it.
  function rows(all) {
    var days = Object.keys(all).filter(function (d) { return /^\d{5}$/.test(d) && all[d] > 0 && d <= today + 1; }).map(Number), out = "";
    if (!days.length) return null;
    var first = Math.min.apply(null, days), last = Math.max.apply(null, days);
    for (var d = first; d <= last; d++) out += Math.min(35, Math.floor(all[d]) || 0).toString(36);
    return [first, out];
  }
  function garden(v) {
    var all = {};
    if (Array.isArray(v) && whole(v[0], 20000, today + 1) && typeof v[1] === "string" && /^[0-9a-z]{1,20000}$/.test(v[1]))
      v[1].split("").forEach(function (c, i) { var many = parseInt(c, 36); if (many && v[0] + i <= today + 1) all[v[0] + i] = many; }); // a day ahead, for someone who has traveled
    return all;
  }
  // What's been had from the shop, by id, with what was given for it. An id this copy of the app doesn't know yet is kept for when it does.
  function shop(v) {
    var out = { own: {}, use: [] };
    if (!isPlain(v) || !isPlain(v.own)) return out;
    Object.keys(v.own).slice(0, 200).forEach(function (id) { if (/^[a-z]{2,20}$/.test(id) && id !== "constructor" && whole(v.own[id], 0, 999) !== undefined) out.own[id] = v.own[id]; });
    out.use = (Array.isArray(v.use) ? v.use : []).filter(function (id, i, all) { return typeof id === "string" && out.own.hasOwnProperty(id) && all.indexOf(id) === i; });
    return out;
  }
  function total(own) { return Object.keys(own).reduce(function (sum, id) { return sum + own[id]; }, 0); }
  function addresses(v) {
    return (Array.isArray(v) ? v : []).slice(0, 100).filter(function (u) { return typeof u === "string" && (/^[a-z-]+\.html(\?[a-z]+=[a-z]+)?$/.test(u) || !!page(u)); });
  }
  function clean(copy) {
    if (!isPlain(copy)) copy = {};
    var out = { day: whole(copy.day, 20000, 99999) || today, name: words(copy.name, 20), favorites: names(copy.favorites), added: added(copy.added), garden: rows(garden(copy.garden)), games: {} };
    var grown = rows(garden(copy.petals)), had = shop(copy.shop);
    if (grown) out.petals = grown;
    if (!none(had.own)) out.shop = had;
    if (typeof copy.animations === "boolean") out.animations = copy.animations;
    if (/^(light|dark|phone)$/.test(copy.colors)) out.colors = copy.colors;
    if (/^(gentle|medium|hard)$/.test(copy.sudoku)) out.sudoku = copy.sudoku; // or a Medium one on the go would seem lost behind today's Gentle one
    var f = isPlain(copy.finished) && out.day === today ? copy.finished : {};
    out.finished = { urls: addresses(f.urls), opened: addresses(f.opened) };
    var games = isPlain(copy.games) ? copy.games : {};
    Object.keys(GAMES).forEach(function (key) {
      var state = Object.prototype.hasOwnProperty.call(games, key) ? GAMES[key].check(games[key]) : undefined;
      if (state && !GAMES[key].idle(state)) out.games[key] = state;
    });
    return out;
  }

  // ---- What's on this device ----
  function load(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }
  function collect() {
    if (daily.plant) daily.plant();
    var finished = load("finished"), mine = load("added"), games = {};
    Object.keys(GAMES).forEach(function (key) { games[key] = load(key); });
    return clean({
      day: today, name: load("name"), animations: load("animations"), colors: load("colors"), sudoku: load("sudoku-level"), favorites: load("favorites"),
      added: (Array.isArray(mine) ? mine : []).map(function (p) { return p && [p.name, p.url]; }),
      garden: rows(load("garden") || {}), petals: rows(load("petals") || {}), shop: load("shop"), finished: finished && finished.day === today ? finished : null, games: games
    });
  }
  function flowers(copy) { return Object.keys(garden(copy.garden)).length; }
  function isEmpty(copy) { return !copy.garden && !copy.shop && !copy.favorites.length && !copy.added.length && none(copy.games); }
  // Told as short lines, for the person to read before they say yes.
  function describe(copy) {
    function many(n, one) { return n + " " + one + (n === 1 ? "" : "s"); }
    var lines = [], grown = flowers(copy), games = Object.keys(copy.games).map(function (k) { return nameOf(k, copy.games[k]); });
    if (grown) lines.push(["beds", many(grown, "flower"), "In the garden"]);
    var had = copy.shop ? Object.keys(copy.shop.own).length : 0;
    if (had) lines.push(["petal", many(had, "thing") + " from the shop", "With your petals"]);
    if (copy.favorites.length) lines.push(["heart", many(copy.favorites.length, "favorite"), copy.favorites.slice(0, 3).join(", ") + (copy.favorites.length > 3 ? " and more" : "")]);
    if (copy.added.length) lines.push(["door", many(copy.added.length, "added puzzle"), "From " + copy.added.map(function (p) { return site(p[1]); }).filter(function (s, i, all) { return all.indexOf(s) === i; }).join(", ")]);
    if (games.length) lines.push(["cards", many(games.length, "game") + " on the go", games.slice(0, 5).join(", ") + (games.length > 5 ? " and " + (games.length - 5) + " more" : "")]);
    return lines;
  }

  // ---- Bringing a copy in. What's already here always stays, and the copy only adds to it. ----
  function mineOf(key) {
    var state = GAMES[key].check(load(key));
    return state && !GAMES[key].idle(state) ? state : null;
  }
  function differs(key, copy) {
    var mine = mineOf(key), theirs = copy.games[key];
    if (!mine || !theirs) return false;
    return key === "jigsaw" ? Object.keys(theirs.games).some(function (k) { return mine.games[k] && !same(mine.games[k], theirs.games[k]); }) : !same(mine, theirs);
  }
  function clashes(copy) { return Object.keys(copy.games).filter(function (key) { return differs(key, copy); }); }

  function merge(copy, theirs) {
    copy = clean(copy);
    var put = {};
    // The garden keeps the better of the two for each day.
    var here = load("garden"), grown = garden(copy.garden);
    if (!isPlain(here)) here = {};
    Object.keys(grown).forEach(function (d) { if (!(here[d] >= grown[d])) here[d] = grown[d]; });
    if (!none(here)) put.garden = here;
    // So do the petals, and everything from the shop on either one is here now. When both spent the same petals, the newcomers
    // cost no more than what's left, so nobody starts out owing any.
    var petals = load("petals"), earned = garden(copy.petals), ours = shop(load("shop")), theirShop = shop(copy.shop), fresh = Object.keys(theirShop.own).filter(function (id) { return !ours.own.hasOwnProperty(id); });
    if (!isPlain(petals)) petals = {};
    Object.keys(earned).forEach(function (d) { if (!(petals[d] >= earned[d])) petals[d] = Math.min(daily.MOST || 8, earned[d]); });
    if (fresh.length) {
      var left = Math.max(0, (window.SHOP ? window.SHOP.sum(petals, here) : 0) - total(ours.own));
      if (none(ours.own)) ours.use = theirShop.use; // what's out here stays as it is
      fresh.forEach(function (id) { ours.own[id] = Math.min(left, theirShop.own[id]); left -= ours.own[id]; });
      put.shop = ours;
    }
    // Today's list always has today's date, or daily.js would take an older day's flower back out.
    var done = load("finished"), urls = isPlain(done) && done.day === today ? done : {};
    function both(a, b) { return addresses(a).concat(b).filter(function (u, i, all) { return all.indexOf(u) === i; }); }
    put.finished = { day: today, urls: both(urls.urls, copy.finished.urls), opened: both(urls.opened, copy.finished.opened) };
    if (!none(earned) || put.finished.urls.length) put.petals = petals; // the list just above can earn some, and Undo has to know what there was

    // Puzzles someone added, once each. Two with one name would share a heart, so the newcomer gets a number.
    var mine = load("added"), renamed = {}, app = window.APP && window.APP.puzzles || [];
    mine = Array.isArray(mine) ? mine : [];
    copy.added.forEach(function (p) {
      var known = app.concat(mine).filter(function (m) { return m && m.url === p[1]; })[0], name = p[0], n = 2;
      function taken(m) { return m && m.name === name; }
      if (!known) {
        while (app.concat(mine).some(taken)) name = p[0] + " " + n++;
        known = { name: name, url: p[1], picture: "🧩", time: site(p[1]), about: "Added by you." };
        mine = mine.concat(known);
      }
      renamed[p[0]] = known.name;
    });
    if (copy.added.length) put.added = mine;
    var hearts = load("favorites");
    hearts = Array.isArray(hearts) ? hearts : [];
    if (copy.favorites.length) put.favorites = hearts.concat(copy.favorites.map(function (n) { return Object.prototype.hasOwnProperty.call(renamed, n) ? renamed[n] : n; }))
      .filter(function (n, i, all) { return all.indexOf(n) === i; });

    // A name or a choice made here stays.
    if (copy.name && !load("name")) put.name = copy.name;
    ["animations", "colors"].forEach(function (k) { if (copy[k] !== undefined && load(k) === null) put[k] = copy[k]; });
    if (copy.sudoku && load("sudoku-level") === null) put["sudoku-level"] = copy.sudoku;
    put.welcomed = true;

    Object.keys(copy.games).forEach(function (key) {
      var state = copy.games[key], now = mineOf(key);
      if (key === "jigsaw" && now) { // each picture on its own, and the finished ones here stay too
        var all = load(key).games, table = load(key);
        Object.keys(state.games).forEach(function (k) { if (theirs || !now.games[k]) all[k] = state.games[k]; });
        if (theirs) { table.picture = state.picture; table.count = state.count; table.day = state.day; }
        table.games = all;
        put[key] = table;
      } else if (theirs || !now) put[key] = state;
    });

    // All of it or none of it: if the device runs out of room halfway, everything goes back.
    var before = {};
    function back() {
      Object.keys(before).forEach(function (k) { if (before[k] !== null) return; localStorage.removeItem(k); });
      Object.keys(before).forEach(function (k) { if (before[k] !== null) localStorage.setItem(k, before[k]); });
    }
    try {
      Object.keys(put).forEach(function (k) { before[k] = localStorage.getItem(k); });
      Object.keys(put).forEach(function (k) { localStorage.setItem(k, JSON.stringify(put[k])); });
    } catch (e) {
      try { back(); } catch (e2) {}
      return null;
    }
    return back;
  }

  // ---- To and from text ----
  function checksum(bytes) { // FNV-1a
    var h = 0x811c9dc5;
    for (var i = 0; i < bytes.length; i++) h = Math.imul(h ^ bytes[i], 0x01000193);
    return [h >>> 24, h >>> 16 & 255, h >>> 8 & 255, h & 255];
  }
  function toText(kind, bytes) {
    var all = checksum(bytes).concat([].slice.call(bytes)), raw = "";
    all.forEach(function (b) { raw += String.fromCharCode(b); });
    var text = btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    // An iPhone's Messages cuts a link that goes on for more than about 300 letters without a dash, so there's one after every hundred.
    text = text.replace(/.{100}/g, "$&-");
    return VERSION + kind + ("000" + text.length.toString(36)).slice(-4) + text;
  }
  function pack(copy) {
    var plain = new TextEncoder().encode(JSON.stringify(copy));
    if (!window.CompressionStream) return Promise.resolve(toText("p", plain)); // an older device sends a longer one
    var squeezed = new Blob([plain]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    return new Response(squeezed).arrayBuffer().then(function (b) { return toText("z", new Uint8Array(b)); }, function () { return toText("p", plain); });
  }

  // Undoes "deflate". Written out because the older devices this is for can't do it themselves, and so it can stop at MOST.
  function inflate(input) {
    var out = [], at = 0, bit = 0;
    function bits(n) {
      var v = 0;
      for (var i = 0; i < n; i++) {
        if (at >= input.length) throw new Error("cut off");
        v |= (input[at] >> bit & 1) << i;
        if (++bit === 8) { bit = 0; at++; }
      }
      return v;
    }
    function table(lengths) {
      var count = [], start = [0, 0], symbols = [], i;
      for (i = 0; i < 16; i++) count.push(0);
      lengths.forEach(function (l) { count[l]++; });
      count[0] = 0;
      for (i = 1; i < 15; i++) start[i + 1] = start[i] + count[i];
      lengths.forEach(function (l, s) { if (l) symbols[start[l]++] = s; });
      return { count: count, symbols: symbols };
    }
    function next(t) {
      var code = 0, first = 0, index = 0;
      for (var l = 1; l < 16; l++) {
        code |= bits(1);
        if (code - first < t.count[l]) return t.symbols[index + code - first];
        index += t.count[l];
        first = first + t.count[l] << 1;
        code <<= 1;
      }
      throw new Error("not a code");
    }
    function push(b) { if (out.push(b) > MOST) throw new Error("too big"); }
    function repeat(n, v) { var a = []; while (n--) a.push(v); return a; }
    var BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
    var MORE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
    var FAR = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
    var last, type;
    do {
      last = bits(1);
      type = bits(2);
      if (type === 3) throw new Error("not a block");
      if (!type) {
        if (bit) { bit = 0; at++; }
        var long = bits(16);
        if ((bits(16) ^ 65535) !== long) throw new Error("not a length");
        while (long--) push(bits(8));
        continue;
      }
      var codes, distances;
      if (type === 1) {
        codes = table(repeat(144, 8).concat(repeat(112, 9), repeat(24, 7), repeat(8, 8)));
        distances = table(repeat(30, 5));
      } else {
        var many = bits(5) + 257, far = bits(5) + 1, given = bits(4) + 4, small = repeat(19, 0), all = [];
        for (var i = 0; i < given; i++) small[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = bits(3);
        small = table(small);
        while (all.length < many + far) {
          var s = next(small);
          if (s < 16) all.push(s);
          else all = all.concat(s === 16 ? repeat(3 + bits(2), all[all.length - 1] || 0) : repeat(s === 17 ? 3 + bits(3) : 11 + bits(7), 0));
        }
        codes = table(all.slice(0, many));
        distances = table(all.slice(many, many + far));
      }
      for (;;) {
        var c = next(codes);
        if (c === 256) break;
        if (c < 256) { push(c); continue; }
        if (c > 285) throw new Error("not a length");
        var length = BASE[c - 257] + bits(MORE[c - 257]), d = next(distances);
        if (d > 29) throw new Error("not a distance");
        var from = out.length - FAR[d] - bits(d < 2 ? 0 : (d >> 1) - 1);
        if (from < 0) throw new Error("too far back");
        while (length--) push(out[from++]);
      }
    } while (!last);
    return new Uint8Array(out);
  }

  // The copy in a link, or in a whole message pasted around one. Throws "none", "part" (some is missing) or "newer".
  function unpack(text) {
    text = String(text).slice(0, LONGEST * 2);
    var found = /#(\d+)([a-z])([0-9a-z]{4})([\s\S]*)/.exec(text) || /^\s*(\d+)([a-z])([0-9a-z]{4})([\s\S]*)/.exec(text);
    if (!found) throw new Error("none");
    if (Number(found[1]) > Number(VERSION)) throw new Error("newer");
    // Mail can break a long link into lines, and there may be other words after it.
    var long = parseInt(found[3], 36), body = found[4].replace(/[\s>]+/g, "").slice(0, long);
    if (long > LONGEST || !/^[zp]$/.test(found[2])) throw new Error("none");
    if (body.length < long || !/^[\w-]*$/.test(body)) throw new Error("part");
    body = body.replace(/(.{100})-/g, "$1");
    try {
      var raw = atob(body.replace(/-/g, "+").replace(/_/g, "/")), bytes = new Uint8Array(raw.length);
      for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
      var data = bytes.slice(4);
      if (checksum(data).join() !== [].slice.call(bytes, 0, 4).join()) throw new Error("part");
      var copy = JSON.parse(new TextDecoder().decode(found[2] === "z" ? inflate(data) : data));
      if (!isPlain(copy)) throw new Error("part");
      return clean(copy);
    } catch (e) { throw new Error("part"); }
  }

  return { GAMES: GAMES, nameOf: nameOf, collect: collect, isEmpty: isEmpty, describe: describe, clashes: clashes, merge: merge, pack: pack, unpack: unpack };
})();
