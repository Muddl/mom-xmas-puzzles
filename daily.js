// Shared by our own games: the same puzzle for everyone each day, the note when it's finished, and sharing how it went.
(function () {
  "use strict";
  var now = new Date();
  function dayNumber(d) { return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); }
  var today = dayNumber(now);

  // What was finished today, by address, such as "jigsaw.html". The home page reads this too.
  function record() {
    try {
      var saved = JSON.parse(localStorage.getItem("finished"));
      if (saved && saved.day === today && saved.urls) return saved;
    } catch (e) {}
    return { day: today, urls: [] };
  }
  function done(url) { return record().urls.indexOf(url) >= 0; }
  function finish(url) {
    var all = record();
    if (all.urls.indexOf(url) < 0) all.urls.push(url);
    try { localStorage.setItem("finished", JSON.stringify(all)); } catch (e) {}
    var before = petalsOn(today);
    plant();
    gained = petalsOn(today) - before || gained;
  }
  // Every day with something finished keeps a flower in the garden (garden.js): { 20811: 2 } means two that day.
  // "finished" only ever holds the last day the app was used, so this also runs as each page opens, before a new day replaces it.
  function plant() {
    try {
      var last = JSON.parse(localStorage.getItem("finished")), was = localStorage.getItem("garden"), all = {};
      try { all = JSON.parse(was) || {}; } catch (e) {}
      if (typeof all !== "object" || Array.isArray(all)) all = {};
      if (!last || !(last.day > 0) || !Array.isArray(last.urls)) return;
      if (last.urls.length) all[last.day] = last.urls.length;
      else delete all[last.day];
      if (JSON.stringify(all) !== (was || "{}")) localStorage.setItem("garden", JSON.stringify(all));
      earn(last);
    } catch (e) {}
  }
  // Each puzzle finished is a petal for the shop (shop-things.js), and today's three and someone's pick are two, up to MOST in a day.
  // It's counted again from the day's list every time, so nothing counts twice, and a day never goes down, so nothing is taken back.
  var MOST = 8, gained = 0;
  function petals() {
    try { var saved = JSON.parse(localStorage.getItem("petals")); return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {}; } catch (e) { return {}; }
  }
  function petalsOn(day) { return Number(petals()[day]) || 0; }
  function earn(last) {
    var three = {}, all = petals(), sum = 0;
    try { three = JSON.parse(localStorage.getItem("three")) || {}; } catch (e) {}
    // The day's own three, even after "Three more", as app.js left them. Any level of a game counts for it, once.
    var double = three.day === last.day ? [].concat(three.first || three.urls || [], three.pick || []) : [];
    last.urls.forEach(function (url) {
      var at = double.map(plain).indexOf(plain(url));
      sum += at < 0 ? 1 : 2;
      if (at >= 0) double = double.filter(function (u) { return plain(u) !== plain(url); });
    });
    sum = Math.min(MOST, sum);
    if (!(sum > petalsOn(last.day))) return;
    all[last.day] = sum;
    localStorage.setItem("petals", JSON.stringify(all));
  }
  function plain(url) { return String(url).split("?level=")[0]; }
  plant();

  // The games someone has finished at least once. Their pages leave out the line about how to play, which How to play still has, and
  // say "Today’s garden" with no more to it. "knows" on the page does that, in styles.css and in each game's own line about the day.
  var page = document.documentElement;
  function gameOf(url) { // every level, and either way of turning the cards, is the same game to someone who knows it
    var game = /[?&]game=\w+/.exec(url);
    return String(url).split(/[?#]/)[0] + (game ? "?" + game[0].slice(1) : "");
  }
  function known() {
    try { var saved = JSON.parse(localStorage.getItem("known")); return Array.isArray(saved) ? saved : []; } catch (e) { return []; }
  }
  function learn(url) {
    var all = known(), game = gameOf(url);
    if (all.indexOf(game) >= 0) return;
    try { localStorage.setItem("known", JSON.stringify(all.concat(game))); } catch (e) {}
  }
  function quieten() {
    var here = gameOf(location.pathname.split("/").pop() + location.search);
    if (document.querySelector("header .day") && known().indexOf(here) >= 0) page.classList.add("knows");
  }
  quieten();

  // Random numbers that come out the same on every device for the same seed.
  function from(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // What comes down with the confetti: a holiday's own drawings, or snowflakes at Christmas. A day of remembrance, which has no greeting, has none.
  var FLAKE = '<g fill="none" stroke="#5F93A8" stroke-width="3.6" stroke-linecap="round">' + [0, 60, 120, 180, 240, 300].map(function (n) { return '<path transform="rotate(' + n + ' 24 24)" d="M24 24V4M18 7l6 6 6-6"/>'; }).join("") + "</g>";
  // What can be had for the confetti in the shop. Each has a few colors of the same drawing.
  function leaf(c, vein) { return '<g fill="none" stroke-linecap="round"><path d="M24 4c13 8 16 22 0 34C8 26 11 12 24 4z" fill="' + c + '"/><path d="M24 12v32M24 22l6-5M24 22l-6-5M24 31l7-6M24 31l-7-6" stroke="' + vein + '" stroke-width="2.4"/></g>'; }
  function heart(c) { return '<path d="M24 42S5 30 5 17.500A10 10 0 0 1 24 13a10 10 0 0 1 19 4.500C43 30 24 42 24 42z" fill="' + c + '"/>'; }
  function star(c) { return '<path d="M24 4l6 13.500 14.500 1.500-10.900 9.800 3.100 14.500L24 35.800l-12.700 7.500 3.100-14.500L3.500 19 18 17.500z" fill="' + c + '" stroke="' + c + '" stroke-width="2" stroke-linejoin="round"/>'; }
  function blossom(c) { return [0, 72, 144, 216, 288].map(function (n) { return '<path transform="rotate(' + n + ' 24 25)" d="M24 25C14 20 14 8 20 5l4 4 4-4c6 3 6 15-4 20z" fill="' + c + '" stroke="#C97A8A" stroke-width="1.2"/>'; }).join("") + '<circle cx="24" cy="25" r="4" fill="#D9A441"/>'; }
  function balloon(c) { return '<path d="M24 38c-3 3 3 5 0 9" fill="none" stroke="#6B4E3D" stroke-width="2" stroke-linecap="round"/><path d="M24 3c9 0 14 6 14 14 0 9-7 18-14 18s-14-9-14-18C10 9 15 3 24 3zM20 39l4-5 4 5z" fill="' + c + '"/><path d="M16 16c0-4 2-6 5-7" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.6" stroke-linecap="round"/>'; }
  function butterfly(c, low) { return '<path d="M23 24C18 7 4 6 5 16c1 8 9 10 18 8zM25 24C30 7 44 6 43 16c-1 8-9 10-18 8z" fill="' + c + '"/><path d="M23 25c-10-1-14 5-11 11 3 7 11 2 11-11zM25 25c10-1 14 5 11 11-3 7-11 2-11-11z" fill="' + low + '"/><path d="M24 15v23M24 15l-4-7M24 15l4-7" fill="none" stroke="#43291D" stroke-width="2.6" stroke-linecap="round"/>'; }
  var CONFETTI = {
    stars: [star("#D9A441"), star("#EDC06A"), star("#C4862B")],
    blossoms: [blossom("#F2B8C0"), blossom("#E89AAA"), blossom("#F8D9DA")],
    balloons: [balloon("#C94F63"), balloon("#E3B24A"), balloon("#4C86B8")],
    hearts: [heart("#C94F63"), heart("#E8A0A0"), heart("#A8375A")],
    leaves: [leaf("#C9733F", "#7E3F1C"), leaf("#D9A441", "#8A5A12"), leaf("#A8452F", "#5E2014")],
    butterflies: [butterfly("#D9744C", "#EDC06A"), butterfly("#4C86B8", "#9CC4DE"), butterfly("#9A7BC2", "#D3BBE6")]
  };
  function treats() {
    var chosen = null, holiday = window.holiday;
    try { chosen = JSON.parse(localStorage.getItem("shop")).use.filter(function (id) { return CONFETTI.hasOwnProperty(id); })[0]; } catch (e) {}
    if (chosen) return CONFETTI[chosen];
    if (holiday && holiday.greeting && window.holidayArt) return holiday.art.filter(function (name) { return name !== "flag"; }).map(window.holidayArt).filter(Boolean); // the flag never falls
    return document.documentElement.classList.contains("christmas") ? [FLAKE] : [];
  }
  // One firework: sparks fly out from a spot, and fade.
  function firework(x, y, color, delay) {
    for (var i = 0; i < 16; i++) {
      var spark = document.createElement("i"), turn = i / 16 * 2 * Math.PI, far = i % 2 ? 62 : 104;
      spark.className = "confetti spark";
      spark.setAttribute("aria-hidden", "true");
      spark.style.cssText = "position:fixed;z-index:200;pointer-events:none;left:" + x + "%;top:" + y + "%;width:9px;height:9px;border-radius:9px;background:" + color;
      document.body.appendChild(spark);
      var there = Math.round(Math.cos(turn) * far) + "px,", down = Math.round(Math.sin(turn) * far);
      spark.animate([{ transform: "scale(.4)", opacity: 0 }, { opacity: 1, offset: .08 }, { transform: "translate(" + there + down + "px) scale(1)", opacity: 1, offset: .6, easing: "ease-in" },
        { transform: "translate(" + there + (down + 34) + "px) scale(.2)", opacity: 0 }], { duration: 1500, delay: delay, easing: "cubic-bezier(.1,.7,.3,1)", fill: "both" }).onfinish = spark.remove.bind(spark);
    }
  }

  // A handful of confetti. Its look is set here, so it works even beside a stylesheet saved before an update.
  function celebrate() {
    var words = document.querySelector(".note-done"), still = document.documentElement.classList.contains("still");
    if (words) words.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
    if (still || !document.body.animate) return;
    var falling = treats(), colors = ["#D9A441", "#AE2F2A", "#5E8262", "#B9532F", "#F3D9A6"];
    for (var i = 0; i < 36; i++) {
      var bit = document.createElement("i"), wide = 7 + i % 4 * 2;
      bit.className = "confetti";
      bit.setAttribute("aria-hidden", "true");
      bit.style.cssText = "position:fixed;z-index:200;top:-20px;pointer-events:none;left:" + (i * 29 + 3) % 100 + "%;width:" + wide +
        "px;height:" + (i % 3 ? wide * 1.6 : wide) + "px;border-radius:" + (i % 3 ? 2 : 9) + "px;background:" + colors[i % 5];
      if (falling.length && i % 3 === 0) {
        bit.innerHTML = '<svg viewBox="0 0 48 48" width="100%" height="100%">' + falling[i / 3 % falling.length] + "</svg>";
        bit.style.width = bit.style.height = "30px";
        bit.style.background = "none";
      }
      document.body.appendChild(bit);
      bit.animate([{ transform: "none", opacity: 1 }, { opacity: 1, offset: .75 },
        { transform: "translate(" + (i % 7 - 3) * 22 + "px," + (innerHeight * .75 + i % 5 * 40) + "px) rotate(" + (i % 2 ? 540 : -620) + "deg)", opacity: 0 }],
        { duration: 1900 + i % 6 * 260, delay: i % 9 * 70, easing: "cubic-bezier(.2,.5,.5,1)", fill: "both" }).onfinish = bit.remove.bind(bit);
    }
    if (window.holiday && window.holiday.fireworks) [[26, 24], [74, 34], [48, 16]].forEach(function (at, n) { firework(at[0], at[1], ["#C93B4E", "#E3B24A", "#4F7CA6"][n], 200 + n * 480); });
  }

  // Small movements, the same in every game, and off with the animations switch: "pop" when something fits, "shake" when it
  // doesn't, "drop" to arrive and "flip" to turn over.
  var STEPS = {
    pop: [{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }],
    shake: [0, -5, 5, -3, 0].map(function (x) { return { transform: "translateX(" + x + "px)" }; }),
    drop: [{ transform: "translateY(-10px)", opacity: 0 }, { transform: "none", opacity: 1 }],
    nod: [0, 3.5, 0, 2, 0].map(function (y) { return { transform: "translateY(" + y + "px)" }; }),
    flip: [{ transform: "scaleY(1)" }, { transform: "scaleY(.1)" }, { transform: "scaleY(1)" }]
  };
  function move(thing, how, delay) {
    if (!thing || !thing.animate || document.documentElement.classList.contains("still")) return;
    thing.animate(STEPS[how], { duration: how === "nod" ? 420 : how === "shake" ? 320 : 260, delay: delay || 0, easing: "ease-out", fill: "backwards" });
  }
  function moveAll(things, how, apart) {
    [].forEach.call(things, function (t, i) { move(t, how, i * (apart || 30)); });
  }

  // For the last move of a puzzle: everything on the board gives a little hop, spreading out from where that move was.
  function ripple(things, from) {
    things = [].slice.call(things);
    if (!from || !things.length || document.documentElement.classList.contains("still")) return;
    function middle(thing) { var b = thing.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }
    var start = middle(from), far = things.map(function (t) { var m = middle(t); return Math.sqrt(Math.pow(m[0] - start[0], 2) + Math.pow(m[1] - start[1], 2)); });
    var most = Math.max.apply(null, far) || 1;
    things.forEach(function (t, i) { move(t, "pop", far[i] / most * 480); });
  }

  // A little ring of petals and dots that opens out from something and is gone: a word found, a pair matched. For a moment that's
  // surely right, never for one that would give an answer away. Its look is set here, so it works beside an older stylesheet.
  function sparkle(thing, delay) {
    if (!thing || !document.body.animate || document.documentElement.classList.contains("still")) return;
    setTimeout(function () {
      var box = thing.getBoundingClientRect(), many = box.width > 140 ? 14 : 10;
      if (!box.width || box.bottom < 0 || box.top > innerHeight) return;
      for (var i = 0; i < many; i++) {
        var bit = document.createElement("i"), turn = (i + .5) / many * 2 * Math.PI, x = Math.cos(turn), y = Math.sin(turn), edge = .47 / Math.max(Math.abs(x), Math.abs(y)), far = i % 2 ? 17 : 27, long = i % 2 ? 8 : 14;
        bit.className = "sparkle";
        bit.setAttribute("aria-hidden", "true");
        bit.style.cssText = "position:fixed;z-index:200;pointer-events:none;width:8px;height:" + long + "px;margin:" + -long / 2 + "px -4px;border-radius:" + (i % 2 ? "50%" : "50% 50% 50% 50%/70% 70% 30% 30%") +
          ";left:" + (box.left + box.width / 2 + x * edge * box.width) + "px;top:" + (box.top + box.height / 2 + y * edge * box.height) + "px;background:var(--" + ["ochre", "terracotta", "sage"][i % 3] + ")";
        document.body.appendChild(bit);
        var lean = " rotate(" + (turn * 180 / Math.PI + 90) + "deg) ";
        bit.animate([{ transform: lean + "scale(.2)", opacity: 0 }, { transform: "translate(" + x * far * .8 + "px," + y * far * .8 + "px)" + lean + "scale(1)", opacity: 1, offset: .45, easing: "ease-in" },
          { transform: "translate(" + x * far + "px," + y * far + "px)" + lean + "scale(.3)", opacity: 0 }], { duration: 700, easing: "ease-out", fill: "both" }).onfinish = bit.remove.bind(bit);
      }
    }, delay || 0);
  }

  function share(words, button) {
    if (navigator.share) return navigator.share({ text: words }).catch(function () {});
    var label = button.textContent;
    navigator.clipboard.writeText(words).then(function () {
      button.textContent = "Copied";
      setTimeout(function () { button.textContent = label; }, 2500);
    }, function () {});
  }

  // One of our own games to go on to: another kind, not finished today, and right for the time of year. Null once they're all done.
  function another(url) {
    var app = window.APP, christmas = document.documentElement.classList.contains("christmas"), file = url.split("?")[0];
    var all = record().urls.map(function (u) { return String(u).split("?level=")[0]; }); // any level of a game counts for it
    var ours = (app && app.puzzles || []).filter(function (p) { return !/^https?:/i.test(p.url) && p.daily !== false && (p.christmas === undefined || p.christmas === christmas); });
    var here = ours.filter(function (p) { return p.url === url; })[0] || ours.filter(function (p) { return p.url.split("?")[0] === file; })[0];
    var left = ours.filter(function (p) { return p !== here && p.url !== url && all.indexOf(p.url) < 0; });
    var other = left.filter(function (p) { return !here || p.group !== here.group; });
    if (other.length) left = other;
    if (!left.length) return null;
    // First the rest of today's three, from the home page (app.js).
    var three = {};
    try { three = JSON.parse(localStorage.getItem("three")) || {}; } catch (e) {}
    var rest = three.day === today && Array.isArray(three.urls) ? three.urls.filter(function (u) { return u !== url && all.indexOf(u) < 0; }) : [];
    rest = ours.filter(function (p) { return rest.indexOf(p.url) >= 0; }).sort(function (a, b) { return rest.indexOf(a.url) - rest.indexOf(b.url); });
    var p = rest[0] || left[(today + all.length * 5) % left.length], hunt = p.url === "seek.html" && window.huntOn && window.huntOn(now);
    return { url: p.url, name: hunt ? hunt[0] : p.name };
  }

  // Fills box with the note for a finished game.
  // what: { game: "Solitaire", url, title: "You won!", today: true for the day's own puzzle, result: ["one line", "another"], shareFirst: true to keep that button the big one }
  function note(box, what) {
    var who = window.APP && window.APP.name, christmas = document.documentElement.classList.contains("christmas"), holiday = window.holiday;
    var wish = holiday && holiday.today && holiday.greeting || (!christmas ? "Well done" : now.getMonth() ? "Merry Christmas" : "Happy New Year");
    var words = document.createElement("div");
    words.className = "note-done";
    words.innerHTML = '<svg viewBox="0 0 48 48" width="56" height="56" aria-hidden="true"><path d="M24 2.5l5.2 5 7-1.6 2 6.9 6.9 2-1.6 7 5 5.2-5 5.2 1.6 7-6.9 2-2 6.9-7-1.6-5.2 5-5.2-5-7 1.6-2-6.9-6.9-2 1.6-7-5-5.2 5-5.2-1.6-7 6.9-2 2-6.9 7 1.6z" transform="translate(1.2 -1) scale(.95)" fill="#D9A441"/><path class="tick" pathLength="1" d="M15.5 25l6 6L33 18.5" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg><strong></strong><span></span>';
    words.querySelector("strong").textContent = what.title + " " + wish + (who ? ", " + who : "") + ".";
    words.querySelector("span").textContent = what.today ? "That was today’s, the same one everyone gets. A new one comes tomorrow." : "That was an extra one.";
    if (gained && what.today) {
      var got = document.createElement("span");
      got.className = "earned";
      got.textContent = "You earned " + (gained === 1 ? "1 petal" : gained + " petals") + " for the shop.";
      words.appendChild(got);
      words.classList.add("earning"); // a smaller badge, so the note is no taller than without this line
    }
    var button = document.createElement("button");
    button.type = "button";
    button.className = "play";
    button.textContent = "Share how it went";
    button.addEventListener("click", function () {
      var date = now.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      share([what.game + (what.today ? ", " + date : "")].concat(what.result, new URL(what.url, location.href).href).join("\n"), button);
    });
    words.appendChild(button);
    var next = another(what.url);
    if (next) { // going on comes first, unless the game says that sharing does
      var link = document.createElement("a");
      link.className = "onward " + (what.shareFirst ? "quiet" : "play");
      link.href = next.url;
      link.textContent = "Next: " + next.name;
      if (what.shareFirst) words.appendChild(link);
      else {
        button.className = "quiet";
        words.insertBefore(link, button);
      }
    }
    box.textContent = "";
    box.appendChild(words);
    learn(what.url);
  }

  // The second touch of a double tap on the last move, or on "Next question", lands on whatever has come under the finger.
  // It mustn't press one of these, which leave the game or answer a question.
  var last = null;
  document.addEventListener("click", function (e) {
    var it = e.target.closest && e.target.closest("a,button"), before = last;
    last = { it: it, at: e.timeStamp, x: e.clientX, y: e.clientY };
    if (it && it.matches("#next,#new")) quieten(); // not as a game ends, when the page would jump, but with the next one
    if (!e.detail || !it || !before || it === before.it || (before.it && before.it.closest(".note-done")) || e.timeStamp - before.at > 400 || Math.abs(e.clientX - before.x) > 30 || Math.abs(e.clientY - before.y) > 30) return;
    if (!it.matches("#next,#new,.note-done a,.note-done button,#answers button")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);

  // Brings something a hint points to into sight, on a small screen or with large text.
  function reveal(thing) {
    var box = thing.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= innerHeight) return;
    thing.style.scrollMargin = "1rem";
    thing.scrollIntoView({ block: "nearest", behavior: document.documentElement.classList.contains("still") ? "auto" : "smooth" });
  }

  // Everything on a page is saved as it happens, so starting it again is safe. It does that when the page has stayed open
  // overnight, as a Home Screen app can, and when the same game has been played in another tab, or in a newer copy of the page
  // before swiping back to this one. Otherwise this one would save its older game over the newer. The home page just looks again.
  function kept() { try { return JSON.stringify(localStorage); } catch (e) { return ""; } }
  var left = null, home = !!document.getElementById("today");
  function leave() { left = kept(); }
  function back() {
    if (dayNumber(new Date()) !== today || !home && left !== null && left !== kept()) location.reload();
    left = null;
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden) leave(); else back(); });
  addEventListener("pagehide", leave);
  addEventListener("pageshow", function (e) { if (e.persisted) back(); });

  window.daily = { today: today, from: from, done: done, finish: finish, plant: plant, CONFETTI: CONFETTI, MOST: MOST, celebrate: celebrate, note: note, move: move, moveAll: moveAll, sparkle: sparkle, ripple: ripple, reveal: reveal };
})();
