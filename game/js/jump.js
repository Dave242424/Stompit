/* ================= Hoppbakker ================= */
// v0: farten på hoppkanten som gir et godt hopp til K-punktet (kalibrert mot svevefysikken under)
const JUMP_TYPES = {
  k30: { name: 'Small ski jump', K: 30, HS: 34, beta: 32, tab: 10, tabLen: 4, R: 40, inAng: 30, w: 14, mv: 4.0, v0: 13.94, cost: 4e6, value: 120, desc: 'K30 for kids and beginners. Jumps around 30 meters.' },
  k90: { name: 'Normal hill', K: 90, HS: 100, beta: 35, tab: 11, tabLen: 6.5, R: 90, inAng: 35, w: 24, mv: 2.0, v0: 22.53, cost: 26e6, tech: 'jump', value: 350, desc: 'K90, like at the big championships. Jumps around 90 meters.' },
  k120: { name: 'Large hill', K: 120, HS: 134, beta: 35.5, tab: 11, tabLen: 6.8, R: 105, inAng: 35, w: 28, mv: 1.8, v0: 24.91, cost: 42e6, tech: 'jump', value: 600, desc: 'K120 for the World Cup. Over four seconds in the air.' },
};
const JKL = 0.0045, JKD = 0.0026, JMU = 0.025, JKIN = 0.0011, JDX = 0.25;
const JUMPS = () => (G && G.jumps) || [];
const JGEO = {};
// Profilen til unnarennet (y under hoppkanten, buelengde d) og tilløpet, i meter langs bakken
function jumpGeom(type) {
  if (JGEO[type]) return JGEO[type];
  const T = JUMP_TYPES[type], K = T.K, b = T.beta * DEG, t0 = (T.tab + 3) * DEG, s0 = 0.03 * K + 0.4;
  const xU = 1.12 * K, xE = xU + 0.3 * K, xO = xE + 0.5 * K, n = Math.ceil(xO / JDX) + 2;
  const py = new Float32Array(n), pd = new Float32Array(n), pa = new Float32Array(n);
  let y = -s0, d = 0;
  for (let i = 0; i < n; i++) {
    const x = i * JDX, th = x < xU ? t0 + (b - t0) * smooth(0, 0.5 * K, x) : b * (1 - smooth(xU, xE, x));
    py[i] = y; pd[i] = d; pa[i] = Math.tan(th);
    y -= Math.tan(th) * JDX; d += JDX / Math.cos(th);
  }
  const xAt = dist => { for (let i = 0; i < n; i++) if (pd[i] >= dist) return i * JDX; return xO; };
  const inr = L => {
    const pts = [{ u: 0, y: 0 }], st = 0.5; let u = 0, yy = 0;
    const a0 = T.tab * DEG, a1 = T.inAng * DEG;
    for (let s = st; s <= T.tabLen + 1e-6; s += st) { u -= Math.cos(a0) * st; yy += Math.sin(a0) * st; pts.push({ u, y: yy }); }
    for (let s = st; s <= T.R * (a1 - a0) + 1e-6; s += st) { const a = a0 + s / T.R; u -= Math.cos(a) * st; yy += Math.sin(a) * st; pts.push({ u, y: yy }); }
    for (let s = st; s <= L + 1e-6; s += st) { u -= Math.cos(a1) * st; yy += Math.sin(a1) * st; pts.push({ u, y: yy }); }
    pts.reverse();
    let s = 0;
    for (let i = 0; i < pts.length; i++) {
      if (i) s += Math.hypot(pts[i].u - pts[i - 1].u, pts[i].y - pts[i - 1].y);
      const j = Math.min(i, pts.length - 2);
      pts[i].s = s; pts[i].a = Math.atan2(pts[j].y - pts[j + 1].y, pts[j + 1].u - pts[j].u);
    }
    return pts;
  };
  const lipSpeed = pts => { let v = 0; for (let i = 1; i < pts.length; i++) { const ds = pts[i].s - pts[i - 1].s, a = pts[i - 1].a; v = Math.sqrt(Math.max(0, v * v + 2 * (9.81 * Math.sin(a) - JMU * 9.81 * Math.cos(a) - JKIN * v * v) * ds)); } return v; };
  let lo = 2, hi = 200;
  for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (lipSpeed(inr(m)) < T.v0) lo = m; else hi = m; }
  const inrun = inr((lo + hi) / 2);
  return (JGEO[type] = { py, pd, pa, n, xO, xU, xE, s0, inrun, inLen: inrun[inrun.length - 1].s, xK: xAt(K), xHS: xAt(T.HS), uTop: inrun[0].u });
}
function profAt(Gm, u) { const x = clamp(u, 0, Gm.xO), i = Math.min(Gm.n - 2, Math.floor(x / JDX)), f = x / JDX - i; return { y: lerp(Gm.py[i], Gm.py[i + 1], f), d: lerp(Gm.pd[i], Gm.pd[i + 1], f), sl: lerp(Gm.pa[i], Gm.pa[i + 1], f) }; }
function inrunAt(Gm, s) {
  const P = Gm.inrun; let i = clamp(Math.floor(s / 0.5), 0, P.length - 2);
  while (i < P.length - 2 && P[i + 1].s < s) i++;
  while (i > 0 && P[i].s > s) i--;
  const a = P[i], b = P[i + 1], f = clamp((s - a.s) / ((b.s - a.s) || 1), 0, 1);
  return { u: lerp(a.u, b.u, f), y: lerp(a.y, b.y, f), a: a.a };
}
function jumpFrame(o) {
  const T = JUMP_TYPES[o.type], Gm = jumpGeom(o.type);
  o.T = T; o.px = o.dz; o.pz = -o.dx;
  const u0 = Gm.uTop - 4, u1 = Gm.xO + 30;
  o.cx = o.x + o.dx * (u0 + u1) / 2; o.cz = o.z + o.dz * (u0 + u1) / 2; o.r = (u1 - u0) / 2 + T.w / 2 + 30;
}
const JQ = { y: 0, gx: 0, gz: 0, o: null, u: 0, v: 0 };
// Flaten i unnarennet for fysikken (null utenfor bakken)
function jumpQuery(x, z) {
  for (const o of JUMPS()) {
    if (Math.abs(x - o.cx) > o.r || Math.abs(z - o.cz) > o.r) continue;
    const wx = x - o.x, wz = z - o.z, u = wx * o.dx + wz * o.dz, v = wx * o.px + wz * o.pz, av = Math.abs(v), Gm = jumpGeom(o.type), hw = o.T.w / 2;
    if (u < 0 || u > Gm.xO + 15 || av > hw + 4) continue;
    const b = Math.max(smooth(hw, hw + 4, av), smooth(Gm.xO, Gm.xO + 15, u));
    if (b >= 1) continue;
    const pr = profAt(Gm, u), y = o.Ht + pr.y;
    JQ.y = b > 0 ? lerp(y, hT(x, z), b) : y;
    JQ.gx = -pr.sl * (1 - b) * o.dx; JQ.gz = -pr.sl * (1 - b) * o.dz; JQ.o = o; JQ.u = u; JQ.v = v;
    return JQ;
  }
  return null;
}
// Høyden der skispor, skygge og skiløper skal tegnes
function surfY(x, z) { const j = JUMPS().length ? jumpQuery(x, z) : null; return j ? j.y + 0.05 : hAt(x, z) + parkH(x, z) + (XB ? xbH(x, z) : 0); }

/* ---------- Plassering og terreng ---------- */
function jumpFit(type, x, z, dx, dz) {
  const T = JUMP_TYPES[type], Gm = jumpGeom(type), diffs = [];
  for (let u = 0; u <= Gm.xO * 0.85; u += 2) diffs.push(hAt(x + dx * u, z + dz * u) - profAt(Gm, u).y);
  diffs.sort((a, b) => a - b);
  const Ht = diffs[Math.floor(diffs.length / 2)];
  let fill = 0, cut = 0, earth = 0, tower = 0;
  for (let u = 0; u <= Gm.xO; u += 2) { const d = Ht + profAt(Gm, u).y - hAt(x + dx * u, z + dz * u); fill = Math.max(fill, d); cut = Math.max(cut, -d); earth += Math.abs(d) * T.w * 2; }
  for (const p of Gm.inrun) tower = Math.max(tower, Ht + p.y - hAt(x + dx * p.u, z + dz * p.u));
  return { Ht, fill, cut, tower, earth, cost: T.cost + earth * 90 };
}
function jumpErrors(type, x, z, dx, dz, fit) {
  const T = JUMP_TYPES[type], Gm = jumpGeom(type), e = [], px = dz, pz = -dx;
  for (let u = Gm.uTop; u <= Gm.xO; u += 6) for (const v of [-T.w / 2, 0, T.w / 2]) {
    const qx = x + dx * u + px * v, qz = z + dz * u + pz * v;
    if (!inMap(qx, qz, 30) || hAt(qx, qz) < 2) { e.push('The hill must be on land.'); u = 1e9; break; }
    if (bldgAt(qx, qz, 3)) { e.push('The hill is in the way of a house.'); u = 1e9; break; }
  }
  const near = (ax, az, r) => { for (let u = Gm.uTop; u <= Gm.xO; u += 8) if (dist2d(ax, az, x + dx * u, z + dz * u) < r + T.w / 2) return true; return false; };
  if (G.slopes.some(P => P.samples.some((s, k) => k % 3 === 0 && near(s.x, s.z, P.width / 2)))) e.push('The hill crosses a piste.');
  if (G.lifts.some(L => near(L.a.x, L.a.z, 15) || near(L.b.x, L.b.z, 15) || near((L.a.x + L.b.x) / 2, (L.a.z + L.b.z) / 2, 10))) e.push('The hill is in the way of a lift.');
  if (JUMPS().some(o => dist2d(o.cx, o.cz, x + dx * Gm.xO / 2, z + dz * Gm.xO / 2) < o.r * 0.7 + Gm.xO * 0.5)) e.push('Too close to another ski jump.');
  if (fit.cut > 40 || fit.fill > 30) e.push('The terrain doesn’t fit. Try an even slope of 25–40 degrees.');
  if (fit.tower > 75) e.push(`The inrun would be ${Math.round(fit.tower)} m tall here. Move the hill so the inrun lies against the mountainside.`);
  if (T.tech && !has(T.tech)) e.push('Requires the Ski jumping research.');
  if (fit.cost > G.money) e.push('You can’t afford it.');
  return e;
}
// Graver og fyller terrenget så det følger profilen (clip: bare innenfor et utsnitt av rutenettet)
function applyJumpTerrain(o, clip) {
  terraBegin();
  const T = o.T, Gm = jumpGeom(o.type), hw = T.w / 2, bx = boxAnd(editBox(o), clip);
  for (let i = bx[0]; i <= bx[1]; i++) for (let j = bx[2]; j <= bx[3]; j++) {
    const k = i * N + j, x = j * CELL - HALF, z = i * CELL - HALF, wx = x - o.x, wz = z - o.z, u = wx * o.dx + wz * o.dz, av = Math.abs(wx * o.px + wz * o.pz);
    let h = HM[k];
    const bl = smooth(hw + 26, hw + 6, av) * smooth(-16, -2, u) * smooth(Gm.xO + 26, Gm.xO + 4, u);
    if (bl > 0) h = lerp(h, o.Ht + profAt(Gm, u).y - 0.6, bl);
    // Tilløpet: grav bort terreng som stikker opp over sporet
    for (const p of Gm.inrun) {
      if (Math.abs(u - p.u) > CELL * 1.5) continue;
      const deck = o.Ht + p.y - 2.5, b2 = smooth(18, 6, av) * smooth(CELL * 1.5, CELL * 0.5, Math.abs(u - p.u));
      if (h > deck) h = lerp(h, deck, b2);
    }
    HM[k] = h;
  }
  if (!clip) refreshTerrainMesh(bx[0] - 1, bx[1] + 1, bx[2] - 1, bx[3] + 1);
}
function jumpClearsTrees(o) {
  const T = o.T, Gm = jumpGeom(o.type), [ci, cj] = cellOf(o.cx, o.cz), n = Math.ceil(o.r / CELL) + 1;
  for (let i = Math.max(0, ci - n); i <= Math.min(N - 1, ci + n); i++) for (let j = Math.max(0, cj - n); j <= Math.min(N - 1, cj + n); j++) {
    const x = j * CELL - HALF, z = i * CELL - HALF, wx = x - o.x, wz = z - o.z, u = wx * o.dx + wz * o.dz, av = Math.abs(wx * o.px + wz * o.pz);
    if (u > Gm.uTop - 10 && u < Gm.xO + 20 && av < T.w / 2 + 14) CLEAR[i * N + j] = 255;
  }
}

/* ---------- Modeller ---------- */
function numTexture(text, bg, fg) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
  const c = cv.getContext('2d'); c.fillStyle = bg; c.fillRect(0, 0, 128, 64);
  c.fillStyle = fg; c.font = '700 44px "Barlow Condensed","Arial Narrow",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 64, 35);
  return new THREE.CanvasTexture(cv);
}
function buildJumpMesh(o) {
  const T = o.T, Gm = jumpGeom(o.type), hw = T.w / 2, g = new THREE.Group();
  const W = (u, v) => [o.x + o.dx * u + o.px * v, o.z + o.dz * u + o.pz * v];
  // Unnarennet med lengdemerker hver 5. meter, K-punkt og HS i rødt
  const marks = [];
  for (let m = Math.ceil(T.K * 0.5 / 5) * 5; m <= T.HS + 0.1; m += 5) marks.push({ d: m, col: [0.55, 0.74, 0.95] });
  marks.push({ d: T.K, col: [0.86, 0.18, 0.18] }, { d: T.HS, col: [0.95, 0.42, 0.12] });
  const uOf = d => { for (let i = 0; i < Gm.n; i++) if (Gm.pd[i] >= d) return i * JDX; return Gm.xO; };
  const us = new Set(); for (let u = 0; u <= Gm.xO + 14; u += 1) us.add(Math.round(u * 100) / 100);
  const lineAt = new Map();
  for (const mk of marks) { const u = uOf(mk.d); for (const du of [-0.3, 0, 0.3]) us.add(Math.round((u + du) * 100) / 100); lineAt.set(Math.round(u * 100) / 100, mk.col); }
  const ul = [...us].sort((a, b) => a - b), vl = [];
  for (let v = -hw - 4; v <= hw + 4 + 1e-6; v += 1) vl.push(v);
  vl.sort((a, b) => a - b);
  const pos = [], col = [], idx = [];
  for (const u of ul) for (const v of vl) {
    const [x, z] = W(u, v), av = Math.abs(v), b = Math.max(smooth(hw, hw + 4, av), smooth(Gm.xO, Gm.xO + 14, u));
    pos.push(x, lerp(o.Ht + profAt(Gm, u).y + 0.05, hAt(x, z) + 0.05, b), z);
    const lc = lineAt.get(u); let c = [0.95, 0.97, 1.0];
    if (lc && av < hw - 0.6) c = lc;
    col.push(...c);
  }
  const NV = vl.length;
  for (let a = 0; a < ul.length - 1; a++) for (let b = 0; b < NV - 1; b++) { const i0 = a * NV + b, i1 = i0 + 1, i2 = i0 + NV, i3 = i2 + 1; idx.push(i0, i2, i1, i1, i2, i3); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  o.hillMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, emissive: 0xBFD4E8, emissiveIntensity: 0 });
  const hill = new THREE.Mesh(geo, o.hillMat); hill.renderOrder = 1; g.add(hill);
  // Tilløpet på stillas, i bakkens eget koordinatsystem (x på tvers, z langs bakken)
  const L = new THREE.Group(); L.position.set(o.x, 0, o.z); L.rotation.y = Math.atan2(o.dx, o.dz);
  const P = [], deck = [0.42, 0.45, 0.48], wood = [0.5, 0.36, 0.24], track = [0.82, 0.88, 0.94], dark = [0.16, 0.18, 0.2];
  const ip = Gm.inrun;
  for (let i = 0; i + 4 < ip.length; i += 4) {
    const a = ip[i], b = ip[i + 4], len = Math.hypot(b.u - a.u, b.y - a.y), ang = Math.atan2(a.y - b.y, b.u - a.u), mu = (a.u + b.u) / 2, my = o.Ht + (a.y + b.y) / 2;
    P.push([BOXG(3.4, 0.5, len + 0.05), mtx(0, my - 0.3, mu, ang, 0, 0), deck]);
    for (const s of [-1, 1]) { P.push([BOXG(0.16, 0.06, len + 0.05), mtx(s * 0.24, my + 0.0, mu, ang, 0, 0), track]); P.push([BOXG(0.12, 0.7, len + 0.05), mtx(s * 1.65, my + 0.3, mu, ang, 0, 0), wood]); }
  }
  for (let i = 0; i < ip.length; i += 12) {
    const p = ip[i];
    for (const s of [-1, 1]) {
      const [x, z] = W(p.u, s * 1.3), gy = hAt(x, z), top = o.Ht + p.y - 0.55, h = top - gy;
      if (h > 0.8) P.push([BOXG(0.5, h, 0.5), mtx(s * 1.3, gy + h / 2, p.u, 0, 0, 0), dark]);
    }
  }
  // Starthuset og hoppkanten
  const top = ip[0], [tx, tz] = W(top.u - 2, 0);
  P.push([BOXG(4.2, 3.2, 3.4), mtx(0, o.Ht + top.y + 1.4, top.u - 2.2, 0, 0, 0), [0.66, 0.15, 0.18]]);
  P.push([BOXG(4.6, 0.3, 3.8), mtx(0, o.Ht + top.y + 3.1, top.u - 2.2, 0, 0, 0), [0.9, 0.92, 0.94]]);
  { const gy = hAt(tx, tz), h = o.Ht + top.y - gy; if (h > 1) P.push([BOXG(3.6, h, 3), mtx(0, gy + h / 2 - 0.5, top.u - 2.2, 0, 0, 0), dark]); }
  P.push([BOXG(3.6, Gm.s0 + 1.2, 0.5), mtx(0, o.Ht - (Gm.s0 + 1.2) / 2 - 0.1, -0.25, 0, 0, 0), [0.62, 0.64, 0.66]]);
  // Dommertårnet ved K-punktet
  const [jx, jz] = W(Gm.xK, hw + 12), jy = hAt(jx, jz);
  P.push([BOXG(5, 9, 4), mtx(hw + 12, jy + 4.5, Gm.xK, 0, 0, 0), [0.55, 0.58, 0.6]]);
  P.push([BOXG(5.1, 1.6, 4.1), mtx(hw + 12, jy + 7.4, Gm.xK, 0, 0, 0), [0.3, 0.42, 0.52]]);
  const m = new THREE.Mesh(mergeParts(P), new THREE.MeshLambertMaterial({ vertexColors: true }));
  L.add(m); g.add(L);
  // Lengdetavler langs bakken
  for (let d = Math.ceil(T.K * 0.5 / 10) * 10; d <= T.HS; d += 10) {
    const isK = Math.abs(d - T.K) < 5, u = uOf(isK ? T.K : d), txt = isK ? 'K' + T.K : String(d);
    const mat = new THREE.MeshBasicMaterial({ map: numTexture(txt, isK ? '#D12A2F' : '#13212B', '#fff'), side: THREE.DoubleSide });
    for (const s of [-1, 1]) {
      const [x, z] = W(u, s * (hw + 1.4)), y = o.Ht + profAt(Gm, u).y + 0.9;
      const b = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), mat); b.position.set(x, y, z); b.rotation.y = Math.atan2(o.dx, o.dz) + (s > 0 ? -Math.PI / 2 : Math.PI / 2) + Math.PI; g.add(b);
    }
  }
  scene.add(g); o.mesh = g;
}
function addJump(type, x, z, dx, dz, op = {}) {
  const l = Math.hypot(dx, dz) || 1;
  const o = { id: op.id || G.nextId++, type, x, z, dx: dx / l, dz: dz / l, record: op.record || 0 };
  jumpFrame(o);
  const fit = jumpFit(type, x, z, o.dx, o.dz);
  o.Ht = op.Ht != null ? op.Ht : fit.Ht; o.name = o.T.name;
  if (!op.free) G.money -= fit.cost;
  G.nextId = Math.max(G.nextId, o.id + 1);
  G.jumps.push(o);
  applyJumpTerrain(o); jumpClearsTrees(o); buildJumpMesh(o);
  return o;
}
function removeJump(o) {
  removeMesh(o); G.jumps.splice(G.jumps.indexOf(o), 1); removeEdit(o);
}
function previewJump(type, x, z, dx, dz, ok) {
  const T = JUMP_TYPES[type], Gm = jumpGeom(type), px = dz, pz = -dx, fit = jumpFit(type, x, z, dx, dz);
  const pts = [], P = (u, v, y) => new THREE.Vector3(x + dx * u + px * v, y, z + dz * u + pz * v);
  for (let u = 0; u <= Gm.xO; u += 4) pts.push(P(u, -T.w / 2, fit.Ht + profAt(Gm, u).y + 1));
  for (let u = Gm.xO; u >= 0; u -= 4) pts.push(P(u, T.w / 2, fit.Ht + profAt(Gm, u).y + 1));
  pts.push(pts[0].clone());
  const mat = ok ? MAT.overLine : new THREE.LineBasicMaterial({ color: 0xD12A2F, depthTest: false });
  const l1 = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat); l1.renderOrder = 20; previewGroup.add(l1);
  const ip = Gm.inrun.filter((p, i) => i % 4 === 0).map(p => P(p.u, 0, fit.Ht + p.y));
  const l2 = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ip), mat); l2.renderOrder = 20; previewGroup.add(l2);
  return fit;
}
function jumpAppeal() { return Math.min(0.1, JUMPS().reduce((s, o) => s + o.T.value, 0) / 6000); }
function updateJumps() {
  for (const o of JUMPS()) if (o.hillMat) o.hillMat.emissiveIntensity = U.uNight.value * 0.55;
}

/* ---------- Hopp selv ---------- */
function startJumpRun(o) {
  const Gm = jumpGeom(o.type), top = Gm.inrun[0];
  if (!sk.model || mode !== 'ski' || !sk.jump || sk.jump.o !== o) enterSki(o.x + o.dx * top.u, o.z + o.dz * top.u, Math.atan2(o.dx, o.dz), o.T.name);
  $('modal').hidden = true;
  sk.jump = { o, phase: 'gate', s: 0, v: 0, press: null, bal: 0, balV: 0, balSum: 0, balN: 0, tele: -1, flightT: 0, landT: 0, uu: 0, yy: 0, w: 0 };
  sk.crash = 0; sk.vel.set(0, 0, 0); sk.ground = true; sk.score = 0; flowClear(); clearTracks();
  applyGearVisual();
  const C = sk.comp && sk.comp.kind === 'jump' ? sk.comp : null;
  if (C) { startPrevJumper(C, o); flash(`${o.T.name} K${o.T.K}`, `${C.prev.name} jumps before you. Wait for the green light.`, 3); }
  else flash(`${o.T.name} K${o.T.K}`, 'Press space to release the start bar', 3);
}
function jumpKey(code) {
  const J = sk.jump; if (!J) return false;
  if (code !== 'Space') return false;
  if (J.phase === 'gate') {
    const C = sk.comp && sk.comp.kind === 'jump' ? sk.comp : null;
    if (C && C.prev && !C.prev.clear) { flash('Red light', `Wait until ${C.prev.name} has landed`, 1); return true; }
    J.phase = 'inrun'; sfx('go'); flash('', '', 0); return true;
  }
  if (J.phase === 'inrun') { if (J.press == null) J.press = jumpGeom(J.o.type).inLen - J.s; return true; }
  if (J.phase === 'flight') {
    if (J.flightT < 0.15 && J.lateOK) { J.lateOK = false; J.q = 0.55; J.vy += 1.4; return true; }
    if (J.flightT > 0.4 && J.tele < 0) J.tele = J.flightT;
    return true;
  }
  if (J.phase === 'out' && J.landT < 0.3 && J.tele < 0 && !J.fell) { J.teleLate = true; return true; }
  return J.phase !== 'out';
}
function jumpStep(dt) {
  const J = sk.jump, o = J.o, T = o.T, Gm = jumpGeom(o.type), p = sk.pos, v = sk.vel;
  if (J.phase === 'gate' || J.phase === 'inrun') {
    if (J.phase === 'inrun') {
      const a = inrunAt(Gm, J.s).a, stand = keys.has('KeyS') || touchKeys.has('brake');
      J.v = Math.max(0, J.v + (9.81 * Math.sin(a) - JMU * 9.81 * Math.cos(a) - JKIN * (stand ? 2.6 : 1) * J.v * J.v) * dt);
      J.s += J.v * dt;
    }
    const pt = inrunAt(Gm, Math.min(J.s, Gm.inLen));
    p.set(o.x + o.dx * pt.u, o.Ht + pt.y + 0.05, o.z + o.dz * pt.u);
    v.set(o.dx * J.v * Math.cos(pt.a), -J.v * Math.sin(pt.a), o.dz * J.v * Math.cos(pt.a));
    sk.psi = Math.atan2(o.dx, o.dz); sk.ground = true; sk.air = 0; J.ang = pt.a;
    if (J.s >= Gm.inLen) takeoffJump();
    return;
  }
  if (J.phase !== 'flight') return;
  J.flightT += dt; sk.air = J.flightT;
  // Balansen: vindkast dytter markøren, A og D flytter den tilbake
  const Wt = G.today ? G.today.weather : { wind: 3, windDir: 0 }, gust = (Wt.wind || 3) / 10;
  const left = keys.has('KeyA') || keys.has('ArrowLeft') || touchKeys.has('left'), right = keys.has('KeyD') || keys.has('ArrowRight') || touchKeys.has('right');
  J.balV += ((Math.random() - 0.5) * (9 + gust * 8) - J.balV * 0.6) * dt;
  J.bal += (J.balV * 1.4 + ((left ? -1 : 0) + (right ? 1 : 0)) * 1.6) * dt;
  J.balSum += Math.abs(J.bal) * dt; J.balN += dt;
  if (Math.abs(J.bal) > 1) { jumpFall('Lost your balance in the air!', profAt(Gm, J.uu).d); return; }
  const head = (Wt.wind || 0) * Math.cos((Wt.windDir || 0) - Math.atan2(-o.dx, -o.dz)) * 0.35;
  const kl = JKL * (1 - 0.3 * Math.abs(J.bal)) * (1 + head * 0.012), sp = Math.hypot(J.vu, J.vy);
  J.vu += (-JKD * sp * J.vu - kl * sp * J.vy) * dt; J.vy += (-9.81 - JKD * sp * J.vy + kl * sp * J.vu) * dt;
  J.uu += J.vu * dt; J.yy += J.vy * dt; J.w = clamp(J.w + J.bal * 1.2 * dt, -T.w / 2 + 1, T.w / 2 - 1);
  p.set(o.x + o.dx * J.uu + o.px * J.w, o.Ht + J.yy, o.z + o.dz * J.uu + o.pz * J.w);
  v.set(o.dx * J.vu + o.px * J.bal * 1.2, J.vy, o.dz * J.vu + o.pz * J.bal * 1.2);
  const pr = profAt(Gm, J.uu), gy = J.uu < Gm.xO ? o.Ht + pr.y : hS(p.x, p.z);
  if (J.uu > 0.5 && p.y <= gy) landJump(pr, gy);
}
function takeoffJump() {
  const J = sk.jump, T = J.o.T, e = J.press;
  let q;
  if (e == null) { q = 0.12; J.lateOK = true; }
  else if (e < 0) q = 0.5;
  else if (e <= 1.2) q = 1 - Math.max(0, e - 0.4) * 0.15;
  else q = Math.max(0.25, 0.88 - (e - 1.2) * 0.1);
  const ta = T.tab * DEG, jv = 3.2 * q;
  J.q = q; J.phase = 'flight'; J.flightT = 0; J.takeoffV = J.v;
  J.vu = J.v * Math.cos(ta) + jv * Math.sin(ta); J.vy = -J.v * Math.sin(ta) + jv * Math.cos(ta); J.uu = 0; J.yy = 0; J.w = 0;
  sk.ground = false; sfx('jump');
  flash(q > 0.9 ? 'Perfect takeoff!' : q > 0.75 ? 'Good takeoff' : e == null ? 'Forgot to jump!' : q < 0.5 ? 'Altfor tidlig' : 'A bit early', '', 0.9);
}
function landJump(pr, gy) {
  const J = sk.jump, o = J.o, T = o.T, p = sk.pos;
  const n = { u: pr.sl, y: 1 }, nl = Math.hypot(n.u, n.y), vn = (J.vu * n.u + J.vy * n.y) / nl;
  const dist = Math.round(pr.d * 2) / 2;
  p.y = gy;
  J.landBal = J.bal; J.vn = vn;
  const teleGood = J.tele >= 0 && J.flightT - J.tele <= 1.0;
  J.teleGood = teleGood;
  if (Math.abs(J.bal) > 0.8) { jumpFall('Landed crooked and fell!', dist); return; }
  if (vn < -9.5 || dist > T.HS * 1.07) { jumpFall('Too hard a landing!', dist); return; }
  J.phase = 'out'; J.dist = dist; J.landT = 0;
  sk.ground = true; sk.air = 0;
  sfx('land', -vn); sprayBurst(40, 2.2);
  flash(`${NF1.format(dist)} m`, teleGood ? 'Telemark!' : 'No telemark', 2.4);
  if (dist >= T.K && !G.flags.kpoint) { G.flags.kpoint = true; checkGoals(); }
}
function jumpFall(msg, d) {
  const J = sk.jump; J.phase = 'out'; J.fell = true; J.dist = Math.round((d || 0) * 2) / 2; J.landT = 0;
  crash(msg, 'Keep your balance and land in telemark'); sk.crash = 2.2;
}
// Etter landing: kjør ut i sletta, så kommer resultatet
function jumpAfter(dt) {
  const J = sk.jump; if (!J || J.phase !== 'out' || J.shown) return;
  J.landT += dt;
  if (J.landT > 2.8) { J.shown = true; jumpResult(); }
}
function jumpStyle(J, seed) {
  const r = mulberry32(seed), flightDed = 0.6 + clamp(J.balSum / Math.max(0.5, J.balN) * 4.5, 0, 4) + (J.q != null && J.q < 0.7 ? 0.5 : 0);
  let land = J.fell ? 7 : J.teleGood ? 0 : J.teleLate ? 1 : 2;
  if (!J.fell) land += clamp(Math.abs(J.landBal || 0) * 2.5, 0, 2);
  return [0, 1, 2, 3, 4].map(() => clamp(Math.round((20 - flightDed - land + (r() - 0.5) * 1.2) * 2) / 2, 0, 20));
}
const midThree = s => s.slice().sort((a, b) => a - b).slice(1, 4).reduce((a, b) => a + b, 0);
function jumpPoints(T, dist, style) { return Math.max(0, Math.round((60 + (dist - T.K) * T.mv + midThree(style)) * 10) / 10); }
function makeJumpField(E, o) {
  const T = o.T, r = mulberry32(G.seed + absDay(G.today ? G.today.day : 0) * 17 + o.id), out = [], lvl = E.id === 'jumpwc' || E.vm ? 1.03 : 1;
  for (let i = 0; i < E.field; i++) {
    let name, team;
    if (E.id === 'jumpwc' || E.vm) { const nn = WC_NAMES.length, w = WC_NAMES[(i * 5 + 3 + Math.floor(i / nn) * 3) % nn]; name = WC_NAMES[i % nn][0] + ' ' + w[1]; team = w[2]; }
    else { name = FIRST[Math.floor(r() * FIRST.length)] + ' ' + LAST[Math.floor(r() * LAST.length)]; team = CLUBS[Math.floor(r() * CLUBS.length)]; }
    const skill = 1 - i / E.field * 0.55 + r() * 0.08, rounds = [];
    for (let k = 0; k < 2; k++) {
      const dist = Math.round(T.K * (0.86 + 0.17 * skill + (r() - 0.5) * 0.07) * lvl * 2) / 2, avg = 16.3 + 2.6 * skill + (r() - 0.5) * 0.8;
      const style = [0, 1, 2, 3, 4].map(() => clamp(Math.round((avg + (r() - 0.5) * 0.8) * 2) / 2, 0, 20));
      rounds.push({ dist, pts: jumpPoints(T, dist, style) });
    }
    out.push({ name, team, rounds, total: Math.round((rounds[0].pts + rounds[1].pts) * 10) / 10 });
  }
  return out;
}
function jumpResult() {
  const J = sk.jump, o = J.o, T = o.T;
  const style = jumpStyle(J, (Date.now() & 0xffff) + o.id), pts = jumpPoints(T, J.dist, style);
  const res = { dist: J.dist, style, pts, fell: !!J.fell };
  // Ferdig løype (Ski Jump Arena): poengene går til resultatet og topplisten
  if (sk.comp && sk.comp.kind === 'skijump' && sk.comp.E.preset) { sk.comp.tricks = J.fell ? 0 : pts; sk.comp.jumpRes = res; finishPreset(); return; }
  const newRec = !J.fell && J.dist > (o.record || 0);
  if (newRec) o.record = J.dist;
  saveLocal();
  const lo = style.indexOf(Math.min(...style)), hi = style.indexOf(Math.max(...style));
  const judges = style.map((s, i) => `<span class="judge${i === lo || i === hi ? ' out' : ''}">${NF1.format(s)}</span>`).join('');
  const C = sk.comp && sk.comp.kind === 'jump' ? sk.comp : null;
  const detail = `<p class="lede">${J.fell ? 'Fall' : J.teleGood ? 'Telemark' : J.teleLate ? 'Late telemark' : 'Landed without telemark'} · takeoff ${Math.round((J.q || 0) * 100)} % · ${NF1.format(J.takeoffV * 3.6)} km/h at the takeoff${newRec ? ' · New hill record!' : ''}</p>`;
  const sum = `<div class="jumpsum"><div><b>${NF1.format(J.dist)} m</b><span>distance</span></div><div><b>${NF1.format(pts)}</b><span>points</span></div></div>
    <p>Distance points ${NF1.format(Math.max(0, 60 + (J.dist - T.K) * T.mv))} + style points ${NF1.format(midThree(style))}</p><div class="judges">${judges}</div>
    <p class="muted">The judges deduct for imbalance in the air and for landing without telemark. The highest and lowest scores are dropped.</p>`;
  if (!C) {
    showModal(`<div class="card" role="dialog" aria-modal="true" aria-label="Jump result"><div class="hero"><div class="eyebrow">${esc(T.name)} K${T.K} · HS${T.HS}</div><h1>${J.fell ? 'Fall' : NF1.format(J.dist) + ' meters'}</h1>${detail}</div>
      <div class="body">${sum}<p class="muted">Hill record: ${o.record ? NF1.format(o.record) + ' m' : 'none yet'}.</p><div class="btnrow"><button class="btn pri" data-m="again" data-primary>Jump again</button><button class="btn" data-m="back">Back to the resort</button></div></div></div>`,
      m => { if (m === 'again') startJumpRun(o); else exitSki(); });
    return;
  }
  C.results.push(res);
  if (!C.field) C.field = makeJumpField(C.E, o);
  const k = C.results.length;
  const mine = { name: avatarName(), team: C.E.vm ? 'NOR' : REGION.name, rounds: C.results, total: Math.round(C.results.reduce((s, x) => s + x.pts, 0) * 10) / 10, me: true };
  const score = x => k === 1 ? x.rounds[0].pts : x.total;
  const all = [...C.field, mine].sort((a, b) => score(b) - score(a)), rank = all.indexOf(mine) + 1;
  const rows = all.slice(0, 8); if (rank > 8) rows.push(mine);
  const table = `<table class="days results"><thead><tr><th>#</th><th>Name</th><th>${C.E.id === 'jumpwc' || C.E.vm ? 'Nation' : 'Club'}</th><th>1st rd.</th>${k === 2 ? '<th>2nd rd.</th>' : ''}<th>Points</th></tr></thead><tbody>
    ${rows.map(x => `<tr class="${x.me ? 'me' : ''}"><td>${all.indexOf(x) + 1}</td><td>${esc(x.name)}</td><td>${esc(x.team)}</td><td>${NF1.format(x.rounds[0].dist)} m</td>${k === 2 ? `<td>${NF1.format(x.rounds[1].dist)} m</td>` : ''}<td>${NF1.format(score(x))}</td></tr>`).join('')}</tbody></table>`;
  if (k === 1) {
    showModal(`<div class="card" role="dialog" aria-modal="true" aria-label="After the first round"><div class="hero"><div class="eyebrow">${esc(C.E.name)} · 1st round</div><h1>${ordinal(rank)} place</h1>${detail}</div>
      <div class="body">${sum}${table}<div class="btnrow"><button class="btn pri" data-m="next" data-primary>Jump the 2nd round</button><button class="btn" data-m="back">Abandon the competition</button></div></div></div>`,
      m => { if (m === 'next') startJumpRun(o); else exitSki(); });
    return;
  }
  let prize = 0;
  const ev = evState(), prev = ev.best[C.E.id];
  if (prev == null || mine.total > prev) ev.best[C.E.id] = mine.total;
  if (C.E.vm && rank <= 3) { const md = ev.medals || (ev.medals = {}); md[C.E.id] = Math.min(md[C.E.id] || 9, rank); }
  if (C.official) { markRun(C.E); prize = C.E.prize[rank - 1] || 0; if (prize) earn(prize, 'events'); if (rank === 1) G.rep = clamp(G.rep + 0.01, 0, 1); }
  saveLocal(); sfx('finish');
  showModal(`<div class="card" role="dialog" aria-modal="true" aria-label="Result"><div class="hero" style="background:radial-gradient(110% 90% at 50% -20%,rgba(240,185,76,.38),transparent 60%),var(--night)">
    <div class="eyebrow">${C.official ? 'Official result' : 'Training competition'} · ${esc(C.E.name)}</div><h1>${C.E.vm && rank <= 3 ? `World Championship ${MEDAL[rank]}!` : rank === 1 ? 'You won!' : ordinal(rank) + ' place'}</h1>
    <p class="lede">${NF1.format(mine.total)} points after two rounds.${prize ? ` The ${kr(prize)} prize goes into the till.` : ''}</p></div>
    <div class="body">${table}<div class="btnrow"><button class="btn pri" data-m="again" data-primary>New competition</button><button class="btn" data-m="back">Back to the resort</button></div></div></div>`,
    m => { if (m === 'again') { C.results = []; C.field = null; C.official = officialFor(C.E); startJumpRun(o); } else exitSki(); });
}
function startJumpComp(E) {
  const o = JUMPS().filter(x => x.type === E.hill).sort((a, b) => b.id - a.id)[0]; if (!o) return;
  const C = { E, kind: 'jump', official: officialFor(E), results: [], field: null, o, count: 0, t: 0, tricks: 0, kinds: new Set(), done: false };
  newCompGroup();
  sk.comp = C;
  // Tilskuerne står langs sletta i unnarennet og bak målområdet
  const Gm = jumpGeom(o.type), hw = o.T.w / 2, W = (u, v) => ({ x: o.x + o.dx * u + o.px * v, z: o.z + o.dz * u + o.pz * v }), spots = [];
  for (let u = Gm.xU; u <= Gm.xO + 4; u += 2.4) for (const s of [-1, 1]) for (let row = 0; row < 5; row++) { const p = W(u, s * (hw + 3 + row * 1.3)), c = W(u, 0); spots.push({ x: p.x, z: p.z, fx: c.x, fz: c.z }); }
  for (let row = 0; row < 4; row++) for (let v = -hw; v <= hw; v += 1.4) { const p = W(Gm.xO + 16 + row * 1.3, v), c = W(Gm.xE, 0); spots.push({ x: p.x, z: p.z, fx: c.x, fz: c.z }); }
  buildSpectators(compGroup, spots, spectCount(E, C.official));
  C.jc = makeCrowd(1, ['torso', 'bib', 'head', 'hat', 'upper', 'fore', 'thigh', 'shin', 'boot', 'ski'], compGroup);
  crowdColors(C.jc, 0, { jacket: '#F2F4F6', pants: '#D12A2F', hat: '#F0B94C', ski: '#13212B', bib: '#F0B94C' }); crowdFlush(C.jc, true);
  startJumpRun(o);
}

/* ---------- Hopperen før deg ---------- */
// Mens du sitter på bommen, hopper den før deg. Du får grønt lys når hen har landet.
function jumpTrajectory(o, target) {
  const T = o.T, Gm = jumpGeom(o.type), ta = T.tab * DEG, dt = 1 / 60;
  const sim = f => {
    let vu = T.v0 * Math.cos(ta) + 3 * Math.sin(ta), vy = -T.v0 * Math.sin(ta) + 3 * Math.cos(ta), uu = 0, yy = 0, t = 0; const pts = [];
    while (t < 12) {
      const sp = Math.hypot(vu, vy), kl = JKL * f;
      vu += (-JKD * sp * vu - kl * sp * vy) * dt; vy += (-9.81 - JKD * sp * vy + kl * sp * vu) * dt;
      uu += vu * dt; yy += vy * dt; t += dt; pts.push(uu, yy);
      const pr = profAt(Gm, uu); if (uu > 0.5 && yy <= pr.y) return { pts, d: pr.d, u: uu, v: Math.hypot(vu, vy) };
    }
    return { pts, d: profAt(Gm, uu).d, u: uu, v: 20 };
  };
  let lo = 0.4, hi = 1.8, best = null;
  for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; best = sim(m); if (best.d < target) lo = m; else hi = m; }
  return best;
}
function startPrevJumper(C, o) {
  if (!C.field) C.field = makeJumpField(C.E, o);
  const k = C.results.length, j = C.field[(k ? 4 : 9) % C.field.length], dist = j.rounds[k].dist;
  C.prev = { name: j.name, team: j.team, dist, pts: j.rounds[k].pts, phase: 'gate', wait: 1.6, s: 0, v: 0, t: 0, traj: jumpTrajectory(o, dist), u: 0, landT: 0, clear: false };
}
function stepPrevJumper(C, dt) {
  const P = C.prev, o = C.o; if (!P || !C.jc) return;
  const Gm = jumpGeom(o.type), R = C.jc.rig;
  if (P.phase === 'gate') { P.wait -= dt; if (P.wait <= 0) P.phase = 'inrun'; }
  else if (P.phase === 'inrun') {
    const a = inrunAt(Gm, P.s).a;
    P.v = Math.max(0, P.v + (9.81 * Math.sin(a) - JMU * 9.81 * Math.cos(a) - JKIN * P.v * P.v) * dt); P.s += P.v * dt;
    if (P.s >= Gm.inLen) { P.phase = 'flight'; P.t = 0; sfx('jump'); }
  } else if (P.phase === 'flight') {
    P.t += dt;
    if (P.t * 60 >= P.traj.pts.length / 2 - 1) { P.phase = 'out'; P.u = P.traj.u; P.v = P.traj.v * 0.9; P.landT = 0; crowdBoost = 1.6; sfx('land', 6); flash(`${P.name}: ${NF1.format(P.dist)} m`, `${NF1.format(P.pts)} points`, 2.2); }
  } else if (P.phase === 'out') {
    P.landT += dt; P.v = Math.max(P.u > Gm.xE ? 0 : 6, P.v - dt * (P.u > Gm.xE ? 7 : 1.5)); P.u = Math.min(P.u + P.v * dt, Gm.xO + 2);
    if (P.landT > 2.2 && !P.clear) { P.clear = true; sfx('beep'); }
    // Etter at hen har stoppet, går hen ut til siden og forsvinner, så sletta er fri
    if (P.v < 0.5) P.side = Math.min(o.T.w / 2 + 6, (P.side || 0) + dt * 2.2);
  }
  // Plassering og stilling
  let x, y, z, pitch = 0, mode = 'jinrun', lean = 1;
  if (P.phase === 'gate' || P.phase === 'inrun') { const pt = inrunAt(Gm, Math.min(P.s, Gm.inLen)); x = o.x + o.dx * pt.u; z = o.z + o.dz * pt.u; y = o.Ht + pt.y + 0.05; pitch = pt.a; }
  else if (P.phase === 'flight') {
    const i = Math.min(Math.floor(P.t * 60), P.traj.pts.length / 2 - 1), uu = P.traj.pts[i * 2], yy = P.traj.pts[i * 2 + 1];
    x = o.x + o.dx * uu; z = o.z + o.dz * uu; y = o.Ht + yy; lean = clamp(0.75 + P.t * 0.4, 0.75, 1.15); pitch = lean; mode = 'jflight';
  } else {
    const pr = profAt(Gm, P.u), sd = P.side || 0; x = o.x + o.dx * P.u + o.px * sd; z = o.z + o.dz * P.u + o.pz * sd; y = P.u < Gm.xO && !sd ? o.Ht + pr.y + 0.05 : hAt(x, z); pitch = sd ? 0 : Math.atan(pr.sl); mode = P.landT < 0.9 ? 'jtele' : sd ? 'stand' : 'jout';
  }
  P.x = x; P.y = y; P.z = z;
  R.root.position.set(x, y, z); R.root.rotation.set(pitch, Math.atan2(o.dx, o.dz), 0);
  figPose(R, mode, U.uTime.value, { len: 2.5, lean });
  const gone = P.landT > 9;
  crowdWrite(C.jc, 0, gone ? { torso: 1, bib: 1, head: 1, hat: 1, upper: 1, fore: 1, thigh: 1, shin: 1, boot: 1, ski: 1 } : null); crowdFlush(C.jc);
}
// Kameraet følger hopperen før deg fra siden mens hen svever og lander
function prevJumperCam() {
  const C = sk.comp, P = C && C.kind === 'jump' && C.prev;
  if (!P || P.x == null || !(P.phase === 'flight' || (P.phase === 'out' && P.landT < 2.2) || (P.phase === 'inrun' && P.s > jumpGeom(C.o.type).inLen - 25))) return null;
  return P;
}
// Kroppen i hoppstil: dyp hukk i tilløpet, V-stil i lufta og telemark i landingen
function poseJumper(m) {
  const J = sk.jump; if (!J) return;
  if (J.phase === 'gate') { m.rotation.x = 0; return; }
  if (J.phase === 'inrun') { m.rotation.x = J.ang || 0; return; }
  if (J.phase === 'flight') {
    const lean = clamp(0.75 + J.flightT * 0.4, 0.75, 1.15);
    m.rotation.x = lean; m.rotation.z = -J.bal * 0.45;
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; SKP.ski[i].rotation.set(-lean + 0.15, s * 0.42, 0); SKP.boot[i].rotation.set(-lean + 0.15, s * 0.42, 0); }
    const V = SKP.v;
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1;
      V.S.set(s * 0.21, V.C.y - 0.05, V.C.z); V.W.set(s * 0.28, V.P.y + 0.02, V.P.z - 0.3);
      ik(V.S, V.W, 0.3, 0.3, V.tmp.set(s, 0, 1), V.E); aim(SKP.upper[i], V.S, V.E); aim(SKP.fore[i], V.E, V.W); SKP.elbowJ[i].position.copy(V.E); SKP.hand[i].position.copy(V.W);
    }
  }
}
function jumpHUD() {
  const J = sk.jump, o = J.o, T = o.T, C = sk.comp && sk.comp.kind === 'jump' ? sk.comp : null;
  const head = `<b>${esc(C ? C.E.name + ' · round ' + (C.results.length + 1) : T.name + ' K' + T.K)}</b>`;
  if (J.phase === 'gate') {
    const P = C && C.prev;
    if (P && !P.clear) return head + `<small><b class="neg">Red light</b> · ${esc(P.name)} ${P.phase === 'out' ? `landed at ${NF1.format(P.dist)} m` : 'is jumping now'}</small>`;
    return head + `<small>${P ? `<b class="pos">Green light!</b> ${esc(P.name)}: ${NF1.format(P.dist)} m · ` : ''}Space releases the start bar</small>`;
  }
  if (J.phase === 'inrun') return head + `<span class="num">${Math.round(J.v * 3.6)} km/h</span><small>Space at the takeoff · S stands you up</small>`;
  if (J.phase === 'flight') return head + `<div class="balbar" aria-label="Balance"><i style="left:${50 + clamp(J.bal, -1, 1) * 48}%"></i></div><small>A/D keeps your balance · space for telemark before landing</small>`;
  return head + `<span class="num">${J.fell ? 'Fall' : NF1.format(J.dist || 0) + ' m'}</span>`;
}
