/* ================= Skicross ================= */
// Banen følger en løype i slake S-svinger, med ruller, hopp og doserte svinger. Fire løpere starter samtidig.
let XB = null;
const XB_W = 9, XB_EDGE = 3;
// Starten flyttes nedover til både sporene og kameraet bak dem er fri for bygninger (ofte heisstasjonen)
function xbClear(P, s) {
  const f = { x: 0, y: 0, z: 0 };
  for (const [ds, lat] of [[0, -6], [0, 0], [0, 6], [-9, 0], [-9, -4], [-9, 4]]) { slopePoint(P, s + ds, lat, f); if ([0, 1.5, 3, 5].some(d => bldgAt(f.x, f.z, d))) return false; }
  return true;
}
function xbBuild(P) {
  let s0 = 15; while (s0 < 90 && !xbClear(P, s0)) s0 += 5;
  const s1 = P.len2 - 25, A = clamp(P.width / 2 - XB_W / 2 - 2, 0, 11), pts = [];
  for (let s = s0; s <= s1; s += 2) { const lat = A * Math.sin((s - s0) / 70 * Math.PI), f = slopePoint(P, s, lat, { x: 0, y: 0, z: 0 }); pts.push({ x: f.x, z: f.z, lat, sgn: -Math.sign(Math.sin((s - s0) / 70 * Math.PI)) }); }
  let d = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    pts[i].tx = (b.x - a.x) / l; pts[i].tz = (b.z - a.z) / l;
    if (i) d += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); pts[i].d = d;
  }
  const L = d, kick = [0.24, 0.5, 0.78].map(f => f * L), rollers = [[0.08, 0.17], [0.36, 0.44], [0.6, 0.7]].map(([a, b]) => [a * L, a * L + Math.floor((b - a) * L / 8) * 8]);
  // Doserte svinger der S-svingen er krappest
  const banks = [];
  for (let i = 1; i < pts.length - 1; i++) if (Math.abs(pts[i].lat) > A * 0.9 && A > 3 && (!banks.length || pts[i].d - banks[banks.length - 1].d > 40)) banks.push({ d: pts[i].d, sgn: Math.sign(pts[i].lat) });
  XB = { P, pts, L, kick, rollers, banks, last: 0 };
  return XB;
}
// Høyden banen legger til over terrenget, i banens egne koordinater: d langs banen, v på tvers
function xbLocalH(d, v) {
  const B = XB, av = Math.abs(v); if (av > XB_W / 2 + XB_EDGE || d < 0 || d > B.L) return 0;
  let h = 0;
  for (const [a, b] of B.rollers) if (d > a && d < b) h += 0.85 * Math.sin(Math.PI * (d - a) / 8) ** 2;
  // Hoppet: opp til kanten, så en landing ned igjen, så du ruller ned hvis du kommer for sakte
  for (const k of B.kick) { const u = d - k; if (u >= 0 && u <= 8) h += 1.7 * Math.pow(u / 8, 1.6); else if (u > 8 && u < 20) h += 1.7 * (1 - smooth(8, 20, u)); }
  // Doseringen: yttersida av svingen løftes, så du kan presse gjennom svingen
  for (const bk of B.banks) { const e = Math.abs(d - bk.d); if (e < 22) { const side = -v * bk.sgn; if (side > 0) h += Math.tan(22 * DEG) * side * smooth(22, 8, e); } }
  return h * smooth(XB_W / 2 + XB_EDGE, XB_W / 2, av);
}
// Fra verdenskoordinater: nærmeste punkt på banen, så høyden der
function xbProj(x, z) {
  const B = XB, P = B.pts, key = sk.pid === 1 ? 'last2' : 'last', last = B[key] || 0;
  let best = -1, bd = 1e9;
  const lo = Math.max(0, last - 10), hi = Math.min(P.length - 1, last + 10);
  for (let i = lo; i <= hi; i++) { const e = (x - P[i].x) ** 2 + (z - P[i].z) ** 2; if (e < bd) { bd = e; best = i; } }
  if (bd > 400) for (let i = 0; i < P.length; i++) { const e = (x - P[i].x) ** 2 + (z - P[i].z) ** 2; if (e < bd) { bd = e; best = i; } }
  if (bd > 400) return null;
  B[key] = best;
  const p = P[best], u = (x - p.x) * p.tx + (z - p.z) * p.tz, v = -(x - p.x) * p.tz + (z - p.z) * p.tx;
  return { i: best, d: p.d + u, v };
}
function xbH(x, z) { if (!XB) return 0; const q = xbProj(x, z); return q ? xbLocalH(q.d, q.v) : 0; }
function xbPos(d, v, out) {
  const P = XB.pts, i = clamp(Math.floor(d / 2), 0, P.length - 2);
  let k = i; while (k < P.length - 2 && P[k + 1].d < d) k++; while (k > 0 && P[k].d > d) k--;
  const a = P[k], b = P[k + 1], f = clamp((d - a.d) / ((b.d - a.d) || 1), 0, 1), tx = lerp(a.tx, b.tx, f), tz = lerp(a.tz, b.tz, f);
  out.x = lerp(a.x, b.x, f) - tz * v; out.z = lerp(a.z, b.z, f) + tx * v; out.tx = tx; out.tz = tz;
  return out;
}

/* ---------- Banen i 3D ---------- */
function xbMesh(parent) {
  const B = XB, NV = 13, pos = [], col = [], idx = [], half = XB_W / 2 + XB_EDGE;
  const rows = B.pts.length;
  for (const p of B.pts) for (let a = 0; a < NV; a++) {
    const v = (a / (NV - 1) - 0.5) * 2 * half, x = p.x - p.tz * v, z = p.z + p.tx * v, h = xbLocalH(p.d, v);
    pos.push(x, hAt(x, z) + 0.4 + h, z);
    const edge = Math.abs(Math.abs(v) - XB_W / 2) < 0.6, sh = 0.93 + h * 0.02;
    col.push(...(edge ? [0.12, 0.35, 0.85] : [sh * 0.94, sh * 0.97, sh]));
  }
  for (let r = 0; r < rows - 1; r++) for (let a = 0; a < NV - 1; a++) { const i0 = r * NV + a, i1 = i0 + 1, i2 = i0 + NV, i3 = i2 + 1; idx.push(i0, i2, i1, i1, i2, i3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }));
  m.renderOrder = 2; parent.add(m);
  // Oransje nett langs kantene og startportene
  const parts = [], orange = [0.94, 0.48, 0.16], dark = [0.16, 0.18, 0.2];
  for (let i = 0; i < rows; i += 2) {
    const p = B.pts[i];
    for (const s of [-1, 1]) {
      const v = s * (XB_W / 2 + 0.9), x = p.x - p.tz * v, z = p.z + p.tx * v, y = hAt(x, z) + 0.4 + xbLocalH(p.d, v);
      parts.push([new THREE.BoxGeometry(0.06, 1.2, 0.06), mtx(x, y + 0.6, z), dark]);
      parts.push([new THREE.BoxGeometry(0.03, 0.8, 4.1), mtx(x, y + 0.6, z, 0, Math.atan2(p.tx, p.tz), 0), orange]);
    }
  }
  const p0 = B.pts[0];
  for (let k = 0; k < 5; k++) { const v = (k - 2) * 2.2, x = p0.x - p0.tz * v, z = p0.z + p0.tx * v; parts.push([new THREE.BoxGeometry(0.15, 1.6, 0.15), mtx(x, hAt(x, z) + 1.2, z), dark]); }
  { const x = p0.x, z = p0.z; parts.push([new THREE.BoxGeometry(9.4, 0.25, 0.3), mtx(x, hAt(x, z) + 2.0, z, 0, Math.atan2(p0.tx, p0.tz) + Math.PI / 2, 0), orange]); }
  parent.add(new THREE.Mesh(mergeParts(parts), new THREE.MeshLambertMaterial({ vertexColors: true })));
  const pe = B.pts[B.pts.length - 1];
  parent.add(arch(pe.x, pe.z, -pe.tz, pe.tx, XB_W + 3, 'FINISH', '#D12A2F'));
}

/* ---------- Løpet ---------- */
const XB_LANES = [-3.3, -1.1, 1.1, 3.3];
function xbStart(C) {
  const r = mulberry32(G.seed + absDay(G.today ? G.today.day : 0) * 41 + C.P.id);
  C.xr = [];
  // To spillere: spiller 2 tar det ene sporet, og det blir to motstandere
  const two = twoP && !!sk2, lanes = two ? [0, 3] : [0, 2, 3];
  C.p2 = two ? { d: 0, v: XB_LANES[2], done: false, t: 0 } : null; C.meT = null;
  for (let i = 0; i < lanes.length; i++) {
    const ab = clamp(1 - (i + 1) / 4 + (r() - 0.5) * 0.3, 0, 1);
    C.xr.push({ i, name: FIRST[Math.floor(r() * FIRST.length)] + ' ' + LAST[Math.floor(r() * LAST.length)], team: CLUBS[Math.floor(r() * CLUBS.length)], k: 0.0083 + (1 - ab) * 0.0025,
      d: 0, v: XB_LANES[lanes[i]], vT: XB_LANES[lanes[i]], sp: 0, y: 0, vy: 0, air: false, done: false, t: 0, react: 0.1 + r() * 0.3, col: ['#D12A2F', '#1E5BD0', '#F0B94C'][i] });
  }
  if (!C.xc2) C.xc2 = makeCrowd(3, ['torso', 'bib', 'head', 'hat', 'upper', 'fore', 'thigh', 'shin', 'boot', 'ski', 'pole'], compGroup);
  C.xr.forEach(R => crowdColors(C.xc2, R.i, { jacket: R.col, bib: '#F4F6F7', hat: R.col, ski: '#13212B' }));
  crowdFlush(C.xc2, true);
  if (two) {
    p2Init(); p2Colors();
    const a = xbPos(0, XB_LANES[2], { x: 0, z: 0 }); C.start2 = { x: a.x, z: a.z, psi: Math.atan2(a.tx, a.tz) };
    p2Place(a.x, a.z, C.start2.psi); sk2.model.visible = true;
  }
}
const XB_HIDE = { torso: 1, bib: 1, head: 1, hat: 1, upper: 1, fore: 1, thigh: 1, shin: 1, boot: 1, ski: 1, pole: 1 };
const _xp = { x: 0, z: 0, tx: 0, tz: 0 };
// Motstanderne: tyngdekraft og luftmotstand langs banen, svev over hoppene, og forbikjøring på siden
function xbStep(C, dt) {
  const B = XB, me = xbProj(sk.pos.x, sk.pos.z), meD = me ? me.d : -1, meV = me ? me.v : 99;
  for (const R of C.xr) {
    if (R.done) { R.sp = Math.max(0, R.sp - dt * 4); R.d += R.sp * dt; continue; }
    if (C.t < R.react) continue;
    const e = 2, h0 = hAt(xbPos(R.d, R.v, _xp).x, _xp.z) + xbLocalH(R.d, R.v), h1 = hAt(xbPos(R.d + e, R.v, _xp).x, _xp.z) + xbLocalH(R.d + e, R.v);
    const g = (h0 - h1) / e;
    if (!R.air) {
      const a = 9.81 * g / Math.hypot(1, g) - 0.045 * 9.81 - R.k * R.sp * R.sp - (Math.abs(R.v - R.vT) > 0.3 ? 0.8 : 0);
      R.sp = Math.max(R.d < 20 ? 4 : 2, R.sp + a * dt);
      // Fra hoppkanten: ut i lufta med fart oppover
      for (const k of B.kick) if (R.d < k + 8 && R.d + R.sp * dt >= k + 8 && R.sp > 7) { R.air = true; R.y = h0; R.vy = R.sp * 0.32; }
    } else {
      R.vy -= 9.81 * dt; R.y += R.vy * dt;
      if (R.y <= h0) { R.air = false; R.sp *= 0.94; }
    }
    // Forbikjøring: ligger noen rett foran i samme spor og går saktere, legg deg på siden
    const Qs = [...C.xr.filter(o => o !== R && !o.done).map(o => ({ d: o.d, v: o.v, sp: o.sp })), { d: meD, v: meV, sp: sk.vel.length() }];
    if (C.p2 && sk2) Qs.push({ d: C.p2.d, v: C.p2.v, sp: sk2.vel.length() });
    for (const Q of Qs) {
      if (Q.d - R.d > 0 && Q.d - R.d < 4 && Math.abs(Q.v - R.v) < 1.2) { if (R.sp > Q.sp) R.vT = clamp(Q.v + (Q.v > 0 ? -2.4 : 2.4), -XB_W / 2 + 1, XB_W / 2 - 1); else R.sp = Math.min(R.sp, Q.sp + 0.2); }
    }
    R.v = lerp(R.v, R.vT, 1 - Math.exp(-dt * 1.5));
    R.d += R.sp * dt;
    if (R.d >= B.L) { R.done = true; R.t = C.t - (R.d - B.L) / Math.max(R.sp, 1); }
  }
  xbNet(C, me);
  // I mål. Med to spillere venter resultatlista på spiller 2, men ikke i det uendelige.
  if (me && C.meT == null) { C.myD = me.d; if (me.d >= B.L && !C.done) { C.meT = C.t; C.myD = B.L; if (C.p2 && !C.p2.done) flash('Finished!', `${ordinal(xbPlace(C))} place · waiting for player 2`, 2.5); } }
  if (C.meT != null && !C.done && (!C.p2 || C.p2.done || C.t - C.meT > 20)) finishComp();
}
// Nettet: kjører du ut på siden, bremses du og dyttes tilbake
function xbNet(C, me) {
  if (!(me && Math.abs(me.v) > XB_W / 2 + 0.4 && !C.done && sk.ground)) return;
  const p = XB.pts[me.i], s = Math.sign(me.v), nx = -p.tz * s, nz = p.tx * s;
  sk.pos.x -= nx * (Math.abs(me.v) - XB_W / 2 - 0.4); sk.pos.z -= nz * (Math.abs(me.v) - XB_W / 2 - 0.4);
  const vn = sk.vel.x * nx + sk.vel.z * nz; if (vn > 0) { sk.vel.x -= nx * vn * 1.4; sk.vel.z -= nz * vn * 1.4; }
  sk.vel.multiplyScalar(0.985);
  if (!(U.uTime.value < sk.netT)) { sk.netT = U.uTime.value + 1.5; flash('In the net!', 'Stay inside the blue lines', 0.9); sfx('crash'); }
}
// Spiller 2, kjørt mens feltene er byttet inn i sk
function xbP2(C, dt) {
  const q = xbProj(sk.pos.x, sk.pos.z), S = C.p2; if (!q) return;
  S.v = q.v; if (!S.done) S.d = q.d;
  xbNet(C, q);
  if (!S.done && q.d >= XB.L) { S.done = true; S.d = XB.L; S.t = C.t; sfx('finish'); flash('Finished!', `${ordinal(xbPlace(C, 2))} place · ${fmtRace(S.t)}`, 2.5); }
}
function xbDraw(C) {
  const RC = C.xc2, R3 = RC.rig, B = XB;
  for (const R of C.xr) {
    const p = xbPos(Math.min(R.d, B.L + 30), R.v, _xp), base = hAt(p.x, p.z) + xbLocalH(R.d, R.v);
    R3.root.position.set(p.x, (R.air ? R.y : base) + 0.38, p.z); R3.root.rotation.set(0, Math.atan2(p.tx, p.tz), (R.vT - R.v) * 0.15);
    figPose(R3, C.count > 0 || C.t < R.react ? 'stand' : R.air ? 'tuck' : R.sp > 6 ? 'tuck' : 'dpole', (U.uTime.value * 0.9) % 1, { len: 1.7, pole: 1.15 });
    crowdWrite(RC, R.i);
  }
  for (let i = C.xr.length; i < RC.n; i++) crowdWrite(RC, i, XB_HIDE);
  crowdFlush(RC);
}
// Plassen: de som er i mål først, så de som har kommet lengst. who 1 er deg, 2 er spiller 2.
function xbPlace(C, who = 1) {
  const all = C.xr.map(R => ({ d: R.d, t: R.done ? R.t : null }));
  all.push({ who: 1, d: C.myD || 0, t: C.meT }); if (C.p2) all.push({ who: 2, d: C.p2.d, t: C.p2.done ? C.p2.t : null });
  const X = all.find(o => o.who === who);
  return 1 + all.filter(Y => Y !== X && (Y.t != null ? X.t == null || Y.t < X.t : X.t == null && Y.d > X.d)).length;
}
function xbField(C) {
  let guard = 0;
  while (C.xr.some(R => !R.done) && guard++ < 4000) { C.t += 0.05; xbStepAI(C, 0.05); }
  return C.xr.map(R => ({ name: R.name, team: R.team, v: R.t }));
}
// Bare motstanderne, når du allerede er i mål
function xbStepAI(C, dt) { const sp = sk.pos.clone(); sk.pos.set(1e6, 0, 1e6); xbStep(C, dt); sk.pos.copy(sp); }
