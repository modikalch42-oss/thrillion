// Vercel serverless function: the AI judge for Mathillion.
// Needs the environment variable ANTHROPIC_API_KEY. Optional: MATHILLION_MODEL (default claude-haiku-5-5).
const { aiPrompt } = require('../engine.js');

const hits = new Map(); // best-effort per-instance rate limit
function limited(ip) {
  const now = Date.now(), win = 60_000, max = 30;
  const h = (hits.get(ip) || []).filter(t => now - t < win);
  h.push(now); hits.set(ip, h);
  return h.length > max;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: 'AI judge not configured' });
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0] || 'anon';
  if (limited(ip)) return res.status(429).json({ error: 'slow down' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const { kind, q, input } = body || {};
  if (!['word', 'num'].includes(kind) || typeof input !== 'string' || input.length > 80 || (kind === 'word' && typeof q !== 'string'))
    return res.status(400).json({ error: 'bad request' });
  const prompt = aiPrompt(kind, q, input);
  if (!prompt) return res.status(400).json({ error: 'unknown prompt' });

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: process.env.MATHILLION_MODEL || 'claude-haiku-5-5',
        max_tokens: 200,
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    if (!r.ok) return res.status(502).json({ error: 'upstream ' + r.status });
    const j = await r.json();
    const text = (j.content || []).map(c => c.text || '').join('');
    const m = text.match(/\{[\s\S]*\}/);
    let result = null;
    try { result = m ? JSON.parse(m[0]) : null; } catch { result = null; }
    return res.status(200).json({ result });
  } catch (e) {
    return res.status(502).json({ error: 'upstream failed' });
  }
};
