/* ================= To spillere på samme tastatur ================= */
// Spiller 1 styrer med WASD, spiller 2 med piltastene. Skjermen deles i to, med hvert sitt kamera.
// Spiller 2 har sin egen tilstand i sk2. Fysikken kjøres ved å bytte feltene inn i sk, så all skifysikken gjelder begge.
const TWOP_KEY = 'tromso-skitycoon-2p';
let twoP = (() => { try { return localStorage.getItem(TWOP_KEY) === 'on'; } catch (e) { return false; } })();
let sk2 = null, SKP2 = null, camera2 = null, p2Was = false;
const P2_KEYS = ['pid', 'pos', 'vel', 'psi', 'ground', 'crash', 'air', 'flip', 'spin', 'flipV', 'spinV', 'poleT', 'poleP', 'pushP', 'poleA', 'steer', 'tech', 'tuck', 'brake', 'jumpReq',
  'lastSafe', 'safeT', 'condO', 'piste', 'pisteT', 'top', 'dist', 'rail', 'stamina', 'skateP', 'bumpD', 'shake', 'crustT', 'sinkExtra', 'lastSteer', 'flipTgt', 'spinTgt', 'lock',
  'hB', 'hT', 'hS', 'throttle', 'load', 'loadOn', 'wind', 'off', 'offSd', 'firstRot', 'swTake', 'wobble', 'landTag', 'runT', 'yOff', 'camDir', 'msg', 'msgSub', 'msgT', 'score', 'gear', 'ride', 'jump', 'wing', 'pen', 'akja', 'start', 'model', 'pose', 'nearLift', 'nearRange',
  'trickHint', 'powder', 'autoXC', 'wheelA', 'netT', 'combo', 'grab', 'hG', 'sim', 'rag', 'crashV', 'airL', 'windF', 'press', 'offRail', 'popTake', 'railS', 'railRot', 'railT', 'railHop', 'ezF', 'ezS', 'style', 'setF', 'setS', 'save', 'throwT', 'flow'];
const P2_COLS = { pants: '#2B3238', helmet: '#13212B', goggles: '#2F86C9', gloves: '#F2F4F6', skis: '#1E5BD0' };
// To spillere trenger tastatur, så valget vises ikke på mobil og nettbrett
const touchOnly = (v => () => v)(matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches);
function setTwoP(on) {
  twoP = on;
  try { localStorage.setItem(TWOP_KEY, on ? 'on' : 'off'); } catch (e) { /* valgfritt */ }
}
// Spiller 2 er bare med når du kjører fritt eller i skicross. Hopp, wingsuit, oppdrag og de andre rennene er for én.
const p2Allowed = () => !sk.jump && !sk.wing && !shoot && !mission && (!sk.comp || sk.comp.kind === 'cross' || sk.comp.kind === 'parallel');
const p2On = () => twoP && !touchOnly() && mode === 'ski' && !!sk2 && p2Allowed();
const splitOn = () => p2On() && !!camera2;
function swapP2() { for (const k of P2_KEYS) { const t = sk[k]; sk[k] = sk2[k]; sk2[k] = t; } }
function swapSKP() { const ks = new Set([...Object.keys(SKP), ...Object.keys(SKP2)]); for (const k of ks) { const t = SKP[k]; SKP[k] = SKP2[k]; SKP2[k] = t; } }
function withP2(fn, model) { swapP2(); if (model) swapSKP(); try { return fn(); } finally { if (model) swapSKP(); swapP2(); } }

// Tastene. Alene: WASD kjører på bakken og trikser i lufta (S/W flip, A/D skru), Shift griper og Q gir stiltriks.
// Piltastene gjør det samme som WASD. I tospillermodus har hver sin halvdel av tastaturet.
const CTRL_KEY = 'stomp-controls';
// Én styring for alle: WASD kjører på bakken og trikser i lufta, Shift griper. Piltastene gjør det samme som WASD.
// (Tohåndsstyringen med triks på piltastene er tatt bort: den var for vanskelig.)
let ctrlMode = 'classic';
function setCtrl(m) { ctrlMode = 'classic'; try { localStorage.setItem(CTRL_KEY, ctrlMode); } catch (e) { /* valgfritt */ } if (typeof applyHelp === 'function') applyHelp(); }
// Tohåndsstyring gjelder når du spiller alene med tastatur
const twoHand = () => ctrlMode === 'two' && !touchOnly() && !(twoP && sk2 && p2Allowed());
const _in = { left: false, right: false, tuck: false, brake: false, skid: false, pole: false, th: false, rf: 0, rs: 0 };
function skiInput() {
  const t = touchKeys, two = twoP && sk2 && !touchOnly() && p2Allowed();
  _in.th = false; _in.rf = 0; _in.rs = 0;
  if (!two && twoHand()) {
    Object.assign(_in, { left: keys.has('KeyA') || t.has('left'), right: keys.has('KeyD') || t.has('right'), tuck: keys.has('KeyW') || t.has('tuck'), brake: keys.has('KeyS') || t.has('brake'),
      skid: keys.has('ShiftLeft') || keys.has('ShiftRight') || t.has('skid'), pole: keys.has('KeyQ') || t.has('pole'), jump: keys.has('Space') || t.has('jump'),
      th: true, rf: (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0), rs: (keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0) });
    _in.grabE = keys.has('KeyE') || t.has('grabE');
    return _in;
  }
  if (two && sk.pid === 1) Object.assign(_in, { left: keys.has('ArrowLeft'), right: keys.has('ArrowRight'), tuck: keys.has('ArrowUp'), brake: keys.has('ArrowDown'), skid: keys.has('ShiftRight'), pole: keys.has('Period') || keys.has('Numpad1'), jump: keys.has('Enter') || keys.has('NumpadEnter') || keys.has('Numpad0') || keys.has('ControlRight') });
  else if (two) Object.assign(_in, { left: keys.has('KeyA') || t.has('left'), right: keys.has('KeyD') || t.has('right'), tuck: keys.has('KeyW') || t.has('tuck'), brake: keys.has('KeyS') || t.has('brake'), skid: keys.has('ShiftLeft') || t.has('skid'), pole: keys.has('KeyQ') || t.has('pole'), jump: keys.has('Space') || t.has('jump') });
  else Object.assign(_in, { left: keys.has('KeyA') || keys.has('ArrowLeft') || t.has('left'), right: keys.has('KeyD') || keys.has('ArrowRight') || t.has('right'), tuck: keys.has('KeyW') || keys.has('ArrowUp') || t.has('tuck'),
    brake: keys.has('KeyS') || keys.has('ArrowDown') || t.has('brake'), skid: keys.has('ShiftLeft') || keys.has('ShiftRight') || t.has('skid'), pole: keys.has('KeyQ') || t.has('pole'), jump: keys.has('Space') || t.has('jump') });
  // E: grep i lufta (bare for én spiller: med delt skjerm er E heisen for spiller 2)
  _in.grabE = !two && (keys.has('KeyE') || t.has('grabE'));
  return _in;
}

/* ---------- Spiller 2: modell og plassering ---------- */
function p2Init() {
  if (sk2) return;
  sk2 = { pid: 1, pos: new THREE.Vector3(), vel: new THREE.Vector3(), camDir: new THREE.Vector3(0, 0, 1), psi: 0, ground: true, crash: 0, air: 0, flip: 0, spin: 0, flipV: 0, spinV: 0,
    poleT: 0, poleP: -1, steer: 0, msg: '', msgSub: '', msgT: 0, dist: 0, top: 0, jumpReq: false, gear: 'ski', score: 0, stamina: 1, ride: null, jump: null, wing: null, pen: null, akja: null,
    rail: null, safeT: 0, lastSafe: null, start: null, yOff: 0 };
  // Egen skiløpermodell: buildSkier fyller SKP, så den bygges med SKP tømt og legges i SKP2
  const keep = Object.assign({}, SKP), light = skiLight, pose = sk.pose;
  for (const k in keep) SKP[k] = undefined;
  sk2.model = buildSkier(); sk2.model.remove(skiLight); skiLight = light;
  sk2.pose = sk.pose; sk.pose = pose;
  Object.assign(SKP, { mode: 'ski', noPoles: false, poleLen: 1.13 });
  SKP2 = {}; for (const k of Object.keys(SKP)) { SKP2[k] = SKP[k]; SKP[k] = keep[k]; }
  sk2.model.visible = false; scene.add(sk2.model);
  camera2 = new THREE.PerspectiveCamera(56, 1, 0.4, camera.far);
}
// Andre farger enn spiller 1, så dere skiller dere fra hverandre
function p2Colors() {
  const M = SKP2.mats, j = String(avatar.jacket).toUpperCase() === '#F07A2A' ? '#2FA3C9' : '#F07A2A';
  M.jacket.color.set(j); M.pants.color.set(P2_COLS.pants); M.helm.color.set(P2_COLS.helmet);
  M.goggle.color.set(P2_COLS.goggles); M.goggle.emissive.set(P2_COLS.goggles).multiplyScalar(0.35); M.glove.color.set(P2_COLS.gloves); M.skiTop.color.set(P2_COLS.skis);
  if (M.band) M.band.color.set('#F2F4F6');
}
function p2Place(x, z, psi) {
  withP2(() => { placeSkier(x, z, psi); sk.start = { x, z, psi: sk.psi }; sk.score = 0; sk.msgT = 0; sk.yOff = 0; });
  camera2.position.set(x - Math.sin(sk2.psi) * 8, hAt(x, z) + 4, z - Math.cos(sk2.psi) * 8);
  camera2.lookAt(x, hAt(x, z) + 1, z);
}
// Ved siden av spiller 1, litt til høyre, men ikke inntil en husvegg eller et stup
function p2Beside() {
  const r = Math.cos(sk.psi), rz = -Math.sin(sk.psi), fx = Math.sin(sk.psi), fz = Math.cos(sk.psi), h0 = hT(sk.pos.x, sk.pos.z);
  for (const back of [0, 6, -6, 12, -12]) for (const off of [3, -3, 5, -5, 8, -8, 12, -12]) {
    const x = sk.pos.x + r * off + fx * back, z = sk.pos.z + rz * off + fz * back;
    // bldgAt prøver fire punkter i avstand pad, så flere avstander fanger også hus med innhakk
    if (isLand(x, z) && [0, 0.6, 1.5, 3, 4.5].every(d => !bldgAt(x, z, d)) && Math.abs(hT(x, z) - h0) < 4) { p2Place(x, z, sk.psi); return; }
  }
  p2Place(sk.pos.x, sk.pos.z, sk.psi);
}
// Går spiller 1 på langrennsski, gjør spiller 2 det også. Ellers alpinski.
function p2Gear() {
  const g = sk.gear === 'xc' ? 'xc' : 'ski'; sk2.gear = g;
  SKP2.mode = g; SKP2.poleLen = g === 'xc' ? 1.5 : 1.13;
  for (const s of SKP2.ski) s.scale.set(g === 'xc' ? 0.6 : 1, 1, g === 'xc' ? 1.22 : 1);
}
function p2Enter() {
  if (!twoP) { p2Leave(); return; }
  p2Init(); p2Colors(); p2Gear(); p2Beside(); p2Was = p2On();
}
function p2Leave() {
  if (sk2) sk2.model.visible = false;
  p2Was = false; splitHUD(false);
}

/* ---------- Spiller 2 hver ramme ---------- */
function p2Step(dt) {
  const C = sk.comp, steps = Math.min(12, Math.ceil(dt * 120));
  withP2(() => {
    if (C && C.count > 0) { const s = C.start2 || sk.start; sk.pos.set(s.x, hS(s.x, s.z), s.z); sk.vel.set(0, 0, 0); sk.psi = s.psi; sk.ground = true; }
    else if (!(C && C.done)) for (let i = 0; i < steps; i++) skiPhysics(dt / steps);
    if (C && C.kind === 'cross' && C.p2 && C.count <= 0) xbP2(C, dt);
    if (C && C.kind === 'parallel' && C.two && C.count <= 0) parTrack(C, 1, sk.pos);
    const sp = sk.vel.length();
    if (sk.msgT > 0) sk.msgT -= dt;
    sk.pisteT = (sk.pisteT || 0) - dt;
    if (sk.pisteT <= 0) { sk.pisteT = 0.25; sk.piste = sk.ride ? null : currentPiste(); sk.condO = skierCond(); }
    sk.nearLift = null;
    if (!sk.ride && sk.crash <= 0 && sp < 9 && !sk.comp) for (const L of G.lifts) if (dist2d(sk.pos.x, sk.pos.z, L.a.x, L.a.z) < 45) { sk.nearLift = L; break; }
  }, true);
}
// Kroppen stilles med samme kode som spiller 1, og kameraet følger bak
function p2View(dt) {
  sk2.model.visible = true;
  withP2(() => skiBody(dt), true);
  const s = sk2, p = s.pos, m = s.model, sp = s.vel.length(), hs = Math.hypot(s.vel.x, s.vel.z), D = s.camDir;
  let wx = Math.sin(s.psi), wz = Math.cos(s.psi);
  if (hs > 3 && !s.ride) { wx = s.vel.x / hs; wz = s.vel.z / hs; }
  const k = 1 - Math.exp(-3.2 * dt);
  D.x = lerp(D.x, wx, k); D.z = lerp(D.z, wz, k); const l = Math.hypot(D.x, D.z) || 1; D.x /= l; D.z /= l;
  const back = s.ride ? 9 : 6.6 + sp * 0.05, up = s.ride ? 3 : 2.3, side = s.ride ? 8 : 0;
  const cx = p.x - D.x * back + D.z * side, cz = p.z - D.z * back - D.x * side;
  let cy = m.position.y + up; if (inMap(cx, cz)) cy = Math.max(cy, hAt(cx, cz) + 1.5, camOverRocks(cx, cz));
  _v.set(cx, cy, cz); camera2.position.lerp(_v, 1 - Math.exp(-9 * dt));
  const fovT = s.ride ? 55 : 56 + clamp(sp * 0.3, 0, 13);
  if (Math.abs(camera2.fov - fovT) > 0.05) { camera2.fov = lerp(camera2.fov, fovT, 1 - Math.exp(-3 * dt)); camera2.updateProjectionMatrix(); }
  camera2.lookAt(p.x + D.x * 5, m.position.y + 1.1, p.z + D.z * 5);
}
function p2Frame(dt) {
  const on = p2On();
  if (on && !p2Was) { p2Colors(); p2Gear(); p2Beside(); }
  p2Was = on;
  if (sk2) sk2.model.visible = on;
  splitHUD(on);
  if (!on) return;
  p2Step(dt); p2View(dt);
}
// Hopp, heis og ny start for spiller 2
function p2Key(code) {
  if (!p2On()) return false;
  if (code === 'Enter' || code === 'NumpadEnter' || code === 'Numpad0' || code === 'ControlRight') { sk2.jumpReq = sk2.ground && !sk2.ride && sk2.crash <= 0; return true; }
  if (code === 'Slash' || code === 'Minus' || code === 'NumpadAdd') {
    withP2(() => { if (sk.ride) sk.ride.t = 1; else if (sk.nearLift) startRide(sk.nearLift); });
    return true;
  }
  return false;
}
function p2Restart() {
  if (!p2On()) return;
  const s = sk2.start; if (s) p2Place(s.x, s.z, s.psi); else p2Beside();
  withP2(() => flash('Restart', '', 1));
}

/* ---------- Delt skjerm ---------- */
const _rs = new THREE.Vector2();
// Venstre halvdel for spiller 1, høyre for spiller 2. Himmel, snøvær og tåke følger kameraet som tegnes.
function renderViews(target) {
  const s = renderer.getSize(_rs), split = splitOn(), w = split ? Math.floor(s.x / 2) : s.x, asp = w / Math.max(1, s.y);
  if (Math.abs(camera.aspect - asp) > 1e-4) { camera.aspect = asp; camera.updateProjectionMatrix(); }
  if (!split) { renderer.setRenderTarget(target || null); renderer.render(scene, camera); return; }
  if (Math.abs(camera2.aspect - (s.x - w) / s.y) > 1e-4) { camera2.aspect = (s.x - w) / s.y; camera2.updateProjectionMatrix(); }
  // Til skjermen styres utsnittet av rendereren, i et mellomlager av målet selv (i piksler)
  const pr = target ? target.width / Math.max(1, s.x) : 1;
  const view = (x, vw) => {
    if (target) { target.viewport.set(x * pr, 0, vw * pr, target.height); target.scissor.copy(target.viewport); target.scissorTest = true; renderer.setRenderTarget(target); }
    else { renderer.setRenderTarget(null); renderer.setScissorTest(true); renderer.setViewport(x, 0, vw, s.y); renderer.setScissor(x, 0, vw, s.y); }
  };
  view(0, w); renderer.render(scene, camera);
  // Spiller 1 i førsteperson har skjult hodet sitt, men spiller 2 skal se det
  const hv = SKP.head && SKP.head.visible;
  if (SKP.head) SKP.head.visible = SKP.torso.visible = SKP.stripe.visible = true;
  U.uCam.value.copy(camera2.position); skyMesh.position.copy(camera2.position); snowPts.position.copy(camera2.position);
  view(w, s.x - w); renderer.render(scene, camera2);
  U.uCam.value.copy(camera.position); skyMesh.position.copy(camera.position); snowPts.position.copy(camera.position);
  if (SKP.head) SKP.head.visible = SKP.torso.visible = SKP.stripe.visible = hv;
  if (target) { target.viewport.set(0, 0, target.width, target.height); target.scissor.copy(target.viewport); target.scissorTest = false; renderer.setRenderTarget(target); }
  else { renderer.setScissorTest(false); renderer.setViewport(0, 0, s.x, s.y); }
}
let splitShown = null;
function splitHUD(on) {
  if (splitShown === on) return; splitShown = on;
  const h = $('skihud'); if (!h) return;
  h.classList.toggle('split', on); $('sk2').hidden = !on;
  $('sk-help1').hidden = !on; $('sk-help0').hidden = on;
  MM.last = 0;
}
function p2HUD() {
  if (!p2On()) return;
  const s = sk2, C = sk.comp;
  $('sk2-speed').textContent = Math.round(s.vel.length() * 3.6);
  $('sk2-msg').innerHTML = s.msgT > 0 ? `${esc(s.msg)}${s.msgSub ? `<small>${esc(s.msgSub)}</small>` : ''}` : '';
  const cp = $('sk2-comp');
  const par = C && C.kind === 'parallel' && C.two;
  cp.hidden = !(C && C.p2) && !par && !s.score;
  if (par) cp.innerHTML = `<span class="num">${fmtRace(C.tFin[1] != null ? C.tFin[1] : C.t + C.pen[1])}</span><small>Blue course · gate ${Math.min(C.gi[1] + 1, C.lanes[1].length)} of ${C.lanes[1].length}${C.pen[1] ? ` · +${C.pen[1]} s` : ''}</small>`;
  else if (C && C.p2) cp.innerHTML = `<span class="num">${ordinal(xbPlace(C, 2))} place</span><small>${C.p2.done ? 'Finished · ' + fmtRace(C.p2.t) : Math.max(0, Math.round(XB.L - C.p2.d)) + ' m to go'}</small>`;
  else if (s.score) cp.innerHTML = `<small>Tricks: ${NF.format(s.score)} points</small>`;
  const pr = $('sk2-prompt');
  if (s.ride) { pr.hidden = false; pr.innerHTML = 'Skip the ride <span class="kbd">-</span>'; }
  else if (s.nearLift) { pr.hidden = false; pr.innerHTML = `Take ${esc(s.nearLift.name)} <span class="kbd">-</span>`; }
  else pr.hidden = true;
}
