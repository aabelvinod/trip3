/* Tripledger 2.0 — Explore places: an offline guide to Kerala bundled with the app.
   General guidance only (no opening hours, prices or live conditions — those change; each place says where to confirm locally). */
(function(){
const T = window.TD2, $ = (s, r) => (r || document).querySelector(s);
const CATS = {hills: ['Hills', '#3C8A6E'], beach: ['Beaches', '#D98A1F'], backwater: ['Backwaters', '#2A8FA0'], wildlife: ['Wildlife', '#4C7F36'], waterfall: ['Waterfalls', '#3B79B0'], heritage: ['Heritage', '#B4694A'], temple: ['Temples', '#C9772E']};
const MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// name | district | categories | blurb | do (|-separated) | best months start-end | tip | suggested days
const RAW = [
['Kovalam','Thiruvananthapuram','beach','Crescent-shaped beaches with a lighthouse at the southern end.','Swim at the lifeguarded stretch|Climb the lighthouse for the view|Catch the sunset walk','11-3','Swim only in flagged zones; the sea is rough in the monsoon.',2],
['Varkala','Thiruvananthapuram','beach,temple','A red laterite cliff above the sea, with cafés on the edge and an old temple nearby.','Walk the cliff path|Sunrise at Papanasam beach|Visit Janardhana Swamy Temple','10-3','Stay back from the cliff edge, especially after rain.',2],
['Ponmudi','Thiruvananthapuram','hills','A quiet Western Ghats hill station with misty viewpoints and winding roads.','Viewpoint stops|Short forest walks|Golden Valley stream','10-2','Hairpin roads — start early to avoid fog on the way down.',1],
['Padmanabhaswamy Temple','Thiruvananthapuram','temple,heritage','A historic temple in the old city, known for its Dravidian-Kerala architecture.','Admire the gopuram from outside|Walk the East Fort area|Try a local sadya nearby','1-12','Strict dress code and entry rules — confirm them before you go.',1],
['Poovar','Thiruvananthapuram','backwater,beach','Where the Neyyar river meets the sea, with a golden-sand estuary beach.','Boat ride through the estuary|Walk the river-meets-sea beach|Watch the fishing boats','10-3','Agree the boat price locally before you start.',1],
['Ashtamudi Lake','Kollam','backwater','A palm-fringed, many-armed lake at the gateway to Kerala’s backwater country.','Canoe or houseboat ride|Village-side canal walk|Sunset on the water','11-2','Early morning is the calmest and best for photos.',1],
['Munroe Island','Kollam','backwater','A cluster of small islands linked by narrow canals, quiet and green.','Canoe through the canals|Watch coir and fishing work|Birdwatching at dawn','10-3','Go with a local canoe guide; the canals are narrow and unmarked.',1],
['Thenmala','Kollam','wildlife,hills','India’s first planned eco-tourism destination, set around a Western Ghats reservoir.','Forest trails|Reservoir views|Spot butterflies and birds','10-3','Wear walking shoes; some trails run through reserve forest.',1],
['Palaruvi Falls','Kollam','waterfall','A tall white cascade near Aryankavu that tumbles down rock in a forest valley.','Short walk to the falls|Photos from the viewing area|Pair with a Thenmala day','6-12','The rocks are slippery — follow the rules at the falls and skip it in heavy rain.',1],
['Sabarimala','Pathanamthitta','temple','A hill shrine of Lord Ayyappa and one of the largest annual pilgrimages in the world.','Pilgrimage season is roughly Nov–Jan|Trek through the forest approach|Pamba river rituals','11-1','Needs advance booking and has strict rules — confirm the current process officially.',2],
['Gavi','Pathanamthitta','wildlife,hills','A forest-and-lake eco-tourism stop in the Periyar Tiger Reserve landscape.','Forest-edge trekking|Boating on the lake|Wildlife spotting','10-3','Entry and activities go through the forest department — check ahead.',2],
['Alappuzha Backwaters','Alappuzha','backwater','The classic Kerala backwater: houseboats gliding through canals lined with palms.','Houseboat or shikara ride|Village canoe tour|Sunset at Alappuzha beach','11-2','Agree the route, hours and meals before boarding a houseboat.',2],
['Marari Beach','Alappuzha','beach','A calm, uncrowded fishing-village beach with coconut groves behind the sand.','Long beach walks|Watch fishermen haul nets|Cycle through the village','11-3','Facilities are basic — carry water and cash.',1],
['Kuttanad','Alappuzha','backwater','A below-sea-level farming region known as Kerala’s rice bowl, laced with canals.','Canal ride between paddy fields|Village homestay meal|Birdwatching','11-2','Roads are narrow; boats are the easiest way around.',1],
['Kumarakom','Kottayam','backwater,wildlife','A Vembanad Lake village with a bird sanctuary and quiet, resort-lined shores.','Kumarakom Bird Sanctuary|Lake boat ride|Sunset on the Vembanad','11-3','Birds are most active early morning — go at dawn.',2],
['Illikkal Kallu','Kottayam','hills','A rocky hilltop viewpoint near Teekoy with wide views over the surrounding hills.','Short climb to the top|Sunrise views|Picnic and photos','10-3','Avoid the climb in rain; the rock is slippery.',1],
['Munnar','Idukki','hills,wildlife','Rolling tea estates, cool air and misty ridges high in the Western Ghats.','Tea estate walks|Mattupetty and Echo Point|Eravikulam National Park for the Nilgiri tahr','9-3','Eravikulam is usually closed for some weeks in the calving season — verify. Carry a light jacket.',3],
['Thekkady','Idukki','wildlife','The base for Periyar Tiger Reserve, with lake boating and spice plantations nearby.','Periyar lake boat ride|Spice plantation walk|Guided forest trek','10-3','Forest activities are booked through the forest department — reserve ahead in peak months.',2],
['Vagamon','Idukki','hills','Open pine forests, green meadows and tea slopes with cool, breezy air.','Pine forest and meadows|Kurisumala viewpoint|Sunset on the hills','9-3','Fog is common — drive carefully and keep a rain layer.',2],
['Marayoor','Idukki','heritage,hills','A dry valley scented with sandalwood, known for ancient dolmens and jaggery-making.','Visit the dolmens|Watch jaggery being made|Combine with Chinnar sanctuary','9-3','Sandalwood forests are protected — stay on marked paths.',1],
['Ramakkalmedu','Idukki','hills','A windy ridge viewpoint over the Tamil Nadu plains, topped by a large statue.','Viewpoint and statue|Windmills along the ridge|Cardamom-country drive','10-3','Very windy and exposed — hold children close near edges.',1],
['Fort Kochi','Ernakulam','heritage','A layered old port town with Chinese fishing nets, colonial streets and a historic synagogue.','Chinese fishing nets at sunset|Mattancherry and Jew Town|St Francis Church and the old lanes','10-3','Walk or cycle — the lanes are compact; avoid midday heat.',2],
['Cherai Beach','Ernakulam','beach,backwater','A long, easy beach on Vypin island with backwaters behind it.','Beach time|Backwater boat ride|Look for dolphins at dawn','11-3','Swim near lifeguards; currents can be strong.',1],
['Thattekad Bird Sanctuary','Ernakulam','wildlife','A well-known sanctuary for forest and migratory birds beside the Periyar river.','Dawn birdwatching walk|Boat along the river|Spot hornbills and kingfishers','11-3','Hire a local guide — the birds are easiest to find with one.',1],
['Kumbalangi','Ernakulam','backwater','A small fishing village built for slow travel, with canals, nets and fresh seafood.','Canoe through the backwaters|Watch Chinese net fishing|Eat the day’s catch','10-3','Easy day trip from Kochi; it’s quiet in the evenings.',1],
['Athirappilly Falls','Thrissur','waterfall','A wide, horseshoe-shaped waterfall on the Chalakudy river in dense forest.','Viewpoints at the top and base|Pair with nearby Vazhachal|Drive through the forest','7-12','Fullest after the monsoon; access can be limited in heavy rain. Rocks are slippery.',1],
['Guruvayur Temple','Thrissur','temple','A famous Krishna temple, with the elephant sanctuary at Punnathur Kotta close by.','Visit the temple|See the elephant sanctuary|Try temple-side meals','1-12','Strict dress code and rules — confirm entry details before visiting.',1],
['Vadakkunnathan Temple','Thrissur','temple,heritage','A grand old temple in the centre of Thrissur, around which the famous Pooram is held.','Walk the temple grounds|Thekkinkadu Maidan|See the Pooram if you time it right','1-12','Thrissur Pooram is usually in April–May — dates follow the Malayalam calendar.',1],
['Snehatheeram Beach','Thrissur','beach','A clean, calm beach at Nattika, popular with families for easy walks.','Evening beach walk|Seafood at nearby stalls|Sunset photos','11-3','Swim only where it is marked safe.',1],
['Kerala Kalamandalam','Thrissur','heritage','The performing-arts institution at Cheruthuruthy, home to Kathakali and Mohiniyattam.','See the campus|Ask about visiting a class|Catch a performance if scheduled','10-3','Visiting times vary — contact them ahead.',1],
['Shakthan Thampuran Palace','Thrissur','heritage','A former Kochi royal palace in Thrissur that now houses a heritage museum.','Tour the palace|See the old woodwork|Pair with Vadakkunnathan','1-12','Check opening days before going.',1],
['Peechi Dam','Thrissur','wildlife,hills','A reservoir at the edge of a wildlife sanctuary near Thrissur, with green hills around.','Dam viewpoint|Quiet gardens and walks|Nearby forest drive','9-3','A good half-day trip from Thrissur.',1],
['Nelliyampathy','Palakkad','hills','Cool plantation hills with orange orchards and sweeping viewpoints.','Seetharkundu viewpoint|Plantation drives|Short forest walks','9-3','The ghat road has sharp bends — avoid driving it after dark.',2],
['Silent Valley National Park','Palakkad','wildlife','A rare patch of evergreen rainforest, home to the lion-tailed macaque.','Guided forest tour|Birds and butterflies|Sairandhri viewpoint','12-4','Entry is by forest-department permission only — book ahead.',2],
['Parambikulam Tiger Reserve','Palakkad','wildlife','A protected reserve with teak forests, a big reservoir and good wildlife viewing.','Forest safari|Bamboo rafting where offered|Visit the giant teak tree','10-3','Stays and safaris are booked through the reserve — plan ahead.',2],
['Palakkad Fort','Palakkad','heritage','An 18th-century stone fort in the middle of the town, with a wide moat.','Walk the ramparts|Fort lawns and open space|Combine with town sights','1-12','Best in the cooler morning or late-afternoon light.',1],
['Kadalundi Bird Sanctuary','Malappuram','wildlife,backwater','An estuary reserve where the Kadalundi river meets the sea, loved by migratory birds.','Birdwatching at low tide|Boat ride through the mangroves|Sunset at the estuary','11-3','Low tide is best for birds — check tide timings locally.',1],
['Kappad Beach','Kozhikode','beach,heritage','The beach where Vasco da Gama is said to have landed in 1498, with a rocky shore.','Walk the rocky shore|Visit the landing memorial|Sunset views','10-3','The sea can be rough — keep to the shore.',1],
['Beypore','Kozhikode','heritage,beach','A port town famous for building traditional wooden ships called urus.','Watch shipbuilders at work|Walk the long breakwater|Fresh seafood by the port','10-3','Shipyard work happens on working days — go on a weekday morning.',1],
['Thusharagiri Falls','Kozhikode','waterfall,hills','Twin waterfalls in thick forest, with a short trek through the Western Ghats.','Forest trek to the falls|Photography|Nearby tea and spice stops','6-12','Don’t go in heavy rain — water levels rise fast.',1],
['Edakkal Caves','Wayanad','heritage','Two natural caves on Ambukuthi hills with ancient rock engravings.','Climb to the caves|See the prehistoric carvings|Valley views from the top','10-5','The climb is steep — wear grippy shoes. Confirm current access locally.',1],
['Chembra Peak','Wayanad','hills','Wayanad’s tallest peak, known for the heart-shaped lake on its slope.','Trek to the heart-shaped lake|Grassy ridge views|Start at sunrise','10-3','Trekking needs forest-department permission and may be closed — confirm current access locally.',1],
['Banasura Sagar Dam','Wayanad','hills','A large earthen dam ringed by green hills, with views over a lake of small islands.','Dam walk and viewpoint|Boating where available|Nearby tea estates','10-5','Confirm current access and timings locally.',1],
['Thirunelli Temple','Wayanad','temple','An ancient Vishnu temple tucked beside the Brahmagiri hills, a quiet pilgrimage spot.','Visit the temple|Papanashini stream|Brahmagiri foothills drive','10-5','Dress modestly and check entry rules.',1],
['Muthanga Wildlife Sanctuary','Wayanad','wildlife','A forest sanctuary linked to the wider Nilgiri landscape, known for elephants.','Forest jeep safari|Birdwatching|Early-morning drive','11-5','Safaris are run by the forest department — go early and book ahead.',1],
['Muzhappilangad Drive-in Beach','Kannur','beach','A long, firm-sand beach where you can drive along the shore.','Drive or ride along the sand|Sunset walk|Beach cafés nearby','10-3','Follow vehicle rules and avoid high tide.',1],
['St. Angelo Fort','Kannur','heritage','A laterite sea fort built in the early 16th century.','Walk the ramparts|Sea views from the walls|Fishing boats below','10-3','The laterite wall is rough in places — wear closed shoes.',1],
['Parassinikadavu Muthappan Temple','Kannur','temple,heritage','A riverside temple known for its daily Theyyam performances.','Watch Muthappan Theyyam|River-side walk|Temple prasadam meal','1-12','Dress modestly. Timings vary — confirm locally. The wider Theyyam season in the north is typically Nov–May.',1],
['Bekal Fort','Kasaragod','heritage,beach','A large keyhole-shaped sea fort on the northern Kerala coast.','Walk the ramparts|Sea views from the watchtower|Bekal beach nearby','10-3','Go late afternoon for softer light and cooler air.',1],
['Ranipuram','Kasaragod','hills','Grassy rolling hills with shola forest on the Karnataka border, great for trekking.','Hill trek|Grassland views|Early-morning mist','10-2','Treks need forest-department permission — confirm current access locally.',1],
['Ananthapura Lake Temple','Kasaragod','temple','A temple set on a lake, best known for its famous vegetarian crocodile.','See the temple on the lake|Quiet lakeside walk|Combine with Bekal','1-12','Dress modestly and follow temple rules.',1]
];
const PLACES = RAW.map(r => ({id: r[0].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+$/, ''), name: r[0], district: r[1], cats: r[2].split(','), blurb: r[3], todo: r[4].split('|'), s: +r[5].split('-')[0], e: +r[5].split('-')[1], tip: r[6], days: r[7]}));
const byId = id => PLACES.find(p => p.id === id);
const inSeason = (p, m) => { m = m || new Date().getMonth() + 1; return p.s <= p.e ? m >= p.s && m <= p.e : m >= p.s || m <= p.e; };
const seasonText = p => p.s === 1 && p.e === 12 ? 'Year-round' : MN[p.s - 1] + '–' + MN[p.e - 1];
const hash = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const wish = () => T.get('td2_wish', []);
/* In peak months nearly everywhere is in season, so a badge on every card says nothing — only show it when it helps. */
const badgeUseful = () => PLACES.filter(p => inSeason(p)).length < PLACES.length * 0.85;

/* ---------- offline artwork: one small SVG scene per category ---------- */
const SKY = {hills: ['#cfeee0', '#f4faef'], beach: ['#ffe1b8', '#fff5e3'], backwater: ['#cdeff2', '#f0fbfb'], wildlife: ['#d9f0c8', '#f3faea'], waterfall: ['#d6e9f4', '#f2f8fc'], heritage: ['#fbe1cb', '#fff4e8'], temple: ['#ffeeb8', '#fffae6']};
const ART = {
  hills: s => `${s}<path d="M0 116L64 58l50 46 50-60 62 68 38-26 56 34v40H0z" fill="#86bfa0"/><path d="M0 140Q90 98 170 128T320 112v48H0z" fill="#3C8A6E"/>`,
  beach: s => `${s}<rect y="88" width="320" height="44" fill="#55aacb"/><path d="M0 106q20-9 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0v26H0z" fill="#348fb4"/><path d="M0 130Q120 112 320 136v24H0z" fill="#f1d197"/>`,
  backwater: s => `${s}<rect y="102" width="320" height="58" fill="#69bfc8"/><path d="M0 122q20-6 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0" stroke="#fff" stroke-opacity=".6" fill="none" stroke-width="2"/><path d="M52 104V50" stroke="#7a5a3a" stroke-width="5"/><path d="M52 52q-28-4-40 10M52 52q22-14 40-4M52 52q-8-22 12-28" stroke="#2f8f57" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M180 130h80l-12 14h-56z" fill="#8a5a2b"/><path d="M196 130v-24h46v24z" fill="#e9b872"/>`,
  wildlife: s => `${s}<path d="M0 160V104l20-34 20 34 22-44 24 50 26-40 24 46 22-36 26 50 30-38 26 40 30-30v78z" fill="#4b9a63"/><path d="M0 160v-30l24-28 22 30 22-24 24 30 28-28 24 30 26-26 28 28 32-26 40 30v34z" fill="#2c7a4b"/>`,
  waterfall: s => `${s}<path d="M0 160V50l70-8 50 20v98z" fill="#6e8f86"/><path d="M320 160V60l-70 6-40 26v68z" fill="#58796f"/><path d="M118 64h74v96h-74z" fill="#eaf6fc"/><path d="M132 66v90M148 66v90M164 66v90M180 66v90" stroke="#bfe0ef" stroke-width="3"/><path d="M0 146q40-12 80 0t80 0 80 0 80 0v14H0z" fill="#8fc5df"/>`,
  heritage: s => `${s}<path d="M30 160V84h26V70h12v14h20V70h12v14h20V70h12v14h22V70h12v14h20V70h12v14h26v76z" fill="#b4694a"/><path d="M130 160v-44a30 30 0 0160 0v44z" fill="#fde7d3"/><path d="M0 150h320v10H0z" fill="#8f4f36"/>`,
  temple: s => `${s}<path d="M96 160v-14h128v14z" fill="#a85a1e"/><path d="M108 146V122h104v24z" fill="#c9772e"/><path d="M122 122V100h76v22z" fill="#d78a3a"/><path d="M136 100V80h48v20z" fill="#c9772e"/><path d="M150 80V62h20v18z" fill="#a85a1e"/><circle cx="160" cy="54" r="6" fill="#f2c04e"/><path d="M0 152h320v8H0z" fill="#e9c88b"/>`
};
const artBox = (p, cls) => { const h = hash(p.id), sun = `<circle cx="${(60 + h % 200)}" cy="${30 + h % 16}" r="${15 + h % 9}" fill="#fff" opacity=".9"/>`, c = p.cats[0];
  return `<div class="${cls}" style="background:linear-gradient(${SKY[c].join(',')})"><svg viewBox="0 0 320 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${ART[c](sun)}</svg>`; };
const HEART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 5.6a5 5 0 00-7.1 0L12 7.3l-1.7-1.7a5 5 0 00-7.1 7.1L12 21.5l8.8-8.8a5 5 0 000-7.1z"/></svg>';
const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>', XI = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

/* ---------- state + helpers ---------- */
const st = {view: 'list', q: '', cat: 'all', season: false, saved: false, from: T.get('td2_from', 'Thrissur'), sort: 'near', id: null};
const dist = p => p.district === st.from ? 0 : (typeof getDistance === 'function' ? getDistance(st.from, p.district) : null);
const distTxt = p => { const d = dist(p); return d == null ? '' : d === 0 ? ' · in your district' : ' · ~' + d + ' km'; };
function list(){
  const q = st.q.trim().toLowerCase(), w = wish();
  const a = PLACES.filter(p => (st.cat === 'all' || p.cats.includes(st.cat)) && (!st.season || inSeason(p)) && (!st.saved || w.includes(p.id)) && (!q || (p.name + ' ' + p.district + ' ' + p.blurb + ' ' + p.cats.map(c => CATS[c][0]).join(' ')).toLowerCase().includes(q)));
  const dd = p => { const d = dist(p); return d == null ? 9999 : d; };
  return a.sort(st.sort === 'az' ? (x, y) => x.name.localeCompare(y.name) : st.sort === 'now' ? (x, y) => inSeason(y) - inSeason(x) || dd(x) - dd(y) : (x, y) => dd(x) - dd(y) || x.name.localeCompare(y.name));
}
const pcard = p => { const sv = wish().includes(p.id);
  return `<div class="td2-pc"><button class="td2-pmain" data-pact="open" data-id="${p.id}">${artBox(p, 'td2-art')}${badgeUseful() && inSeason(p) ? '<span class="td2-now">In season</span>' : ''}</div><div class="td2-pi"><b>${T.esc(p.name)}</b><span class="td2-note">${T.esc(p.district)}${distTxt(p)}</span><p>${T.esc(p.blurb)}</p><div class="td2-tags">${p.cats.map(c => `<span style="--c:${CATS[c][1]}">${CATS[c][0]}</span>`).join('')}</div></div></button>
    <button class="td2-heart${sv ? ' on' : ''}" data-pact="save" data-id="${p.id}" aria-pressed="${sv}" aria-label="${sv ? 'Remove' : 'Save'} ${T.esc(p.name)}">${HEART}</button></div>`; };
function grid(){
  const a = list(), g = $('#td2Grid'); if (!g) return;
  $('#td2Count').textContent = a.length + ' place' + (a.length === 1 ? '' : 's') + (st.sort === 'near' ? ' · nearest to ' + st.from + ' first' : '');
  g.innerHTML = a.length ? a.map(pcard).join('') : `<div class="td2-empty" style="grid-column:1/-1"><b>No places match</b><p class="td2-note">Try another category or clear the search.</p><button class="td2-btn" data-pact="reset">Reset filters</button></div>`;
}
function listView(){
  const chip = (k, l, n) => `<button class="td2-chip${(st.cat === k) ? ' on' : ''}" data-pact="cat" data-k="${k}">${l}${n != null ? ` <span class="td2-n">${n}</span>` : ''}</button>`;
  return `<div class="td2-xhead"><button class="td2-icon" data-pact="close" aria-label="Close Explore">${XI}</button><div style="flex:1;min-width:0"><b class="td2-ptitle">Explore Kerala</b><div class="td2-stat"><i class="on"></i>Works offline · ${PLACES.length} places</div></div></div>
  <div class="td2-xbody"><div class="td2-xin"><input class="td2-in" id="td2Q" type="search" placeholder="Search places, districts or “beach”…" value="${T.esc(st.q)}" aria-label="Search places" autocomplete="off">
  <div class="td2-chips" style="margin-top:10px" role="group" aria-label="Filter by type">${chip('all', 'All', PLACES.length)}${Object.keys(CATS).map(k => chip(k, CATS[k][0], PLACES.filter(p => p.cats.includes(k)).length)).join('')}</div>
  <div class="td2-chips" role="group" aria-label="More filters"><button class="td2-chip${st.season ? ' on' : ''}" data-pact="season" aria-pressed="${st.season}">In season now (${PLACES.filter(p => inSeason(p)).length})</button><button class="td2-chip${st.saved ? ' on' : ''}" data-pact="savedf" aria-pressed="${st.saved}">Saved (${wish().length})</button></div>
  <div class="td2-grid td2-sel"><div><label class="td2-note" for="td2From">Travelling from</label><select class="td2-in" id="td2From">${DISTRICTS.map(d => `<option${d === st.from ? ' selected' : ''}>${d}</option>`).join('')}</select></div><div><label class="td2-note" for="td2Sort">Sort by</label><select class="td2-in" id="td2Sort"><option value="near"${st.sort === 'near' ? ' selected' : ''}>Nearest first</option><option value="now"${st.sort === 'now' ? ' selected' : ''}>In season first</option><option value="az"${st.sort === 'az' ? ' selected' : ''}>A–Z</option></select></div></div>
  <p class="td2-note" id="td2Count" role="status"></p><div class="td2-pgrid" id="td2Grid"></div></div></div>`;
}
function detail(){
  const p = byId(st.id); if (!p) return listView();
  const on = inSeason(p), sv = wish().includes(p.id), d = dist(p);
  const near = PLACES.filter(x => x.id !== p.id).sort((a, b) => ((b.district === p.district) - (a.district === p.district)) || (getDistance(p.district, a.district) ?? 999) - (getDistance(p.district, b.district) ?? 999)).slice(0, 4);
  const tile = (l, v) => `<div class="td2-tile"><small>${l}</small><b>${v}</b></div>`;
  return `${artBox(p, 'td2-dhero')}<button class="td2-icon td2-back" data-pact="back" aria-label="Back to places">${BACK}</button><button class="td2-heart${sv ? ' on' : ''}" data-pact="save" data-id="${p.id}" aria-pressed="${sv}" aria-label="${sv ? 'Remove from' : 'Save to'} saved places">${HEART}</button></div>
  <div class="td2-xbody"><div class="td2-xin td2-dbody"><h2 class="td2-h" style="margin:2px 0">${T.esc(p.name)}</h2><p class="td2-note" style="margin:0 0 8px">${T.esc(p.district)}, Kerala</p><div class="td2-tags">${p.cats.map(c => `<span style="--c:${CATS[c][1]}">${CATS[c][0]}</span>`).join('')}</div>
  <div class="td2-tiles">${tile('Best months', seasonText(p))}${tile('Right now', on ? 'In season' : 'Off-season')}${tile('Suggested stay', p.days + (p.days > 1 ? ' days' : ' day'))}${tile('From ' + T.esc(st.from), d == null ? '—' : d === 0 ? 'Same district' : '~' + d + ' km')}</div>
  <p style="line-height:1.55">${T.esc(p.blurb)}</p><p class="td2-grp">Things to do</p><ul class="td2-dl">${p.todo.map(x => '<li>' + T.esc(x) + '</li>').join('')}</ul>
  <div class="td2-tipbox"><b>Good to know</b><p>${T.esc(p.tip)}</p><p class="td2-note">Opening hours, entry fees, permits and road or weather conditions change. Confirm locally before you travel.</p></div>
  <div class="td2-row" style="margin:14px 0"><button class="td2-btn pri" data-pact="trip" data-id="${p.id}">Start a trip here</button><span class="td2-addplan"><label class="td2-note" for="td2PD" style="margin:0 4px 0 0">Day</label><select class="td2-in" id="td2PD" style="width:auto;min-height:44px">${Array.from({length: (T.plan ? T.plan.days() : 3)}, (_, i) => `<option value="${i}">${i + 1}</option>`).join('')}</select><button class="td2-btn" data-pact="addplan" data-id="${p.id}">Add to trip plan</button></span><button class="td2-btn" data-pact="plan" data-id="${p.id}">Plan with Trek AI</button><button class="td2-btn" data-pact="ask" data-id="${p.id}">Ask Trek AI</button><a class="td2-btn td2-a" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name + ', ' + p.district + ', Kerala')}">Open in Maps (online)</a><button class="td2-btn" data-pact="share" data-id="${p.id}">Share</button></div>
  <p class="td2-grp">More nearby</p><div class="td2-chips">${near.map(x => `<button class="td2-chip" data-pact="open" data-id="${x.id}">${T.esc(x.name)}</button>`).join('')}</div></div></div>`;
}
function render(){ const o = $('#td2Explore'); if (!o || o.hidden) return; o.innerHTML = st.view === 'detail' ? detail() : listView(); if (st.view === 'list') grid(); }

/* ---------- open / close ---------- */
function mount(){ const app = $('#app'); if (!app || $('#td2Explore')) return; const o = document.createElement('div'); o.id = 'td2Explore'; o.className = 'td2-explore'; o.hidden = true; o.tabIndex = -1; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', 'Explore Kerala'); app.append(o); }
function open(opts){ const o = $('#td2Explore'); if (!o) return; opts = opts || {}; st.view = opts.id && byId(opts.id) ? 'detail' : 'list'; st.id = opts.id || null; o.hidden = false; render(); requestAnimationFrame(() => o.classList.add('open')); o.focus({preventScroll: true}); }
function close(){ const o = $('#td2Explore'); if (!o || o.hidden) return; o.classList.remove('open'); setTimeout(() => { o.hidden = true; }, 230); }

/* ---------- home strip ---------- */
function featured(){ const d = new Date(), seed = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();
  return PLACES.slice().sort((a, b) => (inSeason(b) - inSeason(a)) || ((hash(a.id) ^ seed) % 997) - ((hash(b.id) ^ seed) % 997)).slice(0, 6); }
function strip(){
  return `<div class="td2-strip-h"><div><b>Explore Kerala</b> <span class="td2-pill ok">Offline</span></div><button class="td2-link" data-hact="explore">See all ${PLACES.length}</button></div><div class="td2-strip">${featured().map(p => `<button class="td2-mini" data-hact="place" data-id="${p.id}">${artBox(p, 'td2-art')}</div><b>${T.esc(p.name)}</b><span class="td2-note">${T.esc(p.district)}</span></button>`).join('')}</div>`;
}

/* ---------- events ---------- */
document.addEventListener('click', ev => {
  const b = ev.target.closest('#td2Explore [data-pact]'); if (!b) return; const a = b.dataset.pact, p = byId(b.dataset.id);
  if (a === 'close') close(); else if (a === 'back') { st.view = 'list'; render(); }
  else if (a === 'open') { st.view = 'detail'; st.id = b.dataset.id; render(); $('#td2Explore .td2-xbody').scrollTop = 0; }
  else if (a === 'cat') { st.cat = b.dataset.k; render(); } else if (a === 'season') { st.season = !st.season; render(); } else if (a === 'savedf') { st.saved = !st.saved; render(); }
  else if (a === 'reset') { st.cat = 'all'; st.q = ''; st.season = false; st.saved = false; render(); }
  else if (a === 'save') { const w = wish(), i = w.indexOf(b.dataset.id); if (i < 0) w.push(b.dataset.id); else w.splice(i, 1); T.set('td2_wish', w); T.toast(i < 0 ? 'Saved' : 'Removed from saved'); render(); }
  else if (a === 'trip') { close(); T.go('home'); if (typeof openTripSheet === 'function') { openTripSheet(); const to = document.getElementById('tripToInput'), nm = document.getElementById('tripNameInput'); if (to && [...to.options].some(o => o.value === p.district)) to.value = p.district; if (nm) nm.value = 'Trip to ' + p.name; T.toast('Pick your dates to start'); } }
  else if (a === 'addplan') { if (T.plan) T.plan.add(p.id, +($('#td2PD') || {value: 0}).value); }
  else if (a === 'plan') { close(); T.ai.open({panel: 'plan', to: p.name}); }
  else if (a === 'ask') { close(); T.ai.open({draft: `Tell me about visiting ${p.name} in ${p.district}, Kerala: what to do, how long to stay and what to eat nearby. Don’t state opening hours or prices.`}); }
  else if (a === 'share') { const tx = `${p.name}, ${p.district} — ${p.blurb}`; if (navigator.share) navigator.share({title: p.name, text: tx}).catch(() => {}); else T.copy(tx); }
});
document.addEventListener('input', ev => { if (ev.target.id === 'td2Q') { st.q = ev.target.value; grid(); } });
document.addEventListener('change', ev => { if (ev.target.id === 'td2From') { st.from = ev.target.value; T.set('td2_from', st.from); render(); } else if (ev.target.id === 'td2Sort') { st.sort = ev.target.value; render(); } });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') { const o = $('#td2Explore'); if (o && !o.hidden) { if (st.view === 'detail') { st.view = 'list'; render(); } else close(); } } });
mount();
T.places = {open, close, strip, count: PLACES.length, byId, all: PLACES};
})();
