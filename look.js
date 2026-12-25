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
