// Regresjon for Stomp It: hvert scenario i sin egen side, logger feil (pageerror/console.error) og et sluttresultat.
// Kjøres av tests/run.sh, som starter en lokal webserver (kartene for verdensløypene lastes med fetch).
// node tests/regress.js [scenario ...]
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8765';
const only = process.argv.slice(2);
const S = {};
// Oppstart: hovedmenyen, Ride now gir kartet over Stomp Mountain
S.boot = async p => {
  return p.evaluate(async () => {
    const intro = !!document.querySelector('#modal [data-m="mode:ride"]');
    document.querySelector('#modal [data-m="mode:ride"]').click(); await new Promise(r => setTimeout(r, 600));
    return { intro, kart: !!document.querySelector('#modal .mtnmap'), løyper: document.querySelectorAll('.mm-row').length };
  });
};
// Stomp Mountain: alle startstedene, kjør 4 s fra hvert, fartsmåleren, kartet, utstyr og wingsuit
S.mountain = async p => p.evaluate(async () => {
  const out = {}, run = (n) => { for (let i = 0; i < n; i++) skiFrame(1 / 60); };
  for (const spot of ['mid', 'summit', 'park', 'bigair', 'village']) {
    await startMountain(spot); sk.hold = false; const y0 = sk.pos.y; run(240);
    out[spot] = { ned: Math.round(y0 - sk.pos.y), kmt: Math.round(sk.vel.length() * 3.6), ok: isFinite(sk.pos.x + sk.pos.y + sk.pos.z) };
  }
  const T = MTN.built.trap, F = slopeFrame(T.P, T.s - 60, 0);
  await startMountain({ x: F.x, z: F.z, psi: null }); sk.hold = false; sk.vel.set(F.tx * 25, 0, F.tz * 25); let trap = null;
  for (let i = 0; i < 300 && !trap; i++) { skiFrame(1 / 60); if (sk.msgT > 0 && /km\/h/.test(sk.msg)) trap = sk.msg; }
  out.fartsmåler = trap;
  mtnMap(); await new Promise(r => setTimeout(r, 300)); out.kart = !!document.querySelector('.mtnmap');
  document.querySelector('[data-m="as:board"]').click(); await new Promise(r => setTimeout(r, 200));
  document.querySelector('.mm-ride').click(); await new Promise(r => setTimeout(r, 300)); run(120); out.brett = sk.gear;
  mtnMap(); await new Promise(r => setTimeout(r, 300)); document.querySelector('[data-m="as:wing"]').click(); await new Promise(r => setTimeout(r, 200));
  document.querySelector('.mm-ride').click(); await new Promise(r => setTimeout(r, 300)); run(180); out.wingsuit = !!sk.wing && Math.round(sk.pos.y - hAt(sk.pos.x, sk.pos.z));
  mtnSetAs('ski'); await startMountain('mid'); sk.hold = false; run(30); out.ski = sk.gear;
  return out;
});
// 3D-kartet (testene kjører ellers på Low, der det flate kartet brukes): nettet bygges og tegnes, klikk velger et sted,
// zoom og snu flytter kameraet, og knappen bytter til det flate kartet og tilbake
S.kart3d = async p => {
  const lerret = () => p.evaluate(() => {
    M3.r.render(M3.scene, M3.cam); const gl = M3.r.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(4); let n = 0;
    for (let i = 1; i <= 5; i++) for (let j = 1; j <= 5; j++) { gl.readPixels(Math.floor(w * i / 6), Math.floor(h * j / 6), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (px[3] > 0) n++; }
    return n;
  });
  await p.evaluate(() => { gfxLevel = 'medium'; m3Set(true); mtnMap(); });
  await p.waitForTimeout(800);
  const out = await p.evaluate(() => ({ is3d: !!document.querySelector('.mm-map.is3d'), fail: M3.fail, nett: M3.H ? M3.H.length : 0, nåler: document.querySelectorAll('.mm-pin:not(.off)').length }));
  out.terreng = await lerret();
  const [cx, cy] = await p.evaluate(() => { const b = document.querySelector('.mm-map').getBoundingClientRect(); return [b.left + b.width * 0.5, b.top + b.height * 0.55]; });
  await p.evaluate(() => { mtnSel = null; });
  await p.mouse.click(cx, cy); await p.waitForTimeout(200);
  out.valgt = await p.evaluate(() => mtnSel ? mtnSel.kind + ' ' + Math.round(mtnSel.x) + ',' + Math.round(mtnSel.z) : null);
  const d0 = await p.evaluate(() => M3.v.dist);
  await p.mouse.move(cx, cy); await p.mouse.wheel(0, -400); await p.waitForTimeout(200);
  const d1 = await p.evaluate(() => M3.v.dist);
  await p.keyboard.down('Shift'); await p.mouse.down(); await p.mouse.move(cx + 120, cy - 30, { steps: 3 }); await p.mouse.up(); await p.keyboard.up('Shift');
  const yaw = await p.evaluate(() => M3.v.yaw);
  out.zoom = d1 < d0 * 0.9 ? 'ok' : 'FEIL ' + Math.round(d0) + ' → ' + Math.round(d1);
  out.snu = Math.abs(yaw) > 0.3 ? 'ok' : 'FEIL ' + yaw.toFixed(2);
  out.etterpå = await lerret();
  await p.click('[data-zoom="3d"]'); await p.waitForTimeout(200);
  out.flatt = await p.evaluate(() => !document.querySelector('.mm-map.is3d') && !!document.querySelector('.mm-svg'));
  await p.click('[data-zoom="3d"]'); await p.waitForTimeout(200);
  out.igjen = await p.evaluate(() => !!document.querySelector('.mm-map.is3d'));
  if (!out.is3d || out.fail || out.nett !== 151 * 189 || out.nåler < 3 || out.terreng < 15 || out.etterpå < 10 || !out.valgt || !out.flatt || !out.igjen) out.status = 'FEIL';
  await p.evaluate(() => { gfxLevel = 'low'; });
  return out;
};
// Triks på det første proffhoppet i Stomp Park med hvert hjelpenivå (mode). Med hjelp (easy, mid) holder løperen tasten en
// fast tid, og kroppen fullfører og lander trikset. Uten hjelp (real, standard) holder løperen tasten til kroppen vil gli
// akkurat til målet når den slippes (nf salti, nh halve skruer), slik en dyktig spiller gjør, og landingen skal være ren.
const tricksRun = (p, mode) => p.evaluate(async mode => {
  await startMountain('park'); sk.hold = false; setTrickMode(mode); const res = {}, skilled = mode === 'real';
  const TG = { 'D kort': [0, 2], 'D lenge': [0, 4], 'S': [1, 0], 'S+D': [1, 3], 'D+Q': [0, 2] };
  // Uten hjelp bremser kroppen med fast styrke når tasten slippes (ROT_F.sStop i skru, ROT_F.fStop i salto, physics.js)
  const want = (k, nf, nh) => { const A = sk.airL || {};
    if (k === 'KeyQ') return sk.air > 0.2 && airLeft() > 0.35;
    if (k === 'KeyD' || k === 'KeyA') { const v = Math.abs(A.vs || 0); return Math.abs(sk.spin) + v * v / (2 * ROT_F.sStop) < nh * Math.PI - 0.02; }
    const v = Math.abs(A.vf || 0); return Math.abs(sk.flip) + v * v / (2 * ROT_F.fStop) < nf * 2 * Math.PI - 0.02; };
  // Første proffhopp i Stomp Park, med farten hoppet er bygd for (ved foten av hoppkanten)
  const o = G.park.filter(q => q.type === 'kickP').sort((a, b) => hAt(b.x, b.z) - hAt(a.x, a.z))[0];
  // Med hjelp: hold fra 0,1 s til b. Skruen går i ekte fart (300–630 grader i sekundet), så det trengs et hold på rundt 0,8 s
  // for 360, 1 s for 540 og 1,25 s for 720 (slipp ved 0,80–0,95 s gir 360, 1,00–1,20 540, 1,25–1,45 720).
  for (const [name, a, b, ks] of [['ingen', 0, 0, []], ['D kort', 0.1, 0.88, ['KeyD']], ['D lenge', 0.1, 1.35, ['KeyD']], ['S', 0.1, 0.4, ['KeyS']], ['S+D', 0.1, 1.1, ['KeyS', 'KeyD']], ['Q', 0.15, 0.9, ['KeyQ']], ['D+Q', 0.1, 0.88, ['KeyD', 'KeyQ']]]) {
    keys.clear(); sk.crash = 0; sk.save = null; sk.wobble = 0; sk.combo = null; RP.label = '';
    const sx = o.x - o.dx * 50, sz = o.z - o.dz * 50, sl = (hS(sx - o.dx, sz - o.dz) - hS(sx + o.dx, sz + o.dz)) / 2, n0 = Math.hypot(1, sl);
    placeSkier(sx, sz, Math.atan2(o.dx, o.dz)); sk.hold = false; sk.vel.set(o.dx * o.vIn / n0, -sl * o.vIn / n0, o.dz * o.vIn / n0);
    let took = false, last = '', done = false, fixed = false;
    for (let i = 0; i < 60 * 9 && !done; i++) {
      const u = (sk.pos.x - o.x) * o.dx + (sk.pos.z - o.z) * o.dz;
      if (!fixed && u >= -0.5 && sk.ground) { fixed = true; sk.vel.multiplyScalar(o.vIn / sk.vel.length()); }
      keys.clear();
      if (skilled && TG[name]) { if (took && !sk.ground && sk.air >= a) ks.forEach(k => { if (want(k, ...TG[name])) keys.add(k); }); }
      else if (took && !sk.ground && sk.air >= a) ks.forEach(k => { if (k === 'KeyQ' && ks.length > 1 ? sk.air >= 0.2 && sk.air < 1.2 : sk.air < b) keys.add(k); });
      skiFrame(1 / 60); if (!sk.ground && u > o.prof.lk - 2.5) took = true;
      if (sk.msgT > 0 && sk.msg) last = sk.msg;
      if (sk.crash > 0) { last = 'FALL ' + sk.msg; done = true; }
      if (took && sk.ground && sk.landTag) done = true;
    }
    // Kjører du fritt, står trikset i flow-stempelet (RP.label) i stedet for i meldingen
    res[name] = (sk.landTag ? sk.landTag.txt + ': ' : '') + (/^FALL/.test(last) ? last : RP.label ? RP.label + (sk.flow && sk.flow.stamp ? ' [' + sk.flow.stamp.big + ']' : '') : last);
    // Hopploggen: med hjelp roterer kroppen i ekte fart (minst 250 grader i sekundet i skru, 220 i salto) og er ferdig før landingen
    const e = JL.last;
    // (en liten vridning på under 90 grader er ikke et triks, og har ingen krav til fart)
    if (e && e.avg !== null && Math.max(Math.abs(e.spin), Math.abs(e.flip)) >= 90) {
      const sp = Math.abs(e.spin) >= Math.abs(e.flip), bad = !skilled && (e.avg < (sp ? 250 : 220) || e.done < 0.1);
      res[name] += ` · ${Math.max(Math.abs(e.spin), Math.abs(e.flip))}° ${e.avg}°/s ferdig ${e.done.toFixed(2)} s før${bad ? ' FEIL' : ''}`;
    }
    if (TG[name] && !(sk.landTag && /Clean/.test(sk.landTag.txt))) res[name] += ' FEIL (ikke ren)';
    // Trikset blir så stort som holdet (nf salti, nh halve skruer)
    if (TG[name] && e && (Math.round(Math.abs(e.flip) / 360) !== TG[name][0] || Math.round(Math.abs(e.spin) / 180) !== TG[name][1])) res[name] += ` FEIL (ventet ${TG[name][0]} salto og ${TG[name][1] * 180})`;
  }
  return res;
}, mode);
S.tricks = p => tricksRun(p, 'easy');
// Flow (med full hjelp i triksene, så railene tas uten railteknikk): venstre linje i Stomp Park med 360 på hoppene gir én kjede gjennom hele parken (rails og hopp), Send it og STOMPED.
// Et fall midt i en kjede taper den, og en sketchy landing banker den. Et tre like forbi teller, et streif gjør det ikke.
S.flow = async p => p.evaluate(async () => {
  const out = {};
  await startMountain('park'); sk.hold = false; setTrickMode('easy');
  // Snøen på fjellet er alltid den samme (ikke arvet fra en tilfeldig dag): preparert i alle løypene, løssnø utenfor
  const S0 = snowSt(), bad = G.slopes.filter(P => P.cond !== 'groomed').map(P => P.name + ' ' + P.cond);
  out.snø = !bad.length && S0.wet === 0 && S0.ice === 0 && S0.fresh === 12 && offCond(-2400, 900) === 'powder' ? 'ok' : 'FEIL ' + bad.slice(0, 4).join(', ') + ' ' + JSON.stringify(S0);
  const P = MTN.built.slopes.park, X = 13, a = slopeFrame(P, 4, X);
  placeSkier(a.x, a.z, Math.atan2(a.tx, a.tz)); sk.hold = false; flowClear();
  const banks = [], stamps = [], sends = [];
  const fb = window.flowBank; window.flowBank = function (w) { const v = fb.apply(this, arguments); if (v) banks.push(v); return v; };
  const fs = window.flowStamp; window.flowStamp = function (b) { stamps.push(b); return fs.apply(this, arguments); };
  let hint = 0; const projS = q => { let best = 1e9, bd = 0; for (let k = Math.max(0, hint - 40); k < Math.min(P.samples.length, hint + 40); k++) { const S = P.samples[k], d = (S.x - q.x) ** 2 + (S.z - q.z) ** 2; if (d < best) { best = d; bd = S.d; hint = k; } } return bd; };
  let fall = '', maxN = 0; const trace = [];
  for (let i = 0; i < 60 * 100; i++) {
    keys.clear();
    if (sk.ground && sk.vel.length() > 2) { const T = slopeFrame(P, Math.min(P.len2 - 1, projS(sk.pos) + 25), X), e = Math.atan2(T.x - sk.pos.x, T.z - sk.pos.z) - Math.atan2(sk.vel.x, sk.vel.z), er = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(er) > 0.04) keys.add(er > 0 ? 'KeyA' : 'KeyD'); }
    // 360 på hoppene: hold D til skruen er nesten rundt (slipp, så fullfører kroppen)
    if (!sk.ground && !sk.rail && sk.air > 0.08 && Math.abs(sk.spin) < 4 && airLeft() > 0.6 && (sk.air < 0.3 || Math.abs(sk.spin) > 0.05)) keys.add('KeyD');
    skiFrame(1 / 60); if (sk.flow) { maxN = Math.max(maxN, sk.flow.n); if (sk.flow.send > 9.9) sends.push(i); }
    if (i % 60 === 0) trace.push(`${Math.round(projS(sk.pos))}m ${Math.round(sk.vel.length() * 3.6)} ${sk.condO ? sk.condO.id : '-'} ${sk.piste ? sk.piste.name : 'off'}${sk.rail ? ' rail' : ''}${sk.ground ? '' : ' air'} n${sk.flow ? sk.flow.n : '-'}`);
    if (i % 10 === 0) skiHUD(0);
    if (sk.crash > 0) { fall = 'FALL ' + sk.msg; break; }
    if (projS(sk.pos) > P.len2 + 40 || (projS(sk.pos) > P.len2 - 5 && sk.vel.length() < 1)) break;
  }
  for (let i = 0; i < 60 * 7; i++) { keys.clear(); keys.add('KeyS'); skiFrame(1 / 60); }
  window.flowBank = fb; window.flowStamp = fs;
  const st = stamps.filter(s => /Stomped/.test(s)).length;
  out.park = `${fall || 'ok'} · lengste kjede ${maxN} · banket ${banks.join(', ')} · ${st} STOMPED · Send it ${sends.length ? 'ja' : 'nei'} · poeng ${sk.score}`;
  if (fall || maxN < 9 || !banks.length || banks[0] < 5000 || st < 3 || !sends.length || sk.score !== banks.reduce((s, v) => s + v, 0)) out.park = 'FEIL ' + out.park + ' | spor: ' + trace.join(', ');
  // Fall midt i en kjede: alt er tapt, poengene står
  const s0 = sk.score; flowAdd('trick', 300, 'Test'); flowAdd('rail', 200, 'Test'); crash('Test', ''); 
  out.fall = sk.score === s0 && sk.flow.n === 0 && sk.flow.end && sk.flow.end.lost ? 'ok' : 'FEIL ' + JSON.stringify({ s0, s: sk.score, n: sk.flow.n });
  sk.crash = 0;
  // Sketchy landing: kjeden bankes med en gang
  const s1 = sk.score; flowAdd('trick', 300, 'Test'); flowSketchy();
  out.sketchy = sk.score === s1 + 450 && sk.flow.n === 0 ? 'ok' : 'FEIL ' + (sk.score - s1);
  // HUD-en: flow-boksen og stempelet finnes og er i bruk
  out.hud = document.getElementById('fl-seg').children.length === 14 && document.getElementById('st-big').textContent ? 'ok' : 'FEIL hud';
  return out;
});
// Rails i Stomp Park (venstre linje), med full hjelp i triksene: kort trykk på railen gir et lite hopp, og du lander på samme
// rail igjen. Full lading (hold mellomrom 0,5 s fra du er på railen, og slipp før knekken, der hoppet ikke rekker ned på railen
// igjen) gir et pop med over 1,05 s luft, og triks av railen (skru, salto, grab) lander rent. To trykk på D gir en 180 på railen.
S.rails = async p => p.evaluate(async () => {
  await startMountain('park'); sk.hold = false; setTrickMode('easy');
  const P = MTN.built.slopes.park, X = 13, out = {};
  const projS = (() => { let hint = 0; return q => { let best = 1e9, bd = 0; for (let k = Math.max(0, hint - 40); k < Math.min(P.samples.length, hint + 40); k++) { const S = P.samples[k], d = (S.x - q.x) ** 2 + (S.z - q.z) ** 2; if (d < best) { best = d; bd = S.d; hint = k; } } return bd; }; })();
  // rk, rk2: taster på railen [taster, fra, til]. snurr: to trykk på D (to låste vridninger: 180 spin). lad+D: hold D mens du
  // lader popet (skru av railen).
  for (const [name, at, hold, ks, kd, rk, rk2] of [['kort', 0.15, 0.02, [], 0], ['full', 0.05, 0.5, [], 0], ['full+D', 0.05, 0.5, ['KeyD'], 0.4], ['full+S', 0.05, 0.5, ['KeyS'], 0.45], ['full+Q', 0.05, 0.5, ['KeyQ'], 1.0], ['snurr', 0.1, 0, [], 0, [['KeyD'], 0.1, 0.16], [['KeyD'], 0.4, 0.46]], ['lad+D', 0.05, 0.5, [], 0, [['KeyD'], 0.2, 0.55]]]) {
    const a = slopeFrame(P, 4, X); placeSkier(a.x, a.z, Math.atan2(a.tx, a.tz)); sk.hold = false; flowClear();
    let st = 'kjør', t0 = 0, airT = 0, back = false, fall = '', i0 = -1;
    const lbl = []; const at0 = window.addTrickPoints; window.addTrickPoints = function (pts, label) { lbl.push(label.replace(/!/g, '')); return at0.apply(this, arguments); };
    for (let i = 0; i < 60 * 30; i++) {
      keys.clear();
      if (sk.ground && !sk.rail && sk.vel.length() > 2 && st === 'kjør') { const T = slopeFrame(P, Math.min(P.len2 - 1, projS(sk.pos) + 25), X), e = Math.atan2(T.x - sk.pos.x, T.z - sk.pos.z) - Math.atan2(sk.vel.x, sk.vel.z), er = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(er) > 0.04) keys.add(er > 0 ? 'KeyA' : 'KeyD'); }
      if (sk.rail && st === 'kjør') { st = 'rail'; t0 = 0; }
      if (st === 'rail' && sk.rail) { t0 += 1 / 60; if (t0 >= at && t0 < at + hold) { keys.add('Space'); if (t0 - at < 1 / 60) sk.jumpReq = true; } for (const r of [rk, rk2]) if (r && t0 >= r[1] && t0 < r[2]) r[0].forEach(k => keys.add(k)); }
      if (st === 'rail' && !sk.rail) { st = 'luft'; i0 = lbl.length; }
      if (st === 'luft' && !sk.ground) { airT = Math.max(airT, sk.air); if (sk.air < kd + 0.05 && sk.air > 0.05) ks.forEach(k => keys.add(k)); }
      if (st === 'luft' && sk.rail) { back = true; st = 'rail2'; }
      skiFrame(1 / 60);
      if ((st === 'luft' || st === 'rail2') && sk.ground && !sk.rail) break;
      if (sk.crash > 0) { fall = 'FALL ' + sk.msg; break; }
    }
    window.addTrickPoints = at0;
    // Trikset av railen er det første etter popet (rekker du neste rail etterpå, kommer den etter)
    const clean = sk.landTag && /Clean/.test(sk.landTag.txt), last = (i0 >= 0 && lbl[i0]) || lbl[lbl.length - 1] || '';
    const ok = !fall && (name === 'kort' ? back : name === 'snurr' ? lbl.some(l => /\d+ spin/.test(l)) : airT >= 1.05 && clean && (name === 'full+D' || name === 'lad+D' ? / off/.test(last) : name === 'full+S' ? /flip/i.test(last) : name === 'full+Q' ? /grab/i.test(last) : true));
    out[name] = `${ok ? 'ok' : 'FEIL'} luft ${airT.toFixed(2)} s${back ? ' · tilbake på railen' : ''} · ${fall || (sk.landTag ? sk.landTag.txt : '-')} · ${name === 'snurr' ? lbl.join(' / ') : last}`;
  }
  return out;
});
// Nytt fra slopestyle-finalen: lipslide (halene over railen først), pretzel (skru av den andre veien), boksen med knekk
// opp (luft av enden) og proffnivå i skruen (skru holdt nesten hele lufta gir 900 på proffhoppet og 1080 med ladet pop)
S.jibtriks = async p => p.evaluate(async () => {
  await startMountain('park'); sk.hold = false; setTrickMode('easy'); const out = {};
  const lbl = []; const at0 = window.addTrickPoints; window.addTrickPoints = function (pts, label) { lbl.push(label.replace(/!/g, '')); return at0.apply(this, arguments); };
  const bx = G.park.filter(q => q.type === 'box').sort((a, b) => hAt(b.x, b.z) - hAt(a.x, a.z))[0];
  // Fra lufta inn fra høyre side med en kvart skru: høyre 90 og venstre 270 er lipslide, venstre 90 er vanlig slide
  for (const [nm, q, want] of [['høyre 90', -1, 'lipslide'], ['venstre 90', 1, 'slide'], ['venstre 270', 3, 'lipslide']]) {
    keys.clear(); sk.crash = 0; flowClear();
    const u = 1.2; placeSkier(bx.x + bx.dx * u - bx.px * 0.45, bx.z + bx.dz * u - bx.pz * 0.45, Math.atan2(bx.dx, bx.dz)); sk.hold = false;
    sk.ground = false; sk.air = 0.5; sk.pos.y = railY(bx, u) + 0.25; sk.vel.set(bx.dx * 8 + bx.px * 1.6, -1.5, bx.dz * 8 + bx.pz * 1.6); sk.spin = q * Math.PI / 2;
    let st = '';
    for (let i = 0; i < 60 * 3 && !st; i++) { keys.clear(); skiFrame(1 / 60); if (sk.rail && sk.railS) st = sk.railS.style0; if (sk.crash > 0) { st = 'FALL ' + sk.msg; break; } }
    out[nm] = (st === want ? 'ok ' : 'FEIL ') + (st || 'ikke på');
  }
  // Pretzel: slide på boksen med A, pop med Space og skru av med D (den andre veien)
  { keys.clear(); sk.crash = 0; lbl.length = 0; flowClear();
    placeSkier(bx.x - bx.dx * 4 - bx.px * 1.1, bx.z - bx.dz * 4 - bx.pz * 1.1, Math.atan2(bx.dx, bx.dz)); sk.hold = false; sk.vel.set(bx.dx * 8 + bx.px * 2.4, -0.8, bx.dz * 8 + bx.pz * 2.4);
    let jumped = false, fall = '';
    for (let i = 0; i < 60 * 5; i++) {
      keys.clear(); if (!sk.rail && !jumped) keys.add('KeyA');
      if (sk.rail && sk.railS && sk.railT > 0.15 && sk.railT < 0.7) { keys.add('Space'); keys.add(sk.railS.rot0 > 0 ? 'KeyD' : 'KeyA'); jumped = true; }
      skiFrame(1 / 60); if (sk.crash > 0) { fall = 'FALL ' + sk.msg; break; } if (jumped && sk.ground && !sk.rail) break;
    }
    const last = lbl[lbl.length - 1] || '';
    out.pretzel = (!fall && /^Pretzel .* off/.test(last) ? 'ok ' : 'FEIL ') + (fall || last); }
  // Boksen med knekk: rett på uten pop gir luft av enden, og landingen er ren
  { const kb = G.park.find(q => q.type === 'kinkbox'); keys.clear(); sk.crash = 0; flowClear();
    placeSkier(kb.x - kb.dx * 6, kb.z - kb.dz * 6, Math.atan2(kb.dx, kb.dz)); sk.hold = false; sk.vel.set(kb.dx * 11, -1, kb.dz * 11);
    let on = false, off = false, air = 0, res = '';
    for (let i = 0; i < 60 * 8; i++) {
      keys.clear(); if (sk.rail) on = true; if (on && !sk.rail && !sk.ground) { off = true; air = Math.max(air, sk.air); }
      skiFrame(1 / 60); if (sk.crash > 0) { res = 'FALL ' + sk.msg; break; } if (off && sk.ground && !sk.rail) { res = sk.landTag ? sk.landTag.txt : '-'; break; }
    }
    out.knekkboks = (on && air > 0.8 && /Clean/.test(res) ? 'ok ' : 'FEIL ') + `luft ${air.toFixed(2)} s · ${res}`; }
  // Proffnivå: hold D fra kanten i 1,6 s (nesten hele lufta) på første proffhopp. Skruen går i ekte fart, så det gir 900,
  // og med ladet pop (hold mellomrom de siste 7 m før kanten) skrur kroppen fortere: minst 1080.
  for (const [nm, pop, need] of [['proff', false, 900], ['proff pop', true, 1080]]) { const o = G.park.filter(q => q.type === 'kickP').sort((a, b) => hAt(b.x, b.z) - hAt(a.x, a.z))[0];
    keys.clear(); sk.crash = 0; sk.save = null; sk.wobble = 0; RP.label = ''; flowClear();
    const sx = o.x - o.dx * 50, sz = o.z - o.dz * 50, sl = (hS(sx - o.dx, sz - o.dz) - hS(sx + o.dx, sz + o.dz)) / 2, n0 = Math.hypot(1, sl);
    placeSkier(sx, sz, Math.atan2(o.dx, o.dz)); sk.hold = false; sk.vel.set(o.dx * o.vIn / n0, -sl * o.vIn / n0, o.dz * o.vIn / n0);
    let took = false, fixed = false, res = '';
    for (let i = 0; i < 60 * 9; i++) {
      const u = (sk.pos.x - o.x) * o.dx + (sk.pos.z - o.z) * o.dz;
      if (!fixed && u >= -0.5 && sk.ground) { fixed = true; sk.vel.multiplyScalar(o.vIn / sk.vel.length()); }
      keys.clear(); if (took && !sk.ground && sk.air > 0.05 && sk.air < 1.6) keys.add('KeyD');
      if (pop && !took && sk.ground && u > o.prof.lk - 7) keys.add('Space');
      skiFrame(1 / 60); if (!sk.ground && u > o.prof.lk - 2.5) took = true;
      if (sk.crash > 0) { res = 'FALL ' + sk.msg; break; } if (took && sk.ground && sk.landTag) { res = sk.landTag.txt; break; }
    }
    const e = JL.last, ok = !/FALL/.test(res) && /Clean/.test(res) && e && Math.abs(e.spin) >= need && e.done >= 0.1;
    out[nm] = (ok ? 'ok ' : 'FEIL ') + `${res} · ${e ? `${Math.abs(e.spin)}° ${e.avg}°/s ferdig ${e.done.toFixed(2)} s før` : '-'}`; }
  window.addTrickPoints = at0;
  return out;
});
// Railene uten hjelp (real, standard i spillet): ollie opp på railen (uten ollie kjører du inn i enden), farten holder seg på en
// rail som følger bakken og øker på en ned-rail, en slide er litt tregere enn en 50-50, høyst to låste vridninger, et kort
// Space gir et hopp tilbake på samme rail (også med en 180 i hoppet, og i 18 bilder i sekundet), og bare et pop de siste
// meterne tar deg av. Railer som står høyt, har en snøkant opp.
S.rails_real = async p => p.evaluate(async () => {
  await startMountain('park'); sk.hold = false; setTrickMode('real'); const out = {};
  const lbl = []; const at0 = window.addTrickPoints; window.addTrickPoints = function (pts, label) { lbl.push(label.replace(/!/g, '')); return at0.apply(this, arguments); };
  const pick = t => G.park.filter(q => q.type === t).sort((a, b) => hAt(b.x, b.z) - hAt(a.x, a.z))[0];
  // Kjør mot railen o fra 20 m før starten i 9 m/s. plan(f, keys) kalles før hvert bilde: f.u er hvor du er langs railen,
  // f.on om du er på den, f.t tida på den (hoppene medregnet) og f.hop om du er i et hopp på den.
  const ride = (o, plan, dt = 1 / 60) => {
    keys.clear(); sk.crash = 0; sk.save = null; sk.wobble = 0; flowClear(); lbl.length = 0;
    placeSkier(o.x - o.dx * 20, o.z - o.dz * 20, Math.atan2(o.dx, o.dz)); sk.hold = false; sk.vel.set(o.dx * 9, 0, o.dz * 9);
    const r = { on: false, back: false, off: false, v: [], fall: '', R: null, air: 0, hopT: 0 };
    let t = 0, hop = false;
    for (let i = 0; i < 8 / dt; i++) {
      keys.clear();
      const u = (sk.pos.x - o.x) * o.dx + (sk.pos.z - o.z) * o.dz;
      // Styr mot railen til 8 m før den (A/D mens du lader Space ville satt opp en skru)
      if (sk.ground && !sk.rail && u < -8) { const e = Math.atan2(o.x + o.dx * 30 - sk.pos.x, o.z + o.dz * 30 - sk.pos.z) - Math.atan2(sk.vel.x, sk.vel.z), er = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(er) > 0.03) keys.add(er > 0 ? 'KeyA' : 'KeyD'); }
      plan({ u, on: sk.rail === o, t, hop }, keys);
      skiFrame(dt);
      if (sk.rail === o) { r.on = true; if (hop) r.back = true; hop = false; t += dt; r.R = sk.railS; r.v.push(sk.vel.x * o.dx + sk.vel.z * o.dz); }
      else if (r.on && sk.railHop && sk.railHop.o === o) { hop = true; t += dt; r.hopT += dt; }
      else if (r.on && !r.off) r.off = true;
      if (r.off && !sk.ground) r.air = Math.max(r.air, sk.air);
      if (sk.crash > 0) { r.fall = 'FALL ' + sk.msg; break; }
      if (r.off && sk.ground && !sk.rail) break;
      if (!r.on && u > o.T.len + 3) break;
    }
    r.lbl = lbl.filter(l => / on the /.test(l)); r.land = sk.landTag ? sk.landTag.txt : '-';
    r.txt = `${r.fall || (r.on ? 'på' : 'ikke på')}${r.back ? ' · tilbake på railen' : ''}${r.off ? ` · av (${r.air.toFixed(2)} s, ${r.land})` : ''} · ${r.lbl.join(' / ') || '-'}`;
    return r;
  };
  const rail = pick('rail'), down = pick('downrail'), kink = pick('kink');
  // Ollie: hold Space fra 7 m før railen og slipp 2,5 m før
  const ollie = (f, k) => { if (!f.on && !f.hop && f.u > -7 && f.u < -2.5) k.add('Space'); };
  const tap = (f, a, b) => f.on && f.t >= a && f.t < b;
  // Uten ollie: rett inn i enden av railen
  { const r = ride(rail, () => { }); out['uten ollie'] = /Hit the rail/.test(r.fall) ? 'ok krasj i enden' : 'FEIL ' + r.txt; }
  // Ollie opp på railen: 50-50, og farten er den samme hele veien (railen følger bakken)
  { const r = ride(rail, ollie), d = r.v.length > 10 ? r.v[r.v.length - 2] - r.v[3] : -9;
    out.ollie = (r.on && !r.fall && r.R && r.R.style0 === '50-50' && Math.abs(d) < 0.05 && r.v[3] > 7 ? 'ok ' : 'FEIL ') + `fart ${r.v[3] && r.v[3].toFixed(2)} → ${(r.v[3] + d).toFixed(2)} m/s · ${r.txt}`; }
  // Slide (en vridning med D): litt tregere enn 50-50, men nesten hele farten er med
  { const r = ride(rail, (f, k) => { ollie(f, k); if (tap(f, 0.05, 0.1)) k.add('KeyD'); }), a = r.v[3], b = r.v[r.v.length - 2];
    out.slide = (r.on && !r.fall && r.R && r.R.ups === 1 && b < a - 0.1 && b > a * 0.9 ? 'ok ' : 'FEIL ') + `fart ${a && a.toFixed(2)} → ${b && b.toFixed(2)} m/s · ${r.txt}`; }
  // Tre trykk på D og så D holdt: bare to vridninger (en 180), og de låser seg
  { const r = ride(rail, (f, k) => { ollie(f, k); if (tap(f, 0.05, 0.1) || tap(f, 0.3, 0.35) || tap(f, 0.55, 0.6) || tap(f, 0.8, 1.2)) k.add('KeyD'); });
    const R = r.R || {}; out.vridninger = (r.on && !r.fall && R.ups === 2 && Math.abs(Math.abs(R.rotT - R.rot0) - Math.PI) < 1e-6 && /180 spin/.test(r.lbl.join()) ? 'ok ' : 'FEIL ') + `${R.ups} vridninger · ${r.txt}`; }
  // Kort trykk på Space: et lite hopp, og du lander på samme rail igjen. Én tur, ett sett poeng.
  { const r = ride(rail, (f, k) => { ollie(f, k); if (tap(f, 0.15, 0.2)) k.add('Space'); });
    out.hopp = (r.back && !r.fall && r.lbl.length === 1 && /\+ hop on/.test(r.lbl[0]) && r.hopT > 0.25 ? 'ok ' : 'FEIL ') + `hopp ${r.hopT.toFixed(2)} s · ${r.txt}`; }
  // Det samme i 18 bilder i sekundet
  { const r = ride(rail, (f, k) => { ollie(f, k); if (tap(f, 0.15, 0.2)) k.add('Space'); }, 1 / 18);
    out['hopp 18 fps'] = (r.back && !r.fall && /\+ hop on/.test(r.lbl.join()) ? 'ok ' : 'FEIL ') + r.txt; }
  // Ladet hopp med D (skruen settes mens du lader), og D holdt i lufta til kroppen er nesten en halv runde rundt: hop 180,
  // tilbake på railen i switch
  { const r = ride(rail, (f, k) => { ollie(f, k); if (tap(f, 0.05, 0.5)) { k.add('Space'); if (f.t > 0.2) k.add('KeyD'); } if (f.hop && Math.abs(sk.spin) < Math.PI - 0.5) k.add('KeyD'); });
    out['hopp 180'] = (r.back && !r.fall && /hop 180/.test(r.lbl.join()) && r.R && r.R.style0 === '50-50' ? 'ok ' : 'FEIL ') + r.txt; }
  // Kort trykk på de siste meterne: hoppet rekker ikke ned på railen igjen, så det er et pop av
  { const L = rail.T.len, r = ride(rail, (f, k) => { ollie(f, k); if (f.on && f.u > L - 2.6 && f.u < L - 1.8) k.add('Space'); });
    out['pop på slutten'] = (r.off && !r.back && !r.fall && r.air > 0.4 && /Clean|-/.test(r.land) ? 'ok ' : 'FEIL ') + r.txt; }
  // Space holdt til railen tar slutt: pop fra enden med full lading
  { const r = ride(rail, (f, k) => { ollie(f, k); if (f.on && f.t > 0.1) k.add('Space'); });
    out['pop fra enden'] = (r.off && !r.back && !r.fall && r.air > 0.45 ? 'ok ' : 'FEIL ') + r.txt; }
  // Ned-railen: opp snøkanten uten ollie, og farten øker nedover railen
  { const r = ride(down, () => { }), a = r.v[3], b = r.v[r.v.length - 2];
    out['ned-rail'] = (r.on && !r.fall && b > a + 0.25 ? 'ok ' : 'FEIL ') + `fart ${a && a.toFixed(2)} → ${b && b.toFixed(2)} m/s · ${r.txt}`; }
  // Flat-down-railen står høyt: snøkanten tar deg opp
  { const r = ride(kink, () => { }); out['flat-down'] = (r.on && !r.fall ? 'ok ' : 'FEIL ') + r.txt; }
  window.addTrickPoints = at0;
  return out;
});
// Carving: de samme harde svingene (A og D annenhver 0,9 s i 50–60 km/t) på en slak (5–11 grader) og en bratt (23–34 grader)
// strekning på Stomp Mountain. I det bratte carver skiene rent (lite skrens), i det slake skrenser de mer.
S.carving = async p => p.evaluate(async () => {
  await startMountain('mid'); sk.hold = false; LOTTA.list.length = 0;
  const slopeAt = (x, z) => Math.acos(Math.min(1, nS(x, z).y)) * 180 / Math.PI;
  const find = (lo, hi) => {
    for (const [k, P] of Object.entries(MTN.built.slopes)) {
      if (P === MTN.built.slopes.park || P === MTN.built.slopes.bigair) continue;
      const Q = P.samples;
      for (let i = 0; i < Q.length - 40; i += 3) {
        let ok = true; const d0 = Q[i].d;
        for (let j = i; j < Q.length && Q[j].d - d0 < 70; j++) { const a = slopeAt(Q[j].x, Q[j].z); if (a < lo || a > hi) { ok = false; break; } }
        if (ok && Q[Math.min(Q.length - 1, i + 40)].d - d0 >= 70) return { k, d: d0 };
      }
    }
    return null;
  };
  const run = spot => {
    if (!spot) return null;
    const F = slopeFrame(MTN.built.slopes[spot.k], spot.d, 0);
    placeSkier(F.x, F.z, Math.atan2(F.tx, F.tz)); sk.hold = false; sk.crash = 0;
    sk.vel.set(Math.sin(sk.psi) * 14, -2, Math.cos(sk.psi) * 14);
    let n = 0, skid = 0, slip = 0, fall = '';
    for (let i = 0; i < 60 * 5; i++) {
      keys.clear(); const t = i / 60;
      if (t > 0.5) keys.add(Math.floor((t - 0.5) / 0.9) % 2 ? 'KeyA' : 'KeyD');
      skiFrame(1 / 60);
      if (sk.crash > 0) { fall = 'FALL ' + sk.msg; break; }
      if (t > 1.2) { n++; if (sk.tech === 'skid') skid++; slip += Math.abs(sk.sim ? sk.sim.slip : 0); }
    }
    return { bratt: +slopeAt(F.x, F.z).toFixed(1), skrens: +(skid / Math.max(1, n)).toFixed(2), slip: +(slip / Math.max(1, n) * 57.3).toFixed(1), kmt: Math.round(sk.vel.length() * 3.6), fall };
  };
  const g = run(find(5, 11)), b = run(find(23, 34));
  const ok = g && b && !g.fall && !b.fall && b.skrens <= 0.15 && b.slip <= 6 && g.skrens >= 0.12 && g.skrens >= b.skrens + 0.1;
  return { slakt: g, bratt: b, status: ok ? 'ok' : 'FEIL' };
});
// Stavene: alltid like lange, spissen aldri gjennom snøen (bortsett fra litt når den står fast i et stavtak), ingen NaN.
// Kjøres gjennom staking, carving og et hopp.
S.poles = async p => p.evaluate(async () => {
  await startMountain('mid'); sk.hold = false;
  const L = SKP.poleLen || 1.13, v = new THREE.Vector3(), w = new THREE.Vector3(); let worstL = 0, worstY = 0, nan = 0, n = 0;
  for (let i = 0; i < 60 * 14; i++) {
    keys.clear(); const t = i / 60;
    if (t < 3) keys.add('KeyQ'); else if (t < 9) keys.add(Math.floor(t / 0.8) % 2 ? 'KeyA' : 'KeyD'); else if (t > 9.5 && t < 10.2) keys.add('Space');
    skiFrame(1 / 60);
    if (sk.crash > 0) continue;
    for (let k = 0; k < 2; k++) {
      const pm = SKP.pole[k]; if (!pm.visible) continue; n++;
      pm.updateWorldMatrix(true, false); v.set(0, 0, 0).applyMatrix4(pm.matrixWorld); w.set(0, 1, 0).applyMatrix4(pm.matrixWorld);
      const len = v.distanceTo(w), dy = w.y - hS(w.x, w.z);
      if (!isFinite(len + dy)) nan++;
      worstL = Math.max(worstL, Math.abs(len - L)); if (!(SKP.pd && SKP.pd[k].pin)) worstY = Math.min(worstY, dy);
    }
  }
  const ok = !nan && worstL < 0.05 && worstY > -0.08 && n > 1000;
  return `${ok ? 'ok' : 'FEIL'} målt ${n} · lengdeavvik ${worstL.toFixed(3)} m · dypest under snøen ${worstY.toFixed(3)} m · NaN ${nan}`;
});
// Lydene som lages som bølgeformer: rett lengde, ingen NaN, ikke over full styrke, og skrapeløkka henger sammen
S.lyd = async p => p.evaluate(() => {
  const out = []; let bad = 0;
  for (let k = 0; k < 3; k++) for (const [nm, f] of [['klikk', () => synClank(44100, k, false)], ['pop', () => synClank(44100, k, true)], ['skrap', () => synGrind(44100, k)], ['land', () => synLand(44100, k)]]) {
    const d = f(); let pk = 0, fin = true; for (const x of d) { if (!isFinite(x)) fin = false; pk = Math.max(pk, Math.abs(x)); }
    if (!fin || pk > 1 || pk < 0.3 || d.length < 4000) { bad++; out.push(`FEIL ${nm}${k} topp ${pk.toFixed(2)}`); }
  }
  // ZzFX-lydene (zzfx.js): endelige tall, hørbar styrke og ikke lengre enn 1 s
  let n = 12;
  for (const [nm, P] of Object.entries(ZZ_SOUNDS)) {
    const d = zzfxBuild(44100, ...P); let pk = 0, fin = true; for (const x of d) { if (!isFinite(x)) fin = false; pk = Math.max(pk, Math.abs(x)); } n++;
    if (!fin || pk > 1.02 || pk < 0.2 || d.length < 400 || d.length > 44100) { bad++; out.push(`FEIL zzfx ${nm} topp ${pk.toFixed(2)} lengde ${d.length}`); }
  }
  return bad ? out.join(', ') : `ok ${n} lyder`;
});
// Den nye kroppen fra Blender (Pro shell): lastet som standard, og kroppen følger skjelettet i alle stillinger. Punktene på
// kroppen regnes ut slik skjermkortet gjør det (boneTransform), og alle skal ligge innenfor 2,1 m fra føttene, uten NaN.
S.skier = async p => p.evaluate(async () => {
  await startMountain('village'); sk.hold = false;
  const S = SKP.skin, out = { stil: S.outfit, hjørner: S.mesh.geometry.attributes.position.count, hode: !!SKIER_HEAD };
  const x = sk.pos.x, z = sk.pos.z, v = new THREE.Vector3(), c = new THREE.Vector3();
  const check = name => {
    syncSkins(); sk.model.updateMatrixWorld(true); S.mesh.skeleton.update(); sk.model.getWorldPosition(c); let worst = 0, bad = 0;
    const n = S.mesh.geometry.attributes.position.count;
    for (let i = 0; i < n; i += 7) { S.mesh.boneTransform(i, v); v.applyMatrix4(S.mesh.matrixWorld); const d = v.distanceTo(c); if (!isFinite(d)) bad++; worst = Math.max(worst, d); }
    out[name] = (bad || worst > 2.1 ? "FEIL " : "ok ") + worst.toFixed(2) + " m";
  };
  const run = (n, f) => { for (let i = 0; i < n; i++) { keys.clear(); f && f(i); skiFrame(1 / 60); } };
  placeSkier(x, z, 0); sk.vel.set(0, 0, 0); run(40); check('stå');
  sk.vel.set(0, 0, 14); run(40, () => keys.add('KeyW')); check('hukk');
  run(40, () => keys.add('KeyA')); check('carve');
  sk.ground = false; sk.air = 0.5; sk.pos.y += 2; sk.vel.set(0, 3, 0); run(20, () => { keys.add('KeyQ'); keys.add('KeyD'); }); check('grab');
  crash('Test', ''); run(60); check('fall');
  return out;
});
// De to andre hjelpenivåene: noe hjelp (lades bare ved kanten og like etter) og ingen hjelp (standard: hold for å skru)
for (const lvl of ['mid', 'real']) S['tricks_' + lvl] = p => tricksRun(p, lvl);
// Slopestyle i alle tre parkene: kjør hele løypa i venstre linje uten taster (styrer bare mot linja). Farten ved hver
// hoppkant skal være innen 2 km/t av det hoppet er bygd for, og hver landing ren.
S.slopestyle = async p => {
  const out = {};
  for (const which of ['stompcourse', 'stompslope', 'mountain']) out[which] = await p.evaluate(async which => {
    if (which === 'mountain') await startMountain('park'); else await startPreset(which);
    if (sk.comp) sk.comp.count = 0; sk.hold = false;
    const P = sk.comp ? sk.comp.P : MTN.built.slopes.park, X = 11, a = slopeFrame(P, 4, X);
    placeSkier(a.x, a.z, Math.atan2(a.tx, a.tz)); sk.hold = false;
    let hint = 0; const projS = q => { let best = 1e9, bd = 0; for (let k = Math.max(0, hint - 40); k < Math.min(P.samples.length, hint + 40); k++) { const S = P.samples[k], d = (S.x - q.x) ** 2 + (S.z - q.z) ** 2; if (d < best) { best = d; bd = S.d; hint = k; } } return bd; };
    const kicks = G.park.filter(o => o.type === 'kickP'), seen = new Set(), log = [], trace = []; let t0 = null, bad = 0;
    for (let i = 0; i < 60 * 90; i++) {
      keys.clear();
      if (sk.ground && sk.vel.length() > 2) { const T = slopeFrame(P, Math.min(P.len2 - 1, projS(sk.pos) + 25), X), e = Math.atan2(T.x - sk.pos.x, T.z - sk.pos.z) - Math.atan2(sk.vel.x, sk.vel.z), er = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(er) > 0.04) keys.add(er > 0 ? 'KeyA' : 'KeyD'); }
      const g0 = sk.ground; skiFrame(1 / 60);
      for (const o of kicks) { const u = (sk.pos.x - o.x) * o.dx + (sk.pos.z - o.z) * o.dz, v = (sk.pos.x - o.x) * o.px + (sk.pos.z - o.z) * o.pz; if (!seen.has(o) && u >= 0 && Math.abs(v) < 4) { seen.add(o); const d = Math.round(sk.vel.length() * 3.6 - o.vIn * 3.6); log.push(Math.round(o.vIn * 3.6) + (d >= 0 ? '+' : '') + d); if (Math.abs(d) > 2) bad++; } }
      if (g0 && !sk.ground) t0 = i;
      if (t0 != null && sk.ground && !g0) { if ((i - t0) / 60 > 0.6) { const L = sk.landTag ? sk.landTag.txt : '?'; log.push(L); if (!/Clean/.test(L)) bad++; } t0 = null; }
      if (sk.crash > 0) { log.push('FALL ' + sk.msg); bad++; break; }
      if (which === 'mountain' && i % 60 === 0) trace.push(`${Math.round(projS(sk.pos))}m ${Math.round(sk.vel.length() * 3.6)} ${sk.condO ? sk.condO.id : '-'} ${sk.piste ? sk.piste.name : 'off'}${sk.rail ? ' rail' : ''}${sk.ground ? '' : ' air'}${sk.wobble > 0 ? ' wob' : ''}`);
      if (projS(sk.pos) > P.len2 - 30) break;
    }
    if (seen.size !== kicks.length / 2) bad++;
    return (bad ? 'FEIL ' : 'ok ') + log.join(' · ') + (bad && trace.length ? ' | spor: ' + trace.join(', ') : '');
  }, which);
  return out;
};
// Alle de faste løypene: start, tell ned, kjør 3 s
// Alle de faste løypene. De kjøres sortert etter region, så hver region bygges bare én gang (det er byggingen som tar tid).
S.presets = async p => {
  const ids = await p.evaluate(() => PRESETS.map((P, i) => [P.region, i, P.id]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]).map(q => q[2])), out = {};
  for (const id of ids) {
    out[id] = await p.evaluate(async id => {
      try { await startPreset(id); } catch (e) { return 'startfeil: ' + e.message; }
      sk.hold = false; if (sk.comp) sk.comp.count = 0;
      for (let i = 0; i < 180; i++) skiFrame(1 / 60);
      const ok = isFinite(sk.pos.x + sk.pos.y + sk.pos.z);
      return (ok ? 'ok ' : 'NaN ') + REGION.id + ' ' + Math.round(sk.vel.length() * 3.6) + ' km/t';
    }, id);
  }
  return out;
};
// Repris og delt skjerm
S.replay = async p => p.evaluate(async () => {
  await startMountain('mid'); sk.hold = false; for (let i = 0; i < 240; i++) skiFrame(1 / 60);
  startReplay(); const on = !!RP.on; for (let i = 0; i < 180; i++) skiFrame(1 / 60);
  RP.on = null; twoP = true; await startMountain('summit'); sk.hold = false; for (let i = 0; i < 120; i++) skiFrame(1 / 60);
  const two = p2On(); twoP = false; exitSki();
  return { repris: on, delt: two };
});
// Tycoon: nytt anlegg i Tromsdalen, la simuleringen gå et halvt døgn, og stå på ski
S.tycoon = async p => p.evaluate(async () => {
  showIntro(false, 'tycoon'); await new Promise(r => setTimeout(r, 300));
  const b = document.querySelector('#modal [data-m="new:tromsdalen"]'); if (!b) return 'ingen New-knapp';
  b.click(); for (let i = 0; i < 200 && (!G || !G.today || !document.getElementById('loading').hidden); i++) await new Promise(r => setTimeout(r, 100));
  const m = document.getElementById('modal'); if (!m.hidden) m.hidden = true;
  G.paused = false; for (let i = 0; i < 24; i++) stepSim(30);
  const ski = G.slopes[0] ? G.slopes[0].samples[0] : { x: 0, z: 0 };
  enterSki(ski.x, ski.z, null, 'test'); sk.hold = false; for (let i = 0; i < 120; i++) skiFrame(1 / 60);
  return { region: REGION.id, dag: G.today && G.today.day, heiser: G.lifts.length, løyper: G.slopes.length, gjester: (typeof agents !== 'undefined' ? agents.length : -1), mode };
});
// Ett scenario i en ny side i nettleseren b. Gir true når det er grønt.
async function runOne(b, name) {
  const fn = S[name], p = await b.newPage({ viewport: { width: 960, height: 540 } });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'low'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message + ' | ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errs.push('console: ' + m.text()); });
  const t0 = Date.now(); let res;
  try {
    await p.goto(BASE + '/' + (process.env.PAGE || 'test.html'));
    await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
    res = await fn(p);
  } catch (e) { errs.push('test: ' + e.message.split('\n')[0]); }
  if (/FEIL|FALL/.test(JSON.stringify(res || ''))) errs.push('resultat: ' + JSON.stringify(res));
  const ok = !errs.length;
  console.log(`[${name}] ${Math.round((Date.now() - t0) / 1000)} s ${JSON.stringify(res)}\n[${name}] feil: ${ok ? 'ingen' : errs.slice(0, 6).join('\n  ')}`);
  await p.close();
  return ok;
}
// Ett scenario om gangen. JOBS=3 kjører flere nettlesere samtidig, de lengste først, men på en maskin med få raske
// kjerner går det tregere (grafikken i testene bruker allerede flere tråder), så standard er 1.
const LONG = ['presets', 'flow', 'replay', 'slopestyle', 'mountain', 'tricks', 'tricks_mid', 'tricks_real', 'rails', 'rails_real'];
(async () => {
  const jobs = Math.max(1, Math.floor(+process.env.JOBS || 1)), T0 = Date.now();
  const names = Object.keys(S).filter(n => !only.length || only.includes(n));
  if (jobs > 1) names.sort((a, b) => (LONG.indexOf(a) + 1 || 99) - (LONG.indexOf(b) + 1 || 99));
  let fails = 0, next = 0;
  const worker = async () => {
    const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    try { while (next < names.length) { const name = names[next++]; if (!(await runOne(b, name))) fails++; } } finally { await b.close(); }
  };
  await Promise.all(Array.from({ length: Math.min(jobs, names.length) }, worker));
  console.log(`${names.length} scenarier på ${Math.round((Date.now() - T0) / 1000)} s, ${jobs} samtidig`);
  console.log(fails ? `FEILET: ${fails}` : 'ALT GRØNT');
  // Kode 1 ved feil, så tests/run.sh vet om kjøringen var grønn
  process.exitCode = fails ? 1 : 0;
})();
