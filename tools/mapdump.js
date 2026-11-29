// Data fra det ferdig bygde Stomp Mountain til kartbildet: skog, rydding, berg, høyder, bygg, park, hoppbakke, heiser, løyper
// node tools/mapdump.js [ut.json]
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 800, height: 450 } });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'low'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto((process.env.BASE || 'http://127.0.0.1:8766') + '/' + (process.env.PAGE || 'test-dev.html'));
  await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  const d = await p.evaluate(async () => {
    await startMountain('mid');
    const b64 = a => { let s = ''; const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
    return {
      N, CELL, HALF, CR, forest: b64(FOREST), clear: b64(CLEAR), cover: b64(COVER), hm: b64(HM),
      bldgs: G.bldgs.map(B => ({ t: B.type, x: B.x, z: B.z, rot: B.rot || 0, s: bsize(B.type) })),
      park: G.park.map(o => ({ t: o.type, x: o.x, z: o.z, cx: o.cx, cz: o.cz, dx: o.dx, dz: o.dz, len: o.len || (o.T && o.T.len) || 0, w: (o.T && o.T.w) || 0, kind: o.T && o.T.kind, lk: o.prof ? o.prof.lk : 0, uk: o.prof ? o.prof.uk : 0, ue: o.prof ? o.prof.ue : 0 })),
      lifts: G.lifts.map(L => ({ name: L.name, type: L.type, a: [L.a.x, L.a.z], b: [L.b.x, L.b.z] })),
      pistes: Object.entries(MTN.built.slopes).map(([k, P]) => ({ k, w: P.width, pts: P.samples.filter((s, i) => i % 3 === 0).map(s => [Math.round(s.x), Math.round(s.z)]) })),
      parkFrame: typeof MTN_PARK !== 'undefined' ? { A: MTN_PARK.A, d: MTN_PARK.fr.d, m: MTN_PARK.fr.m, L: MTN_PARK.fr.L, W: MTN_PARK.W, F: MTN_PARK.F } : null,
    };
  });
  fs.writeFileSync(process.argv[2] || 'tools/mapdump.json', JSON.stringify(d));
  console.log('ok bygg', d.bldgs.length, 'park', d.park.length, 'heiser', d.lifts.length, 'feil:', errs.length ? errs.join(' | ') : 'ingen'); await b.close();
})();
