// Hidden Pictures: the numbers say how many squares to fill, and a small picture comes out.
(function () {
  "use strict";
  var SIZE = 9, ALL = SIZE * SIZE, URL_HERE = "hidden-pictures.html";
  var daily = window.daily, christmas = window.dressPage(); // from look.js
  var $ = function (id) { return document.getElementById(id); };
  var board = $("board");

  // Nine rows of nine squares each. A dot stays empty, and a letter is the color a square turns at the end:
  // r red, o orange, y yellow, g green, s light green, l blue, p pink, b brown, c cream.
  // A test checks that each one can be worked out from its numbers without guessing.
  var CHRISTMAS = [
    ["A present", "..rr.rr.. ..r.r.r.. ...rrr... gggyyyggg gggyyyggg .ggyyygg. .ggyyygg. .ggyyygg. .ggyyygg."],
    ["A gingerbread house", "....c.... ...coc... ..coooc.. .coorooc. rcrcrcrcr .ooooooo. .oyoboyo. .ooobooo. .ooobooo."],
    ["A wreath", "..ggggg.. .ggrgggg. ggg...grg gg.....gg gr.....gg ggg...ggg .ggrrrgg. ..rrrrr.. ..rr.rr.."],
    ["A candy cane", "..crrcc.. .ccrrccr. .cc...rr. .rr...cc. ......cc. ......rr. ......rr. ......cc. ......cc."],
    ["An angel", "...yyy... ...ccc... cc.ccc.cc ccclllccc .cclllcc. ...lll... ..lllll.. ..lllll.. .lllllll."],
    ["A mitten", "...rrr... ..rrrrr.. ..rrrrr.. r.rcrcr.. rrrrcrr.. .rrcrcr.. ..rrrrr.. ..ccccc.. ..ccccc.."],
    ["A reindeer", "bb.b.b.bb .bbb.bbb. ..bb.bb.. .ooooooo. o.obobo.o ..ooooo.. ..ooooo.. ...rrr... ...rrr..."],
    ["A Christmas stocking", ".ccccc... .ccccc... ..rrr.... ..rrr.... ..rrr.... ..rrrr... ..rrrrrr. ..rrrrryy ...rrrryy"],
    ["A candle", "....y.... ...yoy... ...yoy... ....b.... ...ccc... ...ccc... ...ccc... .g.ccc.g. ggrrrrrgg"],
    ["A holly sprig", ".gg...gg. gggg.gggg gsgg.ggsg ggsgggsgg .gggrggg. ..grrrg.. ..rrrrr.. ..rrrrr.. ..rr.rr.."],
    ["A gingerbread man", "...ooo... ..obobo.. ..ooroo.. ...ooo... coooroooc .ooooooo. ...oro... ..ooooo.. .coo.ooc."],
    ["A star", "....y.... ....y.... ...yyy... yyyyyyyyy .yyyyyyy. ..yyyyy.. ..yyyyy.. .yyy.yyy. .y.....y."],
    ["A Christmas tree", "....y.... ....g.... ...ggg... ..grggg.. ...ggg... ..ggggy.. .grggggg. ggggyggrg ....b...."],
    ["A snowman", "...bbb... ..bbbbb.. ...lll... ...lol... ...rrrr.. ..lllllr. .lllblll. .lllllll. ..lllll.."],
    ["A mug of cocoa", "..c.c.c.. .ccccc... .bbbbb... .rrrrrrr. .rrrrr.r. .rcrcr.r. .rrrrrrr. .rrrrr... .ooooooo."],
    ["A bell", "....r.... ...yyy... ..yyyyy.. ..yyyyy.. ..yyyyy.. ..yyyyy.. .yyyyyyy. ooooooooo ....o...."]
  ];
  var PICTURES = [
    ["A teapot", "....o.... ...ooo... .oooooo.. o.ooooooo ooooyoo.o .ooyyyo.o .oooyoooo ..ooooo.. ..bbbbb.."],
    ["A butterfly", "oo..b..oo ooo.b.ooo oyoobooyo ooooboooo .ooobooo. ..ppbpp.. .pppbppp. .pyp.pyp. .pp...pp."],
    ["A sailboat", "....b.... ...cb.... ..ccbr... .cccbrr.. ccccbrrr. ....b.... ooooooooo .ooooooo. lllllllll"],
    ["A mushroom", "...rrr... .rrcrrrr. rrrrrrcrr rcrrrrrrr rrrrcrrcr ...ccc... ...ccc... ...ccc... .ggcccgg."],
    ["A cat", "b.b...... bbb.....b bbb.....b yby....b. bbbbbbbb. ..bbbbbb. ..bbbbbb. ..b.b.bb. ..b.b.b.b"],
    ["An umbrella", "....b.... ..rrorr.. .rrooorr. rrrooorrr rrrooorrr ....b.... ....b.... ..b.b.... ..bbb...."],
    ["A pear", "....bgg.. ....bg... ...sss... ...sss... ..sssss.. .sssssss. .scsssss. .sssssss. ..sssss.."],
    ["A sunflower", "..yyyyy.. .yybbbyy. .ybbbbby. .ybbbbby. .yybbbyy. ..yyyyy.. .gg.g.... ..ggg.gg. ....ggg.."],
    ["A key", "..yyy.... .yy.yy... .y...y... .yy.yy... ..yyy.... ...y..... ...yyy... ...y..... ...yyy..."],
    ["A whale", ".l.l..... ..l...... ..l....ll .lll...ll llllll.l. lbllllll. lllllll.. cccccl... .ccc....."],
    ["A cupcake", "....r.... ...ppp... ..ppppp.. .pppyppp. ppyppppyp .ooooooo. .obobobo. ..bobob.. ..ooooo.."],
    ["A house", "....r.b.. ...rrrb.. ..rrrrr.. .rrrrrrr. rrrrrrrrr .ccccccc. .clcbclc. .cccbccc. .cccbccc."],
    ["A fish", "...oo...o ..oooo.oo .obooyooo ooooyyoo. .oooyyooo ..oooo.oo ...oo...o ......... l..l..l.."],
    ["A hot air balloon", "...rrr... .ryrrryr. ryyrrryyr ryyrrryyr .ryrrryr. ..ryryr.. ...b.b... ...bbb... ...bbb..."],
    ["A leaf", "......sss ...sssgss ..ssssgs. .ssssgss. .sssgsss. .ssgssss. .sgssss.. .gsss.... bbb......"],
    ["A snail", "...ooo... ..obbbo.b .obooobob .oboboobb .obobbobb .ooboobcc ..ooooccc .ccccccc. ccccccc.."],
    ["A heart", ".rr...rr. rrrr.rrrr rcrrrrrrr rcrrrrrrr rrrrrrrrr .rrrrrrr. ..rrrrr.. ...rrr... ....r...."],
    ["A cactus", "....g.... ...ggg... g..ggg..g gg.ggg.gg .gggggg.. ...ggg... .ooooooo. ..ooooo.. ..ooooo.."],
    ["A bird", "...ll.... ..lbll... yyllll... ...llll.l ..loollll ..loolll. ...lll... ...b.b... ooooooooo"],
    ["A cup of tea", "..l..l... ...l..l.. ..l..l... ccccccccc .rrrrrr.r .rcrcrrrr .rrrrrr.. ..rrrr... ooooooooo"],
    ["A crescent moon", "...yyy... .yyyy.... yyyy...o. yyy...ooo yyy....o. yyyy..... yyyyy...y .yyyyyyyy ...yyyyy."],
    ["A tulip", "..r.r.r.. ..rrrrr.. ..rrrrr.. ...rrr... g...g...g gg..g..gg .gg.g.gg. ..ggggg.. ....g...."],
    ["A turtle", "......... ...ggg... ..gsgsg.. .ggsgsg.b .gsgsgsbb ggggggggb .bb...bb. .bb...bb. ........."],
    ["A guitar", ".......bb ......bbb .....bb.. .oo.bb... ooobbo... ooobooo.. .oboooo.. .oooooo.. ..oooo..."],
    ["An apple", ".....gg.. ....bg... .rrrbrrr. rrrrrrrrr rcrrrrrrr rcrrrrrrr rrrrrrrrr .rrrrrrr. ..rr.rr.."],
    ["A penguin", "...bbb... ..bbbbb.. ..bcbcb.. ..bcocb.. .bbcccbb. .bcccccb. .bcccccb. ..bcccb.. ..oo.oo.."],
    ["A rainbow", "..rrrrr.. .ryyyyyr. ryygggyyr rygg.ggyr ryg...gyr ryg...gyr ......... ll.....ll lll...lll"],
    ["An acorn", "....b.... ...bbb... .bbbbbbb. bbbbbbbbb .ooooooo. .oyooooo. ..ooooo.. ...ooo... ....o...."],
    ["A dog", "..ooooo.. .ooooooo. bobooobob bbooooobb bbocccobb bbccbccbb b.ccccc.b ..ccrcc.. ...crc..."],
    ["A daisy", "...ccc... .ccccccc. .ccyyycc. ccyyyyycc .ccyyycc. .ccccccc. ...cgc... .gg.g.gg. ..ggggg.."],
    ["A pumpkin", "....g.... ....gg... .ooogooo. oobooboob ooboooboo ooboooboo ooboooboo .obooobo. ..ooooo.."],
    ["A sun", "....y.... .yy.y.yy. .yyyyyyy. ..yoooy.. yyyoooyyy ..yoooy.. .yyyyyyy. .yy.y.yy. ....y...."],
    ["A vase of flowers", ".r..y..p. rrryyyppp .r..y..p. .g..g..g. ..g.g.g.. ...ggg... ..lllll.. ..lllll.. ...lll..."],
    ["A lighthouse", "...rrr... ...yyy... ..bbbbb.. ...ccc... ...rrr... ...ccc... ..rrrrr.. ..ccccc.. lllllllll"],
    ["A rubber duck", "...yyy... ..yybyy.. ooyyyyy.. ..yyyy... ...yyy..y .yyyyyyyy .yyyooyyy .yyyyyyy. lllllllll"],
    ["An owl", ".b.....b. .bbbbbbb. .bcbbbcb. .bbbobbb. .bbcccbb. bbbcccbbb .bbcccbb. ..bbbbb.. ..oo.oo.."],
    ["A rabbit", "..c...c.. ..c...c.. ..cc.cc.. ..ccccc.. .cbcccbc. .cccpccc. ..ccccc.. .ccccccc. .cc...cc."],
    ["A strawberry", "...g.g... ..ggggg.. .rrgggrr. rrrrgrrrr ryrrryrrr rrrryrrry .rryrrrr. ..rrryr.. ....r...."],
    ["A carrot", "......g.g ......ggg .....ogg. ...oooo.. ..ooooo.. .oooooo.. .oooo.... ooo...... oo......."],
    ["A pair of cherries", "....gggg. ....bgg.. ...bb.... ..b..b... .b....b.. rrr..rrr. rcrr.rcrr rrrr.rrrr .rr...rr."],
    ["An ice cream cone", "...ppp... ..pprpp.. .ppppppp. .ppppppp. .ooooooo. ..oyoyo.. ..yoyoy.. ...oyo... ....o...."],
    ["A slice of watermelon", "......... grrrrrrrg grrbrbrrg gsrrrrrsg .gsrbrsg. ..gsssg.. ...ggg... ......... ........."],
    ["A pineapple", "..g.g.g.. ...ggg... .ggggggg. ...ggg... ..yoyoy.. ..oyoyo.. ..yoyoy.. ..oyoyo.. ...yoy..."],
    ["A bee", "...ll.ll. ...llll.. ....ll... .yybyby.. ybybybybb yyybybyyb .yybyby.. ..b.b.b.. ........."],
    ["A ladybug", "..b...b.. ...bbb... ..bbbbb.. .rrrbrrr. rrbrbrbrr rrrrbrrrr rrbrbrbrr .rrrbrrr. ..rrbrr.."],
    ["A frog", ".gg...gg. gbg...gbg ggggggggg ggggggggg grrrrrrrg .ggggggg. ..sssss.. gg.sss.gg ggg...ggg"],
    ["A rocket", "....r.... ...rrr... ...ccc... ...clc... ...ccc... ..rcccr.. .rrcccrr. .r.ooo.r. ....y...."],
    ["A crown", "......... y...y...y y...y...y yy.yyy.yy yyyyyyyyy yryylyyry yyyyyyyyy ooooooooo ........."],
    ["A train", "bb....... bb..rrrrr .r..rlllr .r..rlllr rrrrrrrrr rrrrrrrrr ryrrrrrrr .bb...bb. .bb...bb."],
    ["A lamp", "...ooo... ..ooooo.. ..ooooo.. .ooooooo. ....b.... ....b.... ....b.... ...bbb... ..bbbbb.."],
    ["A clock", "..bbbbb.. .bcccccb. bcccrcccb bcccrcccb bcccrrrcb bcccccccb bcccccccb .bcccccb. ..bbbbb.."],
    ["A trophy", "yyyyyyyyy y.yyyyy.y y.yyyyy.y .yyyyyyy. ...yyy... ....y.... ....y.... ...yyy... ..bbbbb.."],
    ["An anchor", "...lll... ...l.l... ...lll... .lllllll. ....l.... ll..l..ll ll..l..ll .lllllll. ..lllll.."],
    ["A fox", "oo.....oo ooo...ooo ooooooooo ooooooooo obooooobo cccoooccc cccoooccc .ccccccc. ...cbc..."],
    ["A slice of pizza", "bbbbbbbbb ooooooooo .yyryyry. .yyyyyyy. ..yryyy.. ..yyyry.. ...yyy... ...yry... ....y...."],
    ["A music note", "...bbbbbb ...bbbbbb ...b....b ...b....b ...b....b ...b....b .bbb..bbb bbbb.bbbb .bb...bb."],
    ["A swan", ".ccc..... cbcc..... o..cc.... ...cc.... ..cc..... .ccc.cccc .cccccccc ..cccccc. lllllllll"],
    ["A car", "......... ..rrrrr.. .rllrllr. .rllrllr. rrrrrrrrr yrrrrrrrr rrrrrrrrr .bb...bb. .bb...bb."],
    ["An apple tree", "..ggggg.. .ggggggg. gggrggggg ggggggrgg grggggggg .gggrggg. ...bbb... ...bbb... ..bbbbb.."],
    ["A teddy bear", "oo.....oo ooooooooo .ooooooo. .obooobo. .oocccoo. .oocbcoo. ..ooooo.. .ooooooo. .ooooooo."],
    ["A kite", "....r.... ...ryy... ..rryyy.. .rrryyyy. ..yyyrr.. ...yyr... ....y.... ....b.... ...b....."],
    ["A crab", "rr.....rr r.r...r.r rr.....rr .r.b.b.r. .rrrrrrr. ..rrrrr.. rrrrrrrrr r.rrrrr.r ..r...r.."]
  ];

  function each(n) { var list = []; for (var i = 0; i < n; i++) list.push(i); return list; }
  // The nine rows and then the nine columns, as lists of squares.
  var LINES = each(SIZE).map(function (r) { return each(SIZE).map(function (n) { return r * SIZE + n; }); })
    .concat(each(SIZE).map(function (c) { return each(SIZE).map(function (n) { return n * SIZE + c; }); }));
  function nameOf(line) { return (line < SIZE ? "row " : "column ") + (line % SIZE + 1); }

  // How long each run of filled squares is, such as [3, 1].
  function runs(filled) {
    var list = [], run = 0;
    filled.concat(false).forEach(function (f) { if (f) run++; else if (run) { list.push(run); run = 0; } });
    return list;
  }
  // Every way to fill a line that fits its numbers and what is already known: true, false or undefined for each square.
  function ways(numbers, known) {
    var found = [];
    (function place(n, line) {
      if (n === numbers.length) {
        while (line.length < SIZE) line.push(false);
        if (line.every(function (f, i) { return known[i] === undefined || known[i] === f; })) found.push(line);
        return;
      }
      for (var gap = 0; line.length + gap + numbers[n] <= SIZE; gap++) {
        var next = line.concat(each(gap).map(function () { return false; }), each(numbers[n]).map(function () { return true; }));
        if (n < numbers.length - 1) next.push(false);
        place(n + 1, next);
      }
    })(0, []);
    return found.filter(function (line) { return line.length === SIZE; });
  }

  // ---- Playing ----
  // state.marks: "fill" or "dot" by square. Everyone gets the same picture each day, and round counts the extra ones.
  function fresh(round) { return { day: daily.today, round: round, marks: {}, hints: 0 }; }
  var state = null, picture, numbers, buttons = [], clues = [];
  try { state = JSON.parse(localStorage.getItem("pictures")); } catch (e) {}
  if (!state || state.day !== daily.today || !state.marks) state = fresh(daily.done(URL_HERE) ? 1 : 0);
  function save() { try { localStorage.setItem("pictures", JSON.stringify(state)); } catch (e) {} }
  // From an extra one, the button goes back to today's until that's finished. kept: today's, as it was left.
  function toTodays() { return state.round > 0 && !daily.done(URL_HERE); }
  function another() {
    var before = state;
    if (toTodays()) state = before.kept || fresh(0);
    else {
      state = fresh(Math.max(before.round, before.last || 0) + 1);
      if (!before.round) state.kept = before;
    }
    state.last = Math.max(before.round, state.round); // so an extra one doesn't come up again
  }

  function filled(i) { return state.marks[i] === "fill"; }
  function matches(line) { return runs(LINES[line].map(filled)).join() === numbers[line].join(); }
  function finished() { return LINES.every(function (squares, line) { return matches(line); }); }
  function say(words) { // a hint, or else how to play
    $("say").textContent = words || "Tap or slide to fill squares in. Tap a filled one for a dot, where nothing goes.";
    $("say").classList.toggle("hinting", !!words);
  }

  function draw() {
    settled = false;
    var list = christmas ? CHRISTMAS : PICTURES;
    // The extra ones start halfway round the list, so they don't give away the next few days.
    picture = list[(state.day + (state.round ? Math.floor(list.length / 2) + state.round : 0)) % list.length];
    var holiday = !state.round && !christmas && window.holiday; // on the day itself, a picture that suits it
    if (holiday && holiday.today && holiday.picture) picture = list.filter(function (p) { return p[0] === holiday.picture; })[0] || picture;
    picture = { name: picture[0], colors: picture[1].replace(/ /g, "").split("") };
    numbers = LINES.map(function (squares) { return runs(squares.map(function (i) { return picture.colors[i] !== "."; })); });
    $("day").textContent = state.round ? toTodays() ? "An extra one. Today’s is saved" : "An extra one" : "Today’s picture" + (document.documentElement.classList.contains("knows") ? "" : ", the same for everyone");
    board.textContent = "";
    clues = LINES.map(function (squares, line) {
      var clue = document.createElement("div"), about = document.createElement("span");
      clue.className = line < SIZE ? "clue across" : "clue down";
      about.className = "aside";
      about.textContent = nameOf(line) + ": ";
      clue.appendChild(about);
      (numbers[line].length ? numbers[line] : [0]).forEach(function (n) {
        var number = document.createElement("b");
        number.textContent = n;
        clue.appendChild(number);
        clue.appendChild(document.createTextNode(" "));
      });
      return clue;
    });
    board.appendChild(document.createElement("i")); // the empty corner
    clues.slice(SIZE).forEach(function (clue) { board.appendChild(clue); });
    buttons = each(ALL).map(function (i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("data-cell", i);
      if (i % SIZE === 0) board.appendChild(clues[i / SIZE]);
      board.appendChild(b);
      return b;
    });
    say("");
    show();
  }

  var settled = false; // true once the picture so far is up, so only new things move
  function show() {
    var won = finished(), done = LINES.map(function (squares, line) { return matches(line); });
    board.classList.toggle("won", won);
    clues.forEach(function (clue, line) {
      clue.classList.remove("look");
      if (settled && done[line] && !clue.classList.contains("got")) move(clue, "pop"); // its numbers are all there now
      clue.classList.toggle("got", done[line]);
    });
    settled = true;
    buttons.forEach(function (b, i) {
      var r = Math.floor(i / SIZE), c = i % SIZE;
      // The rest of a line whose numbers are all there gets faint dots.
      var mark = state.marks[i] || (done[r] || done[SIZE + c] ? "shade" : "");
      b.className = won ? (filled(i) ? "color-" + picture.colors[i] : "") : mark;
      b.disabled = won;
      b.setAttribute("aria-label", "Row " + (r + 1) + ", column " + (c + 1) + (filled(i) ? ", filled" : mark === "dot" ? ", dot" : mark ? ", empty" : ""));
    });
    $("hint").hidden = won;
    if (won && !state.round) daily.finish(URL_HERE);
    $("next").textContent = toTodays() ? "Today’s picture" : "New picture";
    if (!won) return;
    daily.note($("say"), { game: "Hidden Pictures", url: URL_HERE, title: "It’s " + picture.name.charAt(0).toLowerCase() + picture.name.slice(1) + "!", today: !state.round, result: [
      "🖼️ Found with " + (state.hints ? state.hints + (state.hints === 1 ? " hint" : " hints") : "no hints")] });
  }
  // Small movements. A daily.js saved before an update may not have them yet.
  var move = window.daily.move || function () {};
  function set(i, mark) {
    if (mark) state.marks[i] = mark; else delete state.marks[i];
  }

  // Tapping goes from filled, to a dot, to empty again. Sliding fills empty squares, or clears them when it starts on a mark.
  var slide = null;
  function cellAt(e) {
    var first = buttons[0].getBoundingClientRect(), last = buttons[ALL - 1].getBoundingClientRect();
    var c = Math.floor((e.clientX - first.left) / (last.right - first.left) * SIZE), r = Math.floor((e.clientY - first.top) / (last.bottom - first.top) * SIZE);
    return c < 0 || r < 0 || c >= SIZE || r >= SIZE ? null : r * SIZE + c;
  }
  function after(at) {
    save();
    say("");
    show();
    if (finished()) won(at);
  }
  function won(at) {
    // The colors come up from the last square outward.
    buttons.forEach(function (b, i) {
      var x = i % SIZE - at % SIZE, y = Math.floor(i / SIZE) - Math.floor(at / SIZE);
      b.style.transitionDelay = Math.round(Math.sqrt(x * x + y * y) * 70) + "ms";
    });
    board.classList.add("hung"); // in its frame, which swings a little as it's hung up
    if (daily.ripple) daily.ripple(buttons, buttons[at] || buttons[40]);
    daily.celebrate();
  }
  function tap(i) {
    if (finished()) return;
    var mark = state.marks[i];
    set(i, !mark ? "fill" : mark === "fill" ? "dot" : "");
    after(i);
  }
  function paint(i) {
    if (!slide.clearing) { if (!state.marks[i]) set(i, "fill"); }
    else if (state.marks[i] === slide.clearing) set(i, "");
  }
  board.addEventListener("pointerdown", function (e) {
    var i = cellAt(e);
    if (i === null || finished() || slide) return;
    board.setPointerCapture(e.pointerId);
    slide = { from: i, at: i, moved: false, clearing: state.marks[i] };
  });
  board.addEventListener("pointermove", function (e) {
    var i = slide && cellAt(e);
    if (!slide || i === null || i === slide.at) return;
    if (!slide.moved) paint(slide.from);
    slide.moved = true;
    // A quick slide only reports some of the squares, so fill in the ones on the way.
    var from = slide.at, down = Math.floor(i / SIZE) - Math.floor(from / SIZE), over = i % SIZE - from % SIZE, steps = Math.max(Math.abs(down), Math.abs(over));
    for (var n = 1; n <= steps; n++) paint((Math.floor(from / SIZE) + Math.round(down * n / steps)) * SIZE + from % SIZE + Math.round(over * n / steps));
    slide.at = i;
    save();
    say("");
    show();
    if (finished()) { slide = null; won(i); }
  });
  board.addEventListener("pointerup", function () {
    var s = slide;
    slide = null;
    if (s && !s.moved) tap(s.from);
  });
  board.addEventListener("pointercancel", function () { slide = null; });
  // Keyboards and VoiceOver click without a pointer.
  board.addEventListener("click", function (e) {
    var cell = e.target.closest("[data-cell]");
    if (e.detail === 0 && cell) tap(Number(cell.getAttribute("data-cell")));
  });

  // Marks some squares, and shows which line to look at.
  function point(squares, words, line) {
    show();
    if (line !== undefined) clues[line].classList.add("look");
    squares.forEach(function (i) { buttons[i].classList.add("nudge"); });
    say(words);
  }
  $("hint").addEventListener("click", function () {
    var goes = function (i) { return picture.colors[i] !== "."; }, all = each(ALL);
    state.hints++;
    save();
    var wrong = all.filter(function (i) { return filled(i) && !goes(i); });
    if (wrong.length) return point(wrong, wrong.length === 1 ? "This square stays empty. Tap it to change it." : "These squares stay empty. Tap them to change them.");
    var hidden = all.filter(function (i) { return state.marks[i] === "dot" && goes(i); });
    if (hidden.length) return point(hidden, hidden.length === 1 ? "This square gets filled in. Tap it to change it." : "These squares get filled in. Tap them to change them.");
    // Everything marked is right, so look for the line that says the most about its empty squares.
    var known = all.map(function (i) { return filled(i) ? true : state.marks[i] === "dot" ? false : undefined; });
    LINES.forEach(function (squares, line) { if (matches(line)) squares.forEach(function (i) { if (!filled(i)) known[i] = false; }); });
    var best = { squares: [] }, blanks = { squares: [] };
    LINES.forEach(function (squares, line) {
      var fits = ways(numbers[line], squares.map(function (i) { return known[i]; }));
      var sure = function (value) {
        return squares.filter(function (i, n) { return known[i] === undefined && fits.every(function (way) { return way[n] === value; }); });
      };
      if (sure(true).length > best.squares.length) best = { squares: sure(true), line: line };
      if (sure(false).length > blanks.squares.length) blanks = { squares: sure(false), line: line };
    });
    if (best.squares.length) return point(best.squares, "Look at " + nameOf(best.line) + ". However its numbers fit, " + (best.squares.length === 1 ? "this square is" : "these squares are") + " filled in.", best.line);
    blanks.squares.forEach(function (i) { set(i, "dot"); });
    save();
    point(blanks.squares, "Look at " + nameOf(blanks.line) + ". Nothing fits here, so " + (blanks.squares.length === 1 ? "this square has a dot" : "these squares have dots") + " now.", blanks.line);
  });
  $("next").addEventListener("click", function () {
    another();
    save();
    draw();
    move(board, "drop");
    scrollTo(0, 0);
  });

  draw();
  document.documentElement.classList.remove("waiting"); // drawn, so nothing will jump
})();
