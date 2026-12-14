/* Thrillion pixel art. Every sprite is drawn here, pixel by pixel, into one atlas at load:
   the freed prisoner and his walk cycle, the chained prisoners, puppets and their shadows,
   fire, torches, rocks, crystals, plants, tier icons and the pixel font. */
var ART = (function () {
  "use strict";
  var SIZE = 1024;
  var atlas = document.createElement("canvas");
  atlas.width = SIZE;
  atlas.height = SIZE;
  var actx = atlas.getContext("2d");
  var S = {};
  var px = 1, py = 1, rowH = 0;

  function hex(c) {
    if (Array.isArray(c)) return c;
    var n = parseInt(c.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
  }

  /* ------------------------------------------------------------ a tiny pixel canvas */
  function Pix(w, h) {
    this.w = w; this.h = h;
    this.d = new Uint8ClampedArray(w * h * 4);
  }
  Pix.prototype.set = function (x, y, c) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || !c) return;
    c = hex(c);
    var i = (y * this.w + x) * 4;
    this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = c[3] === undefined ? 255 : c[3];
  };
  Pix.prototype.get = function (x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.d[(y * this.w + x) * 4 + 3];
  };
  Pix.prototype.rgb = function (x, y) {
    var i = (y * this.w + x) * 4;
    return [this.d[i], this.d[i + 1], this.d[i + 2], this.d[i + 3]];
  };
  Pix.prototype.rect = function (x, y, w, h, c) {
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) this.set(x + i, y + j, c);
  };
  Pix.prototype.disc = function (cx, cy, r, c) {
    for (var y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (var x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r + 0.25) this.set(x, y, c);
  };
  Pix.prototype.ellipse = function (cx, cy, rx, ry, c) {
    for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        var u = (x - cx) / rx, v = (y - cy) / ry;
        if (u * u + v * v <= 1.02) this.set(x, y, c);
      }
  };
  /** A thick line made of discs, for limbs and sticks. */
  Pix.prototype.limb = function (x0, y0, x1, y1, r, c) {
    var n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
    for (var i = 0; i <= n; i++) {
      var t = i / n;
      if (r <= 0.5) this.set(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, c);
      else this.disc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, c);
    }
  };
  Pix.prototype.poly = function (pts, c) {
    var ys = pts.map(function (p) { return p[1]; });
    var y0 = Math.floor(Math.min.apply(null, ys)), y1 = Math.ceil(Math.max.apply(null, ys));
    for (var y = y0; y <= y1; y++) {
      var xs = [], yc = y + 0.5;
      for (var i = 0; i < pts.length; i++) {
        var a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
      }
      xs.sort(function (p, q) { return p - q; });
      for (var k = 0; k + 1 < xs.length; k += 2)
        for (var x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.set(x, y, c);
    }
  };
  /** Rows of characters mapped through a palette; "." is empty. */
  Pix.prototype.map = function (rows, pal, ox, oy, flip) {
    for (var y = 0; y < rows.length; y++)
      for (var x = 0; x < rows[y].length; x++) {
        var ch = rows[y][x];
        if (ch !== "." && pal[ch]) this.set(ox + (flip ? rows[y].length - 1 - x : x), oy + y, pal[ch]);
      }
  };
  /** A one-pixel outline around everything drawn so far. */
  Pix.prototype.outline = function (c, diag) {
    var w = this.w, h = this.h, mark = [];
    for (var y = 0; y < h; y++)
      for (var x = 0; x < w; x++) {
        if (this.get(x, y)) continue;
        if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1) ||
          (diag && (this.get(x - 1, y - 1) || this.get(x + 1, y - 1) || this.get(x - 1, y + 1) || this.get(x + 1, y + 1))))
          mark.push(x, y);
      }
    for (var i = 0; i < mark.length; i += 2) this.set(mark[i], mark[i + 1], c);
  };
  /** Darken pixels whose neighbour in direction (dx, dy) is empty: cheap form shading. */
  Pix.prototype.shadeEdge = function (dx, dy, k) {
    var w = this.w, h = this.h, src = this.d.slice();
    for (var y = 0; y < h; y++)
      for (var x = 0; x < w; x++) {
        var i = (y * w + x) * 4;
        if (!src[i + 3]) continue;
        var nx = x + dx, ny = y + dy, empty = nx < 0 || ny < 0 || nx >= w || ny >= h || !src[(ny * w + nx) * 4 + 3];
        if (empty) { this.d[i] *= k; this.d[i + 1] *= k; this.d[i + 2] *= k; }
      }
  };
  Pix.prototype.tint = function (k) {
    for (var i = 0; i < this.d.length; i += 4) { this.d[i] *= k[0]; this.d[i + 1] *= k[1]; this.d[i + 2] *= k[2]; }
  };

  /** Copy a finished Pix into the atlas. ax, ay: the anchor (usually the feet). */
  function add(name, pix, ax, ay) {
    if (px + pix.w + 1 > SIZE) { px = 1; py += rowH + 1; rowH = 0; }
    var img = new ImageData(pix.d, pix.w, pix.h);
    actx.putImageData(img, px, py);
    S[name] = { x: px, y: py, w: pix.w, h: pix.h, ax: ax === undefined ? pix.w >> 1 : ax, ay: ay === undefined ? pix.h : ay };
    px += pix.w + 1;
    rowH = Math.max(rowH, pix.h);
    return S[name];
  }

  /* ------------------------------------------------------------ smooth shapes, crisp edges */
  /** Draw with canvas paths, then snap the alpha to on/off so edges stay pixel-crisp. */
  function vector(w, h, drawFn, col) {
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    var g = c.getContext("2d");
    g.fillStyle = "#fff";
    drawFn(g);
    var src = g.getImageData(0, 0, w, h).data, p = new Pix(w, h), rgb = hex(col);
    for (var i = 0; i < w * h; i++) if (src[i * 4 + 3] >= 128) {
      p.d[i * 4] = rgb[0]; p.d[i * 4 + 1] = rgb[1]; p.d[i * 4 + 2] = rgb[2]; p.d[i * 4 + 3] = 255;
    }
    return p;
  }

  var OUT = "#1b1424";

  /* ------------------------------------------------------------ the freed prisoner */
  var HERO = {
    hair: "#4a3326", hairL: "#6b4a34", skin: "#e2a77f", skinD: "#b97b5d", tunic: "#d6c49b", tunicD: "#a8936a",
    rope: "#8a6440", wood: "#6e4b2c", woodD: "#4e331f", chain: "#9aa0b0", chainD: "#636878", eye: "#22182a",
    beard: "#6a4a36", mouth: "#9a5a48"
  };
  var HEAD = [
    "...hhhhh....",
    "..hHHHhhhh..",
    ".hhhhhhhhhh.",
    ".hhhhhhhhhhh",
    "hhhhhhhsssh.",
    "hhhhhqssses.",
    "hhhhhqssssss",
    ".hhhhsssssq.",
    ".hhhbssssms.",
    "..hhbbbbbb..",
    "...bbbbbb...",
    "....bbbb...."
  ];
  var TORSO = [
    "...tttttt...",
    "..tttttttt..",
    ".tttttttttt.",
    ".tTtttttttt.",
    ".tTtttttttt.",
    ".tTtttttttt.",
    ".rrrrrrrrrr.",
    ".tTtttttttt.",
    ".tTttttttttt",
    "tTtttttttttt",
    "t.tt.ttt.t.t"
  ];

  /** One pose of the prisoner. Coordinates are in a 30x48 frame, feet on the bottom row. */
  function heroPose(o) {
    var p = new Pix(30, 48);
    var bob = o.bob || 0, hipX = 13, hipY = 30 - bob, shX = 13, shY = 18 - bob;
    var legC = HERO.skin, legD = HERO.skinD;
    // back leg, back arm (darker, behind)
    function leg(foot, knee, c) {
      p.limb(hipX, hipY, knee[0], knee[1], 1, c);
      p.limb(knee[0], knee[1], foot[0], foot[1] - 1, 1, c);
      p.rect(foot[0] - 1, foot[1] - 1, 3, 2, "#5a3d2a");
    }
    leg(o.backFoot, o.backKnee, legD);
    if (o.chain) {
      var fx = o.backFoot[0], fy = o.backFoot[1] - 2;
      p.set(fx - 1, fy, HERO.chainD); p.set(fx - 2, fy + 1, HERO.chain); p.set(fx - 3, fy + 1, HERO.chainD);
      p.set(fx - 4, fy + 2, HERO.chain); p.set(fx - 5, fy + 2, HERO.chainD); p.set(fx - 6, fy + 2, HERO.chain);
    }
    if (o.backArm) {
      p.limb(shX, shY + 1, o.backArm[0], o.backArm[1], 1, legD);
      if (o.backHand) p.limb(o.backArm[0], o.backArm[1], o.backHand[0], o.backHand[1], 1, legD);
    }
    // torso and head
    p.map(TORSO, { t: HERO.tunic, T: HERO.tunicD, r: HERO.rope }, 7, 19 - bob);
    p.map(HEAD, { h: HERO.hair, H: HERO.hairL, s: HERO.skin, b: HERO.beard, e: HERO.eye, q: HERO.skinD, m: HERO.mouth }, 8 + (o.headX || 0), 7 - bob + (o.headY || 0));
    // front leg
    leg(o.frontFoot, o.frontKnee, legC);
    // front arm with the torch
    if (o.torch) {
      var hand = o.torch.hand, top = o.torch.top;
      p.limb(shX + 2, shY + 1, o.torch.elbow[0], o.torch.elbow[1], 1, legC);
      p.limb(o.torch.elbow[0], o.torch.elbow[1], hand[0], hand[1], 1, legC);
      p.limb(hand[0] - (top[0] - hand[0]) * 0.25, hand[1] - (top[1] - hand[1]) * 0.25, top[0], top[1], 0.5, HERO.wood);
      p.set(top[0], top[1], HERO.woodD);
      p.set(top[0] - 1, top[1], "#3a2a2a");
    }
    if (o.frontArm) {
      p.limb(shX + 2, shY + 1, o.frontArm.elbow[0], o.frontArm.elbow[1], 1, legC);
      p.limb(o.frontArm.elbow[0], o.frontArm.elbow[1], o.frontArm.hand[0], o.frontArm.hand[1], 1, legC);
    }
    if (o.shield) {
      p.limb(shX + 2, shY + 1, 21, 15 - bob, 1, legC);
      p.limb(21, 15 - bob, 20, 9 - bob, 1, legC);
      p.rect(18, 8 - bob, 4, 2, legC);
    }
    p.outline(OUT);
    return p;
  }

  var TORCH_TIP = {};

  /* The other four prisoners, freed by rare answers: the same figure in their own hair and tunics. */
  var LOOKS = [
    { hair: "#3e2c25", hairL: "#5c4234", beard: "#4c372c", tunic: "#c4b089", tunicD: "#9a885f" },
    { hair: "#5a4632", hairL: "#7a6046", beard: "#6a5240", tunic: "#b8a47e", tunicD: "#8f7c58", skin: "#d49a74", skinD: "#a8735a" },
    { hair: "#2e2628", hairL: "#4a3c40", beard: "#3a3034", tunic: "#c4b089", tunicD: "#9a885f", skin: "#c48a68", skinD: "#9a6650" },
    { hair: "#8a8490", hairL: "#aaa4b0", beard: "#a09aa6", tunic: "#b8a47e", tunicD: "#8f7c58" }
  ];
  function asFollower(k, fn) {
    var keep = {}, key;
    for (key in HERO) keep[key] = HERO[key];
    for (key in LOOKS[k]) HERO[key] = LOOKS[k][key];
    try { fn(); } finally { for (key in keep) HERO[key] = keep[key]; }
  }

  function buildHero() {
    var frames = 8;
    for (var f = 0; f < frames; f++) {
      var a = f / frames * Math.PI * 2;
      var s = Math.sin(a), c = Math.cos(a);
      var bob = Math.abs(Math.sin(a)) > 0.7 ? 0 : 1;
      var fFoot = [13 + 6 * s, 47 - Math.max(0, c) * 3];
      var bFoot = [13 - 6 * s, 47 - Math.max(0, -c) * 3];
      var fKnee = [13 + 3 * s + 2, 38 - bob - Math.max(0, c) * 1.5];
      var bKnee = [13 - 3 * s + 2, 38 - bob - Math.max(0, -c) * 1.5];
      var handB = [13 - 4 * s, 29 - bob];
      var o = {
        bob: bob, frontFoot: fFoot, backFoot: bFoot, frontKnee: fKnee, backKnee: bKnee,
        backArm: [12 - 2 * s, 24 - bob], backHand: handB, chain: true,
        torch: { elbow: [19, 22 - bob], hand: [21, 18 - bob], top: [24, 8 - bob] }
      };
      add("hero_walk" + f, heroPose(o), 13, 48);
      TORCH_TIP["hero_walk" + f] = [24, 7 - bob];
      // the same stride with empty hands, swinging, for after the torch is left behind
      o.torch = null;
      o.frontArm = { elbow: [14 + 2 * s, 24 - bob], hand: [15 + 4 * s, 29 - bob] };
      add("hero_walkfree" + f, heroPose(o), 13, 48);
      for (var fk = 0; fk < 4; fk++) asFollower(fk, function () { add("f" + fk + "_walk" + f, heroPose(o), 13, 48); });
    }
    var still = {
      frontFoot: [16, 47], backFoot: [10, 47], frontKnee: [16, 38], backKnee: [11, 38],
      backArm: [11, 25], backHand: [11, 29], chain: true,
      torch: { elbow: [19, 22], hand: [21, 18], top: [24, 8] }
    };
    add("hero_idle0", heroPose(still), 13, 48);
    TORCH_TIP.hero_idle0 = [24, 7];
    var breathe = JSON.parse(JSON.stringify(still));
    breathe.bob = 1; breathe.frontKnee = [16, 37]; breathe.backKnee = [11, 37];
    breathe.torch = { elbow: [19, 21], hand: [21, 17], top: [24, 7] };
    breathe.backArm = [11, 24]; breathe.backHand = [11, 28];
    add("hero_idle1", heroPose(breathe), 13, 48);
    TORCH_TIP.hero_idle1 = [24, 6];
    // the throw: torch arm flung forward and up
    var toss = JSON.parse(JSON.stringify(still));
    toss.torch = { elbow: [21, 18], hand: [25, 14], top: [29, 5] };
    toss.backArm = [9, 22]; toss.backHand = [7, 26];
    toss.frontKnee = [17, 38]; toss.frontFoot = [19, 47];
    add("hero_throw", heroPose(toss), 13, 48);
    TORCH_TIP.hero_throw = [29, 4];
    var cheer = JSON.parse(JSON.stringify(still));
    cheer.torch = { elbow: [18, 13], hand: [19, 7], top: [21, 0] };
    cheer.backArm = [8, 16]; cheer.backHand = [6, 11];
    add("hero_cheer", heroPose(cheer), 13, 48);
    TORCH_TIP.hero_cheer = [21, -1];
    var shield = JSON.parse(JSON.stringify(still));
    shield.torch = null; shield.shield = true;
    shield.backArm = [10, 25]; shield.backHand = [9, 30];
    shield.headY = 1;
    add("hero_shield", heroPose(shield), 13, 48);
    // out in the sun, the torch left behind: both arms up
    var free = JSON.parse(JSON.stringify(still));
    free.torch = null;
    free.frontArm = { elbow: [19, 13], hand: [21, 7] };
    free.backArm = [8, 16]; free.backHand = [6, 10];
    add("hero_free", heroPose(free), 13, 48);
    var calm = JSON.parse(JSON.stringify(still));
    calm.torch = null;
    calm.frontArm = { elbow: [15, 24], hand: [16, 29] };
    for (var fk2 = 0; fk2 < 4; fk2++) {
      asFollower(fk2, function () {
        add("f" + fk2 + "_idle", heroPose(calm), 13, 48);
        add("f" + fk2 + "_free", heroPose(free), 13, 48);
      });
    }
    var low = JSON.parse(JSON.stringify(still));
    low.torch = { elbow: [18, 24], hand: [20, 27], top: [24, 20] };
    low.headY = 1;
    add("hero_sad", heroPose(low), 13, 48);
    TORCH_TIP.hero_sad = [24, 19];
  }

  /* ------------------------------------------------------------ seated prisoners, seen from behind */
  function buildPrisoners() {
    var hairs = ["#3e2c25", "#5a4632", "#2e2628", "#6a5040"];
    for (var k = 0; k < 4; k++) {
      var p = new Pix(18, 24);
      p.ellipse(9, 15, 7, 6, k % 2 ? "#b8a47e" : "#c4b089");
      p.rect(3, 15, 13, 7, k % 2 ? "#b8a47e" : "#c4b089");
      p.ellipse(9, 6, 4.2, 4.6, hairs[k]);
      p.rect(7, 10, 4, 2, "#c99474");
      p.ellipse(3, 16, 2, 3, "#c99474");
      p.ellipse(15, 16, 2, 3, "#c99474");
      p.rect(2, 21, 15, 2, "#8a7656");
      p.shadeEdge(1, 0, 0.78);
      p.outline(OUT);
      add("prisoner" + k, p, 9, 23);
    }
    var ch = new Pix(10, 14);
    for (var i = 0; i < 6; i++) { ch.set(2 + i, 1 + i * 2, "#9aa0b0"); ch.set(3 + i, 2 + i * 2, "#636878"); }
    ch.rect(6, 12, 4, 2, "#5a5e6c");
    add("chain", ch, 0, 0);
  }

  /* ------------------------------------------------------------ puppets and their shadows */
  var PUPPETS = {
    horse: function (g, s) {
      g.beginPath();
      g.ellipse(14 * s, 10 * s, 9 * s, 4.5 * s, 0, 0, Math.PI * 2);
      g.moveTo(20 * s, 8 * s); g.lineTo(25 * s, 1 * s); g.lineTo(29 * s, 2 * s); g.lineTo(28 * s, 5 * s); g.lineTo(23 * s, 10 * s);
      g.fill();
      g.fillRect(7 * s, 12 * s, 2 * s, 7 * s); g.fillRect(11 * s, 12 * s, 2 * s, 7 * s);
      g.fillRect(17 * s, 12 * s, 2 * s, 7 * s); g.fillRect(21 * s, 12 * s, 2 * s, 7 * s);
      g.beginPath(); g.moveTo(5 * s, 9 * s); g.lineTo(1 * s, 14 * s); g.lineTo(3 * s, 14 * s); g.lineTo(6 * s, 11 * s); g.fill();
      g.beginPath(); g.moveTo(24 * s, 2 * s); g.lineTo(25 * s, -1 * s); g.lineTo(26 * s, 2 * s); g.fill();
    },
    bird: function (g, s) {
      g.beginPath();
      g.ellipse(15 * s, 10 * s, 6 * s, 2.5 * s, 0, 0, Math.PI * 2);
      g.moveTo(13 * s, 9 * s); g.lineTo(4 * s, 1 * s); g.lineTo(9 * s, 9 * s);
      g.moveTo(17 * s, 9 * s); g.lineTo(25 * s, 2 * s); g.lineTo(20 * s, 9 * s);
      g.moveTo(20 * s, 9 * s); g.lineTo(24 * s, 8 * s); g.lineTo(21 * s, 11 * s);
      g.moveTo(9 * s, 10 * s); g.lineTo(5 * s, 12 * s); g.lineTo(9 * s, 11 * s);
      g.fill();
    },
    vase: function (g, s) {
      g.beginPath();
      g.moveTo(11 * s, 2 * s); g.lineTo(17 * s, 2 * s); g.lineTo(16 * s, 5 * s);
      g.bezierCurveTo(23 * s, 8 * s, 23 * s, 16 * s, 17 * s, 19 * s);
      g.lineTo(11 * s, 19 * s);
      g.bezierCurveTo(5 * s, 16 * s, 5 * s, 8 * s, 12 * s, 5 * s);
      g.fill();
      g.lineWidth = 1.6 * s; g.strokeStyle = "#fff";
      g.beginPath(); g.arc(8 * s, 8 * s, 3 * s, 1.4, 4.4); g.stroke();
      g.beginPath(); g.arc(20 * s, 8 * s, 3 * s, -1.3, 1.7); g.stroke();
    },
    person: function (g, s) {
      g.beginPath();
      g.arc(14 * s, 4 * s, 3 * s, 0, Math.PI * 2);
      g.moveTo(10 * s, 8 * s); g.lineTo(18 * s, 8 * s); g.lineTo(20 * s, 19 * s); g.lineTo(8 * s, 19 * s);
      g.fill();
      g.fillRect(20 * s, 9 * s, 6 * s, 1.6 * s);
      g.fillRect(5 * s, 11 * s, 5 * s, 1.6 * s);
    },
    tree: function (g, s) {
      g.beginPath();
      g.arc(14 * s, 8 * s, 7 * s, 0, Math.PI * 2);
      g.arc(9 * s, 11 * s, 4.5 * s, 0, Math.PI * 2);
      g.arc(19 * s, 11 * s, 4.5 * s, 0, Math.PI * 2);
      g.fill();
      g.fillRect(13 * s, 12 * s, 2.4 * s, 8 * s);
    },
    fish: function (g, s) {
      g.beginPath();
      g.ellipse(13 * s, 10 * s, 8 * s, 4 * s, 0, 0, Math.PI * 2);
      g.moveTo(5 * s, 10 * s); g.lineTo(0, 5 * s); g.lineTo(0, 15 * s);
      g.fill();
    }
  };
  var PUPPET_NAMES = Object.keys(PUPPETS);

  function buildPuppets() {
    PUPPET_NAMES.forEach(function (n) {
      var p = vector(30, 22, function (g) { PUPPETS[n](g, 1); }, "#c9a46e");
      p.shadeEdge(0, 1, 0.75);
      p.shadeEdge(1, 0, 0.85);
      p.outline(OUT);
      add("puppet_" + n, p, 15, 21);
      var sh = vector(84, 62, function (g) { g.translate(0, 1); PUPPETS[n](g, 2.8); }, "#000000");
      add("shadow_" + n, sh, 42, 31);
    });
    var stick = new Pix(2, 22);
    stick.rect(0, 0, 2, 22, "#6e4b2c");
    add("stick", stick, 1, 0);
    var head = new Pix(16, 16);
    head.ellipse(8, 8, 5.5, 6, "#2a2230");
    head.rect(3, 12, 10, 4, "#2a2230");
    add("bearer", head, 8, 16);
  }

  /* ------------------------------------------------------------ fire and torches */
  function flameFrame(w, h, seed, hot) {
    var p = new Pix(w, h), r = mulberry(seed);
    var cx = w / 2;
    for (var y = 0; y < h; y++) {
      var t = y / (h - 1);
      var half = (w / 2 - 0.5) * Math.pow(Math.sin(Math.min(1, t * 1.05) * Math.PI * 0.62 + 0.15), 1.4) * (0.82 + r() * 0.3);
      var off = Math.sin(t * 5 + seed) * (1 - t) * w * 0.12;
      for (var x = 0; x < w; x++) {
        var d = Math.abs(x + 0.5 - cx - off) / Math.max(0.6, half);
        if (d > 1) continue;
        var heat = (1 - d) * 0.65 + t * 0.55;
        var c = heat > 0.95 ? "#fff6c8" : heat > 0.72 ? (hot ? "#ffe07a" : "#ffd36a") : heat > 0.45 ? "#ffa13d" : "#ef6a2c";
        p.set(x, y, c);
      }
    }
    for (var k = 0; k < 2; k++) p.set(Math.round(cx + (r() - 0.5) * w * 0.5), Math.round(r() * h * 0.2), "#ffa13d");
    return p;
  }

  function buildFire() {
    for (var f = 0; f < 6; f++) add("fire" + f, flameFrame(26, 34, f * 7 + 3, true), 13, 34);
    for (var g = 0; g < 4; g++) add("flame" + g, flameFrame(7, 11, g * 5 + 11, false), 3, 11);
    for (var h = 0; h < 4; h++) add("flamebig" + h, flameFrame(10, 15, h * 9 + 2, false), 5, 15);
    var logs = new Pix(34, 9);
    logs.limb(2, 6, 31, 3, 2, "#5a3a24");
    logs.limb(3, 2, 30, 7, 2, "#6e4a2c");
    logs.ellipse(17, 7, 13, 2, "#3a2a24");
    logs.set(10, 4, "#ff9a3c"); logs.set(20, 5, "#ffcf6a"); logs.set(25, 3, "#ff9a3c");
    logs.outline(OUT);
    add("logs", logs, 17, 9);
    var stones = new Pix(44, 8);
    for (var s = 0; s < 7; s++) stones.ellipse(3 + s * 6.3, 5, 3.4, 2.8, s % 2 ? "#6c6478" : "#7a7286");
    stones.shadeEdge(0, 1, 0.7);
    stones.outline(OUT);
    add("firering", stones, 22, 8);
    var t = new Pix(10, 62);
    t.rect(4, 6, 2, 56, "#6e4b2c");
    t.rect(5, 6, 1, 56, "#5a3a22");
    t.rect(1, 2, 8, 2, "#4e4a5c");
    t.rect(2, 4, 6, 2, "#3e3a4c");
    t.rect(3, 58, 4, 4, "#4e3a30");
    t.outline(OUT);
    add("torchpost", t, 5, 62);
  }

  /* ------------------------------------------------------------ rocks, crystals, plants */
  function mulberry(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildRocks() {
    var cols = [["#5a5470", "#46405a", "#6e6888"], ["#56506a", "#433d56", "#6a6482"]];
    for (var k = 0; k < 8; k++) {
      var r = mulberry(k * 101 + 7), w = 14 + Math.floor(r() * 22), h = 8 + Math.floor(r() * 12);
      var c = cols[k % 2];
      var p = new Pix(w + 2, h + 2);
      var blobs = 2 + Math.floor(r() * 3);
      for (var b = 0; b < blobs; b++) {
        var bx = 1 + w * (0.25 + 0.5 * r()), bw = w * (0.3 + 0.25 * r()), bh = h * (0.55 + 0.4 * r());
        p.ellipse(bx, h + 1 - bh * 0.5, bw, bh * 0.75, c[0]);
      }
      p.shadeEdge(1, 0, 0.82);
      p.shadeEdge(0, 1, 0.78);
      for (var y = 0; y < p.h; y++) for (var x = 0; x < p.w; x++)
        if (p.get(x, y) && !p.get(x, y - 1) && !p.get(x - 1, y)) p.set(x, y, c[2]);
      p.outline(OUT);
      add("rock" + k, p, (w + 2) >> 1, h + 2);
    }
    for (var m = 0; m < 3; m++) {
      var rr = mulberry(m * 37 + 5), cp = new Pix(16, 18);
      for (var q = 0; q < 4; q++) {
        var cx = 3 + q * 3 + rr() * 2, hh = 6 + rr() * 10, lean = (rr() - 0.5) * 4;
        cp.poly([[cx - 2, 17], [cx + 2, 17], [cx + 1 + lean, 17 - hh], [cx + lean, 17 - hh - 2], [cx - 1 + lean, 17 - hh]], q % 2 ? "#7fe8e0" : "#5cc8d8");
      }
      cp.shadeEdge(1, 0, 0.7);
      cp.outline("#173040");
      add("crystal" + m, cp, 8, 18);
    }
    for (var u = 0; u < 3; u++) {
      var mp = new Pix(12, 10), ru = mulberry(u * 13 + 3);
      for (var v = 0; v < 3; v++) {
        var mx = 2 + v * 3.5 + ru(), my = 9 - ru() * 4;
        mp.rect(Math.round(mx), Math.round(my), 1, Math.round(9 - my), "#d8e8e0");
        mp.ellipse(mx, my - 1, 2.2, 1.4, v === 1 ? "#8ff0d8" : "#6ad8e8");
      }
      mp.outline("#173040");
      add("shroom" + u, mp, 6, 10);
    }
    for (var g = 0; g < 4; g++) {
      var gp = new Pix(14, 10), rg = mulberry(g * 17 + 9);
      for (var bl = 0; bl < 7; bl++) {
        var gx = 1 + rg() * 12, gh = 3 + rg() * 6;
        gp.limb(gx, 9, gx + (rg() - 0.5) * 3, 9 - gh, 0.5, bl % 2 ? "#7cc864" : "#5aa850");
      }
      add("grass" + g, gp, 7, 10);
    }
    for (var mo = 0; mo < 3; mo++) {
      var mpx = new Pix(16, 5), rm = mulberry(mo * 7 + 2);
      for (var mm = 0; mm < 16; mm++) {
        var mh = 1 + Math.floor(rm() * 3);
        mpx.rect(mm, 5 - mh, 1, mh, rm() < 0.5 ? "#6aa85a" : "#84c06a");
      }
      add("moss" + mo, mpx, 8, 5);
    }
    for (var fe = 0; fe < 2; fe++) {
      var fp = new Pix(16, 14), rf = mulberry(fe * 23 + 1);
      for (var fr = 0; fr < 5; fr++) {
        var ang = -Math.PI / 2 + (fr - 2) * 0.42 + (rf() - 0.5) * 0.2, len = 8 + rf() * 5;
        var ex = 8 + Math.cos(ang) * len, ey = 13 + Math.sin(ang) * len;
        fp.limb(8, 13, ex, ey, 0.5, "#5a9a4a");
        for (var l = 2; l < 8; l += 2) {
          var lx = 8 + Math.cos(ang) * len * l / 8, ly = 13 + Math.sin(ang) * len * l / 8;
          fp.set(lx + 1, ly, "#7cc064"); fp.set(lx - 1, ly, "#7cc064");
        }
      }
      add("fern" + fe, fp, 8, 14);
    }
    for (var vi = 0; vi < 4; vi++) {
      var len = 14 + vi * 9, vp = new Pix(9, len), rv = mulberry(vi * 41 + 6);
      for (var vy = 0; vy < len; vy++) {
        var vx = 4 + Math.round(Math.sin(vy / 4 + vi) * 1.4);
        vp.set(vx, vy, "#4e8a40");
        if (vy % 3 === 1) vp.set(vx + (vy % 6 === 1 ? 1 : -1), vy, rv() < 0.7 ? "#79c25e" : "#9ad878");
        if (vy % 5 === 3 && rv() < 0.5) vp.set(vx + (vy % 10 === 3 ? 2 : -2), vy - 1, "#79c25e");
      }
      add("vine" + vi, vp, 4, 0);
    }
    var flowerCols = ["#ffb3cf", "#ffe39a", "#c9b3ff", "#ffffff"];
    for (var fl = 0; fl < 4; fl++) {
      var flp = new Pix(5, 8);
      flp.rect(2, 3, 1, 5, "#5aa850");
      flp.set(2, 1, flowerCols[fl]); flp.set(1, 2, flowerCols[fl]); flp.set(3, 2, flowerCols[fl]); flp.set(2, 3, flowerCols[fl]);
      flp.set(2, 2, "#ffcf4a");
      add("flower" + fl, flp, 2, 8);
    }
    var wall = new Pix(40, 14);
    for (var by = 0; by < 3; by++)
      for (var bx2 = 0; bx2 < 5; bx2++) {
        var off = by % 2 ? 4 : 0;
        wall.rect(bx2 * 8 + off - 4, 1 + by * 4, 7, 3, (bx2 + by) % 2 ? "#5e566c" : "#686078");
      }
    wall.rect(0, 0, 40, 1, "#7a7290");
    wall.outline(OUT);
    add("parapet", wall, 0, 14);
    var step = new Pix(26, 7);
    step.rect(0, 1, 26, 6, "#6a5068");
    step.rect(0, 0, 26, 1, "#8a7088");
    step.outline(OUT);
    add("ledge", step, 13, 1);
    var bones = new Pix(14, 5);
    bones.limb(1, 3, 12, 2, 0.5, "#d8d0c0");
    bones.disc(1, 3, 1, "#d8d0c0"); bones.disc(12, 2, 1, "#d8d0c0");
    add("bone", bones, 7, 5);
  }

  /* ------------------------------------------------------------ outside */
  function buildOutside() {
    for (var k = 0; k < 3; k++) {
      var t = vector(44, 56, function (g) {
        g.beginPath();
        g.arc(22, 18, 14, 0, Math.PI * 2);
        g.arc(12, 26, 10, 0, Math.PI * 2);
        g.arc(32, 26, 10, 0, Math.PI * 2);
        g.arc(22, 30, 11, 0, Math.PI * 2);
        g.fill();
      }, ["#6fb85a", "#5fa84e", "#7cc464"][k]);
      var light = vector(44, 56, function (g) {
        g.beginPath(); g.arc(18, 14, 9, 0, Math.PI * 2); g.arc(10, 23, 5, 0, Math.PI * 2); g.arc(28, 22, 5, 0, Math.PI * 2); g.fill();
      }, "#fff");
      for (var y = 0; y < t.h; y++) for (var x = 0; x < t.w; x++)
        if (t.get(x, y) && light.get(x, y)) t.set(x, y, ["#8ccf72", "#7cc064", "#96d87a"][k]);
      t.shadeEdge(1, 0, 0.8); t.shadeEdge(0, 1, 0.74);
      t.rect(20, 38, 4, 18, "#7a5638");
      t.outline("#22301c");
      add("tree" + k, t, 22, 56);
    }
    for (var b = 0; b < 2; b++) {
      var bp = new Pix(9, 6);
      if (b === 0) { bp.set(0, 2, "#3a3040"); bp.set(1, 1, "#3a3040"); bp.set(2, 2, "#3a3040"); bp.set(3, 3, "#3a3040"); bp.set(4, 2, "#3a3040"); bp.set(5, 1, "#3a3040"); bp.set(6, 2, "#3a3040"); }
      else { bp.set(0, 3, "#3a3040"); bp.set(1, 3, "#3a3040"); bp.set(2, 2, "#3a3040"); bp.set(3, 3, "#3a3040"); bp.set(4, 2, "#3a3040"); bp.set(5, 3, "#3a3040"); bp.set(6, 3, "#3a3040"); }
      add("bird" + b, bp, 4, 3);
    }
    var cl = vector(64, 22, function (g) {
      g.beginPath();
      g.arc(20, 14, 9, 0, Math.PI * 2); g.arc(32, 10, 11, 0, Math.PI * 2); g.arc(45, 14, 8, 0, Math.PI * 2);
      g.rect(12, 14, 40, 8); g.fill();
    }, "#ffffff");
    cl.shadeEdge(0, 1, 0.9);
    add("cloud", cl, 32, 22);
  }

  /* ------------------------------------------------------------ tier icons */
  var ICONS = [
    ["..kkkkk..", ".kwwwwwk.", "kwwkkkwwk", "kwkpppkwk", "kwkpkpkwk", "kwkpppkwk", "kwwkkkwwk", ".kwwwwwk.", "..kkkkk.."],
    ["k.......k", "kk.kkk.kk", ".kgggggk.", ".kgwgwgk.", ".kgkgkgk.", ".kggyggk.", "..kgggk..", "..kgkgk..", "...k.k..."],
    ["....k....", "...kok...", "...kook..", "..koyok..", "..koyyok.", ".koyyyyok", ".koywwyok", "..koyyok.", "...kkkk.."],
    ["kkkkkkkk.", "kwwwwwwwk", ".kwkkkwk.", ".kwwwwwk.", ".kwkkkwk.", ".kwwwwwk.", ".kwkkwwk.", "kwwwwwwwk", ".kkkkkkkk"],
    ["......kk.", ".....kwwk", "kk..kwwk.", "kwkkwwwk.", ".kwwwwwk.", "..kwwwwwk", "...kwwk..", "....kk...", "........."],
    ["k...y...k", ".k..y..k.", "..kkykk..", "..kyyyk..", "yyyywyyyy", "..kyyyk..", "..kkykk..", ".k..y..k.", "k...y...k"]
  ];

  function buildIcons(tiers) {
    ICONS.forEach(function (rows, t) {
      var tc = hex(tiers[t].c), p = new Pix(11, 11);
      p.map(rows, { k: "#1b1424", w: [Math.min(255, tc[0] + 60), Math.min(255, tc[1] + 60), Math.min(255, tc[2] + 60), 255], p: tc, g: tc, o: tc, y: tc }, 1, 1);
      if (t === 5) { p.map(rows, { y: "#ffe9a0", w: "#ffffff", k: "#c98a1e" }, 1, 1); }
      add("icon" + t, p, 5, 5);
    });
    var dot = new Pix(1, 1); dot.set(0, 0, "#ffffff"); add("px", dot, 0, 0);
    var spark = new Pix(5, 5);
    spark.set(2, 0, "#ffffff"); spark.set(2, 4, "#ffffff"); spark.set(0, 2, "#ffffff"); spark.set(4, 2, "#ffffff");
    spark.rect(1, 1, 3, 3, "#ffffff");
    add("spark", spark, 2, 2);
    var puff = new Pix(7, 7); puff.disc(3, 3, 3, "#ffffff"); add("puff", puff, 3, 3);
    var drop = new Pix(2, 3); drop.rect(0, 0, 2, 3, "#ffffff"); add("drop", drop, 1, 1);
    var marker = new Pix(9, 10);
    marker.poly([[1, 9], [8, 9], [7, 3], [4.5, 0], [2, 3]], "#ffffff");
    marker.shadeEdge(1, 0, 0.75);
    marker.outline(OUT);
    add("marker", marker, 4, 10);
  }

  /* ------------------------------------------------------------ the pixel font */
  var GLY = {};
  function buildFont() {
    var F = window.THR_FONT, H = F.h;
    Object.keys(F.g).forEach(function (ch) {
      var rows = F.g[ch].split("|"), w = rows[0].length, p = new Pix(w, H);
      for (var y = 0; y < H; y++) for (var x = 0; x < w; x++) if (rows[y][x] === "#") p.set(x, y, "#ffffff");
      GLY[ch] = add("g_" + ch.charCodeAt(0), p, 0, 0);
      GLY[ch].adv = w + 1;
    });
  }

  function textWidth(s) {
    var w = 0;
    for (var i = 0; i < s.length; i++) { var g = GLY[s[i]] || GLY["?"]; w += g ? g.adv : 4; }
    return Math.max(0, w - 1);
  }

  /* ------------------------------------------------------------ places along the dark passage */
  function buildLandmarks() {
    // crystal clusters for the grotto
    for (var m = 0; m < 3; m++) {
      var rr = mulberry(m * 53 + 11), cp = new Pix(30, 40);
      for (var q = 0; q < 5 + m; q++) {
        var cx = 6 + rr() * 18, hh = 10 + rr() * (q === 2 ? 26 : 17), lean = (rr() - 0.5) * 8, wd = 2 + rr() * 2.4, top = 39 - hh;
        cp.poly([[cx - wd, 40], [cx + wd, 40], [cx + wd * 0.7 + lean, top + 3], [cx + lean, top], [cx - wd * 0.7 + lean, top + 3]], q % 2 ? "#6fdde0" : "#4fbcd2");
        cp.poly([[cx - wd, 40], [cx - wd * 0.15, 40], [cx + lean - 0.3, top + 1], [cx - wd * 0.7 + lean, top + 3]], "#b6f5f2");
      }
      cp.shadeEdge(1, 0, 0.7);
      cp.outline("#14303e");
      add("crystalbig" + m, cp, 15, 40);
    }
    // giant glowing mushrooms: teal, pink and violet
    var caps = [["#5fd1c4", "#a6f4e6", "#2f8f8a"], ["#e58cc0", "#ffc6e2", "#9c4c84"], ["#a98cf0", "#dacdff", "#6a52b0"]];
    for (var k = 0; k < 3; k++) {
      var c = caps[k], h = 54 + k * 5, mp = new Pix(36, h), rm = mulberry(k * 29 + 7), sx = 18, capY = 14 + k * 2, capR = 15 - k, capH = 12 + k;
      for (var y = capY; y < h; y++) {
        var t = (y - capY) / (h - capY), wx = 2.4 + t * t * 2.6, off = Math.sin(t * 2.6 + k) * 2.4;
        mp.rect(Math.round(sx + off - wx), y, Math.round(wx * 2), 1, y % 8 === 0 ? "#cdbfae" : "#e9ddcc");
      }
      for (var yy = capY - capH; yy <= capY; yy++) {
        var f = (capY - yy) / capH, half = capR * Math.sqrt(Math.max(0, 1 - f * f));
        mp.rect(Math.round(sx - half), yy, Math.round(half * 2), 1, c[0]);
      }
      mp.rect(sx - capR + 2, capY + 1, (capR - 2) * 2, 1, c[1]);
      mp.rect(sx - capR + 4, capY + 2, (capR - 4) * 2, 1, c[2]);
      for (var s2 = 0; s2 < 5; s2++) {
        var a = 0.35 + rm() * 2.4, d = 0.25 + rm() * 0.45;
        mp.disc(sx + Math.cos(a) * capR * d, capY - 2 - Math.sin(a) * (capH - 3) * d, 0.8 + rm() * 1.1, c[1]);
      }
      mp.shadeEdge(1, 0, 0.82);
      mp.outline("#1a1628");
      add("mushbig" + k, mp, sx, h);
    }
    // the real things: stone statues of the objects whose shadows the prisoners watched
    PUPPET_NAMES.forEach(function (n) {
      var sh = vector(64, 48, function (g) { g.translate(2, 2); PUPPETS[n](g, 2); }, "#9893ab");
      var x0 = 64, x1 = 0, y1 = 0, x, y;
      for (y = 0; y < 48; y++) for (x = 0; x < 64; x++) if (sh.get(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      var raised = n === "bird" || n === "fish", dx = Math.round(32 - (x0 + x1 + 1) / 2), dy = (raised ? 41 : 47) - y1;
      var st = new Pix(64, 60);
      for (y = 0; y < 48; y++) for (x = 0; x < 64; x++) if (sh.get(x, y)) st.set(x + dx, y + dy, "#9893ab");
      if (raised) st.rect(30, 42, 4, 6, "#857f98");
      st.shadeEdge(1, 0, 0.74); st.shadeEdge(0, 1, 0.7);
      for (y = 0; y < 48; y++) for (x = 0; x < 64; x++) if (st.get(x, y) && (!st.get(x, y - 1) || !st.get(x - 1, y))) st.set(x, y, "#c6c1d6");
      st.rect(13, 48, 38, 3, "#b2acc4"); st.rect(15, 51, 34, 7, "#7e7894"); st.rect(13, 58, 38, 2, "#68627e");
      st.outline(OUT);
      add("statue_" + n, st, 32, 60);
    });
    // a brazier to light the hall
    var br = new Pix(18, 22);
    br.poly([[1, 4], [17, 4], [13, 11], [5, 11]], "#6d6680");
    br.rect(0, 3, 18, 2, "#8a83a0");
    br.rect(7, 11, 4, 8, "#5d5870");
    br.rect(4, 19, 10, 3, "#6d6680");
    br.rect(3, 2, 12, 2, "#ffb25a");
    br.shadeEdge(1, 0, 0.75);
    br.outline(OUT);
    add("brazier", br, 9, 22);
    // the bridge over the lake
    var pl = new Pix(7, 4);
    pl.rect(0, 0, 7, 3, "#8a6440"); pl.rect(0, 0, 7, 1, "#b08454"); pl.rect(6, 0, 1, 3, "#5e4128"); pl.rect(0, 3, 7, 1, "#3e2a1c");
    add("plank", pl, 0, 4);
    var po = new Pix(4, 26);
    po.rect(0, 0, 4, 26, "#6e4b2c"); po.rect(0, 0, 1, 26, "#946a42"); po.rect(0, 0, 4, 1, "#a87e52");
    add("post", po, 2, 0);
    // bats: hanging, and two wing beats
    var bh = new Pix(7, 9);
    bh.rect(2, 0, 3, 1, "#3a3044"); bh.ellipse(3, 4.5, 2.2, 3.3, "#4a3f58"); bh.set(2, 6, "#ffcf7a"); bh.set(4, 6, "#ffcf7a");
    bh.outline(OUT);
    add("bat_hang", bh, 3, 0);
    for (var bf = 0; bf < 2; bf++) {
      var bp = new Pix(13, 8);
      if (bf === 0) { bp.poly([[6, 5], [0, 0], [1, 4], [4, 6]], "#3e3450"); bp.poly([[7, 5], [13, 0], [12, 4], [9, 6]], "#3e3450"); }
      else { bp.poly([[6, 3], [0, 7], [3, 7], [5, 5]], "#3e3450"); bp.poly([[7, 3], [13, 7], [10, 7], [8, 5]], "#3e3450"); }
      bp.ellipse(6.5, 4, 1.6, 2.2, "#4a3f58");
      bp.set(6, 2, "#ffcf7a"); bp.set(7, 2, "#ffcf7a");
      bp.outline(OUT);
      add("bat" + bf, bp, 6, 4);
    }
  }

  function build(tiers) {
    buildHero();
    buildPrisoners();
    buildPuppets();
    buildFire();
    buildRocks();
    buildOutside();
    buildLandmarks();
    buildIcons(tiers);
    buildFont();
    return { canvas: atlas, S: S, size: SIZE, torchTip: TORCH_TIP, glyphs: GLY, puppets: PUPPET_NAMES, textWidth: textWidth };
  }

  return { build: build, mulberry: mulberry };
})();
