/* ================= Folk i bakken ================= */
// Skiløpere med kropp, ski og staver som kjører nedover og lener seg inn i svingene. I anlegget ditt blir gjestene nær
// deg tegnet slik (de lenger unna er enkle figurer), og i turløypene i «Runs» kjører andre skiløpere sammen med deg.
const SLOPER_MAX = 28;
let sloperCrowd = null;
const SLOPER_JACKETS = ['#D12A2F', '#1E5BD0', '#13212B', '#F0B94C', '#1F6E5A', '#A8237E', '#F2F4F6', '#F07A2A', '#2FA3C9', '#7A3FB0', '#5BE3A0', '#E5484D'];
function sloperInit() {
  if (sloperCrowd) return sloperCrowd;
  sloperCrowd = makeCrowd(SLOPER_MAX, ['torso', 'head', 'hat', 'upper', 'fore', 'thigh', 'shin', 'boot', 'ski', 'pole'], scene);
  const r = mulberry32(4242);
  for (let i = 0; i < SLOPER_MAX; i++) { const col = { jacket: SLOPER_JACKETS[i % SLOPER_JACKETS.length], pants: r() < 0.5 ? '#1B2530' : r() < 0.5 ? '#3A4A5A' : '#22324A', hat: SPECT_HATS[Math.floor(r() * SPECT_HATS.length)], skin: SPECT_SKIN[Math.floor(r() * SPECT_SKIN.length)], ski: ['#D12A2F', '#F2F4F6', '#13212B', '#1E5BD0', '#F0B94C'][i % 5] }; SLOPER_COLS[i] = col; crowdColors(sloperCrowd, i, col); }
  crowdFlush(sloperCrowd, true);
  return sloperCrowd;
}
// list: [{ x, y, z, hd (retning), lean, crouch, col (indeks) }]. Tegner dem og skjuler resten av plassene.
function drawSlopers(list) {
  const C = sloperInit(), R = C.rig, n = Math.min(list.length, SLOPER_MAX);
  // De nærmeste får Kropp 2.0 (se under). Resten tegnes som enkle figurer.
  const nb = nearPick(list, n);
  for (let i = 0; i < n; i++) {
    const a = list[i], k = nb.indexOf(i);
    R.root.position.set(a.x, a.y, a.z); R.root.rotation.set(0, a.hd, a.roll || 0);
    figPose(R, 'ski', 0, { lean: a.lean, crouch: a.crouch || 0, len: 1.7, pole: 1.25 });
    crowdWrite(C, i, k >= 0 ? NEAR_HIDE : null);
    if (k >= 0) poseNear(nearBody(k), R, i);
  }
  for (let k = 0; k < NEAR_BODIES.length; k++) if (NEAR_BODIES[k]) NEAR_BODIES[k].root.visible = k < nb.length;
  for (let i = n; i < SLOPER_MAX; i++) for (const k in C.m) { const per = k === 'upper' || k === 'fore' || k === 'thigh' || k === 'shin' || k === 'boot' || k === 'ski' || k === 'pole' ? 2 : 1; for (let s = 0; s < per; s++) C.m[k].setMatrixAt(i * per + s, FIG_ZERO); }
  crowdFlush(C);
  C.g.visible = n > 0;
}
/* ---------- Kropp 2.0 for de nærmeste ---------- */
// De nærmeste skiløperne får den samme kroppen som deg: sammenhengende klær med ledd som holder formen, og hode med
// hjelm, briller og ansikt. Kroppen følger den samme riggen som figurene (så bevegelsene er de samme), mens skiene,
// støvlene og stavene fortsatt tegnes sammen med de andre. Hvor mange det er plass til, følger grafikkvalget.
const SLOPER_COLS = [], NEAR_BODIES = [], NEAR_MAX = { low: 1, medium: 4, high: 5, ultra: 6 }, NEAR_DIST = 45;
const NEAR_HIDE = { torso: 1, head: 1, hat: 1, upper: 1, fore: 1, thigh: 1, shin: 1 };
function nearPick(list, n) {
  const max = NEAR_MAX[typeof gfxLevel !== 'undefined' ? gfxLevel : 'low'] || 0; if (!max) return [];
  const c = camera.position, d = [];
  for (let i = 0; i < n; i++) { const a = list[i], q = (a.x - c.x) ** 2 + (a.y - c.y) ** 2 + (a.z - c.z) ** 2; if (q < NEAR_DIST * NEAR_DIST) d.push([q, i]); }
  return d.sort((a, b) => a[0] - b[0]).slice(0, max).map(e => e[1]);
}
function nearBody(k) {
  if (NEAR_BODIES[k]) return NEAR_BODIES[k];
  const root = new THREE.Group(), inner = new THREE.Group(); root.add(inner); scene.add(root);
  const M = c => new THREE.MeshLambertMaterial({ color: c }), O = () => new THREE.Object3D(), two = () => [O(), O()];
  const mats = { jacket: M(0x1E5BD0), band: M(0x13212B), pants: M(0x1B2530), helm: M(0x13212B), glove: M(0x15181B), skin: M(0xD9B08C),
    goggle: new THREE.MeshLambertMaterial({ color: 0xF0B94C, emissive: 0x5A3A06 }) };
  dustHook(mats.helm);
  const parts = { thigh: two(), shin: two(), kneeJ: two(), upper: two(), fore: two(), elbowJ: two(), hand: two(), torso: O(), stripe: O(), head: buildHead(mats), boot: two() };
  for (const key of ['thigh', 'shin', 'kneeJ', 'upper', 'fore', 'elbowJ', 'hand']) parts[key].forEach(o => inner.add(o));
  inner.add(parts.torso, parts.stripe, parts.head);
  const S = buildBody(inner, parts, mats); S.root = root;
  return (NEAR_BODIES[k] = { root, inner, parts, S, mats, col: -1 });
}
const _nq = new THREE.Quaternion(), _nv = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(() => new THREE.Vector3()), _nt = new THREE.Vector3(), _nu = new THREE.Vector3();
function poseNear(B, R, slot) {
  if (B.col !== slot) {
    // Fargene til personen på denne plassen
    const c = SLOPER_COLS[slot] || {}; B.col = slot;
    B.mats.jacket.color.set(c.jacket || '#1E5BD0'); B.mats.pants.color.set(c.pants || '#1B2530'); B.mats.helm.color.set(c.hat || '#13212B'); B.mats.skin.color.set(c.skin || '#D9B08C');
    B.mats.band.color.set(c.pants || '#13212B').multiplyScalar(0.7);
    // Ulike snitt og mønstre, så folk i bakken ikke ser like ut
    const h = hash2(slot * 13 + 5, 91), st = Object.keys(OUTFITS), pt = Object.keys(PATTERNS);
    if (h > 0.55) B.mats.band.color.set(c.hat || '#F2F4F6');
    bodyStyle(B.S, st[Math.floor(hash2(slot * 7 + 1, 33) * st.length) % st.length], h > 0.45 ? pt[1 + Math.floor(hash2(slot, 57) * (pt.length - 1)) % (pt.length - 1)] : 'none');
  }
  B.root.visible = true;
  B.root.position.copy(R.root.position); B.root.quaternion.copy(R.root.quaternion); B.root.updateMatrixWorld(true);
  const L = (o, v) => B.root.worldToLocal(o.getWorldPosition(v)), P = B.parts, v = _nv;
  const pel = L(R.pelvis, v[0]);
  for (let i = 0; i < 2; i++) {
    const H = L(R.hip[i], v[1 + i * 5]), K = L(R.knee[i], v[2 + i * 5]), A = L(R.ankle[i], v[3 + i * 5]), Sh = L(R.sh[i], v[4 + i * 5]), E = L(R.el[i], v[5 + i * 5]);
    aim(P.thigh[i], H, K); aim(P.shin[i], K, A); P.kneeJ[i].position.copy(K);
    const W = L(R.hand[i], _nt);
    aim(P.upper[i], Sh, E); aim(P.fore[i], E, W); P.elbowJ[i].position.copy(E); P.hand[i].position.copy(W);
  }
  // Overkroppen fra bekkenet mot midt mellom skuldrene, og hodet på halsen over
  _nu.copy(v[4]).add(v[9]).multiplyScalar(0.5).sub(pel).normalize();
  _nt.copy(pel).addScaledVector(_nu, 0.56); aim(P.torso, pel, _nt); P.stripe.position.copy(pel).lerp(_nt, 0.5);
  P.head.position.copy(pel).addScaledVector(_nu, 0.795);
  R.head.getWorldQuaternion(_nq); P.head.quaternion.copy(B.root.quaternion).invert().multiply(_nq);
}
function hideSlopers() { if (sloperCrowd && sloperCrowd.g.visible) drawSlopers([]); }

/* ---------- Turløpere i «Runs» ---------- */
// Skiløpere som svinger seg ned løypa i eget tempo og starter på toppen igjen når de kommer ned
function makeCruisers(P, n) {
  const r = mulberry32(P.samples.length * 13 + n);
  // De fleste starter et stykke foran deg, noen litt bak: da har du alltid folk rundt deg
  return Array.from({ length: n }, (_, i) => ({ s: 25 + (i / n) * 230 + r() * 15, v: 5.5 + r() * 6.5, lam: 22 + r() * 22, amp: P.width * (0.12 + r() * 0.22), c: (r() - 0.5) * P.width * 0.4, ph: r() * TAU, col: i, lean: 0, r }));
}
// Hvor langt ned i løypa du er (nærmeste punkt i løypa, søkt rundt forrige treff)
function slopeS(P, x, z, C) {
  const S = P.samples; let k0 = C.sK || 0, best = 1e18, bk = k0;
  for (let k = Math.max(0, k0 - 20); k < Math.min(S.length, k0 + 40); k++) { const d = (S[k].x - x) ** 2 + (S[k].z - z) ** 2; if (d < best) { best = d; bk = k; } }
  C.sK = bk; return S[bk].d;
}
function stepCruisers(C, dt) {
  const P = C.P, L = P.len2, out = [], me = slopeS(P, sk.pos.x, sk.pos.z, C);
  for (const a of C.cruisers) {
    a.s += a.v * dt;
    // Holder dem i et vindu rundt deg: de du kjører fra, dukker opp igjen lenger nede, og noen kommer bakfra
    if (a.s < me - 120 || a.s > L - 15) a.s = Math.min(L - 40, me + 120 + a.r() * 140);
    else if (a.s > me + 400 && me > 90) a.s = me - 30 - a.r() * 40;
    const w = a.s / a.lam * TAU + a.ph, lat = clamp(a.c + Math.sin(w) * a.amp, -P.width * 0.44, P.width * 0.44);
    const F = slopeFrame(P, a.s, lat), y = pisteY(F.x, F.z) - 0.02;
    // Retningen langs løypa pluss svingen, og lening etter hvor krapt de svinger og hvor fort de kjører
    const dl = Math.cos(w) * a.amp * TAU / a.lam, hd = Math.atan2(F.tx + F.nx * dl, F.tz + F.nz * dl);
    a.lean = lerp(a.lean, clamp(-Math.sin(w) * a.amp * (TAU / a.lam) ** 2 * a.v * a.v / 9.81 * 0.5, -0.8, 0.8), 1 - Math.exp(-6 * dt));
    // Ikke kjør gjennom spilleren: skyv dem litt til siden
    const dx = F.x - sk.pos.x, dz = F.z - sk.pos.z, d = Math.hypot(dx, dz);
    const px = d < 4 && d > 0.01 ? F.x + dx / d * (4 - d) : F.x, pz = d < 4 && d > 0.01 ? F.z + dz / d * (4 - d) : F.z;
    a.x = px; a.z = pz;
    if (Math.hypot(px - camera.position.x, pz - camera.position.z) < 260) out.push({ x: px, y, z: pz, hd, lean: a.lean, crouch: a.v > 11 ? 0.4 : 0.1 });
  }
  return out;
}
// Hver ramme på ski: turløperne i løypa, eller gjestene nær deg i anlegget
// Pusten damper i kulda (oftere jo hardere du jobber), og snøen på klærne kommer og går
const _brv = new THREE.Vector3();
function stepBreathDust(dt) {
  if (!sk.model || !SKP.head) return;
  const T = G && G.today && G.today.weather, cold = T ? T.temp < 3 : true, sp = sk.vel.length();
  sk.breathT = (sk.breathT || 0) - dt;
  if (cold && sk.breathT <= 0 && sk.crash <= 0 && sk.model.visible && sk.cam !== 'first') {
    sk.breathT = clamp(3.2 - sp * 0.07 - (sk.stamina != null ? (1 - sk.stamina) * 1.2 : 0), 1.4, 3.4) * (0.85 + Math.random() * 0.3);
    SKP.head.getWorldPosition(_brv);
    const fx = Math.sin(sk.psi), fz = Math.cos(sk.psi);
    for (let k = 0; k < 5; k++) emitSpray(_brv.x + fx * 0.16, _brv.y - 0.06, _brv.z + fz * 0.16, sk.vel.x * 0.85 + fx * 0.5, 0.18, sk.vel.z * 0.85 + fz * 0.5, 0.12, 1.3, 0.16, 1);
  }
  // Fall: en god dæsj snø. I pudder: litt hele tida. Ellers faller den av igjen.
  if (sk.crash > 0 && !sk.dustHit) { sk.dust = Math.min(1, (sk.dust || 0) + 0.55); sk.dustHit = true; }
  if (sk.crash <= 0) sk.dustHit = false;
  if (sk.powder && sp > 4) sk.dust = Math.min(0.7, (sk.dust || 0) + dt * 0.02 * sp / 8);
  sk.dust = Math.max(0, (sk.dust || 0) - dt * (sk.powder ? 0.004 : 0.014));
  DUST_U.value = sk.dust;
}
function peopleFrame(dt) {
  stepBreathDust(dt);
  const C = sk.comp;
  if (C && C.cruisers) { drawSlopers(stepCruisers(C, dt)); return; }
  // Stomp Mountain: folk i alle løypene og dyr som dukker opp (mountain.js)
  if (!C && PLAY && PLAY.id === 'mountain' && typeof MTN !== 'undefined' && MTN.built && MTN.built.G === G && ML.sk.length) { drawSlopers(mtnLifeStep(dt)); return; }
  if (PEOPLE_NEAR.length) { drawSlopers(PEOPLE_NEAR); return; }
  hideSlopers();
}
// Gjestene nær deg i anlegget fylles inn av updateAgentsVis
const PEOPLE_NEAR = [];

/* ---------- Gjestene i bakken lever ---------- */
// Når du står på ski: gjestene svinger unna når du kommer, tar en pause i kanten av løypa, faller av og til,
// roper når du suser tett forbi, og kolliderer dere, faller begge. Blir gjesten skadet, kommer skipatruljen
// ned løypa, tar seg av hen en stund og følger hen ned.
const SL = { patrol: [], t: 0 };
const SL_SAY = ['Hey!', 'Watch out!', 'Slow down!', 'Whoa, close one!', 'Easy there!'];
function skierLife(a, dt) {
  const P = a.P; if (!P || !P.samples) return;
  if (a.hold > 0) { a.hold -= dt; a.s = a.holdS; if (a.hold <= 0) { a.fall = 0; a.stop = 0; a.avT = 0; } }
  else if (a.hurt) a.s = a.holdS;
  else if (a.s > 20 && a.s < P.len2 - 30) {
    if (Math.random() < dt * 0.0018) { a.fall = Math.random() < 0.5 ? -1 : 1; a.hold = 3 + Math.random() * 2.5; a.holdS = a.s; }
    else if (Math.random() < dt * 0.005) { a.stop = 1; a.hold = 6 + Math.random() * 9; a.holdS = a.s; a.avT = (a.lat >= 0 ? 1 : -1) * 0.55; }
  }
  const dx = a.x - sk.pos.x, dz = a.z - sk.pos.z, dd = Math.hypot(dx, dz), sp = sk.vel.length();
  // Unna for deg: legger seg over til den andre siden av løypa når du kommer nær i fart
  if (dd < 16 && sp > 3 && !a.stop && !a.fall) { const F = slopeFrame(P, a.s, 0), side = dx * F.nx + dz * F.nz >= 0 ? 1 : -1; a.avT = side * 0.5; }
  else if (!a.stop) a.avT = 0;
  a.av = lerp(a.av || 0, a.avT || 0, 1 - Math.exp(-2.5 * dt));
  if (sk.crash > 0 || sk.ride || !sk.ground || mode !== 'ski') return;
  // Kollisjon: begge går over ende, og av og til blir gjesten skadet
  if (dd < 1.25 && sp > 5 && !a.fall) {
    a.fall = dx >= 0 ? 1 : -1; a.hold = 7; a.holdS = a.s; a.say = 'Ouch!'; a.sayUntil = performance.now() + 2600;
    if (Math.random() < 0.35) { a.hurt = true; a.hold = 0; patrolCall(a); }
    crash('Crashed into another skier!', a.hurt ? 'They’re hurt. The ski patrol is on its way' : 'Give others room on the piste');
    return;
  }
  // Like forbi i stor fart: de roper etter deg, og det er et nesten-treff i flow-kjeden
  if (dd < 3.2 && sp > 9 && !a.fall) flowNear(a, 'skier', 100);
  if (dd < 3.6 && sp > 9 && !(a.sayUntil > performance.now()) && !(a.shoutT > performance.now())) { a.say = SL_SAY[Math.floor(Math.random() * SL_SAY.length)]; a.sayUntil = performance.now() + 2200; a.shoutT = performance.now() + 9000; }
}
function patrolCall(a) {
  SL.patrol.push({ a, s: Math.max(0, a.holdS - 80), lat: (a.lat || 0) * a.P.width * 0.4 + 1.6, phase: 'go', t: 0, x: 0, y: 0, z: 0, hd: 0 });
  if (typeof sfx === 'function') sfx('whistle');
}
// Patruljen: kjører ned til den skadde, kneler hos hen, og så forsvinner begge ned løypa
function patrolFrame(dt) {
  SL.patrol = SL.patrol.filter(q => {
    const a = q.a, P = a.P; if (a.dead || !P) return false;
    if (q.phase === 'go') { q.s += 7.5 * dt; if (q.s >= a.holdS - 2.5) { q.s = a.holdS - 2.5; q.phase = 'help'; q.t = 0; } }
    else if (q.phase === 'help') { q.t += dt; if (q.t > 9) { a.hurt = false; a.fall = 0; a.hold = 0; leave(a, -0.06); if (mode === 'ski') flash('The ski patrol is taking them down', 'Thanks for waiting', 1.6); return false; } }
    const F = slopeFrame(P, q.s, q.lat); q.x = F.x; q.z = F.z; q.y = pisteY(F.x, F.z) - 0.02; q.hd = q.phase === 'go' ? Math.atan2(F.tx, F.tz) : Math.atan2(a.x - q.x, a.z - q.z);
    return true;
  });
}
