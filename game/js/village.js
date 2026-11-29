/* ================= Landsbyen: hus, pynt og tjenester ================= */
// Fire husstiler du bygger selv: alpehytte, skandinavisk hytte, moderne hytte og leilighetsbygg. Husene er laget
// av byggesettet (bldgkit.js) med egne materialer: laft, puss, skifer, lekter og torv. Hvert hus har senger for
// overnattende gjester og kan pyntes: blomsterkasser (granbar om vinteren), lyslenker, lykter og julepynt.
// Tjenestene (butikk, bakeri og afterskibar) tjener på gjestene og gjør landsbyen koseligere.
const VSTYLE = {
  chalet: { beds: 10, rent: 2600 }, nordic: { beds: 6, rent: 2100 }, modern: { beds: 8, rent: 3300 }, apart: { beds: 24, rent: 1700 },
};
const VSERV = new Set(['grocery', 'bakery', 'apres']);
const isHouse = t => !!VSTYLE[t];
const DECOR = {
  flowers: { name: 'Flower boxes', cost: 60000, desc: 'Flowers in summer, spruce sprigs in winter' },
  lights: { name: 'Fairy lights', cost: 90000, desc: 'Warm lights along balconies and railings' },
  lanterns: { name: 'Lanterns', cost: 50000, desc: 'Lanterns by the door and on the steps' },
  xmas: { name: 'Christmas', cost: 140000, desc: 'Wreath, colored lights and a lit tree from late November to early January' },
};
const decorOf = B => B.decor || (B.decor = { flowers: true, lanterns: true, lights: false, xmas: false });

/* ---------- Materialer og teksturer ---------- */
function villageMats() {
  kitMats(); if (KM.logs) return KM;
  const R = kitRnd, L = o => new THREE.MeshLambertMaterial(o);
  // Laft: liggende tømmerstokker med mørke fuger, lys overside og mørk underside på hver stokk
  const logs = kitTex((c, S) => {
    const n = 6, h = S / n;
    for (let i = 0; i < n; i++) {
      const g = c.createLinearGradient(0, i * h, 0, (i + 1) * h);
      g.addColorStop(0, '#9a9a9a'); g.addColorStop(0.18, '#e6e6e6'); g.addColorStop(0.55, '#d0d0d0'); g.addColorStop(0.9, '#8a8a8a'); g.addColorStop(1, '#3a3a3a');
      c.fillStyle = g; c.fillRect(0, i * h, S, h);
      for (let k = 0; k < 14; k++) { c.fillStyle = `rgba(0,0,0,${0.04 + 0.05 * R()})`; c.fillRect(0, i * h + R() * h, S, 1); }
      for (let k = 0; k < 3; k++) { c.fillStyle = 'rgba(60,40,20,0.25)'; c.beginPath(); c.ellipse(R() * S, i * h + h * 0.5, 3 + R() * 4, 2, 0, 0, TAU); c.fill(); }
    }
  });
  // Puss: lys og ru, med svake flekker
  const plaster = kitTex((c, S) => {
    c.fillStyle = '#e8e8e8'; c.fillRect(0, 0, S, S);
    for (let k = 0; k < 2600; k++) { const v = 205 + Math.floor(R() * 50); c.fillStyle = `rgba(${v},${v},${v},0.5)`; c.fillRect(R() * S, R() * S, 1 + R() * 2, 1 + R() * 2); }
    for (let k = 0; k < 6; k++) { const g = c.createRadialGradient(R() * S, R() * S, 0, R() * S, R() * S, 40 + R() * 60); g.addColorStop(0, 'rgba(0,0,0,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, S, S); }
  });
  // Skifertak: rader med avrundede steinheller, forskjøvet en halv helle
  const slate = kitTex((c, S) => {
    c.fillStyle = '#5a5a5a'; c.fillRect(0, 0, S, S);
    const rh = S / 8, tw = S / 6;
    for (let r = 0; r < 8; r++) for (let k = -1; k < 7; k++) {
      const x = k * tw + (r % 2) * tw / 2, v = 120 + Math.floor(R() * 60);
      c.fillStyle = `rgb(${v},${v},${v + 4})`; c.beginPath();
      c.roundRect ? c.roundRect(x + 1, r * rh + 1, tw - 2, rh * 1.15, [0, 0, 8, 8]) : c.rect(x + 1, r * rh + 1, tw - 2, rh * 1.15); c.fill();
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x + 1, r * rh + rh * 1.1, tw - 2, 2);
    }
  });
  // Lekter: smale stående lekter med mørke spalter (moderne hytter)
  const slats = kitTex((c, S) => {
    c.fillStyle = '#202020'; c.fillRect(0, 0, S, S);
    const n = 24, w = S / n;
    for (let i = 0; i < n; i++) { const v = 170 + Math.floor(R() * 50); c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(i * w + 1.5, 0, w - 3, S); }
  });
  // Torv: gress med tuer
  const turf = kitTex((c, S) => {
    c.fillStyle = '#b8b8b8'; c.fillRect(0, 0, S, S);
    for (let k = 0; k < 3200; k++) { const v = 140 + Math.floor(R() * 110); c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(R() * S, R() * S, 1, 2 + R() * 4); }
  });
  for (const [k, t] of [['logs', logs], ['plaster', plaster], ['slate', slate], ['slats', slats], ['turf', turf]]) { KM[k] = L({ vertexColors: true, map: t }); KTEX[k] = 1; }
  // Pynt. Blomstene vises om sommeren, granbaret om vinteren, julepynten i julen. Lysene lyser selv.
  KM.flower = L({ vertexColors: true });
  KM.sprig = L({ vertexColors: true });
  KM.xmas = L({ vertexColors: true });
  KM.xlight = new THREE.MeshBasicMaterial({ vertexColors: true });
  KM.fairy = new THREE.MeshBasicMaterial({ color: 0xFFD9A0 });
  KM.water = new THREE.MeshPhongMaterial({ color: 0x2E7FA0, specular: 0xBFE6F5, shininess: 90, emissive: 0x1A6A90, emissiveIntensity: 0.2 });
  return KM;
}
// Julen: fra 25. november til 6. januar
function xmasSeason() {
  if (!G || !G.today) return false;
  const d = dateOf(G.today.day), m = d.getMonth(), day = d.getDate();
  return (m === 10 && day >= 25) || m === 11 || (m === 0 && day <= 6);
}
// Hver ramme (fra kitFrame): pynten følger årstiden, og lysene er sterkere om kvelden
function villageFrame() {
  U.uXmas.value = xmasSeason() ? 1 : 0;
  if (!KM.logs) return;
  const n = U.uNight.value, summer = isSummer(), xm = xmasSeason();
  KM.flower.visible = summer; KM.sprig.visible = !summer;
  KM.xmas.visible = xm; KM.xlight.visible = xm;
  const k = 0.75 + n * 1.1; KM.xlight.color.setRGB(k, k, k); KM.fairy.color.setRGB(1.0 * k, 0.85 * k, 0.62 * k);
  KM.water.emissiveIntensity = 0.2 + n * 0.6;
  if (KM.vSummer !== summer) { KM.vSummer = summer; KM.turf.color.setHex(summer ? 0xFFFFFF : 0xB0A890); }
}

/* ---------- Deler ---------- */
const VC = {
  plaster: C3(0xEFEBE3), stone: C3(0x9C9890), slate: C3(0x6E7072), dark: C3(0x3A2618), honey: C3(0x9A6238), white: C3(0xF4F2EC),
  leaf: C3(0x3C6A2C), spruce: C3(0x2E4A2E), black: C3(0x1C1D1F), wood: C3(0xB98A5A), steel: C3(0x8C949A),
};
const FLOWER_COLS = [0xD22A3A, 0xE85A9A, 0xF4F2F0, 0x9A4AC8, 0xF0882A, 0xD22A3A, 0xC81E50].map(C3);
const LIGHT_COLS = [0xFF3B30, 0x34C759, 0xFFD60A, 0x0A84FF, 0xFF9F0A].map(C3);
// Blomsterkasse langs x: kassen, blomster og blader om sommeren, granbar med snø om vinteren
function vFlowers(K, w, x, y, z, ry = 0, seed = 1) {
  kitAt(K, x, y, z, ry, () => {
    kb(K, 'flat', w, 0.24, 0.26, VC.dark, 0, 0, 0);
    const n = Math.max(2, Math.round(w / 0.16));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n - 0.5, h = hash2(i * 7 + seed, seed * 3);
      kb(K, 'flower', 0.17, 0.16, 0.2, VC.leaf, t * w, 0.17 + h * 0.05, 0.02);
      kb(K, 'flower', 0.12, 0.11, 0.12, FLOWER_COLS[Math.floor(h * FLOWER_COLS.length) % FLOWER_COLS.length], t * w + (h - 0.5) * 0.06, 0.27 + h * 0.08, 0.06 + (h - 0.5) * 0.08);
      // Noen blomster henger utover kanten
      if (h > 0.6) kb(K, 'flower', 0.1, 0.22, 0.1, VC.leaf, t * w, -0.05, 0.15);
      kb(K, 'sprig', 0.2, 0.12, 0.24, VC.spruce, t * w, 0.16, 0.0, (h - 0.5) * 0.8);
      if (i % 2) kb(K, 'sprig', 0.16, 0.05, 0.18, KC.white, t * w, 0.24, 0.0);
    }
  });
}
// Lyslenke langs en rekke punkter, med pærer i jevn avstand. key: 'fairy' (varmt hvitt) eller 'xlight' (farget jul)
function vLights(K, pts, key, step = 0.45, sag = 0.12) {
  for (let s = 0; s < pts.length - 1; s++) {
    const [ax, ay, az] = pts[s], [bx, by, bz] = pts[s + 1], L = Math.hypot(bx - ax, by - ay, bz - az), n = Math.max(1, Math.round(L / step));
    for (let i = 0; i < n; i++) {
      const t = i / n, dip = Math.sin(t * Math.PI) * sag;
      kb(K, key, 0.09, 0.11, 0.09, key === 'xlight' ? LIGHT_COLS[(s * 7 + i) % LIGHT_COLS.length] : null, lerp(ax, bx, t), lerp(ay, by, t) - dip, lerp(az, bz, t));
    }
  }
}
// Lykt: sort ramme med varmt lys inni
function vLantern(K, x, y, z) {
  kb(K, 'flat', 0.26, 0.04, 0.26, VC.black, x, y + 0.42, z);
  kb(K, 'glow', 0.18, 0.3, 0.18, null, x, y + 0.24, z);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kb(K, 'flat', 0.03, 0.34, 0.03, VC.black, x + a * 0.11, y + 0.24, z + b * 0.11);
  kitAdd(K, 'flat', new THREE.ConeGeometry(0.2, 0.16, 4), mtx(x, y + 0.52, z, 0, Math.PI / 4, 0), VC.black);
  kb(K, 'flat', 0.24, 0.06, 0.24, VC.black, x, y + 0.06, z);
}
// Julekrans på døra, med rød sløyfe
function vWreath(K, x, y, z, ry = 0) {
  kitAt(K, x, y, z, ry, () => {
    kitAdd(K, 'xmas', new THREE.TorusGeometry(0.26, 0.08, 6, 14), mtx(0, 0, 0.05), VC.spruce);
    kb(K, 'xmas', 0.16, 0.12, 0.06, C3(0xC8202A), 0, -0.24, 0.12);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; kb(K, 'xlight', 0.05, 0.05, 0.05, LIGHT_COLS[i % 3 === 0 ? 0 : 2], Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0.12); }
  });
}
// Juletre med lys i spiral og stjerne på toppen
function vXmasTree(K, x, y, z, h = 2.6) {
  kb(K, 'xmas', 0.14, 0.4, 0.14, VC.dark, x, y + 0.2, z);
  for (let k = 0; k < 4; k++) { const r = (1 - k * 0.22) * h * 0.34; kitAdd(K, 'xmas', new THREE.ConeGeometry(r, h * 0.34, 9), mtx(x, y + 0.4 + k * h * 0.19 + h * 0.17, z), VC.spruce); }
  // Litt snø på greinene
  for (let k = 0; k < 3; k++) { const r = (1 - k * 0.22) * h * 0.3; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + k; kb(K, 'xmas', 0.22, 0.06, 0.16, KC.white, x + Math.cos(a) * r * 0.7, y + 0.5 + k * h * 0.19 + h * 0.12, z + Math.sin(a) * r * 0.7, -a); } }
  for (let i = 0; i < 26; i++) { const t = i / 26, a = t * TAU * 3.2, r = (1 - t) * h * 0.33 + 0.05; kb(K, 'xlight', 0.08, 0.08, 0.08, LIGHT_COLS[i % LIGHT_COLS.length], x + Math.cos(a) * r, y + 0.45 + t * h * 0.9, z + Math.sin(a) * r); }
  kb(K, 'xlight', 0.22, 0.22, 0.06, C3(0xFFE27A), x, y + 0.5 + h, z);
}
// Skodder på hver side av et vindu (vendt mot +z før dreiing)
function vShutters(K, x, y, z, w, h, ry, col) {
  kitAt(K, x, y, z, ry, () => {
    for (const s of [-1, 1]) {
      kb(K, 'boards', w * 0.48, h + 0.06, 0.06, col, s * (w / 2 + w * 0.26), 0, 0.03);
      kb(K, 'flat', w * 0.4, 0.06, 0.08, VC.white, s * (w / 2 + w * 0.26), h * 0.28, 0.06);
      kb(K, 'flat', w * 0.4, 0.06, 0.08, VC.white, s * (w / 2 + w * 0.26), -h * 0.28, 0.06);
    }
  });
}
// Balkong langs x foran en vegg (vendt mot +z): golv, utskårne sprosser, håndlist, knekter under, og pynt
function vBalcony(K, w, d, x, y, z, ry, wood, dec, seed) {
  kitAt(K, x, y, z, ry, () => {
    kb(K, 'boards', w, 0.16, d, wood, 0, 0, d / 2, 0, 0, true);
    // Sprossene: brede bord med en utskåret midje (to smale bord oppå hverandre gir formen)
    const n = Math.round(w / 0.19);
    for (let i = 0; i <= n; i++) {
      const px = -w / 2 + i * w / n;
      kb(K, 'flat', 0.13, 0.42, 0.04, wood, px, 0.3, d - 0.04);
      kb(K, 'flat', 0.07, 0.22, 0.04, wood, px, 0.62, d - 0.04);
      kb(K, 'flat', 0.13, 0.18, 0.04, wood, px, 0.82, d - 0.04);
    }
    for (const s of [-1, 1]) for (let i = 0; i <= Math.round(d / 0.19); i++) kb(K, 'flat', 0.04, 0.82, 0.12, wood, s * w / 2, 0.5, i * 0.19);
    kb(K, 'flat', w + 0.12, 0.08, 0.16, VC.dark, 0, 0.95, d - 0.04);
    kb(K, 'flat', w, 0.06, 0.08, VC.dark, 0, 0.1, d - 0.04);
    for (const s of [-1, 1]) kb(K, 'flat', 0.12, 0.08, d, VC.dark, s * w / 2, 0.95, d / 2);
    // Knekter under balkongen
    for (let i = 0; i < Math.max(2, Math.round(w / 2.6)); i++) { const px = -w / 2 + 0.3 + i * (w - 0.6) / Math.max(1, Math.round(w / 2.6) - 1); kb(K, 'flat', 0.14, 0.14, d * 1.2, VC.dark, px, -0.35, d * 0.45, 0, 0.62); }
    if (dec.flowers) vFlowers(K, w - 0.3, 0, 1.0, d + 0.12, 0, seed);
    if (dec.lights) vLights(K, [[-w / 2, 1.08, d - 0.02], [w / 2, 1.08, d - 0.02]], 'fairy', 0.4, 0.06);
    if (dec.xmas) vLights(K, [[-w / 2, 1.2, d + 0.02], [w / 2, 1.2, d + 0.02]], 'xlight', 0.35, 0.1);
  });
}
// Vedstabel med snø på toppen
function vWoodpile(K, x, z, ry, w = 2.2) {
  kitAt(K, x, 0, z, ry, () => {
    for (let r = 0; r < 4; r++) for (let i = 0; i < Math.round(w / 0.24); i++) {
      const h = hash2(i * 3 + r, r * 11 + Math.round(x));
      kitAdd(K, 'flat', new THREE.CylinderGeometry(0.11, 0.11, 0.5, 6), mtx(-w / 2 + 0.12 + i * 0.24 + (r % 2) * 0.1, 0.12 + r * 0.21, 0, Math.PI / 2, 0, 0), C3(h > 0.5 ? 0xB08858 : 0x9A7246));
    }
    kb(K, 'snow', w + 0.1, 0.1, 0.56, null, 0, 0.96, 0);
    kb(K, 'flat', w + 0.3, 0.06, 0.7, VC.dark, 0, 1.02, -0.05, 0, -0.1);
  });
}
function vBench(K, x, z, ry) {
  kitAt(K, x, 0, z, ry, () => {
    kb(K, 'flat', 1.6, 0.06, 0.4, VC.wood, 0, 0.45, 0); kb(K, 'flat', 1.6, 0.4, 0.06, VC.wood, 0, 0.72, -0.2, 0, -0.12);
    for (const s of [-1, 1]) kb(K, 'flat', 0.08, 0.45, 0.4, VC.dark, s * 0.7, 0.22, 0);
  });
}

/* ---------- Husene ---------- */
// Alpehytte: hvit mur nede, laft oppe med kryssende laftehoder, slakt skifertak med store takutstikk og synlige
// åser, to balkonger på gavlen med utskårne sprosser og blomsterkasser, grønne eller røde skodder.
function kitChalet(g, B) {
  villageMats(); const K = kit(), dec = decorOf(B), sd = B.id * 7 + 3;
  const W = 11, D = 9.6, H1 = 3.0, H2 = 2.8, a = 0.42, Y = H1 + H2, ov = 1.3, oe = 1.45, ta = Math.tan(a);
  const wood = [C3(0x8A5530), C3(0x7A4A2A), C3(0x9A6238), C3(0x6E4226)][B.id % 4], shut = [C3(0x2F5E3A), C3(0x7A2A22), C3(0x3A4A5E), C3(0x2F5E3A)][(B.id >> 1) % 4];
  const lit = { lit: true, trim: VC.white }, wlit = { lit: true, trim: VC.dark };
  kitAt(K, 0, GL, -0.9, 0, () => {
    kb(K, 'stone', W + 0.3, 0.9, D + 0.3, VC.stone, 0, 0.12, 0);
    kb(K, 'plaster', W, H1, D, VC.plaster, 0, H1 / 2, 0);
    kb(K, 'logs', W + 0.24, H2, D + 0.24, wood, 0, H1 + H2 / 2, 0);
    kb(K, 'flat', W + 0.36, 0.2, D + 0.36, VC.dark, 0, H1 + 0.02, 0);
    // Laftehodene: stokkene krysser hverandre og stikker ut på hjørnene
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let k = 0; k < 8; k++) {
      const y = H1 + 0.25 + k * 0.33, alongX = k % 2 === 0;
      kb(K, 'logs', alongX ? 0.62 : 0.3, 0.3, alongX ? 0.3 : 0.62, wood, sx * (W / 2 + (alongX ? 0.18 : 0.02)), y, sz * (D / 2 + (alongX ? 0.02 : 0.18)));
    }
    // Taket: mønet går fra gavl til gavl (forfra og bakover), med åser som stikker ut under takutstikket
    let rh = 0;
    kitAt(K, 0, 0, 0, Math.PI / 2, () => {
      rh = kitGable(K, D + 0.24, W + 0.24, Y, a, VC.slate, { key: 'slate', ov, oe, wallKey: 'logs', wallCol: wood, bargeCol: VC.dark });
      for (const zz of [0, -W * 0.27, W * 0.27, -W * 0.52, W * 0.52]) kb(K, 'flat', D + 2 * oe + 0.5, 0.26, 0.26, VC.dark, 0, Y + (W / 2 - Math.abs(zz)) * ta - 0.16, zz);
    });
    // Forsiden: tre vinduer med skodder og blomsterkasser nede, balkongdører oppe, en liten balkong i gavlen
    for (const i of [-1, 0, 1]) {
      const x = i * 3.3; kitWindow(K, x, 1.7, D / 2 + 0.01, 1.1, 1.3, 0, lit); vShutters(K, x, 1.7, D / 2 + 0.02, 1.1, 1.3, 0, shut);
      if (dec.flowers) vFlowers(K, 1.3, x, 0.93, D / 2 + 0.16, 0, sd + i);
    }
    for (const x of [-2.6, 2.6]) kitWindow(K, x, H1 + 1.25, D / 2 + 0.13, 1.2, 2.1, 0, Object.assign({ cross: true }, wlit));
    kitWindow(K, 0, H1 + 1.55, D / 2 + 0.13, 1.0, 1.1, 0, wlit);
    vBalcony(K, W + 0.6, 1.45, 0, H1 + 0.1, D / 2 + 0.12, 0, wood, dec, sd);
    kitWindow(K, 0, Y + 1.05, D / 2 + 0.13, 1.0, 1.6, 0, wlit);
    vBalcony(K, W * 0.5, 1.05, 0, Y + 0.12, D / 2 + 0.12, 0, wood, dec, sd + 5);
    // Siden: inngangsdør med takoverbygg, vinduer med skodder
    kitDoor(K, W / 2 + 0.01, 0.3, 1.6, Math.PI / 2, C3(0x4A2E1A), { trim: VC.white });
    for (const z of [-1.4, -3.6]) { kitWindow(K, W / 2 + 0.01, 1.7, z, 1.0, 1.2, Math.PI / 2, lit); vShutters(K, W / 2 + 0.02, 1.7, z, 1.0, 1.2, Math.PI / 2, shut); }
    for (const z of [-2.5, 1.5]) kitWindow(K, W / 2 + 0.13, H1 + 1.4, z, 1.0, 1.1, Math.PI / 2, wlit);
    for (const z of [-2.5, 1.5]) { kitWindow(K, -W / 2 - 0.01, 1.7, z, 1.0, 1.2, -Math.PI / 2, lit); vShutters(K, -W / 2 - 0.02, 1.7, z, 1.0, 1.2, -Math.PI / 2, shut); kitWindow(K, -W / 2 - 0.13, H1 + 1.4, z, 1.0, 1.1, -Math.PI / 2, wlit); }
    for (const x of [-2.8, 2.8]) { kitWindow(K, x, 1.7, -D / 2 - 0.01, 1.0, 1.2, Math.PI, lit); kitWindow(K, x, H1 + 1.4, -D / 2 - 0.13, 1.0, 1.1, Math.PI, wlit); }
    kitChimney(K, -2.6, Y + (W / 2 - 2.6) * ta - 0.3, -2.2, 1.5);
    vWoodpile(K, -W / 2 - 0.55, -2.4, Math.PI / 2, 3.0);
    vBench(K, -3.6, D / 2 + 1.75, 0);
    if (dec.lanterns) { vLantern(K, W / 2 + 0.22, 1.95, 2.55); vLantern(K, W / 2 + 0.9, 0.3, 0.6); vLantern(K, 2.0, 0.3, D / 2 + 1.5); }
    if (dec.xmas) {
      vWreath(K, W / 2 + 0.08, 1.9, 1.6, Math.PI / 2);
      const ez = D / 2 + oe, ey = Y - ov * ta, ex = W / 2 + 0.12 + ov;
      vLights(K, [[-ex, ey - 0.05, ez + 0.1], [0, Y + rh + 0.2, ez + 0.1], [ex, ey - 0.05, ez + 0.1]], 'xlight', 0.4, 0.05);
      vXmasTree(K, 3.6, 0.3, D / 2 + 2.3, 2.4);
    }
  });
  kitFlush(K, g);
}
// Skandinavisk hytte: beiset stående kledning, hvite karmer og hjørnebord, torvtak, terrasse og vedstabel
function kitNordic(g, B) {
  villageMats(); const K = kit(), dec = decorOf(B), sd = B.id * 5 + 1;
  const W = 9, D = 6.2, H = 2.6, a = 0.48, ta = Math.tan(a);
  const col = [C3(0x8C2B22), C3(0x2A2A2C), C3(0xB8913F), C3(0x6B3A26), C3(0x3B4A3A)][B.id % 5], turf = C3(0x6E8A44);
  const lit = { lit: true, trim: VC.white };
  kitAt(K, 0, GL, -1.0, 0, () => {
    kb(K, 'stone', W + 0.4, 1.4, D + 0.4, VC.stone, 0, -0.35, 0);
    kitWalls(K, W, H, D, col, 0, 0, { trimCol: VC.white, sokkel: false });
    const rh = kitGable(K, W, D, H, a, turf, { key: 'turf', ov: 0.55, oe: 0.5, bargeCol: VC.white });
    // Torvlist: en stokk langs raftet holder torva på plass
    for (const s of [-1, 1]) kb(K, 'flat', W + 1.0, 0.18, 0.16, VC.dark, 0, H - 0.55 * ta + 0.12, s * (D / 2 + 0.55));
    kitWins(K, 0, 0, W, D, 0, [1.45], 3, 0.95, 1.15, Object.assign({ skip: i => i === 1 }, lit));
    kitDoor(K, 0, 0.32, D / 2, 0, C3(0x2B2F33), { glass: true, canopy: false, trim: VC.white });
    kitWins(K, 0, 0, W, D, 2, [1.45], 2, 0.95, 1.15, lit);
    for (const s of [1, 3]) kitWins(K, 0, 0, W, D, s, [1.45], 1, 0.8, 1.0, lit);
    // Pipe i sort stål
    kitAdd(K, 'flat', new THREE.CylinderGeometry(0.16, 0.16, 1.6, 10), mtx(2.2, H + (D / 2 - 1.2) * ta + 0.6, -1.2), VC.black);
    kitAdd(K, 'flat', new THREE.ConeGeometry(0.3, 0.25, 10), mtx(2.2, H + (D / 2 - 1.2) * ta + 1.5, -1.2), VC.black); smokeMark(K, 2.2, H + (D / 2 - 1.2) * ta + 1.7, -1.2);
    // Terrasse med trapp, ski som står mot veggen
    kitDeck(K, W - 0.6, 2.2, 0, 0.34, D / 2 + 1.1, 'lr');
    for (let i = 0; i < 2; i++) kb(K, 'boards', 1.4, 0.18, 0.3, KC.deck, 0, 0.14 - i * 0.2, D / 2 + 2.35 + i * 0.3, 0, 0, true);
    for (let i = 0; i < 2; i++) kb(K, 'flat', 0.08, 1.7, 0.02, SKI_COLS[(B.id + i * 3) % SKI_COLS.length], -3.6 + i * 0.12, 1.2, D / 2 + 0.12, 0, 0, 0);
    vWoodpile(K, W / 2 + 0.5, -0.6, Math.PI / 2, 2.6);
    if (dec.flowers) for (const x of [-3, 3]) vFlowers(K, 1.1, x, 0.78, D / 2 + 0.14, 0, sd + x);
    if (dec.lights) for (const s of [-1, 1]) vLights(K, [[s * (W - 0.6) / 2, 1.38, D / 2], [s * (W - 0.6) / 2, 1.38, D / 2 + 2.2]], 'fairy', 0.35, 0.06);
    if (dec.lights) vLights(K, [[-W / 2 - 0.4, H - 0.15, D / 2 + 0.58], [W / 2 + 0.4, H - 0.15, D / 2 + 0.58]], 'fairy', 0.45, 0.14);
    if (dec.lanterns) { vLantern(K, -0.8, 0.34, D / 2 + 2.4); vLantern(K, 0.8, 0.34, D / 2 + 2.4); vLantern(K, 0.95, 1.95, D / 2 + 0.2); }
    if (dec.xmas) {
      vWreath(K, 0, 1.95, D / 2 + 0.08);
      vLights(K, [[-W / 2 - 0.5, H - 0.3, D / 2 + 0.62], [W / 2 + 0.5, H - 0.3, D / 2 + 0.62]], 'xlight', 0.4, 0.12);
      vXmasTree(K, -W / 2 + 0.2, 0.3, D / 2 + 3.2, 2.1);
      kb(K, 'xlight', 0.5, 0.06, 0.06, C3(0xFFE27A), 3, 1.6, D / 2 + 0.07); kb(K, 'xlight', 0.06, 0.5, 0.06, C3(0xFFE27A), 3, 1.6, D / 2 + 0.07);
    }
    void rh;
  });
  kitFlush(K, g);
}
// Moderne hytte: mørke lekter, store glassflater, utkraget overetasje i lys tre, glassrekkverk og boblebad
function kitModern(g, B) {
  villageMats(); const K = kit(), dec = decorOf(B), sd = B.id * 3 + 9;
  const W = 12, D = 7, H = 3.3, clad = [C3(0x2B2826), C3(0x3A3A3C), C3(0x4A3A2E)][B.id % 3], upper = [C3(0xC49A68), C3(0xB58A5C), C3(0xD2B48C)][(B.id >> 1) % 3];
  kitAt(K, 0, GL, -1.6, 0, () => {
    kb(K, 'stone', W + 0.3, 1.2, D + 0.3, C3(0x8A8C8C), 0, -0.3, 0);
    kb(K, 'slats', W, H, D, clad, 0, H / 2, 0);
    // Glassveggen mot sør: store ruter med tynne, sorte rammer
    for (let i = 0; i < 4; i++) {
      const x = -4.5 + i * 3;
      kb(K, i === 1 ? 'lit' : 'glass', 2.85, 2.75, 0.06, null, x, 1.55, D / 2 + 0.02);
      kb(K, 'flat', 0.08, 2.85, 0.1, VC.black, x - 1.47, 1.55, D / 2 + 0.04);
    }
    kb(K, 'flat', 0.08, 2.85, 0.1, VC.black, 4.5 + 1.47, 1.55, D / 2 + 0.04);
    kb(K, 'flat', W, 0.1, 0.12, VC.black, 0, 2.95, D / 2 + 0.04); kb(K, 'flat', W, 0.1, 0.12, VC.black, 0, 0.15, D / 2 + 0.04);
    for (const s of [-1, 1]) { kb(K, 'lit', 0.06, 1.1, 2.4, null, s * (W / 2 + 0.02), 1.7, -1); }
    kb(K, 'lit', 2.4, 1.0, 0.06, null, -3, 1.8, -D / 2 - 0.02);
    // Taket: tynn plate med fall bakover, lys trekledning under utstikket, snø oppå
    kb(K, 'flat', W + 1.3, 0.3, D + 1.6, VC.black, 0, H + 0.15, 0.2, 0, -0.05);
    kb(K, 'boards', W + 1.2, 0.04, D + 1.5, VC.wood, 0, H - 0.02, 0.2, 0, -0.05, true);
    kb(K, 'snow', W + 1.1, 0.12, D + 1.4, null, 0, H + 0.36, 0.2, 0, -0.05);
    // Overetasjen: en lys trekasse som stikker ut over terrassen
    kitAt(K, -2.4, H + 0.3, 0.9, 0, () => {
      const w2 = 6.6, d2 = 6.2, h2 = 2.7;
      kb(K, 'boards', w2, h2, d2, upper, 0, h2 / 2, 0, 0, 0, true);
      kb(K, 'glass', w2 - 0.8, 1.7, 0.06, null, 0, 1.35, d2 / 2 + 0.02);
      kb(K, 'flat', w2 - 0.7, 0.08, 0.1, VC.black, 0, 2.22, d2 / 2 + 0.04); kb(K, 'flat', w2 - 0.7, 0.08, 0.1, VC.black, 0, 0.48, d2 / 2 + 0.04);
      kb(K, 'lit', 0.06, 1.2, 2.2, null, w2 / 2 + 0.02, 1.4, 0.5);
      kb(K, 'flat', w2 + 0.8, 0.26, d2 + 0.8, VC.black, 0, h2 + 0.13, 0, 0, -0.04);
      kb(K, 'snow', w2 + 0.6, 0.12, d2 + 0.6, null, 0, h2 + 0.32, 0, 0, -0.04);
    });
    // Terrassen med glassrekkverk og boblebad
    const tw = W + 1.2, td = 3.4, tz = D / 2 + td / 2;
    kb(K, 'boards', tw, 0.22, td, C3(0x9A7A58), 0, 0.22, tz, 0, 0, true);
    kb(K, 'glass', tw, 0.95, 0.04, null, 0, 0.82, D / 2 + td - 0.02);
    for (const s of [-1, 1]) kb(K, 'glass', 0.04, 0.95, td, null, s * tw / 2, 0.82, tz);
    kb(K, 'flat', tw, 0.05, 0.08, VC.black, 0, 1.32, D / 2 + td - 0.02);
    for (let i = 0; i < 3; i++) kb(K, 'boards', 1.6, 0.16, 0.3, C3(0x9A7A58), -W / 2 + 1.4, 0.12 - i * 0.18, D / 2 + td + 0.15 + i * 0.3, 0, 0, true);
    const hx = W / 2 - 1.3, hz = tz + 0.1;
    kitAdd(K, 'boards', new THREE.CylinderGeometry(1.0, 1.0, 0.85, 20), mtx(hx, 0.75, hz), C3(0x7A5A3C));
    kitAdd(K, 'water', new THREE.CylinderGeometry(0.9, 0.9, 0.05, 20), mtx(hx, 1.16, hz));
    kitAdd(K, 'flat', new THREE.TorusGeometry(0.98, 0.06, 6, 24), mtx(hx, 1.18, hz, Math.PI / 2, 0, 0), C3(0x5A3E28));
    if (dec.flowers) for (const x of [-4.2, 1.2]) { kb(K, 'flat', 0.7, 0.55, 0.7, C3(0x9A9C9A), x, 0.6, D / 2 + td - 0.55); vFlowers(K, 0.55, x, 0.9, D / 2 + td - 0.62, 0, sd + x); }
    if (dec.lights) vLights(K, [[-tw / 2, 1.42, D / 2 + td], [tw / 2, 1.42, D / 2 + td]], 'fairy', 0.4, 0.08);
    if (dec.lanterns) for (const x of [-tw / 2 + 0.4, tw / 2 - 2.8]) { kb(K, 'flat', 0.34, 0.5, 0.34, VC.black, x, 0.58, D / 2 + td - 0.4); kb(K, 'glow', 0.24, 0.36, 0.36, null, x, 0.58, D / 2 + td - 0.4); }
    if (dec.xmas) { vXmasTree(K, -1.2, 0.33, D / 2 + 1.6, 2.2); vLights(K, [[-W / 2 - 0.6, H + 0.02, D / 2 + 1.0], [W / 2 + 0.6, H + 0.02, D / 2 + 1.0]], 'xlight', 0.4, 0.04); }
  });
  kitFlush(K, g);
}
// Leilighetsbygg: tre etasjer, mur nede og kledning oppe, balkonger med blomster, inngangsparti med glassdør
function kitApart(g, B) {
  villageMats(); const K = kit(), dec = decorOf(B), sd = B.id * 11 + 2;
  const W = 19, D = 11, fh = 2.9, H = fh * 3, a = 0.55, ta = Math.tan(a);
  const col = [C3(0x8C3A2A), C3(0x3E4E5E), C3(0xC9B48A), C3(0x5A6B4A)][B.id % 4], wood = C3(0x6E4A30);
  const lit = { lit: true, trim: VC.white };
  kitAt(K, 0, GL, -1.4, 0, () => {
    kb(K, 'stone', W + 0.3, 0.9, D + 0.3, VC.stone, 0, 0.1, 0);
    kb(K, 'plaster', W, fh, D, VC.plaster, 0, fh / 2, 0);
    // Kledningen står oppå murveggen i første etasje
    kitAt(K, 0, fh, 0, 0, () => kitWalls(K, W, fh * 2, D, col, 0, 0, { trimCol: VC.white, sokkel: false, lie: true, drift: false }));
    kb(K, 'flat', W + 0.3, 0.22, D + 0.3, VC.dark, 0, fh, 0);
    kitGable(K, W, D, H, a, VC.slate, { key: 'slate', ov: 0.8, oe: 0.6, wallKey: 'boards', wallCol: col, bargeCol: VC.white });
    for (const x of [-5, 5]) kitChimney(K, x, H + (D / 2 - 1.5) * ta - 0.3, -1.5, 1.2);
    // Vinduer på alle sider, balkongdører og balkonger foran i 2. og 3. etasje
    for (let f = 0; f < 3; f++) {
      const y = f * fh + 1.55;
      for (let i = 0; i < 6; i++) {
        const x = -W / 2 + 1.6 + i * (W - 3.2) / 5;
        if (f === 0 && (i === 2 || i === 3)) continue;
        const balc = f > 0 && (i === 0 || i === 2 || i === 4);
        kitWindow(K, x + (balc ? 0.9 : 0), f * fh + (balc ? 1.2 : 1.55), D / 2 + 0.01, balc ? 1.0 : 1.1, balc ? 2.1 : 1.3, 0, lit);
        kitWindow(K, x, y, -D / 2 - 0.01, 1.1, 1.3, Math.PI, lit);
      }
      for (const s of [-1, 1]) for (const z of [-2.5, 2.5]) kitWindow(K, s * (W / 2 + 0.01), y, z, 1.0, 1.2, s * Math.PI / 2, lit);
      if (f > 0) for (const i of [0, 2, 4]) vBalcony(K, 3.4, 1.35, -W / 2 + 1.6 + i * (W - 3.2) / 5 + 0.9, f * fh + 0.12, D / 2 + 0.02, 0, wood, dec, sd + f * 3 + i);
      else if (dec.flowers) for (const i of [0, 1, 4, 5]) vFlowers(K, 1.3, -W / 2 + 1.6 + i * (W - 3.2) / 5, 0.82, D / 2 + 0.15, 0, sd + i);
    }
    // Inngangen
    kitDoor(K, 0, 0.3, D / 2, 0, C3(0x2E3B48), { glass: true, w: 1.6, h: 2.3, trim: VC.white });
    for (const x of [-1.6, 1.6]) kb(K, 'flat', 0.5, 0.9, 0.5, C3(0x9A9C9A), x, 0.75, D / 2 + 1.0);
    if (dec.flowers) for (const x of [-1.6, 1.6]) vFlowers(K, 0.4, x, 1.22, D / 2 + 0.95, 0, sd + x);
    if (dec.lanterns) for (const x of [-1.25, 1.25]) vLantern(K, x, 2.0, D / 2 + 0.18);
    vBench(K, -5.5, D / 2 + 2.2, 0); vBench(K, 5.5, D / 2 + 2.2, 0);
    if (dec.xmas) { vWreath(K, 0, 2.95, D / 2 + 0.12); vXmasTree(K, -3.2, 0.3, D / 2 + 2.6, 2.8); }
  });
  kitFlush(K, g);
}

/* ---------- Tjenestene ---------- */
function kitGrocery(g, B) {
  villageMats(); const K = kit(), dec = decorOf(B);
  const W = 13, D = 9, H = 3.9, a = 0.32;
  kitAt(K, 0, GL, -1.2, 0, () => {
    kitWalls(K, W, H, D, C3(0x3E5A48), 0, 0, { trimCol: VC.white });
    kitGable(K, W, D, H, a, KC.roof, { ov: 0.7, oe: 0.5 });
    for (const x of [-3.8, 3.8]) { kb(K, 'glass', 3.4, 2.1, 0.06, null, x, 1.55, D / 2 + 0.02); kb(K, 'flat', 3.5, 0.1, 0.12, VC.white, x, 2.62, D / 2 + 0.04); kb(K, 'flat', 3.5, 0.1, 0.12, VC.white, x, 0.48, D / 2 + 0.04); }
    kitDoor(K, 0, 0.3, D / 2, 0, C3(0x22313A), { glass: true, w: 1.8, canopy: false, trim: VC.white });
    // Markise i røde og hvite striper
    for (let i = 0; i < 12; i++) kb(K, 'flat', (W - 1) / 12, 0.06, 1.5, i % 2 ? VC.white : C3(0xC8302A), -W / 2 + 0.5 + (i + 0.5) * (W - 1) / 12, 2.75, D / 2 + 0.65, 0, 0.36);
    for (let i = 0; i < 12; i++) kb(K, 'flat', (W - 1) / 12, 0.3, 0.04, i % 2 ? VC.white : C3(0xC8302A), -W / 2 + 0.5 + (i + 0.5) * (W - 1) / 12, 2.35, D / 2 + 1.33);
    vBench(K, -4.5, D / 2 + 2.3, 0); kitLamp(K, 5.6, 0, D / 2 + 2.2, 3.6);
    // Kjelker til leie foran butikken
    for (let i = 0; i < 3; i++) { kb(K, 'flat', 0.5, 0.12, 1.1, C3(0xC8302A), 3 + i * 0.7, 0.42, D / 2 + 1.9); kb(K, 'flat', 0.5, 0.35, 0.06, C3(0xC8302A), 3 + i * 0.7, 0.6, D / 2 + 1.35, 0, -0.5); }
    if (dec.lanterns) for (const x of [-1.4, 1.4]) vLantern(K, x, 0.3, D / 2 + 0.8);
    if (dec.flowers) for (const x of [-3.8, 3.8]) vFlowers(K, 3.2, x, 0.38, D / 2 + 0.16, 0, x * 3);
    if (dec.lights) vLights(K, [[-W / 2 + 0.5, 2.3, D / 2 + 1.36], [W / 2 - 0.5, 2.3, D / 2 + 1.36]], 'fairy', 0.4, 0.05);
    if (dec.xmas) { vWreath(K, 0, 2.7, D / 2 + 0.1); vXmasTree(K, -W / 2 + 0.8, 0.3, D / 2 + 2.6, 2.4); }
  });
  kitFlush(K, g);
  kitSign(g, 'GROCERY', '#2E5A3A', 3.2, 0, GL + 3.45, -1.2 + D / 2 + 0.03);
}
function kitBakery(g, B) {
  villageMats(); const K = kit(), dec = decorOf(B);
  const W = 9.5, D = 7.5, H = 2.9, a = 0.78, ta = Math.tan(a);
  kitAt(K, 0, GL, -1.2, 0, () => {
    kb(K, 'stone', W + 0.3, 0.9, D + 0.3, VC.stone, 0, 0.12, 0);
    kb(K, 'plaster', W, H, D, C3(0xF1E6D2), 0, H / 2, 0);
    // Bindingsverk: mørke bjelker i pussen
    for (const x of [-W / 2 + 0.1, -1.6, 1.6, W / 2 - 0.1]) kb(K, 'flat', 0.2, H, 0.06, VC.dark, x, H / 2, D / 2 + 0.03);
    kb(K, 'flat', W, 0.2, 0.06, VC.dark, 0, H - 0.1, D / 2 + 0.03);
    const rh = kitGable(K, W, D, H, a, VC.slate, { key: 'slate', ov: 0.6, oe: 0.45, wallKey: 'plaster', wallCol: C3(0xF1E6D2), bargeCol: VC.dark });
    // Karnapp med brød i vinduet og varmt lys
    kb(K, 'boards', 3.4, 2.0, 0.9, C3(0x6E4226), -3, 1.45, D / 2 + 0.45);
    kb(K, 'lit', 3.0, 1.3, 0.06, null, -3, 1.6, D / 2 + 0.92);
    kb(K, 'metal', 3.6, 0.12, 1.1, VC.slate, -3, 2.55, D / 2 + 0.5, 0, 0.3);
    kitDoor(K, 1.6, 0.3, D / 2, 0, C3(0x6E4226), { glass: true, trim: VC.dark });
    kitWindow(K, 3.4, 1.6, D / 2 + 0.01, 0.9, 1.1, 0, { lit: true, trim: VC.dark });
    kitWindow(K, 0, H + rh * 0.42, D / 2 + 0.01, 0.9, 1.0, 0, { lit: true, trim: VC.dark });
    for (const s of [1, 3]) kitWins(K, 0, 0, W, D, s, [1.6], 2, 0.9, 1.1, { lit: true, trim: VC.dark });
    kitChimney(K, 2.4, H + (D / 2 - 1.4) * ta - 0.3, -1.4, 1.0);
    kitTable(K, -2.6, 0.3, D / 2 + 2.6, C3(0xC8302A)); kitTable(K, 2.4, 0.3, D / 2 + 2.8, C3(0xF4F2EC));
    if (dec.lanterns) { vLantern(K, 0.7, 0.3, D / 2 + 0.6); vLantern(K, 2.5, 0.3, D / 2 + 0.6); }
    if (dec.flowers) vFlowers(K, 1.1, 3.4, 0.92, D / 2 + 0.15, 0, 17);
    if (dec.lights) vLights(K, [[-W / 2 - 0.4, H - 0.3, D / 2 + 0.55], [W / 2 + 0.4, H - 0.3, D / 2 + 0.55]], 'fairy', 0.4, 0.14);
    if (dec.xmas) { vWreath(K, 1.6, 2.1, D / 2 + 0.12); vXmasTree(K, W / 2 + 0.2, 0.3, D / 2 + 1.6, 2.0); }
  });
  kitFlush(K, g);
  kitSign(g, 'BAKERY', '#7A4A2A', 2.2, 1.6, GL + 2.72, -1.2 + D / 2 + 0.03);
}
function kitApres(g, B) {
  villageMats(); const K = kit(), dec = decorOf(B);
  const W = 14, D = 9, H = 3.6, a = 0.5, ta = Math.tan(a), wood = C3(0x6E4428);
  kitAt(K, 0, GL, -3.2, 0, () => {
    kb(K, 'stone', W + 0.3, 0.9, D + 0.3, VC.stone, 0, 0.12, 0);
    kb(K, 'logs', W, H, D, wood, 0, H / 2, 0);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let k = 0; k < 10; k++) { const al = k % 2 === 0; kb(K, 'logs', al ? 0.62 : 0.3, 0.3, al ? 0.3 : 0.62, wood, sx * (W / 2 + (al ? 0.18 : 0.02)), 0.4 + k * 0.33, sz * (D / 2 + (al ? 0.02 : 0.18))); }
    kitGable(K, W, D, H, a, VC.slate, { key: 'slate', ov: 1.0, oe: 0.7, wallKey: 'logs', wallCol: wood, bargeCol: VC.dark });
    for (let i = 0; i < 3; i++) kb(K, i === 1 ? 'lit' : 'glass', 2.6, 2.0, 0.06, null, -4.4 + i * 4.4, 1.6, D / 2 + 0.02);
    kitDoor(K, 2.2, 0.3, D / 2, 0, C3(0x3A2618), { glass: true, w: 1.4, canopy: false, trim: VC.dark });
    kitChimney(K, -3.5, H + (D / 2 - 1.6) * ta - 0.3, -1.6, 1.4);
    // Stor uteterrasse med bord, bålpanne og lyslenker på stolper (de lyser alltid, det er afterski)
    const tw = W + 2, td = 6.2, tz = D / 2 + td / 2;
    kb(K, 'boards', tw, 0.24, td, C3(0x8A6A4C), 0, 0.2, tz, 0, 0, true);
    for (const x of [-4.5, 0, 4.5]) kitTable(K, x, 0.32, tz + 0.6, null);
    kb(K, 'stone', 1.4, 0.5, 1.4, VC.stone, 0, 0.55, tz - 1.9); kb(K, 'glow', 0.9, 0.2, 0.9, null, 0, 0.85, tz - 1.9); smokeMark(K, 0, 1.1, tz - 1.9);
    const posts = [[-tw / 2 + 0.2, D / 2 + td - 0.2], [-tw / 6, D / 2 + td - 0.2], [tw / 6, D / 2 + td - 0.2], [tw / 2 - 0.2, D / 2 + td - 0.2]];
    for (const [x, z] of posts) kb(K, 'flat', 0.14, 3.2, 0.14, VC.dark, x, 1.9, z);
    vLights(K, posts.map(([x, z]) => [x, 3.4, z]), 'fairy', 0.45, 0.35);
    vLights(K, [[-tw / 2 + 0.2, 3.4, D / 2 + td - 0.2], [-tw / 2 + 0.2, 3.3, D / 2 + 0.6]], 'fairy', 0.45, 0.3);
    vLights(K, [[tw / 2 - 0.2, 3.4, D / 2 + td - 0.2], [tw / 2 - 0.2, 3.3, D / 2 + 0.6]], 'fairy', 0.45, 0.3);
    kitSkiRack(K, -W / 2 + 1.5, 0.3, D / 2 + td + 0.6, 0, 8);
    if (dec.lanterns) for (const x of [-tw / 2 + 0.6, tw / 2 - 0.6]) vLantern(K, x, 0.32, D / 2 + 0.6);
    if (dec.flowers) for (let i = 0; i < 3; i++) vFlowers(K, 2.2, -4.4 + i * 4.4, 0.46, D / 2 + 0.16, 0, 31 + i);
    if (dec.xmas) { vXmasTree(K, tw / 2 + 0.6, 0.3, D / 2 + 1.0, 2.8); vLights(K, [[-W / 2 - 0.7, H - 0.5, D / 2 + 1.0], [W / 2 + 0.7, H - 0.5, D / 2 + 1.0]], 'xlight', 0.4, 0.15); }
  });
  kitFlush(K, g);
  kitSign(g, 'APRÈS', '#13212B', 3.0, -2.2, GL + 3.15, -3.2 + D / 2 + 0.03);
}
const VILLAGE_KIT = { chalet: kitChalet, nordic: kitNordic, modern: kitModern, apart: kitApart, grocery: kitGrocery, bakery: kitBakery, apres: kitApres };

/* ---------- Økonomi: senger, leie og tjenester ---------- */
// Koselighet: hvert stykke pynt teller, julepynten teller mest i julen. Tjenester i nærheten gjør hele landsbyen koseligere.
// Husene langs en landsbygate (brostein og lykter) er koseligere
function onStreet(B) { if (!G.roads || !G.roads.length) return false; const f = hashNear(roadHashAll(), B.x, B.z, 32, 'road'); return !!(f && f.R && f.R.style === 'street'); }
function cozyOf(B) { const d = decorOf(B); return (d.flowers ? 1 : 0) + (d.lights ? 1 : 0) + (d.lanterns ? 0.6 : 0) + (d.xmas ? (xmasSeason() ? 1.6 : 0.2) : 0) + (onStreet(B) ? 0.8 : 0) + (typeof hallNear === 'function' && hallNear(B) ? 0.6 : 0); }
function serviceNear(B, r = 600) { return G.bldgs.filter(S => VSERV.has(S.type) && dist2d(S.x, S.z, B.x, B.z) < r).length; }
// Overnattende gjester og leie i husene. occ er hotellbelegget (omdømme og måned); pynt og tjenester gir mer.
function villageStay(occ) {
  let guests = 0, rev = 0;
  for (const B of G.bldgs) {
    const V = VSTYLE[B.type]; if (!V || !B.conn) continue;
    const cz = cozyOf(B), sv = Math.min(3, serviceNear(B)), o = clamp(occ * (1 + 0.07 * cz + 0.06 * sv), 0, 0.97);
    const n = V.beds * o; guests += n; rev += n * V.rent * (1 + 0.05 * cz);
    B.occ = o;
  }
  return { guests, rev };
}
// Hver kveld: leie fra husene, og tjenestene tjener på dagens gjester og de som bor i landsbyen
function villageDay(T) {
  if (T.villageRev) {
    earn(T.villageRev, 'village');
    const hs = G.bldgs.filter(B => VSTYLE[B.type] && B.conn), tot = hs.reduce((s, B) => s + VSTYLE[B.type].beds * (B.occ || 0), 0) || 1;
    for (const B of hs) revAt('B' + B.id, T.villageRev * VSTYLE[B.type].beds * (B.occ || 0) / tot);
  }
  const beds = T.villageGuests || 0, skiers = T.skiers || 0, seen = {};
  for (const B of G.bldgs) {
    if (!VSERV.has(B.type)) continue;
    // Den andre av samme slag tjener halvparten, den tredje en firedel
    const k = seen[B.type] = (seen[B.type] || 0) + 1, f = Math.pow(0.5, k - 1);
    const tour = T.tourists || 0, ty = B.type;
    const v = f * (ty === 'grocery' ? 140 * beds + 8 * skiers : ty === 'bakery' ? 85 * beds + 0.12 * skiers * 65 : ty === 'inn' ? 160 * beds + 9 * skiers : ty === 'sauna' ? 120 * beds + 3 * skiers
      : ty === 'hall' ? 40 * beds : ty === 'craft' ? 50 * beds + 3 * skiers + 60 * tour : 0.15 * skiers * 180 * (T.summer ? 0.4 : 1));
    if (v > 0) { earn(v, 'village'); revAt('B' + B.id, v); }
  }
}
function villageInfoHTML(B) {
  const V = VSTYLE[B.type], d = decorOf(B), cz = cozyOf(B);
  let s = '<dl class="kv">';
  if (V) s += `<dt>Beds</dt><dd>${V.beds}</dd><dt>Rent</dt><dd>${kr(V.rent * (1 + 0.05 * cz))} per bed per night</dd><dt>Booked</dt><dd>${B.conn ? Math.round((B.occ || 0) * 100) + ' %' : '<span class="neg">needs a road</span>'}</dd>`;
  else s += `<dt>Serves</dt><dd>${({ apres: 'Skiers after the lifts close', inn: 'Dinner for guests who stay the night, lunch for skiers', sauna: 'An evening soak for guests who stay the night', hall: 'Events that make houses within 250 m cozier', craft: 'Tourists, and guests who stay the night' })[B.type] || 'Guests who stay the night, and skiers'}</dd>`;
  s += `<dt>Coziness</dt><dd>${'★'.repeat(Math.round(Math.min(4, cz)))}${'☆'.repeat(4 - Math.round(Math.min(4, cz)))}</dd></dl>`;
  s += `<div class="sec">Decorations</div><p class="muted hint">Decorations make the house cozier: more bookings and a little higher rent. Flowers show in summer, spruce sprigs in winter, and the Christmas decorations from late November to early January.</p><div class="decor">`;
  for (const [k, D0] of Object.entries(DECOR)) s += `<label class="toggle"><input type="checkbox" data-decor="${k}" ${d[k] ? 'checked' : ''}><span>${D0.name}</span><em>${d[k] ? 'on' : kr(D0.cost)}</em></label>`;
  s += '</div>';
  const n = G.bldgs.filter(o => (VSTYLE[o.type] || VSERV.has(o.type)) && o !== B).length;
  if (n) s += `<div class="btnrow"><button class="btn" data-act="decorall" title="Use the same decorations on every house and service in the village">Decorate the whole village like this</button></div>`;
  return s;
}
// Slå pynt av eller på. Å slå på koster litt; å slå av er gratis.
function setDecor(B, k, on, quiet) {
  const d = decorOf(B); if (!!d[k] === !!on) return 0;
  const c = on ? DECOR[k].cost : 0;
  if (c > G.money) { if (!quiet) toast('You can’t afford it.', 'bad'); return -1; }
  G.money -= c; d[k] = !!on;
  removeMesh(B); buildBldgMesh(B); if (typeof buildFX === 'function' && on) dustPuff(B.x, B.z, 6, 10);
  return c;
}
function decorAll(B) {
  const d = decorOf(B); let cost = 0, n = 0;
  for (const o of G.bldgs) {
    if (o === B || !(VSTYLE[o.type] || VSERV.has(o.type))) continue;
    for (const k of Object.keys(DECOR)) { const c = setDecor(o, k, d[k], true); if (c > 0) cost += c; if (c < 0) { toast('Not enough money to decorate everything.', 'bad'); return; } }
    n++;
  }
  toast(`${n} buildings decorated${cost ? ' for ' + kr(cost) : ''}.`, 'good');
}
