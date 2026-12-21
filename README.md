# Thrillion

A daily trivia game for OCR A-level Religious Studies (H573). Each run asks seven "Name a…" questions from philosophy of religion, ethics and developments in Christian thought. You have 25 seconds and three tries for each. The rarer your correct answer, the more it scores.

The score is a journey out of Plato's cave, drawn as a paper-cut shadow theatre. A freed prisoner starts beside the fire. Every right answer is a light thrown ahead of him, and he goes to wherever it lands. One point is ten metres, and the cave mouth is at 3,000 m. Past it he meets things in the order Plato gives in *Republic* 516: shadows, reflections, the things themselves, the stars, and last the sun. Everyone is a dark silhouette in the cave and gains colour outside.

| Tier | Points | Distance |
| --- | --- | --- |
| Shadow | 10 | 100 m |
| Too Clever | 15 | 150 m |
| Firelight | 30 | 300 m |
| Rare | 60 | 600 m |
| Illumination | 85 | 850 m |
| One in a Thrillion | 100 | 1,000 m |

"Too Clever" is for the clever picks that lots of players think of.

## What's in it

- **Notes.** Every answer in the bank has one line on why it's right: who argued it, where, and what they said. It shows when you get an answer, when you miss, in the results and in the Library.
- **Leap of faith.** Once a run, after a right answer, you can name a second one in 15 seconds. If it's right, both count. If not, you lose the first.
- **Daily.** Everyone gets the same seven questions each day. Day 1 was 1 December 2026.
- **Practise.** A random seven from all three papers, from one paper, or from the questions you've scored lowest on.
- **Challenge links.** After a practice run you can send a link with the same seven questions and your distance to beat.
- **Library and stats.** The Library keeps every answer you've found. Stats show where your days ended, your tiers and your weakest questions.

Results, streak, Library and settings are kept in the browser's local storage. Saves from earlier versions carry over.

## Running it

It's a static site with no build step:

```
npm start
```

Then open http://localhost:8765. Any other static server works too. Without WebGL 2 the game still plays, but over a plain background.

`?test=1` shortens pauses, and `?ai=1` turns the AI judge on when running locally with `vercel dev`.

## How it's made

| File | What it does |
| --- | --- |
| `js/data.js` | The question bank: answers grouped by tier, plus common wrong answers with a reason |
| `js/notes.js` | The one-line note for every answer |
| `js/engine.js` | Answer matching, the daily schedule, scoring, challenge links and the AI prompt. Runs in the browser and in Node |
| `js/gl.js` | The WebGL 2 renderer: flat shapes with rim light, glow, light shafts, fog and water |
| `js/shapes.js` | The paper shapes: rocks, plants, buildings and the puppets carried past the fire |
| `js/people.js` | The prisoners: jointed puppets with cloth cloaks |
| `js/world.js` | The way from the fire to the sun: ground, layers, props, lights and the colour of the air |
| `js/stage.js` | Runs the scene: walking, flights, lamps, followers and the camera |
| `js/map.js` | The map in the results, and the picture you can save |
| `js/audio.js` | The lyre, effects, cave echo and background sound, all synthesised live |
| `js/game.js` | The game itself: questions, clock, cards, results, sheets and sharing |
| `api/judge.js` | The AI judge, a Vercel serverless function |

The fonts are Laila and Alegreya Sans, both under the SIL Open Font License. The licences are in `fonts/`.

### Adding questions

Each entry in `js/data.js` is:

```
["P", 0, "Name a ...", ["tier 0", "tier 1", "tier 2", "tier 3", "tier 4", "tier 5"], "wrong answers"]
```

The first field is the paper (P, E or D). The second is 1 for short lists such as "Name one of Aristotle's four causes", which only come up every other day. Inside a tier, separate answers with `;` and other names for the same answer with `/`, for example `Thomas Aquinas/Aquinas/St Thomas`. Write `//` for a real slash. Wrong answers are `Name/other name:reason;...`.

**Add new questions at the end of the list.** Days 1 to 22 were dealt from the first 77 questions, and a test checks that they never change. Adding questions later does reshuffle the days from 23 on.

Then give each answer a note in `js/notes.js`, under the exact question text:

```
# Name a critic of the design argument
David Hume | Dialogues (1779): the world is not much like a machine...
```

Run `npm test` after editing. It checks that every spelling leads to its own answer, that every answer has a note, that wrong answers give their reason, and that the scoring, links and daily schedule work.

## The AI judge

When an answer isn't in the bank, the game can ask Claude whether it's right and how rare it is. On the deployed site this goes through `api/judge.js`, which needs one environment variable in the Vercel project settings:

- `ANTHROPIC_API_KEY`: your key. It must only ever live in Vercel's environment variables, never in the client code.
- `THRILLION_MODEL` (optional): the model to use. The default is `claude-haiku-5-5`.

Without the key the endpoint answers 503 and the game sticks to its own bank. Verdicts are cached in each player's browser, so the same answer is only judged once.

## Deploying

Pushing to `main` updates the live site on Vercel, which serves the game and the judge. The game is plain static files, so it also runs on any other host, without the judge.
