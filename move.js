// Moving to another device: send a copy of what's saved here, or bring one in. What a copy holds, and all the checking, is in saves.js.
// The whole copy is in the link, after the #, and a browser never sends that part to the website. So there's no server and no account.
(function () {
  "use strict";
  window.dressPage(); // from look.js
  var saves = window.saves, $ = function (id) { return document.getElementById(id); }, screen = $("screen");
  var agent = navigator.userAgent, isApple = /iPhone|iPad|iPod/.test(agent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  // Links on an iPhone open in Safari, which can't reach what the Home Screen app has saved. So there the copy is carried across by hand.
  var inSafari = isApple && navigator.standalone !== true && !matchMedia("(display-mode: standalone)").matches;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function button(className, text, tapped) {
    var b = el("button", className, text);
    b.type = "button";
    b.addEventListener("click", function () { tapped(b); });
    return b;
  }
  function say(words) { $("say").textContent = words || ""; }
  function box(title, parts) {
    var card = el("section", "card-box");
    if (title) card.appendChild(el("h2", "", title));
    parts.forEach(function (p) { if (p) card.appendChild(p); });
    return card;
  }
  function show(title, intro, parts, first) {
    $("title").textContent = title;
    $("intro").textContent = intro;
    screen.textContent = "";
    parts.forEach(function (p) { if (p) screen.appendChild(p); });
    say("");
    if (first) return;
    scrollTo(0, 0);
    $("title").focus({ preventScroll: true }); // so a screen reader starts at the top of each step
  }
  function contents(copy) {
    var list = el("ul", "how");
    saves.describe(copy).forEach(function (line) {
      var li = el("li"), words = el("span");
      words.appendChild(el("b", "", line[1]));
      words.appendChild(el("span", "", line[2]));
      li.appendChild(window.drawPicture(line[0]));
      li.appendChild(words);
      list.appendChild(li);
    });
    return list;
  }
  function linkFor(text) { return new URL("move.html", location.href).href.split(/[?#]/)[0] + "#" + text; }

  // ---- Sending ----
  function start(first) {
    var mine = saves.collect(), empty = saves.isEmpty(mine), send = button("play", "Send a copy", sendIt), link = "";
    send.disabled = true;
    // Made ahead of time: a phone only opens its share menu right after a tap.
    saves.pack(mine).then(function (text) { link = linkFor(text); send.disabled = false; });
    function sendIt() {
      if (navigator.share) return navigator.share({ title: "My puzzles", url: link }).catch(function () {});
      copyText(link, "Copied. Paste it into a message to yourself.");
    }
    show("Move to another device", "Take your garden, favorites and games along.", [
      empty ? null : box("Send from this device", [contents(mine), send,
        button("quiet", "Show a code to scan", function () { showCode(mine); }),
        el("p", "note", "Text or email it to yourself, then tap it on the other device. Everything stays here too.")]),
      bringIn(empty)
    ], first);
  }
  function copyText(text, words) {
    function sorry() { say("That didn’t copy. Please try again."); }
    if (!navigator.clipboard) return sorry();
    navigator.clipboard.writeText(text).then(function () { say(words); }, sorry);
  }

  // A code has room for less than a link. The biggest games wait behind if they have to, and it says which.
  function showCode(mine) {
    var copy = JSON.parse(JSON.stringify(mine)), left = [];
    (function attempt() {
      saves.pack(copy).then(function (text) {
        var rows = window.qr(linkFor(text)), biggest = Object.keys(copy.games).sort(function (a, b) { return JSON.stringify(copy.games[b]).length - JSON.stringify(copy.games[a]).length; })[0];
        if (!rows && biggest) {
          left.push(saves.nameOf(biggest, copy.games[biggest]));
          delete copy.games[biggest];
          return attempt();
        }
        if (!rows) return say("There’s too much here for a code. Send a copy instead.");
        show("Scan this", "Open the camera on the other device, and point it at this screen.", [
          box("", [draw(rows), el("p", "note", "Tap the link that comes up." + (left.length ? " There wasn’t room for " + listed(left) + ". Send a copy to take " + (left.length > 1 ? "those" : "that") + " too." : "")),
            button("quiet", "Back", function () { start(); })])
        ]);
      });
    })();
  }
  function listed(names) { return names.length < 2 ? names.join("") : names.slice(0, -1).join(", ") + " and " + names[names.length - 1]; }
  function draw(rows) {
    var space = "http://www.w3.org/2000/svg", svg = document.createElementNS(space, "svg"), path = document.createElementNS(space, "path"), size = rows.length + 8, d = "";
    rows.forEach(function (row, y) {
      for (var x = 0; x < row.length; x++) if (row[x]) {
        var from = x;
        while (row[x + 1]) x++;
        d += "M" + (from + 4) + " " + (y + 4) + "h" + (x - from + 1) + "v1h-" + (x - from + 1) + "z";
      }
    });
    svg.setAttribute("viewBox", "0 0 " + size + " " + size);
    svg.setAttribute("class", "code");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "A code for another device’s camera");
    svg.setAttribute("shape-rendering", "crispEdges");
    path.setAttribute("d", d);
    path.setAttribute("fill", "#000");
    svg.appendChild(path);
    return svg;
  }

  // ---- Bringing one in ----
  function bringIn(empty) {
    var by = el("div"), field = el("textarea"), label = el("label", "paste", "Hold a finger on the box below, then tap Paste.");
    field.id = "pasted";
    field.setAttribute("autocomplete", "off");
    field.setAttribute("spellcheck", "false");
    label.htmlFor = "pasted";
    by.hidden = true;
    by.appendChild(label);
    by.appendChild(field);
    field.addEventListener("input", function () { if (field.value.trim()) read(field.value); });
    function byHand(why) {
      by.hidden = false;
      field.value = "";
      say(why);
      field.focus();
    }
    var paste = button(empty ? "play" : "quiet", "Paste a copy", function () {
      say("");
      if (!navigator.clipboard || !navigator.clipboard.readText) return byHand("");
      navigator.clipboard.readText().then(function (text) { if (text.trim()) read(text); else byHand("There’s nothing to paste yet. Copy the link first."); }, function () { byHand(isApple ? "That didn’t paste. Tap “Paste a copy” again and choose “Allow Paste”, or use the box." : ""); });
    });
    return box("Bring one in here", [el("p", "", empty ? "On your other device, open Puzzles, tap Options, then “Move to another device”. Send yourself a copy, copy its link, and paste it here." :
      "Have a link from your other device? Copy it, then paste it here."), paste,
      isApple ? el("p", "note", "If it asks, tap “Allow Paste”.") : null, by]); // the iPhone's own question has “Don’t Allow Paste” as its big blue button
  }
  var WRONG = {
    none: "That isn’t a copy from Puzzles. Copy the whole link, then try again.",
    part: "Part of that link is missing. Copy all of it, or send a new one.",
    newer: "That copy is from a newer version. Close Puzzles, open it again, then try once more."
  };
  function read(text, first) {
    var copy;
    try { copy = saves.unpack(text); } catch (e) { return say(WRONG[e.message] || WRONG.part); }
    if (saves.isEmpty(copy)) return say("There’s nothing in that copy to bring in.");
    review(copy, first);
  }

  // Nothing is saved until the person has seen what's in it and said yes.
  function review(copy, first) {
    var clashes = saves.clashes(copy), theirs = false, now = saves.collect();
    var date = new Date(copy.day * 864e5).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
    var choice = clashes.length ? pickOne("Already started here too: " + listed(clashes.map(function (k) { return saves.nameOf(k, copy.games[k]); })) + ". Which should stay?",
      [["here", "This device’s"], ["copy", "The copy’s"]], function (v) { theirs = v === "copy"; }) : null;
    show("Bring this in?", "A copy from " + date + (copy.name ? ", with the name " + copy.name : "") + ".", [
      box("", [contents(copy), choice, button("play", "Bring it in", function () {
        var back = saves.merge(copy, theirs);
        if (!back) return say("This device is out of room, so nothing was changed.");
        finished(back);
      }), button("quiet", "No, leave it", function () { forget(); start(); }),
      el("p", "note", saves.isEmpty(now) ? "Only bring in a copy you sent yourself." : "It adds to what’s here, and nothing here is lost. Only bring in a copy you sent yourself.")])
    ], first);
  }
  function pickOne(title, choices, pick) {
    var field = el("fieldset", "pick-one"), row = el("div");
    field.appendChild(el("legend", "", title));
    choices.forEach(function (c, i) {
      var label = el("label"), dot = el("input");
      dot.type = "radio";
      dot.name = "which";
      dot.value = c[0];
      dot.checked = !i;
      dot.addEventListener("change", function () { pick(c[0]); });
      label.appendChild(dot);
      label.appendChild(el("span", "", c[1]));
      row.appendChild(label);
    });
    field.appendChild(row);
    return field;
  }
  function finished(back) {
    forget();
    var go = el("a", "play", "See my puzzles");
    go.href = "./";
    show("All here", "Your things from the other device are on this one now.", [
      box("", [contents(saves.collect()), go, button("quiet", "Undo", function () {
        try { back(); } catch (e) { return say("That didn’t work. Please try again."); }
        start();
        say("Everything is back how it was.");
      })])
    ]);
    if (window.wearColors) window.wearColors(); // the copy may have brought its colors
    if (window.daily.celebrate) window.daily.celebrate();
  }
  // The copy goes out of the address once it's been dealt with, so going back or reloading doesn't ask again.
  function forget() { if (location.hash) history.replaceState(null, "", location.pathname + location.search); }

  // In Safari on an iPhone, the copy has to be carried over to the Home Screen app.
  function carry(first) {
    var link = location.href, copy, steps = el("ol", "steps");
    try { copy = saves.unpack(link); } catch (e) { return false; }
    if (saves.isEmpty(copy)) return false;
    ["Tap <b>Copy it</b> below", "Open <b>Puzzles</b> from your Home Screen", "Tap <b>Options</b>, near the bottom, then <b>Move to another device</b>", "Tap <b>Paste a copy</b>. If it asks, tap <b>Allow Paste</b>"].forEach(function (words) {
      var li = el("li"), s = el("span");
      s.innerHTML = words;
      li.appendChild(s);
      steps.appendChild(li);
    });
    show("Your puzzles are here", "One more hop, to the Puzzles app on this device.", [
      box("", [steps, button("play", "Copy it", function () { copyText(link, "Copied. Now open Puzzles from your Home Screen."); })]),
      box("Don’t have the app?", [button("quiet", "Use it here in Safari", function () { review(copy); }),
        el("p", "note", "What you use here stays in Safari. If you want the app, add it to your Home Screen first.")])
    ], first);
    return true;
  }

  function open(first) {
    if (location.hash.length > 1) {
      if (inSafari && carry(first)) return;
      start(first); // underneath, in case the link can't be read
      return read(location.hash, first);
    }
    start(first);
  }
  addEventListener("hashchange", function () { open(); });
  open(true);
  document.documentElement.classList.remove("waiting");
})();
