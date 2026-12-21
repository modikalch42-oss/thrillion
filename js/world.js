/* Thrillion world: the way out of the cave, in the order Plato gives it (Republic VII, 514a to 516b).
   One unit is one metre. Heights, colours and light are all functions of the distance walked;
   the scenery is built once from them, as five sheets of cut paper that slide past each other. */
var WORLD = (function () {
  "use strict";
  var H = SHAPES, S = H.S, hex = H.hex;
  var MOUTH = THR.MOUTH, FIRE = -34, END = 8700, START = -760;
  var LAKE = { a: 3792, b: 4668, line: 462, deck: 471 };

  /* ---------------------------------------------------------------- numbers along the way */
  function key(K, x) {
    var n = K.length, i = 0;
    if (x <= K[0][0]) return K[0][1];
    if (x >= K[n - 1][0]) return K[n - 1][1];
    while (x > K[i + 1][0]) i++;
    var a = K[i], b = K[i + 1], t = (x - a[0]) / (b[0] - a[0]); t = t * t * (3 - 2 * t);
    if (typeof a[1] === "number") return a[1] + (b[1] - a[1]) * t;
    var o = []; for (i = 0; i < a[1].length; i++) o.push(a[1][i] + (b[1][i] - a[1][i]) * t); return o;
  }
  function hash(i, s) { var h = Math.imul((i | 0) ^ (s * 7919 | 0), 374761393); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function n1(x, s) { var i = Math.floor(x), f = x - i; f = f * f * (3 - 2 * f); return hash(i, s) * (1 - f) + hash(i + 1, s) * f; }
  function f1(x, s) { return n1(x, s) * 0.58 + n1(x * 2.13 + 9, s + 1) * 0.28 + n1(x * 4.7 + 4, s + 2) * 0.14; }
  function ramp(x, a, b) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function spikes(x, cell, s, pow) {
    var i = Math.floor(x / cell), b = 0;
    for (var j = i - 1; j <= i + 1; j++) { var c = (j + 0.5 + (hash(j, s) - 0.5) * 0.6) * cell, w = cell * (0.32 + hash(j, s + 3) * 0.36), u = Math.abs(x - c) / w; if (u < 1) b = Math.max(b, Math.pow(1 - u, pow || 1.7) * (0.25 + 0.75 * hash(j, s + 5))); }
    return b;
  }

  var RISE = [[-900, 0], [280, 0], [420, 8], [1180, 292], [1480, 316], [1800, 296], [2080, 318], [2640, 440], [2960, 520], [3160, 520], [3500, 496], [3760, 472], [3800, 471], [4660, 471], [4780, 478], [5160, 500], [5560, 508], [6480, 690], [6800, 722], [7000, 726], [7400, 742], [8000, 790], [9000, 850]];
  var ROUGH = [[-900, 1.2], [240, 1.2], [440, 9], [1080, 9], [1300, 5], [2080, 5], [2500, 7], [2860, 3], [3080, 1.6], [3700, 1.4], [3790, 0], [4670, 0], [4760, 1.4], [5600, 2.4], [6400, 3.6], [6800, 1.4], [9000, 1]];
  function smooth(x) { return key(RISE, x); }
  function floorAt(x) { return key(RISE, x) + (f1(x / 46, 3) - 0.5) * 2 * key(ROUGH, x) + (n1(x / 11, 8) - 0.5) * 0.24 * key(ROUGH, x); }
  /** The ground itself, which dips under the lake while the path crosses on a bridge. */
  function ground(x) { var y = floorAt(x); if (x > LAKE.a && x < LAKE.b) y -= 190 * ramp(x, LAKE.a - 4, LAKE.a + 110) * (1 - ramp(x, LAKE.b - 110, LAKE.b + 4)); return y; }

  /* ---------------------------------------------------------------- light and air
     Sky top, middle and foot; haze between the sheets; ambient light; light on the cut edges. */
  function hx(a) { return a.split(" ").map(function (h) { return h[0] === "#" ? hex(h).slice(0, 3) : +h; }).reduce(function (o, v) { return o.concat(v); }, []); }
  var AIR = [
    [-400, "#14070e #431616 #6d2a16 #5c2418 .36 .27 .30 .10 .05 .06"], [180, "#14070e #431616 #6d2a16 #5c2418 .36 .27 .30 .10 .05 .06"],
    [520, "#140a1a #45193a #8a3438 #63283c .36 .28 .36 .20 .08 .12"], [1000, "#0d0a20 #2f1c50 #64387c #47295f .34 .30 .44 .20 .12 .34"],
    [1500, "#040a1e #0f2552 #23558a #1a3d74 .32 .36 .50 .10 .26 .46"], [2050, "#05131f #13425a #2f8496 #1f5f70 .34 .42 .50 .14 .42 .46"],
    [2450, "#16262f #4a747c #a5c4b0 #78a09c .50 .55 .58 .55 .62 .50"], [2820, "#5c7274 #bccbb0 #f6ebc4 #d6d8b6 .62 .60 .58 .95 .90 .66"],
    [3050, "#a5d3c0 #eef0c8 #fff6da #eeedc4 .98 .95 .88 1.0 .95 .70"], [3400, "#57ad9c #c3dd98 #fbeeb0 #b9d58e .96 .98 .86 .75 .78 .34"],
    [3860, "#3787c0 #9accdf #fbe0c4 #b4d2da .98 .97 .98 .72 .66 .55"], [4560, "#2f78bf #a4c4e6 #ffd8b8 #bccfe2 1.0 .97 .96 .72 .62 .52"],
    [5050, "#2673cc #83c2ec #fff2c4 #b8dfe2 1.04 1.0 .94 .62 .56 .36"], [5480, "#5560b4 #ea9a80 #ffd48c #dc9684 .92 .80 .78 1.0 .62 .36"],
    [5860, "#161c56 #53428f #d0708c #654c8c .56 .48 .66 .82 .40 .46"], [6180, "#03071c #0c1b4e #274b8e #1a3068 .34 .40 .62 .32 .44 .90"],
    [6480, "#081036 #2c2f72 #a85e74 #45407c .42 .42 .62 .60 .44 .62"], [6780, "#4a5cae #f0906a #ffd07c #e89a74 .84 .72 .70 1.0 .62 .36"],
    [7000, "#6fa6da #ffc474 #fff0b4 #ffd088 1.0 .90 .78 1.0 .84 .50"], [7700, "#ffdf98 #fff0c4 #fffbe8 #ffefc0 1.06 1.0 .90 1.0 .92 .66"]
  ].map(function (r) { return [r[0], hx(r[1])]; });
  function air(x) {
    var v = key(AIR, x);
    return { top: v.slice(0, 3), mid: v.slice(3, 6), bot: v.slice(6, 9), haze: v.slice(9, 12), amb: v.slice(12, 15), rim: v.slice(15, 18),
      wall: 1 - ramp(x, 2760, 3040), stars: ramp(x, 5700, 6120) * (1 - ramp(x, 6480, 6820)), moon: ramp(x, 5800, 6060) * (1 - ramp(x, 6420, 6680)),
      sun: ramp(x, 6560, 6900), truth: ramp(x, 3030, 4900), bright: (v[3] * 0.3 + v[4] * 0.6 + v[5] * 0.1) };
  }

  /* ---------------------------------------------------------------- the sheets */
  var LAYERS = [
    { p: 0.12, fog: 0.74, step: 3 }, { p: 0.28, fog: 0.5, step: 3 }, { p: 0.52, fog: 0.27, step: 3 }, { p: 1, fog: 0, step: 2.4 }, { p: 1.55, fog: 0, step: 4 }
  ];
  //              height of the floor above the path, and how much it varies, for the three far sheets
  var LOW = [
    [[[-900, -4], [120, 4], [420, 34], [2900, 44], [3060, 64], [3600, 70], [3800, 20], [4650, 20], [4900, 54], [5600, 60], [6400, 40], [6900, 8], [9000, -20]], [[-900, 8], [420, 74], [2900, 74], [3060, 46], [3600, 46], [3800, 34], [4650, 40], [4900, 104], [5600, 90], [6400, 60], [6900, 26], [9000, 12]], 58],
    [[[-900, -8], [160, -2], [420, 18], [2900, 20], [3060, 34], [3600, 34], [3830, -26], [4600, -26], [4860, 26], [5600, 30], [6400, 22], [6900, -4], [9000, -20]], [[-900, 5], [420, 54], [2900, 50], [3060, 30], [3600, 30], [3830, 8], [4600, 8], [4860, 44], [5600, 46], [6400, 34], [6900, 16], [9000, 10]], 46],
    [[[-900, -6], [200, -4], [420, 2], [2900, 2], [3060, 10], [3600, 6], [3800, -40], [4640, -40], [4820, 4], [5600, 6], [6400, 2], [6900, -12], [9000, -20]], [[-900, 5], [420, 40], [2900, 34], [3060, 18], [3600, 18], [3800, 4], [4640, 4], [4820, 20], [5600, 22], [6400, 18], [6900, 8], [9000, 6]], 34]
  ];
  function low(l, lx) {
    var L = LAYERS[l], X = lx / L.p, D = LOW[l], b = smooth(X) * L.p + key(D[0], X), a = key(D[1], X), y = b + a * f1(lx / D[2], 20 + l * 7), cave = 1 - ramp(X, 2700, 3050);
    if (cave > 0 && X > 200) y += spikes(lx, 26 + l * 7, 40 + l, 1.9) * 46 * cave * ramp(X, 240, 600);
    if (X > 4800 && X < 5700 && l === 0) y += spikes(lx, 48, 71, 1.15) * 40 * ramp(X, 4800, 5000) * (1 - ramp(X, 5500, 5700));
    return y;
  }
  var ROOF = [
    [[-900, 330], [160, 320], [460, 216], [2000, 190], [2700, 206], [3040, 232]], [[-900, 340], [160, 332], [460, 238], [2000, 212], [2700, 226], [3040, 240]],
    [[-900, 352], [160, 344], [460, 262], [2000, 236], [2700, 246], [3040, 250]], [[-900, 356], [160, 350], [480, 296], [1200, 268], [2000, 262], [2700, 262], [3000, 232], [3046, 206]]
  ];
  var HANG = [[-900, 10], [200, 14], [520, 40], [1200, 84], [2050, 88], [2500, 50], [3000, 18]];
  function roof(l, lx) {
    var L = LAYERS[l], X = lx / L.p, y = smooth(X) * L.p + key(ROOF[l], X), h = key(HANG, X);
    return y - f1(lx / (40 + l * 8), 50 + l * 3) * 34 - spikes(lx, 22 + l * 9, 60 + l * 5, 1.8) * h * (0.7 + l * 0.12);
  }
  var EDGE = 3046;

  //            tops of the paper, sheet by sheet, and how each darkens downwards
  var TOPS = [
    [[-400, "#6a4038"], [1000, "#5c4668"], [1600, "#3d5f88"], [2300, "#5f8a88"], [2950, "#a9ae90"], [3100, "#6aa88a"], [3600, "#5f9a80"], [3850, "#8fa6c4"], [4600, "#94a4c8"], [4900, "#8aa8bc"], [5450, "#a87f94"], [5900, "#5a5690"], [6300, "#2f4078"], [6700, "#a8708a"], [7000, "#e6a86c"], [7800, "#ffe2a0"]],
    [[-400, "#5a3430"], [1000, "#4a3556"], [1600, "#2c4a70"], [2300, "#4a7274"], [2950, "#8a8f74"], [3100, "#4f9162"], [3600, "#4a8458"], [3850, "#6f92a0"], [4600, "#7c94a0"], [4900, "#86b060"], [5450, "#a87a5c"], [5900, "#4a4478"], [6300, "#253566"], [6700, "#8f5a72"], [7000, "#d08c50"], [7800, "#ffd88c"]],
    [[-400, "#4a2a2a"], [1000, "#3b2946"], [1600, "#1f3658"], [2300, "#355658"], [2950, "#6a6c54"], [3100, "#3a7748"], [3600, "#3a6d40"], [3850, "#5a8068"], [4600, "#5e7f60"], [4900, "#6a9c40"], [5450, "#8a6444"], [5900, "#3a3562"], [6300, "#1c2a54"], [6700, "#704660"], [7000, "#b06f3a"], [7800, "#f8c670"]],
    [[-400, "#5a342c"], [600, "#54303a"], [1000, "#422c4c"], [1600, "#24344f"], [2300, "#30484c"], [2950, "#6e6650"], [3090, "#5c8a3a"], [3600, "#517a34"], [3780, "#b09a68"], [4690, "#b09a68"], [4860, "#6f9e36"], [5450, "#7d7a34"], [5900, "#343a56"], [6300, "#1d3048"], [6700, "#6a5046"], [7000, "#b07a36"], [7800, "#f0c068"]],
    [[-400, "#120a0e"], [1500, "#070b16"], [2700, "#141a1c"], [3200, "#17301f"], [4700, "#1a3a2a"], [5300, "#1f3a18"], [6200, "#060b1c"], [6900, "#4a2818"], [7800, "#b07a3a"]]
  ].map(function (a) { return a.map(function (r) { return [r[0], hex(r[1]).slice(0, 3)]; }); });
  function top(l, X) { return key(TOPS[l], X); }

  var BAKED = [], LIGHTS = [], WORMS = [];

  /** One cut edge of paper, from x0 to x1: a soft shadow behind it, the lit edge, then the sheet. */
  function strip(m, l, x0, x1, f, up, shadow) {
    var L = LAYERS[l], st = L.step, n = Math.max(1, Math.round((x1 - x0) / st)), i, rows = 7, w = l === 4 ? 1 : 2.2 - l * 0.15, b0 = m.n;
    for (i = 0; i <= n; i++) {
      var x = x0 + (x1 - x0) * i / n, y = f(x), d = (f(x + 1) - f(x - 1)) / 2, q = Math.sqrt(1 + d * d), nx = -d / q * up, ny = up / q, X = x / L.p, c = top(l, X);
      var hi = H.col(c, 1.12), md = H.col(c, 0.94), dn = H.col(c, 0.6), dk = H.col(c, 0.34), sh = up > 0 ? 13 : 17, s0 = GL.pack(0.03, 0.01, 0.04, 0), s1 = GL.pack(0.03, 0.01, 0.04, shadow);
      m.v(x, y + up * sh, 0, 0, 0, s0); m.v(x, y, 0, 0, 0, s1);
      m.v(x, y, nx, ny, 1, hi); m.v(x - nx * w * 0.6, y - ny * w, nx, ny, 0, md); m.v(x, y - up * 22, 0, 0, 0, dn); m.v(x, y - up * 80, 0, 0, 0, dk); m.v(x, y - up * 900, 0, 0, 0, dk);
    }
    for (var r = 0; r < rows - 1; r++) {
      if (r === 1 || (r === 0 && !shadow)) continue;
      for (i = 0; i < n; i++) { var a = b0 + i * rows + r, b = a + rows; m.q(a, b, b + 1, a + 1); }
    }
  }

  /* ---------------------------------------------------------------- scenery */
  function rng(s) { return THR.rng(s); }
  function crystal(m, e, x, y, s, a, c, glow) {
    var ux = Math.sin(a), uy = Math.cos(a), px = uy, py = -ux, h = s, w = s * 0.24, P = function (l, k) { return [x + ux * l + px * k, y + uy * l + py * k]; };
    var A = P(-3, -w * 0.7), B = P(h * 0.76, -w), T = P(h, -w * 0.1), C = P(h * 0.7, w), D = P(-3, w * 0.7), M0 = P(-3, w * 0.05), M1 = P(h * 0.72, w * 0.1);
    var dk = GL.pack(c[0] * 0.42, c[1] * 0.42, c[2] * 0.5, 1), md = GL.pack(c[0] * 0.75, c[1] * 0.75, c[2] * 0.8, 1), lt = GL.pack(Math.min(1, c[0] * 1.05 + 0.12), Math.min(1, c[1] * 1.05 + 0.12), Math.min(1, c[2] * 1.05 + 0.12), 1);
    var q = function (M, p, cc) { var i = M.v(p[0][0], p[0][1], 0, 0, 0, cc[0]); for (var k = 1; k < p.length; k++) M.v(p[k][0], p[k][1], 0, 0, 0, cc[k]); for (k = 1; k < p.length - 1; k++) M.t(i, i + k, i + k + 1); };
    q(e, [D, C, M1, M0], [dk, dk, md, dk]); q(e, [M0, M1, B, A], [dk, md, lt, md]); q(e, [M1, C, T], [md, dk, lt]); q(e, [M1, T, B], [md, lt, lt]);
  }
  function shroom(m, e, x, y, s, c, r) {
    var b = (r() - 0.5) * 5 * s; H.ribbon(m, [[x, y - 2], [x + b * 0.2, y + 9 * s], [x + b, y + 19 * s]], [1.7 * s, 1.1 * s, 1.2 * s], [0.62, 0.56, 0.66], 0.6);
    var cx = x + b, cy = y + 18 * s, C = [c[0], c[1], c[2]];
    H.poly(e, [cx - 9 * s, cy, cx - 7.6 * s, cy + 4.4 * s, cx - 4 * s, cy + 7.8 * s, cx, cy + 9 * s, cx + 4 * s, cy + 7.8 * s, cx + 7.6 * s, cy + 4.4 * s, cx + 9 * s, cy, cx + 5 * s, cy - 1.3 * s, cx, cy - 1.8 * s, cx - 5 * s, cy - 1.3 * s], [C[0] * 0.55, C[1] * 0.55, C[2] * 0.6], 0.6);
    H.disc(e, cx, cy - 0.7 * s, 7.6 * s, 1.3 * s, [C[0] * 1.1, C[1] * 1.1, C[2] * 1.1], 0.3, 14); for (var i = 0; i < 4; i++) H.disc(e, cx + (i * 3.6 - 5.4) * s, cy + (3.4 + (i % 2) * 2.4 - Math.abs(i - 1.5)) * s, 0.8 * s, 0.7 * s, [C[0] * 1.1, C[1] * 1.1, C[2] * 1.1], 0.2, 7);
  }
  function tuft(m, x, y, s, c, r, n) { n = n || 4; for (var i = 0; i < n; i++) { var a = (i / (n - 1) - 0.5) * 1.5 + (r() - 0.5) * 0.3, h = s * (5 + r() * 5), X = x + (i - n / 2) * 0.9 * s; H.ribbon(m, [[X, y - 1.5], [X + a * h * 0.35, y + h * 0.6], [X + a * h * 0.9, y + h]], [0.75 * s, 0.5 * s, 0.08], [c[0] * (0.85 + r() * 0.35), c[1] * (0.85 + r() * 0.35), c[2] * 0.95], 0.3); } }
  function flower(m, x, y, s, c, r) { var h = s * (7 + r() * 6), b = (r() - 0.5) * 4; H.ribbon(m, [[x, y - 1], [x + b * 0.4, y + h * 0.6], [x + b, y + h]], [0.35, 0.3, 0.25], [0.3, 0.46, 0.2], 0.2); for (var i = 0; i < 4; i++) { var a = i * 1.57 + 0.6; H.disc(m, x + b + Math.cos(a) * 1.2 * s, y + h + Math.sin(a) * 0.9 * s, 1.35 * s, 1.1 * s, c, 0.4, 8); } H.disc(m, x + b, y + h, 0.7 * s, 0, [0.16, 0.08, 0.1], 0.2, 6); }
  function fern(m, x, y, s, c, r) { for (var k = -2; k <= 2; k++) { var P = [], a = k * 0.42 + (r() - 0.5) * 0.2, L = s * (13 + r() * 6); for (var i = 0; i < 6; i++) { var t = i / 5; P.push([x + Math.sin(a * (0.6 + t * 1.5)) * L * t, y + Math.cos(a * (0.5 + t * 1.3)) * L * t - 1]); } H.ribbon(m, P, [0.4, 1.2, 1.7, 1.5, 0.9, 0.1].map(function (w) { return w * s; }), [c[0] * (1 - Math.abs(k) * 0.08), c[1] * (1 - Math.abs(k) * 0.08), c[2]], 0.4); } }
  function vine(m, x, y, len, c, r, leaves) { var P = [], n = 7, b = (r() - 0.5) * 16; for (var i = 0; i <= n; i++) { var t = i / n; P.push([x + b * t * t + Math.sin(t * 5 + x) * 2, y + 6 - len * t]); } H.ribbon(m, P, P.map(function (_, i) { return 1.5 * (1 - i / n) + 0.35; }), c, 0.4); if (leaves) for (i = 1; i < n; i++) { var g = leaves; H.put(m, S.leaf, P[i][0], P[i][1], { s: 1 + r() * 0.7, r: 1.9 + r(), c: g }); H.put(m, S.leaf, P[i][0], P[i][1], { s: 1 + r() * 0.7, r: -1.9 - r(), c: g }); } }
  function chain(m, x, y, n) { for (var i = 0; i < n; i++) { if (i % 2) H.disc(m, x, y - i * 4.2, 0.8, 2.5, [0.36, 0.31, 0.34], 0.4, 8); else { H.disc(m, x, y - i * 4.2, 1.9, 2.8, [0.44, 0.38, 0.41], 0.7, 10); H.disc(m, x, y - i * 4.2, 0.8, 1.5, [0.1, 0.07, 0.09], 0.2, 8); } } }
  function column(m, x, y, h, w, c, broken) {
    H.poly(m, [x - w * 1.5, y - 3, x + w * 1.5, y - 3, x + w * 1.5, y + 2.4, x - w * 1.5, y + 2.4], c, 0.8);
    H.poly(m, broken ? [x - w, y + 2, x + w, y + 2, x + w * 0.9, y + h * 0.86, x + w * 0.3, y + h * 0.94, x - w * 0.2, y + h * 0.88, x - w * 0.88, y + h] : [x - w, y + 2, x + w, y + 2, x + w * 0.84, y + h, x - w * 0.84, y + h], c, 0.9);
    for (var i = -1; i <= 1; i++) H.limb(m, x + i * w * 0.52, y + 4, w * 0.1, x + i * w * 0.46, y + h * 0.82, w * 0.09, [c[0] * 0.74, c[1] * 0.74, c[2] * 0.78], 0.1);
    if (!broken) { H.poly(m, [x - w * 0.9, y + h - 0.4, x + w * 0.9, y + h - 0.4, x + w * 1.34, y + h + 3, x - w * 1.34, y + h + 3], c, 0.6); H.poly(m, [x - w * 1.5, y + h + 3, x + w * 1.5, y + h + 3, x + w * 1.5, y + h + 5, x - w * 1.5, y + h + 5], c, 0.6); }
  }
  function temple(m, x, y, s, c) {
    var W = 34 * s; H.poly(m, [x - W * 1.12, y - 20, x + W * 1.12, y - 20, x + W * 1.12, y + 2 * s, x - W * 1.12, y + 2 * s], [c[0] * 0.86, c[1] * 0.84, c[2] * 0.8], 0.8);
    H.poly(m, [x - W * 0.9, y + 2 * s, x + W * 0.9, y + 2 * s, x + W * 0.9, y + 24 * s, x - W * 0.9, y + 24 * s], [c[0] * 0.5, c[1] * 0.46, c[2] * 0.52], 0.3);
    for (var i = 0; i < 6; i++) column(m, x + (i - 2.5) * 11.4 * s, y + 3 * s, 20 * s, 2.3 * s, c);
    H.poly(m, [x - W, y + 27 * s, x + W, y + 27 * s, x + W, y + 31 * s, x - W, y + 31 * s], c, 0.7); H.poly(m, [x - W * 1.06, y + 31 * s, x + W * 1.06, y + 31 * s, x, y + 43 * s], c, 0.9); H.poly(m, [x - W * 0.72, y + 32.4 * s, x + W * 0.72, y + 32.4 * s, x, y + 40.4 * s], [0.3, 0.46, 0.66], 0.3);
  }
  function sheep(m, x, y, s, c, goat) { [-5, -3, 4, 6].forEach(function (k, i) { H.limb(m, x + k * s, y + 6 * s, 0.9 * s, x + k * s, y + 0.4, 0.6 * s, [0.2, 0.16, 0.15], 0.3); }); if (goat) { H.limb(m, x - 5 * s, y + 8 * s, 3 * s, x + 5 * s, y + 8.6 * s, 3.2 * s, c, 0.8); H.limb(m, x + 6 * s, y + 10 * s, 1.7 * s, x + 9 * s, y + 14 * s, 1.5 * s, c, 0.5); H.limb(m, x + 9 * s, y + 14.6 * s, 1.8 * s, x + 12 * s, y + 13 * s, 1.1 * s, c, 0.5); H.ribbon(m, [[x + 8.6 * s, y + 16 * s], [x + 7.6 * s, y + 19 * s], [x + 5 * s, y + 20.6 * s]], [0.7 * s, 0.5 * s, 0.1], [0.4, 0.34, 0.28], 0.3); H.limb(m, x + 11 * s, y + 11.6 * s, 0.5 * s, x + 11 * s, y + 9.6 * s, 0.2 * s, c, 0.2); } else { [[0, 9, 5.4], [-5, 8.6, 4], [5, 9, 4.2], [-2.4, 11, 3.6], [2.8, 11.2, 3.8]].forEach(function (b) { H.disc(m, x + b[0] * s, y + b[1] * s, b[2] * s, b[2] * 0.9 * s, c, 0.8, 14); }); H.limb(m, x + 8.6 * s, y + 11 * s, 2 * s, x + 11.6 * s, y + 9.4 * s, 1.3 * s, [0.22, 0.17, 0.16], 0.5); } }

  function inLake(x, pad) { return x > LAKE.a - pad && x < LAKE.b + pad; }

  function buildMain(m, e, so, front) {
    var r = rng(77), x, i, y;
    // fetters left empty on the wall, further up the slope
    for (x = 380; x < 1180; x += 90 + r() * 90) chain(m, x, roof(3, x) + 4, 5 + (r() * 9 | 0));
    for (x = 330; x < 2900; x += 26 + r() * 60) { y = ground(x); H.put(r() < 0.7 ? m : front, S.rock, x, y, { sx: 0.5 + r() * 1.1, sy: 0.5 + r() * 0.8, r: (r() - 0.5) * 0.4, c: [top(3, x).map(function (v) { return v * 0.6; }), top(3, x)] }); }
    // crystals, then a stand of pale mushrooms under glow-worms
    var CC = [hex("#59d8ff"), hex("#7f8cff"), hex("#5df0d0"), hex("#b98cff")];
    for (x = 1130; x < 1720; x += 34 + r() * 74) {
      y = ground(x); var c = CC[r() * 4 | 0], big = r() < 0.4 ? 1.7 : 1, n = 3 + (r() * 3 | 0);
      for (i = 0; i < n; i++) crystal(m, e, x + (i - n / 2) * 5 * big, y, (11 + r() * 17) * big, (i - (n - 1) / 2) * 0.32 + (r() - 0.5) * 0.2, c);
      H.glow(so, x, y + 12 * big, 44 * big, c, 0.34); LIGHTS.push({ x: x, y: y + 12 * big, r: 90 * big, k: 0.6, c: c.slice(0, 3) });
    }
    for (x = 1160; x < 1700; x += 60 + r() * 80) { y = roof(3, x); c = CC[r() * 4 | 0]; for (i = 0; i < 3; i++) crystal(m, e, x + (i - 1) * 5, y + 2, 10 + r() * 15, Math.PI + (i - 1) * 0.3, c); H.glow(so, x, y - 10, 36, c, 0.28); LIGHTS.push({ x: x, y: y - 14, r: 80, k: 0.5, c: c.slice(0, 3) }); }
    var MC = [hex("#7df0d8"), hex("#ffb0e0"), hex("#a9b4ff")];
    for (x = 1740; x < 2330; x += 24 + r() * 46) { y = ground(x); c = MC[r() * 3 | 0]; var s = 0.45 + r() * r() * 1.6; shroom(m, e, x, y, s, c, r); H.glow(so, x, y + 18 * s, 34 * s + 8, c, 0.3); if (s > 0.9) LIGHTS.push({ x: x, y: y + 15 * s, r: 80 * s, k: 0.5, c: c.slice(0, 3) }); }
    for (x = 1650; x < 2380; x += 5 + r() * 12) { y = roof(3, x); var len = 8 + r() * 46; WORMS.push([x, y, len, r()]); H.limb(m, x, y + 2, 0.18, x, y - len, 0.14, [0.3, 0.6, 0.6], 0.1); }
    // where daylight leaks in: ferns, roots, a flight of worn steps between broken columns
    for (x = 2280; x < 3040; x += 16 + r() * 34) { y = ground(x); if (r() < 0.7) fern(r() < 0.6 ? m : front, x, y, 0.5 + r() * 0.7, [0.3 + r() * 0.12, 0.46 + r() * 0.14, 0.24], r); }
    for (x = 2160; x < 3030; x += 20 + r() * 44) vine(m, x, roof(3, x), 30 + r() * 74, [0.3, 0.25, 0.2], r, x > 2480 ? [0.36, 0.54, 0.26] : null);
    column(m, 2700, ground(2700), 78, 6.4, hex("#b8a98a"), true); column(m, 2786, ground(2786), 104, 6.8, hex("#c0b192"), false); column(m, 2874, ground(2874), 44, 6.4, hex("#b8a98a"), true); column(m, 2962, ground(2962), 112, 7, hex("#cbbd9c"), false);
    // among the shadows of trees
    for (x = 3090; x < 3770; x += 15 + r() * 36) { y = ground(x); tuft(r() < 0.5 ? m : front, x, y, 0.8 + r() * 0.7, [0.42, 0.62, 0.24], r, 5); if (r() < 0.25) flower(front, x + 5, y, 0.8, [0.98, 0.95, 0.88], r); }
    [3128, 3196, 3300, 3392, 3476, 3560, 3650].forEach(function (x, i) { y = ground(x); if (i % 3 === 1) H.THINGS.tree(m, x, y, 2.5 + r() * 0.5, [0, 0, 0], { trunk: hex("#5a4030").slice(0, 3), leaf: hex("#7f9a58").slice(0, 3) }); else H.put(m, S.cypress, x, y - 1, { sx: 1.5 + r() * 0.4, sy: 1.5 + r() * 0.8, c: [hex("#1f4a34"), hex("#4a8450")] }); });
    // the shore, and the bridge over the water
    for (x = 3730; x < 3840; x += 5 + r() * 7) { y = ground(x); H.ribbon(front, [[x, y - 2], [x + 1, y + 14], [x + 3 + r() * 3, y + 24 + r() * 12]], [0.6, 0.5, 0.1], [0.42, 0.56, 0.28], 0.3); if (r() < 0.4) H.limb(front, x + 2, y + 22, 1, x + 2.6, y + 29, 0.9, [0.42, 0.26, 0.16], 0.4); }
    for (x = 4626; x < 4740; x += 5 + r() * 7) { y = ground(x); H.ribbon(front, [[x, y - 2], [x - 1, y + 14], [x - 3 - r() * 3, y + 24 + r() * 12]], [0.6, 0.5, 0.1], [0.42, 0.56, 0.28], 0.3); }
    var BA = LAKE.a - 6, BB = LAKE.b + 6, N = 9, wd = (BB - BA) / N, st = hex("#c9b48c").slice(0, 3);
    for (i = 0; i < N; i++) {
      var a = BA + i * wd, b = a + wd, pts = [a, LAKE.deck, a, LAKE.line - 30, a + 9, LAKE.line - 30, a + 9, LAKE.line - 6];
      for (var k = 0; k <= 8; k++) { var t = k / 8; pts.push(a + 9 + (wd - 18) * t, LAKE.line - 6 + Math.sin(t * Math.PI) * 11.4); }
      pts.push(b - 9, LAKE.line - 30, b, LAKE.line - 30, b, LAKE.deck); H.poly(m, pts, st, 1.1);
      for (k = 0; k < 5; k++) H.limb(m, a + 14 + k * (wd - 28) / 4, LAKE.deck - 2.4, 0.28, a + 14 + k * (wd - 28) / 4, LAKE.deck - 4.2, 0.28, [0.6, 0.52, 0.38], 0.1);
    }
    H.poly(m, [BA - 14, LAKE.deck - 1.6, BB + 14, LAKE.deck - 1.6, BB + 14, LAKE.deck + 0.4, BA - 14, LAKE.deck + 0.4], [st[0] * 1.08, st[1] * 1.08, st[2] * 1.05], 0.8);
    // the things themselves: what was carried past the fire, now real
    for (x = 4760; x < 5700; x += 11 + r() * 26) { y = ground(x); tuft(r() < 0.5 ? m : front, x, y, 0.8 + r() * 0.8, x > 5400 ? [0.62, 0.58, 0.26] : [0.46, 0.68, 0.22], r, 5); if (r() < 0.55) flower(r() < 0.5 ? m : front, x + 6, y, 0.8 + r() * 0.5, [[0.88, 0.2, 0.14], [0.98, 0.8, 0.26], [0.98, 0.96, 0.92], [0.46, 0.4, 0.86]][r() * 4 | 0], r); }
    H.THINGS.tree(m, 4836, ground(4836), 3, [0, 0, 0], { trunk: hex("#6a4a34").slice(0, 3), leaf: hex("#93b060").slice(0, 3) });
    H.THINGS.horse(m, 4930, ground(4930), 1.6, hex("#9a5a34"), {});
    [[5010, 0], [5046, 0], [5074, 1], [5106, 0]].forEach(function (q) { sheep(m, q[0], ground(q[0]), 1, q[1] ? hex("#a87c56") : hex("#f6efe0"), q[1]); });
    y = ground(5176); H.poly(m, [5158, y - 3, 5200, y - 3, 5200, y + 13, 5158, y + 13], hex("#d8c8a4"), 1); H.poly(m, [5154, y + 13, 5204, y + 13, 5204, y + 17, 5154, y + 17], hex("#ece0c0"), 0.8); H.THINGS.amphora(m, 5180, y + 17, 1.05, hex("#cf6a34"), { c2: hex("#2a1a18").slice(0, 3) }); H.THINGS.amphora(m, 5222, ground(5222), 0.9, hex("#b8562c"), { c2: hex("#f0dcae").slice(0, 3) });
    H.THINGS.hoplite(m, 5296, ground(5296) + 13, 1.5, hex("#d9c9a8"), { c2: hex("#c2ae88").slice(0, 3) }); y = ground(5296); H.poly(m, [5274, y - 4, 5320, y - 4, 5316, y + 13, 5278, y + 13], hex("#cbbb98"), 1);
    H.THINGS.tree(m, 5420, ground(5420), 3.1, [0, 0, 0], { trunk: hex("#5e4030").slice(0, 3), leaf: hex("#a8a04e").slice(0, 3) }); H.THINGS.owl(m, 5403, ground(5403) + 55, 0.62, hex("#8a6a48"), { eye: [1, 0.78, 0.3] });
    // up the hill under the stars
    for (x = 5700; x < 6620; x += 14 + r() * 34) { y = ground(x); tuft(r() < 0.5 ? m : front, x, y, 0.8 + r() * 0.6, [0.2, 0.32, 0.36], r, 5); }
    [5745, 5838, 5966, 6126, 6236, 6402].forEach(function (x, i) { H.put(m, S.cypress, x, ground(x) - 1, { sx: 1.3 + r() * 0.4, sy: 1.2 + r() * 0.9, c: [hex("#0c1a2a"), hex("#22405a")] }); });
    [6300, 6330, 6362].forEach(function (x, i) { column(m, x, ground(x), 40 + i * 14, 5, hex("#8a93b4"), i !== 2); });
    // and at the top, the sun
    for (x = 6620; x < 8500; x += 10 + r() * 28) { y = ground(x); tuft(r() < 0.6 ? m : front, x, y, 0.8 + r() * 0.9, [0.86, 0.62, 0.24], r, 5); if (r() < 0.3) flower(front, x, y, 0.9, [1, 0.9, 0.6], r); }
    [6700, 6880, 7180, 7460, 7800].forEach(function (x) { H.THINGS.tree(m, x, ground(x), 2.3 + r() * 0.7, [0, 0, 0], { trunk: hex("#7a4c2c").slice(0, 3), leaf: hex("#e0a848").slice(0, 3) }); });
  }
  function buildFar(l, m) {
    var r = rng(200 + l), p = LAYERS[l].p, x, X, y;
    for (x = 3080 * p; x < END * p; x += (l === 0 ? 5 : l === 1 ? 9 : 14) + r() * (l === 0 ? 9 : 26)) {
      X = x / p; y = low(l, x); var c = top(l, X), s = [0.2, 0.44, 0.85][l] * (0.8 + r() * 0.6), wood = X < 3780, day = X > 4820 && X < 5650, night = X >= 5650 && X < 6700;
      if (X > 3780 && X < 4820) continue;
      if (r() < (wood ? 0.85 : day ? 0.4 : night ? 0.5 : 0.25)) {
        if (r() < (wood || night ? 0.65 : 0.3)) H.put(m, S.cypress, x, y - 2, { sx: s * 1.2, sy: s * (0.8 + r() * 0.5), c: [c.map(function (v) { return v * 0.6; }), c.map(function (v) { return v * 0.92; })] });
        else { H.limb(m, x, y - 2, 1.2 * s, x + 2 * s, y + 24 * s, 0.8 * s, c.map(function (v) { return v * 0.6; }), 0.3); H.put(m, S.pineTop, x + 2 * s, y + 24 * s, { s: s * 0.9, flip: r() < 0.5, c: [c.map(function (v) { return v * 0.74; }), c] }); }
      }
    }
    if (l === 1) { x = 5130 * p; temple(m, x, low(1, x) - 2, 1.15, hex("#f4ead0").slice(0, 3)); }
    if (l === 0) for (var i = 0; i < 2; i++) temple(m, [3990, 6560][i] * p, low(0, [3990, 6560][i] * p) - 1, 0.34, hex("#e9dcc4").slice(0, 3));
  }

  function build() {
    LAYERS.forEach(function (L, l) {
      var out = {}, a = START * L.p, z = END * L.p, CH = 100, g = new GL.Mesh(1 << 16), gm = [], x, f = l < 3 ? function (x) { return low(l, x); } : l === 3 ? ground : function (x) { var X = x / L.p; return smooth(X) * L.p - 52 + f1(x / 40, 90) * 18 + (X > 380 && X < 3000 ? spikes(x, 90, 95, 1.6) * 34 : 0) - 60 * ramp(X, 3640, 3800) * (1 - ramp(X, 4660, 4820)); };
      for (x = a; x < z; x += CH) { gm.push([x, g.m]); strip(g, l, x, Math.min(z, x + CH), f, 1, l === 4 ? 0 : 0.34); }
      out.floor = GL.bake(g, gm);
      if (l < 4) {
        g.clear(); gm = [];
        var ez = EDGE * L.p, rf = function (x) { return roof(l, x); };
        for (x = a; x < ez; x += CH) { gm.push([x, g.m]); strip(g, l, x, Math.min(ez, x + CH), rf, -1, 0.42); }
        // the lip of the mouth: a sheer edge that catches the day
        var y = roof(l, ez), c = top(l, EDGE - 60), pts = [ez - 1, y, ez + 7, y + 20, ez + 3, y + 46, ez + 12, y + 90, ez + 8, y + 160, ez + 20, y + 700, ez - 1, y + 700];
        H.poly(g, pts, c.map(function (v) { return v * 0.72; }), 2.4);
        out.roof = GL.bake(g, gm.concat([[ez + 30, g.m]]));
      }
      if (l < 3) { g.clear(); buildFar(l, g); out.props = GL.bakeSorted(g); }
      if (l === 3) {
        g.clear(); var e = new GL.Mesh(1 << 14), so = new GL.Mesh(1 << 12), fr = new GL.Mesh(1 << 15);
        buildMain(g, e, so, fr);
        out.props = GL.bakeSorted(g); out.emit = GL.bakeSorted(e); out.soft = GL.bakeSorted(so); out.front = GL.bakeSorted(fr);
      }
      BAKED.push(out);
    });
  }

  /* ---------------------------------------------------------------- places, for lights and words */
  var SHAFTS = [[2310, 0.6], [2420, 0.8], [2560, 1], [2690, 0.9], [2800, 1.1], [2920, 1]];
  return { MOUTH: MOUTH, FIRE: FIRE, LAKE: LAKE, END: END, LAYERS: LAYERS, BAKED: BAKED, LIGHTS: LIGHTS, WORMS: WORMS, SHAFTS: SHAFTS, build: build,
    smooth: smooth, floorAt: floorAt, ground: ground, roof: roof, low: low, air: air, ramp: ramp, key: key, hash: hash, top: top, f1: f1 };
})();
