/* The cave, from the fire and the wall of shadows at 0 m to the mouth at 6600 m and the
   hillside beyond. Builds the rock silhouettes of every parallax layer as height maps
   (the renderer shades them), and places props and lights along the way. */
var WORLD = (function () {
  "use strict";
  var MOUTH = 6600;
  var X0 = -900, X1 = 12100, N = X1 - X0;
  var ROWW = 2048, ROWS = Math.ceil(N / ROWW);

  var LAYERS = [
    { name: "back", par: 0.32, depth: 90, fog: 0.5 },
    { name: "far", par: 0.52, depth: 60, fog: 0.34 },
    { name: "mid", par: 0.74, depth: 34, fog: 0.18 },
    { name: "walk", par: 1.0, depth: 8, fog: 0 },
    { name: "fore", par: 1.32, depth: 2, fog: 0 }
  ];

  function hash(i, s) {
    var h = Math.imul((i | 0) ^ Math.imul(s | 0, 0x9E3779B1), 0x85EBCA6B);
    h ^= h >>> 13; h = Math.imul(h, 0xC2B2AE35); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function vnoise(x, s) {
    var i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return hash(i, s) * (1 - u) + hash(i + 1, s) * u;
  }
  function ramp(x, a, b) {
    if (x <= a) return 0;
    if (x >= b) return 1;
    var t = (x - a) / (b - a);
    return t * t * (3 - 2 * t);
  }

  /* ---------------------------------------------------------------- the walk layer */
  function floorRaw(x) {
    var y = 0;
    y += 230 * ramp(x, 300, 1950);
    y += 12 * Math.sin(x / 57) * ramp(x, 350, 600) * (1 - ramp(x, 1750, 2050));
    y += 16 * Math.sin(x / 233 + 0.7) * ramp(x, 2000, 2300) * (1 - ramp(x, 4800, 5100));
    y += 6 * Math.sin(x / 71 + 1.3) * ramp(x, 1950, 2100);
    y += 46 * ramp(x, 4950, MOUTH - 100);
    y += 26 * ramp(x, MOUTH + 150, MOUTH + 1000);
    y += 3 * (vnoise(x / 13, 4) - 0.5) * (1 - ramp(x, MOUTH - 50, MOUTH + 100));
    return y;
  }
  function roomRaw(x) {
    var h = 300;
    h += (250 - 300) * ramp(x, 120, 520);
    h += (205 - 250) * ramp(x, 1700, 2200);
    h += (235 - 205) * ramp(x, 4900, 5400);
    h += (200 - 235) * ramp(x, MOUTH - 700, MOUTH - 200);
    return h;
  }

  var FLOOR = new Float32Array(N), CEIL = new Float32Array(N);

  function spikes(x, seed, cell, maxLen, density) {
    var c = Math.floor(x / cell), best = 0;
    for (var k = c - 2; k <= c + 2; k++) {
      if (hash(k, seed) > density) continue;
      var cx = (k + 0.5) * cell + (hash(k, seed + 1) - 0.5) * cell * 0.6;
      var half = cell * (0.35 + hash(k, seed + 2) * 0.5);
      var len = maxLen * (0.25 + 0.75 * hash(k, seed + 3));
      var u = Math.abs(x - cx) / half;
      if (u < 1) best = Math.max(best, len * Math.pow(1 - u, 1.6));
    }
    return best;
  }
  function mounds(x, seed, cell, maxH, density) {
    var c = Math.floor(x / cell), best = 0;
    for (var k = c - 2; k <= c + 2; k++) {
      if (hash(k, seed) > density) continue;
      var cx = (k + 0.5) * cell, r = cell * (0.4 + hash(k, seed + 2) * 0.6);
      var u = (x - cx) / r;
      if (Math.abs(u) < 1) best = Math.max(best, maxH * (0.3 + 0.7 * hash(k, seed + 3)) * Math.sqrt(1 - u * u));
    }
    return best;
  }

  /* The still lake in the dark passage: the path crosses it on a bridge at a level height,
     while the rock floor drops away into a basin under the water. */
  var LAKE = { x0: 3060, x1: 3460, depth: 30, line: 0 };
  var LAKE_LEVEL = Math.round(floorRaw((LAKE.x0 + LAKE.x1) / 2));
  LAKE.line = LAKE_LEVEL - 5;
  function inLake(x, pad) { return x > LAKE.x0 - (pad || 0) && x < LAKE.x1 + (pad || 0); }

  for (var i = 0; i < N; i++) {
    var x = X0 + i;
    var level = ramp(x, LAKE.x0 - 70, LAKE.x0 - 12) * (1 - ramp(x, LAKE.x1 + 12, LAKE.x1 + 70));
    FLOOR[i] = Math.round(floorRaw(x) * (1 - level) + LAKE_LEVEL * level);
    var out = ramp(x, MOUTH - 30, MOUTH + 50);
    var drip = spikes(x, 11, 18, 30, 0.55) + spikes(x, 12, 7, 10, 0.5);
    // the mouth: the roof sags into a heavy lip, then lifts away to open sky
    var lip = 42 * ramp(x, MOUTH - 260, MOUTH - 60) * (1 - ramp(x, MOUTH - 40, MOUTH + 20));
    CEIL[i] = out >= 0.999 ? 1e6 : Math.round(FLOOR[i] + roomRaw(x) - drip * (1 - out) - lip + out * 2000 + 12 * vnoise(x / 9, 5) * ramp(x, MOUTH - 300, MOUTH));
  }

  function floorAt(x) {
    var i = Math.round(x) - X0;
    if (i < 0) i = 0;
    if (i >= N) i = N - 1;
    return FLOOR[i];
  }
  function ceilAt(x) {
    var i = Math.round(x) - X0;
    if (i < 0) i = 0;
    if (i >= N) i = N - 1;
    return CEIL[i];
  }
  /** Floor height smoothed over a stretch, for the camera and the background layers. */
  function floorSmooth(x) {
    var s = 0;
    for (var k = -4; k <= 4; k++) s += floorRaw(x + k * 40);
    return s / 9;
  }

  /* ---------------------------------------------------------------- silhouettes of every layer */
  // Per layer and layer-x: [floor, ceiling, material, light shaft]. Rock where y <= floor or y >= ceiling.
  var SIL = new Float32Array(LAYERS.length * ROWS * ROWW * 4);
  function setSil(l, lx, f, c, m, a) {
    var i = Math.round(lx) - X0;
    if (i < 0 || i >= N) return;
    var r = l * ROWS + Math.floor(i / ROWW), o = (r * ROWW + (i % ROWW)) * 4;
    SIL[o] = f; SIL[o + 1] = c; SIL[o + 2] = m; SIL[o + 3] = a || 0;
  }

  function material(x) {
    if (x >= MOUTH - 20) return 3;
    if (x > 5200 && vnoise(x / 70, 21) > 0.45) return 1;
    if (x > 2200 && x < 4900 && vnoise(x / 40, 22) > 0.78) return 2;
    return 0;
  }

  /** Cracks in the ceiling near the mouth that let shafts of daylight in. */
  var SHAFTS = [5200, 5470, 5720, 5940, 6140, 6320, 6470];
  /** 0 outside a crack, rising to 1 at its centre line. */
  function shaftAt(x) {
    for (var k = 0; k < SHAFTS.length; k++) {
      var d = Math.abs(x - SHAFTS[k]), w = 6 + k * 0.6;
      if (d < w) return 1 - d / w;
    }
    return 0;
  }

  (function build() {
    var lx, l, wx;
    // the walk layer
    for (lx = X0; lx < X1; lx++) {
      var w = lx - X0;
      // each crack is a small jagged notch in the roof; the renderer draws the bright seam above it
      var sh = shaftAt(lx), ce = CEIL[w], fl = FLOOR[w];
      if (sh > 0) ce += Math.round(sh * 30 + (vnoise(lx / 2.5, 7) - 0.5) * 8 * sh);
      if (inLake(lx)) {
        var lu = (lx - LAKE.x0) / (LAKE.x1 - LAKE.x0);
        fl = Math.round(LAKE.line - LAKE.depth * Math.pow(Math.sin(Math.PI * lu), 0.6)) - 1;
      }
      setSil(3, lx, fl, ce, material(lx), sh);
    }
    // the far back wall: solid rock, with the cave mouth opening onto the sky
    var p0 = LAYERS[0].par;
    for (lx = X0; lx < X1; lx++) {
      wx = lx / p0;
      // far layers lag behind, so their openings sit further on to line up with the mouth on screen
      var open = ramp(wx, MOUTH + 150, MOUTH + 650);
      var base = p0 * floorSmooth(wx);
      if (open <= 0) setSil(0, lx, 1e6, 1e6, 0);
      else {
        // a ragged opening with rock teeth along its upper edge, not a smooth curtain
        var wob = 10 * (vnoise(lx / 9, 31) - 0.5);
        var bottom = base + 30 + 40 * (1 - open) + wob;
        var top = base + 30 + (1 - open) * 40 + open * 600 + wob * 2 - spikes(lx, 34, 9, 34, 0.7) * (1 - open * 0.6);
        setSil(0, lx, open > 0.97 ? base - 30 + 12 * vnoise(lx / 40, 32) : bottom, top, open > 0.6 ? 3 : 0);
      }
    }
    // background rows of stalactites, stalagmites and pillars
    var specs = [null,
      { seed: 40, floorUp: 34, room: 205, spike: 56, mound: 22, pillar: 0.06 },
      { seed: 60, floorUp: 16, room: 228, spike: 42, mound: 16, pillar: 0.035 }];
    for (l = 1; l <= 2; l++) {
      var p = LAYERS[l].par, sp = specs[l];
      for (lx = X0; lx < X1; lx++) {
        wx = lx / p;
        var bse = p * floorSmooth(wx) + sp.floorUp;
        var chamber = 1 - ramp(wx, 150, 560);
        var outside = l === 1 ? ramp(wx, MOUTH - 40, MOUTH + 340) : ramp(wx, MOUTH - 120, MOUTH + 220);
        var room = sp.room + chamber * 70 + ramp(wx, MOUTH - 700, MOUTH - 50) * 40;
        var fl = bse + mounds(lx, sp.seed, 26 - l * 4, sp.mound, 0.6) - chamber * 20;
        var ce = bse + room - spikes(lx, sp.seed + 5, 15 + l * 3, sp.spike, 0.6) - spikes(lx, sp.seed + 6, 6, 10, 0.5);
        var col = Math.floor(lx / 60);
        var isPillar = hash(col, sp.seed + 9) < sp.pillar * (1 - chamber) * (1 - outside) &&
          Math.abs(lx - (col + 0.5) * 60) < 5 + 4 * hash(col, sp.seed + 10);
        if (outside > 0) {
          ce = ce + outside * 900;
          fl = bse - 20 + outside * (14 * vnoise(lx / 60, sp.seed) - 18) + (1 - outside) * 20;
        }
        if (isPillar) { fl = 1e6; ce = 1e6; }
        setSil(l, lx, fl, ce, outside > 0.5 ? 3 : (l === 2 && wx > 5200 && vnoise(lx / 50, 77) > 0.55 ? 1 : 0));
      }
    }
    // foreground: sparse dark rocks and teeth that pass close to the eye
    var pf = LAYERS[4].par;
    for (lx = X0; lx < X1; lx++) {
      wx = lx / pf;
      var gnd = floorSmooth(wx) - 40 + mounds(lx, 90, 70, 34, 0.35);
      var top = floorSmooth(wx) + 1e6;
      // hung high enough that tall phone screens only see the tips
      var tooth = spikes(lx, 95, 64, 110, 0.3);
      var outs = ramp(wx, MOUTH - 100, MOUTH + 100);
      if (tooth > 0 && outs < 0.5) top = floorSmooth(wx) + 390 - tooth;
      setSil(4, lx, gnd, top, outs > 0.5 ? 3 : 0);
    }
  })();

  /* ---------------------------------------------------------------- props */
  var PROPS = [];
  function prop(name, x, y, opt) {
    var o = { s: name, x: x, y: y === undefined ? floorAt(x) : y, lit: true, z: 0 };
    for (var k in opt) o[k] = opt[k];
    PROPS.push(o);
    return o;
  }

  var FIRE_X = -46;
  var TORCHES = [];
  var CRYSTALS = [];
  var SHROOMS = [];
  var BIGCRYSTALS = [], MUSHLIGHTS = [], BRAZIERS = [], BATS = [];
  var ART_PUPPETS = ["horse", "bird", "vase", "person", "tree", "fish"];

  (function place() {
    var r = ART.mulberry(1234), x;
    // the shadow play at the start
    prop("prisoner0", -232, undefined, { z: -1 });
    prop("prisoner1", -206, undefined, { z: -1 });
    prop("prisoner2", -180, undefined, { z: -1 });
    prop("prisoner3", -154, undefined, { z: -1 });
    for (var c = 0; c < 4; c++) prop("chain", -238 + c * 26, floorAt(-238) + 12, { z: -1 });
    prop("firering", FIRE_X, undefined, { z: 1 });
    prop("logs", FIRE_X, floorAt(FIRE_X) + 2, { z: 1 });
    // rocks along the way
    for (x = 120; x < MOUTH - 80; x += 34 + r() * 90) {
      var rk = "rock" + Math.floor(r() * 8);
      if (inLake(x, 24) || (x > 4510 && x < 4990)) continue;
      prop(rk, Math.round(x), floorAt(x) + 1, { z: r() < 0.3 ? 1 : -1 });
    }
    // ledges on the ascent
    for (x = 420; x < 1900; x += 140 + r() * 120) prop("ledge", Math.round(x), floorAt(x), { z: -1 });
    // wall torches every 500 m
    for (x = 500; x < MOUTH; x += 500) {
      TORCHES.push(x);
      prop("torch", x + 6, floorAt(x) + 64, { z: -2, torch: true });
    }
    // crystals and glowing mushrooms in the dark passage
    for (x = 2100; x < 4950; x += 90 + r() * 260) {
      var cx = Math.round(x);
      if (inLake(cx, 20) || (x > 4510 && x < 4990)) continue;
      CRYSTALS.push(cx);
      prop("crystal" + Math.floor(r() * 3), cx, floorAt(cx) + 1, { z: -1, lit: false, glow: "#7fe8e0" });
    }
    for (x = 1700; x < 5600; x += 60 + r() * 170) {
      var mx = Math.round(x);
      if (inLake(mx, 20)) continue;
      SHROOMS.push(mx);
      prop("shroom" + Math.floor(r() * 3), mx, floorAt(mx) + 1, { z: 1, lit: false });
    }
    // the crystal grotto: big glowing clusters
    for (x = 2080; x < 2960; x += 70 + r() * 110) {
      var gx2 = Math.round(x);
      BIGCRYSTALS.push(gx2);
      prop("crystalbig" + Math.floor(r() * 3), gx2, floorAt(gx2) + 1, { z: r() < 0.25 ? 1 : -1, lit: false, glow: "#7fe8e0", glowR: 30 });
    }
    // the mushroom wood: giant mushrooms in teal, pink and violet
    var MUSHCOL = [[0.4, 0.95, 0.85], [1.0, 0.6, 0.82], [0.72, 0.6, 1.0]];
    for (x = 3620; x < 4470; x += 46 + r() * 80) {
      var mk = Math.floor(r() * 3), mx2 = Math.round(x), front = r() < 0.2;
      prop("mushbig" + mk, mx2, floorAt(mx2) + 1, { z: front ? 1 : -1, lit: !front, dim: front });
      if (!front) MUSHLIGHTS.push({ x: mx2, y: floorAt(mx2) + 40 + mk * 4, c: MUSHCOL[mk] });
    }
    // the hall of the real things: statues of the shapes from the shadow play, between braziers
    ART_PUPPETS.forEach(function (n, k) {
      var sx2 = 4568 + k * 74;
      prop("statue_" + n, sx2, floorAt(sx2), { z: -1 });
    });
    for (var b2 = 0; b2 < 7; b2++) {
      var bx = 4531 + b2 * 74;
      BRAZIERS.push(bx);
      prop("brazier", bx, floorAt(bx), { z: -1, brazier: true });
    }
    // bats roost on the roof from the ascent to the end of the dark passage
    for (x = 1300; x < 5100; x += 140 + r() * 260) {
      var bx2 = Math.round(x), bc = ceilAt(bx2);
      if (bc < 1e5) BATS.push({ x: bx2, y: bc - 1, home: bx2, state: 0, t: 0, vx: 0, vy: 0 });
    }
    // moss and ferns where daylight leaks in
    for (x = 5150; x < MOUTH; x += 22 + r() * 60) {
      var gx = Math.round(x);
      prop(r() < 0.6 ? "moss" + Math.floor(r() * 3) : "fern" + Math.floor(r() * 2), gx, floorAt(gx) + 1, { z: r() < 0.5 ? 1 : -1 });
    }
    // vines hanging where light gets in
    for (x = 5180; x < MOUTH - 10; x += 14 + r() * 40) {
      var vx = Math.round(x), cy = ceilAt(vx);
      if (cy < 1e5 && r() < 0.75) prop("vine" + Math.floor(r() * 4), vx, cy + 1, { z: -1, hang: true });
    }
    // the hillside outside
    for (x = MOUTH + 20; x < 9000; x += 10 + r() * 26) {
      var hx = Math.round(x), roll = r();
      if (roll < 0.55) prop("grass" + Math.floor(r() * 4), hx, floorAt(hx) + 1, { z: r() < 0.5 ? 1 : -1 });
      else if (roll < 0.8) prop("flower" + Math.floor(r() * 4), hx, floorAt(hx) + 1, { z: 1 });
    }
    [MOUTH + 240, MOUTH + 470, MOUTH + 760, MOUTH + 1040, MOUTH + 1380].forEach(function (tx, k) { prop("tree" + (k % 3), tx, floorAt(tx) + 2, { z: -2 }); });
    PROPS.sort(function (a, b) { return a.z - b.z; });
  })();

  /* ---------------------------------------------------------------- light and colour by place */
  function dayK(x) { return ramp(x, 4800, MOUTH + 120); }

  function staticLights(cx, w) {
    var L = [];
    var lo = cx - w, hi = cx + w;
    if (FIRE_X > lo - 300 && FIRE_X < hi + 300) L.push({ x: FIRE_X, y: floorAt(FIRE_X) + 16, r: 300, k: 1.25, c: [1.0, 0.6, 0.28], flicker: 1 });
    TORCHES.forEach(function (tx) {
      if (tx > lo - 200 && tx < hi + 200) L.push({ x: tx + 6, y: floorAt(tx) + 70, r: 150, k: 0.95, c: [1.0, 0.66, 0.32], flicker: 0.6 });
    });
    CRYSTALS.forEach(function (cx2) {
      if (cx2 > lo - 60 && cx2 < hi + 60) L.push({ x: cx2, y: floorAt(cx2) + 8, r: 54, k: 0.5, c: [0.4, 0.95, 0.95] });
    });
    BIGCRYSTALS.forEach(function (gx) {
      if (gx > lo - 90 && gx < hi + 90) L.push({ x: gx, y: floorAt(gx) + 18, r: 96, k: 0.78, c: [0.42, 0.95, 1.0] });
    });
    MUSHLIGHTS.forEach(function (m) {
      if (m.x > lo - 80 && m.x < hi + 80) L.push({ x: m.x, y: m.y - 6, r: 74, k: 0.42, c: m.c });
    });
    BRAZIERS.forEach(function (bx) {
      if (bx > lo - 130 && bx < hi + 130) L.push({ x: bx, y: floorAt(bx) + 30, r: 128, k: 1.0, c: [1.0, 0.62, 0.3], flicker: 0.8 });
    });
    SHAFTS.forEach(function (sx, k) {
      if (sx > lo - 150 && sx < hi + 150) L.push({ x: sx + 30, y: floorAt(sx) + 30, r: 170, k: 0.55 + k * 0.08, c: [1.0, 0.93, 0.78] });
    });
    var inside = 1 - ramp(cx, MOUTH - 150, MOUTH + 350);
    if (inside > 0 && MOUTH > lo - 700 && MOUTH < hi + 700) L.push({ x: MOUTH + 60, y: floorAt(MOUTH) + 100, r: 560, k: 1.05 * inside, c: [1.0, 0.95, 0.85] });
    return L;
  }

  return {
    MOUTH: MOUTH, X0: X0, X1: X1, N: N, ROWW: ROWW, ROWS: ROWS, LAYERS: LAYERS, SIL: SIL,
    PROPS: PROPS, TORCHES: TORCHES, SHAFTS: SHAFTS, FIRE_X: FIRE_X,
    LAKE: LAKE, BATS: BATS, BRAZIERS: BRAZIERS, MUSHLIGHTS: MUSHLIGHTS, BIGCRYSTALS: BIGCRYSTALS,
    floorAt: floorAt, ceilAt: ceilAt, floorSmooth: floorSmooth, dayK: dayK, staticLights: staticLights,
    hash: hash, vnoise: vnoise, ramp: ramp
  };
})();
