# Mathillion · the daily launch

A daily maths trivia game. Seven prompts, 25 seconds each, and the rarer your correct answer, the higher your rocket flies.

## Files

- `index.html` — the page (styles and layout)
- `engine.js` — the maths checker, all the questions and answer tiers, and the prompts sent to the AI judge
- `game.js` — the pixel stage, animations, sound and game flow
- `api/judge.js` — a serverless function that asks Claude Haiku about answers the game doesn't already know (typos, unusual names, numbers written in words)
- `make_artifact.py` — rebuilds `mathillion-single.html`, a one-file version for Claude artifacts

## GitHub Pages

This repo is served at https://modikalch42-oss.github.io/thrillion/ (Settings → Pages → Deploy from branch → `main`, `/ (root)`). Pages only serves static files, so the Claude judge is switched off there and the game uses its own answer lists and typo matching.

## Deploy on Vercel (with the Claude judge)

1. Push this folder to a GitHub repo.
2. On vercel.com, choose **Add New → Project** and import the repo. No build settings are needed.
3. In **Settings → Environment Variables**, add `ANTHROPIC_API_KEY` with a key from console.anthropic.com.
   Optional: `MATHILLION_MODEL` to use a different model (default `claude-haiku-5-5`).
4. Deploy.

Without the key the game still works fully; it just skips the AI judge and relies on its own answer lists.

## Run locally

- Game only: `python3 -m http.server` in this folder, then open http://localhost:8000
- With the AI judge: `npm i -g vercel`, then `ANTHROPIC_API_KEY=... vercel dev`

## Costs and safety

The API key stays on the server. Each AI check is one short Haiku call (about 600 tokens in, 50 out). Answers are cached in each player's browser, and the function rate-limits each visitor to 30 checks a minute. Set a monthly spend limit in the Anthropic console before sharing the link widely.

A fan-made maths edition inspired by Krillion.
