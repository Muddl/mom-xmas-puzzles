// The Petal Shop: what's in it, what it costs, and what this person has. shop.js shows it, and the home page wears it.
// Petals come from finishing puzzles (daily.js), and only from that. Nothing here is ever sold for money, runs out or goes away.
//   petals  { 20811: 6 }: how many were earned on each day        shop  { own: { birdbath: 8 }, use: ["birdbath"] }: what was given for each, and what's out
// To add something, put it at the end of its kind with a new id. An id can't change afterward, since that's how it's saved.
// season: something that's only in the shop for part of the year, by its name in SEASONS. Whoever got it keeps it, and it comes back every year.
window.SHOP = (function () {
  "use strict";
  function path(d, fill, more) { return '<path d="' + d + '" fill="' + fill + '"' + (more ? " " + more : "") + "/>"; }
  function line(d, color, width) { return path(d, "none", 'stroke="' + color + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round"'); }
  function dot(x, y, r, fill) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"/>'; }
  function oval(x, y, rx, ry, fill) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"/>'; }

  // Light around a lamp, soft at the edges. A few of the drawings move a little on the hill, by these class names (styles.css).
  function glow(rings, color) { return '<g class="glows">' + rings.map(function (r) { return dot(r[0], r[1], r[2], color).replace("/>", ' opacity=".3"/>'); }).join("") + "</g>"; }

  // ---- For the garden. Each drawing is 48 by 56 and stands on its bottom edge. x is where it stands on the hill, from 0 to 100. ----
  var GARDEN = [
    { id: "pinwheel", name: "Pinwheel", price: 6, x: 28, words: "It catches every breeze.",
      art: line("M24 22V54", "#8A5A33", 3) + '<g class="spins">' + ["#C65A4A", "#E3B24A", "#5E8262", "#6A93B8"].map(function (c, i) {
        return '<g transform="rotate(' + i * 90 + ' 24 21)">' + path("M24 21V3c9 1 14 7 13 14z", c) + path("M24 21L37 17c0 2-1 3-2 4z", "#43291D", 'opacity=".18"') + "</g>";
      }).join("") + "</g>" + dot(24, 21, 3, "#FFF9EF") },
    { id: "birdbath", name: "Birdbath", price: 8, x: 67, words: "With a bluebird who visits.",
      art: path("M20 30h8l2 18h-12z", "#CDBFA8") + path("M12 54c0-5 5-7 12-7s12 2 12 7z", "#B9A98F") + path("M5 22h38c0 7-8 11-19 11S5 29 5 22z", "#DDD0BA") + oval(24, 22, 19, 4.6, "#B9A98F") + oval(24, 22.4, 16, 3.3, "#8FBBCB") +
        path("M27 17c0-6 4-9 8-8 3 0 4 2 4 4l3 1-3 1c0 4-3 6-7 6l-9 2z", "#4C86B8") + path("M30 20c1-3 4-4 7-3 0 2-2 4-5 4z", "#D98A5B") + dot(36, 12, 1.1, "#2B1A12") },
    { id: "beehive", name: "Beehive", price: 10, x: 13, words: "Three small bees, always busy.",
      art: line("M13 47v7M35 47v7", "#6B4226", 4) + path("M8 44h32v5H8z", "#8A5A33") + path("M24 10c9 0 11 7 11 10 4 3 5 7 4 10 2 4 2 10-1 14H10c-3-4-3-10-1-14-1-3 0-7 4-10 0-3 2-10 11-10z", "#E3B24A") +
        line("M14 20h20M10 30h28M10 38h28", "#B9812B", 2.2) + path("M19 44v-3a5 5 0 0 1 10 0v3z", "#5A3620") +
        [[8, 12], [41, 16], [36, 6]].map(function (at) { return '<g class="hovers">' + oval(at[0] - 1.5, at[1] - 2.6, 2, 2.6, "#FFFFFF") + oval(at[0] + 1.5, at[1] - 2.6, 2, 2.6, "#EAF1F4") + oval(at[0], at[1], 3.4, 2.3, "#F2C14E") + line("M" + at[0] + " " + (at[1] - 1.9) + "v3.8", "#43291D", 1.4) + "</g>"; }).join("") },
    { id: "gnome", name: "Garden gnome", price: 12, x: 42, words: "He keeps an eye on the flowers.",
      art: path("M12 50h11v4H9c0-2 1-4 3-4zM36 50H25v4h14c0-2-1-4-3-4z", "#43291D") + path("M13 50c-1-10 2-18 11-18s12 8 11 18z", "#5B7FA6") + path("M13.500 43h21v4h-21z", "#6B4226") + path("M22 42h5v6h-5z", "#E3B24A") +
        path("M12 26c-1 11 5 18 12 18s13-7 12-18z", "#FFFDF8") + path("M14 24h20c0 6-4 9-10 9s-10-3-10-9z", "#F0C6A2") + path("M24 2c7 7 11 15 12 24-8-3-16-3-24 0C13 17 17 9 24 2z", "#B8433A") + dot(24, 29, 3, "#E09A7A") + dot(19, 27, 1.2, "#2B1A12") + dot(29, 27, 1.2, "#2B1A12") + path("M24 32c-2 0-5 1-7 3 3 1 5 0 7-1 2 1 4 2 7 1-2-2-5-3-7-3z", "#EDE4D6") },
    { id: "cat", name: "Sleepy cat", price: 15, x: 78, words: "She found the sunny spot.",
      art: '<g class="breathes">' + path("M3 54c-1-14 8-22 21-22s22 8 21 17c0 4-3 5-6 5z", "#D98A3D") + line("M22 34l-2 6M29 33l-1 6M36 36l-3 5", "#B4682A", 2.6) + "</g>" + path("M43 50c0 5-9 6-19 4", "none", 'stroke="#D98A3D" stroke-width="6" stroke-linecap="round"') +
        path("M3 34l2-9 6 4h6l6-4 2 9c1 8-4 13-11 13S2 42 3 34z", "#E89B4C") + path("M6 28l3 2.500-3.500 2zM22 28l-3 2.500 3.500 2z", "#F3C6A8") + line("M7 38c1 1.500 3 1.500 4 0M17 38c1 1.500 3 1.500 4 0M14 41v1c-1 1.500-2 1.500-3 1M14 42c1 1.500 2 1.500 3 1", "#43291D", 1.5) + path("M12.700 39.500h2.600L14 41z", "#B0523F") },
    { id: "well", name: "Wishing well", price: 20, x: 90, words: "For quiet wishes.",
      art: line("M10 34V14M38 34V14", "#8A5A33", 4) + line("M10 21h28", "#6B4226", 3) + line("M24 21v8", "#C9A985", 1.6) + path("M20 28h8l-1 7h-6z", "#8A5A33") + path("M2 17L24 2l22 15z", "#A8452F") + line("M10 14.500l5-3M20 14.500l5-3M30 14.500l4-3", "#7E2B1E", 1.8) +
        path("M7 34h34v17c0 2-1 3-3 3H10c-2 0-3-1-3-3z", "#C9BBA5") + path("M5 32h38v5H5z", "#DDD0BA") + line("M17 37v6M31 37v6M7.500 43h33M12 43v6M24 43v6M36 43v6M7.500 49h33", "#A5957D", 1.6) },
    { id: "hedgehog", name: "Hedgehog", price: 12, x: 20, words: "Out for a slow stroll.",
      art: path("M6 50C4 34 14 25 26 25c11 0 17 8 17 17 0 6-3 10-6 10H9c-2 0-3-1-3-2z", "#7A5236") + line("M11 40l-6-3M12 33l-5-5M18 28l-3-6M25 26l0-7M32 27l3-6M14 45l-6 0M20 35l-4-4M27 33l0-5M22 43l-4-3M29 41l1-5", "#4F321F", 2.4) +
        path("M30 52c-3-9 2-16 8-15 4 1 5 5 8 9 1 2-1 4-3 5z", "#EBCBA4") + dot(45, 47, 2.2, "#2B1A12") + dot(38.5, 43.5, 1.5, "#2B1A12") + dot(33, 39, 2.8, "#D9A67C") + line("M14 53h5M31 53h5", "#D9A67C", 3) },
    { id: "flowercart", name: "Flower cart", price: 10, x: 32, words: "Full to the brim with flowers.",
      art: [[13, 20, "#D9566B"], [21, 14, "#F2C14E"], [29, 19, "#9A7BC2"], [36, 22, "#FFFDF8"]].map(function (f) { return line("M" + f[0] + " " + f[1] + "V32", "#5E7A50", 2) + [0, 72, 144, 216, 288].map(function (n) { return '<ellipse cx="' + f[0] + '" cy="' + (f[1] - 4) + '" rx="2.6" ry="3.6" fill="' + f[2] + '" transform="rotate(' + n + " " + f[0] + " " + f[1] + ')"/>'; }).join("") + dot(f[0], f[1], 2.2, "#D98A3D"); }).join("") +
        line("M36 34l9-4M33 42v11", "#6B4226", 3) + path("M4 28h36l-6 15H12z", "#4F86A0") + path("M4 28h36l-1.500 4h-33z", "#6FA3BA") + dot(12, 48, 6, "#43291D") + dot(12, 48, 2.6, "#CDBFA8") },
    { id: "lamppost", name: "Lamp post", price: 15, x: 80, words: "It glows all evening.",
      art: glow([[24, 13, 16], [24, 13, 11.5], [24, 13, 7.5]], "#FBD997") + line("M24 22v30", "#3A4A44", 3.6) + path("M16 54c0-4 3-6 8-6s8 2 8 6z", "#3A4A44") + path("M17 8h14l-3 14h-8z", "#FFE9B0") + line("M17 8l3 14h8l3-14M24 8v14", "#3A4A44", 1.8) + path("M14 8l10-7 10 7z", "#3A4A44") + line("M18 27h12", "#3A4A44", 2.6) },
    { id: "snowman", name: "Snowman", price: 8, x: 44, season: "Christmas", words: "He never seems to melt.",
      art: '<g fill="#FFFDF8" stroke="#A9BFC9" stroke-width="1.4"><circle cx="24" cy="42" r="12.500"/><circle cx="24" cy="23" r="9"/></g>' + line("M12 38L4 30M36 38l8-8M5 34l-3-1M43 34l3-1", "#6B4226", 2.2) + path("M15 13h18v3H15zM18 3h12v11H18z", "#33403B") + path("M18 10h12v3H18z", "#AE2F2A") +
        path("M15 29c6 4 12 4 18 0l1 4c-3 2-5 2-6 2l2 8h-5l-1-7c-4 0-7-1-10-3z", "#AE2F2A") + dot(21, 21, 1.3, "#2B1A12") + dot(27, 21, 1.3, "#2B1A12") + path("M24 22.500l8 2-8 1.500z", "#DD7F35") + line("M20.500 27c2 1.800 5 1.800 7 0", "#2B1A12", 1.2) + dot(24, 43, 1.4, "#2B1A12") + dot(24, 48, 1.4, "#2B1A12") },
    { id: "reindeer", name: "Reindeer", price: 12, x: 20, season: "Christmas", words: "Resting between deliveries.",
      art: line("M16 40v13M21 40v13M34 40v13M39 40v13", "#7A5236", 3.4) + path("M12 32c0-6 6-8 14-8 10 0 16 3 16 10 0 6-3 9-8 9H18c-4 0-6-4-6-11z", "#A06B42") + path("M41 27c4-2 5 1 3 4z", "#EBCBA4") + path("M10 14c4-3 10-2 12 2 1 5 2 10 3 14l-10 6c-1-6-2-10-5-12-4 0-7-1-7-4 0-3 4-5 7-6z", "#A06B42") + line("M14 12C10 9 10 5 11 2M11 7L6 4M19 12c2-4 5-5 8-8M22 8l5 1", "#6B4226", 2.2) +
        dot(4.5, 20, 2.8, "#C2352F") + dot(12, 17.500, 1.4, "#2B1A12") + path("M14 27l11-3 1 5-11 4z", "#AE2F2A") + dot(20, 32, 2, "#E3B24A") },
    { id: "littletree", name: "Little lit tree", price: 15, x: 80, season: "Christmas", words: "Its lights are always on.",
      art: path("M20 46h8v8h-8z", "#6B4226") + path("M24 5l11 14h-5l9 13h-5l8 14H6l8-14H9l9-13h-5z", "#2F6B4C") + line("M16 21c5 3 11 3 16-1M12 34c8 4 17 3 23-2", "#EDC06A", 1.8) + [[18, 26, "#EDC06A"], [28, 25, "#D8735E"], [16, 40, "#D8735E"], [25, 38, "#8FC1D4"], [33, 41, "#EDC06A"], [24, 15, "#8FC1D4"]].map(function (l) { return glow([[l[0], l[1], 4.2]], l[2]) + dot(l[0], l[1], 2, l[2]); }).join("") + path("M24 0l1.800 4 4.200.500-3.200 2.800 1 4.200L24 9.300l-3.800 2.200 1-4.200L18 4.500l4.200-.500z", "#E8B23F") },
    { id: "partyclock", name: "Party clock", price: 10, x: 32, season: "New Year’s", words: "Always one minute to midnight.",
      art: path("M14 52l2-26h16l2 26z", "#7A4B33") + path("M11 54v-4h26v4z", "#5A3620") + dot(24, 20, 15, "#7A4B33") + dot(24, 20, 11.500, "#FFFDF8") + line("M24 20V11.500M24 20l-1.500-6.500", "#43291D", 2) + dot(24, 20, 1.6, "#C2352F") + line("M24 33v10", "#E3B24A", 1.6) + dot(24, 44, 3.4, "#E3B24A") + path("M17 7l7-9 7 9z", "#7E6BB0").replace("-9", "-7") + dot(24, 0.500, 1.8, "#E3B24A") + line("M8 10l-4-4M40 10l4-4M6 18H1M42 18h5", "#E3B24A", 2) },
    { id: "lovebirds", name: "Lovebirds", price: 10, x: 68, season: "Valentine’s", words: "They do everything together.",
      art: line("M10 40h28M14 40v14M34 40v14", "#7A5236", 3.4) + path("M23 39c-9 1-14-3-14-10 0-6 4-9 8-9 5 0 7 4 6 9z", "#C94F63") + path("M25 39c9 1 14-3 14-10 0-6-4-9-8-9-5 0-7 4-6 9z", "#E39A8E") + path("M10 30c4-1 7 1 8 6-5 1-8-1-8-6z", "#9E3147") + path("M38 30c-4-1-7 1-8 6 5 1 8-1 8-6z", "#C46F64") + path("M21 26l3 1.500 3-1.500-3 4z", "#E3B24A") + dot(18, 25, 1.3, "#2B1A12") + dot(30, 25, 1.3, "#2B1A12") + path("M24 17s-8-4.500-8-9.500A4 4 0 0 1 24 5.500a4 4 0 0 1 8 2c0 5-8 9.500-8 9.500z", "#C2354A") },
    { id: "potofgold", name: "Pot of gold", price: 10, x: 92, season: "St. Patrick’s", words: "So this is where the rainbow ends.",
      art: [[14, 24], [22, 21], [30, 21], [36, 25], [26, 17], [18, 27], [31, 27]].map(function (c) { return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="5.500" fill="#EDBE4A" stroke="#B98320" stroke-width="1.3"/>'; }).join("") + path("M7 32h34c4 12 0 22-7 22H14C7 54 3 44 7 32z", "#3C3F3D") + path("M5 27h38v6H5z", "#565A57") + '<g fill="#5BA36B"><circle cx="24" cy="39.500" r="3.300"/><circle cx="20.300" cy="44" r="3.300"/><circle cx="27.700" cy="44" r="3.300"/></g>' + line("M24 43c0 3 1 5 2 6", "#5BA36B", 1.6) },
    { id: "bunny", name: "Garden bunny", price: 10, x: 20, season: "Easter", words: "Nibbling, and pretending not to.",
      art: path("M12 20C7 13 6 3 10 2s7 8 7 17zM20 19c-1-9 2-17 6-16s3 11-1 18z", "#E9DACB") + path("M12 17c-3-5-3-11-2-12s4 6 4 11zM21.500 17c0-6 2-11 3-11s1 7-1 11z", "#E8A9A0") + path("M16 54c-2-14 5-22 15-22 9 0 14 7 13 15-1 5-3 7-6 7z", "#E9DACB") + dot(17, 25, 10.5, "#F3E8DC") + dot(44, 45, 4.5, "#FFFDF8") + dot(13, 24, 1.4, "#2B1A12") + dot(20, 24, 1.4, "#2B1A12") + path("M15 27.500h3l-1.500 2z", "#D9776F") +
        path("M17 45l-10 6c-1-4 4-9 9-9z", "#E58A3C") + line("M18 42l3-4M19 43l5-2", "#5E8262", 2) + line("M17 53h9M31 53h7", "#D8C5B2", 3) },
    { id: "rosearch", name: "Rose arch", price: 12, x: 56, season: "Mother’s Day", words: "Roses all the way over the top.",
      art: line("M8 54V24a16 16 0 0 1 32 0v30M14 54V25a10 10 0 0 1 20 0v29M8 32h6M8 42h6M34 32h6M34 42h6", "#FFFDF8", 2.6) + line("M9 52c-3-8 4-12 0-20 2-14 10-20 18-19 10 1 14 10 12 22 3 7-1 10 1 17", "#6E9460", 3) + [[8, 46], [11, 36], [7, 27], [13, 16], [22, 9], [32, 12], [39, 20], [37, 31], [41, 41], [38, 49]].map(function (r, i) { var c = ["#D9566B", "#E8A0A0", "#C94F63"][i % 3]; return dot(r[0], r[1], 4, c) + dot(r[0] + .5, r[1] - .5, 1.6, "#FBE0DA"); }).join("") },
    { id: "barbecue", name: "Barbecue", price: 10, x: 80, season: "Father’s Day", words: "The burgers are nearly ready.",
      art: line("M16 38l-5 15M32 38l5 15M24 38v9", "#4A4F52", 2.8) + dot(12, 51, 3, "#2B2F31") + path("M6 26h36c0 9-7 14-18 14S6 35 6 26z", "#A8372C") + path("M5 24h38v3H5z", "#5B6164") + [[12, 0], [24, 0], [35, 0]].map(function (b) { return path("M" + (b[0] - 5) + " 23c0-5 10-5 10 0z", "#C98A4B") + line("M" + (b[0] - 4) + " 23.500h8", "#5E7A50", 1.6); }).join("") + '<g class="floats">' + line("M13 14c-2-3 2-4 0-8M24 13c-2-3 2-4 0-8M35 14c-2-3 2-4 0-8", "#B9AEA2", 2) + "</g>" },
    { id: "rocket", name: "Star rocket", price: 10, x: 44, season: "Fourth of July", words: "Ready for the big night.",
      art: line("M24 30v24", "#8A5A33", 2.6) + path("M17 16h14v22H17z", "#F6EBDA") + path("M17 20h14v4.500H17zM17 29h14v4.500H17z", "#B8333A") + path("M14 17L24 1l10 16z", "#3F5E90") + path("M17 32l-6 9h6zM31 32l6 9h-6z", "#3F5E90") + path("M24 7l1.500 3.200 3.500.400-2.600 2.300.800 3.400-3.200-1.800-3.200 1.800.800-3.400-2.600-2.300 3.500-.400z", "#FFF9EF") + '<g class="glows">' + [[7, 14], [41, 12], [9, 28], [40, 27]].map(function (at) { return line("M" + at[0] + " " + (at[1] - 3) + "v6M" + (at[0] - 3) + " " + at[1] + "h6", "#E3B24A", 1.8); }).join("") + "</g>" },
    { id: "jackolantern", name: "Jack-o’-lantern", price: 8, x: 68, season: "Halloween", words: "More friendly than scary.",
      art: path("M22 24c-1-6 1-9 6-10l1 4c-2 1-3 3-2 6z", "#5E7A50") + oval(12, 39, 9, 14, "#D26A20") + oval(36, 39, 9, 14, "#D26A20") + oval(24, 39, 12, 15.5, "#E58430") + '<g class="glows">' + path("M14 36l4-6 4 6zM26 36l4-6 4 6z", "#FFE08A") + path("M11 41c8 4 18 4 26 0-2 7-7 10-13 10s-11-3-13-10z", "#FFE08A") + "</g>" + path("M19 43.500h4v4h-4zM27 47h3.500v4H27z", "#E58430") },
    { id: "ghost", name: "Shy ghost", price: 12, x: 32, season: "Halloween", words: "Boo. Sorry.",
      art: '<g class="floats">' + path("M9 50V24C9 12 15 5 24 5s15 7 15 19v26l-5-4-5 5-5-5-5 5-5-5z", "#FBF6EE") + line("M9 50V24C9 12 15 5 24 5s15 7 15 19v26l-5-4-5 5-5-5-5 5-5-5z", "#B9AFC4", 1.5) + oval(19, 22, 2, 2.8, "#3A2B45") + oval(29, 22, 2, 2.8, "#3A2B45") + oval(24, 29, 2.2, 2.6, "#3A2B45") + oval(14.5, 27, 2.6, 1.6, "#F0B8AE") + oval(33.5, 27, 2.6, 1.6, "#F0B8AE") + path("M36 34h9l-1 9h-7z", "#D26A20") + line("M36.500 34c1-5 7-5 8 0", "#43291D", 1.6) + "</g>" },
    { id: "turkey", name: "Tom the turkey", price: 10, x: 20, season: "Thanksgiving", words: "Glad to be a guest, not dinner.",
      art: '<g transform="translate(4.800 11) scale(.8)">' + [-70, -46, -23, 0, 23, 46, 70].map(function (n, i) { return '<g transform="rotate(' + n + ' 24 38)">' + oval(24, 15, 5.6, 13, ["#B5562A", "#DFA03F", "#8E3318"][i % 3]) + oval(24, 8, 2.6, 4, "#F3D9A6") + "</g>"; }).join("") + "</g>" + line("M20 50v4M28 50v4", "#DD7F35", 2.6) + oval(24, 40, 11, 12, "#7A4B33") + oval(24, 44, 6.5, 7, "#A5714C") + dot(24, 26, 7, "#7A4B33") + dot(21.5, 25, 1.3, "#2B1A12") + dot(26.5, 25, 1.3, "#2B1A12") + path("M21.500 27.500h5l-2.500 4z", "#E3A23A") + line("M26 30c1.500 1 1.500 3 .5 4", "#C2352F", 2.2) },
    { id: "snowyowl", name: "Snowy owl", price: 12, x: 92, season: "Winter", words: "Awake, whatever the hour.",
      art: path("M11 48h26l2 8H9z", "#7A5236") + oval(24, 48, 13, 2.8, "#B98B5E") + line("M16 51v4M31 52v3", "#5A3620", 1.6) + path("M10 48C6 30 10 10 24 10s18 20 14 38z", "#FBF8F2") + line("M10 48C6 30 10 10 24 10s18 20 14 38", "#B9C3C9", 1.4) + path("M10 47c-3-9-2-18 2-23 4 7 5 16 2 24zM38 47c3-9 2-18-2-23-4 7-5 16-2 24z", "#DCE3E6") + '<g class="blinks">' + dot(18.500, 21, 5.500, "#EDC34F") + dot(29.500, 21, 5.500, "#EDC34F") + dot(18.500, 21, 2.700, "#2B1A12") + dot(29.500, 21, 2.700, "#2B1A12") + "</g>" + path("M22 25h4l-2 5z", "#5B5148") + line("M20 34l1.500 2 1.500-2M26 34l1.500 2 1.500-2M23 40l1.500 2 1.500-2", "#9FB0B8", 1.500) + line("M19 49v-1.500M22 49v-1.500M27 49v-1.500M30 49v-1.500", "#E3A23A", 2.200) },
    { id: "ducks", name: "Duck family", price: 12, x: 44, season: "Spring", words: "All in a row, most of the time.",
      art: path("M2 40c0 8 6 12 15 12s14-5 13-12c-3 1-5 0-7-3-6 4-15 6-21 3z", "#FFFDF8") + path("M20 40c-1-5-3-8-3-13a7.500 7.500 0 0 1 15 0c0 5-1 9-3 14z", "#FFFDF8") + path("M7 43c5 1 9 0 13-3 0 6-8 9-13 3z", "#E6DFD2") + path("M31 25l7 2-7 3z", "#E58A2B") + dot(27, 25, 1.400, "#2B1A12") + line("M14 52v2M19 52v2", "#E58A2B", 2) + path("M33 47c0 5 3 6 6 6s6-2 5-6c-2 0-3-1-4-2z", "#F4CF52") + dot(41, 43, 3.600, "#F4CF52") + path("M44 42l3.500 1-3.500 1.500z", "#E58A2B") + dot(42, 42, .9, "#2B1A12") },
    { id: "flamingo", name: "Flamingo", price: 12, x: 68, season: "Summer", words: "Standing on one leg, as usual.",
      art: line("M25 36v18M25 45l6-3-4-5", "#C96A78", 2.200) + line("M20 54h10", "#C96A78", 2.200) + path("M8 30c4-9 14-12 23-8 7 3 7 11 1 14-9 4-18 2-24-6z", "#E88A97") + path("M6 33c6-2 12-5 20-4-3 6-13 9-20 4z", "#D66B7C") + path("M31 25c7-2 7-8 3-11-3-3-3-8 2-8", "none", 'stroke="#E88A97" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"') + dot(37, 6.500, 4.500, "#E88A97") + path("M40 4c5 1 6 5 3 9-1-3-3-3-5-3z", "#FBE6D8") + path("M44.500 9c0 2-.5 3-1.500 4-.5-2-1-2.500-2-3z", "#43291D") + dot(37.500, 5.500, 1.200, "#2B1A12") },
    { id: "scarecrow", name: "Scarecrow", price: 12, x: 56, season: "Autumn", words: "The birds all like him.",
      art: line("M24 30v24M4 30h40", "#8A5A33", 3) + path("M14 27h20l2 20H12z", "#4F7391") + path("M4 27h12v7H4zM32 27h12v7H32z", "#B8574A") + path("M15 26h18v9H15z", "#B8574A") + line("M19 26v10M29 26v10", "#3C5A74", 2.400) + path("M26 38h6v6h-6z", "#E3B24A") + line("M4 28l-3-2M4 31H0M4 33l-3 2M44 28l3-2M44 31h4M44 33l3 2M15 47l-1 4M21 47v4M28 47v4M33 47l1 4", "#E3B24A", 2) + dot(24, 18, 7.500, "#EBCB95") + path("M12 13h24v3H12zM17 13c0-7 2-10 7-11 5 1 7 4 7 11z", "#9A6B3D") + path("M17 10h14v3H17z", "#B8433A") + dot(21, 19, 1.300, "#2B1A12") + dot(27, 19, 1.300, "#2B1A12") + line("M20.500 22c2 1.500 5 1.500 7 0", "#7E3F1C", 1.400) }
  ];

  // ---- The rainbow on the home page: its colors, from the outside in. ----
  var RAINBOWS = [
    { id: "seaside", name: "Seaside", price: 10, words: "Deep water, sand and sea glass.", colors: ["#2F6F8F", "#E6C07A", "#7DB8AE"] },
    { id: "berries", name: "Berry patch", price: 10, words: "Raspberry, blackberry and cream.", colors: ["#A8375A", "#E9A7A0", "#6A4C80"] },
    { id: "lavender", name: "Lavender field", price: 10, words: "Soft purples and a little green.", colors: ["#7A5C9E", "#C9AEDC", "#8FAE86"] },
    { id: "wildflowers", name: "Wildflowers", price: 10, words: "Poppy, buttercup and cornflower.", colors: ["#D0503A", "#F0BE45", "#4C78B4"] },
    { id: "sunset", name: "Sunset", price: 10, words: "The last of the light.", colors: ["#7B4B86", "#D9647A", "#F0A65A"] },
    { id: "forest", name: "Forest walk", price: 10, words: "Pine, moss and bark.", colors: ["#3F6650", "#A3B377", "#9A6B45"] },
    { id: "candycane", name: "Candy cane", price: 10, season: "Christmas", words: "Peppermint, with a green ribbon.", colors: ["#B8302C", "#F0C9BE", "#3D7A58"] },
    { id: "midnight", name: "Midnight and gold", price: 10, season: "New Year’s", words: "The sky just before twelve.", colors: ["#39447C", "#E3B24A", "#8C7AB0"] },
    { id: "redwhiteblue", name: "Red, white and blue", price: 10, season: "Fourth of July", words: "Hung out for the parade.", colors: ["#B8333A", "#E4D0AD", "#3F5E90"] },
    { id: "candycorn", name: "Candy corn", price: 10, season: "Halloween", words: "Orange, yellow and a purple night.", colors: ["#DD7424", "#F2C14E", "#6B4A86"] }
  ];
  function rainbow(colors) {
    return colors.map(function (c, i) { var r = 19 - i * 6; return line("M" + (24 - r) + " 38v-4a" + r + " " + r + " 0 0 1 " + r * 2 + " 0v4", c, 4.4); }).join("");
  }

  // ---- The backs of the cards, in the card games and Picture Pairs. The patterns are in card-backs.css, by id. ----
  var CARDS = [
    { id: "gingham", name: "Gingham", price: 6, words: "Like a picnic cloth." },
    { id: "polkadots", name: "Polka dots", price: 6, words: "Cheerful, and never out of style." },
    { id: "daisies", name: "Daisies", price: 8, words: "A field of small white daisies." },
    { id: "nightsky", name: "Night sky", price: 8, words: "Gold stars on deep blue." },
    { id: "waves", name: "Waves", price: 8, words: "Rolling in, one after another." },
    { id: "strawberries", name: "Strawberries", price: 8, words: "Ripe and ready to pick." },
    { id: "snowflakes", name: "Snowflakes", price: 8, season: "Christmas", words: "Big ones, falling slowly." },
    { id: "sweethearts", name: "Sweethearts", price: 8, season: "Valentine’s", words: "Hearts from edge to edge." },
    { id: "shamrocks", name: "Shamrocks", price: 8, season: "St. Patrick’s", words: "There may be a lucky one." },
    { id: "eastereggs", name: "Easter eggs", price: 8, season: "Easter", words: "Every one is found already." },
    { id: "roses", name: "Roses", price: 8, season: "Mother’s Day", words: "A bouquet that lasts." },
    { id: "plaid", name: "Plaid", price: 8, season: "Father’s Day", words: "Like a favorite old shirt." },
    { id: "bats", name: "Bats", price: 8, season: "Halloween", words: "Flying past the moon." },
    { id: "harvest", name: "Harvest leaves", price: 8, season: "Thanksgiving", words: "Gathered from the front yard." },
    { id: "knitted", name: "Knitted", price: 8, season: "Winter", words: "Warm as a sweater." },
    { id: "tulips", name: "Tulips", price: 8, season: "Spring", words: "The first ones up." },
    { id: "seashells", name: "Seashells", price: 8, season: "Summer", words: "Brought home in a pocket." },
    { id: "acorns", name: "Acorns", price: 8, season: "Autumn", words: "Saved for later." }
  ];

  // ---- What comes down when a puzzle is finished. The drawings are in daily.js, by id. ----
  var CONFETTI = [
    { id: "hearts", name: "Hearts", price: 6, words: "A shower of little hearts." },
    { id: "stars", name: "Stars", price: 6, words: "Gold ones, tumbling down." },
    { id: "leaves", name: "Autumn leaves", price: 6, words: "Red, gold and brown." },
    { id: "blossoms", name: "Blossoms", price: 6, words: "Like a cherry tree in the wind." },
    { id: "butterflies", name: "Butterflies", price: 8, words: "A flutter of them, in every color." },
    { id: "balloons", name: "Balloons", price: 8, words: "It’s a party." }
  ];

  // ---- When the things with a season are in the shop, every year. from and to are both days it's there. A holiday that moves has its
  // day, as holidays.js writes it, with the days before and after. The days of remembrance have nothing to sell, on purpose. ----
  var SEASONS = [
    { name: "Christmas", from: "12-01", to: "01-06" },
    { name: "New Year’s", from: "12-26", to: "01-06" },
    { name: "Valentine’s", title: "Valentine’s Day", on: "02-14", before: 13, after: 2 },
    { name: "St. Patrick’s", title: "St. Patrick’s Day", on: "03-17", before: 14, after: 2 },
    { name: "Easter", on: "easter", before: 14, after: 2 },
    { name: "Mother’s Day", on: "05 Sunday 2", before: 10, after: 2 },
    { name: "Father’s Day", on: "06 Sunday 3", before: 10, after: 2 },
    { name: "Fourth of July", title: "the Fourth of July", on: "07-04", before: 10, after: 2 },
    { name: "Halloween", from: "10-01", to: "11-02" },
    { name: "Thanksgiving", on: "11 Thursday 4", before: 14, after: 2 },
    { name: "Winter", title: "winter", from: "01-07", to: "02-end" },
    { name: "Spring", title: "spring", from: "03-01", to: "05-31" },
    { name: "Summer", title: "summer", from: "06-01", to: "08-31" },
    { name: "Autumn", title: "autumn", from: "09-01", to: "11-30" }
  ];
  function dayOf(d) { return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
  function onDay(text, year) {
    var parts = text.split("-");
    return parts[1] === "end" ? new Date(year, +parts[0], 0) : new Date(year, parts[0] - 1, +parts[1]);
  }
  // The last day of a season if it's on that day, or null.
  function until(season, now) {
    for (var year = now.getFullYear() - 1; year <= now.getFullYear(); year++) {
      var first, last;
      if (season.on) {
        if (!window.holidayDate) return null; // holidays.js can be a copy saved before the shop
        var day = window.holidayDate(season.on, year);
        first = new Date(day.getFullYear(), day.getMonth(), day.getDate() - season.before);
        last = new Date(day.getFullYear(), day.getMonth(), day.getDate() + season.after);
      } else {
        first = onDay(season.from, year);
        last = onDay(season.to, season.to < season.from ? year + 1 : year);
      }
      if (dayOf(now) >= dayOf(first) && dayOf(now) <= dayOf(last)) return last;
    }
    return null;
  }
  // What's here for now, the holidays first: [{ season, until, things }]
  function seasonal(now) {
    return SEASONS.map(function (season) {
      return { season: season, until: until(season, now || new Date()), things: ALL.filter(function (t) { return t.season === season.name; }) };
    }).filter(function (one) { return one.until; });
  }
  function isHere(thing, now) { return !thing.season || seasonal(now).some(function (one) { return one.season.name === thing.season; }); }

  // many: how many can be out at once. The others are one at a time, or none of them, which leaves things to follow the season.
  var KINDS = [
    { id: "garden", title: "Garden", things: GARDEN, many: 7 },
    { id: "rainbow", title: "Rainbow", things: RAINBOWS, many: 1 },
    { id: "cards", title: "Cards", things: CARDS, many: 1 },
    { id: "confetti", title: "Confetti", things: CONFETTI, many: 1 }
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
  // Puts something out, or away again. When there's no more room for its kind, the one that's been out longest goes back, and that's what this gives back.
  function use(id, on) {
    var shop = mine(), kind = find(id).kind, others, back = null;
    shop.use = shop.use.filter(function (other) { return other !== id; });
    if (on) {
      others = shop.use.filter(function (other) { return find(other) && find(other).kind === kind; });
      if (others.length >= kind.many) {
        back = find(others[0]);
        others = others.slice(0, others.length - kind.many + 1);
        shop.use = shop.use.filter(function (other) { return others.indexOf(other) < 0; });
      }
      shop.use.push(id);
    }
    keep(shop);
    return back;
  }
  function get(id) {
    var shop = mine(), thing = find(id);
    if (!thing || id in shop.own || balance() < thing.price || !isHere(thing)) return false;
    shop.own[id] = thing.price;
    keep(shop);
    return true;
  }
  function out(kind) {
    var all = mine().use.map(find).filter(function (t) { return t && t.kind.id === kind; });
    return all.slice(all.length ? -all[0].kind.many : 0);
  }
  // Where things stand on the hill: each at the free spot nearest its own, so none hides another or the cottage door. Middles, from 0 to 100.
  var SPOTS = [6, 18, 30, 42, 72.5, 83.5, 94.5];
  function places(things) {
    var free = SPOTS.slice();
    return things.slice(-SPOTS.length).map(function (thing) {
      var near = free.slice().sort(function (a, b) { return Math.abs(a - thing.x) - Math.abs(b - thing.x); })[0];
      free.splice(free.indexOf(near), 1);
      return { thing: thing, x: near, spot: SPOTS.indexOf(near) };
    });
  }

  // The colors go on the three bands themselves, over the season's, because someone chose them. The sun, the tree and the lights keep theirs.
  // Each band is a path followed by the gap inside it, here and in index.html.
  function paint(arch, thing) {
    if (!arch) return;
    [].filter.call(arch.children, function (part) { return part.tagName === "path"; }).slice(0, 6).forEach(function (band, i) {
      if (i % 2 === 0) band.style.fill = thing ? thing.colors[i / 2] : "";
    });
  }
  function count(n) { return n === 1 ? "1 petal" : n + " petals"; }

  return { KINDS: KINDS, ALL: ALL, find: find, pictureOf: pictureOf, mine: mine, sum: sum, balance: balance, get: get, use: use, out: out, places: places, seasonal: seasonal, isHere: isHere, paint: paint, count: count,
    PETAL: '<svg class="petal-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C4 17 2.500 8 8.500 3c1 2 2.300 3 3.500 3s2.500-1 3.500-3c6 5 4.500 14-3.500 18z" fill="#D8738A"/><path d="M12 18.500V10" stroke="#FBD5D2" stroke-width="1.800" stroke-linecap="round"/></svg>' };
})();
