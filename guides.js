// How to play: a button at the top of each of our own games, and the sheet it opens, with a small drawing and a few plain steps.
// The words for each game are at the bottom. A new game needs its own there, by its address. A test checks that they all have one.
(function () {
  "use strict";
  // ---- Drawings. Each is 240 by 88, in light colors in every look, the way the games keep theirs. ----
  var INK = "#43291D", PAPER = "#FFF9EF", LINE = "#C9A985", GREEN = "#55643F", GOLD = "#EDBC55", RED = "#A8452F", SAND = "#EBD9BC", FONT = ' font-family="Alegreya Sans,sans-serif" font-weight="700" text-anchor="middle"';
  function text(x, y, size, words, color) { return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + (color || INK) + '"' + FONT + ">" + words + "</text>"; }
  function box(x, y, w, words, fill, color) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + w + '" rx="' + w / 7 + '" fill="' + (fill || PAPER) + '" stroke="' + LINE + '"/>' + (words ? text(x + w / 2, y + w * .7, w * .62, words, color) : "");
  }
  function row(x, y, w, words, fill) { // a letter in each box
    return words.split("").map(function (letter, i) { return box(x + i * (w + 3), y, w, letter.trim(), fill && fill[i]); }).join("");
  }
  function line(path, color, width, more) { return '<path d="' + path + '" fill="none" stroke="' + (color || RED) + '" stroke-width="' + (width || 3) + '" stroke-linecap="round" stroke-linejoin="round"' + (more || "") + "/>"; }
  // Arrows and rings are over the sheet itself, so their color follows the look.
  var LEAD = "var(--terracotta-deep)";
  function arrow(x, y, to) { return line("M" + x + " " + y + "H" + to + "M" + (to - 7) + " " + (y - 7) + "l7 7-7 7", LEAD); }
  function ring(x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="none" stroke="' + RED + '" stroke-width="3"/>'; }
  function dot(x, y, r, fill) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"/>'; }
  function tick(x, y) { return dot(x, y, 9, GREEN) + line("M" + (x - 4) + " " + y + "l3 3.5 5.5-6.5", "#fff", 2.6); }
  function cross(x, y) { return line("M" + (x - 5) + " " + (y - 5) + "l10 10m0-10l-10 10", RED, 2.6); }
  function at(x, y, size, art) { return '<g transform="translate(' + x + " " + y + ") scale(" + size / 48 + ')">' + art + "</g>"; } // a 48 by 48 drawing
  var STAR = '<path d="M24 5l5.8 12.6 13.7 1.6-10.2 9.4 2.8 13.6L24 35.4 11.9 42.2l2.8-13.6L4.5 19.2l13.7-1.6z" fill="#D9A441" stroke="#8A5A12" stroke-width="2" stroke-linejoin="round"/>';
  var HEART = '<path d="M24 42S6 31 6 18.500A9.7 9.7 0 0 1 24 13a9.7 9.7 0 0 1 18 5.500C42 31 24 42 24 42z" fill="#C65A4A" stroke="#7E2B1E" stroke-width="2"/>';
  var MOON = '<path d="M31 6a19 19 0 1 0 11 27A16 16 0 0 1 31 6z" fill="#8FAFC4" stroke="#43677F" stroke-width="2" stroke-linejoin="round"/>';
  var PIN = "M0 0C-3-9-13-13-13-24a13 13 0 0 1 26 0c0 11-10 15-13 24z";
  // What the season's garden grows, the same as in Flower Beds.
  function bloom(x, y, size) {
    var page = document.documentElement.classList, own = !page.contains("christmas") && window.holiday && window.holiday.flower && window.holidayArt, petals = "";
    if (own) return at(x, y, size, window.holidayArt(window.holiday.flower[1]));
    if (page.contains("christmas")) {
      for (var i = 0; i < 6; i++) petals += '<path transform="rotate(' + i * 60 + ' 24 24)" d="M24 24C15 17 17 8 24 2c7 6 9 15 0 22z" fill="#AE2F2A" stroke="#7A1717"/>';
      return at(x, y, size, petals + '<circle cx="24" cy="24" r="4.5" fill="#F3D48E"/>');
    }
    for (var n = 0; n < 8; n++) petals += '<ellipse transform="rotate(' + n * 45 + ' 24 24)" cx="24" cy="11" rx="5.6" ry="9.5" fill="#FFFDF8" stroke="#8E3318"/>';
    return at(x, y, size, petals + '<circle cx="24" cy="24" r="6.5" fill="#D99A4A" stroke="#8E3318"/>');
  }
  function card(x, y, words, suit, back) {
    var red = suit === "♥" || suit === "♦", color = red ? "#A8281F" : INK;
    return '<rect x="' + x + '" y="' + y + '" width="38" height="54" rx="5" fill="' + (back ? "#7F8F6A" : PAPER) + '" stroke="' + LINE + '"/>' + (back ? '<rect x="' + (x + 5) + '" y="' + (y + 5) + '" width="28" height="44" rx="3" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>' :
      text(x + 11, y + 17, 17, words, color) + text(x + 27, y + 17, 16, suit + "\uFE0E", color));
  }
  function space(x, y, suit) { return '<rect x="' + x + '" y="' + y + '" width="38" height="54" rx="5" fill="none" stroke="' + LEAD + '" stroke-width="2" stroke-dasharray="4 4"/>' + (suit ? text(x + 19, y + 35, 24, suit + "\uFE0E", LEAD) : ""); }

  // ---- The button and its sheet ----
  function guide() {
    var page = location.pathname.split("/").pop().replace(/\.html$/, ""), all = GUIDES[page];
    if (page === "letter") return location.hash.length > 1 ? GUIDES["word-search"] : null; // a puzzle someone sent is a word search
    var hunt = page === "seek" && window.huntOn && window.huntOn(new Date());
    if (hunt) return { steps: ["Ten " + hunt[2] + " are hiding in the picture. When you spot one, tap it."].concat(all.steps.slice(1)), draw: all.draw };
    if (page !== "cards") return all;
    var game = (/[?&]game=(\w+)/.exec(location.search) || [])[1];
    if (game === "solitaire" && /[?&]turn=3/.test(location.search)) return GUIDES["cards solitaire three"];
    return GUIDES["cards " + game] || GUIDES["cards solitaire"];
  }
  function still() { return document.documentElement.classList.contains("still"); }
  function start() {
    var back = document.querySelector(".back"), own = guide();
    if (!back || !own) return;
    var top = document.createElement("div"), open = document.createElement("button");
    top.className = "top";
    back.parentNode.insertBefore(top, back);
    top.appendChild(back);
    open.type = "button";
    open.className = "back how-to"; // the same look as the button beside it, even with styles saved before this one came
    open.setAttribute("aria-label", "How to play");
    open.setAttribute("aria-haspopup", "dialog");
    open.innerHTML = "<span>How to play</span><b>?</b>";
    top.appendChild(open);

    var sheet = document.createElement("dialog");
    sheet.className = "guide";
    sheet.setAttribute("aria-labelledby", "guide-title");
    sheet.innerHTML = '<div class="sheet-bar"><h2 id="guide-title" tabindex="-1" autofocus>How to play</h2><button class="quiet" type="button">Done</button></div><div class="sheet-body" tabindex="0" role="group" aria-labelledby="guide-title"></div>';
    document.body.appendChild(sheet);
    function close() {
      if (sheet.classList.contains("closing")) return;
      sheet.classList.add("closing");
      setTimeout(function () {
        sheet.classList.remove("closing");
        sheet.close();
      }, still() ? 0 : 230);
    }
    open.addEventListener("click", function () {
      if (sheet.open) return;
      // Drawn as it opens, once the page has its look for the day.
      sheet.querySelector(".sheet-body").innerHTML = '<svg class="example" viewBox="0 0 240 88" aria-hidden="true">' + own.draw() + '</svg><ol class="steps">' +
        own.steps.map(function (words) { return "<li><span>" + words + "</span></li>"; }).join("") + "</ol>";
      sheet.showModal();
      sheet.querySelector("h2").focus();
      sheet.querySelector(".sheet-body").scrollTop = 0;
    });
    sheet.querySelector("button").addEventListener("click", close);
    sheet.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
    sheet.addEventListener("click", function (e) { if (e.target === sheet) close(); }); // a tap beside the sheet
    sheet.addEventListener("keydown", function (e) { e.stopPropagation(); }); // or typing would go into the game behind it
  }

  // ---- The words, up to four steps each. Button names are in bold, just as the button says them. ----
  var GUIDES = {
    "pieces": { steps: ["Up to four of these, in short plain sentences.", "They start with the goal, and then how to move. Names of buttons are in <b>bold</b>."], draw: function () { return box(60, 23, 42, "", PAPER) + at(66, 29, 30, STAR) + arrow(114, 44, 140) + tick(166, 44); } },
    "word-search": { steps: [
      "Find each word on the list. It can run any way, even corner to corner or backwards.",
      "Slide your finger from its first letter to its last. Or tap the first letter, then the last.",
      "<b>Hint</b> circles where a word starts. Tap it again to see where it ends."
    ], draw: function () {
      return '<path d="M65 44H185" stroke="#D99A4A" stroke-width="26" stroke-linecap="round" opacity=".6"/>' +
        ["KOLEAB", "SHAPPY", "RIDUNE"].map(function (letters, r) { return letters.split("").map(function (l, c) { return text(35 + c * 30, 24 + r * 28, 22, l, "var(--ink)"); }).join(""); }).join("");
    } },
    "jigsaw": { steps: [
      "Slide a piece onto the picture. Let go near its place and it clicks in.",
      "Or tap a piece, then tap where it goes.",
      "Stuck? <b>Place one for me</b> puts one in.",
      "<b>Bigger pieces</b> gives you fewer to place, and <b>Pictures</b> has more to choose from."
    ], draw: function () {
      var piece = "M0 0H16C12-12 32-12 28 0H44V16C56 12 56 32 44 28V44H0z";
      return '<rect x="128" y="14" width="88" height="62" rx="4" fill="#BFD3C1"/><path d="M128 60q24-20 46-6t42-8v26a4 4 0 0 1-4 4h-80a4 4 0 0 1-4-4z" fill="#7F8F6A"/><path transform="translate(144 26)" d="' + piece + '" fill="' + PAPER + '" stroke="' + LINE + '" stroke-width="2" stroke-dasharray="4 3"/>' +
        '<g transform="translate(24 30)"><path d="' + piece + '" fill="#BFD3C1" stroke="' + INK + '" stroke-width="1.5"/><path d="M0 34q22-14 44-4v14H0z" fill="#7F8F6A"/></g>' + arrow(88, 48, 116);
    } },
    "cards solitaire": { steps: [
      "The goal is to send every card home, to the four spaces at the top. Each suit goes in order, from the ace up to the king.",
      "Below, a card goes on one that’s one higher and the other color, such as a red 6 on a black 7. Only a king can go in an empty column.",
      "Tap a card and it goes where it fits, or slide it yourself.",
      "Nothing to move? Tap the pile in the corner to turn over a card. When it runs out, tap the circle to go through it again."
    ], draw: function () { return card(24, 6, "7", "♠") + card(24, 28, "6", "♥") + tick(76, 44) + card(120, 17, "A", "♣") + arrow(164, 44, 184) + space(192, 17, "♣"); } },
    "cards solitaire three": { steps: [
      "The goal is to send every card home, to the four spaces at the top. Each suit goes in order, from the ace up to the king.",
      "Below, a card goes on one that’s one higher and the other color, such as a red 6 on a black 7. Only a king can go in an empty column.",
      "Tap the pile in the corner to turn over three cards. Only the top one can be played, and then the one under it.",
      "When the pile runs out, tap the circle to go through it again. <b>Turn one card</b> is the easier way to play."
    ], draw: function () { return card(20, 17, "", "", true) + arrow(68, 44, 92) + card(104, 17, "4", "♦") + card(124, 17, "J", "♠") + card(144, 17, "9", "♥") + tick(163, 74); } },
    "cards scorpion": { steps: [
      "Put each suit in order in the columns, from the king down to the ace. A finished suit goes home by itself.",
      "A card goes on the next one up in its own suit, such as the 6 of hearts on the 7 of hearts. Only a king can go in an empty column.",
      "Tap any card you can see to move it. The cards on top of it come along, in order or not.",
      "Stuck? Tap the pile in the corner to deal the last three cards."
    ], draw: function () { return card(44, 6, "7", "♥") + card(44, 28, "6", "♥") + tick(96, 44) + card(140, 6, "7", "♠") + card(140, 28, "6", "♥") + cross(192, 44); } },
    "cards freecell": { steps: [
      "The goal is to send every card home, to the four spaces at the top right. Each suit goes in order, from the ace up to the king.",
      "Below, a card goes on one that’s one higher and the other color, such as a red 6 on a black 7. Any card can go in an empty column.",
      "The four spaces at the top left each hold one card, to get it out of the way for a while. Try to keep a few of them open.",
      "Tap a card and it goes where it fits, or slide it yourself."
    ], draw: function () { return space(16, 17) + card(24, 11, "9", "♦") + space(66, 17) + card(140, 6, "7", "♠") + card(140, 28, "6", "♥") + tick(194, 44); } },
    "cards peaks": { steps: [
      "Clear all three peaks. Tap a card that’s one higher or one lower than the open card at the bottom.",
      "The suit and color don’t matter. Kings and aces go together too.",
      "A card can be played once nothing is covering it.",
      "Nothing fits? Tap the pile to turn over a new card."
    ], draw: function () { return card(22, 17, "8", "♦") + card(64, 17, "6", "♠") + arrow(114, 44, 140) + card(152, 17, "7", "♣") + tick(41, 72) + tick(83, 72); } },
    "flower-beds": { steps: [
      "Plant eight, so that every row, every column and every colored bed has just one.",
      "No two can touch, even at the corners. You can slide one to another square.",
      "Tap a square once for a dot, to remember that nothing can go there. Slide to dot a few. Tap a dot to plant there.",
      "<b>Hint</b> shows the next square you can be sure of, and why."
    ], draw: function () {
      var beds = ["#E9C9A8", "#CFD9B4", "#E9C9A8", "#CFD9B4", "#CFD9B4", "#C3D6DE", "#E9C9A8", "#C3D6DE", "#C3D6DE"], out = "";
      beds.forEach(function (fill, i) {
        var x = 81 + i % 3 * 27, y = 4 + Math.floor(i / 3) * 27;
        out += '<rect x="' + x + '" y="' + y + '" width="26" height="26" rx="3" fill="' + fill + '"/>' + (i === 4 ? bloom(x + 2, y + 2, 22) : dot(x + 13, y + 13, 3, INK));
      });
      return out;
    } },
    "hidden-pictures": { steps: [
      "The numbers beside a row, or above a column, say how many squares to fill in there.",
      "“3 1” means three filled squares together, a gap of any size, then one more.",
      "Tap a square to fill it, or slide to fill a few. Tap it again for a dot, to remember that nothing goes there.",
      "Start with the biggest numbers. There are only a few ways for them to fit."
    ], draw: function () { return text(34, 53, 26, "3 1", "var(--ink)") + [1, 1, 1, 0, 0, 1, 0].map(function (on, i) { return box(66 + i * 23, 34, 20, "", on ? GREEN : PAPER) + (on ? "" : dot(76 + i * 23, 44, 2, INK)); }).join(""); } },
    "tiles": { steps: [
      "Find two tiles with the same picture, and tap them both to clear them.",
      "A tile can go once its left side or its right side is open. The faded ones are still held in.",
      "Some tiles have more underneath, so clearing two can show you new ones.",
      "You can’t get stuck. Any two that match are a good choice."
    ], draw: function () {
      return [STAR, MOON, HEART, STAR].map(function (art, i) {
        var held = i === 1 || i === 2, x = 34 + i * 44;
        return box(x, 14, 42, "", held ? SAND : PAPER) + '<g opacity="' + (held ? .5 : 1) + '">' + at(x + 6, 20, 30, art) + "</g>" + (held ? "" : tick(x + 21, 72));
      }).join("");
    } },
    "crossword": { steps: [
      "Tap a square and its clue shows under the grid. Then type the word.",
      "Tap the same square again to switch between across and down.",
      "The arrows beside the clue take you to the next word, or the one before.",
      "<b>Hint</b> fills in a letter, or shows you one that isn’t right."
    ], draw: function () { return row(66, 30, 26, "CAK ", [PAPER, PAPER, PAPER, GOLD]) + box(95, 1, 26, "T") + box(95, 59, 26, "P"); } },
    "trivia": { steps: [
      "Tap the answer you think is right. There’s no clock, so take your time.",
      "The right answer turns green, so you’ll learn it either way.",
      "The dots at the top keep count. Gold is one you got right."
    ], draw: function () {
      function answer(y, words, good) { return '<rect x="50" y="' + y + '" width="140" height="28" rx="9" fill="' + (good ? GREEN : PAPER) + '" stroke="' + LINE + '"/>' + text(120, y + 20, 17, words, good ? "#fff" : INK); }
      return [0, 1, 2].map(function (i) { return dot(102 + i * 18, 9, 6, i < 2 ? "#D9A441" : LINE); }).join("") + answer(22, "Paris", true) + answer(56, "Rome");
    } },
    "quilt": { steps: [
      "The quilt is six words, three across and three down, with their letters mixed up. Put them all right.",
      "Tap two letters to swap them, or slide one onto the other.",
      "Green is in its place. Gold belongs somewhere else in that row or column. The rest go in another row or column.",
      "Swap as many times as you like."
    ], draw: function () { return box(38, 26, 32, "H", GREEN, "#fff") + box(73, 26, 32, "M", GOLD) + box(108, 26, 32, "O", GOLD) + box(143, 26, 32, "E", GREEN, "#fff") + line("M89 20c6-14 28-14 34 0M117 15l6 5 4-7M95 15l-6 5-4-7", LEAD, 2.6); } },
    "wreath": { steps: [
      "Spell words with the six letters. The empty boxes show how long each one is.",
      "Slide from letter to letter and let go. Or tap them one by one, then tap <b>Done</b> in the middle.",
      "<b>Mix</b>, in the middle, moves the letters around. It can help you see a new word.",
      "Other real words count as extras."
    ], draw: function () {
      var spots = [[74, 17], [102, 31], [102, 59], [74, 73], [46, 59], [46, 31]];
      return line("M74 17L46 59L102 59", "#D9A441", 5) + spots.map(function (s, i) { return dot(s[0], s[1], 13, i === 0 || i === 2 || i === 4 ? GOLD : PAPER) + text(s[0], s[1] + 6, 18, "TRESIM"[i]); }).join("") + arrow(130, 44, 148) + row(158, 34, 20, "TIE");
    } },
    "saying": { steps: [
      "Every number stands for one letter. If 5 is E, then every 5 is E.",
      "Tap a number, then a letter. It fills in everywhere that number comes up.",
      "A few letters are there to start you off. Short words are a good place to begin.",
      "Changed your mind? Tap the number and type another letter over it."
    ], draw: function () {
      return [["T", 8], ["H", 2], ["E", 5], null, ["", 9], ["E", 5], ["E", 5]].map(function (b, i) { var x = 28 + i * 27; return b ? box(x, 18, 24, b[0], b[1] === 5 ? GOLD : PAPER) + text(x + 12, 60, 15, b[1], "var(--ink)") : ""; }).join("");
    } },
    "places": { steps: [
      "Tap the map where you think the place is. Tap again to move the pin.",
      "Pinch or tap <b>Closer</b> to see more, and slide the map to look around. The same button goes back out to the whole map.",
      "When it looks right, tap <b>Pin it here</b>. You’ll see where the place is, and how far off you were."
    ], draw: function () {
      return '<path d="M28 60c-4-24 18-44 48-42 22 2 34-10 62-8 36 2 70 14 76 36 4 20-22 34-52 32-24-2-34-10-60-4-34 8-70 8-74-14z" fill="#CFD9B4" stroke="#7F8F6A" stroke-width="2"/>' + line("M84 62L158 54", INK, 2.4, ' stroke-dasharray="2 6"') +
        '<path transform="translate(84 62)" d="' + PIN + '" fill="' + RED + '" stroke="#fff" stroke-width="2"/>' + dot(84, 38, 4.5, "#fff") + '<path transform="translate(158 54)" d="' + PIN + '" fill="' + GREEN + '" stroke="#fff" stroke-width="2"/>' + line("M153 30l3.5 4 6-7", "#fff", 2.6);
    } },
    "sudoku": { steps: [
      "Fill the empty squares so that every row, every column and every box of nine has each number from 1 to 9 once.",
      "Tap a square, then a number.",
      "Not sure yet? Tap <b>Notes</b> to write small numbers in a square. Tap it again when you’re done with notes.",
      "<b>Hint</b> shows a square you can be sure of, and says why."
    ], draw: function () { return ["5", "3", "8", "1", "", "9", "4", "2", "7"].map(function (n, i) { var x = 81 + i % 3 * 27, y = 4 + Math.floor(i / 3) * 27; return box(x, y, 26, n, n ? PAPER : GOLD); }).join("") + line("M202 44H176M183 37l-7 7 7 7", LEAD) + text(216, 53, 28, "6", LEAD); } },
    "mystery": { steps: [
      "Four neighbors were each in a different place, with a different thing. Work out who was where, and who had what.",
      "Read a clue, then mark the grid. Tap a square once for ✕, which means no, and again for ✓, which means yes.",
      "A ✓ fills in the ✕s in line with it for you.",
      "Tap a clue to cross it off once you’ve used it."
    ], draw: function () {
      var names = ["Ann", "Ben", "Cal"], places = ["Barn", "Pond"];
      return names.map(function (n, c) { return text(116 + c * 40, 18, 15, n, "var(--ink)"); }).join("") + places.map(function (p, r) {
        return text(68, 46 + r * 32, 15, p, "var(--ink)") + names.map(function (n, c) { var x = 101 + c * 40, y = 26 + r * 32; return '<rect x="' + x + '" y="' + y + '" width="30" height="28" rx="5" fill="' + PAPER + '" stroke="' + LINE + '"/>' + (r === 0 ? c === 1 ? tick(x + 15, y + 14) : cross(x + 15, y + 14) : c === 1 ? cross(x + 15, y + 14) : ""); }).join("");
      }).join("");
    } },
    "pairs": { steps: [
      "Tap two cards to turn them over. If they match, they stay up.",
      "If they don’t, they turn back over. Try to remember where they were.",
      "<b>Peek at them all</b> shows every card for a moment."
    ], draw: function () { return [STAR, "", STAR, ""].map(function (art, i) { var x = 30 + i * 47; return box(x, 18, 42, "", art ? PAPER : RED) + (art ? at(x + 6, 24, 30, art) + tick(x + 21, 76) : '<rect x="' + (x + 6) + '" y="24" width="30" height="30" rx="4" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>'); }).join(""); } },
    "calendar": { steps: [
      "Fit all nine blocks on the board, so that only the month and the day in gold still show.",
      "Slide a block onto the board. Tap it first to turn it. You can also tap where it goes.",
      "Tap a block on the board to take it back, or slide it somewhere else.",
      "There’s always more than one way. <b>Hint</b> fits a block, or takes back one that’s in the way."
    ], draw: function () {
      function cells(x, y, fill, list) { return list.map(function (c) { return '<rect x="' + (x + c[0] * 20) + '" y="' + (y + c[1] * 20) + '" width="20.500" height="20.500" fill="' + fill + '"/>'; }).join(""); }
      var out = cells(28, 24, "#B9603F", [[0, 0], [1, 0], [1, 1]]) + arrow(80, 44, 108) + '<rect x="122" y="4" width="88" height="80" rx="8" fill="#C79A66"/>';
      for (var i = 0; i < 12; i++) out += box(127 + i % 4 * 20, 14 + Math.floor(i / 4) * 20, 18, String(i + 1), i === 6 ? GOLD : PAPER);
      return out + cells(126, 13, "#7F8F6A", [[0, 0], [0, 1], [0, 2], [1, 2]]) + cells(166, 13, "#B9603F", [[0, 0], [1, 0], [1, 1]]);
    } },
    "untangle": { steps: [
      "Slide one, and its strings come along. Move them around until no strings cross.",
      "Or tap one, then tap where it goes.",
      "A dashed string still crosses another. It turns solid when it’s free.",
      "There’s more than one right way, so put them wherever you like."
    ], draw: function () {
      function net(spots, strings, crossed) {
        return strings.map(function (s) { return line("M" + spots[s[0]].join(" ") + "L" + spots[s[1]].join(" "), crossed ? "var(--terracotta)" : "var(--sage)", 3, crossed ? ' stroke-dasharray="3 6"' : ""); }).join("") + spots.map(function (p) { return bloom(p[0] - 11, p[1] - 11, 22); }).join("");
      }
      return net([[30, 18], [86, 18], [30, 70], [86, 70]], [[0, 3], [1, 2]], true) + arrow(106, 44, 134) + net([[154, 18], [210, 18], [210, 70], [154, 70]], [[0, 3], [1, 2]]);
    } },
    "seek": { steps: [
      "Look for each thing on the list in the picture. When you spot one, tap it.",
      "They can be tilted, and tucked in among other things, so take your time.",
      "<b>Hint</b> draws a circle around where to look. Tap it again for a smaller circle."
    ], draw: function () {
      return '<rect x="20" y="8" width="136" height="72" rx="8" fill="#C3D6DE"/><path d="M20 58q34-26 70-8t66-10v32a8 8 0 0 1-8 8H28a8 8 0 0 1-8-8z" fill="#8FA078"/><path d="M52 62V44M52 46l-13 10h26zM52 34l-11 13h22z" fill="#55643F" stroke="#55643F" stroke-width="3" stroke-linejoin="round"/>' +
        '<g transform="rotate(20 116 54)">' + at(106, 44, 20, STAR) + "</g>" + ring(116, 54, 18) + box(176, 23, 42, "", PAPER) + at(182, 29, 30, STAR);
    } },
    "decorate": { steps: [
      "Tap something in the tray to put it on, or slide it to where you want it.",
      "Tap one that’s on to make it bigger or smaller, turn it or take it off. You can slide it somewhere else too.",
      "The colored circles change the color.",
      "When you like it, tap <b>All done</b>. Then you can send the picture to someone."
    ], draw: function () { return box(34, 23, 42, "", PAPER) + at(40, 29, 30, STAR) + arrow(90, 44, 118) + '<path d="M176 14l-16 22h8l-18 22h52l-18-22h8zM170 60h12v16h-12z" fill="#55643F" stroke="#55643F" stroke-width="3" stroke-linejoin="round"/>' + at(164, 0, 24, STAR) + dot(168, 44, 5, "#C65A4A") + dot(184, 50, 5, GOLD); } }
  };
  start();
})();
