// Shared by every page: the name typed on this device, whether things move, and the look for the season.
(function () {
  "use strict";
  function saved(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
  }
  if (window.APP) window.APP.name = saved("name") || "";

  // Text follows the size set on the phone. The very largest sizes leave no room for whole words, so it stops at about double.
  var page = document.documentElement, most = Math.min(innerWidth, innerHeight) / 12;
  if (parseFloat(getComputedStyle(page).fontSize) > most) page.style.fontSize = most + "px";

  // Animations follow the phone's Reduce Motion setting until someone picks for themselves in Options.
  var choice = saved("animations");
  page.classList.toggle("still", choice === null ? matchMedia("(prefers-reduced-motion: reduce)").matches : !choice);
  addEventListener("pageswap", function (e) { if (e.viewTransition && page.classList.contains("still")) e.viewTransition.skipTransition(); });

  // The breeze, the smoke and anything else that never stops keeps the phone's screen working, which uses up its battery.
  // So they only go on while they're in sight, and after twenty seconds with nobody touching the page each one finishes and rests.
  var resting = false, waiting = 0, looking = 0, asleep = [];
  function endless() {
    return document.getAnimations().filter(function (a) { var n = a.effect && a.effect.target; return n && n.nodeType === 1 && (a.rests || a.effect.getComputedTiming().iterations === Infinity); });
  }
  function tend() {
    looking = 0;
    endless().forEach(function (a) {
      var box = a.effect.target.getBoundingClientRect(), seen = box.bottom > -80 && box.top < innerHeight + 80;
      if (!seen) return a.playState === "running" && a.pause();
      if (a.playState === "paused") a.play();
      if (!resting || a.rests) return;
      // The ones that go there and back end where they began, which takes an even number of rounds.
      var now = a.effect.getComputedTiming(), round = now.currentIteration || 0;
      a.effect.updateTiming({ iterations: now.direction === "alternate" ? round + 2 - round % 2 : round + 1 });
      a.rests = true;
      asleep.push(a);
    });
  }
  function wake() {
    clearTimeout(waiting);
    waiting = setTimeout(function () { resting = true; tend(); }, 20000);
    if (!resting) return;
    resting = false;
    asleep.forEach(function (a) {
      a.rests = false;
      if (!a.effect || !a.effect.target || !a.effect.target.isConnected) return;
      a.effect.updateTiming({ iterations: Infinity });
      if (a.playState === "finished") a.play();
    });
    asleep = [];
  }
  function look() { wake(); if (!looking) looking = setTimeout(tend, 250); }
  if (document.getAnimations && window.AnimationEffect && AnimationEffect.prototype.updateTiming) {
    ["pointerdown", "keydown", "scroll", "resize", "pageshow"].forEach(function (what) { addEventListener(what, look, { passive: true }); });
  }

  // What's in use from the shop, such as "with-daisies" for the backs of the cards. The patterns are in styles.css.
  var shop = saved("shop");
  (shop && Array.isArray(shop.use) ? shop.use : []).forEach(function (id) { if (/^[a-z]+$/.test(id)) page.classList.add("with-" + id); });

  // An installed copy asks the phone to keep the garden and saved games when it's clearing space.
  // Only there, since some browsers would put the question to the person.
  if (navigator.standalone === true || matchMedia("(display-mode: standalone)").matches) {
    try { navigator.storage.persist().catch(function () {}); } catch (e) {} // older phones can't
  }
})();

// Is the Christmas look on? The dates are in puzzles.js.
window.monthDay = function (d) {
  return ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
};
window.isChristmasSeason = function (d) {
  var look = window.APP && window.APP.christmasLook, day = window.monthDay(d);
  if (!look) return false;
  return look.from <= look.to ? day >= look.from && day <= look.to
                              : day >= look.from || day <= look.to; // runs past New Year
};

// Puts on the Christmas look when it's the season, and says whether it did. window.holiday is today's holiday, from holidays.js, or null.
window.dressPage = function () {
  var christmas = window.isChristmasSeason(new Date());
  document.documentElement.classList.toggle("christmas", christmas);
  document.querySelector('link[rel="icon"]').href = "icons/tab-" + (christmas ? "christmas" : "everyday") + ".png";
  // The look for a holiday, or for the days before it. New Year's keeps the Christmas one.
  var page = document.documentElement;
  window.holiday = window.holidayOn ? window.holidayOn(new Date()) : null;
  page.className = page.className.replace(/\s*\bon-[a-z]+/g, "").trim();
  if (window.holiday) page.classList.add("on-" + window.holiday.look);
  if (window.wearColors) window.wearColors(); // from dark.js
  return christmas;
};
