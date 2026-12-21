/* Thrillion cut-outs: every shape on the stage, drawn as outlines and cut from flat colour.
   Outlines are "x,y" points joined by smooth curves; a * after a point makes it a sharp corner. */
var SHAPES = (function () {
  "use strict";
  var pack = GL.pack;
  function col(c, k, a) { k = k === undefined ? 1 : k; return pack(c[0] * k, c[1] * k, c[2] * k, a === undefined ? (c[3] === undefined ? 1 : c[3]) : a); }
  function hex(h, a) { var n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, a === undefined ? 1 : a]; }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, 1]; }

  /* ---------------------------------------------------------------- outlines to triangles */
  function area(p) { var s = 0, n = p.length / 2; for (var i = 0; i < n; i++) { var j = (i + 1) % n; s += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } return s / 2; }
  function ears(p) {
    var n = p.length / 2, V = [], out = [], i;
    for (i = 0; i < n; i++) V.push(i);
    function cr(a, b, c) { return (p[b * 2] - p[a * 2]) * (p[c * 2 + 1] - p[a * 2 + 1]) - (p[b * 2 + 1] - p[a * 2 + 1]) * (p[c * 2] - p[a * 2]); }
    var guard = n * n + 20, k = 0;
    while (V.length > 3 && guard-- > 0) {
      var m = V.length, a = V[(k + m - 1) % m], b = V[k % m], c = V[(k + 1) % m], ok = cr(a, b, c) > 1e-9;
      if (ok) for (i = 0; i < m; i++) {
        var q = V[i];
        if (q === a || q === b || q === c) continue;
        if (cr(a, b, q) >= 0 && cr(b, c, q) >= 0 && cr(c, a, q) >= 0) { ok = false; break; }
      }
      if (ok) { out.push(a, b, c); V.splice(k % m, 1); guard = V.length * V.length + 20; if (k >= V.length) k = 0; } else k = (k + 1) % m;
    }
    if (V.length >= 3) for (i = 1; i < V.length - 1; i++) out.push(V[0], V[i], V[i + 1]);
    return out;
  }
  /** Closed smooth outline through control points; sharp corners stay sharp. */
  function curve(s, sub) {
    var raw = s.trim().split(/\s+/).map(function (t) { var sh = t.slice(-1) === "*"; if (sh) t = t.slice(0, -1); var c = t.split(","); return [+c[0], +c[1], sh]; });
    var n = raw.length, out = []; sub = sub || 4;
    for (var i = 0; i < n; i++) {
      var p0 = raw[(i + n - 1) % n], p1 = raw[i], p2 = raw[(i + 1) % n], p3 = raw[(i + 2) % n];
      var ax = p1[2] ? 0 : (p2[0] - p0[0]) / 6, ay = p1[2] ? 0 : (p2[1] - p0[1]) / 6, bx = p2[2] ? 0 : (p3[0] - p1[0]) / 6, by = p2[2] ? 0 : (p3[1] - p1[1]) / 6;
      if (p1[2] && p2[2]) { out.push(p1[0], p1[1]); continue; }
      for (var j = 0; j < sub; j++) {
        var t = j / sub, u = 1 - t, A = u * u * u, B = 3 * u * u * t, C = 3 * u * t * t, D = t * t * t;
        out.push(A * p1[0] + B * (p1[0] + ax) + C * (p2[0] - bx) + D * p2[0], A * p1[1] + B * (p1[1] + ay) + C * (p2[1] - by) + D * p2[1]);
      }
    }
    return out;
  }
  function flipOrder(p) { var o = []; for (var i = p.length - 2; i >= 0; i -= 2) o.push(p[i], p[i + 1]); return o; }
  /** A shape ready to place: fill triangles plus an edge strip that catches the light. */
  function shape(p, w) {
    if (typeof p === "string") p = curve(p);
    if (area(p) < 0) p = flipOrder(p);
    var n = p.length / 2, N = [], i, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (i = 0; i < n; i++) {
      var a = (i + n - 1) % n, b = (i + 1) % n, ex = p[b * 2] - p[a * 2], ey = p[b * 2 + 1] - p[a * 2 + 1], L = Math.sqrt(ex * ex + ey * ey) || 1;
      N.push(ey / L, -ex / L);
      x0 = Math.min(x0, p[i * 2]); x1 = Math.max(x1, p[i * 2]); y0 = Math.min(y0, p[i * 2 + 1]); y1 = Math.max(y1, p[i * 2 + 1]);
    }
    return { p: p, n: N, i: ears(p), w: w || 1.1, y0: y0, y1: y1, x0: x0, x1: x1 };
  }
  /** Places a shape. c is one colour, or [low, high] for a gradient up the shape. */
  function put(m, s, x, y, o) {
    o = o || {};
    var sx = o.sx || o.s || 1, sy = o.sy || o.s || 1, r = o.r || 0, cs = Math.cos(r), sn = Math.sin(r), k = o.k === undefined ? 1 : o.k, a = o.a === undefined ? 1 : o.a;
    if (o.flip) sx = -sx;
    var c0 = o.c, c1 = o.c, n = s.p.length / 2, i;
    if (Array.isArray(o.c[0])) { c0 = o.c[0]; c1 = o.c[1]; }
    m.grow(n * 3, s.i.length + n * 6);
    var base = m.n, H = s.y1 - s.y0 || 1, flipT = sx * sy < 0;
    function colAt(py) { var t = (py - s.y0) / H; return pack((c0[0] + (c1[0] - c0[0]) * t) * k, (c0[1] + (c1[1] - c0[1]) * t) * k, (c0[2] + (c1[2] - c0[2]) * t) * k, a); }
    for (i = 0; i < n; i++) { var px = s.p[i * 2] * sx, py = s.p[i * 2 + 1] * sy; m.v(x + px * cs - py * sn, y + px * sn + py * cs, 0, 0, 0, colAt(s.p[i * 2 + 1])); }
    for (i = 0; i < s.i.length; i += 3) if (flipT) m.t(base + s.i[i], base + s.i[i + 2], base + s.i[i + 1]); else m.t(base + s.i[i], base + s.i[i + 1], base + s.i[i + 2]);
    if (o.rim === 0) return;
    var w = (o.w || s.w) / Math.max(0.2, Math.min(Math.abs(sx), Math.abs(sy))), b2 = m.n;
    for (i = 0; i < n; i++) {
      var nx = s.n[i * 2] * (sx < 0 ? -1 : 1), ny = s.n[i * 2 + 1], qx = s.p[i * 2], qy = s.p[i * 2 + 1], cc = colAt(qy);
      var rx = nx * cs - ny * sn, ry = nx * sn + ny * cs, ax = qx * sx, ay = qy * sy, ix = (qx - s.n[i * 2] * w) * sx, iy = (qy - s.n[i * 2 + 1] * w) * sy;
      m.v(x + ax * cs - ay * sn, y + ax * sn + ay * cs, rx, ry, 1, cc); m.v(x + ix * cs - iy * sn, y + ix * sn + iy * cs, rx, ry, 0, cc);
    }
    for (i = 0; i < n; i++) { var j = (i + 1) % n; m.q(b2 + i * 2, b2 + j * 2, b2 + j * 2 + 1, b2 + i * 2 + 1); }
  }
  function poly(m, pts, c, w) { put(m, shape(pts, w), 0, 0, { c: c }); }

  /** A tapered limb with round ends. */
  function limb(m, x0, y0, r0, x1, y1, r1, c, w) {
    var a = Math.atan2(y1 - y0, x1 - x0), K = 5, b = m.n, i, cc = pack(c[0], c[1], c[2], c[3] === undefined ? 1 : c[3]); w = w || 0.9;
    m.grow(26, 84);
    var ctr = m.v((x0 + x1) / 2, (y0 + y1) / 2, 0, 0, 0, cc); b = m.n;
    for (i = 0; i <= K * 2 + 1; i++) {
      var far = i <= K, t = a + (far ? -Math.PI / 2 + Math.PI * i / K : Math.PI / 2 + Math.PI * (i - K - 1) / K), nx = Math.cos(t), ny = Math.sin(t);
      var X = far ? x1 : x0, Y = far ? y1 : y0, R = far ? r1 : r0, ri = Math.max(0.05, R - w);
      m.v(X + nx * R, Y + ny * R, nx, ny, 1, cc); m.v(X + nx * ri, Y + ny * ri, nx, ny, 0, cc);
    }
    var n = K * 2 + 2;
    for (i = 0; i < n; i++) { var j = (i + 1) % n; m.q(b + i * 2, b + j * 2, b + j * 2 + 1, b + i * 2 + 1); m.t(ctr, b + i * 2 + 1, b + j * 2 + 1); }
  }
  /** A disc or ellipse. */
  function disc(m, x, y, rx, ry, c, w, seg, a) {
    ry = ry || rx; w = w || 1; seg = seg || 14; var cc = pack(c[0], c[1], c[2], a === undefined ? 1 : a), ctr = m.v(x, y, 0, 0, 0, cc), b = m.n, i;
    m.grow(seg * 2 + 2, seg * 9);
    for (i = 0; i < seg; i++) { var t = i / seg * Math.PI * 2, nx = Math.cos(t), ny = Math.sin(t); m.v(x + nx * rx, y + ny * ry, nx, ny, 1, cc); m.v(x + nx * Math.max(0, rx - w), y + ny * Math.max(0, ry - w), nx, ny, 0, cc); }
    for (i = 0; i < seg; i++) { var j = (i + 1) % seg; m.q(b + i * 2, b + j * 2, b + j * 2 + 1, b + i * 2 + 1); m.t(ctr, b + i * 2 + 1, b + j * 2 + 1); }
  }
  /** A ribbon through points, with a half-width at each: cloaks, stems, chains, trails. */
  function ribbon(m, P, w, c, edge, c2) {
    var n = P.length, i, b = m.n; edge = edge || 0.8;
    m.grow(n * 5, n * 24);
    for (i = 0; i < n; i++) {
      var a = P[Math.max(0, i - 1)], d = P[Math.min(n - 1, i + 1)], ex = d[0] - a[0], ey = d[1] - a[1], L = Math.sqrt(ex * ex + ey * ey) || 1, nx = -ey / L, ny = ex / L;
      var hw = typeof w === "number" ? w : w[i], iw = Math.max(0, hw - edge), k = i / (n - 1), q = c2 ? mix(c, c2, k) : c, cc = pack(q[0], q[1], q[2], c2 && c2[3] !== undefined && c[3] !== undefined ? c[3] + (c2[3] - c[3]) * k : (c[3] === undefined ? 1 : c[3]));
      var x = P[i][0], y = P[i][1];
      m.v(x + nx * hw, y + ny * hw, nx, ny, 1, cc); m.v(x + nx * iw, y + ny * iw, nx, ny, 0, cc);
      m.v(x - nx * iw, y - ny * iw, -nx, -ny, 0, cc); m.v(x - nx * hw, y - ny * hw, -nx, -ny, 1, cc);
    }
    for (i = 0; i < n - 1; i++) for (var j = 0; j < 3; j++) m.q(b + i * 4 + j, b + i * 4 + j + 1, b + i * 4 + 4 + j + 1, b + i * 4 + 4 + j);
  }
  function glow(m, x, y, r, c, a, ry) {
    ry = ry || r; var cc = pack(c[0], c[1], c[2], a), v = m.v(x - r, y - ry, -1, -1, 0, cc);
    m.v(x + r, y - ry, 1, -1, 0, cc); m.v(x + r, y + ry, 1, 1, 0, cc); m.v(x - r, y + ry, -1, 1, 0, cc); m.q(v, v + 1, v + 2, v + 3);
  }
  /** A beam from a point that widens as it goes. */
  function beam(m, x0, y0, w0, x1, y1, w1, c, a) {
    var ex = x1 - x0, ey = y1 - y0, L = Math.sqrt(ex * ex + ey * ey) || 1, nx = -ey / L, ny = ex / L, c0 = pack(c[0], c[1], c[2], a), v;
    v = m.v(x0 + nx * w0, y0 + ny * w0, 1, 1, 1, c0); m.v(x0 - nx * w0, y0 - ny * w0, -1, 1, 1, c0);
    m.v(x1 - nx * w1, y1 - ny * w1, -1, -1, 1, c0); m.v(x1 + nx * w1, y1 + ny * w1, 1, -1, 1, c0); m.q(v, v + 1, v + 2, v + 3);
  }
  function mark(m, x, y, r, c, a) { var cc = pack(c[0], c[1], c[2], a), v = m.v(x, y - r, 0, 0, 0, cc); m.v(x + r, y, 0, 0, 0, cc); m.v(x, y + r, 0, 0, 0, cc); m.v(x - r, y, 0, 0, 0, cc); m.q(v, v + 1, v + 2, v + 3); }
  function mirror(half) { var a = half.trim().split(/\s+/), b = a.slice().reverse().map(function (t) { return t[0] === "0" && t[1] === "," ? "" : (t[0] === "-" ? t.slice(1) : "-" + t); }).filter(Boolean); return a.concat(b).join(" "); }

  /* ---------------------------------------------------------------- the carried things */
  var S = {
    horse: shape("31.4,19.2 30.6,17.7 28.6,18.2 26.4,19.6 25,20 24,18 23.2,14.6 22.4,12 22.6,8.4 22,5 22.4,1.8 23.5,0* 21,0* 20.6,2 20.2,5.4 19.6,8.2 18.6,9.6 15.6,8.6 11.6,8.8 9.4,9.6 8.4,8 9.2,6 8.1,3.8 8.4,1.6 9.4,0* 6.9,0* 6.5,1.8 5.9,4.2 6.2,6.2 4.6,8.6 4,11 3.2,12.4 1.6,9.6 0.9,5.4 -1.6,3.2* -1.5,8 -0.6,12.6 1.8,15.8 5,17 9,16.5 13,15.9 16.4,16.7 17.6,19.2 18.6,22.6 20.4,25.4 22.6,26.9 23.7,29* 24.8,26.6 26.6,25 28.8,22.2"),
    leg1: shape("0,1 1.9,0.6 1.7,-4 1.3,-7 1.5,-9.6 2.4,-11* 0,-11* -0.4,-9.4 -0.5,-6 -1.4,-3"),
    hull: shape("-21,6.4* -18,1.8 -11,0 8,0 17,1.4 25.4,2.2* 18.4,4.2 16.6,6.6 15.6,8.8* 8,6.8 -8,6.8 -16,8.4 -19,11.6 -22.4,14.8 -25.4,14.4* -23.4,12.6 -22,9.8"),
    sail: shape("-9,11* -9.4,26* 9.4,26* 9,11* 4,12.6 -4,12.6"),
    amphora: shape(mirror("0,0* 3.4,0* 3,1.6 1.8,2.8 4.6,6 7.6,11.4 8.2,16.4 6.6,20.2 3.4,22.4 2.6,24.4 2.8,27 4.4,28.2* 4.4,29.6* 0,29.6*")),
    owl: shape(mirror("0,1* 2.4,0* 3,1.6 6.2,4.4 8.2,9.4 8.6,14.6 7.4,18.6 7.2,21.6 7.6,25* 4.4,23.6 1.8,22.8 0,22.4")),
    eagle: shape("0,-3.4* 2.2,-1.8 3.2,1.6 5.6,4.4 10,6.6 15,6.4 21,4* 18.4,8* 20.4,7.8* 16.6,11.2* 18,11.6* 12.6,13.4 7.4,12.8 3.4,10.4 1.6,10.6 0.6,12.8 -1.4,13.2 -2.4,11.6* -1.6,10.6 -3.6,10.2 -7.4,12.6 -12.6,13.2 -18,11.4* -16.6,11* -20.4,7.6* -18.4,7.8* -21,3.8* -15,6.2 -10,6.4 -5.6,4.2 -3.2,1.4 -2.2,-1.8"),
    crest: shape("-3.6,-2.4* -5.4,1 -4.4,5.6 -0.4,8.6 4,7.8 5.4,5* 2.6,5.6 -0.4,4.6 -1.8,1.6"),
    helm: shape("-3,-3* -3.6,0.6 -2.6,3.8 0.4,5 3.2,3.8 4,1.4 4.2,-3.4* 2.6,-3.2 2.4,-0.6 1.2,-1.2* 0.6,-3.2"),
    cloud: shape("-34,0 -31,5.4 -23,6.4 -20,11.6 -11,13.4 -4,10.4 2,15.6 12,15 17,9.6 25,9.8 30,4.6 36,3.4 38,0 20,-1.6 -14,-1.8"),
    leaf: shape("0,0* 1.1,2.4 0,6* -1.1,2.4", 0.4),
    cypress: shape(mirror("0,0* 1.2,0* 1.3,4 5.8,9 7.6,20 7,34 5.2,48 2.6,60 0,69*")),
    pineTop: shape("-24,0 -20,6.4 -11,8.2 -6,12.6 3,13.6 11,9.6 19,8.6 25,3 20,-1.8 8,-0.4 -4,-2.4 -14,-0.6"),
    rock: shape("-9,-3* -8.4,3 -5,7.4 0.6,8.4 5,6.2 8,3.2 9.4,-3*"),
    head: null
  };
  /** The six things carried along behind the wall. The same outlines come back in colour outside. */
  var THINGS = {
    horse: function (m, x, y, s, c, o) { put(m, S.leg1, x + (18.4 - 14) * s, y + 10 * s, { s: s, c: c, k: 0.8, a: o.a }); put(m, S.leg1, x + (5 - 14) * s, y + 10 * s, { s: s, c: c, k: 0.8, a: o.a }); put(m, S.horse, x - 14 * s, y, { s: s, c: c, a: o.a }); },
    ship: function (m, x, y, s, c, o) {
      var q = [c[0], c[1], c[2], o.a];
      limb(m, x, y + 6 * s, 0.6 * s, x, y + 28 * s, 0.45 * s, q); put(m, S.sail, x, y, { s: s, c: o.c2 || c, a: o.a });
      put(m, S.hull, x, y, { s: s, c: c, a: o.a });
      for (var i = 0; i < 6; i++) { var a = Math.sin((o.t || 0) * 2.2) * 1.6; limb(m, x + (-10 + i * 4) * s, y + 3.4 * s, 0.32 * s, x + (-14 + i * 4 + a) * s, y - 4.4 * s, 0.4 * s, q); }
    },
    hoplite: function (m, x, y, s, c, o) {
      var q = [c[0], c[1], c[2], o.a], d = [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8, o.a];
      limb(m, x - 11 * s, y + 9 * s, 0.4 * s, x + 15 * s, y + 29 * s, 0.4 * s, q); mark(m, x + 16 * s, y + 29.8 * s, 1.9 * s, c, o.a);
      limb(m, x - 1 * s, y + 13 * s, 2.3 * s, x - 5.4 * s, y + 7 * s, 1.7 * s, d); limb(m, x - 5.4 * s, y + 7 * s, 1.6 * s, x - 8 * s, y + 0.8 * s, 0.9 * s, d);
      limb(m, x + 0.5 * s, y + 13 * s, 2.5 * s, x + 4.8 * s, y + 7.6 * s, 1.8 * s, q); limb(m, x + 4.8 * s, y + 7.6 * s, 1.7 * s, x + 5 * s, y + 0.8 * s, 1 * s, q);
      limb(m, x + 4.8 * s, y + 0.6 * s, 0.8 * s, x + 7.4 * s, y + 0.5 * s, 0.6 * s, q);
      limb(m, x - 0.6 * s, y + 13.4 * s, 3.3 * s, x + 0.6 * s, y + 21 * s, 3.4 * s, q); limb(m, x + 0.8 * s, y + 22 * s, 1.6 * s, x + 1.4 * s, y + 26 * s, 1.6 * s, q);
      put(m, S.helm, x + 1.6 * s, y + 27 * s, { s: s, c: c, a: o.a }); put(m, S.crest, x + 1.2 * s, y + 28.6 * s, { s: s, c: o.c2 || c, a: o.a });
      disc(m, x + 5 * s, y + 17 * s, 6.6 * s, 6.6 * s, o.c2 || c, 1, 20, o.a);
    },
    owl: function (m, x, y, s, c, o) {
      put(m, S.owl, x, y, { s: s, c: c, a: o.a });
      var e = o.eye || [1, 0.72, 0.3]; [-1, 1].forEach(function (k) { disc(m, x + 3.3 * k * s, y + 18.4 * s, 2.3 * s, 2.3 * s, e, 0.6, 12, o.a); disc(m, x + 3.1 * k * s, y + 18.2 * s, 1 * s, 1 * s, [0.08, 0.05, 0.08], 0.3, 8, o.a); });
      mark(m, x, y + 15.8 * s, 1.3 * s, e, o.a);
    },
    amphora: function (m, x, y, s, c, o) {
      var q = [c[0], c[1], c[2], o.a];
      [-1, 1].forEach(function (k) { ribbon(m, [[x + 2.6 * k * s, y + 26.4 * s], [x + 6.6 * k * s, y + 27.4 * s], [x + 8.6 * k * s, y + 24 * s], [x + 6.6 * k * s, y + 19.4 * s]], 0.75 * s, q, 0.5); });
      put(m, S.amphora, x, y, { s: s, c: c, a: o.a });
      if (o.c2) { disc(m, x, y + 14 * s, 6.4 * s, 1 * s, o.c2, 0.4, 14, o.a); disc(m, x, y + 17.4 * s, 6.2 * s, 0.6 * s, o.c2, 0.3, 14, o.a); }
    },
    tree: function (m, x, y, s, c, o) {
      var q = o.trunk || [c[0], c[1], c[2]], g = o.leaf || c; q = [q[0], q[1], q[2], o.a];
      ribbon(m, [[x - 1 * s, y], [x + 0.6 * s, y + 5 * s], [x - 1.4 * s, y + 10 * s], [x + 0.4 * s, y + 16 * s]], [2.6 * s, 1.9 * s, 1.7 * s, 1 * s], q);
      ribbon(m, [[x - 1 * s, y + 8 * s], [x - 5 * s, y + 13 * s], [x - 8 * s, y + 17 * s]], [1.4 * s, 1 * s, 0.6 * s], q); ribbon(m, [[x - 1 * s, y + 10 * s], [x + 4 * s, y + 14 * s], [x + 8 * s, y + 17 * s]], [1.4 * s, 1 * s, 0.6 * s], q);
      [[-9, 18, 5.4, 0.82], [8.6, 18, 5.6, 0.86], [-4.6, 22, 6, 0.95], [4, 23, 6.4, 1], [0, 18.6, 5.6, 0.78], [-10, 21.6, 3.4, 1.02], [10.6, 21.6, 3.2, 1.05], [0, 27, 4.4, 1.08]].forEach(function (b) {
        disc(m, x + b[0] * s, y + b[1] * s, b[2] * s, b[2] * 0.82 * s, [g[0] * b[3], g[1] * b[3], g[2] * b[3]], 1, 16, o.a); });
    }
  };
  var ORDER = ["horse", "ship", "hoplite", "owl", "amphora", "tree"];

  return { col: col, hex: hex, mix: mix, shape: shape, put: put, poly: poly, limb: limb, disc: disc, ribbon: ribbon, glow: glow, beam: beam, mark: mark, mirror: mirror, S: S, THINGS: THINGS, ORDER: ORDER };
})();
