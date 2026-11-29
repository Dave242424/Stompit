/* ================= Wingsuit ================= */
// Løft og luftmotstand per kilo: rolig glid i ca. 45 m/s med glidetall 2,6
const WKL = 0.00452, WKD = 0.00174;
const _wq = new THREE.Quaternion(), _wq2 = new THREE.Quaternion(), _wv = new THREE.Vector3(), _wu = new THREE.Vector3(), _ws = new THREE.Vector3();
const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0);
const wingPeaks = () => (META.peaks || []).filter(pk => hAt(pk.x, pk.z) >= 250 && inMap(pk.x, pk.z, 300)).sort((a, b) => hAt(b.x, b.z) - hAt(a.x, a.z)).slice(0, 8);
function wingMeshes() {
  if (SKP.wingMesh) return;
  // Duken mellom armer og kropp, og mellom beina (i kroppens koordinater når den står)
  const P = [], tri = (a, b, c) => P.push(...a, ...b, ...c);
  for (const s of [-1, 1]) { tri([s * 0.2, 1.47, -0.03], [s * 0.86, 1.46, -0.03], [s * 0.12, 0.95, -0.06]); tri([s * 0.86, 1.46, -0.03], [s * 0.5, 1.1, -0.05], [s * 0.12, 0.95, -0.06]); }
  tri([0.1, 0.93, -0.06], [-0.1, 0.93, -0.06], [-0.3, 0.17, 0]); tri([0.1, 0.93, -0.06], [-0.3, 0.17, 0], [0.3, 0.17, 0]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  SKP.wingMesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xA8237E, side: THREE.DoubleSide }));
  SKP.inner.add(SKP.wingMesh);
  // Fallskjermen: en buet duk med celler og liner ned til seleselen
  const cg = new THREE.Group(), cells = 9, span = 8, chord = 2.8;
  for (let i = 0; i < cells; i++) {
    const a0 = (i / cells - 0.5) * 1.2, a1 = ((i + 1) / cells - 0.5) * 1.2, x0 = Math.sin(a0) * span / 1.2, x1 = Math.sin(a1) * span / 1.2;
    const y0 = Math.cos(a0) * 2 - 2, y1 = Math.cos(a1) * 2 - 2;
    const cell = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(x1 - x0, y1 - y0), 0.35, chord), new THREE.MeshLambertMaterial({ color: i % 2 ? 0xF0B94C : 0xD12A2F }));
    cell.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); cell.rotation.z = Math.atan2(y1 - y0, x1 - x0); cg.add(cell);
  }
  const lp = [];
  for (const s of [-1, 1]) for (const f of [0.15, 0.5, 0.85]) { const a = s * 0.6 * f, x = Math.sin(a) * span / 1.2, y = Math.cos(a) * 2 - 2; for (const z of [-1, 1]) lp.push(x, y - 0.17, z * chord * 0.35, s * 0.2, -6.4, 0); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  cg.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2B3238 })));
  cg.position.y = 8; cg.visible = false;
  SKP.canopy = cg; sk.model.add(cg);
}
function startWingsuit(pk) {
  const h0 = hAt(pk.x, pk.z), psi = downhillPsi(pk.x, pk.z);
  enterSki(pk.x, pk.z, psi, 'Wingsuit from ' + pk.name);
  sk.wing = { pk, phase: 'exit', t: 0, bank: 0, prox: 0, maxSp: 0, dist: 0, startH: h0, chuteT: 0, lastX: pk.x, lastZ: pk.z, proxMsg: 0 };
  wingMeshes(); applyGearVisual();
  // Helikopteret slipper deg 150 m over toppen, med nesa ut over den bratteste siden
  sk.pos.set(pk.x, h0 + 150, pk.z);
  sk.vel.set(Math.sin(psi) * 22, -6, Math.cos(psi) * 22);
  sk.ground = false; sk.psi = psi;
  showHeli(pk.x, h0 + 158, pk.z, psi);
  flash('Wingsuit!', `Above ${pk.name} · A/D banks · W dives · S flattens out · space for the parachute`, 3);
  sfx('jump');
}
function endWing() { sk.wing = null; if (SKP.canopy) SKP.canopy.visible = false; if (SKP.wingMesh) SKP.wingMesh.visible = false; if (heli) heli.visible = false; }
// Et enkelt helikopter som henger igjen der du hoppet ut
let heli = null;
function showHeli(x, y, z, psi) {
  if (!heli) {
    heli = new THREE.Group();
    const red = new THREE.MeshLambertMaterial({ color: 0xC8252B }), dark = MAT.dark;
    heli.add(box(2.2, 2.2, 4.4, red, 0, 0, 0)); heli.add(box(2.24, 1, 1.6, MAT.glass, 0, 0.3, 1.6));
    heli.add(box(0.5, 0.6, 5, red, 0, 0.5, -4.4)); heli.add(box(0.1, 1.6, 0.8, red, 0, 1.1, -6.8));
    for (const s of [-1, 1]) heli.add(box(0.12, 0.12, 4.2, dark, s * 1.3, -1.6, 0.2));
    heli.add(box(0.3, 0.6, 0.3, dark, 0, 1.4, 0));
    const rotor = box(11, 0.06, 0.4, dark, 0, 1.75, 0); heli.add(rotor); heli.userData.rotor = rotor;
    scene.add(heli);
  }
  heli.visible = true; heli.position.set(x, y, z); heli.rotation.y = psi;
}
const groundY = (x, z) => Math.max(hAt(x, z), 0);
function wingStep(dt) {
  const W = sk.wing, v = sk.vel, p = sk.pos;
  const left = keys.has('KeyA') || keys.has('ArrowLeft') || touchKeys.has('left'), right = keys.has('KeyD') || keys.has('ArrowRight') || touchKeys.has('right');
  const dive = keys.has('KeyW') || keys.has('ArrowUp') || touchKeys.has('tuck'), flare = keys.has('KeyS') || keys.has('ArrowDown') || touchKeys.has('brake');
  const steer = (left ? 1 : 0) - (right ? 1 : 0), sp = v.length();
  W.t += dt;
  if (W.phase === 'exit' || W.phase === 'fly') {
    if (W.phase === 'exit' && W.t > 0.5) W.phase = 'fly';
    const open = 0.35 + 0.65 * smooth(0, 1.4, W.t);
    W.bank = lerp(W.bank, -steer * 0.95, 1 - Math.exp(-3 * dt));
    let kL = WKL * (1 - 0.45 * (dive ? 1 : 0) + 0.3 * (flare ? 1 : 0)) * open, kD = WKD * (1 - 0.15 * (dive ? 1 : 0) + 0.7 * (flare ? 1 : 0)) * (0.6 + 0.4 * open);
    if (sp < 17) kL *= 1 - 0.6 * smooth(17, 11, sp);
    W.stall = sp < 13;
    // Løftet står vinkelrett på farten og vippes med krengningen
    _wv.copy(v).divideScalar(sp || 1);
    _wu.set(0, 1, 0).addScaledVector(_wv, -_wv.y); if (_wu.lengthSq() < 1e-4) _wu.set(0, 0, 1); _wu.normalize();
    _ws.crossVectors(_wv, _wu);
    const lx = _wu.x * Math.cos(W.bank) + _ws.x * Math.sin(W.bank), ly = _wu.y * Math.cos(W.bank) + _ws.y * Math.sin(W.bank), lz = _wu.z * Math.cos(W.bank) + _ws.z * Math.sin(W.bank);
    const L = kL * sp * sp, D = kD * sp * sp;
    v.x += (lx * L - _wv.x * D) * dt; v.y += (-9.81 + ly * L - _wv.y * D) * dt; v.z += (lz * L - _wv.z * D) * dt;
    if (keys.has('Space') || touchKeys.has('jump')) wingChute();
  } else if (W.phase === 'canopy') {
    W.chuteT += dt;
    const o = smooth(0, 1.4, W.chuteT);
    sk.psi += steer * 0.8 * dt * o;
    const fwd = flare ? 4 : 9, vy = flare ? -3 : -4.6;
    const k = 1 - Math.exp(-(0.4 + o * 2.6) * dt);
    v.x = lerp(v.x, Math.sin(sk.psi) * fwd, k); v.z = lerp(v.z, Math.cos(sk.psi) * fwd, k); v.y = lerp(v.y, vy, k);
    if (!o) v.y -= 9.81 * dt;
  } else return;
  p.addScaledVector(v, dt);
  W.dist += dist2d(p.x, p.z, W.lastX, W.lastZ); W.lastX = p.x; W.lastZ = p.z;
  if (W.phase !== 'canopy') sk.psi = Math.atan2(v.x, v.z);
  W.maxSp = Math.max(W.maxSp, sp);
  if (!inMap(p.x, p.z, 40)) { p.x = clamp(p.x, -HALF + 41, HALF - 41); p.z = clamp(p.z, -HALF + 41, HALF - 41); if (W.phase !== 'canopy') { flash('The map ends here', 'The parachute deploys', 1.2); wingChute(); } }
  const gy = groundY(p.x, p.z), agl = p.y - gy;
  // Nærflyging gir poeng: jo nærmere bakken og jo fortere, jo mer
  if (W.phase === 'fly' && agl < 45 && sp > 25) {
    W.prox += (45 - agl) / 45 * sp * dt * 0.6;
    W.proxMsg -= dt;
    if (agl < 15 && W.proxMsg <= 0) { W.proxMsg = 2.5; flash('Proximity flying!', `${Math.round(agl)} m above the ground · ${Math.round(W.prox)} points`, 1.2); }
  }
  // Skog og hus på vei ned
  if (agl < 7 && W.phase === 'fly') {
    const [i, j] = cellOf(p.x, p.z);
    if (FOREST[i * N + j] > 120 && !CLEAR[i * N + j] && sp > 12) { wingCrash('Straight into the forest!'); return; }
  }
  const hb = bldgAt(p.x, p.z, 0.5);
  if (hb && p.y < gy + hb.h) { wingCrash('Straight into a house!'); return; }
  if (agl <= 0.3) {
    p.y = gy + 0.3;
    if (gy <= 0.5) { W.result = 'sea'; W.phase = 'done'; W.endT = 0; flash('Splash! Landed in the sea', 'The rescue boat is on its way', 2); sfx('crash'); return; }
    if (W.phase === 'canopy' && Math.abs(v.y) < 7.5) { W.phase = 'done'; W.result = 'landed'; W.endT = 0; v.set(0, 0, 0); flash('Landed!', `${Math.round(W.t)} seconds in the air`, 2); sfx('land', 4); if (!G.flags.wing) { G.flags.wing = true; checkGoals(); } return; }
    wingCrash(W.phase === 'canopy' ? 'The parachute opened too late!' : 'Hit the ground!');
  }
}
function wingChute() {
  const W = sk.wing; if (!W || W.phase === 'canopy' || W.phase === 'done') return;
  W.phase = 'canopy'; W.chuteT = 0; sfx('chute');
  flash('The parachute opens', 'A/D steers · S brakes before landing', 1.6);
}
function wingCrash(msg) {
  const W = sk.wing; W.phase = 'done'; W.result = 'crash'; W.endT = 0;
  crash(msg, 'Deploy the parachute in good time'); sk.crash = 99;
}
function wingFrame(dt) {
  const W = sk.wing, m = sk.model, p = sk.pos;
  const steps = Math.min(12, Math.ceil(dt * 120));
  for (let i = 0; i < steps; i++) wingStep(dt / steps);
  if (W.phase === 'done') { W.endT += dt; if (W.endT > 2.2 && !W.shown) { W.shown = true; wingResult(); } }
  // Kroppen: liggende i fartsretningen med krengning, eller hengende under skjermen
  const canopy = W.phase === 'canopy' || (W.phase === 'done' && W.result !== 'crash' && W.chuteT > 0);
  poseSkier(canopy ? 0.15 : 0, 0, 0, 0, false, -1); poseGear();
  const v = sk.vel, hs = Math.hypot(v.x, v.z), gam = Math.atan2(-v.y, hs || 1);
  if (W.result === 'crash') m.quaternion.setFromAxisAngle(AX, 1.4).premultiply(_wq.setFromAxisAngle(AY, sk.psi));
  else if (canopy) m.quaternion.setFromAxisAngle(AY, sk.psi);
  else {
    _wq.setFromAxisAngle(AY, Math.atan2(v.x, v.z)); _wq2.setFromAxisAngle(AX, Math.PI / 2 + gam - 0.25);
    m.quaternion.copy(_wq).multiply(_wq2).multiply(new THREE.Quaternion().setFromAxisAngle(AY, -W.bank));
  }
  m.position.copy(p);
  SKP.flipG.rotation.set(0, 0, 0);
  SKP.wingMesh.visible = !canopy;
  SKP.canopy.visible = canopy; SKP.canopy.scale.setScalar(canopy ? Math.max(0.15, smooth(0, 1.2, W.chuteT)) : 1);
  // Kamera bak og over, i fartsretningen
  const sp = v.length(), dir = _wv.set(v.x, Math.min(v.y, 0) * 0.3, v.z); if (dir.lengthSq() < 1) dir.set(Math.sin(sk.psi), 0, Math.cos(sk.psi)); dir.normalize();
  const back = canopy ? 9 : 8, up = canopy ? 2 : 2.4;
  const fp = sk.cam === 'first' && W.result !== 'crash';
  fpBody(fp);
  if (fp) firstPersonCam(dt, _fd.set(v.x, canopy ? -0.25 : v.y, v.z).lengthSq() > 1 ? _fd : _fd.set(Math.sin(sk.psi), -0.2, Math.cos(sk.psi)), canopy ? 0 : W.bank * 0.9);
  else {
    _v.set(p.x - dir.x * back, p.y + up - dir.y * back, p.z - dir.z * back);
    _v.y = Math.max(_v.y, groundY(_v.x, _v.z) + 2);
    camera.position.lerp(_v, 1 - Math.exp(-6 * dt));
    camera.lookAt(p.x + dir.x * 12, p.y + dir.y * 12 + (canopy ? 3 : 0), p.z + dir.z * 12);
  }
  const fovT = 58 + clamp(sp * 0.3, 0, 26);
  if (Math.abs(camera.fov - fovT) > 0.05) { camera.fov = lerp(camera.fov, fovT, 1 - Math.exp(-2.5 * dt)); camera.updateProjectionMatrix(); }
  updateTrees(p.x, p.z, 340);
  if (heli && heli.visible) { heli.userData.rotor.rotation.y += dt * 30; heli.position.y += dt * 2; if (W.t > 25) heli.visible = false; }
  if (sk.msgT > 0) sk.msgT -= dt;
  skiLight.intensity = U.uNight.value * 0.25;
  sk.piste = null; sk.nearLift = null;
}
function wingHUD() {
  const W = sk.wing, agl = Math.max(0, sk.pos.y - groundY(sk.pos.x, sk.pos.z)), sp = sk.vel.length(), hs = Math.hypot(sk.vel.x, sk.vel.z);
  const glide = sk.vel.y < -0.5 ? hs / -sk.vel.y : 0;
  const tail = W.phase === 'canopy' ? 'A/D steers · S brakes before landing' : W.stall ? 'Stalling! Press W to pick up speed' : 'Space: parachute';
  return `<b>Wingsuit</b><span class="num">${NF.format(Math.round(agl))} m</span><small>above the ground · glide ratio ${glide ? NF1.format(glide) : '–'} · ${Math.round(W.prox)} p proximity · ${tail}</small>`;
}
function wingResult() {
  const W = sk.wing, km = W.dist / 1000, score = Math.round(W.prox + W.dist / 10 + (W.result === 'landed' ? 250 : 0));
  const best = G.flags.wingBest || 0, rec = score > best && W.result !== 'crash';
  if (rec) G.flags.wingBest = score;
  saveLocal();
  const title = W.result === 'landed' ? 'Landed safely' : W.result === 'sea' ? 'Landed in the sea' : 'Crash';
  showModal(`<div class="card" role="dialog" aria-modal="true" aria-label="Wingsuit"><div class="hero"><div class="eyebrow">Wingsuit from ${esc(W.pk.name)}</div><h1>${title}</h1>
    <p class="lede">${NF1.format(km)} km in ${Math.round(W.t)} seconds. Top speed ${Math.round(W.maxSp * 3.6)} km/h.${rec ? ' New record!' : ''}</p></div>
    <div class="body"><div class="jumpsum"><div><b>${NF.format(score)}</b><span>points</span></div><div><b>${Math.round(W.prox)}</b><span>proximity</span></div><div><b>${NF1.format(km)} km</b><span>distance</span></div></div>
    <p class="muted">Points: proximity + distance${W.result === 'landed' ? ' + 250 for a safe landing' : ''}. Best: ${NF.format(Math.max(best, rec ? score : 0))} points.</p>
    <div class="btnrow"><button class="btn pri" data-m="again" data-primary>Fly again</button><button class="btn" data-m="back">Back to the resort</button></div></div></div>`,
    m => { const pk = W.pk; endWing(); sk.crash = 0; if (m === 'again') startWingsuit(pk); else exitSki(); });
}
