// Nærbilder av stoffet med og uten vevet fra Blender (MIC_ON). node tests/weaveshot.js
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8766', PAGE = process.env.PAGE || 'test-dev.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 480, height: 480 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'high'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
  await p.goto(BASE + '/' + PAGE); await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  await p.evaluate(async () => {
    await startMountain('village'); sk.hold = false; window.__sf = window.skiFrame; window.skiFrame = () => {};
    const st = document.createElement('style'); st.textContent = '#skihud{display:none!important}'; document.head.appendChild(st);
    window.__raf = 0; (function f() { window.__raf++; requestAnimationFrame(f); })();
    const x = sk.pos.x, z = sk.pos.z; placeSkier(x, z, 0); sk.vel.set(0, 0, 0);
    for (let i = 0; i < 60; i++) { keys.clear(); window.__sf(1 / 60); sk.pos.set(x, hS(x, z), z); sk.psi = 0; }
  });
  console.log('MIC_ON', await p.evaluate(() => MIC_ON.value));
  for (const [nm, ang, h, d] of [['chest', 0.6, 1.2, 0.95], ['leg', 0.6, 0.55, 0.95], ['full', 0.6, 0.9, 2.2]]) for (const on of [0, 1]) {
    await p.evaluate(([ang, h, d, on]) => {
      MIC_ON.value = on; const P = sk.model.position, a = sk.model.rotation.y + ang;
      camera.position.set(P.x + Math.sin(a) * d, P.y + h + 0.1, P.z + Math.cos(a) * d); camera.fov = 40; camera.updateProjectionMatrix(); camera.lookAt(P.x, P.y + h, P.z);
      window.__f0 = window.__raf;
    }, [ang, h, d, on]);
    await p.waitForFunction(() => window.__raf >= window.__f0 + 3, null, { timeout: 600000, polling: 100 });
    await p.screenshot({ path: `shots/skier/weave-${nm}-${on}.png` });
  }
  console.log('feil:', errs.length ? errs.slice(0, 5).join(' | ') : 'ingen');
  await b.close();
})();
