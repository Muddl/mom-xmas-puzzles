// The Petal Shop's page. What's in the shop, and what this person has, are in shop-things.js.
(function () {
  "use strict";
  window.dressPage(); // from look.js
  var SHOP = window.SHOP, daily = window.daily, $ = function (id) { return document.getElementById(id); };
  function still() { return document.documentElement.classList.contains("still"); }
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  // The rainbow and the hill as they'd be on the home page. extra is one more thing to try out in it.
  var W = 360, H = 206;
  function scene(extra) {
    var out = SHOP.out("garden"), rainbow = SHOP.out("rainbow")[0], flowers = window.garden && window.garden.last ? window.garden.last(7) : [];
    if (extra && extra.kind.id === "garden") out = out.concat(extra);
    if (extra && extra.kind.id === "rainbow") rainbow = extra;
    function band(r, name) { return '<path d="M' + (180 - r) + " 200v-20a" + r + " " + r + " 0 0 1 " + r * 2 + ' 0v20z" fill="var(--' + name + ')"/>'; }
    function put(svg, x, foot, wide, tall) { return svg.replace("<svg ", '<svg x="' + (x - wide / 2) + '" y="' + (foot - tall) + '" width="' + wide + '" height="' + tall + '" '); }
    var box = el("div");
    box.innerHTML = '<svg class="arch" viewBox="0 0 ' + W + " " + H + '" aria-hidden="true">' +
      band(172, "terracotta") + band(152, "tile") + band(143, "ochre") + band(123, "tile") + band(114, "sage") + band(94, "tile") +
      '<circle cx="180" cy="92" r="24" fill="#E8B45E"/><g stroke="#E8B45E" stroke-width="4" stroke-linecap="round"><path d="M180 58v-7M204 68l5-5M156 68l-5-5M214 92h7M146 92h-7"/></g>' +
      '<path d="M0 148c70-26 130-12 190-10s110-14 170 0v68H0z" fill="#A9B68C"/><path d="M0 170c80-16 150-6 210-4s100-8 150 0v40H0z" fill="#8FA07C"/>' +
      out.map(function (t) { return '<g data-thing="' + t.id + '">' + put(SHOP.pictureOf(t), t.x * 3.4 + 10, 176, 46, 54) + "</g>"; }).join("") +
      flowers.map(function (f, i) { return put(f, 40 + i * 47, i % 2 ? 204 : 198, 25, 35); }).join("") + "</svg>";
    var svg = box.firstChild;
    SHOP.paint(svg, rainbow);
    return svg;
  }

  // ---- The shelves ----
  var WORDS = { garden: ["In your garden", "Put away"], rainbow: ["In use", "Yours"], cards: ["In use", "Yours"], confetti: ["In use", "Yours"] };
  var CHECK = '<svg class="check" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M7 12.5l3.5 3.5L17 9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function item(thing) {
    var li = el("li"), b = el("button", "item"), picture = el("span", "picture"), price = el("span", "price"), mine = SHOP.mine(), has = thing.id in mine.own, on = mine.use.indexOf(thing.id) >= 0;
    b.type = "button";
    b.setAttribute("data-id", thing.id);
    picture.innerHTML = SHOP.pictureOf(thing) + (on ? CHECK : "");
    picture.setAttribute("aria-hidden", "true");
    b.appendChild(picture);
    b.appendChild(el("b", "", thing.name));
    b.appendChild(document.createTextNode(" "));
    if (has) {
      price.textContent = WORDS[thing.kind.id][on ? 0 : 1];
      b.setAttribute("aria-pressed", String(on));
      b.classList.toggle("on", on);
    } else {
      price.innerHTML = SHOP.PETAL;
      price.appendChild(document.createTextNode(SHOP.count(thing.price)));
      b.setAttribute("aria-haspopup", "dialog");
    }
    b.appendChild(price);
    b.addEventListener("click", function () { if (has) wear(thing, !on); else offer(thing); });
    li.appendChild(b);
    return li;
  }
  function draw() {
    var many = SHOP.balance(), old = document.activeElement && document.activeElement.getAttribute("data-id");
    $("scene").textContent = "";
    $("scene").appendChild(scene());
    $("purse").innerHTML = SHOP.PETAL;
    $("purse").appendChild(el("span", "", many ? "You have " + SHOP.count(many) : "No petals yet"));
    $("shelves").textContent = "";
    SHOP.KINDS.forEach(function (kind) {
      var part = el("section"), list = el("ul", "items");
      part.appendChild(el("h2", "", kind.title));
      kind.things.forEach(function (t) { list.appendChild(item(t)); });
      part.appendChild(list);
      $("shelves").appendChild(part);
    });
    if (old) document.querySelector('[data-id="' + old + '"]').focus({ preventScroll: true });
  }

  // What just changed, in a line, and shown where it can be.
  function told(thing, on) {
    if (thing.kind.id === "garden") return on ? thing.name + ": it’s in your garden now." : thing.name + ": put away, and still yours.";
    if (!on) return { rainbow: "Your rainbow", cards: "The backs of your cards", confetti: "Your confetti" }[thing.kind.id] + (thing.kind.id === "cards" ? " are back as they were." : " is back as it was.");
    return { rainbow: "Your rainbow has new colors.", cards: "It’s on the backs of your cards now.", confetti: "It comes down when you finish a puzzle." }[thing.kind.id];
  }
  function show(thing, on) {
    draw();
    $("say").textContent = told(thing, on);
    if (on && thing.kind.id === "confetti") daily.celebrate();
    if (on && thing.kind.id === "garden") daily.move($("scene").querySelector('[data-thing="' + thing.id + '"]'), "drop");
  }
  function wear(thing, on) {
    SHOP.use(thing.id, on);
    show(thing, on);
    daily.move(document.querySelector('[data-id="' + thing.id + '"] .picture'), "pop");
  }

  // ---- One thing, seen up close before saying yes ----
  var sheet = $("sheet");
  function close(then) {
    if (sheet.classList.contains("closing")) return;
    sheet.classList.add("closing");
    setTimeout(function () {
      sheet.classList.remove("closing");
      sheet.close();
      if (typeof then === "function") then();
    }, still() ? 0 : 230);
  }
  function offer(thing) {
    var body = $("sheet-body"), have = SHOP.balance(), short = thing.price - have, look = el("div", "look");
    $("sheet-title").textContent = thing.name;
    $("sheet-close").textContent = short > 0 ? "Done" : "Not now";
    body.textContent = "";
    if (thing.kind.id === "garden" || thing.kind.id === "rainbow") look.appendChild(scene(thing));
    else {
      look.className = "look close-up";
      look.innerHTML = SHOP.pictureOf(thing) + (thing.kind.id === "confetti" ? ((daily.CONFETTI || {})[thing.id] || []).slice(1).map(function (art) { return '<svg viewBox="0 0 48 48" aria-hidden="true">' + art + "</svg>"; }).join("") : SHOP.pictureOf(thing) + SHOP.pictureOf(thing));
    }
    body.appendChild(look);
    body.appendChild(el("p", "", thing.words));
    if (short > 0) body.appendChild(el("p", "hint", "It’s " + SHOP.count(thing.price) + ". " + (have ? "You have " + have + ", so " : "") + short + " more to go. It’ll be here whenever you’re ready."));
    else {
      var yes = el("button", "play", "Get it for " + SHOP.count(thing.price));
      yes.type = "button";
      yes.addEventListener("click", function () {
        if (!SHOP.get(thing.id)) return;
        yes.disabled = true;
        close(function () {
          scrollTo({ top: 0, behavior: still() ? "auto" : "smooth" });
          show(thing, true);
        });
      });
      body.appendChild(yes);
    }
    sheet.showModal();
    $("sheet-title").focus();
    body.scrollTop = 0;
  }
  $("sheet-close").addEventListener("click", close);
  sheet.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
  sheet.addEventListener("click", function (e) { if (e.target === sheet) close(); }); // a tap beside the sheet

  var helper = window.APP && window.APP.helper;
  $("how").textContent = "Finish any puzzle and you earn a petal. Today’s three" + (helper ? " and " + helper + "’s pick" : "") + " earn two each. That’s up to " + (daily.MOST || 8) + " in a day, and petals keep for as long as you like.";
  draw();
  document.documentElement.classList.remove("waiting");
})();
