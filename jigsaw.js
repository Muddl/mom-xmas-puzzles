(function begin() {
  "use strict";
  // Right after an update, a saved copy of the page may not ask for daily.js yet.
  if (!window.daily) {
    var missing = document.createElement("script");
    missing.src = "daily.js";
    missing.onload = begin;
    return document.head.appendChild(missing);
  }
  // Each picture is jigsaw/<name>.svg, four wide by three tall. To add one, also list it in sw.js.
  // The day's picture goes round in this order.
  var PICTURES = [
    { name: "gingerbread", about: "A gingerbread house for Christmas", christmas: true },
    { name: "penguins", about: "Penguins skating on a snowy night", christmas: true },
    { name: "reindeer", about: "Reindeer in the snow under the northern lights", christmas: true },
    { name: "village", about: "Santa flying over a snowy village", christmas: true },
    { name: "fireside", about: "A cat asleep by the fire and the Christmas tree", christmas: true },
    { name: "cardinals", about: "Two cardinals on a snowy branch", christmas: true },
    { name: "garden", about: "Butterflies over a flower garden" },
    { name: "teatime", about: "A teapot and cookies by the window" },
    { name: "sea", about: "A whale and little fish under the sea" },
    { name: "balloons", about: "Hot air balloons over the hills" },
    { name: "fox", about: "A fox asleep in the autumn woods" },
    { name: "lighthouse", about: "A lighthouse and little sailboats" },
    { name: "cabin", about: "A log cabin and a deer by the frozen lake" },
    { name: "desert", about: "A camper under the desert stars" },
    { name: "cottage", about: "A cottage with apples and flowers" },
    { name: "owls", about: "Four owls in the moonlight" },
    { name: "farm", about: "Sheep, a cow and a red barn on the farm" },
    { name: "rain", about: "Umbrellas outside the bookshop" },
    { name: "beach", about: "A sandcastle and a crab at the beach" },
    { name: "knitting", about: "A kitten in the knitting basket" },
    { name: "train", about: "A steam train crossing the valley" },
    { name: "carousel", about: "Horses on the carousel at the fair" },
    { name: "pond", about: "Frogs and water lilies on the pond" },
    { name: "bakery", about: "Pies and cookies in the kitchen" },
    { name: "flowershop", about: "A bicycle outside the flower shop" },
    { name: "orchard", about: "Apple picking with a pony and a scarecrow" },
    // For the holidays in holidays.js, by their names there. They come out with the holiday's look, and are the day's picture on the day itself.
    { name: "newyear", about: "The town clock at midnight, with fireworks", holiday: ["New Year’s Eve", "New Year’s Day"] },
    { name: "shamrock", about: "A cottage, a rainbow and a pot of gold", holiday: "St. Patrick’s Day" },
    { name: "mother", about: "Tea and cake under the roses, with ducklings", holiday: "Mother’s Day" },
    { name: "valentine", about: "Two birds on a bench with heart balloons", holiday: "Valentine’s Day" },
    { name: "easter", about: "Bunnies, chicks and eggs in the meadow", holiday: "Easter" },
    { name: "fireworks", about: "Fireworks and sailboats on the lake", holiday: "Fourth of July" },
    { name: "halloween", about: "A crooked old house on Halloween night", holiday: "Halloween" },
    { name: "thanksgiving", about: "Turkeys beside the pie stand in the fall", holiday: "Thanksgiving" }
  ];
  var SIZES = { 24: { cols: 6, rows: 4 }, 12: { cols: 4, rows: 3 } };

  var christmas = window.dressPage(); // from look.js
  var $ = function (id) { return document.getElementById(id); };
  var table = $("table"), guide = $("guide");

  // In season the Christmas pictures come first; the rest of the year they stay away.
  var choices = PICTURES.filter(function (p) { return p.holiday ? window.holiday && [].concat(p.holiday).indexOf(window.holiday.name) > -1 : christmas || !p.christmas; });
  var daily = choices.filter(function (p) { return !!p.christmas === christmas && !p.holiday; }), special = choices.filter(function (p) { return p.holiday && window.holiday.today; })[0];

  // Every picture keeps its own progress, so changing pictures never loses any.
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem("jigsaw")) || {}; } catch (e) {}
  var games = saved.games || {}, count = SIZES[saved.count] ? saved.count : 24;
  var today = window.daily, URL_HERE = "jigsaw.html";
  function todays() { return special || daily[today.today % daily.length]; }
  var picture = choices.filter(function (p) { return p.name === saved.picture; })[0];
  // Each day starts with its own picture. One left from another day waits under Pictures.
  if (!picture || !underway(games[picture.name + "-" + count]) || (saved.day && saved.day !== today.today)) picture = todays();
  var allDone = false; // set once the picture on the table is finished

  var game, pieces, shape, chosen = null, drag = null, loading = 0;

  function underway(g) { return !!g && g.spots.some(function (s) { return s !== "home"; }) && g.spots.some(Boolean); }
  function complete(g) { return !!g && g.spots.every(function (s) { return s === "home"; }); }
  function save() {
    try { localStorage.setItem("jigsaw", JSON.stringify({ day: today.today, picture: picture.name, count: count, games: games })); } catch (e) {}
  }
  function shuffled(n, random) {
    var list = [];
    for (var i = 0; i < n; i++) list.splice(Math.floor(random() * (i + 1)), 0, i);
    return list;
  }

  function ready() { document.documentElement.classList.remove("waiting"); } // drawn, so nothing will jump

  // keep: leave a finished picture on the table instead of starting it again
  function open(keep) {
    var key = picture.name + "-" + count, mine = picture === todays();
    // Today's picture is cut and mixed up the same way for everyone.
    var random = mine ? today.from(today.today * 1000 + 500 + count) : Math.random;
    // spots: null is in the tray, "home" is in place, [x, y] is loose on the board (0 to 1 across and down)
    // tray: which place in the tray each piece has. bumps: which way each join points. helped: pieces placed for her.
    if (!underway(games[key]) && !(keep && complete(games[key]))) games[key] = {
      tray: shuffled(count, random),
      bumps: shuffled(count * 2, random).map(function (n) { return n % 2 ? 1 : -1; }),
      helped: []
    };
    games[key].spots = games[key].spots || games[key].tray.map(function () { return null; });
    if ($("day")) $("day").textContent = mine ? "Today’s picture" + (document.documentElement.classList.contains("knows") ? "" : ", the same for everyone") : "An extra picture";
    game = games[key];
    chosen = drag = pieces = null; // the last picture's pieces can't be moved while this one is on its way
    $("size").textContent = count === 24 ? "Bigger pieces" : "Smaller pieces";
    save();
    var turn = ++loading, image = new Image(), from = "jigsaw/" + picture.name + ".svg", again = 0;
    image.onload = function () {
      if (turn !== loading) return;
      guide.src = image.src;
      guide.alt = picture.about;
      cut(image);
      refresh();
      ready();
    };
    image.onerror = function () {
      if (turn !== loading) return;
      if (!again++) return setTimeout(function () { if (turn === loading) image.src = from; }, 600); // a weak signal often comes back
      ready();
      say("The picture didn’t load. Try another one.");
    };
    image.src = from;
  }

  // ---- Cutting the picture into pieces ----
  // One side of a piece, from a to b. bump: 1 sticks out to the left of the way it's going, -1 goes in, 0 is flat.
  var KNOB = [[0, 0, .35, .15, .37, .05], [.40, 0, .38, -.05, .38, -.05], [.20, -.2, .5, -.2, .5, -.2], [.80, -.2, .62, -.05, .62, -.05], [.60, 0, .63, .05, .63, .05], [.65, .15, 1, 0, 1, 0]];
  function side(path, ax, ay, bx, by, bump, deep) {
    if (!bump) return path.lineTo(bx, by);
    var dx = bx - ax, dy = by - ay, long = Math.sqrt(dx * dx + dy * dy), nx = -dy / long * deep * bump, ny = dx / long * deep * bump;
    KNOB.forEach(function (k) {
      var p = [];
      for (var i = 0; i < 6; i += 2) p.push(ax + dx * k[i] + nx * k[i + 1], ay + dy * k[i] + ny * k[i + 1]);
      path.bezierCurveTo.apply(path, p);
    });
  }
  // On a screen turned sideways the loose pieces wait beside the picture, not under it.
  var sideways = matchMedia("(orientation: landscape) and (min-width: 40rem)"), beside;
  function cut(image) {
    beside = sideways.matches;
    var grid = SIZES[count], W = beside ? (table.clientWidth - 14) / 2 : table.clientWidth, H = W * 3 / 4, w = W / grid.cols, h = H / grid.rows;
    var deep = Math.min(w, h), edge = Math.ceil(deep * .22), sharp = Math.min(3, window.devicePixelRatio || 1);
    shape = { W: W, H: H, w: w, h: h, edge: edge, cols: grid.cols, rows: grid.rows, small: w / (w + edge * 2) * .98 };
    table.style.height = (beside ? H : H * 2 + 14) + "px";
    allDone = false;

    var whole = document.createElement("canvas"); // one sharp copy, so the drawing is only worked out once
    whole.width = Math.round(W * sharp);
    whole.height = Math.round(H * sharp);
    whole.getContext("2d").drawImage(image, 0, 0, whole.width, whole.height);

    [].slice.call(table.querySelectorAll(".piece")).forEach(function (p) { p.remove(); });
    pieces = game.spots.map(function (_, n) {
      var col = n % grid.cols, row = Math.floor(n / grid.cols), full = [w + edge * 2, h + edge * 2];
      var canvas = document.createElement("canvas"), pen = canvas.getContext("2d");
      canvas.width = Math.ceil(full[0] * sharp);
      canvas.height = Math.ceil(full[1] * sharp);
      pen.scale(canvas.width / full[0], canvas.height / full[1]);
      pen.translate(edge, edge);
      var right = game.bumps[n * 2], under = game.bumps[n * 2 + 1];
      pen.beginPath();
      pen.moveTo(0, 0);
      side(pen, 0, 0, w, 0, row ? -game.bumps[(n - grid.cols) * 2 + 1] : 0, deep);
      side(pen, w, 0, w, h, col < grid.cols - 1 ? right : 0, deep);
      side(pen, w, h, 0, h, row < grid.rows - 1 ? under : 0, deep);
      side(pen, 0, h, 0, 0, col ? -game.bumps[(n - 1) * 2] : 0, deep);
      pen.closePath();
      pen.save();
      pen.clip();
      pen.drawImage(whole, -col * w, -row * h, W, H);
      pen.lineWidth = 3;
      pen.strokeStyle = "#ffffff59";
      pen.stroke();
      pen.restore();
      pen.lineWidth = .8;
      pen.strokeStyle = "#43291d80";
      pen.stroke();

      var b = document.createElement("button");
      b.type = "button";
      b.className = "piece";
      b.setAttribute("data-piece", n);
      b.setAttribute("aria-label", "Piece " + (game.tray[n] + 1));
      b.style.width = full[0] + "px";
      b.style.height = full[1] + "px";
      b.appendChild(canvas);
      table.appendChild(b);
      return b;
    });
  }

  // ---- Putting the pieces where they belong ----
  function homeOf(n) { return { x: (n % shape.cols + .5) * shape.w, y: (Math.floor(n / shape.cols) + .5) * shape.h }; }
  function place(n, x, y, scale) { // x and y: the middle of the piece
    pieces[n].style.transform = "translate(" + (x - shape.w / 2 - shape.edge) + "px," + (y - shape.h / 2 - shape.edge) + "px) scale(" + scale + ")";
  }
  function settle(n) {
    var spot = game.spots[n], b = pieces[n], at;
    b.classList.toggle("home", spot === "home");
    b.disabled = spot === "home";
    b.style.zIndex = spot === "home" ? 1 : spot ? 3 : 2;
    if (spot === "home") { at = homeOf(n); return place(n, at.x, at.y, 1); }
    if (spot) return place(n, spot[0] * shape.W, spot[1] * shape.H, 1);
    at = homeOf(game.tray[n]);
    place(n, at.x + (beside ? shape.W + 14 : 0), at.y + (beside ? 0 : shape.H + 14), shape.small);
  }
  function refresh() {
    pieces.forEach(function (_, n) { settle(n); });
    check();
  }
  function check() {
    var left = game.spots.filter(function (s) { return s !== "home"; }).length, done = !left;
    table.classList.toggle("finished", done);
    if (done) table.style.height = shape.H + "px";
    $("help").hidden = $("size").hidden = done;
    $("next").textContent = done ? "Another picture" : "Pictures";
    save();
    if (done && allDone) return;
    allDone = done;
    if (!done) return say("");
    var mine = picture === todays(), helped = game.helped || [], rows = [];
    if (mine) today.finish(URL_HERE);
    for (var n = 0; n < count; n += shape.cols) rows.push(game.spots.slice(n, n + shape.cols).map(function (_, i) {
      return helped.indexOf(n + i) < 0 ? "🧩" : "💡";
    }).join(""));
    today.note($("say"), { game: "Jigsaw Puzzle", url: URL_HERE, title: "You finished it!", today: mine,
      result: rows.concat(count + " pieces, " + (helped.length ? helped.length + " placed for me" : "no help")) });
  }
  function say(words) { if ($("say").textContent !== words) $("say").textContent = words; }
  function drop(n, x, y) {
    var home = homeOf(n), near = Math.min(shape.w, shape.h) * .45;
    var close = Math.abs(x - home.x) < near && Math.abs(y - home.y) < near;
    var onBoard = x > 0 && x < shape.W && y > 0 && y < shape.H;
    game.spots[n] = close ? "home" : onBoard ? [x / shape.W, y / shape.H] : null;
    settle(n);
    if (close && today.move) today.move(pieces[n].firstChild, "pop", 160); // it clicks in as it lands
    check();
    if (allDone) today.celebrate();
  }
  function choose(n) {
    chosen = n;
    if (!pieces) return;
    pieces.forEach(function (b, i) { b.classList.toggle("chosen", i === n); });
  }

  // Slide a piece, or tap it and then tap where it goes.
  table.addEventListener("pointerdown", function (e) {
    if (drag || !pieces) return;
    var b = e.target.closest(".piece");
    if (!b) {
      if (chosen === null) return;
      var box = table.getBoundingClientRect(), n = chosen;
      choose(null);
      return drop(n, e.clientX - box.left, e.clientY - box.top);
    }
    drag = { id: e.pointerId, n: Number(b.getAttribute("data-piece")), x: e.clientX, y: e.clientY,
      lift: e.pointerType === "mouse" ? 0 : shape.h * .5 }; // held a little above her finger, so she can see it
    b.setPointerCapture(e.pointerId);
  });
  table.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.at && Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 6) return;
    if (!drag.at) choose(null);
    var box = table.getBoundingClientRect(), b = pieces[drag.n];
    drag.at = { x: e.clientX - box.left, y: e.clientY - box.top - drag.lift };
    b.classList.add("held");
    b.style.zIndex = 10;
    place(drag.n, drag.at.x, drag.at.y, 1);
  });
  function letGo(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    pieces[d.n].classList.remove("held");
    if (e.type === "pointercancel") return settle(d.n);
    if (d.at) return drop(d.n, d.at.x, d.at.y);
    choose(chosen === d.n ? null : d.n);
  }
  table.addEventListener("pointerup", letGo);
  table.addEventListener("pointercancel", letGo);
  table.addEventListener("click", function (e) { // keyboards and VoiceOver: the piece goes straight to its place
    var b = e.target.closest(".piece");
    if (e.detail === 0 && b && e.pointerType !== "touch" && e.pointerType !== "mouse") sendHome(Number(b.getAttribute("data-piece")));
  });
  function sendHome(n) {
    if (!pieces) return;
    var home = homeOf(n);
    choose(null);
    pieces[n].style.zIndex = 10;
    drop(n, home.x, home.y);
  }

  $("help").addEventListener("click", function () {
    if (!pieces || drag) return;
    var n = chosen !== null ? chosen : game.spots.findIndex(function (s) { return s !== "home"; });
    if (n < 0) return;
    game.helped = (game.helped || []).concat(n);
    sendHome(n);
    if (window.daily.reveal) window.daily.reveal(table); // an older daily.js has none
  });
  $("size").addEventListener("click", function () { count = count === 24 ? 12 : 24; open(); });

  // ---- Choosing a picture, in a sheet like the menus on the home page ----
  var gallery = document.createElement("dialog");
  gallery.className = "gallery";
  gallery.setAttribute("aria-labelledby", "gallery-title");
  gallery.innerHTML = '<div class="sheet-bar"><h2 id="gallery-title">Choose a picture</h2><button class="quiet" type="button">Done</button></div>' +
    '<div class="sheet-body"><div class="pictures"></div></div>';
  document.body.appendChild(gallery);
  function closeGallery() {
    if (gallery.classList.contains("closing")) return;
    gallery.classList.add("closing");
    setTimeout(function () {
      gallery.classList.remove("closing");
      gallery.close();
    }, document.documentElement.classList.contains("still") ? 0 : 230);
  }
  function choice(p) {
    var button = document.createElement("button"), image = document.createElement("img"), words = document.createElement("span");
    var mine = Object.keys(SIZES).map(function (n) { return games[p.name + "-" + n]; });
    var notes = [p === todays() && "Today’s", mine.some(underway) ? "Started" : mine.some(complete) && "Finished"].filter(Boolean);
    button.type = "button";
    button.setAttribute("aria-label", [p.about].concat(notes.map(function (n) { return n.toLowerCase(); })).join(", "));
    if (p === picture) button.setAttribute("aria-current", "true");
    image.src = "jigsaw/" + p.name + ".svg";
    image.alt = "";
    image.width = 160;
    image.height = 120;
    words.textContent = notes.join(" · ");
    button.appendChild(image);
    button.appendChild(words);
    button.addEventListener("click", function () {
      closeGallery();
      if (p === picture) return;
      picture = p;
      // One already started opens in the size it was started in.
      var started = Object.keys(SIZES).filter(function (n) { return underway(games[p.name + "-" + n]); }).map(Number);
      if (started.length && started.indexOf(count) < 0) count = started[0];
      open();
      scrollTo(0, 0);
    });
    return button;
  }
  $("next").addEventListener("click", function () {
    var list = gallery.querySelector(".pictures");
    list.textContent = "";
    [todays()].concat(choices.filter(function (p) { return p !== todays(); })).forEach(function (p) { list.appendChild(choice(p)); });
    gallery.showModal();
    gallery.querySelector(".sheet-body").scrollTop = 0;
  });
  gallery.querySelector(".quiet").addEventListener("click", closeGallery);
  gallery.addEventListener("click", function (e) { if (e.target === gallery) closeGallery(); }); // a tap beside the sheet
  gallery.addEventListener("cancel", function (e) { e.preventDefault(); closeGallery(); }); // the Escape key

  open(today.done(URL_HERE));
  var width = table.clientWidth;
  addEventListener("resize", function () {
    if ((table.clientWidth === width && sideways.matches === beside) || drag) return;
    width = table.clientWidth;
    open(true);
  });
})();
