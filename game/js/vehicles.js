/* ================= Snøscooter, hundespann og topprestaurant ================= */
// Kjøretøy: W gir gass, S bremser, A/D styrer. Motoren tar deg opp bratte lier, hundene orker litt mindre.
Object.assign(GEAR, {
  scooter: { name: 'Snowmobile', vehicle: true, motor: 6.5, vmax: 22, turn: 1.0, grip: 1.8, conv: 0.95, fric: 1, sinkK: 0.3, powK: 0.35, tricks: false, jump: false, dirtF: 2.5, need: 'scooter' },
  dogs: { name: 'Dog sled', vehicle: true, motor: 3.3, vmax: 8.5, turn: 0.75, grip: 1.5, conv: 0.9, fric: 1, sinkK: 0.7, powK: 0.9, tricks: false, jump: false, dirtF: 4, need: 'kennel' },
});
const gearOK = k => GEAR[k] && (k === 'groomer' ? !!G && staff().groomers > 0 : !GEAR[k].need || hasBldg(GEAR[k].need));
const GEAR_NEED = { scooter: 'Build a snowmobile safari first', dogs: 'Build a dog kennel first' };

function scooterMesh() {
  const g = new THREE.Group(), red = new THREE.MeshLambertMaterial({ color: 0xC8252B }), dark = MAT.dark, black = new THREE.MeshLambertMaterial({ color: 0x15181B });
  g.add(box(0.8, 0.45, 1.5, red, 0, 0.55, 0.35));
  const hood = box(0.7, 0.3, 0.7, red, 0, 0.78, 0.95); hood.rotation.x = 0.35; g.add(hood);
  g.add(box(0.55, 0.32, 0.04, MAT.glass, 0, 1.05, 0.72));
  g.add(box(0.5, 0.18, 1.0, black, 0, 0.85, -0.35));
  g.add(box(0.55, 0.32, 1.5, dark, 0, 0.22, -0.4));
  for (const s of [-1, 1]) { g.add(box(0.12, 0.04, 1.1, MAT.metal || dark, s * 0.45, 0.04, 1.0)); g.add(box(0.04, 0.4, 0.06, dark, s * 0.45, 0.24, 0.9)); g.add(box(0.06, 0.05, 0.2, black, s * 0.36, 1.02, 0.5)); }
  g.add(box(0.72, 0.035, 0.035, dark, 0, 1.02, 0.5));
  return g;
}
// Sleden med seks huskyer foran i par
function dogSledMesh() {
  const g = new THREE.Group(), wood = MAT.wood, dark = MAT.dark, legs = [];
  for (const s of [-1, 1]) { g.add(box(0.05, 0.04, 2.4, dark, s * 0.3, 0.03, 0.8)); g.add(box(0.04, 0.95, 0.04, wood, s * 0.3, 0.5, -0.32)); }
  g.add(box(0.64, 0.05, 0.05, wood, 0, 1.0, -0.32));
  g.add(box(0.62, 0.3, 1.3, new THREE.MeshLambertMaterial({ color: 0x2F3B48 }), 0, 0.38, 0.95));
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 6.2, 4), dark); line.rotation.x = Math.PI / 2; line.position.set(0, 0.45, 4.9); g.add(line);
  const furs = [0x8A9095, 0xE8E8E4, 0x3A3530, 0xB08A60, 0xD9D9D4, 0x5A5550];
  for (let k = 0; k < 6; k++) {
    const d = new THREE.Group(), fur = new THREE.MeshLambertMaterial({ color: furs[k] });
    d.position.set(k % 2 ? -0.42 : 0.42, 0, 3.0 + Math.floor(k / 2) * 1.6);
    d.add(box(0.24, 0.26, 0.72, fur, 0, 0.5, 0)); d.add(box(0.2, 0.2, 0.28, fur, 0, 0.66, 0.44)); d.add(box(0.1, 0.08, 0.14, dark, 0, 0.62, 0.62));
    for (const e of [-1, 1]) d.add(box(0.05, 0.1, 0.04, fur, e * 0.07, 0.8, 0.4));
    const tail = box(0.06, 0.06, 0.3, fur, 0, 0.66, -0.42); tail.rotation.x = -0.8; d.add(tail);
    for (const [lx, lz] of [[0.08, 0.26], [-0.08, 0.26], [0.08, -0.26], [-0.08, -0.26]]) {
      const L = new THREE.Group(); L.position.set(lx, 0.4, lz); L.add(box(0.06, 0.38, 0.06, fur, 0, -0.19, 0)); d.add(L); legs.push({ L, ph: (lz > 0 ? 0 : Math.PI) + (lx > 0 ? 0 : 0.6) + k * 0.4 });
    }
    g.add(d);
  }
  g.userData.legs = legs;
  return g;
}
function vehicleVisual(mode) {
  if (!SKP.scooter) { SKP.scooter = scooterMesh(); SKP.dogs = dogSledMesh(); SKP.groomer = groomerModel(); for (const m of [SKP.scooter, SKP.dogs, SKP.groomer]) { m.position.y = -0.95; SKP.flipG.add(m); } }
  SKP.scooter.visible = mode === 'scooter'; SKP.dogs.visible = mode === 'dogs'; SKP.groomer.visible = mode === 'groomer';
  // Føreren sitter inne i førerhuset og synes ikke
  SKP.inner.visible = mode !== 'groomer';
}
// Hendene på styret eller handbøylen, og hundebeina som løper
function vehiclePose(mode) {
  const V = SKP.v;
  if (mode === 'groomer') {
    const u = SKP.groomer.userData; u.beacon.visible = Math.sin(U.uTime.value * 9) > 0; u.cone.material.opacity = 0.1 * U.uNight.value + 0.02;
    SKP.inner.visible = false; return;
  }
  if (mode === 'dogs') {
    const sp = sk.vel.length(), t = U.uTime.value * (3 + sp * 1.1), amp = sp > 0.5 ? clamp(sp / 5, 0.25, 0.7) : 0;
    for (const q of SKP.dogs.userData.legs) q.L.rotation.x = Math.sin(t + q.ph) * amp;
  }
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    V.S.set(s * 0.21, V.C.y - 0.05, V.C.z);
    if (mode === 'scooter') V.W.set(s * 0.36, 1.02, 0.5); else V.W.set(s * 0.28, 1.0, -0.32 + 0.05);
    ik(V.S, V.W, 0.3, 0.3, V.tmp.set(s, -0.3, -0.6), V.E);
    aim(SKP.upper[i], V.S, V.E); aim(SKP.fore[i], V.E, V.W); SKP.elbowJ[i].position.copy(V.E); SKP.hand[i].position.copy(V.W);
  }
}

/* ---------- Bygningene ---------- */
const nearTop = (x, z) => G.lifts.some(L => dist2d(x, z, L.b.x, L.b.z) < 120);

/* ---------- Kjør tråkkemaskinen selv ---------- */
// Du setter deg i en av maskinene og preparerer en løype: W kjører, A/D styrer, S bremser og rygger. Maskinen kjører
// sakte, klatrer i bratte lier og stanser mot trær og steiner i stedet for å velte. Bak fresen blir det liggende ferske
// riller i snøen (kordfløyel). Løypa deles i biter på 8 m i lengden og i filer på tvers; når halvparten er kjørt, er den
// preparert: slitasjen er borte og forholdene blir «Groomed». Svarte løyper krever vinsjmaskin (forskning).
Object.assign(GEAR, { groomer: { name: 'Groomer', vehicle: true, hidden: true, motor: 7, vmax: 6.5, hold: 9, reverse: true, engBrake: 3, turn: 0.62, grip: 3.2, conv: 0.97, fric: 1, sinkK: 0.05, powK: 0.1, tricks: false, jump: false, dirtF: 1.6, snowF: 1 } });
GEAR_NEED.groomer = 'Buy a groomer first (Operations)';
const GR = { cov: {}, w0: {}, done: {}, day: -1, P: null, prev: null, bumpT: 0, need: 0.5, seg: 8 };
const grLanes = P => Math.max(1, Math.round(P.width / 14));
function grBins(P) {
  const n = Math.max(1, Math.ceil(P.len2 / GR.seg)) * grLanes(P);
  let c = GR.cov[P.id]; if (!c || c.length !== n) c = GR.cov[P.id] = new Uint8Array(n);
  return c;
}
function grCoverage(P) { const c = GR.cov[P.id]; if (!c) return 0; let k = 0; for (let i = 0; i < c.length; i++) k += c[i]; return k / c.length; }
// Hvor i løypa et punkt ligger: lengde fra toppen (s) og sideveis fra midten (lat), samme retning som slopePoint
function grLocal(P, x, z) {
  const S = P.samples; let bi = 0, bd = 1e18;
  for (let k = 0; k < S.length; k++) { const d = (S[k].x - x) ** 2 + (S[k].z - z) ** 2; if (d < bd) { bd = d; bi = k; } }
  const a = S[Math.max(0, bi - 1)], b = S[Math.min(S.length - 1, bi + 1)], tl = Math.hypot(b.x - a.x, b.z - a.z) || 1, tx = (b.x - a.x) / tl, tz = (b.z - a.z) / tl;
  const dx = x - S[bi].x, dz = z - S[bi].z;
  return { s: S[bi].d + dx * tx + dz * tz, lat: -dx * tz + dz * tx };
}
const grCan = P => !!P && !P.bike && !(P.diff === 3 && !has('groom'));
// Nytt døgn: maskinene om natta har gjort sitt, så du starter på null
function grDay() { const d = G.days ? G.days.length : 0; if (GR.day !== d) { GR.day = d; GR.cov = {}; GR.w0 = {}; GR.done = {}; } }
function groomStart(P) {
  if (!gearOK('groomer')) { toast(GEAR_NEED.groomer, 'bad'); return; }
  if (isSummer()) { toast('There’s no snow to groom in summer.', 'bad'); return; }
  P = P || G.slopes.filter(grCan).sort((a, b) => (b.wear || 0) - (a.wear || 0))[0];
  if (!P) { toast(G.slopes.some(Q => !Q.bike) ? 'Your pistes are too steep without a winch. Research Winch grooming first.' : 'Build a piste first, then you can groom it.', 'bad'); return; }
  xcGearOff();
  if (sk.gear !== 'groomer') GR.prev = sk.gear;
  sk.gear = 'groomer'; GR.P = P; grDay();
  const a = P.samples[0], b = P.samples[Math.min(6, P.samples.length - 1)];
  enterSki(a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z), 'Groom ' + P.name);
  flash('Groom ' + P.name, 'W drives · A/D steer · S brakes and reverses · Esc to stop', 4);
  if (!grCan(P)) toast(P.bike ? 'Bike trails aren’t groomed.' : 'This black piste is too steep without a winch. Research Winch grooming first.', 'bad');
}
// Ut av maskinen: tilbake til utstyret du hadde
function groomEnd() {
  if (sk.gear !== 'groomer') return;
  sk.gear = GR.prev && GEAR[GR.prev] && !GEAR[GR.prev].hidden ? GR.prev : 'ski'; GR.prev = null;
  applyGearVisual();
}
// Hver ramme i maskinen: hvilken bit av løypa fresen står på
function groomDriveStep(dt) {
  if (sk.gear !== 'groomer' || !G.today) return;
  grDay();
  const P = sk.piste && G.slopes.includes(sk.piste) ? sk.piste : null;
  if (P) GR.P = P;
  if (!P || !sk.ground || sk.vel.length() < 0.5 || !grCan(P) || !snowOK(P)) return;
  // Fresen sitter bak på maskinen
  const fx = Math.sin(sk.psi), fz = Math.cos(sk.psi), L = grLocal(P, sk.pos.x - fx * 3.3, sk.pos.z - fz * 3.3);
  if (Math.abs(L.lat) > P.width / 2 + 1.5 || L.s < -4 || L.s > P.len2 + 4) return;
  const c = grBins(P), lanes = grLanes(P), rows = c.length / lanes;
  const si = clamp(Math.floor(L.s / GR.seg), 0, rows - 1), li = clamp(Math.floor((L.lat / P.width + 0.5) * lanes), 0, lanes - 1), k = si * lanes + li;
  if (c[k]) return;
  c[k] = 1;
  const cov = grCoverage(P);
  if (GR.w0[P.id] == null) GR.w0[P.id] = P.wear || 0;
  P.wear = Math.min(P.wear || 0, GR.w0[P.id] * Math.max(0, 1 - cov / GR.need));
  if (cov >= GR.need && !GR.done[P.id]) {
    GR.done[P.id] = true; P.groomed = true; P.wear = 0; snowNow();
    G.rep = clamp(G.rep + 0.003, 0, 1); sfx('goal');
    flash(`${P.name} is groomed!`, 'Fresh corduroy. The guests will love it', 3.5);
    toast(`You groomed ${P.name} yourself. The snow is perfect there now.`, 'good');
  }
}
// Mot trær, steiner og vegger: maskinen stanser og skyves litt ut, i stedet for å velte
function groomPush(x, z, r) {
  const p = sk.pos, v = sk.vel, dx = p.x - x, dz = p.z - z, dl = Math.hypot(dx, dz) || 1, nx = dx / dl, nz = dz / dl, vn = v.x * nx + v.z * nz;
  if (vn < 0) { v.x -= vn * nx; v.z -= vn * nz; }
  v.multiplyScalar(0.6); p.x = x + nx * r; p.z = z + nz * r;
  groomNudge('Careful with the trees!');
}
function groomBump(msg) {
  const p = sk.pos, v = sk.vel, hs = Math.hypot(v.x, v.z);
  const bx = hs > 0.05 ? v.x / hs : Math.sin(sk.psi), bz = hs > 0.05 ? v.z / hs : Math.cos(sk.psi);
  p.x -= bx * 1.2; p.z -= bz * 1.2; p.y = Math.max(p.y, hS(p.x, p.z)); v.set(0, 0, 0);
  groomNudge(msg && /sea|Splash/.test(msg) ? 'Not into the water!' : 'Bump! Back up with S');
}
function groomNudge(sub) {
  const t = U.uTime.value; if (t < GR.bumpT) return;
  GR.bumpT = t + 1.6; sfx('thud'); sk.shake = Math.max(sk.shake || 0, 0.6); flash('Bump!', sub, 1.4);
}
function groomHUD() {
  const P = GR.P; if (!P) return `<b>Groomer</b><small>Drive onto a piste to groom it</small>`;
  if (!grCan(P)) return `<b>${esc(P.name)}</b><small>${P.bike ? 'Bike trails aren’t groomed' : 'Too steep without a winch: research Winch grooming'}</small>`;
  const cov = grCoverage(P), done = GR.done[P.id], need = Math.round(GR.need * 100), pc = Math.round(cov * 100);
  const bar = `<span class="grbar" aria-hidden="true"><i style="width:${Math.min(100, pc / GR.need)}%"></i></span>`;
  const keys = cov < 0.04 && !done ? `<small class="grkeys"><span class="kbd">W</span> drive · <span class="kbd">A</span><span class="kbd">D</span> steer · <span class="kbd">S</span> brake and reverse · <span class="kbd">Esc</span> stop</small>` : '';
  return `<b>${esc(P.name)}</b><span class="num">${pc} %</span>${keys}<small>${done ? 'Groomed! Keep going, or press Esc' : `${need} % finishes it · ${grLanes(P)} ${grLanes(P) === 1 ? 'lane' : 'lanes'}`}</small>${bar}`;
}
