// What there is to decorate in decorate.html, and what goes on it. Scenes are 600 by 600, and the things 48 by 48.
//   colors  the choices of color: a name, and how its button looks      things  what's in the tray, given today's holiday or null
//   draw    the scene, in one of its colors, and finished or not        spots   good places for things that are tapped, in order
(function () {
  "use strict";
  function many(n, each) { var out = ""; for (var i = 0; i < n; i++) out += each(i); return out; }
  var SPARE = window.SEEK_THINGS, FESTIVE = window.SEEK_FESTIVE, art = window.holidayArt;
  function ball(color, band) { return '<path d="M20 4h8v7h-8z" fill="#C08A2C"/><circle cx="24" cy="27" r="17" fill="' + color + '"/><path d="M8 23c10 5 22 5 32 0M8 31c10 5 22 5 32 0" fill="none" stroke="' + band + '" stroke-width="3"/><circle cx="17" cy="19" r="3.5" fill="#fff" opacity=".55"/>'; }
  function flower(petal, middle) { return many(6, function (i) { return '<ellipse transform="rotate(' + i * 60 + ' 24 24)" cx="24" cy="12" rx="7" ry="10" fill="' + petal + '"/>'; }) + '<circle cx="24" cy="24" r="6.5" fill="' + middle + '"/>'; }
  // A shape cut in the pumpkin. It takes the color of the words around it, so it can light up.
  function cut(d) { return '<path d="' + d + '" fill="currentColor" stroke="#8A3F12" stroke-width="2.4" stroke-linejoin="round"/>'; }

  function gumdrop(color, edge) { return '<path d="M6 40C6 22 13 7 24 7s18 15 18 33c0 5-36 5-36 0z" fill="' + color + '" stroke="' + edge + '" stroke-width="1.5"/><path d="M14 31c1-8 3-13 7-16" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/><g fill="#fff" opacity=".7"><circle cx="29" cy="20" r="1.400"/><circle cx="34" cy="30" r="1.400"/><circle cx="24" cy="33" r="1.400"/></g>'; }

  // Every drawing by its name.
  var ART = {
    "Gold star": '<path d="M24 3l6 14 15 1.500-11.500 10L37 44l-13-8-13 8 3.500-15.500L3 18.500 18 17z" fill="#E8B83E" stroke="#B98320" stroke-width="1.5" stroke-linejoin="round"/>',
    "Red ball": ball("#B4302B", "#F1C5A8"), "Gold ball": ball("#DDA738", "#FFF3D1"), "Blue ball": ball("#3F7390", "#CFE3E6"),
    "Candy cane": FESTIVE["Candy cane"], "Bell": FESTIVE.Bell, "Snowflake": '<g fill="none" stroke="#F4FAFB" stroke-width="3.4" stroke-linecap="round">' + many(6, function (i) { return '<path transform="rotate(' + i * 60 + ' 24 24)" d="M24 24V4M18 7l6 6 6-6"/>'; }) + "</g>",
    "Gingerbread": FESTIVE.Gingerbread, "Holly": FESTIVE.Holly.replace("#2F5D46", "#8DBB7E"), "Stocking": FESTIVE.Stocking, "Present": FESTIVE.Present,
    "Bow": '<path d="M22 24l-9 20 8-4 3-14 3 14 8 4-9-20z" fill="#8E1F22"/><path d="M24 21C12 6 2 10 4 20s13 10 20 1c7 9 18 9 20-1s-8-14-20 1z" fill="#C0332F"/><circle cx="24" cy="21" r="5" fill="#8E1F22"/>',
    "Pink flower": flower("#E58FA0", "#F4D476"), "Yellow flower": flower("#F2CB55", "#C9763A"), "White flower": flower("#FFFDF8", "#E3B24A"),
    "Heart": '<path d="M24 42S4 30 4 17c0-6 5-10 10-10s8 3 10 7c2-4 5-7 10-7s10 4 10 10c0 13-20 25-20 25z" fill="#C93B4E"/>',
    "Butterfly": SPARE.Butterfly, "Leaf": SPARE.Leaf, "Bunny": art("bunny"), "Chick": art("chick"), "Tulip": art("tulip"), "Bird": SPARE.Bird,
    "Dots": many(7, function (i) { return '<circle cx="' + (i ? 24 + 15 * Math.cos(i * Math.PI / 3) : 24).toFixed(1) + '" cy="' + (i ? 24 + 15 * Math.sin(i * Math.PI / 3) : 24).toFixed(1) + '" r="4.2" fill="' + ["#FFFDF8", "#7B9E87", "#C9763A"][i % 3] + '"/>'; }),
    "Cherries": SPARE.Cherries,
    "Strawberry": '<path d="M24 45C12 38 5 26 8 17c3-8 11-6 16-3 5-3 13-5 16 3 3 9-4 21-16 28z" fill="#CE3A3A"/><path d="M24 15l-12-6 8 1-1-7 5 6 5-6-1 7 8-1z" fill="#5E8262" stroke="#5E8262" stroke-width="2" stroke-linejoin="round"/><g fill="#FBE3A5"><circle cx="16" cy="22" r="1.5"/><circle cx="24" cy="24" r="1.5"/><circle cx="32" cy="22" r="1.5"/><circle cx="20" cy="31" r="1.5"/><circle cx="28" cy="31" r="1.5"/><circle cx="24" cy="38" r="1.5"/></g>',
    "Blueberries": '<g stroke="#2C4163" stroke-width="1.5"><circle cx="16" cy="31" r="11" fill="#4B6A98"/><circle cx="33" cy="31" r="11" fill="#3F5B88"/><circle cx="24" cy="17" r="11" fill="#5877A5"/></g><path d="M20 13l4 3 4-3-1 5h-6z" fill="#2C4163"/>',
    "Lemon slice": '<circle cx="24" cy="24" r="20" fill="#E9B93A"/><circle cx="24" cy="24" r="17" fill="#FFF6D2"/>' + many(8, function (i) { return '<path transform="rotate(' + i * 45 + ' 24 24)" d="M24 22l-4.500-11a12 12 0 0 1 9 0z" fill="#F4D25A"/>'; }),
    "Candle": '<path d="M19 18h10v27H19z" fill="#FFFDF8" stroke="#C9A985"/><path d="M19 26l10-6v7l-10 6zM19 39l10-6v7l-10 5z" fill="#D9776F"/><path d="M24 18v-4" stroke="#43291D" stroke-width="2"/><path d="M24 1c5 6 5 13 0 13s-5-7 0-13z" fill="#EE9A34"/><path d="M24 6c2 3 2 7 0 7s-2-4 0-7z" fill="#FFE59A"/>',
    "Icing swirl": '<path d="M6 41c-3-9 3-13 8-13-2-7 4-10 8-9 0-7 3-10 6-13 0 5 2 6 1 13 6 0 9 5 6 10 6 0 10 6 7 12-6 4-30 4-36 0z" fill="#FFFDF8" stroke="#D8BE97" stroke-width="1.5"/><path d="M14 28c7 4 16 4 21 1M22 19c3 2 5 2 7 0" fill="none" stroke="#D8BE97" stroke-width="2" stroke-linecap="round"/>',
    "Rose": art("rose"),
    "Sprinkles": many(11, function (i) { return '<path transform="translate(' + (6 + i * 17 % 37) + " " + (7 + i * 23 % 35) + ") rotate(" + i * 47 + ')" d="M-3.500 0h7" stroke="' + ["#C93B4E", "#E3B24A", "#4F86A0", "#5E8262"][i % 4] + '" stroke-width="3.6" stroke-linecap="round"/>'; }),
    "Triangle eye": cut("M24 6l18 33H6z"), "Round eye": '<circle cx="24" cy="24" r="17" fill="currentColor" stroke="#8A3F12" stroke-width="2.4"/><circle cx="27" cy="27" r="7" fill="#C4601D"/>',
    "Sleepy eye": cut("M4 18c10 12 30 12 40 0-2 21-38 21-40 0z"), "Star eye": cut("M24 3l6 14 15 1.500-11.500 10L37 44l-13-8-13 8 3.500-15.500L3 18.500 18 17z"),
    "Pointed nose": cut("M24 12l11 22H13z"), "Heart nose": cut("M24 38S9 29 9 19c0-5 4-8 8-8s6 2 7 5c1-3 3-5 7-5s8 3 8 8c0 10-15 19-15 19z"),
    "Big smile": cut("M1 16c12 9 34 9 46 0-2 13-10 20-23 20S3 29 1 16z"), "Toothy grin": cut("M1 15l7 4 3 6 5-4 5 1v7h6v-7l5-1 5 4 3-6 7-4c-2 14-10 23-23 23S3 29 1 15z"),
    "Little “oh”": cut("M24 10c9 0 13 7 13 15s-4 14-13 14-13-6-13-14 4-15 13-15z"),
    "Witch’s hat": '<path d="M12 34L23 5c2-4 8-3 12 2l-8 2 9 25z" fill="#4E3761"/><path d="M12.500 28h21.300l2.200 7H11z" fill="#DD7424"/><path d="M1 38c6-6 40-6 46 0-4 7-42 7-46 0z" fill="#4E3761"/>',
    "Red gumdrop": gumdrop("#CF3B3B", "#A92A2E"), "Green gumdrop": gumdrop("#5C9A63", "#437A4B"), "Gold gumdrop": gumdrop("#E9AE35", "#C68A1C"),
    "Peppermint": '<circle cx="24" cy="24" r="20" fill="#FFFDF8" stroke="#D8BE97" stroke-width="1.5"/>' + many(6, function (i) { return '<path transform="rotate(' + i * 60 + ' 24 24)" d="M24 24C20 17 20 10 23 5h9c-5 5-6 12-8 19z" fill="#C0332F"/>'; }),
    "Lollipop": '<path d="M24 30v16" stroke="#FFFDF8" stroke-width="5" stroke-linecap="round"/><path d="M24 30v16" stroke="#D8BE97" stroke-width="1.5"/><circle cx="24" cy="18" r="16" fill="#E58FA0"/><path d="M24 18c0-4 6-4 6 1s-7 8-12 4-4-15 5-16 15 6 13 15" fill="none" stroke="#FFF3DA" stroke-width="3.5" stroke-linecap="round"/>',
    "Wreath": many(12, function (i) { return '<ellipse transform="rotate(' + i * 30 + ' 24 24) rotate(62 24 9)" cx="24" cy="9" rx="4.500" ry="8" fill="' + ["#4F8A5E", "#6FA877"][i % 2] + '"/>'; }) + '<g fill="#C0332F"><circle cx="11" cy="15" r="3"/><circle cx="37" cy="15" r="3"/><circle cx="24" cy="7" r="3"/><path d="M24 39l-9-6v12zM24 39l9-6v12z"/><circle cx="24" cy="39" r="3.500"/></g>',
    "Coal eyes": '<g fill="#2E2725"><circle cx="10" cy="24" r="7"/><circle cx="38" cy="24" r="7"/></g><g fill="#fff" opacity=".6"><circle cx="8" cy="21" r="2"/><circle cx="36" cy="21" r="2"/></g>',
    "Carrot nose": '<path d="M5 17c10-3 27 4 41 13-14 3-33 7-41 2-5-4-5-13 0-15z" fill="#E8832E" stroke="#C4601D" stroke-width="1.500" stroke-linejoin="round"/><path d="M14 18l-1 5M24 21l-1 4M17 33l1-4" stroke="#C4601D" stroke-width="2" stroke-linecap="round"/>',
    "Coal smile": '<g fill="#2E2725">' + many(6, function (i) { var a = (24 + i * 26.4) * Math.PI / 180; return '<circle cx="' + (24 + 20 * Math.cos(a)).toFixed(1) + '" cy="' + (12 + 20 * Math.sin(a)).toFixed(1) + '" r="3.400"/>'; }) + "</g>",
    "Buttons": '<g fill="#B4302B" stroke="#8E1F22" stroke-width="1"><circle cx="24" cy="7" r="5.500"/><circle cx="24" cy="24" r="5.500"/><circle cx="24" cy="41" r="5.500"/></g><g fill="#FBE3A5">' + many(6, function (i) { return '<circle cx="' + (22.3 + i % 2 * 3.4) + '" cy="' + (7 + (i >> 1) * 17) + '" r="1"/>'; }) + "</g>",
    "Left arm": '<path d="M46 34C34 32 22 24 6 12M20 21L6 26M15 18l1-12" fill="none" stroke="#6B3F25" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/>',
    "Right arm": '<path d="M2 34c12-2 24-10 40-22M28 21l14 5M33 18L32 6" fill="none" stroke="#6B3F25" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/>',
    "Top hat": '<path d="M11 34L9 6c8-4 22-4 30 0l-2 28z" fill="#3B3230"/><path d="M10.500 27c8 3 19 3 27 0l-.500 8h-26z" fill="#B4302B"/><path d="M1 36c8-5 38-5 46 0-3 8-43 8-46 0z" fill="#3B3230"/><path d="M15 9l1 15" stroke="#fff" stroke-width="2.500" stroke-linecap="round" opacity=".25"/>',
    "Woolly hat": '<path d="M7 36C5 18 13 10 24 10s19 8 17 26z" fill="#3F7390"/><path d="M12 22l5 5 5-5 5 5 5-5 5 5" fill="none" stroke="#F7EBD5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 33c12-3 28-3 40 0 2 3 2 8 0 11-12-3-28-3-40 0-2-3-2-8 0-11z" fill="#F7EBD5"/><path d="M12 34v7M20 33v7M28 33v7M36 34v7" stroke="#D8BE97" stroke-width="2" stroke-linecap="round"/><circle cx="24" cy="8" r="6.500" fill="#F7EBD5" stroke="#D8BE97"/>',
    "Mitten": '<path d="M14 34C8 20 12 4 24 4c11 0 13 10 12 17 5-3 9 1 7 6-2 4-6 5-9 7z" fill="#C0453C"/><path d="M12 33h24v10H12z" fill="#F7EBD5" stroke="#D8BE97" stroke-width="1.500" stroke-linejoin="round"/><path d="M24 12l2 4 4 .500-3 3 1 4-4-2-4 2 1-4-3-3 4-.500z" fill="#F7EBD5"/>',
    "Bat": art("bat"), "Autumn leaf": art("maple")
  };
  function pick(names) { return names.split("|").map(function (name) { return { name: name, art: ART[name] }; }); }

  function glow(id, inner, outer) { return '<radialGradient id="' + id + '"><stop offset="0" stop-color="' + inner + '"/><stop offset="1" stop-color="' + outer + '" stop-opacity="0"/></radialGradient>'; }

  // ---- The tree ----
  var BULBS = [["#FFD873"], ["#E4574D", "#FFD873", "#6FB1C9", "#8CC084"], ["#E4574D"], ["#A9D8E6", "#FFFFFF"]];
  // Each string of lights hangs from one side of the tree to the other: [left, its height there, right, its height there].
  var STRINGS = [[238, 176, 372, 196], [203, 262, 408, 288], [170, 352, 444, 382], [140, 440, 468, 462]];
  function lights(color, lit) {
    return STRINGS.map(function (s, k) {
      var dip = 24 + k * 6, n = 5 + k * 2;
      return '<path d="M' + s[0] + " " + s[1] + "Q" + (s[0] + s[2]) / 2 + " " + ((s[1] + s[3]) / 2 + dip * 2) + " " + s[2] + " " + s[3] + '" fill="none" stroke="#1F4434" stroke-width="3"/>' + many(n, function (i) {
        var t = (i + .5) / n, x = (1 - t) * s[0] + t * s[2], y = (1 - t) * s[1] + t * s[3] + 4 * t * (1 - t) * dip, c = BULBS[color][(i + k) % BULBS[color].length];
        return (lit ? '<circle class="shine" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="17" fill="' + c + '" opacity=".38"/>' : "") + '<circle cx="' + x.toFixed(1) + '" cy="' + (y + 3).toFixed(1) + '" r="6.500" fill="' + c + '"/>';
      });
    }).join("");
  }
  function tree(color, lit) {
    return "<defs>" + glow("tree-glow", "#FFE3A0", "#FFE3A0") + "</defs>" +
      '<path d="M0 0h600v600H0z" fill="' + (lit ? "#35495A" : "#EFD9B6") + '"/>' + many(8, function (i) { return '<path d="M' + (i * 80 + 20) + ' 0h34v500h-34z" fill="' + (lit ? "#3C5263" : "#F4E3C6") + '"/>'; }) +
      '<path d="M0 492h600v108H0z" fill="' + (lit ? "#6E4632" : "#BD7E4F") + '"/><path d="M0 492h600v12H0z" fill="' + (lit ? "#4E3024" : "#8E5A38") + '"/>' +
      // a window with snow outside
      '<path d="M42 92h118v150H42z" fill="#2B4159"/><g fill="#F4FAFB"><circle cx="66" cy="120" r="4"/><circle cx="96" cy="150" r="3"/><circle cx="134" cy="118" r="4"/><circle cx="74" cy="182" r="3"/><circle cx="124" cy="190" r="4"/><circle cx="140" cy="158" r="3"/><path d="M42 224c30-16 60-14 118 4v14H42z"/></g><path d="M42 92h118v150H42zM101 92v150M42 167h118" fill="none" stroke="#7A4B2E" stroke-width="10"/><path d="M28 242h146v14H28z" fill="#7A4B2E"/>' +
      '<ellipse cx="302" cy="540" rx="230" ry="42" fill="#9E2C2A"/><ellipse cx="302" cy="540" rx="196" ry="32" fill="none" stroke="#E6C07C" stroke-width="5"/>' +
      (lit ? '<circle cx="304" cy="300" r="330" fill="url(#tree-glow)" opacity=".6"/>' : "") +
      '<path d="M278 470h50v44h-50z" fill="#6B3F25"/><path d="M252 502h102l-12 46h-78z" fill="#B9532F"/><path d="M246 496h114v14H246z" fill="#8E3318"/>' +
      '<path d="M304 330c40 60 90 100 172 128-20 14-34 16-52 12-12 16-34 20-52 10-14 16-40 18-56 6-16 14-44 14-58-2-20 10-42 6-54-8-20 6-38 2-54-14 78-26 122-72 154-132z" fill="#2A5641"/>' +
      '<path d="M304 236c34 60 74 96 146 124-16 14-32 16-48 12-12 14-32 16-48 6-14 14-38 14-52 2-16 12-38 10-50-4-18 8-34 4-48-10 20-10 72-52 100-130z" fill="#32664C"/>' +
      '<path d="M304 146c26 58 60 92 112 118-14 12-28 14-42 8-12 14-30 14-44 4-14 12-34 10-46-2-16 8-32 4-44-8 34-28 52-64 64-120z" fill="#3B7557"/>' +
      '<path d="M304 62c16 50 40 86 78 114-12 10-24 12-36 6-12 12-28 12-40 2-14 10-30 8-40-4-14 6-26 2-36-8 40-28 60-60 74-110z" fill="#468463"/>' + lights(color, lit);
  }

  // ---- The gingerbread house ----
  var ROOF = [["#FFFDF8", "#E4D3BC"], ["#F0A9AE", "#DB858F"], ["#9CC7A4", "#77A982"], ["#C0453C", "#9A302D"]];
  function pane(x, y, lit) { return (lit ? '<circle class="shine" cx="' + (x + 37) + '" cy="' + (y + 39) + '" r="70" fill="url(#house-glow)"/>' : "") + '<path d="M' + x + " " + (y + 78) + "v-52a37 30 0 0 1 74 0v52z" + '" fill="' + (lit ? "#FFD873" : "#8FB7C2") + '" stroke="#FFFDF8" stroke-width="8" stroke-linejoin="round"/><path d="M' + (x + 37) + " " + y + "v76M" + x + " " + (y + 40) + 'h74" stroke="#FFFDF8" stroke-width="6"/>'; }
  function house(color, lit) {
    var r = ROOF[color], sky = lit ? "#2E3F5C" : "#BFD6DA";
    return "<defs>" + glow("house-glow", "#FFD873", "#FFB84A") + '</defs><path d="M0 0h600v600H0z" fill="' + sky + '"/><g fill="#F8FCFC">' + many(26, function (i) { return '<circle cx="' + (20 + i * 233 % 570) + '" cy="' + (18 + i * 97 % 390) + '" r="' + (2.5 + i % 3 * 1.3) + '"/>'; }) + "</g>" +
      '<path d="M0 400c70-36 150-34 230-8 120-44 240-40 370 6v202H0z" fill="' + (lit ? "#7F93AE" : "#DCE9E9") + '"/>' +
      many(4, function (i) { var x = [44, 98, 516, 566][i], y = [470, 430, 436, 476][i]; return '<path d="M' + x + " " + (y - 130) + "l44 66h-20l34 62H" + (x - 58) + "l34-62h-20z" + '" fill="' + (lit ? "#2F5648" : "#5E8F6D") + '"/><path d="M' + x + " " + (y - 130) + 'l22 33c-8 8-14-2-22 5-8-7-14 3-22-5z" fill="#F8FCFC"/>'; }) +
      '<path d="M394 108h54v120h-54z" fill="#A9683A"/><path d="M386 96h70v24c-8 14-16 0-23 6s-16 10-24-2-16 8-23-4z" fill="#FFFDF8"/>' +
      '<path d="M130 520V286L300 118l170 168v234z" fill="#C4824A"/><path d="M130 520V286L300 118l170 168v234z" fill="none" stroke="#9C5F31" stroke-width="5"/><path d="M130 500q17-16 34 0t34 0 34 0 34 0 34 0 34 0 34 0 34 0 34 0 34 0v20H130z" fill="#FFFDF8"/>' +
      pane(156, 356, lit) + pane(370, 356, lit) +
      '<path d="M252 520V402a48 48 0 0 1 96 0v118z" fill="#8A4F2B" stroke="#FFFDF8" stroke-width="8"/><circle cx="332" cy="450" r="6" fill="#E9AE35"/>' +
      '<path d="M300 72L84 288c-12 14 4 34 20 24l28-22c10 16 22 6 26-12 12 12 26 0 26-20 14 10 28-4 26-24 16 8 28-8 26-26 14 6 26-6 26-24 10 6 20 4 38-14z" fill="' + r[0] + '" stroke="' + r[1] + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M300 72l216 216c12 14-4 34-20 24l-28-22c-10 16-22 6-26-12-12 12-26 0-26-20-14 10-28-4-26-24-16 8-28-8-26-26-14 6-26-6-26-24-10 6-20 4-38-14z" fill="' + r[0] + '" stroke="' + r[1] + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M0 520c140-22 230-14 300-10s190-12 300 8v82H0z" fill="' + (lit ? "#C9D6E6" : "#F8FCFC") + '"/><path d="M258 520h84l46 80H212z" fill="#C99A63"/>' + many(3, function (i) { return '<ellipse cx="' + (300 + [-14, 18, -16][i]) + '" cy="' + (536 + i * 23) + '" rx="' + (17 + i * 4) + '" ry="7" fill="#A9743F"/>'; });
  }

  // ---- The cake ----
  var ICING = [["#F0A9AE", "#E28C95"], ["#FFF3DA", "#EBD6AE"], ["#7A4A31", "#5F3623"], ["#A9CBD3", "#86B1BC"]];
  function drips(left, right, y, color) {
    var n = Math.round((right - left) / 34), w = (right - left) / n;
    return '<path d="M' + left + " " + y + "h" + (right - left) + "v14" + many(n, function (i) { return "q0 " + (18 + i * 7 % 5 * 7) + " " + -w / 2 + " " + (18 + i * 7 % 5 * 7) + "t" + -w / 2 + " " + -(18 + i * 7 % 5 * 7); }) + 'z" fill="' + color + '"/>';
  }
  function layer(left, right, top, bottom, i) {
    return '<path d="M' + left + " " + top + "h" + (right - left) + "v" + (bottom - top) + "h" + (left - right) + 'z" fill="#F0D3A2"/><path d="M' + left + " " + (top + (bottom - top) * .62) + "h" + (right - left) + 'v12H' + left + 'z" fill="#D9908A"/>' +
      '<ellipse cx="' + (left + right) / 2 + '" cy="' + top + '" rx="' + (right - left) / 2 + '" ry="17" fill="' + i[0] + '"/>' + drips(left, right, top, i[0]) + '<ellipse cx="' + (left + right) / 2 + '" cy="' + top + '" rx="' + ((right - left) / 2 - 12) + '" ry="10" fill="' + i[1] + '" opacity=".45"/>';
  }
  function cake(color, lit) {
    var i = ICING[color];
    return "<defs>" + glow("cake-glow", "#FFF1C4", "#FFF1C4") + "</defs>" + '<path d="M0 0h600v600H0z" fill="' + (lit ? "#D98E5F" : "#DCE3CB") + '"/>' +
      (lit ? '<circle cx="300" cy="270" r="330" fill="url(#cake-glow)"/>' : "") +
      many(6, function (n) { return '<path d="M' + n * 100 + ' 34l50 62 50-62z" fill="' + ["#B9532F", "#E0AE3C", "#5E8262"][n % 3] + '"/>'; }) + '<path d="M0 34h600" stroke="#7A4B2E" stroke-width="5"/>' +
      '<path d="M0 498h600v102H0z" fill="#F7EBD5"/><path d="M0 498h600v13H0z" fill="#E3CDA6"/>' + many(12, function (n) { return '<circle cx="' + (n * 52 + 14) + '" cy="556" r="7" fill="#D9776F" opacity=".6"/>'; }) +
      '<path d="M276 496h48l14 44h-76z" fill="#6F97A3"/><ellipse cx="300" cy="542" rx="86" ry="13" fill="#5B838F"/><ellipse cx="300" cy="494" rx="222" ry="21" fill="#86AEB9"/><ellipse cx="300" cy="487" rx="222" ry="18" fill="#A5C6CE"/>' +
      layer(122, 478, 372, 486, i) + layer(172, 428, 266, 372, i) + layer(222, 378, 172, 266, i);
  }

  // ---- The egg ----
  var SHELL = [["#A9CFD2", "#F7EBD5"], ["#F2B8B5", "#FFF3DA"], ["#C6B4DB", "#FFF3DA"], ["#F3D98C", "#FFFDF8"]];
  function egg(color, lit) {
    var c = SHELL[color], shape = "M300 72c98 0 176 148 176 262 0 118-76 196-176 196s-176-78-176-196C124 220 202 72 300 72z";
    var bands = [
      '<path d="M100 210q25-34 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0M100 430q25-34 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0" fill="none" stroke="' + c[1] + '" stroke-width="16"/>',
      '<path d="M100 200h400v22H100zM100 420h400v22H100zM100 236h400v8H100zM100 398h400v8H100z" fill="' + c[1] + '"/>',
      '<path d="M100 226l33-40 33 40 34-40 33 40 34-40 33 40 33-40 34 40 33-40 34 40 33-40 33 40M100 446l33-40 33 40 34-40 33 40 34-40 33 40 33-40 34 40 33-40 34 40 33-40 33 40" fill="none" stroke="' + c[1] + '" stroke-width="13"/>',
      many(12, function (i) { return '<circle cx="' + (124 + i * 33) + '" cy="' + (206 + i % 2 * 24) + '" r="10" fill="' + c[1] + '"/><circle cx="' + (124 + i * 33) + '" cy="' + (418 + i % 2 * 24) + '" r="10" fill="' + c[1] + '"/>'; })
    ][color];
    return '<defs><clipPath id="egg-shape"><path d="' + shape + '"/></clipPath>' + glow("egg-glow", "#FFF6CF", "#FFF6CF") + '</defs><path d="M0 0h600v600H0z" fill="' + (lit ? "#F6CF8A" : "#D5E6DF") + '"/>' +
      (lit ? many(16, function (i) { return '<path transform="rotate(' + i * 22.5 + ' 300 300)" d="M300 300L262-160h76z" fill="#FFE9B5" opacity=".7"/>'; }) : '<g fill="#F4F8F0"><path d="M30 120c0-24 34-30 44-12 14-16 44-8 42 14 20 0 22 26 4 26H36c-22 0-24-26-6-28zM468 84c0-22 32-28 42-12 14-14 40-6 38 14 18 0 20 24 4 24h-78c-20 0-22-24-6-26z"/></g>') +
      '<path d="M0 470c120-50 200-50 300-34s200 10 300-22v186H0z" fill="#8DAF7C"/><ellipse cx="300" cy="528" rx="170" ry="24" fill="#5E8262" opacity=".55"/>' +
      '<path d="' + shape + '" fill="' + c[0] + '"/><g clip-path="url(#egg-shape)">' + bands + '<path d="M412 90c80 120 90 330-60 450h200V90z" fill="#43291D" opacity=".08"/></g><path d="M196 190c14-36 32-58 52-72" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".6"/>' +
      '<path d="M96 600c10-44 18-60 6-96 22 20 30 48 28 76 6-34 18-52 38-70-8 30-6 60-6 90zM440 600c4-40 0-66-14-92 26 18 36 40 40 68 4-30 16-50 34-66-6 30-4 60 2 90z" fill="#5E8262"/>' +
      many(3, function (i) { return '<g transform="translate(' + [30, 520, 556][i] + " " + [520, 540, 486][i] + ') scale(1.100)">' + ART["Yellow flower"] + "</g>"; });
  }

  // ---- The pumpkin ----
  var SKIN = [["#E07B28", "#C9621B", "#EE9340"], ["#F1E4CC", "#D9C6A3", "#FBF3E2"], ["#7C9A6A", "#61805A", "#94B07F"], ["#C94F2B", "#A93C1E", "#DD6B42"]];
  function pumpkin(color, lit) {
    var c = SKIN[color];
    return "<defs>" + glow("pumpkin-glow", "#FFB84A", "#FF9A2E") + '</defs><path d="M0 0h600v600H0z" fill="' + (lit ? "#2A2140" : "#8D7BA6") + '"/><circle cx="480" cy="104" r="50" fill="#F7E5B0"/><circle cx="462" cy="94" r="44" fill="' + (lit ? "#2A2140" : "#8D7BA6") + '" opacity=".25"/>' +
      '<g fill="' + (lit ? "#F7E5B0" : "#C3B5D3") + '"><circle cx="70" cy="70" r="3"/><circle cx="170" cy="120" r="2.500"/><circle cx="250" cy="52" r="3"/><circle cx="364" cy="92" r="2.500"/><circle cx="60" cy="210" r="2.500"/><circle cx="556" cy="222" r="3"/></g>' +
      '<path d="M0 430c60-30 110-30 160-4 60-40 140-30 200-6 70-34 160-24 240 10v170H0z" fill="' + (lit ? "#1E1830" : "#5D4C78") + '"/><path d="M0 500h600v100H0z" fill="' + (lit ? "#4A2D22" : "#8E5A38") + '"/><path d="M0 500h600v9H0zM0 548h600v6H0z" fill="#3B2219" opacity=".5"/>' +
      (lit ? '<circle class="shine" cx="300" cy="340" r="330" fill="url(#pumpkin-glow)" opacity=".55"/>' : "") +
      '<ellipse cx="300" cy="538" rx="210" ry="24" fill="#3B2219" opacity=".4"/><path d="M288 168c-8-34-2-62 34-78l18 22c-22 12-26 30-20 56z" fill="#5E7A4B" stroke="#46603A" stroke-width="3"/>' +
      '<ellipse cx="150" cy="350" rx="98" ry="164" fill="' + c[1] + '"/><ellipse cx="450" cy="350" rx="98" ry="164" fill="' + c[1] + '"/><ellipse cx="208" cy="348" rx="108" ry="182" fill="' + c[0] + '"/><ellipse cx="392" cy="348" rx="108" ry="182" fill="' + c[0] + '"/><ellipse cx="300" cy="348" rx="116" ry="188" fill="' + c[2] + '" opacity=".85"/>';
  }

  // ---- The snowman ----
  var SCARF = [["#C0453C", "#F7EBD5"], ["#3F7390", "#CFE3E6"], ["#4F7F5B", "#F3D98C"], ["#D99A35", "#FFF3DA"]];
  function snowman(color, lit) {
    var c = SCARF[color], edge = lit ? "#9FB3CD" : "#C5DAE0";
    function ball(y, r) { return '<circle cx="300" cy="' + y + '" r="' + r + '" fill="url(#snow-ball)" stroke="' + edge + '" stroke-width="3"/>'; }
    return "<defs>" + glow("snow-glow", "#FFE3A0", "#FFE3A0") + '<radialGradient id="snow-ball" cx=".38" cy=".32" r=".8"><stop offset=".45" stop-color="' + (lit ? "#F3F6FB" : "#FFFFFF") + '"/><stop offset="1" stop-color="' + (lit ? "#B5C5DB" : "#D3E4E9") + '"/></radialGradient></defs>' +
      '<path d="M0 0h600v600H0z" fill="' + (lit ? "#2E3F5C" : "#B9D8DF") + '"/>' +
      (lit ? '<circle cx="492" cy="96" r="42" fill="#F7E5B0"/><g fill="#F7E5B0">' + many(14, function (i) { return '<circle cx="' + (24 + i * 173 % 560) + '" cy="' + (26 + i * 67 % 250) + '" r="' + (2 + i % 3 * .7) + '"/>'; }) + "</g>" : '<circle cx="492" cy="96" r="46" fill="#FBE3A0"/>') +
      '<g fill="#fff">' + many(22, function (i) { return '<circle cx="' + (14 + i * 211 % 580) + '" cy="' + (20 + i * 89 % 400) + '" r="' + (3 + i % 3 * 1.4) + '" opacity=".85"/>'; }) + "</g>" +
      '<path d="M0 400c90-56 190-46 280-12 110-46 220-40 320 4v208H0z" fill="' + (lit ? "#7F93AE" : "#DDEBED") + '"/>' +
      many(5, function (i) { var x = [40, 104, 160, 486, 560][i], y = [462, 424, 402, 414, 456][i]; return '<path d="M' + x + " " + (y - 134) + "l44 68h-20l34 64H" + (x - 58) + "l34-64h-20z" + '" fill="' + (lit ? "#2F5648" : "#5E8F6D") + '"/><path d="M' + x + " " + (y - 134) + 'l22 34c-8 8-14-2-22 5-8-7-14 3-22-5z" fill="#F8FCFC"/>'; }) +
      // a lamp by the path, lit in the evening
      (lit ? '<circle class="shine" cx="92" cy="352" r="150" fill="url(#snow-glow)" opacity=".8"/>' : "") + '<path d="M88 380h9v150h-9z" fill="#4A3A34"/><path d="M74 334h37l-5 46H79z" fill="' + (lit ? "#FFD873" : "#F4EBD0") + '" stroke="#4A3A34" stroke-width="5" stroke-linejoin="round"/><path d="M68 334l24-20 25 20z" fill="#4A3A34"/>' +
      '<path d="M0 502c150-34 260-26 340-18s180-14 260 6v110H0z" fill="' + (lit ? "#C9D6E6" : "#F8FCFC") + '"/><ellipse cx="312" cy="554" rx="176" ry="20" fill="' + (lit ? "#A5B7D0" : "#D3E4E9") + '"/>' +
      ball(436, 126) + ball(282, 92) +
      '<path d="M340 226c26 24 34 60 30 112l-42 4c4-46-2-76-20-100z" fill="' + c[0] + '"/><path d="M369 306l1 14-42 5v-14zM366 280l2 11-41 6-1-11z" fill="' + c[1] + '"/><path d="M328 340l1 14M338 340l1 14M348 339l1 14M358 338l1 14M367 337l1 14" stroke="' + c[0] + '" stroke-width="4" stroke-linecap="round"/>' +
      ball(160, 70) +
      '<path d="M238 200c36 26 88 26 124 0 10 8 12 24 4 34-40 26-92 26-132 0-8-10-6-26 4-34z" fill="' + c[0] + '"/><path d="M262 214l-4 33 13 5 4-33zM294 220v34h13v-34zM326 219l4 33 13-5-4-33z" fill="' + c[1] + '"/>' +
      '<path d="M196 548c20-26 60-20 74 0 24-16 66-14 78 2 22-16 56-10 66 6-60 16-160 16-218-8z" fill="' + (lit ? "#DCE5F0" : "#FFFFFF") + '"/>';
  }

  var everyday = "Icing swirl|Strawberry|Blueberries|Cherries|Lemon slice|Candle|Pink flower|Yellow flower|Heart|Butterfly|Gold star|Sprinkles";
  window.DECORATE = {
    art: function (name) { // for something put on by name, even on another day
      if (ART[name]) return ART[name];
      var found = "";
      window.HOLIDAYS.forEach(function (h) { h.art.forEach(function (a) { if (window.holidayArtName(a) === name) found = art(a); }); });
      return found;
    },
    tree: { hangs: true, draw: tree, lit: "#FFD873", how: "Tap something to hang it, then slide it where you like.", praise: "What a beautiful tree!", nudge: "Hang something on it first.", sent: "Look at my Christmas tree! 🎄",
      colors: [{ name: "Gold lights", show: "#FFD873" }, { name: "Lights of every color", show: "conic-gradient(#E4574D 25%,#FFD873 0 50%,#6FB1C9 0 75%,#8CC084 0)" }, { name: "Red lights", show: "#E4574D" }, { name: "White and blue lights", show: "linear-gradient(90deg,#FFFFFF 50%,#A9D8E6 0)" }],
      size: { "Gold star": 104, "Present": 96, "Snowflake": 66 },
      spots: [[304, 58], [300, 214], [256, 300], [356, 306], [222, 402], [308, 396], [400, 410], [300, 140], [180, 470], [262, 478], [350, 480], [436, 474], [340, 238], [130, 536], [472, 536]],
      things: function () { return pick("Gold star|Red ball|Gold ball|Blue ball|Candy cane|Bell|Bow|Snowflake|Gingerbread|Holly|Stocking|Present"); } },
    house: { draw: house, lit: "#FFD873", how: "Tap a candy to stick it on, then slide it where you like.", praise: "Too pretty to eat!", nudge: "Put a candy on it first.", sent: "Look at my gingerbread house! 🍬",
      colors: [{ name: "White icing", show: "#FFFDF8" }, { name: "Pink icing", show: "#F0A9AE" }, { name: "Green icing", show: "#9CC7A4" }, { name: "Red icing", show: "#C0453C" }],
      size: { "Red gumdrop": 58, "Green gumdrop": 58, "Gold gumdrop": 58, "Peppermint": 64, "Heart": 62, "Snowflake": 70 },
      spots: [[300, 76], [244, 152], [356, 152], [190, 206], [410, 206], [300, 306], [138, 262], [462, 262], [300, 226], [212, 314], [388, 314], [180, 546], [420, 546], [106, 552], [494, 552], [300, 446]],
      things: function () { return pick("Peppermint|Red gumdrop|Green gumdrop|Gold gumdrop|Heart|Wreath|Candy cane|Lollipop|Snowflake|Holly|Gingerbread|Icing swirl"); } },
    cake: { draw: cake, lit: "#FFD873", how: "Tap something to put it on, then slide it where you like.", praise: "Good enough to eat!", nudge: "Put something on it first.", sent: "Look at the cake I made! 🎂",
      colors: [{ name: "Pink icing", show: "#F0A9AE" }, { name: "Vanilla icing", show: "#FFF3DA" }, { name: "Chocolate icing", show: "#7A4A31" }, { name: "Blue icing", show: "#A9CBD3" }],
      size: { Sprinkles: 100 },
      spots: [[300, 134], [202, 232], [398, 232], [152, 338], [448, 338], [300, 224], [240, 318], [360, 318], [190, 430], [300, 436], [410, 430], [252, 142], [348, 142]],
      // A holiday's own drawings come first, in place of the last few.
      things: function (holiday) {
        var own = holiday ? holiday.art.map(function (a) { return { name: window.holidayArtName(a), art: art(a) }; }) : [], usual = pick(everyday);
        return own.concat(usual.filter(function (t) { return own.every(function (o) { return o.name !== t.name; }); })).slice(0, 12);
      } },
    snowman: { draw: snowman, lit: "#FFD873", how: "Tap something to put it on, then slide it where you like.", praise: "What a fine snowman!", nudge: "Give your snowman a face first.", sent: "Look at my snowman! ⛄",
      colors: [{ name: "Red scarf", show: "#C0453C" }, { name: "Blue scarf", show: "#3F7390" }, { name: "Green scarf", show: "#4F7F5B" }, { name: "Gold scarf", show: "#D99A35" }],
      size: { "Coal eyes": 62, "Carrot nose": 62, "Coal smile": 74, "Buttons": 120, "Left arm": 150, "Right arm": 150, "Top hat": 122, "Woolly hat": 134, "Snowflake": 66 },
      // Each has a place of its own, and goes to one of the others when that's taken.
      home: { "Coal eyes": [300, 146], "Carrot nose": [324, 168], "Coal smile": [300, 184], "Buttons": [300, 330], "Left arm": [156, 256], "Right arm": [444, 256], "Top hat": [300, 64], "Woolly hat": [300, 70], "Mitten": [100, 196], "Bird": [500, 206] },
      spots: [[232, 440], [368, 440], [300, 480], [490, 500], [120, 540], [70, 130], [530, 330], [420, 90], [200, 90], [440, 556]],
      things: function () { return pick("Coal eyes|Carrot nose|Coal smile|Buttons|Left arm|Right arm|Top hat|Woolly hat|Mitten|Bird|Holly|Heart"); } },
    egg: { draw: egg, lit: "#FFD873", how: "Tap something to put it on, then slide it where you like.", praise: "What a pretty egg!", nudge: "Put something on it first.", sent: "Look at the egg I made! 🥚",
      colors: [{ name: "Blue egg", show: "#A9CFD2" }, { name: "Pink egg", show: "#F2B8B5" }, { name: "Purple egg", show: "#C6B4DB" }, { name: "Yellow egg", show: "#F3D98C" }],
      size: {},
      spots: [[300, 310], [220, 310], [380, 310], [300, 140], [260, 380], [340, 380], [180, 360], [420, 360], [300, 490], [250, 250], [350, 250]],
      things: function () { return pick("Pink flower|Yellow flower|White flower|Tulip|Bunny|Chick|Butterfly|Bird|Heart|Gold star|Dots|Leaf"); } },
    pumpkin: { draw: pumpkin, lit: "#FFD873", how: "Tap a shape to cut it out, then slide it where you like.", praise: "It lights up the night!", nudge: "Give it a face first.", sent: "Look at my pumpkin! 🎃",
      colors: [{ name: "Orange pumpkin", show: "#E07B28" }, { name: "White pumpkin", show: "#F1E4CC" }, { name: "Green pumpkin", show: "#7C9A6A" }, { name: "Red pumpkin", show: "#C94F2B" }],
      size: { "Big smile": 230, "Toothy grin": 230, "Witch’s hat": 210, "Triangle eye": 96, "Round eye": 92, "Sleepy eye": 100, "Star eye": 100, "Pointed nose": 66, "Heart nose": 66 },
      spots: [[212, 290], [388, 290], [300, 352], [300, 440], [300, 130], [120, 420], [480, 420], [90, 120], [430, 180]],
      things: function () { return pick("Triangle eye|Round eye|Sleepy eye|Star eye|Pointed nose|Heart nose|Big smile|Toothy grin|Little “oh”|Witch’s hat|Bat|Autumn leaf"); } }
  };
})();
