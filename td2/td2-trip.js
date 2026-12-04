/* Tripledger 2.0 — Split bills + Trip planner. Frontend-only: data stays on this device (and travels with Backup). */
(function(){
const T = window.TD2, $ = (s, r) => (r || document).querySelector(s);
const sym = () => curByCode(state.currency).symbol, P = x => Math.round((+x || 0) * 100);
const rs = p => sym() + (p / 100).toLocaleString('en-IN', {minimumFractionDigits: p % 100 ? 2 : 0, maximumFractionDigits: 2});
const me = () => state.profile && state.profile.name && state.profile.name !== 'Your name' ? state.profile.name.split(' ')[0] : 'Me';

/* ================= SPLIT BILLS ================= */
const sv = T.ov('td2Split', 'Split bills');
const sall = () => T.get('td2_split', {});
function scur(){ const t = T.trip(); if (!t) return null; const a = sall(); if (!a[t.id]) a[t.id] = {members: [{id: 'm0', name: me(), upi: ''}], items: []}; return {t, a, d: a[t.id]}; }
function shares(it){ const k = it.among.length, tot = P(it.amount), base = Math.floor(tot / k), rem = tot - base * k, o = {}; it.among.forEach((m, i) => o[m] = base + (i < rem ? 1 : 0)); return o; }
function balances(d){ const b = {}; d.members.forEach(m => b[m.id] = 0); d.items.forEach(it => { if (b[it.paidBy] != null) b[it.paidBy] += P(it.amount); const s = shares(it); Object.keys(s).forEach(m => { if (b[m] != null) b[m] -= s[m]; }); }); return b; }
function settle(b){ const cr = [], db = []; Object.keys(b).forEach(k => { if (b[k] > 0) cr.push([k, b[k]]); else if (b[k] < 0) db.push([k, -b[k]]); }); cr.sort((x, y) => y[1] - x[1]); db.sort((x, y) => y[1] - x[1]);
  const tx = []; let i = 0, j = 0; while (i < cr.length && j < db.length) { const a = Math.min(cr[i][1], db[j][1]); tx.push({from: db[j][0], to: cr[i][0], amt: a}); cr[i][1] -= a; db[j][1] -= a; if (!cr[i][1]) i++; if (!db[j][1]) j++; } return tx; }
function sRender(){
  const c = scur(), el = sv.el; if (!c) { el.innerHTML = T.head('Split bills') + '<div class="td2-xbody"><div class="td2-xin td2-empty"><b>Start a trip first</b><p class="td2-note">Split bills works on your active trip.</p></div></div>'; return; }
  const {t, d} = c, nm = id => (d.members.find(m => m.id === id) || {name: '?'}).name, bal = balances(d), tx = settle(bal);
  const inr = state.currency === 'INR';
  el.innerHTML = T.head('Split bills', t.name) + `<div class="td2-xbody"><div class="td2-xin">
  <div class="td2-card"><h3>Who’s in?</h3><ul class="td2-ul">${d.members.map(m => `<li class="td2-li"><b>${T.esc(m.name)}</b><div class="td2-row"><input class="td2-in td2-upi" data-m="${m.id}" placeholder="UPI ID (optional)" value="${T.esc(m.upi || '')}" aria-label="UPI ID for ${T.esc(m.name)}" style="width:190px"><button class="td2-btn" data-s="rmm" data-m="${m.id}" aria-label="Remove ${T.esc(m.name)}">Remove</button></div></li>`).join('')}</ul>
    <form id="td2SM" class="td2-row"><input class="td2-in" id="td2Mn" placeholder="Add a friend’s name" maxlength="24" style="flex:1" aria-label="Friend’s name"><button class="td2-btn pri" type="submit">Add</button></form></div>
  <div class="td2-card"><h3>Add a shared expense</h3><form id="td2SE" novalidate><div class="td2-grid"><div><label class="td2-note" for="td2Sd">What for</label><input class="td2-in" id="td2Sd" maxlength="40" placeholder="Dinner, cab, room…"></div><div><label class="td2-note" for="td2Sa">Amount (${sym()})</label><input class="td2-in" id="td2Sa" type="number" min="0" step="0.01" inputmode="decimal"></div><div><label class="td2-note" for="td2Sp">Paid by</label><select class="td2-in" id="td2Sp">${d.members.map(m => `<option value="${m.id}">${T.esc(m.name)}</option>`).join('')}</select></div></div>
    <p class="td2-note">Split between</p><div class="td2-row">${d.members.map(m => `<label class="td2-chk"><input type="checkbox" class="td2-among" value="${m.id}" checked> ${T.esc(m.name)}</label>`).join('')}</div><p class="td2-note td2-bad" id="td2Se" role="alert"></p>
    <div class="td2-row"><button class="td2-btn pri" type="submit">Add expense</button><button class="td2-btn" type="button" data-s="imp">Import trip expenses</button></div><p class="td2-note">Import copies this trip’s logged expenses into the split, paid by the person selected above and shared equally.</p></form></div>
  <div class="td2-card"><h3>Expenses (${d.items.length})</h3>${d.items.length ? `<ul class="td2-ul">${d.items.slice().reverse().map(it => `<li class="td2-li"><div><b>${T.esc(it.desc)}</b> <span class="td2-note">${rs(P(it.amount))}</span><div class="td2-note" style="margin:0">Paid by ${T.esc(nm(it.paidBy))} · split ${it.among.length} way${it.among.length > 1 ? 's' : ''}</div></div><button class="td2-btn" data-s="rmi" data-i="${it.id}" aria-label="Delete ${T.esc(it.desc)}">Delete</button></li>`).join('')}</ul>` : '<p class="td2-note">Nothing yet — add one above.</p>'}</div>
  <div class="td2-card"><h3>Balances</h3><ul class="td2-ul">${d.members.map(m => `<li class="td2-li"><span>${T.esc(m.name)}</span><b class="${bal[m.id] > 0 ? 'td2-pos' : bal[m.id] < 0 ? 'td2-neg' : ''}">${bal[m.id] > 0 ? 'gets back ' + rs(bal[m.id]) : bal[m.id] < 0 ? 'owes ' + rs(-bal[m.id]) : 'settled'}</b></li>`).join('')}</ul>
    <h3 style="margin-top:12px">Settle up</h3>${tx.length ? `<ul class="td2-ul">${tx.map((x, i) => { const to = d.members.find(m => m.id === x.to), link = inr && to.upi ? `upi://pay?pa=${encodeURIComponent(to.upi)}&pn=${encodeURIComponent(to.name)}&am=${(x.amt / 100).toFixed(2)}&cu=INR&tn=${encodeURIComponent('Tripledger split')}` : '';
      return `<li class="td2-li"><span><b>${T.esc(nm(x.from))}</b> pays <b>${T.esc(nm(x.to))}</b> ${rs(x.amt)}</span>${link ? `<a class="td2-btn td2-a pri" href="${link}">Pay via UPI</a>` : `<span class="td2-note">${inr ? 'Add ' + T.esc(to.name) + '’s UPI ID to pay from here' : 'UPI works with INR'}</span>`}</li>`; }).join('')}</ul><div class="td2-row"><button class="td2-btn" data-s="share">Share summary</button></div>` : '<p class="td2-note">Everyone is settled up.</p>'}
    <p class="td2-note">Opening a UPI link launches your UPI app on a phone. Always confirm the name and amount there before paying.</p></div></div></div>`;
}
const sOpen = () => { sRender(); sv.open(); };
function sSave(c){ T.set('td2_split', c.a); }
sv.el.addEventListener('click', ev => {
  const x = ev.target.closest('[data-x],[data-s]'); if (!x) return; if (x.dataset.x) return sv.close();
  const c = scur(); if (!c) return; const d = c.d, a = x.dataset.s;
  if (a === 'rmm') { const id = x.dataset.m; if (d.members.length < 2) return T.toast('Keep at least one person'); if (d.items.some(i => i.paidBy === id || i.among.includes(id))) return T.toast('Delete their expenses first'); d.members = d.members.filter(m => m.id !== id); sSave(c); sRender(); }
  else if (a === 'rmi') { d.items = d.items.filter(i => i.id !== x.dataset.i); sSave(c); sRender(); }
  else if (a === 'imp') { const payer = $('#td2Sp').value, have = new Set(d.items.map(i => i.src)); let n = 0; tripExpenses(c.t.id).forEach(e => { if (!have.has(e.id) && +e.amount > 0) { d.items.push({id: T.uid('si'), src: e.id, desc: String(e.desc || T.catLabel(e.category)).slice(0, 40), amount: +e.amount, paidBy: payer, among: d.members.map(m => m.id), ts: e.ts}); n++; } }); sSave(c); sRender(); T.toast(n ? n + ' expense' + (n > 1 ? 's' : '') + ' imported' : 'Nothing new to import'); }
  else if (a === 'share') { const bal = balances(d), tx = settle(bal), nm = id => d.members.find(m => m.id === id).name; T.share(`Tripledger split — ${c.t.name}\n` + (tx.length ? tx.map(t => `${nm(t.from)} pays ${nm(t.to)} ${rs(t.amt)}`).join('\n') : 'Everyone is settled up.')); }
});
sv.el.addEventListener('change', ev => { if (ev.target.classList.contains('td2-upi')) { const c = scur(); if (!c) return; const m = c.d.members.find(x => x.id === ev.target.dataset.m), v = ev.target.value.trim(); if (v && !/^[\w.\-]{2,}@[A-Za-z]{2,}$/.test(v)) { T.toast('That doesn’t look like a UPI ID (name@bank)'); ev.target.value = m.upi || ''; return; } m.upi = v; sSave(c); sRender(); } });
sv.el.addEventListener('submit', ev => {
  ev.preventDefault(); const c = scur(); if (!c) return; const d = c.d;
  if (ev.target.id === 'td2SM') { const n = $('#td2Mn').value.trim(); if (!n) return; if (d.members.length >= 12) return T.toast('Up to 12 people'); if (d.members.some(m => m.name.toLowerCase() === n.toLowerCase())) return T.toast('That name is already in'); d.members.push({id: T.uid('m'), name: n, upi: ''}); sSave(c); sRender(); }
  else { const desc = $('#td2Sd').value.trim(), amt = +$('#td2Sa').value, among = [...sv.el.querySelectorAll('.td2-among:checked')].map(i => i.value), er = $('#td2Se');
    if (!desc) return er.textContent = 'Say what it was for.'; if (!(amt > 0)) return er.textContent = 'Enter an amount above zero.'; if (!among.length) return er.textContent = 'Pick at least one person to split between.';
    d.items.push({id: T.uid('si'), desc, amount: amt, paidBy: $('#td2Sp').value, among, ts: Date.now()}); sSave(c); sRender(); T.toast('Expense added'); }
});

/* ================= TRIP PLANNER ================= */
const pv = T.ov('td2Plan', 'Trip plan');
const pl = t => { if (!t.plan || !Array.isArray(t.plan.days)) { const n = t.startDate && t.endDate ? Math.min(14, Math.max(1, Math.round((new Date(t.endDate) - new Date(t.startDate)) / 864e5) + 1)) : 3; t.plan = {days: Array.from({length: n}, () => ({items: []}))}; } return t.plan; };
const placeOf = it => it.pid && T.places ? T.places.byId(it.pid) : null;
const hop = (a, b) => { const pa = placeOf(a), pb = placeOf(b); if (!pa || !pb) return 0; return pa.district === pb.district ? 0 : (getDistance(pa.district, pb.district) || 0); };
const dayKm = day => day.items.reduce((s, it, i) => s + (i ? hop(day.items[i - 1], it) : 0), 0);
function pRender(){
  const t = T.trip(), el = pv.el; if (!t) { el.innerHTML = T.head('Trip plan') + '<div class="td2-xbody"><div class="td2-xin td2-empty"><b>Start a trip first</b><p class="td2-note">The planner works on your active trip.</p></div></div>'; return; }
  const plan = pl(t), names = T.places ? T.places.all.map(p => `<option value="${T.esc(p.name)}">`).join('') : '';
  el.innerHTML = T.head('Trip plan', t.name) + `<div class="td2-xbody"><div class="td2-xin"><datalist id="td2PL">${names}</datalist>
  <div class="td2-row" style="margin-bottom:12px"><button class="td2-btn" data-p="dm" aria-label="Remove a day">− Day</button><b>${plan.days.length} day${plan.days.length > 1 ? 's' : ''}</b><button class="td2-btn" data-p="dp" aria-label="Add a day">+ Day</button><button class="td2-btn" data-p="ai"${t.itinerary ? '' : ' disabled'}>Import Trek AI itinerary</button><button class="td2-btn" data-p="saved">Add saved places</button><button class="td2-btn" data-p="copy">Share plan</button><button class="td2-btn" data-p="clear">Clear</button></div>
  ${plan.days.map((day, di) => { const km = dayKm(day); return `<div class="td2-card"><div class="td2-row" style="justify-content:space-between"><h3 style="margin:0">Day ${di + 1}</h3><span class="td2-note" style="margin:0">${day.items.length} stop${day.items.length === 1 ? '' : 's'}${km ? ' · ~' + km + ' km between districts' : ''}</span></div>
    ${day.items.length ? `<ol class="td2-stops">${day.items.map((it, ii) => { const p = placeOf(it); return `<li><div style="flex:1;min-width:0"><b>${T.esc(p ? p.name : it.text)}</b>${p ? `<div class="td2-note" style="margin:0">${T.esc(p.district)}${ii ? hopTxt(day.items[ii - 1], it) : ''}</div>` : ''}</div><div class="td2-row" style="flex-wrap:nowrap"><button class="td2-sm" data-p="up" data-d="${di}" data-i="${ii}" aria-label="Move up"${ii ? '' : ' disabled'}>↑</button><button class="td2-sm" data-p="dn" data-d="${di}" data-i="${ii}" aria-label="Move down"${ii < day.items.length - 1 ? '' : ' disabled'}>↓</button><button class="td2-sm" data-p="rm" data-d="${di}" data-i="${ii}" aria-label="Remove stop">✕</button></div></li>`; }).join('')}</ol>` : '<p class="td2-note">No stops yet.</p>'}
    <form class="td2-addstop td2-row" data-d="${di}" style="flex-wrap:nowrap"><input class="td2-in" list="td2PL" placeholder="Add a place or a note" maxlength="60" style="flex:1" aria-label="Add a stop to day ${di + 1}"><button class="td2-btn pri" type="submit">Add</button></form></div>`; }).join('')}
  <p class="td2-note">Distances are rough district-to-district road estimates, not turn-by-turn routes. Check timings and access locally.</p></div></div>`;
}
const hopTxt = (a, b) => { const pa = placeOf(a), pb = placeOf(b); if (!pa || !pb) return ''; const k = hop(a, b); return pa.district === pb.district ? ' · same district as previous' : k ? ` · ~${k} km from previous` : ''; };
const pSave = () => { persistTrips(); pRender(); };
const planText = t => { const p = pl(t); return `Trip plan — ${t.name}\n` + p.days.map((d, i) => `Day ${i + 1}: ` + (d.items.length ? d.items.map(it => (placeOf(it) || {name: it.text}).name).join(' → ') : '—')).join('\n'); };
pv.el.addEventListener('click', ev => {
  const x = ev.target.closest('[data-x],[data-p]'); if (!x) return; if (x.dataset.x) return pv.close(); const t = T.trip(); if (!t) return; const plan = pl(t), a = x.dataset.p, d = +x.dataset.d, i = +x.dataset.i;
  if (a === 'dp') { if (plan.days.length >= 14) return T.toast('Up to 14 days'); plan.days.push({items: []}); pSave(); }
  else if (a === 'dm') { if (plan.days.length < 2) return; const last = plan.days[plan.days.length - 1]; if (last.items.length && !confirm('Remove the last day and its stops?')) return; plan.days.pop(); pSave(); }
  else if (a === 'up' || a === 'dn') { const arr = plan.days[d].items, j = a === 'up' ? i - 1 : i + 1; [arr[i], arr[j]] = [arr[j], arr[i]]; pSave(); }
  else if (a === 'rm') { plan.days[d].items.splice(i, 1); pSave(); }
  else if (a === 'clear') { if (confirm('Clear every stop in this plan?')) { plan.days.forEach(x => x.items = []); pSave(); } }
  else if (a === 'copy') T.share(planText(t));
  else if (a === 'ai') { const days = (t.itinerary && t.itinerary.days) || []; while (plan.days.length < Math.min(14, days.length)) plan.days.push({items: []}); let n = 0; days.slice(0, 14).forEach((dd, k) => (dd.items || []).forEach(s => { plan.days[k].items.push({text: String(s).slice(0, 60)}); n++; })); pSave(); T.toast(n + ' stops imported'); }
  else if (a === 'saved') { const ids = T.get('td2_wish', []), used = new Set(plan.days.flatMap(x => x.items.map(i => i.pid))), list = ids.filter(id => !used.has(id) && T.places && T.places.byId(id)).map(id => T.places.byId(id)).sort((p, q) => DISTRICTS.indexOf(p.district) - DISTRICTS.indexOf(q.district));
    if (!list.length) return T.toast(ids.length ? 'Saved places are already in the plan' : 'Save places in Explore first (tap the heart)'); const per = Math.ceil(list.length / plan.days.length); list.forEach((p, k) => plan.days[Math.min(plan.days.length - 1, Math.floor(k / per))].items.push({pid: p.id})); pSave(); T.toast(list.length + ' places added'); }
});
pv.el.addEventListener('submit', ev => { const f = ev.target.closest('.td2-addstop'); if (!f) return; ev.preventDefault(); const v = f.querySelector('input').value.trim(); if (!v) return; const t = T.trip(); if (!t) return; const plan = pl(t), p = T.places ? T.places.all.find(x => x.name.toLowerCase() === v.toLowerCase()) : null; plan.days[+f.dataset.d].items.push(p ? {pid: p.id} : {text: v}); pSave(); });
const pOpen = () => { pRender(); pv.open(); };
T.plan = {open: pOpen, days: () => { const t = T.trip(); return t ? pl(t).days.length : 3; },
  add(pid, day){ const t = T.trip(); if (!t) return T.toast('Start a trip first, then add places to its plan'); const plan = pl(t), d = Math.min(Math.max(0, day || 0), plan.days.length - 1); if (plan.days.some(x => x.items.some(i => i.pid === pid))) return T.toast('Already in your plan'); plan.days[d].items.push({pid}); persistTrips(); T.toast('Added to Day ' + (d + 1)); } };
T.split = {open: sOpen};
})();
