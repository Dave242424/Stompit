// Hoppene i en slopestyle-løype: kjør hvert hopp rett fram med farten løypa er regnet for (og 15 % mindre og mer),
// og se hvor du lander: før kulen (bordet), i unnarennet (bra) eller etter det (flata), og hvor hardt.
// node tests/coursejump.js <preset-id | mountain>
const { chromium } = require('playwright');
const which = process.argv[2] || 'stompcourse';
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 480, height: 270 } });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'low'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message + ' | ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/' + (process.env.PAGE || 'test.html'));
  await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  const r = await p.evaluate(async which => {
    if (which === 'mountain') { await startMountain('park'); } else { await startPreset(which); if (sk.comp) sk.comp.count = 0; }
    sk.hold = false; window.frame = () => {};
    const kicks = G.park.filter(o => o.T.kind === 'kick' && o.vIn).sort((a, b) => (a.x - b.x) * 0 + (hAt(b.x, b.z) - hAt(a.x, a.z)));
    const out = [];
    for (const o of kicks) for (const f of [0.85, 1, 1.15]) {
      const P = o.prof, back = 50, v0 = o.vIn * f;
      keys.clear(); sk.crash = 0; sk.save = null; sk.wobble = 0; sk.combo = null; sk.landTag = null;
      // Start på dekket foran hoppkanten, i fartsretningen, med farten som gir vIn ved foten av kanten (litt mer for dekket)
      // Start 50 m foran hoppkanten med farten langs bakken; farten justeres underveis så den er v0 ved foten av hoppkanten
      const sx = o.x - o.dx * back, sz = o.z - o.dz * back, sl = (hS(sx - o.dx, sz - o.dz) - hS(sx + o.dx, sz + o.dz)) / 2;
      placeSkier(sx, sz, Math.atan2(o.dx, o.dz)); sk.hold = false; const n0 = Math.hypot(1, sl); sk.vel.set(o.dx * v0 / n0, -sl * v0 / n0, o.dz * v0 / n0);
      let fixed = false; const v = v0;
      let took = null, land = null, maxAir = 0; const pre = [];
      for (let i = 0; i < 60 * 9; i++) {
        const u0 = (sk.pos.x - o.x) * o.dx + (sk.pos.z - o.z) * o.dz;
        // Ved foten av hoppkanten: farten settes til akkurat v0 (samme retning), så alle tre fartene testes som planlagt
        if (!fixed && u0 >= -0.5 && sk.ground) { fixed = true; sk.vel.multiplyScalar(v0 / sk.vel.length()); }
        const g0 = sk.ground; skiFrame(1 / 60);
        const u = (sk.pos.x - o.x) * o.dx + (sk.pos.z - o.z) * o.dz;
        // Småhopp før hoppkanten telles for seg (de skal ikke finnes); selve hoppet er det som letter ved kanten
        if (g0 && !sk.ground && !took) { if (u > P.lk - 2.5) took = { u: +u.toFixed(1), v: Math.round(sk.vel.length() * 3.6) }; else pre.push(+u.toFixed(1)); }
        if (took && !sk.ground) maxAir = Math.max(maxAir, sk.air);
        if (took && !land && sk.ground) { land = { u: +u.toFixed(1), air: +maxAir.toFixed(2), vn: +(sk.landKick || 0).toFixed(1) }; }
        if (sk.crash > 0) { land = Object.assign(land || {}, { fall: sk.msg }); break; }
        if (land && sk.ground && (sk.landTag || sk.crash)) break;
      }
      const where = !land ? 'ingen landing' : land.u < P.uk - 1 ? 'på bordet' : land.u <= P.uk + 2 ? 'på kulen' : land.u < P.ue - 2 ? 'i unnarennet' : 'i flata';
      out.push({ hopp: Math.round(o.z), x: Math.round(o.x), fart: Math.round(f * 100) + '%', kmt: Math.round(v * 3.6), småhopp: pre, lettet: took, landet: land, sted: where, kule: +P.uk.toFixed(1), slutt: +P.ue.toFixed(1), bord: +P.gap.toFixed(1), unnarenn: +(Math.atan(P.tanL) * 57.3).toFixed(0) + '°', tag: sk.landTag ? sk.landTag.txt : null });
    }
    return out;
  }, which);
  for (const q of r) console.log(JSON.stringify(q));
  console.log('feil:', errs.length ? errs.slice(0, 5).join('\n') : 'ingen'); await b.close();
})();
