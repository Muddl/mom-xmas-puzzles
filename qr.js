// Draws a QR code, for a camera on another device: qr(text) gives rows of true and false, or null if the text is too long.
// It does only what move.html needs: plain bytes, the lightest error correction, and up to version 15 (77 squares across, 520 letters).
// Bigger codes fit more, but their squares get so small on a phone's screen that Apple's own reader missed some of them from 20 cm away,
// in tests/devices. The numbers come from the QR standard, ISO/IEC 18004.
window.qr = function (text) {
  "use strict";
  var EXTRA = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22]; // correction bytes in a block
  var BLOCKS = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6];
  var bytes = [].slice.call(new TextEncoder().encode(text)), version = 0, size, total, room;
  // How many squares are left for data once the fixed patterns are in, in bytes.
  function space(v) {
    var n = (16 * v + 128) * v + 64, marks = v > 1 ? Math.floor(v / 7) + 2 : 0;
    if (marks) n -= (25 * marks - 10) * marks - 55;
    if (v > 6) n -= 36;
    return Math.floor(n / 8);
  }
  do {
    if (++version >= EXTRA.length) return null;
    total = space(version);
    room = total - EXTRA[version] * BLOCKS[version];
  } while (bytes.length + (version < 10 ? 2 : 3) > room);
  size = version * 4 + 17;

  // ---- The data: what kind it is, how long, the bytes, then padding ----
  var bits = [];
  function add(value, many) { for (var i = many - 1; i >= 0; i--) bits.push(value >> i & 1); }
  add(4, 4);
  add(bytes.length, version < 10 ? 8 : 16);
  bytes.forEach(function (b) { add(b, 8); });
  add(0, Math.min(4, room * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  for (var pad = 236; bits.length < room * 8; pad ^= 236 ^ 17) add(pad, 8);
  var data = [], i, j;
  for (i = 0; i < room; i++) data.push(parseInt(bits.slice(i * 8, i * 8 + 8).join(""), 2));

  // ---- The error correction (Reed and Solomon's) ----
  function times(a, b) {
    var out = 0;
    for (var k = 7; k >= 0; k--) { out = out << 1 ^ (out >> 7) * 285; out ^= (b >> k & 1) * a; }
    return out;
  }
  var degree = EXTRA[version], divisor = [], root = 1;
  for (i = 0; i < degree; i++) divisor.push(i === degree - 1 ? 1 : 0);
  for (i = 0; i < degree; i++) {
    for (j = 0; j < degree; j++) divisor[j] = times(divisor[j], root) ^ (divisor[j + 1] || 0);
    root = times(root, 2);
  }
  function correction(block) {
    var left = divisor.map(function () { return 0; });
    block.forEach(function (b) {
      var factor = b ^ left.shift();
      left.push(0);
      divisor.forEach(function (d, k) { left[k] ^= times(d, factor); });
    });
    return left;
  }
  // Blocks are cut one after another, then sent a byte from each in turn. The later ones can be a byte longer.
  var many = BLOCKS[version], short = Math.floor(room / many), shorter = many - room % many, blocks = [], ends, sent = [], from = 0;
  for (i = 0; i < many; i++) blocks.push(data.slice(from, from += short + (i < shorter ? 0 : 1)));
  ends = blocks.map(correction);
  for (i = 0; i <= short; i++) blocks.forEach(function (b) { if (i < b.length) sent.push(b[i]); });
  for (i = 0; i < degree; i++) ends.forEach(function (b) { sent.push(b[i]); });

  // ---- The fixed patterns ----
  var dark = [], fixed = [];
  for (i = 0; i < size; i++) { dark.push([]); fixed.push([]); for (j = 0; j < size; j++) { dark[i].push(false); fixed[i].push(false); } }
  function set(x, y, on) { if (x >= 0 && y >= 0 && x < size && y < size) { dark[y][x] = !!on; fixed[y][x] = true; } }
  for (i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (at) { // the three big corners
    for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
      var far = Math.max(Math.abs(dx), Math.abs(dy));
      set(at[0] + dx, at[1] + dy, far !== 2 && far !== 4);
    }
  });
  if (version > 1) { // the smaller squares
    var count = Math.floor(version / 7) + 2, step = Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2, places = [6];
    for (i = 0; i < count - 1; i++) places.splice(1, 0, size - 7 - i * step);
    places.forEach(function (x, a) {
      places.forEach(function (y, b) {
        if ((!a && !b) || (!a && b === count - 1) || (a === count - 1 && !b)) return;
        for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      });
    });
  }
  function about(mask) { // says which mask is on, twice
    var value = 1 << 3 | mask, rest = value, k; // 1 is the lightest correction
    for (k = 0; k < 10; k++) rest = rest << 1 ^ (rest >> 9) * 1335;
    var all = (value << 10 | rest) ^ 21522;
    function on(n) { return all >> n & 1; }
    for (k = 0; k <= 5; k++) set(8, k, on(k));
    set(8, 7, on(6)); set(8, 8, on(7)); set(7, 8, on(8));
    for (k = 9; k < 15; k++) set(14 - k, 8, on(k));
    for (k = 0; k < 8; k++) set(size - 1 - k, 8, on(k));
    for (k = 8; k < 15; k++) set(8, size - 15 + k, on(k));
    set(8, size - 8, true);
  }
  about(0);
  if (version > 6) {
    var rest = version;
    for (i = 0; i < 12; i++) rest = rest << 1 ^ (rest >> 11) * 7973;
    var say = version << 12 | rest;
    for (i = 0; i < 18; i++) { var a = size - 11 + i % 3, b = Math.floor(i / 3); set(a, b, say >> i & 1); set(b, a, say >> i & 1); }
  }

  // ---- The data, up and down in pairs of columns from the right ----
  var n = 0;
  for (var right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (var v = 0; v < size; v++) for (j = 0; j < 2; j++) {
      var x = right - j, y = (right + 1 & 2) === 0 ? size - 1 - v : v;
      if (fixed[y][x] || n >= sent.length * 8) continue;
      dark[y][x] = !!(sent[n >> 3] >> 7 - (n & 7) & 1);
      n++;
    }
  }

  // ---- Of eight ways to mix the squares, the one that's easiest for a camera ----
  var MASKS = [
    function (x, y) { return (x + y) % 2; }, function (x, y) { return y % 2; }, function (x) { return x % 3; }, function (x, y) { return (x + y) % 3; },
    function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2; }, function (x, y) { return x * y % 2 + x * y % 3; },
    function (x, y) { return (x * y % 2 + x * y % 3) % 2; }, function (x, y) { return ((x + y) % 2 + x * y % 3) % 2; }];
  function mix(mask) { for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) if (!fixed[y][x] && !MASKS[mask](x, y)) dark[y][x] = !dark[y][x]; }
  function trouble() {
    var bad = 0, on = 0, y, x;
    function line(get) {
      var run = 0, was = null, all = "";
      for (var k = 0; k < size; k++) {
        var now = get(k);
        run = now === was ? run + 1 : 1;
        was = now;
        if (run === 5) bad += 3; else if (run > 5) bad++;
        all += now ? 1 : 0;
      }
      ["10111010000", "00001011101"].forEach(function (p) { for (var f = all.indexOf(p); f >= 0; f = all.indexOf(p, f + 1)) bad += 40; }); // looks like a corner
    }
    for (y = 0; y < size; y++) { line(function (k) { return dark[y][k]; }); line(function (k) { return dark[k][y]; }); }
    for (y = 0; y < size; y++) for (x = 0; x < size; x++) {
      if (dark[y][x]) on++;
      if (y && x && dark[y][x] === dark[y - 1][x] && dark[y][x] === dark[y][x - 1] && dark[y][x] === dark[y - 1][x - 1]) bad += 3;
    }
    return bad + Math.floor(Math.abs(on * 20 - size * size * 10) / (size * size)) * 10;
  }
  var best = 0, least = Infinity;
  for (i = 0; i < 8; i++) {
    mix(i);
    about(i);
    var score = trouble();
    if (score < least) { least = score; best = i; }
    mix(i); // and off again
  }
  mix(best);
  about(best);
  return dark;
};
