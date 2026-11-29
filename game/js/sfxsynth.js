/* ================= Lyder laget som bølgeformer: rail, skraping og landing ================= */
// Lages én gang når lyden slås på, som korte lydbuffere. Funksjonene gir bare tall (Float32Array) ut fra en
// samplingsfrekvens, så de kan lages og måles utenfor nettleseren også (tests/sfxrender.js).
// Typen er som railKind: 0 stål (rails og rør av stål), 1 plast (bokser og plastrør), 2 tre (stokken).
function synRng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
// To-polet resonator: et filter som klinger på frekvensen f med båndbredden bw (Hz)
function synRes(x, sr, f, bw) {
  const r = Math.exp(-Math.PI * bw / sr), c = 2 * r * Math.cos(2 * Math.PI * f / sr), r2 = r * r, y = new Float32Array(x.length);
  let y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i] + c * y1 - r2 * y2; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
const synRms = y => { let s = 0; for (let i = 0; i < y.length; i++) s += y[i] * y[i]; return Math.sqrt(s / Math.max(1, y.length)) || 1; };
function synNorm(y, peak) { let m = 0; for (let i = 0; i < y.length; i++) m = Math.max(m, Math.abs(y[i])); if (m > 0) for (let i = 0; i < y.length; i++) y[i] *= peak / m; return y; }
// Legger en lyd (sum av resonatorer) oppå y: [frekvens, båndbredde, vekt], vektet etter RMS så vektene er de som høres
function synBank(y, x, sr, bank, level) {
  const parts = bank.map(([f, bw, a]) => { const r = synRes(x, sr, f, bw); return [r, a / synRms(r)]; });
  let tot = new Float32Array(y.length); for (const [r, a] of parts) for (let i = 0; i < y.length; i++) tot[i] += r[i] * a;
  const k = level / synRms(tot); for (let i = 0; i < y.length; i++) y[i] += tot[i] * k;
}

// Skiene låser seg på railen: et skarpt metallklikk og klang fra røret (stål), et dumpt klakk (plast), et tørt knakk (tre),
// og et dunk av vekten som lander. Stålrøret klinger som en fri bjelke (egenfrekvenser 1 : 2,76 : 5,40 : 8,93).
function synClank(sr, kind, pop) {
  const R = synRng(11 + kind * 7 + (pop ? 3 : 0)), len = kind === 0 ? (pop ? 0.6 : 1.1) : 0.35, n = Math.round(sr * len), y = new Float32Array(n);
  const f0 = pop ? 1180 : 780;
  const modes = kind === 0 ? [[f0, 0.45, 1], [f0 * 2.76, 0.3, 0.72], [f0 * 5.4, 0.2, 0.5], [f0 * 8.93, 0.12, 0.32], [f0 * 13.3, 0.06, 0.2], [f0 * 1.07, 0.38, 0.45]]
    : kind === 1 ? [[230, 0.05, 1], [410, 0.04, 0.6], [770, 0.025, 0.35], [1450, 0.015, 0.2]]
    : [[170, 0.045, 1], [330, 0.035, 0.7], [560, 0.025, 0.45], [1050, 0.015, 0.25]];
  for (const [f, tau, a] of modes) {
    const ph = R() * 6.283, ff = f * (1 + (R() - 0.5) * 0.006), w = 2 * Math.PI * ff / sr, nn = Math.min(n, Math.round(sr * tau * 7));
    for (let i = 0; i < nn; i++) y[i] += a * (kind === 0 ? 2.4 : 1.4) * Math.exp(-i / (sr * tau)) * Math.sin(w * i + ph);
  }
  // Selve klikket: et kort, lyst smell (stål) eller et mykere smell (plast og tre)
  const nc = Math.round(sr * (kind === 0 ? 0.004 : 0.007)), click = new Float32Array(n);
  for (let i = 0; i < nc; i++) click[i] = (R() * 2 - 1) * (1 - i / nc);
  synBank(y, click, sr, kind === 0 ? [[6200, 2500, 1], [9500, 3000, 0.7]] : kind === 1 ? [[1800, 1500, 1]] : [[1300, 1200, 1], [2600, 1500, 0.5]], kind === 0 ? 0.55 : 0.4);
  // Dunket: vekten og skiene som treffer (lav tone som faller). Ikke når du popper av.
  if (!pop) { let ph = 0; for (let i = 0; i < Math.round(sr * 0.14); i++) { const t = i / sr, f = 150 - 75 * Math.min(1, t / 0.08); ph += 2 * Math.PI * f / sr; y[i] += 1.1 * Math.exp(-t / 0.035) * Math.sin(ph); } }
  // Myk start (1 ms) og myk slutt (80 ms), så ingen knepp
  for (let i = 0; i < Math.round(sr * 0.001); i++) y[i] *= i / (sr * 0.001);
  const tail = Math.round(sr * 0.08); for (let i = 0; i < tail; i++) y[n - 1 - i] *= i / tail;
  return synNorm(y, 0.9);
}

// Skiene som sklir på railen, som en løkke (sømløs). Stål: metallisk siling (resonanser i røret) med små hakk over
// sveiser og riper. Plast: et mykere, dypere skrap. Tre: grovt og ujevnt, med knaking.
function synGrind(sr, kind, sec = 2) {
  const R = synRng(31 + kind * 5), n = Math.round(sr * sec), x = new Float32Array(n);
  // Kontakten: støy med ujevn styrke (ruheten i flaten)
  let env = 1, envT = 1;
  for (let i = 0; i < n; i++) { if (i % 96 === 0) envT = 0.45 + R() * 1.1; env += (envT - env) * 0.01; x[i] = (R() * 2 - 1) * env; }
  // Små støt der kantene hakker over noe
  const hits = Math.round(sec * (kind === 0 ? 45 : kind === 1 ? 18 : 60));
  for (let k = 0; k < hits; k++) { const i0 = Math.floor(R() * (n - 80)), a = 2 + R() * 5; for (let j = 0; j < 80; j++) x[i0 + j] += a * Math.exp(-j / 9) * (R() * 2 - 1); }
  const y = new Float32Array(n);
  if (kind === 0) {
    // Stål: smale resonanser som synger, og litt bredt sus under
    synBank(y, x, sr, [[1240, 35, 1], [2470, 45, 0.85], [3890, 60, 0.75], [5420, 90, 0.55], [7700, 160, 0.4], [10300, 260, 0.25]], 1);
    synBank(y, x, sr, [[3200, 3500, 1]], 0.45);
    synBank(y, x, sr, [[420, 180, 1]], 0.3);
  } else if (kind === 1) {
    synBank(y, x, sr, [[620, 260, 1], [1150, 380, 0.7], [1900, 600, 0.4]], 1);
    synBank(y, x, sr, [[3600, 3000, 1]], 0.25);
  } else {
    synBank(y, x, sr, [[290, 160, 1], [640, 280, 0.7], [1300, 500, 0.45], [2600, 1400, 0.3]], 1);
  }
  // Sømløs løkke: de siste 80 ms blandes inn i starten, og løkka slutter der blandingen begynte
  const xf = Math.round(sr * 0.08);
  for (let i = 0; i < xf; i++) { const w = i / xf; y[i] = y[i] * w + y[n - xf + i] * (1 - w); }
  return synNorm(y.slice(0, n - xf), 0.7);
}

// Landingen på snø: et dunk i kroppen, skiene som slår ned (halen og så tuppen), og snøen som knaser (mange små korn).
// 0 preppa løype (knas), 1 pudder (mykt og dumpt), 2 is (hardt og skarpt).
function synLand(sr, type) {
  const R = synRng(51 + type * 13), n = Math.round(sr * 0.55), y = new Float32Array(n);
  // Dunket
  { let ph = 0; const nn = Math.round(sr * 0.32); for (let i = 0; i < nn; i++) { const t = i / sr, f = 98 - 52 * Math.min(1, t / 0.14); ph += 2 * Math.PI * f / sr; y[i] += (type === 1 ? 0.75 : 1) * Math.exp(-t / (type === 1 ? 0.09 : 0.065)) * Math.sin(ph); } }
  // Skiene som slår ned: to korte smell med litt klang i skia
  if (type !== 1) {
    const sl = new Float32Array(n);
    for (const [t0, a] of [[0.002, 1], [0.017, 0.65]]) { const i0 = Math.round(t0 * sr); for (let j = 0; j < Math.round(sr * 0.006); j++) sl[i0 + j] += a * (R() * 2 - 1) * (1 - j / (sr * 0.006)); }
    synBank(y, sl, sr, type === 2 ? [[2400, 900, 1], [5200, 1800, 0.7]] : [[1500, 700, 1], [3100, 1400, 0.6]], type === 2 ? 0.5 : 0.36);
  }
  // Snøen: korn på 1–3 ms, tettest i starten og glissent mot slutten
  const grains = type === 1 ? 110 : type === 2 ? 120 : 340, dur = type === 1 ? 0.4 : type === 2 ? 0.2 : 0.32, gn = new Float32Array(n);
  for (let k = 0; k < grains; k++) {
    const t0 = dur * Math.pow(R(), 1.7), i0 = Math.round(t0 * sr), L = Math.round(sr * (0.001 + R() * 0.002)), a = (0.35 + R() * 0.65) * Math.exp(-t0 / (dur * 0.42));
    for (let j = 0; j < L && i0 + j < n; j++) gn[i0 + j] += a * (R() * 2 - 1) * Math.sin(Math.PI * j / L);
  }
  synBank(y, gn, sr, type === 1 ? [[320, 380, 1], [760, 700, 0.45]] : type === 2 ? [[4300, 2000, 1], [7400, 2600, 0.6], [2200, 1200, 0.4]] : [[1900, 1300, 1], [3500, 1900, 0.85], [5800, 2600, 0.4], [900, 600, 0.35]], type === 1 ? 0.42 : 0.34);
  // Pudder: et mykt sus som skyves unna i tillegg
  if (type === 1) { const w = new Float32Array(n); for (let i = 0; i < Math.round(sr * 0.45); i++) w[i] = (R() * 2 - 1) * Math.exp(-i / (sr * 0.12)); synBank(y, w, sr, [[260, 300, 1]], 0.3); }
  for (let i = 0; i < Math.round(sr * 0.001); i++) y[i] *= i / (sr * 0.001);
  // Slutten dempes helt ned
  const tail = Math.round(sr * 0.06); for (let i = 0; i < tail; i++) y[n - 1 - i] *= i / tail;
  return synNorm(y, 0.95);
}
// Alle bufferne til Web Audio (kalles fra initAudio). Lages én om gangen med litt pause imellom, så spillet ikke hakker.
const SYNB = { clank: [], pop: [], grind: [], land: [], ok: false };
function synBuild(ac) {
  const sr = ac.sampleRate, mk = d => { const b = ac.createBuffer(1, d.length, sr); b.getChannelData(0).set(d); return b; };
  // Det som brukes mest først: landing på preppa snø og stålrailen. Hver lyd tas i bruk så snart den er laget.
  const jobs = [], J = (key, k, f) => jobs.push(() => { SYNB[key][k] = mk(f()); });
  J('land', 0, () => synLand(sr, 0)); J('clank', 0, () => synClank(sr, 0, false)); J('grind', 0, () => synGrind(sr, 0)); J('pop', 0, () => synClank(sr, 0, true));
  J('land', 1, () => synLand(sr, 1)); J('land', 2, () => synLand(sr, 2));
  for (const k of [1, 2]) { J('clank', k, () => synClank(sr, k, false)); J('pop', k, () => synClank(sr, k, true)); J('grind', k, () => synGrind(sr, k)); }
  const next = () => { const j = jobs.shift(); if (!j) { SYNB.ok = true; return; } try { j(); } catch (e) { return; } setTimeout(next, 16); };
  setTimeout(next, 30);
}
