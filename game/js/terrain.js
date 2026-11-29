/* ================= Terrengforming ================= */
// HM0 er det opprinnelige terrenget. Hoppbakker og bygninger er inngrep som formes oppå, og kan fjernes igjen.
let HM0 = null;
const BLDG_SIZE = { log: [12, 12], townhouse: [22, 17], inn: [20, 19], sauna: [12, 13], hall: [12, 20], craft: [13, 9], cafe: [16, 11], rental: [12, 9], parking: [64, 40], hotel: [40, 16], shop: [14, 9], range: [16, 10], cabins: [56, 36], kennel: [26, 18], scooter: [22, 14], toprest: [27, 19], busstop: [16, 7], station: [72, 24], chalet: [16, 16], nordic: [13, 13], modern: [17, 16], apart: [23, 17], grocery: [16, 14], bakery: [13, 13], apres: [19, 21] };
const PAD_BLEND = 22;
function terraBegin() { if (!HM0) HM0 = HM.slice(); }
// Rutene [i0, i1, j0, j1] et inngrep kan endre
function editBox(e) {
  const [ci, cj] = cellOf(e.cx, e.cz), n = Math.ceil(e.r / CELL) + 1;
  return [Math.max(1, ci - n), Math.min(N - 2, ci + n), Math.max(1, cj - n), Math.min(N - 2, cj + n)];
}
const boxAnd = (a, b) => b ? [Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.min(a[3], b[3])] : a;
const boxHit = (a, b) => a[0] <= b[1] && b[0] <= a[1] && a[2] <= b[3] && b[2] <= a[3];
const terraEdits = () => [...JUMPS(), ...G.bldgs, ...G.lifts.flatMap(L => L.pads || [])];
function applyEdit(e, clip) { if (e.Ht != null) applyJumpTerrain(e, clip); else if (e.st) applyStationPad(e, clip); else applyPad(e, clip); }
// Tilbake til opprinnelig terreng i området, så legges de andre inngrepene på igjen
function removeEdit(e) {
  if (!HM0) return;
  const bx = editBox(e);
  for (let i = bx[0]; i <= bx[1]; i++) for (let j = bx[2]; j <= bx[3]; j++) HM[i * N + j] = HM0[i * N + j];
  for (const o of terraEdits()) if (o !== e && boxHit(editBox(o), bx)) applyEdit(o, bx);
  refreshTerrainMesh(bx[0] - 1, bx[1] + 1, bx[2] - 1, bx[3] + 1);
}
function refreshTerrainMesh(i0, i1, j0, j1) {
  const geo = terrainMesh.geometry, pos = geo.attributes.position.array, nrm = geo.attributes.normal.array;
  i0 = Math.max(0, i0); j0 = Math.max(0, j0); i1 = Math.min(N - 1, i1); j1 = Math.min(N - 1, j1);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const k = i * N + j; pos[k * 3 + 1] = seabed(HM[k]);
    const hl = HM[i * N + Math.max(j - 1, 0)], hr = HM[i * N + Math.min(j + 1, N - 1)], hu = HM[Math.max(i - 1, 0) * N + j], hd = HM[Math.min(i + 1, N - 1) * N + j];
    const gx = (hr - hl) / (2 * CELL), gz = (hd - hu) / (2 * CELL), l = Math.hypot(gx, 1, gz);
    nrm[k * 3] = -gx / l; nrm[k * 3 + 1] = 1 / l; nrm[k * 3 + 2] = -gz / l;
  }
  geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true; geo.computeBoundingSphere();
  terrainChunkBounds(i0, i1, j0, j1);
  terrainLightDirty();
}
function restoreAllTerrain() { if (HM0) { HM.set(HM0); refreshTerrainMesh(0, N - 1, 0, N - 1); HM0 = null; } }

/* ---------- Tomter for bygninger ---------- */
// Lokale koordinater for bygningen: x og z langs veggene, rotert med B.rot
const toLocal = (B, x, z) => { const c = Math.cos(B.rot || 0), s = Math.sin(B.rot || 0), wx = x - B.x, wz = z - B.z; return [wx * c - wz * s, wx * s + wz * c]; };
const toWorld = (x, z, rot, lx, lz) => { const c = Math.cos(rot || 0), s = Math.sin(rot || 0); return [x + lx * c + lz * s, z - lx * s + lz * c]; };
function padFrame(B) { const [w, d] = BLDG_SIZE[B.type]; B.pw = w; B.pd = d; B.cx = B.x; B.cz = B.z; B.r = Math.hypot(w, d) / 2 + PAD_BLEND + 4; }
// Høyden tomta skal planeres til (median av terrenget under), og hvor mye som må graves og fylles
function padFit(type, x, z, rot) {
  const [w, d] = BLDG_SIZE[type], hs = [];
  for (let a = -0.5; a <= 0.5001; a += 0.125) for (let b = -0.5; b <= 0.5001; b += 0.125) { const [px, pz] = toWorld(x, z, rot, a * w, b * d); hs.push(hAt(px, pz)); }
  hs.sort((p, q) => p - q);
  const base = hs[Math.floor(hs.length / 2)];
  let cut = 0, fill = 0, earth = 0;
  for (const h of hs) { cut = Math.max(cut, h - base); fill = Math.max(fill, base - h); earth += Math.abs(h - base); }
  return { base, cut, fill, cost: Math.round(earth / hs.length * (w + 8) * (d + 8) * 140 / 1000) * 1000 };
}
function applyPad(B, clip) {
  terraBegin(); padFrame(B);
  const bx = boxAnd(editBox(B), clip), hw = B.pw / 2 + 3, hd = B.pd / 2 + 3;
  for (let i = bx[0]; i <= bx[1]; i++) for (let j = bx[2]; j <= bx[3]; j++) {
    const k = i * N + j, [lx, lz] = toLocal(B, j * CELL - HALF, i * CELL - HALF);
    const e = Math.hypot(Math.max(Math.abs(lx) - hw, 0), Math.max(Math.abs(lz) - hd, 0)), b = smooth(PAD_BLEND, 0, e);
    if (b > 0) HM[k] = lerp(HM[k], B.base, b);
  }
  if (!clip) refreshTerrainMesh(bx[0] - 1, bx[1] + 1, bx[2] - 1, bx[3] + 1);
}
/* ---------- Tomter for heisstasjonene ---------- */
// Rundt hver stasjon planeres bakken til høyden midt i stasjonen, med en jevn skråning ut til terrenget,
// så fundamentet ikke stikker ut av en skråning og hyttene står på flat mark. Gjelder heiser du bygger selv.
function liftPadExt(L, top) {
  const s = LIFT_TYPES[L.type].side;
  return L.type === 'tram' ? [-7, 7, -13.6, 5.4] : top ? [-(s + 3.2), s + 6.9, -7.2, 9.5] : [-(s + 10.6), s + 6.9, -13.2, 9.5];
}
function liftPads(L) {
  const ang = Math.atan2(L.b.x - L.a.x, L.b.z - L.a.z);
  return [[L.a, 0], [L.b, 1]].map(([p, top]) => {
    const [x0, x1, z0, z1] = liftPadExt(L, top), rot = ang + (top ? Math.PI : 0), pw = x1 - x0, pd = z1 - z0;
    const [wx, wz] = toWorld(p.x, p.z, rot, (x0 + x1) / 2, (z0 + z1) / 2);
    return { st: true, L, x: wx, z: wz, cx: wx, cz: wz, rot, pw, pd, base: hAt(p.x, p.z), r: Math.hypot(pw, pd) / 2 + PAD_BLEND + 4 };
  });
}
function applyStationPad(e, clip) {
  terraBegin();
  const bx = boxAnd(editBox(e), clip), hw = e.pw / 2 + 1.5, hd = e.pd / 2 + 1.5;
  for (let i = bx[0]; i <= bx[1]; i++) for (let j = bx[2]; j <= bx[3]; j++) {
    const k = i * N + j, [lx, lz] = toLocal(e, j * CELL - HALF, i * CELL - HALF);
    const d = Math.hypot(Math.max(Math.abs(lx) - hw, 0), Math.max(Math.abs(lz) - hd, 0)), b = smooth(PAD_BLEND, 0, d);
    if (b > 0) HM[k] = lerp(HM[k], e.base, b);
  }
  if (!clip) refreshTerrainMesh(bx[0] - 1, bx[1] + 1, bx[2] - 1, bx[3] + 1);
}
// Løyper og veier i nærheten tegnes på nytt etter at bakken er endret
function refreshNearEdits(es) {
  if (!es || !es.length || !G) return;
  const near = (q) => es.some(e => dist2d(q.x, q.z, e.cx, e.cz) < e.r);
  for (const P of G.slopes) if (P.mesh && P.samples.some(near)) { removeMesh(P); buildSlopeMesh(P); }
  if (typeof ROADS_G === 'function' && ROADS_G().some(R => R.samples && R.samples.some(near)) && typeof paintRoads === 'function') paintRoads();
}
function addLiftPads(L) {
  L.pads = liftPads(L);
  for (const e of L.pads) {
    applyStationPad(e);
    const bx = editBox(e);
    for (const o of terraEdits()) if (o !== e && (!o.st || o.L !== L) && boxHit(editBox(o), bx)) applyEdit(o, bx);
    refreshTerrainMesh(bx[0] - 1, bx[1] + 1, bx[2] - 1, bx[3] + 1);
  }
}
function removeLiftPads(L) {
  const es = L.pads || []; L.pads = null;
  for (const e of es) removeEdit(e);
  refreshNearEdits(es);
}
function bldgClearsTrees(B) {
  const [ci, cj] = cellOf(B.x, B.z), r = Math.hypot(B.pw, B.pd) / 2 + 8, n = Math.ceil(r / CELL) + 1;
  for (let i = Math.max(0, ci - n); i <= Math.min(N - 1, ci + n); i++) for (let j = Math.max(0, cj - n); j <= Math.min(N - 1, cj + n); j++)
    if (dist2d(j * CELL - HALF, i * CELL - HALF, B.x, B.z) <= r) CLEAR[i * N + j] = 255;
}
