// Bilder av flow-HUD-en underveis i Stomp Park (venstre linje): kjede med rails, STOMPED, Send it og banket
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8766', PAGE = process.env.PAGE || 'test-dev.html', OUT = process.env.OUT || 'shots';
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) } });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'low'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await p.goto(BASE + '/' + PAGE); await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  await p.evaluate(async () => {
    await startMountain('park'); sk.hold = false;
    const P = MTN.built.slopes.park, X = 13, a = slopeFrame(P, 4, X);
    placeSkier(a.x, a.z, Math.atan2(a.tx, a.tz)); sk.hold = false;
    const SF = window.__sf = window.skiFrame; window.skiFrame = () => {};
    window.__raf = 0; (function f() { window.__raf++; requestAnimationFrame(f); })();
    let hint = 0; const projS = q => { let best = 1e9, bd = 0; for (let k = Math.max(0, hint - 40); k < Math.min(P.samples.length, hint + 40); k++) { const S = P.samples[k], d = (S.x - q.x) ** 2 + (S.z - q.z) ** 2; if (d < best) { best = d; bd = S.d; hint = k; } } return bd; };
    window.__run = (cond, max = 60 * 60) => { for (let i = 0; i < max; i++) {
      keys.clear();
      if (sk.ground && sk.vel.length() > 2) { const T = slopeFrame(P, Math.min(P.len2 - 1, projS(sk.pos) + 25), X), e = Math.atan2(T.x - sk.pos.x, T.z - sk.pos.z) - Math.atan2(sk.vel.x, sk.vel.z), er = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(er) > 0.04) keys.add(er > 0 ? 'KeyA' : 'KeyD'); }
      if (!sk.ground && !sk.rail && sk.air > 0.08 && sk.air < 0.3 && airLeft() > 1) keys.add('KeyD');
      SF(1 / 60); if (cond()) return i; } return -1; };
  });
  const shot = async (name, cond, extra = 0) => {
    const r = await p.evaluate(([c, extra]) => { const i = window.__run(new Function('return ' + c)); if (extra) window.__run(() => false, extra); window.__f0 = window.__raf; return i + ' ' + JSON.stringify({ t: +(sk.runT || 0).toFixed(1), score: sk.score, n: sk.flow && sk.flow.n, end: sk.flow && sk.flow.end, crash: sk.crashMsg || '', msg: sk.msg }); }, [cond, extra]);
    await p.waitForFunction(() => window.__raf >= window.__f0 + 4, null, { timeout: 600000, polling: 200 });
    await new Promise(r => setTimeout(r, 250));
    // Stempelet og de små hendelsene står fast midt i animasjonen (programvaregrafikken tegner for sakte til å treffe den)
    await p.evaluate(() => document.getAnimations().forEach(a => { a.pause(); a.currentTime = 420; }));
    await p.screenshot({ path: `${OUT}/${name}.png`, timeout: 600000 }); console.log('bilde', name, r);
  };
  await shot('flow-rail', "sk.flow && sk.flow.n >= 2 && !sk.rail", 20);
  await shot('flow-stomp', "sk.flow && sk.flow.stamp && /Stomped/.test(sk.flow.stamp.big) && sk.flow.n >= 3", 0);
  await shot('flow-send', "sk.flow && sk.flow.send > 0 && sk.flow.send < 8.5 && sk.ground", 0);
  await shot('flow-bank', "sk.flow && sk.flow.end && !sk.flow.end.lost && sk.flow.end.age > 0.3", 0);
  console.log('feil:', errs.length ? errs.join('\n') : 'ingen');
  await b.close();
})();
