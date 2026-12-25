// The Petal Shop: what's in it, what it costs, and what this person has. shop.js shows it, and the home page wears it.
// Petals come from finishing puzzles (daily.js), and only from that. Nothing here is ever sold for money, runs out or goes away.
//   petals  { 20811: 6 }: how many were earned on each day        shop  { own: { birdbath: 8 }, use: ["birdbath"] }: what was given for each, and what's out
// To add something, put it at the end of its kind with a new id. An id can't change afterward, since that's how it's saved.
window.SHOP = (function () {
  "use strict";
  function path(d, fill, more) { return '<path d="' + d + '" fill="' + fill + '"' + (more ? " " + more : "") + "/>"; }
  function line(d, color, width) { return path(d, "none", 'stroke="' + color + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round"'); }
  function dot(x, y, r, fill) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"/>'; }
  function oval(x, y, rx, ry, fill) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"/>'; }

  // ---- For the garden. Each drawing is 48 by 56 and stands on its bottom edge. x is where it stands on the hill, from 0 to 100. ----
  var GARDEN = [
    { id: "pinwheel", name: "Pinwheel", price: 6, x: 28, words: "It catches every breeze.",
      art: line("M24 22V54", "#8A5A33", 3) + ["#C65A4A", "#E3B24A", "#5E8262", "#6A93B8"].map(function (c, i) {
        return '<g transform="rotate(' + i * 90 + ' 24 21)">' + path("M24 21V3c9 1 14 7 13 14z", c) + path("M24 21L37 17c0 2-1 3-2 4z", "#43291D", 'opacity=".18"') + "</g>";
      }).join("") + dot(24, 21, 3, "#FFF9EF") },
    { id: "birdbath", name: "Birdbath", price: 8, x: 67, words: "With a bluebird who visits.",
      art: path("M20 30h8l2 18h-12z", "#CDBFA8") + path("M12 54c0-5 5-7 12-7s12 2 12 7z", "#B9A98F") + path("M5 22h38c0 7-8 11-19 11S5 29 5 22z", "#DDD0BA") + oval(24, 22, 19, 4.6, "#B9A98F") + oval(24, 22.4, 16, 3.3, "#8FBBCB") +
        path("M27 17c0-6 4-9 8-8 3 0 4 2 4 4l3 1-3 1c0 4-3 6-7 6l-9 2z", "#4C86B8") + path("M30 20c1-3 4-4 7-3 0 2-2 4-5 4z", "#D98A5B") + dot(36, 12, 1.1, "#2B1A12") },
    { id: "beehive", name: "Beehive", price: 10, x: 13, words: "Three small bees, always busy.",
      art: line("M13 47v7M35 47v7", "#6B4226", 4) + path("M8 44h32v5H8z", "#8A5A33") + path("M24 10c9 0 11 7 11 10 4 3 5 7 4 10 2 4 2 10-1 14H10c-3-4-3-10-1-14-1-3 0-7 4-10 0-3 2-10 11-10z", "#E3B24A") +
        line("M14 20h20M10 30h28M10 38h28", "#B9812B", 2.2) + path("M19 44v-3a5 5 0 0 1 10 0v3z", "#5A3620") +
        [[8, 12], [41, 16], [36, 6]].map(function (at) { return oval(at[0] - 1.5, at[1] - 2.6, 2, 2.6, "#FFFFFF") + oval(at[0] + 1.5, at[1] - 2.6, 2, 2.6, "#EAF1F4") + oval(at[0], at[1], 3.4, 2.3, "#F2C14E") + line("M" + at[0] + " " + (at[1] - 1.9) + "v3.8", "#43291D", 1.4); }).join("") },
    { id: "gnome", name: "Garden gnome", price: 12, x: 42, words: "He keeps an eye on the flowers.",
      art: path("M12 50h11v4H9c0-2 1-4 3-4zM36 50H25v4h14c0-2-1-4-3-4z", "#43291D") + path("M13 50c-1-10 2-18 11-18s12 8 11 18z", "#5B7FA6") + path("M13.500 43h21v4h-21z", "#6B4226") + path("M22 42h5v6h-5z", "#E3B24A") +
        path("M12 26c-1 11 5 18 12 18s13-7 12-18z", "#FFFDF8") + path("M14 24h20c0 6-4 9-10 9s-10-3-10-9z", "#F0C6A2") + path("M24 2c7 7 11 15 12 24-8-3-16-3-24 0C13 17 17 9 24 2z", "#B8433A") + dot(24, 29, 3, "#E09A7A") + dot(19, 27, 1.2, "#2B1A12") + dot(29, 27, 1.2, "#2B1A12") + path("M24 32c-2 0-5 1-7 3 3 1 5 0 7-1 2 1 4 2 7 1-2-2-5-3-7-3z", "#EDE4D6") },
    { id: "cat", name: "Sleepy cat", price: 15, x: 78, words: "She found the sunny spot.",
      art: path("M3 54c-1-14 8-22 21-22s22 8 21 17c0 4-3 5-6 5z", "#D98A3D") + line("M22 34l-2 6M29 33l-1 6M36 36l-3 5", "#B4682A", 2.6) + path("M43 50c0 5-9 6-19 4", "none", 'stroke="#D98A3D" stroke-width="6" stroke-linecap="round"') +
        path("M3 34l2-9 6 4h6l6-4 2 9c1 8-4 13-11 13S2 42 3 34z", "#E89B4C") + path("M6 28l3 2.500-3.500 2zM22 28l-3 2.500 3.500 2z", "#F3C6A8") + line("M7 38c1 1.500 3 1.500 4 0M17 38c1 1.500 3 1.500 4 0M14 41v1c-1 1.500-2 1.500-3 1M14 42c1 1.500 2 1.500 3 1", "#43291D", 1.5) + path("M12.700 39.500h2.600L14 41z", "#B0523F") },
    { id: "well", name: "Wishing well", price: 20, x: 90, words: "For quiet wishes.",
      art: line("M10 34V14M38 34V14", "#8A5A33", 4) + line("M10 21h28", "#6B4226", 3) + line("M24 21v8", "#C9A985", 1.6) + path("M20 28h8l-1 7h-6z", "#8A5A33") + path("M2 17L24 2l22 15z", "#A8452F") + line("M10 14.500l5-3M20 14.500l5-3M30 14.500l4-3", "#7E2B1E", 1.8) +
        path("M7 34h34v17c0 2-1 3-3 3H10c-2 0-3-1-3-3z", "#C9BBA5") + path("M5 32h38v5H5z", "#DDD0BA") + line("M17 37v6M31 37v6M7.500 43h33M12 43v6M24 43v6M36 43v6M7.500 49h33", "#A5957D", 1.6) }
  ];

  // ---- The rainbow on the home page: its colors, from the outside in. ----
  var RAINBOWS = [
    { id: "seaside", name: "Seaside", price: 10, words: "Deep water, sand and sea glass.", colors: ["#2F6F8F", "#E6C07A", "#7DB8AE"] },
    { id: "berries", name: "Berry patch", price: 10, words: "Raspberry, blackberry and cream.", colors: ["#A8375A", "#E9A7A0", "#6A4C80"] },
    { id: "lavender", name: "Lavender field", price: 10, words: "Soft purples and a little green.", colors: ["#7A5C9E", "#C9AEDC", "#8FAE86"] }
  ];
  function rainbow(colors) {
    return colors.map(function (c, i) { var r = 19 - i * 6; return line("M" + (24 - r) + " 38v-4a" + r + " " + r + " 0 0 1 " + r * 2 + " 0v4", c, 4.4); }).join("");
  }

  // ---- The backs of the cards, in the card games and Picture Pairs. The patterns are in styles.css, by id. ----
  var CARDS = [
    { id: "gingham", name: "Gingham", price: 6, words: "Like a picnic cloth." },
    { id: "daisies", name: "Daisies", price: 8, words: "A field of small white daisies." },
    { id: "nightsky", name: "Night sky", price: 8, words: "Gold stars on deep blue." }
  ];

  // ---- What comes down when a puzzle is finished. The drawings are in daily.js, by id. ----
  var CONFETTI = [
    { id: "hearts", name: "Hearts", price: 6, words: "A shower of little hearts." },
    { id: "leaves", name: "Autumn leaves", price: 6, words: "Red, gold and brown." },
    { id: "butterflies", name: "Butterflies", price: 8, words: "A flutter of them, in every color." }
  ];

  // many: any number can be out at once. The others are one at a time, or none of them, which leaves things to follow the season.
  var KINDS = [
    { id: "garden", title: "For your garden", things: GARDEN, many: true },
    { id: "rainbow", title: "Rainbows", things: RAINBOWS },
    { id: "cards", title: "Card backs", things: CARDS },
    { id: "confetti", title: "Confetti", things: CONFETTI }
  ];
  KINDS.forEach(function (kind) { kind.things.forEach(function (t) { t.kind = kind; }); });
  var ALL = [].concat.apply([], KINDS.map(function (kind) { return kind.things; }));
  function find(id) { return ALL.filter(function (t) { return t.id === id; })[0]; }
  function pictureOf(thing) {
    if (thing.colors) return '<svg viewBox="0 0 48 48" aria-hidden="true">' + rainbow(thing.colors) + "</svg>";
    if (thing.kind.id === "cards") return '<i class="card-back back-' + thing.id + '"></i>';
    if (thing.kind.id === "confetti") return '<svg viewBox="0 0 48 48" aria-hidden="true">' + ((window.daily && window.daily.CONFETTI || {})[thing.id] || [""])[0] + "</svg>";
    return '<svg viewBox="0 0 48 56" aria-hidden="true">' + thing.art + "</svg>";
  }

  // ---- What this person has ----
  function load(key) {
    try { var saved = JSON.parse(localStorage.getItem(key)); return saved && typeof saved === "object" ? saved : {}; } catch (e) { return {}; }
  }
  function mine() {
    var saved = load("shop"), own = {};
    if (saved.own && typeof saved.own === "object") Object.keys(saved.own).forEach(function (id) { if (saved.own[id] >= 0) own[id] = Number(saved.own[id]); });
    return { own: own, use: (Array.isArray(saved.use) ? saved.use : []).filter(function (id) { return id in own; }) };
  }
  function keep(shop) { try { localStorage.setItem("shop", JSON.stringify(shop)); } catch (e) {} }
  // A day from before there were petals has its flower, and counts one for each puzzle finished.
  function sum(petals, garden) {
    var most = window.daily && window.daily.MOST || 8, all = 0;
    function on(all, day) { return /^\d{5}$/.test(day) && all[day] > 0 ? Math.min(most, Math.floor(all[day])) : 0; }
    Object.keys(petals).concat(Object.keys(garden).filter(function (day) { return !(day in petals); })).forEach(function (day) { all += Math.max(on(petals, day), on(garden, day)); });
    return all;
  }
  function earned() { return sum(load("petals"), load("garden")); }
  function spent(own) { return Object.keys(own).reduce(function (sum, id) { return sum + own[id]; }, 0); }
  function balance() { return Math.max(0, earned() - spent(mine().own)); }
  // Puts something out, or away again. Of a kind that's one at a time, it takes the other's place.
  function use(id, on) {
    var shop = mine(), thing = find(id);
    shop.use = shop.use.filter(function (other) { var t = find(other); return other !== id && !(on && !thing.kind.many && t && t.kind === thing.kind); });
    if (on) shop.use.push(id);
    keep(shop);
  }
  function get(id) {
    var shop = mine(), thing = find(id);
    if (!thing || id in shop.own || balance() < thing.price) return false;
    shop.own[id] = thing.price;
    keep(shop);
    use(id, true);
    return true;
  }
  function out(kind) { return mine().use.map(find).filter(function (t) { return t && t.kind.id === kind; }); }

  // The colors go on the three bands themselves, over the season's, because someone chose them. The sun, the tree and the lights keep theirs.
  // Each band is a path followed by the gap inside it, here and in index.html.
  function paint(arch, thing) {
    if (!arch) return;
    [].filter.call(arch.children, function (part) { return part.tagName === "path"; }).slice(0, 6).forEach(function (band, i) {
      if (i % 2 === 0) band.style.fill = thing ? thing.colors[i / 2] : "";
    });
  }
  function count(n) { return n === 1 ? "1 petal" : n + " petals"; }

  return { KINDS: KINDS, ALL: ALL, find: find, pictureOf: pictureOf, mine: mine, sum: sum, balance: balance, get: get, use: use, out: out, paint: paint, count: count,
    PETAL: '<svg class="petal-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C4 17 2.500 8 8.500 3c1 2 2.300 3 3.500 3s2.500-1 3.500-3c6 5 4.500 14-3.500 18z" fill="#D8738A"/><path d="M12 18.500V10" stroke="#FBD5D2" stroke-width="1.800" stroke-linecap="round"/></svg>' };
})();
