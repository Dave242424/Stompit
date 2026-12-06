/* ================= Stå på ski ================= */
let mode = 'build';
const sk = { flip: 0, spin: 0, flipV: 0, spinV: 0, poleT: 0, poleP: -1, pos: new THREE.Vector3(), vel: new THREE.Vector3(), psi: 0, ground: true, crash: 0, ride: null, lastSafe: null, safeT: 0,
  air: 0, model: null, body: null, camDir: new THREE.Vector3(0, 0, 1), steer: 0, msg: '', msgSub: '', msgT: 0, start: null, dist: 0,
  jumpReq: false, nearLift: null, prevSpeed: 1, top: 0 };
const touchKeys = new Set();

// Glatt (Catmull-Rom) terrengflate for fysikken, så trekantkantene ikke kaster skiløperen
function cr(p0, p1, p2, p3, t) { return p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0))); }
function hT(x, z) {
  const fj = clamp((x + HALF) / CELL, 1, N - 3.0001), fi = clamp((z + HALF) / CELL, 1, N - 3.0001);
  const j = Math.floor(fj), i = Math.floor(fi), tx = fj - j, tz = fi - i;
  const row = r => { const k = (i + r) * N + j; return cr(HM[k - 1], HM[k], HM[k + 1], HM[k + 2], tx); };
  return cr(row(-1), row(0), row(1), row(2), tz);
}
// Fysikkflaten er terrenget pluss hopp og halfpipe fra terrengparken
function hS(x, z) { const j = JUMPS().length ? jumpQuery(x, z) : null; return j ? j.y : hT(x, z) + parkH(x, z) + (XB ? xbH(x, z) : 0); }
function nS(x, z) {
  const j = JUMPS().length ? jumpQuery(x, z) : null;
  let gx, gz;
  if (j) { gx = j.gx; gz = j.gz; PQ.o = null; }
  else {
    const e = 1.5, q = parkQuery(x, z); gx = (hT(x + e, z) - hT(x - e, z)) / (2 * e) + q.gx; gz = (hT(x, z + e) - hT(x, z - e)) / (2 * e) + q.gz;
    if (XB) { const f = 0.6; gx += clamp((xbH(x + f, z) - xbH(x - f, z)) / (2 * f), -1, 1); gz += clamp((xbH(x, z + f) - xbH(x, z - f)) / (2 * f), -1, 1); }
  }
  const l = Math.hypot(gx, 1, gz);
  return { x: -gx / l, y: 1 / l, z: -gz / l };
}

let skiLight = null;
function enterSki(x, z, psi, label) {
  if (typeof SH_FAR !== 'undefined') SH_FAR.force = true;
  if (!sk.model) { sk.model = buildSkier(); scene.add(sk.model); initSkiFx(); }
  clearTracks();
  mode = 'ski'; sk.model.visible = true; sk.score = 0; flowClear(); sk.jump = null; SKP.tele = 0; sk.stamina = 1; SKP.skateA = null; sk.pen = null; closeShoot(); endWing(); applyGearVisual();
  sk.prevSpeed = speedIdx;
  select(null, true); setTool('select');
  placeSkier(x, z, psi); sk.dust = 0;
  sk.start = { x, z, psi: sk.psi };
  camera.near = 0.6; camera.updateProjectionMatrix();
  camera.position.set(x - Math.sin(sk.psi) * 8, hAt(x, z) + 4, z - Math.cos(sk.psi) * 8);
  if (typeof walkEnd === 'function') { walkEnd(); photoEnd(); }
  for (const id of ['tools', 'panel', 'topbar', 'labels', 'goalcard']) document.getElementById(id).hidden = true; if (typeof applyHide === 'function') applyHide(false); if (typeof viewMenu === 'function') viewMenu(false);
  document.getElementById('skihud').hidden = false;
  document.getElementById('touchski').hidden = !matchMedia('(pointer: coarse)').matches;
  flash(label || 'Ready, set, go!');
  mmShow(true); MM.last = 0; applyHelp(); p2Enter(); rpReset();
  // Første gang med tohåndsstyring: si fra om at triksene har flyttet til piltastene
  if (twoHand()) { try { if (!localStorage.getItem('stomp-controls-seen')) { localStorage.setItem('stomp-controls-seen', '1'); toast('New: tricks are on the arrow keys. Hold ↓ ↑ ← → as you take off, and grab with W/S/A/D in the air. Change it under Settings.', 'good'); } } catch (e) { /* valgfritt */ } }
  canvas.focus({ preventScroll: true });
}
function exitSki() {
  // I en ferdig løype går Esc til løypemenyen i stedet for til anlegget
  if (PLAY && !PLAY.quit) { if (PLAY.id === 'mountain') mtnMap(); else presetMenu(); return; }
  stopReplay(); RP.offerT = 0; rpButton();
  if (sk.comp) abortComp();
  groomEnd();
  sk.jump = null; SKP.noPoles = false; SKP.tele = 0; SKP.skateA = null; closeShoot(); endWing();
  $('modal').hidden = true;
  mode = 'build'; sk.model.visible = false; sk.ride = null;
  camCtl.tx = sk.pos.x; camCtl.tz = sk.pos.z; camCtl.dist = 1400; camCtl.pitch = 0.6; camCtl.yaw = Math.atan2(-Math.sin(sk.psi), -Math.cos(sk.psi));
  fpBody(false); camera.near = 2; camera.fov = 50; camera.updateProjectionMatrix(); xcGearOff(); missionClear();
  for (const id of ['tools', 'panel', 'topbar', 'labels']) document.getElementById(id).hidden = false; goalCard(true); if (typeof applyHide === 'function') applyHide(false);
  document.getElementById('skihud').hidden = true; document.getElementById('touchski').hidden = true; mmShow(false); p2Leave();
  setSpeed(sk.prevSpeed);
  renderPanel();
}
function downhillPsi(x, z) { const g = gradAt(x, z); return Math.atan2(-g.gx, -g.gz); }
function placeSkier(x, z, psi) {
  if (sk.flow && sk.flow.n) flowBank('move');
  sk.flip = sk.spin = sk.flipV = sk.spinV = 0; sk.rail = null; sk.flipTgt = sk.spinTgt = null; sk.grab = null; sk.off = null; sk.loadOn = false; sk.load = sk.wind = sk.wobble = 0; sk.setF = sk.setS = 0; sk.save = null; sk.airL = null; sk.swTake = false; sk.runT = 0; sk.landTag = null; sk.sim = null; sk.rag = null; sk.style = null; sk.press = null; sk.offRail = null; sk.landDrag = null; sk.landBig = 0; sk.popTake = null; sk.railS = null; sk.railHop = null;
  sk.pos.set(x, hS(x, z), z); sk.vel.set(0, 0, 0); sk.ground = true; sk.crash = 0; sk.ride = null; sk.air = 0;
  sk.psi = psi == null ? downhillPsi(x, z) : psi;
  sk.lastSafe = { x, z, psi: sk.psi }; sk.camDir.set(Math.sin(sk.psi), 0, Math.cos(sk.psi));
}
function flash(msg, sub, t = 2.2) { sk.msg = msg; sk.msgSub = sub || ''; sk.msgT = t; }
function crash(msg, sub) { if (sk.gear === 'groomer' && !sk.ride) { groomBump(msg); return; } sfx('crash'); if (sk.crash <= 0) crowdReact('groan'); sk.landTag = { txt: 'Crash!', cls: 'bad', until: U.uTime.value + 1.8 }; sk.rail = null; sk.railHop = null; sk.combo = null; flowLose(); sk.grab = null; sk.off = null; sk.loadOn = false; sk.load = sk.wind = 0; sk.setF = sk.setS = 0; sk.save = null; if (sk.comp && sk.pid !== 1) sk.comp.crashes = (sk.comp.crashes || 0) + 1; sprayBurst(80, 2.5 + sk.vel.length() * 0.15); sk.crashMsg = msg; const spd0 = sk.vel.length(), softOK = spd0 < 6.5 && sk.ground && (sk.gear === 'ski' || sk.gear === 'board') && !/Straight into|Splash|wall|rock|boulder|head|Hard landing/i.test(msg || '');
  sk.soft = softOK ? { side: Math.random() < 0.5 ? -1 : 1 } : null; sk.crash = softOK ? 1.6 : ragStart(msg) ? 2.8 : 1.8; if (sk.pid !== 1) rpMark('crash'); sk.vel.set(0, 0, 0); flash(msg, sub || (softOK ? 'Get up and carry on' : 'Trying again …'), 1.8); }
// Etter et fall: du reiser deg der du ligger, med skiene på tvers av fallinja, så lenge det er trygt der
// (ikke i sjøen, i en vegg, i en bratt kant eller i et renn der du skal tilbake til start)
function getUp(R) {
  if (!sk.model || sk.wing || sk.akja || /Splash|wall/i.test(sk.crashMsg || '') || (sk.comp && sk.comp.kind === 'jump')) return false;
  let x = sk.pos.x, z = sk.pos.z;
  if (R && R.P && R.P.length >= 3) { let sx = 0, sz = 0, n = R.P.length / 3; for (let i = 0; i < R.P.length; i += 3) { sx += R.P[i]; sz += R.P[i + 2]; } x = sx / n; z = sz / n; }
  if (!inMap(x, z, 20) || hAt(x, z) < 1.2 || bldgAt(x, z, 1)) return false;
  const g = gradAt(x, z), sl = Math.hypot(g.gx, g.gz); if (sl > 1.1) return false;
  // Ut av treet du traff
  const [ci, cj] = cellOf(x, z);
  for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) { const c = cellTrees(i, j, _tb); for (let t = 0; t < c; t++) { const tx = _tb[t * 4], tz = _tb[t * 4 + 1], r = 0.9 + _tb[t * 4 + 2] * 0.35, d = dist2d(x, z, tx, tz); if (d < r) { x = tx + (x - tx) / (d || 1) * r; z = tz + (z - tz) / (d || 1) * r; } } }
  // Skiene på tvers av fallinja, den veien som er nærmest der du så
  let psi = sl > 0.03 ? Math.atan2(-g.gz, g.gx) : sk.psi;
  if (Math.cos(psi - sk.psi) < 0) psi += Math.PI;
  sk.pos.set(x, hS(x, z), z); sk.vel.set(0, 0, 0); sk.psi = psi; sk.ground = true; sk.getUp = sk.soft ? 0.7 : 1.1; sk.air = 0;
  if (sk.sim) { sk.sim.edge = 0; sk.sim.fa = 0; }
  return true;
}
function respawn() {
  const s = sk.lastSafe || sk.start;
  placeSkier(s.x, s.z, s.psi);
}
// Heisturen: du sitter i en egen stol eller gondol som følger kabelen, ofte sammen med andre gjester.
// Turen tar et halvt minutt eller så; hold Space for å spole, E hopper over, C bytter til hjelmkamera.
function startRide(L) {
  const T = LIFT_TYPES[L.type], S = SEATS[L.type], ground = onGroundLift(L.type);
  sk.ride = { L, t: 0, dur: ground ? clamp(L.len / T.speed / 6, 8, 20) : clamp(L.plen / T.speed / 5, 14, 34), seat: S ? (L.type === 'gondola' ? 0 : Math.floor(S.length / 2)) : -1, m: null, mates: [] };
  if (S) sk.ride.mates = S.map((q, i) => i !== sk.ride.seat && Math.random() < (L.type === 'gondola' ? 0.5 : 0.6) ? Math.floor(Math.random() * 10) : -1);
  sk.vel.set(0, 0, 0); sfx('liftOn');
}
const _rdq = new THREE.Quaternion(), _rde = new THREE.Euler(0, 0, 0, 'YXZ'), _rdv = new THREE.Vector3(), _rds1 = new THREE.Vector3(1, 1, 1);
function ridePose(dt) {
  const R = sk.ride, L = R.L, T = LIFT_TYPES[L.type], ang = Math.atan2(L.dx, L.dz), t = Math.min(R.t, 1);
  liftPoint(L, t, 1, onGroundLift(L.type), _sp);
  if (onGroundLift(L.type)) { sk.pos.set(_sp.x, _sp.y, _sp.z); sk.psi = ang; R.m = null; return; }
  // Vogna: samme plass og svaiing som de andre vognene på kabelen
  const sw = Math.sin(U.uTime.value * 1.3 + 1.7) * 0.025;
  if (!R.m) R.m = new THREE.Matrix4();
  _rdv.set(_sp.x, _sp.y + T.hang, _sp.z); _rdq.setFromEuler(_rde.set(sw, ang, 0, 'YXZ')); R.m.compose(_rdv, _rdq, _rds1);
  // Plassen din: et sete i stolen eller på benken i gondolen, eller stående ved vinduet i kabinbanen
  const q = SEATS[L.type] ? SEATS[L.type][R.seat] : [0.9, -4.17, 0.9, Math.PI / 2];
  _rdv.set(q[0], q[1] + (SEATS[L.type] ? -0.04 : 0), q[2]).applyMatrix4(R.m);
  sk.pos.set(_rdv.x, _rdv.y, _rdv.z); sk.psi = ang + q[3];
}
// Startpunkt like nedenfor toppstasjonen, med front nedover
function topSpot(L) {
  let best = null;
  for (let a = 0; a < 16; a++) {
    const ang = a / 16 * Math.PI * 2, x = L.b.x + Math.sin(ang) * 30, z = L.b.z + Math.cos(ang) * 30;
    if (!inMap(x, z, 40) || hAt(x, z) < 2) continue;
    const drop = L.topH - hAt(x, z) - Math.abs(Math.sin(ang) * L.dx + Math.cos(ang) * L.dz) * 2;
    if (!best || drop > best.drop) best = { x, z, drop };
  }
  return best || { x: L.b.x - L.px * 20, z: L.b.z - L.pz * 20 };
}
function endRide() {
  const L = sk.ride.L; sk.ride = null;
  const p = topSpot(L);
  placeSkier(p.x, p.z, null); sfx('liftOff');
  flash('Top of ' + L.name, Math.round(L.topH) + ' m', 1.8);
}

const _sp = { x: 0, y: 0, z: 0 }, _tb = new Float32Array(32), _rb = new Float32Array(32);
const TAU = Math.PI * 2;
function takeoff() {
  sk.ground = false; sk.air = 0; sk.flip = sk.spin = sk.flipV = sk.spinV = 0; sk.flipTgt = sk.spinTgt = null; sk.grab = null; sk.off = null; sk.firstRot = null;
  // Kjører du baklengs når du letter, er hele trikset switch
  sk.swTake = sk.vel.x * Math.sin(sk.psi) + sk.vel.z * Math.cos(sk.psi) < -1;
  if (sk.sim) sk.sim.yawV = 0;
  sk.airL = null; sk.style = null; sk.throwT = 0;
  const q = parkQuery(sk.pos.x, sk.pos.z); jlStart(q && q.o && q.o.T.kind === 'kick' ? 'kicker' : 'air');
}
// Redningen etter en skjev landing: du vakler og har et øyeblikk på å trykke riktig tast (den som retter deg opp).
// Klarer du det, står du videre med færre poeng. Ellers går du i bakken. Gir tilbake false når det ble fall.
function saveStep(dt, I) {
  const V = sk.save;
  if (sk.crash > 0 || sk.rail) { sk.save = null; return true; }
  if (I[V.key]) {
    sk.save = null; sk.wobble = 0.7; sfx('trick'); jlQ('saved');
    sk.landTag = { txt: 'Saved it!', cls: 'good', until: U.uTime.value + 1.4 };
    if (V.award) addTrickPoints(...V.award); else flash('Saved it!', 'Close one', 1.2);
    return true;
  }
  // Et lite sprett etter nedslaget stopper ikke klokka lenge
  V.t -= sk.ground ? dt : dt * 0.5;
  if (V.t <= 0) { sk.save = null; jlQ('fall'); crash(V.fa ? (V.fa > 0 ? 'Fell backwards!' : 'Over the tips!') : 'Caught an edge on the landing!', 'Press the key in time to save it'); return false; }
  return true;
}
// Sjekker landingen etter triks i tre trinn: ren landing, sketchy landing (vakler, mister fart og poeng) eller fall.
// Må lande med beina under seg og fronten fram eller rett bak (switch).
function landTrick(vn = 0) {
  const fr = ((sk.flip % TAU) + TAU) % TAU, hr = ((sk.spin % Math.PI) + Math.PI) % Math.PI;
  const nf = Math.round(Math.abs(sk.flip) / TAU), nh = Math.round(Math.abs(sk.spin) / Math.PI);
  const back = sk.flip > 0, spin = sk.spin, air = sk.air, gr = sk.grab && sk.grab.t >= 0.2 ? sk.grab : null, sty = sk.style && sk.style.t >= 0.2 ? sk.style : null, off = nh && nf ? sk.off : null, sw = sk.swTake;
  sk.style = null;
  const ef = Math.min(fr, TAU - fr), es = Math.min(hr, Math.PI - hr), wasOff = !!sk.off;
  sk.flip = sk.spin = sk.flipV = sk.spinV = 0; sk.grab = null; sk.flipTgt = sk.spinTgt = null; sk.off = null; sk.firstRot = null; sk.swTake = false;
  const offRail = sk.offRail, popTake = sk.popTake; sk.offRail = null; sk.popTake = null;
  // Bommet på railen etter et hopp på den: poengene for turen på railen først
  if (sk.railHop) railHopMiss();
  // Med hjelp: mer slingringsmonn før det blir fall, og lettere å få en ren landing
  // Skiene teller også: parkski tilgir mer, raceski mindre
  const Gr = gearOf(), LK = Gr.land || 1, E = trickE(), limF = ((wasOff ? 1.15 : 0.9) + E * 0.45) * LK, limS = (0.85 + E * 0.35) * LK;
  // Hvor skjevt du lander, målt mot grensa for fall. Litt over grensa er ikke fall med en gang: du har et øyeblikk på å
  // redde landingen (se saveStep). Mye over er fall.
  const overF = ef / limF, overS = es / limS, over = Math.max(overF, overS);
  if (over > 1.25) {
    jlQ('fall');
    if (overF >= overS) crash(wasOff ? 'Landed on your side!' : 'Landed on your head!', wasOff ? 'Finish the cork before you land' : 'Finish the rotation before you land');
    else crash('Landed sideways!', 'Finish the spin before you land');
    return false;
  }
  let save = null;
  if (over > 1) {
    // Hvilken vei du må rette opp: for mye eller for lite salto gir bak- eller framtung landing (W eller S),
    // skjev skru gir sidelengs ski (A eller D mot fartsretningen)
    const rF = fr > Math.PI ? fr - TAU : fr, rS = hr > Math.PI / 2 ? hr - Math.PI : hr;
    const key = overF >= overS ? (rF > 0 ? 'tuck' : 'brake') : (rS > 0 ? 'right' : 'left');
    save = sk.save = { t: 0.55 + 0.2 * E, key, side: overF >= overS ? 0 : Math.sign(rS), fa: overF >= overS ? Math.sign(rF) : 0, award: null, done: false };
  }
  // En halv skru (180, 540 …) betyr at du lander baklengs og kjører switch videre
  if (nh % 2) sk.psi += Math.PI * Math.sign(spin);
  // Ren landing: kroppen står rett og nedslaget er mykt. Ellers vakler du, mister fart og får færre poeng, og komboen ryker.
  // Switch-landing: twin-tips er laget for det, raceski har flat hale og graver seg ned
  const swBad = nh % 2 && sk.gear === 'ski' && (Gr.sw ?? 1) < 0.5;
  const clean = !save && !swBad && ef < ((wasOff ? 0.42 : 0.32) + E * 0.22) * LK && es < (0.3 + E * 0.2) * LK && vn > -11.5 - E * 2.5;
  jlQ(save ? 'save' : clean ? 'clean' : 'sketchy');
  // Ren landing etter et stort hopp: kroppen går dypt ned, og hånda på innsiden av skruen streifer snøen et øyeblikk
  if (clean && air > 1.5) sk.landDrag = { t: 0, side: spin > 0 ? 0 : 1 };
  // Simulering: skiene lander der de peker. Den delen av skruen som ikke ble ferdig (eller den lille vridningen du ga dem
  // med et kort trykk), står igjen i skiene, og de skrenser eller carver seg inn i den nye retningen. Høyst 26 grader.
  if (simOn() && !save && Math.abs(spin) > 0.05) { const res = spin - Math.sign(spin) * nh * Math.PI; if (Math.abs(res) > 0.05) sk.psi += clamp(res, -0.45, 0.45); }
  if (swBad && !save) flash('Race skis hate switch', 'The flat tail digs in. Park twin-tips land switch easily.', 1.2);
  if (!clean) { sk.wobble = save ? 1.3 : 0.9; sk.vel.multiplyScalar(save ? 0.72 : 0.8); sk.combo = null; flowSketchy(); if (air > 0.5) crowdReact('ooh'); }
  // Poengene: med en landing som må reddes, kommer de først når du har reddet den
  const award = (pts, label, kind, nt) => { if (save) save.award = [Math.round(pts * 0.6), label.replace(/!$/, ''), kind, 'Saved it']; else addTrickPoints(pts, label, kind, nt); };
  // Simulering: en landing som er litt over- eller underrotert, kaster vekten fram eller bak
  if (simOn() && sk.sim) { const r = fr > Math.PI ? fr - TAU : fr; sk.sim.fa = clamp((sk.sim.fa || 0) - r * 1.4, -1.05, 1.05); }
  const note = clean ? 'Clean landing' : 'Sketchy landing', q = clean ? 1.1 : 0.6;
  if (save) { const lab = { tuck: 'W', brake: 'S', left: 'A', right: 'D' }[save.key]; sk.landTag = { txt: 'Save it!', cls: 'warn', until: U.uTime.value + 1.2 }; flash(`Save it: ${lab}!`, save.fa ? (save.fa > 0 ? 'You landed in the back seat. Push forward.' : 'You landed on your tips. Lean back.') : 'Your skis are sideways. Steer them straight.', save.t + 0.1); }
  else if (air > 0.45 || nf || nh || gr || sty) sk.landTag = { txt: clean ? 'Clean landing' : 'Sketchy!', cls: clean ? 'good' : 'warn', until: U.uTime.value + 1.4 };
  if (nf || nh || gr || sty) {
    const mult = ['', '', 'Double ', 'Triple ', 'Quadruple '][Math.min(nf, 4)] || '';
    const parts = [];
    if (off) parts.push(offAxisName(OFFAXIS[off].name, nf, nh * 180));
    // Skruer fra 360 og oppover får retningen med: left 720, right 1080
    else { if (nf) parts.push(mult + (back ? 'backflip' : 'frontflip')); if (nh) parts.push((nh >= 2 ? (spin > 0 ? 'left ' : 'right ') : '') + nh * 180); }
    // Spin off fra en rail: sidelengs på railen teller som en kvart runde
    // Pretzel: du skrur av railen den andre veien av den du vred deg på den
    const pretzel = !!(offRail && nh && !off && offRail.dir && Math.sign(spin) === -offRail.dir);
    if (offRail && nh && !off) parts[parts.length - 1] = (pretzel ? 'pretzel ' : '') + parts[parts.length - 1].replace(/\d+$/, d => (+d + (offRail.slide ? 90 : 0)) + ' off');
    // Grab: lengre grep gir mer, men du må slippe før du lander for å få alt
    if (sty) parts.push(sty.name.toLowerCase() + (sty.rel ? '' : ' (held to the landing)'));
    const GD = gr ? (GRABS[sk.gear === 'board' ? 'board' : 'ski'][gr.id] || {}) : null;
    if (gr) parts.push((gr.t >= 1 && gr.id !== 'iron' ? 'tweaked ' : '') + gr.name + (GRAB_FULL.has(gr.id) ? '' : ' grab') + (gr.rel ? '' : ' (released late)'));
    let pts = off ? [0, 300, 800, 1400, 2000][Math.min(nf, 4)] + nh * 60 : [0, 150, 400, 750, 1200][Math.min(nf, 4)] + nh * 50;
    if (nf && nh && !off) pts = Math.round(pts * 1.25);
    if (gr) pts = Math.round((pts + 60 + 90 * Math.min(gr.t, 1.5)) * (GD.val || 1) * (gr.rel ? 1 : 0.5) * ((nf || nh) ? 1.15 : 1));
    if (offRail && nh) pts = Math.round(pts * (pretzel ? 1.45 : 1.3));
    if (popTake) pts = Math.round(pts * 1.1);
    if (sty) pts += Math.round((70 + 70 * Math.min(sty.t, 1.5)) * STYLES[sty.id].val * (sty.rel ? 1 : 0.5));
    pts += Math.round(air * 20);
    if (sw) pts *= 1.2;
    pts = Math.round(pts * q);
    const t = (popTake ? popTake + ' ' : '') + (sw ? 'switch ' : '') + parts.join(' + ');
    if (pts >= 250 || air > 1.6) rpMark('trick', RP.t - air, RP.t, pts >= 800 || air > 2.4);
    award(pts, t.charAt(0).toUpperCase() + t.slice(1) + (nh % 2 ? ', landed switch' : '') + (clean ? '!' : ''), off ? 'cork' : nf && nh ? 'combo' : nf ? 'flip' : nh ? 'spin' : sty && !gr ? 'style' : 'grab', note);
    sprayBurst(clean ? 30 : 55, clean ? 2 : 2.8);
    if (nf && back && !G.flags.flip) { G.flags.flip = true; checkGoals(); }
  } else if (popTake && air > 0.3) award(Math.round((40 + air * 25) * q), `${popTake === 'nollie' ? 'Nollie' : 'Ollie'}${air > 0.8 ? `, ${air.toFixed(1)} s of air` : ''}${clean ? '!' : ''}`, 'air', note);
  else if (air > 0.8) award(Math.round(air * 25 * q), `${air.toFixed(1)} s of air${clean ? '!' : ''}`, 'air', note);
  else if (!clean && !save && air > 0.4) flash('Sketchy landing', 'Land softer, with your feet right under you', 1.1);
  // Små hopp (kulene i Rollercoaster, kanter og dumper) teller i flow-kjeden
  else if (clean && air >= 0.35) flowHop(air);
  return true;
}
// Hvor lenge til du lander: fritt fall ned til bakken der du vil være da
// Følger kastebanen i små steg til den treffer bakken, så bordet under et hopp ikke lures for landingen.
// Svaret huskes for samme øyeblikk i lufta, så det kan spørres flere ganger per steg. Stedet du lander, blir i sk.alX og sk.alZ.
const skiTips = {};
function airLeft() {
  const p = sk.pos, v = sk.vel;
  if (sk.alAt === sk.air && sk.alVal != null && sk.alPos === p.x + p.z) return sk.alVal;
  let x = p.x, y = p.y, z = p.z, vy = v.y, t = 0;
  // Et hopp på railen lander på railen igjen, ikke i snøen under den
  const H = sk.railHop && !sk.ground ? sk.railHop.o : null;
  for (let k = 0; k < 90; k++) {
    const d = 0.05; x += v.x * d; z += v.z * d; vy -= 9.81 * d; y += vy * d; t += d; if (y <= hS(x, z)) break;
    if (H && k > 0) { const u = (x - H.x) * H.dx + (z - H.z) * H.dz; if (u >= 0 && u <= H.T.len && y <= railY(H, u)) break; }
  }
  sk.alAt = sk.air; sk.alPos = p.x + p.z; sk.alVal = t; sk.alX = x; sk.alZ = z;
  return t;
}
function skiPhysics(dt) {
  if (PLAY && PLAY.menu) return;
  if (sk.ride) {
    const ff = keys.has('Space') || touchKeys.has('jump') ? 5 : 1;
    sk.ride.t += dt * ff / sk.ride.dur;
    ridePose(dt);
    if (sk.ride.t >= 1) endRide();
    return;
  }
  if (sk.jump && sk.jump.phase !== 'out') { jumpStep(dt); return; }
  // Fallet: kroppen er en filledukke til den ligger i ro, så starter du på nytt
  if (sk.crash > 0) { if (sk.rag) ragStep(dt); sk.crash -= dt; if (sk.crash <= 0) { const R = sk.rag; sk.rag = null; if (sk.pid !== 1) rpOffer(!!R); if (!(sk.jump && sk.jump.fell) && !getUp(R)) respawn(); sk.soft = null; } return; }
  // Reise seg: et lite øyeblikk der du kommer deg på beina igjen før du kan kjøre videre
  if (sk.getUp > 0) { sk.getUp -= dt; sk.vel.set(0, 0, 0); sk.pos.y = hS(sk.pos.x, sk.pos.z); return; }
  // På standplass står du stille mens du sikter
  if (shoot) { sk.vel.set(0, 0, 0); SKP.skateA = null; return; }
  if (sk.pen) { penStep(dt); return; }
  if (railPhysics(dt)) { sk.jumpReq = false; sk.dist += sk.vel.length() * dt; return; }
  sk.runT = (sk.runT || 0) + dt; sk.brushT = Math.max(0, (sk.brushT || 0) - dt);
  // Dyp pudder i fart og harde svinger: snøen står over hodet på deg
  if (sk.powder && sk.ground && sk.crash <= 0 && (sk.condO ? sk.condO.sink : 0) >= 0.2 && sk.vel.length() > 9 && Math.abs(sk.steer || 0) > 0.45 && Math.random() < dt * 0.9 && typeof faceShot === 'function') faceShot();
  // Klassisk styring: mens du lader spensten, setter S/W en salto i stedet for å bremse og hukke
  const I = skiInput(), chg = sk.loadOn && sk.ground && !I.th && gearOf().tricks, left = I.left, right = I.right;
  // Bakketriks: Shift + W eller S er nose- eller tailpress. Med A/D samtidig vrir du rundt på tuppen eller halen (butter).
  const pressK = sk.ground && (sk.gear === 'ski' || sk.gear === 'board') && I.skid && (I.tuck || I.brake) && sk.vel.length() > 1.2 && !chg, skidKey = I.skid && !pressK;
  // Simulering: S eller W sammen med A/D legger vekten bak eller fram i svingen, i stedet for å bremse
  const st0 = (left ? 1 : 0) - (right ? 1 : 0), leanOK = simOn() && sk.ground && !!st0 && !skidKey && !pressK && !chg && sk.vel.length() > 4;
  const leanB = leanOK && I.brake, leanF = leanOK && I.tuck && !I.brake;
  const tuckK = I.tuck && !chg && !pressK, brake = I.brake && !chg && !leanB && !pressK;
  const p = sk.pos, v = sk.vel, speed = v.length();
  // Langrenn: W er skøyting i vanlig fart, og hukk først når det går fort nedover
  const xc = sk.gear === 'xc', veh = !!gearOf().vehicle, skate = xc && tuckK && !brake && sk.ground && speed < 9;
  // Alpinski: W uten fart (på flata eller i en motbakke) gir stavtak i stedet for hukk, som ikke hjelper der
  const autoPole = sk.gear === 'ski' && tuckK && !brake && sk.ground && speed < 2.5 && !(sk.comp && sk.comp.count > 0), tuck = tuckK && !skate && !veh && !autoPole;
  const steer = (left ? 1 : 0) - (right ? 1 : 0);
  // Teknikk: plog i lav fart, sladd (bråstopp) i høy fart, skrens med Shift, ellers carving
  // Utstyret: snowboard har ikke plog eller staver, kjelken bremses med hælene
  const Gr = gearOf(), board = sk.gear === 'board', sled = sk.gear === 'sled', bike = sk.gear === 'bike';
  const simG = simOn() && !xc && !veh;
  const hockey = brake && !sled && !bike && !veh && (board ? speed > 1.2 : (skidKey || speed > (simG ? 7 : 12) || (sk.tech === 'hockey' && speed > 1.5)));
  const plough = brake && !hockey && !board && !sled && !bike && !veh;
  const heels = brake && (sled || bike || veh);
  const skid = !hockey && skidKey && steer !== 0 && !sled && !veh;
  // Simuleringen styrer alpinski på bakken, unntatt plogen i lav fart
  const sim = simG && sk.ground && !plough && !sk.rail;
  sk.tech = !sk.ground ? 'air' : skate ? 'skate' : sk.poleP >= 0 ? 'pole' : hockey ? 'hockey' : plough ? 'plough' : heels ? 'heels' : skid ? 'skid' : steer && speed > 4 ? 'carve' : 'glide';
  if (steer) sk.lastSteer = steer;
  const C = sk.condO || COND.groomed;
  const rate = (plough ? 1.15 : skid ? 3.3 : hockey ? 0.4 : 1.9 * (speed < 2 ? 1.3 : 1 / (1 + speed * 0.015))) * (skid || hockey ? lerp(1, C.turn, 0.4) : C.turn) * Gr.turn * (heels ? 0.6 : 1);
  if (sk.ground && pressK && !sim) sk.psi += steer * 4.2 * dt;
  else if (sk.ground && !sim) sk.psi += steer * rate * dt * (sk.loadOn && Gr.tricks ? 0.12 : 1) * (sk.wobble > 0 ? 0.45 : 1);
  if (sk.wobble > 0) sk.wobble -= dt;
  if (!sim) { sk.steer = lerp(sk.steer, steer, 1 - Math.exp(-7 * dt)); simRelax(dt); }
  sk.tuck = tuck; sk.brake = brake;
  if (sk.ground) setStep(dt, I, steer);
  if (sk.save && !saveStep(dt, I)) return;
  if (sk.ground) { sk.hB = brake ? (sk.hB || 0) + dt : 0; sk.hT = tuckK ? (sk.hT || 0) + dt : 0; sk.hS = steer ? (sk.hS || 0) + dt : 0; sk.hG = skidKey; if (sk.combo) { sk.combo.t += dt; if (sk.combo.t > 3.5) sk.combo.n = 0; } }
  const [ci, cj] = cellOf(p.x, p.z), inForest = FOREST[ci * N + cj] > 110 && !CLEAR[ci * N + cj];
  if (sk.ground) {
    const n = nS(p.x, p.z), gn = -9.81 * n.y;
    const vn = v.x * n.x + v.y * n.y + v.z * n.z; v.x -= vn * n.x; v.y -= vn * n.y; v.z -= vn * n.z;
    const so = sim ? { hockey, skid, C, Gr, turnF: (sk.loadOn && Gr.tricks ? 0.12 : 1) * (sk.wobble > 0 ? 0.45 : 1), ly: 0, lean: leanF ? 1 : leanB ? -1 : 0, tuck, press: pressK } : null;
    if (sim) simYaw(dt, n, v, steer, so);
    let fx = Math.sin(sk.psi), fy = 0, fz = Math.cos(sk.psi);
    const fd = fx * n.x + fz * n.z; fx -= fd * n.x; fy -= fd * n.y; fz -= fd * n.z;
    const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl;
    const lx = n.y * fz - n.z * fy, ly = n.z * fx - n.x * fz, lz = n.x * fy - n.y * fx;
    let vf = v.x * fx + v.y * fy + v.z * fz; const vl = v.x * lx + v.y * ly + v.z * lz;
    if (sim) {
      so.ly = ly;
      const fall = simGrip(dt, n, vf, vl, so);
      if (fall) { crash(...SIM_FALLS[fall]); return; }
      v.set(fx * sk.sim.vf + lx * sk.sim.vl, fy * sk.sim.vf + ly * sk.sim.vl, fz * sk.sim.vf + lz * sk.sim.vl);
    } else {
      const grip = (hockey ? 2.4 : skid ? 1.5 : plough ? 6 : 7.5) * C.grip * Gr.grip, conv = (hockey || skid ? 0 : plough ? 0.5 : 0.85) * Math.min(1, C.grip * 1.1) * Gr.conv;
      const keep = Math.exp(-grip * dt), vl2 = vl * keep;
      vf = (vf < 0 ? -1 : 1) * Math.sqrt(vf * vf + (vl * vl - vl2 * vl2) * conv);
      v.set(fx * vf + lx * vl2, fy * vf + ly * vl2, fz * vf + lz * vl2);
    }
    v.x += -gn * n.x * dt; v.y += (-9.81 - gn * n.y) * dt; v.z += -gn * n.z * dt;
    const sp = v.length();
    if (sp > 0.01) {
      const cf = (C.sink >= 0.1 ? 1 + (C.fric - 1) * Gr.powK : C.fric) * (C.id === 'dirt' || C.id === 'thin' ? Gr.dirtF || 1 : Gr.snowF || 1);
      const dec = 0.045 * 9.81 * n.y * cf * Gr.fric + C.sink * Gr.sinkK * sp * 0.12 * (sim && sk.sim ? 1 + 0.9 * Math.max(0, sk.sim.fa) - 0.5 * Math.max(0, -sk.sim.fa) : 1) + (tuck ? (sled ? 0.0016 : 0.0021) : 0.0042) * (Gr.drag || 1) * (flowSend() ? 1 - 0.35 * smooth(20, 23, sp) : 1) * sp * sp + (hockey ? (sim ? 1.2 : 7.5 * Math.max(0.45, C.grip) * (board ? 0.8 : 1)) : 0) + (plough ? (2.5 + sp * 0.25) * Math.max(0.5, C.grip) : 0) + (heels ? (bike ? 5.5 * Math.min(1.2, C.grip) : 3.2 + sp * 0.15) : 0) + (skid && !sim ? 0.8 : 0) + (inForest ? 2.5 : 0) + (sk.akja ? 0.6 + Math.max(0, sp - 7.5) * 1.4 : 0) + (XB && sk.comp && sk.comp.kind === 'cross' ? 0.006 * sp * sp : 0);
      v.multiplyScalar(Math.max(0, sp - dec * dt) / sp);
    }
    // Ujevn snø: kuler, skavler og skare gir små hopp og risting
    // Tråkkemaskinen flater ut kulene i stedet for å hoppe over dem
    if (C.bump > 0 && sp > 3 && sk.gear !== 'groomer') {
      sk.bumpD = (sk.bumpD || 0) + sp * dt;
      const gap = C.gap || 5;
      if (sk.bumpD > gap) {
        sk.bumpD -= gap * (0.7 + Math.random() * 0.6);
        const k = C.bump * Math.min(1, sp / 12) * (0.6 + Math.random() * 0.8) * 1.6;
        v.x += n.x * k; v.y += n.y * k; v.z += n.z * k; sk.shake = Math.max(sk.shake || 0, C.bump * 0.6);
        // Kulene kaster vekten fram og tilbake
        if (sim && sk.sim) sk.sim.fa = clamp(sk.sim.fa + (Math.random() - 0.45) * C.bump * 0.9, -1.1, 1.1);
      }
    }
    // Skaren kan briste under deg
    sk.crustT = Math.max(0, (sk.crustT || 0) - dt); sk.sinkExtra = Math.max(0, (sk.sinkExtra || 0) - dt * 0.4);
    if (C.crust && sp > 4 && sk.crustT <= 0 && Math.random() < dt * 0.3) { v.multiplyScalar(0.72); sk.crustT = 3; sk.sinkExtra = 0.32; if (sim && sk.sim) sk.sim.fa = Math.min(1.1, sk.sim.fa + 0.6); flash('The crust broke!', 'Hard to turn in', 0.9); }
    // Staking: stavene settes i snøen foran deg, kroppen faller over dem og armene skyver deg fram i et kraftig rykk.
    // Skyvet er sterkest fra stillestående og svakere jo fortere det går. Brettet skøyter med bakfoten, kjelken skyves med hendene.
    const stF = 0.35 + 0.65 * (sk.stamina ?? 1);
    const poling = (I.pole || autoPole) && !brake && !sk.tuck && !skate && !veh;
    if (poling) {
      const vmax = board ? 4.5 : sled ? 3 : bike ? 9 : xc ? 10.5 : 8.5;
      if (bike) {
        SKP.crankA = (SKP.crankA || 0) + dt * 11;
        if (sp < vmax) { const push = Math.max(0, 1 - sp / vmax) * 3.8 * dt; v.x += fx * push; v.y += fy * push; v.z += fz * push; }
        sk.poleP = -1;
      } else {
        const per = board ? 0.7 : sled ? 0.8 : lerp(1.15, 0.8, clamp(sp / vmax, 0, 1)), a0 = sk.poleA || 0;
        sk.poleA = a0 + dt / per;
        const ph = sk.poleA % 1;
        if (Math.floor(sk.poleA - 0.08) !== Math.floor(a0 - 0.08)) sfx('pole');
        if (ph > 0.08 && ph < 0.5) {
          const peak = board ? 5.5 : sled ? 4.5 : xc ? 9 * stF : 7.5, sinkF = 1 - Math.min(0.3, C.sink * 0.5);
          const push = Math.sin(Math.PI * (ph - 0.08) / 0.42) * peak * Math.max(0, 1 - Math.pow(sp / vmax, 1.6)) * sinkF * dt;
          v.x += fx * push; v.y += fy * push; v.z += fz * push;
        }
        sk.poleP = board || sled ? -1 : ph; sk.pushP = ph;
        // Alpinski i motbakke: fiskebein. Sakte, men du kommer alltid opp igjen, for eksempel til en port du bommet på.
        if (sk.gear === 'ski') {
          const up = fy / (Math.hypot(fx, fz) || 1);
          if (up > 0.08) {
            const vh = clamp(1.3 - up, 0.45, 1), vf2 = v.x * fx + v.y * fy + v.z * fz;
            if (vf2 < vh) { const d = (vh - vf2) * (1 - Math.exp(-30 * dt)); v.x += fx * d; v.y += fy * d; v.z += fz * d; }
            sk.tech = 'herring';
          }
        }
      }
    } else { sk.poleA = 0; sk.poleP = -1; sk.pushP = -1; }
    // Kjøretøy: gass med W. Hundene holder ikke mye mer enn sin egen fart nedover heller.
    if (veh) {
      if (tuckK && !brake) { const push = Gr.motor * Math.max(0, 1 - sp / Gr.vmax) * dt; v.x += fx * push; v.y += fy * push; v.z += fz * push; }
      // Tråkkemaskinen rygger på S når den nesten står stille
      const vfw = v.x * fx + v.y * fy + v.z * fz;
      if (Gr.reverse && brake && vfw < 0.4) { const push = Gr.motor * 0.45 * Math.max(0, 1 - sp / 2.5) * dt; v.x -= fx * push; v.y -= fy * push; v.z -= fz * push; }
      const over = sp - Gr.vmax * 1.15; if (over > 0) v.multiplyScalar(Math.max(0, sp - over * (Gr.hold || 1.6) * dt) / sp);
      // Uten gass holder hydraulikken maskinen igjen, også i bratta
      if (Gr.engBrake && !(tuckK && !brake) && !(Gr.reverse && brake && vfw < 0.4)) { const s2 = v.length(), eb = Gr.engBrake + 9.81 * Math.sqrt(Math.max(0, 1 - n.y * n.y)); if (s2 > 0.001) v.multiplyScalar(Math.max(0, s2 - eb * dt) / s2); }
      sk.throttle = tuckK && !brake;
    }
    // Skøyting: hvert fraspark gir fart, mest midt i taket. Kreftene tar slutt hvis du presser lenge, særlig i motbakke.
    if (skate) {
      const a0 = sk.skateP || 0; sk.skateP = a0 + dt * Math.PI * 2 / 1.15;
      if (Math.floor(sk.skateP / Math.PI) !== Math.floor(a0 / Math.PI)) sfx('skate');
      // Effekten (watt per kilo) bestemmer farten: lett på flatmark, tungt i motbakke, og mindre krefter gir mindre effekt
      const watt = 2.6 + 2.8 * (sk.stamina ?? 1), push = Math.min(3.4, watt / Math.max(sp, 1.5)) * (0.4 + 1.2 * Math.abs(Math.sin(sk.skateP))) / 1.16 * dt;
      v.x += fx * push; v.y += fy * push; v.z += fz * push;
      SKP.skateA = sk.skateP; sk.poleP = (sk.skateP / Math.PI) % 1;
      // Fiskebein: i bratte motbakker går du opp med skiene i V. Sakte, men du kommer alltid opp, også når kreftene er brukt opp.
      const up = fy / (Math.hypot(fx, fz) || 1);
      if (up > 0.12) {
        const vh = (1.1 + 1.0 * (sk.stamina ?? 1)) * clamp(1.3 - up, 0.5, 1), vf2 = v.x * fx + v.y * fy + v.z * fz;
        if (vf2 < vh) { const d = (vh - vf2) * (1 - Math.exp(-5 * dt)); v.x += fx * d; v.y += fy * d; v.z += fz * d; }
        sk.tech = 'herring';
      }
    } else SKP.skateA = null;
    // Festesonen under skia: står du stille i en motbakke uten å presse, glir du ikke bakover
    if (xc && !skate && !poling && !brake) {
      const vf3 = v.x * fx + v.y * fy + v.z * fz;
      if (vf3 < 0 && fy > 0.04 && sp < 2.5) { const k = 1 - Math.exp(-10 * dt); v.x -= fx * vf3 * k; v.y -= fy * vf3 * k; v.z -= fz * vf3 * k; }
    }
    if (xc) {
      // Flatt tåler du lenge, motbakker og høy fart tapper kreftene. Glid og nedoverbakker gir dem tilbake.
      const climb = clamp(v.y, 0, 1.5), work = skate ? 0.003 + climb * 0.018 : poling ? 0.002 + climb * 0.018 : 0;
      sk.stamina = work ? Math.max(0, (sk.stamina ?? 1) - work * dt) : Math.min(1, (sk.stamina ?? 1) + (sp < 2 ? 0.06 : v.y < -0.3 ? 0.045 : 0.03) * dt);
    }
    pressStep(dt, pressK, I.tuck);
    chargeJump(dt, I, steer, Gr, n);
    if (n.y < 0.5 && sp > 9 && !PQ.o) { crash('Off the cliff!', 'That was a bit too steep'); return; }
  } else {
    v.y -= 9.81 * dt;
    const sp = v.length(); v.multiplyScalar(Math.max(0, sp - 0.003 * sp * sp * dt) / (sp || 1));
    sk.air += dt;
    // Første gang du er lenge i lufta uten triks: et hint om tastene
    if (!skiTips.air && sk.air > 0.55 && Gr.tricks && !sk.flipV && !sk.spinV && Math.abs(sk.spin) < 0.1 && Math.abs(sk.flip) < 0.1 && !sk.grab && !sk.style && !sk.jump) { skiTips.air = true; flash('Try a trick!', I.th ? '↓ ↑ flip · ← → spin · W/S/A/D grab · Q style' : 'S/W flip · A/D spin · Q/E grab · Shift+W nose', 2.4); }
    // Triks: S = backflip, W = frontflip, A/D = skru. Rotasjonen fortsetter når du slipper.
    if (!Gr.tricks && (brake || tuck) && !sk.trickHint) { sk.trickHint = true; flash('No tricks on ' + Gr.name.toLowerCase(), 'Switch to skis, snowboard or bike with G', 1.6); }
    if (Gr.tricks && !sk.akja && !(sk.comp && sk.comp.kind === 'cross')) {
      // Taster du holdt da du tok av (hukk, brems eller sving), teller ikke før du slipper og trykker på nytt. Unntaket er
      // satsen uten hjelp (Space + A/D eller W/S): da fortsetter rotasjonen så lenge du holder tastene videre.
      const th = I.th;
      // Q og E låses ikke: holder du Q fra bakken (staking) inn i lufta, blir det et grep med en gang
      if (sk.air <= dt + 1e-9) sk.lock = th ? { b: I.brake, t: I.tuck, s: !!steer, g: skidKey && sk.hG, q: false, e: false }
        : { b: brake && sk.hB > 0.4 && !(sk.airL && sk.airL.setF > 0), t: tuck && sk.hT > 0.4 && !(sk.airL && sk.airL.setF < 0), s: !!steer && sk.hS > 0.25 && !(sk.airL && sk.airL.setS), g: skidKey && sk.hG, q: false, e: false };
      const Lk = sk.lock || {}; if (!I.brake) Lk.b = false; if (!I.tuck) Lk.t = false; if (!steer) Lk.s = false; if (!skidKey) Lk.g = false; if (!I.pole) Lk.q = false; if (!I.grabE) Lk.e = false;
      const qRaw = I.pole && !Lk.q, eK = !!I.grabE && !Lk.e, qK = qRaw && sk.gear === 'ski';
      // Retningene som velger grep og stil. Tohåndsstyring: W/S/A/D griper direkte i lufta (venstre hånd), mens høyre hånd
      // roterer med piltastene. Klassisk: hold Shift, så velger retningen grepet.
      const gW = th ? I.tuck && !Lk.t : I.tuck, gS = th ? I.brake && !Lk.b : I.brake, gA = th ? left && !Lk.s : left, gD = th ? right && !Lk.s : right;
      const anyDir = gW || gS || gA || gD, shiftK = skidKey && !Lk.g;
      // Q eller E er alltid et grep, også mens du holder skru- eller saltotasten: Q mute, E japan, begge truck driver
      // (brett: melon, indy, method). Skruen og saltoen fortsetter mens du holder grepet. Shift sammen med en retning
      // velger grep etter retningen (Shift + W er nesegrepet, Shift + Q blunt), og Shift + E er stiltriksene.
      const styleK = eK && shiftK && sk.gear === 'ski';
      const qGrab = qRaw && !shiftK, keyGrab = qGrab || (eK && !shiftK);
      const grabKey = th ? shiftK || (anyDir && !qK) || keyGrab : (shiftK && !styleK) || keyGrab;
      // Grab: hvilket grep det blir, kommer an på retningen (nese, hale, japan, safety, og to taster for doble grep).
      // Uten retning velges det etter hvordan du roterer.
      if ((sk.gear === 'ski' || sk.gear === 'board') && grabKey && sk.air > 0.06) {
        const board = sk.gear === 'board', dir = anyDir || qK || keyGrab, L = GRABS[board ? 'board' : 'ski'];
        let id = keyGrab ? (board ? (qGrab && eK ? 'method' : qGrab ? 'melon' : 'indy') : (qGrab && eK ? 'truck' : qGrab ? 'mute' : 'japan'))
          : grabSelect(board, gW, gS, gA, gD, sk.flipV, sk.spinV, qK);
        if (!sk.grab) sk.grab = { t: 0, id, name: L[id].name, rel: false, dir: !!dir, key: keyGrab };
        if (!sk.grab.rel) {
          sk.grab.t += dt;
          if ((dir || !sk.grab.dir) && id !== sk.grab.id && sk.grab.id !== 'iron') { sk.grab.id = id; sk.grab.name = L[id].name; sk.grab.dir = sk.grab.dir || !!dir; }
          sk.grab.key = keyGrab && !shiftK;
          // Holder du halegrepet lenge, krysser du skiene: iron cross
          if (!board && sk.grab.id === 'tail' && sk.grab.t > 0.7) { sk.grab.id = 'iron'; sk.grab.name = L.iron.name; }
        }
      } else if (sk.grab) sk.grab.rel = true;
      // Shift + E: stiltriks (daffy, spread eagle, backscratcher, twister). Retningen velger stilen, uten retning daffy.
      if (styleK && sk.air > 0.06) {
        const id = styleSelect(gW, gS, gA, gD);
        if (!sk.style) sk.style = { t: 0, id, name: STYLES[id].name, rel: false };
        if (!sk.style.rel) { sk.style.t += dt; if (id !== sk.style.id && anyDir) { sk.style.id = id; sk.style.name = STYLES[id].name; } }
      } else if (sk.style) sk.style.rel = true;
      // Rotasjonen: piltastene (tohånd). Klassisk: de samme tastene, når du ikke holder et grep eller en stil.
      // Et grep med Q eller E låser ikke tastene: skru og salto styres videre. Grep og stil med Shift + retning bruker tastene.
      const grabbing = (sk.grab && !sk.grab.rel && !sk.grab.key) || (sk.style && !sk.style.rel);
      const fk = th ? I.rf : grabbing ? 0 : (I.brake && !Lk.b ? 1 : 0) - (I.tuck && !Lk.t ? 1 : 0), st2 = th ? I.rs : grabbing || Lk.s ? 0 : steer;
      airRot(dt, fk, st2, !!(sk.grab && !sk.grab.rel));
    }
    sk.flip += sk.flipV * dt; sk.spin += sk.spinV * dt;
  }
  sk.jumpReq = false;
  const ny = p.y + v.y * dt;
  p.x += v.x * dt; p.z += v.z * dt;
  if (!inMap(p.x, p.z, 25)) { p.x = clamp(p.x, -HALF + 26, HALF - 26); p.z = clamp(p.z, -HALF + 26, HALF - 26); v.set(0, 0, 0); flash('The map ends here', '', 1.2); }
  const gh = hS(p.x, p.z);
  // Inn i den bratte baksiden av et hopp
  if (gh - Math.max(p.y, ny) > 0.7) { crash('Straight into the kicker wall!', 'Ride into the jump from the gentle side'); return; }
  if (sk.ground) {
    if (ny - 0.5 * 9.81 * dt * dt > gh + 0.004) { pipeAssist(); takeoff(); airStart(popOff()); p.y = ny; if (v.length() > 6 && !sled && mode === 'ski') liftOffSnow(); }
    else p.y = gh;
  } else {
    p.y = ny;
    if (p.y <= gh) {
      const n = nS(p.x, p.z), vn = v.x * n.x + v.y * n.y + v.z * n.z;
      p.y = gh; sk.ground = true;
      jlTouch(vn);
      if (vn < (sled ? -9 : -13 - 3 * trickE())) { jlQ('fall'); crash(sled ? 'The sled flipped!' : 'Hard landing!', sled ? 'The sled can’t handle big jumps' : 'Bend your knees next time'); return; }
      if (sk.air > 0.25) { sfx('land', -vn); sk.landKick = -vn; sk.landBig = smooth(1.3, 2.4, sk.air); }
      if (!landTrick(vn)) return;
      v.x -= vn * n.x; v.y -= vn * n.y; v.z -= vn * n.z;
      if (sk.air > 0.3) sprayBurst(Math.min(60, Math.round(-vn * 8)), 1.5 - vn * 0.15);
    }
  }
  if (gh < 0.9) { crash('Splash!', 'You ended up in the sea'); return; }
  const hb = bldgAt(p.x, p.z, 0.4);
  if (hb && p.y < gh + hb.h + 2) { crash('Straight into a wall!', 'People live here'); return; }
  // Trær
  const sp = v.length(), gx = sk.gear === 'groomer' ? 2.1 : 0;
  for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) {
    if (i < 0 || j < 0 || i >= N || j >= N) continue;
    const c = cellTrees(i, j, _tb);
    for (let t = 0; t < c; t++) {
      const tx = _tb[t * 4], tz = _tb[t * 4 + 1], R = 0.45 + _tb[t * 4 + 2] * 0.35 + (_tb[t * 4 + 3] >= 3 ? 0.5 : 0) + gx, d = dist2d(p.x, p.z, tx, tz);
      if (!(d < R && p.y < hAt(tx, tz) + 6)) {
        // Suser du tett forbi, drysser det snø fra greinene
        if (!gx && d < R + 1.6 && sp > 6 && Math.random() < dt * 2.5 && typeof treeSnow === 'function') treeSnow(tx, tz, _tb[t * 4 + 2], _tb[t * 4 + 3], false);
        // Like forbi stammen i fart: et nesten-treff i flow-kjeden (teller når treet er bak deg)
        if (!gx && d >= R && d < R + 0.9 && sp > 9 && p.y < hAt(tx, tz) + 5) flowTreeNear(tx, tz, R, _tb[t * 4 + 3]);
        continue;
      }
      if (gx) { groomPush(tx, tz, R + 0.02); continue; }
      // Rett på stammen: du går over ende. Streifer du treet, dyttes du til siden, mister fart og får snø over deg.
      const nx = (p.x - tx) / (d || 1), nz = (p.z - tz) / (d || 1), vin = -(v.x * nx + v.z * nz);
      if (sp > 4 && vin > Math.max(5.5, sp * 0.72)) { crash(`Straight into a ${TREE_NAMES[_tb[t * 4 + 3]] || 'tree'}!`, 'Look for the gaps between the trees'); return; }
      if (vin > 0) { v.x += vin * nx; v.z += vin * nz; }
      flowTreeHit(tx, tz);
      v.multiplyScalar(sp > 4 ? 0.82 : 0.5); p.x = tx + nx * R; p.z = tz + nz * R;
      if (sp > 3 && !(sk.brushT > 0)) { sk.brushT = 0.5; sk.shake = Math.max(sk.shake || 0, 0.55); sfx('brush', Math.min(1, sp / 14)); if (typeof treeSnow === 'function') treeSnow(tx, tz, _tb[t * 4 + 2], _tb[t * 4 + 3], true); }
    }
    // Steiner som stikker opp av snøen. Hopper du over dem, går det bra.
    const c2 = cellRocks(i, j, _rb);
    for (let t = 0; t < c2; t++) {
      const rx = _rb[t * 4], rz = _rb[t * 4 + 1], R = _rb[t * 4 + 2];
      if (dist2d(p.x, p.z, rx, rz) < R * 0.8 + 0.25 + gx * 0.8 && p.y < hAt(rx, rz) + _rb[t * 4 + 3] - 0.1) {
        if (gx) { groomPush(rx, rz, R * 0.8 + 0.27 + gx * 0.8); continue; }
        if (sp > 4) { crash(R > 1 ? 'Straight into a boulder!' : 'Hit a rock!', 'Rocks stick out of the snow off the piste'); return; }
        // Sakte: du glir rundt steinen i stedet for å bli stående fast
        const dx = p.x - rx, dz = p.z - rz, dl = Math.hypot(dx, dz) || 1, nx = dx / dl, nz = dz / dl, vn = v.x * nx + v.z * nz;
        if (vn < 0) { v.x -= vn * nx; v.z -= vn * nz; }
        p.x = rx + nx * (R * 0.8 + 0.27); p.z = rz + nz * (R * 0.8 + 0.27);
      }
    }
  }
  sk.dist += sp * dt;
  if (!G.flags.skied && sk.dist > 400) { G.flags.skied = true; checkGoals(); }
  sk.safeT += dt;
  if (sk.ground && sk.safeT > 0.6 && sp < 30 && !inForest) { sk.safeT = 0; sk.lastSafe = { x: p.x, z: p.z, psi: sk.psi }; }
  sk.top = Math.max(sk.top, sp);
}

// Kameraet løfter seg over steinblokker i stedet for å havne inni dem
function camOverRocks(x, z) {
  const [ci, cj] = cellOf(x, z); let y = -1e9;
  for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) {
    const c = cellRocks(i, j, _rb);
    for (let t = 0; t < c; t++) if (dist2d(x, z, _rb[t * 4], _rb[t * 4 + 1]) < _rb[t * 4 + 2] * 1.6 + 1.2) y = Math.max(y, hAt(_rb[t * 4], _rb[t * 4 + 1]) + _rb[t * 4 + 3] + 0.15 * _rb[t * 4 + 2] + 1.8);
  }
  return y;
}
const _kFrame = new Set();
function skiFrame(dt) {
  // Repris: verden står stille mens opptaket spilles av
  if (RP.on) { replayFrame(dt); return; }
  // Innstillingene åpnet fra ski: alt står stille til dialogen er lukket
  if (sk.hold) { if (document.getElementById('modal').hidden) sk.hold = false; else return; }
  if (sk.wing) { wingFrame(dt); return; }
  if (shoot) stepShoot(dt);
  const steps = Math.min(12, Math.ceil(dt * 120));
  if (!(sk.comp && sk.comp.done)) {
    // Ble en tast trykket eller sluppet i løpet av bildet, får hvert fysikksteg tastene slik de var midt i steget
    const t1 = performance.now(), t0 = t1 - dt * 1000;
    if (KEYLOG.length && KEYLOG[KEYLOG.length - 1].t > t0) {
      const k0 = _kFrame; k0.clear(); keys.forEach(k => k0.add(k));
      for (let i = 0; i < steps; i++) { keysAt(t0 + (i + 0.5) / steps * (t1 - t0), k0, keys); skiPhysics(dt / steps); }
      keys.clear(); k0.forEach(k => keys.add(k));
    } else for (let i = 0; i < steps; i++) skiPhysics(dt / steps);
  }
  jlFrame();
  stepComp(dt); compFrame(dt); missionFrame(dt); flowFrame(dt);
  skiCam(dt, skiBody(dt)); rpRecord(dt); stepDrift(dt); stepTracks(dt); groomDriveStep(dt); frCam(dt); peopleFrame(dt);
  p2Frame(dt);
  const p = sk.pos, sp = sk.vel.length();
  jumpAfter(dt);
  updateTrees(p.x, p.z, 340, false, p2On() ? sk2.pos : null);
  // Nær en heis?
  sk.nearLift = null;
  if (!sk.ride && sk.crash <= 0 && sp < 9 && sk.gear !== 'groomer') for (const L of G.lifts) if (dist2d(p.x, p.z, L.a.x, L.a.z) < 45) { sk.nearLift = L; break; }
  sk.nearRange = !sk.ride && !sk.comp && !shoot && sk.crash <= 0 && sp < 5 ? G.bldgs.find(B => B.type === 'range' && dist2d(p.x, p.z, B.x, B.z) < 35) || null : null;
  if (sk.msgT > 0) sk.msgT -= dt;
  sk.pisteT = (sk.pisteT || 0) - dt;
  if (sk.pisteT <= 0) { sk.pisteT = 0.25; sk.piste = sk.ride ? null : currentPiste(); sk.condO = skierCond(); }
  skiLight.intensity = U.uNight.value * (sk.piste && sk.piste.lit && sk.piste.open ? 1.6 : 0.25);
}
// Kroppen: høyde over snøen, hukk, plog, sideleaning og rotasjon i lufta. Brukes for begge spillerne.
function skiBody(dt) {
  if (sk.rag && sk.crash > 0 && ragPose(dt)) { SKP.aw = 0; return 0; }
  const p = sk.pos, m = sk.model;
  const q = sk.rail || sk.ride ? null : parkQuery(p.x, p.z), inPark = !!(q && q.o && q.h > 0.02), C = sk.condO;
  const sink = C && !inPark && !sk.rail && !sk.jump ? (C.sink + (sk.sinkExtra || 0)) * gearOf().sinkK : 0;
  const powder = !sk.piste && !sk.ride && !sk.rail && !inPark && sk.ground && sink >= 0.1;
  sk.powder = powder;
  const onJump = JUMPS().length && !sk.ride && jumpQuery(p.x, p.z);
  const yT = sk.ride || (sk.jump && sk.jump.phase !== 'out') ? 0 : sk.rail ? sk.rail.lift : onJump ? 0.05 : inPark ? q.o.lift : sk.piste ? 0.38 - sink * 0.6 : -sink;
  sk.yOff = lerp(sk.yOff || 0, yT, 1 - Math.exp(-(sk.rail ? 30 : 6) * dt));
  m.position.set(p.x, sk.ride ? p.y : Math.max(p.y, hAt(p.x, p.z) - 0.05) + sk.yOff, p.z);
  const n = sk.ground && !sk.rail ? nS(p.x, p.z) : { x: 0, y: 1, z: 0 };
  const fx = Math.sin(sk.psi), fz = Math.cos(sk.psi);
  let pitch = Math.atan((n.x * fx + n.z * fz) / Math.max(n.y, 0.2));
  // I lufta følger skiene banen, og det siste stykket legges de etter bakken der du lander, slik en skiløper treffer
  // landingen. På vei opp peker skiene bare halvt så bratt som banen (switch: halene): skiløperen legger dem inn under seg.
  // Skrur du, skrur kroppen rundt denne vinklingen.
  if (!sk.ground && !sk.rail && !sk.ride && !sk.jump && !sk.wing && !sk.akja && sk.crash <= 0) {
    const vf = sk.vel.x * fx + sk.vel.z * fz, tl = airLeft(), e = 1.2;
    const pa = -Math.atan2(sk.vel.y, Math.abs(vf)) * (vf < 0 ? -1 : 1), path = clamp(sk.vel.y > 0 ? 0.5 * pa : pa, -0.7, 0.7) * smooth(2, 6, Math.abs(vf));
    const land = Math.atan(clamp((hS(sk.alX - fx * e, sk.alZ - fz * e) - hS(sk.alX + fx * e, sk.alZ + fz * e)) / (2 * e), -1.2, 1.2));
    sk.airPitch = lerp(sk.airPitch ?? pitch, lerp(land, path, smooth(0.15, 0.55, tl)), 1 - Math.exp(-7 * dt));
    pitch = sk.airPitch;
  } else sk.airPitch = pitch;
  const sp = sk.vel.length(), P = sk.pose, sit = !!(sk.ride && !onGroundLift(sk.ride.L.type) && sk.ride.L.type !== 'tram') || !!(sk.jump && sk.jump.phase === 'gate') || !!(sk.soft && sk.crash > 0);
  // W i svingen med simulering er vekt fram, ikke full hukk
  const atk = simOn() && sk.sim && sk.ground && sk.tuck && Math.abs(sk.steer) > 0.3;
  // Atletisk grunnstilling: knærne alltid litt bøyd (0,26), dypere med farten og i svingen.
  // Knærne tar også opp terrenget: når bakken skifter helning fort (kuler, overganger), bøyer de seg mer et øyeblikk.
  const dPitch = sk.ground && dt > 0 ? Math.abs(pitch - (sk.pitchPrev ?? pitch)) / dt : 0; sk.pitchPrev = pitch;
  sk.absorb = lerp(sk.absorb || 0, sk.ground && !sk.rail ? clamp(dPitch * 0.09, 0, 0.3) : 0, 1 - Math.exp(-(dPitch * 0.09 > (sk.absorb || 0) ? 14 : 3) * dt));
  let cT = atk ? 0.55 : sk.tuck ? 1 : sk.tech === 'hockey' ? 0.55 : sk.tech === 'skid' ? 0.38 : sk.tech === 'plough' ? 0.3 : 0.26 + Math.min(sp / 40, 0.18) + Math.abs(sk.steer) * 0.24 + sk.absorb;
  if (!sk.ground && !sk.ride) cT = sk.grab && !sk.grab.rel ? 1 : sk.airL ? 0.35 + 0.65 * sk.airL.tuck - 0.22 * (sk.airL.ext || 0) : 0.55;
  // På railen: litt lavere, og lavere jo mer du må balansere
  if (sk.rail && sk.railS) cT = 0.4 + Math.min(0.25, Math.abs(sk.railS.bal || 0) * 1.4);
  if (sk.ride) cT = 0.25;
  if (sk.loadOn && sk.ground) cT = Math.max(cT, 0.45 + 0.45 * sk.load);
  // Satsen: holder du en trikseknapp inn mot kanten, synker du sammen og lader
  if (sk.ground && !sk.ride) cT = Math.max(cT, 0.62 * Math.max(Math.abs(sk.setF || 0), Math.abs(sk.setS || 0)));
  // Opp hoppkanten synker du sammen i overgangen (kroppen lades), og strekker deg ut i satsen på kanten (se airPose)
  if (sk.ground && !sk.ride && !sk.rail && inPark && q.o.T.kind === 'kick' && sk.vel.y > 0.8) cT = Math.max(cT, 0.42 + 0.18 * smooth(0.8, 4, sk.vel.y));
  if (sk.jump) { const ph = sk.jump.phase; cT = ph === 'inrun' ? 1 : ph === 'flight' ? 0.15 : ph === 'gate' ? 0.4 : cT; SKP.tele = ph === 'out' && !sk.jump.fell && (sk.jump.teleGood || sk.jump.teleLate) && sk.jump.landT < 1.6 ? 1 : 0; if (SKP.tele) cT = 0.6; }
  if (sk.crash > 0) cT = sk.soft ? 0.85 : 0.5;
  if (sk.getUp > 0) cT = 0.55 + 0.45 * smooth(0, 1, sk.getUp);
  P.c = lerp(P.c, cT, 1 - Math.exp(-8 * dt));
  P.plough = lerp(P.plough, sk.tech === 'plough' && !sk.ride ? 1 : 0, 1 - Math.exp(-10 * dt));
  // Simuleringen: sk.psi er der skiene faktisk peker, og kroppen lener seg etter sidekraften fra snøen
  const simV = simOn() && sk.sim && sk.ground && !sk.ride && !sk.rail && !sk.jump && sk.crash <= 0 && sk.tech !== 'plough';
  P.hyaw = lerp(P.hyaw || 0, sk.rail ? (sk.railRot || 0) : sk.railHop && !sk.ground ? sk.railHop.rot : simV ? 0 : sk.tech === 'hockey' ? (sk.lastSteer || 1) * 1.3 : sk.tech === 'skid' ? sk.steer * 0.35 : 0, 1 - Math.exp(-9 * dt));
  if (simV) simPose(dt, P);
  // Tråkkemaskinen lener seg ikke inn i svingen: den følger bare terrenget på tvers
  else if (sk.gear === 'groomer' && !sk.ride) { const n = nS(sk.pos.x, sk.pos.z), c = Math.cos(sk.psi), s = Math.sin(sk.psi); P.lean = lerp(P.lean, -Math.asin(clamp(n.x * c - n.z * s, -0.6, 0.6)), 1 - Math.exp(-6 * dt)); }
  // I lufta lener ikke kroppen inn i noen sving: A/D er skru der, og skruen går rundt en loddrett akse
  else P.lean = lerp(P.lean, sk.ride || (!sk.ground && !sk.rail) ? 0 : -sk.steer * clamp(sp / 14, 0.15, 1) * 0.55, 1 - Math.exp(-6 * dt));
  // Balansen på railen: vippingen er en fjær som dyttes av små ujevnheter (mest på smale rails), og kroppen retter
  // den opp med hofta og armene. Switch-ups gir et lite hopp i knærne, og overkroppen leder vridningen.
  if (sk.rail && sk.railS && sk.crash <= 0) {
    const R = sk.railS, narrow = sk.rail.T.w < 0.5 ? 1 : 0.4, nz = (Math.sin(P.t * 7.3) * 0.6 + Math.sin(P.t * 12.9 + 1.7) * 0.4 + (Math.random() - 0.5) * 1.2) * narrow * 2.2;
    R.bal = R.bal || 0; R.balV = R.balV || 0;
    R.balV += (nz - R.bal * 55 - R.balV * 6) * dt; R.bal = clamp(R.bal + R.balV * dt, -0.22, 0.22);
    P.lean = R.bal * 0.6;
    if (R.hop) { P.abV = (P.abV || 0) - 1.6 * R.hop; R.hop = 0; }
  }
  P.t = (P.t || 0) + dt;
  const plant = sp < 5 && sk.ground && !sk.ride && sk.crash <= 0 && sk.poleP < 0 && (keys.size || touchKeys.size) ? Math.max(0, Math.sin(P.t * 4.5)) : 0;
  const pp = sk.ground && !sk.ride && sk.crash <= 0 ? sk.poleP : -1;
  skierStyle(dt, sp);
  // Satsen i kroppen: armene svinges bak og ned før en backflip og opp før en frontflip, og overkroppen vris opp
  // mot skruen (motsatt vei først, som en fjær)
  { const k6 = 1 - Math.exp(-9 * dt), on = sk.ground && !sk.ride && !sk.rail;
    P.setF = lerp(P.setF || 0, on ? sk.setF || 0 : 0, k6); P.setS = lerp(P.setS || 0, on ? sk.setS || 0 : 0, k6);
    SKP.armSet = P.setF;
    if (Math.abs(P.setS) > 0.01) { SKP.twist = clamp((SKP.twist || 0) - P.setS * 1.7, -2.4, 2.4); SKP.look = clamp((SKP.look || 0) - P.setS * 0.45, -0.9, 0.9); } }
  if (simV) {
    // Skiene står på den kanten fysikken regner med: det kroppen ikke lener, tar knær og ankler
    const S = sk.sim;
    // Skiene står aldri flatere enn kroppen heller: da ville du falt innover
    let rel = -S.edge - P.lean; if (rel * S.edge > 0) rel *= 0.15;
    P.edge = lerp(P.edge || 0, clamp(rel, -0.75, 0.75), 1 - Math.exp(-12 * dt));
    SKP.twist = clamp((SKP.twist || 0) + S.slip * 1.6, -1.6, 1.6); SKP.look = clamp((SKP.look || 0) + S.slip * 0.5, -0.7, 0.7);
  }
  // Switch: hodet og overkroppen vris så du ser bakover over skulderen, dit du kjører
  { const vf = sk.vel.x * Math.sin(sk.psi) + sk.vel.z * Math.cos(sk.psi);
    if (sk.ground && !sk.ride && sk.crash <= 0 && vf < -1.5) { if (!sk.swSide) sk.swSide = (sk.steer || 0) > 0 ? 1 : -1; P.swk = lerp(P.swk || 0, 1, 1 - Math.exp(-6 * dt)); }
    else { P.swk = lerp(P.swk || 0, 0, 1 - Math.exp(-6 * dt)); if (P.swk < 0.02) sk.swSide = 0; }
    if (P.swk > 0.01) { const sd = sk.swSide || 1; SKP.look = clamp((SKP.look || 0) + 1.2 * sd * P.swk, -1.4, 1.4); SKP.twist = clamp((SKP.twist || 0) + 0.6 * sd * P.swk, -1.6, 1.6); } }
  // Vinkling: beina legger seg inn, overkroppen holdes nærmere loddrett
  SKP.upright = simV ? P.lean * 0.46 : 0;
  // Kroppsspråk: hodet ser ned mot landingen, armene balanserer i lufta, hånda streifer snøen i dype svinger
  const inAir = !sk.ground && !sk.ride && !sk.rail && sk.crash <= 0, k8 = 1 - Math.exp(-8 * dt);
  // Armene ut: når kroppen åpner seg for å bremse rotasjonen, og når du vakler etter en landing (mest mens du redder den).
  // Mens du skrur, holdes de inntil kroppen.
  const AL = sk.airL, rotL = AL && (Math.abs(AL.f) > 0.3 || Math.abs(AL.s) > 0.3);
  const aoT = inAir && rotL && !sk.jump ? (AL.ext || 0) * 0.55 : sk.rail && sk.railS ? 0.35 + Math.min(0.55, Math.abs(sk.railS.bal || 0) * 3) + Math.abs(P.press || 0) * 0.3 : sk.wobble > 0 && sk.ground ? (sk.save ? 0.9 : 0.45) + 0.35 * Math.sin(P.t * 9) : Math.min(0.6, (P.ab || 0) * 1.2);
  SKP.armOut = lerp(SKP.armOut || 0, aoT, k8);
  // Armene på ski: hengende i rolig kjøring, opp foran brystet i svinger i fart (og i skrens og stopp), etter hvor krapp svingen
  // er og hvilken vei den går. På railen og i lufta er de halvveis oppe (resten styres av balansen og luftposituren).
  { const onG = sk.ground && !sk.rail && !sk.ride && sk.crash <= 0;
    const kT = onG ? smooth(3.5, 9, sp) * Math.max(smooth(0.06, 0.4, Math.abs(sk.steer || 0)), sk.tech === 'hockey' || sk.tech === 'skid' ? 1 : 0, sk.tech === 'plough' ? 0.5 : 0) : sk.ride ? 0 : 0.6;
    SKP.armK = lerp(SKP.armK || 0, kT, 1 - Math.exp(-5 * dt));
    SKP.armTurn = lerp(SKP.armTurn || 0, onG ? clamp((sk.steer || 0) * 1.4, -1, 1) : 0, 1 - Math.exp(-6 * dt)); }
  SKP.headPitch = lerp(SKP.headPitch || 0, inAir && !sk.jump && airLeft() < 0.7 ? 0.45 : 0, 1 - Math.exp(-5 * dt));
  let dk = simV && sp > 6 ? smooth(0.78, 1.0, Math.abs(P.lean)) : 0;
  SKP.drag = SKP.drag || { side: 0, k: 0 }; if (dk > 0.05) SKP.drag.side = P.lean < 0 ? 0 : 1;
  // Etter en stor landing (se landTrick): hånda ned i snøen fra 0,05 til 0,9 s etter nedslaget
  { const LD = sk.landDrag; if (LD) { LD.t += dt; const w = sk.ground && !sk.rail && sk.crash <= 0 && LD.t < 0.9 ? smooth(0.05, 0.25, LD.t) * (1 - smooth(0.5, 0.9, LD.t)) : 0; if (w > dk) { dk = w; SKP.drag.side = LD.side; } if (LD.t >= 0.9 || !sk.ground) sk.landDrag = null; } } SKP.drag.k = lerp(SKP.drag.k, dk, k8);
  // Vekt fram og bak: hofta og overkroppen, og tuppene løftes i pudder når du sitter bak
  // Press: kroppen over tuppen eller halen, og skiene vippes
  // Press: vekten glir fram eller bak med fjær, så den svinger litt forbi før den legger seg
  { const tp = sk.press && (sk.ground || sk.rail) ? (sk.press.end === 'nose' ? 1 : -1) : 0; P.pressV = (P.pressV || 0) + ((tp - (P.press || 0)) * 120 - (P.pressV || 0) * 12) * dt; P.press = clamp((P.press || 0) + P.pressV * Math.min(dt, 1 / 30), -1.15, 1.15); }
  SKP.press = P.press;
  P.fa = lerp(P.fa || 0, clamp((simV ? clamp(sk.sim.fa || 0, -1, 1) : powder ? -0.35 : 0) + P.press * 0.9 - (sk.save && sk.ground ? sk.save.fa * 0.95 : 0), -1.2, 1.2), 1 - Math.exp(-8 * dt)); SKP.fa = P.fa; SKP.skiPitch = simV && powder ? -0.14 * Math.max(0, -P.fa) : 0;
  SKP.stepA = simV && sk.sim.stepA != null ? sk.sim.stepA : null; SKP.stepDir = simV ? sk.sim.stepDir : 0;
  // Snowboard i skru: hodet leder og finner landingen før kroppen, og overkroppen vris med skruen
  if (SKP.mode === 'board' && inAir && Math.abs(sk.spinV) > 0.8) {
    const d = Math.sign(sk.spinV), a = Math.abs(sk.spin), rem = Math.ceil(a / Math.PI - 0.03) * Math.PI - a;
    P.bLook = lerp(P.bLook || 0, d * Math.min(rem, 0.95), 1 - Math.exp(-12 * dt)); SKP.look = P.bLook; SKP.twist = clamp(sk.spinV / 6 * 0.6, -0.8, 0.8);
  } else P.bLook = 0;
  const cAb = Math.min(1.15, P.c + (sk.ground && !sk.ride ? P.ab || 0 : 0));
  if (sk.rail && sk.railS) SKP.twist = clamp((SKP.twist || 0) - ((sk.railS.rotT || 0) - (sk.railS.rot || 0)) * 1.1, -1.4, 1.4);
  poseSkier(pp >= 0 ? cAb + poleCrouch(pp) * (sk.tech === 'skate' ? 0.35 : 1) : cAb, P.plough, P.edge, plant, sit, pp);
  for (let i = 0; i < 2; i++) bendSki(SKP.ski[i], P.flex * (1 + (i ? 1 : -1) * clamp(P.ang, -1, 1) * 0.35));
  if (sk.off && !sk.ground && !sk.ride && sk.crash <= 0) offAxisPose(SKP.flipG);
  else SKP.flipG.rotation.set(sk.ground || sk.ride || sk.crash > 0 ? 0 : -sk.flip, sk.ground || sk.ride || sk.crash > 0 ? 0 : sk.spin, 0);
  // Etter en sketchy landing vakler kroppen fra side til side en liten stund
  const wob = (sk.wobble > 0 && sk.ground ? Math.sin(P.t * 17) * 0.24 * Math.min(1, sk.wobble * 1.6) : 0) + (sk.save && sk.ground ? sk.save.side * 0.34 : 0);
  m.rotation.set(sk.ride ? 0 : pitch, sk.psi + (sk.ride ? 0 : P.hyaw), sk.crash > 0 ? (sk.soft ? 0.22 * sk.soft.side : 1.35) : P.lean + wob + (sk.tech === 'hockey' && !simV ? -(sk.lastSteer || 1) * 0.25 : 0));
  poseGear();
  // Ski i lufta: egen positur der beina trekkes opp og skiene følger leggene. Den glir inn etter satsen og ut igjen i landingen.
  // Små dump og hopp på noen centimeter gir ingen luftpositur: bare når du har vært en stund i lufta, eller har mye lufttid igjen
  SKP.airT = sk.ground || sk.ride || sk.rail ? 0 : (SKP.airT || 0) + dt;
  if (!SKP.airT) SKP.airGo = false; else if (!SKP.airGo && (SKP.airT > 0.14 || airLeft() > 0.3)) SKP.airGo = true;
  const airOn = SKP.mode === 'ski' && SKP.airGo && !sk.jump && sk.crash <= 0;
  SKP.aw = sk.crash > 0 || sk.jump || SKP.mode !== 'ski' ? 0 : lerp(SKP.aw || 0, airOn ? 1 : 0, 1 - Math.exp(-(airOn ? 10 : 26) * dt));
  if (SKP.aw > 0.004) airPose(dt, airOn);
  else poseGrab(SKP.mode !== 'ski' && !sk.ground && !sk.ride && sk.grab && !sk.grab.rel ? sk.grab : null, dt);
  if (sk.jump) poseJumper(m);
  if (sit) m.position.y -= 0.35;
  if (sk.crash > 0) m.position.y -= sk.soft ? 0.3 : 0.25;
  if (sk.getUp > 0) m.position.y -= 0.55 * smooth(0, 1, sk.getUp);
  // Stavene: posituren er satt for hele kroppen, nå henger stavene etter og møter snøen (skifx.js)
  poleDyn(dt);
  return pitch;
}
function skiCam(dt, pitch) {
  const p = sk.pos, m = sk.model, sp = sk.vel.length(), P = sk.pose;
  // Kamera
  const vx = sk.vel.x, vz = sk.vel.z, hs = Math.hypot(vx, vz);
  let wx = Math.sin(sk.psi), wz = Math.cos(sk.psi);
  if (hs > 3 && !sk.ride) { wx = vx / hs; wz = vz / hs; }
  const k = 1 - Math.exp(-3.2 * dt);
  sk.camDir.x = lerp(sk.camDir.x, wx, k); sk.camDir.z = lerp(sk.camDir.z, wz, k);
  const cl = Math.hypot(sk.camDir.x, sk.camDir.z) || 1; sk.camDir.x /= cl; sk.camDir.z /= cl;
  // Fartsfølelse: litt tettere inn når du står eller kjører rolig, og mye videre i fart (det meste kommer mellom 8 og 30 m/s).
  // Kameraet holder seg nær i stedet for å trekke seg bakover, så bakken suser forbi rett under deg.
  const spd = sk.ride ? 0 : 1 - Math.exp(-Math.max(0, sp - 3) / 15);
  let back = 6.4 + sp * 0.012, up = 2.3 - spd * 0.35, side = 0;
  const fovT = (sk.ride ? 55 : 52 + 26 * spd) + (sk.cam === 'first' ? 14 : 0) + (flowSend() ? 4 : 0);
  if (Math.abs(camera.fov - fovT) > 0.05) { camera.fov = lerp(camera.fov, fovT, 1 - Math.exp(-4 * dt)); camera.updateProjectionMatrix(); }
  // Nært kamera: rett bak og litt over skuldrene, så du ser kroppen og skiene
  const close = sk.cam === 'close' && !sk.ride;
  if (close) { back = 3.3 + sp * 0.035; up = 1.45; }
  if (sk.ride) { back = 9; up = 3; side = 8; }
  // På heisen: kameraet glir sakte rundt vogna, fra skrått bak til skrått foran, så du ser stolen, folka og bakken under
  const rc = sk.ride && sk.ride.m ? sk.ride : null;
  if (rc) {
    const L = rc.L, T = LIFT_TYPES[L.type], th = lerp(Math.PI - 0.5, 0.6, smooth(0.05, 0.95, Math.min(rc.t, 1))) + Math.sin(U.uTime.value * 0.13) * 0.08;
    // Kameraet holder seg inne i heistraseen (der skogen er ryddet), og litt over vogna så det ser ned på den og bakken
    const R0 = L.type === 'tram' ? 20 : L.type === 'gondola' ? 11 : 8.5, lat = clamp(Math.sin(th) * R0, -(T.side + 2.5), T.side + 2.5), along = Math.cos(th) * R0;
    const ox = rc.m.elements[12], oy = rc.m.elements[13] - T.hang * 0.8, oz = rc.m.elements[14];
    rc.cx = ox + L.dx * along + L.px * lat; rc.cz = oz + L.dz * along + L.pz * lat; rc.cy = oy + (L.type === 'tram' ? 4.5 : 3.2);
    rc.lx = ox + L.dx * 2; rc.ly = oy - 0.6; rc.lz = oz + L.dz * 2;
  }
  // Tråkkemaskinen er stor: kameraet ligger lenger bak og høyere
  else if (sk.gear === 'groomer') { back = (close ? 10 : 13) + sp * 0.12; up = close ? 4.2 : 5.6; }
  // Lufta: med god lufttid kommer kameraet tett inn bak og litt til siden, i høyde med skiløperen, og ser rett på kroppen,
  // så skiløperen står midt i bildet og du ser hele rotasjonen. Glir tilbake etter landingen.
  const airCam = !sk.ground && !sk.ride && !sk.jump && !sk.wing && !sk.rail && sk.crash <= 0 && sk.air > 0.12 && sk.air + airLeft() > 1.15;
  if (airCam && !sk.airCamOn) sk.airCamSide = sk.spinV ? -Math.sign(sk.spinV) : (sk.airCamSide || 1);
  sk.airCamOn = airCam;
  sk.airCamK = lerp(sk.airCamK || 0, airCam ? 1 : 0, 1 - Math.exp(-(airCam ? 2.4 : 3) * dt));
  const ak = sk.airCamK;
  if (ak > 0.002) { back = lerp(back, close ? 3.8 : 4.4, ak); up = lerp(up, 1.15, ak); side = lerp(side, 2.0 * (sk.airCamSide || 1), ak); }
  let cx = p.x - sk.camDir.x * back + sk.camDir.z * side, cz = p.z - sk.camDir.z * back - sk.camDir.x * side;
  let cy = m.position.y + up;
  if (rc) { cx = rc.cx; cy = rc.cy; cz = rc.cz; }
  // Landingen: kameraet synker litt ned og fjærer tilbake
  sk.camDipV = (sk.camDipV || 0) + (P.camKick || 0) * 0.13; P.camKick = 0;
  sk.camDipV += (-(sk.camDip || 0) * 60 - sk.camDipV * 11) * dt;
  sk.camDip = clamp((sk.camDip || 0) + sk.camDipV * dt, -0.1, 0.9); cy -= sk.camDip;
  // Fartsfølelsen i bildet: uskarphet mot kantene fra rundt 60 km/t
  SPEEDFX = lerp(SPEEDFX, sk.ride || sk.crash > 0 ? 0 : smooth(16, 34, sp) * 0.85, 1 - Math.exp(-3 * dt));
  // Hopp: tv-kamera fra siden mens du svever
  const J = sk.jump, tv = J && (J.phase === 'flight' || (J.phase === 'out' && J.landT < 1.6)), PV = J && J.phase === 'gate' ? prevJumperCam() : null;
  if (PV) { const tvD = J.o.T.K < 60 ? 8 : 12; cx = PV.x + J.o.px * tvD - J.o.dx * 4; cz = PV.z + J.o.pz * tvD - J.o.dz * 4; cy = PV.y + 2.4; }
  else if (tv) { cx = p.x + J.o.px * 11 - J.o.dx * 5; cz = p.z + J.o.pz * 11 - J.o.dz * 5; cy = m.position.y + 2.2; }
  else if (J && J.phase !== 'out' && J.s < 16) { cx = p.x + J.o.px * 5 - J.o.dx * 1.5; cz = p.z + J.o.pz * 5 - J.o.dz * 1.5; cy = m.position.y + 1.6; }
  // Tilløpet: kameraet ligger bak langs sporet og vipper med det, så det glir jevnt gjennom radien mot hoppkanten
  const inrunCam = J && J.phase !== 'out' && !PV && !tv && J.s >= 16;
  if (inrunCam) { const a = J.ang || 0, ca = Math.cos(a), sa = Math.sin(a); cx = p.x - J.o.dx * ca * 7 + J.o.dx * sa * 2.2; cz = p.z - J.o.dz * ca * 7 + J.o.dz * sa * 2.2; cy = m.position.y + sa * 7 + ca * 2.2; }
  if (inMap(cx, cz)) cy = Math.max(cy, hAt(cx, cz) + (inrunCam ? 0.6 : close ? 1.0 : 1.5), inrunCam ? -1e9 : camOverRocks(cx, cz));
  sk.shake = Math.max(0, (sk.shake || 0) - dt * 2.5);
  const sh = sk.ground && !sk.ride ? Math.max(0, sp - 12) * 0.005 + sk.shake * 0.06 : 0;
  const fp = sk.cam === 'first' && sk.crash <= 0 && !PV && sk.gear !== 'groomer';
  fpBody(fp);
  if (fp) {
    // Se i fartsretningen, ned langs bakken, med litt risting i fart
    const air = !sk.ground && !sk.ride, vy = air ? clamp(sk.vel.y / Math.max(hs, 4), -0.8, 0.5) : -Math.tan(pitch) - 0.12;
    _fd.set(sk.camDir.x, vy, sk.camDir.z);
    if (sk.ride) _fd.set(Math.sin(sk.psi), 0.1, Math.cos(sk.psi));
    if (J && J.phase === 'flight') _fd.set(J.o.dx, clamp(J.vy / Math.max(J.vu, 1), -0.8, 0.3), J.o.dz);
    _fd.x += (Math.random() - 0.5) * sh * 0.5; _fd.y += (Math.random() - 0.5) * sh * 0.5;
    firstPersonCam(dt, _fd, sk.ride ? 0 : -P.lean * 0.6, air ? (sk.off ? offTilt() : -sk.flip) : 0, air ? sk.spin : 0);
  } else {
    _v.set(cx, cy, cz);
    camera.position.lerp(_v, 1 - Math.exp(-(9 + 5 * ak) * dt));
    if (PV) camera.lookAt(PV.x + J.o.dx * 5, PV.y + 0.6, PV.z + J.o.dz * 5);
    else if (J && J.phase !== 'out' && J.phase !== 'flight' && J.s < 16) camera.lookAt(p.x + J.o.dx * 3, m.position.y + 0.2, p.z + J.o.dz * 3);
    else if (inrunCam) { const a = J.ang || 0; camera.lookAt(p.x + J.o.dx * Math.cos(a) * 5, m.position.y + 0.9 - Math.sin(a) * 5, p.z + J.o.dz * Math.cos(a) * 5); }
    else if (tv) camera.lookAt(p.x + J.o.dx * 6, m.position.y + 0.6, p.z + J.o.dz * 6);
    else if (rc) camera.lookAt(rc.lx, rc.ly, rc.lz);
    else {
      const la = lerp(5, 0.5, ak);
      camera.lookAt(p.x + sk.camDir.x * la + (Math.random() - 0.5) * sh, m.position.y + lerp(close ? 0.85 : 1.1, 0.8, ak) + (Math.random() - 0.5) * sh, p.z + sk.camDir.z * la);
      // Kameraet legger seg litt inn i svingen sammen med deg
      sk.camRoll = lerp(sk.camRoll || 0, sk.ground && !sk.ride ? -clamp(P.lean, -1, 1) * 0.07 : 0, 1 - Math.exp(-4 * dt));
      camera.rotateZ(sk.camRoll);
    }
  }
}
function skiKeyDown(code) {
  // Repris: V starter og stopper, Esc og Space stopper
  if (RP.on) { if (code === 'KeyV' || code === 'Escape' || code === 'Space') stopReplay(); return; }
  if (code === 'KeyV' && !p2On()) { startReplay(); return; }
  if (sk.comp && sk.comp.fr && sk.comp.fr.phase === 'heli' && (code === 'Space' || code === 'Enter')) { frSkip(); return; }
  if (p2Key(code)) return;
  if (code === 'KeyM') { mmCycle(); return; }
  if (code === 'KeyN') { musicSkip(); return; }
  if (code === 'KeyH') { setHelp(sk.helpOff); return; }
  if (mission && missionKey(code)) return;
  if (sk.wing) { if (code === 'KeyC') toggleCam(); else if (code === 'Space') wingChute(); else if (code === 'KeyR' && sk.wing.phase !== 'done') startWingsuit(sk.wing.pk); else if (code === 'Escape') exitSki(); return; }
  if (shoot) { if (code === 'Space' || code === 'Enter') fireShot(); else if (code === 'Escape') exitSki(); return; }
  if (sk.jump && jumpKey(code)) return;
  if (code === 'KeyR' && sk.jump && !sk.comp) { startJumpRun(sk.jump.o); return; }
  if (code === 'Space') sk.jumpReq = sk.ground && !sk.ride && sk.crash <= 0;
  else if (code === 'KeyG' && !sk.comp && !sk.jump && !sk.ride) cycleGear();
  else if (code === 'KeyC') toggleCam();
  else if (code === 'KeyE') { if (sk.ride) sk.ride.t = 1; else if (!sk.ground) { /* i lufta er E et grep */ } else if (sk.nearLift) startRide(sk.nearLift); else if (sk.nearRange) trainShoot(); }
  else if (code === 'KeyR') { if (sk.comp) restartComp(); else { flowClear(); if (sk.start) placeSkier(sk.start.x, sk.start.z, sk.start.psi); sk.score = 0; flash('Restart', '', 1); p2Restart(); } }
  else if (code === 'Escape') exitSki();
}
function currentPiste() {
  const p = sk.pos; let best = null;
  for (const P of [...G.slopes, ...XCS()]) for (let k = 0; k < P.samples.length; k += 2) {
    const s = P.samples[k], d = dist2d(p.x, p.z, s.x, s.z);
    if (d < P.width * 0.65 + 6 && (!best || d < best.d)) best = { P, d };
  }
  return best && best.P;
}
