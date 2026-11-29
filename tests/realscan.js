// Skann holdetider for ingen hjelp (real) på første proffhopp i Stomp Park: hvilke vinduer gir ren landing?
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8766', PAGE = process.env.PAGE || 'test-dev.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'low'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
  p.on('pageerror', e => console.log('pageerror', e.message));
  await p.goto(BASE + '/' + PAGE); await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  const mode = process.argv[2] || 'real', keysets = JSON.parse(process.argv[3] || '[["KeyD"],["KeyS"],["KeyS","KeyD"]]');
  const r = await p.evaluate(async ([mode, keysets]) => {
    setTrickMode(mode); await startMountain('park'); sk.hold = false; const res = {};
    const o = G.park.filter(q => q.type === 'kickP').sort((a, b) => hAt(b.x, b.z) - hAt(a.x, a.z))[0];
    const TG = { 'D kort': [['KeyD'], 0, 2], 'D lenge': [['KeyD'], 0, 4], 'S': [['KeyS'], 1, 0], 'S+D': [['KeyS', 'KeyD'], 1, 3], 'S+D2': [['KeyS', 'KeyD'], 1, 2], 'W': [['KeyW'], 1, 0], 'A lenge': [['KeyA'], 0, 4] };
    // Dyktig løper: holder tasten til rotasjonen med åpen kropp når målet ved landing
    for (const [nm, [ks, nf, nh]] of Object.entries(TG)) for (const mg of [0.07, 0.08]) {
      const a = 0.1, b = 9; keys.clear(); sk.crash = 0; sk.save = null; sk.wobble = 0; sk.combo = null;
      const want = k => { const A = sk.airL || {}, tl = airLeft();
        if (k === 'KeyD' || k === 'KeyA') return Math.abs(sk.spin) + Math.abs(A.s || 0) * tl < nh * Math.PI * (1 - mg);
        return Math.abs(sk.flip) + Math.abs(A.f || 0) * (sk.off ? 0.62 : 1) * tl < nf * 2 * Math.PI * (1 - mg); };
      const sx = o.x - o.dx * 50, sz = o.z - o.dz * 50, sl = (hS(sx - o.dx, sz - o.dz) - hS(sx + o.dx, sz + o.dz)) / 2, n0 = Math.hypot(1, sl);
      placeSkier(sx, sz, Math.atan2(o.dx, o.dz)); sk.hold = false; sk.vel.set(o.dx * o.vIn / n0, -sl * o.vIn / n0, o.dz * o.vIn / n0);
      let took = false, last = '', done = false, fixed = false, air = 0;
      for (let i = 0; i < 60 * 9 && !done; i++) {
        const u = (sk.pos.x - o.x) * o.dx + (sk.pos.z - o.z) * o.dz;
        if (!fixed && u >= -0.5 && sk.ground) { fixed = true; sk.vel.multiplyScalar(o.vIn / sk.vel.length()); }
        keys.clear(); if (took && !sk.ground && sk.air >= a) ks.forEach(k => { if (want(k)) keys.add(k); });
        skiFrame(1 / 60); if (!sk.ground && u > o.prof.lk - 2.5) took = true; if (!sk.ground) air = sk.air;
        if (sk.msgT > 0 && sk.msg) last = sk.msg;
        if (sk.crash > 0) { last = 'FALL ' + sk.msg; done = true; }
        if (took && sk.ground && sk.landTag) done = true;
      }
      res[nm + ' ' + mg] = air.toFixed(2) + ' ' + (sk.landTag ? sk.landTag.txt + ': ' : '') + last;
    }
    if (0) for (const ks of keysets) for (let b = 0.2; b <= 1.21; b += 0.05) {
      const a = 0.1; keys.clear(); sk.crash = 0; sk.save = null; sk.wobble = 0; sk.combo = null;
      const sx = o.x - o.dx * 50, sz = o.z - o.dz * 50, sl = (hS(sx - o.dx, sz - o.dz) - hS(sx + o.dx, sz + o.dz)) / 2, n0 = Math.hypot(1, sl);
      placeSkier(sx, sz, Math.atan2(o.dx, o.dz)); sk.hold = false; sk.vel.set(o.dx * o.vIn / n0, -sl * o.vIn / n0, o.dz * o.vIn / n0);
      let took = false, last = '', done = false, fixed = false, air = 0;
      for (let i = 0; i < 60 * 9 && !done; i++) {
        const u = (sk.pos.x - o.x) * o.dx + (sk.pos.z - o.z) * o.dz;
        if (!fixed && u >= -0.5 && sk.ground) { fixed = true; sk.vel.multiplyScalar(o.vIn / sk.vel.length()); }
        keys.clear(); if (took && !sk.ground && sk.air >= a && sk.air < b) ks.forEach(k => keys.add(k));
        skiFrame(1 / 60); if (!sk.ground && u > o.prof.lk - 2.5) took = true; if (!sk.ground) air = sk.air;
        if (sk.msgT > 0 && sk.msg) last = sk.msg;
        if (sk.crash > 0) { last = 'FALL ' + sk.msg; done = true; }
        if (took && sk.ground && sk.landTag) done = true;
      }
      res[ks.join('+') + ' ' + b.toFixed(2)] = air.toFixed(2) + ' ' + (sk.landTag ? sk.landTag.txt + ': ' : '') + last;
    }
    return res;
  }, [mode, keysets]);
  for (const [k, v] of Object.entries(r)) console.log(k.padEnd(16), v);
  await b.close();
})();
