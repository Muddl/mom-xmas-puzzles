// The American holidays, every year by themselves. For each one:
//   on        "02-14", or "05 Sunday 2" for the second Sunday in May, "05 Monday last", or "easter"
//   early     how many days before it the look begins (0: only the day itself)
//   look      its colors, in styles.css as "on-<look>"
//   greeting  said in place of "Good morning" on the day. Without one, the page says "Today is <name>" more quietly
//   art       its drawings, from ART below. The first one sits under the rainbow
//   words     for that day's word search: 4 to 8 letters, at least a dozen
//   flower    what grows in Flower Beds: [a name, a drawing, an emoji]
//   picture   that day's hidden picture, by its name in hidden-pictures.js
//   mystery   that day's case in Cozy Mystery: [who did it?, what was found]
//   hunt      what hides in Hide and Seek: [the day's name for it, a drawing, what ten are called, an emoji]
//   fireworks true for some with the confetti when a puzzle is finished
//   without   everyday tiles to leave out of Matching Tiles
window.HOLIDAYS = [
  { name: "New Year’s Eve", fireworks: true, hunt: ["Clock Hunt", "clock", "clocks", "🕛"], mystery: ["Who set the clocks ahead?", "A paper party hat was found"], on: "12-31", early: 0, look: "newyear", greeting: "Happy New Year’s Eve", art: ["clock", "sparkle"],
    words: "MIDNIGHT TOAST CLOCK CONFETTI PARTY JANUARY WISHES CHEERS BALLOONS FRIENDS MUSIC SPARKLE DANCING CALENDAR STREAMER EVENING" },
  { name: "New Year’s Day", fireworks: true, hunt: ["Clock Hunt", "clock", "clocks", "🕛"], mystery: ["Who popped the last balloon?", "A scrap of balloon was found"], on: "01-01", early: 0, look: "newyear", greeting: "Happy New Year", art: ["clock", "sparkle"],
    words: "MIDNIGHT TOAST CLOCK CONFETTI PARTY JANUARY WISHES CHEERS BALLOONS FRIENDS MUSIC SPARKLE DANCING CALENDAR PARADE HOPE" },
  { name: "Martin Luther King Jr. Day", on: "01 Monday 3", early: 0, look: "flag", art: ["dove"], without: ["Watermelon"],
    words: "DREAM JUSTICE PEACE FREEDOM HOPE MARCH COURAGE EQUALITY UNITY SERVICE DIGNITY LEADER SPEECH FAITH PROGRESS ATLANTA" },
  { name: "Valentine’s Day", hunt: ["Heart Hunt", "heart", "hearts", "💘"], mystery: ["Who sent the secret valentine?", "A red envelope was found"], on: "02-14", early: 6, look: "valentine", greeting: "Happy Valentine’s Day", art: ["heart", "letter", "rose"],
    title: "Valentine", flower: ["rose", "rose", "🌹"], picture: "A heart", without: ["Heart"],
    words: "HEART ROSES CUPID ARROW FLOWERS CANDY DARLING KISSES SWEET LOVE CARDS RIBBON LACE POETRY ROMANCE BOUQUET TRUFFLE BELOVED" },
  { name: "Presidents’ Day", hunt: ["Top Hat Hunt", "hat", "top hats", "🎩"], mystery: ["Who chopped down the cherry tree?", "A fresh wood chip was found"], on: "02 Monday 3", early: 0, look: "flag", greeting: "Happy Presidents’ Day", art: ["hat", "flag", "star"],
    words: "LINCOLN ADAMS MONROE MADISON GRANT TRUMAN KENNEDY TYLER POLK TAFT HOOVER REAGAN CARTER JACKSON WILSON HAYES" },
  { name: "St. Patrick’s Day", hunt: ["Shamrock Hunt", "shamrock", "shamrocks", "☘️"], mystery: ["Who found the pot of gold?", "One gold coin was found"], on: "03-17", early: 4, look: "shamrock", greeting: "Happy St. Patrick’s Day", art: ["shamrock", "pot"],
    flower: ["shamrock", "shamrock", "☘️"], picture: "A rainbow",
    words: "SHAMROCK CLOVER RAINBOW GREEN LUCKY GOLD DUBLIN HARP PARADE IRELAND CABBAGE EMERALD FIDDLE LIMERICK BLARNEY CHARM" },
  { name: "Easter", hunt: ["Egg Hunt", "egg", "eggs", "🥚"], mystery: ["Who hid the golden egg?", "A bit of gold foil was found"], on: "easter", early: 7, look: "easter", greeting: "Happy Easter", art: ["egg", "bunny", "chick"],
    flower: ["tulip", "tulip", "🌷"], picture: "A rabbit",
    words: "BUNNY BASKET EGGS CHICK LILY TULIP BONNET SPRING LAMB CANDY SUNDAY HUNT PASTEL RABBIT CARROT PARADE BLOSSOM BRUNCH" },
  { name: "Mother’s Day", hunt: ["Bouquet Hunt", "bouquet", "bouquets", "💐"], mystery: ["Who made Mom breakfast in bed?", "A buttery spoon was found"], on: "05 Sunday 2", early: 2, look: "mother", greeting: "Happy Mother’s Day", art: ["bouquet", "tulip"],
    flower: ["tulip", "tulip", "🌷"], picture: "A vase of flowers", without: ["Tulip"],
    words: "BRUNCH FLOWERS HUGS FAMILY LOVE TULIPS BOUQUET CARD GARDEN TEACUP CORSAGE THANKS KINDNESS PERFUME LOCKET SPRING QUEEN LAUGHTER" },
  { name: "Memorial Day", on: "05 Monday last", early: 0, look: "flag", art: ["poppy", "flag"], flower: ["poppy", "poppy", "🌺"],
    words: "HONOR REMEMBER FLAG POPPY SERVICE HEROES COUNTRY PARADE WREATH COURAGE GRATEFUL SOLDIER TRIBUTE BUGLE FREEDOM VALOR" },
  { name: "Juneteenth", on: "06-19", early: 0, look: "juneteenth", greeting: "Happy Juneteenth", art: ["nova"], without: ["Watermelon"],
    words: "FREEDOM JUBILEE TEXAS UNITY FAMILY PARADE HISTORY MUSIC PICNIC HERITAGE COOKOUT LIBERTY HOPE DANCE SUMMER STAR" },
  { name: "Father’s Day", hunt: ["Necktie Hunt", "tie", "neckties", "👔"], mystery: ["Who borrowed Dad’s toolbox?", "The tape measure was found"], on: "06 Sunday 3", early: 2, look: "father", greeting: "Happy Father’s Day", art: ["tie", "hammer"],
    picture: "A trophy",
    words: "NECKTIE GRILL FISHING GOLF TOOLBOX HAMMOCK BASEBALL JOKES STEAK HAMMER CAMPING FAMILY HUGS CARD THANKS HERO SLIPPERS ROOTBEER" },
  { name: "Fourth of July", fireworks: true, hunt: ["Star Hunt", "star", "stars", "⭐"], mystery: ["Who lit the first sparkler?", "A burnt match was found"], on: "07-04", early: 3, look: "flag", greeting: "Happy Fourth of July", art: ["fireworks", "flag", "star"],
    picture: "A rocket",
    words: "SPARKLER PARADE PICNIC FLAG STRIPES LIBERTY EAGLE FREEDOM BANNER ROCKET BARBECUE BAND SUMMER LEMONADE ANTHEM DRUMS" },
  { name: "Labor Day", hunt: ["Picnic Hunt", "basket", "picnic baskets", "🧺"], mystery: ["Who burned the hot dogs?", "The long tongs were found"], on: "09 Monday 1", early: 2, look: "flag", greeting: "Happy Labor Day", art: ["basket", "hammer", "star"],
    words: "WORKER PICNIC PARADE REST WEEKEND UNION BUILDER TEACHER NURSE FARMER BARBECUE SUMMER LEISURE BAKER TOOLS PRIDE MONDAY" },
  { name: "Halloween", hunt: ["Ghost Hunt", "ghost", "ghosts", "👻"], mystery: ["Who ate all the candy corn?", "One candy corn was found"], on: "10-31", early: 16, look: "halloween", greeting: "Happy Halloween", art: ["lantern", "bat", "ghost", "corn"],
    flower: ["pumpkin", "lantern", "🎃"], picture: "A pumpkin",
    words: "PUMPKIN GHOST WITCH COSTUME CANDY SPIDER COBWEB LANTERN GOBLIN BROOM OWLS CAULDRON MASK TREATS MOONLIT POTION MONSTER SCARY" },
  { name: "Veterans Day", on: "11-11", early: 0, look: "flag", art: ["flag", "star"], flower: ["poppy", "poppy", "🌺"],
    words: "SERVICE HONOR THANKS NAVY ARMY MARINES COURAGE PARADE MEDAL UNIFORM COUNTRY DUTY SALUTE FREEDOM BRAVE HEROES SAILOR" },
  { name: "Thanksgiving", hunt: ["Pie Hunt", "pie", "slices of pie", "🥧"], mystery: ["Who ate the last slice of pumpkin pie?", "A dab of whipped cream was found"], on: "11 Thursday 4", early: 9, look: "thanksgiving", greeting: "Happy Thanksgiving", art: ["turkey", "maple", "pie"],
    flower: ["sunflower", "sunflower", "🌻"], picture: "An acorn",
    words: "TURKEY GRAVY STUFFING PUMPKIN YAMS PILGRIM HARVEST FAMILY GRATEFUL FEAST CORN THANKS PARADE AUTUMN ACORN BISCUIT SQUASH PLATTER" }
];

(function () {
  "use strict";
  // The drawings, each 48 by 48.
  function around(times, each) { var out = ""; for (var i = 0; i < times; i++) out += each(i * 360 / times); return out; }
  var STAR = "M24 4l5.6 12.6 13.7 1.4-10.3 9.2 3 13.500L24 33.700l-12 7 3-13.500L4.7 18l13.7-1.400z";
  var ART = {
    heart: '<path d="M24 42S4 30 4 17c0-6 5-10 10-10s8 3 10 7c2-4 5-7 10-7s10 4 10 10c0 13-20 25-20 25z" fill="#C93B4E"/><path d="M10 18c0-3 2-5.5 5-5.5" fill="none" stroke="#F7C5CB" stroke-width="3" stroke-linecap="round"/>',
    letter: '<path d="M4 11h40v28H4z" fill="#FFF9EF" stroke="#A33A4C" stroke-width="2"/><path d="M5 12l19 15 19-15" fill="none" stroke="#A33A4C" stroke-width="2"/><path d="M24 34s-7-4-7-9c0-5 6-5 7-1 1-4 7-4 7 1 0 5-7 9-7 9z" fill="#C93B4E"/>',
    rose: '<path d="M24 26v19" stroke="#4C6044" stroke-width="3" stroke-linecap="round"/><path d="M24 41c-8 0-11-4-12-9 7 0 11 3 12 9zM24 37c7 0 10-3 11-8-6 0-10 3-11 8z" fill="#5E8262"/><path d="M11 12c3 1 5 0 7-3 3-4 9-4 12 0 2 3 4 4 7 3 1 10-4 17-13 17S10 22 11 12z" fill="#B92F45"/><path d="M17 13c3 4 11 4 14 0M20 19c3 2 6 2 9-1" fill="none" stroke="#F0B3BC" stroke-width="2.2" stroke-linecap="round"/>',
    shamrock: '<path d="M24 26c0 8-2 13-7 18" fill="none" stroke="#2F6B45" stroke-width="3.5" stroke-linecap="round"/><g fill="#3F9159" stroke="#2F6B45" stroke-width="1.2">' + [0, 118, 242].map(function (n) { return '<path transform="rotate(' + n + ' 24 24)" d="M24 24C17 19 13 14 14 8.500c1-5 8-6 10-1 2-5 9-4 10 1 1 5.5-3 10.5-10 15.500z"/>'; }).join("") + "</g>",
    pot: '<g fill="#E3B24A" stroke="#B98320"><circle cx="16" cy="17" r="5"/><circle cx="32" cy="17" r="5"/><circle cx="24" cy="14" r="5.5"/><circle cx="20" cy="20" r="5"/><circle cx="29" cy="20" r="5"/></g><path d="M8 23h32c4 12 0 20-7 20H15C8 43 4 35 8 23z" fill="#43403E"/><path d="M6 20h36v5H6z" fill="#5B5754"/>',
    egg: '<path d="M24 4c9 0 15 13 15 23s-6 17-15 17S9 37 9 27 15 4 24 4z" fill="#B796CF"/><path d="M11 18l4.5 4 4.3-4 4.2 4 4.2-4 4.3 4 4.5-4c1 2.7 1.6 5 1.9 7.500H9.200c.3-2.5.9-4.8 1.8-7.500z" fill="#F4D476"/><path d="M9 29h30c-.2 2-.7 4-1.4 5.600H10.400C9.7 33 9.2 31 9 29z" fill="#8FC7AE"/><g fill="#FFF9EF"><circle cx="17" cy="11.5" r="1.9"/><circle cx="24" cy="9.5" r="1.9"/><circle cx="31" cy="11.5" r="1.9"/><circle cx="18" cy="39" r="1.8"/><circle cx="24" cy="40" r="1.8"/><circle cx="30" cy="39" r="1.8"/></g>',
    bunny: '<g fill="#F3E6DA" stroke="#9C7F6B" stroke-width="1.6"><path d="M18 21C12 14 11 3 15 3s7 10 6 17zM30 21c6-7 7-18 3-18s-7 10-6 17z"/><path d="M24 18c9 0 14 6 14 13s-6 13-14 13-14-6-14-13 5-13 14-13z"/></g><path d="M17 17c-2-4-3-9-2-10M31 17c2-4 3-9 2-10" stroke="#EDB9B0" stroke-width="2.6" stroke-linecap="round" fill="none"/><circle cx="18.5" cy="29" r="2" fill="#43291D"/><circle cx="29.5" cy="29" r="2" fill="#43291D"/><path d="M22 33h4l-2 2.500z" fill="#D9776F"/><path d="M24 35.500c0 3-4 3-4 1M24 35.500c0 3 4 3 4 1" fill="none" stroke="#9C7F6B" stroke-width="1.5" stroke-linecap="round"/>',
    chick: '<circle cx="24" cy="26" r="17" fill="#F2CB55"/><path d="M24 9c-1-3-3-5-4-5M24 9c0-3 2-5 4-5" stroke="#DDA62F" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="17.5" cy="22" r="2.2" fill="#43291D"/><circle cx="30.5" cy="22" r="2.2" fill="#43291D"/><path d="M20 26h8l-4 5.500z" fill="#DD7F35"/><path d="M7 27c4 0 7 3 6 8M41 27c-4 0-7 3-6 8" stroke="#DDA62F" stroke-width="2.5" fill="none" stroke-linecap="round"/>',
    tulip: '<path d="M24 24v20" stroke="#5E8262" stroke-width="3" stroke-linecap="round"/><path d="M24 42c-9 0-12-5-13-11 8 0 12 4 13 11zM24 42c9 0 12-5 13-11-8 0-12 4-13 11z" fill="#5E8262"/><path d="M13 5l6 6 5-8 5 8 6-6c2 12 0 21-11 21S11 17 13 5z" fill="#D5647C"/>',
    bouquet: '<path d="M16 30l8 14 8-14z" fill="#F4E3BF" stroke="#C9A985" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 24l12 14 12-14M24 18v18" fill="none" stroke="#5E8262" stroke-width="3"/><path d="M18 36h12" stroke="#A83A56" stroke-width="3.5" stroke-linecap="round"/>' + [[12, 18, "#D5647C"], [36, 18, "#D5647C"], [24, 12, "#E8A85B"], [18, 25, "#B796CF"], [30, 25, "#B796CF"]].map(function (f) { return '<g transform="translate(' + f[0] + " " + f[1] + ')">' + around(5, function (n) { return '<circle transform="rotate(' + n + ')" cx="0" cy="-4.5" r="3.6" fill="' + f[2] + '"/>'; }) + '<circle r="2.6" fill="#FFF3D6"/></g>'; }).join(""),
    poppy: '<path d="M24 28c0 7 1 12 3 17" fill="none" stroke="#5E8262" stroke-width="3" stroke-linecap="round"/><g fill="#C2352F" stroke="#8E2320" stroke-width="1.2"><path d="M24 20C14 24 6 18 7 11 9 4 20 3 24 10z"/><path d="M24 20c10 4 18-2 17-9-2-7-13-8-17-1z"/><path d="M24 17c-11 0-14 8-9 13 5 4 14 4 18 0 5-5 2-13-9-13z"/></g><circle cx="24" cy="18" r="4.5" fill="#33261F"/>' + around(8, function (n) { return '<circle transform="rotate(' + n + ' 24 18)" cx="24" cy="11.3" r="1" fill="#33261F"/>'; }),
    flag: '<path d="M8 5v40" stroke="#6B3F25" stroke-width="3" stroke-linecap="round"/><path d="M10 7c10-4 18 4 33 0v22c-15 4-23-4-33 0z" fill="#FFF9EF"/><g fill="none" stroke="#B8333A" stroke-width="3.1"><path d="M10 8.600c10-4 18 4 33 0M10 14.900c10-4 18 4 33 0M10 21.200c10-4 18 4 33 0M10 27.500c10-4 18 4 33 0"/></g><path d="M10 7c5-2 9.5-1 14 0v12c-4.5-1-9-2-14 0z" fill="#33507E"/><g fill="#FFF9EF"><circle cx="13" cy="9.6" r="1"/><circle cx="17" cy="9.2" r="1"/><circle cx="21" cy="9.7" r="1"/><circle cx="15" cy="12.8" r="1"/><circle cx="19" cy="12.9" r="1"/><circle cx="13" cy="16" r="1"/><circle cx="17" cy="15.9" r="1"/><circle cx="21" cy="16.3" r="1"/></g>',
    star: '<path d="' + STAR + '" fill="#33507E"/><path transform="translate(9.6 9.2) scale(.6)" d="' + STAR + '" fill="#FFF9EF"/>',
    fireworks: around(12, function (n) { return '<path transform="rotate(' + n + ' 24 24)" d="M24 17V' + (n % 60 ? 9 : 4) + '" stroke="' + (n % 60 ? "#33507E" : "#B8333A") + '" stroke-width="3" stroke-linecap="round"/><circle transform="rotate(' + n + ' 24 24)" cx="24" cy="' + (n % 60 ? 4.6 : 12) + '" r="' + (n % 60 ? 1.8 : 0) + '" fill="#D9A441"/>'; }) + '<circle cx="24" cy="24" r="3.5" fill="#D9A441"/>',
    nova: around(12, function (n) { return '<path transform="rotate(' + n + ' 24 24)" d="M24 1.500l2.8 9h-5.600z" fill="' + (n % 60 ? "#D9A441" : "#B8333A") + '"/>'; }) + '<path transform="translate(6.6 6.6) scale(.725)" d="' + STAR + '" fill="#2F6B45"/>',
    hat: '<path d="M13 8h22l-2 25H15z" fill="#5C5049"/><path d="M14.5 25h19l-.7 8H15.200z" fill="#B8333A"/><path d="M5 33h38v4c0 2-2 3-4 3H9c-2 0-4-1-4-3z" fill="#5C5049"/>',
    dove: '<path d="M4 25c7 1 11-1 14-5L10 6c9 1 16 6 19 13 3-3 8-4 11-1l5 3-6 2c-1 11-10 17-22 15C10 37 5 32 4 25z" fill="#FFFDF8" stroke="#6E86A0" stroke-width="1.8" stroke-linejoin="round"/><circle cx="37.5" cy="19.7" r="1.3" fill="#43291D"/><path d="M44 21c-1 7-3 10-7 14" fill="none" stroke="#5E8262" stroke-width="2" stroke-linecap="round"/><path d="M43 26c4 0 4 4 2 5-3 0-3-3-2-5zM41 29c-4-1-5 3-3 4 3 1 4-2 3-4zM39 33c4 1 3 5 1 5-3-1-3-3-1-5z" fill="#5E8262"/>',
    tie: '<path d="M18 4h12l3 7-5 5h-8l-5-5z" fill="#2A5A75"/><path d="M20 16h8l6 21-10 8-10-8z" fill="#3F7390"/><path d="M18.5 23l13-5M16.8 30l16-6.500M15 37l19-8" stroke="#E7C27C" stroke-width="2.6" fill="none"/>',
    hammer: '<path d="M22 18h6l2 26h-10z" fill="#C98B40"/><path d="M9 7h20c6 0 10 3 12 8-5-2-8-1-10 3H17v-2H9z" fill="#5E6B73"/><path d="M5 5h6v13H5z" fill="#46525A"/>',
    basket: '<path d="M11 22C11 2 37 2 37 22" fill="none" stroke="#8E5A2C" stroke-width="3.5"/><path d="M5 21h38l-4 22H9z" fill="#C98B40"/><path d="M8 28h32M9 35h30M17 22l2 20M31 22l-2 20" stroke="#8E5A2C" stroke-width="2" fill="none"/><path d="M4 19h40v6c-4 5-7 5-10 0-3 5-7 5-10 0-3 5-7 5-10 0-3 5-6 5-10 0z" fill="#B8333A"/><g fill="#FFF9EF"><circle cx="9" cy="23" r="1.5"/><circle cx="19" cy="23" r="1.5"/><circle cx="29" cy="23" r="1.5"/><circle cx="39" cy="23" r="1.5"/></g>',
    lantern: '<path d="M23 13c-1-5 1-8 5-9" fill="none" stroke="#4C6044" stroke-width="4" stroke-linecap="round"/><path d="M24 12c5-3 20-2 20 15S32 44 24 43C16 44 4 44 4 27S19 9 24 12z" fill="#DD7424"/><path d="M17 12c-6 8-6 24 0 31M31 12c6 8 6 24 0 31" fill="none" stroke="#B9571A" stroke-width="2"/><g fill="#FFDF8A"><path d="M11 25l5-7 4 7zM28 25l4-7 5 7z"/><path d="M22 29h4l-2-4z"/><path d="M10 31c3 2 5 1 7 1l2 3 3-3h4l3 3 2-3c2 0 4 1 7-1-2 6-7 9-14 9s-12-3-14-9z"/></g>',
    bat: '<path d="M24 16l-3-5v7C14 9 6 10 1 15c5 1 7 5 6 11 4-3 8-2 9 3 3-2 6-1 8 5 2-6 5-7 8-5 1-5 5-6 9-3-1-6 1-10 6-11-5-5-13-6-20 3v-7z" fill="#4E3761"/><circle cx="22" cy="20.5" r="1.1" fill="#FFDF8A"/><circle cx="26" cy="20.5" r="1.1" fill="#FFDF8A"/>',
    ghost: '<path d="M24 4c10 0 15 8 15 18v21l-5-4-5 4-5-4-5 4-5-4-5 4V22C9 12 14 4 24 4z" fill="#FFFDF8" stroke="#8E7BA0" stroke-width="1.8" stroke-linejoin="round"/><circle cx="18.5" cy="19" r="2.5" fill="#43291D"/><circle cx="29.5" cy="19" r="2.5" fill="#43291D"/><ellipse cx="24" cy="27" rx="3" ry="4" fill="#43291D"/>',
    corn: '<path d="M24 4c3 0 5 4 7 9H17c2-5 4-9 7-9z" fill="#FFFDF8" stroke="#C9A985"/><path d="M17 13h14l5 15H12z" fill="#EC8F2E"/><path d="M12 28h24c2 6 4 10 2 13-1 3-27 3-28 0-2-3 0-7 2-13z" fill="#F2CB55"/>',
    turkey: '<g transform="translate(2.9 4) scale(.88)">' + [-78, -52, -26, 0, 26, 52, 78].map(function (n, i) { return '<path transform="rotate(' + n + ' 24 32)" d="M24 31c-7-9-7-20 0-27 7 7 7 18 0 27z" fill="' + ["#B5562A", "#D9973B", "#8C7A3F", "#A8401F", "#8C7A3F", "#D9973B", "#B5562A"][i] + '"/>'; }).join("") + '<path d="M24 19c4 0 5 3 5 6 5 3 7 7 7 10 0 6-5 9-12 9s-12-3-12-9c0-3 2-7 7-10 0-3 1-6 5-6z" fill="#7A4524"/><circle cx="21.8" cy="24" r="1.3" fill="#FFF9EF"/><circle cx="26.2" cy="24" r="1.3" fill="#FFF9EF"/><path d="M22 27h4l-2 3.500z" fill="#E9A23B"/><path d="M25 30c3 1 2 6 0 6s-2-4 0-6z" fill="#C2352F"/></g>',
    maple: '<path d="M24 3l4 8 5-3-1 9 8-3-2 5 6 4-9 6 1 5-10-2v14h-4V32l-10 2 1-5-9-6 6-4-2-5 8 3-1-9 5 3z" fill="#C2562A"/>',
    pie: '<path d="M4 20c8-9 32-9 40 0L24 44z" fill="#D9803A"/><path d="M3 20c0-3 2-4 4-3 1-4 5-4 6-2 2-3 6-3 7-1 2-2 6-2 8 0 2-2 6-1 7 1 2-2 6-1 6 2 3-1 4 1 4 3-1 3-4 3-6 1-2 3-6 2-7 0-2 2-5 2-7 0-2 2-5 2-7 0-2 2-5 2-7 0-2 2-6 2-8-1z" fill="#E7B66C" stroke="#B9814A" stroke-width="1.2"/><path d="M18 26c0-4 5-5 6-2 3-1 6 1 5 4 1 3-10 3-11-2z" fill="#FFFDF8"/>',
    sunflower: around(12, function (n) { return '<ellipse transform="rotate(' + n + ' 24 24)" cx="24" cy="9" rx="4.3" ry="8" fill="#E9B23B" stroke="#B98320"/>'; }) + '<circle cx="24" cy="24" r="9.5" fill="#6B3F25"/><circle cx="24" cy="24" r="5" fill="#8E5A2C"/>',
    cane: '<path d="M17 43V16a9 9 0 0 1 18 0v3" fill="none" stroke="#C9A985" stroke-width="10" stroke-linecap="round"/><path d="M17 43V16a9 9 0 0 1 18 0v3" fill="none" stroke="#FFFDF8" stroke-width="7.5" stroke-linecap="round"/><path d="M17 43V16a9 9 0 0 1 18 0v3" fill="none" stroke="#AE2F2A" stroke-width="7.5" stroke-dasharray="5 5"/>',
    clock: '<circle cx="24" cy="24" r="20" fill="#E3B24A"/><circle cx="24" cy="24" r="16" fill="#FFFDF8"/>' + around(12, function (n) { return '<path transform="rotate(' + n + ' 24 24)" d="M24 11v2.5" stroke="#43291D" stroke-width="1.8"/>'; }) + '<path d="M24 24V13M24 24l-2.5-7.5" stroke="#43291D" stroke-width="2.6" stroke-linecap="round"/>',
    sparkle: '<path d="M24 3c2 14 7 19 21 21-14 2-19 7-21 21-2-14-7-19-21-21C17 22 22 17 24 3z" fill="#E3B24A"/>'
  };
  // What a screen reader calls them, where that's more than the short name
  var CALLED = { cane: "Candy cane", letter: "Love letter", pot: "Pot of gold", egg: "Easter egg", nova: "Bursting star", hat: "Top hat", tie: "Necktie", basket: "Picnic basket",
    lantern: "Jack-o’-lantern", corn: "Candy corn", maple: "Maple leaf", pie: "Pumpkin pie", star: "Blue star" };
  window.holidayArtName = function (name) { return CALLED[name] || name.charAt(0).toUpperCase() + name.slice(1); };
  window.holidayArt = function (name) { return ART[name] || ""; };

  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function easter(year) { // the usual sum for the western churches' date
    var a = year % 19, b = Math.floor(year / 100), c = year % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
    var l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
    return new Date(year, Math.floor(n / 31) - 1, n % 31 + 1, 12);
  }
  function dateOf(on, year) {
    if (on === "easter") return easter(year);
    var parts = /^(\d\d)-(\d\d)$/.exec(on);
    if (parts) return new Date(year, parts[1] - 1, +parts[2], 12);
    parts = on.split(" ");
    var last = parts[2] === "last", day = last ? new Date(year, +parts[0], 0, 12) : new Date(year, parts[0] - 1, 1, 12);
    while (day.getDay() !== DAYS.indexOf(parts[1])) day.setDate(day.getDate() + (last ? -1 : 1));
    if (!last) day.setDate(day.getDate() + 7 * (parts[2] - 1));
    return day;
  }
  window.holidayDate = dateOf; // for the shop: "05 Sunday 2", "02-14" or "easter" in a year
  // The holiday a day belongs to, or null. today: true on the day itself. The nearest one wins.
  window.holidayOn = function (d) {
    var noon = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12), best = null, wait = 99;
    window.HOLIDAYS.forEach(function (h) {
      var left = Math.round((dateOf(h.on, d.getFullYear()) - noon) / 86400000);
      if (left >= 0 && left <= h.early && left < wait) { best = h; wait = left; }
    });
    if (!best) return null;
    var found = { today: wait === 0 };
    Object.keys(best).forEach(function (k) { found[k] = best[k]; });
    return found;
  };
  // What there is to decorate on a day, for decorate.html: its scene in decorate-scenes.js, its name, and its picture in the menu.
  window.craftOn = function (d) {
    var holiday = window.holidayOn(d), look = holiday && holiday.look;
    if (window.isChristmasSeason(d)) return { scene: "tree", name: "Trim the Tree", picture: "tree" };
    if (look === "easter") return { scene: "egg", name: "Decorate an Egg", picture: "egg" };
    if (look === "halloween") return { scene: "pumpkin", name: "Carve a Pumpkin", picture: "pumpkin" };
    if (d.getMonth() === 0) return { scene: "snowman", name: "Build a Snowman", picture: "snowman" };
    return { scene: "cake", name: "Decorate a Cake", picture: "cake" };
  };
  // The hunt in Hide and Seek on a day, or null. Christmas Eve and Christmas Day have candy canes.
  window.huntOn = function (d) {
    var christmas = window.isChristmasSeason(d), holiday = window.holidayOn(d);
    if (christmas && d.getMonth() === 11 && (d.getDate() === 24 || d.getDate() === 25)) return ["Candy Cane Hunt", "cane", "candy canes", "🍭"];
    return holiday && holiday.hunt || null;
  };
})();
