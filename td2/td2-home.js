/* Tripledger 2.0 — Home insights card ("today's pulse"), built only from your saved trip and expense records. */
(function(){
const T = window.TD2, $ = (s, r) => (r || document).querySelector(s);
const nm = () => state.profile && state.profile.name && state.profile.name !== 'Your name' ? state.profile.name.split(' ')[0] : '';
const hi = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
const strip = () => (T.places ? T.places.strip() : '');
const tile = (l, v) => `<div class="td2-tile"><small>${l}</small><b>${v}</b></div>`;
function render(){
  const v = $('#view-home'); if (!v) return;
  let el = $('#td2Home'); if (!el) { el = document.createElement('div'); el.id = 'td2Home'; el.className = 'td2-home'; }
  const t = T.trip(), I = (T.ai && T.ai.ICO) || {};
  if (state.viewingTripId) { el.remove(); return; }
  const hello = `<div class="td2-hello">${hi()}${nm() ? ', ' + T.esc(nm()) : ''}</div>`;
  if (!t) {
    const nt = $('#noTripState'); if (nt) nt.after(el); else v.append(el);
    el.innerHTML = `<div class="td2-card">${hello}<p class="td2-note" style="margin:2px 0 12px">Let Trek AI help you get started.</p><div class="td2-ideas">${[['plan', 'Plan a trip', 'open'], ['budget', 'Split a budget', 'open'], ['guide', 'Explore places', 'explore']].map(([k, l, a]) => `<button class="td2-idea" data-hact="${a}" data-k="${k}"><span class="ic">${I[k] || ''}</span>${l}</button>`).join('')}</div></div>${strip()}`;
    return;
  }
  const at = $('#activeTripState'); if (at) at.prepend(el); else v.prepend(el);
  const s = T.stats(t), left = t.endDate ? Math.max(1, Math.ceil((new Date(t.endDate).getTime() + 864e5 - Date.now()) / 864e5)) : 0;
  const safe = t.budget && left ? Math.max(0, (t.budget - s.total) / left) : null, gap = t.budget ? s.projected - t.budget : 0;
  const line = !t.budget ? 'Add a budget to this trip to see your safe daily spend and whether you’re on track.' : !s.count ? 'Log your first expense and I’ll start tracking your pace.'
    : gap <= 0 ? `On track — at this pace you’ll finish about ${T.money(-gap)} under budget.` : `Heads up — at this pace you’ll go about ${T.money(gap)} over budget${left ? `. Trimming ${T.money(gap / left)} a day keeps you on budget` : ''}.`;
  el.innerHTML = `<div class="td2-card">${hello}${T.tools ? T.tools.quickAddHtml() : ''}<div class="td2-tiles td2-tiles3">${safe != null ? tile('Safe per day', T.money(safe)) : tile('Daily average', T.money(s.avg))}${tile('Projected total', s.count ? '~' + T.money(s.projected) : '—')}${tile('Days left', left || '—')}</div>` +
    `<p class="td2-note td2-insight${t.budget && s.count && gap > 0 ? ' warn' : ''}">${line}</p>${T.tools ? T.tools.backupNudge() : ''}<div class="td2-row" style="margin-top:10px"><button class="td2-btn pri" data-hact="open" data-run="spend">Analyse spending</button><button class="td2-btn" data-hact="open">Ask Trek AI</button><button class="td2-btn" data-hact="open" data-k="pack">Pack smart</button></div><div class="td2-tools">${[['split', 'Split bills', '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M15 14.5c3 0 6 1.7 6 5"/>'], ['plan', 'Trip plan', '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'], ['recap', 'Trip recap', '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>']].map(([a, l, ic]) => `<button class="td2-idea" data-hact="${a}"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic}</svg></span>${l}</button>`).join('')}</div></div>${strip()}`;
}
document.addEventListener('click', ev => { const b = ev.target.closest('#td2Home [data-hact]'); if (!b) return; const a = b.dataset.hact; if (a === 'explore' && T.places) T.places.open(); else if (a === 'split' && T.split) T.split.open(); else if (a === 'plan' && T.plan) T.plan.open(); else if (a === 'recap' && T.tools) T.tools.recap(); else if (a === 'backup') { const b = document.getElementById('exportDataBtn'); if (b) b.click(); setTimeout(render, 700); } else if (a === 'place' && T.places) T.places.open({id: b.dataset.id}); else if (T.ai) T.ai.open({panel: b.dataset.k || null, run: b.dataset.run || null}); });
let tm; const sched = () => { clearTimeout(tm); tm = setTimeout(() => { try { render(); } catch(e){} }, 60); };
const wrap = n => { const f = window[n]; if (typeof f === 'function') window[n] = function(){ const r = f.apply(this, arguments); sched(); return r; }; };
['persist', 'renderHomeShell', 'renderAll'].forEach(wrap);
const _sw = window.switchTab; window.switchTab = function(t){ _sw(t); if (t === 'home') sched(); };
render(); sched();
T.home = {render};
})();
