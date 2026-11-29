// Triks i praksis: kjør mot et hopp i Stomp Park og trykk tastene som en spiller. Logger luft, rotasjon og landing.
// node tests/trick.js [kickS|kickM|kickL]
const { chromium } = require('playwright');
const type = process.argv[2] || 'kickM';
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'low'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message + ' | ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await p.goto('file://' + process.cwd() + '/' + (process.env.PAGE || 'test.html'));
  await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  await p.evaluate(async () => { await startMountain('park'); sk.hold = false; window.frame = () => {}; });
  // Scenario: liste av [fra sekund i lufta (negativ = før kanten), til, taster]
  const cases = [
    ['ingen taster', []],
    ['D kort i lufta (0,10–0,35 s)', [[0.1, 0.35, ['KeyD']]]],
    ['D lenge i lufta (0,10–0,70 s)', [[0.1, 0.7, ['KeyD']]]],
    ['D hele tiden i lufta', [[0.05, 9, ['KeyD']]]],
    ['S kort i lufta (backflip)', [[0.1, 0.4, ['KeyS']]]],
    ['D ved kanten (−0,15 s) og videre', [[-0.15, 0.3, ['KeyD']]]],
    ['S+D i lufta (cork)', [[0.1, 0.45, ['KeyS', 'KeyD']]]],
    ['Q grab', [[0.15, 0.9, ['KeyQ']]]],
  ];
  for (const [name, plan] of cases) {
    const r = await p.evaluate(([type, plan]) => {
      const o = G.park.filter(q => q.type === type).sort((a, b) => a.x - b.x)[0];
      const v0 = (o.vIn || 14), back = 40;
      keys.clear(); RP.on = null; sk.crash = 0; sk.save = null; sk.wobble = 0;
      placeSkier(o.x - o.dx * back, o.z - o.dz * back, Math.atan2(o.dx, o.dz)); sk.hold = false;
      sk.vel.set(o.dx * v0, 0, o.dz * v0); sk.ground = true;
      const log = { kicker: type, vIn: +v0.toFixed(1) }, msgs = new Set(); let tAir = null, t = 0, maxH = 0, took = null, landed = null, spinMax = 0, flipMax = 0, preT = null;
      for (let i = 0; i < 60 * 8; i++) {
        t += 1 / 60;
        const lip = (sk.pos.x - o.x) * o.dx + (sk.pos.z - o.z) * o.dz, vv = sk.vel.length(), tl = sk.ground ? -(Math.max(0, -lip - (o.len || 0) * 0) / Math.max(1, vv)) : sk.air;
        // Tid i forhold til kanten: før kanten negativt (avstand / fart), i lufta sk.air
        const tt = sk.ground && took == null ? -Math.max(0, (o.prof ? o.prof.lk : 6) - lip) / Math.max(1, vv) : sk.air;
        keys.clear();
        for (const [a, b2, ks] of plan) if ((took == null && a < 0 && tt >= a) || (took != null && !sk.ground && sk.air >= a && sk.air < b2) || (took == null && tt >= a && a >= 0 && false)) ks.forEach(k => keys.add(k));
        const wasG = sk.ground; skiFrame(1 / 60);
        if (wasG && !sk.ground && took == null) took = { v: +(sk.vel.length() * 3.6).toFixed(0), vy: +sk.vel.y.toFixed(1) };
        if (!sk.ground) { maxH = Math.max(maxH, sk.pos.y - hS(sk.pos.x, sk.pos.z)); spinMax = Math.max(spinMax, Math.abs(sk.spin)); flipMax = Math.max(flipMax, Math.abs(sk.flip)); tAir = sk.air; }
        if (took && sk.ground && !landed) landed = { air: +tAir.toFixed(2), maxH: +maxH.toFixed(1), spin: Math.round(spinMax * 180 / Math.PI), flip: Math.round(flipMax * 180 / Math.PI) };
        if (sk.msgT > 0 && sk.msg) msgs.add(sk.msg + (sk.msgSub ? ' · ' + sk.msgSub : ''));
        if (sk.crash > 0) { msgs.add('FALL: ' + (sk.msg || '')); break; }
        if (landed && t > 0.6 + (took ? 0 : 0) && sk.ground && i > 60 && landed.done == null) { landed.done = true; }
        if (landed && sk.ground && sk.air === 0 && i > 0 && t > (tAir || 0) + 2.2) break;
      }
      log.lettet = took; log.landet = landed; log.tag = sk.landTag ? sk.landTag.txt : null; log.meldinger = [...msgs].slice(0, 4);
      return log;
    }, [type, plan]);
    console.log(name.padEnd(36), JSON.stringify(r));
  }
  console.log('feil:', errs.length ? errs.slice(0, 5).join('\n') : 'ingen'); await b.close();
})();
