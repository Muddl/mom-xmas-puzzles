(function () {
  "use strict";

  // Keep working (offline, and full-screen from the Home Screen).
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(function () {});

  var app = window.APP;
  function ready() { document.documentElement.classList.remove("waiting"); }
  // If puzzles.js has a typo, the friendly message already in the page stays put.
  if (!app || !Array.isArray(app.puzzles) || !app.puzzles.length) return ready();

  var $ = function (id) { return document.getElementById(id); };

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
    if (/^https?:/.test(p.url)) { // our own puzzles open right here
      a.target = "_blank";
      a.rel = "noopener";
    }
    return a;
  }
  function details(p, tag) {
    var parts = [el(tag, "about", p.about), el(tag, "meta", p.time + (p.level ? " · " + p.level : ""))];
    if (p.tip) parts.push(el(tag, "tip", p.tip));
    return parts;
  }

  // Christmas puzzles are only offered while the Christmas look is on.
  var puzzles = [], groups = [], order = [];
  function choosePuzzles(christmas) {
    puzzles = app.puzzles.filter(function (p) { return christmas || !p.christmas; });
    groups = [];
    puzzles.forEach(function (p) { if (groups.indexOf(p.group) < 0) groups.push(p.group); });
    order = rotation();
  }

  // Take one from each group in turn, so the kind of puzzle changes from day to day.
  function rotation() {
    var piles = groups.map(function (g) {
      return puzzles.filter(function (p) { return p.group === g && p.daily !== false; });
    });
    var mixed = [];
    for (var i = 0; piles.some(function (pile) { return i < pile.length; }); i++) {
      piles.forEach(function (pile) { if (pile[i]) mixed.push(pile[i]); });
    }
    return mixed.length ? mixed : puzzles;
  }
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
    $("greeting").textContent = part + ", " + (app.name || "you");

    if (shownDay !== dayNumber(now)) {
      shownDay = dayNumber(now);
      skipped = 0;
      var christmas = isChristmasSeason(now);
      document.documentElement.classList.toggle("christmas", christmas);
      document.querySelector('link[rel="icon"]').href = "icons/tab-" + (christmas ? "christmas" : "everyday") + ".png";
      choosePuzzles(christmas);
      showTiles();
    }
    var p = order[(startIndex(now) + skipped) % order.length];
    var box = $("today");
    box.textContent = "";
    box.appendChild(window.drawPicture(p.picture));
    box.appendChild(el("h3", "", p.name));
    details(p, "p").forEach(function (n) { box.appendChild(n); });
    var play = link(p, "play");
    play.textContent = "Play " + p.name;
    box.appendChild(play);
    $("another").hidden = order.length < 2;
  }

  // ---- The sheet that slides up ----
  var sheet = $("sheet"), bar = $("sheet-bar"), whenClosed = null;

  function openSheet(title, content, onClose) {
    $("sheet-title").textContent = title;
    $("sheet-close").textContent = "Done";
    var body = $("sheet-body");
    body.textContent = "";
    content.forEach(function (node) { body.appendChild(node); });
    whenClosed = onClose;
    sheet.style.transform = "";
    if (!sheet.open) sheet.showModal();
    body.scrollTop = 0;
  }
  function closeSheet() {
    if (!sheet.open || sheet.classList.contains("closing")) return;
    sheet.style.transform = "";
    sheet.classList.add("closing");
    setTimeout(function () {
      sheet.classList.remove("closing");
      sheet.close();
    }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 230);
  }
  sheet.addEventListener("close", function () { if (whenClosed) whenClosed(); whenClosed = null; });
  sheet.addEventListener("cancel", function (e) { e.preventDefault(); closeSheet(); });
  sheet.addEventListener("click", function (e) { if (e.target === sheet) closeSheet(); }); // beside the sheet
  $("sheet-close").addEventListener("click", closeSheet);

  // Pull the top of the sheet down to put it away.
  var pull = null;
  bar.addEventListener("pointerdown", function (e) {
    if (e.target.closest("button")) return;
    pull = { from: e.clientY, by: 0 };
    bar.setPointerCapture(e.pointerId);
  });
  bar.addEventListener("pointermove", function (e) {
    if (!pull) return;
    pull.by = Math.max(0, e.clientY - pull.from);
    sheet.style.transform = "translateY(" + pull.by + "px)";
  });
  function letGo() {
    if (!pull) return;
    var far = pull.by > 90;
    pull = null;
    if (far) closeSheet(); else sheet.style.transform = "";
  }
  bar.addEventListener("pointerup", letGo);
  bar.addEventListener("pointercancel", letGo);

  // ---- The menus ----
  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3.5 15.4 3.5 9.2A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.5 2.4c0 6.2-8.5 11.3-8.5 11.3z"/></svg>';

  function row(p) {
    var li = el("li", "puzzle");
    var words = el("span"), more = el("span", "more"), info = details(p, "span");
    words.appendChild(el("span", "name", p.name));
    words.appendChild(info[1]); // time and level
    more.appendChild(info[0]);  // the sentence
    if (info[2]) more.appendChild(info[2]);
    var play = link(p, "pill");
    play.textContent = "Play";
    play.setAttribute("aria-label", "Play " + p.name);
    var heart = el("button", "heart");
    heart.type = "button";
    heart.innerHTML = HEART;
    heart.setAttribute("aria-label", "Favorite " + p.name);
    heart.setAttribute("aria-pressed", String(load("favorites", []).indexOf(p.name) >= 0));
    heart.addEventListener("click", function () {
      var favorites = load("favorites", []), at = favorites.indexOf(p.name);
      if (at < 0) favorites.push(p.name); else favorites.splice(at, 1);
      save("favorites", favorites);
      heart.setAttribute("aria-pressed", String(at < 0));
      showTiles();
    });
    [window.drawPicture(p.picture), words, play, more, heart].forEach(function (n) { li.appendChild(n); });
    return li;
  }

  function tile(title, picture, items, emptyNote) {
    var b = el("button", "tile"), words = el("span");
    b.type = "button";
    b.setAttribute("data-menu", title);
    b.setAttribute("aria-haspopup", "dialog");
    words.appendChild(el("b", "", title));
    words.appendChild(el("span", "count", items.length === 1 ? "1 puzzle" : items.length ? items.length + " puzzles" : "None yet"));
    b.appendChild(window.drawPicture(picture));
    b.appendChild(words);
    b.addEventListener("click", function () {
      var list = el("ul");
      items.forEach(function (p) { list.appendChild(row(p)); });
      openSheet(title, items.length ? [list] : [el("p", "hint", emptyNote)]);
    });
    return b;
  }

  function showTiles() {
    var favorites = load("favorites", []);
    var box = $("tiles");
    box.textContent = "";
    groups.forEach(function (g) {
      box.appendChild(tile(g, (app.groupPictures || {})[g], puzzles.filter(function (p) { return p.group === g; })));
    });
    box.appendChild(tile("Your favorites", "heart", puzzles.concat(load("added", [])).filter(function (p) {
      return favorites.indexOf(p.name) >= 0;
    }), "Tap the heart beside a puzzle you like, and it will wait for you here."));
    box.appendChild(askTile());
  }

  // ---- Asking for a puzzle, or adding one from a link ----
  function askTile() {
    var b = el("button", "tile"), words = el("span");
    b.type = "button";
    b.id = "ask";
    b.setAttribute("aria-haspopup", "dialog");
    words.appendChild(el("b", "", "Ask for a puzzle"));
    words.appendChild(el("span", "count", "Or add your own"));
    b.appendChild(window.drawPicture("pencil"));
    b.appendChild(words);
    b.addEventListener("click", showAsk);
    return b;
  }

  // The web address in what she typed, or null if it's just words.
  function findLink(text) {
    var found = /https?:\/\/\S+/i.exec(text) || /^\s*(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/\S*)?\s*$/i.exec(text);
    if (!found) return null;
    var address = found[0].trim().replace(/[.,!?)]+$/, "");
    try { return new URL(/^https?:/i.test(address) ? address : "https://" + address); } catch (e) { return null; }
  }

  function addPuzzle(url, name) {
    var known = app.puzzles.filter(function (p) { return p.url === url.href; })[0];
    if (!known) {
      var taken = function (n) { return app.puzzles.some(function (p) { return p.name === n; }); };
      var title = taken(name) ? name + " (mine)" : name;
      var added = load("added", []).filter(function (p) { return p.url !== url.href && p.name !== title; });
      known = { name: title, url: url.href, picture: "🧩", time: url.hostname.replace(/^www\./, ""), about: "Added by you." };
      save("added", added.concat(known));
    }
    var favorites = load("favorites", []);
    if (favorites.indexOf(known.name) < 0) save("favorites", favorites.concat(known.name));
    showTiles();
    return known.name;
  }

  function showAsk() {
    var helper = app.helper || "your helper";
    var form = el("form", "ask");
    var label = el("label", "", "Tell " + helper + " what you’d like, or paste a link to a puzzle you found.");
    var box = el("textarea");
    box.id = "wish";
    label.htmlFor = "wish";
    var naming = el("div", "name-it"), nameLabel = el("label", "", "What should we call it?"), name = el("input");
    name.id = "wish-name";
    name.type = "text";
    name.maxLength = 40;
    name.autocomplete = "off";
    nameLabel.htmlFor = "wish-name";
    naming.appendChild(nameLabel);
    naming.appendChild(name);
    var go = el("button", "play"), note = el("p", "note"), named = false;
    go.type = "submit";
    name.addEventListener("input", function () { named = true; });

    function refresh() {
      var url = findLink(box.value);
      naming.hidden = !url;
      if (url && !named) {
        var site = url.hostname.replace(/^www\./, "").split(".")[0];
        name.value = site.charAt(0).toUpperCase() + site.slice(1);
      }
      go.textContent = url ? "Add it to my favorites" : "Text it to " + helper;
      note.textContent = url ? "It stays on this device." : "This opens Messages with your words filled in. Just choose " + helper + " and send.";
    }
    box.addEventListener("input", refresh);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var url = findLink(box.value), wish = box.value.trim();
      if (!wish) return box.focus();
      if (!url) {
        var text = el("a");
        text.href = "sms:?&body=" + encodeURIComponent("Could you add this to my puzzles? " + wish);
        form.appendChild(text);
        text.click();
        text.remove();
        return;
      }
      var saved = addPuzzle(url, name.value.trim() || url.hostname);
      openSheet("All set", [el("p", "hint", saved + " is in your favorites now."), doneButton()]);
    });
    [label, box, naming, go, note].forEach(function (n) { form.appendChild(n); });
    refresh();
    openSheet("Ask for a puzzle", [form]);
    $("sheet-close").textContent = "Cancel"; // "Done" would sound like it sends
  }
  function doneButton() {
    var b = el("button", "play", "See my favorites");
    b.type = "button";
    b.addEventListener("click", function () { document.querySelector('[data-menu="Your favorites"]').click(); });
    return b;
  }

  // Keep the sheet above the iPhone keyboard.
  if (window.visualViewport) {
    var fit = function () {
      var v = window.visualViewport, covered = innerHeight - v.height - v.offsetTop;
      var typing = sheet.open && covered > 80 && v.scale === 1;
      sheet.style.bottom = typing ? covered + "px" : "";
      sheet.style.maxHeight = typing ? v.height - 12 + "px" : "";
    };
    window.visualViewport.addEventListener("resize", fit);
    window.visualViewport.addEventListener("scroll", fit);
  }

  $("another").addEventListener("click", function () { skipped++; showToday(); });

  // ---- Adding the app to her Home Screen ----
  // iPhones don't let a website ask to be installed, so this shows the steps for her version of iOS.
  var agent = navigator.userAgent;
  var isApple = /iPhone|iPad|iPod/.test(agent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var installed = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  var iosVersion = Number((/Version\/(\d+)/.exec(agent) || [])[1]) || 0;

  var GLYPHS = {
    lines: "M4 7h16M4 12h16M4 17h16",
    dots: "M5 12h.01M12 12h.01M19 12h.01",
    share: "M12 15V3M8 6.5 12 2.8l4 3.7M8 10H5.5v11h13V10H16",
    plus: "M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM12 8.5v7M8.5 12h7",
    check: "M5 12.5l4.5 4.5L19 7.5"
  };
  function step(html, glyph, note) {
    var li = el("li"), words = el("span");
    words.innerHTML = html + (note ? "<small>" + note + "</small>" : "");
    li.appendChild(words);
    li.insertAdjacentHTML("beforeend", '<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="' + GLYPHS[glyph] +
      '" fill="none" stroke="currentColor" stroke-width="' + (glyph === "dots" ? 3.4 : 1.8) + '" stroke-linecap="round" stroke-linejoin="round"/></svg>');
    return li;
  }
  function installSteps() {
    if (iosVersion >= 27) return [
      step("Tap the <b>three lines</b> beside the web address", "lines"),
      step("Tap <b>Share</b>", "share"),
      step("Tap <b>View More</b>, then <b>Add to Home Screen</b>", "plus"),
      step("Tap <b>Add</b>", "check")];
    if (iosVersion === 26) return [
      step("Tap the <b>three dots</b> beside the web address", "dots"),
      step("Tap <b>Share</b>", "share", "If you already see this button, just tap it."),
      step("Tap <b>View More</b>, then <b>Add to Home Screen</b>", "plus"),
      step("Tap <b>Add</b>", "check")];
    return [
      step("Tap the <b>Share</b> button", "share"),
      step("Scroll down and tap <b>Add to Home Screen</b>", "plus"),
      step("Tap <b>Add</b>", "check")];
  }
  function showInstall() {
    var top = el("div", "install-top"), icon = el("img");
    icon.src = "icons/apple-touch-icon.png";
    icon.alt = "";
    top.appendChild(icon);
    top.appendChild(el("p", "", "Then Puzzles opens with one tap, just like your other apps."));
    var steps = el("ol", "steps");
    installSteps().forEach(function (s) { steps.appendChild(s); });
    var later = el("button", "quiet", "Maybe later");
    later.type = "button";
    later.addEventListener("click", closeSheet);
    openSheet("Add to your Home Screen", [top, steps, later], function () { save("installShown", true); });
  }
  if (isApple && !installed) {
    $("install").hidden = false;
    $("install").addEventListener("click", showInstall);
    if (!load("installShown", false)) setTimeout(function () { if (!sheet.open) showInstall(); }, 900);
  }

  // A Home Screen app can stay open for days, so freshen up when she comes back.
  document.addEventListener("visibilitychange", function () { if (!document.hidden) showToday(); });

  showToday();
  ready();
})();
