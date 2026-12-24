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

// On a weak signal a file can go missing on the way, and a page without all of its scripts has buttons that do nothing. It says so.
function lost() {
  "use strict";
  if (document.getElementById("lost")) return;
  var note = document.createElement("div"), words = document.createElement("p"), again = document.createElement("button");
  note.id = "lost";
  note.className = "note-done";
  note.setAttribute("role", "alert");
  words.textContent = "Part of this page didn’t load. The signal may be weak.";
  again.type = "button";
  again.className = "play";
  again.textContent = "Try again";
  again.addEventListener("click", function () { location.reload(); });
  note.appendChild(words);
  note.appendChild(again);
  document.body.insertBefore(note, document.body.firstChild);
  document.documentElement.classList.remove("waiting");
}
addEventListener("error", function (e) { if (e.target && e.target.tagName === "SCRIPT") lost(); }, true);
// The styles come before this script, so by now each has arrived or been lost.
if ([].some.call(document.querySelectorAll('link[rel="stylesheet"]'), function (link) {
  try { return !link.sheet.cssRules.length; } catch (e) { return true; }
})) addEventListener("DOMContentLoaded", lost);
