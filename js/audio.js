/* Thrillion sound, all synthesised live: a plucked lyre modelled as a vibrating string, a frame drum,
   and the air of each place. The echo is a stone cave's until he is out, then open country's. */
var AU = (function () {
  "use strict";
  var ctx = null, master, dry, wetCave, wetOpen, music, noiseBuf, on = true, strings = {}, drone = null;
  var scene = { fire: 1, cave: 1, water: 0, day: 0, night: 0, sun: 0, tense: 0 }, beat = 0, nextBeat = 0;
  try { on = localStorage.getItem("thrillion:mute") !== "1"; } catch (e) { /* storage blocked */ }

  function impulse(sec, tone) {
    var n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (var c = 0; c < 2; c++) { var d = b.getChannelData(c), lp = 0; for (var i = 0; i < n; i++) { var t = i / n, k = tone * (1 - t * 0.7); lp += ((Math.random() * 2 - 1) - lp) * k; d[i] = lp * Math.pow(1 - t, 2.6); } }
    return b;
  }
  function init() {
    if (ctx) { resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch (e) { ctx = null; return; }
    setup(ctx.destination);
    nextBeat = ctx.currentTime + 0.4; setInterval(schedule, 90); resume();
  }
  function setup(out) {
    master = ctx.createGain(); master.gain.value = on ? 0.85 : 0;
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.004; master.connect(comp); comp.connect(out);
    dry = ctx.createGain(); dry.connect(master); music = ctx.createGain(); music.gain.value = 0.55; music.connect(dry);
    var a = ctx.createConvolver(), b = ctx.createConvolver(); a.buffer = impulse(3.1, 0.34); b.buffer = impulse(1.1, 0.6);
    wetCave = ctx.createGain(); wetOpen = ctx.createGain(); wetCave.gain.value = 0.5; wetOpen.gain.value = 0;
    dry.connect(a); a.connect(wetCave); wetCave.connect(master); dry.connect(b); b.connect(wetOpen); wetOpen.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); var ch = noiseBuf.getChannelData(0); for (var i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    var o = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(); drone = ctx.createGain(); drone.gain.value = 0;
    o.type = o2.type = "sawtooth"; o.frequency.value = hz(38); o2.frequency.value = hz(45) * 1.002; lp.type = "lowpass"; lp.frequency.value = 210; o.connect(lp); o2.connect(lp); lp.connect(drone); drone.connect(dry); o.start(); o2.start();
  }
  function resume() { if (ctx && ctx.state !== "running" && ctx.resume) ctx.resume(); }
  function setOn(v) { on = v; try { localStorage.setItem("thrillion:mute", v ? "0" : "1"); } catch (e) { /* ignore */ } if (master) master.gain.setTargetAtTime(v ? 0.85 : 0, ctx.currentTime, 0.05); }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function now() { return ctx.currentTime; }

  /* ---------------------------------------------------------------- voices */
  /** One string, plucked: a burst of noise circulating in a loop that loses its brightness. */
  function string(m) {
    if (strings[m]) return strings[m];
    var sr = ctx.sampleRate, f = hz(m), P = sr / f - 0.5, N = Math.floor(P), fr = P - N, n = Math.floor(sr * (m > 74 ? 1.7 : 2.6)), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), L = new Float32Array(N + 1), i, lp = 0, pk = 0.0001;
    for (i = 0; i <= N; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.52; L[i] = lp; }
    // plucking a fifth of the way along takes out every fifth overtone
    var comb = Math.max(1, Math.round(N / 5)), E = L.slice(); for (i = 0; i <= N; i++) L[i] = E[i] - E[(i + comb) % (N + 1)] * 0.8;
    var loss = Math.pow(0.001, 1 / (f * (m > 74 ? 1.5 : 2.8))), p = 0, last = 0, ap = 0, C = (1 - fr) / (1 + fr), px = 0;
    for (i = 0; i < n; i++) { var x = L[p], y = (x * 0.62 + last * 0.38) * loss; last = x; var q = C * y + px - C * ap; px = y; ap = q; L[p] = q; p = (p + 1) % (N + 1); d[i] = x; if (Math.abs(x) > pk) pk = Math.abs(x); }
    for (i = 0; i < n; i++) d[i] = d[i] / pk * Math.min(1, (n - i) / 2000);
    return (strings[m] = b);
  }
  function pluck(m, t, v, bus) { if (!ctx) return; var s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = string(m); g.gain.value = v; s.connect(g); g.connect(bus || dry); s.start(t); }
  function tone(f, t, d, type, v, o) { if (!ctx) return; o = o || {}; var s = ctx.createOscillator(), g = ctx.createGain(); s.type = type; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || d)); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.attack || 0.006)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(g); g.connect(o.bus || dry); s.start(t); s.stop(t + d + 0.05); }
  function noise(t, d, v, type, f, q, o) { if (!ctx) return; o = o || {}; var s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + d); b.Q.value = q || 0.8; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.attack || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(o.bus || dry); s.start(t, Math.random() * 1.6); s.stop(t + d + 0.05); }
  function drum(t, v, f) { tone(f || 92, t, 0.34, "sine", v, { to: (f || 92) * 0.52, glide: 0.2 }); noise(t, 0.07, v * 0.3, "bandpass", 780, 0.8); }

  /* ---------------------------------------------------------------- effects */
  var fx = {
    key: function () { noise(now(), 0.03, 0.035, "bandpass", 2600 + Math.random() * 900, 2); },
    click: function () { var t = now(); pluck(74, t, 0.16); pluck(81, t + 0.05, 0.12); },
    start: function () { var t = now();[50, 57, 62, 65, 69].forEach(function (m, i) { pluck(m, t + i * 0.09, 0.3); }); drum(t, 0.3); },
    next: function () { var t = now(); pluck(62, t, 0.2); pluck(69, t + 0.08, 0.18); },
    fly: function (d) { var t = now(); noise(t, d + 0.2, 0.11, "bandpass", 420, 1.3, { to: 2600, attack: d * 0.6 }); tone(294, t, d, "triangle", 0.05, { to: 880, glide: d, attack: d * 0.5 }); },
    land: function (k) {
      var t = now(), run = [[62, 65], [62, 66, 69], [62, 66, 69, 74], [62, 66, 69, 74, 78], [62, 66, 69, 73, 78, 81], [50, 57, 62, 66, 69, 74, 78, 81, 86, 90]][k], gap = k > 3 ? 0.062 : 0.05;
      drum(t, 0.36 + k * 0.05, 82 - k * 3); noise(t, 0.35, 0.1, "lowpass", 900); run.forEach(function (m, i) { pluck(m, t + 0.03 + i * gap, 0.34 - i * 0.012); });
      if (k >= 3) [62, 69, 74].forEach(function (m) { tone(hz(m), t + 0.1, 1.6 + k * 0.3, "sine", 0.045, { attack: 0.25 }); });
      if (k === 5) for (var i = 0; i < 14; i++) pluck([86, 90, 93, 98][i % 4], t + 0.75 + i * 0.075, 0.12); },
    free: function () { var t = now() + 0.55; for (var i = 0; i < 5; i++) noise(t + i * 0.055, 0.09, 0.07, "bandpass", 2900 + Math.random() * 1700, 9); tone(hz(50), t, 0.3, "triangle", 0.1); },
    wrong: function () { var t = now(); pluck(53, t, 0.3); pluck(52, t + 0.015, 0.26); drum(t, 0.14, 70); },
    amb: function () { var t = now(); pluck(67, t, 0.2); pluck(67, t + 0.12, 0.16); },
    miss: function () { var t = now();[57, 53, 50, 45].forEach(function (m, i) { pluck(m, t + i * 0.13, 0.3); }); noise(t, 1.1, 0.07, "lowpass", 700, 0.7, { to: 160 }); },
    tick: function (hard) { drum(now(), hard ? 0.24 : 0.15, hard ? 104 : 88); },
    leap: function () { var t = now();[57, 62, 64, 69, 71].forEach(function (m, i) { pluck(m, t + i * 0.07, 0.26); }); noise(t, 0.8, 0.07, "bandpass", 500, 1, { to: 1900, attack: 0.5 }); },
    fall: function () { var t = now(); tone(520, t, 0.9, "triangle", 0.1, { to: 70, glide: 0.85 }); noise(t, 0.9, 0.1, "bandpass", 1600, 1, { to: 180 }); drum(t + 0.75, 0.5, 58); },
    mouth: function () { var t = now(); noise(t, 2.6, 0.12, "bandpass", 700, 0.5, { to: 5200, attack: 0.8 });[50, 57, 62, 66, 69, 74, 78, 81].forEach(function (m, i) { pluck(m, t + 0.25 + i * 0.055, 0.28); tone(hz(m), t + 0.2, 3, "sine", 0.022, { attack: 0.8 }); }); },
    results: function (out) { var t = now(), s = out ? [50, 57, 62, 66, 69, 74, 78, 86] : [50, 57, 60, 65, 69]; s.forEach(function (m, i) { pluck(m, t + i * 0.1, 0.3); }); },
    step: function (v) { noise(now(), 0.05, 0.02 + v * 0.02, "lowpass", 520, 0.8); }
  };

  /* ---------------------------------------------------------------- the air, and a tune */
  var MODES = { fire: [50, 57, 62, 64, 65, 69, 72, 74], dark: [45, 52, 57, 62, 64, 69, 71, 76], day: [50, 57, 62, 66, 69, 71, 74, 78], night: [47, 54, 62, 66, 69, 73, 74, 81], sun: [50, 57, 66, 69, 74, 76, 78, 81] };
  var TUNES = [[2, 4, 3, 5, 4, -1, 2, -1], [2, 3, 4, -1, 6, 5, 4, -1], [5, 4, 3, 2, 3, -1, 4, -1], [2, 5, 7, 6, 5, -1, 4, 3]];
  function schedule() {
    if (!ctx || ctx.state !== "running") return;
    var t = now(), s = scene; wetCave.gain.setTargetAtTime(0.5 * s.cave, t, 0.5); wetOpen.gain.setTargetAtTime(0.24 * (1 - s.cave), t, 0.5); drone.gain.setTargetAtTime(0.05 * s.cave + 0.05 * s.tense, t, 0.8);
    air(t, s);
    var mode = s.sun > 0.4 ? "sun" : s.night > 0.5 ? "night" : s.cave < 0.5 ? "day" : s.fire > 0.05 || s.warm > 0.4 ? "fire" : "dark", M = MODES[mode], spb = 60 / (mode === "sun" ? 92 : mode === "day" ? 84 : 70) / 2;
    while (nextBeat < t + 0.22) {
      if (nextBeat < t - 1) nextBeat = t;
      var i = beat % 8, bar = Math.floor(beat / 8), n = TUNES[(bar >> 1) % 4][i];
      if (i === 0) { pluck(M[bar % 4 === 3 ? 1 : 0], nextBeat, 0.3, music); if (mode === "sun" || mode === "day") pluck(M[2], nextBeat + 0.02, 0.16, music); }
      if (i === 4 && mode !== "dark") pluck(M[1], nextBeat, 0.17, music);
      if (n >= 0 && bar % 4 !== 3 && Math.random() < (mode === "dark" ? 0.55 : 0.86)) pluck(M[n], nextBeat + Math.random() * 0.012, 0.2 + Math.random() * 0.07, music);
      if (mode === "sun" && i % 2 === 0) pluck(M[5 + (beat % 3)] + 12, nextBeat, 0.05, music);
      nextBeat += spb; beat++;
    }
  }
  function air(t, s) {
    if (s.fire > 0.02) { if (Math.random() < 0.55 * s.fire) noise(t + Math.random() * 0.09, 0.015 + Math.random() * 0.035, 0.07 * s.fire, "highpass", 1700 + Math.random() * 3000, 0.8); if (Math.random() < 0.1) noise(t, 0.7, 0.05 * s.fire, "lowpass", 260, 0.7, { attack: 0.2 }); }
    if (s.cave > 0.3 && s.fire < 0.2 && Math.random() < 0.03) tone(900 + Math.random() * 1000, t, 0.12, "sine", 0.05, { to: 2100, glide: 0.05 });
    if (s.water > 0.1 && Math.random() < 0.13) noise(t, 1.1, 0.045 * s.water, "bandpass", 420 + Math.random() * 420, 0.8, { attack: 0.45 });
    if (s.cave < 0.5 && Math.random() < 0.06) noise(t, 2.2, 0.028, "bandpass", 330 + Math.random() * 240, 0.7, { attack: 0.9 });
    if (s.day > 0.4 && Math.random() < 0.04) { var f = 2300 + Math.random() * 1500; for (var k = 0; k < 2 + Math.random() * 3; k++) tone(f * (1 + k * 0.04), t + k * 0.1, 0.07, "sine", 0.022, { to: f * 1.35, glide: 0.06 }); }
    if (s.night > 0.3 && Math.random() < 0.16) for (k = 0; k < 3; k++) tone(4300, t + k * 0.045, 0.03, "sine", 0.011 * s.night);
  }

  var api = { init: init, resume: resume, setOn: setOn, isOn: function () { return on; }, setScene: function (s) { scene = s; },
    /** For tests: renders one effect into a buffer, to check that it sounds and does not clip. */
    probe: function (name, arg) { var C = window.OfflineAudioContext, keep = [ctx, master, dry, wetCave, wetOpen, music, noiseBuf, drone, strings]; ctx = new C(1, 44100 * 3, 44100); strings = {}; setup(ctx.destination); fx[name](arg); var p = ctx.startRendering(); ctx = keep[0]; master = keep[1]; dry = keep[2]; wetCave = keep[3]; wetOpen = keep[4]; music = keep[5]; noiseBuf = keep[6]; drone = keep[7]; strings = keep[8]; return p; }, names: Object.keys(fx) };
  Object.keys(fx).forEach(function (k) { api[k] = function (a) { if (ctx) fx[k](a); }; });
  return api;
})();
