// Bildeserier av stavene fra siden: stavtak, carving med stavtak i svingene, og skru i lufta.
// node tests/polefilm.js [scenario ...]   Bildene havner i shots/pole/<scenario>-<nr>.png og et kontaktark per scenario.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8766', PAGE = process.env.PAGE || 'test-dev.html';
const SC = {
  // Dobbeltak fra nesten stillestående på flatt: hold Q
  pole: { setup: `await startMountain('village'); const x = sk.pos.x, z = sk.pos.z; placeSkier(x, z, sk.psi); sk.vel.set(Math.sin(sk.psi) * 3, 0, Math.cos(sk.psi) * 3);`, keys: 'KeyQ', step: 5, n: 12, cam: 'side' },
  // Rett fram uten taster: armene skal henge rett ned
  glide: { setup: `await startMountain('mid'); for (let i = 0; i < 120; i++) skiFrame(1 / 60);`, keys: '', step: 10, n: 7, cam: 'front' },
  // Carving i fart, forfra: hendene opp foran brystet, ulikt i venstre- og høyresving
  carvef: { setup: `await startMountain('mid'); for (let i = 0; i < 240; i++) skiFrame(1 / 60);`, keys: 'turn', step: 8, n: 14, cam: 'front' },
  // Carving i fart: A og D annenhver 0,8 s
  carve: { setup: `await startMountain('mid'); for (let i = 0; i < 240; i++) skiFrame(1 / 60);`, keys: 'turn', step: 8, n: 12, cam: 'behindside' },
  // 360 fra første proffhopp i parken
  spin: { setup: `await startMountain('park'); const o = G.park.filter(q => q.type === 'kickP').sort((a, b) => hAt(b.x, b.z) - hAt(a.x, a.z))[0]; window.__o = o;
    const sx = o.x - o.dx * 40, sz = o.z - o.dz * 40, sl = (hS(sx - o.dx, sz - o.dz) - hS(sx + o.dx, sz + o.dz)) / 2, n0 = Math.hypot(1, sl);
    placeSkier(sx, sz, Math.atan2(o.dx, o.dz)); sk.vel.set(o.dx * o.vIn / n0, -sl * o.vIn / n0, o.dz * o.vIn / n0);
    for (let i = 0; i < 600 && sk.ground; i++) { const u = (sk.pos.x - o.x) * o.dx + (sk.pos.z - o.z) * o.dz; if (u >= -0.5 && !window.__fx) { window.__fx = 1; sk.vel.multiplyScalar(o.vIn / sk.vel.length()); } skiFrame(1 / 60); }`, keys: 'spinD', step: 7, n: 14, cam: 'side' },
};
(async () => {
  const which = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SC);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const name of which) {
    const S = SC[name];
    const p = await b.newPage({ viewport: { width: 480, height: 400 } });
    await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'medium'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
    const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 2).join('')));
    await p.goto(BASE + '/' + PAGE); await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
    await p.evaluate(`(async () => { ${S.setup}; sk.hold = false; window.__sf = window.skiFrame; window.skiFrame = () => {}; window.__cam = () => {};
      const st = document.createElement('style'); st.textContent = '#skihud{display:none!important}'; document.head.appendChild(st);
      window.__raf = 0; (function f() { window.__raf++; requestAnimationFrame(f); })(); })()`);
    for (let k = 0; k < S.n; k++) {
      await p.evaluate(([S, k]) => {
        for (let i = 0; i < S.step; i++) {
          keys.clear(); const t = (k * S.step + i) / 60;
          if (S.keys === 'KeyQ') keys.add('KeyQ');
          if (S.keys === 'turn') keys.add(Math.floor(t / 0.8) % 2 ? 'KeyA' : 'KeyD');
          if (S.keys === 'spinD' && !sk.ground && sk.air > 0.05 && sk.air < 0.4) keys.add('KeyD');
          window.__sf(1 / 60);
        }
        // Kamera: fra siden (4 m ut, på høyde med hoftene), eller skrått bak
        const fx = Math.sin(sk.psi), fz = Math.cos(sk.psi), p = sk.pos, sideX = fz, sideZ = -fx;
        if (S.cam === 'side') { camera.position.set(p.x + sideX * 4.2 - fx * 0.6, p.y + 1.0, p.z + sideZ * 4.2 - fz * 0.6); }
        else if (S.cam === 'front') { camera.position.set(p.x + fx * 4.4 + sideX * 1.6, p.y + 1.2, p.z + fz * 4.4 + sideZ * 1.6); }
        else { camera.position.set(p.x - fx * 4.2 + sideX * 2.6, p.y + 1.5, p.z - fz * 4.2 + sideZ * 2.6); }
        camera.fov = 45; camera.updateProjectionMatrix(); camera.lookAt(p.x, p.y + 0.8, p.z);
        treeFocus = { x: p.x, z: p.z, r: 0 }; window.__f0 = window.__raf;
      }, [S, k]);
      // Kameraet må ikke flyttes av spillets egen løkke: den kjører ikke skiFrame (byttet ut), så skiCam står stille
      await p.waitForFunction(() => window.__raf >= window.__f0 + 3, null, { timeout: 600000, polling: 100 });
      await p.screenshot({ path: `shots/pole/${name}-${String(k).padStart(2, '0')}.png` });
    }
    console.log(name, 'feil:', errs.length ? errs.join(' | ') : 'ingen');
    await p.close();
  }
  await b.close();
})();
