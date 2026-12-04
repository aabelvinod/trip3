/* Tripledger 2.0 — Quick add (text/voice), shareable Trip recap image, and a more complete Backup. All frontend-only. */
(function(){
const T = window.TD2, $ = (s, r) => (r || document).querySelector(s);

/* ================= QUICK ADD ================= */
const KW = [['fuel', /\b(petrol|diesel|fuel|gas)\b/], ['toll', /\b(toll|fastag)\b/], ['hotel', /\b(hotel|room|stay|homestay|resort|lodge|hostel)\b/],
  ['entertainment', /\b(entry|safari|museum|movie|park|boating|show|ride|fun)\b/], ['transport', /\b(auto|taxi|cab|uber|ola|bus|train|metro|ferry|boat|flight|ticket|rickshaw|bike)\b/],
  ['fastfood', /\b(tea|chai|coffee|snacks?|juice|ice ?cream|samosa|vada|bonda|puffs?|cake|biscuits?)\b/], ['food', /\b(lunch|dinner|breakfast|meals?|food|biryani|restaurant|sadya|thali|rice|fish|dosa|appam)\b/],
  ['groceries', /\b(grocer(y|ies)|vegetables?|fruits?|milk|supermarket)\b/], ['shopping', /\b(shop(ping)?|buy|gift|souvenirs?|clothes|saree|mundu|spices?)\b/], ['medical', /\b(medic(ine|al)?|pharmacy|doctor|tablets?|hospital)\b/], ['friends', /\b(treat|friends?)\b/]];
function parse(txt){
  const s = String(txt || '').trim(); if (!s) return null;
  const m = s.match(/(?:₹|rs\.?\s*|inr\s*)?(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)\s*(k\b)?/i); if (!m) return null;
  const amount = parseFloat(m[1].replace(/,/g, '')) * (m[2] ? 1000 : 1); if (!(amount > 0 && amount < 1e7)) return null;
  const low = s.toLowerCase(), hit = KW.find(([, re]) => re.test(low)), has = id => state.categories.some(c => c.id === id);
  const cat = hit && has(hit[0]) ? hit[0] : has('misc') ? 'misc' : state.categories[0].id;
  let desc = s.replace(m[0], ' ').replace(/\b(rupees?|rs|inr|for|on|at|spent|paid)\b/gi, ' ').replace(/\s+/g, ' ').trim();
  desc = desc ? desc.charAt(0).toUpperCase() + desc.slice(1, 60) : T.catLabel(cat);
  return {amount, desc, cat};
}
let undoTimer;
function undoBar(e){
  let b = $('#td2Undo'); if (!b) { b = document.createElement('div'); b.id = 'td2Undo'; b.setAttribute('role', 'status'); ($('#app') || document.body).append(b); }
  b.innerHTML = `<span>Added ${T.esc(T.money(e.amount))} · ${T.esc(T.catLabel(e.category))}</span><button class="td2-link" id="td2UndoBtn">Undo</button>`; b.hidden = false;
  $('#td2UndoBtn').onclick = () => { state.expenses = state.expenses.filter(x => x.id !== e.id); persist('td_expenses', state.expenses); try { renderExpenses(); renderBudgetCard(); } catch(_) {} b.hidden = true; T.toast('Removed'); };
  clearTimeout(undoTimer); undoTimer = setTimeout(() => { b.hidden = true; }, 6000);
}
function addExpense(a){
  const t = T.trip(); if (!t) return T.toast('Start a trip first');
  const e = {id: 'exp_' + Date.now(), tripId: t.id, amount: a.amount, desc: a.desc, category: a.cat, ts: Date.now(), photos: [], pinned: false};
  state.expenses.push(e); persist('td_expenses', state.expenses);
  try { renderExpenses(); renderBudgetCard(); checkAchievements(); } catch(_) {}
  undoBar(e);
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>';
function quickAddHtml(){
  return `<form class="td2-qa" id="td2Qa" novalidate><input class="td2-in" id="td2QaIn" placeholder="Quick add — try “tea 40” or “auto 120”" aria-label="Quick add an expense" autocomplete="off" enterkeyhint="done"><button type="button" class="td2-mic" id="td2Mic" aria-label="Speak an expense"${SR ? '' : ' hidden'}>${MIC}</button><button class="td2-btn pri" type="submit">Add</button></form><p class="td2-note td2-prev" id="td2QaPrev" aria-live="polite"></p>`;
}
function submitQA(){ const i = $('#td2QaIn'); if (!i) return; const a = parse(i.value); if (!a) return T.toast('I need an amount — try “tea 40”'); addExpense(a); i.value = ''; const p = $('#td2QaPrev'); if (p) p.textContent = ''; }
document.addEventListener('submit', ev => { if (ev.target.id === 'td2Qa') { ev.preventDefault(); submitQA(); } });
document.addEventListener('input', ev => { if (ev.target.id === 'td2QaIn') { const a = parse(ev.target.value), p = $('#td2QaPrev'); if (p) p.textContent = a ? `→ ${T.money(a.amount)} · ${T.catLabel(a.cat)} · “${a.desc}”` : ''; } });
document.addEventListener('click', ev => {
  const m = ev.target.closest('#td2Mic'); if (!m || !SR) return; const i = $('#td2QaIn'), r = new SR(); r.lang = 'en-IN'; r.interimResults = false; r.maxAlternatives = 1; m.classList.add('on');
  r.onresult = e => { i.value = e.results[0][0].transcript; i.dispatchEvent(new Event('input', {bubbles: true})); submitQA(); };
  r.onerror = e => T.toast(e.error === 'not-allowed' ? 'Microphone permission was denied' : 'Couldn’t hear that — try again (voice needs internet)');
  r.onend = () => m.classList.remove('on'); try { r.start(); } catch(_) {}
});

/* ================= TRIP RECAP IMAGE ================= */
const rv = T.ov('td2Recap', 'Trip recap'); let cv = null;
const F = (w, s) => `${w} ${s}px Outfit, Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
function wrap(g, text, x, y, maxW, lh, maxLines){ const words = String(text).split(' '); let line = '', n = 0; for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; if (++n >= maxLines - 1) { line = words.slice(words.indexOf(w)).join(' '); break; } } else line = t; } while (g.measureText(line).width > maxW && line.length > 3) line = line.slice(0, -2); g.fillText(line, x, y); return y; }
function rr(g, x, y, w, h, r){ g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function draw(t){
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), s = T.stats(t);
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#1f5e4a'); bg.addColorStop(.55, '#2A6F8E'); bg.addColorStop(1, '#143a30'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,.07)'; g.beginPath(); g.arc(950, 150, 270, 0, 7); g.fill(); g.beginPath(); g.arc(90, 1200, 340, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.globalAlpha = .85; g.font = F(700, 34); g.fillText('TRIPLEDGER  ·  TRIP RECAP', 80, 120); g.globalAlpha = 1;
  g.font = F(800, 92); const y1 = wrap(g, t.name, 80, 290, 920, 104, 2);
  g.globalAlpha = .92; g.font = F(600, 46); g.fillText(`${t.from}  →  ${t.to}`, 80, y1 + 84); g.globalAlpha = .7; g.font = F(500, 34); g.fillText(t.startDate ? t.startDate + (t.endDate ? '  to  ' + t.endDate : '') : '', 80, y1 + 140); g.globalAlpha = 1;
  const cards = [['Spent', T.money(s.total)], ['Days', String(s.days)], ['Per day', T.money(s.total / s.days)], ['Expenses', String(s.count)]];
  cards.forEach(([l, v], i) => { const x = 80 + (i % 2) * 480, y = 560 + Math.floor(i / 2) * 210; g.fillStyle = 'rgba(255,255,255,.14)'; rr(g, x, y, 440, 180, 28); g.fill(); g.fillStyle = '#fff'; g.font = F(800, 72); g.fillText(v, x + 32, y + 100); g.globalAlpha = .75; g.font = F(500, 30); g.fillText(l, x + 32, y + 145); g.globalAlpha = 1; });
  const d = tripDiary(t.id).length, m = tripMemories(t.id).length; if (d || m) { g.globalAlpha = .85; g.font = F(500, 32); g.fillText(`${d} diary entr${d === 1 ? 'y' : 'ies'}  ·  ${m} memor${m === 1 ? 'y' : 'ies'}`, 80, 1010); g.globalAlpha = 1; }
  const top = Object.entries(s.by).sort((a, b) => b[1] - a[1]).slice(0, 3); if (top.length) { g.font = F(700, 34); g.fillText('Where it went', 80, 1080);
    top.forEach(([k, v], i) => { const y = 1120 + i * 62, w = Math.max(24, 640 * v / top[0][1]); g.fillStyle = 'rgba(255,255,255,.18)'; rr(g, 80, y, 640, 18, 9); g.fill(); g.fillStyle = '#fff'; rr(g, 80, y, w, 18, 9); g.fill(); g.font = F(500, 28); g.fillText(T.catLabel(k), 740, y + 18); g.textAlign = 'right'; g.fillText(T.money(v), 1000, y + 18); g.textAlign = 'left'; }); }
  g.globalAlpha = .7; g.font = F(600, 30); g.fillText('Made with Tripledger', 80, 1322); g.globalAlpha = 1; return c;
}
async function recapRender(id){
  const trips = state.trips, t = trips.find(x => x.id === id) || T.trip(), el = rv.el;
  if (!t) { el.innerHTML = T.head('Trip recap') + '<div class="td2-xbody"><div class="td2-xin td2-empty"><b>No trips yet</b><p class="td2-note">Start a trip, log a few expenses, then come back.</p></div></div>'; return; }
  try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 800))]); } catch(_) {}
  cv = draw(t);
  el.innerHTML = T.head('Trip recap', 'A shareable picture of your trip') + `<div class="td2-xbody"><div class="td2-xin" style="max-width:520px"><label class="td2-note" for="td2Rt">Trip</label><select class="td2-in" id="td2Rt">${trips.map(x => `<option value="${T.esc(x.id)}"${x.id === t.id ? ' selected' : ''}>${T.esc(x.name)}</option>`).join('')}</select>
    <img class="td2-recapimg" alt="Preview of the recap image for ${T.esc(t.name)}" src="${cv.toDataURL('image/png')}"><div class="td2-row" style="margin-top:12px"><button class="td2-btn pri" data-r="dl">Download image</button><button class="td2-btn" data-r="share">Share</button></div><p class="td2-note">On a phone you can also press and hold the picture to save it.</p></div></div>`;
}
rv.el.addEventListener('click', ev => {
  const x = ev.target.closest('[data-x],[data-r]'); if (!x) return; if (x.dataset.x) return rv.close(); if (!cv) return;
  const name = ($('#td2Rt') ? $('#td2Rt').selectedOptions[0].textContent : 'trip').replace(/[^\w]+/g, '-').toLowerCase();
  cv.toBlob(b => { if (!b) return T.toast('Couldn’t create the image');
    if (x.dataset.r === 'dl') { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `tripledger-${name}.png`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
    else { const f = new File([b], `tripledger-${name}.png`, {type: 'image/png'}); if (navigator.canShare && navigator.canShare({files: [f]})) navigator.share({files: [f], title: 'My trip on Tripledger'}).catch(() => {}); else T.toast('Sharing pictures isn’t supported here — use Download'); } });
});
rv.el.addEventListener('change', ev => { if (ev.target.id === 'td2Rt') recapRender(ev.target.value); });

/* ================= COMPLETE BACKUP ================= */
/* Extends the app's existing backup: adds packing + all Tripledger 2.0 data, and skips duplicates on restore. */
const KEYS = ['td2_wish', 'td2_idcard', 'td2_sos_msg', 'td2_checkins', 'td2_split', 'td2_from', 'td2_ai_share'];
const _build = window.buildExportPayload;
window.buildExportPayload = function(){ const o = _build.apply(this, arguments); o.packingItems = state.packingItems; o.td2 = {}; KEYS.forEach(k => { const v = T.get(k, undefined); if (v !== undefined) o.td2[k] = v; }); return o; };
let pend = null;
document.addEventListener('change', ev => { if (ev.target.id !== 'importDataInput') return; pend = null; const f = ev.target.files && ev.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { pend = JSON.parse(r.result); } catch(_) { pend = null; } }; r.readAsText(f); }, true);
const dedupe = a => { const seen = new Set(); return a.filter(x => { const k = x && x.id; if (k == null) return true; if (seen.has(k)) return false; seen.add(k); return true; }); };
function finishImport(d){
  ['trips', 'expenses', 'diary', 'memories', 'cards', 'emergencyContacts'].forEach(k => { state[k] = dedupe(state[k]); });
  if (d && Array.isArray(d.packingItems)) { const have = new Set(state.packingItems.map(p => p.name.toLowerCase())); d.packingItems.forEach(p => { if (p && p.name && !have.has(p.name.toLowerCase())) state.packingItems.push(p); }); persistPacking(); }
  if (d && d.td2) { const t2 = d.td2;
    if (Array.isArray(t2.td2_wish)) T.set('td2_wish', [...new Set(T.get('td2_wish', []).concat(t2.td2_wish))]);
    if (t2.td2_split) { const mine = T.get('td2_split', {}); Object.keys(t2.td2_split).forEach(id => { if (!mine[id]) mine[id] = t2.td2_split[id]; }); T.set('td2_split', mine); }
    ['td2_idcard', 'td2_sos_msg', 'td2_from', 'td2_ai_share'].forEach(k => { if (t2[k] !== undefined && localStorage.getItem(k) == null) T.set(k, t2[k]); });
    if (t2.td2_checkins && !(T.get('td2_checkins', {}).history || []).length) T.set('td2_checkins', t2.td2_checkins); }
  persistTrips(); persist('td_expenses', state.expenses); persist('td_diary', state.diary); persist('td_memories', state.memories); persist('td_cards', state.cards); persistEmergency();
  try { renderAll(); } catch(_) {} if (T.home) T.home.render();
}
const _confirm = window.confirmThen;
window.confirmThen = function(msg, fn){ if (typeof msg === 'string' && msg.indexOf('Import this backup?') === 0) return _confirm.call(this, msg.replace('merged with', 'merged (duplicates skipped) with'), function(){ fn(); finishImport(pend); }); return _confirm.apply(this, arguments); };
function backupNudge(){
  if (!state.trips.length) return ''; const ago = state.lastBackupAt ? Math.floor((Date.now() - parseInt(state.lastBackupAt, 10)) / 864e5) : null; if (ago != null && ago < 14) return '';
  return `<p class="td2-note td2-nudge">${ago == null ? 'You haven’t backed up yet.' : 'Your last backup was ' + ago + ' days ago.'} Save a copy so your trips survive a phone change. <button class="td2-link" data-hact="backup">Back up now</button></p>`;
}
T.tools = {quickAddHtml, backupNudge, recap: async id => { await recapRender(id); rv.open(); }, parse};
})();
