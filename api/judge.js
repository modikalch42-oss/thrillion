// Vercel serverless function: the AI judge for answers that are not in the bank.
// Needs the environment variable ANTHROPIC_API_KEY. Optional: THRILLION_MODEL (default claude-haiku-5-5).
// POST {kind: "word", q, input} -> {result}, where result is one of
//   {match: "<known answer>"}, {valid: true, name, tier}, {valid: false, why}, or null.
const { aiPrompt } = require("../js/engine.js");

// The reply is constrained to this shape, then turned back into the result shapes above.
const SCHEMA = {
  type: "object",
  properties: {
    verdict: { type: "string", enum: ["match", "valid", "invalid"] },
    answer: { type: "string" },
    tier: { type: "integer", enum: [0, 1, 2, 3, 4, 5] },
    why: { type: "string" },
  },
  required: ["verdict", "answer", "tier", "why"],
  additionalProperties: false,
};
const FORMAT_NOTE =
  "\nFill the reply fields as follows. For a {\"match\"} reply: verdict \"match\", answer = the known answer exactly as written above. " +
  "For a {\"valid\":true} reply: verdict \"valid\", answer = the name, tier = 0-5. For a {\"valid\":false} reply: verdict \"invalid\", why = the short reason. " +
  "Leave unused text fields empty and unused tier as 0.";

const hits = new Map(); // best-effort rate limit per instance
function limited(ip) {
  const now = Date.now(), win = 60_000, max = 30;
  const h = (hits.get(ip) || []).filter((t) => now - t < win);
  h.push(now);
  hits.set(ip, h);
  return h.length > max;
}

let client = null;
function getClient() {
  if (!client) {
    const sdk = require("@anthropic-ai/sdk");
    const Anthropic = sdk.Anthropic || sdk.default || sdk;
    // keep well inside the game's 9 second wait
    client = { Anthropic, api: new Anthropic({ timeout: 7000, maxRetries: 1 }) };
  }
  return client;
}

function toResult(v) {
  if (!v || typeof v !== "object") return null;
  const answer = typeof v.answer === "string" ? v.answer.trim().slice(0, 60) : "";
  if (v.verdict === "match" && answer) return { match: answer };
  if (v.verdict === "valid" && answer) return { valid: true, name: answer, tier: Math.max(0, Math.min(5, v.tier | 0)) };
  if (v.verdict === "invalid") return { valid: false, why: String(v.why || "").slice(0, 90) };
  return null;
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: "AI judge not configured" });
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0] || "anon";
  if (limited(ip)) return res.status(429).json({ error: "slow down" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  const { kind, q, input } = body || {};
  if (kind !== "word" || typeof q !== "string" || typeof input !== "string" || input.length > 80)
    return res.status(400).json({ error: "bad request" });
  const prompt = aiPrompt(kind, q, input);
  if (!prompt) return res.status(400).json({ error: "unknown prompt" });

  const { Anthropic, api } = getClient();
  try {
    const msg = await api.messages.create({
      model: process.env.THRILLION_MODEL || "claude-haiku-5-5",
      max_tokens: 1024, // room for a little thinking plus the short reply
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      messages: [{ role: "user", content: prompt + FORMAT_NOTE }],
    });
    if (msg.stop_reason !== "end_turn") return res.status(200).json({ result: null });
    const text = msg.content.filter((b) => b.type === "text").map((b) => b.text).join("");
    let parsed = null;
    try { parsed = JSON.parse(text); } catch { parsed = null; }
    return res.status(200).json({ result: toResult(parsed) });
  } catch (e) {
    if (Anthropic.RateLimitError && e instanceof Anthropic.RateLimitError) return res.status(429).json({ error: "slow down" });
    if (Anthropic.APIError && e instanceof Anthropic.APIError) return res.status(502).json({ error: "upstream " + (e.status || "error") });
    return res.status(502).json({ error: "upstream failed" });
  }
};
