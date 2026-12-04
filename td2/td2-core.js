/* Tripledger 2.0 — shared core: storage, trip context, formatting. Reuses globals from index.html (state, persist, showToast…). */
(function(){
const T = window.TD2 = {};
T.esc = s => escapeHtml(String(s == null ? '' : s));
T.get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch(e){ return d; } };
T.set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch(e){ showToast('Could not save — storage is full or blocked'); return false; } };
T.uid = p => p + '_' + Date.now() + '_' + Math.random().toString(36).slice(2,6);
T.toast = m => showToast(m);
T.trip = () => getActiveTrip();
T.money = n => curByCode(state.currency).symbol + Math.round(n || 0).toLocaleString('en-IN');
T.time = ts => new Date(ts).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
T.when = ts => new Date(ts).toLocaleString([], {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'});
T.catLabel = id => (state.categories.find(c => c.id === id) || {}).label || id;
T.tel = p => 'tel:' + String(p).replace(/[^\d+]/g, '');
T.validPhone = p => /^\+?[\d\s()-]{7,16}$/.test(String(p).trim());
T.copy = async txt => {
  try { await navigator.clipboard.writeText(txt); T.toast('Copied'); }
  catch(e){ const a = document.createElement('textarea'); a.value = txt; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select();
    try { document.execCommand('copy'); T.toast('Copied'); } catch(_) { T.toast('Copy failed'); } a.remove(); }
};
/* Opens the share sheet / messaging app. Nothing is sent until the person presses send themselves. */
T.share = async (text, phone) => {
  if (navigator.share) { try { await navigator.share({text}); return; } catch(e){ if (e && e.name === 'AbortError') return; } }
  location.href = 'sms:' + (phone ? String(phone).replace(/[^\d+]/g, '') : '') + '?body=' + encodeURIComponent(text);
};
/* Every figure comes from stored expense records — never from the AI. */
T.stats = trip => {
  const ex = tripExpenses(trip.id), by = {};
  let total = 0; ex.forEach(e => { const a = +e.amount || 0; total += a; by[e.category] = (by[e.category] || 0) + a; });
  const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0] || null;
  const start = trip.startDate ? new Date(trip.startDate).getTime() : (ex.length ? Math.min(...ex.map(e => e.ts)) : Date.now());
  const end = trip.endDate ? new Date(trip.endDate).getTime() + 86400000 : Date.now();
  const days = Math.max(1, Math.round((end - start) / 86400000));
  const elapsed = Math.min(days, Math.max(1, Math.ceil((Date.now() - start) / 86400000)));
  const avg = total / elapsed;
  return {count: ex.length, total, by, top, days, elapsed, avg, projected: Math.max(total, avg * days), remaining: trip.budget ? trip.budget - total : null};
};
/* Full-screen overlay helper (same look as Explore). Escape closes the top-most one. */
const OVS = [];
T.ov = (id, label) => {
  const o = {}, e = document.getElementById(id) || document.createElement('div');
  if (!e.id) { e.id = id; e.className = 'td2-explore'; e.hidden = true; e.tabIndex = -1; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', label); (document.getElementById('app') || document.body).append(e); }
  o.el = e; o.open = () => { e.hidden = false; requestAnimationFrame(() => e.classList.add('open')); e.focus({preventScroll: true}); };
  o.close = () => { e.classList.remove('open'); setTimeout(() => { e.hidden = true; }, 230); }; OVS.push(o); return o;
};
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') { const o = OVS.slice().reverse().find(x => !x.el.hidden); if (o) o.close(); } });
T.head = (title, sub) => `<div class="td2-xhead"><button class="td2-icon" data-x="close" aria-label="Close">${'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'}</button><div style="flex:1;min-width:0"><b class="td2-ptitle">${T.esc(title)}</b>${sub ? `<div class="td2-note" style="margin:0">${T.esc(sub)}</div>` : ''}</div></div>`;
T.go = tab => switchTab(tab);
})();
