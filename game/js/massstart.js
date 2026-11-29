/* ================= Fellesstart i langrenn og skiskyting ================= */
// Motstanderne går i løypa med eget tempo: fort nedover, sakte i motbakkene. De legger seg bak hverandre, går forbi,
// skyter på standplass og tar strafferunder. Først i mål vinner.
const CLUB_COL = { 'Tromsø SLK': '#1E5BD0', 'Kroken IL': '#D12A2F', 'Lyngen SK': '#1F6E5A', 'Kvaløya SK': '#F0B94C', 'Balsfjord IL': '#7A3FB0', 'Narvik SLK': '#13212B', 'Alta IF': '#F07A2A', 'Harstad SK': '#2FA3C9' };
const _mp = { x: 0, y: 0, z: 0 };
// Punkt i løypa, også bak startstreken (s < 0)
function trailPos(X, s, lat, out) {
  if (s >= 0) return slopePoint(X, Math.min(s, X.len2), lat, out);
  const f = slopeFrame(X, 2, 0);
  out.x = f.x + f.tx * (s - 2) + f.nx * lat; out.z = f.z + f.tz * (s - 2) + f.nz * lat; out.y = hAt(out.x, out.z);
  return out;
}
// Fart langs løypa: forholdet mellom fart i hvert punkt og snittfarten, fra stigningen
function trailShape(X) {
  if (X.shape && X.shape.len === X.len2) return X.shape;
  const S = X.samples, n = S.length, f = new Float32Array(n), g = new Float32Array(n);
  let inv = 0;
  for (let k = 0; k < n; k++) {
    const a = S[Math.max(0, k - 3)], b = S[Math.min(n - 1, k + 3)];
    g[k] = (b.y - a.y) / Math.max(1, b.d - a.d); f[k] = clamp(1 - 5.5 * g[k], 0.42, 1.9);
    if (k) inv += (S[k].d - S[k - 1].d) / f[k];
  }
  return (X.shape = { f, g, norm: inv / X.len2, len: X.len2 });
}
const sampleAt = (X, s) => clamp(Math.round(s / (X.len2 / (X.samples.length - 1))), 0, X.samples.length - 1);
// Plassene på standplass: to rader bak hverandre, og en strafferunde bak matta
function rangeLane(B, L) { const col = Math.floor(L / 2), row = L % 2; return toWorld(B.x, B.z, B.rot, (col - 7) * 1.7 + (col >= 7 ? 1.7 : 0), 4 + row * 3); }
const penCenter = B => toWorld(B.x, B.z, B.rot, 0, 22);
const PEN_R = 10;

function setupMass(C, parent) {
  const E = C.E, X = C.X, sh = trailShape(X), n = E.field, r = mulberry32(G.seed + absDay(G.today ? G.today.day : 0) * 29 + E.id.length * 13);
  const s0 = X.samples[C.k0].d, lapPar = C.par / C.laps;
  C.mass = true; C.racers = [];
  // Stafett: hvert lag har gått tre etapper før ankeret går ut. Lagene sendes ut med tidsforskjellen fra vekslingen.
  const legT = ab => lapPar * E.level * (0.97 + (1 - ab) * 0.12 + r() * 0.03) * C.laps + (E.shoot ? (C.laps - 1) * (24 + (1 - ab) * 8) + Math.floor(r() * r() * 4) * 20 : 0);
  let gaps = null;
  if (E.relay) {
    const teams = [];
    for (let i = 0; i <= n; i++) { const ab = i === n ? 0.78 + r() * 0.14 : clamp(0.5 + 0.5 * (1 - i / n) + (r() - 0.5) * 0.15, 0, 1); teams.push(legT(ab) + legT(clamp(ab + (r() - 0.5) * 0.2, 0, 1)) + legT(clamp(ab + (r() - 0.5) * 0.2, 0, 1))); }
    const base = Math.min(...teams); gaps = teams.map(t => t - base);
    C.relay = { base, myGap: gaps[n] }; C.myGo = false;
  }
  for (let i = 0; i < n; i++) {
    let name = FIRST[Math.floor(r() * FIRST.length)] + ' ' + LAST[Math.floor(r() * LAST.length)], team = E.relay ? CLUBS[i % CLUBS.length] : CLUBS[Math.floor(r() * CLUBS.length)];
    if (E.vm) { const w = WC_NAMES[(i * 5 + 3) % WC_NAMES.length]; name = WC_NAMES[i % WC_NAMES.length][0] + ' ' + w[1]; team = w[2]; }
    const ab = clamp(1 - i / n + (r() - 0.5) * 0.15, 0, 1), lapT = lapPar * E.level * (0.97 + (1 - ab) * 0.32 + r() * 0.025);
    // Startnett: to ved siden av deg i første rad, så fire i hver rad bakover
    const row = i < 2 ? 0 : 1 + Math.floor((i - 2) / 4), col = i < 2 ? (i ? 1.7 : -1.7) : [-1.8, -0.6, 0.6, 1.8][(i - 2) % 4];
    C.racers.push({ i, name, team, ab, vBase: X.len2 / lapT, s: s0 - row * 2.6, lat: col, latT: col, v: 0, lap: 0, state: 'ski', ph: r() * 6, delay: (gaps ? gaps[i] : 0) + r() * 0.5,
      seed: r() * 100, misses: 0, miss: 0, lane: -1, kick: 0.6 + r() * 0.8 });
  }
  const parts = ['torso', 'bib', 'head', 'hat', 'upper', 'fore', 'thigh', 'shin', 'boot', 'ski', 'pole'];
  if (E.shoot) parts.push('rifle');
  C.rc = makeCrowd(n, parts, parent);
  C.racers.forEach(R => crowdColors(C.rc, R.i, { jacket: CLUB_COL[R.team] || NATION_COL[R.team] || '#1E5BD0', hat: SPECT_HATS[R.i % SPECT_HATS.length], ski: ['#D12A2F', '#F2F4F6', '#13212B', '#F0B94C'][R.i % 4], bib: R.i % 2 ? '#F4F6F7' : '#F0B94C' }));
  drawRacers(C, 0); crowdFlush(C.rc, true);
}
// Hvor langt hver har kommet, for plassering og for å se hvem som ligger foran
function racerProg(C, R) {
  if (R.state === 'done') return 1e9 - R.finishT;
  if (R.state === 'ski') return R.lap * C.X.len2 + R.s;
  return R.lap * C.X.len2 - (R.state === 'range' ? 3 : R.state === 'pen' ? 2 - (R.penDone || 0) * 0.1 : R.state === 'toRange' ? 4 : 1);
}
function playerProg(C) {
  if (C.done) return 1e9 - C.t;
  if (shoot || sk.pen) return C.lap * C.X.len2 - 2;
  return C.lap * C.X.len2 + C.X.samples[C.k].d;
}
function stepRacers(C, dt) {
  const X = C.X, sh = trailShape(X), S = X.samples, B = C.range, me = playerProg(C);
  // Spillerens sideplass i løypa, så løperne går utenom deg
  const kp = C.k, a = S[kp], b = S[Math.min(kp + 1, S.length - 1)], tl = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  const myLat = ((sk.pos.x - a.x) * -(b.z - a.z) + (sk.pos.z - a.z) * (b.x - a.x)) / tl, myV = sk.vel.length();
  const prog = C.racers.map(R => racerProg(C, R));
  for (const R of C.racers) {
    R.ph += dt * Math.PI * 2 / 1.15 * clamp(R.v / 5, 0.6, 1.3);
    if (R.delay > 0) { R.delay -= dt; continue; }
    if (R.state === 'ski') {
      const k = sampleAt(X, Math.max(0, R.s)), last = R.lap === C.laps - 1 && R.s > X.len2 - 300;
      let tgt = R.vBase * sh.f[k] * sh.norm * (1 + 0.025 * Math.sin(C.t * 0.21 + R.seed)) * (last ? 1 + 0.05 * R.kick : 1);
      // Kø: ligger noen rett foran i samme spor, går du forbi på siden eller legger deg bak
      const pR = racerProg(C, R);
      const blockers = C.racers.filter(Q => Q !== R && Q.state === 'ski').map(Q => ({ d: racerProg(C, Q) - pR, lat: Q.lat, v: Q.v }));
      if (!C.done) blockers.push({ d: me - pR, lat: myLat, v: myV });
      for (const q of blockers) {
        if (q.d <= 0 || q.d > 3.2 || Math.abs(q.lat - R.lat) > 0.9) continue;
        if (tgt > q.v + 0.2) { const side = q.lat > 0 ? -1.4 : 1.4; if (!blockers.some(o => o.d > -2 && o.d < 4 && Math.abs(o.lat - side) < 0.8)) R.latT = side; else tgt = Math.min(tgt, q.v); }
      }
      R.v = lerp(R.v, tgt, 1 - Math.exp(-dt * (R.v < 1 ? 3 : 1.2)));
      R.lat = lerp(R.lat, R.latT, 1 - Math.exp(-dt * 1.4));
      if (Math.random() < dt * 0.05) R.latT = clamp(R.latT + (Math.random() - 0.5) * 1.2, -1.6, 1.6);
      R.s += R.v * dt;
      if (R.s >= X.len2) {
        R.lap++;
        if (R.lap >= C.laps) { R.state = 'done'; R.finishT = C.t - (R.s - X.len2) / Math.max(R.v, 1); R.s -= X.len2; }
        else if (C.E.shoot && B) {
          // Inn på standplass: første ledige matte
          const used = new Set(C.racers.filter(Q => Q.lane >= 0).map(Q => Q.lane)); let L = 0; while (used.has(L)) L++;
          R.lane = L; R.state = 'toRange'; trailPos(X, X.len2, R.lat, _mp); R.fx = _mp.x; R.fz = _mp.z; R.tt = 0;
          const standing = R.lap % 2 === 0, p = (standing ? 0.14 : 0.08) + (1 - R.ab) * (standing ? 0.2 : 0.14);
          R.miss = 0; for (let k2 = 0; k2 < 5; k2++) if (Math.random() < p) R.miss++;
          R.wait = (standing ? 20 : 25) + (1 - R.ab) * 9 + Math.random() * 6;
        } else R.s -= X.len2;
      }
    } else if (R.state === 'toRange' || R.state === 'toTrail') {
      const [tx, tz] = R.state === 'toRange' ? rangeLane(B, R.lane) : [S[0].x, S[0].z];
      const d = Math.hypot(tx - R.fx, tz - R.fz), sp = 4.5;
      R.tt += dt * sp / Math.max(d, 0.1);
      if (R.tt >= 1) {
        if (R.state === 'toRange') { R.state = 'range'; R.fx = tx; R.fz = tz; }
        else { R.state = 'ski'; R.s = 0; R.lane = -1; R.v = 3.5; }
      }
      R.cx = lerp(R.fx, tx, Math.min(R.tt, 1)); R.cz = lerp(R.fz, tz, Math.min(R.tt, 1)); R.yaw = Math.atan2(tx - R.fx, tz - R.fz);
    } else if (R.state === 'range') {
      R.wait -= dt;
      if (R.wait <= 0) {
        R.misses += R.miss; R.lane = -1;
        if (R.miss > 0) { R.state = 'pen'; R.ang = Math.random() * 0.5; R.penLeft = R.miss; R.penDone = 0; }
        else { R.state = 'toTrail'; R.fx = R.cx; R.fz = R.cz; R.tt = 0; }
      }
    } else if (R.state === 'pen') {
      R.ang += dt * (3.0 + R.ab * 0.8) / PEN_R;
      if (R.ang >= TAU) { R.ang -= TAU; R.penLeft--; R.penDone++; if (R.penLeft <= 0) { const [cx, cz] = penCenter(B); R.state = 'toTrail'; R.fx = cx + Math.sin(R.ang) * PEN_R; R.fz = cz + Math.cos(R.ang) * PEN_R; R.tt = 0; } }
    } else if (R.state === 'done') {
      // Glir ut av målområdet og stopper
      R.v = Math.max(0, R.v - dt * 2.2); R.s += R.v * dt;
    }
  }
}
// Stiller hver løper i riggen og skriver dem inn
function drawRacers(C, dt) {
  const RC = C.rc; if (!RC) return;
  const X = C.X, sh = trailShape(X), R3 = RC.rig, B = C.range, shootP = !!C.E.shoot, prone = q => q.lap % 2 === 1;
  for (const R of C.racers) {
    let mode = 'skate', t = R.ph, yaw = 0, pitch = 0;
    if (R.state === 'ski' || R.state === 'done') {
      trailPos(X, R.s, R.lat, _mp);
      const k = sampleAt(X, Math.max(0, R.s)), f = slopeFrame(X, clamp(R.s, 2, X.len2 - 2), 0), g = sh.g[k];
      yaw = Math.atan2(f.tx, f.tz); pitch = -Math.atan(g);
      if (C.count > 0 || R.delay > 0 || (R.state === 'done' && R.v < 0.5)) mode = 'stand';
      else if (R.state === 'done') mode = 'dpole', t = 0.7;
      else if (g < -0.06 && R.v > 6.5) mode = 'tuck';
      else if (g < -0.02) { mode = 'dpole'; t = (R.ph / TAU) % 1; }
    } else if (R.state === 'toRange' || R.state === 'toTrail') { _mp.x = R.cx; _mp.z = R.cz; yaw = R.yaw; }
    else if (R.state === 'range') {
      _mp.x = R.fx; _mp.z = R.fz; yaw = Math.atan2(-Math.sin(B.rot || 0), -Math.cos(B.rot || 0)); mode = prone(R) ? 'prone' : 'stshoot';
    } else if (R.state === 'pen') {
      const [cx, cz] = penCenter(B); _mp.x = cx + Math.sin(R.ang) * PEN_R; _mp.z = cz + Math.cos(R.ang) * PEN_R; yaw = R.ang + Math.PI / 2;
    }
    R3.root.position.set(_mp.x, hAt(_mp.x, _mp.z) + 0.02, _mp.z); R3.root.rotation.set(pitch, yaw, 0);
    figPose(R3, mode, t, { len: 1.9, pole: 1.45 });
    const lying = mode === 'prone' || mode === 'stshoot';
    crowdWrite(RC, R.i, { ski: mode === 'prone', pole: lying, rifle: !shootP });
  }
  crowdFlush(RC);
}
// Etter målgang: resten av feltet gås ferdig på et blunk, så resultatlista blir komplett
function massField(C) {
  let guard = 0;
  const saveT = C.t;
  while (C.racers.some(R => R.state !== 'done') && guard++ < 20000) { C.t += 0.25; stepRacers(C, 0.25); }
  C.t = saveT;
  if (C.relay) return C.racers.map(R => ({ name: R.team, team: R.name, v: R.finishT + C.relay.base, miss: R.misses }));
  return C.racers.map(R => ({ name: R.name, team: R.team, v: R.finishT, miss: R.misses }));
}
function massPlace(C) {
  const me = playerProg(C);
  return 1 + C.racers.filter(R => racerProg(C, R) > me).length;
}
// Strafferunde for deg: rundt løkka bak standplass. Hold W for å skøyte fortere.
function penStep(dt) {
  const P = sk.pen, w = keys.has('KeyW') || keys.has('ArrowUp') || touchKeys.has('tuck');
  const v = w ? 4.8 * (0.55 + 0.45 * (sk.stamina ?? 1)) : 2.2;
  P.ang += v / PEN_R * dt;
  if (w) { sk.stamina = Math.max(0, (sk.stamina ?? 1) - 0.006 * dt); sk.skateP = (sk.skateP || 0) + dt * Math.PI * 2 / 1.15; SKP.skateA = sk.skateP; sk.poleP = (sk.skateP / Math.PI) % 1; }
  else { SKP.skateA = null; sk.poleP = -1; }
  const x = P.cx + Math.sin(P.ang) * PEN_R, z = P.cz + Math.cos(P.ang) * PEN_R, tx = Math.cos(P.ang), tz = -Math.sin(P.ang);
  sk.pos.set(x, hS(x, z), z); sk.vel.set(tx * v, 0, tz * v); sk.psi = Math.atan2(tx, tz); sk.ground = true; sk.tech = w ? 'skate' : 'glide';
  if (P.ang >= TAU) {
    P.ang -= TAU; P.left--; sfx('gate');
    if (P.left <= 0) { sk.pen = null; P.done(); }
    else flash(`Penalty loop ${P.n - P.left + 1} of ${P.n}`, 'Hold W to skate faster', 1.2);
  }
}
function startPenalty(C, n, done) {
  const [cx, cz] = penCenter(C.range);
  sk.pen = { left: n, n, ang: 0, cx, cz, done };
  flash(`Penalty loop 1 of ${n}`, 'Hold W to skate faster', 1.6);
}
