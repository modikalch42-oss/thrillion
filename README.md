# Thrillion

A daily trivia game for OCR A-level Religious Studies (H573). Each run asks seven "Name a…" questions from philosophy of religion, ethics and developments in Christian thought. You have 25 seconds and three tries for each one, and the rarer your correct answer, the more it scores.

The scoring is drawn as Plato's cave. A freed prisoner starts beside the fire and the wall of shadows, and every right answer is thrown ahead of him with his torch; he walks to wherever it lands. One point is ten metres. The cave mouth is at 6,600 m, so a run of rarest answers brings him out into the sun.

| Tier | Points | Distance |
| --- | --- | --- |
| Shadow | 10 | 100 m |
| Too Clever | 15 | 150 m |
| Firelight | 30 | 300 m |
| Rare | 60 | 600 m |
| Illumination | 85 | 850 m |
| One in a Thrillion | 100 | 1,000 m |

"Too Clever" is for the clever picks that lots of players think of.

There are two modes. **Daily** gives everyone the same seven questions each day (day 1 was 1 December 2026), and **Unlimited** deals a random set from all three papers or from the one you're revising. After a run, each question opens to show every accepted answer by tier, which makes the results screen a revision list. Results, stats, your streak, your best score and the sound setting are kept in the browser's local storage.

Along the way the cave changes: the fire and the wall of shadows, the steep ascent, a crystal grotto, a still lake crossed by a bridge, a wood of glowing mushrooms, a hall of statues of the objects from the shadow play, then the daylight near the mouth. The prisoner's torch burns down with the clock and goes out if time runs out. Every Rare answer or better frees one of the four prisoners by the fire, who then follows him out, and every right answer you give is kept in your Library.

## Running it

It is a static site with no build step. Serve the folder with any static server and open it:

```
npx serve .
```

Opening `index.html` straight from disk also works, apart from the AI judge. The game needs WebGL 2, which every current browser has.

`?test=1` shortens every pause, which helps when checking a full run.

## How it is made

| File | What it does |
| --- | --- |
| `js/data.js` | The question bank: one line per question, answers grouped by tier, plus common wrong answers with a short reason |
| `js/engine.js` | Answer matching (spelling slips, other names, "which one?" for ambiguous names), the daily schedule and the AI prompt. Runs in the browser and in Node |
| `js/art.js` | Draws every sprite in code into one texture: the prisoner, puppets, fire, plants, icons and the pixel font |
| `js/world.js` | Builds the cave as height maps for five parallax layers, and places props and lights along the way |
| `js/gfx.js` | The WebGL 2 renderer: stepped three-tone lighting, light shafts and glows, drawn at low resolution and scaled up with crisp pixels |
| `js/audio.js` | Sound effects and the background tune, synthesised live with Web Audio |
| `js/game.js` | The game itself: questions, timer, flights, camera, results and sharing |
| `api/judge.js` | The AI judge, a Vercel serverless function |

### Adding questions

Each entry in `js/data.js` is:

```
["P", 0, "Name a ...", ["tier 0", "tier 1", "tier 2", "tier 3", "tier 4", "tier 5"], "wrong answers"]
```

The first field is the paper (P, E or D) and the second is 1 for short-list questions such as "Name one of Aristotle's four causes", which only come up every other day. Inside a tier, separate answers with `;` and other names for the same answer with `/`, for example `Thomas Aquinas/Aquinas/St Thomas`. Wrong answers are written as `Name/other name:reason;...`.

Run the tests after editing:

```
npm test
```

They check that every spelling resolves to its own answer, that wrong answers give their reason, and that the daily schedule stays varied.

## The AI judge

When an answer is not in the bank, the game can ask Claude whether it is right and how rare it is. On the deployed site this goes through `api/judge.js`, which needs one environment variable in the Vercel project settings:

- `ANTHROPIC_API_KEY`: your key. It must only ever live in Vercel's environment variables, never in the client code.
- `THRILLION_MODEL` (optional): the model to use. The default is `claude-haiku-5-5`.

Without the key the endpoint answers 503 and the game quietly sticks to its own bank. Verdicts are cached in each player's browser, so the same answer is only judged once.

## Deploying

Pushing to `main` updates both sites: GitHub Pages serves the static game, and Vercel serves the game plus the judge.
