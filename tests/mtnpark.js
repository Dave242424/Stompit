// Stomp Mountain etter ombyggingen av parken: bygges uten feil, løypefargene mot kartet, heisene gyldige, formingen, elementene
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'low'); } catch (e) { } });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message + ' | ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.goto((process.env.BASE || 'http://127.0.0.1:8766') + '/' + (process.env.PAGE || 'test-dev.html'));
  await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  const r = await p.evaluate(async () => {
    await startMountain('park'); sk.hold = false;
    const B = MTN.built, col = { green: 'g', blue: 'b', red: 'r', black: 'k' };
    const sl = Object.entries(B.slopes).map(([k, P]) => { const key = DIFF[P.diff].key, want = MTN.pistes[k][1]; return { k, name: P.name, spill: key, kart: want, maxG: +P.maxG.toFixed(3), len: Math.round(P.len2), climb: Math.round(P.climb), ok: want === 'p' || col[key] === want }; });
    const li = G.lifts.map(L => { const v = validateLift(L.type, L.a, L.b); return { name: L.name, len: Math.round(L.len), feil: v.errs.filter(e => !/afford/.test(e)).join(' / ') }; });
    const F = MTN_PARK.fr, feats = G.park.filter(o => o.vIn || o.T.kind === 'rail' || o.type === 'pipe' || o.type === 'pad').length;
    const kicks = G.park.filter(o => o.type === 'kickP').map(o => ({ s: Math.round((o.x - MTN_PARK.A[0]) * F.d[0] + (o.z - MTN_PARK.A[1]) * F.d[1]), vIn: Math.round(o.vIn * 3.6), plan: null, bord: +o.prof.gap.toFixed(1) }));
    const plan = crsMake(MTN_PARK).feats.filter(f => f.vIn).map(f => Math.round(f.vIn * 3.6));
    kicks.forEach((k, i) => k.plan = plan[i]);
    return { spawn: [Math.round(sk.pos.x), Math.round(sk.pos.z)], piste: sk.piste && sk.piste.name, forming: '±' + F.cut.toFixed(1) + ' m', off: +F.off.toFixed(1), L: Math.round(F.L), sl, li, kicks, feats, parkTypes: [...new Set(G.park.map(o => o.type))].join(',') };
  });
  console.log('start', r.spawn, r.piste, 'forming', r.forming, 'lengde', r.L);
  for (const s of r.sl) if (!s.ok || /park|valley|link|drop|exit/i.test(s.k)) console.log('  løype', JSON.stringify(s));
  for (const l of r.li) if (l.feil || /Park/.test(l.name)) console.log('  heis', JSON.stringify(l));
  console.log('  hopp', JSON.stringify(r.kicks)); console.log('  elementer', r.feats, r.parkTypes);
  console.log('feil:', errs.length ? errs.slice(0, 6).join('\n') : 'ingen'); await b.close();
})();
