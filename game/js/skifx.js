/* ================= Skiløperen og effektene rundt ================= */
// Lokalt rom for skiløperen: +z fram, +x venstre, y opp, origo på bakken mellom føttene
const _up = new THREE.Vector3(0, 1, 0), _dd = new THREE.Vector3(), _ia = new THREE.Vector3(), _ib = new THREE.Vector3();
function limb(mat, r0, r1, seg = 8) { const g = new THREE.CylinderGeometry(r1, r0, 1, seg); g.translate(0, 0.5, 0); return new THREE.Mesh(g, mat); }
// Slår sammen småbitene i en gruppe til én mesh per materiale (færre tegnekall: hver bit koster et kall i bildet og
// ett til i hver skygge). Bitene bakes inn med sin plassering i gruppa. Bare enkle mesher med ett materiale.
function mergeByMaterial(group) {
  const by = new Map();
  for (const o of [...group.children]) {
    if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || Array.isArray(o.material) || o.children.length || !o.geometry.attributes.normal) continue;
    o.updateMatrix(); const g = o.geometry.index ? o.geometry.clone() : o.geometry.clone(); g.applyMatrix4(o.matrix);
    if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push({ g, o });
  }
  for (const [mat, L] of by) {
    if (L.length < 2) continue;
    let nv = 0, ni = 0; for (const { g } of L) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const P = new Float32Array(nv * 3), Nn = new Float32Array(nv * 3), UV = new Float32Array(nv * 2), I = new Uint32Array(ni);
    let vo = 0, io = 0;
    for (const { g, o } of L) {
      const n = g.attributes.position.count; P.set(g.attributes.position.array, vo * 3); Nn.set(g.attributes.normal.array, vo * 3); if (g.attributes.uv) UV.set(g.attributes.uv.array, vo * 2);
      if (g.index) for (let k = 0; k < g.index.count; k++) I[io++] = g.index.array[k] + vo; else for (let k = 0; k < n; k++) I[io++] = vo + k;
      vo += n; group.remove(o);
    }
    const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(P, 3)); m.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); m.setAttribute('uv', new THREE.BufferAttribute(UV, 2)); m.setIndex(new THREE.BufferAttribute(I, 1));
    m.computeBoundingSphere(); const mm = new THREE.Mesh(m, mat); if (L.every(e => e.o.userData.noShadow)) mm.userData.noShadow = true; group.add(mm);
  }
  return group;
}
// Bitar som skal slippe skyggekartet (userData.noShadow) kan bakes inn i en større mesh med aNoSh = 1 i hjørnene sine.
// Da kaster de ikke skygge (noShadowDepth legger dem utenfor skyggekameraet) og får ikke skygge fra kartet (noShHook),
// akkurat som når shadowSweep slår av castShadow og receiveShadow for en mesh for seg. Fjellskyggen får de som før.
let noShDepth = null;
function noShadowDepth() {
  if (noShDepth) return noShDepth;
  noShDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  noShDepth.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aNoSh;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nif ( aNoSh > 0.5 ) gl_Position = vec4( 0.0, 0.0, 2.0, 1.0 );');
  };
  noShDepth.customProgramCacheKey = () => 'nosh';
  return noShDepth;
}
function noShHook(sh) {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aNoSh; varying float vNoSh;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvNoSh = aNoSh;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vNoSh;')
    .replace('if ( receiveShadow ) {', 'if ( receiveShadow && vNoSh < 0.5 ) {');
}
// Slår sammen bitene med fast farge til én mesh med fargen lagt i hjørnene (vertex colors), så de koster ett kall
// til sammen. Bare vanlige Lambert-bitar uten kart, glød eller egen shader. keep: materialer som skal stå for seg
// (fargene som kan velges i spillet, og stoff med egen shader).
let fixedColMat = null;
function mergeFixedColors(group, keep) {
  const L = [];
  for (const o of [...group.children]) {
    const m = o.material;
    if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || Array.isArray(m) || o.children.length || !o.geometry.attributes.normal) continue;
    if (!m.isMeshLambertMaterial || keep.has(m) || m.map || m.vertexColors || m.transparent || m.side !== THREE.FrontSide
      || m.emissive.getHex() || m.hasOwnProperty('onBeforeCompile')) continue;
    o.updateMatrix(); const g = o.geometry.clone(); g.applyMatrix4(o.matrix); L.push({ g, o });
  }
  if (L.length < 2) return group;
  let nv = 0, ni = 0; for (const { g } of L) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), Nn = new Float32Array(nv * 3), UV = new Float32Array(nv * 2), C = new Float32Array(nv * 3), NS = new Float32Array(nv), I = new Uint32Array(ni);
  let vo = 0, io = 0;
  for (const { g, o } of L) {
    const n = g.attributes.position.count, c = o.material.color;
    P.set(g.attributes.position.array, vo * 3); Nn.set(g.attributes.normal.array, vo * 3); if (g.attributes.uv) UV.set(g.attributes.uv.array, vo * 2);
    for (let k = 0; k < n; k++) { C[(vo + k) * 3] = c.r; C[(vo + k) * 3 + 1] = c.g; C[(vo + k) * 3 + 2] = c.b; }
    if (o.userData.noShadow) NS.fill(1, vo, vo + n);
    if (g.index) for (let k = 0; k < g.index.count; k++) I[io++] = g.index.array[k] + vo; else for (let k = 0; k < n; k++) I[io++] = vo + k;
    vo += n; group.remove(o);
  }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(P, 3)); m.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
  m.setAttribute('uv', new THREE.BufferAttribute(UV, 2)); m.setAttribute('color', new THREE.BufferAttribute(C, 3)); m.setAttribute('aNoSh', new THREE.BufferAttribute(NS, 1));
  m.setIndex(new THREE.BufferAttribute(I, 1)); m.computeBoundingSphere();
  if (!fixedColMat) {
    fixedColMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    fixedColMat.onBeforeCompile = sh => { litHook(sh); noShHook(sh); }; fixedColMat.customProgramCacheKey = () => 'fixcol';
  }
  const mm = new THREE.Mesh(m, fixedColMat);
  if (L.every(e => e.o.userData.noShadow)) mm.userData.noShadow = true; else if (L.some(e => e.o.userData.noShadow)) mm.customDepthMaterial = noShadowDepth();
  group.add(mm);
  return group;
}
function aim(m, a, b, sx = 1) {
  _dd.subVectors(b, a); const l = _dd.length() || 1e-3;
  m.position.copy(a); m.quaternion.setFromUnitVectors(_up, _dd.multiplyScalar(1 / l)); m.scale.set(sx, l, 1);
}
// To-ledd IK: plasserer kne/albue mellom a og c, bøyd mot retningen pole
function ik(a, c, l1, l2, pole, out) {
  _ia.subVectors(c, a); let d = _ia.length(); _ia.multiplyScalar(1 / (d || 1));
  d = Math.min(d, l1 + l2 - 1e-3);
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  _ib.copy(pole).addScaledVector(_ia, -pole.dot(_ia)).normalize();
  return out.copy(a).addScaledVector(_ia, x).addScaledVector(_ib, h);
}
// Ski med innsving, oppbøyd tupp og hale, binding og toppdekor. bendSki() bøyer dem under trykk hver ramme.
const SKI_L = 1.62, SKI_N = 30;
let skiTopTex = null, skiParts = null;
// Grafikken på oversida (egne design): hver skitype har sitt eget mønster
const SKI_TEX = {};
function skiTexture(type = 'allround') {
  if (SKI_TEX[type]) return SKI_TEX[type];
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 512;
  const c = cv.getContext('2d');
  const word = (txt, y, size, col) => { c.save(); c.translate(42, y); c.rotate(-Math.PI / 2); c.font = `800 italic ${size}px "Barlow Condensed",sans-serif`; c.fillStyle = col; c.fillText(txt, 0, 0); c.restore(); };
  if (type === 'park') {
    // Twin-tips: kraftige skrå striper i farger, STOMP med store bokstaver og samme mønster i begge ender
    c.fillStyle = '#f4f1ea'; c.fillRect(0, 0, 64, 512);
    const cols = ['#E5484D', '#13212B', '#5BE3A0', '#F0B94C'];
    for (let k = -6; k < 30; k++) { c.fillStyle = cols[((k % 4) + 4) % 4]; c.beginPath(); c.moveTo(0, k * 22); c.lineTo(64, k * 22 - 26); c.lineTo(64, k * 22 - 16); c.lineTo(0, k * 22 + 10); c.fill(); }
    c.fillStyle = 'rgba(244,241,234,0.88)'; c.fillRect(8, 120, 48, 270);
    word('STOMP', 360, 46, '#13212B'); word('IT', 175, 46, '#E5484D');
  } else if (type === 'race') {
    // Raceski: rød og svart, raske striper og RACE langs skia
    c.fillStyle = '#C8202A'; c.fillRect(0, 0, 64, 512);
    c.fillStyle = '#15181B'; c.fillRect(0, 0, 64, 90); c.fillRect(0, 430, 64, 82);
    c.fillStyle = '#ffffff'; for (let k = 0; k < 3; k++) c.fillRect(6 + k * 18, 100, 6, 320);
    c.fillStyle = 'rgba(200,32,42,0.92)'; c.fillRect(4, 180, 56, 150);
    word('RACE', 320, 40, '#ffffff');
  } else if (type === 'powder') {
    // Puddersski: dyp blå med fjellsilhuett og snøkrystall
    const gr = c.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#1C3F7A'); gr.addColorStop(1, '#2F86C9'); c.fillStyle = gr; c.fillRect(0, 0, 64, 512);
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.moveTo(0, 470); for (let k = 0; k <= 8; k++) c.lineTo(k * 8, 430 - (k % 2 ? 28 : 6) - (k === 4 ? 20 : 0)); c.lineTo(64, 470); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 3; for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; c.beginPath(); c.moveTo(32 - Math.cos(a) * 18, 90 - Math.sin(a) * 18); c.lineTo(32 + Math.cos(a) * 18, 90 + Math.sin(a) * 18); c.stroke(); }
    word('DEEP', 330, 40, 'rgba(255,255,255,0.92)');
  } else {
    c.fillStyle = '#f2f2f2'; c.fillRect(0, 0, 64, 512);
    // Mørke kanter, en midtstripe, piler ved tuppen og logoen vår ved halen
    c.fillStyle = '#2a2a2a'; c.fillRect(0, 0, 5, 512); c.fillRect(59, 0, 5, 512);
    c.fillStyle = 'rgba(20,20,20,0.55)'; c.fillRect(28, 150, 8, 250);
    c.fillStyle = 'rgba(20,20,20,0.7)';
    for (let k = 0; k < 4; k++) { const y = 420 + k * 18; c.beginPath(); c.moveTo(8, y + 12); c.lineTo(32, y); c.lineTo(56, y + 12); c.lineTo(56, y + 18); c.lineTo(32, y + 6); c.lineTo(8, y + 18); c.fill(); }
    word('STOMP', 128, 22, 'rgba(20,20,20,0.8)');
  }
  if (type !== 'allround') { c.fillStyle = '#2a2a2a'; c.fillRect(0, 0, 3, 512); c.fillRect(61, 0, 3, 512); }
  c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(10, 0, 3, 512);
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; SKI_TEX[type] = t;
  return t;
}
// Formen per skitype: bredde, oppbøyning og tykkelse langs skia (t = 0 halen, t = 1 tuppen)
const SKI_SHAPE = {
  allround: { w: t => t > 0.97 ? lerp(0.05, 0.03, (t - 0.97) / 0.03) : t > 0.82 ? lerp(0.057, 0.05, (t - 0.82) / 0.15) : t < 0.04 ? lerp(0.042, 0.054, t / 0.04) : t < 0.5 ? lerp(0.054, 0.044, smooth(0.04, 0.5, t)) : lerp(0.044, 0.057, smooth(0.5, 0.82, t)),
    rise: t => t > 0.83 ? 0.13 * Math.pow((t - 0.83) / 0.17, 2) : t < 0.06 ? 0.045 * Math.pow((0.06 - t) / 0.06, 2) : 0 },
  // Twin-tip: like ender, halen bøyd like mye opp som tuppen
  park: { w: t => { const u = Math.abs(t - 0.5) * 2; return u > 0.94 ? lerp(0.054, 0.034, (u - 0.94) / 0.06) : lerp(0.047, 0.056, smooth(0, 0.7, u)); },
    rise: t => { const u = Math.abs(t - 0.5) * 2; return u > 0.8 ? 0.11 * Math.pow((u - 0.8) / 0.2, 2) : 0; } },
  // Raceski: smal midje, kraftig sidekutt, lav tupp og nesten flat hale
  race: { w: t => t > 0.96 ? lerp(0.05, 0.03, (t - 0.96) / 0.04) : t > 0.8 ? lerp(0.054, 0.05, (t - 0.8) / 0.16) : t < 0.05 ? lerp(0.046, 0.05, t / 0.05) : t < 0.5 ? lerp(0.05, 0.036, smooth(0.05, 0.5, t)) : lerp(0.036, 0.054, smooth(0.5, 0.8, t)),
    rise: t => t > 0.88 ? 0.085 * Math.pow((t - 0.88) / 0.12, 2) : t < 0.03 ? 0.012 * Math.pow((0.03 - t) / 0.03, 2) : 0 },
  // Puddersski: bred hele veien, lang og slak rocker foran og litt bak
  powder: { w: t => t > 0.96 ? lerp(0.066, 0.04, (t - 0.96) / 0.04) : t < 0.04 ? lerp(0.05, 0.06, t / 0.04) : lerp(0.06, 0.066, smooth(0.5, 0.9, t)) - 0.004 * Math.sin(Math.PI * t),
    rise: t => t > 0.7 ? 0.14 * Math.pow((t - 0.7) / 0.3, 2.2) : t < 0.12 ? 0.06 * Math.pow((0.12 - t) / 0.12, 2) : 0 },
};
const skiW = t => SKI_SHAPE.allround.w(t), skiRise = t => SKI_SHAPE.allround.rise(t);
const skiTh = t => 0.012 + 0.012 * Math.sin(Math.PI * clamp(t, 0, 1));
// Bindingen: plate, forbak med tåkopp og hælbinding med brems. Den bakes inn i skigeometrien (se skiGeo), så hver ski
// tegnes med to kall i stedet for seks. Delene med fast farge får fargen i aFix (a = 1). Toppen av hælen har skifargen
// og grafikken, som overflaten (a = 0). Metalldelene er for små til å gi synlig skygge og slipper skyggekartet
// (aNoSh = 1, se noShHook). Lages én gang.
let skiHW = null;
function skiHardware() {
  if (skiHW) return skiHW;
  const fix = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b, 1]; };
  const bind = fix(0x2B3036), metal = fix(0xB4BCC2), din = fix(0xD12A2F), top = [0, 0, 0, 0];
  const bx = (w, h, d, f, x, y, z) => [new THREE.BoxGeometry(w, h, d).translate(x, y, z), f];
  const parts = [
    bx(0.07, 0.016, 0.38, bind, 0, 0.032, 0.02),
    bx(0.074, 0.038, 0.075, bind, 0, 0.058, 0.2), bx(0.06, 0.02, 0.03, metal, 0, 0.074, 0.165),
    bx(0.074, 0.06, 0.09, bind, 0, 0.068, -0.15), bx(0.05, 0.018, 0.05, top, 0, 0.1, -0.155),
    bx(0.008, 0.008, 0.11, metal, -0.045, 0.03, -0.17), bx(0.008, 0.008, 0.11, metal, 0.045, 0.03, -0.17),
    [new THREE.CylinderGeometry(0.037, 0.037, 0.074, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, 0.058, 0.2375), bind],
    bx(0.03, 0.004, 0.022, din, 0, 0.0785, 0.215),
    [new THREE.BoxGeometry(0.05, 0.012, 0.11).rotateX(-0.35).translate(0, 0.106, -0.21), bind],
    bx(0.05, 0.004, 0.06, bind, 0, 0.044, -0.06)];
  const P = [], N = [], UV = [], F = [], NS = [], I = [];
  for (const [g, f] of parts) {
    const v0 = P.length / 3, n = g.attributes.position.count;
    P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); UV.push(...g.attributes.uv.array);
    for (let k = 0; k < n; k++) { F.push(...f); NS.push(f === metal ? 1 : 0); }
    for (const k of g.index.array) I.push(k + v0);
    g.dispose();
  }
  return (skiHW = { P, N: Float32Array.from(N), UV, F, NS, I });
}
function skiGeo(type = 'allround') {
  const S = SKI_SHAPE[type] || SKI_SHAPE.allround;
  const P = [], UV = [], T = [], F = [], top = [], rest = [];
  for (let k = 0; k <= SKI_N; k++) {
    const t = k / SKI_N, z = (t - 0.5) * SKI_L, w = S.w(t), y = S.rise(t), h = skiTh(t);
    P.push(-w, y + h, z, w, y + h, z, -w, y, z, w, y, z); UV.push(0, t, 1, t, 0, t, 1, t); T.push(t, t, t, t); F.push(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    if (k) { const a = (k - 1) * 4, b = k * 4;
      top.push(a, b, a + 1, a + 1, b, b + 1);
      rest.push(a + 2, a + 3, b + 2, a + 3, b + 3, b + 2, a, a + 2, b, a + 2, b + 2, b, a + 1, b + 1, a + 3, a + 3, b + 1, b + 3); }
  }
  const e = SKI_N * 4; rest.push(0, 1, 2, 1, 3, 2, e, e + 2, e + 1, e + 1, e + 2, e + 3);
  // Bindingen henger på overflaten (materiale 0). Midt på skia (t = 0,5) flytter ikke bøyen den, akkurat som før.
  const H = skiHardware(), hw0 = P.length / 3, hw = H.I.map(k => k + hw0), NS = new Array(hw0).fill(0).concat(H.NS);
  P.push(...H.P); UV.push(...H.UV); F.push(...H.F); for (let k = 0; k < H.N.length / 3; k++) T.push(0.5);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setAttribute('aFix', new THREE.Float32BufferAttribute(F, 4)); g.setAttribute('aNoSh', new THREE.Float32BufferAttribute(NS, 1));
  g.setIndex([...top, ...hw, ...rest]); g.addGroup(0, top.length + hw.length, 0); g.addGroup(top.length + hw.length, rest.length, 1);
  g.computeVertexNormals();
  // Bindingen beholder normalene fra sine egne former (de glatte på den runde tåkoppen)
  /** @type {Float32Array} */ (g.attributes.normal.array).set(H.N, hw0 * 3);
  g.userData = { base: Float32Array.from(P), ts: Float32Array.from(T), hw0, hwN: H.N };
  return g;
}
// Overflaten av skia: der aFix.a = 1 (bindingen) brukes fargen i aFix i stedet for skifargen og grafikken
function skiFixHook(sh) {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFix; varying vec4 vFix;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFix = aFix;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vFix;')
    .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix( diffuseColor.rgb, vFix.rgb, vFix.a );');
}
// Bytter form og grafikk på skiene til spilleren etter skitypen som er valgt
function applySkiLook() {
  if (!SKP.ski || !SKP.mats) return;
  const type = typeof skiType !== 'undefined' ? skiType : 'allround';
  for (const g of SKP.ski) { const m = g.userData.ski; m.geometry.dispose(); m.geometry = skiGeo(type); g.userData.flex = 1e9; bendSki(g, 0); }
  SKP.mats.skiTop.map = skiTexture(type); SKP.mats.skiTop.needsUpdate = true;
}
function skiMesh(top) {
  if (!skiParts) skiParts = { base: new THREE.MeshLambertMaterial({ color: 0x15181B }) };
  const type = typeof skiType !== 'undefined' ? skiType : 'allround';
  top.map = skiTexture(type); top.needsUpdate = true;
  // Overflaten har både lysene fra lighting.js og fargene til bindingen (se skiFixHook)
  if (!top.userData.skiFix) { top.userData.skiFix = true; top.onBeforeCompile = sh => { litHook(sh); skiFixHook(sh); noShHook(sh); }; top.customProgramCacheKey = () => 'skifix'; }
  const g = new THREE.Group(), m = new THREE.Mesh(skiGeo(type), [top, skiParts.base]);
  m.customDepthMaterial = noShadowDepth();
  g.add(m); g.userData.ski = m; g.userData.flex = 0;
  return g;
}
// Ski under trykk bøyer seg: midten presses ned mot snøen og tupp og hale løftes. Litt spenn (camber) når de står ubelastet.
function bendSki(g, flex) {
  if (Math.abs(flex - g.userData.flex) < 1e-4) return;
  g.userData.flex = flex;
  const geo = g.userData.ski.geometry, P = geo.attributes.position.array, B = geo.userData.base, T = geo.userData.ts;
  for (let i = 0; i < T.length; i++) { const u = 2 * T[i] - 1; P[i * 3 + 1] = B[i * 3 + 1] + flex * u * u; }
  geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  if (geo.userData.hwN) /** @type {Float32Array} */ (geo.attributes.normal.array).set(geo.userData.hwN, geo.userData.hw0 * 3);
}
// Deler trekantene i grupper etter høyden på midtpunktet, så fargefelt kan få egne materialer.
// Standard: alt mellom y0 og y1 får materiale 1, resten 0. pick(y) kan velge fritt.
function bandGroups(g, y0, y1, pick = y => (y > y0 && y < y1 ? 1 : 0)) {
  const idx = g.index.array, P = g.attributes.position.array, L = [[], [], []];
  for (let t = 0; t < idx.length; t += 3) L[pick((P[idx[t] * 3 + 1] + P[idx[t + 1] * 3 + 1] + P[idx[t + 2] * 3 + 1]) / 3)].push(idx[t], idx[t + 1], idx[t + 2]);
  g.setIndex([].concat(...L)); g.clearGroups();
  let o = 0; L.forEach((l, k) => { if (l.length) g.addGroup(o, l.length, k); o += l.length; });
  return g;
}
// Arm eller bein med et fargefelt mellom y0 og y1 (andel av lengden)
function limbBand(mat, bandMat, r0, r1, y0, y1) {
  const g = new THREE.CylinderGeometry(r1, r0, 1, 16, 20); g.translate(0, 0.5, 0);
  return new THREE.Mesh(bandGroups(g, y0, y1), [mat, bandMat]);
}
// Romslig anorakk som en dreid profil: lang nok til å dekke hofta, rett og vid, med en høy krage og et bredt felt over brystet
const JACKET_BAND = [0.5, 0.72];
function torsoGeo() {
  const prof = [[-0.4, 0], [-0.385, 0.075], [-0.355, 0.13], [-0.32, 0.165], [-0.295, 0.184], [-0.15, 0.19], [0.2, 0.19], [0.5, 0.196], [0.72, 0.198], [0.86, 0.186], [0.94, 0.152], [0.985, 0.104], [1.0, 0.088], [1.13, 0.083], [1.14, 0.07]];
  return bandGroups(new THREE.LatheGeometry(prof.map(([y, r]) => new THREE.Vector2(r, y)), 22), 0, 0, y => y < -0.28 ? 2 : y > JACKET_BAND[0] && y < JACKET_BAND[1] ? 1 : 0);
}
const SKP = {};
function buildSkier() {
  const root = new THREE.Group(); root.rotation.order = 'YXZ';
  const flipG = new THREE.Group(), inner = new THREE.Group();
  flipG.position.y = 0.95; flipG.rotation.order = 'YXZ'; inner.position.y = -0.95; flipG.add(inner); root.add(flipG); SKP.flipG = flipG; SKP.inner = inner;
  skiLight = new THREE.PointLight(0xFFF1DC, 0, 60, 1.5); skiLight.position.set(0, 9, -3); root.add(skiLight);
  const M = c => new THREE.MeshLambertMaterial({ color: c });
  const jacket = M(0x1E8C8A), band = M(0x13212B), pants = M(0x22324A), helm = M(0x1A1F24), glove = M(0x15181B), boot = M(0x2B3036), skin = M(0xC68C62);
  const goggle = new THREE.MeshLambertMaterial({ color: 0xF0B94C, emissive: 0x5A3A06 }), skiTop = M(0xF2F4F6), pole = M(0xB4BCC2), bootMetal = M(0xB4BCC2);
  SKP.mats = { jacket, band, pants, helm, glove, goggle, skiTop, skin };
  dustHook(helm); dustHook(glove);
  SKP.ski = [skiMesh(skiTop), skiMesh(skiTop)];
  // Vide, rette bukser som faller ned over støvlene. Runde ledd i knær og albuer skjuler skjøtene.
  SKP.thigh = [0, 1].map(() => limb(pants, 0.1, 0.091, 16));
  SKP.shin = [0, 1].map(() => limb(pants, 0.091, 0.099, 16));
  SKP.kneeJ = [0, 1].map(() => new THREE.Mesh(new THREE.SphereGeometry(0.093, 16, 12), pants));
  SKP.elbowJ = [0, 1].map(() => new THREE.Mesh(new THREE.SphereGeometry(0.074, 16, 12), jacket));
  // Støvelen: bare tåa og sålen stikker fram under buksebeinet
  const bootG = () => { const b = new THREE.Group();
    const at = (m, x, y, z) => { m.position.set(x, y, z); b.add(m); return m; };
    b.add(box(0.12, 0.1, 0.2, boot, 0, -0.03, -0.045));
    const toe = at(new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), boot), 0, -0.08, 0.055); toe.scale.set(1, 1.55, 1.5);
    b.add(box(0.118, 0.02, 0.315, glove, 0, -0.085, 0.005));
    // Tå- og hælklossen som bindingen holder i, skjøten der skallet møtes, og spennestengene på utsiden
    b.add(box(0.085, 0.022, 0.03, glove, 0, -0.077, 0.165)); b.add(box(0.085, 0.026, 0.035, glove, 0, -0.075, -0.16));
    b.add(box(0.124, 0.006, 0.19, glove, 0, 0.005, -0.04));
    for (const z of [0.03, -0.035]) b.add(box(0.012, 0.012, 0.05, bootMetal, 0.064, 0.012, z));
    at(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.106, 0.16, 16), pants), 0, 0.06, -0.02);
    return b; };
  SKP.boot = [bootG(), bootG()];
  // Vide ermer med fargefeltet fra brystet videre over overarmen
  SKP.upper = [0, 1].map(() => limbBand(jacket, band, 0.08, 0.074, 0.35, 0.75));
  SKP.fore = [0, 1].map(() => limb(jacket, 0.072, 0.077, 16));
  const mitt = () => { const h = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), glove); h.scale.set(1, 0.9, 1.2); return h; };
  SKP.hand = [mitt(), mitt()];
  SKP.pole = [limb(pole, 0.011, 0.009, 6), limb(pole, 0.011, 0.009, 6)];
  SKP.basket = [new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 10), glove), new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 10), glove)];
  SKP.basket.forEach(b => { b.userData.noShadow = true; });
  // Stavgrepet: mørkt håndtak med en farget knott på toppen, der hånda holder. Henger på staven (som er skalert til lengden).
  const gripGeo = mergeParts([[new THREE.CylinderGeometry(0.017, 0.015, 0.15, 10), mtx(0, 0.025, 0), [0.07, 0.08, 0.09]], [new THREE.SphereGeometry(0.02, 10, 6), mtx(0, -0.05, 0), [0.78, 0.22, 0.14]]]);
  const gripMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  SKP.grip = SKP.pole.map(pm => { const g = new THREE.Mesh(gripGeo, gripMat); g.userData.noShadow = true; pm.add(g); return g; });
  SKP.torso = new THREE.Mesh(torsoGeo(), [jacket, band, pants]);
  SKP.stripe = new THREE.Group();
  // Skuldre, hofte og hals henger på overkroppen. Den er alltid 0,56 m lang og 1,2 ganger så bred, så målene deles på det.
  const onTorso = (geo, mat, y, sx, sy, sz, z = 0) => { geo.scale(sx / 1.2, sy / 0.56, sz); const m = new THREE.Mesh(geo, mat); m.position.set(0, y / 0.56, z); SKP.torso.add(m); return m; };
  onTorso(new THREE.SphereGeometry(1, 20, 12), jacket, 0.5, 0.262, 0.105, 0.17);
  onTorso(new THREE.SphereGeometry(1, 16, 10), pants, -0.04, 0.18, 0.11, 0.15);
  // Hetta ligger sammenbrettet bak kragen
  onTorso(new THREE.SphereGeometry(1, 16, 10), jacket, 0.56, 0.14, 0.075, 0.08, -0.12);
  onTorso(new THREE.CylinderGeometry(0.05, 0.055, 0.12, 12), skin, 0.6, 1, 1, 1);
  // Hodet: hjelm, briller og ansikt (se buildHead i body.js)
  SKP.head = buildHead(SKP.mats);
  for (const k of ['ski', 'thigh', 'shin', 'kneeJ', 'boot', 'upper', 'fore', 'elbowJ', 'hand', 'pole', 'basket']) SKP[k].forEach(m => inner.add(m));
  inner.add(SKP.torso, SKP.stripe, SKP.head);
  // Den sammenhengende kroppen med skjelett over de gamle delene, som nå bare bærer posituren
  SKP.skin = buildBody(inner, { thigh: SKP.thigh, shin: SKP.shin, kneeJ: SKP.kneeJ, upper: SKP.upper, fore: SKP.fore, elbowJ: SKP.elbowJ, hand: SKP.hand, torso: SKP.torso, stripe: SKP.stripe, head: SKP.head, boot: SKP.boot }, SKP.mats);
  SKP.skin.root = root;
  // Støvlene (med spennene fra buildBody): skallet, spennestengene og spennene har faste farger og blir én mesh.
  // Sålen (vottefargen, med snø) og buksekanten kan få ny farge, så de slås sammen hver for seg.
  const editable = new Set(Object.values(SKP.mats));
  for (const b of SKP.boot) { mergeFixedColors(b, editable); mergeByMaterial(b); }
  SKP.v = { H: new THREE.Vector3(), A: new THREE.Vector3(), K: new THREE.Vector3(), C: new THREE.Vector3(), P: new THREE.Vector3(), S: new THREE.Vector3(),
    E: new THREE.Vector3(), W: new THREE.Vector3(), T: new THREE.Vector3(), pole: new THREE.Vector3(), tmp: new THREE.Vector3() };
  sk.pose = { c: 0.2, lean: 0, plough: 0, plant: 0 };
  return root;
}
// Overkroppen i stavtaket: rett opp når stavene settes ned, dypt foroverbøyd når skyvet slipper, så opp igjen
function poleCrouch(ph) { return ph < 0.08 ? 0.05 * (1 - ph / 0.08) : ph < 0.48 ? smooth(0.08, 0.44, ph) * 0.5 : 0.5 * (1 - smooth(0.48, 0.95, ph)); }
// Hendene gjennom ett stavtak: [fase, høyde (andel av stavlengden, eller null = nær skuldrene), fram/bak fra skuldrene]
const POLE_KEYS = [[0, 0.93, 0.4], [0.08, 0.93, 0.42], [0.28, 0.6, 0.08], [0.48, 0.42, -0.62], [0.62, null, -0.58], [0.85, 0.97, 0.25], [1, 0.93, 0.4]];
// Staven er alltid like lang: står spissen i snøen, havner den bak hånden
function poleTo(W, L, dx, dy, dz, out) {
  const l = Math.hypot(dx, dy, dz) || 1; out.set(W.x + dx / l * L, W.y + dy / l * L, W.z + dz / l * L);
  if (out.y < 0.03) { const ox = out.x - W.x, h = Math.max(0, W.y - 0.03); out.set(out.x, 0.03, W.z - Math.sqrt(Math.max(0, L * L - h * h - ox * ox))); }
  return out;
}
// Staven der posituren vil ha den (hånda og spissen, lokalt i kroppen), og om spissen skal stå i snøen (stavtak).
// Den tegnes der med en gang. poleDyn flytter spissen etterpå, når hele kroppen er stilt for denne rammen.
function poleAim(i, a, b, plant) {
  const K = SKP.poleK || (SKP.poleK = [0, 1].map(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), plant: false, set: false })));
  K[i].a.copy(a); K[i].b.copy(b); K[i].plant = !!plant; K[i].set = true;
  polePlace(i, a, b);
}
function polePlace(i, a, b) {
  aim(SKP.pole[i], a, b);
  if (SKP.grip) SKP.grip[i].scale.set(1, 1 / Math.max(0.2, SKP.pole[i].scale.y), 1);
  SKP.basket[i].position.copy(b).lerp(a, 0.07); SKP.basket[i].quaternion.copy(SKP.pole[i].quaternion);
}
// Stavene henger løst i hånda (håndleddsløkka): en stiv stang med en tung kurv nederst. Spissen drar mot der posituren vil
// ha den med en fjær i kroppens bevegelse, så staven henger etter og svinger når kroppen bremser, svinger, skrur og lander.
// Spissen går ikke gjennom snøen: den skraper bortover og dras etter. I et stavtak står spissen fast der den traff snøen
// til hånda er forbi, og slippes da. Ved fall styrer ragdollen stavene.
const PD = { a: new THREE.Vector3(), b: new THREE.Vector3(), t: new THREE.Vector3(), d: new THREE.Vector3(), q: new THREE.Vector3() };
function poleDyn(dt) {
  const K = SKP.poleK; if (!K || SKP.noPoles) return;
  const root = SKP.pole[0].parent; if (!root) return;
  root.updateWorldMatrix(true, false);
  const S = SKP.pd || (SKP.pd = [0, 1].map(() => ({ x: new THREE.Vector3(), v: new THREE.Vector3(), tp: new THREE.Vector3(), pin: null, ok: false, drag: 0 })));
  const L = SKP.poleLen || 1.13, air = !sk.ground && !sk.rail, still = sk.crash > 0 || !!sk.ride || !!sk.rag;
  // Fjæra: stiv nok til at staven følger kroppen, løs nok til at den henger etter. Mykere i lufta, så den svinger med rotasjonen.
  const w = air ? 13 : sk.rail ? 12 : (sk.pose && sk.pose.c > 0.8 ? 16 : 12.5), z = air ? 0.42 : 0.5, cosMax = Math.cos(35 * DEG);
  for (let i = 0; i < 2; i++) {
    const k = K[i], s = S[i]; if (!k.set) continue;
    const a = root.localToWorld(PD.a.copy(k.a)), b = root.localToWorld(PD.b.copy(k.b));
    // Første gang, etter fall, i heisen, etter et hopp i tid (repris, ny plass) eller lav bildefrekvens: rett i posituren
    if (!s.ok || still || !(dt > 0) || dt > 0.2 || s.x.distanceTo(a) > L * 1.6) { s.x.copy(b); s.tp.copy(b); s.v.set(0, 0, 0); s.pin = null; s.ok = !still; continue; }
    // Målfarten: posituren beveger seg med kroppen, og fjæra demper bare det som avviker fra den (ingen etterslep i fart)
    PD.t.subVectors(b, s.tp).multiplyScalar(1 / dt); s.tp.copy(b);
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    // Stavtak: spissen settes fast der den treffer snøen, og står til hånda har passert den (eller stavtaket er over)
    if (!k.plant) s.pin = null;
    for (let st = 0; st < n; st++) {
      // Hånda i dette delsteget (lineært mellom forrige og nå)
      const hx = a.x, hy = a.y, hz = a.z;
      if (s.pin) {
        s.x.copy(s.pin); s.v.set(0, 0, 0);
        const d = s.x.distanceTo(a);
        // Hånda er forbi spissen: staven trekkes opp av snøen
        if (d > L * 1.03 || PD.q.subVectors(s.x, a).dot(PD.d.subVectors(b, a)) < 0) s.pin = null;
        else break;
      }
      // Fjær mot posituren, demping mot posituren sin fart, litt tyngde i kurven
      s.v.x += ((b.x - s.x.x) * w * w - (s.v.x - PD.t.x) * 2 * z * w) * h;
      s.v.y += ((b.y - s.x.y) * w * w - (s.v.y - PD.t.y) * 2 * z * w - 3.5) * h;
      s.v.z += ((b.z - s.x.z) * w * w - (s.v.z - PD.t.z) * 2 * z * w) * h;
      s.x.addScaledVector(s.v, h);
      // Stanga er like lang hele tida, og hånda holder den: den henger etter, men aldri mer enn 35° fra posituren
      PD.d.set(s.x.x - hx, s.x.y - hy, s.x.z - hz); let l = PD.d.length() || 1e-3; PD.d.multiplyScalar(1 / l);
      PD.q.set(b.x - hx, b.y - hy, b.z - hz).normalize();
      const cd = PD.d.dot(PD.q);
      if (cd < cosMax) {
        // Dra retningen inn på kanten av kjeglen rundt posituren, og ta bort farten utover
        PD.d.addScaledVector(PD.q, -cd); const pl2 = PD.d.length() || 1e-3; PD.d.multiplyScalar(Math.sin(35 * DEG) / pl2).addScaledVector(PD.q, cosMax);
        s.v.multiplyScalar(0.5);
      }
      s.x.set(hx + PD.d.x * L, hy + PD.d.y * L, hz + PD.d.z * L);
      // Bakken: spissen stopper i snøen og skraper bortover (friksjon mot bakken, ikke mot kroppen)
      const gy = hS(s.x.x, s.x.z) + 0.015;
      if (s.x.y < gy) {
        const dy = gy - hy, hz2 = Math.max(0, L * L - dy * dy), hd = Math.hypot(s.x.x - hx, s.x.z - hz) || 1e-3, f = Math.sqrt(hz2) / hd;
        s.x.set(hx + (s.x.x - hx) * f, gy, hz + (s.x.z - hz) * f);
        if (s.v.y < 0) s.v.y = 0;
        const fr = Math.max(0, 1 - 14 * h); s.v.x *= fr; s.v.z *= fr;
        if (k.plant) { s.pin = s.x.clone(); s.v.set(0, 0, 0); }
        s.drag = 1;
      }
    }
    s.drag = Math.max(0, s.drag - dt * 4);
    // Står spissen fast, peker staven mot den med full lengde (er hånda nærmere, går spissen litt ned i snøen)
    const tip = s.pin ? PD.q.subVectors(s.pin, a).normalize().multiplyScalar(L).add(a) : PD.q.copy(s.x);
    polePlace(i, k.a, root.worldToLocal(tip));
  }
}
// Stiller kroppen etter hukk (c 0–1), plog, sidelean og stavtak
function poseSkier(c, plough, edge, plant, sit, pole = -1) {
  const sled = SKP.mode === 'sled' && !sit, board = SKP.mode === 'board', wing = SKP.mode === 'wing', bike = SKP.mode === 'bike' && !sit, scoot = SKP.mode === 'scooter' && !sit;
  // Vekt fram og bak (bare alpinski i simuleringen): hofta fram eller bak over føttene, og lavere når du sitter bak
  const fa = SKP.mode === 'ski' && !sit ? SKP.fa || 0 : 0;
  const V = SKP.v, stance = board ? 0.26 : wing ? 0.3 : 0.13 - 0.03 * c, hipY = sled ? 0.43 : scoot ? 0.97 : bike ? 1.0 - 0.12 * c : (sit ? 0.62 : 0.93 - 0.36 * c * (board ? 0.8 : 1)) - 0.09 * Math.max(0, -fa), hipZ = sled ? -0.24 : scoot ? -0.32 : bike ? -0.2 : -0.06 - 0.14 * c - (sit ? 0.2 : 0) + fa * 0.09;
  const ca = SKP.crankA || 0, sa = SKP.mode === 'xc' && !sit ? SKP.skateA : null;
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    const tz = (SKP.tele || 0) * (i ? -0.36 : 0.36);
    // Skøyting: annenhver fot skyver ut til siden med skituppen vendt utover, den andre løftes fram
    let kx = 0, ky = 0, kyaw = 0;
    if (sa != null) { const ph = Math.sin(sa + i * Math.PI); kx = 0.09 + Math.max(0, ph) * 0.22; ky = Math.max(0, -ph) * 0.06; kyaw = s * 0.24; }
    // Skritt i lav fart: annenhver ski løftes og settes ned vridd i svingretningen
    else if (SKP.mode === 'ski' && SKP.stepA != null && !sit) { const ph = Math.max(0, Math.sin(SKP.stepA + i * Math.PI)); ky = ph * 0.07; kyaw = ph * 0.22 * (SKP.stepDir || 0); }
    // Press: skia vippes rundt tuppen (nose) eller halen (tail), så den enden blir liggende i snøen
    const pa = SKP.mode === 'ski' && !sit ? (SKP.press || 0) * 0.3 : 0, pl = 0.81 * Math.sin(Math.abs(pa));
    ky += pl;
    const ski = SKP.ski[i]; ski.position.set(s * (stance + kx), (sit ? 0.05 : 0) + ky, tz); ski.rotation.set((SKP.skiPitch || 0) + pa, -s * plough * 0.3 + kyaw, edge);
    // Står skia på kant, vippes støvelen og ankelen med rundt skiens underside
    const es = Math.sin(edge), ec = Math.cos(edge);
    V.A.set(s * (sled ? 0.15 : stance + kx) - 0.17 * es, (sled ? 0.27 : 0.17 * ec) + ky, sled ? 0.5 : 0.02 + tz); V.H.set(s * 0.1 + (SKP.ang || 0) * 0.13, hipY, hipZ);
    if (bike) V.A.set(s * 0.13, 0.4 + Math.sin(ca + i * Math.PI) * 0.17, Math.cos(ca + i * Math.PI) * 0.17);
    if (scoot) V.A.set(s * 0.32, 0.4, 0.12);
    ik(V.H, V.A, 0.46, 0.45, sled ? V.tmp.set(0, 1, 0.2) : V.tmp.set(0, 0, 1), V.K);
    aim(SKP.thigh[i], V.H, V.K); aim(SKP.shin[i], V.K, V.A); SKP.kneeJ[i].position.copy(V.K);
    SKP.boot[i].position.set(s * (stance + kx) - 0.1 * es, 0.1 * ec + ky, 0.03 + tz); SKP.boot[i].rotation.set(pa, -s * plough * 0.3 + kyaw, edge);
    if (sled) { SKP.boot[i].position.set(s * 0.15, 0.25, 0.58); SKP.boot[i].rotation.set(-1.1, 0, 0); }
    if (bike || scoot) { SKP.boot[i].position.set(V.A.x, V.A.y - 0.07, V.A.z + 0.03); SKP.boot[i].rotation.set(0, 0, 0); }
  }
  const th = (sled ? -0.12 - 0.3 * c : wing ? 0.04 : scoot ? 0.32 : bike ? 0.75 + 0.3 * c : sit ? 0.15 : 0.16 + 0.95 * c) + fa * 0.22;
  // Vinkling: hofta legges inn i svingen mens overkroppen holdes nesten loddrett
  V.P.set((SKP.ang || 0) * 0.13, hipY + 0.03, hipZ);
  const ul = SKP.upright || 0;
  V.C.set(-(SKP.ang || 0) * 0.09 + Math.sin(ul) * 0.56 * Math.cos(th), V.P.y + Math.cos(th) * Math.cos(ul) * 0.56, V.P.z + Math.sin(th) * 0.56);
  aim(SKP.torso, V.P, V.C, 1.2);
  // Øvre del av ryggen (fra midt på ryggen til brystet): rett her, men i lufta kan ryggen krumme seg
  V.T.copy(V.P).lerp(V.C, 0.5); aim(SKP.stripe, V.T, V.C, 1.2);
  const ph = th * 0.4;
  // Hodet følger brystet og holdes nesten vannrett selv om kroppen ligger inn i svingen
  SKP.head.position.set(V.C.x, V.C.y + Math.cos(ph) * 0.235, V.C.z + Math.sin(ph) * 0.235);
  SKP.head.rotation.set(Math.max(0, th - 0.9) * -0.6 + (SKP.headPitch || 0), (SKP.look || 0), (SKP.ang || 0) * 0.3);
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    // Motrotasjon: skuldrene vender litt utover i svingen, så overkroppen peker nedover bakken
    V.S.set(V.C.x + s * 0.21, V.C.y - 0.05, V.C.z - s * (SKP.twist || 0) * 0.07);
    const cr = SKP.mode === 'ski' ? SKP.counter || 0 : 0;
    if (cr) { const cc = Math.cos(cr), cs = Math.sin(cr), dx = V.S.x - V.C.x, dz = V.S.z - V.C.z; V.S.x = V.C.x + dx * cc + dz * cs; V.S.z = V.C.z - dx * cs + dz * cc; }
    const pl = SKP.plant2 ? Math.max(SKP.plant2[i], i === 0 ? plant : 0) : plant * (i === 0 ? 1 : 0);
    if (SKP.mode === 'ski' && !sit) {
      // Armene på ski: i rolig kjøring henger de rett ned fra skuldrene. I svinger i fart (carving, skrens) kommer hendene
      // opp foran brystet, mer jo krappere svingen er. Den indre hånda ligger litt høyere og lenger fram (holder skuldrene
      // vannrett og er klar til stavtaket), den ytre litt lavere og ut. I hukk er hendene helt inn foran brystet.
      const ak = SKP.armK || 0, at = SKP.armTurn || 0, inn = at * s > 0 ? Math.abs(at) : 0, out = at * s < 0 ? Math.abs(at) : 0, tk = smooth(0.62, 1, c);
      let wx = lerp(V.S.x + s * 0.06, V.C.x + s * (0.25 + 0.05 * out), ak), wy = lerp(V.S.y - 0.555, V.C.y - 0.24 + 0.08 * inn - 0.04 * out, ak), wz = lerp(V.S.z + 0.05, V.C.z + 0.33 + 0.08 * inn, ak);
      wx = lerp(wx, V.C.x + s * 0.15, tk); wy = lerp(wy, V.C.y - 0.2, tk); wz = lerp(wz, V.C.z + 0.42, tk);
      V.W.set(wx + s * 0.04 * pl, wy + pl * 0.16, wz + pl * 0.26);
    } else V.W.set(V.C.x + lerp(s * 0.31, s * 0.15, c) + s * 0.04 * pl, V.C.y + lerp(-0.52, -0.2, c) + pl * 0.16, V.C.z + lerp(0.12, 0.42, c) + pl * 0.26);
    // Armene ut for balanse (i lufta med åpen kropp, eller når du vakler etter en landing)
    const ao = SKP.armOut || 0; if (ao) { V.W.x += s * 0.3 * ao; V.W.y += 0.14 * ao; V.W.z -= 0.08 * ao; }
    // Satsen: armene bak og ned før en backflip, opp og fram før en frontflip
    const as = SKP.armSet || 0;
    if (as > 0.02) V.W.lerp(V.tmp.set(s * 0.3, V.P.y + 0.04, V.P.z - 0.3), Math.min(1, as));
    else if (as < -0.02) V.W.lerp(V.tmp.set(s * 0.24, V.C.y + 0.3, V.C.z + 0.16), Math.min(1, -as));
    // Dyp carving: hånda på innsiden streifer snøen
    const dg = SKP.drag; if (dg && dg.k > 0.01 && dg.side === i) { V.W.x += s * 0.16 * dg.k; V.W.y = lerp(V.W.y, 0.32, dg.k); V.W.z = lerp(V.W.z, 0.18, dg.k); }
    // Hendene følger overkroppen (85 % av motrotasjonen), så de holdes foran brystet nedover bakken
    if (cr) { const a2 = cr * 0.85, c2 = Math.cos(a2), s2 = Math.sin(a2), dx = V.W.x - V.C.x, dz = V.W.z - V.C.z; V.W.x = V.C.x + dx * c2 + dz * s2; V.W.z = V.C.z - dx * s2 + dz * c2; }
    // Dobbeltak: hendene høyt foran når stavene settes, ned og bak forbi hoftene i skyvet, så svinges armene fram igjen
    const L = SKP.poleLen || 1.13;
    if (pole >= 0) {
      let k = 0; while (k < POLE_KEYS.length - 2 && pole > POLE_KEYS[k + 1][0]) k++;
      const a = POLE_KEYS[k], b = POLE_KEYS[k + 1], t = smooth(a[0], b[0], pole);
      const hy = q => q[1] == null ? V.C.y - 0.25 : 0.03 + q[1] * L;
      V.W.set(s * 0.27, lerp(hy(a), hy(b), t), V.C.z + lerp(a[2], b[2], t));
      // Armene rekker ikke lenger enn de er lange
      V.tmp.subVectors(V.W, V.S); const r = V.tmp.length(); if (r > 0.58) V.W.copy(V.S).addScaledVector(V.tmp, 0.58 / r);
    }
    ik(V.S, V.W, 0.3, 0.3, V.tmp.set(s, -0.6, -0.5), V.E);
    aim(SKP.upper[i], V.S, V.E); aim(SKP.fore[i], V.E, V.W); SKP.elbowJ[i].position.copy(V.E);
    SKP.hand[i].position.copy(V.W);
    // Stav: ned og bak i vanlig stilling, inn under armen i hukk, fram ved stavtak
    { const hang = SKP.mode === 'ski' && !sit ? (1 - (SKP.armK || 0)) * (1 - smooth(0.62, 1, c)) : 0;
      poleTo(V.W, L, s * lerp(0.08, 0.1, c), lerp(lerp(-1.05, 0.12, c), -0.62, hang), lerp(lerp(-0.42, -1.1, c), -0.86, hang), V.pole); }
    // Stavtak: spissen settes i snøen litt ut til siden og foran støvelen, og blir liggende bak mens du kjører forbi
    if (pl > 0) poleTo(V.W, L, s * 0.2, -1, lerp(-0.5, 0.38, pl), V.pole);
    if (pole >= 0) {
      if (pole >= 0.07 && pole <= 0.5) poleTo(V.W, L, s * 0.06, -1, 0, V.pole);
      else {
        // I lufta svinger staven fram med armen, fra skrått bak til nesten loddrett rett før den settes ned
        const ang = pole > 0.5 ? lerp(1.17, 0.37, smooth(0.5, 1, pole)) : 0.37;
        V.pole.set(V.W.x + s * 0.06, Math.max(0.06, V.W.y - Math.cos(ang) * L), V.W.z - Math.sin(ang) * L);
      }
    }
    poleAim(i, V.W, V.pole, pl > 0 || (pole >= 0.07 && pole <= 0.5));
    SKP.pole[i].visible = SKP.basket[i].visible = !SKP.noPoles;
  }
}

// Kjørestil på alpinski, regnet ut hver ramme før poseSkier: vinkling og motrotasjon i svingene, stavtak når du skifter sving,
// og hvor mye skiene bøyer seg (litt i carvingen, mye når du lander, så fjærer de tilbake)
function skierStyle(dt, sp) {
  const P = sk.pose, alp = SKP.mode === 'ski' && sk.ground && !sk.ride && !sk.rail && !sk.jump && sk.crash <= 0;
  const turn = alp && sk.tech !== 'plough' && sk.tech !== 'hockey' && sk.poleP < 0;
  P.ang = lerp(P.ang || 0, turn ? sk.steer * clamp((sp - 3) / 11, 0, 1) : 0, 1 - Math.exp(-6 * dt));
  SKP.ang = P.ang; SKP.twist = -P.ang * 0.9;
  // Overkroppen vender mot fallinjen mens beina svinger under den: brystet vris −0,6 × vinkelen mellom skiene og fallinjen
  // (høyst ±35°), og hodet ser enda lenger inn i svingen. Bare i fart i bakken, og ikke når du kjører nesten rett oppover.
  let cT = 0;
  if (alp && sp > 3) {
    const g = gradAt(sk.pos.x, sk.pos.z), gl = Math.hypot(g.gx, g.gz);
    if (gl > 0.04) { let rel = sk.psi - Math.atan2(-g.gx, -g.gz); rel = Math.atan2(Math.sin(rel), Math.cos(rel)); if (Math.abs(rel) < 2.1) cT = clamp(-0.6 * rel, -0.6, 0.6) * smooth(0.04, 0.12, gl) * clamp((sp - 3) / 6, 0, 1); }
  }
  P.counter = lerp(P.counter || 0, cT, 1 - Math.exp(-4 * dt)); SKP.counter = P.counter;
  SKP.look = clamp(P.counter * 0.9 + sk.steer * 0.3, -0.75, 0.75);
  P.edge = lerp(P.edge || 0, turn ? P.lean * (sk.tech === 'carve' ? 0.55 : 0.25) : 0, 1 - Math.exp(-8 * dt));
  // Stavtaket kommer på innsiden av den nye svingen
  if (!P.plantT) P.plantT = [9, 9];
  const sg = Math.abs(sk.steer) > 0.35 ? Math.sign(sk.steer) : 0;
  if (turn && sg && sg !== P.lastSg && sp > 6 && !sk.tuck) P.plantT[sg > 0 ? 0 : 1] = 0;
  if (sg) P.lastSg = sg;
  SKP.plant2 = SKP.plant2 || [0, 0];
  for (let i = 0; i < 2; i++) { const t = P.plantT[i] += dt; SKP.plant2[i] = t < 0.12 ? t / 0.12 : t < 0.27 ? 1 : Math.max(0, 1 - (t - 0.27) / 0.3); }
  // Bøy: en fjær mot målet, og landingen gir et dytt nedover som får skiene til å svikte
  const fT = !sk.ground ? -0.005 : alp ? 0.004 + Math.abs(P.ang) * 0.02 + (sk.tech === 'hockey' ? 0.012 : 0) : 0.004;
  P.flex = P.flex || 0; P.flexV = P.flexV || 0;
  // Landingen tas opp i beina: en fjær med demping. Farten rett inn i bakken avgjør hvor dypt du synker (en landing
  // på flatt slår hardere enn en i et bratt unnarenn), og kroppen fjærer litt opp igjen etterpå før den finner ro.
  P.ab = P.ab || 0; P.abV = P.abV || 0;
  // Mykere fjær enn før (stivhet 45, nesten kritisk demping): et hardt nedslag tar kroppen dypt ned i en halv
  // sekund, et lite et knapt merkes. Som en ekte landing, der knærne tar imot og kroppen reiser seg rolig igjen.
  // Store hopp (big: 0 til 1 etter lufttida): beina tar imot et langt fall, så kroppen går dypere ned, nesten i sittende
  // stilling, og reiser seg roligere igjen over et sekund (mykere fjær). Det glir tilbake til vanlig fjær etterpå.
  if (sk.landKick) { const k = Math.min(sk.landKick, 16); P.big = Math.max(sk.landBig || 0, sk.rail ? 0 : P.big || 0); P.camKick = (P.camKick || 0) + k; P.flexV += Math.min(k, 14) * 0.07; P.abV += k * 0.85 + 3.5 * P.big; sk.landKick = 0; sk.landBig = 0; }
  const big = P.big || 0; P.big = Math.max(0, big - dt * 0.7);
  P.abV += (-P.ab * lerp(45, 20, big) - P.abV * lerp(10, 7.5, big)) * dt; P.ab = clamp(P.ab + P.abV * dt, sk.rail ? -0.16 : -0.08, lerp(0.7, 0.98, big));
  if (!sk.ground) P.ab = P.abV = P.big = 0;
  P.flexV += ((fT - P.flex) * 170 - P.flexV * 11) * dt; P.flex = clamp(P.flex + P.flexV * dt, -0.02, 0.075);
}

// Grep i lufta. Hver hånd: [hånd (0 venstre, 1 høyre), hvilken ski (1 venstre, -1 høyre, 0 midt på brettet), hvor langt fram (m)].
// legs: tuck (knærne opp), half (beinet fram mot hånda), out (beina strakt fram), cross (skiene i kryss). pitch/yaw: hvordan skiene vippes.
// inner: hånda tar innerkanten. lg: egen stilling for beinet med skia du tar tak i. cross: skiene i kryss (X) mens du holder
// grepet, som i en cross mute. val: vanskelighet.
const GRABS = {
  ski: {
    mute: { name: 'Mute', hands: [[1, 1, 0.34]], cross: 0.6, val: 1 },
    safety: { name: 'Safety', hands: [[0, 1, 0.02]], val: 1 },
    japan: { name: 'Japan', hands: [[0, -1, 0.26]], yaw: 0.2, inner: true, lg: { th: 1.15, kn: 2.5, ab: -0.16, yaw: -0.3 }, val: 1.2 },
    tail: { name: 'Tail', hands: [[1, -1, -0.44]], pitch: 0.12, val: 1 },
    nose: { name: 'Nose', hands: [[0, 1, 0.62]], pitch: -0.2, legs: 'half', val: 1.15 },
    truck: { name: 'Truck driver', hands: [[0, 1, 0.3], [1, -1, 0.3]], val: 1.4 },
    critical: { name: 'Critical', hands: [[1, 1, -0.24]], pitch: 0.12, val: 1.3 },
    stale: { name: 'Stalefish', hands: [[1, -1, -0.2]], pitch: 0.1, inner: true, val: 1.3 },
    seaman: { name: 'Screamin’ seaman', hands: [[0, 1, 0.7], [1, -1, 0.7]], legs: 'out', pitch: -0.35, val: 1.5 },
    octo: { name: 'Octograb', hands: [[0, -1, 0.3], [1, 1, 0.3]], val: 1.45 },
    iron: { name: 'Iron cross', hands: [[1, -1, -0.36]], legs: 'cross', pitch: 0.2, val: 1.6 },
    djapan: { name: 'Double japan', hands: [[0, -1, 0.26], [1, 1, 0.26]], yaw: 0.28, inner: true, val: 1.45 },
    blunt: { name: 'Blunt', hands: [[0, 1, -0.5]], pitch: 0.3, val: 1.25 },
    seatbelt: { name: 'Seat belt', hands: [[0, -1, -0.42]], pitch: 0.22, val: 1.35 },
  },
  board: {
    melon: { name: 'Melon', hands: [[0, 0.06, -0.14]], val: 1 },
    nose: { name: 'Nose', hands: [[0, 0.5, 0]], val: 1.1 },
    method: { name: 'Method', hands: [[0, 0.12, -0.14]], val: 1.2 },
    indy: { name: 'Indy', hands: [[1, -0.06, 0.14]], val: 1 },
    tail: { name: 'Tail', hands: [[1, -0.5, 0]], val: 1.1 },
    stale: { name: 'Stalefish', hands: [[1, 0.1, -0.16]], val: 1.3 },
  },
};
// Hvilket grep: Shift sammen med retningstastene. Uten retning velges grepet etter hvordan du roterer.
function grabSelect(board, w, s, a, d, flipV, spinV, q) {
  if (!board && q) return a || d ? 'seatbelt' : 'blunt';
  if (!board && a && d) return 'djapan';
  if (board) return w ? 'nose' : s ? (a || d ? 'stale' : 'tail') : a ? 'method' : d ? 'indy' : flipV > 1 || Math.abs(spinV) > 1 ? 'method' : 'melon';
  if (w && s) return 'truck';
  if (s && a) return 'critical';
  if (s && d) return 'stale';
  if (w && a) return 'seaman';
  if (w && d) return 'octo';
  if (w) return 'nose'; if (s) return 'tail'; if (a) return 'japan'; if (d) return 'safety';
  return flipV > 1 ? 'mute' : flipV < -1 ? 'safety' : Math.abs(spinV) > 1 ? 'japan' : 'mute';
}
// Snowboard i lufta etter poseSkier: beina trekkes opp og hendene tar tak i brettet. Uten grab legges brettet tilbake.
// (Ski i lufta har sin egen positur, airPose.)
// Grepet glir inn og ut med fjær (knærne trekkes litt forbi før de legger seg), i stedet for å smette rett i stilling.
function poseGrab(g, dt = 1 / 60) {
  const board = SKP.mode === 'board', BA = SKP.bAir || (SKP.bAir = { gk: 0, gkV: 0, id: null }), sdt = Math.min(dt, 1 / 30);
  if (g && board) BA.id = g.id;
  if (!board) { BA.gk = BA.gkV = 0; } else { BA.gkV += (((g ? 1 : 0) - BA.gk) * 196 - BA.gkV * 17) * sdt; BA.gk = clamp(BA.gk + BA.gkV * sdt, 0, 1.15); }
  const w = BA.gk, wc = Math.min(1, w);
  if (SKP.board) SKP.board.position.y = -0.95 + 0.3 * w;
  if (!board || w < 0.005 || !BA.id) return;
  const V = SKP.v, G = GRABS.board[BA.id] || GRABS.board.melon, st = 0.26, lift = 0.3 * w, fz = 0.04 * wc;
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    V.A.set(s * st, 0.17 + lift, 0.02 + fz); V.H.copy(SKP.thigh[i].position).lerp(V.T.set(s * 0.1, 0.58, -0.2), wc);
    ik(V.H, V.A, 0.46, 0.45, V.tmp.set(0, 0, 1), V.K); aim(SKP.thigh[i], V.H, V.K); aim(SKP.shin[i], V.K, V.A); SKP.kneeJ[i].position.copy(V.K);
    SKP.boot[i].position.set(s * st, 0.1 + lift, 0.03 + fz); SKP.boot[i].rotation.set(0, 0, 0);
  }
  const L = SKP.poleLen || 1.13;
  for (const [hd, gx, gz] of G.hands) {
    const s = hd ? -1 : 1;
    V.S.set(s * 0.21, V.C.y - 0.05, V.C.z);
    V.W.copy(SKP.hand[hd].position).lerp(V.T.set(gx, lift + 0.1, gz + fz), wc);
    // Armene rekker ikke lenger enn de er lange
    V.tmp.subVectors(V.W, V.S); const r = V.tmp.length(); if (r > 0.6) V.W.copy(V.S).addScaledVector(V.tmp, 0.6 / r);
    ik(V.S, V.W, 0.3, 0.3, V.tmp.set(s, -0.6, -0.5), V.E);
    aim(SKP.upper[hd], V.S, V.E); aim(SKP.fore[hd], V.E, V.W); SKP.elbowJ[hd].position.copy(V.E); SKP.hand[hd].position.copy(V.W);
    V.pole.set(V.W.x + s * 0.1, V.W.y + 0.1, V.W.z - L); poleAim(hd, V.W, V.pole, false);
  }
}

// Stiltriks med Shift + E i lufta: daffy (Shift + E), spread eagle (+ W), backscratcher (+ S) og twister (+ A/D)
const STYLES = {
  daffy: { name: 'Daffy', val: 1.2 }, eagle: { name: 'Spread eagle', val: 1.15 }, scratch: { name: 'Backscratcher', val: 1.3 }, twister: { name: 'Twister', val: 1.25 },
};
const styleSelect = (w, s, a, d) => w ? 'eagle' : s ? 'scratch' : a || d ? 'twister' : 'daffy';
/* ---------- Kroppen i lufta på ski ---------- */
// Slik frikjørere faktisk ser ut i lufta: skistøvelen holder leggen i fast vinkel mot skia, så skia følger alltid leggen.
// Beina regnes fra hofta som ekte ledd (hofte og kne). I grabs og skruer trekkes knærne opp mot brystet i stedet for at kroppen
// synker ned mot skiene, ryggen krummer seg, og skia dras opp mot hånda som tar tak. Overkroppen leder skruen og hodet ser
// i skruretningen. Mot landingen strekkes beina ut igjen. Overgangene til og fra bakken glir over i hverandre.
const BOOT_LEAN = 0.3, ARM_R = 0.6;
const _aw = { f: new THREE.Vector3(), d: new THREE.Vector3(), u: new THREE.Vector3(), v: new THREE.Vector3(), x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3(),
  X: new THREE.Vector3(), F: new THREE.Vector3(), Du: new THREE.Vector3(), Dl: new THREE.Vector3(), Dn: new THREE.Vector3(), P: new THREE.Vector3(), M: new THREE.Vector3(), C: new THREE.Vector3(),
  T: new THREE.Vector3(), E: new THREE.Vector3(), t: new THREE.Vector3(), g: new THREE.Vector3(), q: new THREE.Quaternion(), m4: new THREE.Matrix4(), e: new THREE.Euler(),
  H: [0, 1].map(() => new THREE.Vector3()), K: [0, 1].map(() => new THREE.Vector3()), A: [0, 1].map(() => new THREE.Vector3()),
  S: [0, 1].map(() => new THREE.Vector3()), W: [0, 1].map(() => new THREE.Vector3()), fw: [0, 1].map(() => new THREE.Vector3()), lat: [0, 1].map(() => new THREE.Vector3()) };
// Parametrene som glir mot målet hver ramme
const AP_KEYS = ['lean', 'curl', 'tw', 'roll', 'hipY', 'hipZ', 'th0', 'kn0', 'ab0', 'yaw0', 'th1', 'kn1', 'ab1', 'yaw1', 'ly', 'spot', 'nod'];
const AP_LEG = new Set(['th0', 'kn0', 'th1', 'kn1']);
const AP_REST = { lean: 0.5, curl: 0.14, tw: 0, roll: 0, hipY: 0.96, hipZ: -0.05, th0: 0.72, kn0: 0.98, ab0: 0.03, yaw0: 0, th1: 0.72, kn1: 0.98, ab1: 0.03, yaw1: 0, ly: 0, spot: 0, nod: 0 };
// Hver parameter er en fjær med litt for lite demping, som muskler og ledd: kroppen går litt forbi målet og svinger
// tilbake (overshoot og follow-through), i stedet for å gli stivt dit. [stivhet (rad/s), demping (1 = ingen overshoot)]
// Overkroppen er tyngre og tregere, beina raskere, hodet raskt og nesten uten svai.
const AP_SPRING = { lean: [10, 0.6], curl: [10, 0.6], tw: [11, 0.55], roll: [10, 0.6], hipY: [12, 0.7], hipZ: [12, 0.7], th0: [14, 0.58], kn0: [15, 0.58], ab0: [13, 0.6], yaw0: [13, 0.6],
  th1: [13.2, 0.58], kn1: [14.4, 0.58], ab1: [13, 0.6], yaw1: [13, 0.6], ly: [11, 0.6], spot: [16, 0.8], nod: [14, 0.75] };
// Ett bein fra hofta: th løfter låret fram (0 rett ned), kn bøyer kneet, ab fører beinet ut til siden, yaw vender tuppen utover, ly vrir begge beina samme vei
function airLeg(i, th, kn, ab, yaw, ly) {
  const s = i ? -1 : 1, W = _aw, a = s * yaw + ly, H = W.H[i];
  const f = W.fw[i].set(Math.sin(a), 0, Math.cos(a)), d = W.d.set(s * Math.sin(ab), -Math.cos(ab), 0);
  d.addScaledVector(f, -d.dot(f)).normalize();
  W.lat[i].crossVectors(W.t.copy(d).negate(), f).normalize();
  W.K[i].copy(H).addScaledVector(f, 0.46 * Math.sin(th)).addScaledVector(d, 0.46 * Math.cos(th));
  const ph = kn - th;
  W.A[i].copy(W.K[i]).addScaledVector(f, -0.45 * Math.sin(ph)).addScaledVector(d, 0.45 * Math.cos(ph));
}
// Skia og støvelen sitter fast på leggen: skiens opp-retning er leggen vippet bakover med støvelens framlent
function airSki(i) {
  const W = _aw, u = W.u.subVectors(W.K[i], W.A[i]).normalize(), v = W.v.crossVectors(W.lat[i], u).normalize();
  const cl = Math.cos(BOOT_LEAN), sl = Math.sin(BOOT_LEAN);
  W.y.copy(u).multiplyScalar(cl).addScaledVector(v, -sl); W.z.copy(u).multiplyScalar(sl).addScaledVector(v, cl); W.x.crossVectors(W.y, W.z).normalize();
  W.m4.makeBasis(W.x, W.y, W.z);
  const ski = SKP.ski[i], boot = SKP.boot[i];
  ski.quaternion.setFromRotationMatrix(W.m4); ski.position.copy(W.A[i]).addScaledVector(W.y, -0.17).addScaledVector(W.z, -0.02);
  boot.quaternion.copy(ski.quaternion); boot.position.copy(ski.position).addScaledVector(W.y, 0.1).addScaledVector(W.z, 0.03);
}
// Beinet på nytt med ankelen et annet sted (når skia dras mot hånda): kneet bøyes i samme plan som før
function airLegTo(i) {
  const W = _aw, H = W.H[i], A = W.A[i];
  const pole = W.t.subVectors(W.K[i], W.v.copy(H).lerp(A, 0.5));
  ik(H, A, 0.46, 0.45, pole, W.K[i]);
}
// Overkroppen: bekkenet lener fram (lean), ryggen krummer seg (curl), brystet vris mot beina (tw) og legges litt på siden (roll)
function airTorso(p) {
  const W = _aw;
  W.P.set(0, p.hipY + 0.03, p.hipZ);
  W.Dl.set(0, Math.cos(p.lean), Math.sin(p.lean));
  W.M.copy(W.P).addScaledVector(W.Dl, 0.28);
  W.Du.set(0, Math.cos(p.lean + p.curl), Math.sin(p.lean + p.curl)).applyAxisAngle(W.t.set(0, 0, 1), -p.roll).normalize();
  W.C.copy(W.M).addScaledVector(W.Du, 0.28);
  W.X.set(1, 0, 0).addScaledVector(W.Du, -W.Du.x).normalize().applyAxisAngle(W.Du, p.tw);
  W.F.crossVectors(W.X, W.Du).normalize();
  for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; W.S[i].copy(W.C).addScaledVector(W.X, s * 0.21).addScaledVector(W.Du, -0.05); W.H[i].set(s * 0.1, p.hipY, p.hipZ); }
}
// Armen fra skulderen til hånda, med albuen ut og litt bak, og staven bakover langs kroppen
function airArm(i, poleDir) {
  const W = _aw, s = i ? -1 : 1, S = W.S[i], H = W.W[i];
  W.t.subVectors(H, S); const r = W.t.length(); if (r > ARM_R) H.copy(S).addScaledVector(W.t, ARM_R / r);
  W.v.copy(W.X).multiplyScalar(s).addScaledVector(W.Du, -0.6).addScaledVector(W.F, -0.5);
  ik(S, H, 0.3, 0.3, W.v, W.E);
  aim(SKP.upper[i], S, W.E); aim(SKP.fore[i], W.E, H); SKP.elbowJ[i].position.copy(W.E); SKP.hand[i].position.copy(H);
  const L = SKP.poleLen || 1.13; poleDir.normalize();
  const V = SKP.v; V.pole.copy(H).addScaledVector(poleDir, L); poleAim(i, H, V.pole, false);
}
// Målet for kroppen nå: rolig i lufta, kompakt i skruer og saltoer, egne stillinger for grabs og stiltriks
function airTarget(o) {
  const p = Object.assign({}, AP_REST), tk = o.tk;
  // Åpen (tk 0): atletisk og klar for landingen, med knærne halvveis bøyd, brystet fram over knærne og hofta høyt, ikke
  // sittende på en stol. Kompakt (tk 1): knærne opp mot brystet, ryggen rundere, hofta litt bak.
  // Hofta flyttes opp når beina strekkes, så støvlene blir der de var. Skiene ligger litt tupp opp i rolig luft.
  p.lean = lerp(0.5, 0.6, tk); p.curl = lerp(0.14, 0.34, tk); p.hipY = lerp(0.96, 0.84, tk); p.hipZ = lerp(-0.05, -0.09, tk);
  p.th0 = p.th1 = lerp(0.72, 1.65, tk); p.kn0 = p.kn1 = p.th0 + BOOT_LEAN + lerp(-0.04, 0.05, tk); p.ab0 = p.ab1 = lerp(0.03, 0.07, tk);
  // Overkroppen leder skruen, hodet ser dit du skal
  // Skuldrene leder skruen tydelig (rundt 30 grader foran hofta i full fart), og hofta og skiene følger etter
  p.tw = o.spinK * 0.5; p.spot = o.spot != null ? o.spot : o.spinK * 0.6; p.nod = o.nod || 0;
  // Ingen holder beina helt likt: det ene kneet litt mer bøyd og litt mer ut, forskjellig fra hopp til hopp
  const as = (o.asym || 0) * (1 - 0.5 * tk);
  p.th0 += 0.08 * as; p.th1 -= 0.06 * as; p.kn0 += 0.06 * as; p.kn1 -= 0.03 * as; p.ab0 += 0.03 * Math.max(0, as); p.ab1 += 0.03 * Math.max(0, -as); p.yaw0 += 0.05 * as; p.yaw1 -= 0.03 * as;
  const G = o.grab, st = o.style;
  if (G) {
    // Tweak: jo lenger du holder grepet, jo mer vrir du det til (skia dras lenger, kroppen vris og legges på siden)
    const tw2 = o.tweak || 0, legs = G.legs || 'tuck', pitch = (G.pitch ?? -0.05) * (1 + 1.35 * tw2) + (G.pitch ? 0 : -0.1 * tw2);
    p.lean = 0.72 + 0.12 * tw2; p.curl = 0.48 + 0.09 * tw2; p.hipY = 0.84; p.hipZ = -0.1;
    let th = 1.85, kn = th + pitch + BOOT_LEAN, ab = 0.08 + 0.09 * tw2, yaw = (G.yaw || 0) * (1 + 1.25 * tw2);
    if (legs === 'half') { th = 1.35; kn = th + pitch + BOOT_LEAN; p.lean = 0.62; p.curl = 0.4; }
    if (legs === 'out') { th = 1.3; kn = 0.32; p.lean = 0.78; p.curl = 0.42; }
    if (legs === 'cross') { th = 1.6; kn = th + pitch + BOOT_LEAN; ab = -0.1; yaw = -0.62; }
    p.th0 = p.th1 = th; p.kn0 = p.kn1 = kn; p.ab0 = p.ab1 = ab; p.yaw0 = p.yaw1 = yaw;
    // Kryss (mute): tuppene legges over hverandre, mer jo lenger du holder grepet. Skia du tar tak i ligger øverst.
    if (G.cross) { const c = G.cross * (0.4 + 0.6 * tw2), i = G.hands[0][1] > 0 ? 0 : 1; p.yaw0 = p.yaw1 = yaw - c; p.ab0 = p.ab1 = ab - 0.12 * c; p['th' + i] += 0.22 * c; }
    // Japan og lignende: beinet med skia du tar tak i får sin egen stilling (kneet ned, skia dratt opp bak)
    if (G.lg) { const i = G.hands[0][1] > 0 ? 0 : 1; p['th' + i] = G.lg.th - 0.1 * tw2; p['kn' + i] = G.lg.kn + 0.2 * tw2; p['ab' + i] = G.lg.ab * (1 + 0.6 * tw2); p['yaw' + i] = G.lg.yaw * (1 + 0.9 * tw2); }
    // Overkroppen vris mot hånda som tar tak: fram mot tuppen, bak mot halen
    let tw = 0, side = 0;
    for (const [hd, sd, gz] of G.hands) { tw += (hd ? -1 : 1) * clamp((0.05 - gz) * 0.7, -0.4, 0.4); side += sd; }
    p.tw = tw * (1 + 0.95 * tw2) + o.spinK * 0.2; p.roll = 0.3 * tw2 * Math.sign(side || 1);
  } else if (st) {
    const id = st;
    p.spot = 0; p.tw = 0;
    if (id === 'daffy') { p.lean = 0.1; p.curl = 0.04; p.th0 = 0.82; p.kn0 = 0.18; p.th1 = -0.45; p.kn1 = 0.55; p.ab0 = p.ab1 = 0.03; }
    else if (id === 'eagle') { p.lean = 0.04; p.curl = 0.02; p.th0 = p.th1 = 0.35; p.kn0 = p.kn1 = 0.62; p.ab0 = p.ab1 = 0.5; p.yaw0 = p.yaw1 = 0.4; }
    else if (id === 'scratch') { p.lean = -0.08; p.curl = -0.06; p.th0 = p.th1 = -0.12; p.kn0 = p.kn1 = 1.95; p.ab0 = p.ab1 = 0.07; }
    else if (id === 'twister') { p.lean = 0.3; p.curl = 0.1; p.th0 = p.th1 = 1.05; p.kn0 = p.kn1 = 1.4; p.ly = 0.95 * (o.twSide || 1); p.tw = -0.4 * (o.twSide || 1); }
  }
  return p;
}
// Grepet: hånda til et punkt på skia (ytterkanten, eller innerkanten for japan), og skia dras mot hånda hvis armen ikke rekker
function airGrabPoint(G, h, out) {
  const [hd, sd, gz] = h, i = sd > 0 ? 0 : 1, ski = SKP.ski[i], edge = (G.inner ? -1 : 1) * (i ? -1 : 1) * 0.06;
  return out.set(edge, 0.04, gz).applyQuaternion(ski.quaternion).add(ski.position);
}
function airPose(dt, inAir) {
  const W = _aw, V = SKP.v;
  // Først husker vi bakkeposituren, så legges lufta over og blandes inn med SKP.aw
  const nodes = SKP._an || (SKP._an = [...SKP.ski, ...SKP.thigh, ...SKP.shin, ...SKP.kneeJ, ...SKP.boot, ...SKP.upper, ...SKP.fore, ...SKP.elbowJ, ...SKP.hand, ...SKP.pole, ...SKP.basket, SKP.torso, SKP.stripe, SKP.head]);
  const buf = SKP._ab || (SKP._ab = new Float32Array(nodes.length * 10));
  nodes.forEach((m, k) => { m.position.toArray(buf, k * 10); m.quaternion.toArray(buf, k * 10 + 3); m.scale.toArray(buf, k * 10 + 7); });
  // Hva kroppen skal gjøre nå
  const A = SKP.air || (SKP.air = { p: Object.assign({}, AP_REST), gk: 0, gid: null, sk: 0, sid: null, tk: 0, twSide: 1 });
  const g = inAir && sk.grab && !sk.grab.rel ? sk.grab.id : null, st = inAir && sk.style && !sk.style.rel && !g ? sk.style.id : null;
  // Nytt hopp: en ny, litt skjev beinstilling (fast for hvert hopp, så reprisen blir lik)
  if (inAir && !A.wasAir) { const h = Math.sin(sk.pos.x * 12.9898 + sk.pos.z * 78.233) * 43758.5453; A.asym = (h - Math.floor(h)) * 2 - 1; }
  A.wasAir = inAir;
  if (g) A.gid = g; if (st) { if (st !== A.sid) A.twSide = (keys.has('KeyD') || keys.has('ArrowRight')) ? -1 : 1; A.sid = st; }
  const k = r => 1 - Math.exp(-r * dt);
  A.twk = lerp(A.twk || 0, g ? smooth(0.22, 0.95, sk.grab.t) : 0, k(g ? 6 : 9));
  A.gk = lerp(A.gk, g ? 1 : 0, k(g ? 11 : 8)); A.sk = lerp(A.sk, st ? 1 : 0, k(st ? 10 : 8));
  const AL = sk.airL, rotL = !!AL && (Math.abs(AL.f) > 0.3 || Math.abs(AL.s) > 0.3), tl = inAir ? airLeft() : 0;
  // Mot landingen åpner kroppen seg: beina strekkes og skiene legges fram mot bakken
  const land = inAir ? smooth(0.16, 0.5, tl) : 0;
  // Sammentrukket etter rotasjonsmomentet: tett når du holder knappen, åpnere når kroppen bremser mot landingen
  // Strak med armene ut (ext) når kroppen må rotere roligere enn åpen kropp: lengre kropp, større treghetsmoment
  let tkT = rotL ? Math.max(-0.2, 0.3 + 0.62 * AL.tuck - 0.35 * (AL.ext || 0)) : 0.22;
  if (sk.off) tkT = Math.max(tkT, 0.6);
  A.tk = lerp(A.tk, tkT * land, k(inAir ? 7 : 12));
  const spinK = inAir ? clamp(sk.spinV / 6, -1, 1) * land : 0;
  // Kastet: den første tredjedelen av et sekund etter en sats strekker kroppen seg og armene kastes med rotasjonen
  // (opp og bak i en backflip, ned og fram i en frontflip), før den trekker seg sammen. Hodet leder: bakover i en
  // backflip for å finne landingen, ned mot brystet i en frontflip.
  // Uten triks strekker kroppen seg også litt i satsen (beina skyver fra, armene fram), så hoppet har et fraspark
  const pop = inAir ? 0.5 * (1 - smooth(0.04, 0.3, sk.air)) : 0;
  const thr = Math.max(pop, inAir && AL && AL.set ? AL.set * (1 - smooth(0.04, 0.36, sk.air)) : 0), fdir = AL && Math.abs(AL.f) > 0.3 ? Math.sign(AL.f) : 0, sdir = AL && Math.abs(AL.s) > 0.3 ? Math.sign(AL.s) : 0;
  A.thr = thr; A.fdir = fdir; A.sdir = sdir;
  const tkE = A.tk * (1 - 0.75 * thr);
  const flipK = inAir ? clamp(sk.flipV / 5.5, -1, 1) * land : 0;
  const GR = GRABS.ski, G = A.gid && GR[A.gid] ? GR[A.gid] : null;
  const nodAll = (SKP.headPitch || 0) - 0.3 * flipK - 0.45 * thr * fdir;
  // Hodet leder skruen og finner landingen før kroppen: det ligger foran rotasjonen, og de siste gradene ser det
  // allerede dit du skal lande (spotting)
  let spot = null;
  if (inAir && Math.abs(sk.spinV) > 0.8) { const d = Math.sign(sk.spinV), a = Math.abs(sk.spin), rem = Math.ceil(a / Math.PI - 0.03) * Math.PI - a; spot = d * Math.min(rem, 0.95) * land; }
  const base = airTarget({ tk: tkE, spinK, nod: nodAll, spot, asym: A.asym || 0 });
  base.lean -= 0.3 * thr * fdir; base.tw += 0.25 * thr * sdir;
  for (const key of AP_KEYS) if (!Number.isFinite(A.p[key])) A.p[key] = AP_REST[key];
  const nod = nodAll, tg = G ? airTarget({ tk: 1, spinK, nod, spot, grab: G, tweak: A.twk }) : null, ts = A.sid ? airTarget({ tk: tkE, spinK, nod, spot, style: A.sid, twSide: A.twSide }) : null;
  const p = A.p, pv = A.pv || (A.pv = {}), sdt = Math.min(dt, 1 / 30);
  // Skiene følger banen (sk.airPitch i skiBody), men overkroppen holder seg nærmere loddrett: tuppene opp etter kanten
  // gir ikke bakoverlent kropp, og ned mot landingen står du omtrent vinkelrett på bakken. Med tuppene opp er beina også
  // strakere (lår og legg like mye, så skia ligger likt mot leggen), så du ikke ser ut som du sitter bak skiene.
  const pc = inAir ? clamp(sk.airPitch || 0, -0.8, 0.8) : 0, pUp = 0.5 * Math.min(0, pc);
  for (const key of AP_KEYS) {
    let v = base[key];
    if (tg) v = lerp(v, tg[key], A.gk * land + A.gk * (1 - land) * 0.5);
    if (ts) v = lerp(v, ts[key], A.sk);
    if (key === 'lean') v -= 0.7 * pc; else if (AP_LEG.has(key)) v += pUp;
    const [w, z] = AP_SPRING[key];
    pv[key] = (Number.isFinite(pv[key]) ? pv[key] : 0) + ((v - p[key]) * w * w - (pv[key] || 0) * 2 * z * w) * sdt;
    p[key] += pv[key] * sdt;
  }
  // Kroppen etter parametrene
  airTorso(p);
  airLeg(0, p.th0, p.kn0, p.ab0, p.yaw0, p.ly); airLeg(1, p.th1, p.kn1, p.ab1, p.yaw1, p.ly);
  for (let i = 0; i < 2; i++) airSki(i);
  // Grepet: skia trekkes opp mot hånda, og ryggen bøyes litt mer hvis det trengs
  const gw = G ? A.gk : 0;
  if (G && gw > 0.02) {
    for (let it = 0; it < 3; it++) {
      for (const h of G.hands) {
        const hd = h[0], i = h[1] > 0 ? 0 : 1;
        airGrabPoint(G, h, W.T); W.g.subVectors(W.S[hd], W.T); const d = W.g.length(), ex = d - ARM_R + 0.02;
        if (ex <= 0) continue;
        // Ankelen (og skia med den) mot skulderen, men aldri helt opp i hofta
        const mv = Math.min(ex, 0.3) * gw / (G.hands.length > 1 ? 1.4 : 1);
        for (const j of [0, 1]) {
          const w = j === i ? 1 : G.lg ? 0.2 : 0.65;
          W.A[j].addScaledVector(W.g, mv * w / d);
          W.A[j].y = Math.min(W.A[j].y, W.H[j].y - 0.14);
          airLegTo(j); airSki(j);
        }
      }
    }
  }
  // Leggene og lårene etter leddene
  for (let i = 0; i < 2; i++) { aim(SKP.thigh[i], W.H[i], W.K[i]); aim(SKP.shin[i], W.K[i], W.A[i]); SKP.kneeJ[i].position.copy(W.K[i]); }
  // Overkroppen, ryggen og hodet
  aim(SKP.torso, W.P, W.C, 1.2); aim(SKP.stripe, W.M, W.C, 1.2);
  const lt = p.lean + p.curl;
  W.Dn.set(0, Math.cos(lt * 0.45), Math.sin(lt * 0.45));
  SKP.head.position.copy(W.C).addScaledVector(W.Dn, 0.235);
  W.e.set(0.12 * Math.min(1, lt) + p.nod, p.tw * 1.15 + p.spot, -p.roll * 0.5, 'YXZ'); SKP.head.quaternion.setFromEuler(W.e);
  // Hendene: foran kroppen i rolig luft, nærmere og høyere i skruer, ut til sidene for balanse
  const ao = SKP.armOut || 0, tk = tkE;
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, H = W.W[i];
    // Klar-stilling: albuene litt ut og hendene foran hoftene, litt bredere enn kroppen
    H.copy(W.S[i]).addScaledVector(W.X, s * lerp(0.1, -0.02, tk) + s * 0.3 * ao).addScaledVector(W.Du, lerp(-0.3, -0.28, tk) + 0.14 * ao).addScaledVector(W.F, lerp(0.4, 0.35, tk) - 0.1 * ao);
    // I skruen: armene legges rundt kroppen i rotasjonsretningen (den ytre armen over brystet), tett inntil
    if (spinK) H.addScaledVector(W.X, spinK * 0.2).addScaledVector(W.F, -Math.abs(spinK) * 0.06);
    // Kastet: armene opp og bak (backflip), ned og fram (frontflip), og rundt med skruen
    if (A.thr > 0.01) {
      W.t.copy(W.S[i]).addScaledVector(W.X, s * 0.2 + A.sdir * -0.22).addScaledVector(W.Du, A.fdir > 0 ? 0.42 : A.fdir < 0 ? -0.34 : 0.05).addScaledVector(W.F, A.fdir > 0 ? -0.06 : A.fdir < 0 ? 0.4 : 0.3 - s * A.sdir * 0.16);
      H.lerp(W.t, Math.min(1, A.thr * 1.15));
    }
    // Stiltriks: armene ut og opp
    if (A.sid && A.sk > 0.01) {
      const id = A.sid, up = id === 'eagle' ? 0.3 : id === 'daffy' ? 0.12 : 0.04;
      W.t.copy(W.S[i]).addScaledVector(W.X, s * 0.44).addScaledVector(W.Du, up).addScaledVector(W.F, id === 'daffy' ? s * 0.1 : 0.12);
      H.lerp(W.t, A.sk);
    }
  }
  // Grabs: hånda som tar tak går til skia, den andre ut til siden
  const grabH = [false, false];
  if (G && gw > 0.01) {
    for (const h of G.hands) {
      const hd = h[0]; grabH[hd] = true;
      airGrabPoint(G, h, W.T); W.t.subVectors(W.S[hd], W.T).normalize(); W.T.addScaledVector(W.t, 0.03);
      // Skulderen strekker seg mot grepet
      W.t.subVectors(W.T, W.S[hd]); const d = W.t.length(); if (d > ARM_R) W.S[hd].addScaledVector(W.t, Math.min(0.09, d - ARM_R) / d);
      W.W[hd].lerp(W.T, gw);
    }
    for (let i = 0; i < 2; i++) if (!grabH[i]) { const s = i ? -1 : 1; W.t.copy(W.S[i]).addScaledVector(W.X, s * 0.4).addScaledVector(W.Du, -0.02).addScaledVector(W.F, 0.12); W.W[i].lerp(W.t, gw); }
  }
  // Stavene henger litt etter i skruer (en treg fjær etter skruen), men holdes inntil kroppen: ingen rotorblader
  const swT = inAir ? clamp(sk.spinV / 6, -1.2, 1.2) : 0;
  A.swV = (A.swV || 0) + ((swT - (A.sw || 0)) * 49 - (A.swV || 0) * 7) * sdt; A.sw = (A.sw || 0) + A.swV * sdt;
  const sw = A.sw, aw0 = Math.min(1, Math.abs(sw));
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    // Stavene peker bakover langs skiene og ned (regnet fra beina, ikke overkroppen: lener du deg fram, skal de ikke peke
    // opp bak deg). I skruer glir de bare litt ut og etter.
    W.u.set(s * (0.14 + aw0 * 0.12), (grabH[i] ? -0.35 : -0.62) + aw0 * 0.06, -0.8 + s * sw * 0.18);
    airArm(i, W.u);
  }
  // Bland med bakkeposituren
  const aw = SKP.aw;
  if (aw < 0.999) nodes.forEach((m, k2) => {
    const o = k2 * 10;
    W.t.fromArray(buf, o); m.position.lerpVectors(W.t, m.position, aw);
    W.q.fromArray(buf, o + 3); m.quaternion.copy(W.q.slerp(m.quaternion, aw));
    W.t.fromArray(buf, o + 7); m.scale.lerpVectors(W.t, m.scale, aw);
  });
}

/* ---------- Snøfokk: små snøkorn i lufta langs bakken ---------- */
// Korn som ligger nesten stille i lufta (de driver med vinden) rundt skiløperen. Når du kjører fort, suser de forbi og
// gir fartsfølelse. Mer synlig i vind og mot sola. Ikke på laveste grafikk.
const DRIFT_N = 700, drift = { p: new Float32Array(DRIFT_N * 3), a: new Float32Array(DRIFT_N), pts: null, ok: false };
function initDrift() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(drift.p, 3).setUsage(THREE.DynamicDrawUsage));
  const sz = new Float32Array(DRIFT_N); for (let i = 0; i < DRIFT_N; i++) sz[i] = 0.025 + Math.random() * Math.random() * 0.07;
  g.setAttribute('aS', new THREE.BufferAttribute(sz, 1)); g.setAttribute('aA', new THREE.BufferAttribute(drift.a, 1).setUsage(THREE.DynamicDrawUsage));
  drift.pts = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 600 }, uCol: { value: new THREE.Color(1, 1, 1) }, uK: { value: 0 } },
    vertexShader: `attribute float aS; attribute float aA; varying float vA; uniform float uScale; uniform float uK;
      void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; float d=-mv.z;
        vA=aA*uK*smoothstep(0.6,3.0,d)*(1.0-smoothstep(22.0,34.0,d)); gl_PointSize=clamp(aS*uScale/max(d,0.3),1.0,26.0); }`,
    fragmentShader: `varying float vA; uniform vec3 uCol; void main(){ vec2 c=gl_PointCoord-0.5; float r=length(c); if(r>0.5||vA<0.004) discard; gl_FragColor=vec4(uCol,vA*(1.0-smoothstep(0.1,0.5,r))); }`,
    transparent: true, depthWrite: false,
  }));
  drift.pts.frustumCulled = false; drift.pts.renderOrder = 5; scene.add(drift.pts);
}
function driftSpawn(i, p, fx, fz, ahead) {
  const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 28, x = p.x + Math.cos(a) * r + fx * ahead, z = p.z + Math.sin(a) * r + fz * ahead;
  drift.p[i * 3] = x; drift.p[i * 3 + 1] = hS(x, z) + 0.05 + Math.pow(Math.random(), 1.6) * 1.8; drift.p[i * 3 + 2] = z; drift.a[i] = 0.25 + Math.random() * 0.55;
}
function stepDrift(dt) {
  if (!drift.pts) initDrift();
  const on = mode === 'ski' && gfxLevel !== 'low' && sk.model && sk.model.visible, p = sk.pos;
  drift.pts.visible = on; if (!on) { drift.ok = false; return; }
  const sp = sk.vel.length(), T = G && G.today, wind = T ? (T.weather.wind || 0) : 0, wd = T ? (T.weather.windDir || 0) : 0;
  const fx = sp > 1 ? sk.vel.x / sp : Math.sin(sk.psi), fz = sp > 1 ? sk.vel.z / sp : Math.cos(sk.psi);
  if (!drift.ok) { for (let i = 0; i < DRIFT_N; i++) driftSpawn(i, p, fx, fz, 0); drift.ok = true; }
  // Vinden driver kornene, og de faller sakte
  const wx = Math.cos(wd) * wind * 0.5, wz = Math.sin(wd) * wind * 0.5;
  for (let i = 0; i < DRIFT_N; i++) {
    const k = i * 3; drift.p[k] += wx * dt; drift.p[k + 2] += wz * dt; drift.p[k + 1] -= 0.12 * dt;
    const dx = drift.p[k] - p.x, dz = drift.p[k + 2] - p.z;
    // Bak deg eller for langt unna: nytt korn foran deg
    if (dx * dx + dz * dz > 34 * 34 || (dx * fx + dz * fz < -8 && sp > 4)) driftSpawn(i, p, fx, fz, 14);
  }
  drift.pts.geometry.attributes.position.needsUpdate = true; drift.pts.geometry.attributes.aA.needsUpdate = true;
  const M = drift.pts.material.uniforms;
  M.uK.value = lerp(M.uK.value, clamp(0.12 + smooth(6, 22, sp) * 0.6 + Math.min(1, wind / 10) * 0.35, 0, 1) * (T && T.weather.type === 'storm' ? 1.4 : 1), 1 - Math.exp(-3 * dt));
  M.uScale.value = renderer.domElement.height * 0.9;
  M.uCol.value.copy(U.uSunCol.value).multiplyScalar(0.55).add(U.uSkyCol.value).multiplyScalar(0.85);
}

/* ---------- Skygge, snøsprut og skispor ---------- */
let shadowMesh = null, sprayPts = null, trackMesh = null;
// Snøsprut: små korn (kind 0) som kastes ut og faller fort, og myke skyer (kind 1) av pudder som henger igjen og vokser
const SPRAY_N = 2600, spr = { p: new Float32Array(SPRAY_N * 3), v: new Float32Array(SPRAY_N * 3), age: new Float32Array(SPRAY_N), life: new Float32Array(SPRAY_N), size: new Float32Array(SPRAY_N), kind: new Uint8Array(SPRAY_N), shd: new Float32Array(SPRAY_N), next: 0, acc: 0, accC: 0 };
const TRK_N = 900, trk = [{ pts: [], }, { pts: [] }];
let trkDirty = false, trkLast = null;
function initSkiFx() {
  // Myk skygge
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, 'rgba(0,0,0,0.75)'); g.addColorStop(0.6, 'rgba(0,0,0,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  const sg = new THREE.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2);
  shadowMesh = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
  shadowMesh.renderOrder = 3; shadowMesh.visible = false; scene.add(shadowMesh);
  // Snøsprut som myke punkter
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(spr.p, 3).setUsage(THREE.DynamicDrawUsage));
  pg.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(SPRAY_N), 1).setUsage(THREE.DynamicDrawUsage));
  pg.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(SPRAY_N), 1).setUsage(THREE.DynamicDrawUsage));
  pg.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(SPRAY_N), 1).setUsage(THREE.DynamicDrawUsage));
  sprayPts = new THREE.Points(pg, new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 600 }, uCol: { value: new THREE.Color(1, 1, 1) }, uShd: { value: new THREE.Color(0.6, 0.68, 0.8) } },
    // aB: lysstyrken på kornet (0–1), eller 2 + lysstyrken for en puddersky
    vertexShader: `attribute float aA; attribute float aS; attribute float aB; varying float vA; varying float vB; uniform float uScale;
      void main(){ vA=aA; vB=aB; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=min(aS*uScale/max(-mv.z,0.3),aB>1.5?170.0:30.0); }`,
    fragmentShader: `varying float vA; varying float vB; uniform vec3 uCol; uniform vec3 uShd;
      void main(){ vec2 c=gl_PointCoord-0.5; float r=length(c); if(r>0.5||vA<0.004) discard;
        if(vB>1.5){ float a=vA*(1.0-smoothstep(0.0,0.5,r)); gl_FragColor=vec4(mix(uShd,uCol,clamp(0.45+0.5*(0.5-gl_PointCoord.y)+0.3*(vB-2.5),0.0,1.0)),a); }
        else { gl_FragColor=vec4(mix(uShd,uCol,vB),vA*(1.0-smoothstep(0.22,0.5,r))); } }`,
    transparent: true, depthWrite: false,
  }));
  sprayPts.frustumCulled = false; sprayPts.renderOrder = 4; scene.add(sprayPts);
  // Skispor som to smale bånd
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRK_N * 2 * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage));
  tg.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(TRK_N * 2 * 2), 1).setUsage(THREE.DynamicDrawUsage));
  tg.setIndex(new THREE.BufferAttribute(new Uint16Array(TRK_N * 2 * 6), 1).setUsage(THREE.DynamicDrawUsage));
  trackMesh = new THREE.Mesh(tg, new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color() } },
    vertexShader: `attribute float aA; varying float vA; void main(){ vA=aA; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `varying float vA; uniform vec3 uCol; void main(){ gl_FragColor=vec4(uCol,vA); }`,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
  }));
  trackMesh.frustumCulled = false; trackMesh.renderOrder = 2; scene.add(trackMesh);
}
function emitSpray(x, y, z, vx, vy, vz, spread, life, size, kind = 0) {
  const i = spr.next; spr.next = (spr.next + 1) % SPRAY_N;
  spr.p[i * 3] = x; spr.p[i * 3 + 1] = y; spr.p[i * 3 + 2] = z;
  spr.v[i * 3] = vx + (Math.random() - 0.5) * spread; spr.v[i * 3 + 1] = vy + Math.random() * spread * 0.6; spr.v[i * 3 + 2] = vz + (Math.random() - 0.5) * spread;
  spr.age[i] = 0; spr.life[i] = life * (0.6 + Math.random() * 0.6); spr.size[i] = size * (0.6 + Math.random() * 0.8);
  spr.kind[i] = kind; spr.shd[i] = 0.35 + Math.random() * 0.65;
}
// Snø som drysser fra et tre: fra greinene og ned rundt stammen. Treffer du treet, kommer det mye.
function treeSnow(x, z, sc, sp, hit) {
  if (typeof isSummer === 'function' && isSummer()) return;
  const h = (typeof TREE_H !== 'undefined' && TREE_H[sp] ? TREE_H[sp] : 9) * (sc || 1), y0 = hAt(x, z), n = hit ? 16 : 5;
  for (let k = 0; k < n; k++) {
    const a = Math.random() * TAU, r = 0.4 + Math.random() * 1.4, y = y0 + h * (0.35 + Math.random() * 0.55);
    emitSpray(x + Math.cos(a) * r, y, z + Math.sin(a) * r, Math.cos(a) * 0.4, -0.6 - Math.random(), Math.sin(a) * 0.4, 0.5, 2.2, 0.5 + Math.random() * 0.5, 1);
    if (k % 2 === 0) emitSpray(x + Math.cos(a) * r, y, z + Math.sin(a) * r, Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6, 0.6, 1.4, 0.07);
  }
  if (hit && typeof sfx === 'function') sfx('poof', 0.6);
}
// Ansiktsskudd: en sky av pudder står opp foran og over skiløperen (og over kameraet når du ser fra hjelmen)
function faceShot() {
  const p = sk.pos, v = sk.vel, fx = Math.sin(sk.psi), fz = Math.cos(sk.psi);
  for (let k = 0; k < 22; k++) { const a = Math.random() * TAU, r = Math.random() * 0.8; emitSpray(p.x + fx * (0.6 + Math.random()) + Math.cos(a) * r, p.y + 0.6 + Math.random() * 1.3, p.z + fz * (0.6 + Math.random()) + Math.sin(a) * r, v.x * 0.55, 1.2 + Math.random() * 1.2, v.z * 0.55, 0.9, 1.6, 0.7 + Math.random() * 0.6, 1); }
  if (sk.cam === 'first') { let el = document.getElementById('faceshot'); if (!el) { el = document.createElement('div'); el.id = 'faceshot'; document.body.appendChild(el); } el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); }
}
// En dusj av korn og en sky, ved landinger og fall
function sprayBurst(n, power) {
  const p = sk.pos;
  for (let k = 0; k < n * 2; k++) { const a = Math.random() * 6.283, r = 0.5 + Math.random(); emitSpray(p.x, p.y + 0.15, p.z, Math.cos(a) * power * r, power * 0.9 * r, Math.sin(a) * power * r, power * 0.6, 0.9, 0.06); }
  for (let k = 0; k < Math.max(2, n * 0.18); k++) { const a = Math.random() * 6.283; emitSpray(p.x + Math.cos(a) * 0.4, p.y + 0.3, p.z + Math.sin(a) * 0.4, Math.cos(a) * power * 0.25, 0.5, Math.sin(a) * power * 0.25, 0.4, 1.9, 0.7, 1); }
}
const _lat = new THREE.Vector3(), _fw = new THREE.Vector3(), _skw = new THREE.Vector3();
// I det du forlater kanten: en sky av snø sparkes bakover fra halene på skiene
function liftOffSnow() {
  const p = sk.pos, v = sk.vel, sp = v.length(), fx = Math.sin(sk.psi), fz = Math.cos(sk.psi), n = Math.round(8 + Math.min(16, sp * 0.8) * (sk.powder ? 1.6 : 1));
  sk.liftPow = !!sk.powder;
  for (let k = 0; k < n; k++) { const b = -0.6 - Math.random() * 0.5, s = (Math.random() - 0.5) * 0.4; emitSpray(p.x + fx * b + fz * s, p.y + 0.06, p.z + fz * b - fx * s, v.x * 0.55, 0.6 + Math.random() * 1.2, v.z * 0.55, 1.0, 0.75, 0.06); }
  for (let k = 0; k < 3; k++) emitSpray(p.x - fx * 0.8, p.y + 0.2, p.z - fz * 0.8, v.x * 0.3, 0.4, v.z * 0.3, 0.5, sk.powder ? 2 : 1.3, sk.powder ? 0.8 : 0.5, 1);
}
function updateSkiFx(dt) {
  const p = RP.on ? sk.model.position : sk.pos, v = sk.vel, sp = v.length(), active = mode === 'ski' && !sk.ride && !RP.on;
  // Skygge: følger bakken, sterkest i dagslys
  shadowMesh.visible = mode === 'ski';
  if (shadowMesh.visible) {
    const gy = surfY(p.x, p.z), n = normalAt(p.x, p.z), above = Math.max(0, p.y - gy);
    shadowMesh.position.set(p.x - U.uSunDir.value.x * 0.3, gy + (sk.yOff || 0) + 0.06, p.z - U.uSunDir.value.z * 0.3);
    shadowMesh.quaternion.setFromUnitVectors(_up, _dd.set(n.x, n.y, n.z));
    const s = 1.5 + above * 0.25; shadowMesh.scale.set(s * 0.85, 1, s * 1.35);
    shadowMesh.rotation.y = sk.psi;
    shadowMesh.material.opacity = clamp(0.25 + U.uSunCol.value.r * 0.3, 0.2, 0.6) * clamp(1 - above / 8, 0, 1);
  }
  // Retninger
  _fw.set(Math.sin(sk.psi), 0, Math.cos(sk.psi)); _lat.set(_fw.z, 0, -_fw.x);
  const lv = v.x * _lat.x + v.z * _lat.z;
  // Sprut ved sving og brems
  if (active && sk.ground && sk.crash <= 0 && sp > 3) {
    const tq = { hockey: 75, skid: 42, plough: 12, carve: 0, glide: 0, pole: 0 }[sk.tech] || 0;
    const rate = (Math.abs(sk.steer) * sp * 14 + tq * sp + Math.abs(lv) * 18 + (sp > 12 ? sp * 1.2 : 0) + (sk.powder ? sp * 9 : 0)) * (sk.condO ? sk.condO.spray : 1);
    spr.acc += dt * rate * 2.4;
    // Skyer: mest i pudder og i harde svinger og stopp
    spr.accC += dt * (rate * 0.1 + (sk.powder ? sp * 1.4 : 0));
    const out = sk.tech === 'hockey' ? -(sk.lastSteer || 1) : Math.sign(lv || -sk.steer || 1);
    while (spr.acc >= 1) {
      spr.acc--;
      // Kornene kastes ut fra kanten på yttersiden av svingen, i en vifte
      const side = out * 0.16 + (Math.random() - 0.5) * 0.1, back = -0.8 + Math.random() * 0.7, k = 0.6 + Math.random() * 0.7;
      emitSpray(p.x + _fw.x * back + _lat.x * side, p.y + 0.05, p.z + _fw.z * back + _lat.z * side,
        v.x * 0.4 + _lat.x * out * (1.6 + sp * 0.14) * k * (sk.powder ? 0.5 : 1), ((sk.powder ? 2.4 : 1.3) + sp * 0.06) * k, v.z * 0.4 + _lat.z * out * (1.6 + sp * 0.14) * k * (sk.powder ? 0.5 : 1),
        1.1, sk.powder ? 0.95 : 0.65, sk.powder ? 0.08 : 0.065);
    }
    while (spr.accC >= 1) {
      spr.accC--;
      const back = -0.9 + Math.random() * 0.6;
      emitSpray(p.x + _fw.x * back + _lat.x * out * 0.3, p.y + 0.25, p.z + _fw.z * back + _lat.z * out * 0.3,
        v.x * 0.25 + _lat.x * out * 0.8, 0.5 + Math.random() * 0.4, v.z * 0.25 + _lat.z * out * 0.8, 0.5, sk.powder ? 2.2 : 1.4, sk.powder ? 0.85 : 0.55, 1);
    }
  }
  // Sluff: i bratt pudder renner løssnøen fra sporet ditt nedover lia bak deg
  if (active && sk.ground && sk.powder && sk.crash <= 0 && sp > 6) {
    const n = nS(p.x, p.z), st = 1 - n.y;
    if (st > 0.13) {
      const hl = Math.hypot(n.x, n.z) || 1, dx = n.x / hl, dz = n.z / hl;
      spr.accS = (spr.accS || 0) + dt * (st - 0.1) * 120;
      while (spr.accS >= 1) {
        spr.accS--;
        const back = 1.5 + Math.random() * 3, side = (Math.random() - 0.5) * 2.2, x = p.x - _fw.x * back + _lat.x * side, z = p.z - _fw.z * back + _lat.z * side, sp2 = 3 + st * 14 + Math.random() * 2;
        emitSpray(x, surfY(x, z) + 0.15, z, dx * sp2, 0.25, dz * sp2, 0.6, 2.4, 0.45 + Math.random() * 0.45, 1);
      }
    }
  }
  // Snø som slipper skiene etter satsen: små klumper faller av undersiden de første tidelene i lufta, mest etter pudder
  if (active && !sk.ground && sk.crash <= 0 && !sk.jump && !sk.wing && sk.air < 0.5 && SKP.mode === 'ski') {
    const k = (1 - sk.air / 0.5) * (sk.liftPow ? 1.8 : 1);
    spr.accL = (spr.accL || 0) + dt * 70 * k;
    while (spr.accL >= 1) {
      spr.accL--;
      const i = Math.random() < 0.5 ? 0 : 1; SKP.ski[i].getWorldPosition(_skw);
      const along = (Math.random() - 0.5) * 1.3;
      emitSpray(_skw.x + _fw.x * along, _skw.y - 0.04, _skw.z + _fw.z * along, v.x * 0.9, v.y * 0.75 - 0.6, v.z * 0.9, 0.45, 0.8, 0.045 + Math.random() * 0.04);
    }
  }
  const pa = sprayPts.geometry.attributes.aA.array, ps = sprayPts.geometry.attributes.aS.array, pb = sprayPts.geometry.attributes.aB.array, drag = Math.exp(-1.8 * dt), dragC = Math.exp(-1.4 * dt);
  for (let i = 0; i < SPRAY_N; i++) {
    if (spr.age[i] >= spr.life[i]) { pa[i] = 0; continue; }
    spr.age[i] += dt;
    const cl = spr.kind[i] === 1, t = Math.min(1, spr.age[i] / spr.life[i]);
    // Kornene faller fort, skyene svever og synker sakte
    spr.v[i * 3 + 1] -= (cl ? 0.35 : 8) * dt;
    for (let k = 0; k < 3; k++) { spr.v[i * 3 + k] *= cl ? dragC : drag; spr.p[i * 3 + k] += spr.v[i * 3 + k] * dt; }
    if (cl) { pa[i] = 0.2 * smooth(0, 0.12, t) * (1 - t); ps[i] = spr.size[i] * (1 + t * 2.6); pb[i] = 2 + spr.shd[i]; }
    else { pa[i] = 0.9 * Math.pow(1 - t, 1.5); ps[i] = spr.size[i] * (1 + t * 0.6); pb[i] = spr.shd[i]; }
  }
  const ga = sprayPts.geometry.attributes; ga.position.needsUpdate = ga.aA.needsUpdate = ga.aS.needsUpdate = ga.aB.needsUpdate = true;
  sprayPts.material.uniforms.uScale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * DEG / 2));
  const lc = sprayPts.material.uniforms.uCol.value;
  // Snøkorn i sol er lyse og varme, i skygge blålige, omtrent som snøen rundt
  lc.copy(U.uSkyCol.value).multiplyScalar(0.55).add(_col.copy(U.uSunCol.value).multiplyScalar(0.62));
  lc.r = clamp(lc.r, 0.22, 0.97); lc.g = clamp(lc.g, 0.25, 0.97); lc.b = clamp(lc.b, 0.32, 0.98);
  const sc = sprayPts.material.uniforms.uShd.value; sc.copy(U.uSkyCol.value).multiplyScalar(0.62); sc.r = clamp(sc.r, 0.15, 0.8); sc.g = clamp(sc.g, 0.18, 0.85); sc.b = clamp(sc.b, 0.25, 0.92);
  if (sk.piste && sk.piste.lit) lc.lerp(_col.setRGB(1, 0.97, 0.9), U.uNight.value * 0.7);
  sprayPts.visible = mode === 'ski';
  // Skispor: tegnes nå av tracks.js (riller med lys og skygge). De gamle, flate båndene er slått av.
  trackMesh.visible = false;
  if (false && active && sk.crash <= 0) {
    const onGround = sk.ground && !sk.rail && sp > 0.5;
    if (onGround && (!trkLast || dist2d(p.x, p.z, trkLast.x, trkLast.z) > 0.3)) {
      const lift = (sk.yOff || 0) + 0.07, brk = !trkLast || dist2d(p.x, p.z, trkLast.x, trkLast.z) > 2;
      for (let i = 0; i < 2; i++) {
        const gw = sk.jump ? 'ski' : sk.gear, off = gw === 'board' ? 0.03 : gw === 'sled' ? 0.21 : 0.13;
        const s = i ? -1 : 1, x = p.x + _lat.x * s * off, z = p.z + _lat.z * s * off;
        trk[i].pts.push({ x, z, y: surfY(x, z) + Math.max(lift, 0.07), lx: _lat.x, lz: _lat.z, brk, deep: sk.powder, w: sk.tech === 'hockey' || sk.tech === 'skid' ? 0.32 : sk.tech === 'plough' ? 0.14 : gw === 'board' ? 0.13 : sk.powder ? 0.15 : gw === 'sled' ? 0.035 : 0.05 });
        if (trk[i].pts.length > TRK_N) trk[i].pts.shift();
      }
      trkLast = { x: p.x, z: p.z }; trkDirty = true;
    }
    if (!onGround && trkLast && sk.air > 0.1) trkLast = null;
  }
  if (trkDirty) {
    trkDirty = false;
    const g = trackMesh.geometry, pos = g.attributes.position.array, al = g.attributes.aA.array, idx = g.index.array;
    let v0 = 0, ii = 0;
    for (let s = 0; s < 2; s++) {
      const pts = trk[s].pts, n = pts.length;
      for (let k = 0; k < n; k++) {
        const q = pts[k], w = q.w || 0.05, a = (q.deep ? 0.75 : 0.36) * Math.min(1, (k + 1) / 120);
        pos.set([q.x + q.lx * w, q.y, q.z + q.lz * w, q.x - q.lx * w, q.y, q.z - q.lz * w], (v0 + k * 2) * 3);
        al[v0 + k * 2] = a; al[v0 + k * 2 + 1] = a;
        if (k && !q.brk) { const b = v0 + (k - 1) * 2; idx.set([b, b + 2, b + 1, b + 1, b + 2, b + 3], ii); ii += 6; }
      }
      v0 += n * 2;
    }
    g.setDrawRange(0, ii);
    g.attributes.position.needsUpdate = g.attributes.aA.needsUpdate = true; g.index.needsUpdate = true;
  }
  // Sporene er fordypninger i snøen, så de får skyggefargen
  trackMesh.material.uniforms.uCol.value.copy(sprayPts.material.uniforms.uShd.value).multiplyScalar(0.95);
}
function clearTracks() { trk[0].pts = []; trk[1].pts = []; trkLast = null; trkDirty = true; }

/* ---------- Løypestikker ---------- */
let markerMesh = null;
function buildMarkers() {
  if (!markerMesh) {
    const g = new THREE.CylinderGeometry(0.035, 0.04, 1.7, 6); g.translate(0, 0.85, 0);
    const col = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < g.attributes.position.count; i++) { const t = g.attributes.position.getY(i) > 1.1 ? 1 : 0.28; col.set([t, t, t], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    markerMesh = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), 8000);
    markerMesh.frustumCulled = false; scene.add(markerMesh);
  }
  let n = 0;
  for (const P of G.slopes) {
    const sm = P.samples; let next = 10;
    _col.setHex(P.diff === 3 ? 0x2A2E33 : DIFF[P.diff].hex);
    for (let k = 1; k < sm.length - 1 && n < 7998; k++) {
      if (sm[k].d < next) continue; next = sm[k].d + 32;
      let tx = sm[k + 1].x - sm[k - 1].x, tz = sm[k + 1].z - sm[k - 1].z; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      for (const s of [1, -1]) {
        const x = sm[k].x - tz * (P.width / 2 + 1.5) * s, z = sm[k].z + tx * (P.width / 2 + 1.5) * s;
        _v.set(x, hAt(x, z) - 0.1, z); _q.identity(); _s.set(1, 1, 1);
        markerMesh.setMatrixAt(n, _m4.compose(_v, _q, _s)); markerMesh.setColorAt(n, _col); n++;
      }
    }
  }
  markerMesh.count = n; markerMesh.instanceMatrix.needsUpdate = true;
  buildPisteProps();
  if (markerMesh.instanceColor) markerMesh.instanceColor.needsUpdate = true;
}

/* ---------- Figurer for de andre gjestene ---------- */
function mergeParts(parts) {
  let n = 0;
  const gs = parts.map(([g, m, c]) => { const q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(m); n += q.attributes.position.count; return [q, c]; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  for (const [q, c] of gs) {
    const k = q.attributes.position.count;
    pos.set(q.attributes.position.array, o * 3); nor.set(q.attributes.normal.array, o * 3);
    if (!c && q.attributes.color) col.set(q.attributes.color.array, o * 3); else for (let i = 0; i < k; i++) col.set(c, (o + i) * 3);
    o += k;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
function mtx(x, y, z, rx = 0, ry = 0, rz = 0, ord = 'XYZ') { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, ord)), new THREE.Vector3(1, 1, 1)); }
function makeFigureGeos() {
  // Samme stil som spilleren: vid anorakk (fargen per gjest), mørkt felt over brystet, vide bukser og ansikt under hjelmen
  const D = [0.12, 0.14, 0.18], P = [0.14, 0.19, 0.27], BAND = [0.07, 0.11, 0.15], SKI = [0.92, 0.74, 0.3], GOG = [0.94, 0.72, 0.28], SKIN = [0.78, 0.55, 0.38], HELM = [0.1, 0.12, 0.14];
  const tint = mergeParts([
    [new THREE.CylinderGeometry(0.2, 0.205, 0.66, 10), mtx(0, 1.04, 0.03, 0.25), [1, 1, 1]],
    [new THREE.CylinderGeometry(0.1, 0.12, 0.1, 10), mtx(0, 1.38, 0.11, 0.25), [1, 1, 1]],
    [new THREE.CylinderGeometry(0.066, 0.072, 0.55, 8), mtx(0.26, 1.0, 0.16, -0.9, 0, 0.25), [1, 1, 1]],
    [new THREE.CylinderGeometry(0.066, 0.072, 0.55, 8), mtx(-0.26, 1.0, 0.16, -0.9, 0, -0.25), [1, 1, 1]],
  ]);
  const rest = mergeParts([
    [new THREE.CylinderGeometry(0.212, 0.212, 0.13, 10), mtx(0, 1.166, 0.062, 0.25), BAND],
    [new THREE.CylinderGeometry(0.088, 0.08, 0.5, 8), mtx(0.11, 0.62, 0.06, 0.45), P],
    [new THREE.CylinderGeometry(0.088, 0.08, 0.5, 8), mtx(-0.11, 0.62, 0.06, 0.45), P],
    [new THREE.CylinderGeometry(0.08, 0.092, 0.45, 8), mtx(0.12, 0.3, 0.12, -0.35), P],
    [new THREE.CylinderGeometry(0.08, 0.092, 0.45, 8), mtx(-0.12, 0.3, 0.12, -0.35), P],
    [new THREE.BoxGeometry(0.11, 0.08, 0.28), mtx(0.12, 0.05, 0.06), D],
    [new THREE.BoxGeometry(0.11, 0.08, 0.28), mtx(-0.12, 0.05, 0.06), D],
    [new THREE.BoxGeometry(0.08, 0.025, 1.6), mtx(0.12, 0.012, 0), SKI],
    [new THREE.BoxGeometry(0.08, 0.025, 1.6), mtx(-0.12, 0.012, 0), SKI],
    [new THREE.SphereGeometry(0.1, 10, 8), mtx(0, 1.5, 0.16), SKIN],
    [new THREE.SphereGeometry(0.122, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), mtx(0, 1.53, 0.15), HELM],
    [new THREE.BoxGeometry(0.22, 0.06, 0.07), mtx(0, 1.52, 0.24), GOG],
    [new THREE.CylinderGeometry(0.01, 0.01, 1.1, 4), mtx(0.38, 0.62, -0.05, -0.35), D],
    [new THREE.CylinderGeometry(0.01, 0.01, 1.1, 4), mtx(-0.38, 0.62, -0.05, -0.35), D],
  ]);
  return [tint, rest];
}
