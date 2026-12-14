/* Thrillion sound: everything is synthesised live with WebAudio, so there are no audio files.
   Effects, a cave echo, ambience that follows where you are (fire, drips, wind, birds) and a
   quiet generative tune that brightens as you near the light. */
var AU = (function () {
  "use strict";
  var ctx = null, master, sfx, music, echoIn, noiseBuf, on = true;
  var scene = { fire: 1, cave: 1, day: 0, out: 0 };
  var timers = [];
  var nextBeat = 0, beat = 0, droneGain = null;

  try { on = localStorage.getItem("thrillion:mute") !== "1"; } catch (e) { /* storage blocked */ }

  function init() {
    if (ctx) { resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch (e) { ctx = null; return; }
    master = ctx.createGain();
    master.gain.value = on ? 0.9 : 0;
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp);
    comp.connect(ctx.destination);
    sfx = ctx.createGain(); sfx.gain.value = 0.8; sfx.connect(master);
    music = ctx.createGain(); music.gain.value = 0.32; music.connect(master);
    // the cave echo
    echoIn = ctx.createGain(); echoIn.gain.value = 1;
    var d = ctx.createDelay(1.2), fb = ctx.createGain(), wet = ctx.createGain(), lp = ctx.createBiquadFilter();
    d.delayTime.value = 0.34; fb.gain.value = 0.34; wet.gain.value = 0.28;
    lp.type = "lowpass"; lp.frequency.value = 2600;
    echoIn.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet); wet.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    var ch = noiseBuf.getChannelData(0);
    for (var i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    startAmbience();
    resume();
  }

  function resume() { if (ctx && ctx.state !== "running") ctx.resume(); }

  function setOn(v) {
    on = v;
    try { localStorage.setItem("thrillion:mute", v ? "0" : "1"); } catch (e) { /* ignore */ }
    if (master) master.gain.setTargetAtTime(v ? 0.9 : 0, ctx.currentTime, 0.05);
  }

  function now() { return ctx ? ctx.currentTime : 0; }

  /* ---------------------------------------------------------------- voices */
  function tone(f, t0, dur, type, vol, o) {
    if (!ctx) return;
    o = o || {};
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(f, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + (o.glide || dur));
    var a = o.attack || 0.005;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(o.bus || sfx);
    if (o.echo) {
      var e = ctx.createGain(); e.gain.value = o.echo;
      g.connect(e); e.connect(echoIn);
    }
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(t0, dur, vol, type, freq, q, o) {
    if (!ctx) return;
    o = o || {};
    var src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf;
    src.loop = true;
    f.type = type || "bandpass";
    f.frequency.setValueAtTime(freq || 1000, t0);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    f.Q.value = q || 1;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + (o.attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(o.bus || sfx);
    if (o.echo) { var e = ctx.createGain(); e.gain.value = o.echo; g.connect(e); e.connect(echoIn); }
    src.start(t0, Math.random() * 1.5);
    src.stop(t0 + dur + 0.05);
  }

  var NOTE = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };

  /* ---------------------------------------------------------------- effects */
  function key() { if (!ctx) return; tone(1500 + Math.random() * 400, now(), 0.035, "square", 0.025); }
  function click() { if (!ctx) return; tone(900, now(), 0.05, "square", 0.05); tone(1350, now() + 0.04, 0.06, "square", 0.04); }
  function submit() { if (!ctx) return; noise(now(), 0.28, 0.18, "bandpass", 500, 1.4, { to: 2600 }); }
  function fly(d) {
    if (!ctx) return;
    var t = now();
    tone(320, t, d + 0.1, "triangle", 0.09, { to: 980, glide: d, echo: 0.3 });
    noise(t, d, 0.05, "bandpass", 1200, 3, { to: 3200 });
  }
  var CHORDS = [[74], [74, 78], [74, 78, 81], [74, 78, 81, 86], [74, 78, 81, 86, 90], [74, 78, 81, 86, 90, 93, 98]];
  function land(t) {
    if (!ctx) return;
    var t0 = now();
    tone(150, t0, 0.32, "sine", 0.35, { to: 55 });
    noise(t0, 0.18, 0.12, "lowpass", 900, 0.7);
    CHORDS[t].forEach(function (m, i) {
      tone(NOTE(m), t0 + 0.05 + i * (t >= 4 ? 0.07 : 0.05), 0.9 + t * 0.15, t >= 3 ? "triangle" : "sine", 0.09 - i * 0.006, { echo: 0.5 });
    });
    if (t === 5) for (var k = 0; k < 8; k++) tone(NOTE(98 + (k % 3) * 5), t0 + 0.5 + k * 0.06, 0.4, "sine", 0.03, { echo: 0.6 });
  }
  function wrong() { if (!ctx) return; tone(220, now(), 0.2, "square", 0.08, { to: 140 }); }
  function amb() { if (!ctx) return; tone(520, now(), 0.12, "triangle", 0.06); tone(520, now() + 0.12, 0.12, "triangle", 0.05); }
  function strike() {
    if (!ctx) return;
    var t = now();
    [64, 61, 57].forEach(function (m, i) { tone(NOTE(m), t + i * 0.13, 0.3, "square", 0.06); });
  }
  function tick(hard) { if (!ctx) return; tone(hard ? 1250 : 980, now(), 0.04, "square", hard ? 0.05 : 0.03); }
  function timeout() {
    if (!ctx) return;
    var t = now();
    tone(NOTE(43), t, 2.2, "sine", 0.3, { echo: 0.5 });
    tone(NOTE(50), t, 1.6, "triangle", 0.08, { echo: 0.5 });
  }
  function start() {
    if (!ctx) return;
    var t = now();
    tone(NOTE(69), t, 0.5, "triangle", 0.08, { echo: 0.5 });
    tone(NOTE(74), t + 0.12, 0.7, "triangle", 0.08, { echo: 0.5 });
  }
  function results(k) {
    if (!ctx) return;
    var t = now(), seq = [62, 66, 69, 74, 78, 81, 86];
    seq.slice(0, 3 + Math.round(k * 4)).forEach(function (m, i) { tone(NOTE(m), t + i * 0.11, 0.9, "triangle", 0.08, { echo: 0.5 }); });
  }
  function chain() {
    if (!ctx) return;
    var t = now();
    for (var k = 0; k < 4; k++) tone(2200 + Math.random() * 900, t + k * 0.05, 0.12, "square", 0.025);
    noise(t, 0.2, 0.06, "highpass", 3000, 0.7);
  }

  /* ---------------------------------------------------------------- ambience and music */
  function setScene(s) { scene = s; }

  function startAmbience() {
    // a low drone that thins out as daylight grows
    var o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    o1.type = "triangle"; o2.type = "triangle";
    o1.frequency.value = NOTE(38); o2.frequency.value = NOTE(45) * 1.003;
    lp.type = "lowpass"; lp.frequency.value = 420;
    g.gain.value = 0.0001;
    o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(music);
    o1.start(); o2.start();
    droneGain = g;
    nextBeat = ctx.currentTime + 0.3;
    timers.push(setInterval(schedule, 90));
  }

  var DORIAN = [62, 64, 65, 69, 72, 74, 76, 77, 81];
  var BRIGHT = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83];
  var PHRASE = [0, 2, 4, 3, 5, 4, 2, 1, 0, 3, 5, 7, 6, 4, 3, 2];

  function schedule() {
    if (!ctx || ctx.state !== "running") return;
    var t = ctx.currentTime, s = scene;
    if (droneGain) droneGain.gain.setTargetAtTime(0.11 * (1 - s.out * 0.8), t, 0.6);
    // fire crackle
    if (s.fire > 0.02 && Math.random() < 0.45 * s.fire) noise(t + Math.random() * 0.09, 0.02 + Math.random() * 0.04, 0.05 * s.fire, "highpass", 2200 + Math.random() * 2500, 0.8);
    if (s.fire > 0.02 && Math.random() < 0.08) noise(t, 0.5, 0.04 * s.fire, "lowpass", 300, 0.7, { attack: 0.1 });
    // drips in the dark
    if (s.cave > 0.2 && Math.random() < 0.025 * s.cave) tone(1400 + Math.random() * 900, t, 0.15, "sine", 0.05, { to: 2400, glide: 0.05, echo: 0.9 });
    // wind and birds near the mouth
    if (s.day > 0.05 && Math.random() < 0.12) noise(t, 1.6, 0.03 * s.day, "bandpass", 380 + Math.random() * 200, 0.9, { attack: 0.6 });
    if (s.out > 0.4 && Math.random() < 0.04) {
      var f = 2400 + Math.random() * 1600;
      for (var k = 0; k < 3; k++) tone(f, t + k * 0.09, 0.07, "sine", 0.035, { to: f * 1.4, glide: 0.06 });
    }
    // the tune: one gentle note per beat, sometimes resting
    while (nextBeat < t + 0.25) {
      var scale = s.day > 0.5 ? BRIGHT : DORIAN;
      var step = PHRASE[beat % PHRASE.length] + (Math.floor(beat / PHRASE.length) % 2) * 2;
      if (beat % 8 !== 7 && Math.random() < 0.8) {
        var m = scale[Math.min(scale.length - 1, step)] + (s.day > 0.8 ? 12 : 0);
        tone(NOTE(m), nextBeat, 1.4, "triangle", 0.05, { bus: music, echo: 0.6, attack: 0.02 });
        if (beat % 4 === 0) tone(NOTE(m - 12), nextBeat, 2.4, "sine", 0.05, { bus: music, attack: 0.05 });
      }
      nextBeat += 60 / 66;
      beat++;
    }
  }

  return {
    init: init, resume: resume, setOn: setOn, isOn: function () { return on; },
    key: key, click: click, submit: submit, fly: fly, land: land, wrong: wrong, amb: amb, strike: strike,
    tick: tick, timeout: timeout, start: start, results: results, chain: chain, setScene: setScene
  };
})();
