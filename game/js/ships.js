/* ================= Hurtigruta og cruiseskip ================= */
// Skipene seiler inn fra kartkanten og legger til kai nær anlegget. Mens de ligger der, kommer turistene med buss.
const SHIP_NAMES = { coastal: ['MS Fjordglimt', 'MS Polarlyset', 'MS Kystdronninga', 'MS Nordvarden'], cruise: ['Arctic Pearl', 'Northern Majesty', 'Aurora Serenade', 'Fjord Explorer'] };
let shipRoute = null, shipMeshes = {};
// Sjøveien: bredde-først-søk gjennom dypt vann fra kaia til kartkanten, så glattet
function buildShipRoute() {
  shipRoute = null;
  // Hurtigruten og cruiseskipene kommer bare til Tromsø
  if (REGION.id !== 'tromsdalen') return;
  const L0 = G.lifts[0]; if (!L0) return;
  // Kartet har ingen havdybder: sjøen ligger rundt null. Skipene holder seg der det er sjø også rundt dem.
  const S = 4, M = Math.floor(N / S), wet = (i, j) => i >= 0 && j >= 0 && i < M && j < M && HM[(i * S) * N + j * S] < 0.3;
  const sea = (i, j) => wet(i, j) && wet(i - 1, j) && wet(i + 1, j) && wet(i, j - 1) && wet(i, j + 1);
  // Kaia: dypt vann nærmest bunnstasjonen
  let dock = null, dd = 1e18;
  for (let i = 1; i < M - 1; i++) for (let j = 1; j < M - 1; j++) {
    if (!sea(i, j)) continue;
    const x = j * S * CELL - HALF, z = i * S * CELL - HALF, d = (x - L0.a.x) ** 2 + (z - L0.a.z) ** 2;
    if (d < dd) { dd = d; dock = [i, j]; }
  }
  if (!dock || dd > 4000 ** 2) return;
  const prev = new Int32Array(M * M).fill(-1), q = [dock[0] * M + dock[1]]; prev[q[0]] = q[0];
  let end = -1;
  for (let h = 0; h < q.length && end < 0; h++) {
    const c = q[h], i = Math.floor(c / M), j = c % M;
    if (i <= 1 || j <= 1 || i >= M - 2 || j >= M - 2) { end = c; break; }
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const ni = i + di, nj = j + dj, n = ni * M + nj;
      if (ni < 0 || nj < 0 || ni >= M || nj >= M || prev[n] >= 0 || !sea(ni, nj)) continue;
      prev[n] = c; q.push(n);
    }
  }
  if (end < 0) return;
  let pts = [];
  for (let c = end; ; c = prev[c]) { const i = Math.floor(c / M), j = c % M; pts.push({ x: j * S * CELL - HALF, z: i * S * CELL - HALF }); if (c === prev[c]) break; }
  for (let r = 0; r < 3; r++) { const o = [pts[0]]; for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1]; o.push({ x: a.x * 0.75 + b.x * 0.25, z: a.z * 0.75 + b.z * 0.25 }, { x: a.x * 0.25 + b.x * 0.75, z: a.z * 0.25 + b.z * 0.75 }); } o.push(pts[pts.length - 1]); pts = o; }
  let d = 0; pts.forEach((p, k) => { if (k) d += Math.hypot(p.x - pts[k - 1].x, p.z - pts[k - 1].z); p.d = d; });
  if (d < 1500) return;
  // Hvilken vei land ligger fra kaia, så skipet kan legge seg langs kaikanten
  const e = pts[pts.length - 1]; let land = 0, best = -1e9;
  for (let a = 0; a < 16; a++) { const ang = a / 16 * TAU, h = hAt(e.x + Math.sin(ang) * 200, e.z + Math.cos(ang) * 200); if (h > best) { best = h; land = ang; } }
  shipRoute = { pts, L: d, landYaw: land };
}
const shipAt = (s, out) => { const P = shipRoute.pts; let k = 0; while (k < P.length - 2 && P[k + 1].d < s) k++; const a = P[k], b = P[k + 1], f = clamp((s - a.d) / ((b.d - a.d) || 1), 0, 1); out.x = lerp(a.x, b.x, f); out.z = lerp(a.z, b.z, f); out.tx = b.x - a.x; out.tz = b.z - a.z; return out; };
// Dagens anløp: Hurtigruta hver dag, cruiseskip oftest om sommeren og i nordlyssesongen
function shipsDay(T) {
  T.ships = [];
  if (!shipRoute) return;
  const mo = new Date(T.date).getMonth(), r = mulberry32(G.seed + T.day * 977 + G.season * 31);
  T.ships.push({ type: 'coastal', name: SHIP_NAMES.coastal[T.day % 4], A: 14 * 60 + 30, D: 18 * 60 + 30, pax: 80 + Math.floor(r() * 90) });
  const pC = mo >= 5 && mo <= 7 ? 0.4 : mo === 8 || mo === 4 ? 0.15 : mo >= 10 || mo <= 2 ? 0.12 : 0.05;
  if (r() < pC) T.ships.push({ type: 'cruise', name: SHIP_NAMES.cruise[Math.floor(r() * 4)], A: 8 * 60, D: 17 * 60 + 30, pax: 900 + Math.floor(r() * 1800) });
}
// Turistene fra skipet tar bussen til gondolen eller kabinbanen
function shipArrivals(T, arr, sightOK) {
  if (!T.ships || !sightOK) return 0;
  let n = 0;
  for (const S of T.ships) {
    const share = S.type === 'coastal' ? 0.55 : 0.3, k = Math.round(S.pax * share / T.gpa), t0 = S.A + 30, t1 = Math.min(S.D - 60, t0 + 240);
    for (let i = 0; i < k; i++) arr.push({ m: t0 + Math.random() * (t1 - t0), kind: 'tour' });
    n += k * T.gpa;
  }
  return n;
}
function shipNotes(m) {
  const T = G.today; if (!T || !T.ships) return;
  for (const S of T.ships) if (m >= S.A && !S.told) {
    S.told = true; sfx('horn');
    toast(G.net && G.net.sightBases.length ? `${S.name} docks with ${NF.format(S.pax)} ${S.type === 'cruise' ? 'passengers' : 'travelers'}. Many take the bus to ${G.net.sightBases[0].name}.` : `${S.name} docks, but the tourists find no gondola or cable car here.`, S.type === 'cruise' ? 'gold' : '');
  }
}

/* ---------- Skipene i 3D ---------- */
function shipMesh(type) {
  const g = new THREE.Group(), cruise = type === 'cruise', Lh = cruise ? 230 : 115, W = cruise ? 30 : 19, parts = [];
  const hull = cruise ? [0.94, 0.95, 0.96] : [0.1, 0.13, 0.2], white = [0.95, 0.96, 0.97], red = [0.78, 0.15, 0.16], blue = [0.12, 0.3, 0.6], dark = [0.15, 0.16, 0.18];
  parts.push([new THREE.BoxGeometry(W, 9, Lh * 0.86), mtx(0, 1.5, 0), hull]);
  parts.push([new THREE.CylinderGeometry(W / 2, 0.1, Lh * 0.16, 3), mtx(0, 1.5, Lh * 0.5, Math.PI / 2, 0, 0), hull]);
  parts.push([new THREE.BoxGeometry(W + 0.2, 1.2, Lh * 0.86), mtx(0, -1.6, 0), cruise ? blue : red]);
  const decks = cruise ? 8 : 4;
  for (let k = 0; k < decks; k++) parts.push([new THREE.BoxGeometry(W * (0.9 - k * 0.03), 3, Lh * (0.62 - k * 0.025)), mtx(0, 7.5 + k * 3, -Lh * 0.03), white]);
  parts.push([new THREE.CylinderGeometry(2.6, 3, 9, 10), mtx(0, 7.5 + decks * 3 + 3, -Lh * 0.18), cruise ? blue : red]);
  parts.push([new THREE.CylinderGeometry(2.62, 2.62, 1.6, 10), mtx(0, 7.5 + decks * 3 + 7, -Lh * 0.18), dark]);
  g.add(new THREE.Mesh(mergeParts(parts), new THREE.MeshLambertMaterial({ vertexColors: true })));
  // Vinduer som lyser om kvelden
  const win = new THREE.MeshLambertMaterial({ color: 0x2A3440, emissive: 0xFFD27A, emissiveIntensity: 0 });
  for (let k = 0; k < decks; k++) for (const s of [-1, 1]) { const b = box(0.2, 1.1, Lh * (0.58 - k * 0.025), win, s * W * (0.45 - k * 0.015), 7.5 + k * 3, -Lh * 0.03); g.add(b); }
  g.userData.win = win;
  return g;
}
const _sh = { x: 0, z: 0, tx: 0, tz: 0 };
function updateShips() {
  const T = G && G.today; if (!T) return;
  const key = REGION.id;
  if (shipMeshes.key !== key) { for (const k in shipMeshes) if (shipMeshes[k] && shipMeshes[k].isObject3D) scene.remove(shipMeshes[k]); shipMeshes = { key }; buildShipRoute(); }
  if (!shipRoute) return;
  const m = minuteOf(), v = 300;
  for (const type of ['coastal', 'cruise']) {
    const S = (T.ships || []).find(s => s.type === type);
    let M = shipMeshes[type];
    if (!S) { if (M) M.visible = false; continue; }
    if (!M) { M = shipMeshes[type] = shipMesh(type); scene.add(M); }
    const ta = shipRoute.L / v;
    // Avstand fra kaia: inn før anløp, ligger stille, ut etter avgang
    let s = -1, out = false;
    if (m >= S.A - ta && m < S.A) s = (S.A - m) * v;
    else if (m >= S.A && m < S.D) s = 0;
    else if (m >= S.D && m < S.D + ta) { s = (m - S.D) * v; out = true; }
    if (s < 0) { M.visible = false; continue; }
    M.visible = true;
    shipAt(shipRoute.L - s, _sh);
    const off = type === 'cruise' ? 40 : 28;
    // Inn og ut: baugen i fartsretningen. Ved kai: langs kaikanten, svinger rolig de siste hundre meterne.
    const sail = Math.atan2(_sh.tx, _sh.tz) + (out ? Math.PI : 0), dockYaw = shipRoute.landYaw + Math.PI / 2;
    const f = smooth(400, 0, s);
    let dy = dockYaw - sail; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU;
    M.position.set(_sh.x - Math.sin(shipRoute.landYaw) * off * f, 0.2, _sh.z - Math.cos(shipRoute.landYaw) * off * f);
    M.rotation.y = sail + dy * f;
    M.userData.win.emissiveIntensity = U.uNight.value * 0.9;
  }
}
