// Snøen på Stomp Mountain i nye oppstarter: tilstanden i parken og snøen utenfor løypene. node tests/snowcheck.js [antall]
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8766', PAGE = process.env.PAGE || 'test-dev.html', N = +(process.argv[2] || 10);
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const one = async k => {
    const p = await b.newPage({ viewport: { width: 640, height: 360 } });
    await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'low'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
    await p.goto(BASE + '/' + PAGE); await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
    const r = await p.evaluate(async () => {
      await startMountain('park');
      const S = snowSt(), conds = {}; for (const P of G.slopes) conds[P.cond] = (conds[P.cond] || 0) + 1;
      return `park ${MTN.built.slopes.park.cond} · alle løyper ${JSON.stringify(conds)} · snø fresh ${S.fresh.toFixed(1)} wet ${S.wet.toFixed(2)} ice ${S.ice.toFixed(2)} crust ${S.crust.toFixed(2)} wind ${S.wind.toFixed(2)} · utenfor ${offCond(-2400, 900)}`;
    });
    await p.close(); console.log('#' + k, r);
  };
  for (let k = 0; k < N; k += 2) await Promise.all([one(k), k + 1 < N ? one(k + 1) : null]);
  await b.close();
})();
