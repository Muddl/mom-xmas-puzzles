// Tries the internet first so edits show up the next time she opens the app,
// and falls back to the saved copy when she is offline or the signal is slow.
var CACHE = "mom-puzzles";
var FILES = ["./", "styles.css", "app.js", "news.js", "pick.js", "puzzles.js", "pictures.js", "holidays.js", "look.js", "dark.js", "daily.js", "guides.js", "garden.js", "shop.html", "shop.css", "card-backs.css", "shop-things.js", "shop.js",
  "word-search.html", "word-search.js", "letter.html", "letter.css", "letter.js", "flower-beds.html", "flower-beds.css", "flower-beds.js", "tiles.html", "tiles.css", "tiles.js", "play.js", "decorate.html", "decorate.css", "decorate-scenes.js", "decorate.js", "seek.html", "seek.css", "seek-things.js", "seek-places.js", "seek.js", "pairs.html", "pairs.css", "pairs.js", "calendar.html", "calendar.css", "calendar.js", "untangle.html", "untangle.css", "untangle-pictures.js", "untangle.js", "mystery.html", "mystery.css", "mystery-art.js", "mystery.js", "sudoku.html", "sudoku.css", "sudoku.js", "quilt.html", "quilt.css", "quilt.js", "wreath.html", "wreath.css", "wreath-words.js", "wreath.js", "saying.html", "saying.css", "sayings.js", "saying.js", "places.html", "places.css", "places-map.js", "places.js", "trivia.html", "trivia.css", "trivia-questions.js", "trivia.js", "crossword.html", "crossword.css", "crossword-words.js", "crossword.js", "hidden-pictures.html", "hidden-pictures.css", "hidden-pictures.js", "cards.html", "cards.css", "card-rules.js", "cards.js", "jigsaw.html", "jigsaw.css", "jigsaw.js",
  "jigsaw/gingerbread.svg", "jigsaw/penguins.svg", "jigsaw/reindeer.svg",
  "jigsaw/village.svg", "jigsaw/fireside.svg", "jigsaw/cardinals.svg", "jigsaw/garden.svg", "jigsaw/teatime.svg", "jigsaw/sea.svg",
  "jigsaw/balloons.svg", "jigsaw/fox.svg", "jigsaw/lighthouse.svg", "jigsaw/desert.svg", "jigsaw/cottage.svg", "jigsaw/owls.svg", "jigsaw/farm.svg",
  "jigsaw/beach.svg", "jigsaw/knitting.svg", "jigsaw/train.svg", "jigsaw/pond.svg", "jigsaw/bakery.svg", "jigsaw/flowershop.svg", "jigsaw/cabin.svg", "jigsaw/rain.svg", "jigsaw/carousel.svg", "jigsaw/orchard.svg",
  "jigsaw/newyear.svg", "jigsaw/shamrock.svg", "jigsaw/mother.svg", "jigsaw/valentine.svg", "jigsaw/easter.svg", "jigsaw/fireworks.svg", "jigsaw/halloween.svg", "jigsaw/thanksgiving.svg",
  "move.html", "move.css", "move.js", "saves.js", "qr.js",
  "pieces.html", "pieces.css", "pieces.js", "manifest.webmanifest",
  "fonts/Caprasimo-400.woff2", "fonts/AlegreyaSans-400.woff2", "fonts/AlegreyaSans-500.woff2",
  "fonts/AlegreyaSans-700.woff2", "icons/icon-192.png", "icons/tab-christmas.png", "icons/tab-everyday.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", function (event) {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(function (cache) {
    return cache.addAll(FILES.map(function (f) { return new Request(f, { cache: "reload" }); }));
  }));
});

self.addEventListener("activate", function (event) { event.waitUntil(self.clients.claim()); });

// A page is made of a dozen files, one after another, so a weak signal is only waited for once. After that the saved
// copies come straight away, until a file arrives quickly again or a minute has gone by.
var WAIT = 1500, QUICK = 700, weakUntil = 0; // in thousandths of a second

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;

  event.respondWith(caches.open(CACHE).then(function (cache) {
    var key = request.url.split(/[?#]/)[0].replace(/index\.html$/, "");
    return cache.match(key).then(function (saved) {
      var asked = Date.now();
      var fresh = fetch(request.url, { cache: "no-cache" }).then(function (response) {
        weakUntil = Date.now() - asked < QUICK ? 0 : Date.now() + 60000;
        if (!response.ok) return saved || response;
        function show() { return response; } // even when the phone has no room to save it
        return cache.put(key, response.clone()).then(show, show);
      });
      if (!saved) return fresh;
      var arrived = false;
      function over() { arrived = true; }
      event.waitUntil(fresh.then(over, over));
      var weak = Date.now() < weakUntil;
      var slow = new Promise(function (resolve) {
        setTimeout(function () {
          if (!arrived && !weak) weakUntil = Date.now() + 60000;
          resolve(saved);
        }, weak ? 0 : WAIT);
      });
      return Promise.race([fresh.catch(function () { return saved; }), slow]);
    });
  }).catch(function () { return fetch(request); })); // the saved copies can't be reached
});
