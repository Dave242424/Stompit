// Bilder fra faste kamerapunkter: node tests/shot.js <preset-id | mountain:<spot>> <navn> <cx,cy(over bakken),cz> <tx,ty,tz> [...flere]
const { chromium } = require('playwright');
const [which, ...rest] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'medium'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/' + (process.env.PAGE || 'test.html'));
  await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  await p.evaluate(async which => {
    if (which.startsWith('mountain')) await startMountain(which.split(':')[1] || 'park'); else await startPreset(which);
    if (sk.comp) sk.comp.count = 0; sk.hold = false; for (let i = 0; i < 10; i++) skiFrame(1 / 60); window.skiFrame = () => {};
    const st = document.createElement('style'); st.textContent = 'body *{visibility:hidden!important} .__s{visibility:visible!important}'; document.head.appendChild(st); renderer.domElement.classList.add('__s');
  }, which);
  for (let i = 0; i + 2 < rest.length; i += 3) {
    const [n, c, t] = [rest[i], rest[i + 1].split(',').map(Number), rest[i + 2].split(',').map(Number)];
    await p.evaluate(([c, t]) => { camera.fov = 55; camera.updateProjectionMatrix(); camera.position.set(c[0], hAt(c[0], c[2]) + c[1], c[2]); camera.lookAt(t[0], hAt(t[0], t[2]) + t[1], t[2]); treeFocus = { x: c[0], z: c[2], r: 0 }; updateTrees(c[0], c[2], 600, true); SH_FAR.force = true; window.__f0 = shFrame; }, [c, t]);
    await p.waitForFunction(() => shFrame >= window.__f0 + 3, null, { timeout: 600000, polling: 300 });
    await p.screenshot({ path: `shots/${n}.png`, timeout: 600000 }); console.log('bilde', n);
  }
  console.log('feil:', errs.length ? errs.join(' | ') : 'ingen'); await b.close();
})();
