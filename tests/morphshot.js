// Kne og hofte fra siden i en stilling, med og uten korrigeringene (shape keys). node tests/morphshot.js <stilling ...>
const ONLY = process.env.ONLY ? JSON.stringify(process.env.ONLY.split(',')) : 'null';
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8766', PAGE = process.env.PAGE || 'test-dev.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 420, height: 420 } });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'high'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
  await p.goto(BASE + '/' + PAGE); await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  await p.evaluate(async (ONLYs) => {
    await startMountain('village'); sk.hold = false; window.__sf = window.skiFrame; window.skiFrame = () => {};
    const st = document.createElement('style'); st.textContent = '#skihud{display:none!important}'; document.head.appendChild(st);
    window.__raf = 0; (function f() { window.__raf++; requestAnimationFrame(f); })();
    window.__mi = window.morphInfluence; const ON=JSON.parse(ONLYs); if (ON) window.morphInfluence = (m, B) => ON.includes(m.kind) ? window.__mi(m, B) : 0;
    window.__x = sk.pos.x; window.__z = sk.pos.z; window.__M = SKP.skin.morph;
  }, ONLY);
  for (const pose of process.argv.slice(2)) for (const on of [false, true]) for (const view of ['side', 'back']) {
    await p.evaluate(([pose, on, view]) => {
      const x = window.__x, z = window.__z; placeSkier(x, z, 0); sk.hold = false;
      const run = (n, f) => { for (let i = 0; i < n; i++) { keys.clear(); f && f(i); window.__sf(1 / 60); sk.pos.set(x, hS(x, z), z); sk.psi = 0; } };
      if (pose === 'stand') { sk.vel.set(0, 0, 0); run(60); }
      if (pose === 'tuck') { sk.vel.set(0, 0, 14); run(40, () => keys.add('KeyW')); }
      if (pose === 'grab' || pose === 'eagle') { sk.vel.set(0, 0, 0); run(10); sk.ground = false; sk.air = 0.5; sk.airL = null; sk.pos.y += 1.5; sk.vel.set(0, 2, 0);
        for (let i = 0; i < 20; i++) { keys.clear(); if (pose === 'grab') keys.add('KeyQ'); else { keys.add('ShiftLeft'); keys.add('KeyE'); keys.add('KeyW'); } window.__sf(1 / 60); } }
      // Korrigeringene av eller på (syncSkin leser S.morph hver ramme)
      SKP.skin.morph = on ? window.__M : null; if (!on) SKP.skin.mesh.morphTargetInfluences.fill(0);
      window.__inf = [...SKP.skin.mesh.morphTargetInfluences];
      const P = sk.model.position, ang = view === 'side' ? Math.PI / 2 : Math.PI, d = 2.0;
      camera.position.set(P.x + Math.sin(ang) * d, P.y + 0.75, P.z + Math.cos(ang) * d); camera.fov = 40; camera.updateProjectionMatrix(); camera.lookAt(P.x, P.y + 0.6, P.z);
      window.__f0 = window.__raf;
    }, [pose, on, view]);
    await p.waitForFunction(() => window.__raf >= window.__f0 + 3, null, { timeout: 600000, polling: 100 });
    await p.screenshot({ path: `shots/skier/morph-${pose}-${view}-${on ? 'med' : 'uten'}.png` });
    if (on && view === 'side') console.log(pose, (await p.evaluate(() => [...SKP.skin.mesh.morphTargetInfluences].map(v => v.toFixed(2)).join(' '))));
  }
  await b.close();
})();
