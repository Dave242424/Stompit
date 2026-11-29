// Send it hele veien: kjør Stomp Park på fjellet (venstre linje, uten taster) med Send it på hele tida.
// Farten ved hver hoppkant mot det hoppet er bygd for, og om landingene er rene.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8766', PAGE = process.env.PAGE || 'test-dev.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'low'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + '/' + PAGE); await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  for (const X of [11, 13, -11]) {
    const r = await p.evaluate(async X => {
      await startMountain('park'); sk.hold = false;
      const P = MTN.built.slopes.park, a = slopeFrame(P, 4, X);
      placeSkier(a.x, a.z, Math.atan2(a.tx, a.tz)); sk.hold = false; flowState();
      let hint = 0; const projS = q => { let best = 1e9, bd = 0; for (let k = Math.max(0, hint - 40); k < Math.min(P.samples.length, hint + 40); k++) { const S = P.samples[k], d = (S.x - q.x) ** 2 + (S.z - q.z) ** 2; if (d < best) { best = d; bd = S.d; hint = k; } } return bd; };
      const kicks = G.park.filter(o => o.type === 'kickP'), seen = new Set(), log = []; let t0 = null;
      for (let i = 0; i < 60 * 90; i++) {
        sk.flow.send = 9; sk.flow.hype = 0.9;
        keys.clear();
        if (sk.ground && sk.vel.length() > 2) { const T = slopeFrame(P, Math.min(P.len2 - 1, projS(sk.pos) + 25), X), e = Math.atan2(T.x - sk.pos.x, T.z - sk.pos.z) - Math.atan2(sk.vel.x, sk.vel.z), er = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(er) > 0.04) keys.add(er > 0 ? 'KeyA' : 'KeyD'); }
        const g0 = sk.ground; skiFrame(1 / 60);
        for (const o of kicks) { const u = (sk.pos.x - o.x) * o.dx + (sk.pos.z - o.z) * o.dz, v = (sk.pos.x - o.x) * o.px + (sk.pos.z - o.z) * o.pz; if (!seen.has(o) && u >= 0 && Math.abs(v) < 4) { seen.add(o); const d = Math.round(sk.vel.length() * 3.6 - o.vIn * 3.6); log.push(Math.round(o.vIn * 3.6) + (d >= 0 ? '+' : '') + d); } }
        if (g0 && !sk.ground) t0 = i;
        if (t0 != null && sk.ground && !g0) { if ((i - t0) / 60 > 0.6) log.push((sk.landTag ? sk.landTag.txt : '?') + ' ' + ((i - t0) / 60).toFixed(1) + ' s'); t0 = null; }
        if (sk.crash > 0) { log.push('FALL ' + sk.msg); break; }
        if (projS(sk.pos) > P.len2 - 30) break;
      }
      return 'lane ' + X + ': ' + log.join(' · ');
    }, X);
    console.log(r);
  }
  console.log('feil:', errs.length ? errs.join(' | ') : 'ingen');
  await b.close();
})();
