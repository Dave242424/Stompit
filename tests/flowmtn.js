// Flow over hele fjellet: kjør en løype (midtlinja, carving fra side til side) og tell hva kjeden fikk med seg
// node tests/flowmtn.js <løype-id> [amplitude m] [periode m]
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8766', PAGE = process.env.PAGE || 'test-dev.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'low'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await p.goto(BASE + '/' + PAGE); await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  const [id, amp, per] = [process.argv[2] || 'forestred', +(process.argv[3] || 6), +(process.argv[4] || 40)];
  const r = await p.evaluate(async ([id, amp, per]) => {
    await startMountain('mid'); sk.hold = false;
    const P = MTN.built.slopes[id]; if (!P) return 'ingen løype ' + id + ': ' + Object.keys(MTN.built.slopes).join(',');
    const a = slopeFrame(P, 10, 0); placeSkier(a.x, a.z, Math.atan2(a.tx, a.tz)); sk.hold = false;
    const kinds = {}, banks = [], log = [];
    const fa = window.flowAdd; window.flowAdd = function (k, pts, label, o) { const r = fa.apply(this, arguments); if (r) { kinds[k] = (kinds[k] || 0) + 1; if (log.length < 30) log.push((sk.runT || 0).toFixed(1) + ' ' + k + ' ' + label + ' +' + r + ' ×' + sk.flow.m.toFixed(2)); } return r; };
    const fb = window.flowBank; window.flowBank = function (w) { const v = fb.apply(this, arguments); if (v) banks.push(w + ' ' + v); return v; };
    const fl = window.flowLose; window.flowLose = function () { if (sk.flow && sk.flow.n) banks.push('LOST ' + Math.round(sk.flow.pts * sk.flow.m)); return fl.apply(this, arguments); };
    let hint = 0; const projS = q => { let best = 1e9, bd = 0; for (let k = Math.max(0, hint - 40); k < Math.min(P.samples.length, hint + 40); k++) { const S = P.samples[k], d = (S.x - q.x) ** 2 + (S.z - q.z) ** 2; if (d < best) { best = d; bd = S.d; hint = k; } } return bd; };
    let crashes = 0, vmax = 0;
    for (let i = 0; i < 60 * 150; i++) {
      keys.clear(); const s = projS(sk.pos);
      if (sk.ground && sk.vel.length() > 2) { const la = s + 18, T = slopeFrame(P, Math.min(P.len2 - 1, la), amp * Math.sin(la / per * Math.PI * 2)), e = Math.atan2(T.x - sk.pos.x, T.z - sk.pos.z) - Math.atan2(sk.vel.x, sk.vel.z), er = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(er) > 0.03) keys.add(er > 0 ? 'KeyA' : 'KeyD'); }
      if (sk.crash > 0) { if (sk.crash > 1.5) crashes++; }
      skiFrame(1 / 60); vmax = Math.max(vmax, sk.vel.length() * 3.6);
      if (s > P.len2 - 20) break;
    }
    for (let i = 0; i < 60 * 8; i++) { keys.clear(); keys.add('KeyS'); skiFrame(1 / 60); }
    return { id, len: Math.round(P.len2), t: Math.round(sk.runT), vmax: Math.round(vmax), kinds, banks, score: sk.score, crashes, hype: sk.flow && +sk.flow.hype.toFixed(2), log };
  }, [id, amp, per]);
  console.log(typeof r === 'string' ? r : JSON.stringify(r, null, 1));
  console.log('feil:', errs.length ? errs.join('\n') : 'ingen');
  await b.close();
})();
