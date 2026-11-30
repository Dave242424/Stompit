/* ================= Utstyr: ski, snowboard og kjelke ================= */
// turn/grip/conv: svingevne, sidefeste og hvor mye skrens blir til fart. sinkK/powK: hvor mye pudder synker og bremser.
const GEAR = {
  ski: { name: 'Ski', turn: 1, grip: 1, conv: 1, fric: 1, sinkK: 1, powK: 1, tricks: true, jump: true, dirtF: 7 },
  board: { name: 'Snowboard', turn: 1.05, grip: 0.95, conv: 0.92, fric: 1.04, sinkK: 0.45, powK: 0.5, tricks: true, jump: true, skate: true, dirtF: 7 },
  sled: { name: 'Sled', turn: 0.6, grip: 0.55, conv: 0.4, fric: 1.1, sinkK: 1.25, powK: 1.7, tricks: false, jump: false, push: true, dirtF: 5 },
  bike: { name: 'Bike', turn: 1.3, grip: 1.25, conv: 0.95, fric: 1, sinkK: 2.2, powK: 2, tricks: true, jump: true, pedal: true, dirtF: 1, snowF: 1.8 },
  xc: { name: 'Cross-country', turn: 0.9, grip: 0.8, conv: 0.9, fric: 0.7, sinkK: 1.4, powK: 1.6, tricks: false, jump: true, xc: true, dirtF: 7 },
};
const GEAR_KEY = 'tromso-skitycoon-gear';
sk.gear = (() => { try { const g = localStorage.getItem(GEAR_KEY); return GEAR[g] ? g : 'ski'; } catch (e) { return 'ski'; } })();
// Skitypene: hver har sin egen fysikk. Tallene ganges med alpinskiene (grep, sving, synk …) eller erstatter dem
// (sidekutt i meter, luftmotstand, spenst i satsen, rotasjonsfart, hvor skjevt du kan lande, og hvor godt de tåler switch).
const SKI_TYPES = {
  allround: { name: 'All-mountain', desc: 'Good at everything: carving, park and a bit of powder.', m: {} },
  park: { name: 'Park twin-tips', desc: 'Twin tips, soft and poppy. Easy to land switch, more pop off the lip, quicker spins and more room for a sketchy landing. A little less grip, and a little slower.', m: { grip: 0.9, turn: 1.06, sidecut: 15, drag: 1.06, pop: 1.15, spin: 1.12, land: 1.15, sw: 1 } },
  race: { name: 'Race skis', desc: 'Stiff and sharp. The most grip and the highest top speed, but heavy in the air, slow to spin and they hate landing switch.', m: { grip: 1.25, conv: 1.1, turn: 0.94, sidecut: 21, drag: 0.9, pop: 0.88, spin: 0.85, land: 0.85, sw: 0, sinkK: 1.2 } },
  powder: { name: 'Powder skis', desc: 'Wide and rockered. They float on top of deep snow and keep the speed there, but they are slower edge to edge and grip less on hard snow.', m: { sinkK: 0.5, powK: 0.55, grip: 0.86, turn: 0.95, sidecut: 22, drag: 1.02, spin: 0.95, land: 1.05, sw: 0.6 } },
};
const SKI_KEY = 'stomp-skis';
let skiType = (() => { try { const v = localStorage.getItem(SKI_KEY); return SKI_TYPES[v] ? v : 'allround'; } catch (e) { return 'allround'; } })();
const SKI_GEAR = {};
for (const [k, T] of Object.entries(SKI_TYPES)) {
  const g = Object.assign({}, GEAR.ski, { drag: 1, pop: 1, spin: 1, land: 1, sw: 1, sidecut: 16 });
  for (const [f, v] of Object.entries(T.m)) g[f] = ['grip', 'turn', 'conv', 'fric', 'sinkK', 'powK'].includes(f) ? (g[f] || 1) * v : v;
  g.skiType = k; SKI_GEAR[k] = g;
}
const gearOf = () => sk.gear === 'ski' ? SKI_GEAR[skiType] : GEAR[sk.gear] || GEAR.ski;
function setSkiType(t) {
  if (!SKI_TYPES[t]) return;
  skiType = t; try { localStorage.setItem(SKI_KEY, t); } catch (e) { /* valgfritt */ }
  if (typeof applySkiLook === 'function') applySkiLook();
}
function setGear(g) {
  if (!GEAR[g]) return;
  if (typeof gearOK === 'function' && !gearOK(g)) { toast(GEAR_NEED[g] || 'Not available yet.', 'bad'); return; }
  sk.gear = g;
  try { localStorage.setItem(GEAR_KEY, g); } catch (e) { /* valgfritt */ }
  applyGearVisual();
  if (typeof applyHelp === 'function') applyHelp();
}
// Langrennsski brukes bare i langrennsløypa: de byttes tilbake når du går ut, og i alpinbakken
function xcGearOn() { if (sk.gear !== 'xc') { sk.autoXC = sk.gear; setGear('xc'); } }
function xcGearOff() { if (sk.autoXC && sk.gear === 'xc') setGear(sk.autoXC); sk.autoXC = null; }
function alpineGear() { xcGearOff(); if (typeof groomEnd === 'function') groomEnd(); if (sk.gear === 'xc') setGear('ski'); }
function cycleGear() {
  // På Stomp Mountain er det ingen langrennsløyper, så langrennsskiene er ikke med i rekken der
  const order = Object.keys(GEAR).filter(k => gearOK(k) && !GEAR[k].hidden && !(k === 'xc' && PLAY && PLAY.id === 'mountain'));
  const g = order[(order.indexOf(sk.gear) + 1) % order.length];
  setGear(g); sfx('gear'); gearStrip(order); if (typeof mtnAsSync === 'function' && PLAY && PLAY.id === 'mountain') mtnAsSync(); flash(GEAR[g].name, '', 1.4);
}
// Stripen som viser alt utstyret når du trykker G, med det du har nå uthevet. Forsvinner etter to sekunder.
let gearStripT = 0;
function gearStrip(order) {
  let el = $('sk-gear'); if (!el) return;
  const ic = { ski: 'ski', board: 'board' };
  el.innerHTML = '<span class="kbd">G</span>' + order.map(k => `<span class="gs-c${k === sk.gear ? ' on' : ''}">${ic[k] && typeof pcIcon === 'function' ? pcIcon(ic[k]) : ''}${esc(GEAR[k].name)}</span>`).join('');
  el.hidden = false; el.classList.remove('out'); clearTimeout(gearStripT);
  gearStripT = setTimeout(() => { el.classList.add('out'); gearStripT = setTimeout(() => { el.hidden = true; }, 260); }, 2000);
}
function boardMesh() {
  const g = new THREE.Group(), top = new THREE.MeshLambertMaterial({ color: 0x1E9AA8 }), base = new THREE.MeshLambertMaterial({ color: 0x15181B }), bind = new THREE.MeshLambertMaterial({ color: 0x22282E });
  g.add(box(0.27, 0.014, 1.24, base, 0, 0.007, 0));
  g.add(box(0.26, 0.012, 1.2, top, 0, 0.019, 0));
  for (const s of [-1, 1]) {
    const tip = box(0.27, 0.016, 0.2, top, 0, 0.045, s * 0.69); tip.rotation.x = s * -0.32; g.add(tip);
    g.add(box(0.28, 0.06, 0.13, bind, 0, 0.05, s * 0.25));
    g.add(box(0.02, 0.12, 0.13, bind, 0.13, 0.1, s * 0.25)); g.add(box(0.02, 0.12, 0.13, bind, -0.13, 0.1, s * 0.25));
  }
  return g;
}
function sledMesh() {
  const g = new THREE.Group(), wood = new THREE.MeshLambertMaterial({ color: 0x9C6A3A }), steel = new THREE.MeshLambertMaterial({ color: 0x6E767C }), red = new THREE.MeshLambertMaterial({ color: 0xB4312C });
  for (const s of [-1, 1]) {
    g.add(box(0.03, 0.03, 1.05, steel, s * 0.21, 0.015, -0.02));
    const curl = box(0.03, 0.03, 0.26, steel, s * 0.21, 0.09, 0.56); curl.rotation.x = -0.9; g.add(curl);
    g.add(box(0.05, 0.16, 0.05, wood, s * 0.21, 0.1, -0.35)); g.add(box(0.05, 0.16, 0.05, wood, s * 0.21, 0.1, 0.25));
    g.add(box(0.06, 0.05, 1.0, wood, s * 0.21, 0.2, -0.05));
  }
  for (let k = 0; k < 6; k++) g.add(box(0.46, 0.025, 0.12, k % 2 ? wood : red, 0, 0.23, -0.45 + k * 0.16));
  g.add(box(0.5, 0.04, 0.05, wood, 0, 0.2, 0.46));
  return g;
}
// Bytter modell: skiene, brettet eller kjelken, og hvordan kroppen står
function applyGearVisual() {
  if (!SKP.inner) return;
  const mode = sk.wing ? 'wing' : sk.jump ? 'ski' : sk.gear;
  if (!SKP.board) {
    SKP.board = boardMesh(); SKP.sled = sledMesh(); SKP.bike = bikeMesh();
    for (const m of [SKP.board, SKP.sled, SKP.bike]) { m.position.y = -0.95; SKP.flipG.add(m); }
  }
  SKP.mode = mode;
  applyAvatar();
  SKP.board.visible = mode === 'board'; SKP.sled.visible = mode === 'sled'; SKP.bike.visible = mode === 'bike';
  vehicleVisual(mode);
  // Langrennsski er smale og lange
  for (const s of SKP.ski) { s.visible = (mode === 'ski' || mode === 'xc') && !sk.wing; s.scale.set(mode === 'xc' ? 0.6 : 1, 1, mode === 'xc' ? 1.22 : 1); }
  SKP.inner.rotation.y = mode === 'board' ? -Math.PI / 2 : 0;
  SKP.noPoles = (mode !== 'ski' && mode !== 'xc') || !!(sk.jump || sk.wing);
  SKP.poleLen = mode === 'xc' ? 1.5 : 1.13;
}
// Etter poseSkier: armene ut for balanse på brettet, og hendene på kjelken
function poseGear() {
  const V = SKP.v, mode = SKP.mode;
  SKP.inner.rotation.y = mode === 'board' && !sk.ride ? -Math.PI / 2 : 0;
  if (mode === 'bike') {
    // Hjulene ruller med farten, og pedalene går rundt når du tråkker
    const u = SKP.bike.userData; sk.wheelA = (sk.wheelA || 0) + sk.vel.length() * 0.016 / 0.34;
    for (const w of u.wheels) w.rotation.x = sk.wheelA;
    u.crank.rotation.x = SKP.crankA || 0;
  }
  if (mode === 'scooter' || mode === 'dogs' || mode === 'groomer') { vehiclePose(mode); return; }
  if (mode !== 'board' && mode !== 'sled' && mode !== 'wing' && mode !== 'bike') return;
  const chute = mode === 'wing' && sk.wing && sk.wing.phase !== 'fly' && sk.wing.phase !== 'exit';
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    V.S.set(s * 0.21, V.C.y - 0.05, V.C.z);
    if (mode === 'board') V.W.set(s * 0.55, V.C.y - 0.28, V.C.z + 0.12);
    else if (mode === 'bike') V.W.set(s * 0.34, 0.98, 0.45);
    else if (mode === 'wing') V.W.set(chute ? s * 0.3 : s * 0.86, chute ? V.C.y + 0.5 : V.C.y - 0.06, V.C.z);
    else V.W.set(s * 0.27, 0.34, 0.02);
    ik(V.S, V.W, 0.3, 0.3, V.tmp.set(s, mode === 'board' ? -0.4 : -0.2, -0.6), V.E);
    aim(SKP.upper[i], V.S, V.E); aim(SKP.fore[i], V.E, V.W); SKP.elbowJ[i].position.copy(V.E); SKP.hand[i].position.copy(V.W);
  }
}

/* ---------- Førsteperson ---------- */
const CAM_KEY = 'tromso-skitycoon-cam';
// Tre kameraer: tett bak løperen (standard), lenger unna med mer oversikt, og i hjelmen
const CAMS = { close: ['Camera: close', 'Close camera'], third: ['Camera: wide', 'Wide camera'], first: ['Camera: first person', 'First person'] };
sk.cam = (() => { try { const c = localStorage.getItem(CAM_KEY); return CAMS[c] ? c : 'close'; } catch (e) { return 'close'; } })();
const camLabel = () => CAMS[sk.cam][0];
function setCam(c, quiet) {
  sk.cam = CAMS[c] ? c : 'close';
  try { localStorage.setItem(CAM_KEY, sk.cam); } catch (e) { /* valgfritt */ }
  const b = document.getElementById('sk-cam'); if (b) b.textContent = camLabel();
  if (!quiet) flash(CAMS[sk.cam][1], 'Press C to switch', 1);
}
function toggleCam() { setCam(sk.cam === 'close' ? 'third' : sk.cam === 'third' ? 'first' : 'close'); }
const _fd = new THREE.Vector3(), _fu = new THREE.Vector3(), _fr = new THREE.Vector3(), _fe = new THREE.Vector3(), _fq = new THREE.Quaternion();
// Kameraet sitter i hjelmen og ser i fartsretningen. Flips og skruer i lufta snurrer hele bildet.
function firstPersonCam(dt, dir, roll, flip = 0, spin = 0) {
  const m = sk.model;
  m.updateMatrixWorld(true);
  SKP.head.getWorldPosition(_fe);
  _fd.copy(dir).normalize();
  _fr.crossVectors(_fd, AY); if (_fr.lengthSq() < 1e-6) _fr.set(1, 0, 0); _fr.normalize();
  _fu.crossVectors(_fr, _fd).normalize();
  if (spin) { _fq.setFromAxisAngle(AY, spin); _fd.applyQuaternion(_fq); _fu.applyQuaternion(_fq); _fr.applyQuaternion(_fq); }
  if (flip) { _fq.setFromAxisAngle(_fr, flip); _fd.applyQuaternion(_fq); _fu.applyQuaternion(_fq); }
  if (roll) { _fq.setFromAxisAngle(_fd, roll); _fu.applyQuaternion(_fq); }
  _fe.addScaledVector(_fd, 0.14).addScaledVector(_fu, 0.04);
  camera.position.copy(_fe);
  camera.up.copy(_fu);
  camera.lookAt(_fe.x + _fd.x * 10, _fe.y + _fd.y * 10, _fe.z + _fd.z * 10);
  camera.up.set(0, 1, 0);
}
// Skjuler hode og overkropp i førsteperson så kameraet ikke ser innsiden av hjelmen
function fpBody(on) {
  if (!SKP.head) return;
  const near = on ? 0.06 : 0.6;
  if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); }
  SKP.head.visible = SKP.torso.visible = SKP.stripe.visible = !on;
}

/* ---------- Tastehjelpen ---------- */
// Lista over taster nede til høyre kan skjules med H, og valget huskes
const HELP_KEY = 'tromso-skitycoon-help';
sk.helpOff = (() => { try { return localStorage.getItem(HELP_KEY) === 'off'; } catch (e) { return false; } })();
function setHelp(show) {
  sk.helpOff = !show;
  try { localStorage.setItem(HELP_KEY, show ? 'on' : 'off'); } catch (e) { /* valgfritt */ }
  applyHelp();
}
function applyHelp() {
  // I tråkkemaskinen står tastene i feltet øverst, så skitastene skjules
  const h = document.getElementById('sk-help'), h2 = document.getElementById('sk2-help'), o = document.getElementById('sk-helpon'); if (h) h.hidden = sk.helpOff || sk.gear === 'groomer'; if (h2) h2.hidden = sk.helpOff; if (o) o.hidden = !sk.helpOff;
  // Tastehjelpen følger styringen: tohånd (piltastene trikser) eller klassisk
  const th = typeof twoHand === 'function' && twoHand();
  for (const k of ['', '2', '3']) { const a = document.getElementById('sk-help-th' + k), c = document.getElementById('sk-help-cl' + k); if (a) a.hidden = !th; if (c) c.hidden = th; }
  // Utstyr som styres annerledes enn skiene, får en egen rad
  const ge = document.getElementById('sk-help-gear'), gk = GEAR_KEYS[sk.gear];
  if (ge) { ge.hidden = !gk; if (gk && ge.dataset.g !== sk.gear) { ge.dataset.g = sk.gear; ge.innerHTML = `<b>${esc(GEAR[sk.gear].name)}</b>${gk}`; } }
}
const _gk = k => k.split(' ').map(c => `<span class="kbd">${c}</span>`).join('');
const GEAR_KEYS = {
  board: `${_gk('Q')} push`,
  sled: `${_gk('A D')} steer ${_gk('S')} brake`,
  bike: `${_gk('Q')} pedal ${_gk('S')} brake ${_gk('Space')} jump`,
  xc: `${_gk('W')} skate ${_gk('Q')} pole ${_gk('E')} shoot`,
  scooter: `${_gk('W')} throttle ${_gk('S')} brake ${_gk('A D')} steer`,
  dogs: `${_gk('W')} mush ${_gk('S')} brake ${_gk('A D')} steer`,
};
