// Lager lydene fra game/js/sfxsynth.js og game/js/zzfx.js som WAV-filer (shots/sfx) og skriver nivå, lengde og hvor mye energi som ligger i hvert frekvensbånd
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../game/js/sfxsynth.js'), 'utf8');
const M = new Function(src + '; return { synClank, synGrind, synLand };')();
const sr = 44100, out = path.join(__dirname, '../shots/sfx');
const wav = (name, d) => { const b = Buffer.alloc(44 + d.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + d.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(d.length * 2, 40); for (let i = 0; i < d.length; i++) b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(d[i] * 32767))), 44 + i * 2); fs.writeFileSync(path.join(out, name + '.wav'), b); };
const info = (name, d) => { let pk = 0, s = 0; for (const v of d) { pk = Math.max(pk, Math.abs(v)); s += v * v; }
  // Tid til lyden er 40 dB under toppen (glattet)
  let t40 = 0; const w = Math.round(sr * 0.005); for (let i = 0; i + w < d.length; i += w) { let m = 0; for (let j = 0; j < w; j++) m = Math.max(m, Math.abs(d[i + j])); if (m > pk * 0.01) t40 = (i + w) / sr; }
  console.log(name.padEnd(14), 'lengde', (d.length / sr).toFixed(2), 's  topp', pk.toFixed(2), ' rms', Math.sqrt(s / d.length).toFixed(3), ' hørbar', t40.toFixed(2), 's'); };
const t0 = Date.now();
for (let k = 0; k < 3; k++) {
  const nm = ['stål', 'plast', 'tre'][k];
  const c = M.synClank(sr, k, false), p = M.synClank(sr, k, true), g = M.synGrind(sr, k), l = M.synLand(sr, k);
  wav('klikk-' + nm, c); wav('pop-' + nm, p); wav('skrap-' + nm, g); wav('land-' + ['preppa', 'pudder', 'is'][k], l);
  info('klikk-' + nm, c); info('pop-' + nm, p); info('skrap-' + nm, g); info('land-' + ['preppa', 'pudder', 'is'][k], l);
  // Løkka: hopper den når den starter på nytt? (forskjellen mellom siste og første sample mot typisk forskjell mellom naboer)
  let dd = 0; for (let i = 1; i < g.length; i++) dd += Math.abs(g[i] - g[i - 1]); console.log('   løkkeskjøt', Math.abs(g[0] - g[g.length - 1]).toFixed(3), 'mot snitt', (dd / g.length).toFixed(3));
}
// ZzFX-lydene (heisen og utstyret), slik de spilles i sfx() i audio.js: flere lag med egen styrke og forsinkelse
const Z = new Function(fs.readFileSync(path.join(__dirname, '../game/js/zzfx.js'), 'utf8') + '; return { zzfxBuild, ZZ_SOUNDS };')();
const mix = (layers) => { const n = Math.max(...layers.map(([d, , at]) => Math.round(at * sr) + d.length)), o = new Float32Array(n);
  for (const [d, v, at] of layers) { const a = Math.round(at * sr); for (let i = 0; i < d.length; i++) o[a + i] += d[i] * v; } return o; };
for (const k of Object.keys(Z.ZZ_SOUNDS)) { const d = Z.zzfxBuild(sr, ...Z.ZZ_SOUNDS[k]); wav('zzfx-' + k, d); info('zzfx-' + k, d); }
const zb = k => Z.zzfxBuild(sr, ...Z.ZZ_SOUNDS[k]);
for (const [nm, layers] of [['heis-pa', [[zb('liftOn'), 0.45, 0], [zb('liftBar'), 0.18, 0.45]]], ['heis-av', [[zb('liftBar'), 0.15, 0], [zb('liftOff'), 0.28, 0.12]]], ['utstyr', [[zb('gear'), 0.3, 0]]]]) {
  const d = mix(layers); wav(nm, d); info(nm, d);
}
console.log('tid', Date.now() - t0, 'ms');
