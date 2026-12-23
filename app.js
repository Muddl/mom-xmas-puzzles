(function () {
  "use strict";

  // Keep working (offline, and full-screen from the Home Screen).
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(function () {});

  var app = window.APP;
  // If puzzles.js has a typo, the friendly message already in the page stays put.
  if (!app || !Array.isArray(app.puzzles) || !app.puzzles.length) return;

  var $ = function (id) { return document.getElementById(id); };
  var puzzles = app.puzzles;

  // Remember things on this phone; fall back to memory if storage is blocked.
  var memory = {};
  function load(key, fallback) {
    try {
      var saved = localStorage.getItem(key);
      return saved === null ? fallback : JSON.parse(saved);
    } catch (e) { return key in memory ? memory[key] : fallback; }
  }
  function save(key, value) {
    memory[key] = value;
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function link(p, className) {
    var a = el("a", className);
    a.href = p.url;
    a.target = "_blank";
    a.rel = "noopener";
    return a;
  }
  function details(p, tag) {
    var parts = [el(tag, "about", p.about), el(tag, "meta", p.time + " · " + p.level)];
    if (p.tip) parts.push(el(tag, "tip", p.tip));
    return parts;
  }

  var groups = [];
  puzzles.forEach(function (p) { if (groups.indexOf(p.group) < 0) groups.push(p.group); });

  // Take one from each group in turn, so the kind of puzzle changes from day to day.
  function rotation() {
    var piles = groups.map(function (g) {
      return puzzles.filter(function (p) { return p.group === g && p.daily !== false; });
    });
    var order = [];
    for (var i = 0; piles.some(function (pile) { return i < pile.length; }); i++) {
      piles.forEach(function (pile) { if (pile[i]) order.push(pile[i]); });
    }
    return order.length ? order : puzzles;
  }
  var order = rotation();
  var skipped = 0;
  var shownDay = null;

  function dayNumber(d) {
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  }

  function monthDay(d) {
    return ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }

  function isChristmasSeason(d) {
    var look = app.christmasLook, day = monthDay(d);
    if (!look) return false;
    return look.from <= look.to ? day >= look.from && day <= look.to
                                : day >= look.from || day <= look.to; // runs past New Year
  }

  function startIndex(d) {
    var special = (app.specialDays || {})[monthDay(d)];
    for (var i = 0; i < order.length; i++) if (order[i].name === special) return i;
    return dayNumber(d) % order.length;
  }

  function showToday() {
    var now = new Date();
    var hour = now.getHours();
    var part = hour < 4 || hour >= 17 ? "Good\u00a0evening" : hour < 12 ? "Good\u00a0morning" : "Good\u00a0afternoon";
    if ((app.merryChristmas || []).indexOf(monthDay(now)) >= 0) part = "Merry\u00a0Christmas";
    document.documentElement.classList.toggle("christmas", isChristmasSeason(now));
    $("greeting").textContent = part + ", " + (app.name || "Mom");
    $("welcome").textContent = app.welcome || "";

    if (shownDay !== dayNumber(now)) { shownDay = dayNumber(now); skipped = 0; }
    var p = order[(startIndex(now) + skipped) % order.length];
    var box = $("today");
    box.textContent = "";
    box.appendChild(el("h3", "", p.name));
    details(p, "p").forEach(function (n) { box.appendChild(n); });
    var play = link(p, "play");
    play.textContent = "Play " + p.name;
    box.appendChild(play);
    $("another").hidden = order.length < 2;
  }

  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3.5 15.4 3.5 9.2A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.5 2.4c0 6.2-8.5 11.3-8.5 11.3z"/></svg>';

  function row(p, favorites) {
    var li = el("li");
    var a = link(p);
    a.appendChild(el("span", "name", p.name));
    details(p, "span").forEach(function (n) { a.appendChild(n); });
    var heart = el("button", "heart");
    heart.type = "button";
    heart.innerHTML = HEART;
    heart.setAttribute("aria-label", "Favorite " + p.name);
    heart.setAttribute("aria-pressed", String(favorites.indexOf(p.name) >= 0));
    heart.addEventListener("click", function () { toggle(p.name, heart); });
    li.appendChild(a);
    li.appendChild(heart);
    return li;
  }

  function section(title, items, favorites) {
    var s = el("section", "group");
    s.appendChild(el("h2", "", title));
    if (items.length) {
      var ul = el("ul");
      items.forEach(function (p) { ul.appendChild(row(p, favorites)); });
      s.appendChild(ul);
    } else {
      s.appendChild(el("p", "hint", "Tap the heart beside a puzzle you like, and it will wait for you here."));
    }
    return s;
  }

  function showLists() {
    var favorites = load("favorites", []);
    var box = $("lists");
    box.textContent = "";
    box.appendChild(section("Your favorites", puzzles.filter(function (p) {
      return favorites.indexOf(p.name) >= 0;
    }), favorites));
    groups.forEach(function (g) {
      box.appendChild(section(g, puzzles.filter(function (p) { return p.group === g; }), favorites));
    });
  }

  function toggle(name, button) {
    var favorites = load("favorites", []);
    var at = favorites.indexOf(name);
    if (at < 0) favorites.push(name); else favorites.splice(at, 1);
    save("favorites", favorites);
    // The favorites list above grows or shrinks; keep what she tapped under her finger.
    var inFavorites = $("lists").firstChild.contains(button);
    var before = button.getBoundingClientRect().top;
    showLists();
    var label = "Favorite " + name;
    var matches = Array.prototype.filter.call(document.querySelectorAll(".heart"), function (b) {
      return b.getAttribute("aria-label") === label;
    });
    var same = matches[matches.length - 1];
    if (!inFavorites) window.scrollBy(0, same.getBoundingClientRect().top - before);
    same.focus({ preventScroll: true });
  }

  $("another").addEventListener("click", function () { skipped++; showToday(); });

  // The "keep this on your phone" steps: only on iPhone/iPad, only until it is installed.
  var isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var installed = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  $("install").hidden = !(isApple && !installed && !load("installDone", false));
  $("install-done").addEventListener("click", function () {
    save("installDone", true);
    $("install").hidden = true;
  });

  // A Home Screen app can stay open for days, so freshen up when she comes back.
  document.addEventListener("visibilitychange", function () { if (!document.hidden) showToday(); });

  showToday();
  showLists();
})();
