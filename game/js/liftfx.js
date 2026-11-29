/* ================= Heiser og løyper: modeller ================= */
const C3 = hex => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
const LC = { steel: C3(0x7A838A), dark: C3(0x2B3238), concrete: C3(0xA7ABAD), glass: C3(0x41596A), wood: C3(0x6B4A33), snow: C3(0xEEF2F5), wheel: C3(0x3A4148), yellow: C3(0xF0B94C), trim: C3(0xF2F1EC) };
const mtxS = (x, y, z, ry = 0, rx = 0, rz = 0) => mtx(x, y, z, rx, ry, rz);
const BOXG = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const CYLG = (r0, r1, h, s = 8) => new THREE.CylinderGeometry(r1, r0, h, s);

// Mast med fundament, tverrarm og trinsesett, stige og arbeidsplattform med rekkverk, i lokalt rom (y = 0 på bakken, kabel i høyde h)
function towerParts(T, h, col) {
  const s = T.side, P = [];
  P.push([BOXG(1.9, 1.4, 1.9), mtxS(0, 0.1, 0), LC.concrete]);
  P.push([CYLG(0.78, 0.78, 0.14, 10), mtxS(0, 0.86, 0), LC.dark]);
  P.push([CYLG(0.55, 0.32, h + 0.6), mtxS(0, (h + 0.6) / 2, 0), LC.steel]);
  P.push([BOXG(2 * s + 1.4, 0.38, 0.5), mtxS(0, h + 0.95, 0), col]);
  for (const k of [-1, 1]) {
    P.push([BOXG(0.14, 0.75, 0.14), mtxS(k * s, h + 0.5, 0), LC.dark]);
    P.push([BOXG(0.28, 0.32, 2.6), mtxS(k * s, h + 0.12, 0), LC.dark]);
    for (const z of [-0.9, -0.3, 0.3, 0.9]) P.push([CYLG(0.17, 0.17, 0.12, 10), mtxS(k * s, h + 0.02, z, 0, 0, Math.PI / 2), LC.wheel]);
  }
  P.push([BOXG(1.1, 0.07, 0.9), mtxS(0, h + 1.18, 0), LC.steel]);
  // Stigen opp på baksiden av masta
  const lz = -0.68, l0 = 1.0, l1 = h + 0.7, ll = l1 - l0;
  for (const x of [-0.2, 0.2]) P.push([BOXG(0.05, ll, 0.05), mtxS(x, l0 + ll / 2, lz), LC.steel]);
  for (let y = l0 + 0.3; y < l1; y += 0.45) P.push([BOXG(0.4, 0.035, 0.035), mtxS(0, y, lz), LC.steel]);
  // Arbeidsplattform med rist og gult rekkverk langs tverrarmen
  const pw = 2 * s + 1.4, np = Math.max(2, Math.ceil(pw / 1.3));
  P.push([BOXG(pw, 0.05, 0.62), mtxS(0, h + 0.72, -0.62), LC.dark]);
  P.push([BOXG(pw, 0.045, 0.045), mtxS(0, h + 1.72, -0.92), LC.yellow]);
  P.push([BOXG(pw, 0.035, 0.035), mtxS(0, h + 1.22, -0.92), LC.steel]);
  for (let i = 0; i <= np; i++) P.push([BOXG(0.045, 1.0, 0.045), mtxS(-pw / 2 + i * pw / np, h + 1.22, -0.92), LC.steel]);
  return P;
}
// Stasjon: betongfundament, søyler med fotplater og bjelker, bullwheel med felg, eiker og nav, girkasse,
// fargebånd under taket, plattform med gummimatte og gul stopplinje. Taket, hyttene og skiltene kommer fra stationKit.
function stationParts(L, top) {
  const T = LIFT_TYPES[L.type], s = T.side, col = C3(T.color), P = [];
  if (L.type === 'tram') {
    P.push([BOXG(13, 9, 16), mtxS(0, 4.5, -4), LC.concrete]);
    P.push([BOXG(13.4, 4, 16.4), mtxS(0, -1.8, -4), LC.concrete]);
    // Glassfront mot sporet med poster, og vindusbånd langs sidene
    P.push([BOXG(13.2, 3.2, 0.5), mtxS(0, 6.5, 4.1), LC.glass]);
    for (let i = 0; i <= 6; i++) P.push([BOXG(0.2, 3.3, 0.6), mtxS(-6.5 + i * 13 / 6, 6.5, 4.15), LC.dark]);
    for (const e of [-1, 1]) { P.push([BOXG(0.3, 1.4, 13), mtxS(e * 6.55, 6.4, -4.5), LC.glass]); for (let i = 0; i <= 6; i++) P.push([BOXG(0.36, 1.5, 0.16), mtxS(e * 6.56, 6.4, -11 + i * 13 / 6), LC.dark]); }
    P.push([BOXG(13.6, 0.5, 16.6), mtxS(0, 9.2, -4), LC.snow]);
    P.push([BOXG(13.8, 0.7, 16.8), mtxS(0, 8.75, -4), LC.dark]);
    P.push([BOXG(4, 2.6, 0.3), mtxS(0, 1.3, 4.1), LC.glass]);
    P.push([BOXG(5.4, 0.3, 2.4), mtxS(0, 2.9, 5.2), LC.dark]); P.push([BOXG(5.2, 0.2, 2.2), mtxS(0, 3.12, 5.2), LC.snow]);
    P.push([BOXG(13.4, 0.8, 0.6), mtxS(0, 8.3, 4.2), col]);
    // Der kablene går inn i stasjonen: klokker og trinser
    for (const e of [-1, 1]) {
      P.push([CYLG(0.42, 0.24, 0.9, 12), mtxS(e * T.side, 6.4, 4.7, 0, Math.PI / 2), LC.steel]);
      P.push([BOXG(0.5, 0.9, 1.4), mtxS(e * T.side, 7.2, 4.6), LC.dark]);
    }
    return P;
  }
  const w = 2 * s + 6, px = s + 1.8, drive = !top;
  // Fundamentet går et godt stykke ned, så stasjonen ikke svever i en skråning. Ved drivstasjonen går det også under maskinhuset.
  P.push([BOXG(w, 6, drive ? 20 : 14), mtxS(0, -2.2, drive ? -3 : 0), LC.concrete]);
  for (const x of [-1, 1]) for (const z of [-3.5, 3.5]) {
    P.push([BOXG(0.7, 7.2, 0.7), mtxS(x * px, 3.6, z), LC.steel]);
    P.push([BOXG(1.1, 0.12, 1.1), mtxS(x * px, 0.86, z), LC.dark]);
  }
  // Bjelker langs og på tvers under taket
  for (const x of [-1, 1]) P.push([BOXG(0.45, 0.55, 8.2), mtxS(x * px, 7.0, 0), LC.steel]);
  for (const z of [-3.5, 0, 3.5]) P.push([BOXG(2 * px + 0.45, 0.5, 0.45), mtxS(0, 7.0, z), LC.steel]);
  // Kryssavstivning mellom søylene på hver side
  const bl = Math.hypot(7, 5.4), ba = Math.atan2(7, 5.4);
  for (const x of [-1, 1]) for (const k of [-1, 1]) P.push([BOXG(0.16, 0.16, bl), mtxS(x * px, 4.0, 0, 0, k * (Math.PI / 2 - ba)), LC.steel]);
  // Bullwheel: felg med gummiforing, tre gjennomgående eiker og nav
  P.push([new THREE.TorusGeometry(s, 0.15, 6, 40), mtxS(0, 6, 0, 0, Math.PI / 2), LC.wheel]);
  P.push([new THREE.TorusGeometry(s - 0.2, 0.06, 4, 40), mtxS(0, 6, 0, 0, Math.PI / 2), col]);
  for (let k = 0; k < 3; k++) P.push([BOXG(0.14, 0.16, 2 * s - 0.2), mtxS(0, 6, 0, k * Math.PI / 3), LC.wheel]);
  P.push([CYLG(0.5, 0.5, 0.55, 12), mtxS(0, 6, 0), LC.dark]);
  P.push([CYLG(0.22, 0.22, 0.9, 10), mtxS(0, 6.5, 0), LC.steel]);
  if (drive) {
    // Girkasse og motor over bullwheelen
    P.push([BOXG(1.4, 0.5, 1.2), mtxS(0, 6.5, 0), LC.dark]);
    P.push([CYLG(0.32, 0.32, 1.1, 12), mtxS(1.15, 6.5, 0, 0, 0, Math.PI / 2), C3(0x3E5566)]);
    P.push([BOXG(0.12, 0.5, 0.5), mtxS(1.74, 6.5, 0), LC.dark]);
  } else {
    P.push([BOXG(0.9, 0.4, 0.9), mtxS(0, 6.6, 0), LC.dark]);
    // Strammeverket: to skrå bjelker bak bullwheelen og en gul hydraulisk sylinder
    for (const x of [-1.1, 1.1]) P.push([BOXG(0.3, 0.3, 7.2), mtxS(x, 3.55, -3.35, 0, -Math.PI / 4), LC.steel]);
    P.push([CYLG(0.17, 0.17, 2.6, 10), mtxS(0, 4.4, -2.5, 0, Math.PI / 4), LC.yellow]);
    P.push([CYLG(0.07, 0.07, 1.6, 8), mtxS(0, 3.1, -3.8, 0, Math.PI / 4), LC.steel]);
    P.push([BOXG(3.0, 0.5, 0.6), mtxS(0, 1.05, -5.9), LC.dark]);
  }
  // Fargebåndet under taket
  P.push([BOXG(2 * s + 3.6, 0.9, 12.5), mtxS(0, 7.8, 0), col]);
  P.push([BOXG(2 * s + 3.7, 0.12, 12.6), mtxS(0, 8.31, 0), LC.trim]);
  // Plattformen mot linja med gummimatte og gul stopplinje
  P.push([BOXG(2 * s + 1.5, 0.3, 6), mtxS(0, 0.95, 5), LC.concrete]);
  P.push([BOXG(2 * s + 0.6, 0.04, 5.6), mtxS(0, 1.12, 5), LC.dark]);
  P.push([BOXG(2 * s + 0.6, 0.02, 0.16), mtxS(0, 1.15, 6.9), LC.yellow]);
  // Rekkverk langs plattformen (ved bunnstasjonen står billettportene på den ene siden)
  for (const x of drive ? [1] : [-1, 1]) { P.push([BOXG(0.07, 0.07, 6), mtxS(x * (s + 0.9), 1.95, 5), LC.steel]); for (const z of [-2.8, 0, 2.8]) P.push([BOXG(0.07, 1.0, 0.07), mtxS(x * (s + 0.9), 1.5, 5 + z), LC.steel]); }
  if (L.type === 'tbar') P.push([BOXG(0.5, 6, 0.5), mtxS(0, 3, -2.5), LC.steel]);
  return P;
}

/* ---------- Stasjonene med byggesettet: tak, hytter, maskinhus, billettluke, porter og skilt ---------- */
const LK = { wood: C3(0x5C3F2C), soffit: C3(0xB08A62), vent: C3(0x4A5258), box: C3(0x7D868C), red: C3(0xD12A2F), green: C3(0x3FB56A) };
const LSIGN = {};
// Skilt med tekst. Plata samles i K.signs og tegnes til slutt som ett tegnekall per heis (se liftSigns), bakplata går i den flate delen.
function liftSign(K, text, bg, w, h, x, y, z, ry = 0) {
  const M = mtx(x + Math.sin(ry) * 0.06, y, z + Math.cos(ry) * 0.06, 0, ry, 0);
  (K.signs || (K.signs = [])).push({ text, bg, w, h, m: K.base ? K.base.clone().multiply(M) : M });
  kb(K, 'flat', w + 0.12, h + 0.12, 0.08, LC.dark, x, y, z, ry);
}
// Alle skiltene på en heis: tekstene tegnes under hverandre i én tekstur, og platene slås sammen
function liftSigns(g, list) {
  if (!list.length) return;
  const keys = [...new Set(list.map(q => q.text + '|' + q.bg))], n = keys.length, ak = keys.join('#');
  let mat = LSIGN[ak];
  if (!mat) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128 * n; const c = cv.getContext('2d');
    keys.forEach((k, i) => { const [t, b] = k.split('|'); c.drawImage(signTexture(t, b).image, 0, 128 * i); });
    const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
    mat = LSIGN[ak] = new THREE.MeshBasicMaterial({ map: tex });
  }
  const pos = [], uv = [];
  for (const q of list) {
    const i = keys.indexOf(q.text + '|' + q.bg), pg = new THREE.PlaneGeometry(q.w, q.h).toNonIndexed(); pg.applyMatrix4(q.m);
    pos.push(...pg.attributes.position.array);
    const u = pg.attributes.uv.array; for (let k = 0; k < u.length; k += 2) uv.push(u[k], 1 - (i + 1) / n + u[k + 1] / n);
    pg.dispose();
  }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.add(new THREE.Mesh(bg, mat));
}
// Stein, ribber og lykter går i de samme få materialene, og de flate delene i bæreverkets tegnekall
function liftKitMerge(K, parts) {
  for (const [from, to] of [['stone', 'flat'], ['ribs', 'flat'], ['glass', 'lit'], ['glow', 'lit']]) if (K.parts[from]) { (K.parts[to] || (K.parts[to] = [])).push(...K.parts[from]); delete K.parts[from]; }
  if (K.parts.flat) { for (const p of K.parts.flat) parts.push(p); delete K.parts.flat; }
}
// Detaljene på heisstasjonene tegnes bare på nært hold
let liftLodN = 0;
function liftLod() {
  if (++liftLodN % 15) return;
  const cp = camera.position;
  for (const L of G.lifts) if (L.det) for (const d of L.det) d.visible = d.userData.c.distanceTo(cp) < 1700;
}
const liftCss = T => '#' + T.color.toString(16).padStart(6, '0');
// En ansatt: bukser, jakke i arbeidsfarge med refleks, lue og ansikt. Står på (x, y, z) og ser mot +z før dreiing.
function kitPerson(K, x, y, z, ry, jacket, o = {}) {
  kitAt(K, x, y, z, ry, () => {
    const pants = [0.12, 0.14, 0.18], skin = [0.86, 0.66, 0.52];
    if (!o.half) for (const sx of [-0.1, 0.1]) { kb(K, 'flat', 0.15, 0.8, 0.17, pants, sx, 0.4, 0); kb(K, 'flat', 0.16, 0.12, 0.28, [0.08, 0.08, 0.1], sx, 0.06, 0.05); }
    kb(K, 'flat', 0.42, 0.62, 0.26, jacket, 0, 1.12, 0);
    kb(K, 'flat', 0.43, 0.06, 0.27, [0.85, 0.88, 0.6], 0, 0.98, 0);
    for (const sx of [-0.26, 0.26]) kb(K, 'flat', 0.11, 0.55, 0.13, jacket, sx, 1.1, o.lean ? 0.12 : 0, 0, o.lean ? -0.5 : 0);
    kitAdd(K, 'flat', new THREE.CylinderGeometry(0.11, 0.11, 0.22, 8), mtx(0, 1.56, 0), skin);
    kitAdd(K, 'flat', new THREE.CylinderGeometry(0.125, 0.12, 0.13, 8), mtx(0, 1.7, 0), o.hat || [0.14, 0.16, 0.2]);
  });
}
function stationKit(K, L, top) {
  const T = LIFT_TYPES[L.type], s = T.side, col = C3(T.color), FW = 2 * s + 3.6, drive = !top;
  // Bakken under en del, i stasjonens lokale høyde: terrenget kan stige eller falle til sidene. Husene får golvet over
  // det høyeste punktet og en betongsokkel ned under det laveste, så de verken graves ned eller svever.
  const B0 = K.base, _w = new THREE.Vector3(), gAt = K.flat0 != null ? () => K.flat0 : (x, z) => { _w.set(x, 0, z).applyMatrix4(B0); return hAt(_w.x, _w.z) - B0.elements[13]; };
  const lvl = (cx, cz, r, min = 0.8) => { let hi = -1e9, lo = 1e9; for (const dx of [-r, 0, r]) for (const dz of [-r, 0, r]) { const h = gAt(cx + dx, cz + dz); hi = Math.max(hi, h); lo = Math.min(lo, h); } const top = Math.max(min, hi + 0.05); return { top, bot: Math.min(lo, top) }; };
  const plinth = (w, d, f, x = 0, z = 0) => { const h = f.top - f.bot + 0.8; kb(K, 'flat', w, h, d, LC.concrete, x, 0.02 - h / 2, z); };
  // Lavt saltak med falsede plater og snø, mønet langs heisen, og himling av lyse bord under
  kitAt(K, 0, 0, 0, Math.PI / 2, () => kitGable(K, 12.5, FW, 8.3, 0.2, KC.roof, { ov: 0.5, oe: 0.35, wallCol: col }));
  kb(K, 'boards', FW - 0.1, 0.05, 12.4, LK.soffit, 0, 7.33, 0);
  // Snø på fundamentet rundt plattformen, og en slak snørampe fra plattformen ned til bakken foran
  kb(K, 'snow', 2 * s + 5.8, 0.07, drive ? 19.8 : 13.8, null, 0, 0.835, drive ? -3 : 0);
  const rl = Math.hypot(3.4, 0.62); kb(K, 'snow', 2 * s + 1.2, 0.22, rl, null, 0, 0.7, 9.45, 0, Math.atan2(0.62, 3.4));
  liftSign(K, L.name.toUpperCase(), liftCss(T), 3.6, 0.9, 0, 7.8, 6.27);
  // Betjeningshytta ved plattformen: kledning av bord, stort opplyst vindu mot plattformen, dør, ovnsrør og kontrollpult
  const HF = lvl(s + 4.4, 5.2, 2.5);
  kitAt(K, s + 3.9, HF.top, 5.6, 0, () => {
    const w = 3.4, d = 3.2, h = 2.6, y0 = 0.8 - HF.top;
    plinth(w + 1.4, d + 1.2, HF, 0.5, -0.4);
    kitWalls(K, w, h, d, LK.wood, 0, 0, { sokkel: false });
    kitGable(K, w, d, h, 0.5, KC.roof, { ov: 0.35, oe: 0.3, wallCol: LK.wood });
    kitWindow(K, -w / 2 - 0.01, 1.55, 0, 2.2, 1.1, -Math.PI / 2, { lit: true, cross: false, sill: false });
    kitWindow(K, 0, 1.55, d / 2 + 0.01, 1.5, 1.0, 0);
    kitWindow(K, 0.2, 1.55, -d / 2 - 0.01, 1.2, 1.0, Math.PI);
    kitDoor(K, w / 2, 0, 0.3, Math.PI / 2, col, { w: 0.9, h: 2.0, canopy: false });
    kitAdd(K, 'flat', new THREE.CylinderGeometry(0.08, 0.08, 1.3, 8), mtx(0.8, h + 1.1, -0.8), KC.metal);
    kb(K, 'flat', 0.26, 0.06, 0.26, KC.metal, 0.8, h + 1.78, -0.8);
    if (typeof smokeMark === 'function') smokeMark(K, 0.8, h + 1.9, -0.8);
    kb(K, 'flat', 0.5, 1.1, 0.32, LC.dark, -w / 2 - 0.45, y0 + 0.55, -0.9);
    kb(K, 'flat', 0.14, 0.06, 0.14, LK.red, -w / 2 - 0.45, y0 + 1.13, -0.95);
    kb(K, 'flat', 0.1, 0.05, 0.1, LK.green, -w / 2 - 0.45, y0 + 1.13, -0.75);
    kitLamp(K, w / 2 + 0.4, 0, -d / 2 - 0.3, 3.6);
  });
  // Heisvakt på plattformen ved kontrollpulten
  kitPerson(K, s + 1.4, 1.1, 4.0, -Math.PI / 2 + 0.4, col.map(v => Math.min(1, v * 1.15)), { hat: [0.85, 0.12, 0.1] });
  if (!drive) return;
  // Maskinhuset bak bullwheelen: bordkledd, saltak med snø, vinduer, dobbeldør, lufteluke, eksosrør og trafokiosk
  const MF = lvl(0.8, -9.9, s + 2.8);
  kitAt(K, 0, MF.top, -9.7, 0, () => {
    const w = 2 * s + 2.4, d = 5, h = 3.6, a = 0.42;
    plinth(w + 3.4, d + 1.6, MF, 1.0, -0.3);
    kitWalls(K, w, h, d, LK.wood, 0, 0);
    kitGable(K, w, d, h, a, KC.roof, { ov: 0.45, oe: 0.4, wallCol: LK.wood });
    for (const sd of [1, 3]) kitWins(K, 0, 0, w, d, sd, [2.1], 2, 1.0, 0.9);
    kitDoor(K, -w / 4, 0, -d / 2, Math.PI, col, { w: 1.6, h: 2.4 });
    kitWindow(K, w / 4, 2.1, -d / 2 - 0.01, 1.1, 0.9, Math.PI);
    kb(K, 'ribs', 1.8, 0.9, 0.06, LK.vent, 0, 2.5, d / 2 + 0.03);
    kb(K, 'flat', 1.95, 0.08, 0.1, KC.trim, 0, 2.99, d / 2 + 0.05); kb(K, 'flat', 1.95, 0.08, 0.1, KC.trim, 0, 2.01, d / 2 + 0.05);
    for (const e of [-1, 1]) kitWindow(K, e * (w / 2 + 0.02), h + 0.5, 0, 0.7, 0.55, e * Math.PI / 2, { cross: false, sill: false });
    const ex = w / 2 - 0.8, ez = -1.2, yr = kitRoofY(h, d, a, ez);
    kitAdd(K, 'flat', new THREE.CylinderGeometry(0.11, 0.11, 2.0, 8), mtx(ex, yr + 0.6, ez), KC.metal);
    kitAdd(K, 'flat', new THREE.ConeGeometry(0.24, 0.18, 8), mtx(ex, yr + 1.72, ez), KC.metal);
    kb(K, 'ribs', 1.2, 1.5, 0.9, LK.box, w / 2 + 1.0, 0.75, -1.0);
    kb(K, 'flat', 1.3, 0.08, 1.0, KC.roof, w / 2 + 1.0, 1.54, -1.0);
    kb(K, 'flat', 0.3, 0.3, 0.02, LC.yellow, w / 2 + 1.0, 1.0, -0.54);
    kitLamp(K, -w / 2 - 0.5, 0, -d / 2 - 0.4, 3.8);
  });
  // Billettporter mellom køen og plattformen
  const gx = -(s + 1.15);
  for (let i = 0; i <= 4; i++) {
    const z = 2.6 + i * 1.2, y = Math.max(0.8, gAt(gx, z));
    kb(K, 'flat', 0.28, 1.05 + y - 0.8, 0.55, KC.steel, gx, (0.8 + y + 1.05) / 2, z);
    kb(K, 'flat', 0.3, 0.06, 0.57, LC.dark, gx, y + 1.07, z);
    kb(K, 'flat', 0.04, 0.1, 0.16, LK.green, gx - 0.15, y + 0.88, z + 0.12);
    if (i < 4) kb(K, 'flat', 0.04, 0.04, 0.55, LC.yellow, gx, y + 0.85, z + 0.5);
  }
  // Kø-sluser: stolper med bånd i heisens farge. Stolpene står på bakken, og båndene følger den.
  for (let r = 0; r <= 4; r++) {
    const z = 2.6 + r * 1.2, x0 = -(s + 1.6), n = r === 4 || r === 0 ? 4 : 3.5, ys = [];
    for (let k = 0; k <= Math.ceil(n); k++) {
      const x = x0 - Math.min(k, n) * 1.6, g0 = gAt(x, z), y = x > -(s + 3) ? Math.max(0.8, g0) : g0;
      ys.push([x, y]); kb(K, 'flat', 0.08, 1.4, 0.08, LC.dark, x, y + 0.3, z);
    }
    for (let k = 0; k < ys.length - 1; k++) {
      const [xa, ya] = ys[k], [xb, yb] = ys[k + 1], dx = xa - xb, dy = yb - ya;
      kb(K, 'flat', 0.03, 0.1, Math.hypot(dx, dy), col, (xa + xb) / 2, (ya + yb) / 2 + 0.82, z, -Math.PI / 2, Math.atan2(-dy, dx));
    }
  }
  // Billettluka der køen begynner
  const BF = lvl(-(s + 9.2), 1.0, 2.1, -1e9);
  kitAt(K, -(s + 9.2), BF.top, 1.2, -Math.PI / 2, () => {
    const w = 2.4, d = 2.2, h = 2.5;
    plinth(w + 1.6, d + 1.2, BF, -0.5, 0.3);
    kitWalls(K, w, h, d, col, 0, 0, { sokkel: false });
    kb(K, 'flat', w + 0.5, 0.18, d + 1.0, KC.roof, 0, h + 0.09, 0.3);
    kb(K, 'snow', w + 0.4, 0.12, d + 0.9, null, 0, h + 0.24, 0.3);
    kitWindow(K, 0, 1.45, d / 2 + 0.01, 1.5, 0.95, 0, { lit: true, cross: false, sill: false });
    kb(K, 'flat', 1.7, 0.06, 0.4, KC.wood, 0, 0.94, d / 2 + 0.2);
    kitDoor(K, 0, 0, -d / 2, Math.PI, KC.trim, { w: 0.85, h: 2.0, canopy: false });
    kitWindow(K, w / 2 + 0.01, 1.5, 0, 0.8, 0.8, Math.PI / 2);
    liftSign(K, 'TICKETS', '#13212B', 1.6, 0.4, 0, 2.2, d / 2 + 0.02);
    // Den som selger billetter, lener seg fram i luka
    kitPerson(K, 0.15, 0.02, d / 2 - 0.02, 0, [0.82, 0.16, 0.14], { half: true, lean: true });
    kitLamp(K, -w / 2 - 0.5, 0, d / 2 + 0.4, 3.4);
  });
}
// Kabinbanestasjonen: øvre etasje kledd med liggende bord, inngang med glassdører, opplyste billettvinduer, navneskilt og maskinrom på taket
function tramKit(K, L, top) {
  const T = LIFT_TYPES.tram, col = C3(T.color), wood = C3(0x4E3526);
  for (const e of [-1, 1]) kb(K, 'boards', 0.06, 3.7, 16, wood, e * 6.52, 6.55, -4, 0, 0, true);
  kb(K, 'boards', 13, 3.7, 0.06, wood, 0, 6.55, -12.03, 0, 0, true);
  for (const e of [-1, 1]) kb(K, 'flat', 0.22, 9, 0.22, KC.trim, e * 6.55, 4.5, -12.05);
  kitDoor(K, 0, 0.4, -12.02, Math.PI, LC.dark, { glass: true, w: 2.4, h: 2.6 });
  for (const e of [-1, 1]) kitWindow(K, e * 3.6, 1.9, -12.04, 2.2, 1.6, Math.PI, { lit: true });
  liftSign(K, L.name.toUpperCase(), liftCss(T), 4.8, 1.2, 0, 4.3, -12.08, Math.PI);
  kb(K, 'ribs', 5, 1.8, 4, LK.box, 0, 10.25, -8);
  kb(K, 'flat', 5.2, 0.12, 4.2, KC.roof, 0, 11.2, -8);
  kb(K, 'snow', 5.0, 0.14, 4.0, null, 0, 11.32, -8);
  for (const e of [-1, 1]) kitLamp(K, e * 5, -1.0, -13.4, 5.2);
}

// Trylleteppe: rullebånd langs bakken med rekkverk og små hus i endene
function buildCarpetMesh(L) {
  const T = LIFT_TYPES[L.type], g = new THREE.Group(), col = C3(T.color), parts = [];
  const ang = Math.atan2(L.b.x - L.a.x, L.b.z - L.a.z);
  for (let i = 0; i < L.path.length - 1; i++) {
    const a = L.path[i], b = L.path[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), pitch = Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z));
    const m = new THREE.Matrix4().compose(new THREE.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2 - 0.15, (a.z + b.z) / 2), new THREE.Quaternion().setFromEuler(new THREE.Euler(-pitch, ang, 0, 'YXZ')), new THREE.Vector3(1, 1, 1));
    for (const [geo, pm, c] of [[BOXG(1.3, 0.3, len + 0.05), mtxS(0, 0, 0), LC.dark], [BOXG(1.0, 0.05, len + 0.05), mtxS(0, 0.17, 0), col],
      [BOXG(0.06, 0.9, len), mtxS(0.75, 0.45, 0), LC.steel], [BOXG(0.06, 0.9, len), mtxS(-0.75, 0.45, 0), LC.steel]]) parts.push([geo, m.clone().multiply(pm), c]);
  }
  for (const [s, top] of [[L.a, 0], [L.b, 1]]) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(s.x, hAt(s.x, s.z) - 0.2, s.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ang + (top ? Math.PI : 0), 0)), new THREE.Vector3(1, 1, 1));
    for (const [geo, pm, c] of [[BOXG(2.6, 2.4, 2.2), mtxS(2.2, 1.2, -1.6), col], [BOXG(2.9, 0.25, 2.5), mtxS(2.2, 2.5, -1.6), LC.snow], [BOXG(2.62, 0.7, 2.22), mtxS(2.2, 1.6, -1.6), LC.glass]])
      parts.push([geo, m.clone().multiply(pm), c]);
  }
  const stMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  g.add(new THREE.Mesh(mergeParts(parts), stMat));
  scene.add(g); L.mesh = g; L.stMat = stMat;
}
function buildLiftMesh(L) {
  if (L.type === 'carpet') { buildCarpetMesh(L); return; }
  const T = LIFT_TYPES[L.type], g = new THREE.Group(), col = C3(T.color);
  const ang = Math.atan2(L.b.x - L.a.x, L.b.z - L.a.z);
  // Stasjoner: bæreverket har eget materiale så det kan markeres når heisen er valgt. Tak, hytter og skilt kommer fra byggesettet,
  // ett sett per stasjon så stasjonen utenfor bildet ikke tegnes. Stein, ribber og lykter går i de samme få materialene.
  const parts = [], det = [], signs = [], smoke = [];
  for (const [s, top] of [[L.a, 0], [L.b, 1]]) {
    const gy = hAt(s.x, s.z) - 0.4, m = new THREE.Matrix4().compose(new THREE.Vector3(s.x, gy, s.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ang + (top ? Math.PI : 0), 0)), new THREE.Vector3(1, 1, 1));
    for (const [geo, pm, c] of stationParts(L, top)) parts.push([geo, m.clone().multiply(pm), c]);
    const K = kit(); K.base = m; (L.type === 'tram' ? tramKit : stationKit)(K, L, top); K.base = null;
    liftKitMerge(K, parts);
    if (K.signs) signs.push(...K.signs);
    const sg = new THREE.Group(); kitFlush(K, sg); sg.userData.c = new THREE.Vector3(s.x, gy, s.z);
    if (sg.userData.smoke) smoke.push(...sg.userData.smoke);
    g.add(sg); det.push(sg);
  }
  const stMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  g.add(new THREE.Mesh(mergeParts(parts), stMat));
  liftSigns(g, signs); g.userData.smoke = smoke; L.det = det;
  // Master
  const tp = [];
  for (let i = 1; i < L.path.length - 1; i++) {
    const p = L.path[i], gy = hAt(p.x, p.z), h = p.y - gy;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(p.x, gy - 0.3, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ang, 0)), new THREE.Vector3(1, 1, 1));
    for (const [geo, pm, c] of towerParts(T, h + 0.3, col)) tp.push([geo, m.clone().multiply(pm), c]);
  }
  if (tp.length) g.add(new THREE.Mesh(mergeParts(tp), new THREE.MeshLambertMaterial({ vertexColors: true })));
  // Kabler med nedheng mellom mastene
  const pts = [];
  for (const side of [-1, 1]) for (let i = 0; i < L.path.length - 1; i++) {
    const a = L.path[i], b = L.path[i + 1], sag = spanSag(L, i), K = 10;
    for (let k = 0; k < K; k++) {
      const f0 = k / K, f1 = (k + 1) / K;
      for (const f of [f0, f1]) pts.push(lerp(a.x, b.x, f) + L.px * side * T.side, lerp(a.y, b.y, f) - sag * 4 * f * (1 - f), lerp(a.z, b.z, f) + L.pz * side * T.side);
    }
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.add(new THREE.LineSegments(lg, MAT.cable));
  scene.add(g); L.mesh = g; L.stMat = stMat;
}
/* ---------- Vogner, stoler og bøyler ---------- */
// Hver type er ett instansiert tegnekall. Glasset i gondolene, kabinene og boblene på ekspresstolen er et eget,
// gjennomsiktig tegnekall som deler plasseringene med vogna, så du ser setene og folk inne.
const carrierMeshes = {}, carrierGlass = {};
const TUBE = (r, h) => CYLG(r, r, h, 6);
// Klemma på kabelen: hus med to par ruller
function gripParts(P) {
  P.push([BOXG(0.28, 0.3, 0.5), mtxS(0, 0.05, 0), LC.dark]);
  for (const x of [-0.19, 0.19]) for (const z of [-0.17, 0.17]) P.push([CYLG(0.085, 0.085, 0.07, 10), mtxS(x, 0.13, z, 0, 0, Math.PI / 2), LC.wheel]);
  P.push([BOXG(0.5, 0.06, 0.12), mtxS(0, 0.22, 0), LC.steel]);
}
// Seter med pute, rygg og nakkepute, n plasser på rad
function seatRow(P, n, pitch, col, pad) {
  for (let k = 0; k < n; k++) {
    const x = (k - (n - 1) / 2) * pitch, sw = pitch - 0.05;
    P.push([BOXG(sw, 0.14, 0.6), mtxS(x, -2.42, 0.06), col]);
    P.push([CYLG(0.075, 0.075, sw, 6), mtxS(x, -2.44, 0.36, 0, 0, Math.PI / 2), pad]);
    P.push([BOXG(sw, 0.66, 0.11), mtxS(x, -2.06, -0.27, 0, -0.18), col]);
    P.push([CYLG(0.06, 0.06, sw, 6), mtxS(x, -1.73, -0.33, 0, 0, Math.PI / 2), pad]);
  }
}
// Stol med hengearm, armlener, bøyle og fotstøtte. half = halv bredde.
function chairParts(P, n, pitch, col) {
  const pad = col.map(v => v * 0.82), half = n * pitch / 2 + 0.07;
  P.push([TUBE(0.05, 1.5), mtxS(0, -0.8, -0.05), LC.steel]);
  P.push([BOXG(0.02, 0.22, 0.3), mtxS(0.06, -0.75, -0.05), LC.trim]);
  P.push([TUBE(0.05, 0.62), mtxS(0, -1.78, -0.2, 0, 0.6), LC.steel]);
  P.push([TUBE(0.045, 2 * half + 0.1), mtxS(0, -2.06, -0.36, 0, 0, Math.PI / 2), LC.steel]);
  P.push([TUBE(0.035, 2 * half - 0.1), mtxS(0, -1.82, -0.42, 0, 0, Math.PI / 2), LC.dark]);
  for (const x of [-half, half]) { P.push([TUBE(0.035, 0.78), mtxS(x, -2.06, -0.06, 0, Math.PI / 2), LC.steel]); P.push([TUBE(0.035, 0.42), mtxS(x, -2.24, 0.3), LC.steel]); P.push([BOXG(0.09, 0.05, 0.5), mtxS(x, -2.0, 0.02), LC.dark]); }
  seatRow(P, n, pitch, col, pad);
  // Bøylen: to armer fra toppen, et rør foran og fotstøtter nede
  for (const x of [-(half - 0.1), half - 0.1]) P.push([TUBE(0.03, 0.9), mtxS(x, -1.95, 0.42, 0, 0.35), LC.dark]);
  P.push([TUBE(0.03, 2 * half - 0.3), mtxS(0, -1.6, 0.27, 0, 0, Math.PI / 2), LC.dark]);
  for (let k = 0; k < Math.ceil(n / 2); k++) { const x = (k - (Math.ceil(n / 2) - 1) / 2) * pitch * 2; P.push([TUBE(0.025, 0.65), mtxS(x, -2.55, 0.58, 0, -0.25), LC.dark]); }
  P.push([BOXG(2 * half - 0.4, 0.04, 0.3), mtxS(0, -2.86, 0.62), LC.dark]);
}
function carrierGeo(type) {
  const col = C3(LIFT_TYPES[type].color), P = [];
  if (type === 'chair6') {
    gripParts(P);
    chairParts(P, 6, 0.57, col);
    // Kanten på bobla: buer i begge ender
    const r = 1.2, cy = -2.25, cz = -0.1;
    for (const x of [-1.86, 1.86]) for (let i = 0; i < 8; i++) {
      const f = -0.35 + (i + 0.5) / 8 * 2.25;
      P.push([BOXG(0.07, 0.07, r * 2.25 / 8 * 1.04), mtxS(x, cy + r * Math.sin(f), cz + r * Math.cos(f), 0, -(f + Math.PI / 2)), LC.dark]);
    }
    P.push([TUBE(0.04, 3.72), mtxS(0, cy + r * Math.sin(-0.35), cz + r * Math.cos(-0.35), 0, 0, Math.PI / 2), LC.dark]);
  } else if (type === 'chair') {
    gripParts(P);
    chairParts(P, 4, 0.62, col);
  } else if (type === 'gondola') {
    // Gondol: åttekantet hytte med farget underdel, glass rundt med smale stolper, avrundet tak med snø,
    // benker inne, dør med håndtak og skistativ på sidene
    const R8 = 1.08, ap = R8 * Math.cos(Math.PI / 8), oct = (r0, r1, h, y, c) => P.push([CYLG(r0, r1, h, 8), mtxS(0, y, 0, Math.PI / 8), c]);
    gripParts(P);
    P.push([CYLG(0.06, 0.06, 1.15, 8), mtxS(0, -0.62, 0), LC.steel]);
    P.push([BOXG(0.12, 0.12, 1.3), mtxS(0, -1.2, 0), LC.steel]);
    for (const z of [-0.6, 0.6]) P.push([BOXG(0.1, 0.22, 0.1), mtxS(0, -1.3, z), LC.steel]);
    oct(R8 * 0.94, R8, 1.0, -3.0, col);
    oct(R8 * 0.96, R8 * 0.96, 0.02, -2.49, C3(0x3A4046));
    oct(R8 * 1.01, R8 * 1.01, 0.08, -2.52, LC.trim);
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU + Math.PI / 8; P.push([BOXG(0.09, 1.05, 0.09), mtxS(Math.cos(a) * R8 * 0.98, -1.98, Math.sin(a) * R8 * 0.98, -a), col]); }
    oct(R8, R8 * 0.78, 0.32, -1.3, col);
    oct(R8 * 0.78, R8 * 0.6, 0.1, -1.1, LC.snow);
    oct(R8 * 0.9, R8 * 0.94, 0.12, -3.56, LC.dark);
    P.push([BOXG(0.5, 0.12, 0.4), mtxS(0, -1.02, 0), LC.dark]);
    // Benker mot hverandre langs sidene
    for (const e of [-1, 1]) {
      P.push([BOXG(0.45, 0.12, 1.2), mtxS(e * (ap - 0.32), -2.15, 0), col.map(v => v * 0.6)]);
      P.push([BOXG(0.08, 0.5, 1.2), mtxS(e * (ap - 0.1), -1.88, 0), col.map(v => v * 0.6)]);
    }
    // Dør med fuge, karm og håndtak
    P.push([BOXG(0.03, 2.05, 0.02), mtxS(0, -2.5, ap + 0.01), LC.dark]);
    for (const x of [-0.4, 0.4]) P.push([BOXG(0.04, 2.05, 0.02), mtxS(x, -2.5, ap + 0.01), LC.dark]);
    for (const x of [-0.09, 0.09]) P.push([BOXG(0.03, 0.22, 0.05), mtxS(x, -2.75, ap + 0.04), LC.steel]);
    // Skistativ utenpå sidene, med ski i mange farger
    for (const e of [-1, 1]) {
      for (const y of [-3.35, -2.95]) P.push([BOXG(0.06, 0.05, 1.0), mtxS(e * (ap + 0.1), y, 0), LC.dark]);
      for (let i = 0; i < 3; i++) for (const k of [0, 0.09]) {
        const c = SKI_COLS[(i * 3 + (e > 0 ? 1 : 4)) % SKI_COLS.length];
        P.push([BOXG(0.02, 1.65, 0.08), mtxS(e * (ap + 0.17 + k * 0.3), -2.75, -0.32 + i * 0.32 + k), c]);
      }
    }
    P.push([BOXG(0.03, 1.0, 0.02), mtxS(0, -3.0, R8 * 0.97), LC.dark]);
  } else if (type === 'tbar') {
    gripParts(P);
    P.push([CYLG(0.13, 0.13, 0.55, 10), mtxS(0, -0.35, 0), LC.yellow]);
    P.push([CYLG(0.15, 0.15, 0.06, 10), mtxS(0, -0.06, 0), LC.dark]);
    P.push([CYLG(0.15, 0.15, 0.06, 10), mtxS(0, -0.64, 0), LC.dark]);
    P.push([BOXG(0.045, 1.6, 0.045), mtxS(0, -1.45, 0), LC.steel]);
    P.push([BOXG(0.07, 1.05, 0.07), mtxS(0, -2.62, 0), LC.dark]);
    P.push([BOXG(1.05, 0.08, 0.08), mtxS(0, -3.1, 0), LC.dark]);
    for (const e of [-1, 1]) {
      P.push([BOXG(0.38, 0.13, 0.16), mtxS(e * 0.3, -3.07, 0), LC.yellow]);
      P.push([BOXG(0.08, 0.2, 0.08), mtxS(e * 0.53, -3.0, 0, 0, 0, e * 0.4), LC.dark]);
    }
  } else {
    // Kabinbane: løpevogn med hjul, heng og åk, kabin med vindusbånd, stolper, dør, rekkverk på taket og stenger inne
    P.push([BOXG(0.7, 0.6, 4.2), mtxS(0, 0, 0), LC.dark]);
    for (const x of [-0.38, 0.38]) for (const z of [-1.6, -0.55, 0.55, 1.6]) P.push([CYLG(0.22, 0.22, 0.12, 12), mtxS(x, 0.18, z, 0, 0, Math.PI / 2), LC.wheel]);
    for (const z of [-1.3, 1.3]) P.push([BOXG(0.22, 2.4, 0.22), mtxS(0, -1.3, z), LC.steel]);
    P.push([BOXG(0.5, 0.3, 3.4), mtxS(0, -2.45, 0), LC.dark]);
    P.push([BOXG(3.6, 1.4, 5.6), mtxS(0, -4.95, 0), col]);
    P.push([BOXG(3.5, 0.02, 5.5), mtxS(0, -4.19, 0), C3(0x3A4046)]);
    P.push([BOXG(3.62, 0.1, 5.62), mtxS(0, -4.25, 0), LC.trim]);
    P.push([BOXG(3.6, 0.35, 5.6), mtxS(0, -2.57, 0), col]);
    P.push([BOXG(3.7, 0.12, 5.7), mtxS(0, -2.35, 0), LC.dark]);
    P.push([BOXG(3.6, 0.16, 5.6), mtxS(0, -2.22, 0), LC.snow]);
    P.push([BOXG(3.66, 0.12, 5.66), mtxS(0, -5.68, 0), LC.dark]);
    for (const e of [-1, 1]) {
      for (let k = 0; k <= 4; k++) P.push([BOXG(0.08, 1.5, 0.08), mtxS(e * 1.81, -3.5, -2.8 + k * 1.4), col]);
      for (const x of [-0.9, 0.9]) P.push([BOXG(0.08, 1.5, 0.08), mtxS(x, -3.5, e * 2.81), col]);
      P.push([BOXG(3.4, 0.04, 0.04), mtxS(0, -1.6, e * 2.6), LC.yellow]);
      P.push([BOXG(0.04, 0.04, 5.2), mtxS(e * 1.7, -1.6, 0), LC.yellow]);
      for (const z of [-2.6, 0, 2.6]) P.push([BOXG(0.04, 0.6, 0.04), mtxS(e * 1.7, -1.9, z), LC.steel]);
    }
    for (const x of [-0.7, 0.7]) P.push([BOXG(0.05, 1.5, 0.05), mtxS(x, -3.5, 0), LC.steel]);
    for (const z of [-0.8, 0.8]) P.push([BOXG(0.03, 3.1, 0.06), mtxS(1.815, -4.1, z), LC.dark]);
    P.push([BOXG(0.05, 0.3, 0.05), mtxS(1.83, -4.0, 0.62), LC.steel]);
  }
  return mergeParts(P);
}
function carrierGlassGeo(type) {
  const P = [], tint = [0.36, 0.48, 0.58];
  if (type === 'chair6') P.push([new THREE.CylinderGeometry(1.2, 1.2, 3.7, 18, 1, true, -0.35, 2.25), mtxS(0, -2.25, -0.1, 0, 0, Math.PI / 2), [0.5, 0.66, 0.82]]);
  else if (type === 'gondola') P.push([new THREE.CylinderGeometry(1.08 * 0.99, 1.08 * 0.99, 1.05, 8, 1, true), mtxS(0, -1.98, 0, Math.PI / 8), tint]);
  else if (type === 'tram') P.push([new THREE.BoxGeometry(3.62, 1.5, 5.62), mtxS(0, -3.5, 0), tint]);
  else return null;
  return mergeParts(P);
}
/* ---------- Folk i stolene og gondolene ---------- */
// Sittende gjester: jakka får fargen per person, resten (bukser, støvler, hjelm, ansikt og ski) har faste farger.
// I stolheisene har de skiene på, i gondolene står skiene i stativet utenpå.
const RIDE = { m: {}, n: {}, max: 3600 };
function riderGeos(ski) {
  const T = [], D = [], skin = [0.86, 0.66, 0.52], pants = [0.13, 0.15, 0.2], boot = [0.08, 0.08, 0.1], helm = [0.92, 0.93, 0.95];
  T.push([BOXG(0.4, 0.5, 0.26), mtxS(0, 0.33, -0.06, 0, -0.12), [1, 1, 1]]);
  for (const x of [-0.25, 0.25]) T.push([BOXG(0.11, 0.4, 0.13), mtxS(x, 0.3, 0.04, 0, -0.35), [1, 1, 1]]);
  T.push([BOXG(0.3, 0.09, 0.2), mtxS(0, 0.6, -0.04), [1, 1, 1]]);
  for (const x of [-0.11, 0.11]) {
    D.push([BOXG(0.16, 0.16, 0.46), mtxS(x, 0.08, 0.2), pants]);
    D.push([BOXG(0.15, 0.44, 0.15), mtxS(x, -0.15, 0.44, 0, ski ? 0.25 : 0), pants]);
    D.push([BOXG(0.16, 0.14, 0.3), mtxS(x, -0.39, ski ? 0.56 : 0.5), boot]);
    if (ski) D.push([BOXG(0.09, 0.03, 1.7), mtxS(x * 1.1, -0.48, 0.62, 0, -0.18), [0.9, 0.9, 0.93]]);
  }
  D.push([CYLG(0.115, 0.115, 0.22, 8), mtxS(0, 0.76, -0.04), skin]);
  D.push([CYLG(0.14, 0.13, 0.16, 10), mtxS(0, 0.88, -0.05), helm]);
  D.push([BOXG(0.22, 0.07, 0.04), mtxS(0, 0.79, 0.07), [0.95, 0.66, 0.2]]);
  return [mergeParts(T), mergeParts(D)];
}
function initRiders() {
  for (const kind of ['ski', 'cab']) {
    const [gt, gd] = riderGeos(kind === 'ski'), mt = new THREE.InstancedMesh(gt, new THREE.MeshLambertMaterial({ vertexColors: true }), RIDE.max), md = new THREE.InstancedMesh(gd, new THREE.MeshLambertMaterial({ vertexColors: true }), RIDE.max);
    mt.setColorAt(0, new THREE.Color(1, 1, 1)); md.instanceMatrix = mt.instanceMatrix;
    for (const m of [mt, md]) { m.count = 0; m.frustumCulled = false; scene.add(m); }
    mt.instanceMatrix.setUsage(THREE.DynamicDrawUsage); RIDE.m[kind] = [mt, md]; RIDE.n[kind] = 0;
  }
}
// Setene i hver vogn, i vognas eget rom: [x, y, z, dreiing]
const SEATS = {
  chair: [0, 1, 2, 3].map(k => [(k - 1.5) * 0.62, -2.36, 0.02, 0]),
  chair6: [0, 1, 2, 3, 4, 5].map(k => [(k - 2.5) * 0.57, -2.36, 0.02, 0]),
  gondola: [-0.4, 0.05, 0.45].flatMap(z => [[0.66, -2.1, z, -Math.PI / 2], [-0.66, -2.1, -z, Math.PI / 2]]),
};
const RIDE_JK = [0xD12A2F, 0x1E5BD0, 0xF0B94C, 0x1E9A4B, 0xA8237E, 0xF07A2A, 0x13212B, 0x2E8FA6, 0xE8E2D2, 0x7A3FA0].map(C3);
const _rdm = new THREE.Matrix4(), _rds = new THREE.Matrix4(), _rdc = new THREE.Color();
function ridersBegin() { for (const k in RIDE.n) RIDE.n[k] = 0; }
// n gjester i vogna med fast id (samme vogn får de samme folka hele turen)
function ridersPut(L, m4, id, n) {
  const S = SEATS[L.type]; if (!S || n <= 0) return;
  const kind = L.type === 'gondola' ? 'cab' : 'ski', [mt] = RIDE.m[kind] || []; if (!mt) return;
  let h = (id * 2654435761 + L.id * 97) >>> 0;
  const rnd = () => (h = (h * 1664525 + 1013904223) >>> 0) / 4294967296;
  const start = Math.floor(rnd() * S.length);
  for (let i = 0; i < Math.min(n, S.length) && RIDE.n[kind] < RIDE.max; i++) {
    const q = S[(start + i * (S.length > 4 ? 3 : 1)) % S.length];
    _rds.makeRotationY(q[3]).setPosition(q[0], q[1], q[2]);
    mt.setMatrixAt(RIDE.n[kind], _rdm.multiplyMatrices(m4, _rds));
    const c = RIDE_JK[Math.floor(rnd() * RIDE_JK.length)]; mt.setColorAt(RIDE.n[kind], _rdc.setRGB(c[0], c[1], c[2]));
    RIDE.n[kind]++;
  }
}
// Én gjest på et bestemt sete (brukes for dem som sitter sammen med deg)
function riderAt(kind, m4, q, ci) {
  const [mt] = RIDE.m[kind] || []; if (!mt || RIDE.n[kind] >= RIDE.max) return;
  _rds.makeRotationY(q[3]).setPosition(q[0], q[1], q[2]);
  mt.setMatrixAt(RIDE.n[kind], _rdm.multiplyMatrices(m4, _rds));
  const c = RIDE_JK[ci % RIDE_JK.length]; mt.setColorAt(RIDE.n[kind], _rdc.setRGB(c[0], c[1], c[2])); RIDE.n[kind]++;
}
// Din egen vogn på heisturen, med dem som sitter sammen med deg
const RIDEC = {};
function rideCarrierFrame() {
  for (const k in RIDEC) for (const o of RIDEC[k]) o.visible = false;
  const R = mode === 'ski' && typeof sk !== 'undefined' && sk.ride; if (!R || !R.m) return;
  const t = R.L.type;
  if (!RIDEC[t]) {
    const a = new THREE.Mesh(carrierGeo(t), new THREE.MeshLambertMaterial({ vertexColors: true })), gg = carrierGlassGeo(t), list = [a];
    if (gg) { const gm = carrierGlass[t] ? carrierGlass[t].material : new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide }); const b = new THREE.Mesh(gg, gm); b.renderOrder = 2; list.push(b); }
    for (const o of list) { o.matrixAutoUpdate = false; o.frustumCulled = false; o.userData.noShadow = true; scene.add(o); }
    RIDEC[t] = list;
  }
  for (const o of RIDEC[t]) { o.visible = true; o.matrix.copy(R.m); o.matrixWorldNeedsUpdate = true; }
  const S = SEATS[t]; if (S) R.mates.forEach((ci, i) => { if (ci >= 0) riderAt(t === 'gondola' ? 'cab' : 'ski', R.m, S[i], ci); });
}
function ridersEnd() {
  rideCarrierFrame();
  for (const k in RIDE.m) { const [mt, md] = RIDE.m[k]; mt.count = md.count = RIDE.n[k]; mt.instanceMatrix.needsUpdate = true; if (mt.instanceColor) mt.instanceColor.needsUpdate = true; }
}
function initCarriers() {
  initRiders();
  const max = { chair: 3200, chair6: 2400, gondola: 1400, tbar: 1600, tram: 60 };
  const glass = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide });
  for (const t of Object.keys(max)) {
    const m = new THREE.InstancedMesh(carrierGeo(t), new THREE.MeshLambertMaterial({ vertexColors: true }), max[t]);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; scene.add(m);
    carrierMeshes[t] = m;
    const gg = carrierGlassGeo(t);
    if (gg) {
      const w = new THREE.InstancedMesh(gg, glass, max[t]);
      w.instanceMatrix = m.instanceMatrix; w.count = 0; w.frustumCulled = false; w.renderOrder = 2; w.userData.noShadow = true; scene.add(w);
      carrierGlass[t] = w;
    }
  }
}
/* ---------- Løypeskilt, lysmaster og snøkanoner ---------- */
function pisteSignTexture(P) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 300;
  const c = cv.getContext('2d');
  c.fillStyle = '#F4F6F7'; c.fillRect(0, 0, 512, 300);
  c.strokeStyle = '#13212B'; c.lineWidth = 12; c.strokeRect(6, 6, 500, 288);
  c.fillStyle = P.xc ? XC.css : P.bike ? BIKE.css : P.sled ? SLED.css : DIFF[P.diff].css; c.beginPath(); c.arc(105, 150, 72, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#13212B'; c.textBaseline = 'middle';
  c.font = '700 54px "Barlow Condensed","Arial Narrow",sans-serif';
  let name = P.name; while (c.measureText(name).width > 300 && name.length > 4) name = name.slice(0, -1);
  c.fillText(name, 200, 118);
  c.font = '500 34px "Barlow","Arial",sans-serif';
  c.fillText(`${P.xc ? 'Cross-country' : P.bike ? 'Bike trail' : P.sled ? 'Sled run' : DIFF[P.diff].name} · ${NF.format(Math.round(P.len))} m`, 200, 190);
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t;
}
function pisteSign(P) {
  const sm = P.samples, k = Math.min(4, sm.length - 2), a = sm[k], b = sm[k + 1];
  let tx = b.x - a.x, tz = b.z - a.z; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
  const x = a.x - tz * (P.width / 2 + 3), z = a.z + tx * (P.width / 2 + 3), y = hAt(x, z);
  const g = new THREE.Group();
  const post = new THREE.MeshLambertMaterial({ color: 0x5D666C });
  for (const o of [-0.75, 0.75]) g.add(box(0.09, 2.4, 0.09, post, o, 1.2, 0));
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.11), new THREE.MeshLambertMaterial({ map: pisteSignTexture(P), side: THREE.DoubleSide }));
  board.position.y = 2.0; g.add(board);
  g.position.set(x, y - 0.1, z); g.rotation.y = Math.atan2(-tx, -tz);
  return g;
}
let mastMesh = null, cannonMesh = null, lampPts = null;
function buildPisteProps() {
  if (!mastMesh) {
    mastMesh = new THREE.InstancedMesh(mergeParts([
      [CYLG(0.22, 0.13, 12.5, 7), mtxS(0, 6.25, 0), LC.steel],
      [BOXG(0.14, 0.14, 1.6), mtxS(0, 12.2, 0.6), LC.steel],
      [BOXG(1.1, 0.45, 0.55), mtxS(0, 12.0, 1.35, 0, 0.5), LC.dark],
      [BOXG(0.95, 0.06, 0.45), mtxS(0, 11.78, 1.45, 0, 0.5), [1, 0.95, 0.8]],
    ]), new THREE.MeshLambertMaterial({ vertexColors: true }), 1500);
    cannonMesh = new THREE.InstancedMesh(mergeParts([
      [BOXG(0.9, 0.3, 0.9), mtxS(0, 0.15, 0), LC.dark],
      [CYLG(0.09, 0.07, 4.2, 6), mtxS(0, 2.0, 0.6, 0, 0.3), LC.steel],
      [CYLG(0.42, 0.3, 1.3, 12), mtxS(0, 4.0, 1.4, 0, 1.15), LC.yellow],
      [CYLG(0.32, 0.32, 0.1, 12), mtxS(0, 4.3, 2.0, 0, 1.15), LC.dark],
    ]), new THREE.MeshLambertMaterial({ vertexColors: true }), 1500);
    for (const m of [mastMesh, cannonMesh]) { m.frustumCulled = false; scene.add(m); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(1500 * 3), 3));
    lampPts = new THREE.Points(lg, new THREE.ShaderMaterial({
      uniforms: { uNight: U.uNight, uScale: { value: 600 } },
      vertexShader: `uniform float uScale; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(9.0*uScale/max(-mv.z,1.0),1.5,160.0); }`,
      fragmentShader: `uniform float uNight; void main(){ vec2 c=gl_PointCoord-0.5; float r=length(c); float a=(1.0-smoothstep(0.0,0.5,r)); a=a*a*uNight; if(a<0.01) discard; gl_FragColor=vec4(vec3(1.0,0.93,0.78)*a,a); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    lampPts.frustumCulled = false; lampPts.renderOrder = 5; scene.add(lampPts);
  }
  let nm = 0, nc = 0; const lp = lampPts.geometry.attributes.position.array;
  for (const P of G.slopes) {
    const sm = P.samples; let nextM = 20, nextC = 45;
    for (let k = 1; k < sm.length - 1; k++) {
      let tx = sm[k + 1].x - sm[k - 1].x, tz = sm[k + 1].z - sm[k - 1].z; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      if (P.lit && sm[k].d >= nextM && nm < 1500) {
        nextM = sm[k].d + 65;
        const o = P.width / 2 + 4, x = sm[k].x - tz * o, z = sm[k].z + tx * o, y = hAt(x, z);
        _v.set(x, y - 0.2, z); _q.setFromEuler(_e.set(0, Math.atan2(tz, -tx), 0)); _s.set(1, 1, 1);
        mastMesh.setMatrixAt(nm, _m4.compose(_v, _q, _s));
        lp.set([x + tz * 1.4, y + 11.75, z - tx * 1.4], nm * 3);
        nm++;
      }
      if (P.cannons && sm[k].d >= nextC && nc < 1500) {
        nextC = sm[k].d + 90;
        const o = -(P.width / 2 + 3), x = sm[k].x - tz * o, z = sm[k].z + tx * o;
        _v.set(x, hAt(x, z) - 0.1, z); _q.setFromEuler(_e.set(0, Math.atan2(-tz, tx), 0)); _s.set(1, 1, 1);
        cannonMesh.setMatrixAt(nc++, _m4.compose(_v, _q, _s));
      }
    }
  }
  mastMesh.count = nm; cannonMesh.count = nc;
  mastMesh.instanceMatrix.needsUpdate = cannonMesh.instanceMatrix.needsUpdate = true;
  lampPts.geometry.setDrawRange(0, nm); lampPts.geometry.attributes.position.needsUpdate = true;
}
function updatePisteProps() {
  if (lampPts) lampPts.material.uniforms.uScale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * DEG / 2));
  markersFar();
}
