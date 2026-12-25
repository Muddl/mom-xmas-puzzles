// What Cozy Mystery's neighbors, places and things look like. Each is 48 by 48, and only for looks: the words beside them say it all.
// The neighbors are all made the same way, from a few colors and their own hair, so another one is a line or two.
(function () {
  "use strict";
  // skin, hair, clothes and what's behind them, then what's drawn behind the head, on top of it, and over the face.
  function face(skin, clothes, behind, back, top, extra) {
    return '<circle cx="24" cy="24" r="24" fill="' + behind + '"/>' + (back || "") +
      '<path d="M5 41c2-7 9-9 19-9s17 2 19 9a24 24 0 0 1-38 0z" fill="' + clothes + '"/><path d="M19.5 28h9v5c0 5-9 5-9 0z" fill="' + skin + '"/><path d="M19.5 31c3 2.5 6 2.5 9 0v2c-3 2-6 2-9 0z" fill="#43291D" opacity=".14"/>' +
      '<circle cx="14" cy="22" r="2.6" fill="' + skin + '"/><circle cx="34" cy="22" r="2.6" fill="' + skin + '"/><path d="M14 19c0-9 20-9 20 0v3c0 7-4 11-10 11s-10-4-10-11z" fill="' + skin + '"/>' +
      '<g fill="#C9553F" opacity=".3"><circle cx="17.6" cy="26" r="2.1"/><circle cx="30.4" cy="26" r="2.1"/></g>' +
      '<path d="M20.5 27.200c2 2.2 5 2.2 7 0" fill="none" stroke="#43291D" stroke-width="1.5" stroke-linecap="round"/>' +
      '<g class="eyes" fill="#43291D"><circle cx="19.8" cy="22" r="1.5"/><circle cx="28.2" cy="22" r="1.5"/></g>' + (top || "") + (extra || "");
  }
  function hair(color, d) { return '<path d="' + d + '" fill="' + color + '"/>'; }
  var ROUND = "M13 22C10 6 38 6 35 22c-1-5-4-8-11-8s-10 3-11 8z"; // short hair, all the way round
  function glasses(c) { return '<g fill="none" stroke="' + c + '" stroke-width="1.3"><circle cx="19.6" cy="22" r="3.5"/><circle cx="28.4" cy="22" r="3.5"/><path d="M23.1 21.600h1.800M16.1 21.500l-2-.6M31.9 21.500l2-.6"/></g>'; }
  function mustache(c) { return hair(c, "M24 25c-2-1.5-6-1-7 1.8 2.5.6 5 .4 7-.8 2 1.2 4.5 1.4 7 .8-1-2.8-5-3.3-7-1.800z"); }

  var PEOPLE = {
    Hazel: face("#F0C9A4", "#5E8262", "#E8D3B0", hair("#8A4B2A", "M11 34C6 6 42 6 37 34z"), hair("#8A4B2A", "M12.5 23c0-18 23-18 23 0-3-2-8-4-10-8-3 4-8 6-12 8z"), '<path d="M31 12c3-3 6 0 3 3 3 2 0 5-3 2-3 3-6 0-3-2-3-3 0-6 3-3z" fill="#D9A441"/>'),
    Otis: face("#8A5A3C", "#D9A441", "#CFE0DA", "", hair("#EDE6DC", ROUND), hair("#EDE6DC", "M14.5 24c1 12 18 12 19 0-1 3-3 1.6-5.5 1.2-2-.4-6-.4-8 0-2.5.4-4.5 1.8-5.5-1.200z") + '<path d="M21 28.200c2 1.5 4 1.5 6 0" fill="none" stroke="#6B3F25" stroke-width="1.5" stroke-linecap="round"/>').replace(/#43291D/g, "#1E120C"),
    Pearl: face("#F4D3B5", "#7B4B6E", "#EBD9E3", '<circle cx="24" cy="7.5" r="5.5" fill="#D8D2CB"/>', hair("#D8D2CB", "M12.5 23C9 5 39 5 35.5 23c-1-6-5-9-11.5-9s-10.5 3-11.5 9z"), glasses("#7B4B6E") + '<g fill="#FFFDF8" stroke="#C9A985" stroke-width=".5"><circle cx="18" cy="35" r="1.5"/><circle cx="21" cy="36.5" r="1.5"/><circle cx="24" cy="37" r="1.5"/><circle cx="27" cy="36.5" r="1.5"/><circle cx="30" cy="35" r="1.5"/></g>'),
    Gus: face("#EDBE98", "#AE2F2A", "#D7E2D0", "", '<path d="M12.5 16.500C13 5 35 5 35.5 16.500z" fill="#35557A"/><path d="M11 16.500c6-2.5 19-2.5 27 1.5-9-.6-19-.6-27 .6z" fill="#2C4A6B"/>', mustache("#8A5A3C")),
    Ivy: face("#C98F65", "#4F86A0", "#F0DDB4", hair("#2E1D16", "M12 38C6 8 42 8 36 38c-3 1-5 0-5-2H17c0 2-2 3-5 2z"), hair("#2E1D16", "M13 22C10 6 38 6 35 22c-1-3-2-5-4-6.5-5 1-11 1-14 0-2 1.5-3 3.5-4 6.500z")),
    Hank: face("#F0C9A4", "#35557A", "#EAD0B8", "", '<path d="M5 17c6-3 32-3 38 0-3 3.5-9 2-19 2S8 20.5 5 17z" fill="#A9743F"/><path d="M14 16c0-13 4-11 10-10 6-1 10-3 10 10z" fill="#C08A50"/><path d="M14 13h20v3H14z" fill="#6B3F25"/>', '<path d="M17 34l7 4 7-4-2 7-5-2.5-5 2.500z" fill="#AE2F2A"/>'),
    Dot: face("#6F4630", "#D9776F", "#E3E0C4", '<g fill="#2E1D16"><circle cx="10.5" cy="13" r="6.5"/><circle cx="37.5" cy="13" r="6.5"/></g>', hair("#2E1D16", ROUND), '<g fill="#E0AE3C"><circle cx="14" cy="16" r="1.7"/><circle cx="34" cy="16" r="1.7"/></g>').replace(/#43291D/g, "#1E120C"),
    Walter: face("#F2CDAE", "#6B7F5A", "#D5DEE6", "", hair("#C9C2BA", "M13 23c-2-5 0-8 2.5-9-.5 3-1 5-2.5 9zM35 23c2-5 0-8-2.5-9 .5 3 1 5 2.5 9z"), glasses("#43291D") + hair("#C9C2BA", "M17 19.500c1-1.8 4-1.8 5.2-.6-1.8-.3-3.4 0-5.2.6zM31 19.500c-1-1.8-4-1.8-5.2-.6 1.8-.3 3.4 0 5.2.6z") + '<path d="M21 35l3 2-3 2.500zM27 35l-3 2 3 2.500z" fill="#AE2F2A"/>'),
    Mabel: face("#F4D3B5", "#D99A4A", "#CFDCE4", '<g fill="#B9532F"><circle cx="13" cy="16" r="6"/><circle cx="35" cy="16" r="6"/><circle cx="12" cy="24" r="5"/><circle cx="36" cy="24" r="5"/><circle cx="24" cy="10" r="8"/></g>', '<g fill="#B9532F"><circle cx="17.5" cy="13.5" r="4.5"/><circle cx="24" cy="12" r="4.8"/><circle cx="30.5" cy="13.5" r="4.5"/></g>', '<g fill="#B9532F" opacity=".5"><circle cx="21.5" cy="25" r=".6"/><circle cx="26.5" cy="25" r=".6"/><circle cx="24" cy="24" r=".6"/></g>'),
    Earl: face("#B57A52", "#5B4A78", "#E9DFC2", "", hair("#3A2A22", "M13 21C10 5 36 3 36 19c0 1-.4 2-.8 2.600C34 17 31 15 27 14.5 21 16 16 16 13 21z"), mustache("#3A2A22")),
    Opal: face("#E3B48C", "#2F5D46", "#EFD3CB", hair("#6B6460", "M12 28C8 6 40 6 36 28c1 4-3 5-4 2H16c-1 3-5 2-4-2z"), hair("#6B6460", "M13 21c1-13 20-15 22 0-5 0-13-2-16-6-1 3-3 5-6 6z"), '<g fill="#4F86A0"><circle cx="13.5" cy="26.5" r="1.6"/><circle cx="34.5" cy="26.5" r="1.6"/></g>'),
    Clyde: face("#F0C9A4", "#8E3318", "#D3E0C8", "", hair("#D98E45", "M13 21C10 8 18 5 22 8c4-5 16-2 13 13-1-4-2-5-4-6-4 1-6 0-8-1-3 2-7 2-10 7z"), hair("#D98E45", "M14.3 24c0 12 19.4 12 19.4 0-1 3-3 2-5 1.4-3-.8-6.4-.8-9.4 0-2 .6-4 1.6-5-1.400z") + '<path d="M21 28c2 1.6 4 1.6 6 0" fill="none" stroke="#43291D" stroke-width="1.5" stroke-linecap="round"/>')
  };

  var PLACES = {
    Kitchen: '<path d="M10 20h28v17a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5z" fill="#4F86A0"/><path d="M4 24h6M38 24h6" stroke="#4F86A0" stroke-width="5" stroke-linecap="round"/><path d="M8 18h32" stroke="#35557A" stroke-width="4.5" stroke-linecap="round"/><path d="M18 12c-3-3 2-4 0-8M29 12c-3-3 2-4 0-8" fill="none" stroke="#C9A985" stroke-width="2.6" stroke-linecap="round"/>',
    Garden: '<path d="M24 26v18M24 40c-8 0-11-4-12-9 7 0 11 3 12 9zM24 40c8 0 11-4 12-9-7 0-11 3-12 9z" fill="#5E8262" stroke="#5E8262" stroke-width="2.5"/><g fill="#D9776F">' + [0, 72, 144, 216, 288].map(function (n) { return '<circle cx="24" cy="9" r="6.2" transform="rotate(' + n + ' 24 17)"/>'; }).join("") + '</g><circle cx="24" cy="17" r="4.5" fill="#E0AE3C"/>',
    Porch: '<path d="M4 17L24 5l20 12z" fill="#B9532F"/><path d="M8 18v22M40 18v22" stroke="#C9A985" stroke-width="4"/><path d="M3 42h42" stroke="#6B3F25" stroke-width="5" stroke-linecap="round"/><path d="M17 24h14v16H17z" fill="#5E8262"/><circle cx="28" cy="33" r="1.5" fill="#E0AE3C"/>',
    Library: '<path d="M7 9h9v29H7z" fill="#AE2F2A"/><path d="M17 13h8v25h-8z" fill="#5E8262"/><path d="M28 11l8-2.5 8 27-8 2.500z" fill="#35557A"/><path d="M7 15h9M17 19h8M30 17l8-2.5" stroke="#E0AE3C" stroke-width="2.5"/><path d="M4 41h40" stroke="#6B3F25" stroke-width="4.5" stroke-linecap="round"/>',
    Attic: '<path d="M4 40L24 7l20 33z" fill="#D9A66A"/><path d="M4 40L24 7l20 33" fill="none" stroke="#8E3318" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="27" r="6.5" fill="#A9D0DC" stroke="#6B3F25" stroke-width="2"/><path d="M24 20.500v13M17.5 27h13" stroke="#6B3F25" stroke-width="1.8"/>',
    Barn: '<path d="M6 21l8-11 10-5 10 5 8 11v22H6z" fill="#AE2F2A"/><path d="M4 22l9-13 11-5 11 5 9 13" fill="none" stroke="#6B3F25" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 26h16v17H16z" fill="#C94B42" stroke="#FFF9EF" stroke-width="2.2"/><path d="M16 26l16 17M32 26L16 43" stroke="#FFF9EF" stroke-width="2.2"/><path d="M21 13h6v6h-6z" fill="#FFF9EF"/>',
    Pond: '<ellipse cx="24" cy="35" rx="21" ry="9" fill="#7FB2C2"/><path d="M10 36c4-2 7 2 11 0M26 39c4-2 7 2 11 0" fill="none" stroke="#FFF9EF" stroke-width="1.8" stroke-linecap="round"/><path d="M12 25c0 9 6 10 13 10 9 0 13-5 13-12-4 3-9 3-13 1 1-3 1-5 0-7a6.5 6.5 0 1 0-12 1c1 3-1 4-1 7z" fill="#E0AE3C"/><path d="M12.5 14L5 17l7.5 2z" fill="#DD7F35"/><circle cx="17" cy="14" r="1.5" fill="#43291D"/>',
    Hallway: '<path d="M12 5h24v38H12z" fill="#6B3F25"/><path d="M16 9h16v13H16zM16 26h16v13H16z" fill="#D9A66A"/><circle cx="31.5" cy="24" r="1.9" fill="#E0AE3C"/><path d="M6 43h36" stroke="#AE2F2A" stroke-width="5" stroke-linecap="round"/>',
    Stairs: '<path d="M4 43v-9h10v-9h10v-9h10V7h10v36z" fill="#C98F55"/><path d="M4 34h10v-9h10v-9h10V7h10" fill="none" stroke="#AE2F2A" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>',
    Cellar: '<path d="M12 8h24c5 10 5 22 0 32H12C7 30 7 18 12 8z" fill="#B87333"/><path d="M9 16h30M9 32h30" stroke="#6F6259" stroke-width="3.5"/><path d="M19 8c-2 10-2 22 0 32M29 8c2 10 2 22 0 32" fill="none" stroke="#6B3F25" stroke-width="1.8"/><circle cx="24" cy="24" r="3" fill="#6B3F25"/>'
  };

  var lent = window.SEEK_THINGS || {}; // Hide and Seek has drawn some of these already
  var THINGS = {
    Umbrella: lent.Umbrella, Book: lent.Book, Kite: lent.Kite, Camera: lent.Camera,
    Teacup: '<path d="M34 20c12-3 11 13-1 11" fill="none" stroke="#D9776F" stroke-width="3.5"/><path d="M8 17h28c0 13-4 20-14 20S8 30 8 17z" fill="#D9776F"/><path d="M5 41h34" stroke="#B9532F" stroke-width="4" stroke-linecap="round"/><path d="M17 12c-3-3 2-4 0-8M27 12c-3-3 2-4 0-8" fill="none" stroke="#C9A985" stroke-width="2.6" stroke-linecap="round"/>',
    Lantern: '<path d="M15 14a9 9 0 0 1 18 0" fill="none" stroke="#6B3F25" stroke-width="2.8"/><path d="M14 15h20v5H14zM12 38h24v6H12z" fill="#6B3F25"/><path d="M15 20h18l2 18H13z" fill="#F6E2A6" stroke="#6B3F25" stroke-width="2"/><path d="M24 23c5 6 4 12 0 12s-5-6 0-12z" fill="#DD7F35"/>',
    Basket: '<path d="M10 23C10 1 38 1 38 23" fill="none" stroke="#8E5A2E" stroke-width="3.5"/><path d="M6 22h36l-4 20H10z" fill="#D9A66A"/><path d="M8 29h32M9 35h30M17 22l1 20M24 22v20M31 22l-1 20" stroke="#A9743F" stroke-width="1.8"/><path d="M4 22h40" stroke="#8E5A2E" stroke-width="4.5" stroke-linecap="round"/>',
    "Straw hat": '<ellipse cx="24" cy="33" rx="22" ry="7" fill="#E3BE6E"/><path d="M12 32c0-24 24-24 24 0-6 3-18 3-24 0z" fill="#EDD08C"/><path d="M12 27c7 3 17 3 24 0v5c-7 3-17 3-24 0z" fill="#AE2F2A"/>',
    Blanket: '<path d="M7 14h34v22H7z" fill="#5E8262"/><path d="M7 14c0-5 34-5 34 0v7c0-5-34-5-34 0z" fill="#7FA083"/><path d="M15 17v19M33 17v19M7 28h34" stroke="#F3D9A6" stroke-width="2.6"/><path d="M9 37v5M15 37v5M21 37v5M27 37v5M33 37v5M39 37v5" stroke="#5E8262" stroke-width="2.2" stroke-linecap="round"/>',
    Fiddle: '<g transform="rotate(38 24 24)"><path d="M24 3v20" stroke="#43291D" stroke-width="4" stroke-linecap="round"/><path d="M24 18c6 0 9 3 8 7-1 3-1 4 1 7 3 7-2 12-9 12s-12-5-9-12c2-3 2-4 1-7-1-4 2-7 8-7z" fill="#B9632F"/><path d="M24 20v17" stroke="#F3D9A6" stroke-width="1.8"/><path d="M20 38h8" stroke="#43291D" stroke-width="2.6"/></g><path d="M41 45L30 5" stroke="#8E5A2E" stroke-width="2" stroke-linecap="round"/>',
    Scarf: '<path d="M27 24l5 20 9-2-6-20z" fill="#C94B42"/><path d="M31 33l8-2M33 40l8-2" stroke="#F3D9A6" stroke-width="2.5"/><path d="M8 15c0-12 32-12 32 0 0 13-32 13-32 0z" fill="#AE2F2A"/><path d="M14 13c3-4 17-4 20 0-3 3-17 3-20 0z" fill="#7A1F1C"/><path d="M12 20l3-4M20 23l1-5M29 23l-1-5" stroke="#F3D9A6" stroke-width="2.5"/>',
    Mittens: '<path d="M6 32V17c0-9 13-9 13 0v2c3-4 7-1 6 2-1 5-3 6-6 9v2z" fill="#4F86A0"/><path d="M5 31h15v8H5z" fill="#F3D9A6"/><path d="M42 37V22c0-9-13-9-13 0v2c-3-4-7-1-6 2 1 5 3 6 6 9v2z" fill="#35557A"/><path d="M28 36h15v8H28z" fill="#F3D9A6"/>'
  };
  function draw(inside) { return inside ? '<svg viewBox="0 0 48 48" aria-hidden="true">' + inside + "</svg>" : ""; }
  window.MYSTERY_ART = { person: function (n) { return draw(PEOPLE[n]); }, place: function (n) { return draw(PLACES[n]); }, thing: function (n) { return draw(THINGS[n]); } };
})();
