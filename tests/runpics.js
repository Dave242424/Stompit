// Bildene på løypekortene (runs/<id>-<tid>.jpg, 512×288): lavt i løypa, ned mot en hoppseksjon, dag, solnedgang og natt.
// node tests/runpics.js <preset-id> <hoppnr (0 = første)>
const { chromium } = require('playwright');
const [id, jn] = [process.argv[2], +(process.argv[3] || 0)];
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const tod of ['day', 'golden', 'night']) {
    const p = await b.newPage({ viewport: { width: 512, height: 288 }, deviceScaleFactor: 1 });
    await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'high'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
    await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/' + (process.env.PAGE || 'test.html'));
    await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
    await p.evaluate(async ([id, tod, jn]) => {
      setTod(tod); await startPreset(id); if (sk.comp) sk.comp.count = 0; sk.hold = false;
      for (let i = 0; i < 10; i++) skiFrame(1 / 60); window.skiFrame = () => {};
      const st = document.createElement('style'); st.textContent = 'body *{visibility:hidden!important} .__s{visibility:visible!important}'; document.head.appendChild(st); renderer.domElement.classList.add('__s');
      if (sk.model) sk.model.visible = false;
      const ks = G.park.filter(o => o.type === 'kickP').sort((a, b) => a.z - b.z), k = ks[jn * 2] || ks[0];
      const cz = k.z - 10, tz = k.z + 26, cx = k.x - 9;
      camera.fov = 58; camera.updateProjectionMatrix(); camera.position.set(cx, hAt(cx, cz) + 2.4, cz); camera.lookAt(k.x + 6, hAt(k.x + 6, tz) + 2.2, tz);
      treeFocus = { x: cx, z: cz, r: 0 }; updateTrees(cx, cz, 700, true); SH_FAR.force = true; window.__f0 = shFrame;
    }, [id, tod, jn]);
    await p.waitForFunction(() => shFrame >= window.__f0 + 4, null, { timeout: 600000, polling: 300 });
    await p.screenshot({ path: `shots/runpic_${id}-${tod}.png`, timeout: 600000 }); console.log('bilde', id, tod);
    await p.close();
  }
  await b.close();
})();
