// Flow-kjeden: kjør Stomp Park på fjellet med triks på hoppene og skriv ut alt som skjer i kjeden
// node tests/flowtest.js [lane] [trikstast]
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8766', PAGE = process.env.PAGE || 'test-dev.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'low'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await p.goto(BASE + '/' + PAGE); await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  const X = +(process.argv[2] || 11), key = process.argv[3] || 'KeyD';
  const r = await p.evaluate(async ([X, key]) => {
    await startMountain('park'); sk.hold = false;
    const ev = [], t = () => (sk.runT || 0).toFixed(1);
    for (const fn of ['flowAdd', 'flowBank', 'flowLose', 'flowSendIt', 'flowStamp']) { const f = window[fn]; window[fn] = function (...a) { const r = f.apply(this, a); ev.push(t() + ' ' + fn + ' ' + JSON.stringify(a).slice(0, 90) + ' → ' + JSON.stringify(r) + (sk.flow ? ` [chain ${sk.flow.pts} ×${sk.flow.m.toFixed(2)} hype ${sk.flow.hype.toFixed(2)}]` : '')); return r; }; }
    const P = MTN.built.slopes.park, a = slopeFrame(P, 4, X);
    placeSkier(a.x, a.z, Math.atan2(a.tx, a.tz)); sk.hold = false;
    let hint = 0; const projS = q => { let best = 1e9, bd = 0; for (let k = Math.max(0, hint - 40); k < Math.min(P.samples.length, hint + 40); k++) { const S = P.samples[k], d = (S.x - q.x) ** 2 + (S.z - q.z) ** 2; if (d < best) { best = d; bd = S.d; hint = k; } } return bd; };
    let maxShown = 0, hudSeen = 0;
    for (let i = 0; i < 60 * 100; i++) {
      keys.clear();
      if (sk.ground && sk.vel.length() > 2) { const T = slopeFrame(P, Math.min(P.len2 - 1, projS(sk.pos) + 25), X), e = Math.atan2(T.x - sk.pos.x, T.z - sk.pos.z) - Math.atan2(sk.vel.x, sk.vel.z), er = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(er) > 0.04) keys.add(er > 0 ? 'KeyA' : 'KeyD'); }
      if (!sk.ground && !sk.rail && sk.air > 0.08 && sk.air < 0.3 && airLeft() > 1) keys.add(key);
      skiFrame(1 / 60);
      if (i % 6 === 0) { skiHUD(0); const box = document.getElementById('sk-flow'); if (!box.hidden) hudSeen++; }
      if (sk.crash > 0) { ev.push(t() + ' FALL ' + sk.msg); break; }
      if (projS(sk.pos) > P.len2 + 40 || (projS(sk.pos) > P.len2 - 5 && sk.vel.length() < 1)) break;
    }
    for (let i = 0; i < 60 * 6; i++) { keys.clear(); keys.add('KeyS'); skiFrame(1 / 60); }
    skiHUD(0);
    return { ev, score: sk.score, flow: sk.flow && { n: sk.flow.n, pts: sk.flow.pts, m: sk.flow.m, hype: sk.flow.hype, send: sk.flow.send, best: sk.flow.best }, hudSeen, pts: document.getElementById('sk-pts').textContent };
  }, [X, key]);
  console.log(r.ev.join('\n'));
  console.log(JSON.stringify({ score: r.score, flow: r.flow, hudSeen: r.hudSeen, pts: r.pts }));
  console.log('feil:', errs.length ? errs.join('\n') : 'ingen');
  await b.close();
})();
