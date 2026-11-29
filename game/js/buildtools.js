/* ================= Byggeverktøy: høydeprofil, heisforslag, angre, flytt og kopier ================= */

/* ---------- Høydeprofil ---------- */
// Løypefargene i mørk utgave (sjekket mot panelets bakgrunn). Svart tegnes mørk med lys kant rundt.
const PROF_COL = ['#2FAA60', '#4A86E8', '#E5484D', '#0E1116'], PROF_STEEP = '#9B6CDD', PROF_OK = '#5DC0FA', PROF_BAD = '#E5484D';
// Profilen langs en løype eller vei: høyde over lengde, hver bit farget etter hvor bratt den er.
// kind 'piste' bruker vanskelighetsgradene, 'road'/'rail' grønt innenfor grensen og rødt over.
function profileSVG(S, kind = 'piste', lim = 0) {
  if (!S || S.length < 3) return '';
  const W = 336, H = 104, pl = 40, pr = 8, pt = 10, pb = 18, L = S[S.length - 1].d || 1;
  let lo = Infinity, hi = -Infinity; for (const s of S) { lo = Math.min(lo, s.y); hi = Math.max(hi, s.y); }
  if (hi - lo < 12) { const m = (hi + lo) / 2; lo = m - 6; hi = m + 6; }
  const X = d => pl + d / L * (W - pl - pr), Y = y => pt + (hi - y) / (hi - lo) * (H - pt - pb);
  const step = Math.max(1, Math.round(20 / ((S[1].d - S[0].d) || 5)));
  const col = g => kind === 'piste' ? (g > 1.25 ? PROF_STEEP : PROF_COL[Math.max(0, DIFF.findIndex(D => g <= D.max))]) : (g > lim + 1e-3 ? PROF_BAD : PROF_OK);
  let area = `M${X(0).toFixed(1)} ${(H - pb).toFixed(1)}`, segs = '', halo = '', steep = { g: -1 };
  for (let k = 0; k < S.length - 1; k += step) {
    const a = S[k], b = S[Math.min(k + step, S.length - 1)], g = Math.abs(b.y - a.y) / Math.max(1, b.d - a.d);
    const d = `M${X(a.d).toFixed(1)} ${Y(a.y).toFixed(1)}L${X(b.d).toFixed(1)} ${Y(b.y).toFixed(1)}`;
    halo += d; segs += `<path d="${d}" stroke="${col(g)}"/>`;
    if (g > steep.g) steep = { g, d: (a.d + b.d) / 2, y: (a.y + b.y) / 2 };
  }
  for (let k = 0; k < S.length; k += step) area += `L${X(S[k].d).toFixed(1)} ${Y(S[k].y).toFixed(1)}`;
  area += `L${X(L).toFixed(1)} ${Y(S[S.length - 1].y).toFixed(1)}L${X(L).toFixed(1)} ${(H - pb).toFixed(1)}Z`;
  // Punkter for trådkorset (høyst 80)
  const pts = []; const st2 = Math.max(1, Math.floor(S.length / 80)); for (let k = 0; k < S.length; k += st2) pts.push(Math.round(S[k].d) + ',' + Math.round(S[k].y));
  const sx = X(steep.d), sy = Y(steep.y), lab = `Steepest ${pct(steep.g)}`, lx = Math.min(Math.max(sx, pl + 34), W - pr - 34);
  return `<figure class="profile" data-pf="${pts.join(' ')}" data-l="${Math.round(L)}" data-lo="${lo.toFixed(1)}" data-hi="${hi.toFixed(1)}">
<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Height profile: ${Math.round(S[0].y)} m to ${Math.round(S[S.length - 1].y)} m over ${fmtM(L)}, steepest ${pct(steep.g)}">
<line class="g" x1="${pl}" x2="${W - pr}" y1="${pt}" y2="${pt}"/><line class="g" x1="${pl}" x2="${W - pr}" y1="${H - pb}" y2="${H - pb}"/>
<text class="t" x="${pl - 6}" y="${pt + 4}" text-anchor="end">${Math.round(hi)} m</text><text class="t" x="${pl - 6}" y="${H - pb + 3}" text-anchor="end">${Math.round(lo)} m</text>
<text class="t" x="${pl}" y="${H - 4}">0</text><text class="t" x="${W - pr}" y="${H - 4}" text-anchor="end">${fmtM(L)}</text>
<path class="a" d="${area}"/><path class="h" d="${halo}"/><g class="s">${segs}</g>
<circle class="m" cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="4"/><text class="t lab" x="${lx.toFixed(1)}" y="${Math.max(pt + 9, sy - 11).toFixed(1)}" text-anchor="middle">${lab}</text>
<g class="tip" style="display:none"><line class="x" y1="${pt}" y2="${H - pb}"/><circle class="d" r="3.5"/><text class="tt" y="${pt + 2}"></text></g>
</svg></figure>`;
}
// Trådkors med høyde og avstand når du peker på profilen
function profileHover(e) {
  const f = e.target.closest && e.target.closest('.profile'); if (!f) return;
  const svg = f.querySelector('svg'), tip = svg.querySelector('.tip'), r = svg.getBoundingClientRect();
  const W = 336, H = 104, pl = 40, pr = 8, pt = 10, pb = 18, L = +f.dataset.l, lo = +f.dataset.lo, hi = +f.dataset.hi;
  const vx = (e.clientX - r.left) / r.width * W; if (vx < pl - 4 || vx > W - pr + 4) { tip.style.display = 'none'; return; }
  const d = clamp((vx - pl) / (W - pl - pr), 0, 1) * L, pts = f.dataset.pf.split(' ').map(p => p.split(',').map(Number));
  let best = pts[0]; for (const p of pts) if (Math.abs(p[0] - d) < Math.abs(best[0] - d)) best = p;
  const x = pl + best[0] / L * (W - pl - pr), y = pt + (hi - best[1]) / (hi - lo) * (H - pt - pb);
  tip.style.display = ''; tip.querySelector('.x').setAttribute('x1', x); tip.querySelector('.x').setAttribute('x2', x);
  const c = tip.querySelector('.d'); c.setAttribute('cx', x); c.setAttribute('cy', y);
  const t = tip.querySelector('.tt'); t.textContent = `${fmtM(best[0])} · ${Math.round(best[1])} m`; t.setAttribute('x', Math.min(Math.max(x, pl + 40), W - pr - 40)); t.setAttribute('text-anchor', 'middle');
}
const profileLegend = kind => kind === 'piste'
  ? `<div class="plg">${['Green', 'Blue', 'Red', 'Black'].map((n, i) => `<span><i style="background:${PROF_COL[i]}"></i>${n}</span>`).join('')}<span><i style="background:${PROF_STEEP}"></i>Too steep</span></div>`
  : `<div class="plg"><span><i style="background:${PROF_OK}"></i>OK</span><span><i style="background:${PROF_BAD}"></i>Too steep</span></div>`;

/* ---------- Heisforslag: kjøretid og forventet kø ---------- */
// Kø i travle timer: N skiløpere går i ring (kø, tur opp, tur ned). Uten kø tar en runde c0 minutter.
// Heisen tar C personer i timen, så køen blir omtrent N·60/C − c0 minutter når den er for liten.
function liftForecast(L) {
  const T = LIFT_TYPES[L.type], ride = L.len / T.speed / 60, down = L.len * 1.15 / 480 + 1, c0 = ride + down;
  const a = L.a, base = G.bldgs.some(B => B.conn && ((LOT_CAR.has(B.type) && dist2d(B.x, B.z, a.x, a.z) < 350) || (B.type === 'station' && dist2d(B.x, B.z, a.x, a.z) < 500)));
  const Td = G.today, ski = Td ? (Td.skiPlan || 0) : 0, bases = ((G.net && G.net.bases) || []).filter(x => x.type !== 'tram').length;
  const N = base ? ski * 0.55 / Math.max(1, bases + 1) : 0, cap = T.cap * (has('rfid') ? 1.15 : 1);
  const q = N ? Math.max(0, N * 60 / cap - c0) : 0;
  return { ride, base, N: Math.round(N), q, cap };
}
function liftForecastHTML(L) {
  const f = liftForecast(L);
  let s = `<dt>Ride time</dt><dd>${f.ride < 1 ? '< 1' : Math.round(f.ride)} min</dd>`;
  if (f.base) s += `<dt>Busy times</dt><dd>${f.q < 1 ? 'Short lines' : f.q < 8 ? `Lines of about ${Math.round(f.q)} min` : `<span class="neg">Lines of about ${Math.round(f.q)} min</span>`}</dd>`;
  else s += `<dt>Entrance</dt><dd class="muted">No parking within 350 m</dd>`;
  return s;
}
const liftForecastNote = L => { const f = liftForecast(L); return f.base && f.N ? `<p class="muted">Estimate for about ${NF.format(f.N)} skiers at this lift at the busiest time of today, with ${NF.format(Math.round(f.cap))} people per hour.</p>` : ''; };

/* ---------- Angre ---------- */
// Det du har bygd kan angres med full refusjon (Ctrl+Z), de siste 20 tingene
const UNDO = [];
const undoLive = ([k, o]) => k === 'lift' ? G.lifts.includes(o) : k === 'slope' ? G.slopes.includes(o) : k === 'bldg' ? G.bldgs.includes(o) : k === 'road' ? ROADS_G().includes(o) : k === 'park' ? PARKS().includes(o) : k === 'xc' ? XCS().includes(o) : k === 'jump' ? JUMPS().includes(o) : false;
function pushUndo(items, cost, label) {
  items = items.filter(x => x && x[1]); if (!items.length) return;
  UNDO.push({ items, cost: Math.max(0, cost), label }); if (UNDO.length > 20) UNDO.shift();
  syncUndo();
  for (const [k, o] of items) buildFX(k, o);
}
function undoLast() {
  while (UNDO.length) {
    const u = UNDO.pop(), live = u.items.filter(undoLive);
    if (!live.length) continue;
    for (const [kind, obj] of live.reverse()) demolish({ kind, obj }, { refund: 0, quiet: true });
    G.money += u.cost;
    toast(`Undone: ${u.label}. You got ${kr(u.cost)} back.`, 'good');
    syncUndo(); renderPanel(); return;
  }
  syncUndo(); toast('Nothing to undo.');
}
function syncUndo() {
  while (UNDO.length && !UNDO[UNDO.length - 1].items.some(undoLive)) UNDO.pop();
  const b = $('btn-undo'); if (!b) return;
  const u = UNDO[UNDO.length - 1];
  b.disabled = !u; b.title = u ? `Undo: ${u.label} (Ctrl+Z)` : 'Nothing to undo';
}

/* ---------- Flytt og kopier ---------- */
function moveBldg(B) { setTool('bldg', B.type); tool.moving = B; tool.bRot = B.rot || 0; tool.bRotSet = true; renderPanel(); }
function copyBldg(B) { setTool('bldg', B.type); tool.bRot = B.rot || 0; tool.bRotSet = true; renderPanel(); }
// Flytt: den gamle tomta ryddes (full refusjon for bygget), og du betaler bare grunnarbeidet på den nye plassen
function finishMove(p, turned) {
  const old = tool.moving, carry = { sold: old.sold, soldRev: old.soldRev, grand: old.grand, decor: old.decor }, ref = BLDG_TYPES[old.type].cost;
  demolish({ kind: 'bldg', obj: old }, { refund: ref, quiet: true });
  const acc = lotAccessPlan(old.type, p.x, p.z, tool.bRot || 0);
  const m0 = G.money, { B, R } = placeLot(old.type, p.x, p.z, tool.bRot || 0, acc);
  Object.assign(B, { sold: carry.sold || 0, soldRev: carry.soldRev || 0 }); if (carry.grand && !B.conn) B.grand = 1;
  if (carry.decor) B.decor = Object.assign({}, carry.decor);
  if (B.type === 'cabins' || carry.decor) { removeMesh(B); buildBldgMesh(B); }
  if (R) paintRoads();
  updateMaskTex(); afterBuild();
  const net = Math.max(0, m0 - G.money - BLDG_TYPES[B.type].cost);
  toast(turned ? `${BLDG_TYPES[B.type].name} turned to ${Math.round((B.rot || 0) * 180 / Math.PI) % 360}°${net ? `. Groundwork cost ${kr(net)}` : ''}.` : `${BLDG_TYPES[B.type].name} moved. Groundwork${R ? ` and a ${fmtM(R.len)} access road` : ''} at the new site cost ${kr(net)}.`, 'good');
  buildFX('bldg', B);
  setTool('select'); select({ kind: 'bldg', obj: B });
}

/* ---------- Flytende knapper ved det siste punktet ---------- */
// Ferdig, angre og avbryt ligger rett ved der du klikket, så du slipper å dra musa over løyper og bygg for å nå panelet.
const ACTB = { key: '', pos: '', el: null };
function actbarSpec() {
  if (mode !== 'build' || !$('modal').hidden) return null;
  const k = tool.kind, v = tool.preview, n = tool.pts.length;
  if (k === 'lift' && n) {
    const top = tool.liftTop, ok = top && v && v.errs && !v.errs.length;
    return { at: top || tool.pts[0], btns: [top && ['liftbuild', '✓ Build' + (v && v.cost ? ' · ' + kr(v.cost) : ''), 'pri', !ok, v && v.errs && v.errs[0]], ['undo', '↶', '', false, 'Undo (Backspace)'], ['cancel', '✕', '', false, 'Cancel (Esc)']] };
  }
  if ((k === 'slope' || k === 'xc' || k === 'road') && n && !tool.auto) {
    const fin = k === 'slope' ? 'finish' : k === 'xc' ? 'xcfinish' : 'roadfinish';
    return { at: tool.pts[n - 1], btns: [n >= 2 && [fin, '✓ Done', 'pri', false, 'Finish (Enter)'], ['undo', '↶', '', false, 'Undo point (Backspace)'], ['cancel', '✕', '', false, 'Cancel (Esc)']] };
  }
  if (k === 'road' && tool.auto && tool.auto.samples && tool.auto.samples.length) {
    const A = tool.auto, S = A.samples, errs = roadErrors(A.st, A.cost, tool.sub);
    return { at: S[S.length - 1], btns: [['roadbuild', '✓ Build · ' + kr(A.cost), 'pri', errs.length > 0, errs[0]], ['cancel', '✕', '', false, 'Cancel (Esc)']] };
  }
  return null;
}
function syncActBar() {
  const el = ACTB.el || (ACTB.el = $('actbar')); if (!el) return;
  const sp = actbarSpec();
  if (!sp) { if (!el.hidden) { el.hidden = true; ACTB.key = ''; } return; }
  const btns = sp.btns.filter(Boolean), key = JSON.stringify(btns);
  if (key !== ACTB.key) {
    ACTB.key = key;
    el.innerHTML = btns.map(([act, txt, cls, dis, tip]) => `<button class="btn ${cls}" data-act="${act}"${dis ? ' disabled' : ''}${tip ? ` title="${esc(tip)}" aria-label="${esc(txt.length < 3 ? tip : txt)}"` : ''}>${esc(txt)}</button>`).join('');
  }
  el.hidden = false;
  // Prosjiser punktet til skjermen og legg linjen ved siden av, unna panelet og kanten
  const r = canvas.getBoundingClientRect();
  _v.set(sp.at.x, hAt(sp.at.x, sp.at.z), sp.at.z).project(camera);
  const w = el.offsetWidth || 160, h = el.offsetHeight || 40, pr = $('panel'), pb = pr && !pr.hidden && !document.body.classList.contains('menus-hidden') ? pr.getBoundingClientRect() : null;
  const phone = innerWidth <= 760;
  let x, y, docked = phone || _v.z > 1 || Math.abs(_v.x) > 1.05 || Math.abs(_v.y) > 1.05;
  if (!docked) {
    const sx = r.left + (_v.x + 1) / 2 * r.width, sy = r.top + (1 - _v.y) / 2 * r.height;
    x = sx + 26; y = sy + 22;
    if (pb && x + w > pb.left - 8 && y < pb.bottom + 8) x = sx - 26 - w;
    if (x + w > innerWidth - 10) x = sx - 26 - w;
    if (y + h > innerHeight - 96) y = sy - 22 - h;
    x = clamp(x, 10, innerWidth - w - 10); y = clamp(y, 70, innerHeight - h - 90);
    if (pb && x + w > pb.left - 6 && x < pb.right && y < pb.bottom && y + h > pb.top) x = pb.left - w - 12;
    if (x < 10) docked = true;
  }
  // Fast plass: midt over panelet på mobil, ellers over verktøylinja
  if (docked) { x = (innerWidth - w) / 2; y = phone && pb ? pb.top - h - 10 : innerHeight - h - 104; }
  const pos = Math.round(x) + ',' + Math.round(y) + (docked ? 'd' : '');
  if (pos !== ACTB.pos) { ACTB.pos = pos; el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; el.classList.toggle('docked', docked); }
}
function initActBar() {
  const el = $('actbar'); if (!el) return;
  el.addEventListener('pointerdown', e => e.stopPropagation());
  el.addEventListener('click', e => {
    const b = e.target.closest('button[data-act]'); if (!b || b.disabled) return;
    const act = b.dataset.act;
    if (act === 'liftbuild') buildLift();
    else if (act === 'undo') undoPoint();
    else if (act === 'cancel') onCancel();
    else if (act === 'finish') finishSlope(null);
    else if (act === 'xcfinish') finishXC(false);
    else if (act === 'roadfinish') finishRoad();
    else if (act === 'roadbuild') buildAuto();
    ACTB.key = ''; syncActBar();
  });
}
