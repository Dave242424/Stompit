/* ================= Repris ================= */
// Skiløperens positur tas opp 30 ganger i sekundet de siste ni sekundene: hver kroppsdel, skiene, staver og filledukken.
// V (eller knappen) spiller av med TV-kamera fra siden og sakte film rundt fallet eller trikset. Verden står stille så lenge.
const RP_HZ = 30, RP_N = RP_HZ * 9;
const RP = { buf: null, n: 0, head: 0, acc: 0, t: 0, nodes: null, stride: 0, on: null, mark: null, offerT: 0 };
// Knappen som tilbyr repris: vises en kort stund og kan lukkes med krysset, eller slås helt av i innstillingene (V virker uansett)
// Den tilbys bare etter store øyeblikk (et skikkelig fall med filledukke, eller et stort triks), og høyst én gang per 30 sekunder.
const RP_OFFER = 3, RP_KEY = 'stomp-rpbtn', RP_GAP = 30;
let rpLastOffer = -1e9;
function rpMayOffer(big) { if (!rpBtnOn || !big || RP.t - rpLastOffer < RP_GAP) return false; rpLastOffer = RP.t; return true; }
let rpBtnOn = (() => { try { return localStorage.getItem(RP_KEY) !== 'off'; } catch (e) { return true; } })();
function setRpBtn(on) { rpBtnOn = !!on; try { localStorage.setItem(RP_KEY, on ? 'on' : 'off'); } catch (e) { /* valgfritt */ } if (!on) { RP.offerT = 0; rpButton(); } }
function rpDismiss() { RP.offerT = 0; rpButton(); }
const _rpq = new THREE.Quaternion(), _rpv = new THREE.Vector3(), _rpc = new THREE.Vector3(), _rpd = new THREE.Vector3();
// Nodene som posituren setter: modellen, flip-gruppa, det indre rommet og alle delene i det
function rpReset() { RP.nodes = null; RP.n = 0; RP.head = 0; RP.mark = null; RP.offerT = 0; rpButton(); }
function rpRecord(dt) {
  if (RP.on || !sk.model || p2On()) return;
  const want = 3 + SKP.inner.children.length;
  if (!RP.nodes || RP.nodes.length !== want || RP.nodes[0] !== sk.model) {
    RP.nodes = [sk.model, SKP.flipG, SKP.inner, ...SKP.inner.children];
    RP.stride = 4 + RP.nodes.length * 11; RP.buf = new Float32Array(RP_N * RP.stride); RP.n = 0; RP.head = 0;
  }
  RP.t += dt; RP.acc += dt;
  if (RP.offerT > 0) { RP.offerT -= dt; if (RP.offerT <= 0) rpButton(); }
  if (RP.acc < 1 / RP_HZ) return;
  RP.acc -= 1 / RP_HZ; if (RP.acc > 1 / RP_HZ) RP.acc = 0;
  const B = RP.buf, o = RP.head * RP.stride;
  B[o] = RP.t; B[o + 1] = SKP.ski[0].userData.flex || 0; B[o + 2] = SKP.ski[1].userData.flex || 0; B[o + 3] = sk.crash > 0 ? 1 : 0;
  for (let k = 0; k < RP.nodes.length; k++) {
    const m = RP.nodes[k], q = o + 4 + k * 11;
    m.position.toArray(B, q); m.quaternion.toArray(B, q + 3); m.scale.toArray(B, q + 7); B[q + 10] = m.visible ? 1 : 0;
  }
  RP.head = (RP.head + 1) % RP_N; RP.n = Math.min(RP_N, RP.n + 1);
}
const rpIdx = i => (RP.head - RP.n + i + RP_N) % RP_N;
const rpT = i => RP.buf[rpIdx(i) * RP.stride];
// Merker et øyeblikk som er verdt en repris: et fall eller et stort triks
function rpMark(kind, t0, t1, big) {
  RP.mark = { kind, t0: t0 ?? RP.t, t1: t1 ?? RP.t };
  // Tilbudet vises når fallet er over, eller rett etter landingen (V spiller av uansett)
  if (kind === 'trick' && rpMayOffer(big)) { RP.offerT = RP_OFFER; rpButton(true); }
}
function rpOffer(big) { if (RP.mark && rpMayOffer(big)) { RP.offerT = RP_OFFER; rpButton(true); } }
function rpButton(fresh) {
  const b = document.getElementById('sk-rp'); if (!b) return;
  if (RP.on) { b.hidden = false; b.classList.add('on', 'was-on'); b.innerHTML = `● Replay${RP.on.slowNow ? ' · slow motion' : ''} <span class="kbd">V</span>`; return; }
  b.classList.remove('on'); const show = RP.offerT > 0 && RP.n > RP_HZ && mode === 'ski';
  // Ny visning: tegn knappen på nytt så nedtellingsstreken starter fra full lengde
  if (show && (fresh || b.hidden || b.classList.contains('was-on'))) b.innerHTML = `▶ Replay <span class="kbd">V</span><span class="rpx" role="button" aria-label="Close">✕</span><i class="rpt" style="animation-duration:${RP.offerT.toFixed(2)}s"></i>`;
  b.classList.remove('was-on'); b.hidden = !show;
}
function startReplay() {
  if (RP.on || RP.n < RP_HZ || p2On() || sk.wing) return false;
  const tEnd = rpT(RP.n - 1), tOld = rpT(0), M = RP.mark && RP.mark.t1 > tOld ? RP.mark : null;
  let t0 = Math.max(tOld, tEnd - 8), t1 = tEnd, slow = null;
  if (M) {
    // Fallet: fra fem sekunder før til filledukken ligger. Trikset: fra tilløpet til litt etter landingen.
    t0 = Math.max(tOld, M.t0 - (M.kind === 'crash' ? 4.5 : 3)); t1 = Math.min(tEnd, M.t1 + (M.kind === 'crash' ? 2.6 : 1.5));
    slow = M.kind === 'crash' ? [M.t0 - 0.5, M.t0 + 1.3] : [M.t0 - 0.15, M.t1 + 0.25];
  }
  RP.on = { t: t0, t0, t1, slow, slowNow: false, camAt: -1, cam: new THREE.Vector3(), look: new THREE.Vector3(), camFov: camera.fov, spd: 1, shot: null, D: null, landed: false, slowSfx: false };
  RP.on.D = rpDirect(RP.on, M);
  RP.offerT = 0; fpBody(false); rpButton(); rpCine(true, M);
  return true;
}
function stopReplay() {
  if (!RP.on) return;
  camera.fov = RP.on.camFov; camera.updateProjectionMatrix();
  RP.on = null; rpButton(); rpCine(false);
}
// Filmstriper oppe og nede, og navnet på trikset i den nederste
function rpCine(on, M) {
  document.body.classList.toggle('rp-cine', !!on);
  const el = document.getElementById('rp-title'); if (!el) return;
  el.textContent = on ? (M && M.kind === 'crash' ? 'Replay · the crash' : M && RP.label ? 'Replay · ' + RP.label : 'Replay') : '';
}
/* ---------- Regissøren ---------- */
// Før reprisen starter, bestemmer en liten regissør bildene ut fra det som skjedde:
//   triks: følgebil bak i tilløpet, et lavt kamera ved kanten som ser opp når du letter, et kamera som går rundt deg i
//          sakte film på toppen, og et lavt kamera foran landingen som ser deg komme ned og kjøre forbi
//   fall:  følgebil, så et fast kamera der det skjer (i sakte film), og så sakte inn mot deg der du ligger
// Kameraet står på den siden der terrenget er lavest, så det har fri utsikt.
function rpDirect(R, M) {
  if (!M) return null;
  const P = t => rpPos(clamp(t, R.t0, R.t1), new THREE.Vector3());
  const tk = M.t0, tl = M.t1, crash = M.kind === 'crash';
  const a = P(tk - 0.6), b = crash ? P(tk) : P(tl);
  let dx = b.x - a.x, dz = b.z - a.z; const l = Math.hypot(dx, dz);
  if (l < 0.5) { dx = Math.sin(sk.psi); dz = Math.cos(sk.psi); } else { dx /= l; dz /= l; }
  let ta = tk, ya = -1e9;
  if (!crash) for (let t = tk; t <= tl; t += 0.04) { const q = P(t); if (q.y > ya) { ya = q.y; ta = t; } }
  const p0 = P(tk), lx = dz, lz = -dx, hs = s => hAt(p0.x + lx * s * 6, p0.z + lz * s * 6), side = hs(1) < hs(-1) ? 1 : -1;
  return { crash, tk, tl, ta, dx, dz, lx: lx * side, lz: lz * side, p0, pa: P(ta), p1: P(tl) };
}
// Ett bilde: hvor kameraet står (out), hva det ser på (look), brennvidde og om det følger mykt (follow) eller står fast
const _rpo = new THREE.Vector3();
function rpShot(D, t, m, out, look) {
  const gy = (x, z) => hAt(x, z);
  const chase = () => { out.set(m.x - D.dx * 6.5 + D.lx * 2.6, 0, m.z - D.dz * 6.5 + D.lz * 2.6); out.y = Math.max(m.y + 1.9, gy(out.x, out.z) + 1.2); look.set(m.x + D.dx * 3, m.y + 0.7, m.z + D.dz * 3); return { id: 'chase', fov: 46, follow: true }; };
  if (!D.crash) {
    if (t < D.tk - 0.35) return chase();
    if (t < D.ta) {
      // Lavt ved kanten, ser opp: zoomer litt inn mens du stiger
      // (i høyde med kanten, så hoppet ikke skjuler deg, og litt nedenfor, så kameraet ser tilbake mot kanten)
      out.set(D.p0.x + D.lx * 7 + D.dx * 3.5, 0, D.p0.z + D.lz * 7 + D.dz * 3.5); out.y = Math.max(gy(out.x, out.z) + 0.5, D.p0.y - 0.15);
      look.set(m.x, m.y + 0.8, m.z); return { id: 'lip', fov: 42 - 7 * clamp((t - D.tk) / Math.max(0.2, D.ta - D.tk), 0, 1) };
    }
    if (t < D.tl - 0.12) {
      // Rundt deg på toppen, i sakte film
      const u = (t - D.ta) / Math.max(0.2, D.tl - 0.12 - D.ta), ang = Math.atan2(D.lz, D.lx) - 0.25 + u * 1.5;
      out.set(m.x + Math.cos(ang) * 5.2, m.y + 0.55 - u * 0.45, m.z + Math.sin(ang) * 5.2); out.y = Math.max(out.y, gy(out.x, out.z) + 0.6);
      look.set(m.x, m.y + 0.8, m.z); return { id: 'orbit', fov: 36, move: true };
    }
    // Foran landingen, lavt, litt til siden: du kommer ned mot kameraet og kjører forbi
    out.set(D.p1.x + D.dx * 7 - D.lx * 2.8, 0, D.p1.z + D.dz * 7 - D.lz * 2.8); out.y = gy(out.x, out.z) + 0.55;
    const sh = Math.max(0, 1 - Math.abs(t - D.tl) / 0.25) * 0.06; out.x += (Math.random() - 0.5) * sh; out.y += (Math.random() - 0.5) * sh;
    look.set(m.x, m.y + 0.7, m.z); return { id: 'land', fov: 42 };
  }
  if (t < D.tk - 0.6) return chase();
  // Fallet: et fast kamera der det skjer, og så sakte inn mot deg
  const push = clamp((t - D.tk - 1.2) / 2.2, 0, 1);
  out.set(D.p0.x + D.lx * 6 + D.dx * 4, 0, D.p0.z + D.lz * 6 + D.dz * 4); out.y = gy(out.x, out.z) + 0.75;
  if (push > 0) { out.lerp(_rpo.set(m.x + D.lx * 2.5, m.y + 0.9, m.z + D.lz * 2.5), push * 0.5); out.y = Math.max(out.y, gy(out.x, out.z) + 0.5); }
  look.set(m.x, m.y + 0.45, m.z); return { id: 'crash', fov: 38 - 6 * push, move: push > 0 };
}
// Les en ramme mellom to opptak og sett den på modellen
function rpApply(t) {
  let lo = 0, hi = RP.n - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (rpT(mid) <= t) lo = mid; else hi = mid; }
  const B = RP.buf, a = rpIdx(lo) * RP.stride, b = rpIdx(hi) * RP.stride, ta = B[a], tb = B[b], u = tb > ta ? clamp((t - ta) / (tb - ta), 0, 1) : 0;
  for (let k = 0; k < RP.nodes.length; k++) {
    const m = RP.nodes[k], qa = a + 4 + k * 11, qb = b + 4 + k * 11;
    m.position.set(lerp(B[qa], B[qb], u), lerp(B[qa + 1], B[qb + 1], u), lerp(B[qa + 2], B[qb + 2], u));
    THREE.Quaternion.slerpFlat(_rpq_arr, 0, B, qa + 3, B, qb + 3, u); m.quaternion.fromArray(_rpq_arr);
    m.scale.set(lerp(B[qa + 7], B[qb + 7], u), lerp(B[qa + 8], B[qb + 8], u), lerp(B[qa + 9], B[qb + 9], u));
    m.visible = B[qa + 10] > 0.5;
  }
  SKP.head.visible = SKP.torso.visible = true;
  for (let i = 0; i < 2; i++) bendSki(SKP.ski[i], lerp(B[a + 1 + i], B[b + 1 + i], u));
  return B[a + 3] > 0.5;
}
const _rpq_arr = [0, 0, 0, 1];
// Hvor modellen er ved tid t (uten å endre den), for kameraet
function rpPos(t, out) {
  let lo = 0, hi = RP.n - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (rpT(mid) <= t) lo = mid; else hi = mid; }
  const B = RP.buf, a = rpIdx(lo) * RP.stride, b = rpIdx(hi) * RP.stride, ta = B[a], tb = B[b], u = tb > ta ? clamp((t - ta) / (tb - ta), 0, 1) : 0;
  return out.set(lerp(B[a + 4], B[b + 4], u), lerp(B[a + 5], B[b + 5], u), lerp(B[a + 6], B[b + 6], u));
}
function replayFrame(dt) {
  const R = RP.on;
  R.slowNow = !!(R.slow && R.t > R.slow[0] && R.t < R.slow[1]);
  // Farten glir mellom vanlig og sakte film (speed ramp), i stedet for å hoppe
  R.spd = lerp(R.spd, R.slowNow ? 0.32 : 1, 1 - Math.exp(-(R.slowNow ? 7 : 4) * dt));
  if (R.slowNow && !R.slowSfx) { R.slowSfx = true; sfx('slowmo'); }
  R.t += dt * R.spd;
  if (R.t >= R.t1) { stopReplay(); return; }
  const crashing = rpApply(R.t);
  const m = sk.model.position;
  if (R.D) {
    if (!R.D.crash && !R.landed && R.t >= R.D.tl) { R.landed = true; sfx('land', 8); }
    const S = rpShot(R.D, R.t, m, _rpc, _rpd);
    // Nytt bilde: klipp rett dit. Følgebilen glir etter, de andre står fast eller beveger seg selv.
    if (S.id !== R.shot) { R.shot = S.id; R.cam.copy(_rpc); R.look.copy(_rpd); camera.fov = S.fov; }
    else if (S.follow) { R.cam.lerp(_rpc, 1 - Math.exp(-6 * dt)); R.look.lerp(_rpd, 1 - Math.exp(-10 * dt)); }
    else { R.cam.copy(_rpc); R.look.lerp(_rpd, 1 - Math.exp(-14 * dt)); }
    camera.position.copy(R.cam);
    camera.fov = lerp(camera.fov, S.fov, 1 - Math.exp(-4 * dt)); camera.updateProjectionMatrix();
    camera.lookAt(R.look);
    updateTrees(m.x, m.z, 340, false, null);
    rpButton();
    return;
  }
  // TV-kamera: står fast ved siden av løypa et stykke foran, og løperen kjører forbi. Nytt kamera hvert 2,5 sekund.
  if (R.camAt < 0 || R.t - R.camAt > 2.5 || (R.slowNow && !R.wasSlow)) {
    R.camAt = R.t;
    const ahead = rpPos(Math.min(R.t1, R.t + (R.slowNow ? 0.5 : 1.2)), _rpc), back = rpPos(Math.max(R.t0, R.t - 0.3), _rpd);
    let dx = ahead.x - back.x, dz = ahead.z - back.z; const l = Math.hypot(dx, dz);
    if (l < 0.5) { dx = Math.sin(sk.psi); dz = Math.cos(sk.psi); } else { dx /= l; dz /= l; }
    const side = (Math.floor(R.t / 2.5) % 2 ? 1 : -1), d = R.slowNow || crashing ? 6.5 : 11;
    R.cam.set(ahead.x - dz * d * side + dx * 2, 0, ahead.z + dx * d * side + dz * 2);
    R.cam.y = Math.max(ahead.y + 2.2, hAt(R.cam.x, R.cam.z) + 1.6);
  }
  R.wasSlow = R.slowNow;
  camera.position.copy(R.cam);
  camera.fov = lerp(camera.fov, R.slowNow ? 38 : 48, 1 - Math.exp(-3 * dt)); camera.updateProjectionMatrix();
  camera.lookAt(m.x, m.y + 0.8, m.z);
  updateTrees(m.x, m.z, 340, false, null);
  rpButton();
}
