/* Tripledger AI proxy — Cloudflare Worker (free tier is enough). Keeps the API key server-side.
 * SETUP:  npm i -g wrangler && wrangler login
 *         wrangler deploy worker/ai-proxy.js --name tripledger-ai --compatibility-date 2025-01-01
 *         wrangler secret put ANTHROPIC_API_KEY --name tripledger-ai
 *         (optional vars) ALLOWED_ORIGIN=https://aabelvinod.github.io   AI_MODEL=claude-sonnet-5-5
 * Then paste the worker URL into Tripledger → AI Assistant → Assistant settings.
 * To change AI provider, add an entry to PROVIDERS below; the app-facing contract ({mode,messages,context} → {text}) stays the same. */
const PROVIDERS = {
  anthropic: async (env, system, messages) => {
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: env.AI_MODEL || 'claude-sonnet-5-5', max_tokens: 1800, system, messages }) });
    if (!r.ok) throw { status: r.status === 429 ? 429 : 502 };
    const j = await r.json(); return (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  }
};
const RULES = 'You are Tripledger’s travel assistant for Indian travellers (prices in INR unless told otherwise). Never invent opening hours, ticket prices, emergency details or live conditions — say you are unsure and suggest verifying. Mark estimates as estimates. Do not ask for or repeat personal data.';
const SYSTEM = {
  chat: RULES + ' Answer concisely. If trip context is provided, use it; never recompute the supplied spend totals.',
  itinerary: RULES + ' Reply with ONLY JSON, no prose or code fences: {"title":string,"days":[{"title":string,"items":[string]}],"estimatedCost":number|null,"stay":[string],"food":[string],"tips":[string]}. Exactly the requested number of days.',
  packing: RULES + ' Reply with ONLY JSON: {"items":[{"name":string,"category":"documents|electronics|clothing|medicine|other"}]}, at most 30 items.'
};
const rate = new Map(); // best-effort per-isolate limiter; add a Rate Limiting binding or KV for strict limits
export default {
  async fetch(req, env) {
    const origin = env.ALLOWED_ORIGIN || '*';
    const cors = { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'vary': 'origin' };
    const out = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', ...cors, ...h } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST') return out({ error: 'method' }, 405);
    if (origin !== '*' && req.headers.get('origin') !== origin) return out({ error: 'origin' }, 403);
    if (!env.ANTHROPIC_API_KEY) return out({ error: 'not configured' }, 500);
    const ip = req.headers.get('cf-connecting-ip') || 'x', now = Date.now(), hits = (rate.get(ip) || []).filter(t => now - t < 36e5);
    if (hits.length >= 40) return out({ error: 'rate' }, 429, { 'retry-after': '300' });
    hits.push(now); rate.set(ip, hits);
    let b; try { b = await req.json(); } catch { return out({ error: 'json' }, 400); }
    const msgs = Array.isArray(b.messages) ? b.messages.slice(-12) : [];
    if (!SYSTEM[b.mode] || !msgs.length || JSON.stringify(b).length > 20000 || msgs.some(m => !['user', 'assistant'].includes(m.role) || typeof m.content !== 'string' || m.content.length > 4000)) return out({ error: 'invalid' }, 400);
    const sys = SYSTEM[b.mode] + (b.context ? '\nTrip context (user-approved): ' + JSON.stringify(b.context).slice(0, 4000) : '');
    try { return out({ text: await PROVIDERS.anthropic(env, sys, msgs) }); }
    catch (e) { return out({ error: 'upstream' }, e.status === 429 ? 429 : 502); }
  }
};
