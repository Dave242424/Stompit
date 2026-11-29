/* ================= Landsbyen 2: flere bygg, med detaljer ================= */
// Seks nye bygg: tømmerhytte av ekte rundstokker med endeved og laft, rekkehus i tre farger med liggende panel og
// stakittgjerde, fjellstue med glassveranda, badstue med to stamper, grendehus med klokketårn og et stabbur som
// husflidsbutikk. Teksturene er tegnet i dobbel oppløsning med årer, kvister, skjøter og spikerhoder, så du ser hver
// planke når du zoomer inn. Alt slås sammen per materiale, så et bygg er fortsatt bare noen få tegnekall.
Object.assign(VSTYLE, { log: { beds: 6, rent: 2400 }, townhouse: { beds: 18, rent: 2050 } });
for (const t of ['inn', 'sauna', 'hall', 'craft']) VSERV.add(t);
const VC2 = {
  end: C3(0xC9A47A), chink: C3(0x2A2119), iron: C3(0x1E1F21), gold: C3(0xC9A23A), cream: C3(0xEFEAE0), shingle: C3(0x6A5A4A),
  roofDark: C3(0x3C3A3A), towel: [C3(0xE8E4DA), C3(0xC8302A), C3(0x2E5E8A)], grass: [C3(0x4E7A30), C3(0x5E8A38), C3(0x6E9440), C3(0x46702C)],
};

/* ---------- Teksturer ---------- */
// Årer: tynne, svakt bølgete linjer langs planken. horiz = planken ligger (årene går langs x)
function woodGrain(c, x0, y0, w, h, horiz, n, R) {
  for (let k = 0; k < n; k++) {
    const o = R(), amp = 0.6 + R() * 1.6, f = 0.01 + R() * 0.03, ph = R() * 6;
    c.strokeStyle = `rgba(0,0,0,${0.035 + 0.06 * R()})`; c.lineWidth = 0.7 + R() * 0.8; c.beginPath();
    if (horiz) { const y = y0 + o * h; for (let x = x0; x <= x0 + w; x += 8) { const yy = y + Math.sin(x * f + ph) * amp; x === x0 ? c.moveTo(x, yy) : c.lineTo(x, yy); } }
    else { const x = x0 + o * w; for (let y = y0; y <= y0 + h; y += 8) { const xx = x + Math.sin(y * f + ph) * amp; y === y0 ? c.moveTo(xx, y) : c.lineTo(xx, y); } }
    c.stroke();
  }
}
// Kvist: mørk kjerne, en lysere ring og årer som bøyer rundt
function woodKnot(c, x, y, r, horiz, R) {
  const rx = horiz ? r * 1.6 : r, ry = horiz ? r : r * 1.6;
  for (let k = 3; k >= 1; k--) { c.strokeStyle = `rgba(40,25,10,${0.08 * k})`; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, rx + k * 2.2, ry + k * 2.2, 0, 0, TAU); c.stroke(); }
  c.fillStyle = 'rgba(60,35,15,0.55)'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
  c.fillStyle = 'rgba(20,10,5,0.4)'; c.beginPath(); c.ellipse(x + rx * 0.15, y, rx * 0.45, ry * 0.45, 0, 0, TAU); c.fill();
  void R;
}
function villageMats2() {
  villageMats(); if (KM.plank) return KM;
  const R = kitRnd, L = o => new THREE.MeshLambertMaterial(o);
  // Liggende panel (dobbeltfalset): 13 bord på 2 m, lys overkant, skygge under hvert omlegg, spikerhoder ved stenderne
  const plank = kitTex((c, S) => {
    const n = 13, bh = S / n;
    for (let i = 0; i < n; i++) {
      const y = i * bh, v = 196 + Math.floor(R() * 30);
      c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(0, y, S, bh);
      woodGrain(c, 0, y + 2, S, bh - 6, true, 9, R);
      if (R() < 0.35) woodKnot(c, R() * S, y + bh * (0.35 + R() * 0.3), 2 + R() * 2.5, true, R);
      if (R() < 0.3) { const jx = R() * S; c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(jx, y, 2, bh); c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(jx + 2, y, 1, bh); }
      c.fillStyle = 'rgba(255,255,255,0.38)'; c.fillRect(0, y, S, 2);
      const g = c.createLinearGradient(0, y + bh - 8, 0, y + bh); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.5)'); c.fillStyle = g; c.fillRect(0, y + bh - 8, S, 8);
      for (const nx of [0.15, 0.45, 0.75]) { c.fillStyle = 'rgba(30,30,30,0.55)'; c.beginPath(); c.arc(nx * S + (R() - 0.5) * 3, y + 7, 1.6, 0, TAU); c.fill(); }
    }
  }, 512);
  // Trespon på tak: rader med spon i ulik bredde, mørke spalter og skygge under hver rad
  const shingle = kitTex((c, S) => {
    c.fillStyle = '#4a4a4a'; c.fillRect(0, 0, S, S);
    const rows = 16, rh = S / rows;
    for (let r = 0; r < rows; r++) {
      let x = -R() * 40;
      while (x < S) {
        const w = 22 + R() * 36, v = 150 + Math.floor(R() * 70);
        c.fillStyle = `rgb(${v},${v},${v - 6})`; c.fillRect(x + 1.5, r * rh, w - 3, rh + 2);
        woodGrain(c, x + 2, r * rh, w - 4, rh, false, 3, R);
        const g = c.createLinearGradient(0, r * rh + rh - 6, 0, r * rh + rh + 2); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)');
        c.fillStyle = g; c.fillRect(x + 1.5, r * rh + rh - 6, w - 3, 8);
        x += w;
      }
    }
  }, 512);
  // Rundstokk: årer og tørkesprekker på langs, kvister der greinene satt
  const logr = kitTex((c, S) => {
    c.fillStyle = '#cdcdcd'; c.fillRect(0, 0, S, S);
    for (let k = 0; k < 4000; k++) { const v = 180 + Math.floor(R() * 60); c.fillStyle = `rgba(${v},${v},${v},0.35)`; c.fillRect(R() * S, R() * S, 1, 3 + R() * 8); }
    woodGrain(c, 0, 0, S, S, false, 46, R);
    for (let k = 0; k < 5; k++) { const x = R() * S, y = R() * S, l = 40 + R() * 120; c.strokeStyle = 'rgba(30,20,10,0.5)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - 0.5) * 4, y + l); c.stroke(); }
    for (let k = 0; k < 4; k++) woodKnot(c, R() * S, R() * S, 3 + R() * 4, false, R);
  }, 512);
  // Endeved: årringer rundt margen, en mørkere ring ytterst og noen sprekker fra midten
  const logend = kitTex((c, S) => {
    const m = S / 2; c.fillStyle = '#d8d8d8'; c.fillRect(0, 0, S, S);
    for (let r = 4; r < m - 8; r += 4 + R() * 5) { c.strokeStyle = `rgba(80,55,30,${0.18 + 0.2 * R()})`; c.lineWidth = 1 + R() * 1.2; c.beginPath(); c.arc(m + (R() - 0.5) * 2, m + (R() - 0.5) * 2, r, 0, TAU); c.stroke(); }
    c.strokeStyle = 'rgba(40,25,12,0.75)'; c.lineWidth = 9; c.beginPath(); c.arc(m, m, m - 5, 0, TAU); c.stroke();
    c.fillStyle = 'rgba(70,45,20,0.6)'; c.beginPath(); c.arc(m, m, 4, 0, TAU); c.fill();
    for (let k = 0; k < 3; k++) { const a = R() * TAU, l = m * (0.4 + R() * 0.45); c.strokeStyle = 'rgba(30,18,8,0.6)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(m, m); c.lineTo(m + Math.cos(a) * l, m + Math.sin(a) * l); c.stroke(); }
  }, 256);
  for (const [k, t] of [['plank', plank], ['shingle', shingle], ['logr', logr], ['logend', logend]]) KM[k] = L({ vertexColors: true, map: t });
  KTEX.plank = 1; KTEX.shingle = 1;
  return KM;
}

/* ---------- Deler ---------- */
// Skalerer uv på en geometri, så teksturen får riktig størrelse i meter
function uvScale(g, su, sv) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return g; }
// Rundstokk langs x (axis 0) eller z (axis 1) med endeved i begge ender. Teksturen er i meter rundt og på langs.
function vLog(K, axis, len, x, y, z, col, r = 0.17, ends = true) {
  const g = new THREE.CylinderGeometry(r, r * 1.03, len, 10, 1, true), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * TAU * r / 2, uv.getY(i) * len / 2);
  kitAdd(K, 'logr', g, axis ? mtx(x, y, z, Math.PI / 2, 0, 0) : mtx(x, y, z, 0, 0, Math.PI / 2), col);
  if (ends) for (const e of [-1, 1]) kitAdd(K, 'logend', new THREE.CircleGeometry(r, 10), axis ? mtx(x, y, z + e * len / 2, 0, e > 0 ? 0 : Math.PI, 0) : mtx(x + e * len / 2, y, z, 0, e * Math.PI / 2, 0), VC2.end);
}
// Laftet vegg: n omganger med stokker, kuttet der dører og vinduer er. ops: [a0, a1, y0, y1] langs veggen.
function vLogWall(K, axis, len, x, z, y0, n, step, col, ops = [], r = 0.17) {
  if (y0 < 1.2) kitWallMark(K, x, z, len, axis ? (x >= 0 ? Math.PI / 2 : -Math.PI / 2) : (z >= 0 ? 0 : Math.PI));
  for (let i = 0; i < n; i++) {
    const y = y0 + i * step; let segs = [[-len / 2, len / 2]];
    for (const [a0, a1, oy0, oy1] of ops) if (y + r * 0.6 > oy0 && y - r * 0.6 < oy1) segs = segs.flatMap(([s0, s1]) => a1 <= s0 || a0 >= s1 ? [[s0, s1]] : [[s0, a0], [a1, s1]].filter(([p, q]) => q - p > 0.25));
    for (const [s0, s1] of segs) { const c = (s0 + s1) / 2; vLog(K, axis, s1 - s0, axis ? x : x + c, y, axis ? z + c : z, col, r); }
  }
}
// Foring rundt en åpning i laftet: brede bord som dekker stokkendene (vendt mot +z før dreiing)
function vCasing(K, x, y0, y1, w, z, ry, col, depth = 0.42) {
  kitAt(K, x, 0, z, ry, () => {
    const h = y1 - y0;
    for (const s of [-1, 1]) kb(K, 'flat', 0.14, h + 0.14, depth, col, s * (w / 2 + 0.07), y0 + h / 2, 0);
    kb(K, 'flat', w + 0.42, 0.16, depth + 0.04, col, 0, y1 + 0.08, 0);
    if (y0 > 0.6) kb(K, 'flat', w + 0.3, 0.1, depth, col, 0, y0 - 0.05, 0);
  });
}
// Gresstuer og blomster på torvtaket (vises bare om sommeren)
function vTurfTufts(K, w, d, y, a, seed, n = 44) {
  const R = mulberry32(seed), ta = Math.tan(a), half = d / 2;
  for (let k = 0; k < n; k++) {
    const x = (R() - 0.5) * (w - 0.6), dz = (R() * 2 - 1) * (half + 0.35), yy = y + (half - Math.abs(dz)) * ta + 0.14;
    kitAdd(K, 'flower', new THREE.ConeGeometry(0.1 + R() * 0.08, 0.28 + R() * 0.25, 4), mtx(x, yy + 0.12, dz, 0, R() * 3, 0), VC2.grass[k % 4]);
    if (R() < 0.25) kb(K, 'flower', 0.07, 0.07, 0.07, FLOWER_COLS[k % FLOWER_COLS.length], x + 0.12, yy + 0.3, dz);
  }
}
// Smijernsbeslag på en plankedør: to lange hengsler og en ring
function vHinges(K, x, y, z, w, ry) {
  kitAt(K, x, y, z, ry, () => {
    for (const hy of [0.45, 1.65]) kb(K, 'flat', w * 0.75, 0.07, 0.03, VC2.iron, -w * 0.08, hy, 0.09);
    kitAdd(K, 'flat', new THREE.TorusGeometry(0.07, 0.015, 4, 10), mtx(w * 0.3, 1.05, 0.1), VC2.iron);
  });
}
// Stakittgjerde langs x fra x0 til x1, med åpninger (gates) der det skal være port
function vPicket(K, x0, x1, z, col, gates = []) {
  for (let x = x0; x <= x1; x += 0.15) { if (gates.some(([a, b]) => x > a && x < b)) continue; kb(K, 'flat', 0.08, 0.95, 0.03, col, x, 0.48, z); kitAdd(K, 'flat', new THREE.ConeGeometry(0.06, 0.1, 4), mtx(x, 1.0, z, 0, Math.PI / 4, 0), col); }
  let s = x0;
  for (const [a, b] of [...gates, [x1, x1]]) { if (a - s > 0.2) for (const hy of [0.3, 0.75]) kb(K, 'flat', a - s, 0.07, 0.04, col, (a + s) / 2, hy, z - 0.035); s = b; }
}
// Stamp: stående staver med to jernbånd, vann oppå og en vedfyrt ovn ved siden av
function vHotTub(K, x, y, z, seed) {
  const r = 1.0, h = 0.95, g = new THREE.CylinderGeometry(r, r * 1.05, h, 22, 1, true), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * TAU * r / 2, uv.getY(i) * h / 2);
  kitAdd(K, 'boards', g, mtx(x, y + h / 2, z), C3(0x9A6A3E));
  for (const hy of [0.2, 0.78]) kitAdd(K, 'flat', new THREE.CylinderGeometry(r * 1.02 + 0.01, r * 1.04 + 0.01, 0.06, 22, 1, true), mtx(x, y + hy, z), VC2.iron);
  kitAdd(K, 'flat', new THREE.TorusGeometry(r - 0.02, 0.05, 4, 22), mtx(x, y + h, z, Math.PI / 2, 0, 0), C3(0x7A5232));
  kitAdd(K, 'water', new THREE.CircleGeometry(r - 0.05, 22), mtx(x, y + h - 0.12, z, -Math.PI / 2, 0, 0), null); smokeMark(K, x, y + h, z, 1);
  smokeMark(K, x + r + 0.45, y + 2.25, z);
  kb(K, 'flat', 0.5, 0.75, 0.5, VC2.iron, x + r + 0.45, y + 0.38, z);
  kitAdd(K, 'flat', new THREE.CylinderGeometry(0.07, 0.07, 1.4, 8), mtx(x + r + 0.45, y + 1.45, z), VC2.iron);
  for (let i = 0; i < 2; i++) kb(K, 'boards', 0.8, 0.14, 0.32, KC.deck, x, y + 0.12 + i * 0.3, z + r + 0.2 + (1 - i) * 0.3, 0, 0, true);
  void seed;
}

/* ---------- Byggene ---------- */
// Tømmerhytte: ekte rundstokker med laftehoder som stikker ut på hjørnene, endeved, foringer rundt vinduene,
// plankedør med smijern, torvtak med torvvol og gresstuer, steinpipe, vedstabel og hoggestabbe med øks
function kitLogCabin(g, B) {
  villageMats2(); const K = kit(), dec = decorOf(B), sd = B.id * 11 + 5;
  const W = 8.4, D = 6.4, n = 9, step = 0.31, y0 = 0.42, H = y0 + n * step + 0.06, a = 0.52, ta = Math.tan(a);
  const wood = [C3(0x9A6A42), C3(0x8A5A36), C3(0xA67A4E)][B.id % 3], trim = [VC.white, C3(0x2F4A3A), C3(0x7A2A22)][(B.id >> 1) % 3];
  kitAt(K, 0, GL, -1.0, 0, () => {
    kb(K, 'stone', W + 0.6, 1.3, D + 0.6, VC.stone, 0, -0.32, 0);
    kb(K, 'flat', W - 0.12, H - 0.25, D - 0.12, VC2.chink, 0, (H + 0.25) / 2, 0);
    const door = [-2.95, -1.85, 0.3, 2.5], w1 = [-0.3, 0.9, 1.05, 2.15], w2 = [1.65, 2.85, 1.05, 2.15];
    vLogWall(K, 0, W + 0.7, 0, D / 2, y0, n, step, wood, [door, w1, w2]);
    vLogWall(K, 0, W + 0.7, 0, -D / 2, y0, n, step, wood, [[-1.9, -0.9, 1.05, 2.05]]);
    vLogWall(K, 1, D + 0.7, W / 2, 0, y0 + step / 2, n, step, wood, [[-0.5, 0.5, 1.05, 2.05]]);
    vLogWall(K, 1, D + 0.7, -W / 2, 0, y0 + step / 2, n, step, wood, [[0.2, 1.2, 1.05, 2.05]]);
    // Vinduene sitter inne i laftet, med foring rundt og fire ruter
    const lit = { lit: true, trim };
    for (const [a0, a1, b0, b1] of [w1, w2]) { const x = (a0 + a1) / 2; kitWindow(K, x, (b0 + b1) / 2, D / 2 + 0.02, a1 - a0 - 0.1, b1 - b0 - 0.1, 0, lit); vCasing(K, x, b0, b1, a1 - a0, D / 2, 0, trim); if (dec.flowers) vFlowers(K, a1 - a0, x, b0 - 0.2, D / 2 + 0.36, 0, sd + x); }
    kitWindow(K, -1.4, 1.55, -D / 2 - 0.02, 0.9, 0.9, Math.PI, lit); vCasing(K, -1.4, 1.05, 2.05, 1.0, -D / 2, Math.PI, trim);
    kitWindow(K, W / 2 + 0.02, 1.55, 0, 0.9, 0.9, Math.PI / 2, lit); vCasing(K, W / 2, 1.05, 2.05, 1.0, 0, Math.PI / 2, trim);
    kitWindow(K, -W / 2 - 0.02, 1.55, 0.7, 0.9, 0.9, -Math.PI / 2, lit); vCasing(K, -W / 2, 1.05, 2.05, 1.0, 0.7, -Math.PI / 2, trim);
    // Raftestokk øverst på langveggene, så det ikke blir en glipe opp mot taket
    for (const s of [-1, 1]) vLog(K, 0, W + 0.9, 0, H - 0.1, s * D / 2, wood, 0.14);
    // Plankedør med smijernsbeslag, og et lite tak av spon over trappen
    kitDoor(K, -2.4, 0.3, D / 2 + 0.04, 0, C3(0x5A3A22), { trim, canopy: false, h: 2.1, w: 1.0 });
    for (let i = 0; i < 6; i++) kb(K, 'flat', 0.02, 2.0, 0.03, C3(0x3A2414), -2.85 + i * 0.18, 1.35, D / 2 + 0.12);
    vHinges(K, -2.4, 0.3, D / 2 + 0.04, 1.0, 0);
    vCasing(K, -2.4, 0.3, 2.5, 1.1, D / 2, 0, trim);
    for (const s of [-1, 1]) kb(K, 'flat', 0.14, 2.6, 0.14, wood, -2.4 + s * 0.85, 1.6, D / 2 + 1.05);
    kb(K, 'shingle', 2.2, 0.1, 1.4, VC2.shingle, -2.4, 2.95, D / 2 + 0.7, 0, 0.28);
    kb(K, 'snow', 2.1, 0.1, 1.3, null, -2.4, 3.04, D / 2 + 0.68, 0, 0.28);
    // Torvtak: gavlene i stående bord, torvvol langs raftet og gresstuer om sommeren
    const dd = D + 0.36;
    kitGable(K, W + 0.5, dd, H, a, C3(0x6E8A44), { key: 'turf', ov: 0.6, oe: 0.55, wallKey: 'boards', wallCol: wood, bargeCol: C3(0x4A3020) });
    for (const s of [-1, 1]) vLog(K, 0, W + 1.7, 0, H - 0.5 * ta + 0.22, s * (dd / 2 + 0.5), C3(0x6A4A2E), 0.1);
    vTurfTufts(K, W + 1.4, dd, H, a, sd);
    kitWindow(K, W / 2 + 0.28, H + 0.75, 0, 0.6, 0.6, Math.PI / 2, lit);
    kitChimney(K, 2.3, kitRoofY(H, dd, a, -1.0) - 0.35, -1.0, 1.4);
    // Ute: vedstabel, hoggestabbe med øks, ski mot veggen og en benk
    vWoodpile(K, -W / 2 - 0.8, -1.4, Math.PI / 2, 3.0);
    kitAdd(K, 'logr', new THREE.CylinderGeometry(0.26, 0.28, 0.5, 10), mtx(-W / 2 - 1.2, 0.55, 1.6), C3(0x8A6A48));
    kitAdd(K, 'logend', new THREE.CircleGeometry(0.26, 10), mtx(-W / 2 - 1.2, 0.81, 1.6, -Math.PI / 2, 0, 0), VC2.end);
    kb(K, 'flat', 0.05, 0.75, 0.05, C3(0x9A7650), -W / 2 - 1.15, 1.05, 1.6, 0, 0.5); kb(K, 'flat', 0.06, 0.12, 0.22, KC.steel, -W / 2 - 1.15, 1.38, 1.78, 0, 0.5);
    for (let i = 0; i < 2; i++) kb(K, 'flat', 0.08, 1.75, 0.02, SKI_COLS[(B.id + i * 2) % SKI_COLS.length], 3.6 + i * 0.13, 1.25, D / 2 + 0.26, 0, -0.1);
    vBench(K, 0.9, D / 2 + 1.3, 0);
    if (dec.lanterns) { vLantern(K, -1.55, 1.9, D / 2 + 0.22); vLantern(K, -1.4, 0.32, D / 2 + 1.9); }
    if (dec.lights) vLights(K, [[-W / 2 - 0.6, H - 0.4, D / 2 + 0.95], [W / 2 + 0.6, H - 0.4, D / 2 + 0.95]], 'fairy', 0.4, 0.12);
    if (dec.xmas) { vWreath(K, -2.4, 1.85, D / 2 + 0.16); vLights(K, [[-W / 2 - 0.6, H - 0.45, D / 2 + 0.95], [W / 2 + 0.6, H - 0.45, D / 2 + 0.95]], 'xlight', 0.4, 0.14); vXmasTree(K, 3.7, 0.3, D / 2 + 2.2, 2.2); }
  });
  kitFlush(K, g);
}
// Rekkehus: tre boliger i hver sin farge med liggende panel, hvite hjørnebord, gavl mot gata, balkong, egen inngang
// med trapp og takoverbygg, og stakittgjerde med port foran hver hage
function kitTownhouse(g, B) {
  villageMats2(); const K = kit(), dec = decorOf(B), sd = B.id * 13 + 2;
  const uw = 6.4, D = 9, H = 5.6, a = 0.62, ta = Math.tan(a), W = uw * 3;
  const pal = [0xB8402E, 0xD4A748, 0xE9E4D6, 0x56707E, 0x6E7F56].map(C3), roof = [VC2.roofDark, VC.slate, C3(0x5A2A24)][B.id % 3];
  kitAt(K, 0, GL, -1.6, 0, () => {
    kb(K, 'stone', W + 0.3, 1.2, D + 0.3, VC.stone, 0, -0.3, 0);
    for (let i = 0; i < 3; i++) {
      const ux = (i - 1) * uw, col = pal[(B.id + i * 2) % pal.length], lit = { lit: (i + B.id) % 2 === 0, trim: VC.white };
      kb(K, 'plank', uw, H, D, col, ux, H / 2, 0);
      for (const s of [-1, 1]) for (const zz of [-1, 1]) kb(K, 'flat', 0.18, H, 0.18, VC.white, ux + s * (uw / 2 - 0.05), H / 2, zz * (D / 2 - 0.04));
      kb(K, 'flat', uw + 0.02, 0.16, D + 0.06, VC.white, ux, H / 2, 0);
      kitAt(K, ux, 0, 0, Math.PI / 2, () => kitGable(K, D, uw, H, a, roof, { key: 'metal', ov: 0.42, oe: 0.5, wallKey: 'plank', wallCol: col, bargeCol: VC.white }));
      // Forsiden: dør med takoverbygg og to trinn, stuevindu, balkong med dør oppe, lite vindu i gavlen
      kitDoor(K, ux - 1.7, 0.3, D / 2, 0, [C3(0x2B3A4A), C3(0x4A2A22), C3(0x2F4A3A)][i], { glass: true, trim: VC.white, w: 1.0 });
      kitWindow(K, ux + 1.1, 1.65, D / 2 + 0.01, 1.6, 1.4, 0, lit);
      kitWindow(K, ux + 1.6, 4.1, D / 2 + 0.01, 1.0, 1.2, 0, lit);
      kitWindow(K, ux - 0.9, 3.95, D / 2 + 0.01, 0.9, 1.9, 0, Object.assign({ cross: false }, lit));
      vBalcony(K, 2.4, 1.0, ux - 0.9, 3.0, D / 2 + 0.02, 0, C3(0xEDE9E0), dec, sd + i);
      kitWindow(K, ux, H + 1.0, D / 2 + 0.01, 0.7, 0.7, 0, lit);
      if (dec.flowers) vFlowers(K, 1.6, ux + 1.1, 0.85, D / 2 + 0.16, 0, sd + i * 3);
      // Baksiden: to vinduer i hver etasje
      for (const yy of [1.65, 4.1]) for (const xx of [-1.4, 1.4]) kitWindow(K, ux + xx, yy, -D / 2 - 0.01, 1.0, 1.2, Math.PI, lit);
      // Pipe og postkasse på stolpe
      kitAdd(K, 'flat', new THREE.CylinderGeometry(0.14, 0.14, 1.3, 10), mtx(ux + 1.4, kitRoofY(H, uw, a, 1.4) + 0.45, -1.8), VC.black); smokeMark(K, ux + 1.4, kitRoofY(H, uw, a, 1.4) + 1.15, -1.8);
      kb(K, 'flat', 0.08, 1.0, 0.08, C3(0x3A3A3A), ux - 0.8, 0.5, D / 2 + 3.0); kb(K, 'flat', 0.36, 0.26, 0.46, [C3(0xC8302A), C3(0x2E5E8A), C3(0x3A6A3A)][i], ux - 0.8, 1.1, D / 2 + 3.0);
      if (dec.lanterns) vLantern(K, ux - 2.4, 1.85, D / 2 + 0.2);
      if (dec.xmas) vWreath(K, ux - 1.7, 1.95, D / 2 + 0.1);
    }
    // Endeveggene: vinduer i begge etasjer
    for (const s of [-1, 1]) for (const yy of [1.65, 4.1]) for (const zz of [-2, 2]) kitWindow(K, s * (W / 2 + 0.01), yy, zz, 1.0, 1.2, s * Math.PI / 2, { lit: false, trim: VC.white });
    // Stakittgjerde med port til hver inngang
    vPicket(K, -W / 2 + 0.1, W / 2 - 0.1, D / 2 + 3.4, VC.white, [0, 1, 2].map(i => [(i - 1) * uw - 2.3, (i - 1) * uw - 1.1]));
    for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) kb(K, 'stone', 0.9, 0.08, 0.55, C3(0xA9A49A), (i - 1) * uw - 1.7, 0.3, D / 2 + 1.0 + k * 0.7);
    if (dec.lights) vLights(K, [[-W / 2, H - 0.2, D / 2 + 0.5], [W / 2, H - 0.2, D / 2 + 0.5]], 'fairy', 0.45, 0.2);
    if (dec.xmas) { vLights(K, [[-W / 2, H - 0.3, D / 2 + 0.5], [W / 2, H - 0.3, D / 2 + 0.5]], 'xlight', 0.4, 0.22); vXmasTree(K, W / 2 - 1.0, 0.3, D / 2 + 2.2, 2.0); }
  });
  kitFlush(K, g);
}
// Fjellstue: laftet første etasje, overetasje i liggende panel, sponkledd tak med to arker, glassveranda med bord
// innenfor, og en stor steinpipe på gavlen
function kitInn(g, B) {
  villageMats2(); const K = kit(), dec = decorOf(B);
  const W = 16, D = 10, H1 = 3.2, H2 = 2.8, a = 0.6, ta = Math.tan(a), Y = H1 + H2, wood = C3(0x7A4E2C), up = C3(0xB98A52);
  const lit = { lit: true, trim: VC.dark };
  kitAt(K, 0, GL, -2.6, 0, () => {
    kb(K, 'stone', W + 0.3, 1.0, D + 0.3, VC.stone, 0, 0.08, 0);
    kb(K, 'logs', W, H1, D, wood, 0, H1 / 2, 0);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let k = 0; k < 9; k++) { const al = k % 2 === 0; kb(K, 'logs', al ? 0.62 : 0.3, 0.3, al ? 0.3 : 0.62, wood, sx * (W / 2 + (al ? 0.18 : 0.02)), 0.4 + k * 0.33, sz * (D / 2 + (al ? 0.02 : 0.18))); }
    kb(K, 'plank', W + 0.3, H2, D + 0.3, up, 0, H1 + H2 / 2, 0);
    kb(K, 'flat', W + 0.5, 0.2, D + 0.5, VC.dark, 0, H1 + 0.02, 0);
    for (const s of [-1, 1]) for (const zz of [-1, 1]) kb(K, 'flat', 0.2, H2, 0.2, VC.dark, s * (W / 2 + 0.1), H1 + H2 / 2, zz * (D / 2 + 0.1));
    const rh = kitGable(K, W + 0.3, D + 0.3, Y, a, VC2.shingle, { key: 'shingle', ov: 0.9, oe: 0.7, wallKey: 'plank', wallCol: up, bargeCol: VC.dark });
    // Arker på forsiden: egne små saltak med vindu
    for (const x of [-4, 4]) {
      const dz = D / 2 - 1.2, base = kitRoofY(Y, D + 0.3, a, dz) - 0.3;
      kb(K, 'plank', 2.4, 1.5, 2.2, up, x, base + 0.75, dz);
      kitWindow(K, x, base + 0.8, dz + 1.11, 1.2, 1.0, 0, lit);
      kitAt(K, x, 0, dz, Math.PI / 2, () => kitGable(K, 2.4, 2.4, base + 1.5, 0.7, VC2.shingle, { key: 'shingle', ov: 0.25, oe: 0.3, wallKey: 'plank', wallCol: up, bargeCol: VC.dark }));
    }
    kitWins(K, 0, 0, W + 0.3, D + 0.3, 0, [H1 + 1.4], 2, 1.1, 1.2, Object.assign({ spread: 0.25 }, lit));
    for (const s of [1, 3]) { kitWins(K, 0, 0, W + 0.3, D + 0.3, s, [H1 + 1.4], 2, 1.0, 1.2, lit); kitWins(K, 0, 0, W, D, s, [1.7], 2, 1.0, 1.3, lit); }
    kitWins(K, 0, 0, W, D, 2, [1.7], 4, 1.1, 1.3, lit); kitWins(K, 0, 0, W + 0.3, D + 0.3, 2, [H1 + 1.4], 4, 1.0, 1.2, lit);
    // Steinpipe på gavlen
    kb(K, 'stone', 1.3, Y + rh + 1.3, 1.0, C3(0x8E8A84), W / 2 + 0.75, (Y + rh + 1.3) / 2 - 0.3, -1.0);
    kb(K, 'flat', 1.5, 0.14, 1.2, KC.metal, W / 2 + 0.75, Y + rh + 1.05, -1.0); kb(K, 'snow', 1.4, 0.12, 1.1, null, W / 2 + 0.75, Y + rh + 1.18, -1.0);
    // Glassverandaen: stolper, glass mellom, lite skråtak, bord og lys innenfor
    const vw = 12, vd = 3.2, vz = D / 2 + vd / 2;
    kb(K, 'boards', vw, 0.24, vd, KC.deck, 0, 0.2, vz, 0, 0, true);
    for (let i = 0; i <= 8; i++) { const x = -vw / 2 + i * vw / 8; kb(K, 'flat', 0.14, 2.6, 0.14, VC.dark, x, 1.6, D / 2 + vd); if (i < 8) { kb(K, i % 3 === 1 ? 'lit' : 'glass', vw / 8 - 0.14, 2.1, 0.05, null, x + vw / 16, 1.55, D / 2 + vd); kb(K, 'flat', vw / 8, 0.1, 0.12, VC.dark, x + vw / 16, 0.55, D / 2 + vd); } }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) kb(K, 'glass', 0.05, 2.1, vd / 3 - 0.14, null, s * vw / 2, 1.55, D / 2 + (i + 0.5) * vd / 3);
    kb(K, 'shingle', vw + 0.6, 0.14, vd + 0.6, VC2.shingle, 0, 3.05, vz, 0, 0.2);
    kb(K, 'snow', vw + 0.4, 0.12, vd + 0.4, null, 0, 3.15, vz - 0.02, 0, 0.2);
    for (const x of [-3.5, 0, 3.5]) kitTable(K, x, 0.32, vz - 0.2, null);
    kitDoor(K, 5.6, 0.3, D / 2 + vd, 0, C3(0x3A2618), { glass: true, w: 1.1, canopy: false, trim: VC.dark });
    if (dec.lanterns) for (const x of [-vw / 2 - 0.4, vw / 2 + 0.4]) vLantern(K, x, 0.32, D / 2 + vd + 0.5);
    if (dec.flowers) for (const x of [-4.2, 0, 4.2]) vFlowers(K, 2.4, x, 0.6, D / 2 + vd + 0.2, 0, x * 7 + 3);
    if (dec.lights) vLights(K, [[-vw / 2, 2.85, D / 2 + vd + 0.35], [vw / 2, 2.85, D / 2 + vd + 0.35]], 'fairy', 0.4, 0.12);
    if (dec.xmas) { vXmasTree(K, -vw / 2 - 1.4, 0.3, D / 2 + 1.5, 3.0); vLights(K, [[-W / 2 - 0.9, Y - 0.6, D / 2 + 1.0], [W / 2 + 0.9, Y - 0.6, D / 2 + 1.0]], 'xlight', 0.4, 0.18); }
  });
  kitFlush(K, g);
  kitSign(g, 'MOUNTAIN INN', '#5A2E1A', 3.6, -2.2, GL + 3.45, -2.6 + 10 / 2 + 3.2 + 0.4);
}
// Badstue: liten mørk bu med pulttak og pipe, stor terrasse med to stamper, håndklestativ og lykter
function kitSauna(g, B) {
  villageMats2(); const K = kit(), dec = decorOf(B);
  const W = 4.8, D = 3.6, H = 2.5;
  kitAt(K, 0, GL, -3.4, 0, () => {
    kb(K, 'stone', W + 0.3, 0.9, D + 0.3, VC.stone, 0, 0.1, 0);
    kitWalls(K, W, H, D, C3(0x3E2E22), 0, 0, { trimCol: C3(0x2A1E16), sokkel: false });
    kb(K, 'metal', W + 1.0, 0.16, D + 1.2, VC2.roofDark, 0, H + 0.38, 0, 0, -0.16); kb(K, 'snow', W + 0.8, 0.12, D + 1.0, null, 0, H + 0.5, 0, 0, -0.16);
    kb(K, 'boards', W, 0.7, 0.05, C3(0x3E2E22), 0, H + 0.25, D / 2 + 0.01);
    kitWindow(K, 1.3, 1.6, D / 2 + 0.01, 0.7, 0.55, 0, { lit: true, trim: C3(0x2A1E16) });
    kitDoor(K, -0.9, 0.3, D / 2, 0, C3(0x6E4A2E), { glass: true, w: 0.85, canopy: false, trim: C3(0x2A1E16) });
    kitAdd(K, 'flat', new THREE.CylinderGeometry(0.11, 0.11, 1.8, 10), mtx(1.6, H + 1.0, -0.8), VC2.iron);
    kitAdd(K, 'flat', new THREE.ConeGeometry(0.22, 0.25, 10), mtx(1.6, H + 2.0, -0.8), VC2.iron); smokeMark(K, 1.6, H + 2.2, -0.8);
    // Terrassen med stampene
    const tw = 10, td = 5.2, tz = D / 2 + td / 2;
    kb(K, 'boards', tw, 0.24, td, KC.deck, 0, 0.32, tz, 0, 0, true);
    for (const x of [-2.5, 2.5]) vHotTub(K, x, 0.44, tz + 0.4, B.id);
    // Håndklestativ og benk
    for (const s of [-1, 1]) kb(K, 'flat', 0.08, 1.3, 0.08, C3(0x6E4A2E), 4.4 + s * 0.6, 1.1, tz - 1.6);
    kb(K, 'flat', 1.3, 0.06, 0.06, C3(0x6E4A2E), 4.4, 1.7, tz - 1.6);
    for (let i = 0; i < 3; i++) kb(K, 'flat', 0.3, 0.6, 0.04, VC2.towel[i], 4.0 + i * 0.4, 1.4, tz - 1.6);
    vBench(K, -3.8, tz - 1.7, 0);
    for (const x of [-tw / 2 + 0.1, tw / 2 - 0.1]) for (const zz of [D / 2 + 0.2, D / 2 + td - 0.1]) kb(K, 'flat', 0.12, 1.0, 0.12, KC.rail, x, 0.9, zz);
    if (dec.lanterns) for (const x of [-tw / 2 + 0.3, 0, tw / 2 - 0.3]) vLantern(K, x, 0.44, D / 2 + td - 0.3);
    if (dec.lights) vLights(K, [[-tw / 2 + 0.1, 1.4, D / 2 + td - 0.1], [tw / 2 - 0.1, 1.4, D / 2 + td - 0.1]], 'fairy', 0.35, 0.18);
    if (dec.flowers) vFlowers(K, 1.2, 1.3, 1.2, D / 2 + 0.14, 0, 51);
    if (dec.xmas) { vWreath(K, -0.9, 1.95, D / 2 + 0.1); vXmasTree(K, -tw / 2 - 0.8, 0.3, D / 2 + 1.0, 1.9); }
  });
  kitFlush(K, g);
  kitSign(g, 'SAUNA', '#2A1E16', 1.4, 1.3, GL + 2.22, -3.4 + 3.6 / 2 + 0.05);
}
// Grendehus: hvitt panel, høye vinduer, bratt sponkledd tak, inngang på gavlen og et klokketårn med lydluker,
// urskive og værhane
function kitHall(g, B) {
  villageMats2(); const K = kit(), dec = decorOf(B);
  const W = 9, D = 14, H = 4.2, a = 0.8, ta = Math.tan(a), wall = VC2.cream;
  const lit = { lit: true, trim: VC.white };
  kitAt(K, 0, GL, -1.8, 0, () => {
    kb(K, 'stone', W + 0.3, 1.0, D + 0.3, VC.stone, 0, 0.1, 0);
    kitWalls(K, W, H, D, wall, 0, 0, { key: 'plank', trimCol: VC.white, sokkel: false });
    let rh = 0;
    kitAt(K, 0, 0, 0, Math.PI / 2, () => { rh = kitGable(K, D, W, H, a, C3(0x5A4A3C), { key: 'shingle', ov: 0.55, oe: 0.45, wallKey: 'plank', wallCol: wall, bargeCol: VC.white }); });
    for (const s of [1, 3]) kitWins(K, 0, 0, W, D, s, [2.2], 4, 1.0, 2.1, Object.assign({ spread: 0.85 }, lit));
    kitDoor(K, 0, 0.3, D / 2, 0, C3(0x5A2E1A), { w: 1.8, h: 2.5, trim: VC.white });
    for (const x of [-2.6, 2.6]) kitWindow(K, x, 2.0, D / 2 + 0.01, 0.9, 1.8, 0, lit);
    kitWindow(K, 0, H + rh * 0.4, D / 2 + 0.01, 1.0, 1.0, 0, lit);
    // Klokketårnet på mønet, nær gavlen
    const tz = D / 2 - 2.2, ty = H + rh - 0.3;
    kb(K, 'plank', 2.0, 2.6, 2.0, wall, 0, ty + 1.3, tz);
    for (const [ry, ox, oz] of [[0, 0, 1.01], [Math.PI, 0, -1.01], [Math.PI / 2, 1.01, 0], [-Math.PI / 2, -1.01, 0]]) kitAt(K, ox, ty + 1.75, tz + oz, ry, () => {
      kb(K, 'flat', 1.0, 1.2, 0.04, VC2.chink, 0, 0, 0);
      for (let k = 0; k < 5; k++) kb(K, 'flat', 1.0, 0.06, 0.16, VC.white, 0, -0.5 + k * 0.25, 0.06, 0, -0.5);
      kb(K, 'flat', 1.2, 0.1, 0.1, VC.white, 0, 0.65, 0.05); kb(K, 'flat', 1.2, 0.1, 0.1, VC.white, 0, -0.65, 0.05);
    });
    // Urskive på forsiden av tårnet, under lydlukene
    kitAdd(K, 'flat', new THREE.CircleGeometry(0.42, 20), mtx(0, ty + 0.62, tz + 1.02), C3(0xF6F4EE));
    kitAdd(K, 'flat', new THREE.TorusGeometry(0.43, 0.04, 4, 20), mtx(0, ty + 0.62, tz + 1.03), VC2.gold);
    kb(K, 'flat', 0.04, 0.3, 0.02, VC2.iron, 0, ty + 0.75, tz + 1.05); kb(K, 'flat', 0.2, 0.035, 0.02, VC2.iron, 0.09, ty + 0.62, tz + 1.05, 0, 0);
    kb(K, 'flat', 2.3, 0.14, 2.3, VC.white, 0, ty + 2.65, tz);
    kitAdd(K, 'shingle', uvScale(new THREE.ConeGeometry(1.6, 3.0, 4, 1, false), 4.5, 1.7), mtx(0, ty + 4.2, tz, 0, Math.PI / 4, 0), C3(0x4A3C30));
    kitAdd(K, 'flat', new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), mtx(0, ty + 6.25, tz), VC2.gold);
    kitAdd(K, 'flat', new THREE.SphereGeometry(0.12, 8, 6), mtx(0, ty + 5.95, tz), VC2.gold);
    kb(K, 'flat', 0.7, 0.04, 0.04, VC2.gold, 0, ty + 6.55, tz); kitAdd(K, 'flat', new THREE.ConeGeometry(0.1, 0.22, 4), mtx(0.4, ty + 6.55, tz, 0, 0, -Math.PI / 2), VC2.gold);
    kb(K, 'flat', 0.28, 0.24, 0.03, VC2.gold, -0.33, ty + 6.55, tz);
    for (const x of [-3, 3]) vBench(K, x, D / 2 + 2.2, 0);
    kitLamp(K, -4.5, 0, D / 2 + 2.6, 3.6); kitLamp(K, 4.5, 0, D / 2 + 2.6, 3.6);
    if (dec.lanterns) for (const x of [-1.3, 1.3]) vLantern(K, x, 0.3, D / 2 + 0.8);
    if (dec.flowers) for (const x of [-2.6, 2.6]) vFlowers(K, 1.1, x, 1.0, D / 2 + 0.15, 0, x * 5 + 11);
    if (dec.lights) vLights(K, [[-W / 2 - 0.5, H - 0.3, D / 2 + 0.6], [0, H + rh + 0.3, D / 2 + 0.6], [W / 2 + 0.5, H - 0.3, D / 2 + 0.6]], 'fairy', 0.4, 0.06);
    if (dec.xmas) { vWreath(K, 0, 2.95, D / 2 + 0.12); vXmasTree(K, W / 2 + 1.4, 0.3, D / 2 + 1.6, 3.2); }
    void ta;
  });
  kitFlush(K, g);
}
// Stabbur som husflidsbutikk: laftet bu på stolper med sylsteiner, svalgang i stående bord, sponkledd tak og egen
// trapp, og en bod med strikk og treskåler ved siden av
function kitCraft(g, B) {
  villageMats2(); const K = kit(), dec = decorOf(B);
  const W = 3.6, D = 3.0, ph = 1.25, n = 7, step = 0.25, y0 = ph + 0.42, H = y0 + n * step, wood = C3(0x6E4428);
  kitAt(K, -1.2, GL, -0.4, 0, () => {
    // Stolper på flate steiner, med en kraftig bunnsvill oppå
    for (const x of [-W / 2, 0, W / 2]) for (const z of [-D / 2, D / 2]) { kb(K, 'stone', 0.6, 0.22, 0.6, VC.stone, x, 0.11, z); kb(K, 'flat', 0.24, ph, 0.24, wood, x, 0.22 + ph / 2, z); kb(K, 'stone', 0.5, 0.1, 0.5, VC.stone, x, 0.22 + ph + 0.05, z); }
    for (const s of [-1, 1]) { vLog(K, 0, W + 0.8, 0, ph + 0.42 - step, s * D / 2, wood, 0.15); vLog(K, 1, D + 0.8, s * W / 2, ph + 0.42 - step / 2, 0, wood, 0.15); }
    kb(K, 'flat', W - 0.1, H - y0 + 0.2, D - 0.1, VC2.chink, 0, (H + y0) / 2, 0);
    const door = [-0.45, 0.45, y0 - 0.1, y0 + 1.6];
    vLogWall(K, 0, W + 0.6, 0, D / 2, y0, n, step, wood, [door], 0.13);
    vLogWall(K, 0, W + 0.6, 0, -D / 2, y0, n, step, wood, [], 0.13);
    vLogWall(K, 1, D + 0.6, W / 2, 0, y0 + step / 2, n, step, wood, [], 0.13);
    vLogWall(K, 1, D + 0.6, -W / 2, 0, y0 + step / 2, n, step, wood, [], 0.13);
    kitDoor(K, 0, y0 - 0.1, D / 2 + 0.03, 0, C3(0x4A2E1A), { canopy: false, h: 1.7, w: 0.9, trim: C3(0x3A2414) });
    vHinges(K, 0, y0 - 0.25, D / 2 + 0.03, 0.9, 0); vCasing(K, 0, y0 - 0.1, y0 + 1.6, 0.9, D / 2, 0, C3(0x3A2414), 0.34);
    // Svalgangen: utkraget overetasje i stående bord med en liten glugge
    const OW = W + 1.2, OD = D + 1.2, OY = H + 0.05, OH = 1.35;
    kb(K, 'flat', OW + 0.1, 0.18, OD + 0.1, VC.dark, 0, OY, 0);
    kitAt(K, 0, OY + 0.09, 0, 0, () => kitWalls(K, OW, OH, OD, wood, 0, 0, { trim: false, sokkel: false, drift: false }));
    kitWindow(K, 0, OY + 0.75, OD / 2 + 0.01, 0.5, 0.4, 0, { trim: C3(0x3A2414), cross: false });
    kitGable(K, OW, OD, OY + OH + 0.09, 0.85, VC2.shingle, { key: 'shingle', ov: 0.4, oe: 0.35, wallKey: 'boards', wallCol: wood, bargeCol: C3(0x3A2414) });
    // Trappen står løs fra buret, med et lite mellomrom (slik musene ikke kommer inn)
    for (let i = 0; i < 5; i++) kb(K, 'boards', 0.9, 0.12, 0.34, KC.deck, 0, 0.3 + i * 0.3, D / 2 + 1.9 - i * 0.28, 0, 0, true);
    for (const s of [-1, 1]) kb(K, 'flat', 0.08, 0.1, 1.8, wood, s * 0.48, 0.95, D / 2 + 1.35, 0, -0.78);
  });
  // Boden: bord med strikk og treskåler under et stripete tak
  kitAt(K, 3.4, GL, 1.6, -0.3, () => {
    kb(K, 'flat', 2.4, 0.08, 1.0, KC.wood, 0, 0.95, 0);
    for (const s of [-1, 1]) for (const zz of [-1, 1]) kb(K, 'flat', 0.08, 2.2, 0.08, KC.wood, s * 1.15, 1.1, zz * 0.45);
    for (let i = 0; i < 6; i++) kb(K, 'flat', 2.4 / 6, 0.05, 1.3, i % 2 ? VC.white : C3(0x2E5E8A), -1.2 + (i + 0.5) * 0.4, 2.25, 0, 0, 0.2);
    for (let i = 0; i < 5; i++) kb(K, 'flat', 0.34, 0.12, 0.28, [C3(0xC8302A), VC.white, C3(0x2E5E8A), C3(0x3A6A3A), C3(0xD4A748)][i], -0.9 + i * 0.45, 1.05, -0.15);
    for (let i = 0; i < 3; i++) kitAdd(K, 'flat', new THREE.CylinderGeometry(0.16, 0.09, 0.1, 10), mtx(-0.6 + i * 0.6, 1.04, 0.25), C3(0xB98A5A));
  });
  if (dec.lanterns) { vLantern(K, -1.2 - 0.75, GL + 0.3, -0.4 + 3.0 / 2 + 2.1); }
  if (dec.flowers) vFlowers(K, 1.0, 3.4, GL + 0.3, 2.6, -0.3, 71);
  if (dec.xmas) vXmasTree(K, 5.2, GL + 0.3, -0.8, 2.0);
  if (dec.lights) vLights(K, [[2.2, GL + 2.2, 2.0], [4.6, GL + 2.2, 1.3]], 'fairy', 0.3, 0.1);
  kitFlush(K, g);
  kitSign(g, 'CRAFTS', '#3A2414', 1.6, 3.4, GL + 2.75, 1.6 + 0.7, -0.3);
}
Object.assign(VILLAGE_KIT, { log: kitLogCabin, townhouse: kitTownhouse, inn: kitInn, sauna: kitSauna, hall: kitHall, craft: kitCraft });
// Hus innenfor 250 m fra et grendehus er koseligere (konserter og quizkvelder)
const hallNear = B => G.bldgs.some(H => H.type === 'hall' && H !== B && dist2d(H.x, H.z, B.x, B.z) < 250);
