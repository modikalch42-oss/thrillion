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

console.log(`${T.BANK.length} prompts (P ${areas.P}, E ${areas.E}, D ${areas.D}), ${answers} accepted spellings, ` +
  `about ${cycleDays} days before dailies repeat, today is day ${T.today().no}`);
console.log(fails ? `ENGINE TEST FAILED (${fails})` : "ENGINE TEST OK");
process.exit(fails ? 1 : 0);
