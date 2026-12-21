/* Thrillion map: the whole journey in one picture, from the fire to the sun, with a lamp for every
   right answer. The results screen shows it and the shared picture is built around it. */
var MAP = (function () {
  "use strict";
  var W = WORLD, TIERS = THR.TIERS;
  function rgb(c, k, a) { k = k || 1; return "rgba(" + c.map(function (v) { return Math.round(Math.max(0, Math.min(1, v * k)) * 255); }).join(",") + "," + (a === undefined ? 1 : a) + ")"; }

  /** Draws the map into the box x, y, w, h of a 2D context. */
  function draw(g, bx, by, w, h, s) {
    var far = Math.max(7300, s.dist + 300), x0 = -230, sx = w / (far - x0), top = W.smooth(far), sy = h * 0.5 / Math.max(760, top), foot = by + h * 0.86, i, x;
    var X = function (m) { return bx + (m - x0) * sx; }, Y = function (m) { return foot - W.smooth(m) * sy; }, u = h / 260;
    g.save(); g.beginPath(); g.rect(bx, by, w, h); g.clip();
    // the open sky, place by place
    var sky = g.createLinearGradient(X(3000), 0, X(far), 0), low = g.createLinearGradient(X(3000), 0, X(far), 0);
    for (i = 0; i <= 20; i++) { x = 3000 + (far - 3000) * i / 20; var A = W.air(x); sky.addColorStop(i / 20, rgb(A.top)); low.addColorStop(i / 20, rgb(A.bot)); }
    g.fillStyle = sky; g.fillRect(bx, by, w, h);
    var cv = document.createElement("canvas"); cv.width = Math.max(2, Math.ceil(w)); cv.height = Math.max(2, Math.ceil(h)); var c2 = cv.getContext("2d");
    var low2 = c2.createLinearGradient(X(3000) - bx, 0, X(far) - bx, 0); for (i = 0; i <= 20; i++) low2.addColorStop(i / 20, rgb(W.air(3000 + (far - 3000) * i / 20).bot));
    c2.fillStyle = low2; c2.fillRect(0, 0, w, h); c2.globalCompositeOperation = "destination-in"; var fade = c2.createLinearGradient(0, 0, 0, h * 0.9); fade.addColorStop(0.05, "rgba(0,0,0,0)"); fade.addColorStop(1, "#000"); c2.fillStyle = fade; c2.fillRect(0, 0, w, h);
    g.drawImage(cv, bx, by, w, h);
    for (i = 0; i < 46; i++) { x = 5760 + W.hash(i, 61) * 860; g.fillStyle = "rgba(255,246,225," + (0.35 + W.hash(i, 62) * 0.65) * W.air(x).stars + ")"; g.beginPath(); g.arc(X(x), by + W.hash(i, 63) * h * 0.34, (0.5 + W.hash(i, 64) * 0.7) * u, 0, 7); g.fill(); }
    var disc = function (x, y, r, c, gl) { var q = g.createRadialGradient(x, y, 0, x, y, r * gl); q.addColorStop(0, rgb(c, 1, 0.85)); q.addColorStop(1 / gl, rgb(c, 1, 0.5)); q.addColorStop(1, rgb(c, 1, 0)); g.fillStyle = q; g.beginPath(); g.arc(x, y, r * gl, 0, 7); g.fill(); g.fillStyle = rgb(c, 1.1); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    disc(X(6130), by + h * 0.15, 8 * u, [0.95, 0.95, 0.9], 2.6); disc(X(Math.min(far - 160, 7060)), Y(7000) - 44 * u, 19 * u, [1, 0.9, 0.55], 3.2);
    // hills behind
    for (var l = 0; l < 2; l++) { var hg = g.createLinearGradient(X(3000), 0, X(far), 0); for (i = 0; i <= 14; i++) { x = 3000 + (far - 3000) * i / 14; var t = W.top(l, x), a = W.air(x), f = [0.55, 0.3][l]; hg.addColorStop(i / 14, rgb(t.map(function (v, k) { return v * a.amb[k] * (1 - f) + a.haze[k] * f; }))); } g.fillStyle = hg; g.beginPath(); g.moveTo(X(2900), by + h); for (x = 2900; x <= far; x += 18) g.lineTo(X(x), Y(x) - (key(l, x) * (0.35 + W.f1(x / (260 - l * 70), 5 + l))) * u); g.lineTo(X(far), by + h); g.fill(); }
    function key(l, x) { return (l ? 26 : 46) * (1 - 0.62 * W.ramp(x, 3700, 3850) * (1 - W.ramp(x, 4600, 4800))) * (1 - 0.6 * W.ramp(x, 6300, 6900)); }
    // the mountain the cave runs through
    var rk = g.createLinearGradient(0, by, 0, by + h); rk.addColorStop(0, "#2c1a2a"); rk.addColorStop(1, "#150a14"); g.fillStyle = rk; g.beginPath(); g.moveTo(bx - 2, by - 2); g.lineTo(X(1900), by - 2);
    for (x = 1900; x <= 3060; x += 30) g.lineTo(X(x), by + h * 0.02 + (Y(3060) - 40 * u - by) * Math.pow((x - 1900) / 1160, 1.5) - W.f1(x / 90, 14) * 9 * u); g.lineTo(X(3040), Y(3040)); g.lineTo(X(3040), by + h); g.lineTo(bx - 2, by + h); g.fill();
    var cave = g.createLinearGradient(X(-200), 0, X(3040), 0); for (i = 0; i <= 14; i++) { x = -200 + 3240 * i / 14; cave.addColorStop(i / 14, x < 200 ? "#e8702a" : rgb(W.air(x).bot, x < 2300 ? 1.05 : 1)); }
    g.fillStyle = cave; g.beginPath(); g.moveTo(X(-200), Y(-200)); for (x = -200; x <= 3060; x += 20) g.lineTo(X(x), Y(x) + 1); for (x = 3060; x >= -200; x -= 14) g.lineTo(X(x), Y(x) - (34 + 9 * W.f1(x / 120, 9) - 13 * Math.max(0, W.f1(x / 26, 12) - 0.4) - 26 * (1 - W.ramp(x, -205, -80))) * u); g.closePath(); g.fill();
    // the ground, and the lake
    var gd = g.createLinearGradient(X(-200), 0, X(far), 0), edge = g.createLinearGradient(X(-200), 0, X(far), 0); for (i = 0; i <= 24; i++) { x = -200 + (far + 200) * i / 24; var tp = W.top(3, x), am = W.air(x).amb; var gc = tp.map(function (v, k) { return v * am[k]; }), lit = x < 3000 ? 1.5 : 1.25; gd.addColorStop(i / 24, rgb(gc.map(function (v, k) { return v * 0.34 + [0.09, 0.045, 0.085][k]; }), 1)); edge.addColorStop(i / 24, rgb(gc, lit)); }
    g.fillStyle = gd; g.beginPath(); g.moveTo(X(x0), by + h); for (x = x0; x <= far; x += 20) g.lineTo(X(x), Y(x)); g.lineTo(X(far), by + h); g.fill();
    var sh = g.createLinearGradient(0, by + h * 0.3, 0, by + h); sh.addColorStop(0, "rgba(16,6,14,0)"); sh.addColorStop(1, "rgba(16,6,14,.85)"); g.save(); g.clip(); g.fillStyle = sh; g.fillRect(bx, by, w, h); g.restore();
    // turf along the top, in the colour of each stretch
    g.fillStyle = edge; g.beginPath(); for (x = x0; x <= far; x += 20) g.lineTo(X(x), Y(x)); for (x = far; x >= x0; x -= 20) g.lineTo(X(x), Y(x) + (5 + 2 * W.f1(x / 70, 21)) * u); g.fill();
    g.fillStyle = "#4f97c8"; g.beginPath(); g.moveTo(X(3800), Y(3800) + 1.5 * u); g.quadraticCurveTo(X(4230), Y(4230) + 34 * u, X(4660), Y(4660) + 1.5 * u); g.fill(); g.fillStyle = "#e6d2a4"; g.fillRect(X(3790), Y(4230) - 0.6 * u, X(4670) - X(3790), 2 * u);
    var tree = function (m, k, c) { var tx = X(m), ty = Y(m) + 1; g.fillStyle = c; g.beginPath(); g.moveTo(tx, ty); g.bezierCurveTo(tx - 5 * k * u, ty - 6 * k * u, tx - 3 * k * u, ty - 18 * k * u, tx, ty - 24 * k * u); g.bezierCurveTo(tx + 3 * k * u, ty - 18 * k * u, tx + 5 * k * u, ty - 6 * k * u, tx, ty); g.fill(); };
    [[3170, 0.8], [3290, 1.1], [3420, 0.9], [3560, 1.05], [3680, 0.75], [4820, 0.7], [5560, 0.8], [5820, 0.9], [6040, 0.7], [6260, 0.95]].forEach(function (q) { tree(q[0], q[1], q[0] < 5000 ? "#2f6b43" : q[0] < 5700 ? "#6d6a34" : "#16233f"); });
    var tx = X(5160), ty = Y(5160); g.fillStyle = "#f4ead0"; for (i = 0; i < 4; i++) g.fillRect(tx + (i * 5 - 9) * u, ty - 12 * u, 2 * u, 12 * u); g.fillRect(tx - 11 * u, ty - 13.5 * u, 22 * u, 2.4 * u); g.beginPath(); g.moveTo(tx - 12 * u, ty - 13.5 * u); g.lineTo(tx, ty - 20 * u); g.lineTo(tx + 12 * u, ty - 13.5 * u); g.fill();
    disc(X(-60), Y(-60) - 6 * u, 3.4 * u, [1, 0.72, 0.3], 7);
    // the way walked, and the lamps
    if (s.dist > 0) { g.strokeStyle = "rgba(255,240,206,.95)"; g.lineWidth = 2 * u; g.lineCap = "round"; g.setLineDash([0.1, 5 * u]); g.beginPath(); for (x = 0; x <= s.dist; x += 16) g.lineTo(X(x), Y(x) - 3.4 * u); g.stroke(); g.setLineDash([]); }
    lampsOf(s.res).forEach(function (p) { var c = p.c, px = X(p.x), py = Y(p.x) - 15 * u; g.strokeStyle = "rgba(28,15,26,.9)"; g.lineWidth = 1.7 * u; g.beginPath(); g.moveTo(px, Y(p.x)); g.lineTo(px, py); g.stroke(); var q = g.createRadialGradient(px, py, 0, px, py, 15 * u); q.addColorStop(0, c + "e6"); q.addColorStop(1, c + "00"); g.fillStyle = q; g.beginPath(); g.arc(px, py, 15 * u, 0, 7); g.fill(); g.fillStyle = "#1c0f1a"; g.beginPath(); g.arc(px, py, 5 * u, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(px, py, 3.7 * u, 0, 7); g.fill(); });
    g.restore();
  }
  /** Where each lamp of a run stands. */
  function lampsOf(res) {
    var at = 0, out = [];
    (res || []).forEach(function (r) {
      if (!THR.points(r)) return;
      at += TIERS[r.t].p * 10; out.push({ x: at, t: r.t, c: TIERS[r.t].c });
      if (r.leap) { at += TIERS[r.leap.t].p * 10; out.push({ x: at, t: r.leap.t, c: TIERS[r.leap.t].c }); }
    });
    return out;
  }
  /** The picture to share: the map with the run's name, distance and seven answers' colours, but no answers. */
  function picture(s, site) {
    var c = document.createElement("canvas"), g = c.getContext("2d"), P = THR.place(s.dist), i, x = 70;
    c.width = 1080; c.height = 1080; g.fillStyle = "#1c0f1a"; g.fillRect(0, 0, 1080, 1080);
    draw(g, 0, 330, 1080, 470, s);
    g.textBaseline = "alphabetic"; g.fillStyle = "#ffb13d"; g.font = "700 58px Laila, sans-serif"; g.fillText("Thrillion", 66, 112);
    g.fillStyle = "#cdb3a6"; g.font = "500 38px 'Alegreya Sans', sans-serif"; g.textAlign = "right"; g.fillText(s.mode === "daily" ? "Day " + s.no : "Practice", 1012, 110); g.textAlign = "left";
    g.fillStyle = "#fff0d6"; g.font = "700 138px Laila, sans-serif"; g.fillText(Math.round(s.dist).toLocaleString("en-GB") + " m", 62, 262);
    g.font = "700 44px Laila, sans-serif"; g.fillText("I finished " + P.at + ".", 66, 880);
    var n = 0; s.res.forEach(function (r) { n += r.leap && r.leap.ok ? 2 : 1; }); var sq = Math.min(76, (940 - n * 12) / n);
    s.res.forEach(function (r) { var put = function (col) { g.fillStyle = col; g.beginPath(); g.moveTo(x, 922); g.lineTo(x + sq, 919); g.lineTo(x + sq - 2, 919 + sq); g.lineTo(x + 2, 922 + sq); g.fill(); x += sq + 12; }; if (!THR.points(r)) put("#4a3344"); else { put(TIERS[r.t].c); if (r.leap) { x -= 9; put(TIERS[r.leap.t].c); } } });
    if (site) { g.fillStyle = "#cdb3a6"; g.font = "500 32px 'Alegreya Sans', sans-serif"; g.fillText(site, 66, 1050); }
    void i; return c;
  }
  return { draw: draw, lampsOf: lampsOf, picture: picture };
})();
