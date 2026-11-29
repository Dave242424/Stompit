// Let etter en plass for parken på Stomp Mountain: rett fallinje på ~800 m med snitthelling rundt 0,16, lite tverrhelling,
// og god avstand til andre løyper og heiser. Bruker det urørte terrenget (SYNTH.mountain.h).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } });
  await p.goto((process.env.BASE || 'http://127.0.0.1:8765') + '/' + (process.env.PAGE || 'test.html'));
  await p.waitForFunction(() => typeof SYNTH !== 'undefined' && SYNTH.mountain, null, { timeout: 300000 });
  const r = await p.evaluate(() => {
    const H = (x, z) => SYNTH.mountain.h(x, z), L = 820, out = [];
    const lines = mtnLines().filter(l => l.k !== 'park'), lifts = MTN.lifts.filter(l => l[0] !== 'Park Express');
    const segD = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l)); return Math.hypot(px - ax - dx * t, pz - az - dz * t); };
    for (let x0 = -2600; x0 <= 600; x0 += 50) for (let z0 = -600; z0 <= 2600; z0 += 50) {
      // Fallinjen: følg gradienten (glattet over 40 m) 820 m nedover
      let x = x0, z = z0; const path = [[x, z]];
      for (let s = 0; s < L; s += 10) { const e = 20, gx = (H(x + e, z) - H(x - e, z)) / (2 * e), gz = (H(x, z + e) - H(x, z - e)) / (2 * e), g = Math.hypot(gx, gz) || 1e-6; x -= gx / g * 10; z -= gz / g * 10; path.push([x, z]); }
      const [xe, ze] = path[path.length - 1], dl = Math.hypot(xe - x0, ze - z0); if (dl < L * 0.92) continue;
      const tx = (xe - x0) / dl, tz = (ze - z0) / dl;
      let dev = 0; for (const [px, pz] of path) dev = Math.max(dev, Math.abs((px - x0) * tz - (pz - z0) * tx));
      if (dev > 45) continue;
      const g = (H(x0, z0) - H(x0 + tx * L, z0 + tz * L)) / L; if (g < 0.1 || g > 0.24) continue;
      // Tverrhelling og helling på biter av 80 m langs den rette linja
      let cross = 0, gmin = 9, gmax = -9;
      for (let s = 0; s <= L; s += 40) { const px = x0 + tx * s, pz = z0 + tz * s, c = (H(px + tz * 40, pz - tx * 40) - H(px - tz * 40, pz + tx * 40)) / 80; cross = Math.max(cross, Math.abs(c)); if (s + 80 <= L) { const gg = (H(px, pz) - H(px + tx * 80, pz + tz * 80)) / 80; gmin = Math.min(gmin, gg); gmax = Math.max(gmax, gg); } }
      // Avstand til andre løyper og heiser (kantene)
      let clr = 1e9;
      for (let s = 0; s <= L; s += 20) { const px = x0 + tx * s, pz = z0 + tz * s; for (const l of lines) for (let k = 0; k < l.pts.length - 1; k++) clr = Math.min(clr, segD(px, pz, ...l.pts[k], ...l.pts[k + 1]) - l.w / 2 - 50); for (const [, , a, b2] of lifts) clr = Math.min(clr, segD(px, pz, a[0], a[1], b2[0], b2[1]) - 60); }
      out.push({ x0, z0, xe: Math.round(xe), ze: Math.round(ze), top: Math.round(H(x0, z0)), g: +g.toFixed(3), gmin: +gmin.toFixed(2), gmax: +gmax.toFixed(2), cross: +cross.toFixed(2), dev: Math.round(dev), clr: Math.round(clr), dir: Math.round(Math.atan2(tx, tz) * 57.3) });
    }
    return out.filter(q => q.clr > 0).sort((a, b) => (Math.abs(a.g - 0.16) + a.cross * 0.5 + (a.gmax - a.gmin) * 0.5) - (Math.abs(b.g - 0.16) + b.cross * 0.5 + (b.gmax - b.gmin) * 0.5)).slice(0, 25);
  });
  for (const q of r) console.log(JSON.stringify(q));
  await b.close();
})();
