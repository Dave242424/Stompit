/* ================= Langrenn og skiskyting ================= */
const XC = { width: 5, maxG: 0.28, hex: 0x2C6E49, css: '#2C6E49', perM: 400, litM: 1800, minLen: 400 };
const XC_NAMES = ['Floodlit Trail', 'Touring Trail', 'Skate Loop', 'Bog Trail', 'Birch Trail', 'Round Loop', 'Stadium Loop', 'Mountain Loop', 'River Trail', 'White Hill Loop'];
const XCS = () => (G && G.xc) || [];
const xcById = id => XCS().find(X => X.id === id);
// Stigning begge veier, siden langrennsløyper går både opp og ned
function xcStats(samples) {
  const st = slopeStats(samples);
  let up = 0, down = 0;
  for (let k = 0; k + 6 < samples.length; k++) { const a = samples[k], b = samples[k + 6], g = (b.y - a.y) / Math.max(1, b.d - a.d); up = Math.max(up, g); down = Math.max(down, -g); }
  let climb = 0; for (let k = 1; k < samples.length; k++) climb += Math.max(0, samples[k].y - samples[k - 1].y);
  st.up = up; st.down = down; st.climb = climb;
  return st;
}
const xcCost = (st, lit) => Math.round(st.len * XC.perM + st.forest * 1500 + (lit ? st.len * XC.litM : 0));
function xcErrors(st, cost, loopOK) {
  const e = [];
  if (st.len < XC.minLen) e.push(`The trail must be at least ${XC.minLen} m long.`);
  if (Math.max(st.up, st.down) > XC.maxG) e.push(`Too steep for cross-country (${Math.round(Math.atan(Math.max(st.up, st.down)) / DEG)}°). Keep it under ${Math.round(Math.atan(XC.maxG) / DEG)}°.`);
  if (st.wet) e.push('The trail can’t go across the sea.');
  if (st.houses) e.push(`The trail goes through ${st.houses === 1 ? 'a house' : st.houses + ' houses'}.`);
  if (cost > G.money) e.push('You can’t afford it.');
  return e;
}
function addXC(pts, o = {}) {
  const loop = !!o.loop, P2 = loop ? [...pts, pts[0]] : pts, samples = samplePath(P2), st = xcStats(samples);
  const X = Object.assign({ id: o.id || G.nextId++, pts: pts.map(p => ({ x: Math.round(p.x * 10) / 10, z: Math.round(p.z * 10) / 10 })), samples, loop, xc: true }, st,
    { width: XC.width, lit: !!o.lit, cannons: false, diff: 0, open: false, wear: 0, groomed: true, groomer: 0 });
  X.len2 = samples[samples.length - 1].d;
  X.name = o.name || XC_NAMES.find(n => !XCS().some(Q => Q.name === n)) || 'Cross-country trail ' + (XCS().length + 1);
  if (!o.free) G.money -= xcCost(st, X.lit);
  G.nextId = Math.max(G.nextId, X.id + 1);
  markClear(X, 255);
  G.xc.push(X); buildXCMesh(X);
  return X;
}
function buildXCMesh(X) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(ribbonGeometry(X.samples, X.width), pisteMaterial(XC.hex, false, X.width, false));
  m.material.uniforms.uXC.value = 1; m.renderOrder = 1; g.add(m, pisteSign(X));
  scene.add(g); X.mesh = g; X.ribbon = m;
}
// Parkering innen 500 m fra løypa gjør den tilgjengelig for gjestene
function xcReachable(X) { return G.bldgs.some(B => LOT_ANY.has(B.type) && B.conn !== false && X.samples.some((s, k) => k % 4 === 0 && dist2d(s.x, s.z, B.x, B.z) < 500)); }
const xcOpen = X => G.today && !G.today.summer && X.minH >= G.today.snowline - 40;
function xcOpenAt(X, m) {
  if (!xcOpen(X) || G.today.weather.type === 'storm') return false;
  if (m < 8 * 60 || m > (X.lit ? 22 : 17) * 60) return false;
  return X.lit || sunOK(m);
}
// Langrennsgjester: lokale som går en eller flere runder, gjerne i lysløypa etter jobb
function xcDemand(T, weekF, darkF) {
  const ok = XCS().filter(X => xcOpen(X) && xcReachable(X)); if (!ok.length) return 0;
  const km = ok.reduce((s, X) => s + X.len, 0) / 1000, lit = ok.some(X => X.lit);
  const mo = new Date(T.date).getMonth(), wf = { clear: 1.2, cold: 1.05, cloudy: 1, fog: 0.8, snow: 0.85, wind: 0.6, storm: 0.2, rain: 0.3 }[T.weather.type];
  return 520 * REGION.demand * (1 - Math.exp(-km / 5)) * weekF * wf * (lit ? Math.max(darkF, 0.85) : darkF) * clamp(Math.pow(80 / (prices().xc + 80), 1.4), 0.15, 1)
    * (0.6 + 0.8 * G.rep) * ({ 10: 0.7, 11: 0.9, 0: 1, 1: 1.1, 2: 1.25, 3: 1.2, 4: 0.6 }[mo] || 0.4);
}
function spawnXC(T) {
  const ok = XCS().filter(X => xcOpenAt(X, minuteOf()) && xcReachable(X)); if (!ok.length) return;
  const X = ok[Math.floor(Math.random() * ok.length)], s0 = X.samples[0];
  const a = { kind: 'xc', skill: 1, gpa: T.gpa, state: 'xc', X, P: null, L: null, s: 0, t: 0, x: s0.x, y: s0.y, z: s0.z,
    col: JACKETS[Math.floor(Math.random() * JACKETS.length)], runs: 0, laps: X.loop ? 1 + Math.floor(Math.random() * 3) : 1, v: 3.6 + Math.random() * 2.2,
    leaveAt: minuteOf() + 240, sat: 0.72 + (X.lit && U.uNight.value > 0.5 ? 0.06 : 0) + (X.groomed ? 0.05 : -0.04), lat: (Math.random() - 0.5) * 1.2, phase: Math.random() * 6.28, ox: 0, oz: 0 };
  agents.push(a); guestInit(a, X.name);
  T.xcSkiers = (T.xcSkiers || 0) + a.gpa;
  if (prices().xc > 0) { earn(prices().xc * a.gpa, 'tickets'); revAt('X' + X.id, prices().xc * a.gpa); }
  sellGoods(a); arrivalWishes(a); slopeWishes(a, X);
}
function stepXCAgent(a, dt) {
  const X = a.X, k = clamp(Math.floor(a.s / 5), 0, X.samples.length - 2), sA = X.samples[k], sB = X.samples[k + 1], g = (sB.y - sA.y) / Math.max(1, sB.d - sA.d);
  a.s += a.v * clamp(1 - g * 3.5, 0.45, 1.8) * dt;
  if (a.s >= X.len2) { if (X.loop && --a.laps > 0) a.s -= X.len2; else leave(a, 0.03); }
}
function removeXC(X) {
  for (const a of agents) if (a.X === X) leave(a, -0.1);
  removeMesh(X); G.xc.splice(G.xc.indexOf(X), 1); rebuildClear();
}

/* ---------- Skiskytterstadion ---------- */
// Skytematter foran og fem blinker 50 m unna, i bygningens retning
function rangeTargets(B) {
  const out = [];
  for (let i = 0; i < 5; i++) { const [x, z] = toWorld(B.x, B.z, B.rot, (i - 2) * 2.6, -50); out.push({ x, z, y: hAt(x, z) }); }
  return out;
}
function buildRangeExtras(B, g) {
  const white = new THREE.MeshLambertMaterial({ color: 0xF4F6F7 }), black = new THREE.MeshLambertMaterial({ color: 0x111417 }), wood = MAT.wood;
  for (let i = 0; i < 5; i++) {
    g.add(box(2.2, 0.12, 3.2, new THREE.MeshLambertMaterial({ color: i % 2 ? 0x2C6E49 : 0x3B8A5C }), (i - 2) * 2.6, 0.95, 4));
    g.add(box(0.15, 1.1, 0.15, wood, (i - 2) * 2.6 - 0.9, 1.5, 2.6));
  }
  // Blinkene står på bakken 50 m unna, så de bygges i verdenskoordinater
  const T = new THREE.Group();
  for (const t of rangeTargets(B)) {
    const p = new THREE.Group(); p.position.set(t.x, t.y, t.z); p.rotation.y = B.rot || 0;
    p.add(box(2.2, 1.4, 0.3, white, 0, 1.3, 0)); p.add(box(2.3, 0.15, 0.4, MAT.dark, 0, 0.55, 0));
    for (let k = 0; k < 5; k++) { const c = new THREE.Mesh(new THREE.CircleGeometry(0.115, 16), black); c.position.set((k - 2) * 0.4, 1.35, 0.16); p.add(c); }
    T.add(p);
  }
  B.extra = T; scene.add(T);
}
const rangeNear = X => G.bldgs.find(B => B.type === 'range' && dist2d(B.x, B.z, X.samples[0].x, X.samples[0].z) < 120);

/* ---------- Skytespillet ---------- */
// Siktet svaier med pusten og pulsen. Liggende er stødigere enn stående, og slitne armer rister mer.
let shoot = null;
function startShooting(standing, done) {
  sk.vel.set(0, 0, 0);
  shoot = { standing, shots: 0, hits: [], ax: -128, ay: 0, t: 0, done, cool: 0 };
  const el = $('shoot'); el.hidden = false; renderShoot();
  flash(standing ? 'Standing shooting' : 'Prone shooting', 'Aim with the mouse or WASD, shoot with space', 2);
}
function renderShoot() {
  const S = shoot, R = 26;
  let s = `<svg viewBox="-170 -60 340 120" width="100%"><rect x="-170" y="-60" width="340" height="120" rx="6" fill="#F4F6F7"/>`;
  for (let i = 0; i < 5; i++) {
    const cx = (i - 2) * 64, hit = S.hits[i];
    s += `<circle cx="${cx}" cy="0" r="${R}" fill="${hit === true ? '#F4F6F7' : '#111417'}" stroke="#111417" stroke-width="2"/>`;
    if (hit === false) s += `<line x1="${cx - 10}" y1="${R + 12}" x2="${cx + 10}" y2="${R + 12}" stroke="#D12A2F" stroke-width="4"/>`;
    if (!S.standing) s += `<circle cx="${cx}" cy="0" r="${R * 0.4}" fill="none" stroke="#5C6870" stroke-width="1" stroke-dasharray="3 3"/>`;
  }
  s += `<g id="xhair"><circle r="9" fill="none" stroke="#D12A2F" stroke-width="2"/><line x1="-15" x2="15" stroke="#D12A2F" stroke-width="1.5"/><line y1="-15" y2="15" stroke="#D12A2F" stroke-width="1.5"/></g></svg>`;
  s += `<div class="shoot-info">${S.standing ? 'Standing' : 'Prone'} · shot ${Math.min(S.shots + 1, 5)} of 5 · ${S.hits.filter(h => h).length} hits<small>Aim with the mouse or WASD · shoot with space or click</small></div>`;
  $('shoot').innerHTML = s;
}
function stepShoot(dt) {
  const S = shoot; if (!S) return;
  S.t += dt; S.cool -= dt;
  const tired = 1 - (sk.stamina ?? 1), amp = (S.standing ? 13 : 5) * (1 + tired * 1.6);
  const pulse = Math.max(0, Math.sin(S.t * (5 + tired * 4))) ** 6 * (2 + tired * 5);
  let mx = 0, my = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1; if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
  S.ax = clamp(S.ax + mx * 90 * dt + (S.mouseDX || 0), -165, 165); S.ay = clamp(S.ay + my * 90 * dt + (S.mouseDY || 0), -55, 55); S.mouseDX = S.mouseDY = 0;
  S.sx = S.ax + Math.sin(S.t * 1.3) * amp + Math.sin(S.t * 3.1) * amp * 0.35;
  S.sy = S.ay + Math.sin(S.t * 1.7 + 1) * amp * 0.8 + pulse;
  if (S.pending) { S.pending = false; fireShot(); }
  const xh = document.getElementById('xhair'); if (xh) xh.setAttribute('transform', `translate(${S.sx.toFixed(1)},${S.sy.toFixed(1)})`);
  if (sk.stamina != null) sk.stamina = Math.min(1, sk.stamina + dt * 0.05);
}
function fireShot() {
  const S = shoot; if (!S || S.cool > 0 || S.shots >= 5) return;
  S.cool = 0.35;
  const i = S.shots, cx = (i - 2) * 64, r = S.standing ? 26 : 26 * 0.4, hit = Math.hypot(S.sx - cx, S.sy) <= r;
  S.hits[i] = hit; S.shots++; sfx(hit ? 'gate' : 'miss'); sfx('shot');
  renderShoot();
  if (S.shots >= 5) {
    const miss = S.hits.filter(h => !h).length;
    if (!miss && !G.flags.fullHouse) { G.flags.fullHouse = true; checkGoals(); }
    setTimeout(() => {
      $('shoot').hidden = true; const d = S.done; shoot = null;
      flash(miss ? `${miss} miss${miss === 1 ? '' : 'es'}` : 'Clean sweep!', miss ? `${miss} penalty loop${miss > 1 ? 's' : ''}: +${miss * 25} s` : 'All five targets', 1.8);
      d && d(miss);
    }, 700);
  }
}
function closeShoot() { if (shoot) { shoot = null; $('shoot').hidden = true; } }
// Musa sikter direkte på skiva, og et klikk avfyrer
function aimShoot(e) {
  const S = shoot, svg = $('shoot').querySelector('svg'); if (!S || !svg) return;
  const r = svg.getBoundingClientRect();
  S.ax = clamp((e.clientX - r.left) / r.width * 340 - 170, -165, 165); S.ay = clamp((e.clientY - r.top) / r.height * 120 - 60, -55, 55);
}
// Trening på standplass: annenhver gang liggende og stående
function trainShoot() {
  sk.trainStand = !sk.trainStand;
  startShooting(sk.trainStand, miss => flash(miss ? `${5 - miss} of 5 hits` : 'Clean sweep!', 'Press E for a new series', 1.8));
}
const stamBar = () => `<span class="stam"><i style="width:${Math.round((sk.stamina ?? 1) * 100)}%;background:${(sk.stamina ?? 1) < 0.3 ? '#F07A2A' : '#5BE3A0'}"></i></span>`;
