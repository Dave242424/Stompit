const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } });
  await p.goto('http://127.0.0.1:8765/test.html');
  await p.waitForFunction(() => typeof SYNTH !== 'undefined' && SYNTH.mountain, null, { timeout: 300000 });
  const r = await p.evaluate(() => {
    const H = (x, z) => SYNTH.mountain.h(x, z), D = crsMake(COURSE), L = D.zEnd - COURSE.z0, prof = s => crsY(COURSE, COURSE.z0 + s) - COURSE.y0;
    const segD = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l)); return Math.hypot(px - ax - dx * t, pz - az - dz * t); };
    const lines = mtnLines().filter(l => l.k !== 'park'), lifts = MTN.lifts.filter(l => l[0] !== 'Park Express');
    const out = [];
    for (let x0 = -2600; x0 <= 1000; x0 += 40) for (let z0 = -800; z0 <= 2700; z0 += 40) for (let dir = -40; dir <= 40; dir += 5) {
      // Retning: dir grader fra fallinja ved start (glattet over 150 m)
      const e = 75, gx = (H(x0 + e, z0) - H(x0 - e, z0)) / (2 * e), gz = (H(x0, z0 + e) - H(x0, z0 - e)) / (2 * e), g = Math.hypot(gx, gz); if (g < 0.08) continue;
      const a = Math.atan2(-gx, -gz) + dir * Math.PI / 180, tx = Math.sin(a), tz = Math.cos(a);
      // Tverrhelling: løypa skal gå rett ned, ikke på skrå: vinkelen mot fallinja langs linja
      let res = [], skew = 0;
      for (let s = 0; s <= L; s += 10) { const px = x0 + tx * s, pz = z0 + tz * s; res.push(H(px, pz) - (H(x0, z0) + prof(s))); if (s % 100 === 0) { const hx = (H(px + 30, pz) - H(px - 30, pz)) / 60, hz = (H(px, pz + 30) - H(px, pz - 30)) / 60, fl = Math.atan2(-hx, -hz); skew = Math.max(skew, Math.abs(Math.atan2(Math.sin(fl - a), Math.cos(fl - a)))); } }
      const off = (Math.max(...res) + Math.min(...res)) / 2, range = Math.max(...res) - Math.min(...res);
      if (skew > 0.35 || range > 45) continue;
      let clr = 1e9; for (let s = 0; s <= L; s += 25) { const px = x0 + tx * s, pz = z0 + tz * s; for (const l of lines) for (let k = 0; k < l.pts.length - 1; k++) clr = Math.min(clr, segD(px, pz, ...l.pts[k], ...l.pts[k + 1]) - l.w / 2 - 45); for (const [, , A, B] of lifts) clr = Math.min(clr, segD(px, pz, A[0], A[1], B[0], B[1]) - 55); }
      out.push({ x0, z0, xe: Math.round(x0 + tx * L), ze: Math.round(z0 + tz * L), dir, skew: +(skew * 57.3).toFixed(0), range: Math.round(range), top: Math.round(H(x0, z0)), clr: Math.round(clr) });
    }
    return { L: Math.round(L), drop: Math.round(-prof(L)), best: out.filter(q => q.clr > -5).sort((a, b) => a.range + a.skew * 0.4 - (b.range + b.skew * 0.4)).slice(0, 20) };
  });
  console.log('løype', r.L, 'm, fall', r.drop, 'm');
  for (const q of r.best) console.log(JSON.stringify(q));
  await b.close();
})();
