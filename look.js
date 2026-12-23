// Shared by every page: is the Christmas look on? The dates are in puzzles.js.
window.monthDay = function (d) {
  return ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
};
window.isChristmasSeason = function (d) {
  var look = window.APP && window.APP.christmasLook, day = window.monthDay(d);
  if (!look) return false;
  return look.from <= look.to ? day >= look.from && day <= look.to
                              : day >= look.from || day <= look.to; // runs past New Year
};

// Puts on the Christmas look when it's the season, and says whether it did.
window.dressPage = function () {
  var christmas = window.isChristmasSeason(new Date());
  document.documentElement.classList.toggle("christmas", christmas);
  document.querySelector('link[rel="icon"]').href = "icons/tab-" + (christmas ? "christmas" : "everyday") + ".png";
  return christmas;
};
