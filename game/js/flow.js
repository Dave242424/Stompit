/* ================= Flow: kombo over hele fjellet ================= */
// Alt du gjør på rad bygger en kjede: triks, luft, rails, butter, nesten-treff med trær, skiløpere og dyr, carving i fart
// og kjøring i skogen. Hver ting legger poeng i kjeden og øker gangeren. Kjeden lever så lenge det skjer noe: går det
// 5,5 s på bakken uten at noe skjer, bankes den, og kjeden ganger gangeren blir dine poeng. Høy fart, skog og carving holder
// den i live lenger. Ren landing er STOMPED. En sketchy landing banker kjeden med en gang, og faller du, er den tapt.
// Hype-måleren fylles av det du gjør. Full måler gir Send it i 10 s: dobbelt poeng, mindre luftmotstand over 72 km/t
// (hoppene i parken er bygd for høyst 70, så de treffes som før) og mer spenst i ollie fra bakken (ikke fra hoppkanten).
// Flow gjelder når du kjører fritt (fjellet og anlegget). I renn, hopp, oppdrag og med to spillere er poengene som før.
const FLOW = { life: 5.5, maxM: 10, send: 10, bestKey: 'stomp-flow-best' };
// Per type: [gangeren øker med, hype øker med, høyeste ganger denne typen kan gi]. Bare triks, rails og dyr tar deg helt
// til ×10. Ren luft, kuler, trær, skiløpere og carving stopper lavere, så parken gir mest.
const FLOW_EV = {
  trick: [0.5, 0.12, 10], rail: [0.5, 0.1, 10], butter: [0.25, 0.06, 10], air: [0.25, 0.06, 4],
  skier: [0.5, 0.08, 6], animal: [0.5, 0.1, 10], tree: [0.2, 0.04, 5], carve: [0.1, 0.015, 2.5], hop: [0.15, 0.03, 3], glade: [0.25, 0.04, 6], speed: [0, 0, 1]
};
const flowOn = () => mode === 'ski' && !sk.comp && !sk.jump && !sk.wing && !sk.ride && !mission && !shoot && sk.gear !== 'groomer' && !RP.on && !p2On() && !(PLAY && PLAY.menu);
const flowSend = () => !!(sk.flow && sk.flow.send > 0);
function flowBestRead() { try { return +localStorage.getItem(FLOW.bestKey) || 0; } catch (e) { return 0; } }
function flowState() {
  return sk.flow || (sk.flow = { pts: 0, m: 1, t: 0, n: 0, hype: 0, send: 0, clock: 0, feed: [], near: new Map(), carveT: 0, carveDir: 0, carveGap: 0, glT: 0, glAcc: 0, spAcc: 0, spT: 0, stamp: null, pop: null, end: null, best: flowBestRead() });
}
// Ny økt (ny tur, omstart): kjeden og hypen starter på null. Rekorden ligger i nettleseren.
function flowClear() { if (sk.flow && sk.flow.send > 0) flowMusic(false); sk.flow = null; }

/* ---------- Kjeden ---------- */
// En ting som skjedde: poeng i kjeden, høyere ganger, mer hype, og en linje i lista
function flowAdd(kind, pts, label, opt = {}) {
  if (!flowOn()) return false;
  const F = flowState(), E = FLOW_EV[kind] || FLOW_EV.air;
  pts = Math.round(pts * (F.send > 0 ? 2 : 1));
  if (!F.n) { F.pts = 0; F.m = 1; F.end = null; }
  F.n++; F.pts += pts; F.t = 0;
  const m0 = F.m;
  if (F.m < E[2]) F.m = Math.min(E[2], FLOW.maxM, F.m + (opt.m ?? E[0]));
  if (Math.floor(F.m) > Math.floor(m0) && F.m >= 2) sfx('flowup', F.m);
  if (F.send <= 0) { F.hype = Math.min(1, F.hype + (opt.h ?? E[1]) * (1 + 0.08 * (F.m - 1))); if (F.hype >= 1) flowSendIt(); }
  if (label) flowFeed(kind, label, pts);
  return pts;
}
// Poeng uten ny ganger (fart): bare når kjeden allerede er i gang, og uten å starte klokka på nytt
function flowTick(kind, pts, label) {
  const F = sk.flow; if (!F || !F.n || !flowOn()) return;
  pts = Math.round(pts * (F.send > 0 ? 2 : 1)); if (pts <= 0) return;
  F.pts += pts; flowFeed(kind, label, pts);
}
// Lista under telleren: samme slags ting rett etter hverandre slås sammen (Close call ×3)
function flowFeed(kind, label, pts) {
  const F = sk.flow, top = F.feed[0];
  if (top && top.k === kind && top.age < 1.6 && kind !== 'trick') { top.pts += pts; top.n++; top.txt = label; top.age = 0; return; }
  F.feed.unshift({ k: kind, txt: label, pts, n: 1, age: 0 });
  if (F.feed.length > 4) F.feed.length = 4;
}
// Kjeden er over: poengene blir dine
function flowBank(why) {
  const F = sk.flow; if (!F || !F.n) return 0;
  const v = Math.round(F.pts * F.m), best = F.n >= 2 && v > (F.best || 0);
  sk.score = (sk.score || 0) + v;
  if (best) { F.best = v; try { localStorage.setItem(FLOW.bestKey, String(v)); } catch (e) { /* valgfritt */ } }
  F.end = { v, m: F.m, pts: F.pts, best, lost: false, age: 0, why };
  F.n = 0; F.pts = 0; F.m = 1; F.t = 0; F.feed.length = 0;
  if (v > 0) sfx('bank', Math.min(1, v / 4000));
  return v;
}
// Fall: hele kjeden er tapt, og halve hypen. Send it tar slutt.
function flowLose() {
  const F = sk.flow; if (!F) return;
  if (F.send > 0) { F.send = 0; F.hype = 0; flowMusic(false); } else F.hype *= 0.5;
  if (!F.n) return;
  F.end = { v: Math.round(F.pts * F.m), m: F.m, best: false, lost: true, age: 0 };
  F.n = 0; F.pts = 0; F.m = 1; F.t = 0; F.feed.length = 0; F.stamp = null;
  sfx('lost');
}
// Sketchy landing: kjeden bankes med det du hadde, og det neste starter en ny
function flowSketchy() { if (flowOn() && sk.flow && sk.flow.n) flowBank('sketchy'); }
// Stort stempel midt på skjermen etter en ren landing
function flowStamp(big, sub, cls) { const F = flowState(); F.stamp = { big, sub: sub || '', cls: cls || '', age: 0, id: (F.stamp ? F.stamp.id : 0) + 1 }; }
function flowPop(txt) { const F = flowState(); F.pop = { txt, age: 0, id: (F.pop ? F.pop.id : 0) + 1 }; }
// Poeng fra triks, luft, rails og butter (fra addTrickPoints). Gir false når flow ikke gjelder (renn osv.).
function flowTrick(pts, label, kind, note) {
  if (!flowOn()) return false;
  const k = kind === 'rail' ? 'rail' : kind === 'butter' ? 'butter' : kind === 'air' ? 'air' : 'trick';
  const name = (label || '').replace(/!/g, '').replace(/\s+/g, ' ').trim();
  const pv = flowAdd(k, pts, name), F = sk.flow, sent = F.stamp && F.stamp.cls === 'send' && F.stamp.age === 0;
  if (sent) F.stamp.sub = `${name} · +${NF.format(pv)}`;
  else if ((k === 'trick' || (k === 'air' && sk.air >= 1.2)) && note === 'Clean landing') { flowStamp('Stomped!', `${name} · +${NF.format(pv)}`); sfx('stomp', Math.min(1, pts / 600)); }
  else if (k === 'rail' || k === 'butter' || note === 'Clean landing') { flowPop(`${name} +${NF.format(pv)}`); sfx('trick'); }
  else { flash(name, `${note ? note + ' · ' : ''}+${NF.format(pv)}`, 1.4); sfx('trick'); }
  return true;
}

// Et lite hopp med ren landing: litt poeng og litt høyere ganger
function flowHop(air) {
  const pv = flowAdd('hop', 20 + air * 30, `Air ${air.toFixed(1)} s`);
  if (pv && air >= 0.5) flowPop(`Air +${NF.format(pv)}`);
}

/* ---------- Nesten-treff ---------- */
// Trær: et tre du suser tett forbi (under en meter fra stammen) i over 32 km/t, teller når det er bak deg og du ikke
// streifet det. Kalles fra trekollisjonen i ski.js.
function flowTreeNear(tx, tz, R, kind) {
  const F = sk.flow || (flowOn() ? flowState() : null); if (!F || sk.vel.length() < 9 || !sk.ground) return;
  const key = Math.round(tx * 4) * 100003 + Math.round(tz * 4);
  if (!F.near.has(key) && F.near.size < 12) F.near.set(key, { x: tx, z: tz, R, kind, hit: false, at: F.clock });
}
function flowTreeHit(tx, tz) {
  const F = sk.flow; if (!F) return;
  const c = F.near.get(Math.round(tx * 4) * 100003 + Math.round(tz * 4)); if (c) c.hit = true;
}
// Skiløpere og dyr: like forbi i fart. Hver av dem teller én gang på noen sekunder.
function flowNear(who, name, pts) {
  if (!flowOn() || sk.crash > 0 || !sk.ground || sk.vel.length() < 9) return;
  const F = flowState(), kk = name === 'skier' ? 'skier' : 'animal';
  // Hver av dem teller én gang på 8 s, og en hel flokk rein gir ikke ti på en gang
  if (who.flowT > F.clock || (F.nearAt && F.nearAt[kk] > F.clock)) return;
  who.flowT = F.clock + 8; (F.nearAt || (F.nearAt = {}))[kk] = F.clock + (kk === 'skier' ? 0.8 : 1.5);
  const kmh = sk.vel.length() * 3.6, v = Math.round(pts * (1 + Math.max(0, kmh - 35) / 60));
  const pv = flowAdd(name === 'skier' ? 'skier' : 'animal', v, name === 'skier' ? 'Close call: skier' : `Close call: ${name}`);
  flowPop(`Close call +${NF.format(pv)}`); sfx('near');
}

/* ---------- Hver frame ---------- */
function flowFrame(dt) {
  const F = sk.flow;
  if (!flowOn()) { if (F && F.n) flowBank('pause'); return; }
  if (!F) { flowState(); return; }
  F.clock += dt;
  const p = sk.pos, sp = sk.vel.length(), kmh = sp * 3.6, gnd = sk.ground && !sk.rail && sk.crash <= 0;
  // Trærne du suste forbi: teller når de er bak deg
  for (const [key, c] of F.near) {
    const d = Math.hypot(p.x - c.x, p.z - c.z);
    if (d > c.R + 2.2 || F.clock - c.at > 3) {
      F.near.delete(key);
      if (!c.hit && d > c.R + 2.2 && sk.crash <= 0) {
        const v = Math.round(40 + Math.max(0, kmh - 32) * 1.2);
        const pv = flowAdd('tree', v, 'Close call: ' + (TREE_NAMES[c.kind] || 'tree'));
        if (pv) { flowPop(`Close call +${NF.format(pv)}`); sfx('near'); }
      }
    }
  }
  // Carving: en hel sving med kanten i over 35 km/t, og så over i neste
  const carving = gnd && sk.tech === 'carve' && kmh > 35 && Math.abs(sk.steer) > 0.25;
  if (carving) {
    const dir = Math.sign(sk.steer);
    // Carving i bratt terreng er verdt mer: halvparten i slake bakker, opptil 1,6 ganger i det bratte
    if (F.carveDir && dir !== F.carveDir && F.carveT >= 0.35) { const n = nS(sk.pos.x, sk.pos.z), st = smooth(9 * DEG, 22 * DEG, Math.acos(clamp(n.y, -1, 1))); flowAdd('carve', Math.round((15 + (kmh - 35) * 0.6) * (0.5 + 1.1 * st)), 'Carve'); }
    if (dir !== F.carveDir) F.carveT = 0;
    F.carveDir = dir; F.carveT += dt; F.carveGap = 0;
  } else if ((F.carveGap += dt) > 0.25) { F.carveT = 0; F.carveDir = 0; }
  // Skogen i fart: poeng hele tida, og hvert tredje sekund en tellende ting
  const [ci, cj] = cellOf(p.x, p.z), forest = ci >= 0 && cj >= 0 && ci < N && cj < N && FOREST[ci * N + cj] > 110 && !CLEAR[ci * N + cj];
  const glade = gnd && forest && kmh > 20;
  if (glade) { F.glT += dt; F.glAcc += 30 * dt; if (F.glT >= 3) { flowAdd('glade', F.glAcc, 'Tree run'); F.glT = 0; F.glAcc = 0; } }
  else { F.glT = 0; F.glAcc = 0; }
  // Høy fart gir poeng i en kjede som er i gang
  if (gnd && kmh > 60 && F.n) { F.spAcc += (kmh - 60) * 0.8 * dt; F.spT += dt; if (F.spT >= 1 && F.spAcc >= 1) { flowTick('speed', F.spAcc, `Speed ${Math.round(kmh)} km/h`); F.spAcc = 0; F.spT = 0; } }
  else { F.spAcc = 0; F.spT = 0; }
  // Klokka: står stille i lufta, på railen og mens du redder en landing. Fart, skog og carving holder kjeden lenger.
  if (F.n) {
    const rate = !sk.ground || sk.rail || sk.save ? 0 : glade ? 0.25 : carving ? 0.45 : kmh > 60 ? 0.4 : sp < 1.5 ? 2 : 1;
    F.t += dt * rate;
    if (F.t >= FLOW.life) flowBank('time');
  }
  // Send it renner ut over 10 s. Ellers synker hypen sakte når ingenting skjer.
  if (F.send > 0) { F.send -= dt; F.hype = Math.max(0, F.send / FLOW.send); if (F.send <= 0) { F.send = 0; F.hype = 0; flowMusic(false); } }
  else if (!F.n) F.hype = Math.max(0, F.hype - 0.015 * dt);
  for (const f of F.feed) f.age += dt;
  while (F.feed.length && F.feed[F.feed.length - 1].age > 3) F.feed.pop();
  if (F.stamp && (F.stamp.age += dt) > 1.4) F.stamp = null;
  if (F.pop && (F.pop.age += dt) > 1.1) F.pop = null;
  if (F.end && (F.end.age += dt) > 2.2) F.end = null;
}
function flowSendIt() {
  const F = sk.flow; F.send = FLOW.send; F.hype = 1;
  flowStamp('Send it!', 'Double points · more speed · more pop', 'send'); sfx('sendit'); flowMusic(true);
}
// Musikken drar på mens Send it varer
function flowMusic(on) { if (typeof radio !== 'undefined') { radio.boost = on ? 1.3 : 1; if (typeof radioVolume === 'function') radioVolume(); } }

/* ---------- HUD ---------- */
const FLOW_SEG = 14;
function flowHUD() {
  const F = sk.flow, on = flowOn() && !!F, box = $('sk-flow'), hud = $('skihud'), si = on && F.send > 0;
  if (hud.classList.contains('sendit') !== si) hud.classList.toggle('sendit', si);
  const show = on && (F.n > 0 || F.hype > 0.036 || F.send > 0 || !!F.end);
  if (box.hidden === show) box.hidden = !show;
  const st = $('sk-stamp'), S = on && F.stamp;
  if (S) { if (st._id !== S.id) { st._id = S.id; st.className = 'hx stamp ' + S.cls; void st.offsetWidth; st.classList.add('on'); setTxt('st-big', S.big); setTxt('st-sub', S.sub); } }
  else if (st.classList.contains('on')) st.classList.remove('on');
  const pe = $('sk-pop'), Q = on && F.pop;
  if (Q) { if (pe._id !== Q.id) { pe._id = Q.id; pe.classList.remove('on'); void pe.offsetWidth; pe.classList.add('on'); setTxt('sk-pop', Q.txt); } }
  else if (pe.classList.contains('on')) pe.classList.remove('on');
  if (!show) return;
  const E = F.end, live = F.n > 0;
  // Kjede i gang: poengene og gangeren. Rett etter: hva som ble banket eller tapt.
  const cls = (live ? 'live' : E ? (E.lost ? 'lost' : 'banked') : 'idle') + (F.send > 0 ? ' send' : '');
  if (box._cls !== cls) { box._cls = cls; box.className = 'hx flow ' + cls; }
  setTxt('fl-lab', live ? 'Flow' : E ? (E.lost ? 'Chain lost' : E.best ? 'New best chain' : 'Banked') : '');
  setTxt('fl-pts', live ? NF.format(F.pts) : E ? (E.lost ? '−' : '+') + NF.format(E.v) : '');
  setTxt('fl-mult', live ? '×' + NF1.format(F.m) : E && !E.lost ? `${NF.format(E.pts)} × ${NF1.format(E.m)}` : '');
  const life = live ? Math.max(0, 1 - F.t / FLOW.life) : 0;
  const lw = Math.round(life * 100) + '%'; if (_hudPrev.flLife !== lw) { _hudPrev.flLife = lw; $('fl-lifei').style.width = lw; }
  // Hype: segmenter som turtelleren. Under Send it renner de ut.
  const seg = $('fl-seg'); if (!seg.children.length) for (let i = 0; i < FLOW_SEG; i++) seg.appendChild(document.createElement('i'));
  const lit = Math.round(F.hype * FLOW_SEG) + (F.send > 0 ? 100 : 0);
  if (_hudPrev.flSeg !== lit) { _hudPrev.flSeg = lit; [...seg.children].forEach((d, i) => d.classList.toggle('on', i < lit % 100)); }
  setTxt('fl-hypel', F.send > 0 ? `Send it ${Math.ceil(F.send)}` : 'Hype');
  // Lista: de siste tingene, nyeste øverst
  const h = live ? F.feed.map(f => `<li style="opacity:${(Math.round(Math.max(0, Math.min(1, (3 - f.age) / 0.8)) * 10) / 10)}"><b>+${NF.format(f.pts)}</b> ${esc(f.txt)}${f.n > 1 ? ` <em>×${f.n}</em>` : ''}</li>`).join('') : '';
  setHTML($('fl-feed'), h);
}
