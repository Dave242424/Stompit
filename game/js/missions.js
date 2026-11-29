/* ================= Oppdrag: skipatrulje og skredsøk ================= */
let mission = null, missionGroup = null;
function missionClear() {
  if (missionGroup) { scene.remove(missionGroup); missionGroup.traverse(c => { if (c.geometry) c.geometry.dispose(); }); missionGroup = null; }
  mission = null; sk.akja = false;
}
function missionStartGroup() { missionClear(); missionGroup = new THREE.Group(); scene.add(missionGroup); return missionGroup; }
function missionArrow() {
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2, 8), new THREE.MeshBasicMaterial({ color: 0xF07A2A, transparent: true, opacity: 0.9, depthTest: false }));
  m.rotation.x = Math.PI; m.renderOrder = 30; missionGroup.add(m); return m;
}
// Akjaen: oransje redningspulk med to drag, festet til hofta di
function akjaMesh() {
  const g = new THREE.Group(), o = new THREE.MeshLambertMaterial({ color: 0xF07A2A }), dark = MAT.dark, metal = MAT.metal || dark;
  g.add(box(0.72, 0.28, 2.0, o, 0, 0.18, 0));
  const nose = box(0.6, 0.24, 0.5, o, 0, 0.3, 1.1); nose.rotation.x = -0.5; g.add(nose);
  g.add(box(0.6, 0.06, 1.8, new THREE.MeshLambertMaterial({ color: 0x2F3B48 }), 0, 0.33, -0.05));
  for (const s of [-1, 1]) { const bar = box(0.04, 0.04, 1.75, metal, s * 0.3, 0.6, 1.95); bar.rotation.x = -0.32; g.add(bar); }
  return g;
}
const PATIENT_PARTS = ['torso', 'head', 'hat', 'upper', 'fore', 'thigh', 'shin', 'boot'];
const _mt = { x: 0, y: 0, z: 0 };

/* ---------- Skipatrulje: skadet gjest ---------- */
function startRescue() {
  const list = G.slopes.filter(P => !P.bike && !P.sled && P.len > 250);
  if (!list.length) { toast('You need a piste of at least 250 m for a ski patrol mission.', 'bad'); return; }
  const P = list[Math.floor(Math.random() * list.length)], s = P.len2 * (0.3 + Math.random() * 0.5), lat = (Math.random() < 0.5 ? -1 : 1) * P.width * (0.22 + Math.random() * 0.2);
  const pt = slopePoint(P, s, lat, { x: 0, y: 0, z: 0 }); pt.y = hAt(pt.x, pt.z);
  // Hit skal pasienten: bunnstasjonen som ligger nærmest og lavere enn ulykkesstedet
  let best = null;
  for (const L of G.lifts) { const sc = dist2d(pt.x, pt.z, L.a.x, L.a.z) + Math.max(0, L.botH - pt.y + 15) * 25; if (!best || sc < best.sc) best = { L, sc }; }
  if (!best) { toast('You need a lift to bring the patient down to.', 'bad'); return; }
  missionStartGroup(); alpineGear();
  const L0 = P.from && P.from.type === 'lift' ? liftById(P.from.id) : null;
  if (L0) skiFromLift(L0); else { const a = P.samples[0], b = P.samples[3]; enterSki(a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z)); }
  mission = { kind: 'rescue', phase: 'go', P, pt, L: best.L, t: 0, bumps: 0, yaw: Math.random() * TAU };
  mission.pc = makeCrowd(1, PATIENT_PARTS, missionGroup);
  crowdColors(mission.pc, 0, { jacket: SPECT_JACKETS[Math.floor(Math.random() * 8)], hat: SPECT_HATS[Math.floor(Math.random() * 6)] }); crowdFlush(mission.pc, true);
  mission.akja = akjaMesh(); mission.akja.visible = false; missionGroup.add(mission.akja);
  mission.arrow = missionArrow();
  flash('Injured guest!', `A guest is lying in ${P.name}. Ski there and press E.`, 3.2);
}

/* ---------- Skredsøk ---------- */
// Et skred med folk under. Senderen piper raskere jo nærmere du kommer, og viser retning og avstand innenfor 60 m.
function startSearch(real) {
  const R = real && G.today && G.today.avalRescue;
  let Z = R && R.A ? R.A.Z : null;
  if (!Z) {
    const zs = AVZ.filter(z => z.path.length >= 12);
    if (!zs.length) { toast('There are no avalanche paths here.', 'bad'); return; }
    const dl = z => G.lifts.length ? Math.min(...G.lifts.map(L => Math.min(dist2d(z.x, z.z, L.a.x, L.a.z), dist2d(z.x, z.z, L.b.x, L.b.z)))) : 0;
    const near = zs.slice().sort((a, b) => dl(a) - dl(b)).slice(0, 6);
    Z = near[Math.floor(Math.random() * near.length)];
  }
  missionStartGroup(); alpineGear();
  // Skredmassene: samme form som etter et ekte skred
  const A = { Z, i: Z.path.length - 1, mesh: null };
  if (R && R.A && R.A.mesh) { A.i = R.A.i; } else { buildDebris(A); if (A.mesh) { scene.remove(A.mesh); missionGroup.add(A.mesh); } }
  const Pz = Z.path, end = Math.min(A.i, Pz.length - 1), start = Math.max(0, Math.floor(end - Math.max(6, end * 0.35)));
  const n = R ? Math.min(3, Math.max(1, Math.round(R.caught / 2))) : (Math.random() < 0.35 ? 2 : 1), victims = [];
  for (let k = 0; k < n; k++) {
    const a = start + 1 + Math.floor(Math.random() * Math.max(1, end - start - 1)), p = Pz[a], q = Pz[Math.min(a + 1, Pz.length - 1)], tl = Math.hypot(q.x - p.x, q.z - p.z) || 1, u = (Math.random() - 0.5) * p.w * 0.5;
    const x = p.x - (q.z - p.z) / tl * u, z = p.z + (q.x - p.x) / tl * u;
    victims.push({ x, z, depth: 0.7 + Math.random() * 1.3, dig: 0, found: false, t: 0 });
  }
  const s0 = Pz[Math.max(0, start - 4)], s1 = Pz[start];
  enterSki(s0.x, s0.z, Math.atan2(s1.x - s0.x, s1.z - s0.z), real ? 'Avalanche search' : 'Avalanche search drill');
  mission = { kind: 'search', real: !!R, name: R ? R.name : placeName(Z.x, Z.z), victims, t: 0, beepT: 0, probes: 0, dig: null };
  mission.pc = makeCrowd(n, PATIENT_PARTS, missionGroup);
  victims.forEach((v, i) => crowdColors(mission.pc, i, { jacket: SPECT_JACKETS[(i * 5 + 2) % SPECT_JACKETS.length], hat: SPECT_HATS[(i * 3 + 1) % SPECT_HATS.length] }));
  crowdFlush(mission.pc, true);
  flash(real ? 'Avalanche with people buried!' : 'Avalanche search drill', `${n} ${n === 1 ? 'person is' : 'people are'} buried. Follow the beacon, probe and dig.`, 3.2);
}

/* ---------- Hver ramme ---------- */
function missionFrame(dt) {
  const M = mission; if (!M || mode !== 'ski' || M.done) return;
  M.t += dt;
  const p = sk.pos, R = M.pc.rig, tm = U.uTime.value;
  if (M.kind === 'rescue') {
    if (M.phase === 'go') {
      M.d = dist2d(p.x, p.z, M.pt.x, M.pt.z); M.near = M.d < 5 && sk.vel.length() < 4;
      M.arrow.position.set(M.pt.x, M.pt.y + 4 + Math.sin(tm * 4) * 0.25, M.pt.z);
      R.root.position.set(M.pt.x, M.pt.y + 0.02, M.pt.z); R.root.rotation.set(0, M.yaw, 0);
      figPose(R, 'lie', tm);
    } else {
      // Akjaen henger etter deg i tauet
      const ak = M.ak, dx = p.x - ak.x, dz = p.z - ak.z, d = Math.hypot(dx, dz) || 1;
      if (d > 2.4) { ak.x += dx / d * (d - 2.4); ak.z += dz / d * (d - 2.4); }
      const yaw = Math.atan2(dx, dz), fx = Math.sin(yaw), fz = Math.cos(yaw), hF = hAt(ak.x + fx, ak.z + fz), hB = hAt(ak.x - fx, ak.z - fz);
      M.akja.position.set(ak.x, hAt(ak.x, ak.z) + 0.12, ak.z); M.akja.rotation.set(-Math.atan2(hF - hB, 2), yaw, 0); M.akja.visible = true;
      R.root.position.set(ak.x, hAt(ak.x, ak.z) + 0.25, ak.z); R.root.rotation.set(0, yaw + Math.PI, 0);
      figPose(R, 'lie', 0); R.sh[0].rotation.x = 0.2;
      M.d = dist2d(p.x, p.z, M.L.a.x, M.L.a.z);
      M.arrow.position.set(M.L.a.x, M.L.botH + 8 + Math.sin(tm * 4) * 0.3, M.L.a.z);
      if (sk.crash > 0) { if (!M.hit) { M.hit = true; M.bumps++; } } else M.hit = false;
      if (M.d < 30) missionDone();
    }
    crowdWrite(M.pc, 0); crowdFlush(M.pc);
    return;
  }
  // Skredsøk: senderen
  const left = M.victims.filter(v => !v.found);
  let v = null, d = 1e9;
  for (const q of left) { const e = dist2d(p.x, p.z, q.x, q.z); if (e < d) { d = e; v = q; } }
  M.v = v; M.d = d;
  if (v) {
    const fx = sk.camDir.x, fz = sk.camDir.z, dx = v.x - p.x, dz = v.z - p.z;
    M.ang = Math.atan2(-dx * fz + dz * fx, dx * fx + dz * fz);
    M.beepT -= dt;
    if (d < 60 && M.beepT <= 0) { sfx('beacon'); M.beepT = clamp(d / 14, 0.1, 1.1); }
  }
  M.victims.forEach((q, i) => {
    R.root.position.set(q.x, hAt(q.x, q.z) + 0.15, q.z); R.root.rotation.set(0, i * 2.1, 0); figPose(R, 'lie', q.found ? tm : 0);
    crowdWrite(M.pc, i, q.found ? null : Object.fromEntries(PATIENT_PARTS.map(k => [k, 1])));
  });
  crowdFlush(M.pc);
}
function missionPrompt() {
  const M = mission; if (!M || M.done) return '';
  if (M.kind === 'rescue') return M.phase === 'go' && M.near ? 'Put the guest in the rescue sled <span class="kbd">E</span>' : '';
  if (M.dig) return `Dig! ${Math.round(M.dig.dig * 100)} % <span class="kbd">E</span>`;
  return M.v && M.d < 4 ? 'Probe here <span class="kbd">E</span>' : '';
}
function missionKey(code) {
  const M = mission; if (!M || M.done || code !== 'KeyE') return false;
  if (M.kind === 'rescue') {
    if (M.phase !== 'go' || !M.near) return false;
    M.phase = 'carry'; sk.akja = true; M.ak = { x: sk.pos.x - Math.sin(sk.psi) * 2.4, z: sk.pos.z - Math.cos(sk.psi) * 2.4 };
    sfx('build'); flash('The guest is in the rescue sled', `Ski calmly down to ${M.L.name}. Avoid falls.`, 2.4);
    return true;
  }
  if (M.dig) {
    M.dig.dig = Math.min(1, M.dig.dig + 0.09); sfx('dig');
    if (M.dig.dig >= 1) {
      const v = M.dig; v.found = true; v.t = M.t; M.dig = null; sfx('goal');
      const left = M.victims.filter(q => !q.found).length;
      flash('Found!', left ? `${left} left. Keep following the beacon.` : 'Everyone is found!', 2.2);
      if (!left) setTimeout(missionDone, 1200);
    }
    return true;
  }
  if (!M.v || M.d >= 4) return false;
  // Sonden: treffer du innenfor drøyt en meter, kjenner du personen
  M.probes++; sfx('probe');
  const pr = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.4, 4), MAT.dark); pr.position.set(sk.pos.x, hAt(sk.pos.x, sk.pos.z) + 0.6, sk.pos.z); missionGroup.add(pr);
  if (M.d < 1.4) { M.dig = M.v; flash('Probe strike!', `${NF1.format(M.v.depth)} m down. Dig: press E many times.`, 2.2); }
  else flash('Probe miss', M.d < 2.5 ? 'Close! Try a little to the side' : 'Follow the arrow closer', 1.2);
  return true;
}
function missionHUD() {
  const M = mission; if (!M) return '';
  if (M.kind === 'rescue') {
    return `<b>Ski patrol</b><span class="num">${fmtRace(M.t)}</span><small>${M.phase === 'go' ? `Ski to the injured guest · ${Math.round(M.d || 0)} m` : `Bring the patient down to ${esc(M.L.name)} · ${Math.round(M.d || 0)} m${M.bumps ? ` · ${M.bumps} ${M.bumps === 1 ? 'fall' : 'falls'}` : ' · take it easy'}`}</small>`;
  }
  const found = M.victims.filter(v => v.found).length;
  const sig = !M.v ? '' : M.d < 60 ? `<svg width="22" height="22" viewBox="-11 -11 22 22" style="vertical-align:middle;transform:rotate(${Math.round(M.ang * 180 / Math.PI)}deg)" aria-hidden="true"><path d="M0 -9 L6 6 L0 3 L-6 6Z" fill="#5BE3A0"/></svg> ${NF1.format(Math.max(0.1, M.d))} m` : 'No signal: search across the avalanche';
  return `<b>${M.real ? 'Avalanche search' : 'Avalanche search drill'}</b><span class="num">${fmtRace(M.t)}</span><small>${sig} · found ${found} of ${M.victims.length}${M.dig ? ` · digging ${Math.round(M.dig.dig * 100)} %` : ''}</small>`;
}
// Målet som vises på minikartet (bare skipatrulje, i skredsøk må du bruke senderen)
function missionTarget() { const M = mission; if (!M || M.kind !== 'rescue' || M.done) return null; return M.phase === 'go' ? M.pt : { x: M.L.a.x, z: M.L.a.z }; }
function missionDone() {
  const M = mission; if (!M || M.done) return;
  M.done = true; sk.akja = false; sfx('finish');
  const best = G.flags.missionBest || (G.flags.missionBest = {}), key = M.kind, prev = best[key], better = prev == null || M.t < prev;
  if (better) best[key] = Math.round(M.t * 10) / 10;
  let title, lede;
  if (M.kind === 'rescue') {
    const ok = M.bumps === 0;
    G.rep = clamp(G.rep + (ok ? 0.012 : 0.004), 0, 1);
    title = 'The guest is safely down!';
    lede = `Time ${fmtRace(M.t)}. ${ok ? 'A calm, smooth ride with no falls.' : `The patient got ${M.bumps} ${M.bumps === 1 ? 'rough bump' : 'rough bumps'} in the rescue sled.`} Your reputation went up a little.`;
  } else {
    const ts = M.victims.map(v => v.t), worst = Math.max(...ts);
    if (M.real) { G.rep = clamp(G.rep + 0.015 * M.victims.length, 0, 1); G.today.avalRescue.done = true; }
    title = M.victims.length > 1 ? 'Everyone is dug out!' : 'The person is dug out!';
    lede = `${M.victims.map((v, i) => `No. ${i + 1}: ${fmtRace(v.t)}`).join(' · ')}. ${worst < 120 ? 'Fast enough that everyone was fine.' : worst < 240 ? 'Everyone was alive, but cold.' : 'It took a long time, but they had an air pocket and made it.'} ${M.probes} probe strikes.${M.real ? ' Your reputation went up.' : ''}`;
  }
  saveLocal();
  showModal(`<div class="card" role="dialog" aria-modal="true" aria-label="Mission"><div class="hero"><div class="eyebrow">${M.kind === 'rescue' ? 'Ski patrol' : 'Avalanche search'}</div><h1>${title}</h1><p class="lede">${lede}${better && prev != null ? ' New best time!' : ''}</p></div>
    <div class="body"><div class="btnrow"><button class="btn pri" data-m="again" data-primary>New mission</button><button class="btn" data-m="back">Back to the resort</button></div></div></div>`,
    m => { if (m === 'again') { if (M.kind === 'rescue') startRescue(); else startSearch(false); } else exitSki(); });
}
function missionButtons() {
  let s = '';
  if (G.slopes.length) s += `<button class="btn" data-act="mission" data-k="rescue"><span>Ski patrol: bring down an injured guest</span><span class="muted">${G.flags.missionBest && G.flags.missionBest.rescue ? 'best ' + fmtRace(G.flags.missionBest.rescue) : ''}</span></button>`;
  const R = G.today && G.today.avalRescue;
  if (R && !R.done) s += `<button class="btn pri" data-act="mission" data-k="searchreal"><span>Avalanche search: ${esc(R.name)}</span><span>Go now!</span></button>`;
  if (AVZ.length) s += `<button class="btn" data-act="mission" data-k="search"><span>Avalanche search drill</span><span class="muted">${G.flags.missionBest && G.flags.missionBest.search ? 'best ' + fmtRace(G.flags.missionBest.search) : ''}</span></button>`;
  return s;
}
