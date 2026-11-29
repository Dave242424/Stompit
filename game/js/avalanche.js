/* ================= Snøskred ================= */
// AVAL per celle: 0 trygt, 1 utløpsområde, 2 løsneområde (åpne fjellsider på 31–51°)
let AVAL = null, AVZID = null, AVZ = [];
const AV_NAME = ['', 'Low', 'Moderate', 'Considerable', 'High', 'Very high'];
const AV_CSS = ['', '#4FA85A', '#E5CF2E', '#F08A24', '#D8262B', '#3A0E0E'];
const AV_RATE = [0, 0.03, 0.2, 0.8, 2.2, 5];         // naturlige skred per døgn på hele kartet
const AV_SKIER = [0, 0, 0.0008, 0.005, 0.02, 0.05];  // sjanse per halve sekund for å løse ut skred selv

function buildAvalanche() {
  AVAL = new Uint8Array(N * N); AVZID = new Int16Array(N * N).fill(-1); AVZ = [];
  const q = new Uint8Array(N * N), r = new Uint8Array(N * N);
  for (let i = 2; i < N - 2; i++) for (let j = 2; j < N - 2; j++) {
    const k = i * N + j;
    if (HM[k] < 120 || FOREST[k] > 90 || URBAN[k] > 50) continue;
    const gx = (HM[k + 1] - HM[k - 1]) / (2 * CELL), gz = (HM[k + N] - HM[k - N]) / (2 * CELL), s = Math.hypot(gx, gz);
    if (s > 0.6 && s < 1.25) q[k] = 1;
  }
  for (let i = 1; i < N - 1; i++) for (let j = 1; j < N - 1; j++) {
    const k = i * N + j; if (!q[k]) continue;
    let c = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) c += q[k + a * N + b];
    if (c >= 6) r[k] = 1;
  }
  // Sammenhengende flater, delt opp i løsneområder på inntil 12 × 12 celler (≈ 170 m)
  const comp = new Int32Array(N * N).fill(-1), stack = [], groups = new Map(), TL = 12;
  let nc = 0;
  for (let k0 = 0; k0 < N * N; k0++) {
    if (!r[k0] || comp[k0] >= 0) continue;
    stack.push(k0); comp[k0] = nc;
    while (stack.length) { const k = stack.pop(); for (const d of [1, -1, N, -N]) { const m = k + d; if (r[m] && comp[m] < 0) { comp[m] = nc; stack.push(m); } } }
    nc++;
  }
  for (let k = 0; k < N * N; k++) if (comp[k] >= 0) {
    const key = comp[k] * 10000 + Math.floor(k / N / TL) * 100 + Math.floor((k % N) / TL);
    let g = groups.get(key); if (!g) groups.set(key, g = []); g.push(k);
  }
  for (const cells of groups.values()) {
    if (cells.length < 10) continue;
    let sx = 0, sz = 0;
    for (const k of cells) { sx += k % N; sz += Math.floor(k / N); }
    const x = sx / cells.length * CELL - HALF, z = sz / cells.length * CELL - HALF;
    const w = clamp(Math.sqrt(cells.length) * CELL * 0.8, 30, 130), path = avalPath(x, z, w);
    if (path.length < 6) continue;
    const id = AVZ.length;
    AVZ.push({ id, x, z, n: cells.length, w, path, len: path[path.length - 1].s, infra: false });
    for (const k of cells) { AVAL[k] = 2; AVZID[k] = id; }
  }
  for (const Z of AVZ) for (let p = 0; p < Z.path.length; p += 2) {
    const P = Z.path[p], rr = P.w / 2, [ci, cj] = cellOf(P.x, P.z), n = Math.ceil(rr / CELL);
    for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) {
      if (i < 0 || j < 0 || i >= N || j >= N) continue;
      const k = i * N + j;
      if (!AVAL[k] && dist2d(j * CELL - HALF, i * CELL - HALF, P.x, P.z) <= rr) AVAL[k] = 1;
    }
  }
}
// Skredløpet: en snømasse som akselererer i bratt terreng og bremses av friksjon (μ ≈ 0,38) og luft
function avalPath(x, z, w) {
  const out = [{ x, z, s: 0, w, v: 0 }], ds = 6;
  let v2 = 0, dx = 0, dz = 0, s = 0;
  for (let it = 0; it < 600; it++) {
    const g = gradAt(x, z), sl = Math.hypot(g.gx, g.gz);
    if (sl > 1e-4) { const k = it === 0 ? 1 : 0.35; dx = lerp(dx, -g.gx / sl, k); dz = lerp(dz, -g.gz / sl, k); }
    const l = Math.hypot(dx, dz); if (l < 1e-6) break; dx /= l; dz /= l;
    const c = 1 / Math.sqrt(1 + sl * sl), sa = -(g.gx * dx + g.gz * dz) * c;
    v2 += 2 * 9.81 * (sa - 0.38 * c) * ds - 0.0025 * v2 * ds;
    if (v2 <= 0) break;
    x += dx * ds; z += dz * ds; s += ds;
    if (!inMap(x, z, 30) || hAt(x, z) < 1.5) break;
    w = Math.min(w * 1.004, 160);
    out.push({ x, z, s, w, v: Math.sqrt(v2) });
  }
  return out;
}
const avalAt = (x, z) => { if (!AVAL || !inMap(x, z)) return 0; const [i, j] = cellOf(x, z); return AVAL[i * N + j]; };
// Hvilke løyper og heiser ligger i skredterreng, og hvilke skredløp krysser dem?
function rebuildAvalInfra() {
  if (!AVAL) return;
  const INF = new Uint8Array(N * N);
  const mark = (x, z, r) => { const [ci, cj] = cellOf(x, z), n = Math.ceil(r / CELL); for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) if (i >= 0 && j >= 0 && i < N && j < N) INF[i * N + j] = 1; };
  for (const P of G.slopes) { P.avalTerrain = false; for (let k = 0; k < P.samples.length; k += 2) { const s = P.samples[k]; mark(s.x, s.z, P.width / 2); if (avalAt(s.x, s.z)) P.avalTerrain = true; } }
  for (const L of G.lifts) { L.avalTerrain = false; for (let t = 0; t <= 1; t += 10 / L.len2) { const x = L.a.x + L.dx * L.len2 * t, z = L.a.z + L.dz * L.len2 * t; mark(x, z, 6); if (avalAt(x, z)) L.avalTerrain = true; } }
  for (const Z of AVZ) { Z.infra = false; for (const p of Z.path) { const [i, j] = cellOf(p.x, p.z); if (INF[i * N + j]) { Z.infra = true; break; } } }
}
function avalHits(Z, from) {
  const hits = [];
  for (const P of G.slopes) {
    let best = null;
    for (let p = from; p < Z.path.length && !best; p++) { const q = Z.path[p]; for (let k = 0; k < P.samples.length; k += 2) { const s = P.samples[k]; if (dist2d(q.x, q.z, s.x, s.z) < q.w / 2 + P.width / 2) { best = { s: q.s, kind: 'slope', obj: P, x: s.x, z: s.z, w: q.w }; break; } } }
    if (best) hits.push(best);
  }
  for (const L of G.lifts) {
    for (let p = from; p < Z.path.length; p++) {
      const q = Z.path[p], t = clamp(((q.x - L.a.x) * L.dx + (q.z - L.a.z) * L.dz) / L.len2, 0, 1);
      if (dist2d(q.x, q.z, L.a.x + L.dx * L.len2 * t, L.a.z + L.dz * L.len2 * t) < q.w / 2) { hits.push({ s: q.s, kind: 'lift', obj: L, x: q.x, z: q.z, w: q.w }); break; }
    }
  }
  return hits.sort((a, b) => a.s - b.s);
}
function placeName(x, z) {
  let best = null;
  for (const pk of META.peaks || []) { const d = dist2d(x, z, pk.x, pk.z); if (d < 3000 && (!best || d < best.d)) best = { d, name: pk.name }; }
  return best ? best.name : META.name;
}

/* ---------- Faregrad ---------- */
function avalDay() {
  const T = G.today, w = T.weather.type, mo = new Date(T.date).getMonth();
  const A = G.aval || (G.aval = { load: 1.4 });
  if (!isFinite(A.load)) A.load = 1.4;
  if (A.days !== T.day) {
    // Nysnø og vind bygger flak, rolig og kaldt vær lar snødekket sette seg
    A.load += { snow: 0.9, storm: 1.6, wind: 0.35, rain: 0.4, cloudy: -0.15, fog: -0.1, cold: -0.2, clear: -0.45 }[w] || 0;
    if ((mo === 3 || mo === 4) && w === 'clear') A.load += 0.55;   // våt snø i vårsola
    A.load = clamp(A.load * 0.85, 0, 4.6);
  }
  A.days = T.day;
  T.aval = clamp(1 + Math.floor(A.load), 1, 5);
  clearAvalanches();
  rebuildAvalInfra();
  if (T.aval >= 4) toast(`The avalanche danger is ${T.aval}, ${AV_NAME[T.aval].toLowerCase()}. Stay away from steep, open slopes.`, 'bad');
}
function stepAvalanche(dtMin) {
  const T = G.today; if (!T || !T.aval || !AVZ.length || T.summer) return;
  if (Math.random() < AV_RATE[T.aval] * dtMin / 1440) naturalAvalanche();
}
function naturalAvalanche() {
  const T = G.today; let tot = 0;
  // Skipatruljen stenger og sikrer utsatte partier, så færre skred går over løypene
  const guard = 1 - Math.min(0.6, staff().patrol * 0.12);
  const w = AVZ.map(Z => { const v = Z.n * (Z.infra ? (T.blasted ? 0 : has('aval') ? 0.25 : 1) * guard : 1); tot += v; return v; });
  let r = Math.random() * tot;
  for (let i = 0; i < AVZ.length; i++) { r -= w[i]; if (r <= 0) { triggerAvalanche(AVZ[i]); return; } }
}
// Skredsprengning før åpning: løser ut skredene som truer løypene, kontrollert
function blastAvalanches() {
  const T = G.today; if (!T || T.blasted || !has('aval')) return;
  const cost = 150000; if (G.money < cost) { toast('You can’t afford avalanche blasting.', 'bad'); return; }
  spend(cost); T.blasted = true;
  const zs = AVZ.filter(Z => Z.infra);
  zs.slice(0, 8).forEach((Z, i) => setTimeout(() => triggerAvalanche(Z, { controlled: true }), i * 700));
  G.aval.load = Math.max(0, G.aval.load - 0.6);
  toast(zs.length ? `Avalanche control: ${zs.length} avalanche paths above the resort were released safely.` : 'Avalanche control: no avalanche paths threaten the resort.', 'good');
}

/* ---------- Skred i bevegelse ---------- */
const AVS = [];
const CLOUD_N = 1600, cld = { p: new Float32Array(CLOUD_N * 3), v: new Float32Array(CLOUD_N * 3), age: new Float32Array(CLOUD_N), life: new Float32Array(CLOUD_N), size: new Float32Array(CLOUD_N), next: 0 };
let cloudPts = null;
function initAvalFx() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(cld.p, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(CLOUD_N), 1).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(CLOUD_N), 1).setUsage(THREE.DynamicDrawUsage));
  cloudPts = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 600 }, uCol: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: `attribute float aA; attribute float aS; varying float vA; uniform float uScale;
      void main(){ vA=aA; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=min(aS*uScale/max(-mv.z,1.0),420.0); }`,
    fragmentShader: `varying float vA; uniform vec3 uCol; void main(){ vec2 c=gl_PointCoord-0.5; float r=length(c); if(r>0.5||vA<0.01) discard; gl_FragColor=vec4(uCol*(0.92+0.08*(1.0-r)),vA*(1.0-smoothstep(0.0,0.5,r))); }`,
    transparent: true, depthWrite: false,
  }));
  cloudPts.frustumCulled = false; cloudPts.renderOrder = 5; scene.add(cloudPts);
}
function emitCloud(x, y, z, vx, vy, vz, size, life) {
  const i = cld.next; cld.next = (cld.next + 1) % CLOUD_N;
  cld.p[i * 3] = x; cld.p[i * 3 + 1] = y; cld.p[i * 3 + 2] = z;
  cld.v[i * 3] = vx; cld.v[i * 3 + 1] = vy; cld.v[i * 3 + 2] = vz;
  cld.age[i] = 0; cld.life[i] = life * (0.7 + Math.random() * 0.6); cld.size[i] = size * (0.6 + Math.random() * 0.8);
}
function triggerAvalanche(Z, o = {}) {
  if (AVS.some(A => A.Z === Z && !A.done)) return null;
  const from = clamp(o.from || 0, 0, Z.path.length - 2);
  const A = { Z, i: from, s: Z.path[from].s, v: o.skier ? 7 : 3, done: false, skier: !!o.skier, controlled: !!o.controlled, hits: avalHits(Z, from), acc: 0, name: placeName(Z.x, Z.z), mesh: null };
  AVS.push(A);
  // Bruddkanten: snø som løsner langs hele flaten
  const p = Z.path[from], q = Z.path[Math.min(from + 2, Z.path.length - 1)], tx = q.x - p.x, tz = q.z - p.z, tl = Math.hypot(tx, tz) || 1;
  for (let k = 0; k < 70; k++) {
    const u = (Math.random() - 0.5) * p.w, x = p.x - tz / tl * u, z = p.z + tx / tl * u;
    emitCloud(x, hAt(x, z) + 1, z, tx / tl * 3, 1.5 + Math.random() * 2, tz / tl * 3, 7, 5);
  }
  sfx('avalanche');
  if (!o.skier && !o.controlled && !A.hits.length) toast(`An avalanche ran at ${A.name}.`);
  return A;
}
function applyHit(A, h) {
  const T = G.today; if (!T) return;
  const until = A.controlled ? G.t + 60 : Math.floor(G.t / 1440) * 1440 + 1440;
  if (h.kind === 'slope') {
    const P = h.obj; P.avalUntil = Math.max(P.avalUntil || 0, until);
    let caught = 0;
    if (!A.controlled) for (const a of agents) if (!a.dead && a.P === P && a.state === 'ski' && dist2d(a.x, a.z, h.x, h.z) < h.w / 2 + 30) { caught += a.gpa; leave(a, -0.5); }
    if (A.controlled) return;
    if (caught) { T.avalRescue = { A, caught, name: P.name }; G.rep = clamp(G.rep - Math.min(0.06, 0.01 + caught * 0.001) * patrolFactor(), 0, 1); toast(`Avalanche across ${P.name}! ${caught} guests were caught. ${staff().patrol ? 'The ski patrol dug everyone out alive' : 'Without a ski patrol the rescue took a long time, but everyone was found alive'}. The piste is closed for the rest of the day. You can go out yourself with the avalanche search from Operations.`, 'bad'); }
    else toast(`Avalanche across ${P.name}. The piste is closed for the rest of the day.`, 'bad');
  } else {
    const L = h.obj; L.avalUntil = Math.max(L.avalUntil || 0, until);
    if (!A.controlled) toast(`An avalanche hit ${L.name}. The lift is stopped for the rest of the day while the towers are checked.`, 'bad');
  }
  renderPanel();
}
function buildDebris(A) {
  const P = A.Z.path, end = Math.min(A.i, P.length - 1), start = Math.max(0, Math.floor(end - Math.max(6, end * 0.35)));
  if (end - start < 2) return;
  const NV = 9, pos = [], col = [], idx = [];
  for (let a = start; a <= end; a++) {
    const p = P[a], q = P[Math.min(a + 1, P.length - 1)], r = P[Math.max(a - 1, 0)], tx = q.x - r.x, tz = q.z - r.z, tl = Math.hypot(tx, tz) || 1;
    const f = (a - start) / (end - start), wd = p.w * (0.55 + 0.25 * Math.sin(f * Math.PI));
    for (let b = 0; b < NV; b++) {
      const u = (b / (NV - 1) - 0.5) * wd, x = p.x - tz / tl * u, z = p.z + tx / tl * u;
      const edge = 1 - Math.pow(Math.abs(b / (NV - 1) - 0.5) * 2, 2), bump = (hash2(x * 0.3, z * 0.3) - 0.3) * 2.2;
      pos.push(x, hAt(x, z) + Math.max(0.2, edge * (1.2 + bump) * Math.sin(Math.max(0.15, f) * Math.PI)), z);
      const sh = 0.78 + 0.16 * hash2(x * 0.7 + 3, z * 0.7);
      col.push(sh * 0.97, sh, sh * 1.04);
    }
  }
  const rows = end - start + 1;
  for (let a = 0; a < rows - 1; a++) for (let b = 0; b < NV - 1; b++) { const i0 = a * NV + b, i1 = i0 + 1, i2 = i0 + NV, i3 = i2 + 1; idx.push(i0, i1, i2, i1, i3, i2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  A.mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  scene.add(A.mesh);
}
function clearAvalanches() {
  for (const A of AVS) if (A.mesh) { scene.remove(A.mesh); A.mesh.geometry.dispose(); }
  AVS.length = 0;
}
function updateAvalanches(dt) {
  if (!cloudPts) initAvalFx();
  for (const A of AVS) {
    if (A.done) continue;
    const P = A.Z.path, f = P[A.i];
    A.v = Math.min(Math.max(f.v, 3), A.v + 9 * dt);
    A.s += A.v * dt;
    while (A.i < P.length - 1 && P[A.i + 1].s <= A.s) A.i++;
    const g = P[A.i], n = P[Math.min(A.i + 1, P.length - 1)], tx = n.x - g.x, tz = n.z - g.z, tl = Math.hypot(tx, tz) || 1;
    A.acc += dt * (25 + A.v * 3.5);
    while (A.acc >= 1) {
      A.acc--;
      const u = (Math.random() - 0.5) * g.w * 0.9, x = g.x - tz / tl * u, z = g.z + tx / tl * u;
      emitCloud(x, hAt(x, z) + 1 + Math.random() * 3, z, tx / tl * A.v * 0.55, 2 + Math.random() * 3 + A.v * 0.08, tz / tl * A.v * 0.55, 6 + A.v * 0.45, 4 + A.v * 0.12);
    }
    while (A.hits.length && A.hits[0].s <= A.s) applyHit(A, A.hits.shift());
    if (mode === 'ski' && !sk.ride && sk.crash <= 0 && !A.caught && dist2d(sk.pos.x, sk.pos.z, g.x, g.z) < g.w * 0.45 + 4) {
      A.caught = true; crash('Caught in an avalanche!', 'Ski out to the side when it releases'); sk.crash = 3;
    }
    if (A.i >= P.length - 1) {
      A.done = true; buildDebris(A);
      if (A.skier && !A.caught && mode === 'ski') { flash('You got away!', 'The avalanche stopped in the valley', 2.2); if (!G.flags.escaped) { G.flags.escaped = true; checkGoals(); } }
    }
  }
  // Skyen stiger, sprer seg og blir borte
  const pa = cloudPts.geometry.attributes.aA.array, ps = cloudPts.geometry.attributes.aS.array, drag = Math.exp(-0.7 * dt);
  let any = false;
  for (let i = 0; i < CLOUD_N; i++) {
    if (cld.age[i] >= cld.life[i]) { pa[i] = 0; continue; }
    any = true; cld.age[i] += dt;
    cld.v[i * 3 + 1] = cld.v[i * 3 + 1] * drag + 0.25 * dt;
    cld.v[i * 3] *= drag; cld.v[i * 3 + 2] *= drag;
    for (let k = 0; k < 3; k++) cld.p[i * 3 + k] += cld.v[i * 3 + k] * dt;
    const t = cld.age[i] / cld.life[i];
    pa[i] = Math.min(1, t * 6) * (1 - t) * 0.6; ps[i] = cld.size[i] * (1 + t * 2.5);
  }
  cloudPts.visible = any;
  if (any) {
    const ga = cloudPts.geometry.attributes; ga.position.needsUpdate = ga.aA.needsUpdate = ga.aS.needsUpdate = true;
    cloudPts.material.uniforms.uScale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * DEG / 2));
    const lc = cloudPts.material.uniforms.uCol.value;
    lc.copy(U.uSkyCol.value).multiplyScalar(0.8).add(_col.copy(U.uSunCol.value).multiplyScalar(0.5));
    lc.r = clamp(lc.r, 0.3, 1); lc.g = clamp(lc.g, 0.33, 1); lc.b = clamp(lc.b, 0.4, 1);
  }
  skierAvalCheck(dt);
}
// Skiløperen kan løse ut skred i bratte, åpne fjellsider
function skierAvalCheck(dt) {
  if (mode !== 'ski' || sk.ride || sk.crash > 0 || !sk.ground || !G.today || sk.comp && sk.comp.count > 0) return;
  const [i, j] = cellOf(sk.pos.x, sk.pos.z), k = i * N + j;
  if (AVAL[k] !== 2) return;
  sk.avT = (sk.avT || 0) + dt; if (sk.avT < 0.5) return; sk.avT = 0;
  if (Math.random() >= (AV_SKIER[G.today.aval] || 0) * (sk.vel.length() > 5 ? 1 : 0.3)) return;
  const Z = AVZ[AVZID[k]]; if (!Z) return;
  let best = 0, bd = 1e9;
  Z.path.forEach((p, n) => { const d = dist2d(p.x, p.z, sk.pos.x, sk.pos.z); if (d < bd) { bd = d; best = n; } });
  if (triggerAvalanche(Z, { skier: true, from: Math.max(0, best - 3) })) flash('Avalanche!', 'Ski out to the side, away from the slide', 2.6);
}
