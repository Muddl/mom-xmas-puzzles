// The garden: a flower for every day a puzzle was finished. daily.js plants them, app.js shows them on the home page.
(function () {
  "use strict";
  // Each month has a flower of its own. It grows from the foot of a 40 by 56 drawing, and opens around 20, 20.
  function around(n, petal, turn) {
    var all = "";
    for (var i = 0; i < n; i++) all += '<g transform="rotate(' + (i * 360 / n + (turn || 0)) + ' 20 20)">' + petal + "</g>";
    return all;
  }
  function path(d, fill, more) { return '<path d="' + d + '" fill="' + fill + '" ' + (more || "") + "/>"; }
  function dot(r, fill) { return '<circle cx="20" cy="20" r="' + r + '" fill="' + fill + '"/>'; }
  function oval(rx, ry, far, fill) { return '<ellipse cx="20" cy="' + (20 - far) + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"/>'; }
  var DROP = "M20 14c-8 5-9 13-6 18l6-6 6 6c3-5 2-13-6-18z";
  var FLOWERS = [
    ["snowdrops", ["#FFFFFF", "#F4F7EE", "#EEF3F7"], function (c) { return path(DROP, c, 'stroke="#8FA07C" stroke-width="1.6" stroke-linejoin="round"') + dot(3.4, "#7F9A5F").replace('cy="20"', 'cy="14"'); }],
    ["violets", ["#7E5AA6", "#6A4C93", "#9673B9"], function (c) { return around(5, oval(5.6, 7.4, 7, c), 36) + dot(3.6, "#F2C14E"); }],
    ["daffodils", ["#F4C93F", "#F7D662", "#EFBB2B"], function (c) { return around(6, path("M20 20c-8-5-5-13 0-17 5 4 8 12 0 17z", c)) + dot(6.4, "#E08A2B") + dot(3.4, "#B9631B"); }],
    ["tulips", ["#D9566B", "#E58A3C", "#C24B8A"], function (c) { return path("M8 9l7 5 5-8 5 8 7-5c2 13-2 22-12 22S6 22 8 9z", c) + path("M20 6l5 8c1 8-1 14-5 17-4-3-6-9-5-17z", "#FFFFFF", 'opacity=".22"'); }],
    ["poppies", ["#D8452F", "#E2603F", "#C73A2E"], function (c) { return around(4, oval(9, 8, 7.5, c), 45) + dot(4.8, "#43291D") + around(6, oval(1, 1, 6.6, "#43291D")); }],
    ["roses", ["#D8738A", "#C94F63", "#E8A0A0"], function (c) { return around(5, oval(7.4, 7, 7.4, c)) + dot(9, "#FFFFFF").replace("/>", ' opacity=".25"/>') + dot(6.4, c) + path("M16 20a4 4 0 1 1 4 4", "none", 'stroke="#FFF9EF" stroke-width="1.8" stroke-linecap="round"'); }],
    ["cornflowers", ["#4C7BC0", "#3E68AE", "#6A93D2"], function (c) { return around(8, path("M20 20l-5.4-12 3 1.6L20 5l2.4 4.6 3-1.6z", c)) + dot(4.2, "#2F3F7A"); }],
    ["sunflowers", ["#F0B62E", "#F4C445", "#E9A621"], function (c) { return around(12, path("M20 20c-4-6-3-12 0-17 3 5 4 11 0 17z", c)) + dot(7.4, "#6B4226") + dot(4, "#8A5A33"); }],
    ["asters", ["#9A7BC2", "#B08BCB", "#7F6BB5"], function (c) { return around(14, oval(1.9, 7.4, 9, c)) + dot(5.2, "#F2C14E"); }],
    ["marigolds", ["#E58A2B", "#EDA13A", "#D9731F"], function (c) { return around(9, oval(5, 5, 10.4, c)) + around(7, oval(4.4, 4.4, 5.6, "#F4B84E")) + dot(3.8, "#D9731F"); }],
    ["chrysanthemums", ["#B8573A", "#C9733F", "#A8465A"], function (c) { return around(14, oval(2.4, 6.6, 10, c)) + around(9, oval(2.2, 4.6, 5, "#EBC07E")) + dot(3, c); }],
    ["poinsettias", ["#C2352F", "#D0483C", "#B32B2B"], function (c) {
      var petal = "M20 20c-7-6-5-12 0-18 5 6 7 12 0 18z";
      return around(5, path(petal, "#5E8A5A"), 36) + around(5, path(petal, c)) + around(3, oval(1.9, 1.9, 2.4, "#F2C14E"));
    }]
  ];
  var BUTTERFLY = '<g transform="translate(31 41) rotate(16)"><g class="wings"><g fill="#4C86B8"><ellipse cx="-4" cy="-3.2" rx="4.4" ry="3.4" transform="rotate(38 -4 -3.2)"/><ellipse cx="4" cy="-3.2" rx="4.4" ry="3.4" transform="rotate(-38 4 -3.2)"/></g>' +
    '<g fill="#7FB0D6"><ellipse cx="-2.9" cy="2.6" rx="3" ry="2.5" transform="rotate(-38 -2.9 2.6)"/><ellipse cx="2.9" cy="2.6" rx="3" ry="2.5" transform="rotate(38 2.9 2.6)"/></g></g><path d="M0-4.5V5" stroke="#43291D" stroke-width="1.7" stroke-linecap="round"/></g>';
  var MANY = 3; // finish this many in a day, and a butterfly comes

  function dateOf(day) { var d = new Date(day * 864e5); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); }
  function dayOf(y, m, d) { return Date.UTC(y, m, d) / 864e5; }
  // { 20811: 2 } means two puzzles were finished on that day.
  function planted() {
    var saved = null, good = {};
    try { saved = JSON.parse(localStorage.getItem("garden")); } catch (e) {}
    if (saved && typeof saved === "object") Object.keys(saved).forEach(function (day) {
      if (/^\d{5}$/.test(day) && saved[day] > 0) good[day] = Number(saved[day]);
    });
    return good;
  }
  function flower(day, many) {
    var kind = FLOWERS[dateOf(day).getMonth()];
    return '<svg class="flower" viewBox="0 0 40 56" aria-hidden="true"><path class="stem" d="M20 24V56M20 50c-3-8-9-9-13-8 2 6 7 9 13 8zM20 46c3-7 8-8 12-7-2 5-6 8-12 7z"/>' +
      kind[2](kind[1][day % 3]) + (many >= MANY ? BUTTERFLY : "") + "</svg>";
  }
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function flowers(n) { return n === 1 ? "1 flower" : n + " flowers"; }

  // The last seven flowers, however long ago, for the home page. Nothing until the first one.
  function fillTile(button) {
    var all = planted(), bed = el("span", "bed"), words = el("span");
    var days = Object.keys(all);
    button.hidden = !days.length;
    days.map(Number).sort(function (a, b) { return a - b; }).slice(-7).forEach(function (day) {
      bed.appendChild(el("i")).innerHTML = flower(day, all[day]);
    });
    words.appendChild(el("b", "", "Your garden"));
    words.appendChild(document.createTextNode(" "));
    words.appendChild(el("span", "count", flowers(days.length)));
    button.textContent = "";
    button.appendChild(bed);
    button.appendChild(words);
  }

  // The whole hillside at the bottom of the home page: the last couple of dozen flowers, each staying where it grew.
  var SPOTS = 24;
  var seen = false, watch = null, fresh = null;
  function fillMeadow(button) {
    var all = planted(), days = Object.keys(all).map(Number).sort(function (a, b) { return a - b; }), taken = {}, sign = el("span", "sign");
    button.hidden = false;
    button.textContent = "";
    sign.appendChild(el("b", "", "Your garden"));
    sign.appendChild(document.createTextNode(" "));
    sign.appendChild(el("span", "count", days.length ? flowers(days.length) : "Finish a puzzle, and a flower grows"));
    button.appendChild(sign);
    fresh = null;
    // What's out from the shop stands behind the flowers.
    (window.SHOP ? window.SHOP.places(window.SHOP.out("garden")) : []).forEach(function (one) {
      var place = el("i", "ornament");
      place.innerHTML = window.SHOP.pictureOf(one.thing);
      place.style.left = one.x - 5.5 + "%";
      button.appendChild(place);
    });
    days.slice(-SPOTS).forEach(function (day, n) {
      var spot = day * 7 % SPOTS; // days in a row land far apart
      while (taken[spot]) spot = (spot + 1) % SPOTS;
      taken[spot] = true;
      var row = spot % 3, place = el("i", "row-" + row);
      place.innerHTML = flower(day, all[day]);
      place.style.left = 1 + (Math.floor(spot / 3) + row / 3) * 11.2 + spot % 5 * .5 + "%";
      place.firstChild.style.animationDelay = Math.min(n * 40, 600) + "ms";
      place.style.animationDelay = spot % 8 * -.7 + "s"; // the breeze comes across the hill
      button.appendChild(place);
      if (window.daily && day === window.daily.today) { // the day's own comes up last
        place.firstChild.style.animationDelay = Math.min(n * 40, 600) + 350 + "ms";
        fresh = place.firstChild;
      }
    });
    // It's at the foot of a long page, so the flowers wait to come up until someone is there to see it.
    if (seen || !window.IntersectionObserver) return;
    button.classList.add("asleep");
    if (watch) watch.disconnect();
    watch = new IntersectionObserver(function (all) {
      if (!all.some(function (one) { return one.isIntersecting; })) return;
      seen = true;
      watch.disconnect();
      button.classList.remove("asleep");
      if (fresh && window.daily.sparkle) window.daily.sparkle(fresh, Math.min(days.length * 40, 600) + 750);
    }, { threshold: .35 });
    watch.observe(button);
  }

  // A month at a time, starting with this one.
  function months(today) {
    var all = planted(), days = Object.keys(all).map(Number), now = dateOf(today), at = now.getFullYear() * 12 + now.getMonth(), last = at;
    var start = dateOf(Math.min.apply(null, days.concat(today))), first = start.getFullYear() * 12 + start.getMonth();
    var box = el("div", "growing"), top = el("div", "month"), name = el("h3"), grid = el("div", "days"), sum = el("p", "sum");
    name.setAttribute("aria-live", "polite");
    function arrow(sign, label, by) {
      var b = el("button", "", sign);
      b.type = "button";
      b.setAttribute("aria-label", label);
      b.addEventListener("click", function () { if (at + by >= first && at + by <= last) { at += by; show(); } });
      return b;
    }
    var before = arrow("‹", "The month before", -1), after = arrow("›", "The month after", 1);
    [before, name, after].forEach(function (n) { top.appendChild(n); });
    function show() {
      var y = Math.floor(at / 12), m = at % 12, long = new Date(y, m + 1, 0).getDate(), count = 0;
      var month = new Date(y, m, 1).toLocaleDateString("en-US", { month: "long" });
      name.textContent = month + " " + y;
      before.disabled = at <= first;
      after.disabled = at >= last;
      before.hidden = after.hidden = first === last;
      grid.textContent = "";
      for (var d = 1; d <= long; d++) {
        var day = dayOf(y, m, d), spot = el("div", day === today ? "now" : "");
        if (d === 1) spot.style.gridColumnStart = new Date(y, m, 1).getDay() + 1;
        spot.appendChild(el("span", "", String(d)));
        if (all[day]) {
          spot.insertAdjacentHTML("beforeend", flower(day, all[day]));
          spot.lastChild.style.animationDelay = Math.min(count++ * 40, 600) + "ms";
          spot.setAttribute("role", "img");
          spot.setAttribute("aria-label", month + " " + d + ": " + (all[day] === 1 ? "1 puzzle" : all[day] + " puzzles") + " finished");
        }
        grid.appendChild(spot);
      }
      var grows = month + " grows " + FLOWERS[m][0] + ".";
      sum.textContent = count ? (count === 1 ? "1 day" : count + " days") + " with a puzzle finished. " + grows : grows;
    }
    show();
    box.appendChild(top);
    box.appendChild(grid);
    box.appendChild(sum);
    box.appendChild(el("p", "hint", "Finish any puzzle and a flower grows that day. Finish three in one day and a butterfly comes too."));
    return box;
  }

  // The drawings of the last few flowers, for the shop.
  function last(n) {
    var all = planted();
    return Object.keys(all).map(Number).sort(function (a, b) { return a - b; }).slice(-n).map(function (day) { return flower(day, all[day]); });
  }

  window.garden = { last: last, fillTile: fillTile, fillMeadow: fillMeadow, months: months };
})();
