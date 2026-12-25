// Word Quilt: a 5 by 5 quilt with three words across and three down, its letters mixed up. Swap two at a time to put it right.
(function () {
  "use strict";
  // Five letters each. The five-letter words from the crossword are used as well.
  var WORDS = "ABOUT ADAPT ADMIT ADULT AFTER AGAIN AGENT ALBUM ALERT ALIKE ALIVE ALLOW ALONG AMONG AMUSE ANGLE ANKLE APART APPLY " +
    "ARGUE ASIDE AUDIO AVOID AWARD AWARE BADLY BASIC BASIN BEARD BEING BELOW BENCH BLACK BLANK BLEND BLINK BLOCK BLUSH " +
    "BOARD BOAST BOOTH BRAIN BRASS BREAK BRIEF BRING BROAD BROOK BROWN BUILD BUNCH CABLE CARGO CARRY CATCH CAUSE CHAIN " +
    "CHARM CHART CHASE CHEAP CHECK CHEST CHIEF CHILL CHIME CHORE CIVIC CLASS CLEAR CLERK CLIFF CLOSE CLOTH COLOR COMIC " +
    "COUCH COUNT COURT COVER CRAFT CRATE CRAWL CROSS CROWD CRUMB CURVE CYCLE DELAY DEPTH DINER DOUBT DOZEN DRAFT DRAIN " +
    "DRAMA DRAWN DRIFT DRINK DUSTY EAGER EARLY EIGHT ELITE ENJOY ENTRY EQUAL EVERY EXACT EXTRA FAITH FANCY FAVOR FIELD " +
    "FIFTY FINAL FIRST FLAIR FLASH FLEET FLOCK FLOOR FLUFF FOCUS FORTY FOUND FRONT FROWN FUDGE FUNNY GLEAM GLIDE GLORY " +
    "GRACE GRADE GRAIN GRAND GRANT GREAT GREET GRILL GROUP GROVE GUARD GUESS GUIDE HABIT HANDY HATCH HOIST HUMOR HURRY " +
    "IDEAL IMAGE INNER INPUT ISSUE JOINT JUDGE KNEEL KNIFE KNOWN LABEL LAPEL LATER LAYER LEAFY LEVEL LINER LIVER LOCAL " +
    "LOYAL LUCKY LYRIC MAJOR MANOR MATCH MAYBE MAYOR MERGE MINOR MINTY MIXER MONEY MONTH MOTOR MOTTO MOUND MOUTH NEVER " +
    "NIFTY NINTH NOBLE OFFER OFTEN ORBIT ORDER OTHER OUTER OWNER PANEL PASTA PASTE PATCH PAUSE PERCH PINCH PITCH PLACE " +
    "PLAIN PLAZA PLUMP POINT POLKA PRESS PRICE PRIDE PRINT PROUD PROVE PULSE QUICK QUIRK QUITE QUOTE RADAR RAINY RAPID " +
    "REACH REACT READY RELAX REPLY RIDER RIGHT RISKY ROOMY ROYAL RURAL RUSTY SALTY SAUNA SCALE SCENE SCOOP SCORE SCOUT " +
    "SENSE SERVE SHAPE SHARK SHARP SHELF SHIFT SHINY SHORT SHOWN SIGHT SILKY SILLY SINCE SIXTH SIXTY SKIRT SLEEK SLIDE " +
    "SMALL SMART SMOKE SOLID SOLVE SOUND SPACE SPARE SPARK SPEAK SPELL SPEND SPLIT SPORT SPRAY SQUAD STACK STAFF START " +
    "STATE STEAM STEEL STEEP STILL STOCK STOOL STRAP STRAW STRIP STUDY STYLE SUITE SUPER SWEEP SWIFT SWIRL TEASE TEMPO " +
    "THEIR THEME THERE THICK THING THINK THROW TIDAL TIGHT TITLE TODAY TOKEN TOPIC TOTAL TOUCH TOUGH TOWER TRACE TRACK " +
    "TRADE TRAIT TREND TRICK TRULY TRUST TRUTH TUTOR ULTRA UNITE UNITY UNTIL UPPER USUAL VISTA VITAL VIVID WALTZ WEAVE " +
    "WHERE WHILE WHIRL WHOLE WIDEN WITTY WOMAN WORTH WRIST WRITE YIELD";
  var LINES = [0, 1, 2].map(function (n) { return [0, 1, 2, 3, 4].map(function (i) { return n * 10 + i; }); })
    .concat([0, 1, 2].map(function (n) { return [0, 1, 2, 3, 4].map(function (i) { return n * 2 + i * 5; }); }));
  var PATCHES = [];
  for (var p = 0; p < 25; p++) if (Math.floor(p / 5) % 2 === 0 || p % 5 % 2 === 0) PATCHES.push(p);
  var KEPT = 5; // letters already in place at the start

  var $ = function (id) { return document.getElementById(id); };
  // tiles: the letter on each patch, or nothing until it's been mixed.
  var game = window.play({ key: "quilt", url: "quilt.html", game: "Word Quilt", thing: "quilt",
    fresh: function () { return { tiles: [], swaps: 0, hints: 0 }; }, draw: draw });
  var board = $("board"), answer, boxes = {}, held = null;

  function five(text) {
    return (text || "").trim().split("\n").map(function (line) { return line.split("|")[0].trim(); }).filter(function (w) { return w.length === 5; });
  }
  var OWN = window.holiday && five((window.CROSSWORD_HOLIDAYS || {})[window.holiday.name]);
  var FESTIVE = OWN && OWN.length ? OWN : game.christmas ? five(window.CROSSWORD_CHRISTMAS) : [];
  var ALL = WORDS.split(" ").concat(five(window.CROSSWORD), FESTIVE).filter(function (w, i, all) { return all.indexOf(w) === i; });
  var CROSSES = {}; // the words that go down through three given letters
  ALL.forEach(function (w) {
    var key = w[0] + w[2] + w[4];
    (CROSSES[key] = CROSSES[key] || []).push(w);
  });

  function shuffle(list, random) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(random() * (i + 1)), swap = list[i];
      list[i] = list[j];
      list[j] = swap;
    }
    return list;
  }

  // Six words that cross each other, as 25 letters with four gaps. At Christmas and on holidays the first is a festive one.
  function sew(random) {
    var start = shuffle((FESTIVE.length ? FESTIVE : ALL).slice(), random), others = shuffle(ALL.slice(), random);
    for (var s = 0; s < start.length; s++) {
      var row = Math.floor(random() * 3), turned = random() < .5;
      for (var a = 0; a < others.length; a++) for (var b = 0; b < others.length; b++) {
        var across = [others[a], others[b]];
        across.splice(row, 0, start[s]);
        var down = [0, 2, 4].map(function (i) { return CROSSES[across[0][i] + across[1][i] + across[2][i]]; });
        if (!down[0] || !down[1] || !down[2]) continue;
        down = down.map(function (list) { return list[Math.floor(random() * list.length)]; });
        var six = across.concat(down);
        if (six.some(function (w, i) { return six.indexOf(w) !== i; })) continue;
        if (turned) six = down.concat(across);
        var letters = [];
        LINES.forEach(function (line, n) { line.forEach(function (at, i) { letters[at] = six[n][i]; }); });
        return letters;
      }
    }
  }
  function mix(random) {
    var tiles = answer.slice(), loose = shuffle(PATCHES.slice(), random).slice(KEPT);
    do {
      var letters = shuffle(loose.map(function (i) { return answer[i]; }), random);
      loose.forEach(function (at, i) { tiles[at] = letters[i]; });
      var home = loose.filter(function (at) { return tiles[at] === answer[at]; }).length;
    } while (home > 1);
    return tiles;
  }

  function isSet(i) { return game.state.tiles[i] === answer[i]; }
  function finished() { return PATCHES.every(isSet); }
  // Is the letter on this patch wanted somewhere else in one of its words? Two of a letter only count if two are wanted.
  function isNear(i) {
    return LINES.some(function (line) {
      if (line.indexOf(i) < 0) return false;
      var loose = line.filter(function (at) { return !isSet(at); }), letter = game.state.tiles[i];
      var wanted = loose.filter(function (at) { return answer[at] === letter; }).length;
      return loose.filter(function (at) { return at < i && game.state.tiles[at] === letter; }).length < wanted;
    });
  }

  function draw() {
    var random = game.random(1100);
    answer = sew(random);
    var mixed = mix(random), tiles = game.state.tiles;
    if (PATCHES.some(function (i) { return !tiles[i]; }) || tiles.slice().sort().join() !== answer.slice().sort().join()) game.state.tiles = mixed;
    held = null;
    board.textContent = "";
    for (var i = 0; i < 25; i++) {
      var open = PATCHES.indexOf(i) >= 0, box = document.createElement(open ? "button" : "i");
      if (open) {
        box.type = "button";
        box.setAttribute("data-cell", i);
        boxes[i] = box;
      }
      board.appendChild(box);
    }
    show();
    game.moveAll(board.querySelectorAll("button"), "drop", 14);
  }

  function show(now) {
    var won = finished();
    PATCHES.forEach(function (i) {
      var how = isSet(i) ? "set" : isNear(i) ? "near" : "";
      boxes[i].textContent = game.state.tiles[i];
      boxes[i].className = how + (i === held ? " held" : "");
      boxes[i].setAttribute("aria-pressed", String(i === held));
      boxes[i].setAttribute("aria-label", game.state.tiles[i] + ", row " + (Math.floor(i / 5) + 1) + ", column " + (i % 5 + 1) +
        (how === "set" ? ", in its place" : how === "near" ? ", belongs in this row or column" : ""));
    });
    var swaps = game.state.swaps === 1 ? "1 swap" : game.state.swaps + " swaps";
    $("count").textContent = game.state.swaps && !won ? swaps + " so far" : "";
    $("hint").hidden = won;
    board.classList.toggle("sewn", won);
    if (won && !now) hem();
    if (won) game.finish("It all fits!", ["🧵 Six words in " + swaps, game.state.hints ? game.state.hints + (game.state.hints === 1 ? " hint" : " hints") : "No hints"], now);
  }

  function swap(a, b) {
    var tiles = game.state.tiles, before = PATCHES.filter(isSet), letter = tiles[a];
    held = null;
    if (a === b || tiles[a] === tiles[b]) return show();
    tiles[a] = tiles[b];
    tiles[b] = letter;
    game.state.swaps++;
    game.save();
    game.say("");
    show(true);
    slide(a, b);
    slide(b, a);
    PATCHES.forEach(function (i) {
      if (!isSet(i) || before.indexOf(i) >= 0) return;
      boxes[i].classList.add("sewing"); // the stitches go in round it
      if (!finished()) game.move(boxes[i], "pop", 200);
    });
    if (!finished()) return;
    game.ripple(board.querySelectorAll("button"), boxes[b]);
    if (!still()) hem(true);
  }
  function still() { return !board.animate || document.documentElement.classList.contains("still"); }
  // Stitches round the edge of a finished quilt. now: a needle sews them in.
  function hem(now) {
    var old = board.querySelector(".hem");
    if (old) old.remove();
    var art = document.createElement("div"), side = board.clientWidth, edge = Math.max(2, parseFloat(getComputedStyle(board).paddingLeft) / 2 || 4), long = side - edge * 2;
    art.className = "hem";
    art.setAttribute("aria-hidden", "true");
    art.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:4";
    var line = '<rect x="' + edge + '" y="' + edge + '" width="' + long + '" height="' + long + '" rx="14" fill="none" pathLength="100"';
    art.innerHTML = '<svg viewBox="0 0 ' + side + " " + side + '" width="100%" height="100%"><defs><mask id="sewn"><g class="thread">' + line + ' stroke="#fff" stroke-width="8" stroke-dasharray="100"/></g></mask></defs>' +
      '<g mask="url(#sewn)">' + line + ' stroke="#F6DD9C" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 .8"/></g></svg>';
    board.style.position = "relative";
    board.appendChild(art);
    if (!now) return;
    var needle = document.createElement("div"), corners = [[edge, edge, 0], [side - edge, edge, 0], [side - edge, edge, 90], [side - edge, side - edge, 90], [side - edge, side - edge, 180], [edge, side - edge, 180], [edge, side - edge, 270], [edge, edge, 270]];
    needle.style.cssText = "position:absolute;left:0;top:-5px;width:44px;height:10px;transform-origin:0 5px";
    needle.innerHTML = '<svg viewBox="0 0 44 10" width="44" height="10"><path d="M1 5C1 2 5 1.5 9 2.5L43 5 9 7.5C5 8.5 1 8 1 5z" fill="#E9E4DA" stroke="#43291D" stroke-width="1"/><path d="M5 5h6" stroke="#43291D" stroke-width="1.5" stroke-linecap="round"/></svg>';
    art.appendChild(needle);
    var how = { duration: 2600, delay: 350, fill: "both" };
    art.querySelector("mask rect").animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], how);
    needle.animate(corners.map(function (c, n) {
      return { transform: "translate(" + c[0] + "px," + c[1] + "px) rotate(" + c[2] + "deg)", offset: Math.min(1, Math.max(0, Math.ceil(n / 2) / 4 + (n % 2 || !n ? 0 : .012))) };
    }), how).onfinish = function () { needle.remove(); };
  }
  // The letter now on "to" glides over from where it was.
  function slide(to, from) {
    if (!boxes[to].animate || document.documentElement.classList.contains("still")) return;
    var a = boxes[from].getBoundingClientRect(), b = boxes[to].getBoundingClientRect();
    boxes[to].style.zIndex = 2;
    boxes[to].animate([{ transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px)" }, { transform: "none" }],
      { duration: 200, easing: "ease-out" }).onfinish = function () { boxes[to].style.zIndex = ""; };
  }

  function tap(i) {
    if (finished()) return;
    if (isSet(i)) { game.move(boxes[i], "shake"); return game.say("That one is already in its place."); }
    game.say("");
    if (held === null) { held = i; return show(); }
    swap(held, i);
  }

  // Tap two letters, or drag one onto another.
  var drag = null;
  function patchAt(x, y) {
    return PATCHES.filter(function (i) {
      var r = board.children[i].getBoundingClientRect();
      if (drag && i === drag.from) return false;
      return x >= r.left && x < r.right && y >= r.top && y < r.bottom;
    })[0];
  }
  board.addEventListener("pointerdown", function (e) {
    var box = e.target.closest("[data-cell]"), i = box && Number(box.getAttribute("data-cell"));
    if (!box || drag || e.button || finished() || isSet(i)) return;
    drag = { id: e.pointerId, from: i, x: e.clientX, y: e.clientY, moved: false };
    board.setPointerCapture(e.pointerId);
  });
  board.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var x = e.clientX - drag.x, y = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(x, y) < 9) return;
    drag.moved = true;
    boxes[drag.from].style.cssText = "z-index:3;transform:translate(" + x + "px," + y + "px) scale(1.08)";
    var over = patchAt(e.clientX, e.clientY);
    PATCHES.forEach(function (i) { boxes[i].classList.toggle("over", i === over && !isSet(i)); });
  });
  function drop(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var was = drag, over = patchAt(e.clientX, e.clientY);
    drag = null;
    boxes[was.from].style.cssText = "";
    if (!was.moved) return; // a tap, which arrives as a click
    skip = e.timeStamp;
    if (e.type === "pointerup" && over !== undefined && !isSet(over)) return swap(was.from, over);
    held = null;
    show();
  }
  board.addEventListener("pointerup", drop);
  board.addEventListener("pointercancel", drop);
  var skip = -100;
  board.addEventListener("click", function (e) {
    if (e.timeStamp - skip < 80) return; // the end of a drag
    // While a finger is held to the board, the click goes to the board itself.
    var i = e.detail ? patchAt(e.clientX, e.clientY) : Number((e.target.closest("[data-cell]") || board).getAttribute("data-cell"));
    if (i !== undefined && boxes[i]) tap(i);
  });

  $("hint").addEventListener("click", function () {
    var loose = PATCHES.filter(function (i) { return !isSet(i); }), to = loose[0];
    var from = loose.filter(function (i) { return i !== to && game.state.tiles[i] === answer[to]; })[0];
    game.state.hints++;
    swap(from, to);
  });

  game.start();
})();
