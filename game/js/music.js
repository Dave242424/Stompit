/* ================= Musikk ================= */
// Lages i nettleseren: rolige akkorder og en spredt melodi når du bygger og kjører fritt, trommer, bass og arpeggio i renn.
const MUSIC_KEY = 'tromso-skitycoon-music';
let musicOn = (() => { try { return localStorage.getItem(MUSIC_KEY) !== 'off'; } catch (e) { return true; } })();
let mus = null;
// Am – F – C – G, to takter hver
const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
const PENTA = [69, 72, 74, 76, 79, 81, 84];
const mtof = n => 440 * Math.pow(2, (n - 69) / 12);
function initMusic() {
  if (mus || !AC) return;
  const out = AC.createGain(); out.gain.value = musicOn ? synthVol() : 0; out.connect(master);
  const calm = AC.createGain(), race = AC.createGain(); calm.gain.value = 0; race.gain.value = 0; calm.connect(out); race.connect(out);
  // Ekko for melodien
  const dl = AC.createDelay(1), fb = AC.createGain(), lp = AC.createBiquadFilter();
  dl.delayTime.value = 0.42; fb.gain.value = 0.38; lp.type = 'lowpass'; lp.frequency.value = 2200;
  dl.connect(lp).connect(fb).connect(dl); lp.connect(calm);
  mus = { out, calm, race, echo: dl, calmT: 0, raceT: 0, calmStep: 0, raceStep: 0, mood: '' };
}
function setMusic(on) {
  musicOn = on;
  try { localStorage.setItem(MUSIC_KEY, on ? 'on' : 'off'); } catch (e) { /* valgfritt */ }
  if (mus) mus.out.gain.setTargetAtTime(on && !radioActive() ? synthVol() : 0, AC.currentTime, 0.3);
  radioSync();
}
function note(dest, f, t0, dur, type, vol, att = 0.01, rel = 0.2) {
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0);
  g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + att); g.gain.setValueAtTime(vol, t0 + Math.max(att, dur - rel)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(dest); o.start(t0); o.stop(t0 + dur + 0.05);
  return g;
}
// Planlegger noter litt fram i tid, kalt fra lydløkka hver ramme
function updateMusic() {
  if (!AC || AC.state !== 'running') return;
  if (!mus) initMusic();
  // Låtene til Pivan spilles i stedet for den innebygde musikken, så lenge filene virker
  const pv = radioActive();
  if (pv) radioUpdate(); else { if (radio.el && !radioPaused()) { radio.want = false; radioPause(); } npPin(); }
  if (pv !== mus.pv) { mus.pv = pv; mus.out.gain.setTargetAtTime(musicOn && !pv ? synthVol() : 0, AC.currentTime, 0.3); }
  if (pv) return;
  const now = AC.currentTime, ahead = now + 0.35;
  const racing = mode === 'ski' && !!(sk.comp && sk.comp.count <= 0 && !sk.comp.done);
  const mood = racing ? 'race' : 'calm';
  if (mood !== mus.mood) {
    mus.mood = mood;
    mus.calm.gain.setTargetAtTime(mood === 'calm' ? 0.9 : 0, now, 0.8);
    mus.race.gain.setTargetAtTime(mood === 'race' ? 0.9 : 0, now, 0.5);
    if (mood === 'race') { mus.raceT = Math.max(mus.raceT, now + 0.05); }
    else mus.calmT = Math.max(mus.calmT, now + 0.05);
  }
  if (!musicOn) return;
  // Etter en pause (fanen skjult) hopper vi fram i stedet for å spille alt på en gang
  if (mus.calmT < now) mus.calmT = now + 0.05; if (mus.raceT < now) mus.raceT = now + 0.05;
  // Rolig: 72 slag i minuttet, en akkord per to takter og en spredt melodi gjennom ekkoet
  if (mood === 'calm') {
    const beat = 60 / 72;
    while (mus.calmT < ahead) {
      const st = mus.calmStep, t = mus.calmT, ch = CHORDS[Math.floor(st / 8) % 4];
      if (st % 8 === 0) for (const n of ch) { note(mus.calm, mtof(n), t, beat * 8.2, 'triangle', 0.018, 1.4, 2.2); note(mus.calm, mtof(n - 12), t, beat * 8.2, 'sine', 0.014, 1.6, 2.4); }
      if (Math.random() < 0.38) { const n = PENTA[Math.floor(Math.random() * PENTA.length)]; note(mus.echo, mtof(n), t, beat * 1.6, 'sine', 0.03, 0.02, 1.2); note(mus.calm, mtof(n), t, beat * 1.6, 'sine', 0.02, 0.02, 1.2); }
      mus.calmT += beat; mus.calmStep++;
    }
  } else {
    // Renn: 124 slag i minuttet med stortromme, hi-hat, bass i åttendedeler og arpeggio i sekstendedeler
    const s16 = 60 / 124 / 4;
    while (mus.raceT < ahead) {
      const st = mus.raceStep, t = mus.raceT, ch = CHORDS[Math.floor(st / 32) % 4];
      if (st % 4 === 0) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14); g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22); o.connect(g).connect(mus.race); o.start(t); o.stop(t + 0.25); }
      if (st % 2 === 0) { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = 7000; g.gain.setValueAtTime(st % 4 === 2 ? 0.05 : 0.025, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); s.connect(f).connect(g).connect(mus.race); s.start(t, Math.random()); s.stop(t + 0.06); }
      if (st % 8 === 4) { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = 1800; g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14); s.connect(f).connect(g).connect(mus.race); s.start(t, Math.random()); s.stop(t + 0.16); }
      if (st % 2 === 0) { const lpf = AC.createBiquadFilter(); lpf.type = 'lowpass'; lpf.frequency.value = 520; lpf.connect(mus.race); note(lpf, mtof(ch[0] - 24 + (st % 8 === 6 ? 12 : 0)), t, s16 * 1.8, 'sawtooth', 0.05, 0.005, 0.08); }
      { const arp = [ch[0], ch[1], ch[2], ch[1] + 12, ch[2] + 12, ch[1] + 12, ch[2], ch[1]][st % 8]; note(mus.race, mtof(arp + 12), t, s16 * 0.9, 'square', 0.012, 0.004, 0.05); }
      mus.raceT += s16; mus.raceStep++;
    }
  }
}

/* ---------- Låtene til Pivan ---------- */
// Åtte låter av Pivan ligger som egne filer (music/<id>.mp3) og spilles i tilfeldig rekkefølge når musikken er på.
// Lydnivået jevnes ut mellom låtene (gain), og N hopper til neste. Først prøves vanlig avspilling (strømmer fila). Nekter
// nettleseren det, hentes og dekodes låta her i stedet. Går ikke det heller, tar den innebygde musikken over.
const ARTIST = 'Pivan';
const TRACKS = [
  ['305baby', '305 Baby', 0.39], ['shawty', 'Shawty', 0.49], ['ibiza', 'Ibiza', 0.57], ['hennessy', 'Hennessy', 0.72],
  ['ctrl', 'CTRL', 0.98], ['canon', 'Canon', 0.59], ['artic', 'Artic', 0.4], ['afterparty', 'Afterparty', 0.58],
].map(([id, name, gain]) => ({ id, name, gain }));
const MSRC_KEY = 'stomp-music-src', MVOL_KEY = 'stomp-music-vol';
let musicSrc = (() => { try { return localStorage.getItem(MSRC_KEY) === 'synth' ? 'synth' : 'pivan'; } catch (e) { return 'pivan'; } })();
let musicVol = (() => { try { const v = parseFloat(localStorage.getItem(MVOL_KEY)); return Number.isFinite(v) ? clamp(v, 0, 1) : 0.6; } catch (e) { return 0.6; } })();
// mode: 'el' = lydelement som strømmer fila, 'buf' = hentet og dekodet i WebAudio
const radio = { el: null, mode: 'el', order: [], i: -1, bad: 0, ok: false, broken: false, cur: null, want: false, fade: 1,
  buf: null, src: null, g: null, t0: 0, off: 0, playing: false, tok: 0, retryT: 0, npKey: '' };
function setMusicSrc(s) { musicSrc = s === 'synth' ? 'synth' : 'pivan'; try { localStorage.setItem(MSRC_KEY, musicSrc); } catch (e) { /* valgfritt */ } radioSync(); }
function setMusicVol(v) { musicVol = clamp(v, 0, 1); try { localStorage.setItem(MVOL_KEY, String(musicVol)); } catch (e) { /* valgfritt */ } radioVolume(); if (mus && AC) mus.out.gain.setTargetAtTime(musicOn && !radioActive() ? synthVol() : 0, AC.currentTime, 0.1); }
// Den innebygde musikken følger også volumet (0,6 er det vanlige nivået)
const synthVol = () => clamp(musicVol / 0.6, 0, 1.6);
const radioActive = () => musicSrc === 'pivan' && !radio.broken;
const radioWanted = () => radioActive() && musicOn && soundOn && !document.hidden;
function radioVolume() {
  if (!radio.cur) return;
  const v = clamp(musicVol * radio.cur.gain * radio.fade * (radio.boost || 1), 0, 1);
  if (radio.el) radio.el.volume = v;
  if (radio.g) radio.g.gain.value = v;
}
function radioShuffle() {
  const last = radio.cur, o = TRACKS.slice();
  for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
  // Samme låt to ganger på rad blir det ikke
  if (last && o[0] === last) o.push(o.shift());
  radio.order = o; radio.i = -1;
}
function radioInit() {
  if (radio.el) return;
  const el = radio.el = new Audio(); el.preload = 'auto';
  el.addEventListener('ended', () => { if (radio.mode === 'el') radioNext(); });
  el.addEventListener('playing', () => { radio.ok = true; radio.bad = 0; });
  el.addEventListener('error', () => {
    if (radio.mode !== 'el') return;
    // Får ikke lydelementet spille fila i det hele tatt, hentes og dekodes låtene selv i stedet
    if (!radio.ok) { radio.mode = 'buf'; radio.bad = 0; radioLoad(); return; }
    if (++radio.bad >= 3) { radio.broken = true; return; }
    radioNext(false);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) radioPause(); else if (radioWanted()) { radio.want = true; radioPlay(); } });
}
// Henter og dekoder låta (reserven når lydelementet ikke får lov)
function radioBufLoad(T) {
  const tok = ++radio.tok; radioBufStop(); radio.buf = null; radio.off = 0;
  fetch('music/' + T.id + '.mp3').then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); })
    .then(ab => new Promise((res, rej) => AC.decodeAudioData(ab, res, rej)))
    .then(buf => { if (tok !== radio.tok) return; radio.buf = buf; radio.ok = true; radio.bad = 0; if (radio.want) radioBufStart(); })
    .catch(() => { if (tok !== radio.tok) return; if (++radio.bad >= 3) { radio.broken = true; return; } radioNext(false); });
}
function radioBufStart() {
  if (!radio.buf || radio.playing || !AC) return;
  if (!radio.g) { radio.g = AC.createGain(); radio.g.connect(AC.destination); }
  const s = AC.createBufferSource(), off = radio.off >= radio.buf.duration - 0.05 ? 0 : radio.off;
  s.buffer = radio.buf; s.connect(radio.g);
  s.onended = () => { if (radio.src === s && radio.playing) { radio.playing = false; radio.src = null; radioNext(); } };
  s.start(0, off); radio.src = s; radio.t0 = AC.currentTime - off; radio.playing = true; radioVolume();
}
function radioBufStop() {
  const s = radio.src; if (!s) return;
  radio.off = AC.currentTime - radio.t0; radio.playing = false; radio.src = null;
  try { s.stop(); } catch (e) { /* allerede stoppet */ }
}
function radioPlay() { if (radio.mode === 'buf') radioBufStart(); else if (radio.el && radio.cur) radio.el.play().catch(() => {}); }
function radioPause() { if (radio.mode === 'buf') radioBufStop(); else if (radio.el) radio.el.pause(); }
const radioPaused = () => radio.mode === 'buf' ? !radio.playing : !radio.el || radio.el.paused;
// Laster låta som står for tur, og spiller den hvis musikken skal gå nå
function radioLoad() {
  radio.fade = 1;
  if (radio.mode === 'buf') { radio.el.pause(); radioBufLoad(radio.cur); }
  else { radio.el.src = 'music/' + radio.cur.id + '.mp3'; if (radio.want) radioPlay(); }
  radioVolume();
}
function radioNext(show = true) {
  radioInit();
  if (radio.i + 1 >= radio.order.length) radioShuffle();
  radio.i++; radio.cur = radio.order[radio.i];
  radioLoad();
  if (show) nowPlaying();
}
// Slår du av lyd eller musikk, stopper låten med en gang (den starter igjen i neste lydramme)
function radioSync() { if (radio.el && !radioWanted()) { radio.want = false; radioPause(); } }
function musicSkip() { if (!radioActive() || !soundOn) return false; if (!musicOn) setMusic(true); radioNext(); return true; }

/* ---------- Musikklinja ---------- */
// Nede til venstre: hvilken låt som spilles, med pause og neste. På ski står den fast. Ellers vises den noen sekunder når en låt starter.
const NP_ICON = {
  pause: '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 1h3v10H2zM7 1h3v10H7z" fill="currentColor"/></svg>',
  play: '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 1l8 5-8 5z" fill="currentColor"/></svg>',
  next: '<svg width="14" height="12" viewBox="0 0 14 12" aria-hidden="true"><path d="M1 1l7 5-7 5zM10 1h3v10h-3z" fill="currentColor"/></svg>',
};
function npEl() {
  let b = document.getElementById('np');
  if (!b) {
    b = document.createElement('div'); b.id = 'np'; b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'Music');
    b.innerHTML = '<span class="np-note" aria-hidden="true">♪</span><span class="np-t"></span><button type="button" id="np-pp"></button><button type="button" id="np-nx" title="Next track (N)" aria-label="Next track"></button>' + (typeof hideBtn === 'function' ? hideBtn('music', 'the music player') : '');
    // Ved siden av dialogene, så de legger seg over den
    const md = document.getElementById('modal'); (md && md.parentNode || document.body).appendChild(b);
    const back = () => { if (typeof canvas !== 'undefined' && canvas.focus) canvas.focus({ preventScroll: true }); };
    b.querySelector('#np-pp').addEventListener('click', e => { setMusic(!musicOn); e.currentTarget.blur(); back(); });
    b.querySelector('#np-nx').addEventListener('click', e => { musicSkip(); e.currentTarget.blur(); back(); });
    b.querySelector('#np-nx').innerHTML = NP_ICON.next + '<span class="kbd">N</span>';
  }
  return b;
}
function npRender() {
  const b = npEl(), pp = b.querySelector('#np-pp');
  b.querySelector('.np-t').innerHTML = radio.cur ? `<b>${esc(radio.cur.name)}</b> · ${ARTIST}` : `<b>${ARTIST}</b>`;
  pp.innerHTML = musicOn ? NP_ICON.pause : NP_ICON.play; pp.title = musicOn ? 'Pause the music' : 'Play music'; pp.setAttribute('aria-label', pp.title);
  b.classList.toggle('off', !musicOn);
}
function nowPlaying() {
  const b = npEl(); npRender();
  b.classList.add('on'); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('on'), 5000);
}
// Hver ramme: spill når lyd og musikk er på, ellers pause. Låtene trenger at du har trykket eller klikket i spillet først.
function radioUpdate() {
  const want = radioWanted();
  if (want && !radio.cur) { radioShuffle(); radio.want = true; radioNext(); }
  else if (want !== radio.want) { radio.want = want; if (want) { radioPlay(); nowPlaying(); } else radioPause(); }
  // Nettleseren kan nekte å starte lyden før du har klikket: prøv igjen med jevne mellomrom
  else if (want && radio.mode === 'el' && radio.el.paused && !radio.el.ended && AC.currentTime > radio.retryT) { radio.retryT = AC.currentTime + 1.5; radioPlay(); }
  npPin();
}
// På ski står musikklinja fast nede til venstre (ikke med delt skjerm), og tastehjelpen flytter seg opp over den
function npPin() {
  const pin = radioActive() && soundOn && mode === 'ski' && !(typeof p2On === 'function' && p2On()) && !!radio.cur;
  const key = (pin ? 'p' : '-') + (musicOn ? '1' : '0') + (radio.cur ? radio.cur.id : '');
  if (key === radio.npKey) return;
  radio.npKey = key;
  const b = npEl(); npRender(); b.classList.toggle('pin', pin);
  const hud = document.getElementById('skihud'); if (hud) hud.classList.toggle('has-np', pin);
}
