/* Thrillion: the game. Title, seven questions, the leap of faith, results, library and stats.
   The stage draws whatever this asks for; the engine decides what is right. */
(function () {
  "use strict";
  var T = THR, TIERS = T.TIERS, MOUTH = T.MOUTH, ST = STAGE;
  var $ = function (s) { return document.querySelector(s); };
  var ls = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } }
  };
  var TOUCH = !!(window.matchMedia && matchMedia("(pointer: coarse)").matches);
  var day = T.today(), dare = T.readChallenge(location.hash.slice(1));
  var g = { phase: "title", mode: "daily", i: 0, ids: [], res: [], score: 0, dist: 0, strikes: 3, left: 0, tried: {}, leap: false, leapt: false, seed: 0, area: "", freed: 0, deep: [], no: 0 };
  var shown = 0, lastSec = -1, stepAt = 0;

  if (!ST.init($("#stage"))) document.body.classList.add("flat");

  /* The first version kept each day's result under its own key. Those move into the current store
     once, so returning players keep their history and streak. */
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
        all[m[1]] = { mode: "daily", no: T.today(when).no, key: m[1], score: old.score, dist: typeof old.depth === "number" ? old.depth : old.score * 10,
          res: old.res.map(function (r) { return { t: typeof r.t === "number" ? r.t : -1, q: String(r.q || ""), a: String(r.a || ""), deep: String(r.deep || "") }; }) };
        moved++;
      }
      if (moved) {
        ls.set("thrillion:daily", all);
        var runs = Object.keys(all).map(function (x) { return all[x]; }).filter(function (r) { return typeof r.no === "number"; }).sort(function (x, y) { return x.no - y.no; }), run = 0, prev = -9, last = "";
        runs.forEach(function (r) { run = r.no === prev + 1 ? run + 1 : 1; prev = r.no; last = r.key; });
        if (!(ls.get("thrillion:streak") || {}).n) ls.set("thrillion:streak", { n: run, last: last });
      }
      ls.set("thrillion:migrated", 1);
    } catch (e) { /* storage blocked: nothing to bring over */ }
  })();

  /* ---------------------------------------------------------------- AI judge */
  // As a claude.ai artifact the page asks Claude through the runtime's "sample" capability;
  // on its own site it asks the /api/judge function. Locally, the judge is off unless ?ai=1.
  var IN_ARTIFACT = !!(window.claude && typeof window.claude.use === "function"), SAMPLE = null, SAVER = null;
  // claude.ai blocks ordinary downloads, so there the picture is saved through its "downloads" capability
  if (IN_ARTIFACT) window.claude.use("downloads").then(function (d) { SAVER = d || null; if (SAVER && $("#pic")) $("#pic").hidden = false; }, function () { SAVER = null; });
  if (IN_ARTIFACT) window.claude.use("sample").then(function (s) { SAMPLE = s || null; }, function () { SAMPLE = null; });
  var SITE = !IN_ARTIFACT && (/^https?:$/.test(location.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || /[?&]ai=1/.test(location.search));
  var AIOFF = !(IN_ARTIFACT || SITE);
  function aiAsk(p, input) {
    if (AIOFF) return Promise.resolve(null);
    var ck = "thrillion:ai:" + T.hash(p.q + "|" + T.key(input)[0]), cached = ls.get(ck);
    if (cached) return Promise.resolve(cached);
    var done = function (r) { if (r) ls.set(ck, r); return r; };
    if (IN_ARTIFACT) {
      if (!SAMPLE) return Promise.resolve(null);
      return SAMPLE(T.aiPrompt("word", p.q, input), { modelTier: "quick" }).then(function (r) {
        var m = String(r && r.text || "").match(/\{[\s\S]*\}/);
        return done(m ? JSON.parse(m[0]) : null);
      }).catch(function (e) { if (e && e.code === "not_granted") SAMPLE = null; return null; });
    }
    var ctrl = window.AbortController ? new AbortController() : null, to = setTimeout(function () { if (ctrl) ctrl.abort(); }, 9000);
    return fetch("api/judge", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "word", q: p.q, input: input }), signal: ctrl ? ctrl.signal : undefined }).then(function (r) {
      clearTimeout(to);
      if (!r.ok) { if (r.status !== 429) AIOFF = true; return null; }
      return r.json().then(function (j) { return done(j && j.result); });
    }).catch(function () { clearTimeout(to); return null; });
  }

  /* ---------------------------------------------------------------- small helpers */
  function show(id, on) { $(id).hidden = !on; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function num(n) { return Math.round(n).toLocaleString("en-GB"); }
  function fmt(m) { return num(m) + "\u00a0m"; }
  function msg(text, cls) { var m = $("#msg"); m.textContent = text || ""; m.className = cls || ""; fit(); }
  function noteOf(q, name) { var p = bankOf(q), e = p && T.byName(p, name); return e && e.note || ""; }
  function bankOf(q) { for (var i = 0; i < T.BANK.length; i++) if (T.BANK[i].q === q) return T.BANK[i]; return null; }
  function yesterday() { var d = new Date(); d.setDate(d.getDate() - 1); return T.today(d).key; }
  function played() { return (ls.get("thrillion:daily") || {})[day.key]; }

  /* ---------------------------------------------------------------- layout: where his feet stand on the screen */
  var baseH = 0, baseW = 0, feet = 0;
  /* A keyboard covers the page, shrinks it or pushes it up, depending on the device. So everything used while typing
     is placed inside the strip that can really be seen, from t to b, measured down from the top of the page. */
  function layout(force) {
    var w = window.innerWidth, h = window.innerHeight, vv = window.visualViewport, flat = !vv || Math.abs(vv.scale - 1) < 0.05, t = 0, b = h;
    if (vv && flat) { t = Math.max(0, vv.offsetTop); b = Math.min(h, t + vv.height); }
    // when the page itself shrinks, keep drawing at full height rather than redrawing the scene smaller
    var shrunk = document.activeElement === $("#ans") && w === baseW && h < baseH - 60 && !force;
    if (flat && !shrunk) { if (w !== baseW || h !== baseH || force) { ST.resize(w, h); $("#stage").style.height = h + "px"; } baseW = w; baseH = h; }
    var tall = b - t, kb = baseH - tall > 120, tight = tall < 360 && w >= 600, B = document.body.classList, R = document.documentElement.style;
    R.setProperty("--vt", t + "px"); R.setProperty("--vb", b + "px"); B.toggle("kb", kb); B.toggle("tight", tight); B.toggle("tiny", tight && tall < 190);
    fit(); place(t, b, h, kb, tight);
    if (window.scrollY) window.scrollTo(0, 0);
  }
  /** Shrinks a long question until it clears the answer box. */
  function fit() {
    var q = $("#q"), size, end = $("#bar").offsetTop - 6; q.style.fontSize = "";
    if ($("#ask").hidden || $("#bar").hidden) return;
    size = parseFloat(getComputedStyle(q).fontSize);
    while (size > 15 && $("#ask").getBoundingClientRect().bottom > end) q.style.fontSize = --size + "px";
  }
  function place(t, b, h, kb, tight) {
    var c = $("#card"), bar = $("#bar"), w = window.innerWidth, wide = w >= 1000 && h >= 540, gone = baseH - h; ST.side = 0; ST.room = 0;
    if (g.phase === "title") feet = h * (h < 560 ? 0.42 : 0.37) + gone;
    else if (g.phase === "results") { feet = (wide ? h * 0.3 : h * 0.6) + gone; if (wide) ST.side = 0.21; }
    else if (!c.hidden) feet = Math.min(h * 0.62, c.offsetHeight + parseFloat(getComputedStyle(c).bottom) + 24) + gone;
    else if (!bar.hidden && tight) { feet = baseH - b + 16; ST.side = 0.37 - bar.offsetLeft * 0.6 / w; ST.room = b - t - 60; } // he stands beside the box, not behind it
    else if (!bar.hidden) feet = Math.max(kb ? 0 : h * 0.2, baseH - bar.offsetTop + 34);
    ST.feet = feet;
  }
  window.addEventListener("resize", function () { layout(); });
  if (window.visualViewport) { visualViewport.addEventListener("resize", function () { layout(); }); visualViewport.addEventListener("scroll", function () { layout(); }); }

  function hud() {
    var html = "", ok = 0;
    for (var i = 0; i < T.RUN; i++) {
      var r = g.res[i];
      if (r) { ok += T.points(r) ? 1 : 0; html += T.points(r) ? '<i class="lit' + (r.leap ? " two" : "") + '" style="--c:' + TIERS[r.leap ? Math.max(r.t, r.leap.t) : r.t].c + '"></i>' : '<i class="out"></i>'; }
      else html += i === g.i && g.phase !== "results" ? '<i class="now"></i>' : "<i></i>";
    }
    $("#lamps").innerHTML = html;
    $("#lamps").setAttribute("aria-label", "Question " + Math.min(T.RUN, g.i + 1) + " of " + T.RUN + ", " + ok + " answered");
    $("#togo").textContent = g.dist >= MOUTH ? "out of the cave" : num(MOUTH - g.dist) + " to daylight";
  }
  function tries() {
    var n = g.leap ? 1 : T.STRIKES, s = ""; for (var i = 0; i < n; i++) s += i < g.strikes ? "<i></i>" : '<i class="gone"></i>';
    $("#tries").innerHTML = s; $("#tries").setAttribute("aria-label", g.strikes + (g.strikes === 1 ? " try left" : " tries left"));
  }
  function sayQ(text) { var q = $("#q"); q.setAttribute("aria-label", text); q.innerHTML = text.split(" ").map(function (w, i) { return '<span class="w" aria-hidden="true" style="animation-delay:' + (i * 0.028).toFixed(3) + 's">' + esc(w) + "</span>"; }).join(" "); }

  var EAR = ['<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9h4l6-5v16l-6-5H3z"/><path d="M16 8.2c1.6 2 1.6 5.6 0 7.6M18.7 5.6c3 3.4 3 9.4 0 12.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9h4l6-5v16l-6-5H3z"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'];
  function paintMute() { var on = AU.isOn(), b = $("#mute"); b.innerHTML = EAR[on ? 0 : 1]; b.setAttribute("aria-label", on ? "Turn sound off" : "Turn sound on"); $("#muteBtn").textContent = on ? "Sound on" : "Sound off"; }
  function mute() { AU.init(); AU.setOn(!AU.isOn()); paintMute(); }
  $("#mute").addEventListener("click", mute); $("#muteBtn").addEventListener("click", mute); paintMute();

  /* ---------------------------------------------------------------- title */
  function home() {
    g.phase = "title"; day = T.today();
    ["#hud", "#ask", "#bar", "#card", "#results", "#sheet"].forEach(function (x) { show(x, false); });
    show("#title", true); ST.home();
    var today = played(), b = $("#daily"), bits = [], best = ls.get("thrillion:best"), sk = ls.get("thrillion:streak");
    b.textContent = today ? "See today’s result" : "Play day " + day.no; b.className = "btn" + (today || dare ? " dark" : "");
    $("#practise").className = "btn" + (today && !dare ? "" : " dark");
    show("#dare", !!dare);
    if (dare) { $("#dare").textContent = "You’ve been challenged. Someone got " + fmt(dare.dist) + " on seven questions, and you get the same seven."; $("#practise").textContent = "Take the challenge"; $("#practise").className = "btn"; } else $("#practise").textContent = "Practise";
    if (today) bits.push("Day " + day.no + ": " + fmt(today.dist)); else bits.push(new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }));
    if (sk && sk.n > 1 && (sk.last === day.key || sk.last === yesterday())) bits.push(sk.n + "-day streak"); else if (best) bits.push("Best " + num(best) + " pts");
    $("#meta").textContent = bits.join(" · ");
    layout(true); ST.cam.snap = true;
  }
  $("#daily").addEventListener("click", function () { AU.init(); AU.click(); var t = played(); if (t) restore(t); else first(function () { start("daily"); }); });
  $("#practise").addEventListener("click", function () { AU.init(); AU.click(); if (dare) { var d = dare; first(function () { start("unlimited", d.area, d.seed, d.dist); }); } else openPractise(); });
  $("#howBtn").addEventListener("click", function () { AU.init(); AU.click(); openHow(); });
  $("#statsBtn").addEventListener("click", function () { AU.init(); AU.click(); openStats(); });
  $("#libBtn").addEventListener("click", function () { AU.init(); AU.click(); openLibrary(); });
  /** Shows how to play before someone's first run with these rules. */
  function first(go) { if (ls.get("thrillion:seen-how3")) go(); else openHow(go); }

  /* ---------------------------------------------------------------- a run */
  function start(mode, area, seed, rival) {
    g.mode = mode; g.area = mode !== "daily" && T.AREAS[area] ? area : ""; g.weak = area === "weak"; g.rival = rival || 0;
    g.seed = mode === "daily" ? T.hash("thrillion:" + day.key) : seed === undefined ? (Math.random() * 4294967296) >>> 0 : seed;
    g.ids = mode === "daily" ? T.pickDaily(day.no) : g.weak ? T.pickWeak(g.seed, ls.get("thrillion:seen")) : T.pickRandom(g.seed, g.area);
    var r = T.rng(g.seed ^ 0x51ed); g.deep = g.ids.map(function (id) { return T.deepPick(T.BANK[id], r); });
    g.no = mode === "daily" ? day.no : 0; g.res = []; g.score = 0; g.dist = 0; g.i = 0; g.freed = 0; g.leapt = false; shown = 0;
    if (rival && dare) { dare = null; try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* not allowed here */ } }
    ["#title", "#results", "#sheet", "#card"].forEach(function (x) { show(x, false); }); show("#hud", true);
    ST.begin(g.rival); AU.start(); next();
  }
  function next() {
    if (g.i >= T.RUN) { finish(); return; }
    g.p = T.BANK[g.ids[g.i]]; g.leap = false; g.tried = {}; g.had = null; ask(T.STRIKES, T.SECONDS); sayQ(g.p.q); msg("");
  }
  /** Opens the answer bar with a fresh clock. Runs inside the tap that asked for it, so phones raise the keyboard. */
  function ask(strikes, seconds) {
    g.phase = "ask"; g.strikes = strikes; g.left = g.span = seconds; lastSec = -1;
    show("#card", false); show("#ask", true); show("#bar", true); ST.relight(); ST.burn(1);
    $("#bar").classList.remove("low"); $("#burn").style.transform = "";
    var a = $("#ans"); a.disabled = false; $("#go").disabled = false; a.value = ""; a.focus({ preventScroll: true });
    tries(); hud(); layout();
  }
  $("#ans").addEventListener("input", function () { AU.key(); });
  // some browsers never say that the keyboard has finished moving, so look again
  function settle() { [120, 350, 800].forEach(function (ms) { setTimeout(function () { layout(); }, ms); }); }
  $("#ans").addEventListener("focus", function () { AU.init(); settle(); });
  $("#ans").addEventListener("blur", settle);
  $("#bar").addEventListener("submit", function (e) { e.preventDefault(); submit(); });

  function submit() {
    if (g.phase !== "ask") return;
    var a = $("#ans"), input = a.value.trim(), p = g.p, k = T.key(input)[0], r;
    if (!input) { msg("Type an answer first.", "bad"); return; }
    if (g.tried[k]) { msg("You’ve already tried that one.", "bad"); a.select(); return; }
    r = T.judge(p, input);
    if (r.ok) { accept(r.t, r.shown, true); return; }
    if (r.free) { msg(r.why, "bad"); AU.amb(); a.select(); return; }
    if (r.code === "nomatch" && !AIOFF) {
      g.phase = "checking"; msg("Checking that one…"); $("#go").disabled = true; // the box stays live so that a phone keeps its keyboard up
      var was = g.p;
      aiAsk(p, input).then(function (res) {
        if (g.phase !== "checking" || g.p !== was) return;
        g.phase = "ask"; $("#go").disabled = false;
        var v = T.vetAi(p, input, res);
        if (v && v.ok) { accept(v.t, v.shown, !!T.byName(p, v.shown)); return; }
        g.tried[k] = 1; wrong(v ? v.why : r.why);
      });
      return;
    }
    g.tried[k] = 1; wrong(r.why);
  }
  function wrong(why) {
    g.strikes--; tries(); var b = $("#bar"); b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); ST.fizz();
    if (g.strikes <= 0) { lose(why, "struck"); return; }
    AU.wrong(); msg(why, "bad"); $("#ans").select();
  }

  function shut() { g.phase = "wait"; var a = $("#ans"); a.disabled = true; $("#go").disabled = true; a.blur(); ST.calm(); setTimeout(function () { layout(); }, 60); }
  function accept(t, name, known) {
    if (g.leap && T.key(name)[0] === T.key(g.had.a)[0]) { msg("That’s the one you’ve got. Name another.", "bad"); AU.amb(); $("#ans").select(); return; }
    shut(); msg("");
    var to = g.dist + TIERS[t].p * 10, dur, r = { t: t, q: g.p.q, a: name, deep: g.deep[g.i], top: t >= g.p.top, known: known, n: noteFound(g.p, name) ? 1 : 0 }, freed = 0;
    dur = ST.light(t, to, function () { // the light lands
      g.dist = to; if (t >= 3 && g.freed < 4) { freed = ST.free(); if (freed) { g.freed = freed; AU.free(); } }
      AU.land(t);
      if (g.leap) g.res[g.i].leap = { ok: true, t: t, a: name, n: r.n, known: known, top: r.top }; else g.res[g.i] = r;
      g.score = T.total(g.res); hud(); show("#ask", false); show("#bar", false); wonCard(t, name, r, freed); layout();
    }, null);
    AU.fly(dur);
  }
  function wonCard(t, name, r, freed) {
    var ti = TIERS[t], c = $("#card"), note = r.known ? noteOf(r.q, name) : "This one isn’t on the game’s list. Claude checked it and accepted it.", also = [], can = !g.leapt && !g.leap;
    if (g.leap) also.push("Your leap paid off: " + (TIERS[g.res[g.i].t].p + ti.p) + " points for this question.");
    if (freed) also.push(freed === 1 ? "A prisoner is free, and follows you." : freed === 4 ? "All four prisoners are free." : "Another prisoner is free.");
    if (r.n) also.push("New in your library.");
    c.className = ""; c.style.setProperty("--c", ti.c);
    c.innerHTML = '<div class="tier"><span>' + esc(ti.n) + "</span><b>+" + ti.p + "</b></div><h2>" + esc(name) + "</h2>" + (note ? '<p class="note">' + esc(note) + "</p>" : "") + (also.length ? '<p class="also">' + esc(also.join(" ")) + "</p>" : "") +
      '<div class="row"><button type="button" class="btn" id="on">' + (g.i + 1 < T.RUN ? "Next question" : "See how far you got") + "</button>" + (can ? '<button type="button" class="btn leap" id="leap">Leap of faith</button>' : "") + "</div>" +
      (can ? '<p class="fine">You get one leap a run. Name a second answer in ' + T.LEAP_SECONDS + " seconds and both count. Miss, and you lose this one.</p>" : "");
    open(); if (can) $("#leap").onclick = leap;
  }
  function open() { var c = $("#card"); c.hidden = true; void c.offsetWidth; c.hidden = false; c.scrollTop = 0; $("#on").onclick = onward; g.phase = "card"; if (!TOUCH) $("#on").focus({ preventScroll: true }); }
  function onward() { if (g.phase !== "card") return; seen(g.res[g.i]); g.i++; AU.next(); next(); }
  function leap() {
    if (g.phase !== "card" || g.leapt) return;
    g.leapt = true; g.leap = true; g.had = g.res[g.i]; g.tried = {}; AU.leap(); ask(1, T.LEAP_SECONDS); msg("Leap of faith: one try. Name another besides " + g.had.a + ".", "leap");
  }
  /** Out of tries or out of time. On a leap that also costs the first answer. */
  function lose(why, kind) {
    var p = g.p, was = g.leap; shut();
    if (was) {
      g.had.leap = { ok: false }; g.score = T.total(g.res); g.dist -= TIERS[g.had.t].p * 10; AU.fall(); hud(); ST.fall(Math.max(0, g.dist - 11), null);
    } else { g.res[g.i] = { t: -1, q: p.q, a: "", deep: g.deep[g.i], kind: kind }; ST.miss(); AU.miss(); hud(); }
    msg(kind === "timeout" ? "" : why, "bad"); if (kind === "timeout") ST.burn(0);
    setTimeout(function () { if (g.phase === "wait") lostCard(kind, was); }, TEST ? 30 : was ? 1500 : 1100);
  }
  function lostCard(kind, was) {
    var p = g.p, right = p.E.filter(function (e) { return !e.bad && !(g.had && e.name === g.had.a); }), easy = right[0], deep = T.byName(p, g.deep[g.i]) || right[right.length - 1], two = easy === deep || (g.had && deep.name === g.had.a) ? [easy] : [easy, deep], c = $("#card");
    show("#ask", false); show("#bar", false); c.className = "miss";
    c.innerHTML = '<div class="tier"><span>' + (was ? "You fell" : kind === "timeout" ? "Out of time" : "Out of tries") + "</span>" + (was ? "<b>−" + TIERS[g.had.t].p + "</b>" : "") + '</div><p class="also">You could have said:</p><ul class="could">' +
      two.map(function (e) { return '<li style="--c:' + TIERS[e.t].c + '"><b>' + esc(e.name) + " · " + esc(TIERS[e.t].n) + "</b><span>" + esc(e.note || "") + "</span></li>"; }).join("") + '</ul><div class="row"><button type="button" class="btn" id="on">' + (g.i + 1 < T.RUN ? "Next question" : "See how far you got") + "</button></div>";
    open(); layout();
  }
  /** Remembers how each question went, so practice can bring back the weak ones. */
  function seen(r) { var all = ls.get("thrillion:seen") || {}, s = all[r.q] || { n: 0, s: 0 }, v = T.points(r); s.s = s.n ? Math.round(s.s * 0.45 + v * 0.55) : v; s.n++; all[r.q] = s; ls.set("thrillion:seen", all); }

  /* ---------------------------------------------------------------- results */
  function finish() {
    g.phase = "results"; ["#ask", "#bar", "#card", "#hud"].forEach(function (x) { show(x, false); });
    var s = { mode: g.mode, no: g.no, score: g.score, dist: g.dist, res: g.res, key: day.key, area: g.area, seed: g.seed, weak: g.weak, freed: g.freed, rival: g.rival }, before = ls.get("thrillion:best") || 0;
    if (g.mode === "daily") {
      var all = ls.get("thrillion:daily") || {}; all[day.key] = s; ls.set("thrillion:daily", all);
      var k = ls.get("thrillion:streak") || { n: 0, last: "" };
      if (k.last !== day.key) { k.n = k.last === yesterday() ? k.n + 1 : 1; k.last = day.key; } ls.set("thrillion:streak", k);
    }
    ls.set("thrillion:best", Math.max(before, s.score));
    ST.mode = "end"; ST.calm(); ST.pose(s.dist >= MOUTH ? "cheer" : "idle"); AU.results(s.dist >= MOUTH);
    paint(s, s.score > before && before > 0); layout();
  }
  function restore(s) {
    g.phase = "results"; g.mode = s.mode; g.res = s.res; g.dist = s.dist; g.score = s.score; g.i = T.RUN;
    show("#title", false); show("#hud", false); ST.restore(MAP.lampsOf(s.res), s.freed || 0, s.dist); ST.mode = "end"; ST.pose(s.dist >= MOUTH ? "cheer" : "idle"); paint(s, false); layout(); ST.cam.snap = true;
  }
  function siteUrl() { return /^https?:$/.test(location.protocol) && !IN_ARTIFACT ? location.origin + location.pathname.replace(/index\.html$/, "") : ""; }
  function linkFor(s) { var u = siteUrl(); return !u ? "" : s.mode === "daily" || s.weak || s.seed === undefined ? u : u + "#" + T.challenge(s); }

  function paint(s, record) {
    var P = T.place(s.dist), el = $("#results"), out = s.dist >= MOUTH, right = s.res.filter(function (r) { return T.points(r) > 0; }).length;
    var head = out ? "You’re out of the cave, " + P.at + "." : "You finished " + P.at + "."; if (!s.dist) head = "You’re still by the fire.";
    var beat = s.rival ? (s.dist > s.rival ? "You beat the challenge by " + fmt(s.dist - s.rival) + "." : s.dist === s.rival ? "You matched the challenge exactly." : "The challenge stands: " + fmt(s.rival) + ".") : "";
    el.innerHTML = '<div class="head"><b>' + fmt(s.dist) + "</b><p>" + esc(head) + "</p></div>" + '<div class="paper"><canvas id="map" width="1200" height="500" role="img" aria-label="Map of the way out of the cave, with a lamp for each right answer"></canvas>' +
      '<p class="place">' + esc(P.text) + (P.ref ? " <cite>" + esc(P.ref) + "</cite>" : "") + "</p>" + '<div class="sum"><span><b>' + num(s.score) + "</b> points" + (record ? ", your best yet" : "") + "</span><span><b>" + right + "</b> of 7 right</span>" + (s.freed ? "<span><b>" + s.freed + "</b> freed</span>" : "") + (out ? "" : "<span><b>" + num(MOUTH - s.dist) + "</b> m short of daylight</span>") + "</div>" + (beat ? '<p class="place">' + esc(beat) + "</p>" : "") +
      '<div class="row"><button type="button" class="btn" id="share">' + (s.mode === "daily" || !linkFor(s) || s.weak ? "Share result" : "Challenge a friend") + '</button><button type="button" class="btn dark" id="pic"' + (IN_ARTIFACT && !SAVER ? " hidden" : "") + '>Save picture</button></div>' +
      '<div class="row"><button type="button" class="btn dark" id="again">' + (s.mode === "daily" ? "Practise" : "Practise again") + '</button><button type="button" class="btn dark" id="home">Home</button></div>' +
      '<h2>Your seven answers</h2><ol class="answers">' + s.res.map(row).join("") + "</ol>" + '<p class="place dimmed" id="until"></p></div>';
    show("#results", true); el.scrollTop = 0; until();
    var draw = function () { var c = $("#map"); if (c) MAP.draw(c.getContext("2d"), 0, 0, 1200, 500, s); }; draw();
    $("#share").onclick = function (e) { AU.click(); share(s, e.currentTarget); };
    $("#pic").onclick = function (e) { AU.click(); picture(s, e.currentTarget); };
    $("#again").onclick = function () { AU.click(); openPractise(); };
    $("#home").onclick = function () { AU.click(); home(); };
  }
  function row(r) {
    var why = function (a, known) { return known === false ? "Not on the game’s list. Claude checked it and accepted it." : noteOf(r.q, a); };
    var one = function (t, a, n, lost, known) { return '<div class="mine' + (lost ? " lost" : "") + '" style="--c:' + TIERS[t].c + '"><span>' + esc(a) + (n ? '<i class="new">new</i>' : "") + "</span><span>" + (lost ? "0" : "+" + TIERS[t].p) + '</span></div><p class="why">' + esc(why(a, known)) + "</p>"; };
    var h = r.t < 0 ? '<div class="mine" style="--c:#a08a90"><span>' + (r.kind === "timeout" ? "Out of time" : r.kind === "struck" ? "Out of tries" : "Missed") + "</span><span>0</span></div>" : one(r.t, r.a, r.n, r.leap && !r.leap.ok, r.known);
    if (r.leap) h += r.leap.ok ? one(r.leap.t, r.leap.a, r.leap.n, false, r.leap.known) : '<p class="why dimmed">Lost on a leap of faith.</p>';
    return '<li><div class="ques">' + esc(r.q) + "</div>" + h + bankFor(r.q, [r.a, r.leap && r.leap.a], true) + "</li>";
  }
  /** Every answer to a question, by tier, with why each is right. `all` false hides the ones not found yet. */
  function bankFor(q, mine, all) {
    var p = bankOf(q); if (!p) return "";
    var keys = mine.filter(Boolean).map(function (a) { return T.key(a)[0]; }), has = function (e) { return e.k.some(function (k) { return keys.indexOf(k[0]) >= 0; }); };
    var body = TIERS.map(function (ti, t) {
      var es = p.E.filter(function (e) { return !e.bad && e.t === t; }), vis = all ? es : es.filter(has), rest = es.length - vis.length;
      return !es.length ? "" : '<div style="--c:' + ti.c + '"><h4>' + esc(ti.n) + "</h4>" + vis.map(function (e) { return "<p" + (all && has(e) ? ' class="got"' : "") + "><b>" + esc(e.name) + "</b> " + esc(e.note || "") + "</p>"; }).join("") + (rest ? '<p class="left">' + rest + " to find</p>" : "") + "</div>";
    }).join("");
    return all ? '<details><summary>All the answers</summary><div class="bank">' + body + "</div></details>" : '<div class="bank">' + body + "</div>";
  }
  function until() { var n = $("#until"); if (!n) return; var now = new Date(), m = Math.max(1, Math.ceil((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 60000)), h = Math.floor(m / 60); n.textContent = "The next daily run opens in " + (h ? h + " h " : "") + m % 60 + " min."; }
  setInterval(until, 20000);

  function flashText(b, t) { var was = b.dataset.was || b.textContent; b.dataset.was = was; b.textContent = t; setTimeout(function () { b.textContent = was; }, 1700); }
  function share(s, b) {
    var text = T.shareText(s, linkFor(s));
    if (TOUCH && navigator.share && !IN_ARTIFACT) { navigator.share({ text: text }).catch(function (e) { if (e && e.name !== "AbortError") copy(text, b); }); return; }
    copy(text, b);
  }
  function copy(text, b) {
    var old = function () { var a = document.createElement("textarea"), ok = false; a.value = text; a.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(a); a.select(); try { ok = document.execCommand("copy"); } catch (e) { /* no clipboard */ } a.remove(); flashText(b, ok ? "Copied" : "Couldn’t copy"); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { flashText(b, "Copied"); }, old); else old();
  }
  function picture(s, b) {
    var ready = document.fonts && document.fonts.load ? Promise.all([document.fonts.load("700 40px Laila"), document.fonts.load("500 30px 'Alegreya Sans'")]) : Promise.resolve();
    ready.catch(function () { /* the fallback fonts will do */ }).then(function () {
      MAP.picture(s, siteUrl().replace(/^https?:\/\//, "").replace(/\/$/, "")).toBlob(function (blob) {
        if (!blob) { flashText(b, "Couldn’t save"); return; }
        var name = "thrillion-" + (s.mode === "daily" ? "day-" + s.no : "practice") + ".png", file = window.File ? new File([blob], name, { type: "image/png" }) : null;
        if (IN_ARTIFACT) { if (SAVER) SAVER.save({ filename: name, data: blob }).then(function () { flashText(b, "Saved"); }, function (e) { if (!e || e.code !== "declined") flashText(b, "Couldn’t save"); }); return; }
        if (TOUCH && file && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(function () { /* closed the share sheet */ }); return; }
        var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); flashText(b, "Saved");
      }, "image/png");
    });
  }

  /* ---------------------------------------------------------------- sheets */
  var okDo = null, from = null;
  function sheet(title, html, ok, done) { if ($("#sheet").hidden) from = document.activeElement; $("#sheetTitle").textContent = title; $("#sheetBody").innerHTML = html; $("#sheetOk").textContent = ok || ""; $("#sheetOk").parentNode.hidden = !ok; okDo = done || null; show("#sheet", true); $("#sheet").scrollTop = 0; $(ok ? "#sheetOk" : "#sheetX").focus({ preventScroll: true }); }
  function drop() { okDo = null; show("#sheet", false); if (from && from.isConnected && !from.closest("[hidden]")) from.focus({ preventScroll: true }); }
  $("#sheetOk").addEventListener("click", function () { AU.click(); var d = okDo; drop(); if (d) d(); });
  $("#sheetX").addEventListener("click", function () { drop(); });
  $("#sheet").addEventListener("click", function (e) { if (e.target === e.currentTarget) drop(); });
  document.addEventListener("keydown", function (e) {
    var s = $("#sheet"); if (s.hidden) return;
    if (e.key === "Escape") { drop(); return; }
    if (e.key !== "Tab") return;
    var f = Array.prototype.filter.call(s.querySelectorAll("button, summary"), function (b) { return b.offsetParent; }), a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });

  var GLOSS = ["what most people say", "the clever pick plenty of people make", "a good answer, given less often", "few people think of it", "very few people think of it", "almost nobody thinks of it"];
  function openHow(go) {
    sheet("How to play", "<p>You get seven questions that start “Name a…”, with 25 seconds and three tries for each. The clock keeps running if you leave the page.</p><p>A right answer carries you towards daylight. The fewer people who would think of it, the further you go. You’re out of the cave at 3,000&nbsp;m.</p>" +
      '<ol class="ladder">' + TIERS.map(function (t, i) { return '<li style="--c:' + t.c + '"><b>' + esc(t.n) + "</b><span>" + GLOSS[i] + "</span><em>" + num(t.p * 10) + " m</em></li>"; }).join("") + "</ol>" +
      "<p>Once a run, after a right answer, you can take a <b>leap of faith</b>. Name a second answer and both count. Miss, and you lose the first.</p>" + (AIOFF ? "" : '<p class="dimmed">If a right answer isn’t on the game’s list, Claude checks it.</p>'), go ? "Start" : "Got it", function () { ls.set("thrillion:seen-how3", 1); if (go) go(); });
  }
  function openPractise() {
    var weak = weakest(), b = function (a, n, s) { return '<button type="button" class="btn dark" data-a="' + a + '">' + n + (s ? "<small>" + s + "</small>" : "") + "</button>"; };
    sheet("Practise", '<div class="choose">' + b("", "All three papers") + b("P", "Philosophy of religion") + b("E", "Religion and ethics") + b("D", "Christian thought") + (weak.length ? b("weak", "Your weak spots", weak.length === 1 ? "One question you scored low on, and six new ones" : "The questions you’ve scored lowest on") : "") + "</div>");
    Array.prototype.forEach.call(document.querySelectorAll("#sheet [data-a]"), function (x) { x.onclick = function () { AU.click(); var a = x.getAttribute("data-a"); drop(); first(function () { start("unlimited", a); }); }; });
  }
  function weakest() { var s = ls.get("thrillion:seen") || {}; return Object.keys(s).filter(function (q) { return s[q].s < 45 && bankOf(q); }).sort(function (a, b) { return s[a].s - s[b].s; }); }

  function noteFound(p, name) {
    var e = T.byName(p, name), all = ls.get("thrillion:found") || {}, l = all[p.q] || []; if (!e || l.indexOf(e.name) >= 0) return false;
    l.push(e.name); all[p.q] = l; ls.set("thrillion:found", all); return true;
  }
  function openLibrary() {
    var all = ls.get("thrillion:found") || {}, total = 0, got = 0, html = "";
    ["P", "E", "D"].forEach(function (area) {
      html += "<h3>" + esc(T.AREAS[area]) + '</h3><div class="lib">' + T.BANK.filter(function (p) { return p.area === area; }).map(function (p) {
        var right = p.E.filter(function (e) { return !e.bad; }), mine = all[p.q] || [], have = right.filter(function (e) { return mine.indexOf(e.name) >= 0; }).length; total += right.length; got += have;
        return '<details data-q="' + p.id + '"><summary><span>' + esc(p.q) + "</span><span>" + have + "/" + right.length + "</span></summary></details>";
      }).join("") + "</div>";
    });
    sheet("Library", "<p>You’ve found " + num(got) + " of " + num(total) + " answers. Each one you find is kept here with a note on why it’s right.</p>" + html, "Close");
    Array.prototype.forEach.call(document.querySelectorAll("#sheet details[data-q]"), function (d) { d.addEventListener("toggle", function () { if (d.open && d.children.length === 1) { var p = T.BANK[+d.getAttribute("data-q")]; d.insertAdjacentHTML("beforeend", bankFor(p.q, all[p.q] || [], false)); } }); });
  }
  function openStats() {
    var all = ls.get("thrillion:daily") || {}, rs = Object.keys(all).map(function (k) { return all[k]; }).filter(function (r) { return r && typeof r.no === "number" && typeof r.dist === "number"; }).sort(function (a, b) { return a.no - b.no; }), best = ls.get("thrillion:best"), weak = weakest();
    var weakHtml = weak.length ? "<h3>Weakest questions</h3><ul class=\"weak\">" + weak.slice(0, 5).map(function (q) { return "<li>" + esc(q) + "</li>"; }).join("") + "</ul>" : "", go = weak.length ? function () { first(function () { start("unlimited", "weak"); }); } : null;
    if (!rs.length) { sheet("Stats", "<p>Play a daily run and your record will build up here.</p>" + (best ? "<p>Best score so far: " + num(best) + " points.</p>" : "") + weakHtml, go ? "Practise your weak spots" : "Close", go); return; }
    var run = 0, longest = 0, prev = -9, out = 0, sum = 0, far = 0, pc = T.PLACES.map(function () { return 0; }), tc = [0, 0, 0, 0, 0, 0], miss = 0;
    rs.forEach(function (r) {
      run = r.no === prev + 1 ? run + 1 : 1; longest = Math.max(longest, run); prev = r.no; if (r.dist >= MOUTH) out++; sum += r.dist; far = Math.max(far, r.dist); pc[T.PLACES.indexOf(T.place(r.dist))]++;
      (r.res || []).forEach(function (x) { if (T.points(x)) { tc[x.t]++; if (x.leap) tc[x.leap.t]++; } else miss++; });
    });
    var cur = prev >= day.no - 1 ? run : 0, today = all[day.key], here = today ? T.PLACES.indexOf(T.place(today.dist)) : -1, n = function (v, l) { return "<div><b>" + v + "</b><span>" + l + "</span></div>"; };
    var bars = function (rows) { var m = Math.max.apply(null, rows.map(function (r) { return r[1]; })) || 1; return '<ul class="bars">' + rows.map(function (r) { return "<li" + (r[3] ? ' class="now"' : "") + (r[2] ? ' style="--c:' + r[2] + '"' : "") + "><span>" + esc(r[0]) + '</span><b style="width:' + Math.max(10, r[1] / m * 100).toFixed(1) + '%">' + r[1] + "</b></li>"; }).join("") + "</ul>"; };
    sheet("Stats", '<div class="nums">' + n(rs.length, "days played") + n(out, "times out of the cave") + n(cur, "day streak") + n(longest, "longest streak") + "</div><p>Your average day is " + fmt(sum / rs.length) + ", and your furthest is " + fmt(far) + "." + (best ? " Best score: " + num(best) + " points." : "") + "</p><h3>Where your days ended</h3>" +
      bars(T.PLACES.map(function (p, i) { return [p.name, pc[i], ["#e8702a", "#9a5a86", "#4f7fc0", "#9fc4b0", "#7fb860", "#6fb4dc", "#e0b54a", "#8a86d8", "#ffd76e"][i], i === here]; })) + "<h3>Your answers</h3>" + bars(TIERS.map(function (t, i) { return [t.n, tc[i], t.c]; }).concat([["Missed", miss, "#8a7580"]])) + weakHtml, go ? "Practise your weak spots" : "Close", go);
  }

  /* ---------------------------------------------------------------- the clock */
  var TEST = /[?&]test=1/.test(location.search), last = 0, slow = 0, frames = 0, tried = 0, settled = false, isDay = null;
  ST.onMouth = function () { AU.mouth(); };
  /** `real` is wall-clock time, so the question clock keeps running in a hidden tab; `dt` moves the scene. */
  function tick(real, dt) {
    if (g.phase === "ask") {
      g.left -= real; var s = Math.max(0, Math.ceil(g.left)), k = Math.max(0, g.left / g.span);
      $("#burn").style.transform = "scaleX(" + k.toFixed(3) + ")"; ST.burn(0.06 + 0.94 * k);
      if (s !== lastSec) { lastSec = s; $("#timer").textContent = s; $("#bar").classList.toggle("low", s <= 5); if (s <= 5 && s > 0) AU.tick(s <= 3); }
      if (g.left <= 0) lose("", "timeout");
    }
    ST.step(dt);
    if (g.phase !== "title" && g.phase !== "results") { shown += (g.dist - shown) * (1 - Math.exp(-dt * 4.5)); if (Math.abs(g.dist - shown) < 1) shown = g.dist; var t = fmt(shown), d = $("#dist"); if (d.textContent !== t) d.textContent = t; }
    var v = Math.abs(ST.hero.v); if (v > 12 && !ST.state.fly && ST.hero.ph - stepAt > 0.5) { stepAt = ST.hero.ph; AU.step(Math.min(1, v / 200)); }
    var x = ST.cam.x, R = WORLD.ramp, hx = ST.hero.x, day2 = hx > (window.innerWidth > 800 && g.phase !== "results" ? 2860 : 2985) && hx < 5480 || hx > 6610; // dark text only where the sky behind it is pale
    if (day2 !== isDay) { isDay = day2; document.body.classList.toggle("day", day2); }
    AU.setScene({ fire: 1 - R(x, 60, 520), warm: 1 - R(x, 600, 1200), cave: 1 - R(x, 2850, 3150), water: R(x, 3600, 3900) * (1 - R(x, 4600, 4800)), day: R(x, 3000, 3300) * (1 - R(x, 5400, 5800)), night: R(x, 5650, 6000) * (1 - R(x, 6500, 6800)), sun: R(x, 6500, 6900), tense: g.phase === "ask" ? 1 - Math.max(0, g.left / g.span) : 0 });
  }
  /** If frames keep coming late, draws fewer pixels. If that made no difference (a phone saving power
      caps every page at 30 a second), puts the sharpness back and leaves it alone. */
  function adapt(mean) {
    if (settled) return;
    if (tried && mean > tried * 0.88) { ST.quality = Math.min(1, ST.quality / 0.75); settled = true; return; }
    if (mean > 0.024 && ST.quality > 0.45) { tried = mean; ST.quality = ST.quality * 0.75; } else if (tried) settled = true;
  }
  function loop(ts) {
    var real = last ? (ts - last) / 1000 : 0.016; last = ts;
    if (!manual && real < 0.3) { slow += real; if (++frames === 80) { adapt(slow / frames); slow = 0; frames = 0; } }
    if (!manual) { tick(real, Math.min(0.05, real)); ST.render(); }
    requestAnimationFrame(loop);
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) AU.resume(); });
  window.addEventListener("hashchange", function () { var d = T.readChallenge(location.hash.slice(1)); if (d) { dare = d; if (g.phase === "title" || g.phase === "results") home(); } });

  var manual = false;
  home(); requestAnimationFrame(loop);
  /* For tests and screenshots: play without waiting for the wall clock. */
  window.THRILLION = { g: g, start: start, home: home, restore: restore, submit: function (v) { $("#ans").value = v; submit(); }, hold: function (on) { manual = on; },
    advance: function (sec) { for (var i = 0, n = Math.round(sec * 60); i < n; i++) tick(1 / 60, 1 / 60); ST.render(); return g.phase; } };
})();
