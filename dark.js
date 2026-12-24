// Light or dark colors, as picked in Options. It runs before anything is drawn, so a dark page never flashes light first.
window.wearColors = function () {
  "use strict";
  var page = document.documentElement, choice = null;
  try { choice = JSON.parse(localStorage.getItem("colors")); } catch (e) {}
  var dark = choice === "dark" || (choice === "phone" && matchMedia("(prefers-color-scheme: dark)").matches);
  page.classList.toggle("dark", dark);
  document.querySelector('meta[name="color-scheme"]').content = dark ? "dark" : "light";
  // The strip round the clock at the top of a phone
  document.querySelector('meta[name="theme-color"]').content = !dark ? "#F6EAD7" : page.classList.contains("christmas") ? "#15241C" : "#231813";
};
window.wearColors();
// When the phone itself turns dark for the evening
(function (phone) { if (phone.addEventListener) phone.addEventListener("change", window.wearColors); })(matchMedia("(prefers-color-scheme: dark)"));
