/* ================= Lyd ================= */
// Alt lages i nettleseren med WebAudio: filtrert støy for vind og snø, enkle toner for signaler
const SOUND_KEY = 'tromso-skitycoon-sound';
let AC = null, master = null, noiseBuf = null, snd = null, clackI = -1, busFx = null, busAmb = null;
// Egne volum for effekter (ski, landinger, signaler) og omgivelser (vind, folk, heisene, afterskimusikken)
const FXVOL_KEY = 'stomp-vol-fx', AMBVOL_KEY = 'stomp-vol-amb';
const readVol = (k, d) => { try { const v = parseFloat(localStorage.getItem(k)); return Number.isFinite(v) ? clamp(v, 0, 1) : d; } catch (e) { return d; } };
let fxVol = readVol(FXVOL_KEY, 1), ambVol = readVol(AMBVOL_KEY, 1);
function setFxVol(v) { fxVol = clamp(v, 0, 1); try { localStorage.setItem(FXVOL_KEY, String(fxVol)); } catch (e) { /* valgfritt */ } if (busFx) busFx.gain.setTargetAtTime(fxVol, AC.currentTime, 0.05); }
function setAmbVol(v) { ambVol = clamp(v, 0, 1); try { localStorage.setItem(AMBVOL_KEY, String(ambVol)); } catch (e) { /* valgfritt */ } if (busAmb) busAmb.gain.setTargetAtTime(ambVol, AC.currentTime, 0.05); }
let soundOn = (() => { try { return localStorage.getItem(SOUND_KEY) !== 'off'; } catch (e) { return true; } })();

function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  try { AC = new C(); } catch (e) { AC = null; return; }
  // En kompressor sist i kjeden: mange lag samtidig (vind, sus, landing, publikum) skal ikke skurre
  const comp = AC.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.22;
  master = AC.createGain(); master.gain.value = soundOn ? 0.8 : 0; master.connect(comp).connect(AC.destination);
  busFx = AC.createGain(); busFx.gain.value = fxVol; busFx.connect(master);
  busAmb = AC.createGain(); busAmb.gain.value = ambVol; busAmb.connect(master);
  noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
  const d = noiseBuf.getChannelData(0); let b = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = (b + 0.02 * w) / 1.02; d[i] = w * 0.6 + b * 3.2; }
  const loop = (type, f, q, bus = busFx) => {
    const s = AC.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = AC.createGain(); g.gain.value = 0;
    s.connect(fl).connect(g).connect(bus); s.start(0, Math.random() * 1.5);
    return { f: fl, g };
  };
  snd = { wind: loop('bandpass', 420, 0.5, busAmb), gust: loop('lowpass', 260, 0.7, busAmb), hiss: loop('bandpass', 3800, 0.9), scrape: loop('bandpass', 1100, 1.6), rumble: loop('lowpass', 95, 0.8, busAmb), rain: loop('highpass', 4200, 0.4, busAmb), crowd: loop('bandpass', 1250, 0.45, busAmb),
    // I lufta: fartsvinden, suset fra rotasjonen og klærne som blafrer. Pudder: et dumpt sus under skiene.
    air: loop('bandpass', 600, 0.6), whoosh: loop('bandpass', 900, 1.3), flutter: loop('bandpass', 1300, 0.8), powder: loop('lowpass', 380, 0.7) };
  // Blafringen: en lav svingning (12–20 Hz) som slår styrken opp og ned
  const lfo = AC.createOscillator(); lfo.frequency.value = 14; const lg = AC.createGain(); lg.gain.value = 0;
  lfo.connect(lg).connect(snd.flutter.g.gain); lfo.start(); snd.flutter.lfo = lfo; snd.flutter.depth = lg;
  const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 48;
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160;
  const g = AC.createGain(); g.gain.value = 0; o.connect(lp).connect(g).connect(busAmb); o.start();
  snd.hum = { o, g };
  // Motoren på snøscooteren
  const eo = AC.createOscillator(); eo.type = 'sawtooth'; eo.frequency.value = 40;
  const ef = AC.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 420;
  const eg = AC.createGain(); eg.gain.value = 0; eo.connect(ef).connect(eg).connect(busFx); eo.start();
  snd.engine = { o: eo, g: eg };
  // Rail, skraping og landing som ekte bølgeformer (sfxsynth.js)
  synBuild(AC);
  // Heisen og utstyret (zzfx.js)
  zzBuild(AC);
}
// Spiller en ferdig lydbuffer, eventuelt litt senere (after, i sekunder)
function playBuf(buf, vol, rate = 1, after = 0) {
  if (!buf || !AC) return;
  const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol;
  s.connect(g).connect(busFx || master); s.start(AC.currentTime + 0.005 + after);
}
// Skrapet på railen: én løkke per type (stål, plast, tre), som skrus opp for den du sklir på
function grindLoops() {
  const L = snd.grind || (snd.grind = []);
  for (let k = 0; k < 3; k++) if (!L[k] && SYNB.grind[k]) { const buf = SYNB.grind[k], s = AC.createBufferSource(), g = AC.createGain(); s.buffer = buf; s.loop = true; g.gain.value = 0; s.connect(g).connect(busFx); s.start(0, Math.random() * buf.duration); L[k] = { s, g }; }
  return L;
}
function setSound(on) {
  soundOn = on;
  try { localStorage.setItem(SOUND_KEY, on ? 'on' : 'off'); } catch (e) { /* valgfritt */ }
  if (AC) master.gain.setTargetAtTime(on ? 0.8 : 0, AC.currentTime, 0.05);
  radioSync();
  const b = document.getElementById('btn-sound');
  if (b) { b.classList.toggle('muted', !on); b.title = on ? 'Sound on' : 'Sound off'; b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', String(on)); }
}
const tgt = (p, v, t = 0.08) => p.setTargetAtTime(v, AC.currentTime, t);
function updateAudio() {
  if (!AC || !snd || !G) return;
  updateMusic();
  const ski = mode === 'ski', sp = ski ? sk.vel.length() : 0, w = G.today ? G.today.weather.type : 'clear';
  const wx = { clear: 0.025, cold: 0.015, cloudy: 0.04, fog: 0.02, snow: 0.06, wind: 0.13, storm: 0.18, rain: 0.05 }[w] || 0.03;
  const t = U.uTime.value, gustF = 0.75 + 0.25 * Math.sin(t * 0.37) * Math.sin(t * 0.13 + 1);
  const wind = (ski ? Math.min(0.42, sp * sp * 0.0006) + wx : wx * (0.5 + clamp(camCtl.dist / 5000, 0, 1) * 0.7)) * gustF;
  tgt(snd.wind.g.gain, wind, 0.25); tgt(snd.wind.f.frequency, 320 + sp * 20 + (w === 'storm' ? 280 : 0), 0.3);
  tgt(snd.gust.g.gain, (w === 'storm' ? 0.22 : w === 'wind' ? 0.15 : 0.05) * gustF * (ski ? 1 : 0.7), 0.4);
  tgt(snd.rain.g.gain, w === 'rain' ? 0.09 : 0, 0.6);
  const onSnow = ski && sk.ground && !sk.ride && sk.crash <= 0 && !sk.rail;
  const hiss = onSnow ? Math.min(0.2, sp * 0.011) * (sk.powder ? 0.5 : 1) * (sk.tech === 'carve' ? 1.4 : 1) : 0;
  tgt(snd.hiss.g.gain, hiss, 0.05); tgt(snd.hiss.f.frequency, sk.powder ? 1700 : 3400 + sp * 45, 0.1);
  let scr = onSnow ? ({ hockey: 0.5, skid: 0.3, plough: 0.16 }[sk.tech] || 0) * Math.min(1, sp / 8) : 0, sf = 1100;
  if (onSnow && sk.condO && sk.condO.icy) { scr = Math.max(scr, Math.min(0.22, sp * 0.012)) * 1.4; sf = 2000; }
  // Gli på railen: stål synger lyst, plast skraper mykere og dypere, tre skraper grovt og ujevnt
  const GL = grindLoops(), rkOn = ski && sk.rail && sk.crash <= 0 ? railKind(sk.rail.T) : -1;
  if (rkOn >= 0 && !GL[rkOn]) { scr = rkOn === 0 ? 0.22 : rkOn === 1 ? 0.17 : 0.2 * (0.6 + Math.random() * 0.6); sf = rkOn === 0 ? 2600 + Math.sin(t * 40) * 180 : rkOn === 1 ? 950 + Math.sin(t * 23) * 90 : 480 + Math.random() * 160; }
  tgt(snd.scrape.g.gain, scr, 0.04); tgt(snd.scrape.f.frequency, sf, 0.03);
  // Metallsilingen: sterkere og lysere jo fortere du sklir, og den skjelver litt med balansen på railen
  for (let k = 0; k < 3; k++) if (GL[k]) {
    const on = k === rkOn, v = on ? Math.min(1, sp / 6) * (0.85 + Math.min(0.3, Math.abs((sk.railS && sk.railS.bal) || 0) * 2)) : 0;
    tgt(GL[k].g.gain, on ? [0.34, 0.3, 0.3][k] * v : 0, on ? 0.02 : 0.05); tgt(GL[k].s.playbackRate, 0.86 + Math.min(0.3, sp * 0.02), 0.08);
  }
  // Pudder: et mykt, dypt sus som vokser med farta. Kroppen som sklir etter et fall høres på samme måte.
  const rs = ski && sk.rag && sk.crash > 0 ? sk.rag.slide || 0 : 0;
  tgt(snd.powder.g.gain, onSnow && sk.powder ? Math.min(0.2, sp * 0.013) : Math.min(0.22, rs * 0.025), 0.08); tgt(snd.powder.f.frequency, 260 + (rs ? rs * 30 : sp * 14), 0.1);
  // Kantskifte i fart: et kort swish når du legger om fra én sving til neste
  const sg = onSnow && sp > 8 && Math.abs(sk.steer) > 0.4 ? Math.sign(sk.steer) : 0;
  if (sg && AU.lastSg && sg !== AU.lastSg) sfx('swish', sp);
  if (sg) AU.lastSg = sg; else if (!onSnow) AU.lastSg = 0;
  // I lufta: vinden etter farta og fallet. Rotasjonen suser hver gang skiene eller kroppen står på tvers av farta
  // (to ganger per runde), og i stor fart blafrer jakka og buksa.
  const inAir = ski && !sk.ground && !sk.ride && !sk.rail && !sk.wing && sk.crash <= 0;
  const va = inAir ? sp : 0, om = inAir ? Math.abs(sk.flipV || 0) + Math.abs(sk.spinV || 0) : 0;
  tgt(snd.air.g.gain, inAir ? Math.min(0.3, 0.035 + va * va * 0.00042 + Math.max(0, -sk.vel.y) * 0.009) : 0, 0.12); tgt(snd.air.f.frequency, 450 + va * 17, 0.2);
  const pulse = Math.max(Math.abs(Math.sin(sk.spin || 0)) * Math.min(1, Math.abs(sk.spinV || 0) / 3), Math.abs(Math.sin(sk.flip || 0)) * Math.min(1, Math.abs(sk.flipV || 0) / 2.5));
  tgt(snd.whoosh.g.gain, inAir && om > 0.8 ? Math.min(0.34, om * 0.04) * (0.15 + 0.85 * pulse * pulse) : 0, 0.025); tgt(snd.whoosh.f.frequency, 620 + om * 70 + pulse * 380, 0.03);
  const fl = inAir ? Math.max(0, va - 9) * 0.006 : onSnow ? Math.max(0, sp - 20) * 0.003 : 0;
  tgt(snd.flutter.g.gain, Math.min(0.12, fl), 0.15); tgt(snd.flutter.depth.gain, Math.min(0.1, fl * 0.85), 0.15); tgt(snd.flutter.lfo.frequency, 11 + sp * 0.35, 0.2);
  // Skred buldrer, sterkere jo nærmere fronten er
  let rum = 0;
  for (const A of AVS) if (!A.done) { const f = A.Z.path[A.i], d = Math.hypot(f.x - camera.position.x, hAt(f.x, f.z) - camera.position.y, f.z - camera.position.z); rum += Math.pow(clamp(1 - d / 2200, 0, 1), 2) * clamp(A.v / 15, 0.3, 1); }
  tgt(snd.rumble.g.gain, Math.min(0.9, rum * 0.8), 0.3);
  // Publikum: sus og jubel fra tilskuerne i nærheten, høyere når noen lander eller kommer i mål
  // Mens du er i lufta foran publikum stiger suset (de venter på landingen)
  AU.ant = inAir && crowdNear > 3 ? Math.min(1, AU.ant + 1 / 60 / 1.2) : Math.max(0, AU.ant - 1 / 60 * 2);
  const bld = mode === 'build';
  if (!bld) tgt(snd.crowd.g.gain, ski && (sk.comp || crowdNear > 3) ? Math.min(0.24, crowdNear * 0.005) * (1 + crowdBoost * 0.8 + AU.ant * 0.7) * (0.7 + Math.random() * 0.6) : 0, 0.05);
  if (!bld) tgt(snd.crowd.f.frequency, 1150 + AU.ant * 300 + crowdBoost * 120, 0.2);
  const scoot = ski && (sk.gear === 'scooter' || sk.gear === 'groomer') && !sk.ride, grm = sk.gear === 'groomer';
  // Tråkkemaskinen: en dyp diesel som går tyngre når du gir gass
  tgt(snd.engine.g.gain, scoot ? (grm ? 0.06 : 0.035) + (sk.throttle ? 0.04 : 0) : 0, 0.08); tgt(snd.engine.o.frequency, grm ? 27 + sp * 2.2 + (sk.throttle ? 9 : 0) : 38 + sp * 3.2 + (sk.throttle ? 18 : 0), 0.1);
  if (ski && sk.gear === 'dogs' && sp > 2 && Math.random() < 0.004) sfx('bark');
  // Heisen durer, og det klikker når stolen passerer en mast
  const R = ski && sk.ride;
  if (!bld) tgt(snd.hum.g.gain, R ? 0.045 : 0, 0.3);
  if (R) {
    const n = Math.max(1, sk.ride.L.path.length - 1), i = Math.floor(sk.ride.t * n);
    if (i !== clackI && clackI >= 0 && i > 0 && i < n) sfx('clack');
    clackI = i;
  } else clackI = -1;
  if (bld) buildAmbience(t);
  else if (BA.scr) { tgt(BA.scr.g.gain, 0, 0.3); tgt(BA.mus.g.gain, 0, 0.4); }
}
const AU = { lastSg: 0, ant: 0 };
/* ---------- Lydlandskapet i byggemodus ---------- */
// Lyden følger det kameraet ser på: nær en heis durer maskinen og stolene klikker over mastene, i bakken skraper og
// suser skiene, ved kafeene prater folk, og ved afterskibaren dunker dempet musikk om ettermiddagen. Jo lenger ut du
// zoomer, jo mer tar vinden over.
const BA = { next: 0, beat: 0, clackT: 0, swT: 0, scr: null, mus: null };
function buildAmbience(t) {
  if (!snd) return;
  if (!BA.scr) {
    const s = AC.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.9;
    const g = AC.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(busAmb); s.start(0, Math.random()); BA.scr = { f, g };
    // Musikken går gjennom et lavpassfilter, så den høres ut som den kommer fra en terrasse et stykke unna
    const mf = AC.createBiquadFilter(); mf.type = 'lowpass'; mf.frequency.value = 700; mf.Q.value = 0.7;
    const mg = AC.createGain(); mg.gain.value = 0; mf.connect(mg).connect(busAmb); BA.mus = { f: mf, g: mg };
  }
  const tx = camCtl.tx, tz = camCtl.tz, near = 1 - smooth(140, 1400, camCtl.dist), m = minuteOf(), open = m > 540 && m < 1170, summer = isSummer();
  // Heiser: maskinen ved stasjonene, og klikk når en stol passerer en mast
  let lift = 0;
  for (const L of G.lifts) { if (!L.open) continue; const d = Math.min(dist2d(L.a.x, L.a.z, tx, tz), dist2d(L.b.x, L.b.z, tx, tz)); lift += Math.max(0, 1 - d / 320); }
  lift = Math.min(1.5, lift) * near;
  tgt(snd.hum.g.gain, 0.05 * lift, 0.4); tgt(snd.hum.o.frequency, 46 + 4 * Math.sin(t * 0.3), 0.5);
  if (lift > 0.15 && t > BA.clackT) { BA.clackT = t + 2.2 + Math.random() * 2.5; sfx('clack'); }
  // Skiløpere: skrap og sus etter hvor mange som kjører nær det du ser på
  let skiers = 0;
  if (typeof agents !== 'undefined') for (const a of agents) { if (a.state !== 'ski' || a.x == null) continue; const dx = a.x - tx, dz = a.z - tz; if (dx * dx + dz * dz < 260 * 260) skiers++; }
  const sk2 = Math.min(1, skiers / 40) * near * (summer ? 0.35 : 1);
  tgt(BA.scr.g.gain, 0.06 * sk2, 0.3); tgt(BA.scr.f.frequency, 1300 + 500 * Math.sin(t * 0.7), 0.4);
  if (sk2 > 0.1 && t > BA.swT) { BA.swT = t + 0.6 + Math.random() * 2.4 / Math.max(0.2, sk2); sfx('swish', 8 + Math.random() * 10); }
  // Folk som prater ved kafeer, hotell, bakeri og afterskibar når det er åpent
  let talk = 0, apres = 0;
  for (const B of G.bldgs) {
    if (!['cafe', 'hotel', 'toprest', 'bakery', 'apres', 'grocery', 'inn', 'sauna', 'hall', 'craft'].includes(B.type)) continue;
    const d = dist2d(B.x, B.z, tx, tz); if (d > 260) continue;
    talk += 1 - d / 260; if (B.type === 'apres') apres = Math.max(apres, 1 - d / 260);
  }
  talk = Math.min(1, talk) * near * (open ? 1 : 0.15);
  tgt(snd.crowd.g.gain, 0.07 * talk * (0.75 + 0.25 * Math.sin(t * 0.9) * Math.sin(t * 0.37)), 0.3); tgt(snd.crowd.f.frequency, 900 + 200 * Math.sin(t * 0.21), 0.4);
  // Afterski: dempet musikk fra terrassen fra klokka 15, og litt høyere utover kvelden til halv tolv
  // Spiller spillmusikken samtidig, holdes terrassemusikken lav så de to låtene ikke krangler
  const music = apres * near * (m > 900 && m < 1410 ? (m > 1200 ? 1.25 : 1) * (m > 1380 ? (1410 - m) / 30 : 1) : 0) * (SPEEDS[speedIdx] ? 1 : 0.6) * (musicOn ? 0.4 : 1);
  tgt(BA.mus.g.gain, 0.16 * music, 0.5); tgt(BA.mus.f.frequency, 500 + 600 * near, 0.5);
  if (music > 0.02) apresBeats();
}
// Et enkelt dansespor: stortromme på hvert slag, bass på hvert halve og et akkord-teppe, 122 slag i minuttet
function apresBeats() {
  const now = AC.currentTime, bt = 60 / 122;
  if (BA.next < now) BA.next = now + 0.05;
  const prog = [[45, 57, 60, 64], [41, 53, 57, 60], [48, 60, 64, 67], [43, 55, 59, 62]], hz = n => 440 * Math.pow(2, (n - 69) / 12);
  while (BA.next < now + 0.7) {
    const t0 = BA.next, b = BA.beat++, ch = prog[Math.floor(b / 8) % 4];
    // Stortromme
    const ko = AC.createOscillator(), kg = AC.createGain(); ko.frequency.setValueAtTime(110, t0); ko.frequency.exponentialRampToValueAtTime(42, t0 + 0.12);
    kg.gain.setValueAtTime(0.9, t0); kg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.25); ko.connect(kg).connect(BA.mus.f); ko.start(t0); ko.stop(t0 + 0.3);
    // Bass på slaget og mellom slagene
    for (const off of [0, bt / 2]) {
      const bo = AC.createOscillator(), bg = AC.createGain(); bo.type = 'triangle'; bo.frequency.value = hz(ch[0] - 12 + (off ? 12 : 0));
      bg.gain.setValueAtTime(0.0001, t0 + off); bg.gain.exponentialRampToValueAtTime(0.35, t0 + off + 0.02); bg.gain.exponentialRampToValueAtTime(0.001, t0 + off + bt * 0.45);
      bo.connect(bg).connect(BA.mus.f); bo.start(t0 + off); bo.stop(t0 + off + bt * 0.5);
    }
    // Akkorden hvert fjerde slag
    if (b % 4 === 0) for (const n of ch.slice(1)) {
      const po = AC.createOscillator(), pg = AC.createGain(); po.type = 'sawtooth'; po.frequency.value = hz(n); po.detune.value = (Math.random() - 0.5) * 12;
      pg.gain.setValueAtTime(0.0001, t0); pg.gain.exponentialRampToValueAtTime(0.06, t0 + 0.08); pg.gain.exponentialRampToValueAtTime(0.001, t0 + bt * 3.8);
      po.connect(pg).connect(BA.mus.f); po.start(t0); po.stop(t0 + bt * 4);
    }
    BA.next += bt;
  }
}
// Publikum reagerer på det du gjør: jubel som står i forhold til trikset (plystring og klapping for de store),
// et gisp for en skjev landing og et langt «åååh» når du går i bakken
function crowdReact(kind, pts = 0) {
  if (typeof crowdNear === 'undefined' || crowdNear <= 3) return;
  const n = Math.min(1.6, crowdNear / 20);
  if (kind === 'cheer') { const big = clamp(pts / 400, 0, 2); sfx('cheer', n * (0.6 + 0.4 * big)); if (pts >= 250) sfx('clap', n * (0.6 + 0.3 * big)); if (pts >= 400) sfx('whistle', big); crowdBoost = Math.max(crowdBoost, 1 + big * 0.6); }
  else if (kind === 'ooh') { sfx('ooh', n); crowdBoost = Math.max(crowdBoost, 0.8); }
  else if (kind === 'groan') { sfx('groan', n); crowdBoost = Math.max(crowdBoost, 1); }
}
// Støy der filteret glir fra én tone til en annen (stemmer som stiger og synker)
function sweep(t0, dur, type, f0, f1, vol, q = 1) {
  const s = AC.createBufferSource(); s.buffer = noiseBuf;
  const fl = AC.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f0, t0); fl.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  const g = AC.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.15, dur * 0.25)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(fl).connect(g).connect(busFx || master); s.start(t0, Math.random() * 1.5); s.stop(t0 + dur + 0.05);
}
function tone(f, t0, dur, type = 'sine', vol = 0.2, f2) {
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(busFx || master); o.start(t0); o.stop(t0 + dur + 0.05);
}
// Biltuta: to skarpe toner samtidig gjennom et filter, kort eller to korte. Går i lydlandskapet.
function carHorn(vol = 0.08, dbl = false) {
  if (!AC || !soundOn || AC.state !== 'running') return;
  const t0 = AC.currentTime + 0.02, out = busAmb || busFx || master, det = 0.97 + Math.random() * 0.06;
  for (const [k, len] of dbl ? [[0, 0.14], [0.22, 0.26]] : [[0, 0.34]]) for (const f of [392, 494]) {
    const o = AC.createOscillator(), fl = AC.createBiquadFilter(), g = AC.createGain();
    o.type = 'square'; o.frequency.value = f * det; fl.type = 'lowpass'; fl.frequency.value = 1700; fl.Q.value = 0.8;
    g.gain.setValueAtTime(0.0001, t0 + k); g.gain.exponentialRampToValueAtTime(vol, t0 + k + 0.015); g.gain.setValueAtTime(vol, t0 + k + len - 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t0 + k + len);
    o.connect(fl).connect(g).connect(out); o.start(t0 + k); o.stop(t0 + k + len + 0.05);
  }
}
function burst(t0, dur, type, f, vol, q = 1) {
  const s = AC.createBufferSource(); s.buffer = noiseBuf;
  const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = AC.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(fl).connect(g).connect(busFx || master); s.start(t0, Math.random() * 1.5); s.stop(t0 + dur + 0.05);
}
function sfx(name, k = 1) {
  if (!AC || !soundOn || AC.state !== 'running') return;
  const t = AC.currentTime;
  switch (name) {
    case 'click': tone(1500, t, 0.035, 'square', 0.025); break;
    // Greiner som stryker langs jakka, og en klump snø som dumper ned
    case 'brush': burst(t, 0.35, 'bandpass', 2400, 0.22 * k, 0.8); burst(t + 0.05, 0.28, 'highpass', 4200, 0.12 * k); break;
    case 'poof': burst(t + 0.08, 0.5, 'lowpass', 420, 0.3 * k); break;
    case 'build': burst(t, 0.2, 'lowpass', 500, 0.4); tone(523, t + 0.03, 0.14, 'triangle', 0.1); tone(784, t + 0.11, 0.2, 'triangle', 0.1); break;
    case 'error': tone(230, t, 0.11, 'square', 0.04); tone(185, t + 0.1, 0.16, 'square', 0.04); break;
    case 'goal': [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.09, 0.32, 'triangle', 0.12)); break;
    case 'jump': burst(t, 0.28, 'bandpass', 800, 0.14, 0.8); tone(120, t, 0.1, 'sine', 0.16, 70); break;
    case 'land': {
      // Landingen: et dunk i kroppen, og de to skiene som slår ned rett etter hverandre. Snøen avgjør resten:
      // mykt og dumpt i pudder, skarpt på is, knas på preppa snø. Harde nedslag gir et dypt dunk i tillegg.
      const v = clamp(k / 11, 0.12, 1.2), pow = mode === 'ski' && sk.powder, icy = mode === 'ski' && sk.condO && sk.condO.icy;
      // Landingen som ekte lyd: dunket, skiene som slår ned og snøen som knaser (sfxsynth.js). Harde nedslag får et dypt dunk i tillegg.
      if (SYNB.land[pow ? 1 : icy ? 2 : 0]) {
        playBuf(SYNB.land[pow ? 1 : icy ? 2 : 0], 0.62 * v, 0.95 + Math.random() * 0.1);
        if (k > 9) burst(t + 0.03, 0.3, 'lowpass', 160, 0.4 * Math.min(1, (k - 9) / 5));
        break;
      }
      tone(90, t, 0.22, 'sine', 0.36 * v, 42);
      if (pow) { burst(t, 0.55, 'lowpass', 330, 0.62 * v, 0.7); sweep(t + 0.02, 0.45, 'bandpass', 1400, 500, 0.14 * v, 0.8); }
      else if (icy) { burst(t, 0.045, 'highpass', 2600, 0.34 * v); burst(t + 0.018, 0.045, 'highpass', 2300, 0.3 * v); burst(t + 0.03, 0.45, 'bandpass', 2100, 0.15 * v, 2.2); }
      else { burst(t, 0.06, 'bandpass', 1700, 0.3 * v, 1.2); burst(t + 0.017, 0.06, 'bandpass', 1450, 0.26 * v, 1.2); burst(t, 0.28, 'lowpass', 520, 0.5 * v); }
      if (k > 9) burst(t + 0.04, 0.3, 'lowpass', 170, 0.45 * Math.min(1, (k - 9) / 5));
      break; }
    case 'railOn': if (SYNB.clank[k]) { playBuf(SYNB.clank[k], 0.55 * clamp((sk.landKick || 3) / 4, 0.7, 1.25), 0.97 + Math.random() * 0.06); break; }
    // falls through
    case 'railUp': if (name === 'railUp' && SYNB.pop[k]) { playBuf(SYNB.pop[k], 0.32, 1.08 + Math.random() * 0.06); break; }
    // falls through
    case 'railOld': {
      // På railen: stål ringer (to toner som klinger ut), plast gir et dumpt klakk, tre et tørt knekk
      const v = name === 'railUp' ? 0.6 : 1;
      if (k === 1) { burst(t, 0.12, 'bandpass', 700, 0.34 * v, 1.3); burst(t, 0.05, 'highpass', 2200, 0.08 * v); }
      else if (k === 2) { burst(t, 0.1, 'lowpass', 420, 0.4 * v); for (let i = 0; i < 4; i++) burst(t + i * 0.018, 0.025, 'bandpass', 1500 + Math.random() * 900, 0.1 * v, 2); }
      else { tone(2300, t, 0.45, 'triangle', 0.05 * v, 2280); tone(3460, t, 0.3, 'sine', 0.025 * v); burst(t, 0.08, 'highpass', 3000, 0.14 * v); }
      break; }
    case 'thud': { const v = clamp(k / 7, 0.15, 1.1); burst(t, 0.18, 'lowpass', 380, 0.45 * v); tone(75, t, 0.16, 'sine', 0.3 * v, 40); burst(t, 0.08, 'bandpass', 1300, 0.12 * v, 1); break; }
    case 'slowmo': sweep(t, 0.9, 'lowpass', 2200, 180, 0.16, 0.9); tone(70, t, 0.8, 'sine', 0.12, 38); break;
    case 'swish': { const v = clamp(k / 20, 0.2, 1); sweep(t, 0.32, 'bandpass', 2400, 1300, 0.09 * v, 1.1); break; }
    case 'clap': { const n = Math.round(14 + 20 * clamp(k, 0, 1.6)); for (let i = 0; i < n; i++) burst(t + 0.15 + Math.random() * 1.6 * Math.random() ** 0.5, 0.025, 'bandpass', 1500 + Math.random() * 1200, 0.05 * clamp(k, 0.3, 1.4), 1.6); break; }
    case 'whistle': { const n = 1 + Math.round(clamp(k, 0, 2)); for (let i = 0; i < n; i++) { const at = t + 0.1 + i * 0.35 + Math.random() * 0.15, f = 2100 + Math.random() * 500; tone(f, at, 0.18, 'sine', 0.035, f * 1.25); tone(f * 1.2, at + 0.2, 0.32, 'sine', 0.03, f * 0.95); } break; }
    case 'ooh': { const v = 0.15 * clamp(k, 0.3, 1.4); sweep(t, 0.9, 'bandpass', 520, 760, v, 1.4); sweep(t + 0.04, 0.85, 'bandpass', 900, 1250, v * 0.6, 1.6); break; }
    case 'groan': { const v = 0.17 * clamp(k, 0.3, 1.4); sweep(t, 1.5, 'bandpass', 760, 330, v, 1.3); sweep(t + 0.05, 1.4, 'bandpass', 1250, 560, v * 0.6, 1.5); break; }
    case 'trick': [784, 988, 1175].forEach((f, i) => tone(f, t + i * 0.06, 0.22, 'triangle', 0.08)); break;
    // Flow: stempelet etter en ren landing, kjeden som bankes, kjeden som går tapt, et nesten-treff, ny ganger og Send it
    case 'stomp': { const v = 0.7 + 0.3 * clamp(k, 0, 1); tone(110, t, 0.2, 'sine', 0.3 * v, 52); burst(t, 0.12, 'lowpass', 900, 0.3 * v); [523, 659, 784, 1047].forEach((f, i) => tone(f, t + 0.02 + i * 0.045, 0.3, 'triangle', 0.075 * v)); break; }
    case 'bank': { const v = 0.6 + 0.4 * clamp(k, 0, 1); [659, 831, 988, 1319, 1661].forEach((f, i) => tone(f, t + i * 0.07, 0.34, 'triangle', 0.07 * v)); burst(t + 0.25, 0.6, 'highpass', 5200, 0.05 * v); break; }
    case 'lost': tone(392, t, 0.5, 'sawtooth', 0.045, 130); tone(311, t + 0.06, 0.55, 'triangle', 0.05, 98); break;
    case 'near': sweep(t, 0.3, 'bandpass', 3200, 900, 0.1, 1.2); tone(1760, t + 0.04, 0.08, 'sine', 0.03); break;
    case 'flowup': tone(880 + Math.min(8, k) * 60, t, 0.12, 'triangle', 0.06); break;
    case 'sendit': sweep(t, 0.9, 'highpass', 300, 4200, 0.12, 0.9); tone(55, t, 0.9, 'sine', 0.3, 110); [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + 0.55 + i * 0.05, 0.5, 'triangle', 0.08)); break;
    case 'crash': burst(t, 0.55, 'lowpass', 800, 0.65); tone(70, t, 0.4, 'sine', 0.4, 32); break;
    case 'rail': tone(2300, t, 0.09, 'square', 0.03); burst(t, 0.12, 'highpass', 3000, 0.12); break;
    // Poppet når skiene slipper railen: en lys, kort metallklang
    case 'railPop': if (SYNB.pop[k]) playBuf(SYNB.pop[k], 0.42, 1 + Math.random() * 0.05); break;
    case 'clack': burst(t, 0.05, 'bandpass', 1700, 0.3, 4); burst(t + 0.1, 0.05, 'bandpass', 1400, 0.24, 4); break;
    case 'pole': burst(t, 0.045, 'highpass', 2400, 0.09); break;
    case 'boom': { const v = clamp(1 - k / 5000, 0.08, 1); burst(t, 0.6, 'lowpass', 300, 0.6 * v); tone(60, t, 0.5, 'sine', 0.3 * v, 35); for (let i = 0; i < 6; i++) burst(t + 0.25 + i * 0.07, 0.04, 'highpass', 3500, 0.12 * v); break; }
    case 'horn': tone(98, t, 2.2, 'sawtooth', 0.09, 96); tone(147, t, 2.2, 'sawtooth', 0.05, 145); break;
    case 'bark': tone(560, t, 0.08, 'sawtooth', 0.05, 380); tone(620, t + 0.13, 0.07, 'sawtooth', 0.045, 420); break;
    case 'beacon': tone(2280, t, 0.07, 'square', 0.05); break;
    case 'probe': burst(t, 0.06, 'highpass', 3200, 0.12); break;
    case 'dig': burst(t, 0.14, 'lowpass', 520, 0.32); burst(t + 0.05, 0.08, 'bandpass', 1400, 0.1); break;
    case 'skate': burst(t, 0.16, 'bandpass', 1500, 0.1, 1.4); burst(t + 0.02, 0.04, 'highpass', 2600, 0.06); break;
    case 'shot': burst(t, 0.09, 'highpass', 1200, 0.5); burst(t, 0.3, 'lowpass', 420, 0.35); tone(140, t, 0.12, 'sine', 0.2, 60); break;
    case 'beep': tone(880, t, 0.16, 'square', 0.06); break;
    case 'go': tone(1760, t, 0.45, 'square', 0.07); break;
    case 'gate': tone(1320, t, 0.07, 'sine', 0.07); break;
    case 'miss': tone(320, t, 0.22, 'sawtooth', 0.05, 220); break;
    case 'avalanche': burst(t, 0.12, 'highpass', 1800, 0.5); burst(t + 0.05, 2.2, 'lowpass', 160, 0.7); tone(48, t, 1.8, 'sine', 0.4, 30); break;
    case 'flutter': for (let i = 0; i < 9; i++) burst(t + i * 0.045, 0.04, 'bandpass', 900 + Math.random() * 500, 0.22, 2); [0, 0.5].forEach(d => [0, 0.09, 0.18].forEach(e => tone(1100 - e * 900, t + 0.3 + d + e, 0.07, 'sawtooth', 0.03, 600))); break;
    case 'chute': burst(t, 0.6, 'bandpass', 500, 0.35, 0.7); burst(t + 0.55, 0.12, 'lowpass', 300, 0.6); tone(70, t + 0.55, 0.25, 'sine', 0.3, 40); break;
    case 'cowbell': {
      // Kubjeller: flere bjeller i ulike toner som klinger litt hulter til bulter
      const n = Math.round(clamp(k, 1, 6)) * 3;
      for (let i = 0; i < n; i++) { const f = [540, 610, 700, 800][i % 4] * (0.97 + Math.random() * 0.06), at = t + i * 0.09 + Math.random() * 0.05; tone(f, at, 0.22, 'square', 0.018); tone(f * 1.48, at, 0.16, 'triangle', 0.02); burst(at, 0.03, 'highpass', 3500, 0.03); }
      break;
    }
    case 'cheer': for (let i = 0; i < 4; i++) burst(t + i * 0.12, 1.1 - i * 0.15, 'bandpass', 700 + i * 260, 0.16 * clamp(k, 0.3, 1.5), 0.7); break;
    case 'finish': [659, 784, 988, 1319].forEach((f, i) => tone(f, t + i * 0.11, 0.42, 'triangle', 0.13)); burst(t + 0.1, 1.4, 'highpass', 2600, 0.07); break;
    // Heisen og utstyret (zzfx.js). Tonehøyden varierer litt fra gang til gang.
    case 'liftOn': { const r = () => 0.95 + Math.random() * 0.1; playBuf(ZZB.liftOn, 0.45, r()); playBuf(ZZB.liftBar, 0.18, r(), 0.45); break; }
    case 'liftOff': { const r = () => 0.95 + Math.random() * 0.1; playBuf(ZZB.liftBar, 0.15, 1.15 * r()); playBuf(ZZB.liftOff, 0.28, r(), 0.12); break; }
    case 'gear': playBuf(ZZB.gear, 0.3, 0.95 + Math.random() * 0.1); break;
  }
}
