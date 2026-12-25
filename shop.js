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

  // Under the rainbow, what the home page has there that day: the sun, a tree at Christmas, or a holiday's own drawing.
  function middle() {
    if (document.documentElement.classList.contains("christmas")) return '<g transform="translate(180 147) scale(.62)"><path d="M0-80c6 12 13 18 21 24l-11 1c7 10 14 15 23 20l-13 1c7 9 15 15 24 20-27 8-61 8-88 0 9-5 17-11 24-20l-13-1c9-5 16-10 23-20l-11-1c8-6 15-12 21-24z" fill="#2F6B4C"/>' +
      '<path d="M-16-49c11 5 22 4 31-3M-26-24c17 6 36 4 50-5" fill="none" stroke="#F3D9A6" stroke-width="2" stroke-linecap="round"/><g fill="#D8735E"><circle cx="-3" cy="-60" r="3"/><circle cx="12" cy="-39" r="3.4"/><circle cx="-14" cy="-33" r="3.4"/><circle cx="22" cy="-15" r="3.4"/></g><g fill="#E8B45E"><circle cx="-6" cy="-43" r="3"/><circle cx="4" cy="-20" r="3.4"/><circle cx="-26" cy="-14" r="3"/></g>' +
      '<path d="M0-91l2.600 6 6.400.500-4.900 4.200 1.600 6.200L0-77.500-5.700-74.100l1.600-6.200L-9-84.500l6.400-.500z" fill="#E8A93F"/></g>';
    var art = window.holiday && window.holidayArt && window.holidayArt(window.holiday.art[0]);
    if (art) return '<g transform="translate(156 89) scale(1)">' + art + "</g>";
    return '<circle cx="180" cy="122" r="17" fill="#E8B45E"/><g stroke="#E8B45E" stroke-width="3" stroke-linecap="round"><path d="M180 98v-4M197 105l3-3M163 105l-3-3M204 122h4M156 122h-4"/></g>';
  }

  // The rainbow and the hill as they'd be on the home page. extra is one more thing to try out in it.
  var W = 360, H = 206;
  function scene(extra) {
    var out = SHOP.out("garden"), rainbow = SHOP.out("rainbow")[0], flowers = window.garden && window.garden.last ? window.garden.last(7) : [];
    if (extra && extra.kind.id === "garden") out = out.concat(extra); // with no room left, it's the oldest that makes way
    if (extra && extra.kind.id === "rainbow") rainbow = extra;
    function band(r, name) { return '<path d="M' + (180 - r) + " 200v-20a" + r + " " + r + " 0 0 1 " + r * 2 + ' 0v20z" fill="var(--' + name + ')"/>'; }
    function put(svg, x, foot, wide, tall) { return svg.replace("<svg ", '<svg x="' + (x - wide / 2) + '" y="' + (foot - tall) + '" width="' + wide + '" height="' + tall + '" '); }
    var box = el("div");
    box.innerHTML = '<svg class="arch" viewBox="0 0 ' + W + " " + H + '" aria-hidden="true">' +
      band(172, "terracotta") + band(152, "tile") + band(143, "ochre") + band(123, "tile") + band(114, "sage") + band(94, "tile") +
      middle() +
      '<path d="M0 148c70-26 130-12 190-10s110-14 170 0v68H0z" fill="#A9B68C"/><path d="M0 170c80-16 150-6 210-4s100-8 150 0v40H0z" fill="#8FA07C"/>' +
      SHOP.places(out).map(function (one) { var at = one.spot >= 0 ? [24, 66, 108, 150, 252, 294, 336][one.spot] : one.x * 3.4 + 10; /* shop-things.js can be an older copy, with no spot */ return '<g data-thing="' + one.thing.id + '"><ellipse cx="' + at + '" cy="175" rx="15" ry="2.600" fill="#43291D" opacity=".16"/>' + put(SHOP.pictureOf(one.thing), at, 176, 42, 49) + "</g>"; }).join("") +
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
      price.className = "price has";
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
    // What's only here for now has a shelf of its own. Once it's theirs, it's with the others of its kind too, all year.
    var own = SHOP.mine().own, kind = SHOP.KINDS.filter(function (k) { return k.id === shelf; })[0];
    if (kind) $("shelves").appendChild(rows(kind.title, kind.things.filter(function (t) { return !t.season || t.id in own; }), true));
    else SHOP.seasonal().forEach(function (one, n) {
      var part = rows(one.season.name, one.things), last = one.until.toLocaleDateString("en-US", { month: "long", day: "numeric" });
      part.insertBefore(el("p", "until", "Here until " + last + ", and back every year." + (n ? "" : " What you get is yours to keep.")), part.lastChild);
      $("shelves").appendChild(part);
    });
    old = old && document.querySelector('[data-id="' + old + '"]');
    if (old) old.focus({ preventScroll: true });
  }
  function rows(title, things, said) { // said: the choice above says it already
    var part = el("section"), list = el("ul", "items");
    part.appendChild(el("h2", said ? "unseen-words" : "", title));
    things.forEach(function (t) { list.appendChild(item(t)); });
    part.appendChild(list);
    return part;
  }

  // ---- One shelf at a time, so what's under the rainbow stays in sight ----
  var shelf = SHOP.seasonal().length ? "season" : "garden";
  (shelf === "season" ? [{ id: "season", title: "Season" }] : []).concat(SHOP.KINDS).forEach(function (kind) {
    var label = el("label"), radio = el("input");
    radio.type = "radio";
    radio.name = "kind";
    radio.value = kind.id;
    radio.checked = kind.id === shelf;
    radio.addEventListener("change", function () {
      shelf = kind.id;
      $("say").textContent = "";
      draw();
      daily.moveAll($("shelves").querySelectorAll(".picture"), "drop", 25);
    });
    label.appendChild(radio);
    label.appendChild(el("span", "", kind.title));
    $("kinds").appendChild(label);
  });

  // What just changed, in a line, and shown where it can be.
  function told(thing, on) {
    if (thing.kind.id === "garden") return on ? thing.name + ": it’s in your garden now." : thing.name + ": put away, and still yours.";
    if (!on) return { rainbow: "Your rainbow", cards: "The backs of your cards", confetti: "Your confetti" }[thing.kind.id] + (thing.kind.id === "cards" ? " are back as they were." : " is back as it was.");
    return { rainbow: "Your rainbow has new colors.", cards: "It’s on the backs of your cards now.", confetti: "It comes down when you finish a puzzle." }[thing.kind.id];
  }
  function show(thing, on, back, wait) {
    draw();
    $("say").textContent = told(thing, on) + (back && back.kind.many > 1 ? " The garden was full, so this one is put away for now: " + back.name + "." : "");
    if (on && thing.kind.id === "confetti") daily.celebrate();
    if (on && thing.kind.id === "garden") land($("scene").querySelector('[data-thing="' + thing.id + '"]'), wait || 0);
    if (on && thing.kind.id === "rainbow") $("scene").firstChild.classList.add("unfurling");
  }
  // It comes down onto the hill, gives a little as it lands, and settles.
  function land(place, wait) {
    if (!place || !place.animate || still()) return;
    var svg = place.querySelector("svg"), foot = "50% 100%";
    place.style.transformBox = "fill-box";
    place.style.transformOrigin = foot;
    place.animate([{ transform: "translateY(-46px)", opacity: 0, easing: "cubic-bezier(.5,0,.9,.6)" }, { opacity: 1, offset: .25 }, { transform: "none", offset: .5 },
      { transform: "scale(1.12,.84)", offset: .64 }, { transform: "scale(.96,1.06)", offset: .82 }, { transform: "none" }], { duration: 620, delay: wait, fill: "backwards" });
    if (daily.sparkle) daily.sparkle(svg, wait + 330);
  }
  function wear(thing, on) {
    show(thing, on, SHOP.use(thing.id, on));
    daily.move(document.querySelector('[data-id="' + thing.id + '"] .picture'), "pop");
  }

  // The petals just spent count down, one at a time.
  var counting = 0;
  function count(from) {
    var mine = ++counting;
    if (still()) return;
    (function next() {
      var words = $("purse").lastChild, to = SHOP.balance();
      if (mine !== counting || from <= to) return;
      from--;
      setTimeout(function () {
        if (mine !== counting) return;
        words = $("purse").lastChild;
        words.textContent = from ? "You have " + SHOP.count(from) : "No petals yet";
        next();
      }, 45);
    })();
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
    var body = $("sheet-body"), have = SHOP.balance(), short = thing.price - have, look = el("div", "look"), words = el("div");
    $("sheet-title").textContent = thing.name;
    $("sheet-close").textContent = short > 0 ? "Done" : "Not now";
    body.textContent = "";
    if (thing.kind.id === "garden" || thing.kind.id === "rainbow") look.appendChild(scene(thing));
    else {
      look.className = "look close-up";
      look.innerHTML = SHOP.pictureOf(thing) + (thing.kind.id === "confetti" ? ((daily.CONFETTI || {})[thing.id] || []).slice(1).map(function (art) { return '<svg viewBox="0 0 48 48" aria-hidden="true">' + art + "</svg>"; }).join("") : SHOP.pictureOf(thing) + SHOP.pictureOf(thing));
    }
    body.appendChild(look);
    body.appendChild(words);
    words.appendChild(el("p", "", thing.words));
    if (short > 0) words.appendChild(el("p", "hint", "It’s " + SHOP.count(thing.price) + ". " + (have ? "You have " + have + ", so " : "") + short + " more to go. " + (thing.season ? "It comes back every year." : "It’ll be here whenever you’re ready.")));
    else {
      var yes = el("button", "play", "Get it for " + SHOP.count(thing.price));
      yes.type = "button";
      yes.addEventListener("click", function () {
        if (!SHOP.get(thing.id)) return close(draw); // spent in another tab, or its season ended at midnight
        var back = SHOP.use(thing.id, true);
        yes.disabled = true;
        close(function () {
          var wait = scrollY > 60 ? 450 : 0; // on the way back up, so it's there to be seen
          count(have);
          scrollTo({ top: 0, behavior: still() ? "auto" : "smooth" });
          show(thing, true, back, wait);
        });
      });
      words.appendChild(yes);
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
