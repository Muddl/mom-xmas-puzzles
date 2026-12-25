// The page of pieces: real ones where a script makes them, so this can't fall behind.
(function () {
  "use strict";
  var page = document.documentElement;
  var game = window.play({ key: "pieces", url: "pieces.html", game: "The pieces", thing: "piece", fresh: function () { return {}; }, draw: function () {} });
  game.keys(function () {}, function () {});
  game.start();
  window.daily.note(document.getElementById("say"), { game: "The pieces", url: "pieces.html", title: "All done!", today: true, result: ["Every piece in place"] });

  document.querySelectorAll(".moves button").forEach(function (b) {
    b.addEventListener("click", function () { if (b.textContent === "sparkle") game.sparkle(b); else game.move(b, b.textContent); });
  });
  document.getElementById("animations").addEventListener("click", function () {
    this.setAttribute("aria-checked", String(!page.classList.toggle("still")));
  });
  // Every holiday, by its drawing. The look comes off again with a second tap, or for another.
  window.HOLIDAYS.forEach(function (h) {
    var b = document.createElement("button"), name = document.createElement("span");
    b.type = "button";
    b.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true">' + window.holidayArt(h.art[0]) + "</svg>";
    name.textContent = h.name;
    b.appendChild(name);
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", function () {
      var on = b.getAttribute("aria-pressed") === "false";
      document.querySelectorAll("#holidays button").forEach(function (o) { o.setAttribute("aria-pressed", String(on && o === b)); });
      page.className = page.className.replace(/\s*\bon-[a-z]+/g, "").trim();
      if (on) page.classList.add("on-" + h.look);
    });
    document.getElementById("holidays").appendChild(b);
  });

  // These change this page only. The app's own choice is in Options.
  function pick(name, now, change) {
    document.querySelectorAll('input[name="' + name + '"]').forEach(function (dot) {
      dot.checked = dot.value === now;
      dot.addEventListener("change", function () { change(dot.value); });
    });
  }
  pick("colors", page.classList.contains("dark") ? "dark" : "light", function (v) { page.classList.toggle("dark", v === "dark"); });
  pick("season", game.christmas ? "christmas" : "everyday", function (v) { page.classList.toggle("christmas", v === "christmas"); });
})();
