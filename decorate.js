// Decorating: a tree to trim at Christmas, a snowman in January, an egg for Easter, a pumpkin for Halloween, and a cake the rest of the year.
// There's no wrong way to do it. It stays up until she starts again, and can be sent as a picture.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); }, board = $("board"), daily = window.daily, KEY = "decorate", MOST = 60, address = "decorate.html";
  window.dressPage(); // from look.js
  // An older copy of holidays.js, saved before an update, doesn't say what the day brings yet.
  var craft = window.craftOn ? window.craftOn(new Date()) : window.isChristmasSeason(new Date()) ? { scene: "tree", name: "Trim the Tree" } : { scene: "cake", name: "Decorate a Cake" };
  if (!window.DECORATE[craft.scene]) craft = { scene: "cake", name: "Decorate a Cake" }; // an older copy of the scenes
  // The gingerbread house has its own address, and is kept apart from the rest.
  if (/[?&]scene=house\b/.test(location.search) && window.DECORATE.house) {
    craft = { scene: "house", name: "Gingerbread House" };
    KEY = "decorate-house";
    address = "decorate.html?scene=house";
  }
  var scene = window.DECORATE[craft.scene]; // from holidays.js and decorate-scenes.js
  var things = scene.things(window.holidayOn(new Date()));
  document.title = $("title").textContent = craft.name;

  // on: each thing as [name, across, down, size, turn], in the picture's own 600 by 600.
  function fresh() { return { scene: craft.scene, color: 0, on: [], done: false }; }
  function number(n) { return typeof n === "number" && isFinite(n); }
  var state = null, before = null, chosen = -1, buttons = [];
  try { state = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!state || state.scene !== craft.scene || !Array.isArray(state.on) || !scene.colors[state.color]) state = fresh();
  state.on = state.on.filter(function (t) { return Array.isArray(t) && art(t[0]) && t.slice(1, 5).length === 4 && t.slice(1, 5).every(number); }).slice(0, MOST);
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  function say(words) { $("say").textContent = words; }
  function still() { return document.documentElement.classList.contains("still"); }
  // Something put on during a holiday stays on after it, so every drawing of the scene can be found by name.
  function art(name) {
    for (var i = 0; i < things.length; i++) if (things[i].name === name) return things[i].art;
    return typeof name === "string" && window.DECORATE.art(name) || "";
  }
  function svg(name) { return '<svg viewBox="0 0 48 48" aria-hidden="true"><g>' + art(name) + "</g></svg>"; } // in one group, so all of it moves together

  function place(i) {
    var t = state.on[i], b = buttons[i];
    b.style.left = t[1] / 6 + "%";
    b.style.top = t[2] / 6 + "%";
    b.style.width = b.style.height = t[3] / 6 + "%";
    b.firstChild.style.transform = "rotate(" + t[4] + "deg)";
  }
  function choose(i) {
    chosen = i;
    buttons.forEach(function (b, n) { b.classList.toggle("chosen", n === i); });
    $("tools").hidden = i < 0 || state.done;
    if (!state.done) say(i >= 0 ? "" : state.on.length ? "Tap one to change it, or slide it." : scene.how);
  }
  function draw() {
    $("picture").innerHTML = '<svg viewBox="0 0 600 600" aria-hidden="true">' + scene.draw(state.color, state.done) + "</svg>";
    board.classList.toggle("lit", state.done);
    buttons.forEach(function (b) { b.remove(); });
    buttons = state.on.map(function (t) {
      var b = board.appendChild(document.createElement("button"));
      b.type = "button";
      b.innerHTML = svg(t[0]);
      b.setAttribute("aria-label", t[0]);
      b.disabled = state.done;
      return b;
    });
    state.on.forEach(function (t, i) { place(i); });
    [].forEach.call($("colors").children, function (b, i) { b.setAttribute("aria-pressed", String(i === state.color)); });
    $("tray").hidden = $("colors").hidden = $("finish").hidden = state.done;
    $("change").hidden = !state.done;
    $("again").hidden = !state.on.length && !before;
    $("again").textContent = state.on.length || !before ? "Start again" : "Put it all back";
    choose(-1);
  }
  function changed() { before = null; save(); }

  // Something put on the tree swings to a stop, as if it hung from its top. Anywhere else, it lands with a small bounce.
  function settle(i) {
    var thing = buttons[i].firstChild.firstChild;
    if (still() || !thing.animate || !scene.hangs) return daily.move(thing, "pop");
    thing.animate([14, -10, 6, -3, 0].map(function (turn) { return { transform: "rotate(" + turn + "deg)", transformOrigin: "24px 2px", easing: "ease-in-out" }; }), { duration: 900 });
  }

  // From the tray, a tap puts one on, and sliding carries it to where it goes.
  function add(name, x, y) {
    if (state.on.length >= MOST) { say("That’s as many as it can hold!"); return -1; }
    var size = scene.size[name] || 82, spot = x === undefined ? home(name) || free() : [x, y];
    state.on.push([name, spot[0], spot[1], size, 0]);
    changed();
    draw();
    choose(state.on.length - 1);
    return state.on.length - 1;
  }
  function home(name) { // a hat goes on the head, unless it has one
    var spot = scene.home && scene.home[name];
    return spot && state.on.every(function (t) { return Math.abs(t[1] - spot[0]) + Math.abs(t[2] - spot[1]) > 15; }) ? spot : null;
  }
  function free() { // the first of the scene's good places with nothing on it yet
    var open = scene.spots.filter(function (s) { return state.on.every(function (t) { return Math.abs(t[1] - s[0]) + Math.abs(t[2] - s[1]) > 50; }); });
    return open[0] || [220 + Math.random() * 160, 240 + Math.random() * 160];
  }
  things.forEach(function (thing) {
    var b = $("tray").appendChild(document.createElement("button"));
    b.type = "button";
    b.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true">' + thing.art + "</svg>";
    b.setAttribute("aria-label", "Add: " + thing.name);
    b.setAttribute("data-name", thing.name);
  });
  $("tray").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b || slid) return;
    var i = add(b.getAttribute("data-name"));
    if (i < 0) return;
    settle(i);
  });
  scene.colors.forEach(function (c, i) {
    var b = $("colors").appendChild(document.createElement("button"));
    b.type = "button";
    b.style.background = c.show;
    b.setAttribute("aria-label", c.name);
    b.addEventListener("click", function () {
      state.color = i;
      changed();
      draw();
      daily.move(b, "pop");
    });
  });

  // ---- Sliding ----
  var drag = null, slid = false;
  function spotAt(e) {
    var box = board.getBoundingClientRect();
    return [(e.clientX - box.left) / box.width * 600, (e.clientY - box.top) / box.height * 600];
  }
  function off(t) { return t[1] < -10 || t[1] > 610 || t[2] < -10 || t[2] > 610; }
  function down(e) {
    slid = false;
    if (state.done || drag || e.button) return;
    var b = e.target.closest("button");
    if (!b) return choose(-1);
    var i = buttons.indexOf(b), at = spotAt(e);
    drag = { id: e.pointerId, i: i, name: b.getAttribute("data-name"), x: e.clientX, y: e.clientY, by: i < 0 ? [0, 0] : [state.on[i][1] - at[0], state.on[i][2] - at[1]] };
  }
  board.addEventListener("pointerdown", down);
  $("tray").addEventListener("pointerdown", down);
  addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!slid && Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 8) return;
    var at = spotAt(e);
    if (!slid) {
      slid = true;
      if (drag.i < 0) drag.i = add(drag.name, at[0], at[1]);
      if (drag.i < 0) { drag = null; return; }
      choose(drag.i);
      buttons[drag.i].classList.add("held");
    }
    var t = state.on[drag.i];
    t[1] = Math.round(at[0] + drag.by[0]);
    t[2] = Math.round(at[1] + drag.by[1]);
    place(drag.i);
    buttons[drag.i].classList.toggle("leaving", off(t));
  });
  function letGo(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var i = drag.i;
    drag = null;
    if (!slid) return;
    buttons[i].classList.remove("held");
    if (off(state.on[i])) return takeOff(i);
    changed();
    settle(i);
  }
  addEventListener("pointerup", letGo);
  addEventListener("pointercancel", letGo);
  board.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (b && !slid) choose(buttons.indexOf(b));
  });

  // ---- The one that's chosen ----
  function takeOff(i) {
    state.on.splice(i, 1);
    changed();
    draw();
  }
  function resize(by) {
    var t = state.on[chosen];
    t[3] = Math.max(40, Math.min(260, Math.round(t[3] * by)));
  }
  var TOOLS = {
    bigger: function () { resize(1.2); },
    smaller: function () { resize(1 / 1.2); },
    turn: function () { state.on[chosen][4] = (state.on[chosen][4] + 15) % 360; }
  };
  Object.keys(TOOLS).forEach(function (id) {
    $(id).addEventListener("click", function () {
      if (chosen < 0) return;
      TOOLS[id]();
      place(chosen);
      changed();
    });
  });
  $("off").addEventListener("click", function () { if (chosen >= 0) takeOff(chosen); });
  // With a keyboard, the arrows move the one that's chosen.
  board.addEventListener("keydown", function (e) {
    var i = buttons.indexOf(e.target), step = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
    if (i < 0) return;
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); return takeOff(i); }
    if (!step) return;
    e.preventDefault();
    var t = state.on[i];
    t[1] = Math.max(0, Math.min(600, t[1] + step[0]));
    t[2] = Math.max(0, Math.min(600, t[2] + step[1]));
    choose(i);
    place(i);
    changed();
  });

  // ---- Finished ----
  function picture() { // the whole thing as one drawing
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="1200" height="1200">' + scene.draw(state.color, true) + state.on.map(function (t) {
      return '<g transform="translate(' + t[1] + " " + t[2] + ") rotate(" + t[4] + ") scale(" + t[3] / 48 + ') translate(-24 -24)" color="' + scene.lit + '">' + art(t[0]) + "</g>";
    }).join("") + "</svg>";
  }
  function photo(then) {
    var image = new Image();
    image.onload = function () {
      var canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1200;
      canvas.getContext("2d").drawImage(image, 0, 0, 1200, 1200);
      canvas.toBlob(function (blob) { then(blob, canvas); }, "image/png");
    };
    image.src = "data:image/svg+xml," + encodeURIComponent(picture());
  }
  function end(now) {
    var name = craft.name.toLowerCase().replace(/ /g, "-") + ".png", link = new URL(address, location.href).href;
    daily.note($("say"), { game: craft.name, url: address, title: scene.praise, today: true, result: [], shareFirst: true });
    var note = document.querySelector(".note-done"), old = note.querySelector("button"), send = old.cloneNode(true);
    note.querySelector("span").textContent = "It stays just like this until you start again.";
    note.replaceChild(send, old);
    send.textContent = "Send the picture";
    // The picture is made ahead, because a phone only opens its share sheet straight after a tap.
    photo(function (blob, canvas) {
      var file = null;
      try { file = new File([blob], name, { type: "image/png" }); } catch (e) {}
      var can = file && navigator.canShare && navigator.canShare({ files: [file] });
      if (!can) send.textContent = "Save the picture";
      send.addEventListener("click", function () {
        if (can) return navigator.share({ files: [file], text: scene.sent + "\n" + link }).catch(function () {});
        var a = document.createElement("a");
        a.href = canvas.toDataURL("image/png");
        a.download = name;
        a.click();
      });
    });
    if (!now) return;
    daily.celebrate();
    daily.moveAll(buttons.map(function (b) { return b.firstChild.firstChild; }), "pop", 60);
    note.scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" });
  }
  $("finish").addEventListener("click", function () {
    if (!state.on.length) return say(scene.nudge);
    state.done = true;
    changed();
    draw();
    daily.finish(address);
    end(true);
  });
  $("change").addEventListener("click", function () {
    state.done = false;
    changed();
    draw();
  });
  $("again").addEventListener("click", function () {
    var last = before;
    before = state.on.length || !last ? state : null;
    state = before ? fresh() : last;
    save();
    draw();
    if (state.done) end(false);
    scrollTo(0, 0);
  });

  draw();
  if (state.done) end(false);
  document.documentElement.classList.remove("waiting");
})();
