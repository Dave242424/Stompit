/* ================= Drift: tråkkemaskiner og skipatrulje ================= */
const GROOMER = { cost: 2.5e6, daily: 9000, km: 9, sell: 0.9e6 };
const PATROL = { daily: 2800 };
const staff = () => G.staff || (G.staff = { groomers: 1, patrol: 0 });
const groomKm = P => P.len / 1000 * P.width / 28;
// Om natta: maskinene tar de mest slitte løypene først. Svarte løyper krever vinsjmaskin.
function groomNight() {
  const St = staff(); let cap = St.groomers * GROOMER.km;
  const all = [...G.slopes, ...XCS()], order = all.slice().sort((a, b) => (b.wear || 0) + (b.from ? 0.3 : 0) - (a.wear || 0) - (a.from ? 0.3 : 0));
  let m = 0, used = 0;
  for (const P of all) { P.groomed = false; P.groomer = -1; }
  for (const P of order) {
    const c = groomKm(P);
    if (P.diff === 3 && !has('groom') || P.bike) continue;
    if (c > cap + 0.01 || !snowOK(P)) continue;
    cap -= c; used += c; P.groomed = true; P.wear = 0;
    P.groomer = m; m = (m + 1) % Math.max(1, St.groomers);
  }
  for (const P of all) if (!P.groomed) P.wear = Math.min(1, (P.wear || 0.3) + 0.1);
  G.today.groomedKm = used;
  spend(St.groomers * GROOMER.daily + used * 1500 + (teamOf('patrol').length === St.patrol ? teamPay('patrol') : St.patrol * PATROL.daily));
}
function buyGroomer() {
  if (G.money < GROOMER.cost) { toast('You can’t afford a new groomer.', 'bad'); return; }
  G.money -= GROOMER.cost; staff().groomers++;
  toast(`New groomer bought. You now have ${staff().groomers}.`, 'good'); buildGroomers(); saveLocal();
}
function sellGroomer() { const St = staff(); if (St.groomers < 1) return; St.groomers--; G.money += GROOMER.sell; toast(`Groomer sold for ${kr(GROOMER.sell)}.`); buildGroomers(); saveLocal(); }
function hirePatrol(d) { const St = staff(); St.patrol = clamp(St.patrol + d, 0, 20); teamSync(); toast(d > 0 ? `New patroller hired. The ski patrol now has ${St.patrol}.` : `The ski patrol now has ${St.patrol}.`, d > 0 ? 'good' : ''); saveLocal(); }
// Skipatruljen gjør ulykker og skred mindre alvorlige
const patrolFactor = () => { const L = teamOf('patrol'); return 1 - Math.min(0.75, L.length ? L.reduce((s, m) => s + 0.12 + 0.025 * m.skill, 0) : staff().patrol * 0.18); };
function dayInjuries(T) {
  const guests = T.skiers, d = G.days[G.days.length - 1]; if (d) d.injuries = 0;
  if (!guests) return;
  const risk = G.slopes.reduce((s, P) => s + (P.cond === 'ice' ? 0.6 : P.cond === 'moguls' ? 0.3 : 0), 0) / Math.max(1, G.slopes.length);
  const n = Math.round(guests * 0.0015 * (1 + risk * 2) * (0.6 + Math.random() * 0.8));
  if (!n) return;
  G.rep = clamp(G.rep - n * 0.002 * patrolFactor(), 0, 1);
  T.injuries = n; if (d) d.injuries = n;
  if (n < 3 && (staff().patrol || G.flags.toldInjury)) return;
  G.flags.toldInjury = true;
  toast(staff().patrol ? `${n} ${n === 1 ? 'guest' : 'guests'} got hurt today. The ski patrol took care of them.` : `${n} ${n === 1 ? 'guest' : 'guests'} got hurt today, and there was no ski patrol. Your reputation drops.`, staff().patrol ? '' : 'bad');
}

/* ---------- Tråkkemaskiner på løypene om natta ---------- */
let groomerMeshes = [];
// Egen design: rødt karosseri med hvit stripe, førerhus med store ruter og lysbjelke, belter med hjul,
// skjær foran på armer og fres med glattebrett bak. Materialene deles av alle maskinene.
let GRM_MAT = null;
function groomerModel() {
  if (!GRM_MAT) {
    const L = c => new THREE.MeshLambertMaterial({ color: c });
    GRM_MAT = { red: L(0xB3262B), redD: L(0x7E1A1F), frame: L(0x2A2E33), track: L(0x17191C), wheel: L(0x3A3F45), white: L(0xE6E8EA), roof: L(0x23272B),
      steel: L(0x9AA3AA), rubber: L(0x202326), glass: new THREE.MeshLambertMaterial({ color: 0x3A5468, emissive: 0x0A141C }), lamp: new THREE.MeshBasicMaterial({ color: 0xFFF2D0 }), tail: new THREE.MeshBasicMaterial({ color: 0xC0281E }) };
  }
  const M = GRM_MAT, g = new THREE.Group(), add = (w, h, d, m, x, y, z, rx = 0, ry = 0) => { const o = box(w, h, d, m, x, y, z); o.rotation.set(rx, ry, 0); g.add(o); return o; };
  // Beltene: gummibelte med kammer på toppen, fem hjul og drivhjul bak
  for (const s of [-1, 1]) {
    const x = s * 1.62;
    add(0.92, 0.16, 5.2, M.track, x, 0.08, 0); add(0.92, 0.16, 4.6, M.track, x, 0.98, -0.1);
    add(0.92, 0.75, 0.5, M.track, x, 0.53, 2.45, -0.5); add(0.92, 0.75, 0.5, M.track, x, 0.53, -2.55, 0.5);
    for (let k = 0; k < 9; k++) add(0.94, 0.05, 0.12, M.rubber, x, 1.08, -2.0 + k * 0.48);
    for (let k = 0; k < 5; k++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.2, 12), M.wheel); w.rotation.z = Math.PI / 2; w.position.set(x + s * 0.4, 0.5, -1.9 + k * 0.95); g.add(w); }
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.22, 10), M.steel); sp.rotation.z = Math.PI / 2; sp.position.set(x + s * 0.42, 0.62, -2.35); g.add(sp);
  }
  // Ramme og karosseri: motorpanseret foran heller litt ned mot skjæret
  add(2.3, 0.45, 4.9, M.frame, 0, 1.0, 0);
  add(2.5, 0.85, 2.0, M.red, 0, 1.62, 1.35); add(2.46, 0.3, 1.4, M.red, 0, 2.08, 1.55, 0.12);
  add(2.52, 0.12, 2.02, M.white, 0, 1.45, 1.35); add(2.6, 0.55, 2.4, M.redD, 0, 1.45, -1.25);
  add(2.3, 0.12, 0.9, M.frame, 0, 2.1, 2.3);
  // Førerhuset: rammer i rødt, store ruter rundt, mørkt tak og lysbjelke
  add(2.3, 1.45, 1.9, M.glass, 0, 2.62, -0.45); add(2.32, 0.5, 1.92, M.red, 0, 2.08, -0.45); add(2.36, 0.22, 1.96, M.red, 0, 1.95, -0.45);
  for (const s of [-1, 1]) for (const z of [-1.36, 0.46]) add(0.1, 1.45, 0.1, M.red, s * 1.15, 2.62, z);
  add(2.42, 0.16, 2.08, M.roof, 0, 3.42, -0.45); add(1.8, 0.12, 0.2, M.frame, 0, 3.56, 0.4);
  for (let k = 0; k < 4; k++) add(0.3, 0.16, 0.08, M.lamp, -0.66 + k * 0.44, 3.56, 0.52);
  for (const s of [-1, 1]) { add(0.34, 0.18, 0.06, M.lamp, s * 0.85, 1.85, 2.37); add(0.16, 0.12, 0.06, M.tail, s * 1.2, 1.55, -2.45); add(0.08, 0.3, 0.36, M.frame, s * 1.24, 2.95, 0.4); }
  // Skjæret foran: tre deler i en svak bue, med armer og hydraulikk
  for (const [x, ry] of [[0, 0], [-1.85, 0.32], [1.85, -0.32]]) add(x ? 1.35 : 2.6, 0.95, 0.12, M.steel, x, 0.62, 3.35 - (x ? 0.2 : 0), -0.18, ry);
  add(4.6, 0.14, 0.18, M.red, 0, 1.12, 3.3);
  for (const s of [-1, 1]) { add(0.14, 0.14, 1.2, M.frame, s * 0.8, 0.9, 2.75, 0.2); add(0.1, 0.1, 0.9, M.steel, s * 0.45, 1.25, 2.6, -0.45); }
  // Fresen bak og glattebrettet som lager rillene
  add(4.3, 0.55, 0.95, M.red, 0, 0.55, -3.25); add(4.34, 0.12, 0.98, M.white, 0, 0.86, -3.25);
  add(4.2, 0.05, 0.85, M.rubber, 0, 0.12, -4.0, -0.25);
  for (const s of [-1, 1]) add(0.14, 0.14, 1.0, M.frame, s * 0.9, 0.9, -2.75, -0.3);
  const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.28), new THREE.MeshBasicMaterial({ color: 0xFF9A1A }));
  beacon.position.set(0, 3.62, -0.6); g.add(beacon); g.userData.beacon = beacon;
  // Lyskjegle foran maskinen
  const cone = new THREE.Mesh(new THREE.ConeGeometry(5, 16, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xFFF0C8, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
  cone.rotation.x = -Math.PI / 2 + 0.2; cone.position.set(0, 2.2, 10.5); g.add(cone); g.userData.cone = cone;
  // Rundt 70 deler blir til én mesh per materiale: færre tegnekall når flere maskiner kjører om natta
  return mergeByMaterial(g);
}
function buildGroomers() {
  for (const m of groomerMeshes) scene.remove(m);
  groomerMeshes = [];
  const n = G ? staff().groomers : 0;
  for (let i = 0; i < n; i++) { const m = groomerModel(); m.visible = false; scene.add(m); groomerMeshes.push(m); }
}
// Hver maskin kjører sine løyper fra stengetid (21:30) til morgenen, fram og tilbake i flere drag
function updateGroomers() {
  if (!G || !G.today) return;
  if (groomerMeshes.length !== staff().groomers) buildGroomers();
  const m = minuteOf(), night = m >= 1290 || m < 450, t0 = m >= 1290 ? m - 1290 : m + 150, tl = U.uTime.value;
  groomerMeshes.forEach((M, i) => {
    const route = [...G.slopes, ...XCS()].filter(P => P.groomer === i);
    if (!night || !route.length) { M.visible = false; return; }
    // Hele natta (600 min) fordeles på løypene etter lengde
    const tot = route.reduce((s, P) => s + groomKm(P), 0) || 1;
    let f = t0 / 600 * tot, P = route[0];
    for (const Q of route) { const c = groomKm(Q); if (f <= c) { P = Q; break; } f -= c; }
    const passes = Math.max(2, Math.round(P.width / 5)), fr = clamp(f / groomKm(P), 0, 1) * passes, pass = Math.min(passes - 1, Math.floor(fr));
    const up = pass % 2 === 0, along = fr - pass, s = (up ? 1 - along : along) * P.len2;
    const lat = ((pass + 0.5) / passes - 0.5) * P.width * 0.85;
    slopePoint(P, s, lat, _p); const x = _p.x, z = _p.z;
    slopePoint(P, s + (up ? -2 : 2), lat, _p);
    M.visible = true;
    M.position.set(x, hAt(x, z) + 0.3, z);
    M.rotation.set(0, Math.atan2(_p.x - x, _p.z - z), 0);
    M.userData.beacon.visible = Math.sin(tl * 9 + i) > 0;
    M.userData.cone.material.opacity = 0.1 * U.uNight.value + 0.02;
  });
}
