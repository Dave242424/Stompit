// Kjør Stomp Park på fjellet (venstre linje, uten taster) mange ganger i nye sider, to samtidig, og skriv farten ved første hopp.
// Avvik: hele sporet (avstand, fart, snø, løype hvert sekund). node tests/repeat.js [antall]
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8766', PAGE = process.env.PAGE || 'test-dev.html', N = +(process.argv[2] || 8);
const one = async (b, k) => {
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'low'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + '/' + PAGE); await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  const r = await p.evaluate(async () => {
    await startMountain('park'); sk.hold = false;
    const P = MTN.built.slopes.park, X = 11, a = slopeFrame(P, 4, X);
    placeSkier(a.x, a.z, Math.atan2(a.tx, a.tz)); sk.hold = false;
    let hint = 0; const projS = q => { let best = 1e9, bd = 0; for (let k = Math.max(0, hint - 40); k < Math.min(P.samples.length, hint + 40); k++) { const S = P.samples[k], d = (S.x - q.x) ** 2 + (S.z - q.z) ** 2; if (d < best) { best = d; bd = S.d; hint = k; } } return bd; };
    const kicks = G.park.filter(o => o.type === 'kickP'), seen = new Set(), log = [], trace = [];
    const k0 = kicks.map(o => [Math.round(o.x), Math.round(o.z), +(o.vIn * 3.6).toFixed(1), +hAt(o.x, o.z).toFixed(2)].join(',')).join(' ');
    for (let i = 0; i < 60 * 40 && log.length < 2; i++) {
      keys.clear();
      if (sk.ground && sk.vel.length() > 2) { const T = slopeFrame(P, Math.min(P.len2 - 1, projS(sk.pos) + 25), X), e = Math.atan2(T.x - sk.pos.x, T.z - sk.pos.z) - Math.atan2(sk.vel.x, sk.vel.z), er = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(er) > 0.04) keys.add(er > 0 ? 'KeyA' : 'KeyD'); }
      skiFrame(1 / 60);
      for (const o of kicks) { const u = (sk.pos.x - o.x) * o.dx + (sk.pos.z - o.z) * o.dz, v = (sk.pos.x - o.x) * o.px + (sk.pos.z - o.z) * o.pz; if (!seen.has(o) && u >= 0 && Math.abs(v) < 4) { seen.add(o); log.push(Math.round(o.vIn * 3.6) + ':' + Math.round(sk.vel.length() * 3.6)); } }
      if (i % 60 === 0) trace.push(`${Math.round(projS(sk.pos))}m ${Math.round(sk.vel.length() * 3.6)} ${sk.condO ? sk.condO.id : '-'} ${sk.piste ? sk.piste.name : 'off'} ${sk.tech}${sk.crash > 0 ? ' CRASH ' + sk.msg : ''}`);
    }
    return { log, trace, k0, spawn: [Math.round(a.x), Math.round(a.z), +hS(a.x, a.z).toFixed(2)], comp: !!sk.comp, gear: sk.gear, menu: PLAY.menu, hold: sk.hold };
  });
  await p.close();
  const slow = !r.log.length || r.log.some(s => { const [a, c] = s.split(':').map(Number); return Math.abs(a - c) > 2; });
  console.log(`#${k} ${slow ? 'AVVIK' : 'ok'} ${r.log.join(' ')} · start ${r.spawn} · hopp ${r.k0.slice(0, 120)}${slow ? '\n   ' + r.trace.join(', ') + ' ' + JSON.stringify({ comp: r.comp, gear: r.gear, menu: r.menu, hold: r.hold }) : ''}${errs.length ? ' feil: ' + errs.join(' | ') : ''}`);
};
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (let k = 0; k < N; k += 2) await Promise.all([one(b, k), k + 1 < N ? one(b, k + 1) : null]);
  await b.close();
})();
