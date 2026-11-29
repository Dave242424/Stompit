/* ================= Parallellslalåm ================= */
// To baner side om side i samme løype, røde porter til venstre og blå til høyre. Alene kjører du utslagsheat mot
// datamaskinen fra kvartfinale til finale. Med to spillere kjører spiller 1 og spiller 2 mot hverandre.
const PAR_LANE = 5.2, PAR_GAP = 16, PAR_HW = 1.8, PAR_ZIG = 2.2;
const PAR_HEATS = ['Quarterfinal', 'Semifinal', 'Final'];
// Den bredeste løypa med jevnt fall, så begge banene får plass og blir like
function parCourse() {
  return (G.net ? G.net.slopes : []).filter(P => !P.sled && !P.bike && P.diff >= 1 && P.width >= 20 && P.len >= 260 && P.drop >= 50)
    .sort((a, b) => (b.width - Math.abs(b.avgG - 0.25) * 60) - (a.width - Math.abs(a.avgG - 0.25) * 60))[0] || null;
}
function parBuild(C) {
  const P = C.P; let s0 = 15; while (s0 < 90 && !xbClear(P, s0)) s0 += 5;
  C.s0 = s0; C.L = Math.min(320, P.len2 - s0 - 40);
  C.lanes = [-PAR_LANE, PAR_LANE].map(lane => {
    const g = [];
    for (let s = s0 + 22, k = 0; s < s0 + C.L - 18; s += PAR_GAP, k++) { const lat = lane + (k % 2 ? PAR_ZIG : -PAR_ZIG); g.push({ ...slopeFrame(P, s, lat), s, lat, hw: PAR_HW }); }
    return g;
  });
  C.fin = slopeFrame(P, s0 + C.L);
  const b = slopeFrame(P, s0, PAR_LANE); C.start2 = { x: b.x, z: b.z, psi: Math.atan2(b.tx, b.tz) };
}
const parTwo = () => twoP && !!sk2 && !touchOnly();
// Motstanderne blir raskere for hver runde
function parOpponent(C) {
  const r = mulberry32(G.seed + absDay(G.today ? G.today.day : 0) * 53 + C.heat * 7 + C.P.id);
  return { name: FIRST[Math.floor(r() * FIRST.length)] + ' ' + LAST[Math.floor(r() * LAST.length)], team: CLUBS[Math.floor(r() * CLUBS.length)],
    s: C.s0, lat: PAR_LANE, sp: 0, done: false, t: 0, pen: 0, gi: 0, react: 0.12 + r() * 0.25, k: [0.05, 0.046, 0.0425][C.heat] * (0.97 + r() * 0.06), miss: [0.05, 0.03, 0.015][C.heat], r };
}
function parReset(C) {
  C.gi = [0, 0]; C.pen = [0, 0]; C.tFin = [null, null]; C.dsq = [false, false]; C.heatEnd = null;
  C.two = parTwo(); C.ai = C.two ? null : parOpponent(C);
  if (C.two) { p2Init(); p2Colors(); p2Place(C.start2.x, C.start2.z, C.start2.psi); sk2.model.visible = true; }
  if (!C.pc) C.pc = makeCrowd(1, ['torso', 'bib', 'head', 'hat', 'upper', 'fore', 'thigh', 'shin', 'boot', 'ski', 'pole'], compGroup);
  crowdColors(C.pc, 0, { jacket: '#1E5BD0', bib: '#F4F6F7', hat: '#1E5BD0', ski: '#13212B' }); crowdFlush(C.pc, true);
}
// Porter og mål for én løper (bane li). Kalles med posisjonen, for spiller 2 mens feltene er byttet inn.
function parTrack(C, li, p) {
  if (C.tFin[li] != null || C.done) return;
  const L = C.lanes[li], g = L[C.gi[li]];
  if (g && (p.x - g.x) * g.tx + (p.z - g.z) * g.tz > 0) {
    if (Math.abs((p.x - g.x) * g.nx + (p.z - g.z) * g.nz) <= g.hw) sfx('gate');
    else {
      // Tre sekunder per bom, og på fjerde bom er du disket
      C.pen[li] += 3; sfx('miss');
      if (C.pen[li] >= 12) { C.tFin[li] = Infinity; C.dsq[li] = true; flash('Disqualified!', 'Four gates missed', 2.4); return; }
      flash('Missed a gate!', '+3 seconds', 1);
    }
    C.gi[li]++;
  }
  const f = C.fin;
  if (C.gi[li] >= L.length && (p.x - f.x) * f.tx + (p.z - f.z) * f.tz > 0) {
    C.tFin[li] = C.t + C.pen[li]; sfx('finish');
    const other = li === 0 ? (C.two ? C.tFin[1] : C.ai.done ? C.ai.t : null) : C.tFin[0];
    flash(other == null ? 'First to the finish!' : C.tFin[li] < other ? 'You won!' : 'Lost', fmtRace(C.tFin[li]), 2.2);
  }
}
// Datamaskinen: tyngdekraft, friksjon og luftmotstand langs banen, og fart som går tapt i svingene
function parAI(C, dt) {
  const R = C.ai; if (!R || R.done || C.t < R.react) return;
  const P = C.P, q = { x: 0, y: 0, z: 0 };
  slopePoint(P, R.s, R.lat, q); const h0 = hAt(q.x, q.z); slopePoint(P, R.s + 2, R.lat, q); const g = (h0 - hAt(q.x, q.z)) / 2;
  const a = 9.81 * g / Math.hypot(1, g) - 0.045 * 9.81 - R.k * R.sp * R.sp;
  R.sp = Math.max(3, R.sp + a * dt); R.s += R.sp * dt;
  const L = C.lanes[1]; while (R.gi < L.length && L[R.gi].s < R.s) { if (R.r() < R.miss) { R.pen += 3; } R.gi++; }
  const p0 = L[Math.max(0, R.gi - 1)], p1 = L[Math.min(L.length - 1, R.gi)], f = p1 === p0 ? 0 : clamp((R.s - p0.s) / (p1.s - p0.s), 0, 1);
  R.lat = lerp(R.gi ? p0.lat : PAR_LANE, p1.lat, f * f * (3 - 2 * f));
  if (R.s >= C.s0 + C.L) { R.done = true; R.t = C.t - (R.s - C.s0 - C.L) / R.sp + R.pen; }
}
function parStep(C, dt) {
  parTrack(C, 0, sk.pos); parAI(C, dt);
  const n = C.lanes[0][C.gi[0]] || C.fin;
  if (C.next) { C.next.visible = C.tFin[0] == null; C.next.position.set(n.x, hAt(n.x, n.z) + 3.4 + Math.sin(U.uTime.value * 4) * 0.2, n.z); }
  // Heatet er over når begge er i mål, eller 15 s etter at den første kom inn
  const a = C.tFin[0], b = C.two ? C.tFin[1] : C.ai.done ? C.ai.t : null;
  if ((a != null || b != null) && C.heatEnd == null) C.heatEnd = C.t + 15;
  if ((a != null && b != null) || (C.heatEnd != null && C.t > C.heatEnd)) parHeatEnd(C);
}
function parDraw(C) {
  const RC = C.pc; if (!RC) return;
  if (!C.ai) { crowdWrite(RC, 0, XB_HIDE); crowdFlush(RC); return; }
  const R = C.ai, R3 = RC.rig, q = slopeFrame(C.P, Math.min(R.s, C.s0 + C.L + 25), R.lat);
  R3.root.position.set(q.x, hAt(q.x, q.z) + 0.38, q.z);
  const L = C.lanes[1], nx = L[Math.min(L.length - 1, R.gi)], turn = clamp((nx.lat - R.lat) * 0.25, -0.5, 0.5);
  R3.root.rotation.set(0, Math.atan2(q.tx, q.tz) + turn * 0.6, -turn * 0.8);
  figPose(R3, C.count > 0 || C.t < R.react ? 'stand' : R.sp > 13 ? 'tuck' : 'stand', 0, { len: 1.65, pole: 1.15 });
  crowdWrite(RC, 0); crowdFlush(RC);
}
// Etter et heat: videre i turneringen, eller resultatet
function parHeatEnd(C) {
  C.done = true; sk.vel.multiplyScalar(0.3);
  const E = C.E, a = C.tFin[0] ?? Infinity, b = C.two ? (C.tFin[1] ?? Infinity) : C.ai.done ? C.ai.t : Infinity, won = a < b;
  const gap = isFinite(a) && isFinite(b) ? ` by ${NF2.format(Math.abs(a - b))} s` : '';
  const row = (n, t, me, dq) => `<tr class="${me ? 'me' : ''}"><td>${esc(n)}</td><td>${dq ? 'DSQ' : isFinite(t) ? fmtRace(t) : 'DNF'}</td></tr>`;
  const card = (eyebrow, h1, lede, rows, btns) => `<div class="card" role="dialog" aria-modal="true" aria-label="Result"><div class="hero" style="background:radial-gradient(110% 90% at 50% -20%,rgba(240,185,76,.38),transparent 60%),var(--night)">
    <div class="eyebrow">${eyebrow}</div><h1>${h1}</h1><p class="lede">${lede}</p></div><div class="body"><table class="days results"><thead><tr><th>Racer</th><th>Time</th></tr></thead><tbody>${rows}</tbody></table><div class="btnrow">${btns}</div></div></div>`;
  if (C.two) {
    const h1 = !isFinite(a) && !isFinite(b) ? 'Nobody finished' : won ? 'Player 1 won!' : 'Player 2 won!';
    showModal(card('Parallel slalom for two', h1, `${won ? 'Player 1' : 'Player 2'} was fastest${gap}.${C.pen[0] || C.pen[1] ? ` A miss costs 3 seconds per gate, and four misses is a DSQ.` : ''}`,
      row('Player 1', a, true, C.dsq[0]) + row('Player 2', b, false, C.dsq[1]), `<button class="btn pri" data-m="again" data-primary>Run again</button><button class="btn" data-m="back">Back to the resort</button>`),
      m => { if (m === 'again' && sk.comp) resetComp(); else exitSki(); });
    return;
  }
  const R = C.ai, heat = PAR_HEATS[C.heat], rows = row(avatarName(), a, true, C.dsq[0]) + row(`${R.name} (${R.team})`, b, false);
  if (won && C.heat < 2) {
    showModal(card(`Parallel slalom · ${heat}`, `You won the ${heat.toLowerCase()}!`, `You beat ${esc(R.name)}${gap}. Next: the ${PAR_HEATS[C.heat + 1].toLowerCase()}, against a faster racer.`, rows,
      `<button class="btn pri" data-m="next" data-primary>Race the ${PAR_HEATS[C.heat + 1].toLowerCase()}</button><button class="btn" data-m="back">Back to the resort</button>`),
      m => { if (m === 'next' && sk.comp) { sk.comp.heat++; resetComp(); } else exitSki(); });
    return;
  }
  // Plassering: vinner finalen 1, taper finalen 2, taper semifinalen 3, taper kvartfinalen 5
  const place = won ? 1 : [5, 3, 2][C.heat], ev = evState(), prev = ev.best[E.id], better = prev == null || place < prev;
  if (better) ev.best[E.id] = place;
  let prize = 0;
  if (C.official) { markRun(E); prize = E.prize[place - 1] || 0; if (prize) earn(prize, 'events'); if (place === 1) G.rep = clamp(G.rep + 0.01, 0, 1); }
  saveLocal();
  showModal(card(`${C.official ? 'Official result' : 'Training run'} · ${esc(E.name)}`, place === 1 ? 'You won!' : `${ordinal(place)} place`,
    `${won ? `You won the final${gap}.` : `You lost the ${heat.toLowerCase()} to ${esc(R.name)}${gap}.`}${better && prev != null ? ' New personal best!' : ''}${prize ? ` The ${kr(prize)} prize goes into the till.` : ''}`, rows,
    `<button class="btn pri" data-m="again" data-primary>Try again</button><button class="btn" data-m="back">Back to the resort</button>`),
    m => { if (m === 'again' && sk.comp) { sk.comp.heat = 0; sk.comp.official = officialFor(E); resetComp(); } else exitSki(); });
}
function parHUD(C) {
  const me = C.tFin[0] != null ? C.tFin[0] : C.t + C.pen[0];
  let lead = '';
  if (C.ai && C.count <= 0) { const q = xbLike(C, sk.pos), d = Math.round(q - C.ai.s); lead = C.ai.done ? ` · ${esc(C.ai.name.split(' ')[0])} has finished` : d > 1 ? ` · ${d} m ahead` : d < -1 ? ` · ${-d} m behind` : ' · dead even'; }
  return `<b>${C.two ? 'Parallel slalom' : PAR_HEATS[C.heat]}</b><span class="num">${fmtRace(me)}</span><small>Gate ${Math.min(C.gi[0] + 1, C.lanes[0].length)} of ${C.lanes[0].length}${C.pen[0] ? ` · +${C.pen[0]} s` : ''}${C.ai ? ` · vs. ${esc(C.ai.name)}` : ''}${lead}</small>`;
}
// Hvor langt ned i banen et punkt ligger
function xbLike(C, p) { const f = slopeFrame(C.P, C.s0); return C.s0 + (p.x - f.x) * f.tx + (p.z - f.z) * f.tz; }
// Porter i to farger, skillevegg i midten, startbu og målportal
function parMesh(C) {
  const parts = [], red = [0.86, 0.13, 0.15], blue = [0.1, 0.32, 0.82], orange = [0.94, 0.48, 0.16];
  C.lanes.forEach((L, li) => {
    for (const g of L) {
      const col = li ? blue : red, ang = Math.atan2(g.tx, g.tz);
      for (const s of [-1, 1]) {
        const px = g.x + g.nx * s * g.hw, pz = g.z + g.nz * s * g.hw, py = hAt(px, pz) + 0.3;
        parts.push([new THREE.CylinderGeometry(0.035, 0.035, 1.9, 6), mtx(px, py + 0.95, pz), col]);
        parts.push([new THREE.BoxGeometry(0.62, 0.48, 0.02), mtx(px - g.nx * s * 0.34, py + 1.5, pz - g.nz * s * 0.34, 0, ang, 0), col]);
      }
    }
  });
  for (let s = C.s0 + 6; s < C.s0 + C.L; s += 8) { const f = slopeFrame(C.P, s, 0); parts.push([new THREE.BoxGeometry(0.05, 0.9, 0.05), mtx(f.x, hAt(f.x, f.z) + 0.75, f.z), orange]); }
  for (const lane of [-PAR_LANE, PAR_LANE]) { const f = slopeFrame(C.P, C.s0 - 1.5, lane); parts.push([new THREE.BoxGeometry(2.6, 0.12, 0.12), mtx(f.x, hAt(f.x, f.z) + 1.1, f.z, 0, Math.atan2(f.tx, f.tz) + Math.PI / 2, 0), [0.16, 0.18, 0.2]]); }
  compGroup.add(new THREE.Mesh(mergeParts(parts), new THREE.MeshLambertMaterial({ vertexColors: true })));
  const s0 = slopeFrame(C.P, C.s0 + 4), f = C.fin;
  compGroup.add(arch(s0.x, s0.z, s0.nx, s0.nz, PAR_LANE * 2 + 6, 'START', '#13212B'));
  compGroup.add(arch(f.x, f.z, f.nx, f.nz, PAR_LANE * 2 + 8, 'FINISH', '#D12A2F'));
  C.next = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.4, 8), new THREE.MeshBasicMaterial({ color: 0x5BE3A0, transparent: true, opacity: 0.85, depthTest: false }));
  C.next.rotation.x = Math.PI; C.next.renderOrder = 30; compGroup.add(C.next);
}
