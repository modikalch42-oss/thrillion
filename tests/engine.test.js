// Checks the question bank and the answer engine. Run: node tests/engine.test.js
const T = require("../js/engine.js");

let fails = 0;
const fail = (m) => { fails++; console.log("FAIL  " + m); };

// ---- every alias of every answer finds that answer
let answers = 0;
const areas = { P: 0, E: 0, D: 0 };
for (const p of T.BANK) {
  areas[p.area]++;
  if (!p.E.some((e) => !e.bad && e.t === 0)) fail(`${p.q}: no tier 0 answers`);
  for (const e of p.E) {
    for (const al of e.al) {
      const r = T.judge(p, al);
      if (e.bad) {
        if (r.ok) fail(`${p.q}: wrong answer "${al}" was accepted as ${r.shown}`);
        else if (r.why !== e.bad) fail(`${p.q}: wrong answer "${al}" gave "${r.why}"`);
      } else {
        answers++;
        if (!r.ok) fail(`${p.q}: "${al}" was rejected (${r.why})`);
        else if (r.shown !== e.name) fail(`${p.q}: "${al}" matched ${r.shown} instead of ${e.name}`);
      }
    }
  }
  if (!T.aiPrompt("word", p.q, "test")) fail(`${p.q}: no AI prompt`);
}

// ---- typos, surnames, filler words
const pick = (q) => T.BANK.find((p) => p.q.startsWith(q));
const expect = (q, input, name) => {
  const r = T.judge(pick(q), input);
  if (!r.ok || r.shown !== name) fail(`"${input}" for "${q}" gave ${r.ok ? r.shown : r.why}, expected ${name}`);
};
expect("Name a critic of the ontological", "kant", "Immanuel Kant");
expect("Name a critic of the ontological", "Guanilo", "Gaunilo");
expect("Name a thinker who argued for a design", "paly", "William Paley");
expect("Name a thinker who argued for a design", "St Thomas Aquinas", "Thomas Aquinas");
expect("Name a thinker who defended a cosmological", "leibnitz", "Gottfried Leibniz");
expect("Name one of Aquinas’ Five Ways", "the unmoved mover", "Unmoved mover");
expect("Name one of Aquinas’ Five Ways", "Argument from contingency", "Contingency");
expect("Name something in Plato’s allegory", "the shadows", "Shadows");
expect("Name a key term from Kant’s ethics", "categorical imperitive", "Categorical imperative");
expect("Name a utilitarian thinker", "JS Mill", "John Stuart Mill");
expect("Name a thinker on religious pluralism", "D'Costa", "Gavin D’Costa");
const wrong = T.judge(pick("Name a critic of the ontological"), "Anselm");
if (wrong.ok || !/put the argument forward/.test(wrong.why)) fail("Anselm should be a known wrong answer");
const amb = T.judge(pick("Name a key term or thinker from liberation"), "Boff");
if (amb.ok || amb.code !== "amb" || !amb.free) fail(`"Boff" should be ambiguous and free, got ${JSON.stringify(amb)}`);
const none = T.judge(pick("Name a critic of the ontological"), "Banana");
if (none.ok || none.code !== "nomatch") fail("an unknown answer should be 'nomatch'");

// ---- the daily schedule
const seen = new Map();
let repeatsWithinCycle = 0;
const cycleDays = Math.floor(Math.min(areas.P / 3, areas.E / 2, areas.D / 2));
for (let no = 1; no <= 120; no++) {
  const ids = T.pickDaily(no);
  if (ids.length !== 7) fail(`day ${no} has ${ids.length} prompts`);
  if (new Set(ids).size !== ids.length) fail(`day ${no} repeats a prompt`);
  const mix = { P: 0, E: 0, D: 0 };
  let closed = 0;
  for (const id of ids) { mix[T.BANK[id].area]++; if (T.BANK[id].closed) closed++; }
  if (mix.P !== 3 || mix.E !== 2 || mix.D !== 2) fail(`day ${no} mix ${JSON.stringify(mix)}`);
  if (closed > 1) fail(`day ${no} has ${closed} closed-list prompts`);
  for (const id of ids) {
    if (seen.has(id) && no - seen.get(id) < 3) repeatsWithinCycle++;
    seen.set(id, no);
  }
}
if (repeatsWithinCycle > 0) fail(`${repeatsWithinCycle} prompts came back within three days`);
const a = T.pickDaily(13).join(","), b = T.pickDaily(13).join(",");
if (a !== b) fail("the daily pick is not stable");
for (let s = 0; s < 200; s++) {
  const ids = T.pickRandom(s * 7919 + 1);
  if (ids.length !== 7 || new Set(ids).size !== 7) fail(`random seed ${s} gave a bad run`);
  for (const area of ["P", "E", "D"]) {
    const one = T.pickRandom(s * 7919 + 1, area);
    if (one.length !== 7 || new Set(one).size !== 7) fail(`paper ${area} seed ${s} gave a bad run`);
    if (one.some((id) => T.BANK[id].area !== area)) fail(`paper ${area} seed ${s} strayed into another paper`);
    if (one.filter((id) => T.BANK[id].closed).length > 1) fail(`paper ${area} seed ${s} has two short-list prompts`);
  }
}

// ---- days that have already been dealt must never change, however much the bank grows
const DEALT = [[29,33,23,0,68,50,63],[21,51,70,13,42,18,38],[22,44,25,12,49,72,73],[28,62,2,36,57,30,9],[43,24,69,55,46,17,14],[66,35,56,16,48,19,10],[67,20,37,3,41,58,4],[61,59,32,15,5,8,45],[47,11,6,40,1,52,60],[7,39,18,71,31,4,65],[28,13,64,46,42,12,74],[54,33,27,53,14,2,41],[76,19,5,35,75,40,8],[50,3,55,15,66,34,20],[58,61,22,37,6,25,48],[47,39,70,26,59,16,21],[29,43,11,68,63,30,1],[24,9,49,23,64,36,75],[31,5,71,45,0,17,54],[57,21,2,44,7,52,33],[4,41,13,53,42,56,25],[65,18,9,73,16,34,35]];
DEALT.forEach((ids, i) => { if (JSON.stringify(T.pickDaily(i + 1)) !== JSON.stringify(ids)) fail(`day ${i + 1} no longer deals the questions people played`); });

// ---- every answer says why it is right, and no note belongs to nothing
const notes = require("../js/notes.js");
let q = null, noted = 0;
for (const line of notes.split("\n")) {
  if (!line.trim()) continue;
  if (line.startsWith("# ")) { q = T.BANK.find((p) => p.q === line.slice(2).trim()); if (!q) fail(`notes for a question that doesn't exist: ${line}`); continue; }
  const name = line.slice(0, line.indexOf(" | "));
  if (q && !q.E.some((e) => !e.bad && e.name === name)) fail(`note for an answer that doesn't exist: ${q.q} / ${name}`);
}
for (const p of T.BANK) for (const e of p.E) {
  if (e.bad) continue;
  if (!e.note) fail(`no note: ${p.q} / ${e.name}`);
  else { noted++; if (e.note.length > 135) fail(`note too long for the card: ${p.q} / ${e.name}`); }
}

// ---- points, the leap of faith, and sharing
const hit = (t, leap) => ({ t, q: "q", a: "a", leap });
const lost = { t: -1, q: "q", a: "" };
const P = T.TIERS.map((t) => t.p);
if (T.points(hit(2)) !== P[2]) fail("a plain answer should score its tier");
if (T.points(hit(2, { ok: true, t: 4, a: "b" })) !== P[2] + P[4]) fail("a leap that pays off should score both answers");
if (T.points(hit(2, { ok: false })) !== 0) fail("a missed leap should lose the first answer");
if (T.points(lost) !== 0) fail("a miss should score nothing");
const run = [hit(0), lost, hit(3, { ok: true, t: 2, a: "b" }), hit(5), hit(1, { ok: false }), hit(2), hit(4)];
if (T.total(run) !== P[0] + P[3] + P[2] + P[5] + P[2] + P[4]) fail("the total is wrong");
const shared = T.shareText({ mode: "daily", no: 9, score: T.total(run), dist: T.total(run) * 10, res: run }, "https://example.test/");
if (/\bq\b|\ba\b answer/.test(shared) || !shared.includes("https://example.test/")) fail(`share text is wrong: ${shared}`);
for (const area of ["", "P", "E", "D"]) {
  const back = T.readChallenge(T.challenge({ seed: 3405691582, area, dist: 4150 }));
  if (!back || back.seed !== 3405691582 || back.dist !== 4150 || (back.area || "") !== area) fail(`challenge link lost something: ${JSON.stringify(back)}`);
}
for (const junk of ["", "c", "zz", "1.Q.5", "<script>", "zzzzzzzzzzzz.P.1", "1.P.-5"]) if (T.readChallenge(junk)) fail(`challenge link accepted junk: ${junk}`);

// ---- places along the way: in order, with the cave mouth as an edge
for (let m = 0; m <= 9000; m += 50) if (!T.place(m) || !T.place(m).text) fail(`no place at ${m} m`);
if (T.place(T.MOUTH - 10) === T.place(T.MOUTH)) fail("the cave mouth should start a new place");

// ---- practising weak spots brings back low scores first
const weakQs = T.BANK.slice(3, 6).map((p) => p.q);
const picked = T.pickWeak(7, Object.fromEntries(weakQs.map((w) => [w, { n: 1, s: 0 }])));
if (picked.length !== 7 || new Set(picked).size !== 7) fail("weak-spot practice should still be seven different questions");
if (!weakQs.every((w) => picked.some((id) => T.BANK[id].q === w))) fail("weak-spot practice left out a weak question");

console.log(`${T.BANK.length} prompts (P ${areas.P}, E ${areas.E}, D ${areas.D}), ${answers} accepted spellings, ${noted} notes, ` +
  `about ${cycleDays} days before dailies repeat, today is day ${T.today().no}`);
console.log(fails ? `ENGINE TEST FAILED (${fails})` : "ENGINE TEST OK");
process.exit(fails ? 1 : 0);
