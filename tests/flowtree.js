// Nesten-treff: kjør forbi ekte trær i skogen på fjellet med 0,3–1,5 m klaring, og like inntil (streif). Skriv hva flow fikk.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8766', PAGE = process.env.PAGE || 'test-dev.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'low'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await p.goto(BASE + '/' + PAGE); await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  const r = await p.evaluate(async () => {
    await startMountain('mid'); sk.hold = false;
    // Et tre i en helling der korridoren forbi (2,5 m på hver side, 30 m opp og 12 m ned) ikke har andre trær
    const tb = new Float32Array(64), tb2 = new Float32Array(64); let tree = null, tried = 0;
    const treesNear = (x0, z0, x1, z1) => { const L = []; const [i0, j0] = cellOf(x0, z0), [i1, j1] = cellOf(x1, z1);
      for (let a = Math.min(i0, i1) - 1; a <= Math.max(i0, i1) + 1; a++) for (let c = Math.min(j0, j1) - 1; c <= Math.max(j0, j1) + 1; c++) { if (a < 0 || c < 0 || a >= N || c >= N) continue; const n = cellTrees(a, c, tb2); for (let t = 0; t < n; t++) L.push([tb2[t * 4], tb2[t * 4 + 1]]); } return L; };
    for (let i = 60; i < N - 60 && !tree; i += 2) for (let j = 60; j < N - 60 && !tree; j += 2) {
      const c = cellTrees(i, j, tb); if (!c) continue;
      for (let t = 0; t < c && !tree; t++) {
        const tx = tb[t * 4], tz = tb[t * 4 + 1], R = 0.45 + tb[t * 4 + 2] * 0.35 + (tb[t * 4 + 3] >= 3 ? 0.5 : 0);
        const g = (hAt(tx, tz - 3) - hAt(tx, tz + 3)) / 6; if (g < 0.12 || g > 0.45) continue;
        tried++;
        const L = treesNear(tx - 4, tz - 32, tx + 5, tz + 14).filter(([x, z]) => !(x === tx && z === tz) && x > tx - 1 && x < tx + R + 4.5 && z > tz - 32 && z < tz + 14);
        if (L.length) continue;
        tree = { tx, tz, R, kind: tb[t * 4 + 3] };
      }
    }
    if (!tree) return 'fant ikke tre, prøvde ' + tried;
    const out = [];
    for (const off of [0.1, -0.1, -0.25]) {
      flowClear(); sk.crash = 0;
      const x0 = tree.tx + (tree.R + off), z0 = tree.tz - 25, sl = (hS(x0, z0 - 1) - hS(x0, z0 + 1)) / 2, n0 = Math.hypot(1, sl), v = 15;
      placeSkier(x0, z0, 0); sk.hold = false; sk.vel.set(0, -sl * v / n0, v / n0);
      const res = []; sk.brushT = 0; const fa = window.flowAdd; window.flowAdd = function (k, pts, label) { const r = fa.apply(this, arguments); if (r) res.push(k + ' ' + label + ' +' + r); return r; };
      let minD = 99;
      for (let i = 0; i < 60 * 4 && sk.pos.z < tree.tz + 12; i++) { keys.clear(); skiFrame(1 / 60); sk.pos.x = x0; minD = Math.min(minD, Math.hypot(sk.pos.x - tree.tx, sk.pos.z - tree.tz) - tree.R); if (sk.crash > 0) { res.push('FALL ' + sk.msg); break; } if (sk.brushT > 0.45 && !res.includes('streif')) res.push('streif'); }
      // Litt bremsing etterpå (ingen nye trær), så kjeden rekker å se at treet er bak deg
      for (let i = 0; i < 30 && sk.crash <= 0; i++) { sk.vel.multiplyScalar(0.9); skiFrame(1 / 60); }
      window.flowAdd = fa;
      out.push(`klaring ${off} m (min ${minD.toFixed(2)}): ${res.join(', ') || 'ingenting'}`);
    }
    return out.join('\n') + `\ntre R ${tree.R.toFixed(2)} ${TREE_NAMES[tree.kind]}`;
  });
  console.log(r); console.log('feil:', errs.length ? errs.join('\n') : 'ingen');
  await b.close();
})();
