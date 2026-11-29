/* ================= Byggesett for anleggsbyggene ================= */
// Anleggsbyggene settes sammen av de samme delene: kledde vegger med hjørnebord og sokkel, vinduer med karm og sprosser,
// dører med takoverbygg, saltak med takutstikk og et eget snølag, piper, terrasser, rekkverk, lykter og skilt.
// Delene slås sammen per materiale, så et helt bygg blir bare noen få tegnekall.
const KM = {};
const KC = {
  trim: C3(0xF2F1EC), stone: C3(0x9A9C9A), brick: C3(0x7A3A2C), roof: C3(0x2C3034), deck: C3(0x8A6A4C), rail: C3(0x3A2C22),
  metal: C3(0x3A4046), steel: C3(0x8C949A), wood: C3(0x9A7650), white: [1, 1, 1],
};
const SKI_COLS = [0xD12A2F, 0x1E5BD0, 0xF0B94C, 0x13212B, 0xF4F6F7, 0x1E9A4B, 0xA8237E, 0xF07A2A].map(C3);
// Lokal golvhøyde: byggets gruppe står 0,6 m under tomta, og grunnplata stikker litt opp
const GL = 0.85;

/* ---------- Teksturer og materialer ---------- */
// Teksturene er grå og får farge fra hjørnefargene. Hver dekker 2 × 2 m.
function kitTex(draw, size = 256) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  draw(cv.getContext('2d'), size);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
const kitRnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
function kitMats() {
  if (KM.flat) return KM;
  const L = o => new THREE.MeshLambertMaterial(o), R = kitRnd;
  // Stående kledning: brede bord med smale lekter over skjøtene. Tegnet i dobbel oppløsning med årer som bølger seg,
  // kvister, en og annen skjøt på tvers og spikerhoder i lektene, så du ser hvert bord når du kommer nær.
  const boards = kitTex((c, S) => {
    c.fillStyle = '#d6d6d6'; c.fillRect(0, 0, S, S);
    const n = 10, bw = S / n;
    for (let i = 0; i < n; i++) {
      const v = 196 + Math.floor(R() * 30); c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(i * bw, 0, bw, S);
      for (let k = 0; k < 11; k++) {
        const x = i * bw + 4 + R() * (bw - 8), amp = 0.5 + R() * 1.8, f = 0.008 + R() * 0.03, ph = R() * 6;
        c.strokeStyle = `rgba(0,0,0,${0.035 + 0.06 * R()})`; c.lineWidth = 0.7 + R() * 0.8; c.beginPath();
        for (let y = 0; y <= S; y += 8) { const xx = x + Math.sin(y * f + ph) * amp; y ? c.lineTo(xx, y) : c.moveTo(xx, y); }
        c.stroke();
      }
      if (R() < 0.5) { const kx = i * bw + bw * (0.3 + R() * 0.4), ky = R() * S, r = 2.5 + R() * 3; for (let k = 3; k >= 1; k--) { c.strokeStyle = `rgba(40,25,10,${0.08 * k})`; c.beginPath(); c.ellipse(kx, ky, r + k * 2, r * 1.7 + k * 2, 0, 0, TAU); c.stroke(); } c.fillStyle = 'rgba(55,32,14,0.55)'; c.beginPath(); c.ellipse(kx, ky, r, r * 1.7, 0, 0, TAU); c.fill(); }
      if (R() < 0.25) { const jy = R() * S; c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(i * bw, jy, bw, 2); c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(i * bw, jy + 2, bw, 1); }
      // Lekten over skjøten: lys forkant og skygge på begge sider
      c.fillStyle = 'rgba(0,0,0,0.34)'; c.fillRect(i * bw - 6, 0, 3, S);
      c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(i * bw - 3, 0, 5, S);
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(i * bw + 3, 0, 2, S);
      for (let y = S / 8; y < S; y += S / 4) { c.fillStyle = 'rgba(30,30,30,0.55)'; c.beginPath(); c.arc(i * bw - 0.5, y + (R() - 0.5) * 4, 1.6, 0, TAU); c.fill(); }
    }
  }, 512);
  // Falset tak av stålplater
  const seam = kitTex((c, S) => {
    c.fillStyle = '#cfcfcf'; c.fillRect(0, 0, S, S);
    for (let i = 0; i < 4; i++) { const x = i * S / 4; c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(x, 0, 3, S); c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x + 3, 0, 3, S); }
  });
  // Naturstein i uregelmessige rader
  const stone = kitTex((c, S) => {
    c.fillStyle = '#7a7a7a'; c.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 32) for (let x = -R() * 40; x < S; x += 30 + R() * 30) {
      const v = 150 + Math.floor(R() * 70), w = 26 + R() * 28; c.fillStyle = `rgb(${v},${v},${v - 4})`;
      c.beginPath(); c.roundRect ? c.roundRect(x + 2, y + 2, w - 4, 28, 7) : c.rect(x + 2, y + 2, w - 4, 28); c.fill();
    }
  });
  // Bølgeblikk på garasjer
  const ribs = kitTex((c, S) => {
    for (let x = 0; x < S; x++) { const v = 190 + Math.round(Math.sin(x / S * Math.PI * 2 * 20) * 40); c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x, 0, 1, S); }
  });
  KM.flat = L({ vertexColors: true });
  KM.boards = L({ vertexColors: true, map: boards });
  KM.metal = L({ vertexColors: true, map: seam });
  KM.stone = L({ vertexColors: true, map: stone });
  KM.ribs = L({ vertexColors: true, map: ribs });
  KM.glass = new THREE.MeshPhongMaterial({ color: 0x33475A, specular: 0x9DB6CC, shininess: 80, emissive: 0xFFC27A, emissiveIntensity: 0 });
  KM.lit = new THREE.MeshPhongMaterial({ color: 0xC9B48C, specular: 0x9DB6CC, shininess: 80, emissive: 0xFFB45A, emissiveIntensity: 0.35 });
  KM.glow = L({ color: 0xFFF1CF, emissive: 0xFFD99A, emissiveIntensity: 0 });
  KM.snow = L({ color: 0xF2F6F9 });
  // Snøen på takene smelter bort i flekker om våren (uCover går fra 1 til 0) og kommer tilbake med nysnøen
  KM.snow.userData.cover = { value: 1 };
  KM.snow.onBeforeCompile = sh => {
    litHook(sh); sh.uniforms.uCover = KM.snow.userData.cover;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uCover;' + (sh.fragmentShader.includes('varying vec3 vWPs') ? '' : '\nvarying vec3 vWPs;') + `
      float kHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float kNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(kHash(i), kHash(i + vec2(1.0, 0.0)), f.x), mix(kHash(i + vec2(0.0, 1.0)), kHash(i + vec2(1.0, 1.0)), f.x), f.y); }`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n  if (uCover < 0.999 && 0.7 * kNoise(vWPs.xz * 0.55) + 0.3 * kNoise(vWPs.xz * 1.9 + 7.0) > uCover) discard;');
  };
  KM.snow.customProgramCacheKey = () => 'kitsnow';
  // Istapper under takskjegget og snøfonner langs veggene: egne materialer, så de kan vises og skjules etter været
  KM.ice = new THREE.MeshPhongMaterial({ color: 0xD6E8F6, specular: 0xFFFFFF, shininess: 90, transparent: true, opacity: 0.86, emissive: 0x0E1822 });
  KM.drift = L({ color: 0xEEF3F7 });
  KM.drift.side = THREE.DoubleSide; KM.ice.visible = KM.drift.visible = false;
  KM.ground = L({ color: 0xE2E8EE });
  KM.wall = L({ color: 0xA5A7A6, map: stone });
  return KM;
}
// Hver ramme: vinduer og lykter lyser om kvelden, og snøen på takene er borte om sommeren
function kitFrame() {
  villageFrame(); liftLod();
  if (!KM.flat) return;
  const n = U.uNight.value, summer = isSummer();
  KM.glass.emissiveIntensity = n * 0.8; KM.lit.emissiveIntensity = 0.3 + n * 0.9; KM.glow.emissiveIntensity = 0.1 + n * 1.3;
  bldgWeather();
}

// Været og årstiden på byggene: snø på takene som smelter om våren, istapper etter mildvær, våte tak og vegger i regn,
// gjørme på tomtene vår og høst, og snøfonner langs veggene etter storm. Regnes ut på nytt et par ganger i sekundet.
const BW = { n: 0 };
function bldgWeather() {
  if (!KM.flat || (BW.n++ % 20)) return;
  const T = G && G.today; if (!T) return;
  const W = T.weather || { type: 'clear', temp: -5 }, S = typeof snowSt === 'function' ? snowSt() : { fresh: 0, ice: 0, wind: 0, crust: 0, wet: 0 }, day = T.day || 0, summer = isSummer();
  let cover = 1;
  if (summer) cover = 0;
  else if (day >= 180 && day < 240) cover = 1 - smooth(184, 214, day);
  else if (day >= 240 && day < 360) cover = smooth(338, 356, day);
  if (!summer) {
    if (W.temp > 1 && (W.type === 'rain' || W.type === 'clear')) cover *= 0.8;
    cover = Math.max(cover, clamp(S.fresh / 8, 0, 1) * (day >= 200 && day < 330 ? 0.6 : 1));
  }
  const rain = W.type === 'rain' && W.temp > -0.5, wet = rain || (S.wet > 0.6 && cover < 0.95);
  KM.snow.userData.cover.value = cover; KM.snow.visible = cover > 0.02;
  KM.ice.visible = !summer && cover > 0.35 && (S.ice > 0.2 || S.crust > 0.3 || W.temp > -7 || (day >= 175 && day < 215));
  KM.drift.visible = !summer && cover > 0.6 && (S.wind > 0.35 || W.type === 'storm' || S.fresh > 22);
  const wf = wet ? 0.7 : 1;
  KM.metal.color.setScalar(wf); KM.boards.color.setScalar(wet ? 0.8 : 1); KM.stone.color.setScalar(wet ? 0.78 : 1); KM.ribs.color.setScalar(wf);
  for (const k of ['shingle', 'plank', 'logr', 'logend']) if (KM[k]) KM[k].color.setScalar(k === 'shingle' ? wf : wet ? 0.8 : 1);
  // Tomta: snø om vinteren, gjørme når snøen er borte vår og høst, grus om sommeren (mørkere når det regner)
  KM.ground.color.setHex(cover > 0.55 ? 0xE2E8EE : summer && !(day >= 180 && day < 225) && !(day >= 300) ? (rain ? 0x6F685C : 0x8A8475) : (rain ? 0x4F4334 : 0x67574A));
}
/* ---------- Sammensetting ---------- */
const kit = () => ({ parts: {}, base: null });
function kitAdd(K, key, geo, m, col) { (K.parts[key] || (K.parts[key] = [])).push([geo, K.base ? K.base.clone().multiply(m) : m, col || KC.white]); }
// Deler bygd inne i fn plasseres og dreies sammen
function kitAt(K, x, y, z, ry, fn) { const prev = K.base, m = mtx(x, y, z, 0, ry, 0); K.base = prev ? prev.clone().multiply(m) : m; fn(); K.base = prev; }
// Boks med uv i meter. lie legger mønsteret på tvers, så bordene blir liggende.
function tboxGeo(w, h, d, lie) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k; let u = uv.getX(i) * dims[f][0] / 2, v = uv.getY(i) * dims[f][1] / 2;
    if (lie) [u, v] = [v, u];
    uv.setXY(i, u, v);
  }
  return g;
}
const KTEX = { boards: 1, metal: 1, stone: 1, ribs: 1 };
// Boks med midtpunkt (x, y, z), dreid ry om y og deretter rx om x
function kb(K, key, w, h, d, col, x, y, z, ry = 0, rx = 0, lie = false) {
  kitAdd(K, key, KTEX[key] ? tboxGeo(w, h, d, lie) : new THREE.BoxGeometry(w, h, d), mtx(x, y, z, rx, ry, 0, 'YXZ'), col);
}
function triGeo(b, h) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-b / 2, 0, 0, b / 2, 0, 0, 0, h, 0], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([-b / 4, 0, b / 4, 0, 0, h / 2], 2));
  return g;
}
function kitFlush(K, g) {
  kitMats();
  // Hus uten merkede vegger: snøfonnene legges langs veggflaten nederst (bordkledning, panel og tømmer nær bakken)
  if (!K.walls || K.walls.length < 2) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const v = new THREE.Vector3();
    for (const key of ['boards', 'plank', 'logr']) for (const [geo, m] of K.parts[key] || []) {
      const P = geo.attributes.position;
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); if (v.y < GL - 0.3 || v.y > GL + 1.3) continue; x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); }
    }
    if (x1 - x0 > 2.5 && z1 - z0 > 2.5 && x1 - x0 < 40 && z1 - z0 < 40) {
      const keep = K.base; K.base = mtx(0, GL, 0); K.walls = [];
      for (const [ry, cx, cz, len] of [[0, (x0 + x1) / 2, z1, x1 - x0], [Math.PI, (x0 + x1) / 2, z0, x1 - x0], [Math.PI / 2, x1, (z0 + z1) / 2, z1 - z0], [-Math.PI / 2, x0, (z0 + z1) / 2, z1 - z0]]) kitWallMark(K, cx, cz, len, ry);
      K.base = keep;
    }
  }
  if (K.walls) kitDrifts(K);
  for (const [key, parts] of Object.entries(K.parts)) {
    let n = 0;
    const gs = parts.map(([geo, m, c]) => { const q = geo.index ? geo.toNonIndexed() : geo; q.applyMatrix4(m); n += q.attributes.position.count; return [q, c]; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
    for (const [q, c] of gs) {
      const k = q.attributes.position.count;
      pos.set(q.attributes.position.array, o * 3); nor.set(q.attributes.normal.array, o * 3);
      if (q.attributes.uv) uv.set(q.attributes.uv.array, o * 2);
      for (let i = 0; i < k; i++) col.set(c, (o + i) * 3);
      o += k; q.dispose();
    }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    bg.setAttribute('color', new THREE.BufferAttribute(col, 3)); bg.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    bg.computeBoundingSphere();
    g.add(new THREE.Mesh(bg, KM[key]));
  }
  K.parts = {};
  // Noen av vinduene får et levende lys
  if (K.wins) { const R = kitRnd, keep = K.wins.filter(() => R() < 0.4).slice(0, 14); if (keep.length) g.userData.wins = (g.userData.wins || []).concat(keep); K.wins = null; }
  // Pipene og stampene byggets røyk og damp kommer fra (se villagelife.js)
  if (K.smoke) { g.userData.smoke = (g.userData.smoke || []).concat(K.smoke); K.smoke = null; }
}

/* ---------- Delene ---------- */
// Tomta: en plate med steinmur på sidene der terrenget heller, og snø eller grus oppå
function kitPad(w, d, top) {
  kitMats();
  return new THREE.Mesh(tboxGeo(w, 6, d), [KM.wall, KM.wall, KM.ground, KM.wall, KM.wall, KM.wall]).translateY(top - 3);
}
// Vegger med hjørnebord og steinsokkel. Bunnen står på y = 0 i det lokale rommet.
function kitWalls(K, w, h, d, col, x = 0, z = 0, o = {}) {
  kb(K, o.key || 'boards', w, h, d, col, x, h / 2, z, 0, 0, o.lie);
  if (o.trim !== false) for (const sx of [-1, 1]) for (const sz of [-1, 1]) kb(K, 'flat', 0.2, h, 0.2, o.trimCol || KC.trim, x + sx * (w / 2 - 0.06), h / 2, z + sz * (d / 2 - 0.06));
  if (o.sokkel !== false) kb(K, 'stone', w + 0.14, 0.55, d + 0.14, KC.stone, x, 0.2, z);
  if (o.drift !== false) for (const [ry, cx, cz, len] of [[0, x, z + d / 2, w], [Math.PI, x, z - d / 2, w], [Math.PI / 2, x + w / 2, z, d], [-Math.PI / 2, x - w / 2, z, d]]) kitWallMark(K, cx, cz, len, ry);
}
// Veggene snøfonnene kan legge seg mot: midtpunkt på bakken, lengde og retningen ut fra veggen
function kitWallMark(K, cx, cz, len, ry) { (K.walls || (K.walls = [])).push({ m: K.base ? K.base.clone() : null, cx, cz, len, ry }); }
// Istapper i ulike lengder langs en takrenne fra x0 til x1, i høyde y
function kitIcicles(K, x0, x1, y, z) {
  const R = kitRnd;
  for (let xx = x0 + R() * 0.4; xx < x1; xx += 0.22 + R() * 0.55) {
    if (R() < 0.3) continue;
    const len = 0.1 + R() * R() * 0.8, r = 0.03 + len * 0.045;
    kitAdd(K, 'ice', new THREE.ConeGeometry(r, len, 5), mtx(xx, y - len / 2, z, Math.PI, 0, 0));
  }
}
// Snøfonner mot veggene: en kile som er høyest ved veggen og flater ut, langs to eller tre av sidene
function driftGeo(len, h, out) {
  const prof = [[0, 0], [0, h], [out * 0.25, h * 0.9], [out * 0.6, h * 0.45], [out, 0]], pos = [];
  for (let k = 0; k < prof.length - 1; k++) {
    const [z0, y0] = prof[k], [z1, y1] = prof[k + 1];
    pos.push(-len / 2, y0, z0, len / 2, y0, z0, len / 2, y1, z1, -len / 2, y0, z0, len / 2, y1, z1, -len / 2, y1, z1);
  }
  for (const sx of [-1, 1]) for (let k = 1; k < prof.length - 1; k++) { const a = prof[k], b2 = prof[k + 1]; pos.push(sx * len / 2, 0, 0, sx * len / 2, a[1], a[0], sx * len / 2, b2[1], b2[0]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  return g;
}
function kitDrifts(K) {
  const R = kitRnd, keep = K.base;
  for (const W of K.walls) {
    if (R() < 0.45 || W.len < 2) continue;
    const l = W.len * (0.45 + R() * 0.45), h = 0.45 + R() * 0.6, out = 1.4 + R() * 1.6, sh = (R() - 0.5) * (W.len - l);
    K.base = W.m;
    kitAdd(K, 'drift', driftGeo(l, h, out), mtx(W.cx + Math.cos(W.ry) * sh, -0.25, W.cz - Math.sin(W.ry) * sh, 0, W.ry, 0));
  }
  K.base = keep; K.walls = null;
}
// Saltak med mønet langs x over en kropp w × d med vegghøyde y. Takflatene stikker ut over veggene,
// gavlene får samme kledning som veggene, og snøen ligger som et eget lag oppå takflatene.
function kitGable(K, w, d, y, a, col, o = {}) {
  const x = o.x || 0, z = o.z || 0, ov = o.ov != null ? o.ov : 0.55, oe = o.oe != null ? o.oe : 0.45, t = 0.22;
  const half = d / 2 + ov, L = half / Math.cos(a), rh = d / 2 * Math.tan(a), RW = w + 2 * oe, ca = Math.cos(a), sa = Math.sin(a);
  for (const s of [-1, 1]) {
    const cz = z + s * half / 2, cy = y + rh - half / 2 * Math.tan(a);
    kb(K, o.key || 'metal', RW, t, L, col, x, cy, cz, 0, s * a);
    // Vindski langs gavlene og takrenne langs raftet
    for (const e of [-1, 1]) kb(K, 'flat', 0.08, 0.36, L + 0.05, o.bargeCol || KC.roof, x + e * (RW / 2 + 0.04), cy - 0.02, cz, 0, s * a);
    kb(K, 'flat', RW, 0.14, 0.14, KC.metal, x, cy - L / 2 * sa - 0.08, cz + s * L / 2 * ca, 0, 0);
    if (o.ice !== false) kitIcicles(K, x - RW / 2 + 0.25, x + RW / 2 - 0.25, cy - L / 2 * sa - 0.14, cz + s * (L / 2 * ca + 0.02));
    if (o.snow !== false) kb(K, 'snow', RW - Math.min(0.5, RW * 0.06), 0.16, L - Math.min(0.45, L * 0.1), null, x, cy + (t / 2 + 0.08) * ca, cz + s * (t / 2 + 0.08) * sa - s * Math.min(0.2, L * 0.05) * ca, 0, s * a);
  }
  kb(K, 'flat', RW, 0.12, 0.36, KC.metal, x, y + rh + t / 2 + 0.02, z);
  if (o.snow !== false) kb(K, 'snow', RW - Math.min(0.5, RW * 0.06), 0.14, 0.55, null, x, y + rh + t / 2 + 0.14, z);
  if (o.gable !== false) for (const e of [-1, 1]) kitAdd(K, o.wallKey || 'boards', triGeo(d, rh), mtx(x + e * (w / 2 + 0.005), y, z, 0, e * Math.PI / 2, 0, 'YXZ'), o.wallCol || col);
  return rh;
}
// Høyden på takflaten (oversiden) i avstand dz fra mønet
const kitRoofY = (y, d, a, dz) => y + (d / 2 - Math.abs(dz)) * Math.tan(a) + 0.12;
// Vindu med karm, kryss og vinduspost, vendt mot +z før dreiing. lit gir varmt lys bak glasset hele døgnet.
function kitWindow(K, x, y, z, w, h, ry = 0, o = {}) {
  kitAt(K, x, y, z, ry, () => {
    // Plassen et levende lys kan stå i vinduet om kvelden (se villagelife.js)
    if (w < 2.6 && h < 2.4) { const v = new THREE.Vector3(0, -h / 2 + 0.14, 0.06); if (K.base) v.applyMatrix4(K.base); (K.wins || (K.wins = [])).push([v.x, v.y, v.z]); }
    const f = 0.09, tr = o.trim || KC.trim;
    kb(K, o.lit ? 'lit' : 'glass', w - 0.05, h - 0.05, 0.05, null, 0, 0, 0);
    kb(K, 'flat', w + 0.08, f, 0.1, tr, 0, h / 2, 0.04); kb(K, 'flat', w + 0.08, f, 0.1, tr, 0, -h / 2, 0.04);
    kb(K, 'flat', f, h, 0.1, tr, -w / 2, 0, 0.04); kb(K, 'flat', f, h, 0.1, tr, w / 2, 0, 0.04);
    if (o.cross !== false) { kb(K, 'flat', 0.05, h, 0.06, tr, 0, 0, 0.04); if (h > 0.9) kb(K, 'flat', w, 0.05, 0.06, tr, 0, h * 0.12, 0.04); }
    if (o.sill !== false) kb(K, 'flat', w + 0.22, 0.06, 0.2, tr, 0, -h / 2 - 0.07, 0.1);
  });
}
// Vinduer jevnt fordelt langs én side av en kropp w × d med midtpunkt (cx, cz). Side 0 er +z, 1 er +x, 2 er −z og 3 er −x.
function kitWins(K, cx, cz, w, d, side, ys, n, ww, wh, o = {}) {
  const ry = side * Math.PI / 2, len = side % 2 ? d : w, off = (side % 2 ? w : d) / 2 + 0.01, c = Math.cos(ry), s = Math.sin(ry);
  for (const y of ys) for (let i = 0; i < n; i++) {
    if (o.skip && o.skip(i, y)) continue;
    const t = ((i + 0.5) / n - 0.5) * len * (o.spread || 1);
    kitWindow(K, cx + t * c + off * s, y, cz - t * s + off * c, ww, wh, ry, o);
  }
}
// Dør med karm, håndtak, trappetrinn og et lite tak over
function kitDoor(K, x, y, z, ry, col, o = {}) {
  kitAt(K, x, y, z, ry, () => {
    const w = o.w || 1.1, h = o.h || 2.15, tr = o.trim || KC.trim;
    kb(K, 'flat', w, h, 0.08, col, 0, h / 2, 0.02);
    if (o.glass) kb(K, 'glass', w * 0.55, h * 0.45, 0.04, null, 0, h * 0.62, 0.07);
    kb(K, 'flat', w + 0.2, 0.1, 0.12, tr, 0, h + 0.05, 0.05);
    for (const s of [-1, 1]) kb(K, 'flat', 0.1, h, 0.12, tr, s * (w / 2 + 0.05), h / 2, 0.05);
    kb(K, 'flat', 0.05, 0.22, 0.07, KC.metal, w * 0.34, 1.05, 0.09);
    kb(K, 'stone', w + 0.7, 0.2, 0.7, KC.stone, 0, -0.05, 0.38);
    if (o.canopy !== false) {
      kb(K, 'metal', w + 1.0, 0.1, 1.15, KC.roof, 0, h + 0.45, 0.52, 0, 0.22);
      kb(K, 'snow', w + 0.92, 0.1, 1.05, null, 0, h + 0.55, 0.5, 0, 0.22);
      for (const s of [-1, 1]) kb(K, 'flat', 0.08, 0.5, 0.08, KC.rail, s * (w / 2 + 0.35), h + 0.15, 0.4, 0, 0.75);
    }
  });
}
function kitChimney(K, x, y, z, h) {
  if (typeof smokeMark === 'function') smokeMark(K, x, y + h + 0.3, z);
  kb(K, 'stone', 0.75, h, 0.75, KC.brick, x, y + h / 2, z);
  kb(K, 'flat', 0.9, 0.12, 0.9, KC.metal, x, y + h + 0.06, z);
  kb(K, 'snow', 0.84, 0.12, 0.84, null, x, y + h + 0.18, z);
}
// Terrasse med bordgolv og rekkverk på sidene i sides: f foran (+z), l venstre (−x), r høyre (+x), b bak
function kitDeck(K, w, d, x, y, z, sides = 'flr') {
  kb(K, 'boards', w, 0.22, d, KC.deck, x, y - 0.11, z, 0, 0, true);
  const runs = { f: [[x - w / 2, z + d / 2], [x + w / 2, z + d / 2]], b: [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2]], l: [[x - w / 2, z - d / 2], [x - w / 2, z + d / 2]], r: [[x + w / 2, z - d / 2], [x + w / 2, z + d / 2]] };
  for (const k of sides) {
    const [[x0, z0], [x1, z1]] = runs[k], L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.6)), ry = Math.atan2(x1 - x0, z1 - z0);
    for (let i = 0; i <= n; i++) kb(K, 'flat', 0.1, 1.0, 0.1, KC.rail, lerp(x0, x1, i / n), y + 0.5, lerp(z0, z1, i / n));
    for (const hy of [0.98, 0.5]) kb(K, 'flat', 0.07, hy > 0.9 ? 0.09 : 0.06, L, KC.rail, (x0 + x1) / 2, y + hy, (z0 + z1) / 2, ry);
  }
}
// Utebord med to benker, og parasoll om col er gitt
function kitTable(K, x, y, z, col) {
  const w = KC.wood;
  kb(K, 'flat', 1.7, 0.07, 0.75, w, x, y + 0.75, z);
  for (const s of [-1, 1]) { kb(K, 'flat', 1.7, 0.06, 0.28, w, x, y + 0.45, z + s * 0.62); kb(K, 'flat', 0.08, 0.75, 0.9, w, x + s * 0.65, y + 0.37, z); kb(K, 'flat', 0.06, 0.45, 0.06, w, x + s * 0.65, y + 0.22, z + s * 0.62); kb(K, 'flat', 0.06, 0.45, 0.06, w, x - s * 0.65, y + 0.22, z + s * 0.62); }
  if (col) {
    kb(K, 'flat', 0.05, 2.3, 0.05, KC.trim, x, y + 1.15, z);
    kitAdd(K, 'flat', new THREE.ConeGeometry(1.35, 0.5, 8), mtx(x, y + 2.45, z), col);
    kb(K, 'snow', 0.9, 0.08, 0.9, null, x, y + 2.62, z, Math.PI / 8);
  }
}
// Lyktestolpe med lampe som lyser om kvelden
function kitLamp(K, x, y, z, h = 4) {
  kitAdd(K, 'flat', new THREE.CylinderGeometry(0.05, 0.08, h, 6), mtx(x, y + h / 2, z), KC.metal);
  kb(K, 'glow', 0.32, 0.42, 0.32, null, x, y + h + 0.2, z);
  kitAdd(K, 'flat', new THREE.ConeGeometry(0.34, 0.22, 4), mtx(x, y + h + 0.52, z, 0, Math.PI / 4, 0), KC.metal);
}
// Skistativ med ski i mange farger
function kitSkiRack(K, x, y, z, ry, n = 8) {
  kitAt(K, x, y, z, ry, () => {
    const w = n * 0.3 + 0.3;
    kb(K, 'flat', w, 0.07, 0.07, KC.steel, 0, 1.25, 0); kb(K, 'flat', w, 0.07, 0.07, KC.steel, 0, 0.3, 0.25);
    for (const s of [-1, 1]) kb(K, 'flat', 0.07, 1.25, 0.07, KC.steel, s * w / 2, 0.62, 0);
    for (let i = 0; i < n; i++) {
      const c = SKI_COLS[(i * 3 + Math.floor(x)) % SKI_COLS.length], px = -w / 2 + 0.3 + i * 0.3;
      for (const k of [0, 0.1]) kb(K, 'flat', 0.08, 1.75, 0.02, c, px + k, 0.88, 0.14 + k * 0.2, 0, -0.14);
    }
  });
}
// Skilt med tekst. Skiltet lyser selv, så det kan leses om kvelden.
const SIGN_TEX = {};
function signTexture(text, bg) {
  const key = text + bg; if (SIGN_TEX[key]) return SIGN_TEX[key];
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
  const c = cv.getContext('2d'); c.fillStyle = bg; c.fillRect(0, 0, 512, 128);
  c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 6; c.strokeRect(10, 10, 492, 108);
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  let fs = 78; c.font = `700 ${fs}px "Barlow Condensed","Arial Narrow",sans-serif`;
  while (c.measureText(text).width > 450 && fs > 30) { fs -= 4; c.font = `700 ${fs}px "Barlow Condensed","Arial Narrow",sans-serif`; }
  c.fillText(text, 256, 68);
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; SIGN_TEX[key] = t; return t;
}
function kitSign(g, text, bg, w, x, y, z, ry = 0) {
  const h = w / 4, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTexture(text, bg) }));
  m.position.set(x + Math.sin(ry) * 0.07, y, z + Math.cos(ry) * 0.07); m.rotation.y = ry; g.add(m);
  const back = box(w + 0.12, h + 0.12, 0.1, MAT.dark, x, y, z); back.rotation.y = ry; g.add(back);
}

/* ---------- Byggene ---------- */
// Kafé: fjellstue i mørk beiset kledning med store vinduer mot bakken, pipe og uteservering med parasoller
function kitCafe(g) {
  const K = kit(), W = 13, D = 7.6, Z = -1.6, H = 3.5, a = 0.55, col = C3(0x5A3A26);
  kitAt(K, 0, GL, 0, 0, () => {
    kitWalls(K, W, H, D, col, 0, Z);
    kitGable(K, W, D, H, a, KC.roof, { z: Z });
    kitWins(K, 0, Z, W, D, 0, [1.75], 5, 1.6, 1.7, { skip: i => i === 2 });
    kitDoor(K, 0, 0, Z + D / 2, 0, C3(0x8C2B22), { glass: true, w: 1.3 });
    kitWins(K, 0, Z, W, D, 2, [1.8], 4, 1.2, 1.3);
    for (const s of [1, 3]) kitWins(K, 0, Z, W, D, s, [1.8], 2, 1.1, 1.3);
    // Lite vindu oppe i gavlene
    for (const e of [-1, 1]) kitWindow(K, e * (W / 2 + 0.02), H + 1.0, Z, 0.9, 0.7, e * Math.PI / 2);
    kitChimney(K, -3.6, kitRoofY(H, D, a, 1.6) - 0.4, Z - 1.6, 1.9);
    kitDeck(K, W + 1, 3.2, 0, 0.32, Z + D / 2 + 1.7, 'flr');
    for (const [x, c] of [[-4.4, 0xD12A2F], [4.4, 0xD12A2F]]) kitTable(K, x, 0.32, Z + D / 2 + 1.7, C3(c));
    kitTable(K, -1.9, 0.32, Z + D / 2 + 1.9); kitTable(K, 2.2, 0.32, Z + D / 2 + 1.9);
    kitLamp(K, -7.3, 0, Z + D / 2 + 3.6); kitLamp(K, 7.3, 0, Z + D / 2 + 3.6);
  });
  kitFlush(K, g);
  kitSign(g, 'CAFÉ', '#8C2B22', 2.8, 0, GL + 3.05, Z + D / 2 + 0.02);
}
// Skiutleie: rødt hus med hvite hjørnebord, glassdør, skistativ og brett utenfor
function kitRental(g) {
  const K = kit(), W = 10, D = 6.2, Z = -1.2, H = 3.3, a = 0.6, col = C3(0xA3302A);
  kitAt(K, 0, GL, 0, 0, () => {
    kitWalls(K, W, H, D, col, 0, Z);
    kitGable(K, W, D, H, a, KC.roof, { z: Z });
    kitWins(K, 0, Z, W, D, 0, [1.7], 4, 1.4, 1.5, { skip: i => i === 1 });
    kitDoor(K, -1.25, 0, Z + D / 2, 0, C3(0xF2F1EC), { glass: true, w: 1.6 });
    kitWins(K, 0, Z, W, D, 2, [1.8], 3, 1.1, 1.2);
    for (const s of [1, 3]) kitWins(K, 0, Z, W, D, s, [1.8], 2, 1.0, 1.2);
    kitSkiRack(K, -3.6, 0, Z + D / 2 + 1.3, 0, 7); kitSkiRack(K, 3.4, 0, Z + D / 2 + 1.3, 0, 7);
    kitLamp(K, 5.6, 0, Z + D / 2 + 2.2);
  });
  kitFlush(K, g);
  kitSign(g, 'SKI RENTAL', '#13212B', 2.8, 2.5, GL + 2.92, Z + D / 2 + 0.02);
}
// Sportsbutikk: moderne bygg med liggende kledning, store utstillingsvinduer, markise og flatt tak med snø
function kitShop(g) {
  const K = kit(), W = 12, D = 7, Z = -0.9, H = 4.1, col = C3(0x2E4A44);
  kitAt(K, 0, GL, 0, 0, () => {
    kitWalls(K, W, H, D, col, 0, Z, { lie: true, trimCol: C3(0x1B2224) });
    // Takkant og flatt tak
    kb(K, 'flat', W + 0.5, 0.55, D + 0.5, C3(0x1B2224), 0, H + 0.2, Z);
    kb(K, 'snow', W + 0.3, 0.22, D + 0.3, null, 0, H + 0.55, Z);
    // Utstillingsvinduer med smale poster
    for (let i = 0; i < 4; i++) { const x = -4.6 + i * 2.3; if (i === 2) continue; kb(K, 'glass', 2.1, 2.4, 0.06, null, x, 1.75, Z + D / 2 + 0.01); kb(K, 'flat', 0.1, 2.5, 0.12, C3(0x1B2224), x - 1.1, 1.75, Z + D / 2 + 0.03); kb(K, 'flat', 0.1, 2.5, 0.12, C3(0x1B2224), x + 1.1, 1.75, Z + D / 2 + 0.03); }
    kb(K, 'flat', 9.4, 0.12, 0.14, C3(0x1B2224), -1.15, 3.0, Z + D / 2 + 0.03); kb(K, 'flat', 9.4, 0.12, 0.14, C3(0x1B2224), -1.15, 0.5, Z + D / 2 + 0.03);
    kitDoor(K, 0.15, 0, Z + D / 2, 0, C3(0x1B2224), { glass: true, w: 1.5, canopy: false, trim: C3(0x1B2224) });
    kb(K, 'flat', 10.5, 0.1, 1.5, C3(0xF0B94C), -0.4, 3.3, Z + D / 2 + 0.72, 0, 0.25);
    kb(K, 'snow', 10.3, 0.08, 1.4, null, -0.4, 3.39, Z + D / 2 + 0.7, 0, 0.25);
    kitWins(K, 0, Z, W, D, 1, [2.0], 2, 1.2, 1.3, { trim: C3(0x1B2224), cross: false });
    kitWins(K, 0, Z, W, D, 3, [2.0], 2, 1.2, 1.3, { trim: C3(0x1B2224), cross: false });
    kitTable(K, 4.4, 0, Z + D / 2 + 1.6);
    kitSkiRack(K, 4.6, 0, Z + D / 2 + 0.6, 0, 5);
  });
  kitFlush(K, g);
  kitSign(g, 'SPORT', '#F0B94C', 2.2, 2.6, GL + H + 0.2, Z + D / 2 + 0.26);
}
// Hotell: fire etasjer med steinsokkel og lobby i glass, mørk trekledning, balkonger med glassrekkverk og saltak med snø
function kitHotel(g) {
  const K = kit(), W = 38, D = 12, Z = -1.6, FH = 3.2, NF = 4, H = FH * NF, a = 0.42, col = C3(0x4E3626), dark = C3(0x2A2A28), stone = C3(0xB8B4AA);
  kitAt(K, 0, GL + FH, 0, 0, () => kitWalls(K, W, H - FH, D, col, 0, Z, { sokkel: false, drift: false }));
  kitAt(K, 0, GL, 0, 0, () => {
    kb(K, 'stone', W + 0.1, FH, D + 0.1, stone, 0, FH / 2, Z);
    kb(K, 'flat', W + 0.3, 0.3, D + 0.3, dark, 0, FH, Z);
    kitGable(K, W, D, H, a, KC.roof, { z: Z, ov: 0.9, oe: 0.7, wallCol: col });
    // Lobbyen: glass langs midten av forsiden
    kb(K, 'glass', 12, 2.5, 0.06, null, 0, 1.45, Z + D / 2 + 0.02);
    for (let i = 0; i <= 6; i++) kb(K, 'flat', 0.12, 2.6, 0.14, dark, -6 + i * 2, 1.45, Z + D / 2 + 0.05);
    kitWins(K, 0, Z, W, D, 0, [1.6], 12, 1.4, 1.5, { skip: i => i >= 4 && i <= 7, trim: dark, cross: false });
    kitWins(K, 0, Z, W, D, 2, [1.6], 12, 1.4, 1.5, { trim: dark, cross: false });
    const ups = []; for (let f = 1; f < NF; f++) ups.push(f * FH + 1.6);
    kitWins(K, 0, Z, W, D, 0, ups, 12, 1.5, 1.6);
    kitWins(K, 0, Z, W, D, 2, ups, 12, 1.5, 1.6);
    for (const s of [1, 3]) kitWins(K, 0, Z, W, D, s, [1.6, ...ups], 4, 1.3, 1.5);
    for (const s of [1, 3]) kitWins(K, 0, Z, W, D, s, [H + 1.2], 1, 1.1, 1.1);
    // Balkonger foran de øvre etasjene
    for (let f = 1; f < NF; f++) for (let i = 0; i < 12; i++) {
      const x = ((i + 0.5) / 12 - 0.5) * W, y = f * FH + 0.4, z = Z + D / 2 + 0.6;
      kb(K, 'flat', 2.2, 0.14, 1.2, C3(0xC9C6BE), x, y, z);
      kb(K, 'glass', 2.1, 0.9, 0.04, null, x, y + 0.55, z + 0.56);
      kb(K, 'flat', 2.2, 0.06, 0.08, dark, x, y + 1.02, z + 0.56);
    }
    // Inngangsparti med flatt tak på søyler
    kb(K, 'flat', 9, 0.4, 3.2, dark, 0, 3.1, Z + D / 2 + 1.6);
    kb(K, 'snow', 8.8, 0.2, 3.0, null, 0, 3.4, Z + D / 2 + 1.6);
    for (const s of [-1, 1]) kb(K, 'stone', 0.45, 2.9, 0.45, stone, s * 4.1, 1.45, Z + D / 2 + 2.9);
    kitDoor(K, 0, 0, Z + D / 2, 0, dark, { glass: true, w: 2.2, h: 2.4, canopy: false });
    for (const x of [-12, -6.5, 6.5, 12]) kitLamp(K, x, 0, Z + D / 2 + 3.4);
    // Flaggstenger
    for (const s of [-1, 0, 1]) kitAdd(K, 'flat', new THREE.CylinderGeometry(0.05, 0.07, 8, 6), mtx(-16 + s * 1.6, 4, Z + D / 2 + 3.6), KC.trim);
    for (const [s, c] of [[-1, 0xBA0C2F], [0, 0xBA0C2F], [1, 0x1E5BD0]]) kb(K, 'flat', 1.5, 0.95, 0.03, C3(c), -16 + s * 1.6 + 0.78, 7.4, Z + D / 2 + 3.6);
  });
  kitFlush(K, g);
  kitSign(g, 'HOTEL', '#13212B', 4.4, 0, GL + 3.85, Z + D / 2 + 3.2);
}
// Hytte: beiset kledning, hvite karmer, pipe, svalgang og varmt lys i vinduene når hytta er solgt
function kitCabin(K, x, z, ry, col, lit, seed) {
  kitAt(K, x, GL, z, ry, () => {
    const W = 7, D = 5.2, H = 2.7, a = 0.62;
    kb(K, 'stone', W + 0.5, 3, D + 0.5, KC.stone, 0, -1.4, 0);
    kitWalls(K, W, H, D, col, 0, 0);
    kitGable(K, W, D, H, a, seed % 2 ? KC.roof : C3(0x3E4A3A), { ov: 0.6 });
    kitWins(K, 0, 0, W, D, 0, [1.5], 3, 1.1, 1.2, { lit, skip: i => i === 1 });
    kitDoor(K, 0.1, 0.3, D / 2, 0, C3(0x2B2F33), { canopy: false });
    kitWins(K, 0, 0, W, D, 2, [1.5], 2, 1.0, 1.1, { lit });
    for (const s of [1, 3]) kitWins(K, 0, 0, W, D, s, [1.5], 1, 0.9, 1.1, { lit });
    kitChimney(K, 1.8, kitRoofY(H, D, a, 0.9) - 0.4, -0.9, 1.3);
    kitDeck(K, 5, 1.6, 0, 0.32, D / 2 + 0.8, 'lr');
    // Vedstabel ved gavlen
    kb(K, 'flat', 0.6, 1.0, 2.0, C3(0x8A6A4C), W / 2 + 0.5, 0.5, -0.8);
    kb(K, 'snow', 0.66, 0.1, 2.06, null, W / 2 + 0.5, 1.05, -0.8);
  });
}
function kitCabins(g, B) {
  const K = kit(), walls = [0x4A2F22, 0x8C2B22, 0x3B4A3A, 0xB8913F, 0x5E4230, 0x2F3B48, 0x7A2620, 0x4A2F22];
  for (let i = 0; i < 8; i++) kitCabin(K, -21 + (i % 4) * 14, i < 4 ? -9 : 9, i < 4 ? 0 : Math.PI, C3(walls[i]), i < (B.sold || 0), i);
  kitFlush(K, g);
}
// Hundegård: rødt hus, hundehus i rekker med en husky ved hvert, gjerde rundt og en slede
function kitKennel(g) {
  const K = kit(), husky = [0x8A9095, 0xE8E8E4, 0x3A3530, 0xB08A60].map(C3);
  kitAt(K, 0, GL, 0, 0, () => {
    kitWalls(K, 9, 3.4, 6, C3(0x8C2B22), -6.5, -3.5);
    kitGable(K, 9, 6, 3.4, 0.62, KC.roof, { x: -6.5, z: -3.5 });
    kitWins(K, -6.5, -3.5, 9, 6, 0, [1.7], 3, 1.1, 1.2, { skip: i => i === 1 });
    kitDoor(K, -6.5, 0, -0.5, 0, C3(0xF2F1EC));
    for (const s of [1, 3]) kitWins(K, -6.5, -3.5, 9, 6, s, [1.7], 1, 1.0, 1.1);
    for (let k = 0; k < 8; k++) {
      const x = 1.6 + (k % 4) * 2.7, z = k < 4 ? -4.5 : 3.6, f = k < 4 ? 1 : -1;
      kitAt(K, x, 0, z, f > 0 ? 0 : Math.PI, () => {
        kb(K, 'boards', 1.3, 0.95, 1.5, KC.wood, 0, 0.47, 0);
        kitGable(K, 1.3, 1.5, 0.95, 0.6, C3(0x3E4A3A), { ov: 0.12, oe: 0.1, trimCol: KC.wood, wallCol: KC.wood });
        kb(K, 'flat', 0.5, 0.6, 0.04, C3(0x15181B), 0, 0.4, 0.76);
        // Husky: kropp, hode med snute og ører, og halen krøllet opp
        const c = husky[k % 4];
        kb(K, 'flat', 0.3, 0.3, 0.72, c, 0.85, 0.42, 1.0);
        for (const s of [-1, 1]) for (const e of [-1, 1]) kb(K, 'flat', 0.07, 0.3, 0.07, c, 0.85 + s * 0.1, 0.15, 1.0 + e * 0.26);
        kb(K, 'flat', 0.24, 0.24, 0.26, c, 0.85, 0.62, 1.42); kb(K, 'flat', 0.13, 0.11, 0.14, husky[1], 0.85, 0.57, 1.6);
        for (const s of [-1, 1]) kb(K, 'flat', 0.06, 0.12, 0.05, c, 0.85 + s * 0.08, 0.79, 1.36);
        kb(K, 'flat', 0.08, 0.28, 0.08, c, 0.85, 0.66, 0.62, 0, -0.5);
      });
    }
    // Gjerde med stolper
    for (const s of [-1, 1]) { kb(K, 'flat', 26, 0.08, 0.08, KC.wood, 0, 1.0, s * 8.8); kb(K, 'flat', 26, 0.08, 0.08, KC.wood, 0, 0.5, s * 8.8); for (let i = 0; i <= 13; i++) kb(K, 'flat', 0.12, 1.2, 0.12, KC.rail, -13 + i * 2, 0.6, s * 8.8); }
    // Slede
    kb(K, 'flat', 0.7, 0.06, 2.2, KC.wood, -12, 0.4, 2.5); for (const s of [-1, 1]) { kb(K, 'flat', 0.05, 0.05, 2.6, KC.metal, -12 + s * 0.32, 0.05, 2.6); kb(K, 'flat', 0.05, 0.9, 0.05, KC.wood, -12 + s * 0.3, 0.75, 1.5); }
    kitLamp(K, -1.5, 0, -0.2);
  });
  kitFlush(K, g);
  kitSign(g, 'DOG SLEDDING', '#8C2B22', 2.8, -6.5, GL + 3.05, -0.48);
}
// Snøscootergarasje: bølgeblikk, stor rød garasjeport, kontor med vindu og skilt
function kitScooter(g) {
  const K = kit(), W = 12, D = 8, X = -3;
  kitAt(K, 0, GL, 0, 0, () => {
    kitWalls(K, W, 4.2, D, C3(0x4A5560), X, 0, { key: 'ribs', trimCol: C3(0x2A3138) });
    kitGable(K, W, D, 4.2, 0.24, C3(0x2A3138), { x: X, ov: 0.4, wallKey: 'ribs', wallCol: C3(0x4A5560), trimCol: C3(0x2A3138) });
    kb(K, 'ribs', 4.6, 3.4, 0.1, C3(0xC8252B), X - 1.6, 1.7, D / 2 + 0.03, 0, 0, true);
    kb(K, 'flat', 4.9, 0.18, 0.16, C3(0x2A3138), X - 1.6, 3.45, D / 2 + 0.05);
    kitDoor(K, X + 2.4, 0, D / 2, 0, C3(0x2A3138), { glass: true, canopy: false, trim: C3(0x2A3138) });
    kitWindow(K, X + 4.3, 1.7, D / 2 + 0.01, 1.2, 1.1, 0, { trim: C3(0x2A3138), cross: false });
    for (const s of [1, 3]) kitWins(K, X, 0, W, D, s, [2.0], 2, 1.1, 0.9, { trim: C3(0x2A3138), cross: false });
    kitLamp(K, X + 5.8, 0, D / 2 + 1.5);
    // Drivstofftank
    kitAdd(K, 'flat', new THREE.CylinderGeometry(0.6, 0.6, 2.2, 12), mtx(X - W / 2 - 0.9, 0.9, -2, 0, 0, Math.PI / 2), C3(0x2C6E49));
  });
  kitFlush(K, g);
  for (let k = 0; k < 4; k++) { const m = scooterMesh(); m.position.set(5 + (k % 2) * 2.2, GL, -3 + Math.floor(k / 2) * 3.2); m.rotation.y = Math.PI / 2; g.add(m); }
  kitSign(g, 'SNOWMOBILES', '#C8252B', 3.4, X + 2.4, GL + 3.55, D / 2 + 0.03);
}
// Topprestaurant: steinsokkel, glass hele veien rundt med smale poster, flatt tak som stikker langt ut, og terrasse mot utsikten
function kitTopRest(g) {
  const K = kit(), W = 23, D = 13, H = 3.4, dark = C3(0x22272B);
  kitAt(K, 0, GL - 0.25, 0, 0, () => {
    kb(K, 'stone', W + 1, 1.3, D + 1, KC.stone, 0, 0.4, 0);
    kb(K, 'glass', W, H, D, null, 0, 1.05 + H / 2, 0);
    for (let i = 0; i <= 12; i++) for (const s of [-1, 1]) kb(K, 'flat', 0.14, H, 0.16, dark, -W / 2 + i * W / 12, 1.05 + H / 2, s * D / 2);
    for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) kb(K, 'flat', 0.16, H, 0.14, dark, s * W / 2, 1.05 + H / 2, -D / 2 + i * D / 8);
    kb(K, 'flat', W + 0.2, 0.2, D + 0.2, dark, 0, 1.05 + H * 0.62, 0);
    // Taket: tykk takkant av tre og et snølag oppå
    kb(K, 'flat', W + 4, 0.65, D + 4, dark, 0, 1.05 + H + 0.33, 0);
    kb(K, 'boards', W + 3.9, 0.05, D + 3.9, C3(0x9A7650), 0, 1.05 + H + 0.0, 0, 0, 0, true);
    kb(K, 'snow', W + 3.7, 0.32, D + 3.7, null, 0, 1.05 + H + 0.8, 0);
    kitDeck(K, 14, 3, 0, 1.05, D / 2 + 1.5, 'flr');
    for (const x of [-4.5, 0, 4.5]) kitTable(K, x, 1.05, D / 2 + 1.6, C3(0x13212B));
    kitLamp(K, -9, 0.6, D / 2 + 2.4); kitLamp(K, 9, 0.6, D / 2 + 2.4);
  });
  kitFlush(K, g);
  kitSign(g, 'RESTAURANT', '#13212B', 2.6, 0, GL - 0.25 + 1.05 + H + 0.33, D / 2 + 2.02);
}
// Skiskytterstadion: lite dommerhus med grønn kledning
function kitRangeHouse(g) {
  const K = kit();
  kitAt(K, 0, GL, 0, 0, () => {
    kitWalls(K, 6, 3, 4, C3(0x2C6E49), 5, 1.6);
    kitGable(K, 6, 4, 3, 0.55, KC.roof, { x: 5, z: 1.6, ov: 0.4 });
    kitWindow(K, 5, 1.7, 3.61, 2.6, 1.1, 0, { cross: false });
    kitDoor(K, 8.01, 0, 1.6, Math.PI / 2, C3(0xF2F1EC), { canopy: false });
  });
  kitFlush(K, g);
}
// Lykter rundt parkeringsplassen
function kitParkingLamps(g) {
  const K = kit();
  for (const x of [-30, 0, 30]) for (const z of [-19.5, 19.5]) kitLamp(K, x, 0.78, z, 6);
  kitFlush(K, g);
}
