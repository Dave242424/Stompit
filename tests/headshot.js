// Nærbilder av skiløperen fra fire kanter (forfra, siden, bakfra, skrått) i en stilling: stå, carve, hukk, luft.
// node tests/skiershot.js <navn> [stilling]   → shots/skier/<navn>-<stilling>.png (fire bilder i ett)
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8766', PAGE = process.env.PAGE || 'test-dev.html';
const [tag, ...poses] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 420, height: 520 } });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'high'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + '/' + PAGE); await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  await p.evaluate(async (OLD) => {
    if (OLD) { avatar.style = 'baggy'; } await startMountain('village'); if (OLD) bodyStyle(SKP.skin, 'baggy', avatar.pattern); sk.hold = false; window.__sf = window.skiFrame; window.skiFrame = () => {};
    const st = document.createElement('style'); st.textContent = '#skihud{display:none!important}'; document.head.appendChild(st);
    window.__raf = 0; (function f() { window.__raf++; requestAnimationFrame(f); })();
  }, !!process.env.OLD);
  const { PNG } = (() => { try { return require('pngjs'); } catch (e) { return {}; } })();
  for (const pose of poses.length ? poses : ['stand', 'carve', 'tuck', 'air']) {
    const files = [];
    for (const [vn, ang] of [['front', 0], ['side', Math.PI / 2], ['back', Math.PI], ['quarter', Math.PI * 0.25]]) {
      await p.evaluate(([pose, ang]) => {
        const x = sk.pos.x, z = sk.pos.z; placeSkier(x, z, 0); sk.hold = false;
        const run = (n, f) => { for (let i = 0; i < n; i++) { keys.clear(); f && f(i); window.__sf(1 / 60); sk.pos.set(x, hS(x, z), z); sk.psi = 0; } };
        if (pose === 'stand') { sk.vel.set(0, 0, 0); run(60); }
        if (pose === 'carve') { sk.vel.set(0, 0, 12); run(40, () => keys.add('KeyA')); }
        if (pose === 'tuck') { sk.vel.set(0, 0, 14); run(40, () => keys.add('KeyW')); }
        if (pose === 'air') { sk.vel.set(0, 0, 0); run(10); sk.ground = false; sk.air = 0.5; sk.airL = null; sk.pos.y += 1.5; sk.vel.set(0, 2, 0); for (let i = 0; i < 18; i++) { keys.clear(); keys.add('KeyQ'); window.__sf(1 / 60); } }
        const P = sk.pos, d = 0.9, cy = P.y + 1.78;
        camera.position.set(P.x + Math.sin(ang) * d, cy + 0.15, P.z + Math.cos(ang) * d); camera.fov = 42; camera.updateProjectionMatrix(); camera.lookAt(P.x, cy, P.z);
        window.__f0 = window.__raf;
      }, [pose, ang]);
      await p.waitForFunction(() => window.__raf >= window.__f0 + 3, null, { timeout: 600000, polling: 100 });
      const f = `shots/skier/${tag}-${pose}-${vn}.png`; await p.screenshot({ path: f }); files.push(f);
    }
    console.log(pose, files.length);
  }
  console.log('feil:', errs.length ? errs.join(' | ') : 'ingen');
  await b.close();
})();
