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
  function heartAt(x, y, size) {
    return '<path transform="translate(' + x + " " + y + ") scale(" + size + ')" d="M0 7C-9 0-6-6.5-3-6.5-1.3-6.5 0-5 0-4 0-5 1.3-6.5 3-6.5 6-6.5 9 0 0 7z" fill="' + red + '"/>';
  }
  function petals(fill) {
    var out = "";
    for (var i = 0; i < 6; i++) out += '<ellipse cx="24" cy="13" rx="6" ry="9" fill="' + fill + '" transform="rotate(' + i * 60 + ' 24 24)"/>';
    return out;
  }

  var drawings = {
    sudoku: box(5, 5, 38, 38, pale, 6) + box(17.5, 17.5, 13, 13, gold, 0) + line("M17.7 5.5v37M30.3 5.5v37M5.5 17.7h37M5.5 30.3h37", green, 2.4) + letter(11.5, 16, "4", 11, red) + letter(24, 28.5, "9", 11, green) + letter(36.5, 41, "2", 11, red),
    mystery: line("M30 30 41 41", red, 7) + dot(20, 20, 15.5, green) + dot(20, 20, 11.5, pale) + letter(20, 27, "?", 20, red),
    tangle: line("M10 12 38 34M38 12 10 36M10 12 38 12", mid, 3) + dot(10, 12, 7, red) + dot(38, 12, 7, gold) + dot(10, 36, 7, green) + dot(38, 35, 7, red) + dot(10, 12, 2.5, pale) + dot(38, 12, 2.5, pale) + dot(10, 36, 2.5, pale) + dot(38, 35, 2.5, pale),
    cake: box(8, 25, 32, 15, gold, 3) + box(13, 14, 22, 12, gold, 3) + shape("M8 28c0-5 32-5 32 0v3c-3 5-6 0-8 0s-5 5-8 0-5 0-8 0-6 4-8 0z", red) + shape("M13 17c0-4 22-4 22 0v2c-3 4-5 0-8 0s-4 4-7 0-5 3-7 0z", red) + line("M24 12V8", green, 3.4) + dot(24, 4.5, 2.6, red) + line("M4 42h40", mid, 4),
    egg: shape("M24 3c9 0 16 14 16 24S33 45 24 45 8 37 8 27 15 3 24 3z", gold) + line("M10 21l5 5 4.700-5 4.300 5 4.300-5 4.700 5 5-5", red, 3.4) + line("M10 33h28", green, 3.4),
    snowman: box(4, 4, 40, 40, mid, 8) + dot(24, 34, 10, pale) + dot(24, 20, 7.5, pale) + shape("M16.500 14h15v-2.500h-3V5h-9v6.500h-3z", green) + shape("M17 24c4 3 10 3 14 0l1 3.500c-2 1.500-4 2-5 2l.500 6h-3.500l-.500-6c-2 0-4.500-.500-7-2z", red) + dot(21.5, 18.5, 1.2, green) + dot(26.5, 18.5, 1.2, green) + shape("M24 20.500l7 1.500-7 1z", gold) + line("M14 32L8 26M34 32l6-6", green, 2.2),
    pumpkin: line("M24 13c-1-4 1-7 4-8", green, 4) + shape("M24 13c22-9 27 31 5 31H19C-3 44 2 4 24 13z", red) + shape("M12 27l5-8 5 8zM26 27l5-8 5 8zM11 31c8 5 18 5 26 0-2 12-24 12-26 0z", gold),
    blocks: box(4, 4, 40, 40, gold, 7) + shape("M8 10a2 2 0 0 1 2-2h17v9H17v10H8z", red) + shape("M8 29h9v2h10v9H10a2 2 0 0 1-2-2z", green) + shape("M29 8h9a2 2 0 0 1 2 2v17H29z", mid) + shape("M29 29h11v9a2 2 0 0 1-2 2h-9z", red) + box(18.5, 18.5, 9, 10.5, pale, 2),
    calendar: box(6, 9, 36, 34, pale, 6) + box(6, 9, 36, 11, red, 5) + line("M15 5v8M33 5v8", green, 3.5) + heartAt(24, 32, 1.1),
    seek: box(4, 4, 40, 40, gold, 9) + dot(17, 21, 7.5, pale) + dot(31, 21, 7.5, pale) + dot(18.5, 22.5, 3.4, green) + dot(32.5, 22.5, 3.4, green) + shape("M4 35c0-6 4-9 8-7 2-5 9-5 11-1 3-4 9-3 11 1 5-2 10 1 10 7a9 9 0 0 1-9 9H13a9 9 0 0 1-9-9z", mid),
    moon: shape("M30 6a18 18 0 1 0 13 26A16 16 0 0 1 30 6z", gold) + dot(37, 13, 2.6, red) + dot(43, 21, 1.8, green) + dot(33, 21, 1.8, green),
    groups: box(5, 5, 17, 17, gold, 4) + box(26, 5, 17, 17, gold, 4) + box(5, 26, 17, 17, red, 4) + box(26, 26, 17, 17, green, 4),
    strands: line("M10 11 24 11 37 24 24 37 10 37", gold, 5) + dot(10, 11, 6, red) + dot(24, 11, 6, red) + dot(37, 24, 6, red) + dot(24, 37, 6, red) + dot(10, 37, 6, red) + dot(10, 24, 5, mid),
    quilt: box(4, 4, 40, 40, red, 8) + [gold, pale, green, pale, gold, pale, green, pale, gold].map(function (fill, i) { return box(8 + i % 3 * 11.3, 8 + Math.floor(i / 3) * 11.3, 9.6, 9.6, fill, 2.5); }).join(""),
    saying: box(4, 6, 40, 27, gold, 8) + shape("M14 31 14 42 25 31z", gold) + box(9, 13, 9, 12, pale, 2) + box(20, 13, 9, 12, pale, 2) + box(31, 13, 9, 12, red, 2) + letter(24.5, 23, "A", 11, green) + letter(35.5, 23, "?", 11, pale),
    wreath: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (i) { return '<ellipse cx="24" cy="8" rx="4" ry="7.5" fill="' + (i % 2 ? green : mid) + '" transform="rotate(' + i * 30 + ' 24 24) rotate(62 24 8)"/>'; }).join("") + dot(11, 15, 3, red) + dot(37, 15, 3, red) + dot(24, 7, 3, gold) + line("M24 39 16 34 16 44 32 34 32 44z", red, 3) + dot(24, 39, 3.5, red),
    beds: box(5, 5, 18, 18, mid, 4) + box(25, 5, 18, 18, gold, 4) + box(5, 25, 18, 18, gold, 4) + box(25, 25, 18, 18, mid, 4) + '<g transform="translate(22 2) scale(.5)">' + petals(red) + dot(24, 24, 7, pale) + '</g><g transform="translate(2 22) scale(.5)">' + petals(red) + dot(24, 24, 7, pale) + "</g>",
    pixels: box(4, 4, 40, 40, gold, 6) + ["01010", "11111", "11111", "01110", "00100"].map(function (row, y) {
      return row.split("").map(function (on, x) { return box(8 + x * 6.6, 8 + y * 6.6, 5.6, 5.6, on === "1" ? red : pale, 1); }).join("");
    }).join(""),
    crossword: box(5, 5, 38, 38, green, 6) + box(9, 9, 14, 14, pale, 2) + box(25, 25, 14, 14, pale, 2) + box(25, 9, 14, 14, pale, 2) + letter(32, 21, "A", 13, red) + letter(32, 37, "?", 13, red),
    chain: '<g transform="rotate(-40 24 24)"><rect x="3" y="16" width="24" height="16" rx="8" fill="none" stroke="' + red + '" stroke-width="5"/><rect x="21" y="16" width="24" height="16" rx="8" fill="none" stroke="' + green + '" stroke-width="5"/></g>',
    magnifier: line("M30 30 42 42", green, 6) + dot(20, 20, 15, green) + dot(20, 20, 10.5, pale) + letter(20, 26, "a", 17, red),
    jigsaw: shape("M6 16h10c-3-9 11-9 8 0h10v10c9-3 9 11 0 8v9H6V34c8 3 8-11 0-8z", red),
    film: box(4, 9, 40, 30, green, 4) + box(12, 14, 24, 20, gold, 2) + box(6.5, 13, 3, 5, pale) + box(6.5, 21.5, 3, 5, pale) + box(6.5, 30, 3, 5, pale) + box(38.5, 13, 3, 5, pale) + box(38.5, 21.5, 3, 5, pale) + box(38.5, 30, 3, 5, pale) + shape("M20 18v12l10-6z", red),
    globe: dot(24, 24, 19, mid) + shape("M14 9c6-1 9 3 7 7s-8 3-9 8-5 3-7 1C5 17 9 11 14 9zM30 20c5-3 10-1 13 3 0 8-5 15-11 18-4-3-1-8-3-11s-3-7 1-10z", green),
    camera: box(4, 13, 40, 27, red, 6) + box(16, 7, 16, 9, red, 3) + dot(24, 26, 10, pale) + line("M24 20v6l4 3", green, 3),
    domino: '<g transform="rotate(20 24 24)">' + box(13, 4, 22, 40, green, 5) + line("M16 24h16", pale, 2) + dot(19, 10, 2.6, pale) + dot(29, 18, 2.6, pale) + dot(24, 14, 2.6, pale) + dot(19, 30, 2.6, gold) + dot(29, 30, 2.6, gold) + dot(19, 38, 2.6, gold) + dot(29, 38, 2.6, gold) + "</g>",
    die: '<rect x="9" y="9" width="30" height="30" rx="8" transform="rotate(-10 24 24)" fill="var(--terracotta)"/><g fill="var(--cream)" transform="rotate(-10 24 24)"><circle cx="17" cy="17" r="2.8"/><circle cx="31" cy="17" r="2.8"/><circle cx="24" cy="24" r="2.8"/><circle cx="17" cy="31" r="2.8"/><circle cx="31" cy="31" r="2.8"/></g>',    die: box(8, 8, 32, 32, red, 9) + dot(16.5, 16.5, 3, pale) + dot(31.5, 16.5, 3, pale) + dot(24, 24, 3, pale) + dot(16.5, 31.5, 3, pale) + dot(31.5, 31.5, 3, pale),
    question: box(4, 6, 40, 30, red, 9) + line("M15 34v8l9-7", red, 5) + line("M18.5 17c0-7 11.5-7 11.5 0 0 4-5.7 4-5.7 8", pale, 4) + dot(24.3, 30.5, 2.4, pale),
    search: box(5, 5, 38, 38, pale, 6) + '<rect x="2" y="17" width="44" height="14" rx="7" fill="' + gold + '" transform="rotate(45 24 24)"/>' + letter(13, 18, "J", 13, green) + letter(24, 29, "O", 13, red) + letter(35, 40, "Y", 13, green) + letter(35, 18, "S", 13, mid) + letter(13, 40, "E", 13, mid),
    ornament: box(20, 5, 8, 7, gold, 2) + dot(24, 27, 16, red) + line("M9 25c5 5 10-4 15 0s10 5 15 0", gold, 3) + line("M12 34c4 3 8-3 12 0s8 3 12 0", pale, 2),
    sleigh: box(12, 11, 12, 14, green, 2) + box(16.7, 11, 2.6, 14, gold) + box(23, 5, 11, 20, gold, 2) + box(27.2, 5, 2.6, 20, red) + shape("M4 14c6 0 6 9 12 9h18c4 0 6-3 6-8 5 1 5 17-8 18H15C6 33 8 19 4 18z", red) + line("M5 41h32c5 0 7-3 6-6M15 33v7M31 33v7", green, 3),
    santa: shape("M8 31C10 14 20 5 31 8c7 2 10 8 9 15-3-3-5-4-7-4 3 4 5 8 6 12z", red) + box(4, 29, 38, 10, pale, 5) + dot(40, 25, 5, pale),
    letters: box(4, 13, 19, 22, red, 4) + box(25, 13, 19, 22, green, 4) + letter(13.5, 30, "A", 17, pale) + letter(34.5, 30, "Z", 17, pale),
    picture: box(4, 8, 40, 32, gold, 5) + box(8, 12, 32, 24, pale, 2) + dot(32, 18, 3.5, gold) + shape("M8 36l10-14 8 9 5-5 9 10z", green),
    bulb: dot(24, 19, 14, gold) + box(17, 31, 14, 5, green, 2) + box(19, 37, 10, 5, green, 2) + line("M20 19l4 4 4-4M24 23v8", pale, 2.5),
    gingerbread: shape("M9 22L24 9l15 13v21H9z", "#C4824A") + shape("M24 3L3 22c2 5 6 3 8 0 2 3 5 2 6-2 3 2 5 0 7-4 2 4 4 6 7 4 1 4 4 5 6 2 2 3 6 5 8 0z", "#FFFDF8") + box(20, 30, 8, 13, "#8A4F2B") + dot(14, 30, 2.4, gold) + dot(34, 30, 2.4, green) + dot(24, 24, 2.6, red) + dot(24, 9, 2.6, red),
    tree: shape("M24 4l10 13h-5l8 10h-5l8 11H8l8-11h-5l8-10h-5z", green) + box(21, 38, 6, 7, red) + dot(24, 6, 4, gold) + dot(21, 24, 2.4, red) + dot(28, 32, 2.4, gold) + dot(18, 34, 2.4, red),
    twins: box(3, 9, 20, 30, green, 4) + box(25, 9, 20, 30, pale, 4) + dot(13, 24, 5, gold) + heartAt(35, 23, 1.1),
    pair: box(17, 15, 27, 29, mid, 4) + box(15, 13, 27, 29, gold, 4) + box(6, 6, 27, 29, mid, 4) + box(4, 4, 27, 29, pale, 4) + heartAt(17.5, 18.5, 1.2),
    little: [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2]].map(function (at, i) { return box(5 + at[0] * 13.5, 5 + at[1] * 13.5, 11.5, 11.5, i === 2 ? red : i % 3 ? pale : gold, 3); }).join("") + line("M18.5 24.2h11", green, 3),
    cards: '<g transform="rotate(-14 20 26)">' + box(6, 9, 22, 31, green, 4) + "</g>" + '<g transform="rotate(10 28 24)">' + box(19, 8, 22, 31, pale, 4) + heartAt(30, 23, 1.2) + "</g>",
    balloon: shape("M24 4c9 0 14 6 14 14S30 34 24 34 10 26 10 18 15 4 24 4z", red) + shape("M21 37l3-4 3 4z", red) + line("M24 37c-4 3 4 5 0 8", green, 2.5) + line("M17 16c0-3 2-5 5-6", pale, 2.5),
    solitaire: box(4, 6, 18, 25, green, 3) + box(26, 6, 18, 25, pale, 3) + heartAt(35, 18, 1) + line("M9 13h8M9 18h8M9 23h8", gold, 2.5) + box(12, 36, 24, 6, gold, 3),
    freecell: box(4, 5, 9, 12, mid, 2) + box(15, 5, 9, 12, mid, 2) + box(26, 5, 9, 12, mid, 2) + box(37, 5, 7, 12, mid, 2) + box(13, 20, 22, 25, pale, 3) + shape("M24 24c6 6 8 8 8 11 0 4-5 5-7 2l2 5h-6l2-5c-2 3-7 2-7-2 0-3 2-5 8-11z", green),
    peaks: shape("M2 40 12 16l10 24z", mid) + shape("M26 40l10-24 10 24z", mid) + shape("M10 40 24 9l14 31z", green) + shape("M24 9l5 11-5-2-5 2z", pale) + dot(39, 9, 4, gold),
    scorpion: line("M17 33c-9 2-13-2-12-8M31 33c9 2 13-2 12-8M18 38l-6 5M30 38l6 5", green, 3) + shape("M1 25c0-6 3-9 7-9l-2 5 5-1c1 5-4 8-10 5zM47 25c0-6-3-9-7-9l2 5-5-1c-1 5 4 8 10 5z", green) + line("M24 27c0-7 9-7 9-14 0-6-7-9-11-5", red, 6) + shape("M24 3l-9 7 9 3z", gold) + '<ellipse cx="24" cy="34" rx="9" ry="10" fill="' + red + '"/>' + line("M18 32h12M18 37h12", pale, 2),
    rummy: '<g transform="rotate(-22 24 42)">' + box(15, 8, 18, 27, red, 3) + '</g><g transform="rotate(0 24 42)">' + box(15, 6, 18, 27, gold, 3) + '</g><g transform="rotate(22 24 42)">' + box(15, 8, 18, 27, pale, 3) + heartAt(24, 20, 1) + "</g>",
    butterfly: shape("M23 23C18 8 4 6 5 16c1 7 9 9 18 7zM25 23C30 8 44 6 43 16c-1 7-9 9-18 7z", red) + shape("M23 25c-9-1-14 4-12 10 3 7 11 2 12-10zM25 25c9-1 14 4 12 10-3 7-11 2-12-10z", gold) + line("M24 17v20M24 17l-4-7M24 17l4-7", green, 3),
    whale: shape("M5 27c0-9 8-14 17-14 11 0 14 9 18 9 1-4-1-6-3-9 4 0 6 2 7 5 1-1 2-2 3-2 0 13-8 23-22 23C13 39 5 35 5 27z", green) + shape("M8 32c7 3 14 3 21 0-3 6-16 8-21 0z", pale) + dot(13, 24, 2, pale) + line("M18 9c0-4-4-5-6-3M18 9c0-4 4-5 6-3", mid, 2.5),
    potion: shape("M19 6h10v12l11 19c2 4-1 6-4 6H12c-3 0-6-2-4-6l11-19z", pale) + shape("M15 27h18l7 11c1 3-1 5-4 5H12c-3 0-5-2-4-5z", mid) + box(17, 4, 14, 5, red, 2) + dot(20, 34, 2.6, gold) + dot(28, 37, 3, red) + dot(28, 30, 1.8, pale),
    circle: '<circle cx="24" cy="24" r="17" fill="none" stroke="' + red + '" stroke-width="5" stroke-linecap="round" stroke-dasharray="92 20" transform="rotate(-60 24 24)"/>' + dot(24, 24, 3, green) + dot(16, 9, 4, gold),
    gavel: '<g transform="rotate(-40 24 20)">' + box(12, 11, 24, 13, red, 3) + box(9, 9, 5, 17, gold, 2) + box(34, 9, 5, 17, gold, 2) + box(21.5, 24, 5, 21, green, 2) + "</g>" + box(5, 39, 22, 5, green, 2),
    nine: [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return box(5 + i % 3 * 13.5, 5 + Math.floor(i / 3) * 13.5, 11.5, 11.5, i === 4 ? red : i % 2 ? gold : green, 3); }).join("") + letter(24.3, 28.5, "A", 12, pale),
    pin: shape("M4 18l12-5 16 5 12-5v26l-12 5-16-5-12 5z", mid) + line("M16 14v24M32 19v24", pale, 2) + shape("M24 33C15 22 14 18 14 14a10 10 0 0 1 20 0c0 4-1 8-10 19z", red) + dot(24, 14, 4, pale),
    detective: shape("M12 21C12 9 17 6 24 9c7-3 12 0 12 12z", green) + box(12, 17, 24, 5, red) + box(4, 21, 40, 6, green, 3) + dot(17, 35, 6, gold) + dot(17, 35, 3.4, pale) + dot(31, 35, 6, gold) + dot(31, 35, 3.4, pale) + line("M23 35h2", gold, 2.5),
    suspects: [0, 1, 2, 3].map(function (i) { var x = 5 + i % 2 * 20, y = 5 + Math.floor(i / 2) * 20, c = i === 2 ? red : green; return box(x, y, 18, 18, pale, 4) + dot(x + 9, y + 7, 3.4, c) + shape("M" + (x + 3) + " " + (y + 17) + "c0-7 12-7 12 0z", c); }).join(""),
    heart: shape("M24 41S6 30 6 17.5A9.5 9.5 0 0 1 24 13a9.5 9.5 0 0 1 18 4.5C42 30 24 41 24 41z", red),
    petal: [0, 1, 2, 3, 4].map(function (i) { return '<path transform="rotate(' + i * 72 + ' 24 25)" d="M24 25C13 19 13 8 19 4c1 2 3 3 5 3s4-1 5-3c6 4 6 15-5 21z" fill="' + red + '"/>'; }).join("") + dot(24, 25, 5.5, gold) + dot(24, 25, 2.4, pale),
    door: box(10, 4, 28, 40, green, 5) + box(15, 9, 18, 13, gold, 3) + dot(32, 28, 2.6, gold),
    envelope: box(4, 10, 40, 29, pale, 5) + line("M6 36 19 25M42 36 29 25", gold, 2.4) + shape("M5 13c0-2 2-3 4-3h30c2 0 4 1 4 3L26 27c-1 1-3 1-4 0z", gold) + dot(24, 26, 6.5, red) + heartAt(24, 26, .62),
    pencil: box(6, 9, 30, 34, pale, 5) + line("M12 18h16M12 25h12M12 32h8", mid, 3) + '<g transform="rotate(40 34 22)">' + box(30, 6, 9, 24, red, 2) + shape("M30 30h9l-4.5 8z", gold) + "</g>"
  };

  window.drawPicture = function (name) {
    var span = document.createElement("span");
    span.className = "picture";
    span.setAttribute("aria-hidden", "true");
    if (drawings[name]) span.innerHTML = '<svg viewBox="0 0 48 48">' + drawings[name] + "</svg>";
    else span.textContent = !name || /^\w+$/.test(name) ? "🧩" : name; // an emoji, or a puzzle piece for a name that isn't here
    return span;
  };
})();
