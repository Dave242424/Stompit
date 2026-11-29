// Stomp Mountain som en løypeingeniør: dump løyper (etter forming), heismaster, fartsmåler og skogsløype til tools/eng_<tag>.json
// node eng370.js <tag> [uten]   ("uten" slår av formingen, for å sammenligne)
const { chromium } = require('playwright');
const fs = require('fs');
const tag = process.argv[2] || 'ny', off = process.argv[3] === 'uten';
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 800, height: 450 } });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'low'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message + ' | ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.goto((process.env.BASE || 'http://127.0.0.1:8766') + '/' + (process.env.PAGE || 'test-dev.html'));
  await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  const d = await p.evaluate(async off => {
    if (off) window.mtnGrade = () => {};
    const t0 = performance.now(); await startMountain('mid'); const tid = performance.now() - t0;
    const B = MTN.built, out = { tid: Math.round(tid), pistes: [], lifts: [], trap: null, glades: [] };
    for (const [k, P] of Object.entries(B.slopes)) {
      const S = [], tilt = [], prof = [];
      for (let s = 0; s <= P.len2; s += 6) {
        const F = slopeFrame(P, s, 0), h = P.width * 0.4, L = hAt(F.x + F.nx * h, F.z + F.nz * h), R = hAt(F.x - F.nx * h, F.z - F.nz * h);
        S.push([Math.round(F.x), Math.round(F.z), +hAt(F.x, F.z).toFixed(2)]); tilt.push((L - R) / (2 * h));
      }
      for (let i = 1; i < S.length - 1; i++) prof.push(Math.abs(S[i + 1][2] - 2 * S[i][2] + S[i - 1][2]));
      const at = tilt.map(Math.abs).sort((a, b) => a - b), pr = prof.slice().sort((a, b) => a - b);
      out.pistes.push({ k, name: P.name, diff: DIFF[P.diff].key, maxG: +P.maxG.toFixed(3), len: Math.round(P.len2), w: P.width, lit: P.lit, cannons: P.cannons,
        tiltMean: +(at.reduce((a, b) => a + b, 0) / at.length).toFixed(3), tiltP90: +at[Math.floor(at.length * 0.9)].toFixed(3), tiltMax: +at[at.length - 1].toFixed(3),
        bumpP90: +pr[Math.floor(pr.length * 0.9)].toFixed(3), bumpMax: +pr[pr.length - 1].toFixed(3), S });
    }
    for (const L of G.lifts) out.lifts.push({ name: L.name, type: L.type, a: [L.a.x, L.a.z], b: [L.b.x, L.b.z], side: LIFT_TYPES[L.type].side, towers: L.type === 'carpet' ? [] : L.path.slice(1, -1).map(q => [Math.round(q.x), Math.round(q.z)]) });
    if (B.trap) out.trap = { piste: B.trap.P.name, s: Math.round(B.trap.s), x: Math.round(B.trap.x), z: Math.round(B.trap.z), w: B.trap.w };
    for (const [name, w, a] of MTN.glades) {
      let inn = 0, ni = 0, ut = 0, nu = 0;
      for (let q = 0; q < a.length; q += 2) { const [ci, cj] = cellOf(a[q], a[q + 1]); inn += FOREST[ci * N + cj]; ni++; const [ci2, cj2] = cellOf(a[q] + 90, a[q + 1]); ut += FOREST[ci2 * N + cj2]; nu++; }
      out.glades.push({ name, inn: +(inn / ni).toFixed(1), ut: +(ut / nu).toFixed(1) });
    }
    return out;
  }, off);
  fs.writeFileSync(`tools/eng_${tag}.json`, JSON.stringify(d));
  console.log('bygd på', d.tid, 'ms', off ? '(uten forming)' : '');
  console.log('løype'.padEnd(22), 'farge', 'maxG ', 'lengde', 'tilt snitt/p90/maks', ' humper p90/maks', 'lys kan');
  for (const q of d.pistes) console.log(q.name.padEnd(22), q.diff.padEnd(5), String(q.maxG).padEnd(5), String(q.len).padEnd(6), `${q.tiltMean}/${q.tiltP90}/${q.tiltMax}`.padEnd(20), `${q.bumpP90}/${q.bumpMax}`.padEnd(16), q.lit ? 'L' : '-', q.cannons ? 'K' : '-');
  console.log('fartsmåler', JSON.stringify(d.trap)); console.log('skogsløype', JSON.stringify(d.glades));
  console.log('feil:', errs.length ? errs.slice(0, 6).join('\n') : 'ingen'); await b.close();
})();
