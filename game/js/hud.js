/* ================= Kjøre-HUD ================= */
// Øverst til venstre står det som skjer akkurat nå: trikset i lufta, landingen, teknikken eller nedtellingen.
// Poengene står øverst til høyre, farten og tida nede til høyre, og stripa til venstre viser hvor langt ned du har kommet.
const TECH_WORD = { carve: 'Carving', skid: 'Skid', hockey: 'Hockey stop', plough: 'Snowplow', pole: 'Poling', skate: 'Skating', herring: 'Herringbone', heels: 'Braking' };
const JUMP_WORD = { gate: 'At the gate', inrun: 'Inrun', flight: 'Flight' };
function phaseText() {
  const now = U.uTime.value, L = sk.landTag, C = sk.comp;
  if (sk.ride) return ['On ' + sk.ride.L.name, ''];
  if (sk.crash > 0) return [L && L.until > now ? L.txt : 'Crash!', 'bad'];
  if (C && C.count > 0) return [Math.ceil(C.count) <= 3 ? String(Math.ceil(C.count)) : 'Ready', ''];
  if (sk.wing) return ['Wingsuit', ''];
  if (sk.jump && sk.jump.phase !== 'out') return [JUMP_WORD[sk.jump.phase] || 'Ski jump', ''];
  if (!sk.ground) {
    // Med hjelp står trikset du har ladet her med en gang (ringen viser hvor langt kroppen har kommet). Mens du holder skruen,
    // står de halve rundene som er fullført.
    const AL = sk.airL, tg = AL && trickMode !== 'real' && (AL.ns || AL.nf) ? AL : null;
    const nh = AL && AL.free ? Math.floor(Math.abs(sk.spin) / Math.PI) : tg ? Math.abs(tg.ns || 0) : Math.round(Math.abs(sk.spin) / Math.PI);
    if (sk.off) { const nc = tg ? Math.abs(tg.nf || 0) : 1, on = OFFAXIS[sk.off].name; return [(nc > 1 ? ['', '', 'Double ', 'Triple ', 'Quad '][Math.min(nc, 4)] + on : on.charAt(0).toUpperCase() + on.slice(1)) + (nh ? ' ' + nh * 180 : ''), '']; }
    const nfl = tg ? Math.abs(tg.nf || 0) : Math.abs(sk.flip) > 1 ? 1 : 0, parts = [];
    if (nfl) parts.push((nfl > 1 ? ['', '', 'Double ', 'Triple ', 'Quad '][Math.min(nfl, 4)] : '') + ((tg ? tg.nf > 0 : sk.flip > 0) ? 'Backflip' : 'Frontflip'));
    if (nh) parts.push(nh * 180);
    if (sk.grab && !sk.grab.rel) parts.push(sk.grab.name);
    if (sk.style && !sk.style.rel) parts.push(sk.style.name);
    return [parts.length ? (sk.swTake ? 'Switch ' : '') + parts.join(' ') : 'Airborne', ''];
  }
  if (L && L.until > now) return [L.txt, L.cls];
  if (sk.rail) return ['Rail', ''];
  if (sk.loadOn) return ['Pop', ''];
  if (sk.powder) return ['Powder', ''];
  return [TECH_WORD[sk.tech] || (sk.vel.length() > 16 ? 'Full speed' : ''), ''];
}
const fmtDist = m => m >= 1000 ? NF1.format(m / 1000) + ' km' : NF.format(Math.max(0, Math.round(m))) + ' m';
const fmtClockRun = s => { const m = Math.floor(s / 60), r = Math.floor(s % 60); return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0'); };
// Hvor langt ned du har kommet: langs løypa i et renn eller i løypa du står i, ellers mot målhøyden
function progInfo() {
  const C = sk.comp, y = sk.pos.y, P = C ? (C.P || C.X) : sk.piste;
  if (sk.ride) return { f: null, lab: `${Math.max(0, Math.round((1 - Math.min(sk.ride.t, 1)) * sk.ride.dur))} s to the top` };
  if (P && P.samples && P.len2) {
    let bd = 1e18, bs = 0, bk = 0;
    P.samples.forEach((s, k) => { const d = (s.x - sk.pos.x) ** 2 + (s.z - sk.pos.z) ** 2; if (d < bd) { bd = d; bs = s.d; bk = k; } });
    return { P, k: bk, f: clamp(bs / P.len2, 0, 1), lab: `${fmtDist(P.len2 - bs)} to go` };
  }
  if (C && C.finishH != null) {
    const h0 = C.startH || hAt(C.start.x, C.start.z);
    return { f: clamp((h0 - y) / Math.max(1, h0 - C.finishH), 0, 1), lab: `${NF.format(Math.max(0, Math.round(y - C.finishH)))} m of vertical to go` };
  }
  return { f: null, lab: '' };
}
// Høydeprofilen til løypa, tegnet én gang per løype
let _prof = { key: null };
function profileOf(P) {
  const key = P.id + ':' + Math.round(P.len2);
  if (_prof.key === key) return _prof;
  const S = P.samples, ys = S.map(s => s.y != null ? s.y : hAt(s.x, s.z)), lo = Math.min(...ys), hi = Math.max(...ys), sc = 58 / Math.max(10, hi - lo);
  const pt = k => [(S[k].d / P.len2 * 200).toFixed(1), (62 - (ys[k] - lo) * sc).toFixed(1)];
  const step = Math.max(1, Math.floor(S.length / 90)), path = [];
  for (let k = 0; k < S.length; k += step) path.push(pt(k).join(','));
  path.push(pt(S.length - 1).join(','));
  _prof = { key, line: 'M' + path.join(' L'), area: 'M' + path.join(' L') + ' L200,64 L0,64 Z', pt };
  return _prof;
}
let _hudPrev = {};
// Rotasjonstelleren: mens du roterer teller gradene opp (skruen, eller saltoen uten skru), og ringen fylles for hver
// runde. Etter landingen blinker tallet et lite øyeblikk i fargen til landingen (grønn ren, gul sketchy, rød fall).
const _rot = { deg: 0, fr: 0, lab: '', until: 0, on: false, cls: '' };
function rotHUD() {
  const el = $('sk-rot'); if (!el) return;
  const now = U.uTime.value, fl = Math.abs(sk.flip), sp = Math.abs(sk.spin);
  const air = !sk.ground && !sk.jump && !sk.wing && !sk.ride && sk.crash <= 0 && (fl > 0.5 || sp > 0.5);
  let cls = '';
  if (air) {
    const main = sp > 0.5 ? sp : fl, AL = sk.airL, tg = AL && trickMode !== 'real' ? (sp > 0.5 ? Math.abs(AL.ns || 0) * Math.PI : Math.abs(AL.nf || 0) * TAU) : 0;
    _rot.deg = Math.round(main * 180 / Math.PI / 10) * 10; _rot.fr = tg > 0.1 ? main / tg : (main % TAU) / TAU; _rot.until = 0; _rot.on = true;
    _rot.lab = sk.off ? OFFAXIS[sk.off].name : fl > 0.5 && sp > 0.5 ? 'Flip + spin' : fl > 0.5 ? (sk.flip > 0 ? 'Backflip' : 'Frontflip') + (fl > TAU * 0.98 ? ' ×' + (Math.floor(fl / TAU + 0.02) + 1) : '') : 'Spin';
  } else if (_rot.on) {
    // Landet: runden er full, og fargen viser hvordan det gikk, i et halvt sekund (målt i tid, ikke i bilder)
    if (!_rot.until) { _rot.fr = 1; const L = sk.landTag; _rot.cls = sk.crash > 0 ? 'bad' : L && L.until > now ? L.cls : ''; _rot.until = now + 0.5; }
    cls = _rot.cls;
    if (now >= _rot.until) _rot.on = false;
  }
  const v = _rot.deg + '°';
  setTxt('sk-rotv', v); setTxt('sk-rotl', _rot.lab);
  const dash = (Math.max(0, Math.min(1, _rot.fr)) * 100).toFixed(1) + ' 100';
  if (_hudPrev.rotArc !== dash) { _hudPrev.rotArc = dash; $('sk-rotarc').style.strokeDasharray = dash; }
  const c2 = 'hx rot' + (_rot.on ? ' on' : '') + (cls ? ' ' + cls : '');
  if (el.className !== c2) el.className = c2;
}
const setTxt = (id, t) => { if (_hudPrev[id] !== t) { _hudPrev[id] = t; $(id).textContent = t; } };
const TACH_N = 14;
function tachInit() {
  const el = $('sk-tach'); if (el.children.length) return;
  const A = [0x5B, 0xE3, 0xA0], B = [0xF0, 0xB9, 0x4C], M = [0xA8, 0x23, 0x7E];
  for (let i = 0; i < TACH_N; i++) {
    const t = i / (TACH_N - 1), [c0, c1, u] = t < 0.55 ? [A, B, t / 0.55] : [B, M, (t - 0.55) / 0.45];
    const c = c0.map((v, k) => Math.round(v + (c1[k] - v) * u)), d = document.createElement('i');
    d.style.setProperty('--c', `rgb(${c.join(',')})`); el.appendChild(d);
  }
}
function skiHUD(clock) {
  tachInit();
  const C = sk.comp, [ph, cls] = phaseText(), kmh = Math.round(sk.vel.length() * 3.6);
  setTxt('sk-phase', ph);
  const pe = $('sk-phase'); if (pe.className !== cls) pe.className = cls;
  setTxt('sk-sub', !sk.ground && sk.off ? '' : trickHUD().replace(/<br>/g, '').replace(/<[^>]+>/g, ''));
  rotHUD();
  const pts = C && C.kind === 'park' ? C.tricks : sk.score || 0, cbm = sk.combo && sk.combo.n > 1 ? Math.min(4, 1 + 0.5 * (sk.combo.n - 1)) : 0;
  // Poengene teller seg opp når en flow-kjede bankes
  const now = performance.now(), hdt = Math.min(0.1, (now - (_hudPrev.ptsAt || now)) / 1000); _hudPrev.ptsAt = now;
  let shown = _hudPrev.ptsShown ?? pts;
  shown = pts < shown || Math.abs(pts - shown) < 1 ? pts : shown + Math.max(1, (pts - shown) * Math.min(1, hdt * 5));
  _hudPrev.ptsShown = shown;
  setTxt('sk-pts', NF.format(Math.round(shown)));
  flowHUD();
  // I tråkkemaskinen er det ingen poeng å vise
  const pe2 = $('sk-pts').parentElement, hp = sk.gear === 'groomer' || (!(C && C.kind === 'park') && shown < 1 && !cbm); if (pe2.hidden !== hp) pe2.hidden = hp;
  const se = $('sk-spd').closest('.spd'), hs = !!sk.ride; if (se.hidden !== hs) se.hidden = hs;
  setTxt('sk-combo', cbm ? `Combo ×${NF1.format(cbm)}` : '');
  setTxt('sk-spd', String(kmh));
  const lit = Math.round(Math.min(1, kmh / 120) * TACH_N);
  if (_hudPrev.tach !== lit) { _hudPrev.tach = lit; [...$('sk-tach').children].forEach((d, i) => d.classList.toggle('on', i < lit)); }
  setTxt('sk-time', fmtClockRun(C ? (C.count > 0 ? 0 : C.t + (C.penalty || 0)) : sk.runT || 0));
  const pg = progInfo(), svg = $('sk-prof');
  if (pg.P) {
    const pr = profileOf(pg.P);
    if (_hudPrev.prof !== pr.key) { _hudPrev.prof = pr.key; $('sk-profl').setAttribute('d', pr.line); $('sk-profa').setAttribute('d', pr.area); }
    const [x, y] = pr.pt(pg.k), dot = $('sk-profdot'); dot.setAttribute('cx', x); dot.setAttribute('cy', y);
  }
  svg.classList.toggle('none', !pg.P);
  setTxt('sk-progv', `${NF.format(Math.round(sk.pos.y))} m`);
  setTxt('sk-progl', pg.lab ? `${pg.lab} · ${clock}` : clock);
}
