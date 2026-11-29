// Lotta i løypa: antall, et bilde bak skiløperen, og at du ramler når du kjører rett på henne. node tests/lottashot.js
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8766', PAGE = process.env.PAGE || 'test-dev.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 640, height: 400 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
  await p.goto(BASE + '/' + PAGE); await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  const info = await p.evaluate(async () => {
    await startMountain('summit');
    const L = LOTTA.list, P = sk.piste || Object.values(MTN.built.slopes).find(q => !mtnNoPeople(q) && !q._roll);
    let tot = 0; for (const q of Object.values(MTN.built.slopes)) if (!mtnNoPeople(q) && !q._roll && q.len2 >= 120) tot += q.len2;
    // Nærmeste Lotta nedover fra der du står: still deg 12 m ovenfor og kjør rett på
    let best = null, bd = 1e9; for (const q of L) { const d = Math.hypot(q.x - sk.pos.x, q.z - sk.pos.z); if (d < bd) { bd = d; best = q; } }
    window.__L = best; return { n: L.length, km: Math.round(tot) / 1000, near: Math.round(bd), tri: LOTTA.mesh.geometry.attributes.position.count / 3 };
  });
  console.log('Lotta', JSON.stringify(info));
  // Bilde: kamera litt ovenfor henne
  await p.evaluate(() => { const L = window.__L; placeSkier(L.x - Math.sin(L.up) * 9, L.z - Math.cos(L.up) * 9, L.up); window.__raf = 0; (function f() { window.__raf++; requestAnimationFrame(f); })(); });
  await p.waitForFunction(() => window.__raf > 30, null, { timeout: 600000, polling: 200 });
  await p.screenshot({ path: 'shots/lotta-1.png' });
  await p.evaluate(() => { const L = window.__L; camera.position.set(L.x + Math.sin(L.hd) * 3.2, L.y + 1.5, L.z + Math.cos(L.hd) * 3.2); camera.lookAt(L.x, L.y + 0.9, L.z); window.skiFrame = () => {}; window.__f0 = window.__raf; });
  await p.waitForFunction(() => window.__raf > window.__f0 + 3, null, { timeout: 600000, polling: 200 });
  await p.screenshot({ path: 'shots/lotta-2.png' });
  await b.close();
  // Treff: ny side, kjør rett på i 12 m/s
  const b2 = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const q = await b2.newPage({ viewport: { width: 320, height: 200 } });
  await q.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
  await q.goto(BASE + '/' + PAGE); await q.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  const hit = await q.evaluate(async () => {
    await startMountain('summit'); sk.hold = false;
    let best = null, bd = 1e9; for (const L of LOTTA.list) { const d = Math.hypot(L.x - sk.pos.x, L.z - sk.pos.z); if (d < bd) { bd = d; best = L; } }
    const L = best, ux = Math.sin(L.up), uz = Math.cos(L.up);
    placeSkier(L.x - ux * 6, L.z - uz * 6, L.up); sk.vel.set(ux * 12, 0, uz * 12);
    const msgs = []; let minD = 1e9;
    for (let i = 0; i < 90; i++) { keys.clear(); sk.psi = L.up; skiFrame(1 / 60); mtnLifeStep(1 / 60); minD = Math.min(minD, Math.hypot(sk.pos.x - L.x, sk.pos.z - L.z)); if (sk.crashMsg && !msgs.includes(sk.crashMsg)) msgs.push(sk.crashMsg); }
    return { minD: +minD.toFixed(2), msgs, hit: L.hit > 0 };
  });
  console.log('treff', JSON.stringify(hit));
  console.log('feil:', errs.length ? errs.slice(0, 5).join(' | ') : 'ingen');
  await b2.close();
})();
