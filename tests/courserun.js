// Hele slopestyle-løypa fra start til mål i én linje (x), uten taster: farten ved hver hoppkant mot planen, og hver landing.
// node tests/courserun.js <preset-id | mountain> <x>
const { chromium } = require('playwright');
const which = process.argv[2] || 'stompcourse', X = +(process.argv[3] || 11);
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'low'); } catch (e) { } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/' + (process.env.PAGE || 'test.html'));
  await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  const r = await p.evaluate(async ([which, X, process_debug]) => {
    if (which === 'mountain') await startMountain('park'); else await startPreset(which);
    if (sk.comp) sk.comp.count = 0; sk.hold = false; window.frame = () => {};
    const P = sk.comp ? sk.comp.P : MTN.built.slopes.park, a = slopeFrame(P, 4, X);
    let hint = 0;
    const projS = (P, q) => { let best = 1e9, bd = 0; for (let k = Math.max(0, hint - 40); k < Math.min(P.samples.length, hint + 40); k++) { const S = P.samples[k], d = (S.x - q.x) ** 2 + (S.z - q.z) ** 2; if (d < best) { best = d; bd = S.d; hint = k; } } return bd; };
    placeSkier(a.x, a.z, Math.atan2(a.tx, a.tz)); sk.hold = false;
    const kicks = G.park.filter(o => o.T.kind === 'kick' && o.vIn), seen = new Set(), log = [];
    let air = null;
    for (let i = 0; i < 60 * 90; i++) {
      // Hold linja: styr mot x = X (sideveis i løypa) med A/D
      const F = slopeFrame(P, Math.max(0, projS(P, sk.pos)), 0), lat = (sk.pos.x - F.x) * F.nx + (sk.pos.z - F.z) * F.nz;
      // Styr mot et punkt 25 m foran på linja: vinkelfeilen mellom fartsretningen og retningen dit avgjør A eller D
      keys.clear();
      if (sk.ground && sk.vel.length() > 2) {
        const T = slopeFrame(P, Math.min(P.len2 - 1, projS(P, sk.pos) + 25), X), want = Math.atan2(T.x - sk.pos.x, T.z - sk.pos.z), have = Math.atan2(sk.vel.x, sk.vel.z);
        const e = Math.atan2(Math.sin(want - have), Math.cos(want - have));
        if (Math.abs(e) > 0.04) keys.add(e > 0 ? 'KeyA' : 'KeyD');
      }
      const g0 = sk.ground; skiFrame(1 / 60);
      for (const o of kicks) { const u = (sk.pos.x - o.x) * o.dx + (sk.pos.z - o.z) * o.dz, v = (sk.pos.x - o.x) * o.px + (sk.pos.z - o.z) * o.pz; if (!seen.has(o) && u >= 0 && Math.abs(v) < 4) { seen.add(o); log.push({ hopp: Math.round(o.z), plan: Math.round(o.vIn * 3.6), fart: Math.round(sk.vel.length() * 3.6), lat: +v.toFixed(1) }); } }
      if (g0 && !sk.ground) air = { t0: i };
      if (air && sk.ground && !g0) { const L = log[log.length - 1]; if (L && !L.land && (i - air.t0) / 60 > 0.6) { L.luft = +((i - air.t0) / 60).toFixed(2); L.land = sk.landTag ? sk.landTag.txt : '?'; } air = null; }
      if (i % 30 === 0 && process_debug) log.push({ t: +(i / 60).toFixed(1), s: Math.round(projS(P, sk.pos)), lat: +lat.toFixed(1), kmt: Math.round(sk.vel.length() * 3.6), g: sk.ground, rail: !!sk.rail, psi: +((sk.psi - Math.atan2(F.tx, F.tz))).toFixed(2), msg: sk.msgT > 0 ? sk.msg : '' });
      if (sk.crash > 0) { log.push({ fall: sk.msg, z: Math.round(sk.pos.z) }); break; }
      if (projS(P, sk.pos) > P.len2 - 30) break;
    }
    return { log, s: Math.round(projS(P, sk.pos)), len: Math.round(P.len2) };
  }, [which, X, !!process.env.DEBUG]);
  for (const q of r.log) console.log(JSON.stringify(q));
  console.log('kom til', r.s, 'av', r.len, 'm', '· feil:', errs.length ? errs.slice(0, 4).join(' | ') : 'ingen'); await b.close();
})();
