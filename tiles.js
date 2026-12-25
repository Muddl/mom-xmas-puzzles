// Matching Tiles: clear the tiles two at a time, like mahjong solitaire.
// Every picture is on exactly two tiles, so clearing a pair can only open things up, and nobody can get stuck.
(function () {
  "use strict";
  var SIZE = 7, URL_HERE = "tiles.html";

  // How high the tiles are stacked in each place. The numbers in a layout must add up to an even number, 72 at most.
  var LAYOUTS = {
    hill:      ["0111110", "1122211", "1223221", "1224221", "1223221", "1122211", "0111110"],
    heart:     ["0220220", "2222222", "2233322", "1223221", "0122210", "0012100", "0002000"],
    star:      ["0002000", "0012100", "2223222", "1233321", "0123210", "1221221", "1100011"],
    house:     ["0002000", "0012100", "0123210", "1233321", "0222220", "0212120", "0212120"],
    wreath:    ["1221221", "2001002", "2012102", "1024201", "2012102", "2001002", "1221221"],
    butterfly: ["2200022", "2210122", "1221221", "0112110", "1221221", "2210122", "2200022"],
    gift:      ["0110110", "0011100", "1122211", "1122211", "2233322", "1122211", "1122211"],
    tree:      ["0003000", "0012100", "0123210", "0012100", "0123210", "1233321", "0002000"]
  };
  var EVERYDAY = ["hill", "heart", "star", "house", "wreath", "butterfly"], CHRISTMAS = ["tree", "gift", "star", "wreath", "house"];

  // The drawings, each 48 by 48. At Christmas the ones in FESTIVE are always in the game.
  var PICTURES = {
    "Sun": '<g stroke="#D9A441" stroke-width="4" stroke-linecap="round"><path d="M24 4v5M24 39v5M4 24h5M39 24h5M10 10l3.5 3.500M34.5 34.500L38 38M38 10l-3.5 3.500M13.5 34.500L10 38"/></g><circle cx="24" cy="24" r="10.5" fill="#D9A441"/>',
    "Moon": '<path d="M31 5a19 19 0 1 0 11 27A16 16 0 0 1 31 5z" fill="#35557A"/><circle cx="38" cy="14" r="2" fill="#D9A441"/>',
    "Cloud": '<path d="M13 37a9 9 0 0 1-1-18 12 12 0 0 1 23-2 10 10 0 0 1 0 20z" fill="#8FB8C4"/>',
    "Umbrella": '<path d="M24 24v14a4.5 4.5 0 0 0 9 0" fill="none" stroke="#6B3F25" stroke-width="3" stroke-linecap="round"/><path d="M4 25a20 19 0 0 1 40 0c-4-3-9-3-13 0-4-3-10-3-14 0-4-3-9-3-13 0z" fill="#AE2F2A"/>',
    "Rainbow": '<g fill="none" stroke-width="5.5"><path d="M6 38a18 18 0 0 1 36 0" stroke="#AE2F2A"/><path d="M11.5 38a12.5 12.5 0 0 1 25 0" stroke="#D9A441"/><path d="M17 38a7 7 0 0 1 14 0" stroke="#5E8262"/></g>',
    "Leaf": '<path d="M8 40C4 18 18 6 42 7c1 24-12 36-30 30z" fill="#5E8262"/><path d="M7 43C13 30 21 22 32 16" fill="none" stroke="#2F5D46" stroke-width="2.5" stroke-linecap="round"/>',
    "Acorn": '<path d="M12 20c0 14 7 20 12 24 5-4 12-10 12-24z" fill="#D99A4A"/><path d="M8 21a16 12 0 0 1 32 0z" fill="#6B3F25"/><path d="M24 10V4" stroke="#6B3F25" stroke-width="3" stroke-linecap="round"/>',
    "Mushroom": '<path d="M18 24h12l2 17H16z" fill="#EAD3AE" stroke="#6B3F25" stroke-width="1.5"/><path d="M4 27a20 20 0 0 1 40 0z" fill="#AE2F2A"/><g fill="#FFF9EF"><circle cx="17" cy="18" r="3"/><circle cx="29" cy="14" r="2.6"/><circle cx="35" cy="22" r="2.4"/></g>',
    "Cactus": '<path d="M24 40V9M24 28H12v-9M24 24h12v-9" fill="none" stroke="#5E8262" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 35h20l-3 10H17z" fill="#B9532F"/>',
    "Tulip": '<path d="M24 24v20M24 40c-9 0-12-5-13-11 8 0 12 4 13 11zM24 40c9 0 12-5 13-11-8 0-12 4-13 11z" fill="#5E8262" stroke="#5E8262" stroke-width="2.5"/><path d="M13 5l6 6 5-8 5 8 6-6c2 12 0 21-11 21S11 17 13 5z" fill="#D9776F"/>',
    "Daisy": '<g fill="#FFFDF8" stroke="#8E3318" stroke-width="1.3">' + [0, 45, 90, 135, 180, 225, 270, 315].map(function (n) { return '<ellipse transform="rotate(' + n + ' 24 24)" cx="24" cy="11.5" rx="5.5" ry="9.5"/>'; }).join("") + '</g><circle cx="24" cy="24" r="6.5" fill="#D9A441"/>',
    "Apple": '<path d="M24 15c-6-5-17-2-17 10 0 10 8 19 13 19 2 0 2-1 4-1s2 1 4 1c5 0 13-9 13-19 0-12-11-15-17-10z" fill="#AE2F2A"/><path d="M24 15c0-5 1-8 4-11" fill="none" stroke="#6B3F25" stroke-width="3" stroke-linecap="round"/><path d="M27 10c3-5 8-6 12-5-1 5-6 8-12 5z" fill="#5E8262"/>',
    "Pear": '<path d="M24 9c-6 0-7 5-8 10-1 6-7 8-7 15 0 7 7 10 15 10s15-3 15-10c0-7-6-9-7-15-1-5-2-10-8-10z" fill="#A9B665"/><path d="M24 9c0-3 1-5 3-7" stroke="#6B3F25" stroke-width="3" stroke-linecap="round"/>',
    "Cherries": '<path d="M14 31C15 18 22 9 34 5c-3 8-2 17 1 25" fill="none" stroke="#2F5D46" stroke-width="2.6"/><circle cx="14" cy="35" r="9" fill="#AE2F2A"/><circle cx="35" cy="34" r="9" fill="#C94B42"/>',
    "Carrot": '<path d="M23 15c-3-5-2-9 0-12 3 3 4 7 3 12M22 15c-6-2-8-5-9-9 5 0 9 3 11 9M26 15c5-2 8-5 9-9-5 0-9 3-10 9" fill="#5E8262"/><path d="M14 19c0-6 20-6 20 0 0 9-6 20-10 26-4-6-10-17-10-26z" fill="#DD7F35"/><path d="M16 24h7M32 30h-7M19 35h5" stroke="#A9541C" stroke-width="2" stroke-linecap="round"/>',
    "Teapot": '<path d="M35 23c8-3 9 9 0 11" fill="none" stroke="#35557A" stroke-width="4"/><path d="M13 25L4 17l-1 4c4 3 6 9 11 14z" fill="#35557A"/><path d="M11 28c0-8 5-12 13-12s13 4 13 12-5 13-13 13-13-5-13-13z" fill="#35557A"/><circle cx="24" cy="12" r="3.5" fill="#D9A441"/><path d="M13 27h22" stroke="#D9A441" stroke-width="2.5"/>',
    "Cupcake": '<path d="M12 26h24l-4 17H16z" fill="#B9532F"/><path d="M19 28l1 13M29 28l-1 13" stroke="#8E3318" stroke-width="2"/><path d="M9 27c-3-7 4-9 5-10 0-6 6-8 10-8s10 2 10 8c1 1 8 3 5 10z" fill="#EDB9B0"/><circle cx="24" cy="8" r="4" fill="#AE2F2A"/>',
    "House": '<path d="M9 22h30v21H9z" fill="#D9A441"/><path d="M3 24L24 5l21 19z" fill="#8E3318"/><path d="M20 30h8v13h-8z" fill="#6B3F25"/><path d="M12 29h5v6h-5zM31 29h5v6h-5z" fill="#FFF9EF"/>',
    "Key": '<circle cx="14" cy="24" r="8" fill="none" stroke="#C08A2C" stroke-width="5"/><path d="M22 24h22M36 24v8M42 24v6" stroke="#C08A2C" stroke-width="5" stroke-linecap="round"/>',
    "Book": '<path d="M24 12C18 7 10 7 4 9v29c6-2 14-2 20 3 6-5 14-5 20-3V9c-6-2-14-2-20 3z" fill="#7B4B6E"/><path d="M24 14c-5-4-11-4-16-3v23c5-1 11-1 16 3 5-4 11-4 16-3V11c-5-1-11-1-16 3z" fill="#FFF9EF"/><path d="M24 14v23M12 18h7M12 24h7M29 18h7M29 24h7" stroke="#7B4B6E" stroke-width="2"/>',
    "Balloon": '<path d="M24 34c-9-4-14-10-14-17a14 14 0 0 1 28 0c0 7-5 13-14 17z" fill="#D9776F"/><path d="M20 37l4-4 4 4z" fill="#D9776F"/><path d="M24 37c-4 4 4 5 0 9" fill="none" stroke="#6B3F25" stroke-width="2"/><path d="M17 15c1-4 3-5 5-5" fill="none" stroke="#FFF9EF" stroke-width="2.5" stroke-linecap="round"/>',
    "Kite": '<path d="M26 3l15 15-19 16L11 15z" fill="#D9A441"/><path d="M26 3l-4 31M11 15l30 3" stroke="#AE2F2A" stroke-width="2.5"/><path d="M22 34c-6 1-2 7-8 7s-4 4-9 4" fill="none" stroke="#AE2F2A" stroke-width="2.5" stroke-linecap="round"/>',
    "Sailboat": '<path d="M22 4v28H7z" fill="#EAD3AE" stroke="#6B3F25" stroke-width="1.5"/><path d="M26 10l14 22H26z" fill="#AE2F2A"/><path d="M4 35h40l-6 9H11z" fill="#35557A"/>',
    "Anchor": '<circle cx="24" cy="9" r="4.5" fill="none" stroke="#3F5B6E" stroke-width="3.5"/><path d="M24 14v28M15 20h18M7 28c1 9 8 14 17 14s16-5 17-14" fill="none" stroke="#3F5B6E" stroke-width="4.5" stroke-linecap="round"/>',
    "Fish": '<path d="M4 24C10 13 25 12 33 23l10-9v20l-10-9C25 36 10 35 4 24z" fill="#DD7F35"/><circle cx="13" cy="22" r="2.2" fill="#43291D"/><path d="M20 17c4 4 4 10 0 14" fill="none" stroke="#FFF9EF" stroke-width="3"/>',
    "Bird": '<path d="M5 20l8-3c2-8 14-10 17-1 3 6 7 8 14 8-3 11-12 15-20 14-8 0-12-7-11-15z" fill="#4F86A0"/><path d="M20 23c5 0 11 3 12 9-7 2-12-2-12-9z" fill="#2C4A6B"/><circle cx="19" cy="16" r="1.9" fill="#FFF9EF"/><path d="M22 38v7M28 37v7" stroke="#6B3F25" stroke-width="2.2" stroke-linecap="round"/>',
    "Butterfly": '<path d="M23 22C17 7 4 6 5 17c0 7 8 10 18 8zM25 22C31 7 44 6 43 17c0 7-8 10-18 8z" fill="#7B4B6E"/><path d="M23 25C12 25 8 32 12 38c5 5 11-3 11-13zM25 25c11 0 15 7 11 13-5 5-11-3-11-13z" fill="#D9776F"/><path d="M24 14v26" stroke="#43291D" stroke-width="3.5" stroke-linecap="round"/>',
    "Bee": '<ellipse cx="18" cy="14" rx="7" ry="10" transform="rotate(-25 18 14)" fill="#BFD9E0"/><ellipse cx="30" cy="14" rx="7" ry="10" transform="rotate(25 30 14)" fill="#BFD9E0"/><ellipse cx="24" cy="29" rx="17" ry="11.5" fill="#E0AE3C"/><path d="M18 19v20M26 18v22M34 21v16" stroke="#43291D" stroke-width="4"/>',
    "Cat": '<path d="M8 6l10 7h12l10-7v21c0 10-7 16-16 16S8 37 8 27z" fill="#6F6259"/><g fill="#E0AE3C"><circle cx="17" cy="24" r="3.2"/><circle cx="31" cy="24" r="3.2"/></g><path d="M21.5 30h5L24 33z" fill="#EDB9B0"/><path d="M4 30l9 1M4 36l9-2M44 30l-9 1M44 36l-9-2" stroke="#43291D" stroke-width="1.5"/>',
    "Snail": '<path d="M4 40h31c6 0 8-5 7-11l1-10" fill="none" stroke="#D99A4A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="20" cy="25" r="13" fill="#B9532F"/><path d="M20 25c3-3 6 2 2 5-5 3-10-2-8-7 3-7 13-6 14 2" fill="none" stroke="#F3D9A6" stroke-width="2.5" stroke-linecap="round"/>',
    "Heart": '<path d="M24 42S4 30 4 17c0-6 5-10 10-10s8 3 10 7c2-4 5-7 10-7s10 4 10 10c0 13-20 25-20 25z" fill="#C2413A"/>',
    "Guitar": '<path d="M27 21L41 7" stroke="#6B3F25" stroke-width="5" stroke-linecap="round"/><path d="M30 24c3 4 1 8-3 9-2 1-1 4-3 7-4 6-13 5-17 0s-5-12 0-16c3-2 6-1 7-4 1-4 6-6 10-2z" fill="#D99A4A"/><circle cx="21" cy="27" r="4" fill="#6B3F25"/><path d="M11 32l5 5" stroke="#6B3F25" stroke-width="3" stroke-linecap="round"/>',
    "Button": '<circle cx="24" cy="24" r="19" fill="#5E8262"/><circle cx="24" cy="24" r="13.5" fill="none" stroke="#2F5D46" stroke-width="2"/><g fill="#FFF9EF"><circle cx="19" cy="19" r="2.8"/><circle cx="29" cy="19" r="2.8"/><circle cx="19" cy="29" r="2.8"/><circle cx="29" cy="29" r="2.8"/></g>',
    "Lamp": '<path d="M24 26v14" stroke="#6B3F25" stroke-width="4"/><path d="M14 43h20" stroke="#6B3F25" stroke-width="5" stroke-linecap="round"/><path d="M16 5h16l9 21H7z" fill="#E0AE3C"/>',
    "Camera": '<path d="M4 14h10l4-6h12l4 6h10v26H4z" fill="#6F6259"/><circle cx="24" cy="26" r="9.5" fill="#FFF9EF"/><circle cx="24" cy="26" r="6" fill="#35557A"/><circle cx="39" cy="19" r="2" fill="#E0AE3C"/>',
    "Pencil": '<path d="M8 40l3-11L33 7l8 8-22 22z" fill="#E0AE3C"/><path d="M33 7l3-3c2-2 10 6 8 8l-3 3z" fill="#D9776F"/><path d="M8 40l3-11 8 8z" fill="#EAD3AE"/><path d="M6 42l2-6 4 4z" fill="#43291D"/>',
    "Watermelon": '<path d="M3 17h42a21 21 0 0 1-42 0z" fill="#5E8262"/><path d="M8 17h32a16 16 0 0 1-32 0z" fill="#D9574F"/><g fill="#43291D"><circle cx="17" cy="22" r="1.7"/><circle cx="24" cy="26" r="1.7"/><circle cx="31" cy="22" r="1.7"/></g>',
    "Sock": '<path d="M16 9h15v18c0 3 0 4-3 7l-6 7c-5 6-16 0-11-8l5-7z" fill="#4F86A0"/><path d="M15 5h17v7H15z" fill="#E0AE3C"/>'
  };
  var FESTIVE = {
    "Christmas tree": '<path d="M24 3l11 14h-5l9 11h-6l9 11H6l9-11H9l9-11h-5z" fill="#2F5D46"/><path d="M20 39h8v6h-8z" fill="#6B3F25"/><g fill="#D9A441"><circle cx="20" cy="22" r="2.2"/><circle cx="28" cy="29" r="2.2"/><circle cx="17" cy="34" r="2.2"/></g>',
    "Present": '<path d="M6 20h36v23H6z" fill="#AE2F2A"/><path d="M4 14h40v8H4z" fill="#C94B42"/><path d="M20 14h8v29h-8z" fill="#E0AE3C"/><path d="M24 14C14 14 12 4 18 4c4 0 6 6 6 10 0-4 2-10 6-10 6 0 4 10-6 10z" fill="none" stroke="#E0AE3C" stroke-width="3"/>',
    "Stocking": '<path d="M15 11h18v17c0 3 0 4-3 7l-5 6c-6 6-19 1-14-8l4-7z" fill="#AE2F2A"/><path d="M12 5h24v9H12z" fill="#FFFDF8" stroke="#C9A985" stroke-width="1.5"/><path d="M25 41l5-6c2-3 3-4 3-6-6 0-10 5-8 12z" fill="#2F5D46"/>',
    "Candy cane": '<path d="M17 43V16a9 9 0 0 1 18 0v3" fill="none" stroke="#C9A985" stroke-width="10" stroke-linecap="round"/><path d="M17 43V16a9 9 0 0 1 18 0v3" fill="none" stroke="#FFFDF8" stroke-width="7.5" stroke-linecap="round"/><path d="M17 43V16a9 9 0 0 1 18 0v3" fill="none" stroke="#AE2F2A" stroke-width="7.5" stroke-dasharray="5 5"/>',
    "Snowflake": '<g fill="none" stroke="#4F86A0" stroke-width="3.2" stroke-linecap="round">' + [0, 60, 120, 180, 240, 300].map(function (n) { return '<path transform="rotate(' + n + ' 24 24)" d="M24 24V4M18 7l6 6 6-6"/>'; }).join("") + "</g>",
    "Snowman": '<circle cx="24" cy="34" r="11.5" fill="#FFFDF8" stroke="#7FA5B3" stroke-width="2"/><circle cx="24" cy="17" r="8" fill="#FFFDF8" stroke="#7FA5B3" stroke-width="2"/><path d="M17 3h14v7H17zM12 10h24" fill="#43291D" stroke="#43291D" stroke-width="3" stroke-linecap="round"/><path d="M24 17l8 2-8 1z" fill="#DD7F35"/><path d="M15 25h18" stroke="#AE2F2A" stroke-width="4.5" stroke-linecap="round"/><g fill="#43291D"><circle cx="21" cy="15" r="1.3"/><circle cx="27" cy="15" r="1.3"/><circle cx="24" cy="33" r="1.5"/><circle cx="24" cy="39" r="1.5"/></g>',
    "Gingerbread man": '<path d="M24 4a8 8 0 0 1 6 13h9a4 4 0 0 1 0 8h-8l5 15a4 4 0 0 1-8 3l-4-10-4 10a4 4 0 0 1-8-3l5-15H9a4 4 0 0 1 0-8h9a8 8 0 0 1 6-13z" fill="#B87333"/><g fill="#FFF9EF"><circle cx="21" cy="11" r="1.5"/><circle cx="27" cy="11" r="1.5"/><circle cx="24" cy="22" r="1.8"/><circle cx="24" cy="28" r="1.8"/></g>',
    "Bell": '<path d="M24 5c-9 0-11 8-11 15 0 9-3 12-6 16h34c-3-4-6-7-6-16 0-7-2-15-11-15z" fill="#E0AE3C"/><circle cx="24" cy="40" r="4.5" fill="#8E3318"/><path d="M12 28h24" stroke="#B98320" stroke-width="2.5"/>',
    "Holly": '<path d="M23 25C18 27 17 22 13 24c-1-4-6-2-9-6 5-2 3-6 8-6 0-4 5-2 7-5 4 4 4 11 4 18zM25 25c5 2 6-3 10-1 1-4 6-2 9-6-5-2-3-6-8-6 0-4-5-2-7-5-4 4-4 11-4 18z" fill="#2F5D46"/><g fill="#AE2F2A"><circle cx="18" cy="30" r="5.5"/><circle cx="30" cy="30" r="5.5"/><circle cx="24" cy="38" r="5.5"/></g>',
    "Mitten": '<path d="M14 34V17c0-14 20-14 20 0v3c3-6 11-3 9 3-1 4-5 7-9 11z" fill="#35557A"/><path d="M12 33h24v10H12z" fill="#FFFDF8" stroke="#7FA5B3" stroke-width="1.5"/><path d="M19 20l3 3 4-5" fill="none" stroke="#E0AE3C" stroke-width="2.5"/>',
    "Candle": '<path d="M18 20h12v22H18z" fill="#F1DDBB" stroke="#C9A985" stroke-width="1.5"/><path d="M24 3c6 7 5 13 0 13s-6-6 0-13z" fill="#DD7F35"/><path d="M9 42h30" stroke="#8E3318" stroke-width="5" stroke-linecap="round"/>',
    "Ornament": '<path d="M20 5h8v7h-8z" fill="#C08A2C"/><circle cx="24" cy="28" r="16" fill="#7B4B6E"/><path d="M9 24l5 5 5-5 5 5 5-5 5 5 5-5" fill="none" stroke="#E0AE3C" stroke-width="3"/>'
  };

  var daily = window.daily, christmas = window.dressPage(); // from look.js
  // On a holiday, and the days before it, its own drawings are always in the game. They're in holidays.js.
  var holiday = !christmas && window.holidayArt ? window.holiday : null;
  var special = {};
  if (holiday) holiday.art.forEach(function (art) { special[window.holidayArtName(art)] = window.holidayArt(art); });
  var $ = function (id) { return document.getElementById(id); };
  var table = $("table");
  function shuffle(list, random) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(random() * (i + 1)), swap = list[i];
      list[i] = list[j];
      list[j] = swap;
    }
    return list;
  }

  // ---- Laying out the tiles ----
  // A tile can be taken when it's on top and there's nothing right beside it on the left or the right.
  function isFree(high, i) {
    return high[i] > 0 && (i % SIZE === 0 || high[i - 1] < high[i] || i % SIZE === SIZE - 1 || high[i + 1] < high[i]);
  }
  // Takes the stacks apart two tiles at a time, and gives each two the same picture. So it can always be done.
  function deal(random) {
    var names = christmas ? CHRISTMAS : EVERYDAY, layout = LAYOUTS[names[Math.floor(random() * names.length)]].join("").split("").map(Number);
    var pictures = shuffle(Object.keys(PICTURES).filter(function (p) { return !christmas || p !== "Sock"; }), random); // too like a stocking
    if (christmas) pictures = Object.keys(FESTIVE).concat(pictures);
    else if (holiday) pictures = Object.keys(special).concat(pictures.filter(function (p) { return (holiday.without || []).indexOf(p) < 0; }));
    for (;;) {
      var high = layout.slice(), left = high.reduce(function (a, b) { return a + b; }), stacks = layout.map(function () { return []; }), pair = 0;
      while (left) {
        var free = high.map(function (h, i) { return i; }).filter(function (i) { return isFree(high, i); });
        if (free.length < 2) break; // the last few ended up in one stack
        shuffle(free, random).slice(0, 2).forEach(function (i) { stacks[i][--high[i]] = pictures[pair]; });
        pair++;
        left -= 2;
      }
      if (!left) return { stacks: stacks, pairs: pair };
    }
  }

  // ---- Playing ----
  // state.gone: the pictures cleared so far. Everyone gets the same tiles each day, and round counts the extra ones.
  function fresh(round) { return { day: daily.today, round: round, gone: [], hints: 0 }; }
  var state = null, game, stacks, buttons = [], chosen = null;
  try { state = JSON.parse(localStorage.getItem("tiles")); } catch (e) {}
  if (!state || state.day !== daily.today || !Array.isArray(state.gone)) state = fresh(daily.done(URL_HERE) ? 1 : 0);
  function save() { try { localStorage.setItem("tiles", JSON.stringify(state)); } catch (e) {} }
  // From an extra one, the button goes back to today's until that's finished. kept: today's, as it was left.
  function toTodays() { return state.round > 0 && !daily.done(URL_HERE); }
  function another() {
    var before = state;
    if (toTodays()) state = before.kept || fresh(0);
    else {
      state = fresh(Math.max(before.round, before.last || 0) + 1);
      if (!before.round) state.kept = before;
    }
    state.last = Math.max(before.round, state.round); // so an extra one never comes up twice
  }

  function finished() { return state.gone.length === game.pairs; }
  function top(i) { return stacks[i][stacks[i].length - 1]; }
  function free(i) { return isFree(stacks.map(function (s) { return s.length; }), i); }
  function say(words) {
    var left = game.pairs - state.gone.length;
    $("say").textContent = words || (left === 1 ? "Just one pair to go." : left + " pairs to go.");
    $("say").classList.toggle("hinting", !!words);
  }

  function draw() {
    game = deal(daily.from(state.day * 1000 + 800 + state.round));
    chosen = null;
    $("day").textContent = state.round ? toTodays() ? "An extra one. Today’s is saved" : "An extra one" : "Today’s tiles" + (document.documentElement.classList.contains("knows") ? "" : ", the same for everyone");
    table.textContent = "";
    buttons = game.stacks.map(function (stack, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("data-cell", i);
      b.style.left = i % SIZE / SIZE * 100 + "%";
      b.style.top = Math.floor(i / SIZE) / SIZE * 100 + "%";
      table.appendChild(b);
      return b;
    });
    show();
    if (!finished()) say("");
  }
  function show() {
    stacks = game.stacks.map(function (s) { return s.filter(function (p) { return state.gone.indexOf(p) < 0; }); });
    buttons.forEach(function (b, i) {
      var picture = top(i), high = stacks[i].length;
      b.hidden = !high;
      if (!high) return;
      if (b.picture !== picture) b.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true">' + (special[picture] || PICTURES[picture] || FESTIVE[picture]) + "</svg>";
      b.picture = picture;
      b.className = "high-" + high + (free(i) ? "" : " held") + (i === chosen ? " chosen" : "");
      b.setAttribute("aria-pressed", String(i === chosen));
      b.setAttribute("aria-label", picture + ", row " + (Math.floor(i / SIZE) + 1) + ", column " + (i % SIZE + 1) + (free(i) ? "" : ", held in"));
    });
    var won = finished();
    table.hidden = $("hint").hidden = won;
    if (won && !state.round) daily.finish(URL_HERE);
    $("next").textContent = toTodays() ? "Today’s tiles" : "New tiles";
    if (won) daily.note($("say"), { game: "Matching Tiles", url: URL_HERE, title: "You cleared every tile!", today: !state.round, result: [
      christmas ? "🎄🎁🔔" : "🌙🍎🐝",
      "All " + game.pairs + " pairs, " + (state.hints ? state.hints + (state.hints === 1 ? " hint" : " hints") : "no hints")] });
  }

  // Small movements. A daily.js saved before an update may not have them yet.
  var move = window.daily.move || function () {};
  // The two that go meet halfway and fade, on their own, so the next tap never has to wait.
  function leave(i, other) {
    var b = buttons[i], here = b.getBoundingClientRect(), there = buttons[other].getBoundingClientRect(), x = there.left - here.left, y = there.top - here.top;
    var far = Math.sqrt(x * x + y * y) || 1, part = Math.max(0, .5 - here.width * .5 / far); // side by side when they meet, not on top of each other
    if (document.documentElement.classList.contains("still") || !b.animate) return;
    var ghost = b.cloneNode(true);
    ghost.removeAttribute("data-cell");
    ghost.setAttribute("aria-hidden", "true");
    ghost.tabIndex = -1;
    ghost.className = ghost.className.replace(/ ?(chosen|nudge)/g, "") + " leaving";
    table.appendChild(ghost);
    ghost.animate([{ transform: "none", easing: "cubic-bezier(.5,0,.3,1)" }, { transform: "translate(" + x * part + "px," + y * part + "px) scale(1.06)", opacity: 1, offset: .62, easing: "ease-in" },
      { transform: "translate(" + x * part + "px," + (y * part - 10) + "px) scale(.8)", opacity: 0 }], { duration: 520 }).onfinish = ghost.remove.bind(ghost);
  }

  function tap(i) {
    if (!free(i)) {
      show();
      move(buttons[i], "shake");
      return say("That’s held in. Clear one beside it first.");
    }
    if (chosen === null || chosen === i || top(chosen) !== top(i)) {
      chosen = chosen === i ? null : i;
      show();
      return say("");
    }
    var focused = document.activeElement === buttons[i];
    leave(i, chosen);
    leave(chosen, i);
    state.gone.push(top(i));
    chosen = null;
    save();
    show();
    if (finished()) return daily.celebrate();
    say("");
    // For a keyboard: carry on from the nearest tile, if this one has gone.
    if (focused && buttons[i].hidden) {
      var near = buttons.filter(function (b) { return !b.hidden; }).sort(function (a, b) {
        return Math.abs(a.getAttribute("data-cell") - i) - Math.abs(b.getAttribute("data-cell") - i);
      })[0];
      near.focus({ preventScroll: true });
    }
  }
  table.addEventListener("click", function (e) {
    var cell = e.target.closest("[data-cell]");
    if (cell) tap(Number(cell.getAttribute("data-cell")));
  });

  $("hint").addEventListener("click", function () {
    var seen = {}, two = null;
    buttons.forEach(function (b, i) {
      if (two || !free(i)) return;
      if (top(i) in seen) two = [seen[top(i)], i];
      seen[top(i)] = i;
    });
    state.hints++;
    save();
    chosen = null;
    show();
    two.forEach(function (i) { buttons[i].classList.add("nudge"); });
    say("These two match. Tap them both.");
  });
  $("next").addEventListener("click", function () {
    another();
    save();
    draw();
    move(table, "drop");
    scrollTo(0, 0);
  });

  draw();
  document.documentElement.classList.remove("waiting"); // drawn, so nothing will jump
})();
