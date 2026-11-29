/* ================= Frikjøring: Stomp Freeride Tour ================= */
// En konkurranse i ånden til ekte frikjøring: først planlegger du linja di på et kart over fjellsida, så flyr helikopteret
// deg opp til innslaget, og du kjører linja ned mens små flagg viser veien. Fem dommere gir poeng for linjevalg, flyt,
// kontroll, teknikk og luft og stil, og til slutt ser du hvor du havnet mot resten av feltet.
const FR_CATS = [['line', 'Line choice'], ['flow', 'Fluidity'], ['ctrl', 'Control'], ['tech', 'Technique'], ['air', 'Air & style']];
// Oppdiktede kjørere (ingen ekte personer)
const FR_RIDERS = ['Mika Lund', 'Sanna Kivi', 'Théo Marin', 'Ida Brekke', 'Kenji Arai', 'Lea Moser', 'Jonas Eide', 'Ruby Hale', 'Andrés Vela', 'Nils Sæther', 'Aino Halme', 'Callum Reid'];
const FR_MAP = 150;
let frPlanUI = null;

/* ---------- Fjellsida ---------- */
// Følger det bratteste fallet fra toppen og ned til mål. Kartet dekker den linja med god plass på hver side.
function frFace(pk, startH, finishH) {
  const s = peakSpot(pk), path = [{ x: s.x, z: s.z }];
  let x = s.x, z = s.z;
  for (let i = 0; i < 400; i++) {
    const g = gradAt(x, z), l = Math.hypot(g.gx, g.gz) || 1;
    x -= g.gx / l * 12; z -= g.gz / l * 12;
    if (!inMap(x, z, 60)) break;
    path.push({ x, z });
    if (hAt(x, z) < finishH - 25) break;
  }
  const e = path[path.length - 1], ext = Math.hypot(e.x - s.x, e.z - s.z);
  const size = clamp(ext * 1.35 + 300, 900, 2400), lim = HALF - 50 - size / 2;
  const cx = clamp((s.x + e.x) / 2, -lim, lim), cz = clamp((s.z + e.z) / 2, -lim, lim);
  return { cx, cz, size, path, startH, finishH, top: s };
}
const frSlope = (x, z) => { const g = gradAt(x, z); return Math.atan(Math.hypot(g.gx, g.gz)) / DEG; };
const frRock = (x, z) => { const [i, j] = cellOf(x, z); return ROCK && ROCK[i * N + j] > 110; };
const frTree = (x, z) => { const [i, j] = cellOf(x, z); return FOREST && FOREST[i * N + j] > 110 && !CLEAR[i * N + j]; };

/* ---------- Linja ---------- */
// Måler linja hver 4. meter: bratthet, stup (over 50°), berg og hvor lang og høy den er. Gir en vanskelighet fra 0 til 10.
function frLineStats(pts, finishH) {
  let len = 0, sum = 0, mx = 0, rockL = 0, cliffs = 0, inCliff = false;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(d / 4));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, x = lerp(a.x, b.x, t), z = lerp(a.z, b.z, t), sl = frSlope(x, z), ds = d / n;
      len += ds; sum += sl * ds; mx = Math.max(mx, sl);
      if (frRock(x, z)) rockL += ds;
      if (sl > 50) { if (!inCliff) cliffs++; inCliff = true; } else if (sl < 46) inCliff = false;
    }
  }
  const avg = len ? sum / len : 0, top = pts.length ? hAt(pts[0].x, pts[0].z) : 0, end = pts.length ? hAt(pts[pts.length - 1].x, pts[pts.length - 1].z) : 0;
  const D = clamp((avg - 22) / 3 + Math.max(0, mx - 42) / 7 + Math.min(3, cliffs) * 0.7 + clamp(rockL / Math.max(len, 1) * 4, 0, 1.2), 0, 10);
  return { len, avg, max: mx, cliffs, rock: len ? rockL / len : 0, vert: top - end, D, done: end <= finishH + 1 };
}
// Forslag til linjer: grådig nedover, der hvert steg velger retningen kjøreren foretrekker
//   safe: jevnt og ikke for bratt, tech: brattest mulig uten stup, big: søker stup og berg for luft
function frSuggest(F, kind) {
  const pts = [{ x: F.top.x, z: F.top.z }];
  let x = F.top.x, z = F.top.z, prevA = null;
  // Innslaget: de tre linjene starter litt forskjellige steder på ryggen
  if (kind !== 'safe') {
    let best = null;
    for (let a = 0; a < 32; a++) {
      const ang = a / 32 * TAU, r = 70 + 50 * (kind === 'big'), qx = F.top.x + Math.sin(ang) * r, qz = F.top.z + Math.cos(ang) * r;
      if (!inMap(qx, qz, 80) || hAt(qx, qz) < F.startH - 45) continue;
      const fd = F.path[Math.min(4, F.path.length - 1)], fx = fd.x - F.top.x, fz = fd.z - F.top.z, g = gradAt(qx, qz);
      if (-(g.gx * fx + g.gz * fz) <= 0) continue;
      const sl = frSlope(qx, qz), sc = kind === 'big' ? sl + (frRock(qx, qz) ? 8 : 0) : sl;
      if (!best || sc > best.sc) best = { x: qx, z: qz, sc };
    }
    if (best) { x = best.x; z = best.z; pts[0] = { x, z }; }
  }
  for (let i = 0; i < 80; i++) {
    const g = gradAt(x, z), base = Math.atan2(-g.gx, -g.gz), h0 = hAt(x, z);
    let best = null;
    const wide = kind === 'safe' ? 4 : 6;
    for (let k = -wide; k <= wide; k++) {
      const a = base + k * 0.2, st = 34, nx = x + Math.sin(a) * st, nz = z + Math.cos(a) * st;
      if (!inMap(nx, nz, 60)) continue;
      const h = hAt(nx, nz); if (h > h0 - 6) continue;
      // Brattheten der steget går, og litt lenger fram samme vei (så linja kan krysse over til en bratt vegg),
      // og hvor mye linja faller (den skal gå nedover, ikke traversere)
      const ahead = kind === 'safe' ? 0 : Math.max(frSlope(x + Math.sin(a) * 70, z + Math.cos(a) * 70) * 0.8, frSlope(x + Math.sin(a) * 105, z + Math.cos(a) * 105) * 0.6);
      const sl = Math.max(frSlope(nx, nz), frSlope((x + nx) / 2, (z + nz) / 2), ahead), fall = Math.atan((h0 - h) / st) / DEG;
      const turn = prevA == null ? 0 : Math.abs(((a - prevA + Math.PI * 3) % TAU) - Math.PI);
      let sc = kind === 'safe' ? -Math.abs(sl - 30) - (sl > 42 ? 30 : 0) - (frRock(nx, nz) ? 6 : 0)
        : kind === 'tech' ? -Math.abs(sl - 44) - (sl > 52 ? 25 : 0) + (frRock(nx, nz) ? 2 : 0)
        : sl * 0.6 + (sl > 50 ? 14 : 0) + (frRock(nx, nz) ? 6 : 0);
      sc += fall * (kind === 'safe' ? 1.1 : 0.6) - turn * (kind === 'safe' ? 6 : 3) - (frTree(nx, nz) ? 8 : 0) - Math.abs(k) * 0.4;
      if (!best || sc > best.sc) best = { x: nx, z: nz, a, sc };
    }
    if (!best) break;
    x = best.x; z = best.z; prevA = best.a; pts.push({ x, z });
    if (hAt(x, z) < F.finishH - 10) break;
  }
  return frThin(pts);
}
// Færre punkter: behold et punkt omtrent hver 70. meter, og alltid start og slutt
function frThin(pts) {
  const out = [pts[0]]; let acc = 0;
  for (let i = 1; i < pts.length; i++) { acc += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); if (acc >= 70 || i === pts.length - 1) { out.push(pts[i]); acc = 0; } }
  return out;
}
// Fullfører linja ned til mål langs fallinja hvis du ikke har tegnet helt ned
function frFinishLine(pts, finishH) {
  const out = pts.slice(); let p = out[out.length - 1], x = p.x, z = p.z;
  for (let i = 0; i < 200 && hAt(x, z) > finishH - 10; i++) {
    const g = gradAt(x, z), l = Math.hypot(g.gx, g.gz) || 1; x -= g.gx / l * 14; z -= g.gz / l * 14;
    if (!inMap(x, z, 60)) break;
    if (i % 5 === 4) out.push({ x, z });
  }
  out.push({ x, z });
  return out;
}

/* ---------- Kartet ---------- */
// Topografisk kart: skyggelagt terreng, bratthet i farger (som skredkart), berg, skog, høydekurver, innslagssonen og mållinja
function frMapImage(F) {
  const R = FR_MAP, img = new ImageData(R, R), H = new Float32Array(R * R), cell = F.size / R;
  const wx = i => F.cx - F.size / 2 + (i + 0.5) * cell, wz = j => F.cz - F.size / 2 + (j + 0.5) * cell;
  for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) H[j * R + i] = hAt(wx(i), wz(j));
  for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) {
    const k = j * R + i, x = wx(i), z = wz(j), h = H[k];
    const hx = (H[j * R + Math.min(R - 1, i + 1)] - H[j * R + Math.max(0, i - 1)]) / (2 * cell), hz = (H[Math.min(R - 1, j + 1) * R + i] - H[Math.max(0, j - 1) * R + i]) / (2 * cell);
    const sl = Math.atan(Math.hypot(hx, hz)) / DEG, nl = Math.hypot(hx, 1, hz), shade = clamp(0.62 + 0.5 * ((hx * 0.6 + hz * 0.6) / nl), 0.35, 1.08);
    let c = sl < 25 ? [236, 240, 244] : sl < 32 ? [244, 232, 168] : sl < 38 ? [240, 196, 116] : sl < 45 ? [228, 138, 84] : sl < 50 ? [196, 72, 62] : [104, 44, 52];
    if (frRock(x, z)) c = c.map((v, n) => lerp(v, [128, 124, 122][n], 0.55));
    if (frTree(x, z)) c = (i * 7 + j * 13) % 11 ? c.map((v, n) => lerp(v, [70, 118, 74][n], 0.55)) : [52, 92, 58];
    if (h < 1.5) c = [120, 170, 210];
    // Innslagssonen øverst og mållinja nederst
    if (h >= F.startH - 45) c = c.map((v, n) => lerp(v, [46, 150, 210][n], 0.4));
    const fl = (H[j * R + Math.min(R - 1, i + 1)] - F.finishH) * (h - F.finishH) < 0 || (H[Math.min(R - 1, j + 1) * R + i] - F.finishH) * (h - F.finishH) < 0;
    // Høydekurver hver 25. meter
    const crossK = st => Math.floor(H[j * R + Math.min(R - 1, i + 1)] / st) !== Math.floor(h / st) || Math.floor(H[Math.min(R - 1, j + 1) * R + i] / st) !== Math.floor(h / st);
    const cl = (crossK(250) && sl < 50) || (crossK(50) && sl < 36);
    const o = k * 4;
    img.data[o] = (fl ? 30 : c[0] * shade * (cl ? 0.82 : 1)) | 0; img.data[o + 1] = (fl ? 92 : c[1] * shade * (cl ? 0.82 : 1)) | 0; img.data[o + 2] = (fl ? 210 : c[2] * shade * (cl ? 0.82 : 1)) | 0; img.data[o + 3] = 255;
  }
  return img;
}
const frToMap = (F, x, z, W) => [((x - F.cx) / F.size + 0.5) * W, ((z - F.cz) / F.size + 0.5) * W];
const frToWorld = (F, px, py, W) => ({ x: F.cx + (px / W - 0.5) * F.size, z: F.cz + (py / W - 0.5) * F.size });
function frDrawMap() {
  const U2 = frPlanUI; if (!U2) return;
  const cv = U2.cv, c = cv.getContext('2d'), W = cv.width, F = U2.F;
  c.imageSmoothingEnabled = true; c.drawImage(U2.base, 0, 0, W, W);
  // Pila mot nord og målestokken
  c.fillStyle = 'rgba(19,33,43,0.8)'; c.font = '700 13px Barlow Condensed, sans-serif'; c.fillText('N ↑', W - 34, 18);
  const m100 = W / F.size * 200; c.fillRect(10, W - 14, m100, 3); c.fillText('200 m', 12, W - 20);
  // Toppen og målet
  const [tx, ty] = frToMap(F, F.top.x, F.top.z, W); c.fillStyle = '#13212B'; c.beginPath(); c.moveTo(tx, ty - 8); c.lineTo(tx - 7, ty + 5); c.lineTo(tx + 7, ty + 5); c.fill();
  const pts = U2.pts;
  if (pts.length) {
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 7; c.beginPath(); pts.forEach((p, i) => { const [x, y] = frToMap(F, p.x, p.z, W); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
    c.strokeStyle = '#E5484D'; c.lineWidth = 3.5; c.stroke();
    pts.forEach((p, i) => { const [x, y] = frToMap(F, p.x, p.z, W); c.fillStyle = i ? '#E5484D' : '#13212B'; c.beginPath(); c.arc(x, y, i ? 4 : 6, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); });
  }
  const info = document.getElementById('fr-info');
  if (info) {
    const S = pts.length > 1 ? frLineStats(pts, F.finishH) : null;
    const stars = S ? '★'.repeat(Math.round(S.D / 2)) + '☆'.repeat(5 - Math.round(S.D / 2)) : '';
    info.innerHTML = !pts.length ? 'Tap the <b>blue zone</b> on the ridge to pick your drop-in, then tap your way down the face. Or pick a suggested line.'
      : `<b>Line difficulty ${stars}</b> · average ${Math.round(S ? S.avg : 0)}° · steepest ${Math.round(S ? S.max : 0)}° · ${S ? S.cliffs : 0} ${S && S.cliffs === 1 ? 'cliff' : 'cliffs'} · ${NF.format(Math.round(S ? S.vert : 0))} m vertical${S && !S.done ? ' · <i>keep going to the blue finish line, or drop in and we finish it down the fall line</i>' : ''}${U2.msg ? `<br><span class="bad">${esc(U2.msg)}</span>` : ''}`;
  }
}
// Planleggeren: kartet, knapper for forslag, angre og slett, og «Drop in»
function frOpenPlanner() {
  const C = sk.comp; if (!C || !C.fr) return;
  const F = C.fr.F; C.fr.phase = 'plan';
  const base = document.createElement('canvas'); base.width = base.height = FR_MAP; base.getContext('2d').putImageData(C.fr.img || (C.fr.img = frMapImage(F)), 0, 0);
  const html = `<div class="card frplan" role="dialog" aria-modal="true" aria-label="Plan your line"><div class="hero"><div class="eyebrow">Stomp Freeride Tour · ${esc(C.preset.name)}</div><h1>Plan your line</h1>
    <p class="lede">Draw your line down ${esc(C.peak)}. The judges reward a hard line ridden with control: steep faces, cliffs and air, and staying on the line you planned.</p></div>
    <div class="body"><div class="frmap"><canvas id="fr-map" width="600" height="600" aria-label="Map of the face"></canvas>
    <div class="frside"><div class="frkey"><span><i style="background:#ECF0F4"></i>under 25°</span><span><i style="background:#F4E8A8"></i>25–32°</span><span><i style="background:#F0C474"></i>32–38°</span><span><i style="background:#E48A54"></i>38–45°</span><span><i style="background:#C4483E"></i>45–50°</span><span><i style="background:#682C34"></i>cliffs</span><span><i style="background:#807C7A"></i>rock</span><span><i style="background:#46764A"></i>trees</span><span><i style="background:#2E96D2"></i>drop-in</span><span><i style="background:#1E5CD2"></i>finish</span></div>
    <p class="muted" id="fr-info"></p>
    <div class="btnrow"><button class="btn" data-f="safe">Safe line</button><button class="btn" data-f="tech">Technical line</button><button class="btn" data-f="big">Big line</button></div>
    <div class="btnrow"><button class="btn" data-f="undo">Undo</button><button class="btn" data-f="clear">Clear</button></div>
    <div class="btnrow"><button class="btn pri" data-m="frgo" data-primary>Drop in</button><button class="btn" data-m="menu">All runs</button></div></div></div></div></div>`;
  showModal(html, m => { if (m === 'frgo') frAccept(); else presetAction(m); });
  const cv = document.getElementById('fr-map');
  frPlanUI = { cv, base, F, pts: (C.fr.plan || []).slice(), msg: '' };
  cv.addEventListener('pointerdown', e => {
    const r = cv.getBoundingClientRect(), p = frToWorld(F, (e.clientX - r.left) / r.width * cv.width, (e.clientY - r.top) / r.height * cv.height, cv.width), U2 = frPlanUI, h = hAt(p.x, p.z);
    U2.msg = '';
    if (!U2.pts.length) { if (h < F.startH - 45) U2.msg = 'Start in the blue drop-in zone on the ridge.'; else U2.pts.push(p); }
    else { const q = U2.pts[U2.pts.length - 1]; if (h > hAt(q.x, q.z) - 2) U2.msg = 'Your line has to go downhill.'; else if (Math.hypot(p.x - q.x, p.z - q.z) > 400) U2.msg = 'Too far in one step: tap closer to the last point.'; else U2.pts.push(p); }
    frDrawMap();
  });
  document.querySelectorAll('#modal [data-f]').forEach(b => b.addEventListener('click', () => {
    const f = b.dataset.f, U2 = frPlanUI; U2.msg = '';
    if (f === 'undo') U2.pts.pop(); else if (f === 'clear') U2.pts = []; else U2.pts = frSuggest(F, f).slice();
    frDrawMap();
  }));
  frDrawMap();
}
// Bruker linja: flagg i løypa, start på innslaget, og helikopteret
function frAccept(pts) {
  const C = sk.comp; if (!C || !C.fr) return;
  const F = C.fr.F;
  let plan = pts || (frPlanUI && frPlanUI.pts.length >= 1 ? frPlanUI.pts : frSuggest(F, 'safe'));
  if (plan.length < 2 || hAt(plan[plan.length - 1].x, plan[plan.length - 1].z) > F.finishH) plan = frFinishLine(plan, F.finishH);
  C.fr.plan = plan.map(p => ({ x: p.x, z: p.z })); C.fr.stats = frLineStats(C.fr.plan, F.finishH);
  const a = C.fr.plan[0], b = C.fr.plan[1];
  C.start = { x: a.x, z: a.z, psi: Math.atan2(b.x - a.x, b.z - a.z) };
  frGuide(C);
  // Publikum i målområdet: rader på begge sider av de siste hundre meterne av linja
  const tail = C.fr.plan.slice(-3);
  if (tail.length >= 2) buildSpectators(compGroup, spotsAlong(tail, 10, 3, 2.4), 90);
  frHeliStart(C);
}
// Flagg langs linja, omtrent hver 30. meter: oransje stenger med en liten vimpel
function frGuide(C) {
  if (C.fr.guide) { compGroup.remove(C.fr.guide); C.fr.guide.traverse(o => o.geometry && o.geometry.dispose()); }
  const parts = [], P = C.fr.plan;
  let acc = 0;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.floor((acc + d) / 30));
    for (let k = 1; k <= n; k++) {
      const t = (k * 30 - acc) / d; if (t < 0 || t > 1) continue;
      const x = lerp(a.x, b.x, t), z = lerp(a.z, b.z, t), y = hAt(x, z), side = (k + i) % 2 ? 1 : -1, ox = (b.z - a.z) / d * side * 4, oz = -(b.x - a.x) / d * side * 4;
      parts.push([new THREE.CylinderGeometry(0.025, 0.03, 1.8, 5), mtx(x + ox, y + 0.9, z + oz), [0.95, 0.45, 0.1]]);
      parts.push([new THREE.BoxGeometry(0.02, 0.32, 0.5), mtx(x + ox, y + 1.62, z + oz + 0.25, 0, Math.atan2(b.x - a.x, b.z - a.z), 0), [0.95, 0.45, 0.1]]);
    }
    acc = (acc + d) % 30;
  }
  const g = new THREE.Group();
  if (parts.length) g.add(new THREE.Mesh(mergeParts(parts), new THREE.MeshLambertMaterial({ vertexColors: true })));
  compGroup.add(g); C.fr.guide = g;
}

/* ---------- Helikopteret ---------- */
// Rødt og hvitt (eget design): kropp, cockpit, halebom, halefinne, meier og to rotorer som går rundt
function frHeliModel() {
  const g = new THREE.Group(), red = [0.82, 0.14, 0.16], white = [0.94, 0.95, 0.96], dark = [0.12, 0.14, 0.17], glass = [0.18, 0.28, 0.36];
  const parts = [];
  const sph = (r, sx, sy, sz, x, y, z, c) => { const ge = new THREE.SphereGeometry(r, 16, 10); ge.scale(sx, sy, sz); parts.push([ge, mtx(x, y, z), c]); };
  sph(1, 1.15, 1.0, 2.0, 0, 0, 0, red);
  sph(1, 1.0, 0.82, 1.2, 0, 0.12, 0.95, glass);
  sph(1, 1.17, 0.35, 1.7, 0, -0.55, -0.2, white);
  parts.push([new THREE.CylinderGeometry(0.16, 0.32, 5.2, 10), mtx(0, 0.25, -4.1, Math.PI / 2, 0, 0), red]);
  parts.push([new THREE.BoxGeometry(0.12, 1.3, 0.8), mtx(0, 0.75, -6.5, -0.3, 0, 0), red]);
  parts.push([new THREE.BoxGeometry(1.6, 0.08, 0.5), mtx(0, 0.3, -6.1), white]);
  for (const s of [-1, 1]) {
    parts.push([new THREE.CylinderGeometry(0.06, 0.06, 3.6, 8), mtx(s * 0.95, -1.35, 0.1, Math.PI / 2, 0, 0), dark]);
    for (const zz of [-0.7, 0.9]) parts.push([new THREE.CylinderGeometry(0.05, 0.05, 0.7, 6), mtx(s * 0.8, -1.05, zz, 0, 0, s * 0.3), dark]);
  }
  parts.push([new THREE.CylinderGeometry(0.22, 0.28, 0.5, 10), mtx(0, 1.05, 0), dark]);
  g.add(new THREE.Mesh(mergeParts(parts), new THREE.MeshLambertMaterial({ vertexColors: true })));
  const rotMat = new THREE.MeshLambertMaterial({ color: 0x1C2026 });
  const rotor = new THREE.Group(); for (let k = 0; k < 4; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 5.4), rotMat); bl.position.z = 2.7; const arm = new THREE.Group(); arm.add(bl); arm.rotation.y = k * Math.PI / 2; rotor.add(arm); }
  rotor.position.y = 1.35; g.add(rotor);
  const tail = new THREE.Group(); for (let k = 0; k < 2; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.2, 0.12), rotMat); bl.rotation.x = k * Math.PI / 2; tail.add(bl); }
  tail.position.set(0.22, 0.8, -6.55); g.add(tail);
  g.userData = { rotor, tail };
  g.traverse(o => { if (o.isMesh) o.userData.noShadow = false; });
  return g;
}
// Flyturen: fra dalen langs fjellsida og opp til innslaget (5,5 s), så svever helikopteret mens du hopper ut
function frHeliStart(C) {
  const fr = C.fr, a = C.start, P = fr.plan, end = P[P.length - 1];
  if (!fr.heli) { fr.heli = frHeliModel(); scene.add(fr.heli); }
  const hy = hAt(a.x, a.z);
  fr.hf = { t: 0, T: 5.5, from: new THREE.Vector3(lerp(a.x, end.x, 0.7) + 120, hAt(end.x, end.z) + 160, lerp(a.z, end.z, 0.7)), to: new THREE.Vector3(a.x, hy + 4.5, a.z), away: 0 };
  fr.phase = 'heli'; fr.heli.visible = true;
  if (sk.model) sk.model.visible = false;
  flash('Heli drop', 'Space skips the flight', 1.6);
}
function frHeliStep(C, dt) {
  const fr = C.fr, H = fr.heli, f = fr.hf; if (!H || !f) return;
  const ud = H.userData; ud.rotor.rotation.y += dt * 28; ud.tail.rotation.x += dt * 40;
  if (fr.phase === 'heli') {
    f.t += dt; const u = smooth(0, 1, Math.min(1, f.t / f.T));
    const ctrl = new THREE.Vector3((f.from.x + f.to.x) / 2, Math.max(f.from.y, f.to.y) + 40, (f.from.z + f.to.z) / 2);
    const p = new THREE.Vector3().copy(f.from).multiplyScalar((1 - u) * (1 - u)).addScaledVector(ctrl, 2 * u * (1 - u)).addScaledVector(f.to, u * u);
    const prev = H.position.clone(); H.position.copy(p);
    const dx = p.x - prev.x, dz = p.z - prev.z; if (Math.hypot(dx, dz) > 0.01) H.rotation.y = lerp(H.rotation.y, Math.atan2(dx, dz), 0.1);
    H.rotation.z = Math.sin(f.t * 1.3) * 0.04; H.rotation.x = (1 - u) * 0.12;
    if (f.t >= f.T + 1.0) frDrop(C);
  } else if (f.away < 8) {
    // Etter slippet: helikopteret stiger og flyr bort
    f.away += dt; const k = f.away;
    H.position.y += dt * (4 + k * 3); H.position.x += Math.sin(H.rotation.y) * dt * k * 9; H.position.z += Math.cos(H.rotation.y) * dt * k * 9;
    H.rotation.x = Math.min(0.25, k * 0.08);
    if (f.away >= 8) H.visible = false;
  }
}
// Du hopper ut på innslaget, og nedtellingen starter
function frDrop(C) {
  const fr = C.fr; fr.phase = 'ride'; fr.hf.away = 0;
  if (sk.model) sk.model.visible = true;
  placeSkier(C.start.x, C.start.z, C.start.psi);
  C.count = 3.4; C.t = 0;
  frMetricsReset(C);
}
// Kameraet under flyturen: bak og litt over helikopteret, og ned mot innslaget på slutten
function frCam(dt) {
  const C = sk.comp; if (!C || !C.fr) return;
  frHeliStep(C, Math.min(0.05, dt || 1 / 60));
  if (C.fr.phase !== 'heli' || !C.fr.heli) return;
  const H = C.fr.heli, f = C.fr.hf, u = smooth(0, 1, Math.min(1, f.t / f.T)), dir = H.rotation.y;
  const back = lerp(38, 22, u), up = lerp(11, 8, u), side = lerp(14, 8, u);
  camera.position.set(H.position.x - Math.sin(dir) * back + Math.cos(dir) * side, H.position.y + up, H.position.z - Math.cos(dir) * back - Math.sin(dir) * side);
  const look = new THREE.Vector3().copy(H.position).lerp(new THREE.Vector3(C.start.x, hAt(C.start.x, C.start.z), C.start.z), smooth(0.75, 1, u) * 0.4);
  look.y -= 2; camera.lookAt(look);
}
// Hopp over flyturen (mellomrom eller klikk)
function frSkip() { const C = sk.comp; if (C && C.fr && C.fr.phase === 'heli') C.fr.hf.t = C.fr.hf.T + 1.0; }

/* ---------- Under kjøringen ---------- */
function frMetricsReset(C) {
  C.fr.m = { dist: 0, steep: 0, slow: 0, carve: 0, skid: 0, gnd: 0, airT: 0, airMax: 0, airSum: 0, drop: 0, takeY: null, clean: 0, sketch: 0, saves: 0, tag: sk.landTag, on: 0, off: 0, cur: 0, last: null, offWarn: 0 };
}
// Hold skiløperen på toppen mens du planlegger og flyr
function frHold(C) {
  sk.pos.set(C.start.x, hS(C.start.x, C.start.z), C.start.z); sk.vel.set(0, 0, 0); sk.ground = true;
  if (C.start.psi != null) sk.psi = C.start.psi;
}
// Avstanden til den planlagte linja (nærmeste stykke, som bare kan gå framover)
function frLineDist(C, x, z) {
  const P = C.fr.plan, m = C.fr.m; let best = 1e9, bi = m.cur;
  for (let i = Math.max(1, m.cur); i < Math.min(P.length, m.cur + 6); i++) {
    const a = P[i - 1], b = P[i], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / l2, 0, 1);
    const d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t); if (d < best) { best = d; bi = i; }
  }
  if (bi > m.cur) m.cur = bi;
  return best;
}
function frTrack(C, dt) {
  const m = C.fr.m; if (!m) return;
  const p = sk.pos, sp = sk.vel.length();
  if (sk.crash > 0) { m.takeY = null; m.airT = 0; return; }
  if (sk.ground) {
    if (m.takeY != null && m.airT > 0.35) {
      // Landet: hvor høyt fall og hvor lenge i lufta
      m.drop = Math.max(m.drop, m.takeY - p.y); m.airMax = Math.max(m.airMax, m.airT); m.airSum += m.airT;
      if (m.takeY - p.y > 6) flash(`${Math.round(m.takeY - p.y)} m drop!`, `${NF1.format(m.airT)} s of air`, 1.2);
    }
    m.takeY = null; m.airT = 0;
    const ds = m.last ? Math.hypot(p.x - m.last.x, p.z - m.last.z) : 0; m.last = { x: p.x, z: p.z };
    if (ds > 0 && ds < 5) {
      const n = nS(p.x, p.z); m.dist += ds; m.steep += Math.acos(clamp(n.y, -1, 1)) / DEG * ds;
      const d = frLineDist(C, p.x, p.z);
      if (d < 22) m.on += ds; else { m.off += ds; m.offWarn += ds; if (m.offWarn > 60) { m.offWarn = 0; flash('Off your line', 'Get back to the orange flags', 1.2); } }
    }
    m.gnd += dt;
    if (sp < 3.5) m.slow += dt;
    if (sk.tech === 'carve') m.carve += dt; else if (sk.tech === 'skid' || sk.tech === 'hockey' || sk.tech === 'plough') m.skid += dt;
  } else {
    if (m.takeY == null) m.takeY = p.y;
    m.airT += dt; m.last = null;
  }
  // Landingene: følger med på merkelappen som landingen gir
  if (sk.landTag && sk.landTag !== m.tag) {
    m.tag = sk.landTag;
    if (sk.landTag.txt === 'Clean landing') m.clean++; else if (sk.landTag.txt === 'Sketchy!') m.sketch++; else if (sk.landTag.txt === 'Save it!') m.saves++;
  }
}

/* ---------- Dommerne ---------- */
function frJudge(C) {
  const m = C.fr.m || {}, S = C.fr.stats || { D: 3 }, cr = C.crashes || 0, fin = C.t < C.limit;
  const adh = m.on + m.off > 0 ? m.on / (m.on + m.off) : 0, avgDeg = m.dist ? m.steep / m.dist : 0;
  const carve = m.carve + m.skid > 0 ? m.carve / (m.carve + m.skid) : 0.5, avgV = C.t > 0 ? m.dist / C.t : 0;
  const sc = {
    line: clamp((0.62 * S.D + 0.38 * clamp((avgDeg - 18) / 2.4, 0, 10)) * (0.35 + 0.65 * adh), 0, 10),
    flow: clamp(10 - m.slow * 0.9 - (1 - carve) * 3 - cr * 1.6 - Math.max(0, C.t - (C.fr.par || 999)) * 0.04, 0, 10),
    ctrl: clamp(10 - cr * 3.2 - m.sketch * 1.2 - m.saves * 0.8, 0, 10),
    tech: clamp(2.5 + carve * 4.5 + Math.min(4, m.clean) * 0.5 + clamp((avgV - 7) / 3, 0, 1.5) - cr * 0.8, 0, 10),
    air: clamp(m.drop / 1.8 + m.airSum * 0.45 + (C.tricks || 0) / 260 + Math.min(4, m.clean) * 0.25, 0, 10),
  };
  let total = (sc.line * 0.26 + sc.flow * 0.18 + sc.ctrl * 0.22 + sc.tech * 0.14 + sc.air * 0.2) * 10;
  if (!fin) total *= 0.3;
  // Fem dommere: hver gir sin egen karakter. Den høyeste og den laveste strykes, og snittet av de tre andre teller.
  const R = mulberry32(Math.round(total * 977) + cr * 31 + Math.round(m.dist));
  const judges = [0, 1, 2, 3, 4].map(() => clamp(Math.round((total + (R() - 0.5) * 6) * 10) / 10, 0, 100));
  const mid = judges.slice().sort((a, b) => a - b).slice(1, 4);
  const score = Math.round(mid.reduce((s, v) => s + v, 0) / 3 * 100) / 100;
  C.fr.res = { sc, judges, score, adh, avgDeg, drop: m.drop, airMax: m.airMax, fin };
  C.frScore = score;
  return C.fr.res;
}
// Feltet: elleve oppdiktede kjørere med faste poeng for hver løype (samme for alle som spiller), noen faller
function frField(Pr) {
  const R = mulberry32(Pr.id.split('').reduce((s, c) => s * 31 + c.charCodeAt(0) | 0, 7)), names = FR_RIDERS.slice();
  for (let i = names.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [names[i], names[j]] = [names[j], names[i]]; }
  return names.slice(0, 11).map((name, i) => {
    const fell = R() < 0.18, g = (R() + R() + R() - 1.5) * 2;
    return { name, s: Math.round(clamp(fell ? 22 + R() * 16 : 66 + g * 9 + (i < 2 ? 8 : 0), 15, 94) * 100) / 100 };
  }).sort((a, b) => b.s - a.s);
}
function frResultHTML(C) {
  const r = C.fr.res; if (!r) return '';
  const bars = FR_CATS.map(([k, n]) => `<div class="frbar"><span>${n}</span><b style="--w:${(r.sc[k] * 10).toFixed(0)}%"></b><em>${NF1.format(r.sc[k])}</em></div>`).join('');
  const lo = Math.min(...r.judges), hi = Math.max(...r.judges);
  const js = r.judges.map((v, i) => `<span class="judge${(v === lo && r.judges.indexOf(lo) === i) || (v === hi && r.judges.indexOf(hi) === i) ? ' cut' : ''}">${NF1.format(v)}</span>`).join('');
  const field = frField(C.preset).concat([{ name: 'You', s: r.score, me: true }]).sort((a, b) => b.s - a.s);
  const rank = field.findIndex(x => x.me) + 1; C.fr.rank = rank;
  const rows = field.map((x, i) => (i < 6 || x.me) ? `<tr class="${x.me ? 'me' : ''}"><td>${i + 1}</td><td>${esc(x.name)}</td><td>${x.s.toFixed(2)}</td></tr>` : '').join('');
  return `<div class="sec">The judges</div><div class="frjudges">${js}<small>Highest and lowest are dropped. The other three make your score.</small></div>
    <div class="frbars">${bars}</div>
    <p class="muted">On your planned line ${Math.round(r.adh * 100)} % of the way · average ${Math.round(r.avgDeg)}° · biggest drop ${Math.round(r.drop)} m${r.airMax ? ` · ${NF1.format(r.airMax)} s longest air` : ''}${C.crashes ? ` · ${C.crashes} ${C.crashes === 1 ? 'crash' : 'crashes'}` : ''}</p>
    <div class="sec">Stomp Freeride Tour · results</div><table class="days results"><thead><tr><th>#</th><th>Rider</th><th>Score</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="muted">You finished ${ordinal(rank)} of ${field.length}.</p>`;
}

/* ---------- Oppsett ---------- */
// Kalles når en frikjøringsløype starter: fjellsida, kartet, medaljene fra feltet og planleggeren
function frSetup(C, Pr) {
  const pk = (META.peaks || []).find(p => p.name === C.peak) || { x: C.start.x, z: C.start.z };
  const F = frFace(pk, C.startH, C.finishH);
  C.fr = { F, phase: 'plan', plan: null, par: (C.startH - C.finishH) / 3.2 };
  if (!Pr.medal) { const f = frField(Pr); Pr.medal = [0, 1, 2].map(k => Math.round((f[k].s + 0.01) * 100) / 100); }
  C.start = { x: F.top.x, z: F.top.z, psi: null };
  frOpenPlanner();
}
// Kjør igjen: samme linje, nytt helikopter
function frRestart(C) { if (C.fr && C.fr.plan) { frGuide(C); frHeliStart(C); } else frOpenPlanner(); }
// For testene: velg den trygge linja og hopp over flyturen
function frAuto(kind = 'safe') { const C = sk.comp; if (!C || !C.fr) return; $('modal').hidden = true; frAccept(frSuggest(C.fr.F, kind)); frSkip(); }
