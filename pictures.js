/* The little drawing for each puzzle. In puzzles.js, "picture" is one of these names.
   An emoji works there too, so a new puzzle doesn't need a drawing. */
(function () {
  "use strict";
  var red = "var(--terracotta)", green = "var(--sage-deep)", mid = "var(--sage)", gold = "var(--ochre)", pale = "var(--paper)";

  function box(x, y, w, h, fill, r) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r || 0) + '" fill="' + fill + '"/>';
  }
  function dot(x, y, r, fill) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"/>'; }
  function line(d, color, width) {
    return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + (width || 3) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  function shape(d, fill) { return '<path d="' + d + '" fill="' + fill + '"/>'; }
  function letter(x, y, text, size, fill) {
    return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" text-anchor="middle" font-family="Caprasimo,Georgia,serif" fill="' + fill + '">' + text + "</text>";
  }
  function petals(fill) {
    var out = "";
    for (var i = 0; i < 6; i++) out += '<ellipse cx="24" cy="13" rx="6" ry="9" fill="' + fill + '" transform="rotate(' + i * 60 + ' 24 24)"/>';
    return out;
  }

  var drawings = {
    groups: box(5, 5, 17, 17, gold, 4) + box(26, 5, 17, 17, gold, 4) + box(5, 26, 17, 17, red, 4) + box(26, 26, 17, 17, green, 4),
    strands: line("M10 11 24 11 37 24 24 37 10 37", gold, 5) + dot(10, 11, 6, red) + dot(24, 11, 6, red) + dot(37, 24, 6, red) + dot(24, 37, 6, red) + dot(10, 37, 6, red) + dot(10, 24, 5, mid),
    waffle: box(5, 5, 38, 38, gold, 9) + box(11, 11, 11, 11, pale, 2) + box(26, 11, 11, 11, pale, 2) + box(11, 26, 11, 11, pale, 2) + box(26, 26, 11, 11, pale, 2),
    flower: petals(red) + dot(24, 24, 7, gold),
    crossword: box(5, 5, 38, 38, green, 6) + box(9, 9, 14, 14, pale, 2) + box(25, 25, 14, 14, pale, 2) + box(25, 9, 14, 14, pale, 2) + letter(32, 21, "A", 13, red) + letter(32, 37, "?", 13, red),
    chain: '<g transform="rotate(-40 24 24)"><rect x="3" y="16" width="24" height="16" rx="8" fill="none" stroke="' + red + '" stroke-width="5"/><rect x="21" y="16" width="24" height="16" rx="8" fill="none" stroke="' + green + '" stroke-width="5"/></g>',
    magnifier: line("M30 30 42 42", green, 6) + dot(20, 20, 15, green) + dot(20, 20, 10.5, pale) + letter(20, 26, "a", 17, red),
    jigsaw: shape("M6 16h10c-3-9 11-9 8 0h10v10c9-3 9 11 0 8v9H6V34c8 3 8-11 0-8z", red),
    film: box(4, 9, 40, 30, green, 4) + box(12, 14, 24, 20, gold, 2) + box(6.5, 13, 3, 5, pale) + box(6.5, 21.5, 3, 5, pale) + box(6.5, 30, 3, 5, pale) + box(38.5, 13, 3, 5, pale) + box(38.5, 21.5, 3, 5, pale) + box(38.5, 30, 3, 5, pale) + shape("M20 18v12l10-6z", red),
    globe: dot(24, 24, 19, mid) + shape("M14 9c6-1 9 3 7 7s-8 3-9 8-5 3-7 1C5 17 9 11 14 9zM30 20c5-3 10-1 13 3 0 8-5 15-11 18-4-3-1-8-3-11s-3-7 1-10z", green),
    camera: box(4, 13, 40, 27, red, 6) + box(16, 7, 16, 9, red, 3) + dot(24, 26, 10, pale) + line("M24 20v6l4 3", green, 3),
    domino: '<g transform="rotate(20 24 24)">' + box(13, 4, 22, 40, green, 5) + line("M16 24h16", pale, 2) + dot(19, 10, 2.6, pale) + dot(29, 18, 2.6, pale) + dot(24, 14, 2.6, pale) + dot(19, 30, 2.6, gold) + dot(29, 30, 2.6, gold) + dot(19, 38, 2.6, gold) + dot(29, 38, 2.6, gold) + "</g>",
    waves: dot(33, 12, 6, gold) + line("M5 24c5-5 8-5 12 0s8 5 13 0 8-5 13 0", mid, 4) + line("M5 33c5-5 8-5 12 0s8 5 13 0 8-5 13 0", green, 4) + line("M5 42c5-5 8-5 12 0s8 5 13 0 8-5 13 0", green, 4),
    fish: shape("M4 24c7-13 22-14 30-3l10-7c-2 7-2 13 0 20l-10-7c-8 11-23 10-30-3z", gold) + dot(13, 22, 2.6, green) + line("M21 17c3 4 3 10 0 14", red, 2.5),
    search: box(5, 5, 38, 38, pale, 6) + '<rect x="2" y="17" width="44" height="14" rx="7" fill="' + gold + '" transform="rotate(45 24 24)"/>' + letter(13, 18, "J", 13, green) + letter(24, 29, "O", 13, red) + letter(35, 40, "Y", 13, green) + letter(35, 18, "S", 13, mid) + letter(13, 40, "E", 13, mid),
    ornament: box(20, 5, 8, 7, gold, 2) + dot(24, 27, 16, red) + line("M9 25c5 5 10-4 15 0s10 5 15 0", gold, 3) + line("M12 34c4 3 8-3 12 0s8 3 12 0", pale, 2),
    stocking: shape("M15 12h17v17c0 4 9 4 9 10 0 5-6 6-13 5-9-2-13-5-13-11z", red) + box(12, 5, 23, 9, pale, 4) + shape("M31 40c1-5 4-8 9-7 2 5 0 10-9 11z", green) + dot(22, 25, 2.6, gold),
    santa: shape("M8 31C10 14 20 5 31 8c7 2 10 8 9 15-3-3-5-4-7-4 3 4 5 8 6 12z", red) + box(4, 29, 38, 10, pale, 5) + dot(40, 25, 5, pale),
    letters: box(4, 13, 19, 22, red, 4) + box(25, 13, 19, 22, green, 4) + letter(13.5, 30, "A", 17, pale) + letter(34.5, 30, "Z", 17, pale),
    picture: box(4, 8, 40, 32, gold, 5) + box(8, 12, 32, 24, pale, 2) + dot(32, 18, 3.5, gold) + shape("M8 36l10-14 8 9 5-5 9 10z", green),
    bulb: dot(24, 19, 14, gold) + box(17, 31, 14, 5, green, 2) + box(19, 37, 10, 5, green, 2) + line("M20 19l4 4 4-4M24 23v8", pale, 2.5),
    tree: shape("M24 4l10 13h-5l8 10h-5l8 11H8l8-11h-5l8-10h-5z", green) + box(21, 38, 6, 7, red) + dot(24, 6, 4, gold) + dot(21, 24, 2.4, red) + dot(28, 32, 2.4, gold) + dot(18, 34, 2.4, red),
    heart: shape("M24 41S6 30 6 17.5A9.5 9.5 0 0 1 24 13a9.5 9.5 0 0 1 18 4.5C42 30 24 41 24 41z", red),
    pencil: box(6, 9, 30, 34, pale, 5) + line("M12 18h16M12 25h12M12 32h8", mid, 3) + '<g transform="rotate(40 34 22)">' + box(30, 6, 9, 24, red, 2) + shape("M30 30h9l-4.5 8z", gold) + "</g>"
  };

  window.drawPicture = function (name) {
    var span = document.createElement("span");
    span.className = "picture";
    span.setAttribute("aria-hidden", "true");
    if (drawings[name]) span.innerHTML = '<svg viewBox="0 0 48 48">' + drawings[name] + "</svg>";
    else span.textContent = name || "🧩";
    return span;
  };
})();
