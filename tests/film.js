// Bildeserie av ett triks fra kameraet spilleren ser gjennom: kjør mot et hopp i Stomp Park, trykk tastene, ta bilder i lufta.
// node tests/film.js <navn> <hopp> <fra> <til> <taster,...>     f.eks.  node tests/film.js 360 kickM 0.1 0.7 KeyD
const { chromium } = require('playwright');
const [tag, type, a, b2, ks] = [process.argv[2] || 'x', process.argv[3] || 'kickM', +(process.argv[4] || 0.1), +(process.argv[5] || 0.7), (process.argv[6] || '').split(',').filter(Boolean)];
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'medium'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await p.goto('file://' + process.cwd() + '/' + (process.env.PAGE || 'test.html'));
  await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  await p.evaluate(async ([type]) => {
    await startMountain('park'); sk.hold = false; window.frame = () => {};
    const st = document.createElement('style'); st.textContent = '#skihud .help,#skihud .minimap,#np{display:none!important}'; document.head.appendChild(st);
    const o = G.park.filter(q => q.type === type).sort((a, b) => a.x - b.x)[0], v0 = o.vIn || 14;
    placeSkier(o.x - o.dx * 40, o.z - o.dz * 40, Math.atan2(o.dx, o.dz)); sk.hold = false; sk.vel.set(o.dx * v0, 0, o.dz * v0);
    window.__st = { took: false };
    // Varm opp kamera og trær litt
    for (let i = 0; i < 30; i++) skiFrame(1 / 60);
  }, [type]);
  const shots = [0.05, 0.3, 0.55, 0.8, 1.05, 1.3, 1.55, 1.8, 2.3];
  let k = 0;
  for (let step = 0; step < 60 * 6 && k < shots.length; step++) {
    const want = await p.evaluate(([a, b2, ks, shot]) => {
      const S = window.__st; keys.clear();
      if (!sk.ground) S.took = true;
      if (S.took && !sk.ground && sk.air >= a && sk.air < b2) ks.forEach(c => keys.add(c));
      skiFrame(1 / 60);
      const tAir = S.took ? (sk.ground ? (S.landT = S.landT || S.lastAir, S.lastAir + (S.after = (S.after || 0) + 1 / 60)) : (S.lastAir = sk.air)) : -1;
      if (tAir >= shot) {
        U.uCam.value.copy(camera.position); skyMesh.position.copy(camera.position); if (shadowMesh) updateSkiFx(1 / 60); syncSkins(); updateHUD(); renderFrame();
        return { t: +tAir.toFixed(2), spin: Math.round(sk.spin * 57.3), flip: Math.round(sk.flip * 57.3), g: sk.ground, msg: sk.msg };
      }
      return null;
    }, [a, b2, ks, shots[k]]);
    if (want) { await p.screenshot({ path: `shots/film_${tag}_${k}.png`, timeout: 120000 }); console.log(k, JSON.stringify(want)); k++; }
  }
  console.log('feil:', errs.length ? errs.join(' | ') : 'ingen'); await b.close();
})();
