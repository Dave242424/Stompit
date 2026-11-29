/* ================= Veier, buss og tog ================= */
// Gjestene kommer med bil, buss eller tog. En parkeringsplass, et hotell eller en bussholdeplass virker bare når den
// henger sammen med veinettet: en vei som finnes på kartet, kartkanten (veien fortsetter utenfor) eller veier du har
// bygd som henger sammen med dem. En togstasjon trenger jernbane fra kartkanten fram til plattformen.
const ROAD_T = {
  road: { name: 'Road', width: 7, maxG: 0.12, autoG: 0.1, perM: 2600, upkeep: 1.2 },
  rail: { name: 'Railway', width: 4.8, maxG: 0.04, autoG: 0.034, perM: 14000, upkeep: 2.5 },
};
// Veityper: alle er bilveier i samme nett, men de ser ulike ut, koster ulikt og tåler ulik stigning.
// look: 0 asfalt, 1 grus, 2 brostein med fortau, 3 fjellvei med autovern
const ROAD_STYLE = {
  road: { name: 'Road', desc: 'Asphalt with a center line and street lights.', width: 7, maxG: 0.14, autoG: 0.1, perM: 2600, upkeep: 1.2, look: 0, lamp: 9, round: 14 },
  gravel: { name: 'Gravel road', desc: 'Cheap and narrow. Climbs steeper, but has no lights.', width: 5, maxG: 0.18, autoG: 0.14, perM: 1100, upkeep: 0.6, look: 1, lamp: 0, round: 10 },
  street: { name: 'Village street', desc: 'Cobblestones, sidewalks and lanterns on both sides. Houses along it are cozier.', width: 9, maxG: 0.1, autoG: 0.08, perM: 4200, upkeep: 1.6, look: 2, lamp: 6, round: 10 },
  mountain: { name: 'Mountain road', desc: 'Built into the hillside, with crash barriers where it drops. The steepest road you can build.', width: 6.5, maxG: 0.22, autoG: 0.17, perM: 5200, upkeep: 2.4, look: 3, lamp: 0, round: 9 },
  // Gangsti: for folk, ikke biler. Egen kind ('path'), så den aldri blir en del av bilveinettet.
  path: { name: 'Footpath', desc: 'A packed path for walking between houses, with low lanterns. Guests use it; cars can’t.', width: 2.4, maxG: 0.3, autoG: 0.2, perM: 450, upkeep: 0.25, look: 5, lamp: 4, round: 4 },
};
const RSPEC = {};
for (const [k, s] of Object.entries(ROAD_STYLE)) RSPEC[k] = Object.assign({}, ROAD_T.road, s, { style: k });
RSPEC.rail = Object.assign({ style: null, look: 4, lamp: 0, round: 60 }, ROAD_T.rail);
const rspec = (kind, style) => kind === 'rail' ? RSPEC.rail : RSPEC[style] || RSPEC.road;
// Verktøyet: tool.sub er veitypen (eller 'rail')
const toolKind = () => tool.sub === 'rail' ? 'rail' : tool.sub === 'path' ? 'path' : 'road';
const toolStyle = () => tool.sub === 'rail' ? null : ROAD_STYLE[tool.sub] ? tool.sub : 'road';
// En skitunnel der veien eller banen går under en løype
const TUNNEL_COST = { road: 1.2e6, rail: 2.5e6 };
const BUS_CAP = 450, TRAIN_CAP = 2600, TRAIN_LEN = 22.6 * 4 - 0.4;
const LOT_CAR = new Set(['parking', 'hotel', 'busstop', 'chalet', 'nordic', 'modern', 'apart', 'log', 'townhouse']);
const LOT_ANY = new Set(['parking', 'hotel', 'busstop', 'station', 'chalet', 'nordic', 'modern', 'apart', 'log', 'townhouse']);
const TRANSPORT_SUBS = new Set(['parking', 'busstop', 'station']);
const ROADS_G = () => (G && (G.roads || (G.roads = []))) || [];
const roadById = id => ROADS_G().find(R => R.id === id);
const edgeGap = (x, z) => HALF - Math.max(Math.abs(x), Math.abs(z));
const bsize = t => BLDG_SIZE[t] || [12, 10];
let RV = 0;  // øker hver gang veinettet endres

/* ---------- Veiene som finnes på kartet ---------- */
// Punkter langs kjøreveiene (ikke gangveier) i et rutenett, så vi raskt finner nærmeste vei
let RNX = null;
function roadIndex() {
  const key = REGION.id + ':' + ROADS.length;
  if (RNX && RNX.key === key) return RNX;
  const m = new Map(), C = 48, ends = new Map();
  const ek = (x, z) => Math.round(x / 3) + ',' + Math.round(z / 3);
  const end = (x, z, ri, w) => { const k = ek(x, z); let a = ends.get(k); if (!a) ends.set(k, a = []); a.push(ri, w); };
  const add = (x, z, r, s) => { const k = Math.floor((x + HALF) / C) * 4096 + Math.floor((z + HALF) / C); let a = m.get(k); if (!a) m.set(k, a = []); a.push(x, z, r, s); };
  ROADS.forEach((R, ri) => {
    if (R.cls > 3) return;
    for (let i = 0; i < R.n - 1; i++) {
      const ax = R.pts[i * 2], az = R.pts[i * 2 + 1], bx = R.pts[i * 2 + 2], bz = R.pts[i * 2 + 3], n = Math.max(1, Math.ceil(dist2d(ax, az, bx, bz) / 6));
      for (let k = 0; k < n; k++) add(lerp(ax, bx, k / n), lerp(az, bz, k / n), ri, i + k / n);
    }
    if (R.n) add(R.pts[R.n * 2 - 2], R.pts[R.n * 2 - 1], ri, R.n - 1);
    if (R.n > 1) { end(R.pts[0], R.pts[1], ri, 0); end(R.pts[R.n * 2 - 2], R.pts[R.n * 2 - 1], ri, 1); }
  });
  return (RNX = { key, m, C, ends, ek });
}
function nearOSM(x, z, r, ex = -1) {
  if (!ROADS.length) return null;
  const X = roadIndex(), C = X.C;
  let best = null, bd = r * r;
  for (let i = Math.floor((x + HALF - r) / C); i <= Math.floor((x + HALF + r) / C); i++) for (let j = Math.floor((z + HALF - r) / C); j <= Math.floor((z + HALF + r) / C); j++) {
    const a = X.m.get(i * 4096 + j); if (!a) continue;
    for (let k = 0; k < a.length; k += 4) { if (a[k + 2] === ex) continue; const dx = a[k] - x, dz = a[k + 1] - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; best = { x: a[k], z: a[k + 1], r: a[k + 2], s: a[k + 3] }; } }
  }
  if (best) best.d = Math.sqrt(bd);
  return best;
}
// Et stykke langs en vei på kartet fra et punkt, i retning dir: der bilene kommer fra
// Ved enden av en vei fortsetter den på en vei som starter der (veiene på kartet er delt i biter)
function osmTail(o, len, dir) {
  const X = roadIndex(), out = [{ x: o.x, z: o.z }];
  let R = ROADS[o.r], ri = o.r, left = len, px = o.x, pz = o.z, i = dir > 0 ? Math.floor(o.s) + 1 : Math.ceil(o.s) - 1;
  if (dir < 0 && i === o.s) i--;
  // Bilene tegnes på bakken, så de stopper før bruer og vann
  if (R.bridge) return out;
  for (let jumps = 0; left > 0 && jumps < 8;) {
    if (i < 0 || i >= R.n) {
      // Enden av denne biten: fortsett på en annen vei som møter den her (i enden eller midt på)
      const o2 = nearOSM(px, pz, 6, ri); if (!o2 || ROADS[o2.r].bridge) break;
      ri = o2.r; R = ROADS[ri]; jumps++;
      dir = o2.s < 0.5 ? 1 : o2.s > R.n - 1.5 ? -1 : (jumps % 2 ? 1 : -1);
      i = dir > 0 ? Math.floor(o2.s) + 1 : Math.ceil(o2.s) - 1; if (dir < 0 && i === o2.s) i--;
      continue;
    }
    const x = R.pts[i * 2], z = R.pts[i * 2 + 1], d = dist2d(px, pz, x, z);
    if (hAt(x, z) < 1 || hAt((x + px) / 2, (z + pz) / 2) < 1) break;
    if (d > left) { out.push({ x: lerp(px, x, left / d), z: lerp(pz, z, left / d) }); break; }
    if (d > 0.5) out.push({ x, z });
    left -= d; px = x; pz = z; i += dir;
  }
  return out;
}

/* ---------- Dine veier: punkter i et rutenett ---------- */
function hashAdd(h, R) {
  R.samples.forEach((s, k) => { const kk = Math.floor((s.x + HALF) / h.C) * 4096 + Math.floor((s.z + HALF) / h.C); let a = h.H.get(kk); if (!a) h.H.set(kk, a = []); a.push(R, k); });
}
function hashNear(h, x, z, r, kind, skip) {
  const C = h.C; let best = null, bd = r * r;
  for (let i = Math.floor((x + HALF - r) / C); i <= Math.floor((x + HALF + r) / C); i++) for (let j = Math.floor((z + HALF - r) / C); j <= Math.floor((z + HALF + r) / C); j++) {
    const a = h.H.get(i * 4096 + j); if (!a) continue;
    for (let q = 0; q < a.length; q += 2) {
      const R = a[q]; if (R === skip || (kind && R.kind !== kind)) continue;
      const s = R.samples[a[q + 1]], d = (s.x - x) ** 2 + (s.z - z) ** 2;
      if (d < bd) { bd = d; best = { R, k: a[q + 1], x: s.x, z: s.z }; }
    }
  }
  if (best) best.d = Math.sqrt(bd);
  return best;
}
let RH = null;
function roadHashAll() {
  if (RH && RH.v === RV && RH.n === ROADS_G().length) return RH;
  RH = { H: new Map(), C: 30, v: RV, n: ROADS_G().length };
  for (const R of ROADS_G()) hashAdd(RH, R);
  return RH;
}

/* ---------- Avstand til en tomt ---------- */
const lotGap = (B, x, z) => { const [w, d] = bsize(B.type), [lx, lz] = toLocal(B, x, z); return Math.hypot(Math.max(Math.abs(lx) - w / 2, 0), Math.max(Math.abs(lz) - d / 2, 0)); };
// Punktet på kanten av tomta nærmest (x, z), litt innenfor kanten
function lotEdgePoint(B, x, z, inset = 1.5) {
  const [w, d] = bsize(B.type); let [lx, lz] = toLocal(B, x, z);
  lx = clamp(lx, -w / 2, w / 2); lz = clamp(lz, -d / 2, d / 2);
  const ex = w / 2 - Math.abs(lx), ez = d / 2 - Math.abs(lz);
  if (ex < ez) lx = Math.sign(lx || 1) * (w / 2 - inset); else lz = Math.sign(lz || 1) * (d / 2 - inset);
  const [qx, qz] = toWorld(B.x, B.z, B.rot, lx, lz);
  return { x: qx, z: qz };
}
// Sporet langs plattformen på en togstasjon: de to endene
function stationTrack(B) {
  const z = 9.4, a = toWorld(B.x, B.z, B.rot, -35, z), b = toWorld(B.x, B.z, B.rot, 35, z);
  return [{ x: a[0], z: a[1] }, { x: b[0], z: b[1] }];
}

/* ---------- Bygge og rive ---------- */
function nextRoadName(kind) {
  const n = ROADS_G().filter(R => R.kind === kind).length + 1;
  return kind === 'rail' ? (n === 1 ? 'Railway' : 'Railway ' + n) : kind === 'path' ? 'Footpath ' + n : 'Road ' + n;
}
function addRoad(kind, pts, o = {}) {
  const style = kind === 'rail' ? null : kind === 'path' ? 'path' : ROAD_STYLE[o.style] && o.style !== 'path' ? o.style : 'road', T = rspec(kind, style), samples = samplePath(pts), st = roadStats(samples, kind, style);
  const R = { id: o.id || G.nextId++, kind, style, round: o.round ? { x: o.round.x, z: o.round.z, r: o.round.r } : undefined, name: o.name || nextRoadName(kind), pts: pts.map(p => ({ x: Math.round(p.x * 10) / 10, z: Math.round(p.z * 10) / 10 })), samples, width: T.width, len: st.len, maxG: st.maxG, forest: st.forest, climb: st.climb, tunnels: st.tunnels, tunnelNames: st.tunnelNames, conn: false };
  G.nextId = Math.max(G.nextId, R.id + 1);
  if (!o.free) G.money -= roadCost(st, kind, style);
  ROADS_G().push(R); RV++;
  if (R.round) refreshRoadsNear(R.round, R.round.r + 12, R);
  markClear(R, 255);
  buildRoadMesh(R);
  return R;
}
function removeRoad(R) {
  removeMesh(R);
  const a = ROADS_G(), i = a.indexOf(R); if (i >= 0) a.splice(i, 1);
  if (R.round) refreshRoadsNear(R.round, R.round.r + 12, R);
  RV++; TR.veh = TR.veh.filter(v => !v.roads || !v.roads.has(R));
}
function resetRoads() {
  for (const R of ROADS_G()) removeMesh(R);
  if (G) G.roads = [];
  RV++; RNX = null; TR.veh.length = 0; TR.cache.clear();
}
// Etter at en vei er bygd eller revet: male terrenget, lys, nettverk og lagring
function afterRoad() { paintRoads(); updateMaskTex(); afterBuild(); }

/* ---------- Mål, pris og feil ---------- */
function roadStats(sm, kind, style) {
  const T = rspec(kind, style), L = sm.length ? sm[sm.length - 1].d : 0;
  let len = 0, maxG = 0, climb = 0, forest = 0, wet = false, lift = false, bld = null; const houses = new Set(), tun = new Set();
  for (let k = 0; k < sm.length; k++) {
    const s = sm[k];
    if (s.y < 1.3) wet = true;
    if (k % 2 === 0) {
      // Ved endene (der veien møter en annen vei eller en tomt) teller bare hus veien går rett inn i
      const hb = bldgAt(s.x, s.z, s.d < 12 || s.d > L - 12 ? 0 : 3); if (hb) houses.add(hb.id);
      for (const P of G.slopes) {
        if (tun.has(P)) continue;
        const r = P.width / 2 + T.width / 2;
        if (P.samples.some(q => Math.abs(q.x - s.x) < r && Math.abs(q.z - s.z) < r && dist2d(q.x, q.z, s.x, s.z) < r)) tun.add(P);
      }
      if (!lift && G.lifts.some(Lf => dist2d(Lf.a.x, Lf.a.z, s.x, s.z) < 14 || dist2d(Lf.b.x, Lf.b.z, s.x, s.z) < 14)) lift = true;
      if (!bld) for (const B of G.bldgs) {
        if (Math.abs(B.x - s.x) > 50 || Math.abs(B.z - s.z) > 50 || lotGap(B, s.x, s.z) > 0.5) continue;
        if (LOT_ANY.has(B.type) && (s.d < 35 || s.d > L - 35)) continue;
        if (kind === 'path' && (s.d < 14 || s.d > L - 14)) continue;
        if (kind === 'rail' && B.type === 'station') continue;
        bld = B; break;
      }
    }
    const [i, j] = cellOf(s.x, s.z); if (FOREST[i * N + j] > 60 && !CLEAR[i * N + j]) forest += 5;
    if (k) { const p = sm[k - 1]; len += Math.hypot(s.d - p.d, s.y - p.y); if (s.y > p.y) climb += s.y - p.y; }
    // Stigningen måles over 20 m for vei og 100 m for jernbane (sporet jevner ut små ujevnheter)
    // De ytterste 10 m i hver ende (der veien møter en tomt eller en annen vei) er unntatt, som en innkjørsel
    const q = sm[Math.min(k + (kind === 'rail' ? 20 : 4), sm.length - 1)];
    if (q.d - s.d >= (kind === 'rail' ? 90 : 15) && s.d >= 10 && q.d <= L - 10) maxG = Math.max(maxG, Math.abs(q.y - s.y) / (q.d - s.d));
  }
  return { len, maxG, climb, forest: Math.min(forest, len), wet, houses: houses.size, tunnels: tun.size, tunnelNames: [...tun].map(P => P.name), lift, bld };
}
function roadCost(st, kind, style) {
  const T = rspec(kind, style);
  return Math.round((st.len * T.perM + st.forest * 900 + (kind === 'road' ? st.len * 2200 * Math.min(1, (st.maxG / T.maxG) ** 2) : 0) + (st.tunnels || 0) * TUNNEL_COST[kind]) / 1000) * 1000;
}
function roadErrors(st, cost, kind, free, style) {
  const e = [], T = rspec(kind, style), what = kind === 'rail' ? 'The railway' : kind === 'path' ? 'The path' : 'The road';
  if (st.len < (kind === 'path' ? 6 : 20)) e.push(`${what} must be at least ${kind === 'path' ? 6 : 20} m long.`);
  if (st.maxG > T.maxG + 1e-3) e.push(kind === 'rail' ? `Too steep for a railway (${pct(st.maxG)}). Trains can climb at most ${pct(T.maxG)}. Follow the valley, or let Plan a route find a way.`
    : `Too steep for a ${T.name.toLowerCase()} (${pct(st.maxG)}). It can climb at most ${pct(T.maxG)}.${style !== 'mountain' ? ` A ${style === 'gravel' ? 'mountain road' : 'gravel or mountain road'} climbs steeper.` : ''} Or curve up the slope, or let Plan a route find a way.`);
  if (st.wet) e.push(`${what} can’t cross water.`);
  if (st.houses) e.push(`${what} goes through ${st.houses === 1 ? 'a house' : st.houses + ' houses'}.`);
  if (st.lift) e.push(`${what} runs into a lift station.`);
  if (st.bld) e.push(`${what} goes through the ${(BLDG_TYPES[st.bld.type] || { name: 'building' }).name.toLowerCase()}.`);
  if (!free && cost > G.money) e.push('You can’t afford it.');
  return e;
}
const roadUpkeep = () => ROADS_G().reduce((s, R) => s + R.len * rspec(R.kind, R.style).upkeep, 0);

/* ---------- Hva henger sammen med hva ---------- */
// En vei er koblet når en ende ligger ved en vei på kartet eller ved kartkanten, eller når den møter en koblet vei.
// par sier hvor veien går videre mot resten av veinettet (brukes av bilene). Byggene får conn og acc (nærmeste koblede punkt).
function roadNet() {
  const rs = ROADS_G(), h = { H: new Map(), C: 30 };
  for (const R of rs) { R.conn = false; R.par = null; }
  for (const R of rs) {
    const S = R.samples;
    for (const k of [0, S.length - 1]) {
      const p = S[k], o = R.kind === 'road' ? nearOSM(p.x, p.z, 16) : null;
      if (o || edgeGap(p.x, p.z) < 40) { R.conn = true; R.par = { R: null, my: k, osm: o }; break; }
    }
    if (R.conn) hashAdd(h, R);
  }
  for (let pass = 0, changed = true; changed && pass < 80; pass++) {
    changed = false;
    for (const R of rs) {
      if (R.conn) continue;
      const S = R.samples; let f = null, my = 0;
      for (const k of [0, S.length - 1]) { f = hashNear(h, S[k].x, S[k].z, 16, R.kind, R); if (f) { my = k; break; } }
      if (!f) for (let k = 2; k < S.length - 2; k += 2) { f = hashNear(h, S[k].x, S[k].z, 8, R.kind, R); if (f) { my = k; break; } }
      if (f) { R.conn = true; R.par = { R: f.R, at: f.k, my }; hashAdd(h, R); changed = true; }
    }
  }
  for (const B of G.bldgs) {
    B.conn = false; B.acc = null;
    if (!LOT_ANY.has(B.type)) continue;
    if (B.grand) { B.conn = true; continue; }
    const a = lotAccess(B, B.type === 'station' ? 'rail' : 'road');
    if (a) { B.conn = true; B.acc = a; }
  }
  RV++;
}
function lotAccess(B, kind) {
  const [w, d] = bsize(B.type), r = Math.hypot(w, d) / 2 + 20, lim = kind === 'rail' ? 8 : 12;
  let best = null;
  for (const R of ROADS_G()) {
    if (!R.conn || R.kind !== kind) continue;
    R.samples.forEach((s, k) => {
      if (Math.abs(s.x - B.x) > r || Math.abs(s.z - B.z) > r) return;
      const g = lotGap(B, s.x, s.z), c = kind === 'rail' ? dist2d(s.x, s.z, B.x, B.z) : g;
      if (g < lim && (!best || c < best.c)) best = { R, k, g, c };
    });
  }
  if (!best && kind === 'road') { const o = nearOSM(B.x, B.z, r); if (o && lotGap(B, o.x, o.z) < 20) best = { osm: o, g: lotGap(B, o.x, o.z) }; }
  return best;
}
// Veien fra et punkt på en vei ut til resten av veinettet (fra tomta og utover)
function chainRoute(R, k) {
  const out = []; let cur = R, idx = k;
  for (let guard = 0; cur && cur.par && guard < 40; guard++) {
    const p = cur.par, S = cur.samples, st = p.my >= idx ? 1 : -1;
    for (let i = idx; i !== p.my + st; i += st) out.push(S[i]);
    if (!p.R) return { pts: out, osm: p.osm };
    cur = p.R; idx = p.at;
  }
  return { pts: out, osm: null };
}

/* ---------- Automatisk rute ---------- */
// Billigste vei over terrengrutene (16 retninger) fra tomta eller et punkt fram til veinettet. Ruter som er for bratte,
// i vann, gjennom hus, løyper, heisstasjoner og andre bygg er stengt. Bratte ruter koster mer, så veien legger seg
// langs terrenget og går i sving opp lia.
const AS = { n: 0 };
const NB16 = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1], [1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].map(([a, b]) => [a, b, Math.hypot(a, b)]);
function asBufs() {
  if (AS.n === N * N) return AS;
  const n = N * N;
  Object.assign(AS, { n, g: new Float32Array(n), from: new Int32Array(n), stamp: new Uint32Array(n), gen: 0, obst: new Uint8Array(n), goal: new Uint8Array(n), hk: new Int32Array(1 << 15), hp: new Float32Array(1 << 15), hs: 0 });
  return AS;
}
function hPush(k, p) {
  const A = AS;
  if (A.hs >= A.hk.length) { const k2 = new Int32Array(A.hk.length * 2), p2 = new Float32Array(A.hk.length * 2); k2.set(A.hk); p2.set(A.hp); A.hk = k2; A.hp = p2; }
  let i = A.hs++;
  while (i > 0) { const pa = (i - 1) >> 1; if (A.hp[pa] <= p) break; A.hk[i] = A.hk[pa]; A.hp[i] = A.hp[pa]; i = pa; }
  A.hk[i] = k; A.hp[i] = p;
}
function hPop() {
  const A = AS, k = A.hk[0], p = A.hp[0], lk = A.hk[--A.hs], lp = A.hp[A.hs];
  let i = 0;
  for (;;) {
    let c = i * 2 + 1; if (c >= A.hs) break;
    if (c + 1 < A.hs && A.hp[c + 1] < A.hp[c]) c++;
    if (A.hp[c] >= lp) break;
    A.hk[i] = A.hk[c]; A.hp[i] = A.hp[c]; i = c;
  }
  A.hk[i] = lk; A.hp[i] = lp; AS.popP = p;
  return k;
}
function rasterObst(ignore) {
  const o = AS.obst; o.fill(0);
  const mark = (x, z, r, test, v = 2) => {
    const [ci, cj] = cellOf(x, z), n = Math.ceil(r / CELL) + 1;
    for (let i = Math.max(0, ci - n); i <= Math.min(N - 1, ci + n); i++) for (let j = Math.max(0, cj - n); j <= Math.min(N - 1, cj + n); j++) {
      const wx = j * CELL - HALF, wz = i * CELL - HALF, k = i * N + j;
      if ((test ? test(wx, wz) : dist2d(wx, wz, x, z) <= r) && o[k] !== 2) o[k] = v;
    }
  };
  // Løyper kan krysses i en skitunnel, men det koster mye, så ruta går rundt når den kan
  for (const P of G.slopes) for (let k = 0; k < P.samples.length; k += 2) mark(P.samples[k].x, P.samples[k].z, P.width / 2 + 5, null, 3);
  for (const L of G.lifts) { mark(L.a.x, L.a.z, 18); mark(L.b.x, L.b.z, 18); }
  for (const B of G.bldgs) if (B !== ignore) { const [w, d] = bsize(B.type); mark(B.x, B.z, Math.hypot(w, d) / 2 + 6, (x, z) => lotGap(B, x, z) < 5); }
  for (const p of PARKS()) mark(p.cx, p.cz, (p.len || p.T.len) / 2 + 6);
  for (const J of JUMPS()) mark(J.x, J.z, 45);
}
function autoRoute(kind, from, opt = {}) {
  const T = rspec(kind, opt.style), A = asBufs(), maxC = (opt.maxLen || 1600) * 1.9, HB = kind === 'rail' ? hmBlur(4) : HM;
  rasterObst(from.B || null); A.goal.fill(0); A.hs = 0;
  if (++A.gen > 4e9) { A.stamp.fill(0); A.gen = 1; }
  const h = { H: new Map(), C: 30 };
  for (const R of ROADS_G()) if (R.conn && R.kind === kind) hashAdd(h, R);
  const blocked = k => {
    let v = A.obst[k];
    if (!v) { const i = (k / N) | 0, j = k - i * N, x = j * CELL - HALF, z = i * CELL - HALF; v = HM[k] < 1.8 || bldgAt(x, z, 4) ? 2 : 1; A.obst[k] = v; }
    return v === 2;
  };
  // Høyden langs en strekning følger trekantene i terrenget, så en rett strekning over flere ruter kan gå over en kul.
  // Sjekk derfor stigning, vann og hus i punkter langs strekningen, ikke bare i endene.
  const hg = kind === 'rail' ? (x, z) => gridH(HB, x, z) : hAt;
  const edgeG = (ax, az, bx, bz, len, ns) => {
    let py = hg(ax, az), g = 0;
    for (let q = 1; q <= ns; q++) {
      const t = q / ns, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = hg(x, z);
      g = Math.max(g, Math.abs(y - py) / (len / ns)); py = y;
      if (q < ns && (hAt(x, z) < 1.5 || bldgAt(x, z, 3.5))) return 9;
    }
    return g;
  };
  const goalAt = (i, j) => {
    const k = i * N + j; let v = A.goal[k]; if (v) return v;
    const x = j * CELL - HALF, z = i * CELL - HALF;
    v = i <= 1 || j <= 1 || i >= N - 2 || j >= N - 2 ? 4 : kind === 'road' && nearOSM(x, z, 11) ? 2 : hashNear(h, x, z, 11, kind) ? 3 : 1;
    A.goal[k] = v; return v;
  };
  // Startrutene: hele tomta (eller sporendene ved en stasjon), ellers ruta under punktet
  const starts = [];
  if (from.B && from.B.type === 'station') for (const p of stationTrack(from.B)) { const [i, j] = cellOf(p.x, p.z); starts.push(i * N + j); }
  else if (from.B) {
    const B = from.B, [w, d] = bsize(B.type), r = Math.hypot(w, d) / 2 + 6, [ci, cj] = cellOf(B.x, B.z), n = Math.ceil(r / CELL) + 1;
    for (let i = Math.max(0, ci - n); i <= Math.min(N - 1, ci + n); i++) for (let j = Math.max(0, cj - n); j <= Math.min(N - 1, cj + n); j++) if (lotGap(B, j * CELL - HALF, i * CELL - HALF) < 5) starts.push(i * N + j);
  } else { const [i, j] = cellOf(from.x, from.z); starts.push(i * N + j); }
  if (!starts.length) return null;
  for (const s of starts) { A.stamp[s] = A.gen; A.g[s] = 0; A.from[s] = -1; A.obst[s] = 1; hPush(s, 0); }
  let goal = -1, gtype = 0, guard = 0;
  while (A.hs && guard++ < 2.5e6) {
    const c = hPop(), gc = AS.popP;
    if (gc > A.g[c] + 1e-3) continue;
    if (gc > maxC) break;
    const i = (c / N) | 0, j = c - i * N;
    if (gc > 0) { const gv = goalAt(i, j); if (gv > 1) { goal = c; gtype = gv; break; } }
    const h0 = HB[c];
    for (const [di, dj, L] of NB16) {
      const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue;
      const nk = ni * N + nj;
      if (blocked(nk)) continue;
      const len = L * CELL;
      if (Math.abs(HB[nk] - h0) / len > T.autoG) continue;
      const g = edgeG(j * CELL - HALF, i * CELL - HALF, nj * CELL - HALF, ni * CELL - HALF, len, L > 2 ? 4 : L > 1.2 ? 2 : 1);
      if (g > T.autoG) continue;
      const pst = A.obst[nk] === 3, ng = gc + len * (1 + 3 * (g / T.autoG) ** 2 + (FOREST[nk] > 60 && !CLEAR[nk] ? 0.25 : 0) + (pst ? 5 : 0)) + (pst && A.obst[c] !== 3 ? 400 : 0);
      if (A.stamp[nk] !== A.gen || ng < A.g[nk]) { A.stamp[nk] = A.gen; A.g[nk] = ng; A.from[nk] = c; hPush(nk, ng); }
    }
  }
  if (goal < 0) return null;
  const cells = []; for (let c = goal; c >= 0; c = A.from[c]) cells.push(c);
  cells.reverse();
  let raw = cells.map(c => { const i = (c / N) | 0, j = c - i * N; return { x: j * CELL - HALF, z: i * CELL - HALF }; });
  // Endepunktene: helt inn på veien vi møter, og ut til kanten av tomta
  const e = raw[raw.length - 1];
  if (gtype === 2) { const o = nearOSM(e.x, e.z, 16); if (o) raw.push({ x: o.x, z: o.z }); }
  else if (gtype === 3) { const f = hashNear(h, e.x, e.z, 16, kind); if (f) raw.push({ x: f.x, z: f.z }); }
  else { const q = { x: e.x, z: e.z }; if (Math.abs(q.x) > Math.abs(q.z)) q.x = Math.sign(q.x) * (HALF - 3); else q.z = Math.sign(q.z) * (HALF - 3); raw.push(q); }
  let head = [];
  if (from.B && from.B.type === 'station') {
    const [ta, tb] = stationTrack(from.B), s0 = raw[0], near = dist2d(s0.x, s0.z, ta.x, ta.z) < dist2d(s0.x, s0.z, tb.x, tb.z) ? ta : tb;
    head = [near === ta ? tb : ta]; raw[0] = near;
  } else if (from.B) raw[0] = lotEdgePoint(from.B, raw[Math.min(1, raw.length - 1)].x, raw[Math.min(1, raw.length - 1)].z);
  else raw[0] = { x: from.x, z: from.z };
  let best = null;
  for (const [eps, it] of [[3, 2], [2, 1], [1.2, 0]]) {
    const pts = [...head, ...chaikin(rdp(raw, eps), it)], samples = samplePath(pts), st = roadStats(samples, kind, opt.style), cost = roadCost(st, kind, opt.style);
    const r = { kind, style: kind === 'rail' ? null : opt.style || 'road', pts, samples, st, cost, gtype, from };
    r.errs = roadErrors(st, cost, kind, opt.free, opt.style);
    if (!best || (r.errs.length < best.errs.length)) best = r;
    if (!r.errs.length) break;
  }
  return best;
}
// Utjevnet terreng (gjennomsnitt over (2r+1)² ruter) for stigningen i ruteplanleggingen: høydedataene har små
// ujevnheter som en vei eller et spor uansett jevner ut
const HBL = {};
// Samme trekantdeling som hAt, men i et annet høydefelt
function gridH(A, x, z) {
  let fj = (x + HALF) / CELL, fi = (z + HALF) / CELL;
  fj = clamp(fj, 0, N - 1.0001); fi = clamp(fi, 0, N - 1.0001);
  const j = fj | 0, i = fi | 0, tx = fj - j, tz = fi - i, k = i * N + j;
  const a = A[k], b = A[k + 1], c = A[k + N], d = A[k + N + 1];
  return (tx + tz <= 1) ? a + (b - a) * tx + (c - a) * tz : d + (c - d) * (1 - tx) + (b - d) * (1 - tz);
}
function hmBlur(r) {
  const key = REGION.id + ':' + (typeof LT !== 'undefined' && LT ? LT.edits : 0);
  if (HBL[r] && HBL[r].key === key) return HBL[r].a;
  const n = N, t = new Float32Array(n * n), a = new Float32Array(n * n), P = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) P[j + 1] = P[j] + HM[i * n + j];
    for (let j = 0; j < n; j++) { const lo = Math.max(0, j - r), hi = Math.min(n - 1, j + r); t[i * n + j] = (P[hi + 1] - P[lo]) / (hi - lo + 1); }
  }
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) P[i + 1] = P[i] + t[i * n + j];
    for (let i = 0; i < n; i++) { const lo = Math.max(0, i - r), hi = Math.min(n - 1, i + r); a[i * n + j] = (P[hi + 1] - P[lo]) / (hi - lo + 1); }
  }
  HBL[r] = { key, a };
  return a;
}
function rdp(P, eps) {
  if (P.length < 3) return P.slice();
  const keep = new Uint8Array(P.length); keep[0] = keep[P.length - 1] = 1;
  const st = [[0, P.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let md = 0, mi = -1;
    const ax = P[a].x, az = P[a].z, dx = P[b].x - ax, dz = P[b].z - az, L2 = dx * dx + dz * dz || 1;
    for (let i = a + 1; i < b; i++) {
      const t = clamp(((P[i].x - ax) * dx + (P[i].z - az) * dz) / L2, 0, 1), d = dist2d(P[i].x, P[i].z, ax + dx * t, az + dz * t);
      if (d > md) { md = d; mi = i; }
    }
    if (md > eps) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return P.filter((_, i) => keep[i]);
}
function chaikin(P, it) {
  for (let n = 0; n < it && P.length > 2; n++) {
    const out = [P[0]];
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1];
      if (i > 0) out.push({ x: a.x * 0.75 + b.x * 0.25, z: a.z * 0.75 + b.z * 0.25 });
      if (i < P.length - 2) out.push({ x: a.x * 0.25 + b.x * 0.75, z: a.z * 0.25 + b.z * 0.75 });
    }
    out.push(P[P.length - 1]); P = out;
  }
  return P;
}
// Nye tomter i gamle lagringer og nye spill: lag en gratis adkomstvei hvis det går, ellers regnes tomta som tilkoblet
function autoAccess(B) {
  roadNet();
  if (B.conn) return 'near';
  const r = autoRoute(B.type === 'station' ? 'rail' : 'road', { B }, { maxLen: 4000, free: true });
  if (r && !r.errs.length) { addRoad(r.kind, r.pts, { free: true, name: 'Access road' }); roadNet(); return 'built'; }
  B.grand = 1; return 'grand';
}
function legacyRoads() {
  let built = 0;
  for (const B of G.bldgs.filter(B => B.type === 'parking' || B.type === 'hotel')) if (autoAccess(B) === 'built') built++;
  G.roadsV = 1;
  if (built) setTimeout(() => toast(`Guests now drive here on roads. We built ${built === 1 ? 'an access road' : built + ' access roads'} to your parking for free.`, 'gold'), 1500);
}

/* ---------- Verktøyet ---------- */
// Fest punktet til en vei, kartkanten eller en tomt når du peker rett ved den
function snapRoad(p, kind) {
  if (snapOff()) return { x: p.x, z: p.z, label: 'Free placement (Shift)' };
  if (kind === 'path') {
    const f = hashNear(roadHashAll(), p.x, p.z, 12); if (f) return { x: f.x, z: f.z, join: f.R, label: `Joins ${f.R.name}` };
    for (const B of G.bldgs) { if (Math.abs(B.x - p.x) > 60 || Math.abs(B.z - p.z) > 60 || lotGap(B, p.x, p.z) > 8) continue; const q = lotEdgePoint(B, p.x, p.z, 1.2); return { x: q.x, z: q.z, lot: B, label: 'To the ' + BLDG_TYPES[B.type].name.toLowerCase() }; }
    return { x: p.x, z: p.z, label: null };
  }
  const f = hashNear(roadHashAll(), p.x, p.z, 16, kind);
  if (f) return { x: f.x, z: f.z, join: f.R, label: `Joins ${f.R.name}${f.R.conn ? '' : ' (not connected yet)'}` };
  if (kind === 'road') { const o = nearOSM(p.x, p.z, 18); if (o) return { x: o.x, z: o.z, net: true, label: 'Connects to the road network' }; }
  for (const B of G.bldgs) {
    if (kind === 'road' ? !LOT_CAR.has(B.type) : B.type !== 'station') continue;
    if (Math.abs(B.x - p.x) > 80 || Math.abs(B.z - p.z) > 80 || lotGap(B, p.x, p.z) > 12) continue;
    if (kind === 'rail') {
      const [a, b] = stationTrack(B), near = dist2d(p.x, p.z, a.x, a.z) < dist2d(p.x, p.z, b.x, b.z) ? a : b;
      return { x: near.x, z: near.z, lot: B, track2: near === a ? b : a, label: 'Runs along the platform' };
    }
    const q = lotEdgePoint(B, p.x, p.z);
    return { x: q.x, z: q.z, lot: B, label: 'Reaches the ' + BLDG_TYPES[B.type].name.toLowerCase() };
  }
  if (edgeGap(p.x, p.z) < 70) {
    const q = { x: p.x, z: p.z }; if (Math.abs(q.x) > Math.abs(q.z)) q.x = Math.sign(q.x) * (HALF - 3); else q.z = Math.sign(q.z) * (HALF - 3);
    return { x: q.x, z: q.z, net: true, label: 'Continues off the map' };
  }
  return { x: p.x, z: p.z, label: null };
}
const snapConn = s => !!(s && (s.net || (s.join && s.join.conn)));
// Buet modus: hvert stykke er en bue fra forrige punkt, gjennom et knekkpunkt du klikker, til endepunktet.
// Rett modus: punkt for punkt, og hjørnene rundes av så veien svinger mykt i stedet for å knekke.
const ROAD_CURVE_KEY = 'stomp-road-curve';
let roadCurve = (() => { try { return localStorage.getItem(ROAD_CURVE_KEY) === '1'; } catch (e) { return false; } })();
function setRoadCurve(on) { roadCurve = !!on; if (typeof roadRound !== 'undefined') roadRound = false; try { localStorage.setItem(ROAD_CURVE_KEY, on ? '1' : '0'); } catch (e) { /* valgfritt */ } tool.ctrl = null; tool.hoverKey = null; clearPreview(); renderPanel(); }
function bezPts(a, c, b) {
  const L = dist2d(a.x, a.z, c.x, c.z) + dist2d(c.x, c.z, b.x, b.z), n = Math.max(4, Math.ceil(L / 6)), out = [];
  for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t; out.push({ x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, z: u * u * a.z + 2 * u * t * c.z + t * t * b.z, c: k < n ? 1 : 0 }); }
  return out;
}
// Runder av hjørnene du har klikket (ikke punktene inne i en bue): en bue med radius r, kortere der stykkene er korte
function roundCorners(P, r) {
  if (P.length < 3) return P.slice();
  const out = [P[0]];
  for (let i = 1; i < P.length - 1; i++) {
    const a = P[i - 1], b = P[i], c = P[i + 1];
    if (b.c) { out.push(b); continue; }
    const la = dist2d(a.x, a.z, b.x, b.z), lc = dist2d(b.x, b.z, c.x, c.z); if (la < 1 || lc < 1) { out.push(b); continue; }
    const ux = (a.x - b.x) / la, uz = (a.z - b.z) / la, vx = (c.x - b.x) / lc, vz = (c.z - b.z) / lc, cs = clamp(ux * vx + uz * vz, -1, 1), th = Math.acos(cs);
    if (th > 2.97) { out.push(b); continue; }
    const t = Math.min(r / Math.tan(th / 2), la * 0.45, lc * 0.45), p1 = { x: b.x + ux * t, z: b.z + uz * t }, p2 = { x: b.x + vx * t, z: b.z + vz * t };
    out.push(p1); for (const q of bezPts(p1, b, p2)) out.push(Object.assign(q, { c: 1 }));
  }
  out.push(P[P.length - 1]);
  return out;
}
// Punktene veien faktisk får, med musepekeren som siste punkt
function roadDraft(s) {
  let pts = tool.pts.slice();
  if (s) {
    const last = pts[pts.length - 1];
    if (roadCurve && tool.ctrl) pts.push(...bezPts(last, tool.ctrl, { x: s.x, z: s.z }));
    else pts.push({ x: s.x, z: s.z });
    if (s.track2) pts.push(s.track2);
  }
  return roundCorners(pts, rspec(toolKind(), toolStyle()).round);
}
// Strekningene som er for bratte, markert med rødt i forhåndsvisningen
function steepRuns(sm, maxG) {
  // Samme mål som roadStats: stigningen over 20 m, men ikke de ytterste 10 m i hver ende
  const runs = [], L = sm.length ? sm[sm.length - 1].d : 0; let cur = null;
  for (let k = 0; k < sm.length; k++) {
    const q = sm[Math.min(k + 4, sm.length - 1)], s = sm[k], g = q.d - s.d >= 15 && s.d >= 10 && q.d <= L - 10 ? Math.abs(q.y - s.y) / (q.d - s.d) : 0;
    if (g > maxG + 1e-3) { if (!cur) { cur = []; runs.push(cur); } for (let j = k; j <= Math.min(k + 4, sm.length - 1); j++) if (!cur.includes(sm[j])) cur.push(sm[j]); }
    else cur = null;
  }
  return runs.filter(r => r.length > 1);
}
let steepMat = null;
function roadPreview(p) {
  const kind = toolKind(), style = toolStyle(), T = rspec(kind, style);
  if (roadRound && kind === 'road') { roundPreview(p); return; }
  const s = snapRoad(p, kind);
  if (!tool.pts.length) { ring(s.x, s.z, s.label ? 14 : 9, true); tool.preview = { start: s }; return; }
  // Buet modus uten knekkpunkt ennå: vis en tynn hjelpelinje, ikke en ferdig vei
  if (roadCurve && !tool.ctrl) {
    const last = tool.pts[tool.pts.length - 1], sm = samplePath([last, { x: p.x, z: p.z }]);
    if (sm.length > 1) { const m = new THREE.Mesh(ribbonGeometry(sm, 1.2, 0.4), MAT.over); m.renderOrder = 15; previewGroup.add(m); }
    ring(p.x, p.z, 7, true);
    const draft = samplePath(roundCorners(tool.pts, T.round));
    if (draft.length > 1) { const st = roadStats(draft, kind, style), cost = roadCost(st, kind, style); tool.preview = { st, cost, errs: roadErrors(st, cost, kind, false, style), end: null, conn: snapConn(tool.startSnap), samples: draft, bend: true }; }
    else tool.preview = { bend: true };
    return;
  }
  if (roadCurve && tool.ctrl) {
    const last = tool.pts[tool.pts.length - 1], g1 = samplePath([last, tool.ctrl]), g2 = samplePath([tool.ctrl, { x: s.x, z: s.z }]);
    for (const g of [g1, g2]) if (g.length > 1) { const m = new THREE.Mesh(ribbonGeometry(g, 0.5, 0.45), MAT.over); m.renderOrder = 16; previewGroup.add(m); }
    ring(tool.ctrl.x, tool.ctrl.z, 5, true);
  }
  const samples = samplePath(roadDraft(s));
  if (samples.length > 1) {
    const st = roadStats(samples, kind, style), cost = roadCost(st, kind, style), errs = roadErrors(st, cost, kind, false, style);
    const m = new THREE.Mesh(ribbonGeometry(samples, T.width, 0.3), roadMaterial(kind, true, style)); m.material.uniforms.uOk.value = errs.length ? 0 : 1;
    m.renderOrder = 15; previewGroup.add(m);
    // Rødt der veien blir for bratt, så du ser hvor du må svinge
    if (!steepMat) steepMat = new THREE.MeshBasicMaterial({ color: 0xE8343A, transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    for (const run of steepRuns(samples, T.maxG)) { const q = new THREE.Mesh(ribbonGeometry(run, T.width * 0.55, 0.42), steepMat); q.renderOrder = 17; previewGroup.add(q); }
    tool.preview = { st, cost, errs, end: s, conn: snapConn(tool.startSnap) || snapConn(s), samples };
  }
  if (s.label) ring(s.x, s.z, 14, true);
}
function roadClick(p, dbl) {
  if (tool.auto) { tool.auto = null; tool.autoFor = null; clearPreview(); }
  if (roadRound && toolKind() === 'road') { placeRoundabout(p); return; }
  const s = snapRoad(p, toolKind());
  if (!tool.pts.length) {
    if (!inMap(s.x, s.z)) return;
    tool.pts = s.track2 ? [s.track2, { x: s.x, z: s.z }] : [{ x: s.x, z: s.z }]; tool.segN = [tool.pts.length]; tool.ctrl = null; tool.startSnap = s; tool.hoverKey = null; renderPanel(); return;
  }
  if (dbl && tool.pts.length >= 2) { finishRoad(); return; }
  // Buet modus: første klikk er knekkpunktet (ikke festet til noe), det neste er endepunktet
  if (roadCurve && !tool.ctrl) { tool.ctrl = { x: p.x, z: p.z }; tool.hoverKey = null; renderPanel(); return; }
  const n0 = tool.pts.length;
  if (roadCurve && tool.ctrl) { tool.pts.push(...bezPts(tool.pts[n0 - 1], tool.ctrl, { x: s.x, z: s.z })); tool.ctrl = null; }
  else tool.pts.push({ x: s.x, z: s.z });
  if (s.track2) tool.pts.push(s.track2);
  (tool.segN || (tool.segN = [])).push(tool.pts.length - n0);
  tool.hoverKey = null;
  if ((s.join || s.net || s.lot) && tool.pts.length >= 2) { finishRoad(); return; }
  renderPanel();
}
function finishRoad() {
  const kind = toolKind(), style = toolStyle();
  if (tool.pts.length < 2) { toast('Click at least one more point.', 'bad'); return; }
  const pts = roundCorners(tool.pts, rspec(kind, style).round), samples = samplePath(pts), st = roadStats(samples, kind, style), cost = roadCost(st, kind, style), errs = roadErrors(st, cost, kind, false, style);
  if (errs.length) { toast(errs[0], 'bad'); return; }
  const m0 = G.money, R = addRoad(kind, pts, { style });
  pushUndo([['road', R]], m0 - G.money, R.name);
  toast(`${R.name} (${fmtM(R.len)}) built for ${kr(cost)}.`, 'good');
  afterRoad();
  if (!R.conn && kind !== 'path') toast(kind === 'rail' ? 'The railway doesn’t reach the edge of the map yet, so no trains can come.' : 'The road isn’t connected to the road network yet. Join one end to an existing road or the edge of the map.', 'bad');
  setTool('select'); select({ kind: 'road', obj: R });
}
// Planlegg en rute automatisk og vis den som et forslag i panelet
function planRoute(from, kind, style) {
  const r = autoRoute(kind, from, { maxLen: kind === 'rail' ? 9000 : 3000, style: kind === 'rail' ? null : style || 'road' });
  if (!r) { toast(kind === 'rail' ? 'No route with a gentle enough grade was found for a railway. Try a station lower down in the valley, or draw the railway yourself.' : 'No route was found to the road network. Draw the road yourself with the road tool.', 'bad'); return false; }
  setTool('road', kind === 'rail' ? 'rail' : r.style || 'road'); tool.auto = r; tool.autoFor = from.B || null;
  showAuto(); renderPanel();
  return true;
}
function showAuto() {
  clearPreview();
  const r = tool.auto; if (!r) return;
  const m = new THREE.Mesh(ribbonGeometry(r.samples, rspec(r.kind, r.style).width, 0.3), roadMaterial(r.kind, true, r.style)); m.material.uniforms.uOk.value = r.errs.length ? 0 : 1;
  m.renderOrder = 15; previewGroup.add(m);
  const a = r.samples[0], b = r.samples[r.samples.length - 1];
  ring(a.x, a.z, 12, !r.errs.length); ring(b.x, b.z, 12, !r.errs.length);
  // Vis hele ruta
  const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, span = Math.max(...r.samples.map(s => dist2d(s.x, s.z, mx, mz)));
  camCtl.tx = mx; camCtl.tz = mz; camCtl.dist = clamp(span * 3.4, 380, 9000); camCtl.pitch = Math.max(camCtl.pitch, 0.75);
}
function buildAuto() {
  const r = tool.auto; if (!r) return;
  const errs = roadErrors(r.st, r.cost, r.kind, false, r.style);
  if (errs.length) { toast(errs[0], 'bad'); return; }
  const m0 = G.money, B = tool.autoFor, R = addRoad(r.kind, r.pts, { name: B ? (r.kind === 'rail' ? undefined : 'Access road') : undefined, style: r.style });
  pushUndo([['road', R]], m0 - G.money, R.name);
  toast(`${R.name} (${fmtM(R.len)}) built for ${kr(r.cost)}.`, 'good');
  afterRoad(); setTool('select');
  select(B && G.bldgs.includes(B) ? { kind: 'bldg', obj: B } : { kind: 'road', obj: R });
}
// Når du plasserer en parkeringsplass, et hotell eller en bussholdeplass: finn adkomstveien den trenger
const accKey = (type, x, z, rot) => type + Math.round(x / 4) + ',' + Math.round(z / 4) + ',' + rot.toFixed(2);
function lotPreview(type, x, z, rot) {
  if (!LOT_CAR.has(type)) { tool.acc = null; return; }
  const key = accKey(type, x, z, rot), B = { type, x, z, rot, id: -1 };
  if (lotAccess(B, 'road')) { tool.acc = { key, direct: true }; return; }
  if (tool.acc && tool.acc.key === key) {
    const r = tool.acc.route;
    if (r) { const m = new THREE.Mesh(ribbonGeometry(r.samples, ROAD_T.road.width, 0.3), roadMaterial('road', true)); m.material.uniforms.uOk.value = r.errs.length ? 0 : 1; m.renderOrder = 15; previewGroup.add(m); }
    return;
  }
  tool.acc = { key, pending: true };
  clearTimeout(TR.accT);
  TR.accT = setTimeout(() => {
    if (!tool.acc || tool.acc.key !== key || tool.kind !== 'bldg') return;
    const r = autoRoute('road', { B }, { maxLen: 1600 });
    tool.acc = { key, route: r, none: !r }; tool.hoverKey = null;
  }, 140);
}
// Bygg adkomstveien sammen med tomta (kalles før tomta bygges, så tomta ikke stenger ruta)
function lotAccessPlan(type, x, z, rot) {
  if (!LOT_CAR.has(type)) return null;
  const B = { type, x, z, rot, id: -1 };
  if (lotAccess(B, 'road')) return { direct: true };
  const key = accKey(type, x, z, rot);
  const r = tool.acc && tool.acc.key === key && !tool.acc.pending ? tool.acc.route : autoRoute('road', { B }, { maxLen: 1600 });
  return r && !roadErrors(r.st, r.cost, 'road', true).length ? { route: r } : { none: true };
}

// Bussholdeplassen vender mot nærmeste vei
function busStopFacing(x, z) {
  const f = hashNear(roadHashAll(), x, z, 45, 'road'), o = nearOSM(x, z, 45);
  const q = f && (!o || f.d < o.d) ? f : o;
  return q && q.d > 0.5 ? Math.atan2(q.x - x, q.z - z) : null;
}
// Bygg tomta, og så adkomstveien. Ruta planlegges på nytt etter at tomta er planert, så veien
// legger seg langs fyllingen og ikke rett ned skråningen. Går ikke det, brukes forslaget fra forhåndsvisningen.
function placeLot(type, x, z, rot, plan) {
  const B = addBldg(type, x, z, { rot });
  let R = null, cost = 0;
  if (plan && plan.route) {
    roadNet();
    let r = autoRoute('road', { B }, { maxLen: 1600 });
    if (!r || roadErrors(r.st, r.cost, 'road', true).length) r = plan.route;
    R = addRoad('road', r.pts, { name: 'Access road' }); cost = roadCost(roadStats(R.samples, 'road'), 'road');
  }
  return { B, R, cost };
}
/* ---------- Panelet ---------- */
// Veitypene som kort i panelet, med stigning og pris
function roadTypeCards(cur) {
  const ids = ['road', 'gravel', 'street', 'mountain', 'path', 'rail'];
  return `<div class="rtypes" role="group" aria-label="Road type">${ids.map(k => { const T = RSPEC[k]; return `<button class="rtype${cur === k ? ' on' : ''}" data-act="roadkind" data-id="${k}" aria-pressed="${cur === k}"><i class="rsw rsw-${k}" aria-hidden="true"></i><b>${T.name}</b><span>max ${pct(T.maxG)} · ${krShort(T.perM)}/m</span></button>`; }).join('')}</div>`;
}
function roadToolHTML() {
  const kind = toolKind(), style = toolStyle(), T = rspec(kind, style), v = tool.preview, A = tool.auto, what = kind === 'rail' ? 'railway' : T.name.toLowerCase();
  let s = head(A ? 'Proposed ' + what : 'New ' + what) + '<div class="pb">';
  if (!A) s += roadTypeCards(kind === 'rail' ? 'rail' : style) + `<p class="muted rdesc">${kind === 'rail' ? `Trains bring up to ${NF.format(TRAIN_CAP)} guests a day to a station. A railway must be gentle.` : esc(T.desc)}</p>`;
  const rnd = roadRound && kind === 'road';
  if (!A) s += `<div class="seg" role="group" aria-label="Drawing mode"><button class="${roadCurve || rnd ? '' : 'on'}" data-act="roadcurve" data-id="0" aria-pressed="${!roadCurve && !rnd}">Straight</button><button class="${roadCurve && !rnd ? 'on' : ''}" data-act="roadcurve" data-id="1" aria-pressed="${roadCurve && !rnd}">Curved</button>${kind === 'road' ? `<button class="${rnd ? 'on' : ''}" data-act="roadround" aria-pressed="${rnd}">Roundabout</button>` : ''}<span class="muted"><span class="kbd">C</span> switches</span></div>`;
  if (rnd) {
    s += `<p class="step">Click on a road, or where roads should meet.</p><p class="muted">The roundabout is ${ROUND.r * 2 + 4} m across, with an island in the middle. A road you click on runs through it, and roads you draw into it get a give-way line.</p>`;
    if (v && v.round) {
      s += `<dl class="kv"><dt>Steepest part</dt><dd>${v.st.maxG > T.maxG ? `<span class="neg">${pct(v.st.maxG)}</span>` : pct(v.st.maxG)} <span class="muted">(max ${pct(T.maxG)})</span></dd><dt>On</dt><dd>${v.on ? esc(v.on.name) : 'Open ground'}</dd><dt>Price</dt><dd><b>${kr(v.cost)}</b></dd></dl>`;
      if (v.errs.length) s += `<div class="errbox">${v.errs.map(esc).join('<br>')}</div>`;
    }
    return s + `<div class="btnrow"><button class="btn" data-act="cancel">Done</button></div></div>`;
  }
  if (A) {
    const st = A.st;
    s += `<p>${A.from && A.from.B ? (kind === 'rail' ? 'A railway from the edge of the map to the platform, with a gentle grade the whole way.' : 'The cheapest route from here to the road network. It follows the terrain and winds up steep slopes.') : 'The cheapest route from the point you chose to the network.'}</p>`;
    s += `<dl class="kv"><dt>Type</dt><dd>${esc(T.name)}</dd><dt>Length</dt><dd>${fmtM(st.len)}</dd><dt>Steepest part</dt><dd>${pct(st.maxG)}</dd><dt>Total climb</dt><dd>${fmtM(st.climb)}</dd><dt>Forest to clear</dt><dd>${fmtM(st.forest)}</dd>${st.tunnels ? `<dt>Ski tunnels</dt><dd>${st.tunnels} · ${kr(st.tunnels * TUNNEL_COST[kind])}</dd>` : ''}
      <dt>Joins</dt><dd>${A.gtype === 4 ? 'The edge of the map' : A.gtype === 2 ? 'An existing road' : 'Your network'}</dd><dt>Running cost</dt><dd>${kr(st.len * T.upkeep)}/day</dd><dt>Price</dt><dd><b>${kr(A.cost)}</b></dd></dl>`;
    const errs = roadErrors(A.st, A.cost, kind, false, A.style);
    s += profileSVG(A.samples, kind, T.maxG) + profileLegend(kind);
    if (errs.length) s += `<div class="errbox">${errs.map(esc).join('<br>')}</div>`;
    return s + `<div class="btnrow"><button class="btn pri" data-act="roadbuild"${errs.length ? ' disabled' : ''}>Build it</button><button class="btn" data-act="roadmanual">Draw it myself</button><button class="btn" data-act="cancel">Cancel</button></div></div>`;
  }
  if (!tool.pts.length) {
    s += `<p class="step">${kind === 'rail' ? 'Click where the railway should start, at the edge of the map or at a station.' : 'Click where the road should start, on an existing road or by a building.'}</p><p class="muted">${roadCurve ? 'Curved: after the start, click where the bend goes, then where the curve ends.' : 'Straight: keep clicking along the way. The corners are rounded off.'} It snaps to roads, the edge of the map and buildings. Hold <span class="kbd">Shift</span> to place freely.</p>`
      + (v && v.start && v.start.label ? `<p class="muted">${esc(v.start.label)}</p>` : '');
  } else {
    s += `<p class="step">${roadCurve ? (tool.ctrl ? 'Now click where the curve should end.' : 'Click where the bend should go.') : 'Click the next point.'}</p><p class="muted">The ${what} is finished when you reach a road, the edge of the map or a ${kind === 'rail' ? 'station' : 'building'}, or double-click. Red shows where it’s too steep.</p>`;
    if (v && v.st) {
      const st = v.st;
      s += `<div class="sec">The ${what} so far</div><dl class="kv"><dt>Length</dt><dd>${fmtM(st.len)}</dd><dt>Steepest part</dt><dd>${st.maxG > T.maxG ? `<span class="neg">${pct(st.maxG)}</span>` : pct(st.maxG)} <span class="muted">(max ${pct(T.maxG)})</span></dd>
        <dt>Forest to clear</dt><dd>${fmtM(st.forest)}</dd>${st.tunnels ? `<dt>Ski tunnels</dt><dd>${st.tunnels} · ${kr(st.tunnels * TUNNEL_COST[kind])}</dd>` : ''}<dt>Network</dt><dd>${v.conn ? 'Connected' : '<span class="neg">Not connected yet</span>'}</dd><dt>Price</dt><dd><b>${kr(v.cost)}</b></dd></dl>`;
      s += profileSVG(v.samples, kind, T.maxG) + profileLegend(kind);
      if (v.end && v.end.label) s += `<p class="muted">${esc(v.end.label)}</p>`;
      if (v.errs.length) s += `<div class="errbox">${v.errs.map(esc).join('<br>')}</div>`;
    }
  }
  return s + `<div class="btnrow">${tool.pts.length >= 2 ? '<button class="btn pri" data-act="roadfinish">Done</button>' : ''}${tool.pts.length === 1 && !tool.ctrl && kind !== 'path' ? '<button class="btn" data-act="roadplan">Plan a route from here</button>' : ''}${tool.pts.length ? `<button class="btn" data-act="undo">${tool.ctrl ? 'Undo the bend' : 'Undo point'}</button>` : ''}<button class="btn" data-act="cancel">Cancel</button></div></div>`;
}
// Bytt veitype på en ferdig vei: du betaler forskjellen, og får igjen litt av den gamle
function restyleCost(R, style) { const st = roadStats(R.samples, 'road', style); return { st, cost: Math.max(0, Math.round((roadCost(st, 'road', style) - roadCost(R, 'road', R.style) * 0.6) / 1000) * 1000) }; }
function restyleRoad(R, style) {
  if (R.kind !== 'road' || !ROAD_STYLE[style] || (R.style || 'road') === style) return;
  const { st, cost } = restyleCost(R, style), errs = roadErrors(st, cost, 'road', false, style).filter(e => !/house|lift station|goes through the/.test(e));
  if (errs.length) { toast(errs[0], 'bad'); return; }
  const id = R.id, name = R.name, pts = R.pts;
  removeRoad(R); const N2 = addRoad('road', pts, { id, name, style, free: true, round: R.round }); G.money -= cost;
  afterRoad(); roadNet(); select({ kind: 'road', obj: N2 });
  toast(`${name} is now a ${ROAD_STYLE[style].name.toLowerCase()}${cost ? ` (${kr(cost)})` : ''}.`, 'good');
}
// Tilleggsrader i bygg-panelet for tomter som trenger vei
function lotToolRows() {
  if (!LOT_CAR.has(tool.sub) || !tool.acc) return '';
  const a = tool.acc;
  if (a.direct) return '<dt>Road</dt><dd>Next to a road</dd>';
  if (a.pending) return '<dt>Road</dt><dd class="muted">Finding a route…</dd>';
  if (a.route && !roadErrors(a.route.st, a.route.cost, 'road', true).length) return `<dt>Access road</dt><dd>${fmtM(a.route.st.len)} · ${kr(a.route.cost)}</dd>`;
  return '<dt>Road</dt><dd><span class="neg">No road within reach</span></dd>';
}
function lotToolNote() {
  if (!LOT_CAR.has(tool.sub) || !tool.acc || tool.acc.direct || tool.acc.pending) return tool.sub === 'station' ? '<p class="muted">After you place the station, plan a railway to it from the edge of the map.</p>' : '';
  if (tool.acc.route && !roadErrors(tool.acc.route.st, tool.acc.route.cost, 'road', true).length) return '<p class="muted">The access road is built together with it.</p>';
  return '<div class="warnbox">Guests can’t get here without a road. Place it nearer a road, or draw a road to it afterwards.</div>';
}
function lotInfo(B) {
  const rail = B.type === 'station';
  const cap = B.type === 'parking' ? `${NF.format(PARK_CAP)} guests` : B.type === 'busstop' ? `Up to ${NF.format(BUS_CAP)} guests a day` : B.type === 'station' ? `Up to ${NF.format(TRAIN_CAP)} guests a day` : '220 overnight guests';
  let s = B.conn ? `<span class="status st-open">${rail ? 'Connected by rail' : B.grand ? 'Connected (built before roads)' : 'Connected to the road network'}</span>`
    : `<span class="status st-closed">${rail ? 'No railway' : 'No road'}</span><p class="muted">${rail ? 'No trains can get here. Build a railway from the edge of the map to the platform.' : 'Nobody can get here. Build a road to the road network.'}</p>`;
  // Husene i landsbyen viser sengene i sitt eget panel, så her står bare veien
  if (typeof VSTYLE !== 'undefined' && VSTYLE[B.type]) { if (B.conn && B.acc && B.acc.R) s += `<dl class="kv"><dt>Access</dt><dd>${esc(B.acc.R.name)}</dd></dl>`; }
  else s += `<dl class="kv"><dt>${B.type === 'hotel' ? 'Rooms' : 'Capacity'}</dt><dd>${cap}</dd>${B.conn && B.acc && B.acc.R ? `<dt>Access</dt><dd>${esc(B.acc.R.name)}</dd>` : ''}</dl>`;
  if (!B.conn) s += `<div class="btnrow"><button class="btn pri" data-act="autoroad" data-id="${B.id}">${rail ? 'Plan a railway' : 'Plan an access road'}</button><button class="btn" data-act="drawroad" data-id="${rail ? 'rail' : 'road'}">Draw it myself</button></div>`;
  return s;
}
function roadInfoHTML(R, riv) {
  const T = rspec(R.kind, R.style), served = G.bldgs.filter(B => B.acc && B.acc.R === R);
  let s = head(esc(R.name), `<span class="diff d-${R.kind === 'rail' ? 'rail' : 'road'}">${esc(T.name)}</span>`) + '<div class="pb">';
  if (R.kind === 'path') s += `<p class="muted">Guests walk here between the houses and the services. Cars can’t use it.</p>`;
  else s += R.conn ? `<span class="status st-open">${R.kind === 'rail' ? 'Connected to the rail network' : 'Connected to the road network'}</span>`
    : `<span class="status st-closed">Not connected</span><p class="muted">${R.kind === 'rail' ? 'Join one end to the edge of the map or to a connected railway.' : 'Join one end to an existing road, the edge of the map or a connected road.'}</p>`;
  s += `<dl class="kv"><dt>Length</dt><dd>${fmtM(R.len)}</dd><dt>Steepest part</dt><dd>${pct(R.maxG)}</dd>${R.tunnels ? `<dt>Ski tunnels</dt><dd>${esc((R.tunnelNames || []).join(', ') || R.tunnels)}</dd>` : ''}<dt>Serves</dt><dd>${served.length ? served.map(B => esc(BLDG_TYPES[B.type].name)).join(', ') : '–'}</dd><dt>Running cost</dt><dd>${kr(R.len * T.upkeep)}/day</dd></dl>`;
  s += profileSVG(R.samples, R.kind, T.maxG);
  if (R.kind === 'road') {
    s += `<div class="sec">Change the road type</div><div class="rtypes rt-small">${Object.keys(ROAD_STYLE).filter(k => k !== (R.style || 'road')).map(k => { const c = restyleCost(R, k), bad = c.st.maxG > RSPEC[k].maxG + 1e-3; return `<button class="rtype" data-act="roadrestyle" data-id="${k}" ${bad || c.cost > G.money ? 'disabled' : ''} title="${bad ? `Too steep: ${pct(c.st.maxG)}, max ${pct(RSPEC[k].maxG)}` : ''}"><i class="rsw rsw-${k}" aria-hidden="true"></i><b>${RSPEC[k].name}</b><span>${bad ? 'too steep' : c.cost ? kr(c.cost) : 'free'}</span></button>`; }).join('')}</div>`;
  }
  return s + `<div class="btnrow">${riv(roadCost(R, R.kind, R.style) * 0.3)}</div></div>`;
}
const arrivalsText = () => { const n = G.net || {}; const a = [n.carCap ? 'Car ' + NF.format(n.carCap) : '', n.busCap ? 'bus ' + NF.format(n.busCap) : '', n.trainCap ? 'train ' + NF.format(n.trainCap) : ''].filter(Boolean); return a.length ? a.join(' · ') : '<span class="neg">None</span>'; };

/* ---------- Grafikk ---------- */
// Asfalt med kantlinjer og stiplet midtlinje, eller ballast med sviller og skinner. Samme lys som terrenget, så gatelys,
// natt og skyggene virker. Om vinteren ligger det brøytekanter langs veien og snø mellom svillene.
const ROAD_FS = GLSL_COMMON + GLSL_MICRO + `
varying vec3 vPos; varying vec3 vNrm; varying vec2 vUv;
uniform float uWidth; uniform float uRail; uniform float uSel; uniform float uPreview; uniform float uOk; uniform float uLook; uniform float uJunc;
void main(){
  vec3 n=normalize(vNrm);
  float dist=length(vPos-uCam);
  float ac=vUv.x*uWidth, al=vUv.y*uWidth, e=abs(vUv.x-0.5), ce=abs(ac-uWidth*0.5), fw=max(fwidth(ac),0.002);
  // Kryssflaten: dekket uten kantlinjer og striper, mønsteret i verdenskoordinater og myk kant rundt
  if(uJunc>0.5){ ac=vPos.x; al=vPos.z; ce=1.5; e=0.45+max(0.0,vUv.y-0.95)*1.0; fw=0.002; }
  float snowA=smoothstep(uSnowLine-25.0,uSnowLine+25.0,vPos.y+(fbm(vPos.xz*0.004)-0.5)*120.0);
  vec3 col; gSnow=0.0;
  float hw=uWidth*0.5;
  if(uRail<0.5&&uLook>0.5&&uLook<1.5){
    // Grusvei: småstein i brunt og grått, to mørkere hjulspor og løsere grus mot kantene. Om vinteren hardpakket snø.
    float pb=vnoise(vPos.xz*5.0), pf=vnoise(vPos.xz*21.0), pg=hash(floor(vPos.xz*9.0));
    col=mix(vec3(0.42,0.38,0.32),vec3(0.56,0.52,0.46),pb)*(0.84+0.22*pf)*(0.94+0.12*pg*(1.0-smoothstep(20.0,60.0,dist)));
    float tr=1.0-smoothstep(0.18,0.5,abs(ce-0.95));
    col*=1.0-0.13*tr;
    float mid=1.0-smoothstep(0.25,0.45,ce);
    col=mix(col,vec3(0.36,0.37,0.27),mid*0.35*(1.0-smoothstep(uSnowLine-25.0,uSnowLine+25.0,vPos.y+(fbm(vPos.xz*0.004)-0.5)*120.0)));
    float eg=smoothstep(hw-0.9,hw-0.15,ce+(vnoise(vec2(al*0.5,1.0))-0.5)*0.6);
    col=mix(col,vec3(0.5,0.46,0.39)*(0.9+0.2*pf),eg*0.7);
    col=mix(col,mix(vec3(0.83,0.85,0.89),vec3(0.62,0.58,0.53),tr*0.6),snowA*(0.78+0.18*vnoise(vec2(ac*0.7,al*0.2))));
    gSnow=snowA*0.7;
  } else if(uRail<0.5&&uLook>1.5&&uLook<2.5){
    // Landsbygate: brostein i rader på tvers, fortau med store heller og en lys kantstein av granitt på hver side
    float sw=1.75, cx=hw-sw, side=step(cx,ce);
    vec2 q=vec2(ac/0.46,al/0.4); q.x+=0.5*mod(floor(q.y),2.0);
    vec2 fq=fract(q)-0.5, cid=floor(q); float qa=max(fwidth(q.x),fwidth(q.y));
    float fade=1.0-smoothstep(0.22,0.6,qa);
    float jn=smoothstep(0.34,0.5,max(abs(fq.x),abs(fq.y)));
    float bump=1.0-dot(fq,fq)*1.6;
    vec3 cob=mix(vec3(0.33,0.32,0.31),vec3(0.52,0.49,0.45),hash(cid))*(0.88+0.14*bump*fade);
    cob=mix(cob,vec3(0.42,0.4,0.38),1.0-fade);
    cob*=1.0-0.42*jn*fade;
    vec2 q2=vec2((ce-cx)/0.88,al/0.88); vec2 fs=fract(q2)-0.5; float sa=max(fwidth(q2.x),fwidth(q2.y));
    float js=smoothstep(0.45,0.5,max(abs(fs.x),abs(fs.y)))*(1.0-smoothstep(0.25,0.6,sa));
    vec3 slab=mix(vec3(0.58,0.57,0.55),vec3(0.68,0.66,0.62),hash(floor(q2)+7.0))*(1.0-0.28*js);
    col=mix(cob,slab,side);
    float cb=1.0-smoothstep(0.2-fw,0.2+fw,abs(ce-cx));
    col=mix(col,vec3(0.76,0.76,0.74),cb);
    col*=1.0-0.2*(1.0-side)*(1.0-smoothstep(0.18,0.55,cx-ce));
    float bank=smoothstep(hw-0.55,hw-0.08,ce+(vnoise(vec2(al*0.6,ac))-0.5)*0.4);
    col=mix(col,vec3(0.84,0.86,0.9),bank*snowA);
    col=mix(col,vec3(0.72,0.74,0.78),snowA*(1.0-side)*jn*fade*0.55);
    col=mix(col,vec3(0.8,0.82,0.86),snowA*side*(0.3+0.25*vnoise(vPos.xz*0.7)));
    gSnow=bank*snowA;
  } else if(uRail<0.5&&uLook>4.5){
    // Gangsti: om vinteren tråkket snø med fotspor annenhver side, om sommeren grus med noen flate steiner
    float pb=vnoise(vPos.xz*4.0), pf=vnoise(vPos.xz*17.0);
    vec3 sum=mix(vec3(0.48,0.45,0.38),vec3(0.6,0.56,0.48),pb)*(0.86+0.24*pf);
    vec2 fq=vec2(al/0.62,(ac-uWidth*0.5)/0.3); float sdf=mod(floor(fq.x),2.0)*2.0-1.0;
    vec2 fc=vec2(fract(fq.x)-0.5,fq.y-sdf*0.55); float foot=(1.0-smoothstep(0.2,0.34,length(fc*vec2(1.0,1.7))))*(1.0-smoothstep(25.0,70.0,dist));
    vec3 win=vec3(0.82,0.84,0.88)*(0.94+0.08*pf)-foot*vec3(0.13,0.12,0.1);
    col=mix(sum,win,snowA);
    gSnow=snowA*0.85;
  } else if(uRail<0.5){
    float gr=vnoise(vPos.xz*1.9)*0.55+vnoise(vPos.xz*8.0)*0.45;
    col=vec3(0.245,0.25,0.262)*(0.84+0.24*gr)*(uLook>2.5?0.88:1.0);
    float wt=1.0-smoothstep(0.25,0.75,min(abs(ce-0.9),abs(ce-2.6)));
    col*=1.0+0.07*wt;
    float edge=1.0-smoothstep(0.08-fw,0.08+fw,abs(ce-(uWidth*0.5-0.45)));
    float dq=al/12.0, dw=max(fwidth(dq),1e-4), dI0=floor(dq+0.5*dw)*0.28+clamp(fract(dq+0.5*dw),0.0,0.28), dI1=floor(dq-0.5*dw)*0.28+clamp(fract(dq-0.5*dw),0.0,0.28);
    float dash=clamp((dI0-dI1)/dw,0.0,1.0)*(1.0-smoothstep(0.07-fw,0.07+fw,ce));
    col=mix(col,vec3(0.86,0.86,0.84),edge*0.85);
    if(uLook>2.5){
      // Fjellvei: dobbel heltrukket midtlinje (ikke forbikjøring) og en skulder av grus ytterst
      float dl=1.0-smoothstep(0.055-fw,0.055+fw,abs(ce-0.14));
      col=mix(col,vec3(0.86,0.7,0.24),dl*0.9);
      float sh=smoothstep(hw-0.42,hw-0.32,ce);
      col=mix(col,vec3(0.44,0.41,0.36)*(0.85+0.3*vnoise(vPos.xz*14.0)),sh);
    } else col=mix(col,vec3(0.86,0.7,0.24),dash*0.9);
    float bank=smoothstep(uWidth*0.5-0.55,uWidth*0.5-0.05,ce+(vnoise(vec2(al*0.6,ac))-0.5)*0.5);
    col=mix(col,vec3(0.84,0.86,0.9),bank*snowA);
    // Vinterføre: et tynt, lyst lag med pakket snø i flekker, mest utenfor hjulsporene
    col=mix(col,vec3(0.56,0.58,0.62),snowA*(0.12+0.2*vnoise(vec2(ac*0.9,al*0.15)))*(1.0-0.6*wt));
    gSnow=bank*snowA;
  } else {
    float gb=vnoise(vPos.xz*10.0);
    // Ballast, sviller og to skinner. Om vinteren ligger det litt snø i ballasten, men sporet er ryddet
    col=mix(vec3(0.27,0.25,0.23),vec3(0.4,0.38,0.35),gb);
    float bed=1.0-smoothstep(1.55,1.75,ce);
    // Svillene utjevnes etter pikselstørrelsen, så sporet ikke blir et flimrende stigemønster langt unna
    float sq=al/0.62, sw=max(fwidth(sq),1e-4), sI0=floor(sq+0.5*sw)*0.42+clamp(fract(sq+0.5*sw),0.0,0.42), sI1=floor(sq-0.5*sw)*0.42+clamp(fract(sq-0.5*sw),0.0,0.42);
    float sl=clamp((sI0-sI1)/sw,0.0,1.0)*(1.0-smoothstep(1.25,1.3,ce));
    col=mix(col,vec3(0.17,0.14,0.12),sl);
    float sn=snowA*(0.25+0.45*(1.0-bed))*(0.6+0.4*vnoise(vPos.xz*0.9))*(1.0-sl*0.7);
    col=mix(col,vec3(0.84,0.86,0.9),sn);
    float rl=1.0-smoothstep(0.045,0.045+fw*1.5,abs(ce-0.7175));
    col=mix(col,vec3(0.5,0.52,0.55),rl);
    // På avstand blir skinnene og svillene en mørk stripe, så sporet synes fra lufta
    col=mix(col,vec3(0.2,0.18,0.17)*bed+col*(1.0-bed),smoothstep(150.0,700.0,dist)*0.6);
    gSnow=sn;
  }
  vec3 c=shade(col,n,vPos);
  vec3 vd=normalize(uCam-vPos), hv=normalize(uSunDir+vd+vec3(0.0,1e-3,0.0));
  c+=uSunCol*pow(max(dot(n,hv),0.0),60.0)*0.08*gSV*(1.0-smoothstep(30.0,300.0,dist));
  c=mix(c,mix(vec3(0.36,0.37,0.39),vec3(0.3,0.26,0.24),uRail),uMap*0.85);
  vec3 over=uOk>0.5?vec3(0.66,0.14,0.49):vec3(0.82,0.16,0.18);
  c=mix(c,over,uPreview*0.55);
  c=mix(c,over,uSel*(0.35+0.15*sin(uTime*5.0)));
  if(uPreview<0.5) c=infoMix(c,n,vPos);
  float a=1.0-smoothstep(0.45,0.5,e);
  gl_FragColor=vec4(fogit(c,vPos),a);
}`;
function roadMaterial(kind, preview, style) {
  const T = rspec(kind, style);
  return new THREE.ShaderMaterial({
    uniforms: Object.assign({}, U, { uWidth: { value: T.width }, uRail: { value: kind === 'rail' ? 1 : 0 }, uLook: { value: T.look }, uJunc: { value: 0 }, uSel: { value: 0 }, uPreview: { value: preview ? 1 : 0 }, uOk: { value: 1 } }),
    vertexShader: VS_WORLD, fragmentShader: ROAD_FS, transparent: true, depthWrite: !preview,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, extensions: { derivatives: true },
  });
}
function buildRoadMesh(R) {
  const g = new THREE.Group();
  // Veier som går gjennom en rundkjøring tegnes ikke inne på øya i midten
  const isl = R.kind === 'road' ? ROADS_G().filter(Q => Q.round && Q !== R && !R.round).map(Q => ({ x: Q.round.x, z: Q.round.z, r: islandR(Q) + 0.4 })) : [];
  const runs = []; let cur = [];
  for (const sm of R.samples) { if (isl.some(I => dist2d(sm.x, sm.z, I.x, I.z) < I.r)) { if (cur.length > 1) runs.push(cur); cur = []; } else cur.push(sm); }
  if (cur.length > 1) runs.push(cur);
  const mat = roadMaterial(R.kind, false, R.style); let m = null;
  for (const run of runs) { const q = new THREE.Mesh(ribbonGeometry(run, R.width, 0.16), mat); q.renderOrder = 1; q.userData.noShadow = true; g.add(q); if (!m) m = q; }
  if (!m) { m = new THREE.Mesh(new THREE.BufferGeometry(), mat); g.add(m); }
  // Alle bitene deler materialet, så markering av veien gjelder hele
  if (R.kind === 'path') {
    const K = kit(), S = R.samples;
    for (let k = 2; k < S.length - 1; k += 4) {
      const p = S[k], q0 = S[k - 1], q1 = S[k + 1], tl = Math.hypot(q1.x - q0.x, q1.z - q0.z) || 1, tx = (q1.x - q0.x) / tl, tz = (q1.z - q0.z) / tl, sd = (k / 4) % 2 ? 1 : -1;
      const x = p.x - tz * sd * 1.7, z = p.z + tx * sd * 1.7; if (hAt(x, z) < 1.2 || bldgAt(x, z, 0.5)) continue;
      const y = hAt(x, z) - 0.05;
      kitAdd(K, 'flat', new THREE.CylinderGeometry(0.07, 0.09, 0.9, 6), mtx(x, y + 0.45, z), KC.rail);
      kb(K, 'glow', 0.2, 0.22, 0.2, null, x, y + 1.0, z); kitAdd(K, 'flat', new THREE.ConeGeometry(0.2, 0.14, 4), mtx(x, y + 1.18, z, 0, Math.PI / 4, 0), KC.rail);
    }
    kitFlush(K, g);
  }
  if (R.kind === 'road') {
    const T = rspec('road', R.style), K = kit(), S = R.samples, street = R.style === 'street';
    // Gatelys: høye master på høyre side langs vanlig vei, lave lykter på begge sider i landsbygata
    if (T.lamp) for (let k = 4; k < S.length - 2; k += T.lamp) for (const side of street ? [1, -1] : [1]) {
      const p = S[k], q0 = S[k - 1], q1 = S[k + 1], tl = Math.hypot(q1.x - q0.x, q1.z - q0.z) || 1, tx = (q1.x - q0.x) / tl, tz = (q1.z - q0.z) / tl;
      const off = side * (R.width / 2 + (street ? 0.35 : 1.3)), x = p.x - tz * off, z = p.z + tx * off;
      if (hAt(x, z) < 1.2 || bldgAt(x, z, 1) || isl.some(I => dist2d(x, z, I.x, I.z) < I.r + 2)) continue;
      if (street) kitLantern(K, x, pisteY(x, z, 0.16) - 0.05, z); else kitLamp(K, x, hAt(x, z) - 0.1, z, 7);
    }
    // Fjellvei: autovern der terrenget faller bratt utenfor veikanten
    if (R.style === 'mountain') roadBarriers(K, R);
    if (R.round) roundIsland(K, R);
    kitFlush(K, g);
  }
  scene.add(g); R.mesh = g; R.ribbon = m;
}
// Veiene males også inn i terrenget: asfalt under båndet og skitten brøytekant langs sidene
let roadsBaseCv = null;
function paintRoads() {
  rebuildJunctions();
  if (!roadsCanvas || !roadsBaseCv) return;
  const rc = roadsCanvas.getContext('2d'), k = 2048 / S;
  rc.globalCompositeOperation = 'copy'; rc.drawImage(roadsBaseCv, 0, 0);
  rc.globalCompositeOperation = 'lighter'; rc.lineCap = 'round'; rc.lineJoin = 'round';
  for (const R of ROADS_G()) {
    const line = (w, col) => { rc.strokeStyle = col; rc.lineWidth = Math.max(0.8, w * k); rc.beginPath(); R.samples.forEach((s, i) => { const X = (s.x + HALF) * k, Z = (s.z + HALF) * k; i ? rc.lineTo(X, Z) : rc.moveTo(X, Z); }); rc.stroke(); };
    if (R.kind === 'road') { line(R.width + 7, 'rgb(0,190,0)'); line(R.width * 0.85, 'rgb(255,0,0)'); } else if (R.kind === 'path') line(R.width + 1.5, 'rgb(0,110,0)'); else line(R.width + 3, 'rgb(0,230,0)');
  }
  rc.globalCompositeOperation = 'source-over';
  if (roadsTex) roadsTex.needsUpdate = true;
}
function drawRoadLights(c, k) {
  for (const R of ROADS_G()) {
    // Bare veier som har gatelys (ikke grus- og fjellveier); landsbygata har lykter på begge sider
    if (R.kind === 'path') { c.strokeStyle = 'rgba(0,255,0,0.28)'; c.lineWidth = 1.4; c.beginPath(); R.samples.forEach((s, i) => { const X = (s.x + HALF) * k, Z = (s.z + HALF) * k; i ? c.lineTo(X, Z) : c.moveTo(X, Z); }); c.stroke(); continue; }
    if (R.kind !== 'road' || !rspec('road', R.style).lamp) continue;
    c.strokeStyle = R.style === 'street' ? 'rgba(0,255,0,0.55)' : 'rgba(0,255,0,0.5)'; c.lineWidth = R.style === 'street' ? 3.0 : 2.6;
    c.beginPath(); R.samples.forEach((s, i) => { const X = (s.x + HALF) * k, Z = (s.z + HALF) * k; i ? c.lineTo(X, Z) : c.moveTo(X, Z); }); c.stroke();
  }
}

/* ---------- Kryss og rundkjøringer ---------- */
// Rundkjøring: en ringvei rundt en øy. Veier som går gjennom den, tegnes ikke inne på øya.
const ROUND = { r: 14, island: 260000 };
const islandR = R => R.round.r - R.width / 2 - 0.3;
let roadRound = false;
function setRoadRound(on) { roadRound = !!on; tool.ctrl = null; tool.pts = []; tool.segN = []; tool.hoverKey = null; clearPreview(); renderPanel(); }
function roundPts(x, z, r) { const pts = [], n = 32; for (let k = 0; k <= n; k++) { const a = k / n * TAU; pts.push({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r }); } return pts; }
// Midten: festes til en vei du peker på (eller der to veier møtes), ellers der du klikker
function roundCenter(p) {
  if (snapOff()) return { x: p.x, z: p.z, on: null };
  const f = hashNear(roadHashAll(), p.x, p.z, 20, 'road'); if (f && !f.R.round) return { x: f.x, z: f.z, on: f.R };
  return { x: p.x, z: p.z, on: null };
}
function roundPlan(p) {
  const style = toolStyle(), c = roundCenter(p), pts = roundPts(c.x, c.z, ROUND.r), sm = samplePath(pts), st = roadStats(sm, 'road', style);
  const cost = roadCost(st, 'road', style) + ROUND.island, errs = roadErrors(st, cost, 'road', false, style).filter(e => !/at least 20 m/.test(e));
  return { c, pts, sm, st, cost, errs, style };
}
function roundPreview(p) {
  const P = roundPlan(p), T = rspec('road', P.style);
  const m = new THREE.Mesh(ribbonGeometry(P.sm, T.width, 0.3), roadMaterial('road', true, P.style)); m.material.uniforms.uOk.value = P.errs.length ? 0 : 1; m.renderOrder = 15; previewGroup.add(m);
  ring(P.c.x, P.c.z, ROUND.r - T.width / 2 - 0.3, !P.errs.length);
  tool.preview = { round: true, st: P.st, cost: P.cost, errs: P.errs, on: P.c.on, samples: P.sm };
}
function placeRoundabout(p) {
  const P = roundPlan(p);
  if (P.errs.length) { toast(P.errs[0], 'bad'); return; }
  const n = ROADS_G().filter(R => R.round).length + 1, m0 = G.money;
  const R = addRoad('road', P.pts, { style: P.style, round: { x: P.c.x, z: P.c.z, r: ROUND.r }, name: n === 1 ? 'Roundabout' : 'Roundabout ' + n });
  G.money -= ROUND.island;
  pushUndo([['road', R]], m0 - G.money, R.name);
  toast(`${R.name} built for ${kr(m0 - G.money)}.${P.c.on ? ` ${P.c.on.name} now runs through it.` : ' Draw roads into it from any side.'}`, 'good');
  afterRoad(); tool.hoverKey = null; renderPanel();
}
// Tegn veiene rundt en rundkjøring på nytt (når den bygges eller rives)
function refreshRoadsNear(c, r, skip) {
  for (const Q of ROADS_G()) {
    if (Q === skip || Q.kind !== 'road' || Q.round || !Q.mesh) continue;
    if (!Q.samples.some(s => dist2d(s.x, s.z, c.x, c.z) < r)) continue;
    removeMesh(Q); buildRoadMesh(Q);
  }
}
// Øya i midten: kantstein rundt, snø eller gress oppå, en liten gran og en steinvarde
function roundIsland(K, R) {
  const { x, z } = R.round, ri = islandR(R), n = 36, stone = C3(0xB4B2AC);
  for (let k = 0; k < n; k++) {
    const a0 = k / n * TAU, a1 = (k + 1) / n * TAU, x0 = x + Math.cos(a0) * ri, z0 = z + Math.sin(a0) * ri, x1 = x + Math.cos(a1) * ri, z1 = z + Math.sin(a1) * ri;
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, y = pisteY(mx, mz, 0.16);
    kb(K, 'stone', 0.32, 0.34, dist2d(x0, z0, x1, z1) + 0.04, stone, mx, y + 0.08, mz, Math.atan2(x1 - x0, z1 - z0));
  }
  // Toppen følger terrenget, litt over kantsteinen
  const pos = [], idx = [], rings = 4, segs = 28; pos.push(x, pisteY(x, z, 0.16) + 0.26, z);
  for (let r = 1; r <= rings; r++) for (let k = 0; k < segs; k++) { const a = k / segs * TAU, rr = ri * r / rings - (r === rings ? 0.12 : 0), px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr; pos.push(px, pisteY(px, pz, 0.16) + 0.24, pz); }
  for (let k = 0; k < segs; k++) idx.push(0, 1 + (k + 1) % segs, 1 + k);
  for (let r = 1; r < rings; r++) for (let k = 0; k < segs; k++) { const a = 1 + (r - 1) * segs + k, b = 1 + (r - 1) * segs + (k + 1) % segs, c = a + segs, d = b + segs; idx.push(a, b, d, a, d, c); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setIndex(idx); tg.computeVertexNormals();
  tg.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
  kitAdd(K, 'ground', tg, new THREE.Matrix4(), null);
  // En liten gran med snø, og en steinvarde
  const y0 = pisteY(x, z, 0.16) + 0.24;
  kitAdd(K, 'flat', new THREE.CylinderGeometry(0.12, 0.16, 1.2, 6), mtx(x, y0 + 0.6, z), C3(0x5A3E2A));
  for (let k = 0; k < 4; k++) { const h = 1.6 - k * 0.3, yy = y0 + 1.0 + k * 0.85; kitAdd(K, 'flat', new THREE.ConeGeometry(1.5 - k * 0.32, h, 8), mtx(x, yy, z, 0, k * 0.4, 0), C3(0x2E4A30)); kitAdd(K, 'snow', new THREE.ConeGeometry(1.35 - k * 0.3, h * 0.45, 8), mtx(x, yy + h * 0.32, z, 0, k * 0.4, 0), null); }
  const cx = x + ri * 0.5, cz = z - ri * 0.35, cy = pisteY(cx, cz, 0.16) + 0.24;
  for (let k = 0; k < 4; k++) kitAdd(K, 'stone', new THREE.DodecahedronGeometry(0.55 - k * 0.11, 0), mtx(cx + (k % 2) * 0.08, cy + 0.35 + k * 0.62, cz, k * 0.7, k * 1.3, 0), C3(0x8E8C86));
}
// Kryss: der en vei ender i en annen, der to veier krysser, og der veier kommer inn i en rundkjøring. Over skjøten
// legges en flate uten kantlinjer og midtstriper, i den gjennomgående veiens dekke. Veien som kommer inn, får
// stopplinje (vikelinje inn i en rundkjøring).
const JUNC = { group: null };
function rebuildJunctions() {
  if (typeof scene === 'undefined' || !scene) return;
  if (JUNC.group) { scene.remove(JUNC.group); JUNC.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); JUNC.group = null; }
  JUNC.lines = []; JUNC.pts = [];
  const rs = ROADS_G().filter(R => R.kind === 'road' && R.samples.length > 1); if (!rs.length) return;
  const h = { H: new Map(), C: 30 }; for (const R of rs) hashAdd(h, R);
  const J = [], lines = [];
  // Hver flate er et avrundet rektangel langs den gjennomgående veien: a langs veien, b på tvers (til veikanten)
  const near = (x, z) => J.find(j => dist2d(j.x, j.z, x, z) < Math.max(4, j.a * 0.6));
  const tan = (R, k) => { const S = R.samples, p = S[Math.max(0, k - 1)], q = S[Math.min(S.length - 1, k + 1)], l = Math.hypot(q.x - p.x, q.z - p.z) || 1; return [(q.x - p.x) / l, (q.z - p.z) / l]; };
  const addJ = (x, z, a, b, t, look) => { const o = near(x, z); if (o) { o.a = Math.max(o.a, a); o.b = Math.max(o.b, b); return o; } const j = { x, z, a, b, tx: t[0], tz: t[1], look }; J.push(j); return j; };
  // Veiender som møter en annen vei
  for (const A of rs) {
    if (A.round) continue;
    const S = A.samples, Ta = rspec('road', A.style);
    for (const k of [0, S.length - 1]) {
      const p = S[k], f = hashNear(h, p.x, p.z, 16, 'road', A); if (!f) continue;
      const B = f.R, Tb = rspec('road', B.style), S2 = B.samples;
      if (f.d > Tb.width / 2 + 2.5) continue;
      const q = S2[f.k], inner = S[k === 0 ? Math.min(3, S.length - 1) : Math.max(0, S.length - 4)];
      let dx = p.x - inner.x, dz = p.z - inner.z; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
      // To veier som fortsetter rett i hverandre (ende mot ende), trenger ikke noe kryss
      if (!B.round && (f.k < 2 || f.k > S2.length - 3)) { const o2 = S2[f.k < 2 ? Math.min(3, S2.length - 1) : Math.max(0, S2.length - 4)]; let ex = o2.x - q.x, ez = o2.z - q.z; const el = Math.hypot(ex, ez) || 1; if ((dx * ex + dz * ez) / el > 0.85) continue; }
      const j = addJ(q.x, q.z, Ta.width / 2 + 1.6, Tb.width / 2 - 0.3, tan(B, f.k), Tb.look);
      if (A.style !== 'gravel') lines.push({ x: j.x - dx * (j.b + 0.5), z: j.z - dz * (j.b + 0.5), dx, dz, w: Ta.width, give: !!B.round });
    }
  }
  // Veier som krysser hverandre (også gjennom en rundkjøring)
  // Bare stykker som ligger i samme rute i rutenettet sjekkes mot hverandre
  const seen = new Set();
  for (const A of rs) {
    const SA = A.samples;
    for (let i = 0; i < SA.length - 1; i++) {
      const p0 = SA[i], p1 = SA[i + 1], ci = Math.floor((p0.x + HALF) / h.C), cj = Math.floor((p0.z + HALF) / h.C);
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      const cell = h.H.get((ci + di) * 4096 + cj + dj); if (!cell) continue;
      for (let e = 0; e < cell.length; e += 2) {
        const Bq = cell[e], kk = cell[e + 1]; if (Bq.id <= A.id) continue;
        for (const k of [kk - 1, kk]) {
        if (k < 0 || k >= Bq.samples.length - 1) continue;
        const key = A.id + ':' + i + ':' + Bq.id + ':' + k; if (seen.has(key)) continue; seen.add(key);
        const SB = Bq.samples, q0 = SB[k], q1 = SB[k + 1];
        const d1x = p1.x - p0.x, d1z = p1.z - p0.z, d2x = q1.x - q0.x, d2z = q1.z - q0.z, den = d1x * d2z - d1z * d2x; if (Math.abs(den) < 1e-6) continue;
        const t = ((q0.x - p0.x) * d2z - (q0.z - p0.z) * d2x) / den, u = ((q0.x - p0.x) * d1z - (q0.z - p0.z) * d1x) / den;
        if (t < 0 || t > 1 || u < 0 || u > 1) continue;
        const x = p0.x + d1x * t, z = p0.z + d1z * t, ring = A.round ? A : Bq.round ? Bq : null, other = ring === A ? Bq : A;
        // Flaten følger den bredeste veien (eller ringen), og strekker seg langs den så langt den andre veien er bred
        const thru = ring || (A.width >= Bq.width ? A : Bq), cross2 = thru === A ? Bq : A;
        const jj = addJ(x, z, cross2.width / 2 + 0.8, thru.width / 2 - 0.3, thru === A ? [d1x / (Math.hypot(d1x, d1z) || 1), d1z / (Math.hypot(d1x, d1z) || 1)] : [d2x / (Math.hypot(d2x, d2z) || 1), d2z / (Math.hypot(d2x, d2z) || 1)], rspec('road', thru.style).look);
        // Inn i rundkjøringen: vikelinje på veien utenfor ringen, i den retningen den kjører inn
        if (ring && other.style !== 'gravel') {
          const c = ring.round, o = dist2d(p0.x, p0.z, c.x, c.z) > dist2d(p1.x, p1.z, c.x, c.z) ? [p0, p1] : [p1, p0];
          if (other === Bq) { const oo = dist2d(q0.x, q0.z, c.x, c.z) > dist2d(q1.x, q1.z, c.x, c.z) ? [q0, q1] : [q1, q0]; o[0] = oo[0]; o[1] = oo[1]; }
          let dx = o[1].x - o[0].x, dz = o[1].z - o[0].z; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
          lines.push({ x: x - dx * (jj.b + 0.5), z: z - dz * (jj.b + 0.5), dx, dz, w: other.width, give: true });
        }
        }
      }
      }
    }
  }
  JUNC.lines = lines; JUNC.pts = J.map(j => ({ x: j.x, z: j.z }));
  if (!J.length) return;
  const g = new THREE.Group(), byLook = {};
  for (const j of J) (byLook[j.look] || (byLook[j.look] = [])).push(j);
  for (const [look, list] of Object.entries(byLook)) {
    const pos = [], nor = [], uv = [], idx = [], rings = 4, segs = 24;
    for (const j of list) {
      const b = pos.length / 3; const pv = (x, z, f) => { const n = pisteN(x, z); pos.push(x, pisteY(x, z, 0.2), z); nor.push(n.x, n.y, n.z); uv.push(0.5, f); };
      pv(j.x, j.z, 0);
      // Avrundet rektangel (superellipse): nesten rette sider langs veikantene, runde hjørner
      const nx = -j.tz, nz = j.tx;
      for (let r = 1; r <= rings; r++) for (let k = 0; k < segs; k++) {
        const a = k / segs * TAU, c = Math.cos(a), sn = Math.sin(a), f = r / rings;
        const u = Math.sign(c) * Math.pow(Math.abs(c), 0.4) * j.a * f, w = Math.sign(sn) * Math.pow(Math.abs(sn), 0.4) * j.b * f;
        pv(j.x + j.tx * u + nx * w, j.z + j.tz * u + nz * w, f);
      }
      for (let k = 0; k < segs; k++) idx.push(b, b + 1 + (k + 1) % segs, b + 1 + k);
      for (let r = 1; r < rings; r++) for (let k = 0; k < segs; k++) { const a0 = b + 1 + (r - 1) * segs + k, b0 = b + 1 + (r - 1) * segs + (k + 1) % segs, c0 = a0 + segs, d0 = b0 + segs; idx.push(a0, b0, d0, a0, d0, c0); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    const st = Object.keys(ROAD_STYLE).find(k => ROAD_STYLE[k].look === +look) || 'road', mat = roadMaterial('road', false, st);
    mat.uniforms.uJunc.value = 1; mat.polygonOffsetFactor = -3; mat.polygonOffsetUnits = -8;
    const m = new THREE.Mesh(geo, mat); m.renderOrder = 2; m.userData.noShadow = true; g.add(m);
  }
  // Stopplinjer (heltrukket) og vikelinjer (striper) over høyre kjørefelt
  if (lines.length) {
    const pos = [], idx = [];
    const quad = (cx, cz, ax, az, bx, bz) => { const b = pos.length / 3; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = cx + ax * s + bx * t, z = cz + az * s + bz * t; pos.push(x, pisteY(x, z, 0.22), z); } idx.push(b, b + 2, b + 1, b, b + 3, b + 2); };
    for (const L of lines) {
      const rx = -L.dz, rz = L.dx, half = L.w / 2 - 0.35;
      if (L.give) for (let s = 0.2; s < half; s += 0.9) quad(L.x + rx * (s + 0.25), L.z + rz * (s + 0.25), rx * 0.25, rz * 0.25, L.dx * 0.18, L.dz * 0.18);
      else quad(L.x + rx * half / 2, L.z + rz * half / 2, rx * half / 2, rz * half / 2, L.dx * 0.2, L.dz * 0.2);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const mat = new THREE.MeshLambertMaterial({ color: 0xE8E8E4, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -10 });
    const m = new THREE.Mesh(geo, mat); m.renderOrder = 3; m.userData.noShadow = true; g.add(m);
  }
  scene.add(g); JUNC.group = g;
}
// Lav gatelykt i smijern med glass og lite tak, for landsbygata
function kitLantern(K, x, y, z) {
  kitAdd(K, 'flat', new THREE.CylinderGeometry(0.06, 0.09, 3.2, 6), mtx(x, y + 1.6, z), KC.rail);
  kitAdd(K, 'flat', new THREE.CylinderGeometry(0.16, 0.2, 0.35, 6), mtx(x, y + 0.17, z), KC.rail);
  kb(K, 'glow', 0.34, 0.46, 0.34, null, x, y + 3.45, z);
  for (const [dx, dz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) kb(K, 'flat', 0.04, 0.5, 0.04, KC.rail, x + dx, y + 3.45, z + dz);
  kitAdd(K, 'flat', new THREE.ConeGeometry(0.36, 0.3, 4), mtx(x, y + 3.85, z, 0, Math.PI / 4, 0), KC.rail);
  kb(K, 'flat', 0.08, 0.14, 0.08, KC.rail, x, y + 4.06, z);
}
// Autovern langs fjellveien: stolper hver 2,5 m og en bølgeskinne, bare der det faller mer enn en meter utenfor kanten
function roadBarriers(K, R) {
  const S = R.samples, hw = R.width / 2 + 0.45, post = C3(0x5A6066), beam = C3(0xB8BEC3);
  for (const side of [1, -1]) {
    let prev = null;
    for (let k = 0; k < S.length; k++) {
      const q0 = S[Math.max(0, k - 1)], q1 = S[Math.min(S.length - 1, k + 1)], tl = Math.hypot(q1.x - q0.x, q1.z - q0.z) || 1, tx = (q1.x - q0.x) / tl, tz = (q1.z - q0.z) / tl;
      const x = S[k].x - tz * hw * side, z = S[k].z + tx * hw * side, xo = S[k].x - tz * (hw + 4) * side, zo = S[k].z + tx * (hw + 4) * side;
      const y = pisteY(x, z, 0.16), drop = y - hAt(xo, zo);
      if (drop < 1 || k < 1 || k > S.length - 2 || hAt(x, z) < 1.2) { prev = null; continue; }
      const p = { x, y, z };
      if (prev) {
        const dx = p.x - prev.x, dy = p.y - prev.y, dz = p.z - prev.z, L = Math.hypot(dx, dy, dz) || 1, ry = Math.atan2(dx, dz), rx = -Math.asin(clamp(dy / L, -1, 1));
        kb(K, 'flat', 0.05, 0.32, L + 0.04, beam, (p.x + prev.x) / 2, (p.y + prev.y) / 2 + 0.62, (p.z + prev.z) / 2, ry, rx);
        for (let f = 0.5; f < 1; f += 0.5) kb(K, 'flat', 0.1, 0.8, 0.1, post, prev.x + dx * f, prev.y + dy * f + 0.38, prev.z + dz * f);
      }
      kb(K, 'flat', 0.1, 0.8, 0.1, post, p.x, p.y + 0.38, p.z);
      prev = p;
    }
  }
}
// Trær står minst et par meter fra veikanten
function roadTreeBlock(x, z) { return !!(G && G.roads && G.roads.length && hashNear(roadHashAll(), x, z, 7.5)); }

/* ---------- Bussholdeplass og togstasjon ---------- */
function kitBusStop(g) {
  const K = kit(), concrete = C3(0x9EA2A3), glassF = C3(0x2E3A44);
  kitAt(K, 0, GL, 0, 0, () => {
    kb(K, 'stone', 15.6, 0.22, 3.6, concrete, 0, 0.11, -1.6);
    kb(K, 'flat', 15.6, 0.24, 0.3, C3(0xC8CBCC), 0, 0.12, 0.25);
    // Leskur: glass bak og på sidene, tak med takrenne, benk og rutetabell
    kb(K, 'glass', 4.6, 2.1, 0.05, null, -2.5, 1.3, -3.1);
    for (const s of [-1, 1]) kb(K, 'glass', 0.05, 2.1, 1.5, null, -2.5 + s * 2.3, 1.3, -2.35);
    for (const x of [-4.8, -0.2]) for (const z of [-3.1, -1.6]) kb(K, 'flat', 0.09, 2.5, 0.09, KC.metal, x, 1.25, z);
    kb(K, 'flat', 5.0, 0.14, 2.1, glassF, -2.5, 2.56, -2.3);
    kb(K, 'snow', 4.9, 0.12, 2.0, null, -2.5, 2.69, -2.3);
    kb(K, 'flat', 3.4, 0.08, 0.45, KC.wood, -2.5, 0.5, -2.75);
    for (const x of [-3.9, -1.1]) kb(K, 'flat', 0.08, 0.45, 0.4, KC.metal, x, 0.27, -2.75);
    kb(K, 'flat', 0.7, 1.1, 0.06, C3(0xEDEFF0), -0.6, 1.4, -3.05);
    // Skiltstolpe med et rundt skilt
    kb(K, 'flat', 0.08, 2.9, 0.08, KC.metal, 3.6, 1.45, -0.4);
    kitAdd(K, 'flat', new THREE.CylinderGeometry(0.42, 0.42, 0.06, 20), mtx(3.6, 2.75, -0.4, Math.PI / 2, 0, 0), C3(0x1C6E68));
    kitAdd(K, 'flat', new THREE.CylinderGeometry(0.3, 0.3, 0.07, 20), mtx(3.6, 2.75, -0.4, Math.PI / 2, 0, 0), [0.95, 0.96, 0.97]);
    kitLamp(K, 6.6, 0, -1.4, 4.5);
  });
  kitFlush(K, g);
}
function kitStation(g) {
  const K = kit(), concrete = C3(0xA4A7A8), col = C3(0x8C3B2E), canopy = C3(0x2F3A42);
  kitAt(K, 0, GL, 0, 0, () => {
    // Plattform med gul sikkerhetslinje langs kanten mot sporet
    kb(K, 'stone', 66, 1.0, 6.2, concrete, 0, 0.0, 3.9);
    kb(K, 'flat', 66, 0.04, 0.32, C3(0xE2B53A), 0, 0.52, 6.3);
    // Stasjonsbygningen: rød kledning, hvite vinduer, saltak
    kitWalls(K, 18, 4.4, 7, col, 0, -3.4);
    kitGable(K, 18, 7, 4.4, 0.55, KC.roof, { z: -3.4 });
    kitWins(K, 0, -3.4, 18, 7, 0, [2.1], 5, 1.3, 1.6, { skip: i => i === 2 });
    kitWins(K, 0, -3.4, 18, 7, 2, [2.1], 5, 1.3, 1.6);
    for (const sd of [1, 3]) kitWins(K, 0, -3.4, 18, 7, sd, [2.1], 2, 1.1, 1.4);
    kitDoor(K, 0, 0, 0.11, 0, C3(0xF2F1EC), { glass: true, w: 1.8, canopy: false });
    kitChimney(K, 5, 4.4 + 1.2, -4.2, 1.6);
    // Tak over plattformen på stolper
    for (let x = -15; x <= 15; x += 6) kb(K, 'flat', 0.16, 3.6, 0.16, KC.metal, x, 2.3, 3.2);
    kb(K, 'metal', 32, 0.18, 4.6, canopy, 0, 4.15, 3.6, 0, -0.06);
    kb(K, 'snow', 31.8, 0.12, 4.4, null, 0, 4.32, 3.6, 0, -0.06);
    // Benker og lykter langs plattformen
    for (const x of [-9, 9]) { kb(K, 'flat', 2.2, 0.08, 0.5, KC.wood, x, 0.98, 2.2); for (const s of [-0.9, 0.9]) kb(K, 'flat', 0.08, 0.45, 0.45, KC.metal, x + s, 0.73, 2.2); }
    for (const x of [-27, -20, 20, 27]) kitLamp(K, x, 0.5, 2.0, 4.2);
  });
  kitFlush(K, g);
  kitSign(g, 'STATION', '#13212B', 3.2, 0, GL + 3.75, 0.13);
}

/* ---------- Trafikk: biler, busser og tog ---------- */
const TR = { veh: [], acc: {}, last: {}, slot: {}, day: -1, m: -1, meshes: null, cache: new Map(), cacheV: -1, accT: 0, clock: 0, spawned: { car: 0, bus: 0, train: 0 } };
function carGeo() {
  const W = [1, 1, 1], glass = [0.09, 0.11, 0.14], tyre = [0.06, 0.06, 0.07], head = [1, 0.97, 0.86], tail = [0.8, 0.07, 0.05], L = 4.4, H = 0.72, parts = [];
  parts.push([new THREE.BoxGeometry(1.8, H, L), mtx(0, 0.3 + H / 2, 0), W]);
  parts.push([new THREE.BoxGeometry(1.6, 0.6, L * 0.55), mtx(0, 0.3 + H + 0.3, -0.25), W]);
  parts.push([new THREE.BoxGeometry(1.64, 0.44, L * 0.5), mtx(0, 0.3 + H + 0.28, -0.25), glass]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push([new THREE.CylinderGeometry(0.33, 0.33, 0.24, 10), mtx(sx * 0.82, 0.33, sz * L * 0.33, 0, 0, Math.PI / 2), tyre]);
  for (const sx of [-1, 1]) { parts.push([new THREE.BoxGeometry(0.36, 0.13, 0.04), mtx(sx * 0.6, 0.62, L / 2), head]); parts.push([new THREE.BoxGeometry(0.36, 0.13, 0.04), mtx(sx * 0.6, 0.65, -L / 2), tail]); }
  return mergeParts(parts);
}
function busGeo() {
  const body = [0.11, 0.43, 0.41], roof = [0.92, 0.93, 0.94], glass = [0.08, 0.1, 0.13], tyre = [0.06, 0.06, 0.07], parts = [];
  parts.push([new THREE.BoxGeometry(2.5, 2.4, 12), mtx(0, 0.45 + 1.2, 0), body]);
  parts.push([new THREE.BoxGeometry(2.52, 0.45, 12), mtx(0, 0.45 + 2.4 + 0.22, 0), roof]);
  parts.push([new THREE.BoxGeometry(2.54, 1.05, 10.4), mtx(0, 2.15, -0.5), glass]);
  parts.push([new THREE.BoxGeometry(2.3, 1.45, 0.06), mtx(0, 2.05, 6.0), glass]);
  parts.push([new THREE.BoxGeometry(1.7, 0.26, 0.07), mtx(0, 2.93, 6.0), [0.98, 0.62, 0.16]]);
  for (const sx of [-1, 1]) for (const z of [-3.9, 4.2]) parts.push([new THREE.CylinderGeometry(0.5, 0.5, 0.3, 12), mtx(sx * 1.1, 0.5, z, 0, 0, Math.PI / 2), tyre]);
  for (const sx of [-1, 1]) { parts.push([new THREE.BoxGeometry(0.4, 0.16, 0.05), mtx(sx * 0.9, 0.85, 6.02), [1, 0.97, 0.86]]); parts.push([new THREE.BoxGeometry(0.3, 0.3, 0.05), mtx(sx * 1.0, 0.9, -6.02), [0.8, 0.07, 0.05]]); }
  return mergeParts(parts);
}
function trainGeo(cab) {
  const body = [0.14, 0.27, 0.35], stripe = [0.9, 0.92, 0.94], glass = [0.08, 0.1, 0.13], roof = [0.55, 0.58, 0.6], dark = [0.08, 0.08, 0.09], parts = [];
  parts.push([new THREE.BoxGeometry(2.9, 2.9, cab ? 20.6 : 22), mtx(0, 1.0 + 1.45, cab ? -0.7 : 0), body]);
  parts.push([new THREE.BoxGeometry(2.92, 0.24, cab ? 20.6 : 22), mtx(0, 1.85, cab ? -0.7 : 0), stripe]);
  parts.push([new THREE.BoxGeometry(2.94, 0.9, cab ? 17.6 : 20), mtx(0, 2.75, cab ? -1.4 : 0), glass]);
  parts.push([new THREE.BoxGeometry(2.6, 0.5, 21.4), mtx(0, 4.1, 0), roof]);
  for (const z of [-7.6, 7.6]) parts.push([new THREE.BoxGeometry(2.4, 0.8, 3.0), mtx(0, 0.6, z), dark]);
  if (cab) {
    // Førerhuset: skrå nese i gult, frontrute og lykter
    parts.push([new THREE.BoxGeometry(2.86, 1.7, 1.6), mtx(0, 1.85, 10.4), [0.93, 0.76, 0.16]]);
    parts.push([new THREE.BoxGeometry(2.7, 1.2, 1.3), mtx(0, 3.2, 10.0, -0.5, 0, 0), glass]);
    for (const sx of [-1, 1]) parts.push([new THREE.BoxGeometry(0.4, 0.2, 0.05), mtx(sx * 0.95, 1.5, 11.22), [1, 0.97, 0.86]]);
  }
  return mergeParts(parts);
}
function trafficMeshes() {
  if (TR.meshes) return TR.meshes;
  // Hver sin materiale: bilene har egen farge per bil, de andre ikke (de kan ikke dele program)
  const mk = (geo, n, tint) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }), n); if (tint) m.setColorAt(0, new THREE.Color(1, 1, 1)); m.count = 0; m.frustumCulled = false; m.userData.noShadow = true; scene.add(m); return m; };
  TR.meshes = { car: mk(carGeo(), 80, true), bus: mk(busGeo(), 16), cab: mk(trainGeo(true), 24), coach: mk(trainGeo(false), 36) };
  return TR.meshes;
}
// Ruta en bil, buss eller et tog kjører: fra veinettet (eller kartkanten) og fram til tomta
function makePath(pts, rail) {
  const P = [], cum = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    if (i) { const b = pts[i - 1], d = dist2d(a.x, a.z, b.x, b.z), n = Math.ceil(d / 6); for (let s = 1; s < n; s++) P.push({ x: lerp(b.x, a.x, s / n), z: lerp(b.z, a.z, s / n) }); }
    P.push({ x: a.x, z: a.z });
  }
  let d = 0;
  P.forEach((p, i) => { if (i) d += dist2d(p.x, p.z, P[i - 1].x, P[i - 1].z); cum.push(d); p.y = (rail ? pisteY(p.x, p.z, 0.16) + 0.25 : pisteY(p.x, p.z, 0.16)); });
  return { P, cum, L: d };
}
function pathAt(path, d, out) {
  const { P, cum } = path; d = clamp(d, 0, path.L);
  let lo = 0, hi = P.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] <= d) lo = mid; else hi = mid; }
  const a = P[lo], b = P[hi], t = (d - cum[lo]) / ((cum[hi] - cum[lo]) || 1);
  out.x = lerp(a.x, b.x, t); out.y = lerp(a.y, b.y, t); out.z = lerp(a.z, b.z, t);
  return out;
}
// Bilveier: rundt rundkjøringene (mot klokka, med øya til venstre), runde hjørner i kryssene og stopp ved
// stopplinjene. Tilbakeveien bygges fra punktene på nytt, så bilene også da kjører riktig vei rundt.
function revPath(path) { return path.raw && !path.rail ? makePathFrom(path.raw.slice().reverse(), false) : makePathFrom(path.P.slice().reverse(), path.rail); }
function makePathFrom(P, rail) {
  const raw = P, pts = rail ? P : roundCorners(ringify(P), 7), p = makePath(pts, rail); p.rail = rail; p.raw = raw;
  if (!rail) { p.stops = pathStops(p); p.turns = pathTurns(p); }
  return p;
}
function ringify(pts) {
  const rings = ROADS_G().filter(R => R.round).map(R => R.round); if (!rings.length) return pts;
  let out = pts;
  for (const c of rings) {
    const r = c.r, inside = p => dist2d(p.x, p.z, c.x, c.z) < r - 0.5, i0 = out.findIndex(inside); if (i0 < 0) continue;
    let i1 = i0; while (i1 + 1 < out.length && inside(out[i1 + 1])) i1++;
    const A = out[Math.max(0, i0 - 1)], Bp = out[Math.min(out.length - 1, i1 + 1)];
    const a0 = Math.atan2(A.z - c.z, A.x - c.x); let da = Math.atan2(Bp.z - c.z, Bp.x - c.x) - a0;
    while (da >= -0.05) da -= TAU; while (da < -TAU) da += TAU;
    const n = Math.max(3, Math.ceil(Math.abs(da) * r / 4)), arc = [];
    for (let k = 0; k <= n; k++) { const a = a0 + da * k / n; arc.push({ x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r, c: 1 }); }
    out = [...out.slice(0, i0), ...arc, ...out.slice(i1 + 1)];
  }
  return out;
}
// Hvor på ruta bilen skal stoppe: ved stopplinjene der en vei møter en annen (nærmeste punkt på ruta, i riktig retning),
// og foran hver innkjøring til en rundkjøring, uansett hvilken vei bilen kommer fra
function pathStops(p) {
  const L = JUNC.lines || [], out = [], { P, cum } = p;
  for (const ln of L) {
    if (ln.give) continue;
    let best = -1, bd = 4.5, bt = 0;
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], sx = b.x - a.x, sz = b.z - a.z, l2 = sx * sx + sz * sz || 1;
      const t = clamp(((ln.x - a.x) * sx + (ln.z - a.z) * sz) / l2, 0, 1), d = dist2d(a.x + sx * t, a.z + sz * t, ln.x, ln.z);
      if (d >= bd || (sx * ln.dx + sz * ln.dz) / Math.sqrt(l2) < 0.5) continue;
      bd = d; best = i; bt = t;
    }
    if (best > 0) out.push({ d: cum[best - 1] + (cum[best] - cum[best - 1]) * bt, give: false, x: ln.x + ln.dx * 5, z: ln.z + ln.dz * 5 });
  }
  for (const R of ROADS_G()) {
    if (!R.round) continue;
    const c = R.round, rg = c.r + R.width / 2 + 0.6;
    for (let i = 1; i < P.length; i++) {
      const d0 = dist2d(P[i - 1].x, P[i - 1].z, c.x, c.z), d1 = dist2d(P[i].x, P[i].z, c.x, c.z);
      if (!(d0 > rg && d1 <= rg)) continue;
      const t = (d0 - rg) / ((d0 - d1) || 1), x = lerp(P[i - 1].x, P[i].x, t), z = lerp(P[i - 1].z, P[i].z, t);
      out.push({ d: cum[i - 1] + (cum[i] - cum[i - 1]) * t, give: true, ring: c, a: Math.atan2(z - c.z, x - c.x), x, z });
    }
  }
  out.sort((a, b) => a.d - b.d);
  return out.filter((q, i) => !i || q.d - out[i - 1].d > 6);
}
// Hvor bilen blinker: svinger i kryss (der retningen endrer seg mye nær et kryss) og ut av rundkjøringer (alltid til høyre)
const _tra = { x: 0, y: 0, z: 0 }, _trb = { x: 0, y: 0, z: 0 }, _trc = { x: 0, y: 0, z: 0 };
function pathTurns(p) {
  const out = [], L = p.L, J = JUNC.pts || [], rings = ROADS_G().filter(R => R.round).map(R => R.round);
  if (L < 30) return out;
  const onRing = q => rings.some(c => Math.abs(dist2d(q.x, q.z, c.x, c.z) - c.r) < 2.6);
  const hd = d => { pathAt(p, d + 4, _tra); pathAt(p, d - 4, _trb); return Math.atan2(_tra.x - _trb.x, _tra.z - _trb.z); };
  let last = -1e9, was = false;
  for (let d = 10; d < L - 8; d += 3) {
    pathAt(p, d, _trc); const ring = onRing(_trc);
    if (was && !ring) { out.push({ d, side: 1 }); last = d; }
    was = ring; if (ring || d - last < 18 || !J.some(j => dist2d(j.x, j.z, _trc.x, _trc.z) < 16)) continue;
    let da = hd(d + 8) - hd(d - 8); da = Math.atan2(Math.sin(da), Math.cos(da));
    if (Math.abs(da) > 0.55) { out.push({ d, side: da < 0 ? 1 : -1 }); last = d; }
  }
  return out;
}
// Er det luke? Inn i en rundkjøring: ingen bil i ringen rett før innkjøringen. Ved en stopplinje: ingen bil som kjører gjennom krysset.
function gapClear(v, S) {
  for (const o of TR.veh) {
    if (o === v || o.dwell > 0 || o.type === 'train' || o.x == null || o.v < 0.6) continue;
    if (S.ring) {
      const c = S.ring; if (Math.abs(dist2d(o.x, o.z, c.x, c.z) - c.r) > 3.4) continue;
      let da = Math.atan2(o.z - c.z, o.x - c.x) - S.a; da = ((da % TAU) + TAU) % TAU;
      if (da > 0.04 && da < 1.3) return false;
    } else if (o.path !== v.path && dist2d(o.x, o.z, S.x, S.z) < 14) return false;
  }
  return true;
}
// Tuta, av og til, når en bil har ventet lenge. Lyden blir svakere jo lenger unna kameraet bilen er.
function trafficHorn(v) {
  if (typeof carHorn !== 'function' || typeof camera === 'undefined' || TR.clock - (TR.horn || -99) < 7) return;
  const d = Math.hypot(camera.position.x - v.x, camera.position.y - hAt(v.x, v.z), camera.position.z - v.z); if (d > 260) return;
  TR.horn = TR.clock; carHorn(0.085 * (1 - d / 260), Math.random() < 0.45);
}
// Blinklys og bremselys: små lyspunkter på hjørnene av bilene
function trafficLights() {
  if (TR.lights) return TR.lights;
  const n = 720, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const cv = document.createElement('canvas'); cv.width = cv.height = 32; const c = cv.getContext('2d'), gr = c.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 32, 32);
  const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.75, sizeAttenuation: true, vertexColors: true, map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
  m.frustumCulled = false; m.renderOrder = 6; m.userData.noShadow = true; scene.add(m); TR.lights = m; return m;
}
function lotRoutes(B) {
  const key = B.id;
  if (TR.cacheV !== RV) { TR.cache.clear(); TR.cacheV = RV; }
  if (TR.cache.has(key)) return TR.cache.get(key);
  let out = null;
  if (B.conn && B.acc) {
    const rail = B.type === 'station', variants = [];
    let base = [], osm = null, beyond = [];
    if (B.acc.osm) osm = B.acc.osm;
    else {
      const c = chainRoute(B.acc.R, B.acc.k); base = c.pts; osm = c.osm;
      if (rail) {
        // Toget kjører helt fram langs plattformen
        const R = B.acc.R, S = R.samples, away = R.par && R.par.my >= B.acc.k ? -1 : 1;
        let dd = 0; for (let i = B.acc.k + away; i >= 0 && i < S.length && dd < 46; i += away) { dd += 5; beyond.push(S[i]); }
      }
    }
    const dirs = osm ? [1, -1] : [0];
    for (const dir of dirs) {
      let pts = base.slice();
      if (osm) { let t = osmTail(osm, 280, dir); if (t.length < 2) t = osmTail(osm, 280, -dir); pts = pts.concat(t); }
      pts = pts.reverse().concat(beyond);
      const last = pts[pts.length - 1]; if (!rail && last) pts.push(lotEdgePoint(B, last.x, last.z, 2));
      if (pts.length >= 2) { const p = makePathFrom(pts, rail); if (p.L > 30) variants.push(p); }
    }
    out = variants.length ? variants : null;
  }
  TR.cache.set(key, out);
  return out;
}
const gaussD = (m, c, s) => Math.exp(-0.5 * ((m - c) / s) ** 2) / (s * 2.5066);
function spawnVeh(type, B, path, inbound) {
  const M = trafficMeshes(), cap = { car: 80, bus: 16, train: 6 }[type];
  if (TR.veh.filter(v => v.type === type).length >= cap) return;
  const p = inbound ? path : (path.rev || (path.rev = revPath(path)));
  const v = { type, B, path: p, d: type === 'train' && !inbound ? TRAIN_LEN : 0, v: inbound ? (type === 'train' ? 22 : 12) : 2, inbound, dwell: 0, col: CAR_COLS[Math.floor(Math.random() * CAR_COLS.length)], base: path };
  v.roads = new Set(); if (B.acc && B.acc.R) for (let R = B.acc.R, g = 0; R && g < 40; R = R.par && R.par.R, g++) v.roads.add(R);
  TR.veh.push(v); TR.spawned[type]++;
}
function spawnTraffic(T, m, dm) {
  const now = TR.clock, lots = G.bldgs.filter(B => B.conn && !B.grand);
  const nPark = Math.max(1, G.bldgs.filter(B => B.type === 'parking' && B.conn).length);
  const guests = (T.skiPlan || 0) + (T.tourPlan || 0) + (T.sledPlan || 0) + (T.xcPlan || 0);
  for (const B of lots) {
    const rt = lotRoutes(B); if (!rt) continue;
    const pick = () => rt[Math.floor(Math.random() * rt.length)];
    const A = TR.acc[B.id] || (TR.acc[B.id] = { in: 0, out: 0, tin: 0, tout: 0 });
    if (B.type === 'parking' || B.type === 'hotel') {
      const daily = B.type === 'parking' ? Math.min(PARK_CAP, guests / nPark) / 2.3 : 25;
      A.in = Math.min(3, A.in + daily * (gaussD(m, 590, 55) + 0.08 * gaussD(m, 1010, 40)) * dm);
      A.out = Math.min(3, A.out + daily * (gaussD(m, 955, 65) + 0.08 * gaussD(m, 1230, 40)) * dm);
      if (A.in >= 1 && now - A.tin > 1.5) { spawnVeh('car', B, pick(), true); A.in -= 1; A.tin = now; }
      if (A.out >= 1 && now - A.tout > 1.5) { spawnVeh('car', B, pick(), false); A.out -= 1; A.tout = now; }
    } else if (B.type === 'busstop' || B.type === 'station') {
      const bus = B.type === 'busstop', t0 = bus ? 460 : 430, every = bus ? 20 : 40, t1 = bus ? 1090 : 1170;
      if (m < t0 || m > t1) continue;
      const slot = Math.floor((m - t0) / every);
      if (TR.slot[B.id] !== slot && now - (A.tin || 0) > (bus ? 8 : 25)) {
        TR.slot[B.id] = slot; A.tin = now;
        if (!TR.veh.some(v => v.B === B && v.type !== 'car')) spawnVeh(bus ? 'bus' : 'train', B, pick(), true);
      }
    }
  }
}
const _rqv = { x: 0, y: 0, z: 0 }, _rqf = { x: 0, y: 0, z: 0 }, _rqb = { x: 0, y: 0, z: 0 }, _rqm = new THREE.Matrix4(), _rqq = new THREE.Quaternion(), _rqe = new THREE.Euler(0, 0, 0, 'YXZ'), _rqp = new THREE.Vector3(), _rqs = new THREE.Vector3(1, 1, 1), _rqc = new THREE.Color();
function placeInst(mesh, i, path, d, half, side) {
  pathAt(path, d + half, _rqf); pathAt(path, d - half, _rqb);
  const dx = _rqf.x - _rqb.x, dz = _rqf.z - _rqb.z, l = Math.hypot(dx, dz) || 1, tx = dx / l, tz = dz / l;
  _rqe.set(-Math.atan2(_rqf.y - _rqb.y, l), Math.atan2(tx, tz), 0, 'YXZ'); _rqq.setFromEuler(_rqe);
  _rqp.set((_rqf.x + _rqb.x) / 2 - tz * side, (_rqf.y + _rqb.y) / 2, (_rqf.z + _rqb.z) / 2 + tx * side);
  _rqm.compose(_rqp, _rqq, _rqs); mesh.setMatrixAt(i, _rqm);
}
function updateTraffic(dt) {
  if (!G || !G.today || !G.roads) { if (TR.meshes) for (const k in TR.meshes) TR.meshes[k].count = 0; return; }
  const T = G.today, run = !G.paused && (mode === 'ski' || SPEEDS[speedIdx] > 0), m = minuteOf();
  if (TR.day !== T.day) { TR.day = T.day; TR.m = m; TR.slot = {}; }
  let dm = m - TR.m; if (dm < 0 || dm > 90) dm = 0; TR.m = m;
  if (!G.bldgs.some(B => B.conn && !B.grand)) { TR.veh.length = 0; if (TR.meshes) for (const k in TR.meshes) TR.meshes[k].count = 0; return; }
  if (run) TR.clock += dt;
  if (run && dm > 0) spawnTraffic(T, m, dm);
  const step = run ? dt : 0, M = trafficMeshes();
  const keep = [];
  for (const v of TR.veh) {
    if (!G.bldgs.includes(v.B)) continue;
    const L = v.path.L, vmax = v.type === 'train' ? 24 : v.type === 'bus' ? 11 : 13, acc = v.type === 'train' ? 0.7 : 2.6;
    if (v.type !== 'train') { pathAt(v.path, v.d, _rqv); v.x = _rqv.x; v.z = _rqv.z; }
    v.v0 = v.v;
    if (v.dwell > 0) {
      v.dwell -= step;
      if (v.dwell <= 0) { v.inbound = false; v.path = v.base.rev || (v.base.rev = revPath(v.base)); v.d = v.type === 'train' ? TRAIN_LEN : 0; v.v = 1.5; v.si = 0; v.hold = null; }
      keep.push(v); continue;
    }
    if (v.inbound) v.v = Math.min(vmax, Math.sqrt(2 * acc * Math.max(0, L - v.d)) + 1.2);
    else v.v = Math.min(vmax, v.v + acc * step);
    // Stopplinjer: bremse ned og stå litt (kort ved vikelinjene inn i en rundkjøring), så kjøre videre
    if (v.type !== 'train' && v.path.stops) {
      const S = v.path.stops[v.si || 0];
      if (S) {
        const ds = S.d - 2.4 - v.d;
        if (ds <= 0.25) {
          if (v.hold == null) { v.hold = S.give ? 0.3 + Math.random() * 0.4 : 0.9 + Math.random() * 0.6; v.wait = 0; }
          v.hold -= step; v.wait += step; v.v = 0;
          // Kjør når det er luke (eller etter en stund uansett, så ingen blir stående fast)
          if (v.hold <= 0 && (v.wait > 8 || gapClear(v, S))) { v.si = (v.si || 0) + 1; v.hold = null; v.v = 1.2; v.honk = false; }
          else if (v.wait > 4.5 && !v.honk && step > 0) { v.honk = true; if (Math.random() < 0.4) trafficHorn(v); }
          keep.push(v); continue;
        }
        v.v = Math.min(v.v, Math.sqrt(2 * acc * Math.max(0, ds)) + 0.6);
      }
      // Kø: hold avstand til bilen foran på samme rute
      for (const o of TR.veh) if (o !== v && o.path === v.path && o.d > v.d && o.d - v.d < 9) { v.v = Math.min(v.v, o.d - v.d < 6.5 ? 0 : o.v); }
    }
    v.d += v.v * step;
    if (v.inbound && v.d >= L - 0.5) {
      if (v.type === 'car') continue;
      v.d = L - 0.5; v.dwell = v.type === 'train' ? 20 : 12; keep.push(v); continue;
    }
    if (!v.inbound && v.d >= (v.type === 'train' ? L + TRAIN_LEN + 2 : L - 0.5)) continue;
    keep.push(v);
  }
  TR.veh = keep;
  let nc = 0, nb = 0, ncab = 0, nco = 0;
  for (const v of TR.veh) {
    if (v.type === 'car') { if (nc >= 80) continue; placeInst(M.car, nc, v.path, v.d, 1.6, 1.8); M.car.setColorAt(nc, _rqc.setRGB(v.col[0], v.col[1], v.col[2])); nc++; }
    else if (v.type === 'bus') { if (nb >= 16) continue; placeInst(M.bus, nb, v.path, v.d - 6, 4.2, 1.8); nb++; }
    else {
      for (let i = 0; i < 4; i++) {
        const dd = v.d - 11 - i * 22.6; if (dd < 2 || dd > v.path.L - 2) continue;
        if (i === 0 || i === 3) { if (ncab >= 24) continue; placeInst(M.cab, ncab, v.path, dd, 7.6, 0); if (i === 3) { M.cab.getMatrixAt(ncab, _rqm); _rqm.multiply(new THREE.Matrix4().makeRotationY(Math.PI)); M.cab.setMatrixAt(ncab, _rqm); } ncab++; }
        else { if (nco >= 36) continue; placeInst(M.coach, nco, v.path, dd, 7.6, 0); nco++; }
      }
    }
  }
  M.car.count = nc; M.bus.count = nb; M.cab.count = ncab; M.coach.count = nco;
  // Blinklys før og gjennom svinger, bremselys når bilen står eller bremser
  const LP = trafficLights(), lp = LP.geometry.attributes.position.array, lc = LP.geometry.attributes.color.array; let nl = 0;
  const put = (x, y, z, r, g, b) => { if (nl >= 720) return; lp.set([x, y, z], nl * 3); lc.set([r, g, b], nl * 3); nl++; };
  const blinkOn = (TR.clock * 1.5) % 1 < 0.55;
  for (const v of TR.veh) {
    if (v.type !== 'car' && v.type !== 'bus') continue;
    const half = v.type === 'bus' ? 5.6 : 2.15, dd = v.type === 'bus' ? v.d - 6 : v.d;
    let side = 0; if (v.path.turns) for (const t of v.path.turns) if (dd > t.d - 28 && dd < t.d + 4) { side = t.side; break; }
    const brake = v.dwell <= 0 && (v.v < 0.4 || v.v < (v.v0 || 0) - 0.02), dark = U.uNight.value > 0.3 && v.dwell <= 0;
    if (!side && !brake && !dark) continue;
    pathAt(v.path, dd + 1.6, _rqf); pathAt(v.path, dd - 1.6, _rqb);
    const dx = _rqf.x - _rqb.x, dz = _rqf.z - _rqb.z, l = Math.hypot(dx, dz) || 1, tx = dx / l, tz = dz / l, rx = -tz, rz = tx;
    const cx = (_rqf.x + _rqb.x) / 2 + rx * 1.8, cz = (_rqf.z + _rqb.z) / 2 + rz * 1.8, cy = (_rqf.y + _rqb.y) / 2 + (v.type === 'bus' ? 0.9 : 0.66), w = v.type === 'bus' ? 1.2 : 0.8;
    if (side && blinkOn) for (const f of [half, -half]) put(cx + tx * f + rx * w * side, cy, cz + tz * f + rz * w * side, 1, 0.62, 0.08);
    if (brake) for (const sd of [-1, 1]) put(cx - tx * (half + 0.05) + rx * (w - 0.2) * sd, cy, cz - tz * (half + 0.05) + rz * (w - 0.2) * sd, 1, 0.08, 0.04);
    // Om kvelden: frontlys foran og svake baklys bak
    if (dark) for (const sd of [-1, 1]) {
      put(cx + tx * (half + 0.08) + rx * (w - 0.15) * sd, cy - 0.05, cz + tz * (half + 0.08) + rz * (w - 0.15) * sd, 1, 0.95, 0.82);
      if (!brake) put(cx - tx * (half + 0.05) + rx * (w - 0.2) * sd, cy, cz - tz * (half + 0.05) + rz * (w - 0.2) * sd, 0.45, 0.04, 0.03);
    }
  }
  LP.geometry.setDrawRange(0, nl); LP.geometry.attributes.position.needsUpdate = true; LP.geometry.attributes.color.needsUpdate = true;
  for (const k in M) { M[k].instanceMatrix.needsUpdate = true; }
  if (M.car.instanceColor) M.car.instanceColor.needsUpdate = true;
}
