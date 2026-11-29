/* ================= Filledukke når du faller ================= */
// Kroppen blir 15 punkter bundet sammen med stive ledd (posisjonsbasert dynamikk): bekken, bryst, hode, hofter, knær,
// føtter, skuldre, albuer og hender. Knærne bøyer bare framover og albuene bakover. Skiene og stavene løsner i fallet
// og sklir videre som egne stykker: skiene glir lett på langs og tungt på tvers.
const RAG_N = 15;
// 0 bekken, 1 bryst, 2 hode, 3/4 hofte, 5/6 kne, 7/8 fot, 9/10 skulder, 11/12 albue, 13/14 hånd (første er venstre)
const RAG_R = [0.14, 0.15, 0.13, 0.11, 0.11, 0.09, 0.09, 0.08, 0.08, 0.1, 0.1, 0.07, 0.07, 0.06, 0.06];
const RAG_W = [0.55, 0.55, 1, 0.8, 0.8, 1, 1, 1.1, 1.1, 0.9, 0.9, 1.2, 1.2, 1.5, 1.5];
// [a, b, stivhet, min] — min betyr at leddet bare holdes fra hverandre (bøyegrense), ellers fast lengde
const RAG_C = [
  [0, 3, 1], [0, 4, 1], [3, 4, 1], [1, 9, 1], [1, 10, 1], [9, 10, 1], [0, 1, 1],
  [3, 9, 0.25], [4, 10, 0.25], [3, 10, 0.2], [4, 9, 0.2], [0, 9, 0.3], [0, 10, 0.3],
  [1, 2, 1], [2, 9, 0.8], [2, 10, 0.8], [0, 2, 0.15],
  [3, 5, 1], [5, 7, 1], [4, 6, 1], [6, 8, 1], [3, 7, 1, 0.42], [4, 8, 1, 0.42], [1, 5, 1, 0.36], [1, 6, 1, 0.36], [5, 6, 1, 0.12], [7, 8, 1, 0.14],
  [9, 11, 1], [11, 13, 1], [10, 12, 1], [12, 14, 1], [9, 13, 1, 0.22], [10, 14, 1, 0.22],
];
const _rv = new THREE.Vector3(), _rw = new THREE.Vector3(), _rm4 = new THREE.Matrix4(), _rX = new THREE.Vector3(), _rY = new THREE.Vector3(), _rZ = new THREE.Vector3(), _rF = { x: 0, y: 0, z: 0 };
// Kalles fra crash(): husker farten før den nulles. Selve kroppen bygges fra modellen neste gang den tegnes.
function ragStart(msg) {
  if (!(sk.gear === 'ski' || sk.gear === 'xc') || sk.wing || sk.ride || sk.akja || !sk.model) { sk.rag = null; return null; }
  const v = sk.vel;
  sk.rag = { v0: { x: v.x, y: v.y, z: v.z }, hit: /Straight into|Hit a rock|wall/i.test(msg || ''), edge: /edge/i.test(msg || ''), P: null, t: 0, rest: 0 };
  return sk.rag;
}
// Punktene hentes fra der kroppsdelene faktisk står, så fallet starter i stillingen du hadde
function ragInit(R) {
  const m = sk.model; m.updateMatrixWorld(true);
  const inner = SKP.inner, pts = [];
  const put = v => { _rw.copy(v); inner.localToWorld(_rw); pts.push(_rw.x, _rw.y, _rw.z); };
  const end = me => _rv.set(0, me.scale.y, 0).applyQuaternion(me.quaternion).add(me.position);
  put(SKP.torso.position); put(end(SKP.torso)); put(SKP.head.position);
  for (const i of [0, 1]) put(SKP.thigh[i].position);
  for (const i of [0, 1]) put(SKP.kneeJ[i].position);
  for (const i of [0, 1]) put(end(SKP.shin[i]));
  for (const i of [0, 1]) put(SKP.upper[i].position);
  for (const i of [0, 1]) put(SKP.elbowJ[i].position);
  for (const i of [0, 1]) put(SKP.hand[i].position);
  const P = R.P = new Float32Array(pts), V = R.V = new Float32Array(RAG_N * 3);
  R.lift = clamp(sk.yOff || 0, 0, 0.4);
  R.X = new Float32Array(RAG_N * 3); R.hit2 = new Uint8Array(RAG_N); R.cd = new Float32Array(RAG_N); R.vin = new Float32Array(RAG_N); R.sacc = 0; R.sndT = 0; R.slide = 0;
  R.L = RAG_C.map(c => c[3] != null ? c[3] : Math.hypot(P[c[1] * 3] - P[c[0] * 3], P[c[1] * 3 + 1] - P[c[0] * 3 + 1], P[c[1] * 3 + 2] - P[c[0] * 3 + 2]));
  // Startfarten: samme fart som du hadde, men treffer du noe, kastes du bakover. Kroppen tipper rundt i fallretningen.
  let vx = R.v0.x, vy = R.v0.y, vz = R.v0.z;
  const sp = Math.hypot(vx, vy, vz), hs = Math.hypot(vx, vz);
  const dx = hs > 0.5 ? vx / hs : Math.sin(sk.psi), dz = hs > 0.5 ? vz / hs : Math.cos(sk.psi);
  R.dx = dx; R.dz = dz; R.sp0 = sp;
  if (R.hit) { vx *= -0.22; vz *= -0.22; vy = Math.max(vy * 0.2, 0) + 1.4; } else { vx *= 0.92; vy *= 0.92; vz *= 0.92; }
  const pitch = clamp(0.8 + sp * 0.22, 1.2, 6.5) * (R.hit ? -0.7 : 1) * (0.8 + Math.random() * 0.4);
  const roll = (Math.random() - 0.5) * 2 * (R.edge ? 4.5 : 1.8) + (R.edge ? Math.sign(Math.random() - 0.5) * 2 : 0);
  // Vinkelfart: tipping rundt aksen på tvers av farten (opp × fartsretning) og rulling rundt fartsretningen
  const wx = dz * pitch + dx * roll, wy = (Math.random() - 0.5) * 1.5, wz = -dx * pitch + dz * roll;
  for (let k = 0; k < RAG_N; k++) {
    const rx = P[k * 3] - P[0], ry = P[k * 3 + 1] - P[1], rz = P[k * 3 + 2] - P[2];
    V[k * 3] = vx + wy * rz - wz * ry + (Math.random() - 0.5) * 0.3;
    V[k * 3 + 1] = vy + wz * rx - wx * rz + (Math.random() - 0.5) * 0.3;
    V[k * 3 + 2] = vz + wx * ry - wy * rx + (Math.random() - 0.5) * 0.3;
  }
  // Ski og staver: to punkter hver. De løsner med farten til foten eller hånden og et tilfeldig spinn.
  R.S = [];
  for (let i = 0; i < 2; i++) {
    const ski = SKP.ski[i]; _rX.copy(ski.position); inner.localToWorld(_rX);
    _rZ.set(0, 0, 1).applyQuaternion(ski.quaternion).transformDirection(inner.matrixWorld);
    const f = 7 + i;
    const S = ragStick(_rX, _rZ, SKI_L / 2, V[f * 3], V[f * 3 + 1], V[f * 3 + 2], 0.02, 0.22, 0.6, 'ski');
    // Bindingen: skia sitter på til foten slår hardt i snøen eller bindingen løser ut (etter en liten stund), men ikke
    // når du kjører rett inn i noe: da løsner de med en gang
    if (!R.hit) { S.att = f; S.kn = 5 + i; S.relT = 0.2 + Math.random() * 0.7; }
    R.S.push(S);
  }
  for (let i = 0; i < 2; i++) {
    const po = SKP.pole[i]; _rX.copy(po.position); inner.localToWorld(_rX);
    const L = po.scale.y; _rZ.set(0, 1, 0).applyQuaternion(po.quaternion).transformDirection(inner.matrixWorld);
    _rX.addScaledVector(_rZ, L / 2);
    const hd = 13 + i;
    const S = ragStick(_rX, _rZ, L / 2, V[hd * 3], V[hd * 3 + 1], V[hd * 3 + 2], 0.015, 0.35, 0.45, 'pole');
    // Stavene henger i håndleddsstroppen et øyeblikk før de slipper
    S.att = hd; S.relT = 0.15 + Math.random() * 0.4; R.S.push(S);
  }
}
function ragStick(c, ax, half, vx, vy, vz, r, muA, muT, kind) {
  const sp = (Math.random() - 0.5) * 9, up = 1 + Math.random() * 2.5, px = -ax.z, pz = ax.x, pl = Math.hypot(px, pz) || 1;
  const s = { kind, r, muA, muT, len: half * 2, roll: Math.random() < 0.5 ? 0 : 0.4, rollV: (Math.random() - 0.5) * 14,
    p: new Float32Array([c.x - ax.x * half, c.y - ax.y * half, c.z - ax.z * half, c.x + ax.x * half, c.y + ax.y * half, c.z + ax.z * half]), x: new Float32Array(6), v: new Float32Array(6), on: [0, 0] };
  // Spinn rundt loddlinjen: halen og tuppen får motsatt sidefart
  for (let e = 0; e < 2; e++) { const sg = e ? 1 : -1; s.v[e * 3] = vx + sg * px / pl * sp * half; s.v[e * 3 + 1] = vy + up + sg * (Math.random() - 0.5) * 3; s.v[e * 3 + 2] = vz + sg * pz / pl * sp * half; }
  return s;
}
// Kroppens framside: venstre × opp
function ragFront(P) {
  let lx = P[9] - P[12] + P[27] - P[30], ly = P[10] - P[13] + P[28] - P[31], lz = P[11] - P[14] + P[29] - P[32];
  const yx = P[3] - P[0], yy = P[4] - P[1], yz = P[5] - P[2];
  let fx = ly * yz - lz * yy, fy = lz * yx - lx * yz, fz = lx * yy - ly * yx; const fl = Math.hypot(fx, fy, fz) || 1;
  _rF.x = fx / fl; _rF.y = fy / fl; _rF.z = fz / fl; return _rF;
}
// Bøyer et ledd tilbake hvis det knekker feil vei (sign 1: kne framover, -1: albue bakover). Leddet og endene flyttes
// motsatt vei, så kroppen ikke får fart av det.
function ragBend(P, j, a, b, F, sign) {
  const mx = (P[a * 3] + P[b * 3]) / 2, my = (P[a * 3 + 1] + P[b * 3 + 1]) / 2, mz = (P[a * 3 + 2] + P[b * 3 + 2]) / 2;
  const d = ((P[j * 3] - mx) * F.x + (P[j * 3 + 1] - my) * F.y + (P[j * 3 + 2] - mz) * F.z) * sign;
  if (d >= 0) return;
  const c = -d * 0.35 * sign, c1 = c * 2 / 3, c2 = c / 3;
  P[j * 3] += F.x * c1; P[j * 3 + 1] += F.y * c1; P[j * 3 + 2] += F.z * c1;
  for (const e of [a, b]) { P[e * 3] -= F.x * c2; P[e * 3 + 1] -= F.y * c2; P[e * 3 + 2] -= F.z * c2; }
}
// I løypene ligger den synlige snøen litt over fysikkflaten, så kroppen legges oppå den
let ragLift = 0;
function ragGround(p, k, r, flags) {
  const x = p[k], z = p[k + 2];
  if (!inMap(x, z, 30)) { p[k] = clamp(x, -HALF + 31, HALF - 31); p[k + 2] = clamp(z, -HALF + 31, HALF - 31); }
  const g = hS(p[k], p[k + 2]) + r + ragLift;
  if (p[k + 1] < g) { p[k + 1] = g; if (flags) flags[k / 3] = 1; return true; }
  return false;
}
// Friksjon mot snøen for et punkt som ligger an: fart på tvers av bakken dempes, langs bakken bremses den (Coulomb)
function ragFriction(v, k, x, z, mu, ax) {
  const n = nS(x, z);
  let vn = v[k] * n.x + v[k + 1] * n.y + v[k + 2] * n.z;
  if (vn < 0) { v[k] -= vn * n.x * 1.12; v[k + 1] -= vn * n.y * 1.12; v[k + 2] -= vn * n.z * 1.12; vn = 0; }
  const tx = v[k] - vn * n.x, ty = v[k + 1] - vn * n.y, tz = v[k + 2] - vn * n.z;
  const dec = 9.81 * Math.max(0.3, n.y) * 1.5 * (1 / 120);
  if (ax) {
    // Ski: glir på langs, bremses på tvers
    const al = tx * ax.x + ty * ax.y + tz * ax.z, cx = tx - al * ax.x, cy = ty - al * ax.y, cz = tz - al * ax.z, cl = Math.hypot(cx, cy, cz);
    const al2 = Math.sign(al) * Math.max(0, Math.abs(al) - dec * mu[0]), cf = cl > 1e-6 ? Math.max(0, cl - dec * mu[1]) / cl : 0;
    v[k] = vn * n.x + al2 * ax.x + cx * cf; v[k + 1] = vn * n.y + al2 * ax.y + cy * cf; v[k + 2] = vn * n.z + al2 * ax.z + cz * cf;
  } else {
    const tl = Math.hypot(tx, ty, tz), f = tl > 1e-6 ? Math.max(0, tl - dec * mu) / tl : 0;
    v[k] = vn * n.x + tx * f; v[k + 1] = vn * n.y + ty * f; v[k + 2] = vn * n.z + tz * f;
  }
}
function ragStep(dt) {
  const R = sk.rag; if (!R || !R.P) return;
  R.t += dt; ragLift = R.lift;
  const P = R.P, V = R.V, X = R.X, H = R.hit2, sc = dt * 120;
  // Refleksen: de første tidelene strekker hendene seg fram mot snøen for å ta imot fallet, og hodet trekkes inn.
  // Så går kroppen slapp.
  if (R.t < 0.75 && !R.hit) {
    const fade = 1 - R.t / 0.75, k = 1 - Math.exp(-7 * fade * dt), gx = P[0] + R.dx * 0.6, gz = P[2] + R.dz * 0.6, gy = hS(gx, gz) + 0.12 + ragLift;
    for (const h of [13, 14]) {
      const o = h * 3, sd = h === 13 ? 1 : -1, tx = gx + R.dz * sd * 0.3, tz = gz - R.dx * sd * 0.3;
      V[o] = lerp(V[o], V[0] + (tx - P[o]) * 3, k); V[o + 1] = lerp(V[o + 1], V[1] + (gy - P[o + 1]) * 3, k); V[o + 2] = lerp(V[o + 2], V[2] + (tz - P[o + 2]) * 3, k);
    }
    const F = ragFront(P), hx = P[3] + F.x * 0.1, hy = P[4] + 0.2, hz = P[5] + F.z * 0.1, kh = k * 0.4;
    V[6] = lerp(V[6], V[3] + (hx - P[6]) * 3, kh); V[7] = lerp(V[7], V[4] + (hy - P[7]) * 3, kh); V[8] = lerp(V[8], V[5] + (hz - P[8]) * 3, kh);
  }
  for (let k = 0; k < RAG_N * 3; k += 3) {
    X[k] = P[k]; X[k + 1] = P[k + 1]; X[k + 2] = P[k + 2];
    V[k + 1] -= 9.81 * dt; const dr = 1 - 0.01 * dt; V[k] *= dr; V[k + 1] *= dr; V[k + 2] *= dr;
    P[k] += V[k] * dt; P[k + 1] += V[k + 1] * dt; P[k + 2] += V[k + 2] * dt; H[k / 3] = 0;
  }
  for (let it = 0; it < 8; it++) {
    for (let c = 0; c < RAG_C.length; c++) {
      const C = RAG_C[c], a = C[0] * 3, b = C[1] * 3;
      const dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], d = Math.hypot(dx, dy, dz);
      if (d < 1e-6 || (C[3] != null && d >= R.L[c])) continue;
      const wa = RAG_W[C[0]], wb = RAG_W[C[1]], s = (d - R.L[c]) / d * C[2] / (wa + wb);
      P[a] += dx * s * wa; P[a + 1] += dy * s * wa; P[a + 2] += dz * s * wa;
      P[b] -= dx * s * wb; P[b + 1] -= dy * s * wb; P[b + 2] -= dz * s * wb;
    }
    if (it === 0) { const F = ragFront(P); ragBend(P, 5, 3, 7, F, 1); ragBend(P, 6, 4, 8, F, 1); ragBend(P, 11, 9, 13, F, -1); ragBend(P, 12, 10, 14, F, -1); }
    for (let k = 0; k < RAG_N; k++) ragGround(P, k * 3, RAG_R[k], H);
  }
  // Nedslag i snøen: snøsprut etter hvor hardt det treffer, en sky når det smeller, og et dunk
  R.sndT -= dt; let slide = 0;
  for (let j = 0; j < RAG_N; j++) {
    R.cd[j] -= dt; R.vin[j] = 0; if (!H[j]) continue;
    const k = j * 3, vin = -V[k + 1]; R.vin[j] = vin;
    if (vin > 2.2 && R.cd[j] <= 0) {
      R.cd[j] = 0.3;
      const n = Math.min(16, Math.round(vin * 2));
      for (let q = 0; q < n; q++) { const a = Math.random() * TAU, r = 0.6 + Math.random(); emitSpray(P[k], P[k + 1] - RAG_R[j] * 0.5, P[k + 2], Math.cos(a) * vin * 0.25 * r + V[k] * 0.3, vin * 0.32 * r, Math.sin(a) * vin * 0.25 * r + V[k + 2] * 0.3, 0.8, 0.8, 0.06); }
      if (vin > 4.5) for (let q = 0; q < 2; q++) emitSpray(P[k], P[k + 1], P[k + 2], V[k] * 0.2, 0.4, V[k + 2] * 0.2, 0.5, 1.6, 0.6 + vin * 0.04, 1);
      if (R.sndT <= 0 && (j <= 2 || vin > 4)) { R.sndT = 0.12; sfx('thud', vin); }
    }
    if (j <= 1) slide = Math.max(slide, Math.hypot(V[k], V[k + 2]));
  }
  // Kroppen som sklir: pløyer snø og lager et bredt spor
  R.slide = slide;
  if (slide > 2.5) {
    R.sacc += dt * slide * 5;
    while (R.sacc >= 1) { R.sacc--; const a = Math.random() * TAU; emitSpray(P[0] + Math.cos(a) * 0.2, P[1] - 0.08, P[2] + Math.sin(a) * 0.2, V[0] * 0.5 + Math.cos(a) * 0.8, 0.9 + Math.random() * 0.8, V[2] * 0.5 + Math.sin(a) * 0.8, 0.6, 0.7, 0.06); }
  }
  if ((H[0] || H[1]) && typeof trkAdd === 'function' && TRK.live) trkAdd(2, P[0], trkY(P[0], P[2], !!sk.piste), P[2], 0.42, 0.85);
  else if (typeof TRK !== 'undefined') TRK.last[2] = null;
  let vmax = 0;
  for (let k = 0; k < RAG_N * 3; k += 3) {
    V[k] = (P[k] - X[k]) / dt; V[k + 1] = (P[k + 1] - X[k + 1]) / dt; V[k + 2] = (P[k + 2] - X[k + 2]) / dt;
    if (H[k / 3]) ragFriction(V, k, P[k], P[k + 2], 0.5 * sc, null);
    vmax = Math.max(vmax, Math.hypot(V[k], V[k + 1], V[k + 2]));
  }
  for (const s of R.S) {
    const p = s.p, v = s.v, x = s.x;
    if (s.att != null) {
      // Fortsatt festet: følger foten (skia under støvelen, langs fotens framside) eller hånda (staven ned og bak)
      const f = s.att * 3;
      if (s.kind === 'ski') {
        const kk = s.kn * 3; let ux = P[kk] - P[f], uy = P[kk + 1] - P[f + 1], uz = P[kk + 2] - P[f + 2]; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
        const F = ragFront(P), fd = F.x * ux + F.y * uy + F.z * uz; let ax = F.x - fd * ux, ay = F.y - fd * uy, az = F.z - fd * uz; const al = Math.hypot(ax, ay, az) || 1; ax /= al; ay /= al; az /= al;
        const cx = P[f] - ux * 0.11, cy = P[f + 1] - uy * 0.11, cz = P[f + 2] - uz * 0.11, h = s.len / 2;
        for (let k = 0; k < 6; k++) x[k] = p[k];
        p[0] = cx - ax * h; p[1] = cy - ay * h; p[2] = cz - az * h; p[3] = cx + ax * h; p[4] = cy + ay * h; p[5] = cz + az * h;
      } else {
        const F = ragFront(P); let ax = -F.x * 0.5, ay = -0.85, az = -F.z * 0.5; const al = Math.hypot(ax, ay, az); ax /= al; ay /= al; az /= al;
        for (let k = 0; k < 6; k++) x[k] = p[k];
        p[0] = P[f]; p[1] = P[f + 1]; p[2] = P[f + 2]; p[3] = P[f] + ax * s.len; p[4] = P[f + 1] + ay * s.len; p[5] = P[f + 2] + az * s.len;
      }
      for (let e = 0; e < 2; e++) ragGround(p, e * 3, s.r);
      for (let k = 0; k < 6; k++) v[k] = (p[k] - x[k]) / dt;
      // Løser ut: når foten slår hardt i snøen, eller når tida er ute
      const hard = s.kind === 'ski' && R.vin[s.att] > 2.5;
      if (hard || R.t > s.relT) {
        s.att = null;
        if (s.kind === 'ski') {
          for (let e = 0; e < 2; e++) { v[e * 3] += (Math.random() - 0.5) * 2.2; v[e * 3 + 1] += 1.2 + Math.random() * 1.6; v[e * 3 + 2] += (Math.random() - 0.5) * 2.2; }
          s.rollV = (Math.random() - 0.5) * 16; sfx('clack');
          for (let q = 0; q < 10; q++) emitSpray(P[f], P[f + 1], P[f + 2], v[0] * 0.4 + (Math.random() - 0.5) * 2, 1 + Math.random() * 1.5, v[2] * 0.4 + (Math.random() - 0.5) * 2, 0.7, 0.7, 0.06);
          emitSpray(P[f], P[f + 1], P[f + 2], v[0] * 0.2, 0.4, v[2] * 0.2, 0.4, 1.3, 0.45, 1);
        }
      }
      continue;
    }
    for (let k = 0; k < 6; k += 3) { x[k] = p[k]; x[k + 1] = p[k + 1]; x[k + 2] = p[k + 2]; v[k + 1] -= 9.81 * dt; p[k] += v[k] * dt; p[k + 1] += v[k + 1] * dt; p[k + 2] += v[k + 2] * dt; }
    s.on[0] = s.on[1] = 0;
    for (let it = 0; it < 3; it++) {
      const dx = p[3] - p[0], dy = p[4] - p[1], dz = p[5] - p[2], d = Math.hypot(dx, dy, dz) || 1e-6, k = (d - s.len) / d * 0.5;
      p[0] += dx * k; p[1] += dy * k; p[2] += dz * k; p[3] -= dx * k; p[4] -= dy * k; p[5] -= dz * k;
      for (let e = 0; e < 2; e++) if (ragGround(p, e * 3, s.r)) s.on[e] = 1;
    }
    const al = Math.hypot(p[3] - p[0], p[4] - p[1], p[5] - p[2]) || 1, ax = { x: (p[3] - p[0]) / al, y: (p[4] - p[1]) / al, z: (p[5] - p[2]) / al };
    for (let k = 0; k < 6; k += 3) {
      v[k] = (p[k] - x[k]) / dt; v[k + 1] = (p[k + 1] - x[k + 1]) / dt; v[k + 2] = (p[k + 2] - x[k + 2]) / dt;
      if (s.on[k / 3]) ragFriction(v, k, p[k], p[k + 2], s.kind === 'ski' ? [s.muA * sc, s.muT * sc] : s.muT * sc, s.kind === 'ski' ? ax : null);
    }
    // Skiene snurrer rundt seg selv i lufta og legger seg flatt (eller på ryggen) når de ligger i snøen
    if (s.on[0] || s.on[1]) { const tgt = Math.round(s.roll / Math.PI) * Math.PI; s.rollV = lerp(s.rollV, 0, 1 - Math.exp(-8 * dt)); s.roll = lerp(s.roll, tgt, 1 - Math.exp(-10 * dt)); }
    s.roll += s.rollV * dt;
  }
  // Kameraet og kartet følger bekkenet. Ligger kroppen i ro en stund, er fallet over.
  sk.pos.set(P[0], P[1], P[2]);
  R.rest = vmax < 0.6 && R.t > 1.1 ? R.rest + dt : 0;
  if (R.rest > 0.5 && sk.crash > 0.4) sk.crash = 0.4;
}
// Tegner kroppen etter punktene. Modellen står uten rotasjon i bekkenet, så alt regnes i dens eget rom.
function ragPose(dt) {
  const R = sk.rag;
  if (!R.P) { if (SKP.mode !== 'ski' && SKP.mode !== 'xc') { sk.rag = null; return false; } ragInit(R); }
  const m = sk.model, P = R.P, o = { x: P[0], y: P[1], z: P[2] };
  m.position.set(o.x, o.y, o.z); m.rotation.set(0, 0, 0); SKP.flipG.rotation.set(0, 0, 0); SKP.inner.rotation.set(0, 0, 0);
  const L = k => _rv.set(P[k * 3] - o.x, P[k * 3 + 1] - o.y, P[k * 3 + 2] - o.z), L2 = k => _rw.set(P[k * 3] - o.x, P[k * 3 + 1] - o.y, P[k * 3 + 2] - o.z);
  const F = ragFront(P), Fv = _rZ.set(F.x, F.y, F.z);
  // Overkroppen: ryggen fra bekken til bryst, framsiden fra skuldre og hofter
  const basis = (mesh, a, b, sx) => {
    L(a); L2(b); _rY.subVectors(_rw, _rv); const len = _rY.length() || 1e-3; _rY.multiplyScalar(1 / len);
    _rX.crossVectors(_rY, Fv); if (_rX.lengthSq() < 1e-6) _rX.set(1, 0, 0); _rX.normalize();
    const fz = _rv.clone().crossVectors(_rX, _rY);
    _rm4.makeBasis(_rX, _rY, fz); mesh.quaternion.setFromRotationMatrix(_rm4); mesh.position.copy(_rv); mesh.scale.set(sx, len, 1);
    return len;
  };
  basis(SKP.torso, 0, 1, 1.2);
  // Ryggen rett: øvre del fra midten til brystet
  L(0); L2(1); SKP.stripe.position.copy(_rv).lerp(_rw, 0.5); SKP.stripe.quaternion.copy(SKP.torso.quaternion); SKP.stripe.scale.set(1.2, _rv.distanceTo(_rw) * 0.5, 1);
  // Hodet sitter på halsen og ser samme vei som brystet
  basis(SKP.head, 1, 2, 1); SKP.head.scale.set(1, 1, 1); L(2); SKP.head.position.copy(_rv);
  for (let i = 0; i < 2; i++) {
    const h = 3 + i, kn = 5 + i, ft = 7 + i, sh = 9 + i, el = 11 + i, hd = 13 + i;
    aim(SKP.thigh[i], L(h).clone(), L2(kn)); aim(SKP.shin[i], L(kn).clone(), L2(ft)); SKP.kneeJ[i].position.copy(L(kn));
    aim(SKP.upper[i], L(sh).clone(), L2(el)); aim(SKP.fore[i], L(el).clone(), L2(hd)); SKP.elbowJ[i].position.copy(L(el)); SKP.hand[i].position.copy(L(hd));
    // Støvelen: opp langs leggen, tåa framover
    L(kn); L2(ft); _rY.subVectors(_rv, _rw).normalize(); const fw = Fv.clone().addScaledVector(_rY, -Fv.dot(_rY));
    if (fw.lengthSq() < 1e-6) fw.set(0, 0, 1); fw.normalize(); _rX.crossVectors(_rY, fw).normalize();
    _rm4.makeBasis(_rX, _rY, fw); SKP.boot[i].quaternion.setFromRotationMatrix(_rm4); SKP.boot[i].position.copy(_rw).addScaledVector(_rY, -0.07).addScaledVector(fw, 0.01);
  }
  // Løse ski og staver
  for (let i = 0; i < 4; i++) {
    const s = R.S[i], p = s.p;
    _rv.set(p[0] - o.x, p[1] - o.y, p[2] - o.z); _rw.set(p[3] - o.x, p[4] - o.y, p[5] - o.z);
    if (s.kind === 'ski') {
      const ski = SKP.ski[i];
      _rZ.subVectors(_rw, _rv).normalize();
      const n = nS((p[0] + p[3]) / 2, (p[2] + p[5]) / 2);
      _rY.set(n.x, n.y, n.z); _rY.addScaledVector(_rZ, -_rZ.dot(_rY)); if (_rY.lengthSq() < 1e-6) _rY.set(0, 1, 0); _rY.normalize().applyAxisAngle(_rZ, s.roll);
      _rX.crossVectors(_rY, _rZ).normalize();
      _rm4.makeBasis(_rX, _rY, _rZ); ski.quaternion.setFromRotationMatrix(_rm4);
      ski.position.copy(_rv).add(_rw).multiplyScalar(0.5).addScaledVector(_rY, -s.r);
      bendSki(ski, 0.002);
    } else {
      const j = i - 2; aim(SKP.pole[j], _rv.clone(), _rw);
      SKP.basket[j].position.copy(_rw).lerp(_rv, 0.07); SKP.basket[j].quaternion.copy(SKP.pole[j].quaternion);
      SKP.pole[j].visible = SKP.basket[j].visible = !SKP.noPoles;
    }
  }
  return true;
}
