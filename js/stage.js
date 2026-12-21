/* Thrillion stage: everything that moves. The camera, the freed prisoner and those who follow,
   the fire and its shadow play, the lamps your answers light, and the weather of each place. */
var STAGE = (function () {
  "use strict";
  var H = SHAPES, W = WORLD, S = H.S, ramp = W.ramp, hex = H.hex, TIERS = THR.TIERS;
  var ready = false, canvas, css = { w: 390, h: 844 }, dpr = 1, SC = 2, quality = 1;
  var CALM = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  var T = 0, m, e, so, sh, wa;
  var cam = { x: -104, y: 120, zoom: 1, shake: 0, feet: 200, side: 0, room: 0, snap: true, sx: 0, sy: 0 };
  var hero = PEOPLE.make(PEOPLE.HERO, 0), crowd = [], followers = [];
  var st = { mode: "title", fuel: 1, dark: 0, want: 0, lamps: [], spark: null, rival: 0, target: 0, fly: null, crossed: false, white: 0, flash: [1, 1, 1, 0], flashK: 0, after: null, frozen: false, planted: null };
  var parts = [], rings = [], beams = null, bats = [], timers = [];
  var TC = TIERS.map(function (t) { return hex(t.c).slice(0, 3); });

  function wait(sec, fn) { timers.push({ t: T + sec, fn: fn }); }

  /* ---------------------------------------------------------------- setting up */
  function init(c) {
    canvas = c;
    for (var i = 0; i < 4; i++) { var p = PEOPLE.make(PEOPLE.CAST[i], -198 + i * 21); p.dir = -1; p.pose = "sit"; p.k.sit = 1; crowd.push(p); }
    if (!GL.init(c)) return false; // the game still plays, without the scene
    W.build();
    m = new GL.Mesh(1 << 14); e = new GL.Mesh(1 << 13); so = new GL.Mesh(1 << 12); sh = new GL.Mesh(1 << 12); wa = new GL.Mesh(1 << 10);
    ready = true;
    c.addEventListener("webglcontextlost", function (ev) { ev.preventDefault(); ready = false; });
    c.addEventListener("webglcontextrestored", function () { GL.rebuild(); W.BAKED.length = 0; W.LIGHTS.length = 0; W.WORMS.length = 0; W.build(); ready = true; resize(css.w, css.h); });
    resetBats();
    return true;
  }
  function resize(w, h) {
    css.w = w; css.h = h;
    SC = Math.max(1.25, Math.min(4.4, Math.min(w / 200, h / 300)));
    dpr = Math.min(window.devicePixelRatio || 1, 2) * quality;
    var cap = Math.sqrt(2600000 / (w * h * dpr * dpr)); if (cap < 1) dpr *= cap;
    if (ready) GL.resize(Math.round(w * dpr), Math.round(h * dpr));
    cam.snap = true;
  }
  function resetBats() { bats = []; for (var i = 0; i < 26; i++) { var x = 560 + W.hash(i, 5) * 1150; bats.push({ x: x, y: W.roof(3, x) + 2, home: x, vx: 0, vy: 0, t: -1 }); } }

  /* ---------------------------------------------------------------- what the game asks for */
  function home() {
    st.mode = "title"; st.lamps = []; st.spark = null; st.rival = 0; st.crossed = false; st.fuel = 1; st.want = 0; st.fly = null; st.planted = null; st.target = 0;
    hero.x = 0; hero.v = 0; hero.pose = "idle"; hero.lift = 0; hero.dir = 1; followers = []; crowd.forEach(function (p) { p.gone = false; }); parts = []; rings = []; beams = null; timers = []; resetBats(); cam.snap = true;
  }
  function begin(rival) { home(); st.mode = "run"; st.rival = rival || 0; cam.snap = false; }
  /** Throws an answer's light ahead to `to`; calls back when it lands, then when he arrives. */
  function light(t, to, landed, arrived) {
    var tip = hero.tip, gap = to - hero.x, d = 0.55 + Math.max(0, gap) / 1150;
    hero.pose = "cheer";
    st.spark = { t: t, x0: tip[0], y0: tip[1], x1: to, y1: W.floorAt(to) + 40, u: 0, d: d, arc: 26 + gap * 0.09, x: tip[0], y: tip[1], trail: [] };
    st.landed = landed; st.arrived = arrived;
    return d;
  }
  function land() {
    var s = st.spark, t = s.t, x = s.x1, y = s.y1, c = TC[t], i;
    st.spark = null;
    st.lamps.push({ x: x, t: t, born: T, k: 1 });
    burst(x, y, c, 16 + t * 14, 60 + t * 22);
    rings.push({ x: x, y: y, r: 70 + t * 46, t: 0, d: 0.7 + t * 0.12, c: c }); if (t > 2) rings.push({ x: x, y: y, r: 60 + t * 60, t: -0.16, d: 1, c: c });
    if (!CALM) { cam.shake = 0.12 + t * 0.07; st.flash = [c[0], c[1], c[2]]; st.flashK = [0, 0.03, 0.06, 0.12, 0.18, 0.3][t]; if (t >= 3) beams = { x: x, y: y, t: 0, d: 1.5 + (t - 3) * 0.6, c: c, n: 8 + (t - 3) * 5, k: t }; }
    if (t === 5) for (i = 0; i < 90; i++) parts.push({ x: x + (Math.random() - 0.5) * 260, y: y + 150 + Math.random() * 160, vx: (Math.random() - 0.5) * 14, vy: -30 - Math.random() * 50, g: -8, life: 3.4, t: -Math.random() * 1.2, c: Math.random() < 0.6 ? [1, 0.84, 0.42] : [1, 0.97, 0.82], r: 0.8 + Math.random(), k: "spin" });
    if (t >= 3) scare();
    go(x - 11);
    if (st.landed) { var f = st.landed; st.landed = null; f(); }
  }
  function go(to) {
    var gap = to - hero.x; st.target = to; st.from = hero.x; hero.dir = gap >= 0 ? 1 : -1;
    st.fly = gap > 380 ? { from: hero.x, to: to, h: Math.min(86, gap * 0.085), u: 0, d: 0.75 + gap / 900 } : null;
    hero.pose = st.fly ? "fly" : "idle";
  }
  /** A leap that misses: he falls back to where he stood before the answer. */
  function fall(to, done) {
    var l = st.lamps[st.lamps.length - 1]; if (l) l.out = T;
    hero.pose = "sad"; st.arrived = done; if (!CALM) { cam.shake = 0.5; st.flash = [0.05, 0.02, 0.06]; st.flashK = 0.5; }
    wait(0.45, function () { if (l) st.lamps.pop(); hero.pose = "idle"; go(to); });
  }
  function free() {
    var i = followers.length; if (i >= 4) return 0;
    crowd[i].gone = true;
    var p = PEOPLE.make(PEOPLE.CAST[i], Math.max(cam.x - vw() * 0.62 - 20 * i, crowd[i].x)); followers.push(p); return i + 1;
  }
  function miss() { hero.pose = "sad"; for (var i = 0; i < 12; i++) parts.push({ x: hero.tip[0], y: hero.tip[1] + 4, vx: (Math.random() - 0.5) * 16, vy: 14 + Math.random() * 20, g: 4, life: 1.6, t: -i * 0.03, c: [0.55, 0.5, 0.55], r: 2.4 + Math.random() * 2, k: "smoke" }); }
  function fizz() { for (var i = 0; i < 14; i++) parts.push({ x: hero.tip[0], y: hero.tip[1] + 3, vx: 10 + Math.random() * 46, vy: (Math.random() - 0.3) * 40, g: -120, life: 0.5 + Math.random() * 0.4, t: 0, c: [0.62, 0.5, 0.52], r: 1.6 + Math.random() * 1.6, k: "smoke" }); }
  function relight() { if (hero.pose === "sad") hero.pose = "idle"; if (st.fuel < 0.6) burst(hero.tip[0], hero.tip[1] + 4, [1, 0.7, 0.3], 14, 40); st.fuel = 1; }
  /** Puts everyone where a finished run left them. */
  function restore(lamps, freed, x) {
    home(); st.mode = "run"; st.lamps = lamps.map(function (l) { return { x: l.x, t: l.t, born: -9, k: 1 }; });
    hero.x = st.target = Math.max(0, x - 11); st.crossed = x >= W.MOUTH;
    for (var i = 0; i < freed; i++) { crowd[i].gone = true; followers.push(PEOPLE.make(PEOPLE.CAST[i], hero.x - 22 * (i + 1))); }
    cam.snap = true;
  }
  function burst(x, y, c, n, v) {
    for (var i = 0; i < n; i++) { var a = Math.random() * Math.PI * 2, q = v * (0.3 + Math.random() * 0.9); parts.push({ x: x, y: y, vx: Math.cos(a) * q, vy: Math.sin(a) * q + 16, g: -90, life: 0.6 + Math.random() * 0.8, t: 0, c: Math.random() < 0.25 ? [1, 0.96, 0.86] : c, r: 0.7 + Math.random() * 1.1, k: "dot", drag: 1.6 }); }
  }
  function scare() { bats.forEach(function (b) { if (b.t < 0 && Math.abs(b.x - cam.x) < vw() * 0.7) { b.t = 0; b.vx = (b.x > hero.x ? 1 : -1) * (50 + Math.random() * 50); b.vy = -26 - Math.random() * 26; } }); }
  function vw() { return css.w / SC / cam.zoom; }
  function vh() { return css.h / SC / cam.zoom; }

  /* ---------------------------------------------------------------- one step */
  function ground(x) { return W.floorAt(x); }
  function step(dt) {
    T += dt;
    for (var i = 0; i < timers.length; i++) if (timers[i].t <= T) { var fn = timers[i].fn; timers.splice(i--, 1); fn(); }
    var s = st.spark;
    if (s) {
      s.u = Math.min(1, s.u + dt / s.d); var u = s.u, q = 1 - Math.pow(1 - u, 1.7);
      s.x = s.x0 + (s.x1 - s.x0) * q; s.y = s.y0 + (s.y1 - s.y0) * u + s.arc * 4 * u * (1 - u); s.trail.push([s.x, s.y]); if (s.trail.length > 22) s.trail.shift();
      if (Math.random() < 0.9) parts.push({ x: s.x, y: s.y, vx: (Math.random() - 0.5) * 24, vy: (Math.random() - 0.5) * 24, g: -30, life: 0.5 + Math.random() * 0.5, t: 0, c: TC[s.t], r: 0.6 + Math.random() * 0.8, k: "dot" });
      if (s.u >= 1) land();
    }
    // he runs, or is carried when the light has gone a long way
    var before = hero.x, f = st.fly;
    if (f) {
      f.u = Math.min(1, f.u + dt / f.d); var k = f.u < 0.5 ? 2 * f.u * f.u : 1 - Math.pow(-2 * f.u + 2, 2) / 2;
      hero.x = f.from + (f.to - f.from) * k; var g0 = ground(f.from), g1 = ground(f.to), line = g0 + (g1 - g0) * k; hero.lift = Math.max(0, line - ground(hero.x)) * Math.min(1, 6 * f.u * (1 - f.u)) + f.h * Math.sin(Math.PI * f.u);
      if (Math.random() < 0.8) parts.push({ x: hero.x - 12, y: ground(hero.x) + hero.lift + 22 + Math.random() * 14, vx: -20, vy: (Math.random() - 0.5) * 10, g: -10, life: 0.7, t: 0, c: st.lamps.length ? TC[st.lamps[st.lamps.length - 1].t] : [1, 0.8, 0.5], r: 0.6 + Math.random(), k: "dot" });
      if (f.u > 0.86) hero.pose = "idle";
      if (f.u >= 1) { st.fly = null; hero.lift = 0; }
    } else {
      var gap = st.target - hero.x;
      if (Math.abs(gap) > 0.3) { hero.dir = gap > 0 ? 1 : -1; var v = Math.max(34, Math.min(215, Math.abs(gap) * 2.3 + 22)); hero.x += hero.dir * Math.min(Math.abs(gap), v * dt); if (hero.pose === "cheer") hero.pose = "idle"; }
      else if (hero.dir < 0) hero.dir = 1;
    }
    var moved = hero.x - before; hero.v = dt > 0 ? moved / dt : 0; stride(hero, moved);
    if (!st.fly && !s && Math.abs(st.target - hero.x) <= 0.3 && st.arrived && !timers.length) { var a = st.arrived; st.arrived = null; if (hero.pose === "cheer") hero.pose = "idle"; a(); }
    if (!st.crossed && hero.x > W.MOUTH - 30 && st.mode === "run") { st.crossed = true; st.white = CALM ? 0.35 : 1; if (api.onMouth) api.onMouth(); }
    st.white = Math.max(0, st.white - dt * 0.62); st.flashK = Math.max(0, st.flashK - dt * 0.6);
    PEOPLE.pose(hero, dt, ground);
    followers.forEach(function (p, i) {
      var goal = hero.x - hero.dir * 23 * (i + 1) - 2, g = goal - p.x, b = p.x;
      if (Math.abs(g) > 2.5) { p.dir = g > 0 ? 1 : -1; p.x += p.dir * Math.min(Math.abs(g), Math.max(30, Math.min(430, Math.abs(g) * 1.7)) * dt); } else p.dir = hero.dir;
      p.v = dt > 0 ? (p.x - b) / dt : 0; stride(p, p.x - b); p.pose = st.mode === "end" && Math.abs(p.v) < 1 && st.crossed ? "cheer" : Math.abs(p.v) > 240 ? "fly" : "idle"; p.lift = Math.abs(p.v) > 240 ? Math.min(30, p.lift + 60 * dt) : Math.max(0, p.lift - 90 * dt);
      PEOPLE.pose(p, dt, ground);
    });
    if (cam.x < 420) crowd.forEach(function (p, i) { p.nod = Math.sin(T * 0.5 + i * 1.7) * 0.05; PEOPLE.pose(p, dt, ground); });
    st.dark += (st.want - st.dark) * (1 - Math.exp(-dt * 2.4));
    // the camera
    var x = hero.x, look = 0.13;
    if (s) { x = s.x; look = 0; } else if (st.fly) look = 0.02;
    var vW = css.w / SC, wide = vW > 300, tz = 1;
    if (st.mode === "title") { x = wide ? -78 : -106; look = 0; } else if (s || st.fly) { var span = s ? s.x1 - s.x0 : st.fly.to - st.fly.from; tz = 1 - Math.min(0.2, span / 3600); }
    if (st.mode === "end") look = 0.02;
    if (cam.room) tz *= Math.max(0.5, Math.min(1, cam.room / 68 / SC)); // his torch reaches 68 units up
    cam.zoom = cam.snap ? tz : cam.zoom + (tz - cam.zoom) * (1 - Math.exp(-dt * 2.4));
    var tx = x + (look + cam.side) * vW / cam.zoom, ty = W.smooth(x) + (css.h / 2 - cam.feet) / SC / cam.zoom - 24 * ramp(x, 3680, 3860) * (1 - ramp(x, 4600, 4780));
    if (st.fly) ty += hero.lift * 0.35; if (s) ty += Math.max(0, s.y - W.smooth(s.x) - 60) * 0.35;
    if (cam.snap) { cam.x = tx; cam.y = ty; cam.snap = false; } else { cam.x += (tx - cam.x) * (1 - Math.exp(-dt * (s ? 7 : 4.2))); cam.y += (ty - cam.y) * (1 - Math.exp(-dt * 4.2)); }
    cam.shake = Math.max(0, cam.shake - dt * 1.1); cam.sx = (Math.random() - 0.5) * cam.shake * 9; cam.sy = (Math.random() - 0.5) * cam.shake * 9;
    // particles
    for (i = parts.length - 1; i >= 0; i--) { var o = parts[i]; o.t += dt; if (o.t >= o.life) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; } if (o.t < 0) continue; if (o.drag) { var dr = Math.exp(-o.drag * dt); o.vx *= dr; o.vy *= dr; } o.vy += o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt; }
    for (i = rings.length - 1; i >= 0; i--) { rings[i].t += dt; if (rings[i].t > rings[i].d) rings.splice(i, 1); }
    if (beams) { beams.t += dt; if (beams.t > beams.d) beams = null; }
    bats.forEach(function (b) { if (b.t < 0) { if (Math.abs(b.x - hero.x) < 60 && st.mode !== "title") { b.t = 0; b.vx = (b.x > hero.x ? 1 : -1) * (40 + Math.random() * 40); b.vy = -30; } } else { b.t += dt; b.vy += 44 * dt; b.x += b.vx * dt; b.y += b.vy * dt + Math.sin(b.t * 15) * 0.5; } });
    weather(dt);
  }
  function stride(p, dx) { var v = Math.abs(p.v), run = Math.max(0, Math.min(1, (v - 70) / 90)); p.ph += Math.abs(dx) / (4 * p.look.h * (6.4 + 8.6 * run)); }

  function weather(dt) {
    var w = vw(), x = cam.x + (Math.random() - 0.5) * w * 1.1, h = vh(), add = function (rate, o) { if (Math.random() < rate * dt && parts.length < 520) parts.push(o()); };
    if (cam.x < 360) add(26, function () { return { x: W.FIRE + (Math.random() - 0.5) * 18, y: ground(W.FIRE) + 14 + Math.random() * 18, vx: (Math.random() - 0.6) * 18, vy: 26 + Math.random() * 46, g: 8, life: 1 + Math.random() * 2.2, t: 0, c: Math.random() < 0.5 ? [1, 0.72, 0.3] : [1, 0.45, 0.16], r: 0.4 + Math.random() * 0.6, k: "ember" }; });
    if (!st.planted && st.fuel > 0.1 && st.mode !== "title") add(7 * st.fuel, function () { return { x: hero.tip[0], y: hero.tip[1] + 6, vx: (Math.random() - 0.5) * 8 - hero.v * 0.05, vy: 16 + Math.random() * 16, g: 4, life: 0.6 + Math.random() * 0.7, t: 0, c: [1, 0.66, 0.28], r: 0.35 + Math.random() * 0.4, k: "ember" }; });
    if (x > 900 && x < 2300) add(2.2, function () { var y = W.roof(3, x); return { x: x, y: y - 2, vx: 0, vy: 0, g: -260, life: Math.sqrt(2 * Math.max(10, y - ground(x)) / 260), t: 0, c: [0.6, 0.86, 1], r: 0.7, k: "drip" }; });
    if (x > 300 && x < 3000) add(5, function () { return { x: x, y: W.smooth(x) + Math.random() * 170, vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 4, g: 0, life: 5, t: 0, c: x > 2250 ? [1, 0.96, 0.8] : x > 1050 ? [0.5, 0.8, 1] : [1, 0.6, 0.4], r: 0.35 + Math.random() * 0.5, k: "mote" }; });
    if (x > 3020 && x < 3800) add(9, function () { return { x: x, y: W.smooth(x) + 60 + Math.random() * h * 0.6, vx: -10 - Math.random() * 12, vy: -9 - Math.random() * 9, g: 0, life: 6, t: 0, c: Math.random() < 0.6 ? [0.72, 0.8, 0.36] : [0.98, 0.94, 0.7], r: 1.1 + Math.random() * 0.8, k: "leaf" }; });
    if (x > 4760 && x < 5700) add(9, function () { return { x: x, y: W.smooth(x) + Math.random() * h * 0.5, vx: 9 + Math.random() * 14, vy: 3 - Math.random() * 6, g: 0, life: 6, t: 0, c: [[1, 0.98, 0.9], [0.95, 0.4, 0.32], [1, 0.86, 0.45]][Math.random() * 3 | 0], r: 0.8 + Math.random() * 0.6, k: "leaf" }; });
    if (x > 5680 && x < 6640) add(8, function () { return { x: x, y: W.smooth(x) + 6 + Math.random() * 60, vx: (Math.random() - 0.5) * 14, vy: (Math.random() - 0.5) * 8, g: 0, life: 4.5, t: 0, c: [0.86, 1, 0.46], r: 0.9, k: "fly" }; });
    if (x > 6640) add(16, function () { return { x: x, y: W.smooth(x) + Math.random() * h * 0.4, vx: (Math.random() - 0.5) * 8, vy: 7 + Math.random() * 12, g: 0, life: 5, t: 0, c: [1, 0.92, 0.6], r: 0.6 + Math.random() * 0.8, k: "mote" }; });
  }

  /* ---------------------------------------------------------------- drawing the moving parts */
  function flame(x, y, s, c, seed, lean) {
    var sets = [[1, [c[0] * 0.95, c[1] * 0.5, c[2] * 0.34], 0.92], [0.72, [c[0], c[1] * 0.84, c[2] * 0.66], 1], [0.42, [1, 0.6 + c[1] * 0.4, 0.42 + c[2] * 0.58], 1]];
    if (seed === "tier") sets = [[1, [c[0] * 0.78, c[1] * 0.78, c[2] * 0.78], 0.92], [0.72, c, 1], [0.42, [c[0] * 0.3 + 0.7, c[1] * 0.3 + 0.7, c[2] * 0.3 + 0.7], 1]];
    var sd = typeof seed === "number" ? seed : x * 0.37;
    sets.forEach(function (q) {
      var L = [], R = [], n = 7, k = q[0] * s, hh = 15 * k * (0.92 + 0.12 * Math.sin(T * 11 + sd)), i;
      for (i = 0; i <= n; i++) { var t = i / n, w = 4.1 * k * Math.sin(Math.PI * Math.pow(t * 0.94 + 0.06, 0.62)) * (1 - t * 0.12), sw = (Math.sin(T * 9 + sd + t * 3.6) * 1.5 + Math.sin(T * 5.3 + sd * 2) * 0.9 - (lean || 0) * 5) * t * t * s; if (i === n) w = 0.05; L.push([x + sw - w, y + t * hh]); R.push([x + sw + w, y + t * hh]); }
      var a = e.n, cc = GL.pack(q[1][0], q[1][1], q[1][2], q[2]); for (i = 0; i <= n; i++) { e.v(L[i][0], L[i][1], 0, 0, 0, cc); e.v(R[i][0], R[i][1], 0, 0, 0, cc); } for (i = 0; i < n; i++) e.q(a + i * 2, a + i * 2 + 1, a + i * 2 + 3, a + i * 2 + 2);
    });
  }
  function bonfire(x, y) {
    [[-12, 3, 14, 7], [12, 3, -13, 8], [-14, 2, 13, 2.4]].forEach(function (l) { H.limb(m, x + l[0], y + l[1], 2.6, x + l[2], y + l[3], 2.2, [0.3, 0.16, 0.1], 0.9); });
    for (var i = 0; i < 7; i++) H.put(m, S.rock, x + (i - 3) * 8, y - 1, { sx: 0.46, sy: 0.5, c: [0.3, 0.2, 0.18] });
    GL.flush(m, main({ truth: 0.35 }));
    [[-9, 1.5, 3], [9, 1.55, 7], [-4.6, 2.3, 1], [5, 2.2, 5], [0, 2.9, 2]].forEach(function (f) { flame(x + f[0], y + 4, f[1] * 1.12, [1, 0.72, 0.26], f[2], f[0] * 0.03); });
    GL.flush(e, main(), "emit");
    H.glow(so, x, y + 26, 92 + Math.sin(T * 9) * 3, [1, 0.5, 0.16], 0.6); H.glow(so, x, y + 18, 46, [1, 0.76, 0.4], 0.5);
  }
  function lampPost(l) {
    var x = l.x, y = ground(x), k = Math.min(1, (T - l.born) * 5), c = TC[l.t], b = [0.3, 0.22, 0.2], off = l.out ? Math.max(0, 1 - (T - l.out) * 4) : 1;
    H.limb(m, x - 5.4, y, 0.7, x, y + 6, 0.8, b, 0.5); H.limb(m, x + 5.4, y, 0.7, x, y + 6, 0.8, b, 0.5); H.limb(m, x, y, 0.7, x, y + 36, 0.9, b, 0.5); H.disc(m, x, y + 18, 1.7, 1.2, b, 0.5, 9);
    H.poly(m, [x - 6.4, y + 39.4, x - 4.6, y + 36, x - 1.6, y + 34.6, x + 1.6, y + 34.6, x + 4.6, y + 36, x + 6.4, y + 39.4], [0.55, 0.36, 0.22], 0.8);
    if (k * off > 0.02) l.fl = (0.95 + l.t * 0.15) * k * off; else l.fl = 0;
  }
  function pennant(x) {
    var y = ground(x), P = [], i; H.limb(m, x, y - 2, 0.9, x, y + 62, 0.7, [0.5, 0.36, 0.26], 0.5);
    for (i = 0; i < 8; i++) P.push([x + i * 4.4, y + 55 + Math.sin(T * 5 - i * 0.9) * i * 0.42]); H.ribbon(m, P, P.map(function (_, i) { return 6.4 * (1 - i / 7.4); }), [0.86, 0.26, 0.3], 0.9, [0.98, 0.5, 0.34]);
  }

  function main(o) { var r = { ox: cam.x, oy: cam.y }; if (o) for (var k in o) r[k] = o[k]; return r; }
  /** Where a sheet sits for the present camera. */
  function sheet(p, l, A) { var L = W.LAYERS[l], off = cam.y - W.smooth(cam.x); return { ox: cam.x * p, oy: W.smooth(cam.x) * p + off, fog: A.haze, fogK: L.fog, rimK: [0.5, 0.7, 0.85, 1, 0.35][l] }; }

  /* The things carried behind the wall, and the shadows they throw. */
  function carried(fn) {
    var gap = 37, loop = gap * 6, a = -54, b = -124;
    H.ORDER.forEach(function (n, i) {
      var x = a - (T * 7 + i * gap) % loop; if (x < b) return;
      var lift = Math.min(1, Math.min(a - x, x - b) / 13); lift = lift * lift * (3 - 2 * lift);
      fn(n, x, ground(-90) + 24 - (1 - lift) * 34 + Math.sin(T * 2.1 + i * 2) * 1.1, lift);
    });
  }
  function shadowPlay() {
    if (cam.x > 420) return;
    var fx = W.FIRE, fy = ground(fx) + 7, k = 3.1 + Math.sin(T * 8) * 0.012 + Math.sin(T * 5.1) * 0.014, px = (cam.x + 90) * 0.5;
    [[1.05, 0.3], [1, 0.86]].forEach(function (q) {
      carried(function (n, x, y, lift) { if (lift < 0.05) return; var s = 0.6 * k * q[0]; H.THINGS[n](sh, fx + (x - fx) * k + px, fy + (y - fy) * k - (q[0] - 1) * 40, s, [0.045, 0.014, 0.022], { a: q[1] * lift, eye: [0.7, 0.3, 0.1], t: T, c2: [0.05, 0.02, 0.035] }); });
    });
    GL.flush(sh, main({ amb: [1, 1, 1], rimK: 0, dim: 1 }));
  }
  function hall() {
    if (cam.x > 460) return;
    var F = ground(-90), i, r, c = hex("#7a4632").slice(0, 3);
    carried(function (n, x, y) { H.limb(m, x, F - 4, 0.6, x, y + 4, 0.6, [0.42, 0.27, 0.17], 0.4); H.THINGS[n](m, x, y, 0.6, [0.52, 0.3, 0.17], { t: T, c2: [0.62, 0.4, 0.22], eye: [1, 0.66, 0.3] }); });
    // the low wall, laid course by course
    for (r = 0; r < 3; r++) for (i = 0; i < 10; i++) { var w = 7.6, X = -128 + i * w + (r % 2) * 3.8, q = 0.78 + W.hash(i, r + 11) * 0.4; if (X > -52) continue; H.poly(m, [X + 0.25, F - 3 + r * 6.4, X + w - 0.25, F - 3 + r * 6.4, X + w - 0.35, F + 3 + r * 6.4, X + 0.35, F + 3 + r * 6.4], [c[0] * q, c[1] * q, c[2] * q], 0.8); }
    crowd.forEach(function (p) { if (!p.gone) PEOPLE.draw(m, p); });
    GL.flush(m, main({ truth: 0.42 }));
    bonfire(W.FIRE, ground(W.FIRE));
  }

  function lights(A) {
    var L = [], out = new Float32Array(GL.MAXL * 4), oc = new Float32Array(GL.MAXL * 3), i, hw = vw() / 2 + 40;
    var add = function (x, y, r, k, c) { var dx = x - cam.x, dy = y - cam.y; if (Math.abs(dx) < hw + r && k > 0.01) L.push([dx, dy, r, k, c, k * r - Math.max(0, Math.abs(dx) - hw)]); };
    var fl = 1 + Math.sin(T * 11) * 0.035 + Math.sin(T * 6.7) * 0.04;
    add(W.FIRE, ground(W.FIRE) + 24, 250, 1.5 * fl, [1, 0.52, 0.2]);
    if (st.mode !== "title" && !st.planted) add(hero.tip[0], hero.tip[1] + 6, 60 + 90 * st.fuel, (0.25 + 0.95 * st.fuel) * fl * (1 - 0.55 * A.truth), [1, 0.66, 0.32]);
    st.lamps.forEach(function (l) { if (l.fl) add(l.x, ground(l.x) + 46, 92 + l.t * 14, 0.95 * l.fl * fl * (1 - 0.35 * A.truth), TC[l.t]); });
    if (st.spark) add(st.spark.x, st.spark.y, 170, 1.7, TC[st.spark.t]);
    if (beams) add(beams.x, beams.y, 300, 1.4 * (1 - beams.t / beams.d), beams.c);
    W.LIGHTS.forEach(function (l) { add(l.x, l.y, l.r, l.k, l.c); });
    W.SHAFTS.forEach(function (q) { add(q[0] - 34, W.smooth(q[0]) + 8, 96, 0.5 * q[1], [1, 0.95, 0.74]); });
    L.sort(function (a, b) { return b[5] - a[5]; });
    var n = Math.min(GL.MAXL, L.length); for (i = 0; i < n; i++) { out.set(L[i].slice(0, 4), i * 4); oc.set(L[i][4], i * 3); }
    return { L: out, LC: oc, LN: n };
  }

  function sky(A) {
    if (cam.x < 2700) return;
    var w = vw(), i, base = W.smooth(cam.x), dusk = ramp(cam.x, 5300, 5900), c = A.haze.map(function (v, k) { return Math.min(1, v * 0.35 + A.bot[k] * 0.5 + 0.2 * (1 - dusk)); }), al = 0.9 * (1 - ramp(cam.x, 5900, 6150)) + 0.8 * ramp(cam.x, 6500, 6800);
    if (al > 0.02) for (i = 0; i < 7; i++) { var span = w + 260, x = ((i * 173 + T * (1.6 + i * 0.3) - (cam.x - 3000) * 0.07) % span + span) % span - span / 2, y = base + 132 + W.hash(i, 31) * 150, s = 0.6 + W.hash(i, 32) * 0.9; H.put(sh, S.cloud, cam.x + x, y, { s: s, c: [c.map(function (v, k) { return v * 0.72 + A.mid[k] * 0.24; }), c], a: al, flip: i % 2, w: 1.6 }); }
    if (cam.x > 4700 && cam.x < 5750 || cam.x > 6600) for (i = 0; i < 5; i++) { var fx = ((T * 17 + i * 23) % (w + 340)) - w / 2 - 60, fy = base + 190 + i * 9 + Math.sin(T * 0.8 + i) * 6 + (i % 2) * 8, q = Math.sin(T * 5.2 + i * 1.3); H.put(sh, S.eagle, cam.x + fx, fy, { sx: 0.42, sy: 0.3 + q * 0.24, c: cam.x > 6600 ? [0.5, 0.24, 0.16] : [0.3, 0.3, 0.42], w: 0.5 }); }
    GL.flush(sh, main({ amb: [1, 1, 1], rimK: 0.4 }));
  }

  function render() {
    if (!ready) return;
    var A = W.air(cam.x), w = vw(), h = vh(), base = W.smooth(cam.x) - cam.y, i, near = ramp(cam.x, 2150, 3000) * (1 - ramp(cam.x, 3060, 3420)), fire = 1 - ramp(cam.x, 60, 560), K = lights(A);
    var LK = W.LAKE, overLake = ramp(cam.x, LK.a - 260, LK.a + 60) * (1 - ramp(cam.x, LK.b - 60, LK.b + 260));
    var hor = base + 14 + (LK.line + 14 - W.smooth(cam.x)) * overLake, fl = 1 + Math.sin(T * 10) * 0.03 + Math.sin(T * 6.1) * 0.035;
    var mouthX = Math.max(-w * 0.1, Math.min(w * 0.62, (W.MOUTH + 120 - cam.x) * 0.42)), sy = hor + 8 + 96 * ramp(cam.x, 6600, 7300) + 60 * ramp(cam.x, 7300, 8300), sr = 30 + 16 * ramp(cam.x, 6700, 7100) + 34 * ramp(cam.x, 7300, 8200);
    var sunC = W.key([[6500, [1, 0.42, 0.2]], [7000, [1, 0.72, 0.34]], [7800, [1, 0.88, 0.6]]], cam.x);
    var hot = fire > 0.01 ? [W.FIRE + 4 - cam.x - (cam.x + 90) * -0.5, ground(W.FIRE) + 52 - cam.y, 205, 0.98 * fire * fl] : [mouthX, base + 118, 190, near * 0.62], hotC = fire > 0.01 ? [0.98, 0.42, 0.12] : [1, 0.95, 0.74];
    var ray = 0, at = [0, 0];
    if (fire > 0.01) { ray = 0.42 * fire; at = [W.FIRE - cam.x, ground(W.FIRE) + 26 - cam.y]; } else if (near > 0.01) { ray = 0.5 * near; at = [mouthX, base + 128]; } else if (A.sun > 0.01) { ray = 0.5 * A.sun; at = [w * 0.17, sy]; } else if (A.moon > 0.01) { ray = 0.25 * A.moon; at = [w * 0.2, base + 205]; }
    var white = st.white * st.white * (3 - 2 * st.white), F = st.flash, fk = Math.max(white * 0.96, st.flashK), fc = white * 0.96 >= st.flashK ? [1, 0.985, 0.92] : F;
    GL.begin({ scale: SC * dpr * cam.zoom, cx: cam.x, cy: cam.y, time: T % 1000, top: A.top, mid: A.mid, bot: A.bot, haze: A.haze, sunC: sunC, sun: [w * 0.17, sy, sr, A.sun], moon: [w * 0.2, base + 205, A.moon], hot: hot, hotC: hotC,
      wall: A.wall, stars: A.stars, hor: hor, L: K.L, LC: K.LC, LN: K.LN, amb: A.amb, fog: A.haze, rim: A.rim, sunDir: near > 0.3 && cam.x < 3000 ? [0.92, 0.4] : A.sun > 0.2 ? [0.66, 0.75] : [0.42, 0.91], shx: cam.sx, shy: cam.sy,
      ray: ray, rayAt: at, bloom: 0.8, dark: st.dark * (1 - 0.45 * A.truth), darkAt: [hero.tip[0] - cam.x - 6, hero.tip[1] - 14 - cam.y, 70 + 170 * st.fuel], vig: 0.62 - 0.34 * ramp(cam.x, 2700, 3200) + 0.2 * A.stars, flash: [fc[0], fc[1], fc[2], fk] });
    if (cam.x > 5500) at = [w * 0.17, sy];
    sky(A); shadowPlay();
    // the roof hangs lower on short screens, so the cave always frames the view
    var topAt = h / 2 - base, drop = Math.min(0, topAt - 306);
    for (i = 0; i < 3; i++) {
      var o = sheet(W.LAYERS[i].p, i, A), B = W.BAKED[i], ro = { ox: o.ox, oy: o.oy - drop * (1 - ramp(cam.x, 2850, 3060)), fog: o.fog, fogK: o.fogK, rimK: o.rimK };
      if (i === 1 && overLake > 0.01) {
        var sl = LK.line + 26 - 60 * (1 - overLake), sw = w, s0 = [A.mid[0] * 0.62, A.mid[1] * 0.74, A.mid[2] * 0.84], s1 = [A.top[0] * 0.8, A.top[1] * 0.86, A.top[2] * 0.9], v0 = m.v(cam.x - sw, sl, 0, 0, 0, GL.pack(s0[0], s0[1], s0[2], 1)); m.v(cam.x + sw, sl, 0, 0, 0, GL.pack(s0[0], s0[1], s0[2], 1)); m.v(cam.x + sw, sl - 60, 0, 0, 0, GL.pack(s1[0], s1[1], s1[2], 1)); m.v(cam.x - sw, sl - 60, 0, 0, 0, GL.pack(s1[0], s1[1], s1[2], 1)); m.q(v0, v0 + 1, v0 + 2, v0 + 3); GL.flush(m, main({ amb: [1, 1, 1] }));
        var X = cam.x + 40 - (cam.x - 4230) * 0.16, q = 1.05; H.THINGS.ship(m, X, sl - 12 + Math.sin(T * 0.9) * 0.8, q, [0.5, 0.27, 0.2], { t: T * 0.5, c2: [0.95, 0.88, 0.74] }); GL.flush(m, main({ fog: A.haze, fogK: 0.16 }));
      }
      if (B.props) GL.draw(B.props, o); GL.draw(B.floor, o); GL.draw(B.roof, ro);
    }
    var M = W.BAKED[3], mo = main(), mr = { ox: cam.x, oy: cam.y - drop * (1 - ramp(cam.x, 2850, 3060)) };
    GL.draw(M.props, mo); GL.draw(M.emit, mo, "emit");
    bats.forEach(function (b) { if (Math.abs(b.x - cam.x) > w) return; if (b.t < 0) H.put(m, S.eagle, b.x, b.y + drop, { sx: 0.13, sy: -0.36, c: [0.12, 0.08, 0.12], w: 0.4 }); else H.put(m, S.eagle, b.x, b.y + drop, { sx: 0.32, sy: 0.2 + Math.sin(b.t * 24) * 0.26, c: [0.1, 0.07, 0.1], w: 0.4 }); });
    GL.flush(m, mo);
    GL.draw(M.floor, mo); GL.draw(M.roof, mr);
    hall();
    st.lamps.forEach(function (l) { if (Math.abs(l.x - cam.x) < w) lampPost(l); });
    if (st.rival > 0 && Math.abs(st.rival - cam.x) < w) pennant(st.rival);
    GL.flush(m, mo);
    st.lamps.forEach(function (l) { if (l.fl && Math.abs(l.x - cam.x) < w) { var y = ground(l.x) + 39; flame(l.x, y, l.fl, TC[l.t], "tier"); H.glow(so, l.x, y + 7, 26 + l.t * 5, TC[l.t], 0.46 * l.fl); } });
    GL.flush(e, mo, "emit");
    if (st.mode !== "title") {
      var tr = { truth: Math.max(ramp(hero.x, 3000, 4500), 0.02) };
      for (i = followers.length - 1; i >= 0; i--) PEOPLE.draw(m, followers[i]);
      PEOPLE.draw(m, hero); GL.flush(m, main(tr));
      if (st.fuel > 0.04) { flame(hero.tip[0], hero.tip[1] - 1.4, 0.34 + 0.62 * st.fuel, [1, 0.74, 0.3], 4, hero.v * 0.004); H.glow(so, hero.tip[0], hero.tip[1] + 5, 16 + 22 * st.fuel, [1, 0.6, 0.24], 0.5 * st.fuel * (1 - 0.5 * A.truth)); }
      GL.flush(e, mo, "emit");
    }
    GL.draw(M.front, mo);
    if (overLake > 0.01) { var a0 = Math.max(LK.a, cam.x - w), b0 = Math.min(LK.b, cam.x + w); if (b0 > a0) { var z = GL.pack(1, 1, 1, 1), n = Math.ceil((b0 - a0) / 6), v = wa.n; for (i = 0; i <= n; i++) { var lx = a0 + (b0 - a0) * i / n; wa.v(lx, LK.line, 0, 0, 0, z); wa.v(lx, Math.min(LK.line, W.ground(lx)), 0, 0, 0, z); } for (i = 0; i < n; i++) wa.q(v + i * 2, v + i * 2 + 1, v + i * 2 + 3, v + i * 2 + 2); GL.water(wa, mo, LK.line - cam.y, [A.top[0] * 0.5, A.top[1] * 0.55, A.top[2] * 0.62]); } }
    // light: worms, shafts, halos, sparks
    GL.draw(M.soft, mo, "soft");
    W.WORMS.forEach(function (q) { if (Math.abs(q[0] - cam.x) > w * 0.6) return; var n = 1 + (q[2] / 11 | 0), tw = 0.55 + 0.45 * Math.sin(T * 1.3 + q[3] * 30); for (var j = 0; j < n; j++) H.disc(e, q[0], q[1] + drop - q[2] * (j + 1) / n, 0.5 + 0.35 * (j === n - 1), 0, [0.5 * tw + 0.2, 0.95 * tw, 0.9 * tw], 0.2, 6); H.glow(so, q[0], q[1] + drop - q[2], 9, [0.35, 0.95, 0.9], 0.4 * tw); });
    W.SHAFTS.forEach(function (q) { if (Math.abs(q[0] - cam.x) > w) return; var y = W.roof(3, q[0]) + 30, g = W.smooth(q[0]); H.beam(so, q[0] + 26, y, 7 * q[1], q[0] - 40, g - 6, 27 * q[1], [1, 0.95, 0.76], 0.3 * q[1]); });
    var ins = ramp(cam.x, 2500, 2960) * (1 - ramp(cam.x, 3010, 3080)); if (ins > 0.01) for (i = 0; i < 3; i++) H.beam(so, W.MOUTH + 120, W.smooth(W.MOUTH) + 150 + i * 30, 16, W.MOUTH - 200 - i * 60, W.smooth(W.MOUTH) - 20 + i * 40, 44, [1, 0.96, 0.8], 0.2 * ins);
    if (cam.x > 3000 && cam.x < 3800) for (i = 0; i < 6; i++) { var bx = 3090 + i * 118; if (Math.abs(bx - cam.x) < w) H.beam(so, bx + 70, W.smooth(bx) + 240, 10, bx - 30, W.smooth(bx) - 4, 26, [1, 0.97, 0.7], 0.2); }
    if (st.spark) { var s = st.spark, P = s.trail; if (P.length > 2) H.ribbon(e, P, P.map(function (_, j) { return 0.3 + 3.2 * j / P.length; }), TC[s.t].concat([0]), 0.3, TC[s.t].concat([1])); H.disc(e, s.x, s.y, 4.4, 0, [1, 0.97, 0.9], 1, 16); H.glow(so, s.x, s.y, 58, TC[s.t], 1); }
    rings.forEach(function (r) { if (r.t < 0) return; var u = r.t / r.d, R = r.r * (1 - Math.pow(1 - u, 3)), n = 40, al = 0.7 * (1 - u), j, a = e.n, wd = 2.6 * (1 - u) + 0.3; for (j = 0; j <= n; j++) { var an = j / n * Math.PI * 2, cx = Math.cos(an), sx = Math.sin(an), cc = GL.pack(r.c[0], r.c[1], r.c[2], al); e.v(r.x + cx * R, r.y + sx * R, 0, 0, 0, cc); e.v(r.x + cx * (R - wd), r.y + sx * (R - wd), 0, 0, 0, cc); } for (j = 0; j < n; j++) e.q(a + j * 2, a + j * 2 + 2, a + j * 2 + 3, a + j * 2 + 1); });
    if (beams) { var bk = Math.sin(Math.PI * Math.min(1, beams.t / beams.d * 1.15 + 0.12)); for (i = 0; i < beams.n; i++) { var ba = i / beams.n * Math.PI * 2 + beams.t * 0.35, bl = (150 + 70 * (i % 2)) * (0.5 + 0.5 * bk); H.beam(so, beams.x, beams.y, 1.5, beams.x + Math.cos(ba) * bl, beams.y + Math.sin(ba) * bl, 17 + 6 * (i % 2), beams.c, 0.5 * Math.max(0, bk)); } H.glow(so, beams.x, beams.y, 110, beams.c, 0.8 * Math.max(0, bk)); }
    parts.forEach(drawPart);
    GL.flush(e, mo, "emit"); GL.flush(so, mo, "soft");
    var fo = sheet(W.LAYERS[4].p, 4, A); fo.fogK = 0; GL.draw(W.BAKED[4].floor, fo);
    GL.end();
  }
  function drawPart(o) {
    if (o.t < 0) return; var u = o.t / o.life, a = Math.min(1, (1 - u) * 3), c = o.c;
    if (o.k === "smoke") { H.glow(so, o.x, o.y, o.r * (3 + u * 6), c, 0.22 * a); return; }
    if (o.k === "mote" || o.k === "fly") { a = Math.sin(Math.PI * u) * (o.k === "fly" ? 0.4 + 0.6 * Math.max(0, Math.sin(T * 3 + o.x)) : 0.75); H.mark(e, o.x, o.y, o.r, c, a); if (o.k === "fly") H.glow(so, o.x, o.y, 9, c, 0.6 * a); return; }
    if (o.k === "leaf") { H.put(sh, S.leaf, o.x + Math.sin(o.t * 2 + o.y) * 4, o.y, { s: o.r * 0.7, r: o.t * 1.6 + o.r * 9, c: c, a: Math.min(1, Math.sin(Math.PI * u) * 3), w: 0.3 }); if (sh.n > 1500) GL.flush(sh, main()); return; }
    if (o.k === "drip") { H.limb(e, o.x, o.y, 0.3, o.x, o.y + 4, 0.1, [c[0], c[1], c[2], 0.8], 0.1); return; }
    if (o.k === "spin") { H.mark(e, o.x + Math.sin(o.t * 3 + o.r * 7) * 3, o.y, o.r * (0.5 + 0.5 * Math.abs(Math.sin(o.t * 5 + o.r * 5))), c, a); return; }
    H.mark(e, o.x, o.y, o.r * (o.k === "ember" ? 1 - u * 0.6 : 1), c, a);
  }

  var api = {
    init: init, resize: resize, step: step, render: function () { render(); if (ready && sh.m) sh.clear(); }, home: home, begin: begin, light: light, go: go, fall: fall, free: free, miss: miss, fizz: fizz, relight: relight, restore: restore, wait: wait,
    set feet(v) { cam.feet = v; }, get feet() { return cam.feet; }, set side(v) { cam.side = v; }, set room(v) { cam.room = v; }, set mode(v) { st.mode = v; }, get mode() { return st.mode; },
    /** How much of the torch is left, 1 to 0, and how far the dark has closed in. */
    burn: function (k) { st.fuel = k; st.want = Math.pow(1 - k, 1.25) * 0.92; }, calm: function () { st.want = 0; },
    pose: function (p) { hero.pose = p; }, hero: hero, cam: cam, state: st, onMouth: null, isReady: function () { return ready; },
    goto: function (x) { st.mode = "run"; hero.x = x; st.target = x; hero.v = 0; cam.snap = true; st.crossed = x > W.MOUTH; followers.forEach(function (p, i) { p.x = x - 23 * (i + 1); }); },
    get bright() { return W.air(cam.x).bright; }, get scale() { return SC; }, set quality(q) { if (q !== quality) { quality = q; resize(css.w, css.h); } }, get quality() { return quality; }, get time() { return T; }
  };
  return api;
})();
