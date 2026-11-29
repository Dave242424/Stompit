// Bilder av hver railtype i Stomp Park på fjellet, på skrå fra 6 m (og ett nært bilde av foten). Lagres i shots/rails/<type>.png
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8766', PAGE = process.env.PAGE || 'test-dev.html', OUT = process.env.OUT || 'shots/rails';
(async () => {
  require('fs').mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 560, height: 380 } });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'medium'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + '/' + PAGE); await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  const types = await p.evaluate(async () => {
    await startMountain('park'); sk.hold = false; window.skiFrame = () => {}; sk.model.visible = false;
    const st = document.createElement('style'); st.textContent = '#skihud{display:none!important}'; document.head.appendChild(st);
    window.__raf = 0; (function f() { window.__raf++; requestAnimationFrame(f); })();
    const seen = {}; for (const o of G.park) if (o.T.kind === 'rail' && !seen[o.type]) seen[o.type] = o;
    window.__rails = seen; return Object.keys(seen);
  });
  for (const t of types) for (const view of ['skrå', 'fot']) {
    await p.evaluate(([t, view]) => {
      const o = window.__rails[t], L = o.T.len, mx = o.x + o.dx * L * 0.5, mz = o.z + o.dz * L * 0.5, y = hAt(mx, mz) + o.lift;
      if (view === 'skrå') { camera.position.set(mx - o.dx * 4.5 + o.px * 4.5, y + 1.7, mz - o.dz * 4.5 + o.pz * 4.5); camera.lookAt(mx, y + 0.4, mz); }
      else { const ux = o.x + o.dx * 2.2, uz = o.z + o.dz * 2.2, yy = hAt(ux, uz) + o.lift; camera.position.set(ux + o.px * 1.8 - o.dx * 1.2, yy + 0.55, uz + o.pz * 1.8 - o.dz * 1.2); camera.lookAt(ux, yy + 0.25, uz); }
      camera.fov = 50; camera.updateProjectionMatrix(); treeFocus = { x: mx, z: mz, r: 0 }; window.__f0 = window.__raf;
    }, [t, view]);
    await p.waitForFunction(() => window.__raf >= window.__f0 + 4, null, { timeout: 600000, polling: 100 });
    await p.screenshot({ path: `${OUT}/${t}-${view}.png` });
  }
  console.log(types.join(' '), 'feil:', errs.length ? errs.join(' | ') : 'ingen');
  await b.close();
})();
