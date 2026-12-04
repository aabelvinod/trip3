/* Tripledger 2.0 — Travel Safety Center. Everything here is stored on-device (works offline). Nothing is sent anywhere automatically. */
(function(){
const T = window.TD2, $ = (s, r) => (r || document).querySelector(s);
const CK = 'td2_checkins', CARD = 'td2_idcard', MSG = 'td2_sos_msg';
let loc = null, editId = null;
const DIAL = [['112', 'Emergency — police, fire, medical'], ['108', 'Ambulance (where available)'], ['100', 'Police'], ['101', 'Fire']];
const ci = () => T.get(CK, {next: null, history: []});
const primary = () => state.emergencyContacts.find(c => c.primary) || state.emergencyContacts[0] || null;
const defMsg = () => `Hi, it's ${state.profile && state.profile.name && state.profile.name !== 'Your name' ? state.profile.name : 'me'}. I'm travelling${T.trip() ? ' to ' + T.trip().to : ''}. Please check in on me if you don't hear back.`;
const mapsUrl = (la, ln) => `https://www.google.com/maps?q=${la},${ln}`;
const dtLocal = ts => { const d = new Date(ts - new Date().getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };

function tripText(base){
  const t = T.trip(), c = T.get(CARD, {}), m = base || defMsg(); if (!t) return m;
  return `${m}\nTrip: ${t.name} (${t.from} → ${t.to})${t.startDate ? ', ' + t.startDate + (t.endDate ? ' to ' + t.endDate : '') : ''}.${c.stay ? '\nStaying at: ' + c.stay : ''}`;
}
function locText(){ return loc ? `${defMsg()}\nMy location: ${mapsUrl(loc.lat, loc.lng)} (accuracy ±${Math.round(loc.acc)} m, ${T.when(loc.ts)})` : ''; }

function contactsHtml(){
  const list = state.emergencyContacts.map(c => `<li class="td2-li"><div style="flex:1;min-width:0"><b>${T.esc(c.name)}</b>${c.primary ? ' <span class="td2-pill ok">Primary</span>' : ''}<div class="td2-note">${T.esc(c.relation || '')} ${T.esc(c.phone)}</div></div>
    <div class="td2-row"><button class="td2-btn" data-act="call" data-id="${T.esc(c.id)}" aria-label="Call ${T.esc(c.name)}">Call</button><button class="td2-btn" data-act="edit" data-id="${T.esc(c.id)}">Edit</button>${c.primary ? '' : `<button class="td2-btn" data-act="prim" data-id="${T.esc(c.id)}">Make primary</button>`}<button class="td2-btn" data-act="del" data-id="${T.esc(c.id)}" aria-label="Delete ${T.esc(c.name)}">Delete</button></div></li>`).join('');
  const e = state.emergencyContacts.find(c => c.id === editId) || {};
  return (list ? `<ul class="td2-ul">${list}</ul>` : '<p class="td2-note">No trusted contacts yet. Add someone who should know where you are.</p>') +
    `<form id="td2CForm" novalidate><div class="td2-grid"><div><label class="td2-note" for="cn">Name</label><input class="td2-in" id="cn" value="${T.esc(e.name || '')}" autocomplete="off"></div><div><label class="td2-note" for="cp">Phone</label><input class="td2-in" id="cp" inputmode="tel" value="${T.esc(e.phone || '')}"></div></div>
    <label class="td2-note" for="cr">Relationship</label><input class="td2-in" id="cr" list="td2Rel" value="${T.esc(e.relation || '')}"><datalist id="td2Rel"><option>Parent</option><option>Sibling</option><option>Friend</option><option>Partner</option><option>Colleague</option></datalist>
    <p class="td2-note" id="cErr" role="alert" style="color:#C0392B"></p><button class="td2-btn pri" type="submit">${editId ? 'Save changes' : 'Add contact'}</button>${editId ? ' <button class="td2-btn" type="button" data-act="cancelEdit">Cancel</button>' : ''}</form>
    <label class="td2-note" for="cm" style="margin-top:12px;display:block">Emergency message (you choose when to send it)</label><textarea class="td2-in" id="cm" rows="3">${T.esc(T.get(MSG, defMsg()))}</textarea><div class="td2-row" style="margin-top:8px"><button class="td2-btn" data-act="saveMsg">Save message</button><button class="td2-btn" data-act="shareTrip">Share trip info</button></div>
    <p class="td2-note">Share opens your messaging app with the text filled in — nothing is sent until you press send. Tripledger never reads your address book.</p>`;
}
function checkinHtml(){
  const c = ci(), n = c.next;
  return (n ? `<p><b>Next check-in:</b> ${T.esc(T.when(n.ts))}${n.label ? ' — ' + T.esc(n.label) : ''}</p><div class="td2-row"><button class="td2-btn pri" data-act="safe">I’m safe</button><button class="td2-btn" data-act="cancelCi">Cancel reminder</button></div>` : '<p class="td2-note">No check-in scheduled.</p>') +
    `<form id="td2Ci" novalidate style="margin-top:10px"><div class="td2-grid"><div><label class="td2-note" for="cd">${n ? 'Reschedule to' : 'Check in at'}</label><input class="td2-in" type="datetime-local" id="cd" value="${dtLocal(Date.now() + 36e5)}"></div><div><label class="td2-note" for="cl">Label</label><input class="td2-in" id="cl" placeholder="e.g. Reached the hotel" maxlength="60"></div></div><p class="td2-note" id="ciErr" role="alert" style="color:#C0392B"></p><div class="td2-row"><button class="td2-btn pri" type="submit">${n ? 'Reschedule' : 'Set reminder'}</button><button class="td2-btn" type="button" data-act="notif">Enable notifications</button></div></form>
    <p class="td2-note">Reminders show inside Tripledger and as a notification while the app is open or recently backgrounded. A web app can’t guarantee alerts when fully closed. A missed check-in only asks you to confirm — it never alerts anyone for you.</p>` +
    (c.history.length ? `<details style="margin-top:8px"><summary class="td2-link">History (${c.history.length})</summary><ul class="td2-ul">${c.history.slice(-10).reverse().map(h => `<li class="td2-li"><span>${T.esc(h.label || 'Check-in')}</span><span class="td2-note">${T.esc(T.when(h.at))}${h.late ? ' · late' : ''}</span></li>`).join('')}</ul></details>` : '');
}
function cardHtml(){
  const c = T.get(CARD, {});
  const f = (id, l, v, tag) => `<div><label class="td2-note" for="${id}">${l}</label>${tag === 'ta' ? `<textarea class="td2-in" id="${id}" rows="2">${T.esc(v || '')}</textarea>` : `<input class="td2-in" id="${id}" value="${T.esc(v || '')}">`}</div>`;
  return `<p class="td2-note">All fields are optional. Saved only on this device.</p><form id="td2Card" novalidate><div class="td2-grid">${f('kn', 'Name', c.name)}${f('kb', 'Blood group', c.blood)}</div>${f('km', 'Medical information (allergies, conditions, medicines)', c.med, 'ta')}${f('ks', 'Accommodation address', c.stay, 'ta')}${f('ki', 'Emergency instructions', c.notes, 'ta')}<div class="td2-row" style="margin-top:8px"><button class="td2-btn pri" type="submit">Save card</button><button class="td2-btn" type="button" data-act="print">Print card</button></div></form>`;
}
function render(){
  const v = $('#view-safety'); if (!v) return; const t = T.trip(), c = T.get(CARD, {});
  v.innerHTML = `<h2 class="td2-h">Safety Center</h2><p class="td2-sub"><span class="td2-pill" id="td2Net"></span> Emergency numbers and service availability can vary by location.</p>
  <div class="td2-card td2-sos"><a class="td2-sosbtn" href="tel:112" aria-label="Call 112, the emergency number">Call 112</a><div class="td2-dial">${DIAL.slice(1).map(d => `<a class="td2-dbtn" href="tel:${d[0]}"><b>${d[0]}</b><span>${d[1]}</span></a>`).join('')}</div><p class="td2-note">Tapping opens your phone’s dialler. Nothing is dialled until you press call there.</p></div>
  <div class="td2-card"><h3>Active trip</h3>${t ? `<p><b>${T.esc(t.name)}</b><br><span class="td2-note">${T.esc(t.from)} → ${T.esc(t.to)}${t.startDate ? ' · ' + T.esc(t.startDate) : ''}</span></p>${c.stay ? `<p class="td2-note">Stay: ${T.esc(c.stay)}</p><a class="td2-btn" style="display:inline-flex;align-items:center" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.stay)}" target="_blank" rel="noopener">Open stay in Maps</a> ` : '<p class="td2-note">Add your accommodation in the emergency card below.</p>'}` : '<p class="td2-note">No active trip. Start one from Home to see it here.</p>'}<div class="td2-row" style="margin-top:8px"><button class="td2-btn" data-act="shareTrip">Share trip info</button><button class="td2-btn" data-act="ai">Ask the AI Assistant</button></div></div>
  <div class="td2-card"><h3>Trusted contacts</h3>${contactsHtml()}</div>
  <div class="td2-card"><h3>Current location</h3><p class="td2-note">Location is read once, only when you tap the button. It is never tracked in the background.</p><div class="td2-row"><button class="td2-btn pri" data-act="loc">Get my location</button></div><div id="td2Loc" aria-live="polite"></div></div>
  <div class="td2-card"><h3>Safety check-in</h3><div id="td2CiBox">${checkinHtml()}</div></div>
  <div class="td2-card"><h3>Emergency information card</h3>${cardHtml()}</div>
  <div class="td2-card"><h3>Offline access</h3><p class="td2-note">Your contacts, check-ins, trip details and emergency card are saved on this device and open without internet once Tripledger has loaded. Location sharing, messages and AI need a connection.</p>
  <details><summary class="td2-link">Basic safety steps</summary><ul class="td2-note"><li>Move to a well-lit, busy place if you feel unsafe.</li><li>Call 112 or the local emergency number.</li><li>Tell a trusted contact where you are.</li><li>Keep your ID and emergency card within reach.</li></ul></details></div>`;
  net(); renderLoc();
}
function renderLoc(){
  const o = $('#td2Loc'); if (!o || !loc) return;
  o.innerHTML = `<p><b>${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}</b><br><span class="td2-note">Accuracy ±${Math.round(loc.acc)} m · ${T.esc(T.when(loc.ts))}</span></p><div class="td2-row"><a class="td2-btn" style="display:inline-flex;align-items:center" href="${mapsUrl(loc.lat, loc.lng)}" target="_blank" rel="noopener">Open in Maps</a><button class="td2-btn" data-act="copyLoc">Copy</button><button class="td2-btn" data-act="shareLoc">Prepare message</button></div>`;
}
function net(){ const n = $('#td2Net'); if (n) { n.textContent = navigator.onLine ? 'Online' : 'Offline — saved info still available'; n.className = 'td2-pill ' + (navigator.onLine ? 'ok' : 'warn'); } }

/* ---------- check-in engine ---------- */
function due(){
  const c = ci(); let bar = $('#td2Due');
  if (!(c.next && Date.now() >= c.next.ts)) { if (bar) bar.remove(); return; }
  if (!bar) { bar = document.createElement('div'); bar.id = 'td2Due'; bar.setAttribute('role', 'alert'); ($('#app') || document.body).prepend(bar);
    try { if ('Notification' in window && Notification.permission === 'granted') new Notification('Tripledger check-in', {body: 'Please confirm you’re OK' + (c.next.label ? ' — ' + c.next.label : '')}); } catch(e){} }
  bar.innerHTML = `<span><b>Check-in due</b>${c.next.label ? ' — ' + T.esc(c.next.label) : ''}. Please confirm your status.</span><button class="td2-btn pri" data-act="safe">I’m safe</button><button class="td2-btn" data-act="open">Open</button>`;
}
function markSafe(){ const c = ci(); if (!c.next) return; c.history.push({label: c.next.label, planned: c.next.ts, at: Date.now(), late: Date.now() > c.next.ts + 6e4}); c.history = c.history.slice(-50); c.next = null; T.set(CK, c); T.toast('Marked safe'); due(); if ($('#view-safety.active')) $('#td2CiBox').innerHTML = checkinHtml(); }

/* ---------- print ---------- */
function print(){
  const c = T.get(CARD, {}), t = T.trip(), cs = state.emergencyContacts.slice().sort((a, b) => !!b.primary - !!a.primary).slice(0, 2), r = (l, v) => v ? `<tr><th>${l}</th><td>${T.esc(v).replace(/\n/g, '<br>')}</td></tr>` : '';
  const d = document.createElement('div'); d.id = 'td2Print';
  d.innerHTML = `<h1>Emergency information</h1><table>${r('Name', c.name || (state.profile && state.profile.name !== 'Your name' ? state.profile.name : ''))}${r('Blood group', c.blood)}${r('Medical', c.med)}${cs.map((x, i) => r(i ? 'Secondary contact' : 'Primary contact', `${x.name}${x.relation ? ' (' + x.relation + ')' : ''} — ${x.phone}`)).join('')}${t ? r('Trip', `${t.name}: ${t.from} → ${t.to}`) : ''}${r('Accommodation', c.stay)}${r('Instructions', c.notes)}${r('Emergency number', '112 (India) · Ambulance 108')}</table>`;
  document.body.appendChild(d); document.body.classList.add('td2-printing');
  const done = () => { d.remove(); document.body.classList.remove('td2-printing'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done); window.print(); setTimeout(done, 60000);
}

/* ---------- events ---------- */
document.addEventListener('click', ev => {
  const b = ev.target.closest('#view-safety [data-act], #td2Due [data-act]'); if (!b) return; const a = b.dataset.act, id = b.dataset.id, cs = state.emergencyContacts;
  if (a === 'call') { const c = cs.find(x => x.id === id); if (c && confirm(`Call ${c.name} on ${c.phone}?`)) location.href = T.tel(c.phone); }
  else if (a === 'edit') { editId = id; render(); $('#cn').focus(); }
  else if (a === 'cancelEdit') { editId = null; render(); }
  else if (a === 'prim') { cs.forEach(c => c.primary = c.id === id); persistEmergency(); render(); }
  else if (a === 'del') { const c = cs.find(x => x.id === id); if (c && confirm(`Delete ${c.name}?`)) { state.emergencyContacts = cs.filter(x => x.id !== id); persistEmergency(); render(); } }
  else if (a === 'saveMsg') { T.set(MSG, $('#cm').value.trim() || defMsg()); T.toast('Message saved'); }
  else if (a === 'shareTrip') { const p = primary(), box = $('#cm'); T.share(tripText((box && box.value.trim()) || T.get(MSG, defMsg())), p && p.phone); }
  else if (a === 'loc') {
    const o = $('#td2Loc'); if (!navigator.geolocation) { o.innerHTML = '<p class="td2-note" style="color:#C0392B">Location isn’t supported in this browser.</p>'; return; }
    o.innerHTML = '<p class="td2-note">Waiting for your device…</p>';
    navigator.geolocation.getCurrentPosition(p => { loc = {lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, ts: Date.now()}; renderLoc(); },
      e => { o.innerHTML = `<p class="td2-note" role="alert" style="color:#C0392B">${{1: 'Permission denied. Allow location for this site in your browser settings, then try again.', 2: 'Your device couldn’t find a position. Move somewhere with a clear sky view and retry.', 3: 'Timed out. Try again.'}[e.code] || 'Couldn’t get your location.'}</p>`; }, {enableHighAccuracy: true, timeout: 15000, maximumAge: 0});
  }
  else if (a === 'copyLoc') T.copy(locText());
  else if (a === 'shareLoc') { const p = primary(); T.share(locText(), p && p.phone); }
  else if (a === 'safe') markSafe();
  else if (a === 'cancelCi') { const c = ci(); c.next = null; T.set(CK, c); due(); render(); }
  else if (a === 'notif') { if (!('Notification' in window)) return T.toast('Notifications aren’t supported here'); Notification.requestPermission().then(r => T.toast(r === 'granted' ? 'Notifications on' : 'Notifications not allowed')); }
  else if (a === 'print') print();
  else if (a === 'ai') T.ai.open();
  else if (a === 'open') T.go('safety');
});
document.addEventListener('submit', ev => {
  const f = ev.target.id; if (!['td2CForm', 'td2Ci', 'td2Card'].includes(f)) return; ev.preventDefault();
  if (f === 'td2CForm') { const n = $('#cn').value.trim(), p = $('#cp').value.trim(), r = $('#cr').value.trim(), er = $('#cErr');
    if (!n) return er.textContent = 'Enter a name.'; if (!T.validPhone(p)) return er.textContent = 'Enter a valid phone number (7–15 digits, optional +).';
    if (editId) Object.assign(state.emergencyContacts.find(c => c.id === editId) || {}, {name: n, phone: p, relation: r}); else state.emergencyContacts.push({id: T.uid('ec'), name: n, phone: p, relation: r, primary: !state.emergencyContacts.length});
    editId = null; persistEmergency(); render(); T.toast('Contact saved'); }
  else if (f === 'td2Ci') { const ts = new Date($('#cd').value).getTime(), er = $('#ciErr'); if (!ts || ts <= Date.now()) return er.textContent = 'Pick a time in the future.';
    const c = ci(); c.next = {ts, label: $('#cl').value.trim()}; T.set(CK, c); due(); render(); T.toast('Check-in set'); }
  else { T.set(CARD, {name: $('#kn').value.trim(), blood: $('#kb').value.trim(), med: $('#km').value.trim(), stay: $('#ks').value.trim(), notes: $('#ki').value.trim()}); T.toast('Card saved'); render(); }
});
window.addEventListener('online', net); window.addEventListener('offline', net);
document.addEventListener('visibilitychange', () => { if (!document.hidden) due(); });
setInterval(due, 20000); due();

/* Hook into the existing tab router */
const _sw = window.switchTab;
window.switchTab = function(t){ _sw(t); if (t === 'safety') render(); };
T.safety = {render};
})();
