/* Tripledger 2.0 — AI service layer + assistant UI. The service only talks to YOUR backend proxy (worker/ai-proxy.js); no API key lives in this file. */
(function(){
const T = window.TD2, $ = (s, r) => (r || document).querySelector(s);
const EP = 'td2_ai_endpoint', SHARE = 'td2_ai_share', HIST = 'td2_ai_hist';
const LABEL = 'AI-generated — verify opening hours, prices and live conditions before relying on them.';

/* ---------- service layer (swap providers in the backend; this contract stays the same) ---------- */
const service = {
  endpoint: () => String(T.get(EP, '') || '').trim(),
  allow(){ const now = Date.now(), a = T.get('td2_ai_log', []).filter(t => now - t < 36e5); if (a.length >= 30) return false; a.push(now); T.set('td2_ai_log', a); return true; },
  async call(mode, messages, context){
    const ep = service.endpoint();
    if (!ep) throw {code: 'NO_ENDPOINT'};
    if (!navigator.onLine) throw {code: 'OFFLINE'};
    if (!service.allow()) throw {code: 'LIMIT'};
    let r; try { r = await fetch(ep, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({mode, messages: messages.slice(-12), context})}); } catch(e){ throw {code: 'NETWORK'}; }
    if (r.status === 429) throw {code: 'RATE'};
    if (!r.ok) throw {code: 'HTTP', status: r.status};
    let j; try { j = await r.json(); } catch(e){ throw {code: 'BAD'}; }
    if (typeof j.text !== 'string') throw {code: 'BAD'};
    return j.text;
  }
};
const ERR = {
  NO_ENDPOINT: 'The AI isn’t connected yet. Tap the settings icon to connect your backend. Spend analysis, trip story, budget split and basic packing already work without it.',
  OFFLINE: 'You’re offline. AI needs a connection — the local tools still work.',
  LIMIT: 'You’ve reached the hourly AI limit (30 requests). Try again later.',
  NETWORK: 'Couldn’t reach the AI backend. Check the URL in settings and your connection.',
  RATE: 'The AI service is rate-limited right now. Wait a minute and retry.',
  HTTP: 'The AI backend returned an error. Check its logs and API key.',
  BAD: 'The AI backend sent an unreadable reply.'
};
const errText = e => ERR[e && e.code] || 'Something went wrong. Please try again.';
const parseJSON = t => { try { return JSON.parse(t.replace(/^```(?:json)?\s*|\s*```$/g, '').trim()); } catch(e){ return null; } };

/* Trip data reaches the AI only when the person switches it on. Contacts, medical info and cards are never included. */
function context(){
  if (!T.get(SHARE, false)) return null;
  const t = T.trip(); if (!t) return null;
  const s = T.stats(t), by = {}; Object.keys(s.by).forEach(k => by[T.catLabel(k)] = Math.round(s.by[k]));
  return {trip: {name: t.name, from: t.from, to: t.to, startDate: t.startDate, endDate: t.endDate, budget: t.budget, itinerary: t.itinerary || null}, spend: {total: Math.round(s.total), byCategory: by, days: s.days, elapsed: s.elapsed}};
}

/* ---------- state ---------- */
let hist = T.get(HIST, []), busy = false, panel = null, settings = false, pending = '', planTo = '';
const save = () => T.set(HIST, hist.slice(-60));
const push = (role, text, extra) => { hist.push(Object.assign({role, text, ts: Date.now()}, extra || {})); save(); };
const I = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ICO = {
  plan: I('<path d="M3 11l18-8-8 18-2-8z"/>'), budget: I('<path d="M4 7h14a2 2 0 012 2v9a2 2 0 01-2 2H4z"/><path d="M4 7V6a2 2 0 012-2h10"/><circle cx="16" cy="13.5" r="1.2"/>'),
  guide: I('<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>'), pack: I('<path d="M6 8h12v12H6z"/><path d="M9 8V6a3 3 0 016 0v2"/><path d="M6 13h12"/>'),
  spend: I('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'), story: I('<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3z"/><path d="M9 9h6M9 13h6"/>'),
  send: I('<path d="M5 12l14-7-5 14-2.5-5.5z"/>'), tune: I('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'),
  spark: I('<path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/>'), x: I('<path d="M6 6l12 12M18 6L6 18"/>')
};
const orb = (cls, think) => `<div class="td2-orb ${cls || ''}${think ? ' think' : ''}"><img src="td2/trek-ai.svg" alt=""></div>`;
const CAPS = [['plan', 'Plan a trip', 'Day-by-day itinerary you can edit', 'var(--terracotta)'], ['budget', 'Budget advisor', 'Split any budget sensibly', 'var(--brass)'],
  ['guide', 'Destination guide', 'Places, food and seasons', 'var(--teal)'], ['pack', 'Smart packing', 'A checklist you can tick off', 'var(--td2-orchid)'],
  ['spend', 'Spend analysis', 'From your real expenses', 'var(--td2-berry)'], ['story', 'Trip story', 'A recap of your journey', 'var(--terracotta-deep)']];
const CMDS = 'npm i -g wrangler\nwrangler login\nwrangler deploy worker/ai-proxy.js --name tripledger-ai --compatibility-date 2025-01-01\nwrangler secret put ANTHROPIC_API_KEY --name tripledger-ai';

/* ---------- local tools: real data, no AI ---------- */
function spendData(){
  const t = T.trip(); if (!t) return {msg: 'Start or select a trip first — I analyse the expenses saved on your active trip.'};
  const s = T.stats(t); if (!s.count) return {msg: `No expenses are recorded for **${t.name}** yet. Add a few spends and I’ll break them down.`};
  return {data: {name: t.name, total: s.total, avg: s.avg, projected: s.projected, remaining: s.remaining, budget: t.budget || 0, elapsed: s.elapsed, days: s.days, count: s.count, cats: Object.entries(s.by).sort((a, b) => b[1] - a[1]).map(([k, v]) => [T.catLabel(k), v])}};
}
function storyData(){
  const t = T.trip(); if (!t) return {msg: 'Select a trip first and I’ll turn it into a story from your records.'};
  const s = T.stats(t), km = typeof getDistance === 'function' ? getDistance(t.from, t.to) : null;
  return {data: {name: t.name, route: `${t.from} → ${t.to}`, dates: t.startDate ? t.startDate + (t.endDate ? ' to ' + t.endDate : '') : '', days: s.days, total: s.total, count: s.count, km,
    diary: typeof tripDiary === 'function' ? tripDiary(t.id).length : 0, memories: typeof tripMemories === 'function' ? tripMemories(t.id).length : 0, top: s.top ? T.catLabel(s.top[0]) : ''}};
}
const SPLIT = [['Stay', .35], ['Food', .25], ['Transport', .25], ['Activities', .10], ['Buffer', .05]];
function localPack(kind){
  const base = [['ID / Aadhaar card', 'documents'], ['Phone charger', 'electronics'], ['Power bank', 'electronics'], ['Basic first-aid kit', 'medicine'], ['Water bottle', 'other'], ['Comfortable footwear', 'clothing']];
  const x = {hills: [['Light jacket', 'clothing'], ['Rain jacket', 'clothing'], ['Motion-sickness tablets', 'medicine']], beach: [['Swimwear', 'clothing'], ['Sunscreen', 'medicine'], ['Quick-dry towel', 'other']], city: [['Daypack', 'other'], ['Offline map saved', 'electronics']],
    road: [['Driving licence', 'documents'], ['Vehicle papers', 'documents'], ['Phone mount', 'electronics']], temple: [['Modest clothing', 'clothing'], ['Slip-on footwear', 'clothing'], ['Small cash', 'documents']]};
  return base.concat(x[kind] || []).map(([name, category]) => ({name, category}));
}

/* ---------- AI actions ---------- */
const apiMsgs = () => { const o = []; hist.filter(h => !h.kind && !h.error).forEach(h => { const r = h.role === 'ai' ? 'assistant' : 'user'; if (o.length && o[o.length - 1].role === r) o[o.length - 1].content += '\n' + h.text; else o.push({role: r, content: h.text.slice(0, 3500)}); }); while (o.length && o[0].role !== 'user') o.shift(); return o; };
async function run(fn){ busy = true; render(); try { await fn(); } catch(e){ push('ai', errText(e), {error: true}); } busy = false; render(); }
async function ask(text, shown){ push('user', shown || text); if (shown) hist[hist.length - 1].text = shown; const msgs = apiMsgs(); if (shown) msgs[msgs.length - 1].content = text; panel = null;
  await run(async () => push('ai', await service.call('chat', msgs, context()), {label: LABEL})); }
async function plan(f){
  push('user', `Plan a ${f.days}-day trip: ${f.from} → ${f.to}, ${f.n} traveller(s), budget ${T.money(f.budget)}. ${f.prefs}`); panel = null;
  await run(async () => { const d = parseJSON(await service.call('itinerary', [{role: 'user', content: JSON.stringify(f)}], context())); if (!d || !Array.isArray(d.days)) throw {code: 'BAD'};
    push('ai', 'Here’s a draft itinerary. Edit any day, then save it to My Trips.', {kind: 'itin', data: d, form: f, label: LABEL}); });
}
async function pack(kind){
  push('user', 'Help me pack' + (kind ? ` for a ${kind === 'road' ? 'road' : kind} trip` : ''));
  await run(async () => { let items, label;
    try { const d = parseJSON(await service.call('packing', [{role: 'user', content: JSON.stringify({kind, trip: (context() || {}).trip || null})}], context())); if (!d || !Array.isArray(d.items)) throw {code: 'BAD'}; items = d.items; label = LABEL; }
    catch(e){ if (e.code !== 'NO_ENDPOINT' && e.code !== 'OFFLINE') throw e; items = localPack(kind); label = 'Starter checklist — no AI connected, so this is a standard list rather than a personalised one.'; }
    push('ai', 'Tick what you want and add it to your packing list.', {kind: 'pack', data: items, label}); });
}
function cap(k){
  if (busy) return;
  if (k === 'spend' || k === 'story') { const r = k === 'spend' ? spendData() : storyData(); push('user', k === 'spend' ? 'Analyse my expenses' : 'Summarize my journey'); panel = null;
    if (r.msg) push('ai', r.msg); else push('ai', k === 'spend' ? 'Here’s how your spending looks. Every number comes from your saved expenses.' : 'Here’s your journey so far.', {kind: k, data: r.data, label: 'Built locally from your saved trip records.'}); }
  else panel = panel === k ? null : k;
  render();
}

/* ---------- rendering ---------- */
const inl = s => T.esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
function md(t){ const o = []; let ul = false;
  String(t).split('\n').forEach(l => { const m = l.match(/^\s*(?:[-•*]|\d+\.)\s+(.*)/);
    if (m) { if (!ul) { o.push('<ul>'); ul = true; } o.push('<li>' + inl(m[1]) + '</li>'); } else { if (ul) { o.push('</ul>'); ul = false; } if (/^#{1,3}\s/.test(l)) o.push('<h4>' + inl(l.replace(/^#+\s*/, '')) + '</h4>'); else if (l.trim()) o.push('<p>' + inl(l) + '</p>'); } });
  if (ul) o.push('</ul>'); return o.join(''); }
const tile = (l, v) => `<div class="td2-tile"><small>${l}</small><b>${v}</b></div>`;
const bars = (rows, total) => rows.map(([k, v]) => `<div class="td2-bar"><div class="td2-barh"><span>${T.esc(k)}</span><b>${T.money(v)}</b></div><div class="td2-track"><i style="width:${Math.max(3, Math.round(v / total * 100))}%"></i></div></div>`).join('');
const rSpend = d => `<div class="td2-tiles">${tile('Total spent', T.money(d.total))}${tile('Daily average', T.money(d.avg))}${tile('Projected final', '~' + T.money(d.projected))}${d.budget ? tile(d.remaining < 0 ? 'Over budget' : 'Remaining', T.money(Math.abs(d.remaining))) : tile('Entries', d.count)}</div>` +
  (d.budget ? `<div class="td2-bar"><div class="td2-barh"><span>Budget used</span><b>${Math.round(d.total / d.budget * 100)}%</b></div><div class="td2-track"><i style="width:${Math.min(100, Math.round(d.total / d.budget * 100))}%"></i></div></div>` : '') +
  `<p class="td2-grp">Where it went</p>${bars(d.cats.slice(0, 6), d.total)}<p class="td2-note">Biggest category: <b>${T.esc(d.cats[0][0])}</b> · day ${d.elapsed} of ${d.days}. The projection is an estimate (daily average × trip length).</p>`;
const rStory = d => `<div class="td2-banner"><h3>${T.esc(d.name)}</h3><p>${T.esc(d.route)}${d.dates ? ' · ' + T.esc(d.dates) : ''}</p></div><div class="td2-tiles">${tile('Days', d.days)}${tile('Spent', T.money(d.total))}${tile('Expenses logged', d.count)}${tile('Distance', d.km ? d.km + ' km' : 'Not recorded')}${tile('Diary entries', d.diary)}${tile('Memories', d.memories)}</div>${d.top ? `<p class="td2-note">Biggest spend: <b>${T.esc(d.top)}</b></p>` : ''}`;
const rBudget = d => `<div class="td2-tiles">${tile('Per day', T.money(d.amount / d.days))}${tile('Per person per day', T.money(d.amount / d.days / d.n))}</div>${bars(SPLIT.map(([l, f]) => [l + ' (' + Math.round(f * 100) + '%)', d.amount * f]), d.amount)}<p class="td2-note">A rule-of-thumb split, not a quote. Shift it toward stay or transport depending on the destination.</p>`;
function rItin(h, i){ const d = h.data;
  return `<div class="td2-itin" data-i="${i}"><b>${T.esc(d.title || 'Your itinerary')}</b><div class="td2-days" role="tablist">${d.days.map((x, n) => `<button class="td2-day${n ? '' : ' on'}" role="tab" data-act="dayTab" data-i="${i}" data-n="${n}">Day ${n + 1}</button>`).join('')}</div>` +
  d.days.map((x, n) => `<div class="td2-daybox" data-n="${n}"${n ? ' hidden' : ''}><label class="td2-note" for="td2d${i}_${n}">${T.esc(x.title || 'Day ' + (n + 1))} — one stop per line, edit freely</label><textarea class="td2-in" id="td2d${i}_${n}" rows="${Math.max(4, (x.items || []).length + 1)}">${T.esc((x.items || []).join('\n'))}</textarea></div>`).join('') +
  [['stay', 'Where to stay'], ['food', 'What to eat'], ['tips', 'Good to know']].map(([k, l]) => d[k] && d[k].length ? `<p class="td2-grp">${l}</p><ul>${d[k].map(x => '<li>' + T.esc(x) + '</li>').join('')}</ul>` : '').join('') +
  (d.estimatedCost ? `<p class="td2-note">Estimated cost: about ${T.money(d.estimatedCost)} — an estimate, not a quote.</p>` : '') + `<div class="td2-row"><button class="td2-btn pri" data-act="saveItin" data-i="${i}">Save to My Trips</button></div></div>`; }
function rPack(h, i){ const names = {documents: 'Documents', electronics: 'Electronics', clothing: 'Clothing', medicine: 'Medicine', other: 'Other'}, g = {};
  h.data.forEach((p, n) => { const c = names[p.category] ? p.category : 'other'; (g[c] = g[c] || []).push([p, n]); });
  return `<div class="td2-pack" data-i="${i}">` + Object.keys(names).filter(c => g[c]).map(c => `<p class="td2-grp">${names[c]}</p>` + g[c].map(([p, n]) => `<label class="td2-chk"><input type="checkbox" checked data-n="${n}"> ${T.esc(p.name)}</label>`).join('')).join('') +
    `<div class="td2-row" style="margin-top:8px"><button class="td2-btn pri" data-act="savePack" data-i="${i}">Add to packing list</button><button class="td2-btn" data-act="allPack" data-i="${i}">Select none</button></div></div>`; }
const plain = h => h.kind === 'itin' ? h.data.days.map((d, n) => `Day ${n + 1}${d.title ? ' — ' + d.title : ''}\n` + (d.items || []).map(x => '• ' + x).join('\n')).join('\n\n') : h.text;
function card(h, i){
  const ai = h.role === 'ai', fresh = Date.now() - h.ts < 900 && i === hist.length - 1;
  const rich = {spend: () => rSpend(h.data), story: () => rStory(h.data), budget: () => rBudget(h.data), itin: () => rItin(h, i), pack: () => rPack(h, i)}[h.kind];
  return `<div class="td2-m ${h.role}${fresh ? ' new' : ''}">${ai ? `${orb('sm')}` : ''}<div class="td2-col"><div class="td2-b${h.error ? ' err' : ''}">${md(h.text)}${rich ? rich() : ''}${h.label ? `<p class="td2-note">${T.esc(h.label)}</p>` : ''}</div>
    <div class="td2-meta">${T.time(h.ts)}${ai && !h.error && (!h.kind || h.kind === 'itin') ? ` · <button class="td2-link" data-act="copy" data-i="${i}">Copy</button>` : ''}</div></div></div>`;
}
function panelHtml(){
  const t = T.trip(), cur = curByCode(state.currency).symbol, close = `<button class="td2-x" data-act="panelX" aria-label="Close">${ICO.x}</button>`, e = (id, l, extra) => `<div><label class="td2-note" for="${id}">${l}</label><input class="td2-in" id="${id}" ${extra || ''}></div>`;
  if (panel === 'plan') return `<div class="td2-panel"><div class="td2-ph"><b>Plan a trip</b>${close}</div><form id="td2PlanForm" novalidate><div class="td2-grid">${e('pf', 'From', `value="${T.esc(t ? t.from : '')}"`)}${e('pt', 'Destination', `value="${T.esc(planTo)}"`)}${e('ps', 'Start date', 'type="date"')}${e('pe', 'End date', 'type="date"')}${e('pn', 'Travellers', 'type="number" min="1" max="50" value="1"')}${e('pb', 'Budget (' + cur + ')', 'type="number" min="0" inputmode="numeric"')}</div>${e('pp', 'Preferences and transport', 'placeholder="e.g. hills, vegetarian food, travelling by train"')}<p class="td2-note td2-bad" id="pErr" role="alert"></p><button class="td2-btn pri" type="submit">Generate itinerary</button></form></div>`;
  if (panel === 'budget') return `<div class="td2-panel"><div class="td2-ph"><b>Budget advisor</b>${close}</div><form id="td2BudgetForm" novalidate><div class="td2-grid">${e('ba', 'Total budget (' + cur + ')', 'type="number" min="1" inputmode="numeric"')}${e('bd', 'Days', 'type="number" min="1" max="60" value="3"')}${e('bn', 'Travellers', 'type="number" min="1" max="50" value="1"')}</div><p class="td2-note td2-bad" id="bErr" role="alert"></p><button class="td2-btn pri" type="submit">Split my budget</button></form></div>`;
  if (panel === 'guide') return `<div class="td2-panel"><div class="td2-ph"><b>Destination guide</b>${close}</div><form id="td2GuideForm" novalidate>${e('gd', 'Where to?', `value="${T.esc(planTo || (t ? t.to : ''))}" placeholder="e.g. Munnar"`)}<label class="td2-note" for="gi">Interested in</label><select class="td2-in" id="gi"><option value="">Everything</option><option>food</option><option>nature and viewpoints</option><option>culture and history</option><option>adventure</option><option>relaxing</option></select><p class="td2-note td2-bad" id="gErr" role="alert"></p><button class="td2-btn pri" type="submit">Show guide</button></form></div>`;
  if (panel === 'pack') return `<div class="td2-panel"><div class="td2-ph"><b>What kind of trip?</b>${close}</div><div class="td2-row">${[['hills', 'Hills'], ['beach', 'Beach'], ['city', 'City'], ['road', 'Road trip'], ['temple', 'Pilgrimage'], ['', 'Not sure']].map(([k, l]) => `<button class="td2-chip" data-act="packKind" data-k="${k}">${l}</button>`).join('')}</div></div>`;
  return '';
}
function render(){
  const p = $('#td2AiPanel'); if (!p || p.hidden) return;
  const draft = $('#td2Msg') ? $('#td2Msg').value : pending; pending = '';
  const t = T.trip(), on = !!service.endpoint(), nm = state.profile && state.profile.name && state.profile.name !== 'Your name' ? state.profile.name.split(' ')[0] : '';
  const started = hist.length || panel || busy, last = hist[hist.length - 1];
  p.innerHTML = `<div class="td2-phead">${orb('', busy)}<div style="flex:1;min-width:0"><b class="td2-ptitle">Trek AI</b><div class="td2-stat"><i class="${on ? 'on' : ''}"></i>${on ? 'AI connected' : 'Local tools only'}</div></div><button class="td2-icon" data-act="settings" aria-label="Assistant settings" aria-expanded="${settings}">${ICO.tune}</button><button class="td2-icon" data-act="close" aria-label="Close Trek AI">${ICO.x}</button></div>
  <div class="td2-pbody" id="td2Body">
  ${started ? '' : `<h2 class="td2-h" style="margin:2px 0">${nm ? 'Hi ' + T.esc(nm) + ', where to next?' : 'Where to next?'}</h2><p class="td2-sub">I can plan trips, split budgets, pack your bag and read your spending.</p>`}
  <div class="td2-ctx"><div style="flex:1;min-width:0"><b>${t ? T.esc(t.name) : 'No active trip'}</b><div class="td2-note" style="margin:0">${t ? 'Share spend &amp; dates with Trek AI' : 'Start a trip on Home to give it context'}</div></div><label class="td2-switch" aria-label="Let Trek AI use my active trip"><input type="checkbox" id="td2Share" ${T.get(SHARE, false) ? 'checked' : ''} ${t ? '' : 'disabled'}></label></div>
  ${settings ? `<div class="td2-panel"><div class="td2-ph"><b>Connect your AI</b><button class="td2-x" data-act="settings" aria-label="Close">${ICO.x}</button></div><ol class="td2-note td2-steps"><li>Deploy <code>worker/ai-proxy.js</code> to Cloudflare Workers (free).</li><li>Add your <code>ANTHROPIC_API_KEY</code> as a Worker secret — it never touches this app.</li><li>Paste the Worker URL here.</li></ol><div class="td2-row"><button class="td2-btn" data-act="copyCmd">Copy setup commands</button></div><label class="td2-note" for="td2Ep" style="display:block;margin-top:10px">Backend URL</label><div class="td2-row"><input class="td2-in" id="td2Ep" inputmode="url" placeholder="https://tripledger-ai.your-name.workers.dev" value="${T.esc(service.endpoint())}" style="flex:1"><button class="td2-btn pri" data-act="saveEp">Save</button></div><p class="td2-note">Trip sharing sends destination, dates, budget and spending totals only. Contacts, medical info and cards are never sent.</p><div class="td2-row" style="margin-top:8px"><button class="td2-btn" data-act="clear">Clear conversation</button><button class="td2-btn" data-act="safety">Open Safety Center</button></div></div>` : ''}
  ${!on && !settings ? `<button class="td2-connect" data-act="settings"><b>Connect AI to unlock chat, itineraries and guides</b><span class="td2-note">Takes about 5 minutes. Local tools below work right now.</span></button>` : ''}
  ${started ? '' : `<div class="td2-caps">${CAPS.map(([k, l, d, c]) => `<button class="td2-cap" data-act="cap" data-k="${k}" style="--tint:${c}"><span class="ic">${ICO[k]}</span><b>${l}</b><span class="td2-note" style="margin:0">${d}</span></button>`).join('')}</div>`}
  ${started ? `<div class="td2-msgs" aria-live="polite">${hist.map(card).join('')}${busy ? `<div class="td2-m ai">${orb('sm', 1)}<div class="td2-col"><div class="td2-b"><span class="td2-dots" aria-label="Trek AI is typing"><i></i><i></i><i></i></span></div></div></div>` : ''}${panelHtml()}</div>` : ''}
  </div>
  <div class="td2-pfoot">${started ? `<div class="td2-chips" role="group" aria-label="Quick actions">${last && last.role === 'ai' && !last.kind && !last.error ? [['Make it cheaper', 'Make that cheaper'], ['Shorter', 'Give me a shorter version in bullet points'], ['Add food spots', 'Add specific local food to try']].map(([l, q]) => `<button class="td2-chip" data-act="follow" data-q="${T.esc(q)}">${l}</button>`).join('') : ''}${CAPS.map(([k, l]) => `<button class="td2-chip" data-act="cap" data-k="${k}">${l}</button>`).join('')}</div>` : ''}
    <div class="td2-row" style="flex-wrap:nowrap;align-items:flex-end"><textarea class="td2-in td2-ta" id="td2Msg" rows="1" placeholder="Ask Trek AI…" aria-label="Message">${T.esc(draft)}</textarea><button class="td2-send" data-act="send" aria-label="Send" ${busy ? 'disabled' : ''}>${ICO.send}</button></div></div>`;
  const body = $('#td2Body'); if (started) body.scrollTop = body.scrollHeight;
}
/* ---------- floating button + panel ---------- */
function mount(){
  const app = $('#app'); if (!app || $('#td2AiFab')) return;
  const f = document.createElement('button'); f.id = 'td2AiFab'; f.className = 'td2-aifab'; f.type = 'button'; f.setAttribute('aria-label', 'Open Trek AI assistant'); f.setAttribute('aria-haspopup', 'dialog');
  f.innerHTML = '<span class="td2-fabimg"><img src="td2/trek-ai.svg" alt=""></span><span class="td2-fablbl">Trek AI</span>';
  const p = document.createElement('div'); p.id = 'td2AiPanel'; p.className = 'td2-aipanel'; p.hidden = true; p.tabIndex = -1; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Trek AI');
  app.append(f, p); f.addEventListener('click', () => open());
  const add = $('#fabAdd'), sync = () => f.classList.toggle('lift', !!add && getComputedStyle(add).display !== 'none');
  if (add) new MutationObserver(sync).observe(add, {attributes: true, attributeFilter: ['style', 'class']}); sync();
}
function open(o){
  const p = $('#td2AiPanel'); if (!p) return; o = o || {};
  if (o.panel) panel = o.panel; if (o.draft) pending = o.draft; planTo = o.to || '';
  p.hidden = false; $('#td2AiFab').classList.add('hide'); render(); requestAnimationFrame(() => p.classList.add('open')); p.focus({preventScroll: true});
  if (o.run) cap(o.run);
}
function close(){
  const p = $('#td2AiPanel'); if (!p || p.hidden) return; p.classList.remove('open'); settings = false;
  setTimeout(() => { p.hidden = true; }, 230); const f = $('#td2AiFab'); f.classList.remove('hide'); f.focus({preventScroll: true});
}
/* ---------- events ---------- */
document.addEventListener('click', ev => {
  const b = ev.target.closest('#td2AiPanel [data-act]'); if (!b) return; const a = b.dataset.act, i = +b.dataset.i;
  if (a === 'send') { const el = $('#td2Msg'), tx = el.value.trim(); if (tx && !busy) { el.value = ''; ask(tx); } }
  else if (a === 'cap') cap(b.dataset.k);
  else if (a === 'panelX') { panel = null; render(); }
  else if (a === 'packKind') { panel = null; pack(b.dataset.k); }
  else if (a === 'follow') { if (!busy) ask(b.dataset.q); }
  else if (a === 'copy') T.copy(plain(hist[i]));
  else if (a === 'settings') { settings = !settings; render(); }
  else if (a === 'copyCmd') T.copy(CMDS);
  else if (a === 'close') close();
  else if (a === 'safety') { close(); T.go('safety'); }
  else if (a === 'clear') { if (confirm('Clear the whole conversation?')) { hist = []; panel = null; save(); render(); } }
  else if (a === 'saveEp') { const u = $('#td2Ep').value.trim(); if (u && !/^https:\/\//i.test(u)) return T.toast('Use an https:// URL'); T.set(EP, u); T.toast(u ? 'AI connected' : 'Backend removed'); settings = false; render(); }
  else if (a === 'dayTab') { const c = b.closest('.td2-itin'); c.querySelectorAll('.td2-day').forEach(x => x.classList.toggle('on', x === b)); c.querySelectorAll('.td2-daybox').forEach(x => x.hidden = x.dataset.n !== b.dataset.n); }
  else if (a === 'saveItin') { const h = hist[i], c = b.closest('.td2-itin'), days = h.data.days.map((d, n) => ({title: d.title, items: c.querySelector('#td2d' + i + '_' + n).value.split('\n').map(s => s.trim()).filter(Boolean)}));
    const f = h.form, trip = createTrip({name: h.data.title || `${f.from} → ${f.to}`, from: f.from, to: f.to, startDate: f.start, endDate: f.end, budget: +f.budget || 0});
    trip.itinerary = {days, stay: h.data.stay || [], food: h.data.food || [], tips: h.data.tips || [], source: 'ai', savedAt: Date.now()}; persistTrips(); try { renderAll(); } catch(e){} T.toast('Saved to My Trips'); }
  else if (a === 'allPack') { const c = b.closest('.td2-pack'), boxes = c.querySelectorAll('input'), any = [...boxes].some(x => x.checked); boxes.forEach(x => x.checked = !any); b.textContent = any ? 'Select all' : 'Select none'; }
  else if (a === 'savePack') { const h = hist[i], names = new Set(state.packingItems.map(p => p.name.toLowerCase())), ok = ['documents', 'electronics', 'clothing', 'medicine', 'other']; let n = 0;
    b.closest('.td2-pack').querySelectorAll('input:checked').forEach(c => { const p = h.data[+c.dataset.n]; if (p && !names.has(String(p.name).toLowerCase())) { state.packingItems.push({id: T.uid('pack'), name: String(p.name).slice(0, 80), category: ok.includes(p.category) ? p.category : 'other', packed: false}); n++; } });
    persistPacking(); try { renderPackingList(); } catch(e){} T.toast(n ? n + ' item' + (n > 1 ? 's' : '') + ' added' : 'Already in your list'); }
});
document.addEventListener('change', ev => { if (ev.target.id === 'td2Share') { T.set(SHARE, ev.target.checked); T.toast(ev.target.checked ? 'Trip sharing on' : 'Trip sharing off'); } });
document.addEventListener('input', ev => { if (ev.target.id === 'td2Msg') { const el = ev.target; el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 120) + 'px'; } });
document.addEventListener('keydown', ev => { if (ev.target.id === 'td2Msg' && ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); $('#td2AiPanel [data-act="send"]').click(); } });
document.addEventListener('submit', ev => {
  const id = ev.target.id; if (!['td2PlanForm', 'td2BudgetForm', 'td2GuideForm'].includes(id)) return; ev.preventDefault();
  const g = x => $('#' + x).value.trim();
  if (id === 'td2PlanForm') { const f = {from: g('pf'), to: g('pt'), start: g('ps'), end: g('pe'), n: +g('pn') || 1, budget: +g('pb') || 0, prefs: g('pp')}, err = $('#pErr');
    if (!f.from || !f.to || !f.start || !f.end) return err.textContent = 'Fill in from, destination and both dates.';
    const days = Math.round((new Date(f.end) - new Date(f.start)) / 864e5) + 1; if (!(days >= 1 && days <= 21)) return err.textContent = 'Trip length must be 1–21 days, and the end date can’t be before the start.';
    f.days = days; plan(f); }
  else if (id === 'td2BudgetForm') { const amount = +g('ba'), days = +g('bd'), n = +g('bn') || 1, err = $('#bErr');
    if (!(amount > 0)) return err.textContent = 'Enter your total budget.'; if (!(days >= 1 && days <= 60)) return err.textContent = 'Days must be between 1 and 60.';
    push('user', `Split ${T.money(amount)} over ${days} day${days > 1 ? 's' : ''} for ${n} traveller${n > 1 ? 's' : ''}`); push('ai', 'Here’s a sensible way to spread it.', {kind: 'budget', data: {amount, days, n}, label: 'Calculated locally with standard travel proportions.'}); panel = null; render(); }
  else { const d = g('gd'), x = g('gi'), err = $('#gErr'); if (!d) return err.textContent = 'Enter a destination.';
    ask(`Give me a travel guide for ${d}${x ? ', focused on ' + x : ''}. Cover top attractions, local food, culture, best season and general safety. Be clear about what is well established versus an estimate, and do not state opening hours, ticket prices or live conditions.`, `Destination guide: ${d}${x ? ' (' + x + ')' : ''}`); }
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && $('#td2AiPanel') && !$('#td2AiPanel').hidden) close(); });
mount();
T.ai = {render, open, close, service, ICO};
})();
