// Røyktest: siden laster uten feil, Stomp Mountain bygges, du kjører nedover i 5 sekunder, kartet åpnes
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'low'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message + ' | ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  p.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_FILE_NOT_FOUND/.test(m.text())) errs.push('console: ' + m.text()); });
  const t0 = Date.now();
  await p.goto('file://' + process.cwd() + '/' + (process.env.PAGE || 'test.html'));
  await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  console.log('lastet på', Date.now() - t0, 'ms');
  const r = await p.evaluate(async () => {
    await startMountain('mid'); sk.hold = false;
    const y0 = sk.pos.y; for (let i = 0; i < 300; i++) skiFrame(1 / 60);
    return { region: REGION.id, mode, piste: sk.piste && sk.piste.name, fall: Math.round(y0 - sk.pos.y), v: Math.round(sk.vel.length() * 3.6), lifts: G.lifts.length, slopes: G.slopes.length, park: G.park.length };
  });
  console.log('fjellet', JSON.stringify(r));
  await p.evaluate(() => mtnMap()); await p.waitForTimeout(500);
  console.log('kart', await p.evaluate(() => !!document.querySelector('#modal .mtnmap') && document.querySelectorAll('.mm-asb').length));
  console.log('feil:', errs.length ? errs.slice(0, 8).join('\n') : 'ingen'); await b.close();
})();
