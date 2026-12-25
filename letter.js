// A word search in someone's own words, with a note inside. The whole puzzle is in the link, after the #, which browsers never send
// to a website. word-search.js draws the grid.
(function () {
  "use strict";
  var FEWEST = 4, MOST = 8, SHORTEST = 3, LONGEST = 8, KEPT = 12; // how many puzzles that arrived keep their place
  var daily = window.daily, $ = function (id) { return document.getElementById(id); };
  var still = document.documentElement.classList.contains("still");
  window.dressPage(); // from look.js

  // { draft: { words, note, from }, games: [{ id, done, found, hinted }], tried: the one its maker is looking over, picking: made as a pick }
  var saved = null;
  try { saved = JSON.parse(localStorage.getItem("letter")); } catch (e) {}
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) saved = {};
  if (!Array.isArray(saved.games)) saved.games = [];
  function keep() { try { localStorage.setItem("letter", JSON.stringify(saved)); } catch (e) {} }

  // ---- The link ----
  // It ends in "Z", so one that got cut short on the way can be told. An iPhone's Messages cuts a link that goes on for more than
  // about 300 letters without a dash, so a long one starts with a dash and has another after every hundred. Short ones stay as they
  // always were, since a page saved from before this can only read those.
  function pack(letter) {
    var bytes = unescape(encodeURIComponent(JSON.stringify([1, letter.from, letter.note, letter.words])));
    var text = btoa(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return (text.length > 250 ? text.replace(/.{1,100}/g, "-$&") : text) + "Z";
  }
  function unpack(text) {
    try {
      if (text.length > 4000 || !/^[\w-]+Z$/.test(text)) return null; // the longest one the page makes is about 2,000
      text = text.slice(0, -1);
      if (text[0] === "-") text = text.replace(/-(.{1,100})/g, "$1"); // the puzzle itself always starts with a "W"
      var all = JSON.parse(decodeURIComponent(escape(atob(text.replace(/-/g, "+").replace(/_/g, "/")))));
      var letter = { from: all[1], note: all[2], words: all[3] };
      var good = all[0] === 1 && typeof letter.from === "string" && typeof letter.note === "string" && Array.isArray(letter.words) && !trouble(letter.words);
      letter.from = good && letter.from.slice(0, 20);
      letter.note = good && letter.note.slice(0, 300);
      return good ? letter : null;
    } catch (e) { return null; }
  }
  function numberFor(words) { // the same words give everyone the same grid
    return words.join(" ").split("").reduce(function (n, c) { return (Math.imul(n, 31) + c.charCodeAt(0)) | 0; }, 7);
  }

  // What's wrong with these words, as [what to say, which one], or null.
  function trouble(words) {
    for (var i = 0; i < words.length; i++) {
      var word = words[i], long = "“" + word + "” ";
      if (typeof word !== "string" || !/^[A-Z]+$/.test(word)) return ["Only the letters A to Z can hide in the puzzle.", i];
      if (word.length > LONGEST) return [long + "is too long. " + LONGEST + " letters is the most that fit.", i];
      if (word.length < SHORTEST) return [long + "is too short. It needs at least " + SHORTEST + " letters.", i];
      for (var j = 0; j < i; j++) {
        var both = words[j] + " " + words[j].split("").reverse().join(""), back = word.split("").reverse().join("");
        if (word === words[j]) return [long + "is there twice.", i];
        if (both.indexOf(word) >= 0) return [long + "is inside “" + words[j] + "”, so it would be there twice. Try another.", i];
        if (word.indexOf(words[j]) >= 0 || back.indexOf(words[j]) >= 0) return ["“" + words[j] + "” is inside " + long.trim() + ", so it would be there twice. Try another.", i];
      }
    }
    if (words.length < FEWEST || words.length > MOST) return ["Put in at least " + FEWEST + " words.", words.length];
    return null;
  }

  // Whose pick this is, if it's one from pick.js whose day has come. Anyone can sign a link with any name, so only these say "pick".
  function pickedBy(id) {
    var now = new Date(), today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    var pick = (Array.isArray(window.PICKS) ? window.PICKS : []).filter(function (p) {
      return p && p.link && Date.parse(p.from) <= today && String(p.link).split("#")[1] === id;
    })[0];
    return pick && (pick.by || window.APP && window.APP.helper || "Someone");
  }

  // The word search's own script draws the grid and makes the puzzles. what: null while one is being written.
  function withGrid(what, then) {
    window.letter = what || {};
    var script = document.createElement("script");
    script.src = "word-search.js";
    script.onload = then;
    script.onerror = then;
    document.head.appendChild(script);
  }
  function ready() { document.documentElement.classList.remove("waiting"); }

  // ---- Writing one ----
  function write() {
    var picking = /[?&]pick\b/.test(location.search), draft = saved.draft || {}, boxes = [], had = Array.isArray(draft.words) ? draft.words : [];
    document.title = "Make a puzzle";
    for (var i = 0; i < MOST; i++) {
      var box = document.createElement("input");
      box.type = "text";
      box.maxLength = 20;
      box.value = String(had[i] || "");
      box.setAttribute("aria-label", "Word " + (i + 1));
      box.setAttribute("autocapitalize", "characters");
      box.setAttribute("autocorrect", "off");
      box.setAttribute("spellcheck", "false");
      box.setAttribute("enterkeyhint", "next");
      box.addEventListener("keydown", next(i));
      $("boxes").appendChild(box);
      boxes.push(box);
    }
    $("note").value = String(draft.note || "");
    $("from").value = String(draft.from || window.APP && window.APP.name || "");
    if (picking) {
      var now = new Date();
      $("first").value = now.getFullYear() + "-" + window.monthDay(now);
      $("title").textContent = "Make a pick";
      $("day").textContent = "A puzzle for the whole family, on the home page.";
      $("send").textContent = "Copy it for GitHub";
      $("pick").hidden = false;
      $("travels").hidden = true;
    }
    // Return goes on to the next box, rather than sending it half done.
    function next(i) {
      return function (e) {
        if (e.key !== "Enter") return;
        e.preventDefault();
        (boxes[i + 1] || $("note")).focus();
      };
    }
    // Letters only, without accents: "Noël" is NOEL, and "ice pop" is ICEPOP.
    function tidy(text) {
      var plain = text.trim().toUpperCase();
      if (plain.normalize) plain = plain.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      return plain.replace(/[\s'’.-]/g, "");
    }
    $("write").addEventListener("input", function () {
      saved.draft = { words: boxes.map(function (b) { return b.value; }), note: $("note").value, from: $("from").value };
      keep();
      complain(null);
      $("steps").hidden = true;
    });
    function complain(wrong, box) {
      boxes.forEach(function (b) { b.removeAttribute("aria-invalid"); });
      $("wrong").textContent = wrong ? wrong[0] : "";
      if (!wrong || !box) return;
      box.setAttribute("aria-invalid", "true");
      box.focus();
    }
    // The link, or null after saying what to change.
    function finished() {
      var used = boxes.filter(function (b) { return tidy(b.value); }), words = used.map(function (b) { return tidy(b.value); }), wrong = trouble(words);
      if (wrong) complain(wrong, used[wrong[1]] || boxes.filter(function (b) { return !tidy(b.value); })[0]);
      else if (!window.letter.build) complain(["That didn’t load all the way. Check your internet and open this page again."]);
      else if (window.letter.rude(words)) complain(["Let’s keep it friendly. Try another word.", 0], used[words.indexOf(window.letter.rude(words))]);
      else if (!window.letter.build(numberFor(words), words)) complain(["Those words won’t all fit together. Try a shorter one, or one fewer."]);
      else {
        complain(null);
        return new URL("letter.html", location.href).href + "#" + pack({ from: $("from").value.trim(), note: $("note").value.trim(), words: words });
      }
      return null;
    }
    $("write").addEventListener("submit", function (e) {
      e.preventDefault();
      var link = finished(), send = $("send");
      if (!link) return;
      if (picking) return copyPick(link);
      var words = "I made a puzzle. Find the words, and there’s a note inside.";
      if (navigator.share) return navigator.share({ text: words, url: link }).catch(function () {});
      navigator.clipboard.writeText(words + "\n" + link).then(function () {
        send.textContent = "Copied. Paste it in a message";
        setTimeout(function () { send.textContent = "Send it to someone"; }, 4000);
      }, function () {});
    });
    // The whole of pick.js with this one added, and without the ones that are over.
    function copyPick(link) {
      var from = $("first").value, days = Math.round(Number($("days").value));
      if (!/^20\d\d-\d\d-\d\d$/.test(from)) return complain(["Choose its first day."], $("first"));
      if (!(days >= 1 && days <= 60)) return complain(["It can stay for 1 to 60 days."], $("days"));
      var picks = (Array.isArray(window.PICKS) ? window.PICKS : []).filter(function (p) {
        return p && Date.parse(p.from) / 864e5 + (p.days || 7) > daily.today && p.from !== from;
      }).concat({ from: from, days: days, link: link });
      var words = "// Picks for the home page, made at letter.html?pick. This file is public, and so are the words and notes in it.\nwindow.PICKS = [\n" +
        picks.map(function (p) { return "  " + JSON.stringify(p); }).join(",\n") + "\n];\n";
      navigator.clipboard.writeText(words).then(function () {
        $("steps").hidden = false;
        $("steps").scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
      }, function () { complain(["That couldn’t be copied. Try again in Safari or Chrome."]); });
    }
    $("try").addEventListener("click", function () { 
      var link = finished();
      if (!link) return;
      saved.tried = link.split("#")[1];
      saved.picking = picking;
      keep();
      location.href = link;
    });
    withGrid(null, function () {});
    ready();
  }

  // ---- One that arrived ----
  function arrive(letter) {
    var id = location.hash.slice(1), game = saved.games.filter(function (g) { return g && g.id === id && Array.isArray(g.found); })[0];
    var picker = pickedBy(id);
    // Only this device knows that it was made here. The link can't say so, or anyone's could.
    letter.mine = saved.tried === id && (saved.picking ? "letter.html?pick" : "letter.html");
    if (letter.mine) {
      var back = document.querySelector(".back");
      back.href = letter.mine;
      back.textContent = "‹ Change it or send it";
    }
    if (/\bpicks?\b/i.test(letter.from)) letter.from = "";
    letter.title = picker ? picker + "’s pick" : letter.from ? "A puzzle from " + letter.from : "A puzzle to open";
    letter.seed = numberFor(letter.words);
    letter.state = { round: 0, found: game ? game.found.filter(fits) : [], hinted: game && Array.isArray(game.hinted) ? game.hinted : [] };
    function fits(f) { return Array.isArray(f) && letter.words.indexOf(f[0]) >= 0 && f[1] >= 0 && f[1] < 64 && f[2] >= 0 && f[2] < 64; }
    letter.keep = function (state) {
      saved.games = [{ id: id, done: state.found.length === letter.words.length, found: state.found, hinted: state.hinted }].concat(saved.games.filter(function (g) { return g && g.id !== id; })).slice(0, KEPT);
      keep();
    };
    letter.found = function (box) { inside(box, letter); };
    document.title = $("title").textContent = letter.title;
    $("write").hidden = true;
    if (letter.state.found.length) return play(letter);
    $("day").textContent = letter.words.length + " words to find, and a note inside." + (letter.mine ? " This is how it will look." : picker ? "" : " It came in a link someone sent.");
    $("closed").hidden = false;
    $("open").addEventListener("click", function () {
      $("closed").classList.add("opening");
      setTimeout(function () {
        $("closed").hidden = true;
        play(letter, true);
      }, still ? 0 : 480);
    });
    ready();
  }
  function play(letter, opened) {
    withGrid(letter, function () {
      ready();
      // No grid means an old copy of word-search.js, or none at all.
      if (letter.rude && letter.rude(letter.words)) return sorry("This one can’t be opened", "There are plenty of other puzzles to play.");
      if (!letter.build || !$("letters").querySelector("button")) return sorry("This didn’t load all the way", "Check your internet, then open the link again.");
      document.querySelector("main").classList.add("word-search");
      $("day").textContent = "Slide across a word, or tap its first and last letters. There’s a note inside.";
      $("letters").hidden = $("words").hidden = $("choices").hidden = false;
      if (!opened) return;
      if (daily.move) daily.move($("letters"), "drop");
      $("title").focus({ preventScroll: true });
      scrollTo(0, 0);
    });
  }
  // The note, once every word is found.
  function inside(box, letter) {
    var card = document.createElement("div");
    function add(tag, className, text) {
      var part = document.createElement(tag);
      part.className = className;
      part.textContent = text;
      card.appendChild(part);
      return part;
    }
    card.className = "note-done letter";
    add("div", "words-inside", letter.note || "You found them all!");
    if (letter.from) add("div", "who", letter.from);
    add("a", "play", letter.mine ? "Back to send it" : "Make one of your own").href = letter.mine || "letter.html";
    add("a", "quiet", "More puzzles").href = "./";
    box.textContent = "";
    box.appendChild(card);
  }
  function sorry(title, words) {
    document.title = $("title").textContent = title;
    $("day").textContent = words;
    $("write").hidden = $("letters").hidden = $("words").hidden = $("choices").hidden = true;
    var guide = document.querySelector(".how-to"); // from guides.js, for a puzzle that opens
    if (guide) guide.hidden = true;
    ready();
  }

  addEventListener("hashchange", function () { location.reload(); });
  if (location.hash.length < 2) return write();
  var letter = unpack(location.hash.slice(1));
  if (letter) arrive(letter); else sorry("This link got cut short", "Ask for it to be sent again, and open the new one.");
})();
