/* Thrillion people: jointed paper puppets, posed from a few numbers each frame.
   Feet are planted on the ground and the knees and elbows follow from that. */
var PEOPLE = (function () {
  "use strict";
  var H = SHAPES, hex = H.hex;
  var HEAD = H.shape("-1.7,-1.2* -2.4,1.4 -4.1,3.4 -4.9,6.2 -4.2,9.2 -1.8,11.2 1.2,11.5 3.6,10.2 4.4,8.2 4.5,7.1* 6,5.3* 4.9,4.8 5.1,4 4.8,3.3 5,2.2 4.1,0.8 2.2,0.6 1.6,-1.2*", 0.8);
  var BEARD = H.shape("-1.2,2.8 0.2,4.3 2.4,4.2 4.9,4.1* 5.6,2.2 5.4,-0.4 3.8,-2.2* 2,-1.2 0,0.4", 0.7);
  var HAIR = H.shape("4.6,7.9* 5,9.6 3.6,11.4 1.4,12.6 -1.4,12.5 -3.8,11.2 -5.5,9 -6,6.2 -5.4,3.6 -3.8,1.8 -2.2,2.4 -2.4,4.8 -1.2,6.4 0.2,6.6 0.8,8.2 2.6,8.7", 0.8);
  var LONG = H.shape("4.6,7.9* 5,9.6 3.4,11.6 0.8,12.6 -2.2,12.2 -5,9.8 -6.4,6 -7,1.4 -8,-2.6 -6.2,-4.6 -4,-3.2 -2.6,0.8 -2.4,4.8 -1.2,6.4 0.2,6.6 0.8,8.2 2.6,8.7", 0.8);
  var BUN = H.shape("-9,8.2 -8.2,10.4 -5.8,10.8 -4.2,9 -5,6.6 -7.4,6", 0.7);

  var HERO = { h: 1, skin: hex("#c98355"), tunic: hex("#f3e4c4"), cloak: hex("#c23a2c"), hair: hex("#3a2018"), beard: 1, torch: 1, hem: hex("#d9a441") };
  var CAST = [
    { h: 0.94, skin: hex("#8a5636"), tunic: hex("#3f8f86"), cloak: hex("#2a5f6b"), hair: hex("#1d1512"), long: 1, bun: 1, hem: hex("#e9c46a") },
    { h: 1.03, skin: hex("#d29a6a"), tunic: hex("#d98a2b"), cloak: hex("#8f4d1e"), hair: hex("#8d8378"), beard: 1, hem: hex("#fff0cf") },
    { h: 0.88, skin: hex("#b87a4f"), tunic: hex("#7a63b0"), cloak: hex("#4b3a7d"), hair: hex("#4a2a18"), long: 1, hem: hex("#f1d38a") },
    { h: 0.98, skin: hex("#6d4329"), tunic: hex("#c8d08a"), cloak: hex("#6f8a3c"), hair: hex("#140f0e"), beard: 0, hem: hex("#c23a2c") }
  ];

  /** Two-bone reach: the joint between a and b, bending to the side `s`. */
  function joint(ax, ay, bx, by, l1, l2, s) {
    var dx = bx - ax, dy = by - ay, d = Math.min(l1 + l2 - 0.02, Math.max(Math.abs(l1 - l2) + 0.02, Math.sqrt(dx * dx + dy * dy) || 0.01));
    var a = Math.atan2(dy, dx), c = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
    return [ax + Math.cos(a + c * s) * l1, ay + Math.sin(a + c * s) * l1, ax + Math.cos(a) * d, ay + Math.sin(a) * d];
  }
  function make(look, x) {
    var p = { look: look, x: x, y: 0, dir: 1, ph: Math.random() * 6, v: 0, pose: "idle", t: Math.random() * 9, cloth: [], lift: 0, tilt: 0, k: {}, tip: [x, 50] };
    for (var i = 0; i < 7; i++) p.cloth.push([x - 3, 34 - i * 4, x - 3, 34 - i * 4]);
    return p;
  }
  function ease(p, key, to, rate, dt) { var c = p.k[key]; if (c === undefined) c = to; c += (to - c) * (1 - Math.exp(-rate * dt)); p.k[key] = c; return c; }

  /** Works out where every joint is. `ground` gives the height of the floor at x. */
  function pose(p, dt, ground) {
    var s = p.look.h, v = Math.abs(p.v), D = p.dir, run = Math.max(0, Math.min(1, (v - 70) / 90)), go = Math.min(1, v / 26), J = {};
    p.t += dt;
    var sit = ease(p, "sit", p.pose === "sit" ? 1 : 0, 5, dt), fly = ease(p, "fly", p.pose === "fly" ? 1 : 0, 9, dt), sad = ease(p, "sad", p.pose === "sad" ? 1 : 0, 5, dt);
    var cheer = ease(p, "cheer", p.pose === "cheer" ? 1 : 0, 9, dt), shade = ease(p, "shade", p.pose === "shade" ? 1 : 0, 6, dt), g = go * (1 - fly) * (1 - sit);
    var br = Math.sin(p.t * 1.9), a = p.ph * Math.PI * 2, base = ground(p.x) + p.lift, lean = (0.05 + 0.24 * run) * g + 0.08 * sad + 1.02 * fly - 0.1 * cheer - 0.12 * shade + 0.1 * sit + p.tilt;
    var bob = g * (Math.abs(Math.sin(a)) * (1.3 + 2.6 * run) - 0.9);
    var hy = base + s * (22.6 * (1 - sit) + 3.2 * sit + bob + br * 0.16 * (1 - go) - sad * 0.8) + fly * 4, hx = p.x;
    J.hip = [hx, hy];
    var tx = Math.sin(lean) * D, ty = Math.cos(lean), T = s * (13.4 + br * 0.12);
    J.neck = [hx + tx * T, hy + ty * T];
    J.lean = lean;
    // feet: planted for half the stride, swung through for the other half
    var st = s * (6.4 + 8.6 * run), L1 = 11 * s, L2 = 11.4 * s; J.feet = []; J.knees = [];
    for (var i = 0; i < 2; i++) {
      var q = (p.ph + i * 0.5) % 1, fx, fy, ang = 0;
      if (q < 0.5) { fx = st * (1 - 4 * q); fy = 0; } else { var u = (q - 0.5) * 2; fx = st * (-1 + 2 * u); fy = Math.sin(u * Math.PI) * (3.2 + 7 * run) * s; ang = -Math.cos(u * Math.PI) * (0.5 + run * 0.6); if (u < 0.4) fy += run * 3 * s; }
      fx *= g; fy *= g; ang *= g;
      fx += (1 - go) * (i ? 2.7 : -2.3) * s * (1 - sit) * (1 - fly);
      var X = p.x + fx * D, Y = ground(X) + p.lift + fy + 0.9 * s;
      if (sit > 0.01) { X += (p.x + D * s * (12.5 + i * 2.2) - X) * sit; Y += (ground(X) + 0.9 * s - Y) * sit; }
      if (fly > 0.01) { var fxx = hx - D * s * (17 + i * 3.4), fyy = hy - s * (6.5 - i * 4 + Math.sin(p.t * 9 + i) * 0.8); X += (fxx - X) * fly; Y += (fyy - Y) * fly; }
      var K = joint(hx, hy, X, Y, L1, L2, D);
      J.knees.push([K[0], K[1]]); J.feet.push([K[2], K[3], ang - fly * 0.9]);
    }
    // arms: a swing, a torch held up, and the poses that take over
    var sh = [J.neck[0] - tx * 1.8 * s, J.neck[1] - ty * 1.8 * s], sw = Math.sin(a) * (0.55 + 0.5 * run) * g, A1 = 7.8 * s, A2 = 7.6 * s; J.sh = sh; J.hands = []; J.elbows = [];
    for (i = 0; i < 2; i++) {
      var ax, ay;
      if (i === 0 && p.look.torch) { ax = 8.6 + sw * 0.8; ay = 5.4 + br * 0.3 * (1 - go) + Math.abs(sw) * 0.8; ax += (5 - ax) * sad; ay += (-9 - ay) * sad; ax += (4.6 - ax) * cheer; ay += (14.4 - ay) * cheer; ax += (15 - ax) * fly; ay += (4.5 - ay) * fly; ax += (7 - ax) * shade; ay += (-9.5 - ay) * shade; }
      else {
        var k = i ? -1 : 1; ax = Math.sin(sw * k * 1.2) * 11 + 1.4 + run * 3 * g; ay = -13.4 + Math.abs(sw) * 3 + run * 4 * g;
        ax += (4 - ax) * sad; ay += (-13.5 - ay) * sad;
        ax += ((i ? -4.5 : 4) - ax) * cheer; ay += ((13.4 + Math.sin(p.t * 9 + i) * 0.8) - ay) * cheer; ax += (-6 - i * 4 - ax) * fly; ay += (-10 + i * 3 - ay) * fly;
        if (i === 1 || !p.look.torch) { ax += (7.2 - ax) * shade * (i === 1 ? 1 : 0); ay += (6.6 - ay) * shade * (i === 1 ? 1 : 0); }
        ax += (10.4 - ax) * sit; ay += (-6.5 - i - ay) * sit;
      }
      ax *= s; ay *= s;
      var hxx = sh[0] + ax * D, hyy = sh[1] + ay;
      var E = joint(sh[0], sh[1], hxx, hyy, A1, A2, (ay > 0 && !(i === 0 && p.look.torch)) || shade > 0.5 && i === 1 ? D : -D);
      J.elbows.push([E[0], E[1]]); J.hands.push([E[2], E[3]]);
    }
    J.headR = (-lean * 0.75 - 0.32 * sad + 0.14 * shade + 0.1 * cheer + (p.look.torch ? 0 : br * 0.02) + 0.16 * sit) * -D + (p.nod || 0) * D;
    J.torchR = (-0.2 - 0.12 * g - lean * 0.25 - 0.95 * fly - 1.15 * sad + 0.14 * cheer) * D + Math.sin(a) * 0.07 * g;
    if (shade > 0.01) J.torchR += (-0.6 * D) * shade;
    p.J = J;
    // the cloak hangs from the shoulders and trails behind
    var c = p.cloth, ox = sh[0] - 1.6 * s * D, oy = sh[1] + 0.8 * s, len = 4.15 * s, sub = Math.min(3, Math.max(1, Math.ceil(dt / 0.012))), h = dt / sub;
    if (Math.abs(c[0][0] - ox) > 60 || Math.abs(c[0][1] - oy) > 60) for (i = 0; i < 7; i++) { c[i][0] = c[i][2] = ox - D * i * 0.6; c[i][1] = c[i][3] = oy - i * len; }
    for (var n = 0; n < sub && dt > 0; n++) {
      for (i = 1; i < 7; i++) {
        var o = c[i], vx = (o[0] - o[2]) * 0.93, vy = (o[1] - o[3]) * 0.93; o[2] = o[0]; o[3] = o[1];
        o[0] += Math.max(-9, Math.min(9, vx)) + (Math.sin(p.t * 5 + i * 0.8) * (3 + v * 0.16) - D * (5 + v * 0.55)) * h * h * 9; o[1] += Math.max(-9, Math.min(9, vy)) - 240 * h * h + Math.sin(p.t * 7 + i) * v * 0.35 * h * h * 9;
      }
      c[0][0] = c[0][2] = ox; c[0][1] = c[0][3] = oy;
      for (var it = 0; it < 4; it++) for (i = 1; i < 7; i++) {
        var P = c[i - 1], Q = c[i], dx = Q[0] - P[0], dy = Q[1] - P[1], d = Math.sqrt(dx * dx + dy * dy) || 0.01, f = (d - len) / d;
        if (i === 1) { Q[0] -= dx * f; Q[1] -= dy * f; } else { P[0] += dx * f * 0.5; P[1] += dy * f * 0.5; Q[0] -= dx * f * 0.5; Q[1] -= dy * f * 0.5; }
        var fl = ground(Q[0]) + 1.5; if (Q[1] < fl && !p.lift) Q[1] = fl;
        // keep the cloth behind the back rather than through the legs
        if ((Q[0] - ox) * D > -0.35 * i * s) Q[0] = ox - D * 0.35 * i * s;
      }
    }
    var tl = 12.5 * s; p.tip = [J.hands[0][0] - Math.sin(J.torchR) * tl, J.hands[0][1] + Math.cos(J.torchR) * tl];
    return J;
  }

  function shade(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
  /** Adds the posed figure to a mesh, back to front. */
  function draw(m, p) {
    var J = p.J, L = p.look, s = L.h, D = p.dir, i; if (!J) return;
    var back = shade(L.skin, 0.72);
    function leg(i, c) {
      var k = J.knees[i], f = J.feet[i], r = f[2] * D;
      H.limb(m, J.hip[0], J.hip[1], 2.7 * s, k[0], k[1], 1.9 * s, c); H.limb(m, k[0], k[1], 1.95 * s, f[0], f[1], 1.05 * s, c);
      H.limb(m, f[0] - 0.7 * D * s, f[1] - 0.1 * s, 0.95 * s, f[0] + Math.cos(r) * 3.8 * D * s, f[1] + (Math.sin(r) * 3.8 * D - 0.3) * s, 0.62 * s, c, 0.5);
    }
    function arm(i, c, sl) {
      H.limb(m, J.sh[0], J.sh[1], 1.9 * s, J.elbows[i][0], J.elbows[i][1], 1.4 * s, c); H.limb(m, J.elbows[i][0], J.elbows[i][1], 1.35 * s, J.hands[i][0], J.hands[i][1], 0.95 * s, c); H.disc(m, J.hands[i][0], J.hands[i][1], 1.35 * s, 0, c, 0.6, 9);
      if (sl) H.limb(m, J.sh[0], J.sh[1], 2.5 * s, J.sh[0] + (J.elbows[i][0] - J.sh[0]) * 0.55, J.sh[1] + (J.elbows[i][1] - J.sh[1]) * 0.55, 2.3 * s, sl);
    }
    arm(1, back, shade(L.tunic, 0.72)); leg(1, back);
    var W = [2.6, 4.4, 5.5, 6, 6, 5.4, 4.2].map(function (w) { return w * s * (p.k.sit > 0.5 ? 0.7 : 1); });
    if (!(p.k.sit > 0.5)) H.ribbon(m, p.cloth, W, L.cloak, 1, shade(L.cloak, 0.7));
    leg(0, L.skin);
    // the tunic: shoulders to belt, then a skirt that follows the thighs
    var hx = J.hip[0], hy = J.hip[1], nx = J.neck[0], ny = J.neck[1], ux = (nx - hx) / (13.4 * s), uy = (ny - hy) / (13.4 * s), px = uy * D, py = -ux * D;
    var at = function (along, across) { return [hx + ux * along * s + px * across * s, hy + uy * along * s + py * across * s]; };
    var kn = [0, 1].map(function (i) { return [hx + (J.knees[i][0] - hx) * 0.82, hy + (J.knees[i][1] - hy) * 0.82]; });
    var fr = (kn[0][0] - kn[1][0]) * D > 0 ? kn[0] : kn[1], bk = fr === kn[0] ? kn[1] : kn[0], fl = Math.sin(p.t * 6) * 0.4 * Math.min(1, Math.abs(p.v) / 40);
    var F1 = [fr[0] + 2.9 * D * s, fr[1] - 0.6 * s + fl], B1 = [bk[0] - (3.3 + fl) * D * s, bk[1] - 0.8 * s];
    var pts = [].concat(at(13.2, -2.4), at(8, -3.5), at(3.4, -3), at(0, -3.9), B1, [(B1[0] + F1[0]) / 2, (B1[1] + F1[1]) / 2 - 1.2 * s], F1, at(0, 3.7), at(3.4, 2.7), at(8, 3.6), at(12.4, 2.4));
    H.poly(m, pts, L.tunic, 1);
    H.ribbon(m, [B1, [(B1[0] + F1[0]) / 2, (B1[1] + F1[1]) / 2 - 1 * s], F1], 0.55 * s, L.hem, 0.3); H.ribbon(m, [at(3.4, -3.1), at(3, 2.8)], 0.7 * s, L.hem, 0.3);
    // a last link of chain still on the ankle
    if (L.torch) { var f0 = J.feet[0]; H.limb(m, f0[0] - 1.2 * s, f0[1] + 2 * s, 0.7 * s, f0[0] + 1.3 * s, f0[1] + 2 * s, 0.7 * s, [0.5, 0.47, 0.5], 0.4); for (i = 1; i < 4; i++) H.disc(m, f0[0] - D * (1.3 + i * 1.1) * s, f0[1] + (1.9 - i * 0.75) * s, 0.62 * s, 0.5 * s, [0.46, 0.43, 0.47], 0.35, 7); }
    // head
    var hr = J.headR, ho = { s: s, flip: D < 0, r: hr }, set = function (sh, c) { H.put(m, sh, nx, ny - 0.3 * s, { s: ho.s, flip: ho.flip, r: ho.r, c: c }); };
    H.limb(m, nx - ux * 2 * s, ny - uy * 2 * s, 1.9 * s, nx + ux * 1.5 * s, ny + uy * 1.5 * s, 1.6 * s, shade(L.skin, 0.86));
    if (L.bun) set(BUN, L.hair);
    set(HEAD, L.skin); if (L.beard) set(BEARD, L.hair); set(L.long ? LONG : HAIR, L.hair);
    var e = [2.7 * D * s, 6.7 * s]; H.disc(m, nx + e[0] * Math.cos(hr) - e[1] * Math.sin(hr), ny - 0.3 * s + e[0] * Math.sin(hr) + e[1] * Math.cos(hr), 0.52 * s, 0.6 * s, [0.08, 0.05, 0.05], 0.2, 6);
    if (L.torch) {
      if (!p.noTorch) { var hd = J.hands[0], r = J.torchR, dx = -Math.sin(r), dy = Math.cos(r); H.limb(m, hd[0] - dx * 5 * s, hd[1] - dy * 5 * s, 0.62 * s, hd[0] + dx * 8.6 * s, hd[1] + dy * 8.6 * s, 0.95 * s, [0.42, 0.25, 0.14], 0.5); H.limb(m, hd[0] + dx * 8.4 * s, hd[1] + dy * 8.4 * s, 1.5 * s, hd[0] + dx * 11.4 * s, hd[1] + dy * 11.4 * s, 1.9 * s, [0.3, 0.17, 0.11], 0.6); }
    }
    arm(0, L.skin, L.tunic);
    if (p.k.sit > 0.5) { H.disc(m, J.feet[0][0] - 1 * D * s, J.feet[0][1] + 1.6 * s, 1.7 * s, 1.1 * s, [0.42, 0.38, 0.42], 0.5, 9); }
  }
  return { HERO: HERO, CAST: CAST, make: make, pose: pose, draw: draw };
})();
