/* ================= Infokart ================= */
// Fargelag oppå terrenget og løypene som viser én ting om gangen: bratthet, snø, trengsel, heiskøer, trivsel, inntekt
// og veier. Resten av bildet blir gråere så fargene synes. En forklaring med skala og tall står oppe til venstre.
const INFO_MODES = [
  { id: 'steep', name: 'Steepness', desc: 'How steep the terrain is, in piste colours', sw: 'linear-gradient(90deg,#1E9A4B,#1E5BD0,#D12A2F,#15181B)' },
  { id: 'snow', name: 'Snow', desc: 'Snow depth on the mountain and the pistes', sw: 'linear-gradient(90deg,#8B6B4E,#BFD9EE,#2F6FB8)' },
  { id: 'crowd', name: 'Crowding', desc: 'Where the guests are right now', sw: 'linear-gradient(90deg,#2BB3A8,#F2C744,#E0412F)' },
  { id: 'queue', name: 'Lift lines', desc: 'How long guests wait at each lift', sw: 'linear-gradient(90deg,#2FA35B,#F2C744,#E0412F)' },
  { id: 'happy', name: 'Happiness', desc: 'How happy the guests are, and why', sw: 'linear-gradient(90deg,#E0412F,#F2C744,#2FA35B)' },
  { id: 'money', name: 'Income', desc: 'What earns money today', sw: 'linear-gradient(90deg,#7A5A12,#F2C744)' },
  { id: 'access', name: 'Roads and access', desc: 'Roads, entrances and what is not connected', sw: 'linear-gradient(90deg,#35A8EE,#2FA35B,#E0412F)' },
  { id: 'aval', name: 'Avalanche terrain', desc: 'Where avalanches start and run', sw: 'linear-gradient(90deg,#F7A07A,#D9241F)' },
];
const INFO = { mode: null, cv: null, ctx: null, tex: null, next: 0, key: '', stats: null };
const infoK = () => 1024 / S;
function infoInit() {
  if (INFO.cv) return;
  INFO.cv = document.createElement('canvas'); INFO.cv.width = INFO.cv.height = 1024;
  INFO.ctx = INFO.cv.getContext('2d');
  INFO.tex = new THREE.CanvasTexture(INFO.cv); INFO.tex.flipY = false; INFO.tex.magFilter = INFO.tex.minFilter = THREE.LinearFilter;
  U.tInfo.value = INFO.tex;
}
function setInfo(id) {
  infoInit();
  const prev = INFO.mode;
  INFO.mode = id && id !== prev ? id : null;
  // Skredterrenget har sitt eget lag i terrenget
  if (INFO.mode === 'aval' && !avalShow) toggleAval(); else if (prev === 'aval' && avalShow && INFO.mode !== 'aval') toggleAval();
  INFO.key = ''; INFO.next = 0;
  $('btn-info').setAttribute('aria-pressed', String(!!INFO.mode));
  infoMenu(false);
  renderInfoMenu(); updateInfo(0, true);
}
function infoMenu(open) {
  const m = $('infomenu'); if (!m) return;
  m.hidden = open == null ? !m.hidden : !open;
  if (!m.hidden) {
    renderInfoMenu();
    const r = $('btn-info').getBoundingClientRect();
    m.style.top = Math.round(r.bottom + 8) + 'px';
    m.style.left = Math.round(Math.max(8, Math.min(window.innerWidth - m.offsetWidth - 8, r.right - m.offsetWidth + 20))) + 'px';
  }
}
function renderInfoMenu() {
  const m = $('infomenu'); if (!m) return;
  m.innerHTML = `<header><b>Info views</b><span class="kbd">I</span></header>` + INFO_MODES.map(o => `<button class="irow${INFO.mode === o.id ? ' on' : ''}" data-info="${o.id}" aria-pressed="${INFO.mode === o.id}"><i style="background:${o.sw}"></i><span><b>${o.name}</b><small>${o.desc}</small></span></button>`).join('')
    + (INFO.mode ? `<button class="irow off" data-info="off"><i></i><span><b>Turn off</b><small>Back to the normal view</small></span></button>` : '');
}

/* ---------- Tegning ---------- */
const infoXY = (x, z) => [(x + HALF) * infoK(), (z + HALF) * infoK()];
function infoClear() { const c = INFO.ctx; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, 1024, 1024); }
// Et rutenett med verdier blir et bilde som strekkes over kartet med myke overganger
function infoGrid(n, fn) {
  const cv = INFO.gcv && INFO.gcv.width === n ? INFO.gcv : (INFO.gcv = Object.assign(document.createElement('canvas'), { width: n, height: n }));
  const g = cv.getContext('2d'), im = g.createImageData(n, n), d = im.data;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const o = (i * n + j) * 4, c = fn(i, j); if (!c) continue; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = c[3]; }
  g.putImageData(im, 0, 0);
  const c = INFO.ctx; c.imageSmoothingEnabled = true; c.drawImage(cv, 0, 0, n, n, 0, 0, 1024, 1024);
}
const infoHex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
// Fargeskala: stopp er [verdi, '#rrggbb']
function infoRamp(stops, v) {
  if (v <= stops[0][0]) return infoHex(stops[0][1]);
  for (let i = 1; i < stops.length; i++) if (v <= stops[i][0]) { const [a, ca] = stops[i - 1], [b, cb] = stops[i], t = (v - a) / (b - a), A = infoHex(ca), B = infoHex(cb); return [0, 1, 2].map(k => Math.round(A[k] + (B[k] - A[k]) * t)); }
  return infoHex(stops[stops.length - 1][1]);
}
function infoLines(S, w, col, k = infoK()) {
  const c = INFO.ctx; c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath();
  S.forEach((s, i) => { const X = (s.x + HALF) * k, Z = (s.z + HALF) * k; i ? c.lineTo(X, Z) : c.moveTo(X, Z); }); c.stroke();
}
function infoDot(x, z, r, fill, stroke) { const c = INFO.ctx, [X, Z] = infoXY(x, z); c.beginPath(); c.arc(X, Z, r, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.5; c.stroke(); } }
// Tettheten av gjester (og en annen verdi per gjest) i et grovt rutenett, jevnet ut
function infoAgents(n, val) {
  const W = new Float32Array(n * n), V = new Float32Array(n * n), cs = S / n;
  const add = (x, z, w, v) => { const j = Math.floor((x + HALF) / cs), i = Math.floor((z + HALF) / cs); if (i < 0 || j < 0 || i >= n || j >= n) return; W[i * n + j] += w; V[i * n + j] += w * v; };
  for (const a of agents) if (!a.dead && a.state !== 'up') add(a.x, a.z, a.gpa, val ? val(a) : 1);
  for (const L of G.lifts) for (const a of L.queue) add(L.a.x, L.a.z, a.gpa, val ? val(a) : 1);
  const blur = A => { const t = new Float32Array(n * n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let s = 0; for (let d = -1; d <= 1; d++) { const jj = j + d; if (jj >= 0 && jj < n) s += A[i * n + jj] * (d ? 0.25 : 0.5); } t[i * n + j] = s; } const o = new Float32Array(n * n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { let s = 0; for (let d = -1; d <= 1; d++) { const ii = i + d; if (ii >= 0 && ii < n) s += t[ii * n + j] * (d ? 0.25 : 0.5); } o[i * n + j] = s; } return o; };
  return { W: blur(W), V: blur(V), cs };
}

/* ---------- De enkelte kartene ---------- */
const INFO_DRAW = {
  steep() {
    const st = { cols: [] };
    infoGrid(N, (i, j) => {
      const k = i * N + j, h = HM[k]; if (h < 1.2) return null;
      const l = HM[i * N + Math.max(j - 1, 0)], r = HM[i * N + Math.min(j + 1, N - 1)], u = HM[Math.max(i - 1, 0) * N + j], d = HM[Math.min(i + 1, N - 1) * N + j];
      const g = Math.hypot((r - l) / (2 * CELL), (d - u) / (2 * CELL));
      const di = DIFF.findIndex(D => g <= D.max), c = g > 1.25 ? [91, 42, 134] : infoHex(DIFF[di].css);
      return [c[0], c[1], c[2], 178];
    });
    // Løypene i sin egen vanskelighetsfarge med hvit kant, så du ser hvor de går
    const k = infoK();
    for (const P of G.slopes) { infoLines(P.samples, P.width * k + 2.5, 'rgba(255,255,255,0.95)', k); infoLines(P.samples, Math.max(1.5, P.width * k), P.bike ? BIKE.css : P.sled ? SLED.css : DIFF[P.diff].css, k); }
    st.legend = [...DIFF.map((D, i) => [D.css, `${D.name}`, i ? `${Math.round(Math.atan(DIFF[i - 1].max) / DEG)}–${D.max < 9 ? Math.round(Math.atan(D.max) / DEG) + '°' : '51°'}` : `under ${Math.round(Math.atan(D.max) / DEG)}°`]), ['#5B2A86', 'Too steep to groom', 'over 51°']];
    st.note = 'A piste gets the colour of its steepest part. Grooming machines can’t go where it is purple.';
    return st;
  },
  snow() {
    const T = G.today, Sn = snowSt(), line = T ? T.snowline : 400, base = Sn.depth || 60;
    const depthAt = h => h < line - 40 ? 0 : base * clamp((h - line + 40) / 260, 0.12, 1.7);
    const stops = [[0, '#8B6B4E'], [8, '#C9DCEB'], [60, '#7FB2DE'], [140, '#2F6FB8'], [260, '#1B3F78']];
    infoGrid(N, (i, j) => { const h = HM[i * N + j]; if (h < 1.2) return null; const d = depthAt(h), c = infoRamp(stops, d); return [c[0], c[1], c[2], d < 5 ? 150 : 200]; });
    const k = infoK();
    for (const P of G.slopes) { if (P.cannons && snowMode() !== 'off') infoLines(P.samples, Math.max(2, P.width * k * 0.6), 'rgba(235,246,255,0.95)', k); else if (!snowOK(P)) infoLines(P.samples, Math.max(2, P.width * k * 0.6), 'rgba(224,65,47,0.9)', k); }
    const open = G.slopes.filter(snowOK).length;
    return { legend: [['#8B6B4E', 'Bare ground', 'below the snow line'], ['#C9DCEB', 'Thin', 'under 30 cm'], ['#7FB2DE', 'Good', '30–100 cm'], ['#2F6FB8', 'Deep', 'over 1 m'], ['#EBF6FF', 'Piste with snow guns', ''], ['#E0412F', 'Piste without enough snow', '']],
      rows: [['Snow line', `${Math.round(line)} m`], ['Snow depth up high', `${Math.round(base)} cm`], ['Fresh snow', `${Math.round(Sn.fresh || 0)} cm`], ['Pistes with snow', `${open} of ${G.slopes.length}`]] };
  },
  crowd() {
    const n = 192, g = infoAgents(n), stops = [[0.5, '#2BB3A8'], [6, '#7CC68A'], [16, '#F2C744'], [40, '#E0412F']];
    infoGrid(n, (i, j) => { const w = g.W[i * n + j]; if (w < 0.4) return null; const c = infoRamp(stops, w); return [c[0], c[1], c[2], Math.round(Math.min(1, 0.35 + w / 12) * 220)]; });
    // De travleste løypene og heisene
    const on = new Map(); for (const a of agents) { if (a.dead) continue; const o = a.P || a.L || a.X; if (o && o.name) on.set(o, (on.get(o) || 0) + a.gpa); }
    const top = [...on.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const all = agents.filter(a => !a.dead).reduce((s, a) => s + a.gpa, 0);
    return { legend: [['#2BB3A8', 'A few', ''], ['#F2C744', 'Busy', ''], ['#E0412F', 'Crowded', 'more than 40 people in 50 m']], rows: [['On the hill now', NF.format(all)], ...top.map(([o, v]) => [esc(o.name), NF.format(v)])], empty: !all && 'No guests on the hill right now.' };
  },
  queue() {
    const k = infoK(), stops = [[0, '#2FA35B'], [4, '#9CC64A'], [8, '#F2C744'], [15, '#E0412F']];
    for (const P of G.slopes) infoLines(P.samples, Math.max(1.5, P.width * k * 0.4), 'rgba(255,255,255,0.55)', k);
    const rows = [];
    for (const L of G.lifts) {
      const q = queueMin(L), c = L.open ? infoRamp(stops, q.min) : [120, 128, 136];
      const col = `rgb(${c[0]},${c[1]},${c[2]})`;
      INFO.ctx.setLineDash(L.open ? [] : [4, 4]); infoLines([L.a, L.b], 5, col, k); INFO.ctx.setLineDash([]);
      infoDot(L.a.x, L.a.z, 4 + Math.min(11, Math.sqrt(q.ppl) * 0.6), col, 'rgba(10,20,30,0.7)');
      rows.push([L, q]);
    }
    rows.sort((a, b) => b[1].min - a[1].min);
    return { legend: [['#2FA35B', 'Short', 'under 4 min'], ['#F2C744', 'Long', '8 min'], ['#E0412F', 'Too long', 'over 15 min'], ['#78808A', 'Closed', '']],
      rows: rows.slice(0, 5).map(([L, q]) => [esc(L.name), L.open ? `${Math.round(q.min)} min · ${NF.format(q.ppl)} in line` : 'closed']),
      note: 'The circle at the base station grows with the line. A faster lift or a second lift next to it helps.' };
  },
  happy() {
    const n = 160, g = infoAgents(n, a => a.sat), stops = [[0.4, '#E0412F'], [0.55, '#F08A3C'], [0.66, '#F2C744'], [0.8, '#2FA35B']];
    infoGrid(n, (i, j) => { const w = g.W[i * n + j]; if (w < 0.4) return null; const c = infoRamp(stops, g.V[i * n + j] / w); return [c[0], c[1], c[2], Math.round(Math.min(1, 0.4 + w / 8) * 220)]; });
    const T = G.today, avg = T && T.satN ? T.satSum / T.satN : null;
    const ws = Object.values((T && T.wishes) || {}).filter(w => !w.good).sort((a, b) => b.n - a.n).slice(0, 3);
    return { legend: [['#E0412F', 'Unhappy', ''], ['#F2C744', 'OK', ''], ['#2FA35B', 'Happy', '']],
      rows: [['Today on average', avg == null ? '–' : Math.round(avg * 100) + ' %'], ['Reputation', Math.round(G.rep * 100) + ' %'], ...ws.map(w => [esc(w.text), NF.format(Math.round(w.n))])],
      empty: !agents.some(a => !a.dead) && 'No guests on the hill right now.' };
  },
  money() {
    const T = G.today, R = (T && T.revAt && Object.keys(T.revAt).length ? T.revAt : G.lastRevAt) || {}, yest = R !== (T && T.revAt);
    const items = [];
    for (const [key, v] of Object.entries(R)) {
      const t = key[0], id = +key.slice(1);
      const o = t === 'L' ? liftById(id) : t === 'B' ? G.bldgs.find(B => B.id === id) : t === 'X' ? XCS().find(X => X.id === id) : null; if (!o || v <= 0) continue;
      const p = t === 'L' ? o.a : t === 'X' ? o.samples[0] : o;
      items.push({ name: t === 'L' ? o.name + ' entrance' : t === 'X' ? o.name : BLDG_TYPES[o.type].name, x: p.x, z: p.z, v });
    }
    const max = Math.max(1, ...items.map(i => i.v));
    for (const it of items.sort((a, b) => b.v - a.v)) infoDot(it.x, it.z, 5 + 22 * Math.sqrt(it.v / max), 'rgba(242,199,68,0.78)', 'rgba(90,60,10,0.9)');
    const sum = items.reduce((s, i) => s + i.v, 0);
    return { legend: [['#F2C744', 'Income here', 'bigger circle, more money']], rows: [[yest ? 'Yesterday' : 'Today so far', kr(sum)], ...items.slice(0, 5).map(i => [esc(i.name), kr(i.v)])],
      note: 'Day passes and what guests buy count where they arrive. Hotels and cabins count by the building.', empty: !items.length && 'No income yet today.' };
  },
  access() {
    const k = infoK(), c = INFO.ctx;
    // Inngangene: 350 m rundt tomter med vei, 500 m rundt stasjoner
    for (const B of G.bldgs) {
      if (!LOT_ANY.has(B.type) || !B.conn) continue;
      const [X, Z] = infoXY(B.x, B.z), r = (B.type === 'station' ? 500 : 350) * k;
      c.beginPath(); c.arc(X, Z, r, 0, TAU); c.fillStyle = 'rgba(47,163,91,0.16)'; c.fill(); c.strokeStyle = 'rgba(47,163,91,0.6)'; c.lineWidth = 1; c.stroke();
    }
    for (const Rd of ROADS) if (Rd.cls <= 3) { c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i < Rd.n; i++) { const X = (Rd.pts[i * 2] + HALF) * k, Z = (Rd.pts[i * 2 + 1] + HALF) * k; i ? c.lineTo(X, Z) : c.moveTo(X, Z); } c.stroke(); }
    for (const Rd of ROADS_G()) infoLines(Rd.samples, 3.2, Rd.conn ? (Rd.kind === 'rail' ? '#C98A4B' : '#35A8EE') : '#E0412F', k);
    for (const B of G.bldgs) if (LOT_ANY.has(B.type)) infoDot(B.x, B.z, 6, B.conn ? '#2FA35B' : '#E0412F', '#0B1520');
    for (const L of G.lifts) infoDot(L.a.x, L.a.z, 3.5, L.isBase ? '#EEF4FA' : '#71869C', '#0B1520');
    const n = G.net || {}, un = (n.unlinked || []).length;
    return { legend: [['#35A8EE', 'Your roads', ''], ['#C98A4B', 'Railway', ''], ['#2FA35B', 'Connected parking, stop or station', 'green area: lifts there are entrances'], ['#E0412F', 'Not connected', ''], ['#EEF4FA', 'Entrance lift', '']],
      rows: [['Arrivals a day', arrivalsText()], ['Entrance lifts', `${(n.bases || []).length} of ${G.lifts.length}`], ['Not connected', un ? `<span class="neg">${un}</span>` : 'none']] };
  },
  aval() {
    const T = G.today;
    return { legend: [['#D9241F', 'Release areas', 'where avalanches start'], ['#F7A07A', 'Runout', 'where they can run']], rows: [['Danger today', T ? avalChip(T.aval) : '–']], note: 'Pistes and lifts in red terrain can be hit when the danger is high. Research avalanche protection to blast the slopes.' };
  },
};

/* ---------- Oppdatering og forklaring ---------- */
const INFO_LIVE = { crowd: 0.6, queue: 0.8, happy: 1.2, money: 2 };
function updateInfo(dt, force) {
  // Bratthetskartet vises av seg selv (svakere) mens du tegner en løype, hvis ingen annen visning er valgt
  const auto = !INFO.mode && mode === 'build' && tool.kind === 'slope' && !tool.bike;
  const eff = INFO.mode || (auto ? 'steep' : null), on = !!eff && mode === 'build';
  INFO.eff = on ? eff : null; INFO.auto = auto;
  U.uInfo.value = lerp(U.uInfo.value, on ? (eff === 'aval' ? 0 : auto ? 0.62 : 1) : 0, force ? 1 : 1 - Math.exp(-7 * dt));
  const lg = $('infolegend');
  if (!on) { if (lg && !lg.hidden) { lg.hidden = true; INFO.key = ''; goalCard(true); } return; }
  const now = performance.now() / 1000, live = INFO_LIVE[eff];
  const key = eff + auto + ':' + (live ? Math.floor(now / live) : [G.slopes.length, G.lifts.length, G.bldgs.length, RV, G.today && G.today.day, Math.floor(minuteOf() / 60), typeof LT !== 'undefined' && LT ? LT.edits : 0].join(','));
  if (key === INFO.key && !force) return;
  INFO.key = key;
  infoInit(); infoClear();
  const st = INFO_DRAW[eff]();
  if (auto) st.note = 'Shown while you draw a piste. Pick another view under Info views (I).';
  INFO.tex.needsUpdate = true;
  INFO.stats = st;
  renderLegend(st);
}
function renderLegend(st) {
  const lg = $('infolegend'); if (!lg) return;
  const M = INFO_MODES.find(o => o.id === INFO.eff);
  let s = `<header><i style="background:${M.sw}"></i><b>${M.name}</b>${INFO.auto ? '' : '<button class="x" data-info="off" aria-label="Turn off the info view">×</button>'}</header>`;
  if (st.legend) s += '<ul class="lgd">' + st.legend.map(([c, n, d]) => `<li><i style="background:${c}"></i><span>${n}</span>${d ? `<small>${d}</small>` : ''}</li>`).join('') + '</ul>';
  if (st.empty) s += `<p class="muted">${st.empty}</p>`;
  if (st.rows && st.rows.length) s += '<dl class="kv">' + st.rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('') + '</dl>';
  if (st.note) s += `<p class="note">${st.note}</p>`;
  lg.innerHTML = s; lg.hidden = false; lg.classList.toggle('auto', !!INFO.auto);
  const gc = $('goalcard'); if (gc) gc.hidden = true;
}
function initInfo() {
  infoInit();
  $('btn-info').addEventListener('click', e => { e.stopPropagation(); sfx('click'); infoMenu(); });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-info]');
    if (b) { sfx('click'); setInfo(b.dataset.info === 'off' ? null : b.dataset.info); return; }
    const m = $('infomenu'); if (m && !m.hidden && !e.target.closest('#infomenu')) infoMenu(false);
  });
}
