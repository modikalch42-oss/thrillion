/* Thrillion: the game. Title, the seven prompts, judging (lists first, then the AI judge),
   the answer chip's flight to its tier line, the walk out of the cave, results and saving. */
(function () {
  "use strict";
  var T = THR, TIERS = T.TIERS, MOUTH = WORLD.MOUTH;
  var $ = function (s) { return document.querySelector(s); };
  var canvas = $("#stage");
  var art = ART.build(TIERS);
  if (!GFX.init(canvas, art)) { $("#nogl").hidden = false; return; }

  var ls = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } }
  };
  var TEST = /[?&]test=1/.test(location.search);
  var clockT = 0;
  var timers = [];
  /** Run fn after some game time, so pauses follow the simulation rather than the wall clock. */
  function after(sec, fn) { timers.push({ t: clockT + sec, fn: fn }); }

  /* ---------------------------------------------------------------- layout and the keyboard */
  var SC = 2, W = 160, H = 90, focusY = 60, kb = 0, baseH = 0;
  function relayout() {
    var w = window.innerWidth, h = window.innerHeight;
    var typing = document.activeElement === $("#ans");
    if (typing && baseH && h < baseH && Math.abs(w * SC - W * SC) < 2 * SC) { keyboard(); return; }
    baseH = h;
    SC = Math.max(2, Math.min(4, Math.round(Math.min(w, h) / 260)));
    W = Math.ceil(w / SC); H = Math.ceil(h / SC);
    canvas.width = W; canvas.height = H;
    canvas.style.width = W * SC + "px"; canvas.style.height = H * SC + "px";
    GFX.resize(W, H);
    keyboard();
  }
  function keyboard() {
    var vv = window.visualViewport;
    kb = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
    if (kb < 60) kb = 0;
    document.documentElement.style.setProperty("--kb", kb + "px");
    var bar = $("#bar"), barTop = bar.hidden ? 80 : (window.innerHeight - bar.getBoundingClientRect().top);
    focusY = Math.round((Math.max(barTop, kb + 70) + 26) / SC);
    if (st.phase === "title") focusY = Math.round(H * 0.18);
    if (window.scrollY) window.scrollTo(0, 0);
  }
  window.addEventListener("resize", relayout);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", keyboard);
    window.visualViewport.addEventListener("scroll", keyboard);
  }

  /* ---------------------------------------------------------------- state */
  var st = { phase: "title", mode: "daily", i: 0, ids: [], deep: [], res: [], score: 0, dist: 0, strikes: 3, timer: 25, tried: {}, no: 0, seed: 0, freed: 0 };
  var hero = { x: 0, target: 0, ph: 0, moving: false, pose: "idle", out: 0, shield: 0, fuel: 1 };
  var cam = { x: -150, y: -60, shake: 0 };
  var chip = null, markers = [], lines = null, parts = [], floaters = [], flash = 0;
  var day = T.today();

  /* The first version of Thrillion kept each day's result under its own key. Those move into the
     current store once, so returning players keep their history and streak. */
  (function bringOverOldResults() {
    try {
      if (ls.get("thrillion:migrated")) return;
      var all = ls.get("thrillion:daily") || {}, moved = 0, i, k, m;
      for (i = 0; i < localStorage.length; i++) {
        k = localStorage.key(i); m = /^thrillion:(\d{8})$/.exec(k || "");
        if (!m || all[m[1]]) continue;
        var old = ls.get(k);
        if (!old || !Array.isArray(old.res) || typeof old.score !== "number") continue;
        var when = new Date(+m[1].slice(0, 4), +m[1].slice(4, 6) - 1, +m[1].slice(6, 8));
        all[m[1]] = { mode: "daily", no: T.today(when).no, key: m[1], score: old.score,
          dist: typeof old.depth === "number" ? old.depth : old.score * 10,
          res: old.res.map(function (r) { return { t: typeof r.t === "number" ? r.t : -1, q: String(r.q || ""), a: String(r.a || ""), deep: String(r.deep || "") }; }) };
        moved++;
      }
      if (moved) {
        ls.set("thrillion:daily", all);
        var runs = Object.keys(all).map(function (x) { return all[x]; }).filter(function (r) { return typeof r.no === "number"; })
          .sort(function (x, y) { return x.no - y.no; });
        var run = 0, prev = -9, last = "";
        runs.forEach(function (r) { run = r.no === prev + 1 ? run + 1 : 1; prev = r.no; last = r.key; });
        if (!(ls.get("thrillion:streak") || {}).n) ls.set("thrillion:streak", { n: run, last: last });
      }
      ls.set("thrillion:migrated", 1);
    } catch (e) { /* storage blocked: nothing to bring over */ }
  })();

  /* ---------------------------------------------------------------- AI judge */
  // As a claude.ai artifact the page asks Claude through the runtime's "sample" capability;
  // on its own site it asks the /api/judge function. Locally, the judge is off unless ?ai=1.
  var IN_ARTIFACT = !!(window.claude && typeof window.claude.use === "function");
  var SAMPLE = null;
  if (IN_ARTIFACT) window.claude.use("sample").then(function (s) { SAMPLE = s || null; }, function () { SAMPLE = null; });
  var SITE = !IN_ARTIFACT && (/^https?:$/.test(location.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || /[?&]ai=1/.test(location.search));
  var AIOFF = !(IN_ARTIFACT || SITE);

  function aiAsk(p, input) {
    if (AIOFF) return Promise.resolve(null);
    var ck = "thrillion:ai:" + T.hash(p.q + "|" + T.key(input)[0]);
    var cached = ls.get(ck);
    if (cached) return Promise.resolve(cached);
    var done = function (r) { if (r) ls.set(ck, r); return r; };
    if (IN_ARTIFACT) {
      if (!SAMPLE) return Promise.resolve(null);
      return SAMPLE(T.aiPrompt("word", p.q, input), { modelTier: "quick" }).then(function (r) {
        var m = String(r && r.text || "").match(/\{[\s\S]*\}/);
        return done(m ? JSON.parse(m[0]) : null);
      }).catch(function (e) {
        if (e && e.code === "not_granted") SAMPLE = null;
        return null;
      });
    }
    var ctrl = window.AbortController ? new AbortController() : null;
    var to = setTimeout(function () { if (ctrl) ctrl.abort(); }, 9000);
    return fetch("api/judge", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "word", q: p.q, input: input }), signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      clearTimeout(to);
      if (!r.ok) { if (r.status !== 429) AIOFF = true; return null; }
      return r.json().then(function (j) { return done(j && j.result); });
    }).catch(function () { clearTimeout(to); return null; });
  }

  /* ---------------------------------------------------------------- UI helpers */
  function show(id, on) { $(id).hidden = !on; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function fmt(m) { return Math.round(m).toLocaleString("en-GB") + " m"; }
  function msg(text, cls) { var m = $("#msg"); m.textContent = text || ""; m.className = cls || ""; }

  function hud() {
    $("#dist").textContent = fmt(Math.min(hero.x, st.dist) < st.dist ? hero.x : st.dist);
    $("#pts").textContent = st.score + " pts";
    var d = $("#dots"), html = "";
    for (var i = 0; i < T.RUN; i++) {
      var r = st.res[i];
      if (r) html += r.t < 0 ? '<i class="miss"></i>' : '<i class="done" style="--c:' + TIERS[r.t].c + '"></i>';
      else html += i === st.i && st.phase !== "results" ? '<i class="now"></i>' : "<i></i>";
    }
    d.innerHTML = html;
  }
  function paintStrikes() {
    var s = "";
    for (var i = 0; i < T.STRIKES; i++) s += i < st.strikes ? "<i></i>" : '<i class="gone"></i>';
    $("#strikes").innerHTML = s;
  }
  var typing = null;
  function typeQ(text) {
    var q = $("#q");
    q.innerHTML = text.split("").map(function (c) { return '<span class="c">' + esc(c) + "</span>"; }).join("");
    q.setAttribute("aria-label", text);
    var spans = q.querySelectorAll(".c"), k = 0;
    clearInterval(typing);
    typing = setInterval(function () {
      for (var j = 0; j < 3 && k < spans.length; j++, k++) spans[k].className = "";
      if (k >= spans.length) clearInterval(typing);
    }, 16);
  }

  $("#mute").addEventListener("click", function () {
    AU.init();
    AU.setOn(!AU.isOn());
    paintMute();
  });
  function paintMute() { var b = $("#mute"); b.classList.toggle("off", !AU.isOn()); b.setAttribute("aria-label", AU.isOn() ? "Sound on" : "Sound off"); }
  paintMute();

  /* ---------------------------------------------------------------- title */
  function home() {
    st.phase = "title";
    show("#title", true); show("#hud", false); show("#ask", false); show("#bar", false); show("#results", false);
    document.body.classList.remove("day");
    chip = null; lines = null; markers = []; floaters = []; timers = []; endTierFx();
    hero.x = 0; hero.target = 0; hero.out = 0; hero.pose = "idle"; planted = null;
    st.freed = 0; followers = [];
    cam.x = -150 - W / 2;
    var today = (ls.get("thrillion:daily") || {})[day.key];
    var date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long" });
    $("#dayline").textContent = "Day " + day.no + " · " + date;
    var b = $("#daily");
    b.textContent = today ? "Today: " + fmt(today.dist) : "Play today’s";
    b.classList.toggle("done", !!today);
    var best = ls.get("thrillion:best"), streak = ls.get("thrillion:streak");
    var bits = [];
    if (best) bits.push("Best " + best + " pts");
    if (streak && streak.n > 1 && (streak.last === day.key || streak.last === yesterdayKey())) bits.push(streak.n + "-day streak");
    $("#stats").textContent = bits.join(" · ");
    choosing(false); show("#sheet", false);
    keyboard();
  }
  function yesterdayKey() { var d = new Date(); d.setDate(d.getDate() - 1); return T.today(d).key; }

  $("#daily").addEventListener("click", function () {
    AU.init(); AU.click();
    var today = (ls.get("thrillion:daily") || {})[day.key];
    if (today) { restore(today); return; }
    begin("daily");
  });
  // Unlimited asks which paper to practise
  function choosing(on) {
    show("#modes", !on); show("#papers", on);
    $("#title").classList.toggle("choosing", on);
  }
  $("#unlimited").addEventListener("click", function () { AU.init(); AU.click(); choosing(true); });
  $("#papersBack").addEventListener("click", function () { AU.click(); choosing(false); });
  Array.prototype.forEach.call(document.querySelectorAll("#papers [data-area]"), function (b) {
    b.addEventListener("click", function () {
      AU.init(); AU.click();
      var area = b.getAttribute("data-area");
      ls.set("thrillion:paper", area);
      begin("unlimited", area);
    });
  });
  $("#howBtn").addEventListener("click", function () { AU.init(); AU.click(); openHow(); });
  $("#statsBtn").addEventListener("click", function () { AU.init(); AU.click(); openStats(); });
  $("#libBtn").addEventListener("click", function () { AU.init(); AU.click(); openLibrary(); });

  /** Starts a run, first showing How to play to anyone who has not seen it yet. */
  function begin(mode, area) {
    if (!ls.get("thrillion:seen-how")) { openHow(function () { start(mode, area); }); return; }
    start(mode, area);
  }

  /* ---------------------------------------------------------------- a run */
  function start(mode, area) {
    st.mode = mode;
    st.area = mode === "unlimited" && T.AREAS[area] ? area : "";
    st.seed = mode === "daily" ? T.hash("thrillion:" + day.key) : (Math.random() * 4294967296) >>> 0;
    st.ids = mode === "daily" ? T.pickDaily(day.no) : T.pickRandom(st.seed, st.area);
    var r = T.rng(st.seed ^ 0x51ed);
    st.deep = st.ids.map(function (id) { return T.deepPick(T.BANK[id], r); });
    st.no = mode === "daily" ? day.no : (st.seed % 9000) + 1000;
    st.res = []; st.score = 0; st.dist = 0; st.i = 0;
    hero.x = 0; hero.target = 0; hero.out = 0; hero.shield = 0; planted = null;
    resetBats();
    st.freed = 0; followers = [];
    markers = []; chip = null; lines = null; floaters = []; timers = []; endTierFx();
    show("#title", false); show("#results", false); show("#sheet", false); show("#hud", true);
    AU.start();
    next();
  }

  function next() {
    if (st.i >= T.RUN) { finish(); return; }
    var p = T.BANK[st.ids[st.i]];
    st.p = p; st.strikes = T.STRIKES; st.timer = T.SECONDS; st.tried = {};
    st.phase = "ask";
    relight();
    tbar.style.transform = "scaleX(1)"; $("#bar").classList.remove("low");
    lines = null;
    show("#ask", true); show("#bar", true);
    typeQ(p.q);
    msg("");
    paintStrikes();
    var a = $("#ans");
    a.value = ""; a.disabled = false; $("#go").disabled = false;
    hud();
    keyboard();
    if (!matchMedia("(pointer: coarse)").matches || document.activeElement === a) setTimeout(function () { a.focus({ preventScroll: true }); }, 30);
  }

  $("#ans").addEventListener("input", function () { AU.key(); });
  $("#ans").addEventListener("focus", function () { AU.init(); setTimeout(keyboard, 250); });
  $("#ans").addEventListener("blur", function () { setTimeout(keyboard, 250); });
  $("#bar").addEventListener("submit", function (e) { e.preventDefault(); submit(); });

  function submit() {
    if (st.phase !== "ask") return;
    var a = $("#ans"), input = a.value.trim(), p = st.p;
    if (!input) { msg("Type an answer first.", "bad"); return; }
    var k = T.key(input)[0];
    if (st.tried[k]) { msg("You’ve already tried that one.", "bad"); return; }
    var r = T.judge(p, input);
    if (r.ok) { accept(r.t, r.shown); return; }
    if (r.free) { msg(r.why, "bad"); AU.amb(); return; }
    if (r.code === "nomatch" && !AIOFF) {
      st.phase = "checking";
      msg("checking…", "wait");
      a.disabled = true; $("#go").disabled = true;
      aiAsk(p, input).then(function (res) {
        if (st.phase !== "checking") return;
        a.disabled = false; $("#go").disabled = false;
        st.phase = "ask";
        var v = T.vetAi(p, input, res);
        if (v && v.ok) { accept(v.t, v.shown); return; }
        st.tried[k] = 1;
        wrong(v ? v.why : r.why);
        if (!matchMedia("(pointer: coarse)").matches) a.focus({ preventScroll: true });
      });
      return;
    }
    st.tried[k] = 1;
    wrong(r.why);
  }

  function wrong(why) {
    st.strikes--;
    paintStrikes();
    var bar = $("#bar");
    bar.classList.remove("shake"); void bar.offsetWidth; bar.classList.add("shake");
    $("#ans").select();
    fizzle();
    if (st.strikes <= 0) { AU.strike(); end(-1, why, "struck"); return; }
    AU.wrong();
    msg(why, "bad");
  }

  /** The question ends without an answer: out of tries or out of time. */
  function end(t, why, kind) {
    st.phase = kind;
    $("#ans").disabled = true; $("#go").disabled = true;
    var p = st.p, common = p.E.filter(function (e) { return !e.bad && e.t === 0; })[0];
    st.res.push({ t: -1, q: p.q, a: "", deep: st.deep[st.i], kind: kind });
    msg((kind === "timeout" ? "Out of time." : "Out of tries.") + (common ? " Most people say " + common.name + "." : ""), "bad");
    hero.pose = "sad";
    if (kind === "timeout") douse();
    hud();
    after(TEST ? 0.3 : 2.4, function () { hero.pose = "idle"; st.i++; next(); });
  }

  function accept(t, shown) {
    st.phase = "flight";
    hero.pose = "throw";
    after(0.4, function () { if (hero.pose === "throw") hero.pose = "idle"; });
    var a = $("#ans");
    a.disabled = true; $("#go").disabled = true;
    msg("");
    var from = st.dist, to = st.dist + TIERS[t].p * 10;
    var tip = torchTip();
    var dur = TEST ? 0.2 : 0.9 + (to - from) / 900;
    chip = { t: t, text: shown, x0: tip[0], y0: tip[1], x1: to, y1: WORLD.floorAt(to) + 6, u: 0, dur: dur, arc: 40 + (to - from) * 0.12 };
    lines = { base: from, t0: clockT, hit: -1 };
    st.pending = { t: t, shown: shown };
    AU.submit();
    after(0.06, function () { AU.fly(dur); });
  }

  function land() {
    var c = chip, t = c.t;
    chip = null;
    markers.push({ x: c.x1, y: WORLD.floorAt(c.x1), t: t, text: c.text, born: clockT });
    st.score += TIERS[t].p;
    st.dist = c.x1;
    var fresh = noteFound(st.p, c.text);
    st.res.push({ t: t, q: st.p.q, a: c.text, deep: st.deep[st.i], top: t >= st.p.top, n: fresh ? 1 : 0 });
    lines.hit = t;
    hero.target = st.dist;
    burst(c.x1, WORLD.floorAt(c.x1) + 6, TIERS[t].c, 10 + t * 6);
    cam.shake = 0.25 + t * 0.05;
    var note = "";
    if (t >= 3 && st.freed < 4) { note = st.freed ? "Another prisoner is free" : "A prisoner is free"; freePrisoner(); }
    if (fresh) note = note ? note + " · new in your library" : "New in your library";
    tierFx(t, c.x1, WORLD.floorAt(c.x1) + 6, note);
    msg(TIERS[t].n + " · +" + TIERS[t].p, "good");
    AU.land(t);
    st.phase = "land";
    hud();
    after(TEST ? 0.2 : t === 5 ? 2.2 : 1.5, function () { st.i++; next(); });
  }

  function finish() {
    st.phase = "walkout";
    show("#ask", false); show("#bar", false);
    msg("");
    hero.target = st.dist >= MOUTH ? Math.max(st.dist, MOUTH + 70) : st.dist;
    var wait = TEST ? 0.3 : Math.min(12, 0.9 + Math.abs(hero.target - hero.x) / 200) + (st.dist >= MOUTH ? 4.6 : 0.6);
    after(wait, results);
  }

  function shareText(s) {
    return "THRILLION " + (s.mode === "daily" ? "#" + s.no : "∞ " + (s.area ? T.AREAS[s.area] + " " : "") + s.no) + "\n" +
      s.res.map(function (r) { return r.t < 0 ? "⬛" : TIERS[r.t].sq; }).join("") + "\n" +
      s.score + " pts · " + fmt(s.dist) + " · " + T.zone(s.dist);
  }

  function results() {
    st.phase = "results";
    var snap = { mode: st.mode, no: st.no, score: st.score, dist: st.dist, res: st.res, key: day.key, area: st.area, freed: st.freed };
    if (st.mode === "daily") {
      var all = ls.get("thrillion:daily") || {};
      all[day.key] = snap;
      ls.set("thrillion:daily", all);
      var s = ls.get("thrillion:streak") || { n: 0, last: "" };
      if (s.last !== day.key) { s.n = s.last === yesterdayKey() ? s.n + 1 : 1; s.last = day.key; }
      ls.set("thrillion:streak", s);
    }
    var best = Math.max(st.score, ls.get("thrillion:best") || 0);
    ls.set("thrillion:best", best);
    paintResults(snap, best);
    AU.results(Math.min(1, st.dist / MOUTH));
  }

  function restore(snap) {
    st.mode = snap.mode; st.no = snap.no; st.score = snap.score; st.dist = snap.dist; st.res = snap.res; st.i = T.RUN;
    hero.x = snap.dist >= MOUTH ? Math.max(snap.dist, MOUTH + 70) : snap.dist; hero.target = hero.x; hero.out = snap.dist >= MOUTH ? 1 : 0;
    planted = hero.out ? { x: MOUTH + 31, t: -99 } : null;
    if (hero.out) hero.pose = "free";
    st.freed = snap.freed || 0; followers = [];
    for (var fi = 0; fi < st.freed; fi++) followers.push({ k: fi, x: hero.x - 18 * (fi + 1), ph: 0, moving: false });
    markers = snap.res.reduce(function (acc, r) {
      if (r.t >= 0) { var x = (acc.length ? acc[acc.length - 1].x : 0) + TIERS[r.t].p * 10; acc.push({ x: x, y: WORLD.floorAt(x), t: r.t, text: r.a, born: -9 }); }
      return acc;
    }, []);
    cam.x = hero.x - W * 0.42;
    show("#title", false); show("#hud", true);
    st.phase = "results";
    paintResults(snap, ls.get("thrillion:best") || snap.score);
  }

  function paintResults(s, best) {
    // the results repeat the distance and points in large type, so the top bar steps aside
    show("#ask", false); show("#bar", false); show("#hud", false);
    hud();
    var el = $("#results");
    el.innerHTML = '<div class="wrap">' +
      '<div class="big">' + Math.round(s.dist).toLocaleString("en-GB") + "<small> m</small></div>" +
      '<div class="pts">' + s.score + " pts</div>" +
      '<div class="zone">' + esc(T.zone(s.dist)) + "</div>" +
      (s.freed ? '<div class="freed">' + (s.freed === 1 ? "You freed one of the other prisoners" : "You freed " + ["", "", "two", "three", "all four"][s.freed] + " of the other prisoners") + "</div>" : "") +
      trip(s) +
      '<div class="sq">' + s.res.map(function (r, i) { return '<i style="--c:' + (r.t < 0 ? "#3a2f48" : TIERS[r.t].c) + ";animation-delay:" + (0.15 + i * 0.07) + 's"></i>'; }).join("") + "</div>" +
      "<ol>" + s.res.map(function (r, i) {
        var Ti = r.t < 0 ? null : TIERS[r.t];
        return '<li style="--c:' + (Ti ? Ti.c : "#7a6e8c") + ";animation-delay:" + (0.3 + i * 0.06) + 's">' +
          '<span class="n">' + (i + 1) + "</span><div>" +
          '<div class="q">' + esc(r.q) + "</div>" +
          '<div class="y' + (Ti ? "" : " none") + '">' + (Ti ? "“" + esc(r.a) + "”" + (r.n ? ' <i class="new">new</i>' : "") : r.kind === "timeout" ? "Out of time" : "Out of tries") + "</div>" +
          (r.deep && !r.top && r.deep !== r.a ? '<div class="dp">Rarest answer: ' + esc(r.deep) + "</div>" : "") + answersFor(r) +
          '</div><div class="t">' + (Ti ? "<b>+" + Ti.p + "</b>" + esc(Ti.n) : "<b>0</b>") + "</div></li>";
      }).join("") + "</ol>" +
      '<div class="row"><button class="btn" id="copy">Copy result</button>' +
      '<button class="btn alt" id="again">' + (s.mode === "daily" ? "Play unlimited" : "Play again") + "</button></div>" +
      '<div class="row"><button class="mini" id="home">Home</button><button class="mini" id="rlib">Library</button><button class="mini" id="rstats">Stats</button></div>' +
      '<div class="meta">Best ' + best + ' pts</div><div class="meta" id="nextDaily">' + untilNext() + "</div></div>";
    el.scrollTop = 0;
    show("#results", true);
    $("#copy").onclick = function (e) {
      AU.click();
      var text = shareText(s), b = e.currentTarget;
      var ok = function () { b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy result"; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, function () { fallbackCopy(text); ok(); });
      else { fallbackCopy(text); ok(); }
    };
    $("#again").onclick = function () { AU.click(); start("unlimited", s.mode === "unlimited" ? s.area : ls.get("thrillion:paper") || ""); };
    $("#home").onclick = function () { AU.click(); home(); };
    $("#rstats").onclick = function () { AU.click(); openStats(); };
    $("#rlib").onclick = function () { AU.click(); openLibrary(); };
  }
  /** A strip map of the cave from the fire to just past the mouth, marking where each answer landed. */
  var TRIP_END = 7000;
  function trip(s) {
    var pc = function (m) { return (Math.max(0, Math.min(TRIP_END, m)) / TRIP_END * 100).toFixed(2) + "%"; };
    var edges = [0].concat(T.ZONES.map(function (z) { return Math.min(TRIP_END, z[0]); })), bands = "", ticks = "", x = 0;
    for (var i = 0; i < 5; i++) bands += '<b class="z' + i + '" style="left:' + pc(edges[i]) + ";width:" + ((edges[i + 1] - edges[i]) / TRIP_END * 100).toFixed(2) + '%"></b>';
    s.res.forEach(function (r) { if (r.t >= 0) { x += TIERS[r.t].p * 10; ticks += '<i style="left:' + pc(x) + ";--c:" + TIERS[r.t].c + '"></i>'; } });
    return '<div class="tripwrap" aria-hidden="true"><div class="trip">' + bands + '<u style="left:' + pc(MOUTH) + '"></u>' + ticks + "</div>" +
      '<em style="left:' + pc(s.dist) + '"></em></div>' +
      '<div class="tripkey" aria-hidden="true"><span>Fire</span><span style="left:' + pc(MOUTH) + '">Mouth</span></div>';
  }

  /** Every accepted answer to a question, by tier, with the player's own marked. */
  function answersFor(r) {
    var p = null;
    for (var i = 0; i < T.BANK.length; i++) if (T.BANK[i].q === r.q) { p = T.BANK[i]; break; }
    if (!p) return "";
    var mine = r.a ? T.key(r.a)[0] : "";
    var rows = TIERS.map(function (ti, t) {
      var names = p.E.filter(function (e) { return !e.bad && e.t === t; }).map(function (e) {
        var hit = mine && e.k.some(function (k) { return k[0] === mine; });
        return hit ? "<mark>" + esc(e.name) + "</mark>" : esc(e.name);
      });
      return names.length ? '<p style="--c:' + ti.c + '"><i></i><b>' + esc(ti.n) + "</b> " + names.join(", ") + "</p>" : "";
    }).join("");
    return '<details class="all"><summary>All answers</summary>' + rows + "</details>";
  }

  function untilNext() {
    var now = new Date(), next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    var mins = Math.max(1, Math.ceil((next - now) / 60000)), h = Math.floor(mins / 60), m = mins % 60;
    return "Next daily in " + (h ? h + " h " : "") + m + " min";
  }
  setInterval(function () { var n = $("#nextDaily"); if (n && !$("#results").hidden) n.textContent = untilNext(); }, 20000);

  /* ---------------------------------------------------------------- sheets: how to play and stats */
  var sheetDone = null;
  function openSheet(title, html, okText, done) {
    $("#sheetTitle").textContent = title;
    $("#sheetBody").innerHTML = html;
    $("#sheetOk").textContent = okText;
    sheetDone = done || null;
    show("#sheet", true);
    $("#sheet").scrollTop = 0;
    $("#sheetOk").focus({ preventScroll: true });
  }
  function dropSheet() { sheetDone = null; show("#sheet", false); }
  $("#sheetOk").addEventListener("click", function () {
    AU.click();
    var d = sheetDone;
    dropSheet();
    if (d) d();
  });
  $("#sheet").addEventListener("click", function (e) { if (e.target === e.currentTarget) dropSheet(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("#sheet").hidden) dropSheet(); });

  var GLOSS = ["what most people say", "the clever pick lots of people think of", "a good answer, less often given",
    "few people think of it", "very few people think of it", "almost nobody thinks of it"];
  function openHow(then) {
    var ladder = TIERS.map(function (ti, i) {
      return '<li style="--c:' + ti.c + '"><i></i><b>' + esc(ti.n) + "</b><span>" + GLOSS[i] + "</span><em>+" + ti.p + "</em></li>";
    }).join("");
    openSheet("How to play",
      "<p>A run is seven questions that begin “Name a…”. You get 25 seconds and three tries for each one. " +
      "There is one daily run, the same for everyone, and Unlimited for as many as you like.</p>" +
      "<p>Each right answer is thrown towards the cave mouth, and rarer answers go further. One point is ten metres, and the mouth is at 6,600 m.</p>" +
      "<p>A Rare answer or better also frees one of the other prisoners, who follows you out.</p>" +
      '<ol class="ladder">' + ladder + "</ol>" +
      (AIOFF ? "" : '<p class="small">If you give a right answer that isn’t on the game’s list, Claude checks it.</p>'),
      then ? "Start" : "Got it",
      function () { ls.set("thrillion:seen-how", 1); if (then) then(); });
  }

  /* ---------------------------------------------------------------- the library: every answer you have found */
  function foundAll() { return ls.get("thrillion:found") || {}; }
  /** Adds a bank answer to the library; true when it was not there before. */
  function noteFound(p, name) {
    var e = T.byName(p, name);
    if (!e) return false;
    var all = foundAll(), list = all[p.q] || [];
    if (list.indexOf(e.name) >= 0) return false;
    list.push(e.name); all[p.q] = list;
    ls.set("thrillion:found", all);
    return true;
  }
  function openLibrary() {
    var all = foundAll(), total = 0, got = 0, html = "";
    ["P", "E", "D"].forEach(function (area) {
      var rows = "";
      T.BANK.forEach(function (p) {
        if (p.area !== area) return;
        var right = p.E.filter(function (e) { return !e.bad; }), mine = all[p.q] || [];
        var have = right.filter(function (e) { return mine.indexOf(e.name) >= 0; });
        total += right.length; got += have.length;
        var tiers = TIERS.map(function (ti, t) {
          var names = right.filter(function (e) { return e.t === t; });
          if (!names.length) return "";
          var mineT = names.filter(function (e) { return mine.indexOf(e.name) >= 0; }), rest = names.length - mineT.length;
          return '<p style="--c:' + ti.c + '"><i></i><b>' + esc(ti.n) + "</b> " + mineT.map(function (e) { return esc(e.name); }).join(", ") +
            (rest ? '<span class="more">' + (mineT.length ? ", " : "") + rest + " to find</span>" : "") + "</p>";
        }).join("");
        rows += '<details><summary><span class="q">' + esc(p.q) + '</span><span class="n">' + have.length + "/" + right.length + "</span></summary>" + tiers + "</details>";
      });
      html += "<h3>" + esc(T.AREAS[area]) + '</h3><div class="lib">' + rows + "</div>";
    });
    openSheet("Library", "<p>You have found " + got + " of " + total + " answers. Every right answer you give is kept here.</p>" + html, "Close");
  }

  var ZNAMES = ["By the fire", "The ascent", "The dark passage", "Where light leaks in", "Out in the sun"];
  function openStats() {
    var all = ls.get("thrillion:daily") || {}, recs = [];
    Object.keys(all).forEach(function (k) { var r = all[k]; if (r && typeof r.no === "number" && typeof r.dist === "number") recs.push(r); });
    var bestPts = ls.get("thrillion:best");
    if (!recs.length) {
      openSheet("Stats", "<p>Play today’s run to start your stats.</p>" + (bestPts ? '<p class="small">Best score so far: ' + bestPts + " pts</p>" : ""), "Close");
      return;
    }
    recs.sort(function (a, b) { return a.no - b.no; });
    var run = 0, longest = 0, prev = -9;
    recs.forEach(function (r) { run = r.no === prev + 1 ? run + 1 : 1; longest = Math.max(longest, run); prev = r.no; });
    var current = prev === day.no || prev === day.no - 1 ? run : 0;
    var sun = recs.filter(function (r) { return r.dist >= MOUTH; }).length;
    var freedAll = recs.reduce(function (n, r) { return n + (r.freed || 0); }, 0);
    var avg = recs.reduce(function (n, r) { return n + r.dist; }, 0) / recs.length;
    var far = Math.max.apply(null, recs.map(function (r) { return r.dist; }));
    var zc = T.ZONES.map(function () { return 0; }), tc = [0, 0, 0, 0, 0, 0], miss = 0, today = all[day.key];
    recs.forEach(function (r) {
      for (var i = 0; i < T.ZONES.length; i++) if (r.dist < T.ZONES[i][0]) { zc[i]++; break; }
      (r.res || []).forEach(function (x) { if (x.t >= 0 && x.t < 6) tc[x.t]++; else miss++; });
    });
    var bars = function (rows) {
      var max = Math.max.apply(null, rows.map(function (r) { return r.n; })) || 1;
      return rows.map(function (r) {
        return "<li" + (r.now ? ' class="now"' : "") + ' style="--c:' + (r.c || "#5b4d70") + '"><span>' + (r.c ? "<i></i>" : "") + esc(r.label) +
          '</span><b style="width:' + Math.max(8, r.n / max * 100).toFixed(1) + '%">' + r.n + "</b></li>";
      }).join("");
    };
    var num = function (n, label) { return "<div><b>" + n + "</b><span>" + label + "</span></div>"; };
    var todayZone = today ? T.zone(today.dist) : "";
    openSheet("Stats",
      '<div class="nums">' + num(recs.length, "Played") + num(current, "Streak") + num(longest, "Best streak") + num(sun, "Reached the sun") + "</div>" +
      '<p class="small">Average ' + fmt(avg) + " · furthest " + fmt(far) + (bestPts ? " · best score " + bestPts + " pts" : "") +
      (freedAll ? " · " + freedAll + " prisoner" + (freedAll === 1 ? "" : "s") + " freed" : "") + "</p>" +
      "<h3>Where your daily runs ended</h3>" +
      '<ul class="bars">' + bars(T.ZONES.map(function (z, i) { return { label: ZNAMES[i], n: zc[i], now: z[1] === todayZone }; })) + "</ul>" +
      "<h3>Your answers</h3>" +
      '<ul class="bars">' + bars(TIERS.map(function (ti, i) { return { label: ti.n, n: tc[i], c: ti.c }; }).concat([{ label: "Missed", n: miss, c: "#4a3f5c" }])) + "</ul>",
      "Close");
  }

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) { /* nothing more to try */ }
    ta.remove();
  }

  /* ---------------------------------------------------------------- particles */
  function hexf(c) { var n = parseInt(c.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }
  function part(o) { if (parts.length < 900) parts.push(o); }
  function burst(x, y, col, n) {
    var c = hexf(col);
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI, v = 30 + Math.random() * 90;
      part({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: -160, life: 0.6 + Math.random() * 0.6, t: 0, c: c, k: Math.random() < 0.3 ? "spark" : "dot" });
    }
    for (var j = 0; j < 14; j++) {
      var b = j / 14 * Math.PI * 2;
      part({ x: x, y: y, vx: Math.cos(b) * 70, vy: Math.sin(b) * 26, g: 0, life: 0.35, t: 0, c: c, k: "dot", drag: 3 });
    }
  }
  /* ---------------------------------------------------------------- the tier moment
     Every result gets a short full-screen moment that grows with rarity: a shadow passing over for
     Shadow, rings for Too Clever, embers for Firelight, then rays, up to a rain of gold. It plays
     in screen space, so it is seen in full even when the camera swings back to the prisoner. */
  var TFX_DUR = [1.1, 1.15, 1.3, 1.4, 1.55, 2.1];
  var CALM = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  var tfx = null, flashCol = [1, 1, 1];
  function tierFx(t, x, y, note) {
    var c = hexf(TIERS[t].c), el = $("#tierfx");
    tfx = { t: t, t0: clockT, x: x, y: y, c: c, dir: Math.random() < 0.5 ? 1 : -1,
      shadow: art.puppets[Math.floor(Math.random() * art.puppets.length)] };
    flash = CALM ? 0.04 : [0.05, 0.07, 0.1, 0.13, 0.17, 0.24][t];
    flashCol = t === 0 ? [0.55, 0.55, 0.8] : c;
    el.className = "t" + t;
    el.style.setProperty("--c", TIERS[t].c);
    el.style.setProperty("--dur", TFX_DUR[t] + "s");
    // keep every word but the last together, so long names break as "One in a / Thrillion"
    el.children[0].textContent = TIERS[t].n.replace(/ (?=.* )/g, "\u00a0");
    el.children[1].textContent = "+" + TIERS[t].p;
    el.children[2].textContent = note || "";
    el.hidden = true; void el.offsetWidth; el.hidden = false;
    var mine = tfx;
    after(TFX_DUR[t], function () { if (tfx === mine) endTierFx(); });
    if (CALM) return;
    if (t === 5) cam.shake = 0.6;
    if (t >= 3) scatterBats();
    var x0 = cam.x, y0 = cam.y, i, warm = [[1, 0.78, 0.4], [1, 0.55, 0.22], [1, 0.9, 0.6]];
    if (t === 1 || t >= 3) for (i = 0; i < 6 + t * 5; i++)
      part({ x: x0 + Math.random() * W, y: y0 + H * 0.2 + Math.random() * H * 0.75, vx: 0, vy: 0, g: 0, life: 0.3 + Math.random() * 0.5,
        t: -Math.random() * 0.6, c: t === 4 ? [0.92, 0.88, 1] : c, k: "spark" });
    if (t === 2) for (i = 0; i < 40; i++)
      part({ x: x0 + Math.random() * W, y: y0 + Math.random() * 10, vx: (Math.random() - 0.5) * 16, vy: 50 + Math.random() * 80, g: 12,
        life: 0.8 + Math.random() * 0.8, t: -Math.random() * 0.4, c: warm[i % 3], k: Math.random() < 0.3 ? "spark" : "dot" });
    if (t === 5) for (i = 0; i < 80; i++)
      part({ x: x0 + Math.random() * W, y: y0 + H + 4, vx: (Math.random() - 0.5) * 10, vy: -30 - Math.random() * 70, g: -30,
        life: 1.2 + Math.random() * 0.9, t: -Math.random() * 0.7, c: Math.random() < 0.5 ? c : [1, 0.97, 0.8], k: Math.random() < 0.4 ? "spark" : "dot" });
  }
  function endTierFx() { tfx = null; var el = $("#tierfx"); if (el) el.hidden = true; }
  function drawTierFx(cx, cy) {
    if (!tfx || CALM) return;
    var t = tfx.t, u = (clockT - tfx.t0) / TFX_DUR[t], c = tfx.c, i;
    if (u >= 1) return;
    // centred on the screen, behind the headline, wherever the camera has gone
    var sx = W / 2, sy = H * 0.5, R = Math.sqrt(W * W + H * H) * 0.6, out = 1 - u;
    if (t === 0) {
      // a big shadow passes over the screen
      var sc = Math.max(2, Math.round(Math.min(W, H) / 95)), half = 42 * sc;
      var e = Math.min(1, u / 0.9), ease = e * e * (3 - 2 * e);
      var px = tfx.dir > 0 ? -half + (W + half * 2) * ease : W + half - (W + half * 2) * ease;
      GFX.sprite("shadow_" + tfx.shadow, px, H * 0.5, { scale: sc, flat: true, flip: tfx.dir < 0,
        col: [0.04, 0.02, 0.07, 0.34 * Math.sin(Math.PI * e)] });
      return;
    }
    // rings run out from the middle
    var rings = t <= 2 ? 1 : t === 5 ? 3 : 2;
    for (i = 0; i < rings; i++) {
      var ru = (u - i * 0.12) / 0.7;
      if (ru > 0 && ru < 1) GFX.ring(sx, sy, R * (1 - (1 - ru) * (1 - ru)), 3 + t, c, 0.55 * (1 - ru));
    }
    if (t === 2) GFX.glow(sx, sy, 60 * (0.6 + u), [1, 0.6, 0.25], 0.9 * out);
    if (t >= 3) {
      // rays from the middle, turning for the rarest
      var n = t === 3 ? 12 : t === 4 ? 16 : 24, spin = t === 3 ? 0 : u * (t === 5 ? 1.1 : 0.6), grow = Math.min(1, u * 4);
      for (i = 0; i < n; i++) {
        var a = spin + i / n * Math.PI * 2, L = R * (0.55 + 0.45 * (i % 2)) * grow, w = (i % 2 ? 18 : 30) * (t === 5 ? 1.3 : 1);
        GFX.beam(sx, sy, sx + Math.cos(a) * L, sy + Math.sin(a) * L, 2, w, t === 4 ? [0.85, 0.8, 1] : c, (t === 5 ? 0.5 : 0.36) * out);
      }
      GFX.glow(sx, sy, 34 + t * 6, c, out);
    }
  }

  /* ---------------------------------------------------------------- the other prisoners
     Each Rare answer or better frees one of the four seated by the fire. Near the start you see them
     get up; further in they come running from behind. They walk behind the prisoner from then on. */
  var followers = [];
  function freePrisoner() {
    var k = st.freed++, seat = -232 + 26 * k;
    var x = seat > cam.x - 40 && seat < cam.x + W ? seat : Math.min(cam.x, hero.x - W * 0.5) - 30;
    followers.push({ k: k, x: x, ph: 0, moving: true });
  }
  function stepFollowers(dt) {
    followers.forEach(function (f, i) {
      var goal = (hero.moving ? hero.target : hero.x) - 17 * (i + 1) - (hero.out ? 4 : 0);
      if (goal > hero.x - 8) goal = hero.x - 17 * (i + 1);
      var gap = goal - f.x;
      f.moving = Math.abs(gap) > 1.5;
      if (f.moving) {
        var v = Math.max(50, Math.min(280, Math.abs(gap) * 1.3)), d = Math.sign(gap) * Math.min(Math.abs(gap), v * dt);
        f.x += d; f.ph += Math.abs(d) / 30;
      }
    });
  }
  function drawFollowers(cx, cy) {
    GFX.sprites();
    followers.forEach(function (f) {
      var sx = f.x - cx;
      if (sx < -30 || sx > W + 30) return;
      var s = f.moving ? "f" + f.k + "_walk" + (Math.floor(f.ph * 8) & 7) : hero.out ? "f" + f.k + "_free" : "f" + f.k + "_idle";
      GFX.sprite(s, sx, WORLD.floorAt(f.x) - cy, { lit: true, flip: f.moving && f.x > hero.x });
    });
  }

  function fizzle() {
    var tip = torchTip();
    for (var i = 0; i < 10; i++) part({ x: tip[0] + 6, y: tip[1], vx: 20 + Math.random() * 40, vy: (Math.random() - 0.3) * 30, g: -90, life: 0.5 + Math.random() * 0.3, t: 0, c: [0.62, 0.58, 0.7], k: "puff" });
  }

  /* ---------------------------------------------------------------- the prisoner */
  function heroSprite() {
    var f = Math.floor(hero.ph * 8) & 7;
    if (hero.pose === "shield") return "hero_shield";
    if (hero.pose === "throw" && !planted) return "hero_throw";
    if (planted) return hero.moving ? "hero_walkfree" + f : "hero_free";
    if (hero.moving) return "hero_walk" + f;
    if (hero.pose === "cheer") return "hero_cheer";
    if (hero.pose === "sad") return "hero_sad";
    return "hero_idle" + (Math.floor(clockT * 1.6) & 1);
  }
  function torchTip() {
    var s = heroSprite(), tip = art.torchTip[s] || art.torchTip.hero_idle0, sp = art.S[s];
    return [hero.x - sp.ax + tip[0] + 0.5, WORLD.floorAt(hero.x) + (sp.h - tip[1])];
  }
  /** Where the torch flame is now, and how strongly it burns: in his hand, or left planted outside. */
  var planted = null;
  function torchFlame() {
    if (planted) {
      var k = 1 - (clockT - planted.t - 2.5) / 3;
      return { x: planted.x + 1, y: WORLD.floorAt(planted.x) + 13, k: Math.max(0, Math.min(1, k)) };
    }
    var t = torchTip();
    return { x: t[0], y: t[1], k: hero.fuel };
  }

  /* The torch burns down with the clock: full at the start of a question, low near the end,
     sputtering in the last seconds, out if time runs out, and lit again for the next one. */
  function burnTorch(dt) {
    if (planted) return;
    var want = 1;
    if (st.phase === "ask") {
      want = 0.28 + 0.72 * Math.max(0, st.timer / T.SECONDS);
      if (st.timer < 5 && Math.random() < dt * 9) want *= 0.55 + Math.random() * 0.3;
    } else if (st.phase === "timeout") want = 0;
    hero.fuel += (want - hero.fuel) * (1 - Math.exp(-dt * (want < hero.fuel ? 6 : 3)));
  }
  function douse() {
    var tip = torchTip();
    hero.fuel = 0;
    for (var i = 0; i < 8; i++) part({ x: tip[0] + (Math.random() - 0.5) * 4, y: tip[1] + 6, vx: (Math.random() - 0.5) * 10, vy: 10 + Math.random() * 14, g: 2, life: 1.4 + Math.random(), t: -i * 0.06, c: [0.55, 0.52, 0.6], k: "puff" });
  }
  function relight() {
    if (planted || hero.fuel > 0.8 || st.phase === "title") { hero.fuel = Math.max(hero.fuel, 0.8); return; }
    var tip = torchTip();
    for (var i = 0; i < 12; i++) part({ x: tip[0], y: tip[1] + 6, vx: (Math.random() - 0.5) * 60, vy: 20 + Math.random() * 50, g: -120, life: 0.4 + Math.random() * 0.3, t: 0, c: Math.random() < 0.5 ? [1, 0.8, 0.4] : [1, 0.55, 0.2], k: "dot" });
    hero.fuel = 0.9;
  }

  /* ---------------------------------------------------------------- the frame */
  var COLS = [
    { cave: [0.21, 0.22, 0.37], day: [0.6, 0.66, 0.76], fog: [0.17, 0.18, 0.31], fogDay: [0.8, 0.86, 0.93] },
    { cave: [0.18, 0.18, 0.32], day: [0.5, 0.56, 0.66], fog: [0.17, 0.18, 0.31], fogDay: [0.8, 0.86, 0.93] },
    { cave: [0.16, 0.14, 0.27], day: [0.42, 0.47, 0.54], fog: [0.17, 0.18, 0.31], fogDay: [0.8, 0.86, 0.93] },
    { cave: [0.2, 0.14, 0.18], day: [0.46, 0.4, 0.36], fog: [0, 0, 0], fogDay: [0, 0, 0] },
    { cave: [0.06, 0.045, 0.075], day: [0.16, 0.19, 0.14], fog: [0, 0, 0], fogDay: [0, 0, 0] }
  ];
  var AMB_CAVE = [0.46, 0.43, 0.68], AMB_DAY = [0.95, 0.93, 0.9];
  var PUPPETS = art.puppets.slice(0, 4);
  var last = 0, tickSec = -1, lastShown = -1, tbar = $("#tbar");

  function step(dt) {
    clockT += dt;
    for (var ti = 0; ti < timers.length; ti++) {
      if (timers[ti].t <= clockT) { var fn = timers[ti].fn; timers.splice(ti--, 1); fn(); }
    }
    // the timer
    if (st.phase === "ask") {
      st.timer -= dt;
      var sec = Math.ceil(st.timer);
      tbar.style.transform = "scaleX(" + Math.max(0, st.timer / T.SECONDS).toFixed(3) + ")";
      if (sec !== tickSec) {
        tickSec = sec;
        $("#timer").textContent = Math.max(0, sec);
        $("#timer").classList.toggle("low", sec <= 5);
        $("#bar").classList.toggle("low", sec <= 5);
        if (sec <= 5 && sec > 0) AU.tick(sec <= 3);
      }
      if (st.timer <= 0) { AU.timeout(); end(-1, "", "timeout"); }
    }
    // the chip leaves a trail in its tier's colour
    if (chip && Math.random() < dt * (30 + chip.t * 12)) {
      var tc = hexf(TIERS[chip.t].c);
      part({ x: chip.x + (Math.random() - 0.5) * 4, y: chip.y + 6 + (Math.random() - 0.5) * 4, vx: (Math.random() - 0.5) * 12, vy: (Math.random() - 0.5) * 12,
        g: -20, life: 0.35 + Math.random() * 0.35, t: 0, c: tc, k: chip.t >= 3 && Math.random() < 0.4 ? "spark" : "dot" });
    }
    stepBats(dt);
    stepFollowers(dt);
    // the chip in flight
    if (chip) {
      chip.u += dt / chip.dur;
      var u = Math.min(1, chip.u), e = 1 - Math.pow(1 - u, 2.2);
      chip.x = chip.x0 + (chip.x1 - chip.x0) * e;
      chip.y = chip.y0 + (chip.y1 - chip.y0) * u + chip.arc * 4 * u * (1 - u);
      if (Math.random() < 0.8) part({ x: chip.x - 6, y: chip.y, vx: -10 - Math.random() * 20, vy: (Math.random() - 0.5) * 16, g: -30, life: 0.5, t: 0, c: hexf(TIERS[chip.t].c), k: Math.random() < 0.3 ? "spark" : "dot" });
      if (chip.u >= 1) land();
    }
    // the prisoner walks to his new distance
    var gap = hero.target - hero.x;
    hero.moving = Math.abs(gap) > 0.5;
    if (hero.moving) {
      var v = Math.max(46, Math.min(240, Math.abs(gap) * 0.9));
      if (TEST) v = 4000;
      var d = Math.sign(gap) * Math.min(Math.abs(gap), v * dt);
      hero.x += d;
      hero.ph += Math.abs(d) / 30;
      if (Math.random() < Math.min(0.6, v / 300) * dt * 30) part({ x: hero.x - 4, y: WORLD.floorAt(hero.x) + 1, vx: -10 - Math.random() * 10, vy: 6 + Math.random() * 6, g: -40, life: 0.4, t: 0, c: [0.55, 0.5, 0.6], k: "dot" });
    }
    // stepping into the sun: he stops, shields his eyes, and leaves the torch standing in the ground
    if (hero.x > MOUTH + 40 && !hero.out) {
      hero.out = 1; hero.shield = 2.6; hero.pose = "shield";
      hero.resume = hero.target; hero.target = hero.x;
      planted = { x: hero.x - 9, t: clockT };
    }
    if (hero.shield > 0) {
      hero.shield -= dt;
      if (hero.shield <= 0) { hero.pose = hero.out ? "free" : "idle"; if (hero.resume) { hero.target = hero.resume; hero.resume = 0; } }
    }
    if (st.phase === "ask" && hero.pose === "cheer") hero.pose = "idle";
    // the camera follows the chip while it flies, otherwise the prisoner
    var subject = chip ? chip.x : hero.x;
    // title: centre the prisoners, wall and fire, but never let a narrow screen lose the fire
    if (st.phase === "title") subject = Math.max(-140 - W / 2, -22 - W) + W * 0.42;
    if (st.phase === "results" && hero.x >= MOUTH) subject = hero.x + 60;
    var tx = subject - W * (chip ? 0.5 : 0.42);
    var ty = WORLD.floorSmooth(subject) - focusY;
    // over the lake the view rises a little, to show the water and its reflections
    var lk = WORLD.LAKE, over = WORLD.ramp(subject, lk.x0 - 140, lk.x0 + 30) * (1 - WORLD.ramp(subject, lk.x1 - 30, lk.x1 + 140));
    ty -= Math.round(Math.min(34, H * 0.12) * over);
    var k = 1 - Math.exp(-dt * (chip ? 5 : 3));
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * (1 - Math.exp(-dt * 3));
    if (cam.shake > 0) cam.shake -= dt;
    if (st.phase !== "title") {
      var shownM = Math.round(hero.moving ? Math.min(hero.x, st.dist) : st.dist);
      if (shownM !== lastShown) { lastShown = shownM; $("#dist").textContent = fmt(shownM); }
    }
    flash = Math.max(0, flash - dt * 0.6);
    burnTorch(dt);
    // particles
    for (var i = parts.length - 1; i >= 0; i--) {
      var q = parts[i];
      q.t += dt;
      if (q.t >= q.life) { parts.splice(i, 1); continue; }
      if (q.t < 0) continue;
      if (q.drag) { q.vx *= Math.exp(-q.drag * dt); q.vy *= Math.exp(-q.drag * dt); }
      q.vy += q.g * dt;
      q.x += q.vx * dt; q.y += q.vy * dt;
    }
    emitAmbient(dt);
    // the soundscape follows the camera
    var mid = cam.x + W / 2;
    AU.setScene({
      fire: Math.max(0, 1 - Math.abs(mid - WORLD.FIRE_X) / 420),
      cave: 1 - WORLD.dayK(mid), day: WORLD.dayK(mid), out: WORLD.ramp(mid, MOUTH - 100, MOUTH + 300)
    });
    document.body.classList.toggle("day", mid > MOUTH - 400);
  }

  function emitAmbient(dt) {
    var lo = cam.x - 40, hi = cam.x + W + 40;
    var fy = WORLD.floorAt(WORLD.FIRE_X);
    if (WORLD.FIRE_X > lo - 60 && WORLD.FIRE_X < hi + 60) {
      if (Math.random() < dt * 22) part({ x: WORLD.FIRE_X + (Math.random() - 0.5) * 14, y: fy + 18 + Math.random() * 10, vx: (Math.random() - 0.5) * 16, vy: 30 + Math.random() * 40, g: 6, life: 0.8 + Math.random() * 1.2, t: 0, c: Math.random() < 0.5 ? [1, 0.78, 0.4] : [1, 0.5, 0.22], k: "dot" });
      if (Math.random() < dt * 4) part({ x: WORLD.FIRE_X + (Math.random() - 0.5) * 8, y: fy + 34, vx: (Math.random() - 0.5) * 6, vy: 14 + Math.random() * 10, g: 2, life: 2.2, t: 0, c: [0.3, 0.27, 0.36], k: "puff" });
    }
    WORLD.TORCHES.forEach(function (tx) {
      if (tx > lo && tx < hi && Math.random() < dt * 3) part({ x: tx + 6 + (Math.random() - 0.5) * 3, y: WORLD.floorAt(tx) + 70, vx: (Math.random() - 0.5) * 8, vy: 18 + Math.random() * 16, g: 4, life: 0.6 + Math.random() * 0.6, t: 0, c: [1, 0.74, 0.36], k: "dot" });
    });
    var tf = torchFlame();
    if (st.phase !== "title" && Math.random() < dt * 5 * tf.k) {
      part({ x: tf.x + (Math.random() - 0.5) * 2, y: tf.y + 6, vx: (Math.random() - 0.5) * 6, vy: 12 + Math.random() * 10, g: 3, life: 0.5 + Math.random() * 0.4, t: 0, c: [1, 0.78, 0.4], k: "dot" });
    }
    if (planted && tf.k < 0.6 && clockT - planted.t < 9 && Math.random() < dt * 3)
      part({ x: tf.x, y: tf.y + 2, vx: (Math.random() - 0.5) * 4, vy: 8 + Math.random() * 6, g: 1, life: 1.6, t: 0, c: [0.62, 0.6, 0.68], k: "puff" });
    var mx = cam.x + Math.random() * W;
    if (mx > 1900 && mx < 6800 && Math.random() < dt * 1.5) {
      var cy = WORLD.ceilAt(mx);
      if (cy < 1e5) part({ x: mx, y: cy - 2, vx: 0, vy: 0, g: -260, life: (cy - WORLD.floorAt(mx)) / 140 + 0.2, t: 0, c: [0.7, 0.85, 1.0], k: "drop", floor: WORLD.floorAt(mx) });
    }
    WORLD.SHAFTS.forEach(function (sx) {
      if (sx > lo && sx < hi && Math.random() < dt * 2) part({ x: sx + Math.random() * 30 - 20, y: WORLD.floorAt(sx) + 20 + Math.random() * 90, vx: (Math.random() - 0.5) * 3, vy: -2 + Math.random() * 3, g: 0, life: 3, t: 0, c: [1, 0.97, 0.85], k: "mote" });
    });
    // spores rising slowly through the mushroom wood
    var sp = cam.x + Math.random() * W;
    if (sp > 3600 && sp < 4500 && Math.random() < dt * 9)
      part({ x: sp, y: WORLD.floorAt(sp) + 4 + Math.random() * 70, vx: (Math.random() - 0.5) * 5, vy: 3 + Math.random() * 6, g: 0, life: 4 + Math.random() * 3, t: 0,
        c: [[0.55, 1, 0.9], [1, 0.72, 0.9], [0.8, 0.72, 1]][Math.floor(Math.random() * 3)], k: "mote" });
    // fireflies on the hillside
    var ff = cam.x + Math.random() * W;
    if (ff > MOUTH + 60 && Math.random() < dt * 2.5)
      part({ x: ff, y: WORLD.floorAt(ff) + 6 + Math.random() * 40, vx: (Math.random() - 0.5) * 14, vy: (Math.random() - 0.5) * 8, g: 0, life: 3 + Math.random() * 2, t: 0, c: [0.92, 1, 0.55], k: "mote", drag: 0.3 });
  }

  /* Bats hang from the roof; when the prisoner comes close, or a rare answer lands, they swoop off. */
  function stepBats(dt) {
    var lo = cam.x - 60, hi = cam.x + W + 60;
    WORLD.BATS.forEach(function (b) {
      if (b.state === 0) {
        if (b.x > lo && b.x < hi && Math.abs(hero.x - b.x) < 70 && st.phase !== "title") scare(b);
      } else if (b.state === 1) {
        b.t += dt;
        b.vy += 46 * dt;
        b.x += b.vx * dt; b.y += b.vy * dt + Math.sin(b.t * 14) * 0.6;
        if (b.t > 5) b.state = 2;
      }
    });
  }
  function scare(b) {
    b.state = 1; b.t = 0;
    b.vx = (b.x >= hero.x ? 1 : -1) * (45 + Math.random() * 40);
    b.vy = -28 - Math.random() * 20;
  }
  function scatterBats() {
    WORLD.BATS.forEach(function (b) { if (b.state === 0 && b.x > cam.x - 40 && b.x < cam.x + W + 40) scare(b); });
  }
  function resetBats() {
    WORLD.BATS.forEach(function (b) { b.state = 0; b.x = b.home; b.y = WORLD.ceilAt(b.home) - 1; b.t = 0; });
  }
  function drawBats(cx, cy) {
    GFX.sprites();
    WORLD.BATS.forEach(function (b) {
      if (b.state === 2) return;
      var sx = b.x - cx, sy = b.y - cy;
      if (sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) return;
      GFX.sprite(b.state === 0 ? "bat_hang" : "bat" + (Math.floor(b.t * 10) & 1), sx, sy, { lit: true, flip: b.vx < 0 });
    });
  }

  function lightsFor(cx, cy) {
    var Ls = WORLD.staticLights(cx + W / 2, W), out = [];
    var tf = torchFlame(), fl = 0.88 + Math.sin(clockT * 17) * 0.06 + Math.sin(clockT * 7.3) * 0.06;
    if (st.phase !== "title" && tf.k > 0) Ls.push({ x: tf.x, y: tf.y + 4, r: 120 * (0.5 + tf.k * 0.5), k: 0.95 * tf.k, c: [1, 0.72, 0.4], flicker: 0.4 });
    if (chip) { var cc = hexf(TIERS[chip.t].c); Ls.push({ x: chip.x, y: chip.y, r: 110, k: 1.1, c: cc }); }
    markers.forEach(function (m) { if (m.x > cx - 60 && m.x < cx + W + 60) Ls.push({ x: m.x, y: m.y + 8, r: 46 + m.t * 6, k: 0.65, c: hexf(TIERS[m.t].c) }); });
    Ls.forEach(function (l) {
      var sx = l.x - cx, sy = l.y - cy;
      if (sx < -l.r || sx > W + l.r || sy < -l.r || sy > H + l.r) return;
      var k = l.k * (l.flicker ? (1 - l.flicker * 0.12) + l.flicker * 0.12 * fl * 1.1 : 1);
      out.push({ sx: sx, sy: sy, r: l.r, k: k, c: l.c, d: Math.abs(sx - W / 2) });
    });
    out.sort(function (a, b) { return (b.k * b.r - b.d * 0.3) - (a.k * a.r - a.d * 0.3); });
    return out.slice(0, 16);
  }

  function render() {
    var shx = cam.shake > 0 ? Math.round((Math.random() - 0.5) * 4 * cam.shake * 4) : 0;
    var cx = Math.round(cam.x) + shx, cy = Math.round(cam.y);
    GFX.begin({ camX: cx, camY: cy, lights: lightsFor(cx, cy), ambCave: AMB_CAVE, ambDay: AMB_DAY, time: clockT, flash: flash, flashCol: flashCol });
    var L = WORLD.LAYERS;
    // sky beyond the mouth
    if (cx + W > MOUTH - 1300) {
      // the sun sits high on the right and comes into view as he reaches the mouth
      var fy = WORLD.floorSmooth(MOUTH) - cy;
      GFX.sky(Math.round(W * 0.8 - (cx - MOUTH) * 0.14), Math.round(Math.min(H - 26, fy + (H - fy) * 0.64)), Math.round(WORLD.floorSmooth(cx + W / 2) - cy - 14));
      drawSkyLife(cx, cy);
    }
    GFX.layer(0, Math.round(cx * L[0].par), Math.round(cy * L[0].par), COLS[0]);
    drawShadowPlay(cx, cy);
    GFX.layer(1, Math.round(cx * L[1].par), Math.round(cy * L[1].par), COLS[1]);
    GFX.layer(2, Math.round(cx * L[2].par), Math.round(cy * L[2].par), COLS[2]);
    drawProps(cx, cy, -9, 0);
    GFX.flush();
    GFX.layer(3, cx, cy, COLS[3]);
    drawBridge(cx, cy);
    drawBats(cx, cy);
    drawLines(cx, cy);
    drawMarkers(cx, cy);
    drawFollowers(cx, cy);
    drawHero(cx, cy);
    drawProps(cx, cy, 1, 9);
    drawFire(cx, cy);
    drawPuppets(cx, cy);
    drawChip(cx, cy);
    GFX.flush();
    GFX.layer(4, Math.round(cx * L[4].par), cy, COLS[4]);
    drawParts(cx, cy);
    drawGlows(cx, cy);
    drawTierFx(cx, cy);
    GFX.flush();
    drawWorldText(cx, cy);
    var g = grade(cx + W / 2), lake = WORLD.LAKE;
    if (lake && lake.x1 - cx > 0 && lake.x0 - cx < W) g.water = [lake.x0 - cx, lake.x1 - cx, lake.line - cy, lake.depth];
    GFX.end(g);
  }

  /* Colour grading for each part of the cave, blended by where the camera is. */
  var GRADES = [
    [-400, [1.05, 0.98, 0.93], [0.016, 0.006, 0], 0.32],
    [900, [1, 0.98, 1], [0, 0, 0.004], 0.38],
    [2400, [0.93, 1.02, 1.08], [0, 0.008, 0.016], 0.44],
    [3250, [0.9, 0.98, 1.1], [0, 0.004, 0.02], 0.44],
    [4000, [0.99, 0.94, 1.08], [0.012, 0, 0.02], 0.44],
    [4750, [1.06, 0.98, 0.9], [0.012, 0.004, 0], 0.4],
    [5800, [1, 1, 1], [0, 0, 0], 0.3],
    [6900, [1.02, 1.01, 0.98], [0, 0, 0], 0.16]
  ];
  function grade(x) {
    var i = 0;
    while (i < GRADES.length - 1 && x > GRADES[i + 1][0]) i++;
    var a = GRADES[i], b = GRADES[Math.min(i + 1, GRADES.length - 1)];
    var k = b === a ? 0 : Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0])));
    k = k * k * (3 - 2 * k);
    var mix = function (p, q) { return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k]; };
    return { grade: mix(a[1], b[1]), lift: mix(a[2], b[2]), vig: a[3] + (b[3] - a[3]) * k };
  }

  /* Clouds drift slowly far behind everything; now and then a few birds cross. */
  var CLOUDS = [[0, 200, 1], [330, 262, 0.7], [640, 178, 1.2], [930, 300, 0.8], [1260, 226, 1], [1580, 284, 0.9]];
  function drawSkyLife(cx, cy) {
    var base = WORLD.floorSmooth(MOUTH), span = 1900;
    CLOUDS.forEach(function (c) {
      var x = ((c[0] + clockT * 2.5 * c[2] - (cx - MOUTH) * 0.16) % span + span) % span - 120;
      GFX.sprite("cloud", x, base + c[1] - cy, { col: [1, 0.98, 1, 0.82], flat: true });
    });
    if (cx < MOUTH - 500) return;
    var t = clockT % 30, fx = t * 24 - 60;
    if (fx < W + 60) {
      for (var i = 0; i < 3; i++) {
        var bx = fx - i * 13 - (i % 2) * 4, by = base + 236 + i * 7 + Math.sin(clockT * 1.7 + i) * 3;
        GFX.sprite("bird" + (Math.floor(clockT * 5 + i * 1.7) % 2), bx, by - cy, { col: [0.55, 0.5, 0.62, 1] });
      }
    }
  }

  function drawShadowPlay(cx, cy) {
    var p0 = WORLD.LAYERS[0].par, ox = Math.round(cx * p0), oy = Math.round(cy * p0);
    var F = WORLD.floorAt(-150), fire = [WORLD.FIRE_X, F + 18];
    var shown = cx < 260;
    if (!shown) return;
    GFX.sprites();
    var flick = Math.sin(clockT * 9) * 1.2;
    PUPPETS.forEach(function (n, i) {
      var pp = puppetPos(i);
      if (pp[3] <= 0) return;
      var sxw = fire[0] + (pp[0] - fire[0]) * 2.1 + flick, syw = fire[1] + (pp[1] + 10 - fire[1]) * 2.1 + flick * 0.5;
      var lx = sxw + (p0 - 1) * -150, ly = syw + (p0 - 1) * -64;
      GFX.sprite("shadow_" + n, lx - ox, ly - oy, { col: [0.05, 0.03, 0.08, 0.55 * pp[3]], flip: true, flat: true });
    });
    for (var k = 0; k < 4; k++) {
      var hx = -232 + k * 26, sx = fire[0] + (hx - fire[0]) * 1.5, sy = fire[1] + (F + 20 - fire[1]) * 1.5 + 18;
      GFX.sprite("bearer", sx + (p0 - 1) * -150 - ox, sy + (p0 - 1) * -64 - oy, { col: [0.05, 0.03, 0.08, 0.42], scale: 2, flat: true });
    }
  }
  /* The objects are carried along behind the low wall in one direction: each one rises into view
     near the fire, travels left and sinks out of sight again at the far end. */
  var PROC = { xa: -152, xb: -60, gap: 56, speed: 8, fade: 15 };
  function puppetPos(i) {
    var loop = PUPPETS.length * PROC.gap;
    var x = PROC.xb - (clockT * PROC.speed + i * PROC.gap) % loop;
    var edge = Math.min(x - PROC.xa, PROC.xb - x), lift = edge <= 0 ? 0 : Math.min(1, edge / PROC.fade);
    lift = lift * lift * (3 - 2 * lift);
    return [x, WORLD.floorAt(-150) + 16 + Math.sin(clockT * 2 + i) * 1.5 - (1 - lift) * 36, -1, lift];
  }
  function drawPuppets(cx, cy) {
    if (cx > 120) return;
    var F = WORLD.floorAt(-150), top = F + 14;
    PUPPETS.forEach(function (n, i) {
      var pp = puppetPos(i);
      if (pp[3] <= 0) return;
      if (pp[1] + 9 > top) GFX.rect(pp[0] - cx, top - cy, 1, pp[1] + 9 - top, [0.43, 0.29, 0.17, 1]);
      GFX.sprite("puppet_" + n, pp[0] - cx, pp[1] + 10 - cy, { lit: true, flip: true, clipY: top - cy });
    });
    for (var k = 0; k < 3; k++) GFX.sprite("parapet", -160 + k * 38 - cx, F - cy, { lit: true });
  }

  function drawProps(cx, cy, zlo, zhi) {
    GFX.sprites();
    WORLD.PROPS.forEach(function (p) {
      if (p.z < zlo || p.z > zhi) return;
      var sx = p.x - cx;
      if (sx < -70 || sx > W + 70) return;
      // a freed prisoner's place by the fire is empty
      if (st.freed && st.phase !== "title" && p.s.indexOf("prisoner") === 0 && +p.s.slice(8) < st.freed) return;
      if (p.torch) {
        GFX.sprite("torchpost", sx, p.y - 64 - cy, { lit: true });
        GFX.sprite("flamebig" + (Math.floor(clockT * 10 + p.x) & 3), sx + 1, p.y - 2 - cy, {});
        return;
      }
      if (p.brazier) {
        GFX.sprite("brazier", sx, p.y - cy, { lit: true });
        GFX.sprite("flamebig" + (Math.floor(clockT * 10 + p.x) & 3), sx + 1, p.y + 20 - cy, {});
        return;
      }
      // things right in front of the eye are darker, like the foreground rock
      GFX.sprite(p.s, sx, p.y - cy, { lit: p.lit !== false, col: p.dim ? [0.42, 0.38, 0.52, 1] : undefined });
    });
  }

  /** The plank bridge over the lake, with posts down into the water and a rope rail. */
  function drawBridge(cx, cy) {
    var lk = WORLD.LAKE, a = lk.x0 - 16, b = lk.x1 + 16, x;
    if (b - cx < 0 || a - cx > W) return;
    GFX.sprites();
    var deck = WORLD.floorAt((lk.x0 + lk.x1) / 2);
    for (x = a; x < b; x += 44) {
      GFX.sprite("post", x - cx, deck - 2 - cy, { lit: true });
      GFX.sprite("post", x - cx, deck + 13 - cy, { lit: true });
    }
    for (x = a; x < b; x += 7) GFX.sprite("plank", x - cx, deck - 4 - cy, { lit: true });
    for (x = a; x < b - 44; x++) {
      var t = ((x - a) % 44) / 44;
      GFX.rect(x - cx, deck + 10 - Math.round(Math.sin(Math.PI * t) * 3) - cy, 1, 1, [0.62, 0.46, 0.3, 1]);
    }
  }

  function drawFire(cx, cy) {
    var fx = WORLD.FIRE_X - cx, fy = WORLD.floorAt(WORLD.FIRE_X) - cy;
    if (fx < -60 || fx > W + 60) return;
    GFX.sprite("fire" + (Math.floor(clockT * 11) % 6), fx, fy + 4, {});
  }

  function drawHero(cx, cy) {
    if (st.phase === "title") return;
    var s = heroSprite(), y = WORLD.floorAt(hero.x);
    if (planted) {
      var tf = torchFlame(), py = WORLD.floorAt(planted.x);
      GFX.rect(planted.x - cx, py - 2 - cy, 2, 13, [0.43, 0.29, 0.17, 1]);
      GFX.rect(planted.x - cx, py + 10 - cy, 2, 1, [0.23, 0.16, 0.16, 1]);
      if (tf.k > 0.15) GFX.sprite("flame" + (Math.floor(clockT * 12) & 3), tf.x - 1 - cx, tf.y + 8 - Math.round((1 - tf.k) * 4) - cy, {});
    }
    GFX.sprite(s, hero.x - cx, y - cy, { lit: true });
    if (art.torchTip[s] && !planted && hero.fuel > 0.1) {
      var tip = torchTip(), fr = Math.floor(clockT * 12) & 3;
      // a low torch shows only a guttering ember
      if (hero.fuel > 0.45 || fr % 2) GFX.sprite(hero.fuel > 0.45 ? "flame" + fr : "spark", tip[0] - cx, tip[1] + (hero.fuel > 0.45 ? 8 : 3) - cy, { col: hero.fuel > 0.45 ? undefined : [1, 0.6, 0.25, 1] });
    }
  }

  function drawLines(cx, cy) {
    if (!lines) return;
    var age = clockT - lines.t0;
    for (var t = 0; t < TIERS.length; t++) {
      var x = lines.base + TIERS[t].p * 10, sx = x - cx;
      if (sx < -20 || sx > W + 20) continue;
      var appear = Math.min(1, Math.max(0, (age - t * 0.08) * 4));
      if (appear <= 0) continue;
      var fade = lines.hit >= 0 && t !== lines.hit ? 0.35 : 1;
      var c = hexf(TIERS[t].c), y0 = WORLD.floorAt(x) - cy;
      for (var j = 0; j < 58 * appear; j += 4) GFX.rect(sx, y0 + j, 1, 2, [c[0], c[1], c[2], 0.85 * fade]);
      GFX.sprite("icon" + t, sx, y0 + 70, { col: [1, 1, 1, fade] });
    }
  }

  function drawMarkers(cx, cy) {
    markers.forEach(function (m) {
      var sx = m.x - cx;
      if (sx < -20 || sx > W + 20) return;
      var c = hexf(TIERS[m.t].c);
      GFX.sprite("marker", sx, m.y - cy + 1, { col: [c[0], c[1], c[2], 1] });
    });
  }

  function plain(s) { return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[^\x20-\x7e]/g, ""); }

  function chipBox(text, x, y, col) {
    text = plain(text);
    var w = art.textWidth(text) + 8, h = 13, x0 = Math.round(x - w / 2), y0 = Math.round(y - h / 2);
    GFX.rect(x0 - 1, y0, w + 2, h, [0.1, 0.07, 0.14, 1]);
    GFX.rect(x0, y0 - 1, w, h + 2, [0.1, 0.07, 0.14, 1]);
    GFX.rect(x0, y0, w, h, [col[0], col[1], col[2], 1]);
    GFX.rect(x0 + 1, y0 + 1, w - 2, h - 2, [0.16, 0.12, 0.2, 1]);
    GFX.text(text, x0 + 4, y0 + 11, [1, 1, 1, 1], { shadow: false });
  }

  function drawChip(cx, cy) {
    if (!chip) return;
    chipBox(chip.text, chip.x - cx, chip.y - cy + 8, hexf(TIERS[chip.t].c));
  }

  function drawParts(cx, cy) {
    GFX.sprites();
    parts.forEach(function (q) {
      if (q.t < 0) return;
      var sx = q.x - cx, sy = q.y - cy, k = 1 - q.t / q.life;
      if (sx < -10 || sx > W + 10 || sy < -10 || sy > H + 10) return;
      if (q.k === "drop" && q.floor !== undefined && q.y <= q.floor + 1) { q.t = q.life; return; }
      var a = k > 0.3 ? 1 : k / 0.3;
      if (q.k === "dot") GFX.rect(sx, sy, 1, 1, [q.c[0], q.c[1], q.c[2], a]);
      else if (q.k === "spark") GFX.sprite("spark", sx, sy, { col: [q.c[0], q.c[1], q.c[2], a] });
      else if (q.k === "puff") GFX.sprite("puff", sx, sy, { col: [q.c[0], q.c[1], q.c[2], a * 0.7] });
      else if (q.k === "drop") GFX.sprite("drop", sx, sy, { col: [q.c[0], q.c[1], q.c[2], 0.9] });
      else if (q.k === "mote") GFX.rect(sx, sy, 1, 1, [q.c[0], q.c[1], q.c[2], Math.sin(q.t / q.life * Math.PI) > 0.3 ? 1 : 0.5]);
    });
  }

  function drawGlows(cx, cy) {
    var fxw = WORLD.FIRE_X, fy = WORLD.floorAt(fxw);
    var fl = 1 + Math.sin(clockT * 13) * 0.06;
    if (fxw - cx > -100 && fxw - cx < W + 100) {
      GFX.glow(fxw - cx, fy + 18 - cy, 46 * fl, [1, 0.6, 0.25], 0.9);
      GFX.glow(fxw - cx, fy + 14 - cy, 22 * fl, [1, 0.85, 0.5], 1);
    }
    WORLD.TORCHES.forEach(function (tx) {
      var sx = tx + 7 - cx;
      if (sx > -40 && sx < W + 40) GFX.glow(sx, WORLD.floorAt(tx) + 70 - cy, 24 * fl, [1, 0.66, 0.3], 0.9);
    });
    WORLD.PROPS.forEach(function (p) {
      if (!p.glow) return;
      var sx = p.x - cx, gr = p.glowR || 16;
      if (sx > -gr * 2 && sx < W + gr * 2) GFX.glow(sx, p.y + (p.glowR ? 16 : 8) - cy, gr, [0.4, 0.95, 0.95], 0.7);
    });
    WORLD.BRAZIERS.forEach(function (bx) {
      var sx = bx - cx;
      if (sx > -40 && sx < W + 40) GFX.glow(sx + 1, WORLD.floorAt(bx) + 26 - cy, 26 * fl, [1, 0.62, 0.3], 0.9);
    });
    WORLD.MUSHLIGHTS.forEach(function (m) {
      var sx = m.x - cx;
      if (sx > -40 && sx < W + 40) GFX.glow(sx, m.y - cy, 20 + Math.sin(clockT * 1.3 + m.x) * 2, m.c, 0.4);
    });
    if (st.phase !== "title") {
      var tf = torchFlame();
      if (tf.k > 0) GFX.glow(tf.x - cx, tf.y + 4 - cy, 16 * fl * (0.4 + tf.k * 0.6), [1, 0.7, 0.35], 0.9 * tf.k);
    }
    if (chip) { var cc = hexf(TIERS[chip.t].c); GFX.glow(chip.x - cx, chip.y + 8 - cy, 22, cc, 1); }
    markers.forEach(function (m) {
      var sx = m.x - cx;
      if (sx > -30 && sx < W + 30) GFX.glow(sx, m.y + 5 - cy, 12 + m.t * 2, hexf(TIERS[m.t].c), 0.8);
    });
    WORLD.SHAFTS.forEach(function (sx0, k) {
      var sx = sx0 - cx;
      if (sx < -80 || sx > W + 120) return;
      var top = Math.min(WORLD.ceilAt(sx0) + 40, H + cy + 40) - cy, bot = WORLD.floorAt(sx0 - 40) - cy;
      GFX.ray(sx, top, sx - 40, bot, 26 + k * 2, [1, 0.94, 0.78], 0.3);
    });
    // sunlight falling in through the mouth, seen only from inside
    var mxs = MOUTH - cx, inside = 1 - WORLD.ramp(cx + W / 2, MOUTH - 120, MOUTH + 60);
    if (inside > 0 && mxs > -60 && mxs < W + 300) {
      var mf = WORLD.floorAt(MOUTH);
      for (var r = 0; r < 2; r++) GFX.ray(mxs + 20 + r * 46, mf + 190 - cy, mxs - 200 + r * 70, mf - cy, 34, [1, 0.95, 0.82], 0.18 * inside);
    }
  }

  function drawWorldText(cx, cy) {
    GFX.sprites();
    if (lines) {
      var age = clockT - lines.t0;
      for (var t = 0; t < TIERS.length; t++) {
        var x = lines.base + TIERS[t].p * 10, sx = x - cx;
        if (sx < -20 || sx > W + 20 || age < t * 0.08 + 0.2) continue;
        var c = hexf(TIERS[t].c), fade = lines.hit >= 0 && t !== lines.hit ? 0.4 : 1;
        GFX.text(String(TIERS[t].p), sx, WORLD.floorAt(x) + 88 - cy, [c[0], c[1], c[2], fade], { center: true });
      }
    }
    floaters = floaters.filter(function (f) { return clockT - f.t < 2.2; });
    floaters.forEach(function (f) {
      var age = clockT - f.t, rise = Math.min(1, age * 3) * 14, c = hexf(f.col);
      if (age > 1.8 && Math.floor(age * 12) % 2) return;
      GFX.text(plain(f.text), f.x - cx, f.y + rise + 10 - cy, [c[0], c[1], c[2], 1], { center: true });
    });
  }

  function loop(ts) {
    var dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
    last = ts;
    step(dt);
    render();
    requestAnimationFrame(loop);
  }

  /* ---------------------------------------------------------------- boot */
  relayout();
  home();
  requestAnimationFrame(loop);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) AU.resume(); });
  window.THRILLION = {
    st: st, hero: hero, cam: cam, start: start, submit: function (v) { $("#ans").value = v; submit(); },
    /** Run the game forward by exact steps, for tests and screenshots when frames are throttled. */
    advance: function (sec) { var n = Math.round(sec * 60); for (var i = 0; i < n; i++) step(1 / 60); render(); return st.phase; },
    perf: function (n) { var gl = canvas.getContext("webgl2"), t0 = performance.now(); for (var i = 0; i < n; i++) { step(1 / 60); render(); } gl.finish(); return (performance.now() - t0) / n; },
    skip: function (n) { for (var i = 0; i < n; i++) { st.dist += 300; hero.x = st.dist; hero.target = st.dist; } },
    goto: function (x) { hero.x = x; hero.target = x; st.dist = x; cam.x = x - W * 0.42; },
    fx: function (t) { var x = hero.x + Math.round(W * 0.3); tierFx(t, x, WORLD.floorAt(x) + 6); },
    /** Dev only: send an upscaled copy of the stage to the local preview server. */
    shot: function (name, k) {
      render(); k = k || 3;
      var c2 = document.createElement("canvas"); c2.width = canvas.width * k; c2.height = canvas.height * k;
      var g = c2.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(canvas, 0, 0, c2.width, c2.height);
      return new Promise(function (ok) { c2.toBlob(function (b) { fetch("/__shot/" + name + ".png", { method: "PUT", body: b }).then(function (r) { ok(r.status); }); }); });
    }
  };
})();
