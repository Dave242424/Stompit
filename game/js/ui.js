/* ================= Grensesnitt ================= */
const $ = id => document.getElementById(id);
let panelState = { confirm: null, skiStart: false, newGame: false };

function toast(msg, kind = '') {
  const host = $('toasts'); if (!host || PLAY) return;
  const d = document.createElement('div'); d.className = 'toast ' + kind; d.textContent = msg;
  if (kind) sfx(kind === 'gold' ? 'goal' : kind === 'good' ? 'build' : 'error');
  host.appendChild(d);
  // Mens du bygger: færre og kortere meldinger, så du ser terrenget
  const b = document.body.classList.contains('building');
  while (host.children.length > (b ? 2 : 4)) host.firstChild.remove();
  setTimeout(() => d.remove(), b ? 3600 : 5200);
}
function setSpeed(i) {
  if (i > 0) G.lastSpeed = i;
  speedIdx = i;
  for (let k = 0; k < SPEEDS.length; k++) $('sp' + k).setAttribute('aria-pressed', String(k === i));
}
// Skjul/vis verktøy og panel
function setMenus(show) {
  document.body.classList.toggle('menus-hidden', !show);
  const b = $('btn-menu'); if (b) { b.setAttribute('aria-pressed', String(!show)); b.title = 'Choose what is shown on screen (H hides all)'; b.setAttribute('aria-label', 'Choose what is shown on screen'); }
  if (!show) openCat(null);
  if (typeof renderViewMenu === 'function') renderViewMenu();
}
/* ---------- Fotomodus ---------- */
// Alt grensesnitt borte, tida står stille, og du velger tid på døgnet, vær og objektiv. «Ta bilde» viser bildet,
// som du kan lagre med høyreklikk. Esc går tilbake, og tida og været blir som før.
const PHOTO = { on: false, keep: null, snap: false };
const PHOTO_W = [['clear', 'Clear'], ['cloudy', 'Cloudy'], ['snow', 'Snow'], ['fog', 'Fog'], ['storm', 'Storm'], ['rain', 'Rain']];
function photoStart() {
  if (mode !== 'build' || PHOTO.on || !G.today) return;
  PHOTO.on = true; PHOTO.keep = { t: G.t, speed: speedIdx, w: Object.assign({}, G.today.weather), fov: camera.fov };
  setSpeed(0); openCat(null); viewMenu(false); document.body.classList.add('photo');
  let bar = $('photobar');
  if (!bar) { bar = document.createElement('div'); bar.id = 'photobar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Photo mode'); document.body.appendChild(bar); bar.addEventListener('input', photoInput); bar.addEventListener('click', photoClick); }
  bar.hidden = false; photoRender(); syncCamBtns();
}
function photoEnd() {
  if (!PHOTO.on) return;
  const k = PHOTO.keep; PHOTO.on = false;
  G.t = k.t; Object.assign(G.today.weather, k.w); camera.fov = k.fov; camera.updateProjectionMatrix(); setSpeed(k.speed);
  document.body.classList.remove('photo'); $('photobar').hidden = true; if (typeof snowNow === 'function') snowNow(); syncCamBtns();
}
function photoRender() {
  const m = minuteOf(), w = G.today.weather.type;
  $('photobar').innerHTML = `<div class="pb-g"><b>Photo mode</b><small>Time is paused</small></div>
    <label class="pb-g pb-s"><span>Time of day <b id="pb-tl">${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}</b></span><input type="range" id="pb-time" min="0" max="1439" step="5" value="${Math.round(m)}"></label>
    <div class="pb-g"><span>Weather</span><div class="seg">${PHOTO_W.map(([id, n]) => `<button type="button" data-pw="${id}"${id === w ? ' class="on"' : ''}>${n}</button>`).join('')}</div></div>
    <label class="pb-g pb-s"><span>Lens <b id="pb-fl">${Math.round(18 / Math.tan(camera.fov * DEG / 2))} mm</b></span><input type="range" id="pb-fov" min="16" max="80" step="1" value="${Math.round(camera.fov)}"></label>
    <button type="button" class="btn pri" data-pa="snap">Take photo</button><button type="button" class="btn" data-pa="walk">${WALK.on ? 'Stop walking' : 'Walk around'}</button><button type="button" class="btn" data-pa="exit">Exit <span class="kbd">Esc</span></button>`;
}
function photoInput(e) {
  if (e.target.id === 'pb-time') { const d = Math.floor(G.t / 1440); G.t = d * 1440 + +e.target.value; const m = +e.target.value; $('pb-tl').textContent = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
  if (e.target.id === 'pb-fov') { camera.fov = +e.target.value; camera.updateProjectionMatrix(); $('pb-fl').textContent = Math.round(18 / Math.tan(camera.fov * DEG / 2)) + ' mm'; }
}
function photoClick(e) {
  const w = e.target.closest('[data-pw]'), a = e.target.closest('[data-pa]');
  if (w) { sfx('click'); const W = G.today.weather; W.type = w.dataset.pw; if (W.type === 'snow' || W.type === 'storm') W.temp = Math.min(W.temp, -2); if (W.type === 'rain') W.temp = Math.max(W.temp, 3); if (typeof snowNow === 'function') snowNow(); photoRender(); }
  if (a && a.dataset.pa === 'snap') { PHOTO.snap = true; document.body.classList.add('flash'); setTimeout(() => document.body.classList.remove('flash'), 180); }
  if (a && a.dataset.pa === 'walk') { WALK.on ? walkEnd() : walkStart(); photoRender(); }
  if (a && a.dataset.pa === 'exit') photoEnd();
}
function photoShow(url) {
  let v = $('photoview');
  if (!v) { v = document.createElement('div'); v.id = 'photoview'; document.body.appendChild(v); v.addEventListener('click', e => { if (e.target === v || e.target.closest('[data-pv="close"]')) v.hidden = true; }); }
  v.innerHTML = `<figure><img src="${url}" alt="Your photo of the resort"><figcaption><span>Right-click the photo and choose <b>Save image</b> to keep it.</span><button type="button" class="btn pri" data-pv="close">Close</button></figcaption></figure>`;
  v.hidden = false;
}
// Knappene for å gå rundt og fotomodus i toppfeltet
function syncCamBtns() {
  const w = $('btn-walk'), p = $('btn-photo');
  if (w) w.setAttribute('aria-pressed', String(WALK.on));
  if (p) p.setAttribute('aria-pressed', String(PHOTO.on));
}
/* ---------- Hva som vises på skjermen ---------- */
// Øyet i toppfeltet åpner en liten meny der hver del av grensesnittet kan skjules for seg. Valget huskes.
// H skjuler og viser verktøylinja, panelet og målene på en gang, som før.
// Liten knapp på hver meny som skjuler bare den menyen
const HIDE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12s3.5-6 9-6c1.6 0 3 .5 4.2 1.2M21 12s-3.5 6-9 6c-1.6 0-3-.5-4.2-1.2"/><path d="M9.9 14.1A3 3 0 0114.1 9.9"/><path d="M4 20L20 4"/></svg>';
const hideBtn = (k, what, cls = '') => `<button type="button" class="${cls.includes('iconbtn') ? cls : 'hidebtn ' + cls}" data-hidepart="${k}" title="Hide ${what}" aria-label="Hide ${what}">${HIDE_ICON}</button>`;
const HIDE_KEY = 'stomp-hide', HIDE_PARTS = [
  ['top', 'Top bar', 'Date, money, speed and the buttons'],
  ['tools', 'Toolbar', 'The build menus at the bottom'],
  ['panel', 'Info panel', 'Details about what you select'],
  ['goals', 'Goals and tips', 'The goal card and the starter guide'],
  ['music', 'Music player', 'The song that is playing'],
];
const HIDE = (() => { try { return JSON.parse(localStorage.getItem(HIDE_KEY)) || {}; } catch (e) { return {}; } })();
function applyHide(save = true) {
  for (const [k] of HIDE_PARTS) document.body.classList.toggle('hide-' + k, !!HIDE[k]);
  const r = $('restorebar'), tb = $('topbar'); if (r) r.hidden = !HIDE.top || (tb && tb.hidden);
  if (save) try { localStorage.setItem(HIDE_KEY, JSON.stringify(HIDE)); } catch (e) { }
}
function setHide(k, v) {
  HIDE[k] = v; if (k === 'tools' && v) openCat(null);
  applyHide(); renderViewMenu();
  if (k === 'top' && v) viewMenu(false);
}
function viewMenu(open) {
  const m = $('viewmenu'); if (!m) return;
  m.hidden = open == null ? !m.hidden : !open;
  if (m.hidden) return;
  renderViewMenu();
  const a = HIDE.top ? $('restorebar') : $('btn-menu'), r = a.getBoundingClientRect();
  m.style.top = Math.round(r.bottom + 8) + 'px';
  m.style.left = Math.round(Math.max(8, Math.min(window.innerWidth - m.offsetWidth - 8, r.right - m.offsetWidth + 20))) + 'px';
}
function renderViewMenu() {
  const m = $('viewmenu'); if (!m || m.hidden) return;
  const all = document.body.classList.contains('menus-hidden');
  m.innerHTML = `<header><b>Show on screen</b></header>` + HIDE_PARTS.map(([k, n, d]) => {
    const on = !HIDE[k] && !(all && (k === 'tools' || k === 'panel' || k === 'goals'));
    return `<button class="irow vrow${on ? ' on' : ''}" data-hide="${k}" role="menuitemcheckbox" aria-checked="${on}"><span><b>${n}</b><small>${d}</small></span><i class="vsw" aria-hidden="true"></i></button>`;
  }).join('') + `<div class="vfoot"><button class="btn" data-hide="all" title="Or press H">Hide all <span class="kbd">H</span></button><button class="btn" data-hide="none">Show all</button></div>`;
}
function initViewMenu() {
  const m = document.createElement('div'); m.id = 'viewmenu'; m.className = 'infomenu viewmenu'; m.hidden = true; m.setAttribute('role', 'menu'); m.setAttribute('aria-label', 'Show on screen');
  document.body.appendChild(m);
  const r = document.createElement('button'); r.id = 'restorebar'; r.className = 'iconbtn restorebar'; r.hidden = true; r.title = 'Show the menus'; r.setAttribute('aria-label', 'Show the menus');
  r.innerHTML = $('btn-menu').innerHTML; document.body.appendChild(r);
  r.addEventListener('click', e => { e.stopPropagation(); sfx('click'); viewMenu(); });
  $('btn-menu').addEventListener('click', e => { e.stopPropagation(); sfx('click'); viewMenu(); });
  m.addEventListener('click', e => {
    e.stopPropagation();
    const b = e.target.closest('[data-hide]'); if (!b) return; sfx('click');
    const k = b.dataset.hide;
    if (k === 'all') { setMenus(false); renderViewMenu(); return; }
    if (k === 'none') { for (const [q] of HIDE_PARTS) HIDE[q] = false; setMenus(true); applyHide(); renderViewMenu(); return; }
    // En del som er skjult med H, vises igjen alene: de andre blir skjult hver for seg
    if (document.body.classList.contains('menus-hidden') && (k === 'tools' || k === 'panel' || k === 'goals')) { for (const q of ['tools', 'panel', 'goals']) HIDE[q] = q !== k; setMenus(true); applyHide(); renderViewMenu(); return; }
    setHide(k, !HIDE[k]);
  });
  document.addEventListener('click', e => { if (!m.hidden && !e.target.closest('#viewmenu')) viewMenu(false); });
  // Skjul-knappene på menyene
  document.addEventListener('click', e => {
    const h = e.target.closest && e.target.closest('[data-hidepart]'); if (!h) return;
    e.stopPropagation(); sfx('click'); setHide(h.dataset.hidepart, true);
    let seen = false; try { seen = localStorage.getItem('stomp-hide-tip') === '1'; localStorage.setItem('stomp-hide-tip', '1'); } catch (_) { }
    if (!seen) toast('Hidden. Bring it back with the eye at the top right, or press H twice.', 'gold');
  }, true);
  $('btn-help').insertAdjacentHTML('afterend', hideBtn('top', 'the top bar', 'iconbtn'));
  $('tools').insertAdjacentHTML('beforeend', hideBtn('tools', 'the toolbar', 'tab'));
  applyHide(false);
}
/* ---------- Verktøylinja nederst ---------- */
// Kategoriene åpner en rad med kort over linja. Velger du et kort, lukkes raden, og kategorien lyser så lenge verktøyet
// er i bruk. Esc eller et nytt klikk på kategorien lukker den.
const CAT_OF = { lift: 'lifts', slope: 'pistes', park: 'pistes', xc: 'pistes', jump: 'pistes', bldg: 'bldg', road: 'transport', econ: 'manage', ops: 'manage', research: 'manage', events: 'manage' };
let openCatId = null;
function openCat(id) {
  openCatId = id && id !== openCatId ? id : null;
  document.querySelectorAll('#tools .fly').forEach(f => { f.hidden = f.dataset.grp !== openCatId; });
  document.querySelectorAll('#tools .cat').forEach(c => c.setAttribute('aria-expanded', String(c.dataset.cat === openCatId)));
  syncDock();
  if (openCatId && typeof thumbsFor === 'function') thumbsFor(document.querySelector(`#tools .fly[data-grp="${openCatId}"]`));
}
function syncDock() {
  const k = typeof tool !== 'undefined' ? tool.kind : 'select', tab = panelState && panelState.tab;
  const cur = (k === 'bldg' && TRANSPORT_SUBS.has(tool.sub) ? 'transport' : (k === 'bldg' && typeof VILLAGE_KIT !== 'undefined' && VILLAGE_KIT[tool.sub]) || k === 'tmpl' || (k === 'road' && tool.sub === 'path') ? 'village' : CAT_OF[k]) || (k === 'select' && ['econ', 'ops', 'research', 'events', 'promo'].includes(tab) && !selected ? 'manage' : null);
  document.querySelectorAll('#tools .cat').forEach(c => c.classList.toggle('on', c.dataset.cat === cur || c.dataset.cat === openCatId));
}
// Kortene: navnet i eget element, og en linje med hva det er (kapasitet for heiser, ellers beskrivelsen)
function dockCards() {
  document.querySelectorAll('#tools .fly .tool').forEach(b => {
    if (b.querySelector('.nm')) return;
    for (const n of [...b.childNodes]) if (n.nodeType === 3 && n.textContent.trim()) { const sp = document.createElement('span'); sp.className = 'nm'; sp.textContent = n.textContent.trim(); b.replaceChild(sp, n); }
    const T = b.dataset.tool === 'lift' ? LIFT_TYPES[b.dataset.sub] : null;
    const m = document.createElement('small'); m.className = 'meta';
    m.textContent = T ? `${NF.format(T.cap)} people/h · up to ${fmtM(T.maxLen)}` : (b.getAttribute('title') || '');
    b.appendChild(m);
  });
}
let mapTarget = 0, savedPitch = null, avalShow = 0;
function toggleAval() { avalShow = avalShow ? 0 : 1; $('btn-aval').setAttribute('aria-pressed', String(!!avalShow)); }
const avalChip = l => l ? `<span class="chip av" style="background:${AV_CSS[l]};color:${l === 2 ? '#2A2400' : '#fff'}">${l} ${AV_NAME[l]}</span>` : '–';
function toggleMap() {
  mapTarget = mapTarget ? 0 : 1;
  $('btn-map').setAttribute('aria-pressed', String(!!mapTarget));
  if (mapTarget) { savedPitch = camCtl.pitch; camCtl.pitch = 1.35; } else if (savedPitch != null) camCtl.pitch = savedPitch;
}
function diffChip(d) { return `<span class="diff d-${DIFF[d].key}">${DIFF[d].name}</span>`; }
const slopeChip = P => P.bike ? '<span class="diff d-bike">Bike</span>' : P.sled ? '<span class="diff d-sled">Sled run</span>' : diffChip(P.diff);
function pct(g) { return Math.round(g * 100) + ' %'; }
function deg(g) { return Math.round(Math.atan(g) / DEG) + '°'; }

function daylightText() {
  const T = G.today; if (!T) return '';
  if (T.polarNight) return 'Polar night: the sun stays below the horizon all day';
  if (T.midnightSun) return 'Midnight sun: the sun doesn’t set';
  let up = -1, down = -1;
  for (let m = 0; m <= 1440; m += 10) if (T.sunTab[m / 10] > 0) { if (up < 0) up = m; down = m; }
  return up < 0 ? '' : `The sun is up ${fmtClock(up)}–${fmtClock(down)}`;
}
function slopeClosedReason(P) {
  if (!G.today) return 'Out of season';
  if (P.avalUntil > G.t) return 'Closed after an avalanche';
  if (!snowOK(P)) return 'Too little snow (the snow line is at ' + Math.round(G.today.snowline) + ' m)';
  if (!windOK(P.maxH)) return 'Closed because of wind';
  const m = minuteOf();
  if (m < 540) return 'Opens at 9 am';
  if (!P.lit && !sunOK(m)) return 'Too dark. Light the piste to stay open';
  return 'Outside opening hours';
}
function liftClosedReason(L) {
  if (L.closed) return 'Kept closed by you';
  if (L.avalUntil > G.t) return 'Closed after an avalanche';
  if (!windOK(L.topH) && !onGroundLift(L.type)) return 'Closed because of wind';
  const m = minuteOf();
  if (m < 540) return 'Opens at 9 am';
  if (!sunOK(m)) return 'Too dark. Light a piste from the top';
  return 'Outside opening hours';
}
function queueMin(L) { const T = LIFT_TYPES[L.type]; const ppl = L.queue.reduce((s, a) => s + a.gpa, 0); return { ppl, min: ppl / (T.cap / 60) }; }

function renderPanel() {
  const el = $('panel'); if (!el || mode !== 'build' || !G) return;
  const ov = tool.kind === 'select' && !selected && !panelState.skiStart;
  if (!ov) el.classList.remove('min');
  // Samme ting som før (f.eks. en gjest som oppdateres hvert sekund): behold rulleposisjonen
  const key = selected ? selected.obj : tool.kind + (panelState.tab || ''), keep = key === renderPanel.key, sc = [el.scrollTop, ...[...el.querySelectorAll('.pb')].map(e => e.scrollTop)];
  el.innerHTML = panelHTML();
  renderPanel.key = key;
  { const ph = el.querySelector('.ph'); if (ph) el.style.setProperty('--ph-h', ph.offsetHeight + 'px'); }
  if (keep) { el.scrollTop = sc[0]; el.querySelectorAll('.pb').forEach((e, i) => { e.scrollTop = sc[i + 1] || 0; }); }
}
function head(title, extra = '') {
  const b = tool.kind !== 'select' && !selected;
  const tools = b ? `<button class="x pbtn${uiPref('hints') ? ' on' : ''}" data-act="hints" aria-pressed="${!!uiPref('hints')}" title="Show help" aria-label="Show help">i</button><button class="x pbtn" data-act="pmin" title="${PMIN.on ? 'Show the panel' : 'Minimize the panel'}" aria-label="${PMIN.on ? 'Show the panel' : 'Minimize the panel'}" aria-expanded="${!PMIN.on}">${PMIN.on ? '+' : '–'}</button>` : '';
  return `<div class="ph"><h2>${title}</h2>${extra}${tools}${hideBtn('panel', 'the info panel', 'x pbtn')}<button class="x" data-act="close" aria-label="Close">×</button></div>`;
}
// Små valg som huskes mellom øktene (hjelpetekst, minimert panel)
function uiPref(k, v) {
  let o = {}; try { o = JSON.parse(localStorage.getItem('stomp-ui') || '{}') || {}; } catch (e) { }
  if (v === undefined) return o[k];
  o[k] = v; try { localStorage.setItem('stomp-ui', JSON.stringify(o)); } catch (e) { }
  syncBuildUI(); return v;
}
function syncBuildUI() {
  const cl = document.body.classList;
  cl.toggle('hints', !!uiPref('hints')); cl.toggle('pmin', !!(cl.contains('building') && PMIN.on));
}
function panelHTML() {
  if (panelState.skiStart) return skiStartHTML();
  const k = tool.kind;
  if (k === 'lift') {
    const T = LIFT_TYPES[tool.sub], v = tool.preview, top = !!tool.liftTop;
    let s = head('Build ' + T.name.toLowerCase()) + '<div class="pb">';
    s += `<p class="step">${!tool.pts.length ? 'Click where the first station should go.' : !top ? 'Click where the other station should go. The lower one becomes the base station.' : 'Click again to move the top station, or build it with <b>✓</b> or <span class="kbd">Enter</span>.'}</p>`;
    if (!tool.pts.length) s += `<dl class="kv"><dt>Capacity</dt><dd>${NF.format(T.cap)} people/h</dd><dt>Speed</dt><dd>${T.speed} m/s</dd><dt>Max length</dt><dd>${fmtM(T.maxLen)}</dd><dt>Price</dt><dd>${kr(T.base)} + ${kr(T.perM)}/m</dd></dl>`;
    if (tool.pts.length && v) {
      s += `<div class="sec">${top ? 'Your lift' : 'Proposal'}</div><dl class="kv"><dt>Length</dt><dd>${fmtM(v.L.len)}</dd><dt>Vertical</dt><dd>${fmtM(v.L.vert)}</dd>
        <dt>Base → top</dt><dd>${Math.round(v.L.botH)} → ${Math.round(v.L.topH)} m</dd><dt>Average grade</dt><dd>${pct(v.L.vert / v.L.len2)}</dd>
        <dt>Towers</dt><dd>${v.L.path.length - 2}</dd>${liftForecastHTML(v.L)}<dt>Price</dt><dd><b>${kr(v.cost)}</b></dd></dl>` + liftForecastNote(v.L);
      if (v.errs.length) s += `<div class="errbox">${v.errs.map(esc).join('<br>')}</div>`;
    }
    const ok = top && v && !v.errs.length;
    return s + `<div class="btnrow">${top ? `<button class="btn pri" data-act="liftbuild"${ok ? '' : ' disabled'}>Build${v ? ' · ' + kr(v.cost) : ''}</button>` : ''}${tool.pts.length ? '<button class="btn" data-act="undo">Undo</button>' : ''}<button class="btn" data-act="cancel">Cancel</button></div></div>`;
  }
  if (k === 'slope') {
    const v = tool.preview;
    let s = head('New piste') + '<div class="pb">';
    const ty = tool.bike ? 'bike' : tool.sled ? 'sled' : 'alpine';
    s += `<div class="geartabs" role="group" aria-label="Piste type">${[['alpine', 'Alpine'], ['sled', 'Sled run'], ...(settings().summer ? [['bike', 'Bike']] : [])].map(([k, n]) => `<button class="btn${ty === k ? ' pri' : ''}" data-act="stype" data-id="${k}" aria-pressed="${ty === k}">${n}</button>`).join('')}</div>`;
    if (ty === 'sled') s += `<p class="muted hint">A sled run for families: max ${Math.round(Math.atan(SLED.maxG) / DEG)}°, ${kr(300)}/m. Start it from the top of a T-bar or a lift.</p>`;
    if (ty === 'bike') s += `<p class="muted hint">A summer bike trail: a narrow gravel path from the top of a chairlift or gondola. Open when the snow is gone. ${kr(300)}/m.</p>`;
    if (!tool.pts.length) s += `<p class="step">Click near the top of a lift to start. Keep clicking downhill. The piste connects to a lift when you click right by the station. Hold <span class="kbd">Shift</span> to place freely.</p>`
      + (v && v.start && v.start.label ? `<p class="muted">${esc(v.start.label)}</p>` : '');
    else {
      s += `<p class="step">Click more points downhill. Finish at a base station, double-click or press <span class="kbd">Enter</span>. Hold <span class="kbd">Shift</span> to leave it unattached.</p>`;
      if (v && v.st) {
        const st = v.st;
        s += `<div class="sec">The piste so far</div><dl class="kv"><dt>Difficulty</dt><dd>${tool.bike ? '<span class="diff d-bike">Bike trail</span>' : tool.sled ? '<span class="diff d-sled">Sled run</span>' : diffChip(st.diff)}</dd><dt>Length</dt><dd>${fmtM(st.len)}</dd><dt>Vertical</dt><dd>${fmtM(st.drop)}</dd>
          <dt>Steepest part</dt><dd>${pct(st.maxG)} (${deg(st.maxG)})</dd><dt>Forest to clear</dt><dd>${fmtM(st.forest)}</dd><dt>Price</dt><dd><b>${kr(v.cost)}</b></dd></dl>`;
        if (!tool.bike && !tool.sled) s += profileSVG(v.samples, 'piste') + profileLegend('piste');
        if (v.end && v.end.label) s += `<p class="muted">${esc(v.end.label)}</p>`;
        if (v.errs.length) s += `<div class="errbox">${v.errs.map(esc).join('<br>')}</div>`;
        if (v.aval) s += `<div class="warnbox">The piste runs through avalanche terrain (red on the map). It can be hit by avalanches when the danger level is high.</div>`;
      }
    }
    s += `<label class="toggle"><input type="checkbox" id="opt-lit" ${tool.lit && has('lights') ? 'checked' : ''} ${has('lights') ? '' : 'disabled'}><span>Light the piste</span><em>${has('lights') ? kr(2500) + '/m' : 'requires research'}</em></label>
      <label class="toggle"><input type="checkbox" id="opt-can" ${tool.cannons && has('snow') ? 'checked' : ''} ${has('snow') ? '' : 'disabled'}><span>Snow guns</span><em>${has('snow') ? kr(3500) + '/m' : 'requires research'}</em></label>
`;
    s += `<div class="btnrow">${tool.pts.length >= 2 ? '<button class="btn pri" data-act="finish">Done</button>' : ''}${tool.pts.length ? '<button class="btn" data-act="undo">Undo point</button>' : ''}<button class="btn" data-act="cancel">Cancel</button></div>`;
    return s + '</div>';
  }
  if (k === 'bldg') {
    const B = BLDG_TYPES[tool.sub], v = tool.preview;
    const turning = tool.spin && tool.spin.existing;
    let s = head((turning ? 'Turn ' : tool.moving ? 'Move ' : 'Build ') + B.name.toLowerCase()) + `<div class="pb">${turning ? `<p>Move the mouse around the building to turn it, then ${tool.spin.sticky ? 'click' : 'release Shift or click'}. Steps of 15°, <span class="kbd">Alt</span> for any angle. <span class="kbd">Esc</span> cancels.</p>` : tool.moving ? '<p>Click where it should go. The old site is cleared, and you only pay for the groundwork at the new site.</p>' : `<p>${B.desc}</p>`}<dl class="kv">${tool.moving ? '' : `<dt>Price</dt><dd>${kr(B.cost)}</dd>`}<dt>Running cost</dt><dd>${kr(B.daily)}/day</dd>`;
    if (v && v.fit) s += `<dt>Groundwork</dt><dd>${v.fit.cost ? kr(v.fit.cost) : 'none'}</dd><dt>Cut / fill</dt><dd>${NF1.format(v.fit.cut)} / ${NF1.format(v.fit.fill)} m</dd><dt>Site elevation</dt><dd>${Math.round(v.fit.base)} m</dd>`;
    s += lotToolRows() + '</dl>' + lotToolNote() + '<p class="muted hint">Click in the terrain to place it. The site is leveled, with a slope out to the surrounding terrain. A steeper site means more expensive groundwork. Press <span class="kbd">T</span> to rotate the building, or hold <span class="kbd">Shift</span> and move the mouse around it to turn it freely (<span class="kbd">Alt</span> for any angle).</p>';
    if (v && v.errs.length) s += `<div class="errbox">${v.errs.map(esc).join('<br>')}</div>`;
    return s + `<div class="btnrow"><button class="btn" data-act="cancel">Done</button></div></div>`;
  }
  if (k === 'park') {
    const T = PARK_TYPES[tool.sub], v = tool.preview;
    let s = head('Terrain park') + '<div class="pb"><div class="parkpick">';
    for (const [id, P] of Object.entries(PARK_TYPES)) {
      if (P.hidden) continue;
      const lock = PARK_TECH[id] && !has(PARK_TECH[id]);
      s += `<button class="btn${id === tool.sub ? ' pri' : ''}" data-act="parksub" data-id="${id}"${lock ? ' title="Requires the Terrain park research"' : ''}><span>${esc(P.name)}</span><small>${lock ? 'locked' : krShort(P.cost)}</small></button>`;
    }
    const JD = T.kind === 'kick' ? JUMP_DIM[tool.sub] : null;
    s += `</div><p>${esc(T.desc)}</p><dl class="kv"><dt>${JD ? 'Kicker' : 'Length'}</dt><dd>${T.len} m</dd><dt>Height</dt><dd>${NF1.format(T.h)} m</dd>${JD ? `<dt>Table to the knuckle</dt><dd>up to ${JD.gap} m</dd><dt>Landing</dt><dd>at least ${JD.need} m</dd>` : ''}<dt>Price</dt><dd>${kr(T.cost)}</dd></dl>`;
    if (JD) s += '<p class="muted hint">Every jump is built with a kicker, a flat table that ends in a rounded knuckle, and a landing that matches the slope. It needs a slope that falls away below the jump.</p>';
    s += '<p class="muted hint">Click on the slope. The feature is placed in the fall line facing downhill. Press <span class="kbd">T</span> to rotate it. Parks next to a piste draw more young guests.</p>';
    if (v && v.errs && v.errs.length) s += `<div class="errbox">${v.errs.map(esc).join('<br>')}</div>`;
    return s + `<div class="btnrow"><button class="btn" data-act="parkrot">Rotate 45°</button><button class="btn" data-act="cancel">Done</button></div></div>`;
  }
  if (k === 'xc') {
    const v = tool.preview;
    let s = head('Cross-country trail') + '<div class="pb">';
    s += `<p class="step">${tool.pts.length ? 'Click more points along the trail. Click the starting point to close the loop, or double-click to finish.' : 'Click where the trail should start, ideally by a parking lot. The trail can go both up and down.'}</p>`;
    if (v && v.st) s += `<dl class="kv"><dt>Length</dt><dd>${NF1.format(v.st.len / 1000)} km${v.closing ? ' (loop)' : ''}</dd><dt>Steepest grade</dt><dd>${deg(v.st.up)} up · ${deg(v.st.down)} down</dd><dt>Total climb</dt><dd>${fmtM(v.st.climb)}</dd><dt>Price</dt><dd><b>${kr(v.cost)}</b></dd></dl>`
      + (v.errs.length ? `<div class="errbox">${v.errs.map(esc).join('<br>')}</div>` : '');
    s += `<label class="toggle"><input type="checkbox" id="opt-lit" ${tool.lit && has('lights') ? 'checked' : ''} ${has('lights') ? '' : 'disabled'}><span>Floodlit trail</span><em>${has('lights') ? kr(XC.litM) + '/m' : 'requires research'}</em></label>`;
    s += `<p class="muted hint">Cross-country guests come from a parking lot within 500 m. Floodlit trails are full of people in the evenings during the polar night. A loop of at least 1 km allows citizen races, and with a biathlon range at the start you can host biathlon.</p>`;
    return s + `<div class="btnrow">${tool.pts.length >= 2 ? '<button class="btn pri" data-act="xcfinish">Done</button>' : ''}${tool.pts.length ? '<button class="btn" data-act="undo">Undo point</button>' : ''}<button class="btn" data-act="cancel">Cancel</button></div></div>`;
  }
  if (k === 'jump') {
    const T = JUMP_TYPES[tool.sub], v = tool.preview;
    let s = head('Ski jump') + '<div class="pb"><div class="parkpick">';
    for (const [id, J] of Object.entries(JUMP_TYPES)) {
      const lock = J.tech && !has(J.tech);
      s += `<button class="btn${id === tool.sub ? ' pri' : ''}" data-act="jumpsub" data-id="${id}"><span>${esc(J.name)} K${J.K}</span><small>${lock ? 'requires Ski jumping' : 'from ' + krShort(J.cost)}</small></button>`;
    }
    s += `</div><p>${esc(T.desc)}</p>`;
    if (v && v.fit) s += `<dl class="kv"><dt>Takeoff</dt><dd>${Math.round(v.fit.Ht)} m</dd><dt>Inrun tower</dt><dd>${Math.max(0, Math.round(v.fit.tower))} m</dd><dt>Cut and fill</dt><dd>${Math.round(v.fit.cut)} / ${Math.round(v.fit.fill)} m</dd><dt>Price with earthworks</dt><dd><b>${kr(v.fit.cost)}</b></dd></dl>`;
    s += '<p class="muted hint">Click where the takeoff should be. The hill is laid out in the fall line downhill. It fits best on an even slope of 25–40 degrees. Press <span class="kbd">T</span> to rotate it.</p>';
    if (v && v.errs && v.errs.length) s += `<div class="errbox">${v.errs.map(esc).join('<br>')}</div>`;
    return s + `<div class="btnrow"><button class="btn" data-act="jumprot">Rotate 15°</button><button class="btn" data-act="cancel">Cancel</button></div></div>`;
  }
  if (k === 'road') return roadToolHTML();
  if (k === 'tmpl') return tplToolHTML();
  if (selected) return selectedHTML();
  if (k === 'demolish') return head('Demolish') + `<div class="pb"><p>Click a lift, piste or building. You get 30 % of the building cost back.</p><div class="btnrow"><button class="btn" data-act="cancel">Done</button></div></div>`;
  return homeHTML();
}
function selectedHTML() {
  const o = selected.obj;
  const confirm = panelState.confirm === o;
  const riv = (refund) => confirm
    ? `<div class="warnbox">Do you want to demolish this? You get ${kr(refund)} back.</div><div class="btnrow"><button class="btn danger" data-act="demolish">Yes, demolish</button><button class="btn" data-act="nodemolish">Cancel</button></div>`
    : `<button class="btn danger" data-act="askdemolish">Demolish</button>`;
  if (selected.kind === 'guest') return guestHTML(o);
  if (selected.kind === 'staff') return memberHTML(o);
  if (selected.kind === 'lift') {
    const L = o, T = LIFT_TYPES[L.type], q = queueMin(L), riders = agents.filter(a => !a.dead && a.L === L && (a.state === 'up' || a.state === 'down')).reduce((s, a) => s + a.gpa, 0);
    let s = head(esc(L.name)) + '<div class="pb">';
    s += L.open ? '<span class="status st-open">Open</span>' : `<span class="status st-closed">Closed</span><p class="muted">${liftClosedReason(L)}</p>`;
    s += `<dl class="kv"><dt>Type</dt><dd>${T.name}</dd><dt>Length</dt><dd>${fmtM(L.len)}</dd><dt>Base → top</dt><dd>${Math.round(L.botH)} → ${Math.round(L.topH)} m</dd>
      <dt>Capacity</dt><dd>${NF.format(T.cap)} people/h</dd><dt>In line</dt><dd>${NF.format(q.ppl)} (≈ ${Math.round(q.min)} min)</dd><dt>On board</dt><dd>${NF.format(riders)}</dd><dt>Running cost</dt><dd>${kr(T.hourly)}/h</dd></dl>`;
    s += `<div class="sec">Pistes from the top</div>`;
    s += L.slopesFrom.length ? L.slopesFrom.map(P => `<div>${slopeChip(P)} ${esc(P.name)}</div>`).join('') : `<p class="muted">None yet. Choose “New piste” and click by the top station.</p>`;
    if (!L.isBase) s += `<p class="muted">No parking within 350 m. Guests only get here via pistes.</p>`;
    s += `<label class="toggle"><input type="checkbox" id="opt-closed" ${L.closed ? 'checked' : ''}><span>Keep the lift closed</span></label>`;
    s += `<div class="btnrow"><button class="btn pri" data-act="skilift">Ski from the top</button><button class="btn" data-act="lcopy" title="Build another ${esc(T.name.toLowerCase())}">Build another</button>${riv(L.free ? 0 : liftCost(L.type, L.len) * 0.3)}</div>`;
    return s + '</div>';
  }
  if (selected.kind === 'slope') {
    const P = o, on = agents.filter(a => !a.dead && a.P === P && a.state === 'ski').reduce((s, a) => s + a.gpa, 0);
    const conn = c => !c ? '<span class="neg">Not connected</span>' : c.type === 'lift' ? esc((liftById(c.id) || {}).name || '?') : esc((slopeById(c.id) || {}).name || '?');
    let s = head(esc(P.name), slopeChip(P)) + '<div class="pb">';
    s += P.open ? '<span class="status st-open">Open</span>' : `<span class="status st-closed">Closed</span><p class="muted">${slopeClosedReason(P)}</p>`;
    s += `<dl class="kv"><dt>Length</dt><dd>${fmtM(P.len)}</dd><dt>Vertical</dt><dd>${fmtM(P.drop)}</dd><dt>Top → base</dt><dd>${Math.round(P.maxH)} → ${Math.round(P.minH)} m</dd>
      <dt>Steepest part</dt><dd>${pct(P.maxG)} (${deg(P.maxG)})</dd><dt>Average grade</dt><dd>${pct(P.avgG)}</dd><dt>On the piste now</dt><dd>${NF.format(on)}</dd>
      <dt>Starts</dt><dd>${conn(P.from)}</dd><dt>Ends</dt><dd>${conn(P.to)}</dd><dt>Avalanche terrain</dt><dd>${P.avalTerrain ? '<span class="neg">Yes</span>' : 'No'}</dd></dl>`;
    if (!P.bike && !P.sled) s += profileSVG(P.samples, 'piste');
    s += `<label class="toggle"><input type="checkbox" id="opt-plit" ${P.lit ? 'checked disabled' : has('lights') ? '' : 'disabled'}><span>Lit</span><em>${P.lit ? 'installed' : has('lights') ? kr(P.len * 2500) : 'requires research'}</em></label>
      <label class="toggle"><input type="checkbox" id="opt-pcan" ${P.cannons ? 'checked disabled' : has('snow') ? '' : 'disabled'}><span>Snow guns</span><em>${P.cannons ? 'installed' : has('snow') ? kr(P.len * 3500) : 'requires research'}</em></label>`;
    s += `<div class="btnrow"><button class="btn pri" data-act="skislope">Ski the piste</button>${staff().groomers && !P.bike && !isSummer() ? `<button class="btn" data-act="groomslope" title="${grCan(P) ? 'Drive a groomer on this piste' : 'Needs Winch grooming research'}" ${grCan(P) ? '' : 'disabled'}>Groom it yourself</button>` : ''}${riv(slopeCost(P, P.lit, P.cannons) * 0.3)}</div>`;
    if (P.groomed || P.wear) s += `<p class="muted">Snow: ${esc(COND[P.cond || 'groomed'].name)} · worn ${Math.round((P.wear || 0) * 100)} %${GR.cov[P.id] ? ` · you’ve groomed ${Math.round(grCoverage(P) * 100)} % today` : ''}</p>`;
    return s + '</div>';
  }
  if (selected.kind === 'xc') {
    const X = o, on = agents.filter(a => !a.dead && a.X === X).reduce((s, a) => s + a.gpa, 0), rg = rangeNear(X);
    let s = head(esc(X.name), '<span class="diff d-xc">Cross-country</span>') + '<div class="pb">';
    s += xcOpen(X) ? '<span class="status st-open">Open</span>' : `<span class="status st-closed">Closed</span><p class="muted">${G.today && G.today.summer ? 'Summer' : 'Too little snow'}</p>`;
    s += `<dl class="kv"><dt>Length</dt><dd>${NF1.format(X.len / 1000)} km${X.loop ? ' · loop' : ''}</dd><dt>Total climb</dt><dd>${fmtM(X.climb)}</dd><dt>On the trail now</dt><dd>${NF.format(on)}</dd>
      <dt>Parking nearby</dt><dd>${xcReachable(X) ? 'Yes' : '<span class="neg">No</span>'}</dd><dt>Biathlon range</dt><dd>${rg ? 'At the start' : 'None'}</dd></dl>`;
    s += `<label class="toggle"><input type="checkbox" id="opt-xclit" ${X.lit ? 'checked disabled' : has('lights') ? '' : 'disabled'}><span>Floodlit</span><em>${X.lit ? 'installed' : has('lights') ? kr(X.len * XC.litM) : 'requires research'}</em></label>`;
    s += `<div class="btnrow"><button class="btn pri" data-act="skixc">Go cross-country skiing here</button>${riv(xcCost(X, X.lit) * 0.3)}</div>`;
    return s + '</div>';
  }
  if (selected.kind === 'jump') {
    const T = o.T;
    return head(esc(T.name) + ' K' + T.K) + `<div class="pb"><p>${esc(T.desc)}</p><dl class="kv"><dt>K-point</dt><dd>${T.K} m</dd><dt>Hill size (HS)</dt><dd>${T.HS} m</dd><dt>Takeoff</dt><dd>${Math.round(o.Ht)} m</dd><dt>Hill record</dt><dd>${o.record ? NF1.format(o.record) + ' m' : 'none yet'}</dd></dl>
      <div class="btnrow"><button class="btn pri" data-act="skijump">Jump here</button>${riv(T.cost * 0.3)}</div></div>`;
  }
  if (selected.kind === 'park') {
    const T = o.T;
    return head(esc(T.name)) + `<div class="pb"><p>${esc(T.desc)}</p><dl class="kv"><dt>${o.prof ? 'Whole jump' : 'Length'}</dt><dd>${Math.round(o.len || T.len)} m</dd><dt>Height</dt><dd>${NF1.format(T.h)} m</dd>${o.prof ? `<dt>Table to the knuckle</dt><dd>${NF1.format(o.prof.uk - o.prof.lk)} m</dd><dt>Landing</dt><dd>${Math.round(o.prof.ue - o.prof.uk)} m at ${Math.round(Math.atan(o.prof.tanL) / DEG)}°</dd>` : ''}<dt>Elevation</dt><dd>${Math.round(hAt(o.cx, o.cz))} m</dd></dl>
      <div class="btnrow"><button class="btn pri" data-act="skipark">Ski here</button>${riv(T.cost * 0.3)}</div></div>`;
  }
  if (selected.kind === 'road') return roadInfoHTML(o, riv);
  const B = BLDG_TYPES[o.type];
  return head(B.name) + `<div class="pb">${LOT_ANY.has(o.type) ? lotInfo(o) : ''}<p>${B.desc}</p><dl class="kv"><dt>Running cost</dt><dd>${kr(B.daily)}/day</dd></dl>${o.type === 'cabins' ? cabinsInfo(o) : ''}${VILLAGE_KIT[o.type] ? villageInfoHTML(o) : ''}<div class="btnrow"><button class="btn" data-act="bmove" title="Move it somewhere else. You only pay for the new groundwork">Move</button><button class="btn" data-act="bturn" title="Turn it where it stands: move the mouse around it and click. Or hold Shift">Turn</button><button class="btn" data-act="bcopy">Build another</button><button class="btn" data-act="tplsave" title="Save this building and everything within 110 m as a template you can place again">Save as template</button>${riv(B.cost * 0.3)}</div></div>`;
}
// Startsiden i høyrepanelet: faner for oversikt, forskning, reklame og mål
function homeHTML() {
  const T = G.today;
  if (!T) return head('The season is over') + '<div class="pb"><p>See the summary.</p></div>';
  const tab = panelState.tab || 'overview';
  const tabs = [['overview', 'Overview'], ['ops', 'Operations'], ['econ', 'Economy'], ['research', 'Research'], ['events', 'Events'], ['goals', 'Goals']];
  let s = `<div class="ph"><h2>${esc(REGION.name)}<small>${T.skiers + T.tourists > 0 ? NF.format(T.skiers + T.tourists) + ' guests today' : 'Your resort'}</small></h2><button class="x" data-hidepart="panel" aria-label="Hide the info panel" title="Hide the info panel (the eye at the top brings it back)"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button></div>`;
  s += `<div class="tabs" role="tablist">${tabs.map(([id, n]) => `<button role="tab" aria-selected="${tab === id}" data-act="tab" data-tab="${id}">${n}${id === 'research' && G.research && G.research.active ? '<i class="dot"></i>' : ''}${id === 'econ' && activePromos().length ? '<i class="dot"></i>' : ''}${id === 'events' && (T.event || evState().sched.length) ? '<i class="dot"></i>' : ''}</button>`).join('')}</div>`;
  s += '<div class="pb">' + (tab === 'research' ? researchBody() : tab === 'promo' || tab === 'econ' ? econBody() : tab === 'ops' ? opsBody() : tab === 'events' ? eventsBody() : tab === 'goals' ? goalsBody() : overviewBody()) + '</div>';
  return s;
}
function overviewBody() {
  const T = G.today;
  const openL = G.lifts.filter(L => L.open).length, openP = G.slopes.filter(P => P.open).length;
  let worst = null; for (const L of G.lifts) { const q = queueMin(L); if (!worst || q.min > worst.min) worst = { ...q, L }; }
  const inArea = agents.filter(a => !a.dead).reduce((s, a) => s + a.gpa, 0);
  let s = '';
  const issues = guestIssues();
  if (T.summer) s += `<div class="warnbox gold">Summer: the alpine pistes are grass. Tourists take the gondola and the cable car, and bikers use bike trails from the top of a chairlift or gondola.</div>`;
  else if (!G.slopes.length) s += `<div class="warnbox">${esc(G.lifts.some(L => !L.free) ? 'Make a piste from the top of the lift down to a base station, and the skiers will come.' : REGION.hint)}</div>`;
  else if (issues.length) s += `<div class="warnbox"><b>Why are so few coming?</b><br>${issues.map(esc).join('<br>')}</div>`;
  const short = crewShort();
  if (short.length) s += `<div class="warnbox">You’re short on staff: ${esc(short.join(' and '))}. Hire them under the Operations tab.</div>`;
  s += `<div class="bigstats"><div><b>${NF.format(inArea)}</b><span>on the hill now</span></div><div><b>${NF.format(T.skiers + T.tourists + (T.sledders || 0) + (T.bikers || 0) + (T.xcSkiers || 0))}</b><span>today</span></div><div><b>${NF.format(T.skiPlan + T.tourPlan + (T.sledPlan || 0) + (T.bikePlan || 0) + (T.xcPlan || 0))}</b><span>expected today</span></div></div>`;
  s += `<dl class="kv"><dt>Open lifts</dt><dd>${openL} of ${G.lifts.length}</dd><dt>Open pistes</dt><dd>${openP} of ${G.slopes.length}</dd>
    <dt>Longest line</dt><dd>${worst && worst.min >= 1 ? `${Math.round(worst.min)} min (${esc(worst.L.name)})` : '–'}</dd><dt>Snow line</dt><dd>${Math.round(T.snowline)} m</dd>
    <dt>Avalanche danger</dt><dd>${avalChip(T.aval)}</dd><dt>Arrivals a day</dt><dd>${arrivalsText()}</dd></dl>`;
  const inAval = G.slopes.filter(P => P.avalTerrain).length + G.lifts.filter(L => L.avalTerrain).length;
  if (inAval && T.aval >= 3) s += `<div class="warnbox">${inAval} ${inAval === 1 ? 'piste or lift is' : 'pistes and lifts are'} in avalanche terrain. ${has('aval') ? (T.blasted ? 'Avalanche blasting is done for today.' : 'Blast the slides before the guests arrive.') : 'Research avalanche protection to make them safer.'}</div>`
    + (has('aval') && !T.blasted ? `<div class="btnrow"><button class="btn" data-act="blast">Avalanche blasting · ${kr(150000)}</button></div>` : '');
  s += `<p class="muted">${daylightText()}${T.weather.aurora ? '. Northern lights forecast tonight.' : '.'}</p>`;
  s += wishesBody();
  if (agents.some(a => !a.dead && a.log)) s += `<div class="btnrow"><button class="btn" data-act="meetguest">Meet a guest</button></div>`;
  s += reviewsHTML(panelState.reviews);
  s += `<div class="sec">Day pass</div><div class="pricebox"><span class="muted">Price per guest</span><b id="pricev">${kr(G.price)}</b></div>
    <input type="range" id="price" min="195" max="995" step="10" value="${G.price}" aria-label="Day pass price">`;
  s += `<div class="sec">Today</div><dl class="kv"><dt>Revenue</dt><dd>${kr(T.revenue)}</dd><dt>Costs</dt><dd>${kr(T.costs)}</dd>
    <dt>Result</dt><dd class="${T.revenue - T.costs >= 0 ? 'pos' : 'neg'}">${kr(T.revenue - T.costs)}</dd></dl>`;
  if (G.days.length) {
    s += `<div class="sec">Recent days</div><table class="days"><thead><tr><th>Day</th><th>Guests</th><th>Satisfaction</th><th>Result</th></tr></thead><tbody>`;
    for (const d of G.days.slice(-6).reverse()) {
      const dt = new Date(d.date);
      s += `<tr><td>${MON[dt.getMonth()]} ${dt.getDate()}</td><td>${NF.format(d.skiers + d.tourists)}</td><td>${d.sat == null ? '–' : Math.round(d.sat * 100) + ' %'}</td><td class="${d.res >= 0 ? 'pos' : 'neg'}">${kr(d.res)}</td></tr>`;
    }
    s += '</tbody></table>';
  }
  return s;
}
// Fanen Drift: vær, snøforhold, tråkkemaskiner og skipatrulje
function opsBody() {
  const T = G.today, W = T.weather, S = snowSt(), St = staff();
  const need = G.slopes.reduce((s, P) => s + (P.diff === 3 && !has('groom') ? 0 : groomKm(P)), 0), cap = St.groomers * GROOMER.km;
  let s = `<div class="bigstats"><div><b>${fmtTemp(W.temp)}</b><span>${esc(weatherName(W))}</span></div><div><b>${powderDepth()} cm</b><span>loose fresh snow</span></div><div><b>${W.wind} m/s</b><span>wind</span></div></div>`;
  const off = [];
  if (S.fresh > 8) off.push('powder in the forest'); if (S.wind > 0.5) off.push('wind-packed above the tree line'); if (S.crust > 0.5) off.push('crust that’s hard to turn in');
  if (wetNow() > 0.5) off.push('wet, heavy snow'); if (!off.length) off.push('old, skied-out snow');
  s += `<p class="muted">Off the pistes: ${off.join(', ')}. Snow depth approx. ${Math.round(S.depth)} cm.</p>`;
  s += `<div class="sec">Snow conditions on the pistes</div>`;
  s += G.slopes.length ? '<div class="condlist">' + G.slopes.map(P => { const c = COND[P.cond || 'groomed']; return `<div>${slopeChip(P)}<span>${esc(P.name)}</span><span class="cond" style="border-color:${c.css}">${c.name}</span></div>`; }).join('') + '</div>' : '<p class="muted">No pistes yet.</p>';
  s += `<div class="sec">Groomers</div><dl class="kv"><dt>Machines</dt><dd>${St.groomers}</dd><dt>Can do per night</dt><dd>${NF1.format(cap)} km</dd>
    <dt>Pistes to groom</dt><dd>${NF1.format(need)} km</dd><dt>Groomed last night</dt><dd>${NF1.format(T.groomedKm || 0)} km</dd></dl>`;
  if (need > cap + 0.05) s += `<div class="warnbox">The machines can’t get to all the pistes. The ones that aren’t groomed get skied out, and steep pistes get moguls.</div>`;
  if (!has('groom') && G.slopes.some(P => P.diff === 3)) s += `<p class="muted">Black pistes can only be groomed with a winch machine. Research Winch grooming.</p>`;
  s += `<div class="btnrow"><button class="btn pri" data-act="buygroomer" ${G.money < GROOMER.cost ? 'disabled' : ''}>Buy a machine · ${kr(GROOMER.cost)}</button>${St.groomers ? `<button class="btn" data-act="sellgroomer">Sell one</button>` : ''}</div>
    ${St.groomers && !T.summer && G.slopes.some(P => !P.bike) ? (G.slopes.some(grCan) ? `<div class="btnrow"><button class="btn" data-act="groomdrive">Drive a groomer yourself</button></div><p class="muted">Starts on the most worn piste. You can also pick a piste and press “Groom it yourself”.</p>` : `<div class="btnrow"><button class="btn" disabled title="Needs Winch grooming research">Drive a groomer yourself</button></div><p class="muted">All your pistes are black. Research Winch grooming to drive on them.</p>`) : ''}
    <p class="muted">Each machine costs ${kr(GROOMER.daily)} per day. In the evening you can see them driving on the pistes with their lights on.</p>`;
  const Y = G.days[G.days.length - 1];
  s += `<div class="sec">Ski patrol</div><dl class="kv"><dt>Patrollers</dt><dd>${St.patrol}</dd><dt>Wages</dt><dd>${kr(St.patrol * PATROL.daily)}/day</dd>${Y && Y.injuries != null ? `<dt>Injuries yesterday</dt><dd>${Y.injuries}</dd>` : ''}</dl>
    <p class="muted">The ski patrol takes care of injured guests and digs people out after avalanches. Every patroller makes accidents less damaging to your reputation. Some competitions require a ski patrol.</p>
    ${teamRows('patrol')}<div class="btnrow"><button class="btn pri" data-act="hirepatrol">Hire</button>${St.patrol ? '<button class="btn" data-act="firepatrol">Let one go</button>' : ''}</div>`;
  s += snowmakingBody();
  const mb = missionButtons(); if (mb) s += `<div class="sec">Go out yourself</div><div class="startlist">${mb}</div>`;
  s += crewBody();
  return s;
}
function promoBody() {
  const act = activePromos(), sb = promoBoost('ski'), tb = promoBoost('tour');
  let s = `<p class="muted">Advertising brings more guests while the campaign runs. Several campaigns at once give up to 120 % more.</p>`;
  if (act.length) s += `<div class="bigstats"><div><b>+${Math.round(sb * 100)} %</b><span>skiers</span></div><div><b>+${Math.round(tb * 100)} %</b><span>tourists</span></div></div>`;
  s += '<div class="techs">';
  for (const P of PROMOS) {
    const a = act.find(p => p.id === P.id), left = a ? a.until - promoDay() : 0;
    const eff = [P.ski ? `+${Math.round(P.ski * 100)} % skiers` : '', P.tour ? `+${Math.round(P.tour * 100)} % tourists` : ''].filter(Boolean).join(', ');
    s += `<div class="tech${a ? ' done' : ''}"><div class="th"><b>${esc(P.name)}</b><span class="muted">${P.days} d</span></div><p>${esc(P.desc)} ${eff}.</p>
      ${a ? `<span class="tstat run">Running, ${left} ${left === 1 ? 'day' : 'days'} left</span>` : `<button class="btn pri" data-act="promo" data-id="${P.id}" ${G.money < P.cost ? 'disabled' : ''}>Start · ${kr(P.cost)}</button>`}</div>`;
  }
  return s + '</div>';
}
function goalsBody() {
  let s = `<ul class="goals">${GOALS.map(g => `<li class="${G.goals[g.id] ? 'done' : ''}">${g.text}</li>`).join('')}</ul>`;
  s += `<div class="sec">The resort</div><dl class="kv"><dt>Reputation</dt><dd>${Math.round(G.rep * 100)} %</dd><dt>Total guests</dt><dd>${NF.format(G.totals.guests)}</dd><dt>Total result</dt><dd class="${G.totals.profit >= 0 ? 'pos' : 'neg'}">${kr(G.totals.profit)}</dd></dl>`;
  s += panelState.newGame
    ? `<div class="warnbox">Start over? Your resort will be deleted.</div><div class="btnrow"><button class="btn danger" data-act="newgame">Yes, new game</button><button class="btn" data-act="nonew">Cancel</button></div>`
    : `<div class="btnrow"><button class="btn" data-act="maps">Change map</button><button class="btn" data-act="asknew">New game</button></div>`;
  return s;
}
function refreshToolLocks() {
  document.querySelectorAll('.tool').forEach(b => {
    const need = b.dataset.tool === 'lift' ? LIFT_TECH[b.dataset.sub] : b.dataset.tool === 'bldg' ? BLDG_TECH[b.dataset.sub] : null;
    const locked = !!(need && !has(need));
    b.classList.toggle('locked', locked);
    const pr = b.querySelector('.price');
    if (pr && need) pr.textContent = locked ? 'Locked' : b.dataset.tool === 'lift' ? krShort(LIFT_TYPES[b.dataset.sub].base + LIFT_TYPES[b.dataset.sub].perM * 300) : krShort(BLDG_TYPES[b.dataset.sub].cost);
  });
  const pm = $('promo-mini'); if (pm && G) pm.textContent = activePromos().length ? '+' + Math.round(promoBoost('ski') * 100) + ' %' : '';
  const em = $('ev-mini'); if (em && G) em.textContent = G.today && G.today.event ? 'today' : EVENTS.filter(eventReady).length + '/' + EVENTS.length;
  const mini = $('res-mini');
  if (mini && G && G.research) mini.textContent = G.research.active ? Math.round(G.research.prog * 100) + ' %' : G.research.done.length + '/' + TECH.length;
}
function skiStartHTML() {
  let s = head('Where do you want to start?') + '<div class="pb">';
  s += `<div class="geartabs" role="group" aria-label="Gear">${Object.entries(GEAR).filter(([k, g]) => !g.hidden).map(([k, g]) => `<button class="btn${sk.gear === k ? ' pri' : ''}" data-act="gear" data-id="${k}" aria-pressed="${sk.gear === k}" ${gearOK(k) ? '' : `disabled title="${GEAR_NEED[k] || ''}"`}>${g.name}</button>`).join('')}</div>`;
  s += `<div class="btnrow" style="margin-bottom:8px"><button class="btn pri" data-act="presets">Runs for everyone</button></div>`;
  s += `<div class="btnrow" style="margin-bottom:8px"><button class="btn" data-act="avatar">Make your own skier</button>${touchOnly() ? '' : `<button class="btn${twoP ? ' pri' : ''}" data-act="twop" aria-pressed="${twoP}">Two players: ${twoP ? 'on' : 'off'}</button>`}</div>`;
  if (twoP && !touchOnly()) s += `<p class="muted" style="margin:-2px 0 10px">Split screen on the same keyboard. Player 1: WASD, Q poles, space jumps, E lift. Player 2: the arrow keys, period poles, Enter jumps, hyphen lift. Both play when you ski freely and in ski cross.</p>`;
  s += '<div class="startlist">';
  for (const L of G.lifts) s += `<button class="btn" data-act="startlift" data-id="${L.id}"><span>Top of ${esc(L.name)}</span><span class="muted">${Math.round(L.topH)} m</span></button>`;
  for (const P of G.slopes) s += `<button class="btn" data-act="startslope" data-id="${P.id}"><span>${slopeChip(P)} ${esc(P.name)}</span><span class="muted">${fmtM(P.len)}</span></button>`;
  if (XCS().length) { s += `<div class="sec">Cross-country</div>`; for (const X of XCS()) s += `<button class="btn" data-act="startxc" data-id="${X.id}"><span><span class="diff d-xc">Cross-country</span> ${esc(X.name)}</span><span class="muted">${NF1.format(X.len / 1000)} km</span></button>`; }
  if (JUMPS().length) { s += `<div class="sec">Ski jumps</div>`; for (const o of JUMPS()) s += `<button class="btn" data-act="startjump" data-id="${o.id}"><span>${esc(o.T.name)} K${o.T.K}</span><span class="muted">${o.record ? 'record ' + NF1.format(o.record) + ' m' : ''}</span></button>`; }
  if (PARKS().length) { s += `<div class="sec">Terrain park</div>`; for (const o of PARKS()) s += `<button class="btn" data-act="startpark" data-id="${o.id}"><span>${esc(o.T.name)}</span><span class="muted">${Math.round(hAt(o.cx, o.cz))} m</span></button>`; }
  const mb = missionButtons(); if (mb) s += `<div class="sec">Missions</div>` + mb;
  s += peakRunButtons();
  s += `<div class="sec">Peaks</div>`;
  (META.peaks || []).forEach((pk, i) => { s += `<button class="btn" data-act="startpeak" data-i="${i}"><span>${esc(pk.name)}</span><span class="muted">${NF.format(pk.h)} m</span></button>`; });
  const wp = wingPeaks();
  if (wp.length) { s += `<div class="sec">Wingsuit</div>`; for (const pk of wp) s += `<button class="btn" data-act="wing" data-name="${esc(pk.name)}"><span>Fly from ${esc(pk.name)}</span><span class="muted">${NF.format(Math.round(hAt(pk.x, pk.z)))} m</span></button>`; }
  s += `<div class="sec">Other</div>`;
  s += `<button class="btn" data-act="starthere"><span>Center of the view</span><span class="muted">${Math.round(hAt(camCtl.tx, camCtl.tz))} m</span></button>`;
  s += '</div><p class="muted">Off the pistes there is deep snow and birch forest. The lifts take you back up.</p><div class="btnrow"><button class="btn" data-act="close">Cancel</button></div></div>';
  return s;
}

function initUI() {
  for (const [k, T] of Object.entries(LIFT_TYPES)) { const e = document.querySelector(`[data-price="${k}"]`); if (e) e.textContent = krShort(T.base + T.perM * 300); }
  for (const [k, B] of Object.entries(BLDG_TYPES)) { const e = document.querySelector(`[data-price="${k}"]`); if (e) e.textContent = krShort(B.cost); }
  for (const [k, T] of Object.entries(RSPEC)) { const e = document.querySelector(`[data-price="road-${k}"]`); if (e) e.textContent = kr(T.perM) + '/m'; }
  dockCards(); syncUndo();
  $('panel').addEventListener('mousemove', profileHover);
  $('panel').addEventListener('mouseleave', () => document.querySelectorAll('#panel .profile .tip').forEach(t => { t.style.display = 'none'; }));
  $('goalcard').addEventListener('click', e => { if (e.target.closest('[data-g="all"]')) { sfx('click'); setTool('select'); select(null, true); panelState = { tab: 'goals' }; renderPanel(); setMenus(true); } });
  document.querySelectorAll('#tools .cat').forEach(c => c.addEventListener('click', () => { sfx('click'); openCat(c.dataset.cat); }));
  document.querySelectorAll('.tool').forEach(b => b.addEventListener('click', () => {
    sfx('click'); if (b.closest('.fly')) openCat(null);
    if (b.dataset.tool === 'undo') { undoLast(); return; }
    if (['research', 'promo', 'econ', 'events', 'ops'].includes(b.dataset.tool)) { setTool('select'); select(null, true); panelState = { tab: b.dataset.tool }; renderPanel(); setMenus(true); return; }
    const need = b.dataset.tool === 'lift' ? LIFT_TECH[b.dataset.sub] : b.dataset.tool === 'bldg' ? BLDG_TECH[b.dataset.sub] : null;
    if (need && !has(need)) { toast(`${techById(need).name} has to be researched first.`, 'bad'); setTool('select'); select(null, true); panelState = { tab: 'research' }; renderPanel(); return; }
    panelState = { confirm: null, skiStart: false, newGame: false, tab: panelState.tab };
    const multi = b.dataset.tool === 'park' || b.dataset.tool === 'jump';
    const same = tool.kind === b.dataset.tool && (multi || (tool.sub || null) === (b.dataset.sub || null));
    setTool(same ? 'select' : b.dataset.tool, same ? null : b.dataset.tool === 'park' ? (tool.lastPark || 'kickM') : b.dataset.tool === 'jump' ? (tool.lastJump || 'k30') : b.dataset.sub);
  }));
  document.querySelectorAll('.speed button').forEach(b => b.addEventListener('click', () => setSpeed(+b.dataset.speed)));
  $('btn-map').addEventListener('click', toggleMap);
  $('btn-aval').addEventListener('click', toggleAval);
  initInfo(); initActBar(); syncBuildUI();
  initViewMenu();
  $('btn-walk').addEventListener('click', e => { e.stopPropagation(); sfx('click'); WALK.on ? walkEnd() : walkStart(); });
  $('btn-photo').addEventListener('click', e => { e.stopPropagation(); sfx('click'); PHOTO.on ? photoEnd() : photoStart(); });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-cam="walkend"]'); if (b) walkEnd(); });
  $('btn-help').addEventListener('click', () => showIntro(true));
  $('btn-settings').addEventListener('click', showSettings);
  $('btn-sound').addEventListener('click', () => { initAudio(); setSound(!soundOn); sfx('click'); });
  setSound(soundOn);
  // Nettleseren tillater lyd først etter at brukeren har gjort noe
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(ev, initAudio, { passive: true });
  $('btn-ski').addEventListener('click', () => { setTool('select'); select(null, true); panelState.skiStart = true; renderPanel(); });
  $('sk-exit').addEventListener('click', exitSki);
  $('sk-set').addEventListener('click', e => { e.currentTarget.blur(); showSettings(); });
  $('sk-cam').addEventListener('click', e => { toggleCam(); e.currentTarget.blur(); canvas.focus({ preventScroll: true }); });
  $('sk-cam').textContent = camLabel();
  $('sk-rp').addEventListener('click', e => { if (!RP.on && e.target.closest('.rpx')) rpDismiss(); else if (RP.on) stopReplay(); else startReplay(); e.currentTarget.blur(); canvas.focus({ preventScroll: true }); });
  $('sk-prompt').addEventListener('click', () => skiKeyDown('KeyE'));
  $('minimap').addEventListener('click', () => { mmCycle(); canvas.focus({ preventScroll: true }); });
  $('sk-helpx').addEventListener('click', () => { setHelp(false); canvas.focus({ preventScroll: true }); });
  $('sk-helpon').addEventListener('click', () => { setHelp(true); canvas.focus({ preventScroll: true }); });
  // Skyting med mus eller finger: sikt der pekeren er, og skyt ved klikk
  $('shoot').addEventListener('pointermove', aimShoot);
  $('shoot').addEventListener('pointerdown', e => { e.preventDefault(); aimShoot(e); if (shoot) shoot.pending = true; });
  document.querySelectorAll('#touchski button').forEach(b => {
    const k = b.dataset.k;
    const on = e => { e.preventDefault(); if (k === 'jump') skiKeyDown('Space'); touchKeys.add(k); b.classList.add('on'); };
    const off = () => { touchKeys.delete(k); b.classList.remove('on'); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
  });
  const panel = $('panel');
  panel.addEventListener('click', e => {
    if (e.target.closest('.ph h2') && matchMedia('(max-width:760px)').matches) { panel.classList.toggle('min'); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'research') { startResearch(b.dataset.id); renderPanel(); refreshToolLocks(); return; }
    if (act === 'rqueue') { const n = queueResearch(b.dataset.id); toast(`${n} added to the research queue.`, 'good'); renderPanel(); saveLocal(); return; }
    if (act === 'runqueue') { unqueueResearch(b.dataset.id); renderPanel(); saveLocal(); return; }
    if (act === 'rtree') { showResearchTree(); return; }
    if (act === 'promo') { startPromo(b.dataset.id); renderPanel(); return; }
    if (act === 'blast') { blastAvalanches(); renderPanel(); return; }
    if (act === 'buygroomer') { buyGroomer(); renderPanel(); return; }
    if (act === 'groomdrive') { groomStart(); return; }
    if (act === 'groomslope') { const P = selected && selected.obj; if (P) groomStart(P); return; }
    if (act === 'sellgroomer') { sellGroomer(); renderPanel(); return; }
    if (act === 'hirepatrol' || act === 'firepatrol') { hirePatrol(act === 'hirepatrol' ? 1 : -1); renderPanel(); return; }
    if (act === 'twop') { setTwoP(!twoP); renderPanel(); return; }
    if (act === 'peakrun') { panelState.skiStart = false; startPeakRun(+b.dataset.i); return; }
    if (act === 'presets') { panelState.skiStart = false; renderPanel(); presetMenu(); return; }
    if (act === 'mission') { panelState.skiStart = false; const k = b.dataset.k; if (k === 'rescue') startRescue(); else startSearch(k === 'searchreal'); return; }
    if (act === 'snowmode') { G.snowMode = b.dataset.id; if (G.today) G.today.snowmaking = cannonCost(G.today) > 0; saveLocal(); renderPanel(); toast(`Snow guns: ${SNOW_MODES[G.snowMode]}.`); return; }
    if (act === 'crew') { hireCrew(b.dataset.k, +b.dataset.d); renderPanel(); return; }
    if (act === 'loan') { const d = +b.dataset.d; if (d > 0) takeLoan(LOAN.step); else repayLoan(d === -9 ? loan().debt : LOAN.step); renderPanel(); return; }
    if (act === 'price') {
      const id = b.dataset.id, d = +b.dataset.d, pr = prices();
      if (id === 'day') G.price = clamp(G.price + d, 195, 995); else if (id === 'evening') pr.evening = clamp(pr.evening + d, 95, 695); else if (id === 'sled') pr.sled = clamp(pr.sled + d, 40, 395); else if (id === 'bike') pr.bike = clamp(pr.bike + d, 95, 895); else if (id === 'xc') pr.xc = clamp(pr.xc + d, 0, 300); else pr.season = clamp(pr.season + d, 1490, 9990);
      refreshDemand(); renderPanel(); saveLocal(); return;
    }
    if (act === 'gprice') {
      const g = GOODS.find(x => x.id === b.dataset.id), st = goods()[g.id], step = g.ref >= 300 ? 25 : g.ref >= 100 ? 10 : 5;
      st.price = clamp(st.price + step * +b.dataset.d, step, g.ref * 3); renderPanel(); saveLocal(); return;
    }
    if (act === 'arrange') { arrangeEvent(b.dataset.id); renderPanel(); return; }
    if (act === 'runcomp') { startComp(b.dataset.id); return; }
    if (act === 'stype') { tool.sled = b.dataset.id === 'sled'; tool.bike = b.dataset.id === 'bike'; tool.hoverKey = null; clearPreview(); renderPanel(); return; }
    if (act === 'settings') { showSettings(); return; }
    if (act === 'avatar') { showAvatar(); return; }
    if (act === 'xcfinish') { finishXC(false); return; }
    if (act === 'roadkind') { const keep = tool.kind === 'road' && toolKind() === (b.dataset.id === 'rail' ? 'rail' : 'road') ? { pts: tool.pts, segN: tool.segN, startSnap: tool.startSnap } : null; setTool('road', b.dataset.id); if (keep && keep.pts.length) Object.assign(tool, keep); renderPanel(); return; }
    if (act === 'roadcurve') { setRoadCurve(b.dataset.id === '1'); return; }
    if (act === 'roadround') { setRoadRound(!roadRound); return; }
    if (act === 'roadrestyle') { if (selected && selected.kind === 'road') restyleRoad(selected.obj, b.dataset.id); return; }
    if (act === 'bmove') { moveBldg(selected.obj); return; }
    if (act === 'bturn') { spinStart(true); return; }
    if (act === 'decorall') { decorAll(selected.obj); renderPanel(); saveLocal(); return; }
    if (act === 'tplsave') { tplSaveFrom(selected.obj); return; }
    if (act === 'tplpick') { tool.sub = b.dataset.id; tool.hoverKey = null; clearPreview(); renderPanel(); return; }
    if (act === 'tpldel') { tplDelete(b.dataset.id); if (tool.sub === b.dataset.id) tool.sub = 'base'; tool.hoverKey = null; renderPanel(); return; }
    if (act === 'tplrot') { tool.bRot = ((tool.bRot || 0) + Math.PI / 4) % TAU; tool.hoverKey = null; return; }
    if (act === 'tmember') { const m = team().find(x => x.id === +b.dataset.id); if (m) { select({ kind: 'staff', obj: m }); if (m.vis) { camCtl.tx = m.x; camCtl.tz = m.z; camCtl.dist = Math.min(camCtl.dist, 320); } } return; }
    if (act === 'ttrain') { const m = team().find(x => x.id === +b.dataset.id); if (m) { trainMember(m); renderPanel(); } return; }
    if (act === 'tfire') { const m = team().find(x => x.id === +b.dataset.id); if (m) { fireMember(m); select(null); renderPanel(); } return; }
    if (act === 'bcopy') { copyBldg(selected.obj); return; }
    if (act === 'lcopy') { setTool('lift', selected.obj.type); return; }
    if (act === 'gfollow') { GUEST.follow = GUEST.follow === selected.obj ? null : selected.obj; renderPanel(); return; }
    if (act === 'gnext' || act === 'meetguest') { const a = randomGuest(selected && selected.kind === 'guest' ? selected.obj : null); if (a) selectGuest(a, act === 'meetguest' || !!GUEST.follow); else toast('No guests on the hill right now.'); return; }
    if (act === 'reviews') { panelState.reviews = !panelState.reviews; renderPanel(); return; }
    if (act === 'roadfinish') { finishRoad(); return; }
    if (act === 'roadbuild') { buildAuto(); return; }
    if (act === 'roadmanual') { const k = tool.sub; setTool('road', k); return; }
    if (act === 'roadplan') { const s0 = tool.startSnap, B = s0 && s0.lot; planRoute(B ? { B } : { x: tool.pts[tool.pts.length - 1].x, z: tool.pts[tool.pts.length - 1].z }, toolKind(), toolStyle()); return; }
    if (act === 'autoroad') { const B = G.bldgs.find(x => x.id === +b.dataset.id); if (B) { b.disabled = true; b.textContent = 'Planning…'; setTimeout(() => { if (!planRoute({ B }, B.type === 'station' ? 'rail' : 'road')) renderPanel(); }, 30); } return; }
    if (act === 'drawroad') { setTool('road', b.dataset.id); return; }
    if (act === 'skixc' || act === 'startxc') { panelState.skiStart = false; const X = act === 'skixc' ? selected.obj : xcById(+b.dataset.id), a = X.samples[0], c = X.samples[Math.min(6, X.samples.length - 1)]; xcGearOn(); enterSki(a.x, a.z, Math.atan2(c.x - a.x, c.z - a.z), X.name); return; }
    if (act === 'gear') { setGear(b.dataset.id); renderPanel(); return; }
    if (act === 'wing') { panelState.skiStart = false; startWingsuit(wingPeaks().find(pk => pk.name === b.dataset.name)); return; }
    if (act === 'jumpsub') { tool.sub = tool.lastJump = b.dataset.id; tool.hoverKey = null; clearPreview(); renderPanel(); return; }
    if (act === 'jumprot') { tool.rot = (tool.rot + Math.PI / 12) % TAU; tool.hoverKey = null; return; }
    if (act === 'skijump') { startJumpRun(selected.obj); return; }
    if (act === 'startjump') { panelState.skiStart = false; startJumpRun(JUMPS().find(x => x.id === +b.dataset.id)); return; }
    if (act === 'parksub') { tool.sub = tool.lastPark = b.dataset.id; tool.hoverKey = null; clearPreview(); renderPanel(); return; }
    if (act === 'parkrot') { tool.rot = (tool.rot + Math.PI / 4) % TAU; tool.hoverKey = null; return; }
    if (act === 'skipark') { alpineGear(); const q = parkStart(selected.obj); enterSki(q.x, q.z, q.psi, selected.obj.T.name); return; }
    if (act === 'startpark') { panelState.skiStart = false; alpineGear(); const o = PARKS().find(x => x.id === +b.dataset.id), q = parkStart(o); enterSki(q.x, q.z, q.psi, o.T.name); return; }
    if (act === 'tab') { panelState = { tab: b.dataset.tab }; renderPanel(); return; }
    if (act === 'hidemenus') { setMenus(false); return; }
    if (act === 'hints') { uiPref('hints', !uiPref('hints')); renderPanel(); return; }
    if (act === 'pmin') { PMIN.on = !PMIN.on; syncBuildUI(); renderPanel(); return; }
    if (act === 'close') { panelState.skiStart = false; if (tool.kind !== 'select') setTool('select'); select(null); }
    else if (act === 'cancel') setTool('select');
    else if (act === 'finish') finishSlope(null);
    else if (act === 'undo') undoPoint();
    else if (act === 'liftbuild') buildLift();
    else if (act === 'askdemolish') { panelState.confirm = selected.obj; renderPanel(); }
    else if (act === 'nodemolish') { panelState.confirm = null; renderPanel(); }
    else if (act === 'demolish') { panelState.confirm = null; demolish(selected); }
    else if (act === 'asknew') { panelState.newGame = true; renderPanel(); }
    else if (act === 'nonew') { panelState.newGame = false; renderPanel(); }
    else if (act === 'newgame') { panelState.newGame = false; chooseRegion(REGION.id, false); }
    else if (act === 'maps') showIntro(true, 'tycoon');
    else if (act === 'openresearch') { panelState = { tab: 'research' }; renderPanel(); }
    else if (act === 'skilift') { alpineGear(); const L = selected.obj; skiFromLift(L); }
    else if (act === 'skislope') { alpineGear(); const P = selected.obj; skiFromSlope(P); }
    else if (act === 'startlift') { panelState.skiStart = false; alpineGear(); skiFromLift(liftById(+b.dataset.id)); }
    else if (act === 'startslope') { panelState.skiStart = false; alpineGear(); skiFromSlope(slopeById(+b.dataset.id)); }
    else if (act === 'startpeak') { panelState.skiStart = false; alpineGear(); const pk = META.peaks[+b.dataset.i], q = peakSpot(pk); enterSki(q.x, q.z, null, pk.name); }
    else if (act === 'starthere') { panelState.skiStart = false; if (isLand(camCtl.tx, camCtl.tz)) enterSki(camCtl.tx, camCtl.tz, null); else toast('The center of the view is sea. Move the map to land first.', 'bad'); }
  });
  panel.addEventListener('input', e => {
    if (e.target.id === 'price') { G.price = +e.target.value; $('pricev').textContent = kr(G.price); }
  });
  // Verktøytips i diagrammet
  panel.addEventListener('pointermove', e => {
    const tip = panel.querySelector('.chart-tip'); if (!tip) return;
    const g = e.target.closest && e.target.closest('.cb');
    if (!g) { tip.hidden = true; return; }
    const box = tip.parentElement.getBoundingClientRect();
    tip.textContent = g.dataset.tip; tip.hidden = false;
    tip.style.left = clamp(e.clientX - box.left, 40, box.width - 40) + 'px'; tip.style.top = (e.clientY - box.top - 30) + 'px';
  });
  panel.addEventListener('pointerleave', () => { const tip = panel.querySelector('.chart-tip'); if (tip) tip.hidden = true; });
  // Krysshår i sesonggrafene, både i panelet og i årsrapporten
  document.addEventListener('pointermove', e => { if (e.target.closest && e.target.closest('.vchart')) vchartHover(e); else for (const w of document.querySelectorAll('.vchart')) { const t = w.querySelector('.vtip'); if (t && !t.hidden) vchartLeave({ target: t }); } });
  panel.addEventListener('change', e => {
    if (e.target.dataset && e.target.dataset.good) { goods()[e.target.dataset.good].on = e.target.checked; renderPanel(); saveLocal(); return; }
    if (e.target.dataset && e.target.dataset.decor && selected && selected.kind === 'bldg') { const c = setDecor(selected.obj, e.target.dataset.decor, e.target.checked); if (c > 0) toast(`${DECOR[e.target.dataset.decor].name} for ${kr(c)}.`, 'good'); renderPanel(); saveLocal(); return; }
    const id = e.target.id;
    if (id === 'price') { refreshDemand(); renderPanel(); saveLocal(); }
    else if (id === 'opt-lit') { tool.lit = e.target.checked; tool.hoverKey = null; }
    else if (id === 'opt-can') { tool.cannons = e.target.checked; tool.hoverKey = null; }

    else if (id === 'opt-closed') { selected.obj.closed = e.target.checked; renderPanel(); saveLocal(); }
    else if (id === 'opt-xclit') {
      const X = selected.obj, c = X.len * XC.litM;
      if (c > G.money) { toast('You can’t afford it.', 'bad'); renderPanel(); return; }
      G.money -= c; X.lit = true; toast(`${X.name} is now a floodlit trail.`, 'good'); afterBuild(); renderPanel();
    }
    else if (id === 'opt-plit' || id === 'opt-pcan') {
      const P = selected.obj, lit = id === 'opt-plit', c = P.len * (lit ? 2500 : 3500);
      if (c > G.money) { toast('You can’t afford it.', 'bad'); renderPanel(); return; }
      G.money -= c; if (lit) P.lit = true; else P.cannons = true;
      toast(lit ? `${P.name} is lit for ${kr(c)}.` : `Snow guns on ${P.name} for ${kr(c)}.`, 'good');
      afterBuild(); renderPanel();
    }
  });
  window.addEventListener('keydown', e => {
    if (e.target && e.target.closest && e.target.closest('input[type=text],textarea')) return;
    if (!$('modal').hidden) {
      // Enter på et kort eller en knapp du har gått til med Tab, velger det kortet
      const fe = document.activeElement;
      if ((e.code === 'Enter' || e.code === 'Space') && fe && fe.closest && fe.closest('#modal') && fe.dataset && fe.dataset.m) { e.preventDefault(); fe.click(); return; }
      if (e.code === 'Enter' || e.code === 'Escape') { const b = $('modal').querySelector('[data-primary]'); b && b.click(); } return; }
    if (mode === 'ski') {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Slash', 'Quote'].includes(e.code)) e.preventDefault();
      keys.add(e.code); if (!e.repeat) { keyLog(e.code, true, e.timeStamp); skiKeyDown(e.code); } return;
    }
    if (e.target && e.target.closest && e.target.closest('#panel input')) return;
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); undoLast(); return; }
    keys.add(e.code);
    if (e.repeat) return;
    if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && mode === 'build') { spinStart(false); return; }
    if ((e.code === 'AltLeft' || e.code === 'AltRight') && tool.spin) { e.preventDefault(); tool.hoverKey = null; return; }
    if (e.code === 'Space') { e.preventDefault(); setSpeed(speedIdx === 0 ? (G.lastSpeed || 1) : 0); }
    else if (e.code === 'Escape' && document.getElementById('photoview') && !document.getElementById('photoview').hidden) { document.getElementById('photoview').hidden = true; }
    else if (e.code === 'Escape' && PHOTO.on) photoEnd();
    else if (e.code === 'Escape' && WALK.on) walkEnd();
    else if (e.code === 'KeyG' && mode === 'build') { WALK.on ? walkEnd() : walkStart(); }
    else if (e.code === 'KeyP' && mode === 'build') { PHOTO.on ? photoEnd() : photoStart(); }
    else if (e.code === 'Escape') { if (!$('infomenu').hidden) { infoMenu(false); return; } if ($('viewmenu') && !$('viewmenu').hidden) { viewMenu(false); return; } if (openCatId) { openCat(null); return; } panelState.skiStart = false; onCancel(); }
    else if (e.code === 'Enter' && tool.kind === 'lift') buildLift();
    else if (e.code === 'Enter' && tool.kind === 'slope') finishSlope(null);
    else if (e.code === 'Enter' && tool.kind === 'xc') finishXC(false);
    else if (e.code === 'Enter' && tool.kind === 'road') { if (tool.auto) buildAuto(); else finishRoad(); }
    else if (e.code === 'KeyC' && tool.kind === 'road' && !tool.auto) setRoadCurve(!roadCurve);
    else if (e.code === 'Backspace' && ['road', 'slope', 'xc', 'lift'].includes(tool.kind) && tool.pts.length) undoPoint();
    else if (e.code === 'KeyM') toggleMap();
    else if (e.code === 'KeyN') musicSkip();
    else if (e.code === 'KeyV') toggleAval();
    else if (e.code === 'KeyI') infoMenu();
    else if (e.code === 'KeyT' && tool.kind === 'tmpl') { tool.bRot = ((tool.bRot || 0) + Math.PI / 4) % TAU; tool.hoverKey = null; }
    else if (e.code === 'KeyT' && tool.kind === 'bldg') { tool.bRot = ((tool.bRot || 0) + Math.PI / 4) % TAU; tool.bRotSet = true; tool.hoverKey = null; }
    else if (e.code === 'KeyT' && (tool.kind === 'park' || tool.kind === 'jump')) { tool.rot = (tool.rot + (tool.kind === 'jump' ? Math.PI / 12 : Math.PI / 4)) % TAU; tool.hoverKey = null; }
    else if (e.code === 'KeyH') setMenus(document.body.classList.contains('menus-hidden'));
    else if (e.code === 'Digit1') setSpeed(1); else if (e.code === 'Digit2') setSpeed(2); else if (e.code === 'Digit3') setSpeed(3); else if (e.code === 'Digit4') setSpeed(4);
  });
  window.addEventListener('keyup', e => { keys.delete(e.code); keyLog(e.code, false, e.timeStamp); if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && tool.spin) spinEnd(); if ((e.code === 'AltLeft' || e.code === 'AltRight') && tool.spin) tool.hoverKey = null; });
  window.addEventListener('blur', () => { keys.clear(); KEYLOG.length = 0; touchKeys.clear(); if (tool.spin && !tool.spin.sticky) spinEnd(); });
}
// Startpunkt like under en fjelltopp, i den slakeste retningen nedover
function peakSpot(pk) {
  const h0 = hAt(pk.x, pk.z); let best = null;
  for (let a = 0; a < 24; a++) {
    const ang = a / 24 * TAU, x = pk.x + Math.sin(ang) * 14, z = pk.z + Math.cos(ang) * 14;
    if (!inMap(x, z, 30)) continue;
    const g = gradAt(x, z), sl = Math.hypot(g.gx, g.gz);
    if (hAt(x, z) < h0 - 0.5 && (!best || sl < best.sl)) best = { x, z, sl };
  }
  return best || { x: pk.x, z: pk.z };
}
function skiFromLift(L) { const p = topSpot(L); enterSki(p.x, p.z, null, 'Top of ' + L.name); }
function skiFromSlope(P) {
  const a = P.samples[0], b = P.samples[Math.min(6, P.samples.length - 1)];
  enterSki(a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z), P.name);
}
function resetWorld() {
  clearSeasonal(); shipRoute = null;
  resetRoads();
  for (const L of G.lifts) removeMesh(L);
  for (const P of G.slopes) removeMesh(P);
  for (const B of G.bldgs) removeMesh(B);
  for (const o of G.park || []) removeMesh(o);
  for (const o of G.jumps || []) removeMesh(o);
  for (const X of G.xc || []) removeMesh(X);
  for (const B of G.bldgs) removeMesh(B, 'extra');
  G.xc = [];
  restoreAllTerrain();
  G.jumps = [];
  clearAvalanches();
  G.lifts = []; G.slopes = []; G.bldgs = []; G.park = [];
  agents = []; selected = null;
}

/* ---------- Toppbånd og skiskjerm ---------- */
// Målkortet øverst til venstre: de neste tre målene du ikke har nådd. «Alle» åpner hele lista i panelet.
let _goalKey = '';
function goalCard(force) {
  const el = $('goalcard'); if (!el || !G || mode !== 'build' || PLAY) { if (el) el.hidden = true; return; }
  if (typeof INFO !== 'undefined' && (INFO.mode || INFO.eff)) { el.hidden = true; _goalKey = ''; return; }
  const open = GOALS.filter(g => !G.goals[g.id]), done = GOALS.length - open.length, key = done + ':' + open.slice(0, 3).map(g => g.id).join();
  if (!force && key === _goalKey) return; _goalKey = key;
  el.hidden = !open.length;
  el.innerHTML = `<header><b>Goals</b><span class="num">${done} of ${GOALS.length} done</span><button data-g="all" title="All goals">All</button>${hideBtn('goals', 'goals and tips')}</header>
    <div class="gbar"><i style="width:${Math.round(done / GOALS.length * 100)}%"></i></div><ul>${open.slice(0, 3).map(g => `<li>${g.text}</li>`).join('')}</ul>`;
}
// Skriver bare når innholdet er endret: å sette innerHTML tvinger nettleseren til å regne ut oppsettet på nytt
function setHTML(el, h) { if (el && el._h !== h) { el._h = h; el.innerHTML = h; } }
function updateHUD() {
  goalCard();
  const T = G.today, m = minuteOf();
  const d = T ? new Date(T.date) : dateOf(Math.floor(G.t / 1440));
  $('s-wd').textContent = WD[d.getDay()];
  $('s-date').textContent = fmtDate(d);
  $('s-time').textContent = fmtClock(m);
  let chip = '';
  if (SKYU.uAurora.value > 0.25) chip = '<span class="chip aur">Northern lights</span>';
  else if (T && T.polarNight) chip = '<span class="chip dark">Polar night</span>';
  else if (T && T.midnightSun) chip = '<span class="chip sun">Midnight sun</span>';
  else chip = T && sunElev(m) > 0 ? '<span class="chip sun">Sun up</span>' : '<span class="chip dark">Dark</span>';
  if ($('s-sun').innerHTML !== chip) $('s-sun').innerHTML = chip;
  $('s-weather').textContent = T ? `${weatherName(T.weather)} ${fmtTemp(T.weather.temp)}` : '–';
  const ac = avalChip(T && T.aval); if ($('s-aval').innerHTML !== ac) $('s-aval').innerHTML = ac;
  $('s-money').textContent = kr(G.money);
  $('s-money').classList.toggle('neg', G.money < 0);
  if ($('s-resort')) {
    if ($('s-resort').textContent !== REGION.name) $('s-resort').textContent = REGION.name;
    const dr = T ? T.revenue - T.costs : 0, cd = T && (T.revenue || T.costs) ? `${dr >= 0 ? '+' : '−'}${krShort(Math.abs(dr))} today` : '';
    const ce = $('s-cashd'); if (ce.textContent !== cd) { ce.textContent = cd; ce.className = 'num ' + (dr >= 0 ? 'pos' : 'neg'); }
    const oh = T ? `${NF.format(agents.length)} on the hill` : ''; if ($('s-onhill').textContent !== oh) $('s-onhill').textContent = oh;
    $('s-repbar').style.width = Math.round(clamp(G.rep, 0, 1) * 100) + '%';
  }
  $('s-guests').textContent = T ? NF.format(T.skiers + T.tourists + (T.sledders || 0) + (T.bikers || 0) + (T.xcSkiers || 0)) : '0';
  $('s-rep').textContent = Math.round(G.rep * 100) + ' %';
  if (mode === 'ski') {
    $('sk-clock').textContent = fmtClock(m);
    $('sk-speed').textContent = Math.round(sk.vel.length() * 3.6);
    const alt = NF.format(Math.round(sk.pos.y)) + ' m' + ({ pole: ' · poling', skate: ' · skating', carve: ' · carving', skid: ' · skid', hockey: sk.gear === 'board' ? ' · skid' : ' · hockey stop', plough: ' · snowplow', heels: ' · braking', air: ' · airborne', rail: ' · rail', herring: ' · herringbone' }[sk.tech] || '')
      + (sk.gear === 'xc' && !sk.comp && !sk.jump ? `<br>Energy ${stamBar()}` : '') + trickHUD();
    setHTML($('sk-alt'), alt);
    const P = sk.ride ? null : sk.piste;
    const C = sk.condO, cc = C && !sk.ride ? ` <span class="cond" style="border-color:${C.css}">${C.name}${C.id === 'powder' ? ' ' + powderDepth() + ' cm' : ''}</span>` : '';
    const ph = (sk.ride ? `Riding up ${esc(sk.ride.L.name)}` : P ? `${slopeChip(P)} ${esc(P.name)}` : 'Off piste') + cc;
    setHTML($('sk-piste'), ph);
    // I heisen står navnet øverst til venstre, men ikke med delt skjerm (der er det feltet skjult)
    $('sk-piste').hidden = !!(sk.jump && sk.jump.phase !== 'out') || !!sk.wing || (!!sk.ride && !$('skihud').classList.contains('split'));
    setHTML($('sk-msg'), sk.msgT > 0 && !RP.on && !(sk.flow && sk.flow.stamp && flowOn()) ? `${esc(sk.msg)}${sk.msgSub ? `<small>${esc(sk.msgSub)}</small>` : ''}` : '');
    let at = !sk.ride && T ? avalAt(sk.pos.x, sk.pos.z) : 0;
    if (at === 1 && T.aval < 2) at = 0;
    if (sk.jump && sk.jump.phase !== 'out' || sk.wing) at = 0;
    const az = $('sk-aval');
    if (PLAY) at = 0;
    az.hidden = !at;
    if (at) { const h = `${at === 2 ? 'Steep avalanche terrain' : 'Avalanche runout zone'} · danger level ${avalChip(T.aval)}`; if (az.innerHTML !== h) az.innerHTML = h; }
    const cp = $('sk-comp'), sc = $('sk-score');
    const grm = sk.gear === 'groomer';
    cp.hidden = !sk.comp && !sk.jump && !sk.wing && !mission && !grm; if (sk.wing) setHTML(cp, wingHUD()); else if (sk.jump) setHTML(cp, jumpHUD()); else if (sk.comp) setHTML(cp, compHUD()); else if (mission) setHTML(cp, missionHUD()); else if (grm) setHTML(cp, groomHUD());
    az.classList.toggle('low', !cp.hidden);
    const cbm = sk.combo && sk.combo.n > 1 ? Math.min(4, 1 + 0.5 * (sk.combo.n - 1)) : 0;
    sc.hidden = !!sk.comp || !sk.score; if (sk.score) sc.textContent = `Tricks: ${NF.format(sk.score)} points${cbm ? ` · combo ×${NF1.format(cbm)}` : ''}`;
    const pr = $('sk-prompt');
    const mp = missionPrompt();
    if (mp) { pr.hidden = false; pr.innerHTML = mp; }
    else if (sk.ride) { pr.hidden = false; pr.innerHTML = 'Skip the ride <span class="kbd">E</span>'; }
    else if (sk.nearLift) { pr.hidden = false; pr.innerHTML = `Take ${esc(sk.nearLift.name)} <span class="kbd">E</span>`; }
    else if (sk.nearRange) { pr.hidden = false; pr.innerHTML = 'Shoot a series at the range <span class="kbd">E</span>'; }
    else pr.hidden = true;
    p2HUD();
    if (!$('skihud').classList.contains('split')) skiHUD(fmtClock(m));
  }
}

/* ---------- Etiketter ---------- */
function refreshLabels() {
  const items = [];
  for (const l of LANDMARKS) {
    const h = Math.max(hAt(l.x, l.z), 0);
    items.push({ x: l.x, y: h + (l.kind === 'peak' ? 30 : 20), z: l.z, kind: l.kind, text: l.kind === 'peak' ? `${l.name} ${Math.round(h)}` : l.name, max: 14000 });
  }
  const seen = new Set();
  for (const nb of (META.named || [])) {
    if (seen.has(nb.name) || nb.name.length > 26) continue; seen.add(nb.name);
    const B = bldgAt(nb.x, nb.z, 4);
    items.push({ x: nb.x, y: hAt(nb.x, nb.z) + (B ? B.h : 8) + 6, z: nb.z, kind: 'poi', text: nb.name, max: 2400 });
  }
  for (const L of G.lifts) { const mp = L.path[Math.floor(L.path.length / 2)], mid = L.path.length > 2 ? mp : { x: (L.a.x + L.b.x) / 2, y: (L.botH + L.topH) / 2 + 30, z: (L.a.z + L.b.z) / 2 }; items.push({ x: mid.x, y: mid.y + 12, z: mid.z, kind: 'lift', text: L.name, max: 6500 }); }
  for (const P of G.slopes) { const s = P.samples[Math.floor(P.samples.length * 0.35)]; items.push({ x: s.x, y: s.y + 12, z: s.z, kind: 'slope', text: P.name, bg: DIFF[P.diff].css, max: 4500 }); }
  setLabels(items);
}

/* ---------- Modaler ---------- */
function showModal(html, onPrimary) {
  const m = $('modal'); m.innerHTML = html; m.hidden = false; m.classList.remove('home');
  m.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => { m.hidden = true; onPrimary && onPrimary(b.dataset.m); canvas.focus({ preventScroll: true }); }));
}
// Menyene før du har begynt å spille (hovedmenyen, kartet og løypene): bildet av Stomp Mountain bak, i tida på dagen
// du har valgt, i stedet for anlegget som er lastet i bakgrunnen. Så lenge det står der, tegnes ikke 3D-scenen.
function menuBg(on) { const m = $('modal'); m.classList.toggle('home', !!on); if (on) m.style.setProperty('--menubg', `url(runs/mountain-${presetTod}.jpg)`); }
const menuBgOn = () => { const m = $('modal'); return !m.hidden && m.classList.contains('home'); };
// Hovedmenyen: velg mellom å kjøre ferdige løyper med en gang (Ride) og å bygge ditt eget anlegg (Tycoon)
function showIntro(help, view = 'home') {
  const cur = G && (G.region || REGION.id), inGame = help && !PLAY;
  const cards = REGIONS.filter(r => (!r.world || WORLD_ON) && (!r.synth || r.tycoon)).map((r, i) => {
    const save = readLocal(r.id), isCur = inGame && cur === r.id;
    const prim = (inGame ? isCur : i === 0) ? ' data-primary' : '';
    const sd = save ? new Date(2026 + (save.season || 0), 10, 1 + Math.floor(save.t / 1440)) : null;
    const btns = isCur ? `<button class="btn pri" data-m="close"${prim}>Back to the game</button><button class="btn" data-m="new:${r.id}">New season</button>`
      : save ? `<button class="btn pri" data-m="load:${r.id}"${prim}>Continue</button><button class="btn" data-m="new:${r.id}">New season</button>`
      : `<button class="btn pri" data-m="new:${r.id}"${prim}>Start here</button>`;
    return `<div class="map-card${isCur ? ' cur' : ''}"><div class="map-tag">${esc(r.tag)}</div><h3>${esc(r.name)}</h3><p>${esc(r.sub)}</p>
      ${save ? `<p class="map-save">Saved resort: ${fmtDate(sd)} · ${kr(save.money)}</p>` : ''}<div class="btnrow">${btns}</div></div>`;
  }).join('') + genCard(inGame, cur);
  const hero = `<div class="hero" style="background:radial-gradient(120% 90% at 15% -10%,rgba(91,227,160,.38),transparent 55%),radial-gradient(90% 80% at 95% 0%,rgba(168,35,126,.35),transparent 60%),var(--night)">
    <div class="eyebrow">Real mountains · ride or build</div><h1 class="logo-h">${stompLogo({ height: 118 })}</h1>
    <p class="lede">Ski real mountains from around the world. Jump straight into a run, or build your own resort from the first lift.</p></div>`;
  const back = `<div class="btnrow"><button class="btn" data-m="mode:home">← Main menu</button>${inGame ? '<button class="btn" data-m="close">Back to the game</button>' : ''}</div>`;
  const help1 = `<div class="cols"><div><h4>How to play</h4><ul>
      <li>Build a lift: click the base and the top station.</li><li>Make pistes from the top of a lift down to a base station. The steepness decides the color.</li>
      <li>Guests arrive by car, bus or train. Parking only works with a road to the road network. Keep an eye on lines, snow and reputation.</li><li>Far north, the polar night starts in late November. Lit pistes stay open.</li><li>Build a terrain park with jumps and rails. When the resort is big enough, you can host competitions and race yourself.</li><li>Steep, open mountainsides are avalanche terrain. Watch the danger level, because now and then a slide comes down.</li><li>Build ski jumps from K30 to K120 and jump yourself. Under Operations you run the groomers and ski patrol, and under Economy you decide what the café and shop sell.</li></ul></div>
    <div><h4>Controls</h4><ul><li>Drag to move the map. Right-click and drag to rotate. Wheel or two fingers to zoom.</li>
      <li><span class="kbd">Space</span> pause · <span class="kbd">M</span> topo map · <span class="kbd">I</span> info views · <span class="kbd">V</span> avalanche terrain · <span class="kbd">Esc</span> cancel</li>
      <li>On skis: <span class="kbd">A</span> <span class="kbd">D</span> turn, <span class="kbd">W</span> tuck, <span class="kbd">S</span> brake, <span class="kbd">E</span> lift. Hold <span class="kbd">Space</span> to charge a jump and release to pop. In the air: <span class="kbd">S</span>/<span class="kbd">W</span> flip, <span class="kbd">A</span>/<span class="kbd">D</span> spin, both for a cork, <span class="kbd">Shift</span> grab. <span class="kbd">G</span> switches to snowboard or sled.</li></ul></div></div>`;
  const credits = `<p class="credits">World map: Natural Earth (public domain). Terrain: © Kartverket, 10 m digital terrain model (via AWS Terrain Tiles). Land cover: © ESA WorldCover 2021, Copernicus Sentinel data (CC BY 4.0). Forest density and tree height: Meta and World Resources Institute, High Resolution Canopy Height Maps (CC BY 4.0). Buildings, roads and place names: © OpenStreetMap contributors (ODbL), via Overture Maps. Each map covers 9 × 9 km, with 10 m contour lines in map mode.</p>`;
  let body;
  if (view === 'ride') body = `<div class="body">${back}<h4>Runs</h4><p class="muted" style="margin:-4px 0 10px">Fixed runs on real terrain. Everyone rides the same runs, so times and points can be compared on the shared leaderboard.</p><div class="maps">${presetCards()}</div></div>`;
  else if (view === 'tycoon') body = `<div class="body">${back}<h4>Choose a map</h4><div class="maps">${cards}</div>${help1}</div>`;
  else body = `<div class="body">${inGame ? '<div class="btnrow"><button class="btn pri" data-m="close" data-primary>Back to the game</button><button class="btn" data-m="guide">Starter guide</button></div>' : ''}<div class="modes">
      <div class="mode-card ride"><div class="map-tag">Ride</div><h3>Jump straight in</h3><p>Stomp Mountain with lifts, a huge park, big air and a K120. Plus downhill, slalom and freeride on real mountains.</p><div class="btnrow"><button class="btn pri" data-m="mode:ride"${inGame ? '' : ' data-primary'}>Ride now</button></div></div>
      <div class="mode-card tycoon"><div class="map-tag">Tycoon</div><h3>Build a resort</h3><p>Lifts, pistes, hotels, a terrain park and competitions. Keep the guests happy through a whole season, then ski what you built.</p><div class="btnrow"><button class="btn pri" data-m="mode:tycoon">Build a resort</button></div></div>
    </div>${credits}</div>`;
  // help: menyen er åpnet fra et anlegg du spiller, og da står anlegget bak
  const home = !help && !(PLAY && mode === 'ski');
  showModal(`<div class="card aurora" role="dialog" aria-modal="true" aria-label="Main menu">${hero}${body}</div>`, (m) => {
    const [act, id] = m.split(':');
    if (act === 'close') { renderPanel(); return; }
    // Jump straight in: kartet over Stomp Mountain er hovedskjermen, de andre løypene ligger bak det
    if (act === 'mode' && id === 'ride') { mtnMap({ help }); return; }
    if (act === 'mode') { showIntro(help, id); return; }
    if (act === 'run') { startPreset(id); return; }
    if (act === 'gen') { showGenMap(help); return; }
    if (act === 'guide') { renderPanel(); guideStart(true); return; }
    chooseRegion(id, act === 'load');
  });
  menuBg(home);
}
// Innstillinger: sommer for dette anlegget, lyd og kamera for deg
function showSettings() {
  const st = settings(), day = G.today ? G.today.day : 0;
  // På ski står alt stille mens innstillingene er åpne. I de ferdige løypene finnes det ikke noe anlegg å velge sommer for.
  const onSki = mode === 'ski', noResort = !!PLAY;
  if (onSki) { sk.hold = true; keys.clear(); }
  const html = `<div class="card" role="dialog" aria-modal="true" aria-label="Settings"><div class="hero"><div class="eyebrow">${esc(REGION.name)}</div><h1>Settings</h1></div>
    <div class="body settings">
      ${noResort ? '' : `<label class="toggle big"><input type="checkbox" id="set-summer" ${st.summer ? 'checked' : ''}><span><b>Summer season</b><br><small>Keep playing from June to October with green mountains, midnight sun, tourists and bike trails. If you turn it off, the season ends when the snow melts in June.</small></span></label>
      ${!st.summer || day < 226 ? '' : '<p class="warnbox">It’s already summer. If you turn summer off, the season ends tomorrow.</p>'}`}
      <label class="toggle big"><input type="checkbox" id="set-sound" ${soundOn ? 'checked' : ''}><span><b>Sound</b><br><small>Wind, snow, lifts, jumps and signals.</small></span></label>
      <label class="toggle big"><input type="checkbox" id="set-music" ${musicOn ? 'checked' : ''}><span><b>Music</b><br><small>Requires sound to be on.</small></span></label>
      <label class="toggle big"><select id="set-msrc" aria-label="Music"><option value="pivan"${musicSrc === 'pivan' ? ' selected' : ''}>${ARTIST} · ${TRACKS.length} tracks</option><option value="synth"${musicSrc === 'synth' ? ' selected' : ''}>Built-in music</option></select><span><b>What plays</b><br><small>Beats by ${ARTIST} in random order (N skips to the next track), or the built-in music: calm while you build, more tempo in the races.</small></span></label>
      <label class="toggle big"><input type="range" id="set-mvol" min="0" max="100" step="5" value="${Math.round(musicVol * 100)}" aria-label="Music volume"><span><b>Music volume</b><br><small>${radio.cur && radioActive() ? `Now playing: <b>${esc(radio.cur.name)}</b> · ${ARTIST}` : 'How loud the music is compared with the rest of the sound.'}</small></span></label>
      ${radioActive() && radio.cur ? '<div class="btnrow"><button class="btn" data-m="nexttrack">Next track ⏭</button></div>' : ''}
      <label class="toggle big"><input type="range" id="set-fxvol" min="0" max="100" step="5" value="${Math.round(fxVol * 100)}" aria-label="Effects volume"><span><b>Effects volume</b><br><small>Skis on the snow, landings, crashes, lift clicks, buttons and signals.</small></span></label>
      <label class="toggle big"><input type="range" id="set-ambvol" min="0" max="100" step="5" value="${Math.round(ambVol * 100)}" aria-label="Ambience volume"><span><b>Ambience volume</b><br><small>Wind and weather, people talking, crowds, the lift machinery and the music from the après bar.</small></span></label>
      <label class="toggle big"><input type="checkbox" id="set-fp" ${sk.cam === 'first' ? 'checked' : ''}><span><b>First person on skis</b><br><small>The camera sits in your helmet. You can also switch with C while skiing.</small></span></label>
      <label class="toggle big"><select id="set-gfx" aria-label="Graphics"><option value="auto"${gfxAuto ? ' selected' : ''}>Auto (now ${GFX[gfxLevel].label})</option>${Object.entries(GFX).map(([k, v]) => `<option value="${k}"${!gfxAuto && gfxLevel === k ? ' selected' : ''}>${v.label}</option>`).join('')}</select><span><b>Graphics</b><br><small>Shadows, light and image quality. Auto adjusts the resolution and level to keep the game smooth on your machine. Pick a level to lock it.</small></span></label>
      <label class="toggle big"><select id="set-phys" aria-label="Ski physics"><option value="sim"${physMode === 'sim' ? ' selected' : ''}>Simulation</option><option value="arcade"${physMode === 'arcade' ? ' selected' : ''}>Arcade</option></select><span><b>Ski physics</b><br><small>Simulation: A/D tips the skis onto their edges and they carve an arc. Too much speed or ice and they skid. Arcade: simpler steering that turns right away.</small></span></label>
      <label class="toggle big"><select id="set-tricks" aria-label="Trick help"><option value="real"${trickMode === 'real' ? ' selected' : ''}>No help</option><option value="mid"${trickMode === 'mid' ? ' selected' : ''}>Some help</option><option value="easy"${trickMode === 'easy' ? ' selected' : ''}>Full help</option></select><span><b>Trick help</b><br><small>No help: hold A/D to spin and S/W to flip, let go to stop. Where your body stops is how you land. Some help: let go and the body finishes the rotation and lands it, but you start tricks at the lip or just after. Full help: the same at any time, with more room on the landing.</small></span></label>
      <label class="toggle big"><select id="set-skis" aria-label="Skis">${Object.entries(SKI_TYPES).map(([k, v]) => `<option value="${k}"${skiType === k ? ' selected' : ''}>${esc(v.name)}</option>`).join('')}</select><span><b>Skis</b><br><small>${Object.values(SKI_TYPES).map(v => `<b>${esc(v.name)}:</b> ${esc(v.desc)}`).join('<br>')}</small></span></label>
      <label class="toggle big"><select id="set-sens" aria-label="Rotation speed in the air">${[[0.75, 'Calm'], [1, 'Normal'], [1.3, 'Fast']].map(([v, n]) => `<option value="${v}"${(st.trickSens || 1) === v ? ' selected' : ''}>${n}</option>`).join('')}</select><span><b>Rotation speed in the air</b><br><small>How fast flips, spins and corks rotate while you hold the key. Choose calm if the tricks spin too fast.</small></span></label>
      <label class="toggle big"><input type="checkbox" id="set-rpbtn" ${rpBtnOn ? 'checked' : ''}><span><b>Offer replays</b><br><small>After a crash or a big trick a Replay button shows for a few seconds. Tap ✕ to close it. Turn it off here; V still plays the replay.</small></span></label>
      <label class="toggle big"><input type="checkbox" id="set-fps" ${FPS.on ? 'checked' : ''}><span><b>Show FPS</b><br><small>Frames per second in the corner, with time per frame, draw calls and triangles. Handy for picking the graphics level.</small></span></label>
      <label class="toggle big"><input type="checkbox" id="set-jlog" ${JL.on ? 'checked' : ''}><span><b>Show jump data</b><br><small>Air time, rotation speed and landing for the last jump, with a button that copies the log.</small></span></label>
      <label class="toggle big"><input type="checkbox" id="set-pace" ${PACE.on ? 'checked' : ''}><span><b>Even frame rate</b><br><small>When the machine can’t keep up with the screen, every picture stays up equally long (for example 20 or 30 a second). Motion looks smoother.</small></span></label>
      <label class="toggle big"><input type="checkbox" id="set-help" ${sk.helpOff ? '' : 'checked'}><span><b>Show the keys on skis</b><br><small>The list in the corner that shows how to control. You can also hide it with H while skiing.</small></span></label>
      <div class="btnrow"><button class="btn" data-m="avatar">Make your own skier</button></div>
      <div class="btnrow"><button class="btn pri" data-m="ok" data-primary>${onSki ? 'Back to skiing' : 'Done'}</button></div>
    </div></div>`;
  setTimeout(() => {
    // Volumet endres mens du drar, så du hører forskjellen med en gang
    const live = (id, fn) => { const e = $(id); if (e) e.addEventListener('input', () => { fn((parseFloat(e.value) || 0) / 100); if (id === 'set-fxvol') sfx('click'); }); };
    live('set-mvol', setMusicVol); live('set-fxvol', setFxVol); live('set-ambvol', setAmbVol);
  }, 0);
  showModal(html, m => {
    const sum = $('set-summer') ? $('set-summer').checked : st.summer, snd = $('set-sound').checked, fp = $('set-fp').checked;
    setMusicSrc($('set-msrc').value); setMusicVol((parseFloat($('set-mvol').value) || 0) / 100);
    setFxVol((parseFloat($('set-fxvol').value) || 0) / 100); setAmbVol((parseFloat($('set-ambvol').value) || 0) / 100);
    if ($('set-music').checked !== musicOn) setMusic($('set-music').checked);
    if ($('set-help').checked === sk.helpOff) setHelp($('set-help').checked);
    setGfx($('set-gfx').value); setPhys($('set-phys').value); setTrickMode($('set-tricks').value);
    setRpBtn($('set-rpbtn').checked); setFps($('set-fps').checked); jlSet($('set-jlog').checked); if ($('set-pace').checked !== PACE.on) setPace($('set-pace').checked); setSkiType($('set-skis').value); st.summer = sum; setSound(snd); st.trickSens = parseFloat($('set-sens').value) || 1;
    if (fp !== (sk.cam === 'first')) setCam(fp ? 'first' : 'close', true);
    saveLocal(); renderPanel();
    if (m === 'avatar') showAvatar();
    if (m === 'nexttrack') { musicSkip(); showSettings(); }
  });
}
async function switchRegion(id) {
  if (mode === 'ski') exitSki();
  if (G) { saveLocal(); resetWorld(); G.paused = true; }
  const ld = $('loading'); ld.textContent = 'Loading map …'; ld.hidden = false;
  await new Promise(r => setTimeout(r, 40));
  await loadRegion(id); buildMasks(); buildTerrain();
  treeFocus = { x: 1e9, z: 1e9, r: 0 };
  ld.hidden = true;
}
// Kortet for et laget fjell i kartlista
function genCard(inGame, cur) {
  const save = readLocal('gen'), R = save ? genRestore(save) : null, isCur = inGame && cur === 'gen' && R;
  const sd = save ? new Date(2026 + (save.season || 0), 10, 1 + Math.floor(save.t / 1440)) : null;
  const btns = isCur ? `<button class="btn pri" data-m="close">Back to the game</button><button class="btn" data-m="gen">Another mountain</button>`
    : R ? `<button class="btn pri" data-m="load:gen">Continue</button><button class="btn" data-m="gen">Another mountain</button>`
    : `<button class="btn pri" data-m="gen">Pick a spot</button>`;
  return `<div class="map-card gen${isCur ? ' cur' : ''}"><div class="map-tag">${R ? esc(R.tag) : 'Anywhere in the world'}</div><h3>${R ? esc(R.name) : 'Make a mountain'}</h3>
    <p>${R ? esc(R.sub) : 'Pick any spot on the world map. The game makes up a mountain that fits it, with the sun, polar night and tree line of that place.'}</p>
    ${save && R ? `<p class="map-save">Saved resort: ${fmtDate(sd)} · ${kr(save.money)}</p>` : ''}<div class="btnrow">${btns}</div></div>`;
}
async function chooseRegion(id, load, fresh) {
  if (mode === 'ski') exitSki();
  if (!G || REGION.id !== id || fresh) await switchRegion(id);
  else { if (load) saveLocal(); resetWorld(); }
  const d = load ? readLocal(id) : null;
  if (d) loadGame(d); else newGame();
  Object.assign(camCtl, REGION.cam);
  panelState = { confirm: null, skiStart: false, newGame: false };
  refreshLabels(); renderPanel(); refreshToolLocks(); saveLocal();
  toast(d ? `Welcome back to ${REGION.name}.` : `New season in ${REGION.name}. Good luck!`);
}
function showSeasonEnd() {
  const days = G.days, guests = days.reduce((s, d) => s + d.skiers + d.tourists, 0), res = days.reduce((s, d) => s + d.res, 0);
  const best = days.reduce((b, d) => (!b || d.skiers > b.skiers ? d : b), null);
  const html = `<div class="card" role="dialog" aria-modal="true" aria-label="End of season"><div class="hero" style="background:radial-gradient(120% 100% at 50% -20%,rgba(240,185,76,.4),transparent 60%),var(--night)">
    <div class="eyebrow">${settings().summer ? 'Autumn and first snow' : 'Midnight sun and bare ground'}</div><h1>The ${2026 + G.season}/${String(27 + G.season).padStart(2, '0')} season is over</h1>
    <p class="lede">${settings().summer ? 'A whole year of winter, summer and autumn is over.' : 'The snow has retreated up the mountain.'} Here are the accounts.</p></div>
    <div class="body"><dl class="kv"><dt>Total guests</dt><dd>${NF.format(guests)}</dd><dt>Season result</dt><dd class="${res >= 0 ? 'pos' : 'neg'}">${kr(res)}</dd>
    <dt>Best day</dt><dd>${best ? fmtDate(new Date(best.date)) + ' · ' + NF.format(best.skiers) + ' skiers' : '–'}</dd><dt>Reputation</dt><dd>${Math.round(G.rep * 100)} %</dd><dt>Cash</dt><dd>${kr(G.money)}</dd></dl>
    <div class="sec">Annual report</div>${seasonReport()}
    <div class="btnrow"><button class="btn pri" data-m="next" data-primary>Start the next season</button></div></div></div>`;
  showModal(html, () => { nextSeason(); renderPanel(); });
}

/* ---------- Synlige gjester, vogner og snøfall ---------- */
const _col = new THREE.Color();
// Bare stolene og gondolene som er i bildet og innenfor en rimelig avstand tegnes (med skyggene sine). Før ble alle
// tegnet hver gang, også de bak deg og flere kilometer unna: på et stort fjell over en halv million trekanter, to ganger.
const _cfr = new THREE.Frustum(), _cpm = new THREE.Matrix4(), _csp = new THREE.Sphere();
function updateCarriers() {
  const cnt = { chair: 0, chair6: 0, gondola: 0, tbar: 0, tram: 0 }, tm = U.uTime.value;
  const two = typeof splitOn === 'function' && splitOn(), cp = camera.position;
  const far = mode === 'ski' ? (gfxLevel === 'high' || gfxLevel === 'ultra' ? 1300 : 900) : 3500, far2 = far * far;
  camera.updateMatrixWorld(); _cpm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _cfr.setFromProjectionMatrix(_cpm);
  // Hvor mange som sitter på vei opp (og noen turister på vei ned i gondolen): hver gjest i simuleringen er en gruppe
  for (const L of G.lifts) { L._up = 0; L._dn = 0; }
  const gpa = (G.today && G.today.gpa) || 1;
  for (const a of agents) if (!a.dead && a.L && (a.state === 'up' || a.state === 'down')) { if (a.state === 'up') a.L._up += gpa; else a.L._dn += gpa; }
  ridersBegin();
  for (const L of G.lifts) {
    const T = LIFT_TYPES[L.type], M = carrierMeshes[L.type], ang = Math.atan2(L.dx, L.dz);
    if (!M) continue;
    const nSeat = SEATS[L.type] ? SEATS[L.type].length : 0, nCar = T.spacing ? Math.max(1, L.plen / T.spacing) : 1;
    const per = { 1: (L._up || 0) / nCar, '-1': (L._dn || 0) / nCar };
    const put = (t, side, k, id) => {
      if (cnt[L.type] >= M.count + 1e9 || cnt[L.type] >= M.instanceMatrix.count) return;
      liftPoint(L, t, side, false, _p);
      _v.set(_p.x, _p.y + T.hang, _p.z);
      if (!two) { const dx = _v.x - cp.x, dy = _v.y - cp.y, dz = _v.z - cp.z; if (dx * dx + dy * dy + dz * dz > far2 || !_cfr.intersectsSphere(_csp.set(_v, 9))) return; }
      const sw = L.open ? Math.sin(tm * 1.3 + k * 1.7) * 0.025 : 0; _q.setFromEuler(_e.set(sw, ang + (side < 0 ? Math.PI : 0), 0, 'YXZ')); _s.set(1, 1, 1);
      M.setMatrixAt(cnt[L.type]++, _m4.compose(_v, _q, _s));
      if (nSeat && id != null) {
        // Like mange i hver vogn som det er gjester på vei, fordelt med en fast tilfeldighet per vogn
        const f = per[side], h = ((id * 2246822519 + L.id * 3266489917) >>> 0) / 4294967296;
        const n = Math.min(nSeat, Math.floor(f) + (h < f - Math.floor(f) ? 1 : 0));
        if (n > 0 && t > 0.02 && t < 0.98) ridersPut(L, _m4, id, n);
      }
    };
    if (L.type === 'tram') {
      const travel = L.plen / T.speed, cyc = 2 * travel + 120, ph = (L.phase / T.speed) % cyc;
      let t = ph < 60 ? 0 : ph < 60 + travel ? (ph - 60) / travel : ph < 120 + travel ? 1 : 1 - (ph - 120 - travel) / travel;
      t = t * t * (3 - 2 * t);
      put(t, 1, 0); put(1 - t, -1, 1);
    } else {
      const loop = 2 * L.plen, base = Math.floor(L.phase / T.spacing); let k = 0;
      for (let d = L.phase % T.spacing; d < loop; d += T.spacing) {
        const up = d < L.plen; put(up ? d / L.plen : 1 - (d - L.plen) / L.plen, up ? 1 : -1, k, k - base + 100000); k++;
      }
    }
  }
  for (const t in carrierMeshes) { const M = carrierMeshes[t]; M.count = cnt[t]; M.instanceMatrix.needsUpdate = true; }
  for (const t in carrierGlass) carrierGlass[t].count = cnt[t];
  ridersEnd();
}
function updateAgentsVis() {
  const ga = agentPts.geometry, pos = ga.attributes.position.array, col = ga.attributes.acol.array;
  { const now = performance.now() / 1000; SL.dt = Math.min(0.1, Math.max(0, now - (SL.t || now))); SL.t = now; if (SL.patrol.length) patrolFrame(SL.dt); }
  for (const L of G.lifts) L.queue.forEach((a, i) => { a.qi = i; });
  let n = 0, f = 0;
  PEOPLE_NEAR.length = 0; if (mode !== 'ski') hideSlopers();
  const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, near = mode === 'ski' ? 380 : 700, c2 = splitOn() ? camera2.position : null;
  for (const a of agents) {
    if (a.dead) continue;
    // I stolene og gondolene vises de som sittende gjester (updateCarriers), og i kabinbanen er de inne i kabinen
    if (a.L && (a.state === 'up' || a.state === 'down') && (a.L.type === 'tram' || SEATS[a.L.type])) continue;
    const px = a.x, pz = a.z;
    agentPos(a, _p); a.x = _p.x; a.y = _p.y; a.z = _p.z;
    if (Math.abs(a.x - px) + Math.abs(a.z - pz) > 0.05) a.hd = Math.atan2(a.x - px, a.z - pz);
    let d = Math.hypot(a.x - cx, a.y - cy, a.z - cz);
    if (c2) d = Math.min(d, Math.hypot(a.x - c2.x, a.y - c2.y, a.z - c2.z));
    // Gjestene nær deg når du står på ski: ekte skiløpere med kropp, ski og staver (people.js), som lever i bakken
    if (mode === 'ski' && a.state === 'ski' && d < 220) skierLife(a, SL.dt || 0);
    if (mode === 'ski' && a.state === 'ski' && d < 140 && PEOPLE_NEAR.length < SLOPER_MAX) {
      const fallen = a.fall || a.hurt, still = fallen || a.stop;
      PEOPLE_NEAR.push({ x: a.x, y: a.y - (fallen ? 0.3 : 0), z: a.z, hd: (a.hd || 0) + (a.stop ? 1.1 * Math.sign(a.av || 1) : 0), lean: still ? 0 : Math.sin(a.s / 16 + a.phase) * 0.45, crouch: fallen ? 0.6 : a.stop ? 0 : 0.15, roll: fallen ? 1.4 * (a.fall || 1) : 0 });
      continue;
    }
    if (d < near && f < MAXFIG) {
      _v.set(a.x, a.y - (a.state === 'up' && !onGroundLift(a.L.type) ? 0.4 : 0), a.z); _q.setFromEuler(_e.set(0, a.hd || 0, a.state === 'ski' ? Math.sin(a.s / 16 + a.phase) * 0.25 : 0)); _s.set(1, 1, 1);
      _m4.compose(_v, _q, _s); agentBody.setMatrixAt(f, _m4); agentHead.setMatrixAt(f, _m4); _col.setRGB(...a.col); agentBody.setColorAt(f, _col); f++;
      if (mode === 'ski') continue;
    }
    if (n < MAXAGENT) {
      pos[n * 3] = a.x; pos[n * 3 + 1] = a.y + 1.5; pos[n * 3 + 2] = a.z;
      col[n * 3] = a.col[0]; col[n * 3 + 1] = a.col[1]; col[n * 3 + 2] = a.col[2]; n++;
    }
  }
  // Skipatruljen på vei til en skadd gjest: rød jakke
  for (const q of SL.patrol) if (f < MAXFIG) { _v.set(q.x, q.y - (q.phase === 'help' ? 0.45 : 0), q.z); _q.setFromEuler(_e.set(0, q.hd, 0)); _s.set(1, 1, 1); _m4.compose(_v, _q, _s); agentBody.setMatrixAt(f, _m4); agentHead.setMatrixAt(f, _m4); _col.setRGB(0.86, 0.1, 0.1); agentBody.setColorAt(f, _col); f++; }
  ga.setDrawRange(0, n); ga.attributes.position.needsUpdate = true; ga.attributes.acol.needsUpdate = true;
  agentPts.material.uniforms.uScale.value = 4600 * renderer.getPixelRatio();
  agentBody.count = agentHead.count = f;
  agentBody.instanceMatrix.needsUpdate = agentHead.instanceMatrix.needsUpdate = true;
  if (agentBody.instanceColor) agentBody.instanceColor.needsUpdate = true;
}
function updateSnowfall(dt) {
  const W = G.today ? G.today.weather : { type: 'clear', wind: 2, windDir: 0 }, w = W.type;
  snowPts.visible = w === 'snow' || w === 'storm' || w === 'rain';
  if (!snowPts.visible) return;
  snowPts.position.copy(camera.position); snowPts.material.uniforms.uNearCut.value = mode === 'build' && !WALK.on && camCtl.dist > 40 ? 1 : 0;
  const a = snowPts.geometry.attributes.position.array, sz = snowPts.geometry.attributes.aS.array, t = U.uTime.value;
  const rain = w === 'rain', ws = (W.wind || 2) * (rain ? 0.25 : 0.45), wx = Math.sin(W.windDir || 0) * ws, wz = Math.cos(W.windDir || 0) * ws;
  for (let i = 0, k = 0; i < a.length; i += 3, k++) {
    const s = sz[k];
    a[i + 1] -= (rain ? 7 + s * 20 : (0.7 + s * 9) * (w === 'storm' ? 1.6 : 1)) * dt;
    a[i] += (wx + Math.sin(t * 1.3 + k) * 0.6) * dt; a[i + 2] += (wz + Math.cos(t * 1.1 + k * 0.7) * 0.5) * dt;
    if (a[i + 1] < -60) a[i + 1] += 120;
    if (a[i] > 60) a[i] -= 120; else if (a[i] < -60) a[i] += 120;
    if (a[i + 2] > 60) a[i + 2] -= 120; else if (a[i + 2] < -60) a[i + 2] += 120;
  }
  snowPts.material.uniforms.uRain.value = rain ? 1 : 0;
  snowPts.geometry.attributes.position.needsUpdate = true;
  const m = snowPts.material.uniforms;
  m.uScale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * DEG / 2));
  m.uCol.value.copy(U.uSkyCol.value).multiplyScalar(0.9).add(_col.copy(U.uSunCol.value).multiplyScalar(0.4));
  m.uCol.value.r = clamp(m.uCol.value.r, 0.35, 1); m.uCol.value.g = clamp(m.uCol.value.g, 0.38, 1); m.uCol.value.b = clamp(m.uCol.value.b, 0.45, 1);
}

/* ================= Hovedløkka ================= */
let lastT = performance.now(), hudT = 0, panelT = 0;
/* ---------- FPS-måler ---------- */
// Slås på i innstillingene. Viser bilder per sekund, tida per bilde, hvor mye av den som er JavaScript (prosessoren),
// tegnekall og trekanter. Er JS-tida mye lavere enn tida per bilde, er det skjermkortet som bestemmer farten.
const FPS_KEY = 'stomp-fps';
const FPS = { on: (() => { try { return localStorage.getItem(FPS_KEY) === 'on'; } catch (e) { return false; } })(), n: 0, t0: 0, js: 0, worst: 0, calls: 0, tris: 0 };
function setFps(on) {
  FPS.on = !!on; try { localStorage.setItem(FPS_KEY, on ? 'on' : 'off'); } catch (e) { /* valgfritt */ }
  renderer.info.autoReset = !FPS.on; FPS.n = 0; FPS.t0 = 0;
  const el = $('fps'); if (el) { el.hidden = !FPS.on; if (FPS.on) el.textContent = '… FPS'; }
}
function fpsTick(now, js) {
  if (!FPS.on) return;
  if (!FPS.t0) { FPS.t0 = now; FPS.n = 0; FPS.js = 0; FPS.worst = 0; FPS.calls = 0; FPS.tris = 0; FPS.last = now; return; }
  FPS.n++; FPS.js += js; FPS.worst = Math.max(FPS.worst, now - FPS.last); FPS.last = now;
  FPS.calls += renderer.info.render.calls; FPS.tris += renderer.info.render.triangles;
  const el = now - FPS.t0;
  if (el >= 500) {
    const n = FPS.n, fps = n * 1000 / el, ms = el / n, tri = FPS.tris / n;
    $('fps').innerHTML = `<b>${Math.round(fps)}</b> FPS · ${ms.toFixed(1)} ms<small>slowest ${FPS.worst.toFixed(0)} ms · JS ${(FPS.js / n).toFixed(1)} ms<br>${Math.round(FPS.calls / n)} draw calls · ${tri >= 1e6 ? (tri / 1e6).toFixed(2) + 'M' : Math.round(tri / 1000) + 'k'} triangles<br>${gfxAuto ? 'Auto: ' : ''}${GFX[gfxLevel] ? GFX[gfxLevel].label : gfxLevel} · resolution ${Math.round(renderer.getPixelRatio() * (POST && POST.scale ? POST.scale : 1) * 100)}%</small>`;
    FPS.t0 = now; FPS.n = 0; FPS.js = 0; FPS.worst = 0; FPS.calls = 0; FPS.tris = 0;
  }
}
/* ---------- Jevn bildetakt ---------- */
// Klarer maskinen 18 til 30 bilder i sekundet, står hvert bilde på skjermen i to, tre eller fire oppdateringer om
// hverandre, og bevegelsen hakker selv om snittet er greit. Her måles hvor mange skjermoppdateringer et bilde koster,
// og bildene tegnes med fast avstand (for eksempel hver tredje oppdatering, 20 i sekundet). Går det fortere en stund,
// går takten opp igjen.
const PACE_KEY = 'stomp-pace';
// Av som standard: på en maskin som går rundt 18 bilder i sekundet låste den ofte takten på 15 eller 12, og det føltes tregere
const PACE = { on: (() => { try { return localStorage.getItem(PACE_KEY) === 'on'; } catch (e) { return false; } })(), R: 1000 / 60, n: 1, iv: [], lastCb: 0, lastR: 0, wasR: false, stable: 0, wait: 2000, probing: false };
function setPace(on) { PACE.on = !!on; PACE.n = 1; PACE.iv.length = 0; try { localStorage.setItem(PACE_KEY, on ? 'on' : 'off'); } catch (e) { /* valgfritt */ } }
// true: hopp over denne oppdateringen
function paceSkip(now) {
  const P = PACE, d = now - P.lastCb; P.lastCb = now;
  // Skjermens takt måles mellom oppdateringer der ingenting ble tegnet
  if (!P.wasR && d > 3) { if (d < P.R * 0.8) P.R = d; else if (d < P.R * 1.4) P.R += (d - P.R) * 0.05; }
  const busy = !$('loading').hidden || document.visibilityState === 'hidden';
  if (busy) P.iv.length = 0;
  const n = P.on && !busy ? P.n : 1;
  if (n > 1 && now - P.lastR < n * P.R - P.R * 0.5) { P.wasR = false; return true; }
  // Tegnes nå: hvor mange oppdateringer siden forrige bilde? Store hakk (lasting) teller ikke.
  if (P.lastR) { const k = Math.round((now - P.lastR) / P.R); if (k >= 1 && k <= 6) { P.iv.push(k); if (P.iv.length > 20) P.iv.shift(); } }
  P.wasR = true; P.lastR = now;
  if (P.iv.length >= 8) {
    const so = P.iv.slice().sort((a, b) => a - b), p50 = so[Math.floor(so.length * 0.5)], p90 = so[Math.min(so.length - 1, Math.floor(so.length * 0.9))];
    const late = P.iv.filter(k => k > P.n).length / P.iv.length;
    // Langt bak: rett til det den klarer. Litt bak (mer enn hvert fjerde bilde for sent, målt over et helt vindu): ett trinn ned.
    if (p50 > P.n + 1 || (P.iv.length >= 20 && late > 0.25)) {
      // Mislyktes et forsøk på raskere takt, ventes det lenger til neste
      if (P.probing) P.wait = Math.min(16000, P.wait * 2);
      P.probing = false; P.n = Math.min(5, p50 > P.n + 1 ? p50 : P.n + 1); P.iv.length = 0; P.stable = now;
    } else if (P.iv.length >= 10 && p90 <= P.n) {
      if (P.probing) { P.probing = false; P.wait = 2000; P.stable = now; }
      else if (P.n > 1 && now - P.stable > P.wait) { P.n--; P.probing = true; P.iv.length = 0; P.stable = now; }
    }
  }
  return false;
}
function frame(now) {
  if (paceSkip(now)) { requestAnimationFrame(frame); return; }
  const fT0 = performance.now(); if (FPS.on) { if (!FPS.init) { FPS.init = true; setFps(true); } renderer.info.reset(); }
  const dt = Math.min(0.1, (now - lastT) / 1000); JL.raw = (now - lastT) / 1000; lastT = now;
  if (JL.on && !JL.init) { JL.init = true; jlSet(true); }
  U.uTime.value += dt;
  if (G.today && !G.paused) {
    if (mode === 'ski') stepSim(dt / 60);
    else {
      let sp = SPEEDS[speedIdx];
      const m = minuteOf();
      if (sp > 0 && !agents.length && (m < 8 * 60 + 30 || m > 22 * 60 + 30) && !fireworksNow()) sp = Math.max(sp, 300);
      stepSim(sp * dt);
    }
  }
  if (mode === 'ski') { skiFrame(dt); drawMinimap(now); updateBubbles(); }
  else {
    updateCamKeys(dt); applyCam(); updatePreview();
    if (WALK.on) updateTrees(WALK.x, WALK.z, 520);
    else if (camCtl.dist < 3200) updateTrees(camCtl.tx, camCtl.tz, Math.min(1000, 380 + camCtl.dist * 0.25)); else updateTrees(0, 0, 0);
    updateBubbles();
  }
  const T = G.today, m = minuteOf();
  updateSeasonal(dt); updateGuns(dt); updateShips(); updateSchool(dt); kitFrame(); updateTraffic(dt); updateInfo(dt); if (mode !== 'ski') guestFrame(dt); teamFrame(dt); lifeFrame(dt); villageLife(dt); syncActBar();
  seasonVisual(T ? T.day : Math.floor(G.t / 1440));
  const sun = sunAt(T ? new Date(T.date) : seasonStart(), m);
  updateSky(sun, T ? T.weather.type : 'clear', T ? T.weather.aurora : 0);
  // Skyene driver med vinden (og skyggene deres glir over fjellene)
  { const W = T ? T.weather : null, ws = 5 + (W ? W.wind || 0 : 2) * 1.6, wd = W ? W.windDir || 0 : 1; U.uCloudOff.value.x -= Math.cos(wd) * ws * dt; U.uCloudOff.value.y -= Math.sin(wd) * ws * dt; }
  U.uSnowLine.value = T ? T.snowline - 45 : 400;
  U.uMap.value = mode === 'ski' ? 0 : lerp(U.uMap.value, mapTarget, 1 - Math.exp(-6 * dt));
  U.uBuild.value = mode === 'ski' ? 0 : 1;
  U.uAvalShow.value = mode === 'ski' ? 0 : lerp(U.uAvalShow.value, Math.max(avalShow, tool.kind === 'slope' || tool.kind === 'lift' ? 0.6 : 0), 1 - Math.exp(-6 * dt));
  U.uCam.value.copy(camera.position);
  skyMesh.position.copy(camera.position);
  updateCarriers(); updateAgentsVis(); updateSnowfall(dt); updateLabels();
  if (shadowMesh) updateSkiFx(dt);
  updateGroomers(); updateJumps(); updateAnimals(dt);
  updateAvalanches(dt);
  updateAudio();
  updatePisteProps();
  syncSkins();
  const hid = menuBgOn(); if (!hid) renderFrame();
  if (PHOTO.snap) { PHOTO.snap = false; photoShow(canvas.toDataURL('image/jpeg', 0.92)); }
  hudT += dt; panelT += dt;
  if (hudT > 0.12) { hudT = 0; updateHUD(); }
  if (panelT > 1 && mode === 'build') {
    panelT = 0;
    const ae = document.activeElement, busy = ae && $('panel').contains(ae) && ae.id === 'price';
    const hovering = $('panel').querySelector('.econ-chart:hover, .goods:hover');
    if (!busy && !hovering && (tool.kind === 'select' && (selected || !panelState.skiStart))) renderPanel();
    refreshToolLocks();
  }
  const jsMs = performance.now() - fT0;
  fpsTick(now, jsMs); if (!hid) drsTick(now - (FPS.prevNow || now), jsMs, now / 1000); FPS.prevNow = now;
  requestAnimationFrame(frame);
}

async function start(data) {
  const ld = $('loading');
  if (data && data.save && data.save.gen) genRestore(data.save);
  try { await loadRegion((data && data.save && data.save.region) || 'tromsdalen'); }
  catch (e) { ld.textContent = 'Couldn’t unpack the terrain data. Try a newer browser.'; return; }
  buildMasks();
  try { initRenderer(); }
  catch (e) { ld.textContent = 'Your browser doesn’t support WebGL, which the game needs.'; return; }
  initScene(); initLighting(); buildTerrain(); initInput(); initUI();
  if (data && data.save) { loadGame(data.save); if (data.cam) Object.assign(camCtl, data.cam); if (data.speed != null) setSpeed(data.speed); }
  else { newGame(); Object.assign(camCtl, REGION.cam); showIntro(false); }
  if (matchMedia('(max-width:760px)').matches) $('panel').classList.add('min');
  refreshLabels(); renderPanel(); refreshToolLocks(); applyCam();
  ld.hidden = true;
  requestAnimationFrame(frame);
  boardInit();
}
if (window.claude && window.claude.hot && window.claude.hot.snapshot) {
  window.claude.hot.snapshot(() => ({ save: G ? serialize() : null, cam: Object.assign({}, camCtl), speed: speedIdx }));
}
window.claude && window.claude.hot && window.claude.hot.ready ? window.claude.hot.ready(start) : start((window.claude && window.claude.hot && window.claude.hot.data) || {});
