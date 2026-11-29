/* ================= Folk i rennene: løpere, hoppere og tilskuere ================= */
// Alle personene deler én usynlig rigg av ledd. For hver person stilles riggen, og leddmatrisene kopieres inn i
// instanserte kroppsdeler. Da blir hundrevis av personer bare et dusin tegnekall.
let FIG_GEO = null, FLAG_TEX = null;
function figGeo() {
  if (FIG_GEO) return FIG_GEO;
  const hang = (r1, r2, h, n = 6) => { const g = new THREE.CylinderGeometry(r1, r2, h, n); g.translate(0, -h / 2, 0); return g; };
  const torso = new THREE.CylinderGeometry(0.15, 0.13, 0.58, 8); torso.translate(0, 0.29, 0); torso.scale(1, 1, 0.72);
  const bib = new THREE.CylinderGeometry(0.158, 0.138, 0.3, 8); bib.translate(0, 0.33, 0); bib.scale(1, 1, 0.75);
  const hat = new THREE.SphereGeometry(0.122, 10, 6, 0, TAU, 0, Math.PI * 0.55); hat.translate(0, 0.012, 0);
  const ski = new THREE.BoxGeometry(0.075, 0.025, 1); ski.translate(0, -0.075, 0.08);
  const boot = new THREE.BoxGeometry(0.11, 0.11, 0.27); boot.translate(0, -0.02, 0.04);
  const rifle = new THREE.BoxGeometry(0.05, 0.05, 0.75); rifle.translate(0, 0, 0.1);
  const stick = new THREE.CylinderGeometry(0.008, 0.008, 0.85, 4); stick.translate(0, 0.3, 0);
  const cloth = new THREE.PlaneGeometry(0.42, 0.3); cloth.translate(0.21, 0.58, 0);
  const bell = new THREE.CylinderGeometry(0.035, 0.065, 0.13, 8); bell.translate(0, -0.08, 0.02);
  FIG_GEO = { torso, bib, hat, ski, boot, rifle, stick, cloth, bell, head: new THREE.SphereGeometry(0.11, 10, 8),
    upper: hang(0.05, 0.044, 0.3), fore: hang(0.044, 0.038, 0.28), thigh: hang(0.075, 0.062, 0.46), shin: hang(0.06, 0.05, 0.44), pole: hang(0.011, 0.009, 1, 5) };
  return FIG_GEO;
}
// Flaggene til tilskuerne: et atlas med ti flagg (5 x 2): Norge, Sverige, Sveits, Østerrike, Frankrike, Canada, USA,
// Japan, og to supporterflagg i egne design (STOMP IT og PIVAN)
const FLAG_N = 10, FLAG_COLS = 5;
function flagTex() {
  if (FLAG_TEX) return FLAG_TEX;
  const W = 66, H = 48, c = document.createElement('canvas'); c.width = W * FLAG_COLS; c.height = H * 2; const g = c.getContext('2d');
  const at = (k, f) => { g.save(); g.translate((k % FLAG_COLS) * W, Math.floor(k / FLAG_COLS) * H); g.beginPath(); g.rect(0, 0, W, H); g.clip(); f(); g.restore(); };
  const nordic = (bg, cross, inner) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = cross; g.fillRect(18, 0, 12, H); g.fillRect(0, 18, W, 12); if (inner) { g.fillStyle = inner; g.fillRect(21, 0, 6, H); g.fillRect(0, 21, W, 6); } };
  at(0, () => nordic('#BA0C2F', '#fff', '#00205B'));
  at(1, () => nordic('#006AA7', '#FECC00'));
  at(2, () => { g.fillStyle = '#DA291C'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.fillRect(28, 10, 10, 28); g.fillRect(19, 19, 28, 10); });
  at(3, () => { g.fillStyle = '#C8102E'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.fillRect(0, 16, W, 16); });
  at(4, () => { [['#002395', 0], ['#fff', 22], ['#ED2939', 44]].forEach(([col, x]) => { g.fillStyle = col; g.fillRect(x, 0, 22, H); }); });
  at(5, () => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#D52B1E'; g.fillRect(0, 0, 16, H); g.fillRect(50, 0, 16, H); g.beginPath(); g.moveTo(33, 12); g.lineTo(38, 22); g.lineTo(44, 20); g.lineTo(40, 30); g.lineTo(34, 28); g.lineTo(33, 38); g.lineTo(32, 28); g.lineTo(26, 30); g.lineTo(22, 20); g.lineTo(28, 22); g.closePath(); g.fill(); });
  at(6, () => { for (let k = 0; k < 13; k++) { g.fillStyle = k % 2 ? '#fff' : '#B22234'; g.fillRect(0, k * H / 13, W, H / 13 + 0.5); } g.fillStyle = '#3C3B6E'; g.fillRect(0, 0, 28, 26); g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.fillRect(3 + i * 6.5, 4 + j * 7.5, 2, 2); });
  at(7, () => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#BC002D'; g.beginPath(); g.arc(W / 2, H / 2, 14, 0, TAU); g.fill(); });
  at(8, () => { g.fillStyle = '#13212B'; g.fillRect(0, 0, W, H); g.fillStyle = '#E5484D'; g.fillRect(0, H - 9, W, 9); g.fillStyle = '#fff'; g.font = '900 15px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('STOMP', W / 2, 21); g.fillStyle = '#5BE3A0'; g.fillText('IT!', W / 2, 36); });
  at(9, () => { g.fillStyle = '#E5484D'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.font = '900 17px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('PIVAN', W / 2, 30); g.fillRect(6, 38, W - 12, 3); });
  return (FLAG_TEX = new THREE.CanvasTexture(c));
}
// Hvilke flagg folk har med seg: mest hjemlandet, noen fra andre land og noen supporterflagg
const FLAG_HOME = { tromsdalen: 0, kattfjord: 0, lyngen: 0, kroken: 0, hemsedal: 0, are: 1, zermatt: 2, stanton: 3, chamonix: 4, whistler: 5, jackson: 6, niseko: 7 };
function pickFlag(r) {
  const home = typeof REGION !== 'undefined' && REGION && FLAG_HOME[REGION.id];
  const x = r();
  if (home != null && x < 0.55) return home;
  if (x < 0.75) return 8 + (r() < 0.5 ? 1 : 0);
  return Math.floor(r() * 8);
}
// [del, antall per person, ledd i riggen, fargenøkkel]
const FIG_PARTS = [['torso', 1, 'torso', 'jacket'], ['bib', 1, 'torso', 'bib'], ['rifle', 1, 'rifle', 'dark'], ['head', 1, 'head', 'skin'], ['hat', 1, 'head', 'hat'],
  ['upper', 2, 'sh', 'jacket'], ['fore', 2, 'el', 'jacket'], ['thigh', 2, 'hip', 'pants'], ['shin', 2, 'knee', 'pants'], ['boot', 2, 'ankle', 'dark'],
  ['ski', 2, 'ski', 'ski'], ['pole', 2, 'pole', 'pole'], ['stick', 1, 'flag', 'pole'], ['cloth', 1, 'flag', null], ['bell', 1, 'bell', 'bell']];
const FIG_DEF = { bell: '#C9A23A', skin: '#E8C9A8', dark: '#22282E', pole: '#9AA3AA', ski: '#D12A2F', bib: '#F4F6F7', pants: '#1B2530', hat: '#D12A2F', jacket: '#1E5BD0' };
const FIG_ZERO = new THREE.Matrix4().makeScale(0, 0, 0), _fc = new THREE.Color();
function figRig() {
  const O = () => new THREE.Object3D(), R = { root: O(), pelvis: O(), torso: O(), head: O(), rifle: O(), flag: O(), sh: [O(), O()], el: [O(), O()], hand: [O(), O()], pole: [O(), O()], hip: [O(), O()], knee: [O(), O()], ankle: [O(), O()], ski: [O(), O()] };
  R.root.rotation.order = 'YXZ'; R.root.add(R.pelvis); R.pelvis.add(R.torso); R.torso.add(R.head, R.rifle); R.head.position.y = 0.7;
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    R.torso.add(R.sh[i]); R.sh[i].position.set(s * 0.2, 0.52, 0); R.sh[i].add(R.el[i]); R.el[i].position.y = -0.3; R.el[i].add(R.hand[i]); R.hand[i].position.y = -0.28; R.hand[i].add(R.pole[i]);
    R.pelvis.add(R.hip[i]); R.hip[i].position.set(s * 0.1, 0, 0); R.hip[i].add(R.knee[i]); R.knee[i].position.y = -0.46; R.knee[i].add(R.ankle[i]); R.ankle[i].position.y = -0.44; R.ankle[i].add(R.ski[i]);
  }
  R.hand[0].add(R.flag); R.bell = O(); R.hand[1].add(R.bell);
  return R;
}
function makeCrowd(n, parts, parent) {
  const geo = figGeo(), g = new THREE.Group(), m = {};
  for (const [name, per] of FIG_PARTS) {
    if (!parts.includes(name)) continue;
    let g0 = geo[name], mat;
    if (name === 'cloth') {
      // Hver person har sitt eget flagg fra atlaset: aFlag velger ruten
      g0 = geo.cloth.clone(); g0.setAttribute('aFlag', new THREE.InstancedBufferAttribute(new Float32Array(n * per), 1));
      mat = new THREE.MeshLambertMaterial({ map: flagTex(), side: THREE.DoubleSide });
      mat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aFlag;').replace('#include <uv_vertex>', `#include <uv_vertex>
        vUv = vec2( ( uv.x + mod( aFlag, ${FLAG_COLS}.0 ) ) / ${FLAG_COLS}.0, ( uv.y + 1.0 - floor( aFlag / ${FLAG_COLS}.0 ) ) / 2.0 );`); };
      mat.customProgramCacheKey = () => 'flagatlas';
    } else mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const im = new THREE.InstancedMesh(g0, mat, n * per);
    im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < n * per; i++) { im.setMatrixAt(i, FIG_ZERO); if (name !== 'cloth') im.setColorAt(i, _fc.set(0xffffff)); }
    g.add(im); m[name] = im;
  }
  parent.add(g);
  return { n, g, m, rig: figRig(), hide: {} };
}
function crowdColors(C, i, col) {
  for (const [name, per, , key] of FIG_PARTS) {
    const im = C.m[name]; if (!im || !key) continue;
    _fc.set(col[key] || FIG_DEF[key]);
    for (let s = 0; s < per; s++) im.setColorAt(i * per + s, _fc);
  }
}
// Skriver den stilte riggen inn som person i. hide: deler personen ikke har (ski, staver, flagg …)
function crowdWrite(C, i, hide) {
  const R = C.rig; R.root.updateMatrixWorld(true);
  for (const [name, per, node] of FIG_PARTS) {
    const im = C.m[name]; if (!im) continue;
    for (let s = 0; s < per; s++) im.setMatrixAt(i * per + s, hide && hide[name] ? FIG_ZERO : (per === 2 ? R[node][s] : R[node]).matrixWorld);
  }
}
function crowdFlush(C, colors) { for (const k in C.m) { C.m[k].instanceMatrix.needsUpdate = true; if (colors && C.m[k].instanceColor) C.m[k].instanceColor.needsUpdate = true; } }

/* ---------- Kroppsstillinger ---------- */
const _lg = [0, 0];
// To-ledds bein: hoften hy over skiene, foten dz foran hoften. Gir [lår, kne] rundt x.
function legIK(hy, dz, out) {
  const L1 = 0.46, L2 = 0.44, dy = Math.max(0.25, hy - 0.08), d = Math.min(Math.hypot(dy, dz), L1 + L2 - 1e-3);
  const phi = Math.atan2(dz, dy), a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  out[0] = -phi - a; out[1] = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  return out;
}
// Armene i dobbeltak: [fase, armvinkel (minus er fram), albue, stavvinkel bakover fra loddrett]
const FIG_POLE = [[0, -1.25, -0.35, 0.35], [0.08, -1.2, -0.4, 0.35], [0.28, -0.35, -1.1, 0.75], [0.48, 0.55, -0.15, 1.15], [0.62, 0.65, -0.2, 1.2], [0.85, -0.6, -0.5, 0.6], [1, -1.25, -0.35, 0.35]];
function figArm(R, i, abs, el, poleA, out = 0.15) {
  const s = i ? -1 : 1, lean = R.torso.rotation.x;
  R.sh[i].rotation.set(abs - lean, 0, s * out); R.el[i].rotation.set(el, 0, 0);
  R.pole[i].rotation.set(poleA - abs - el, 0, -s * out);
}
function figLegs(R, hy, dz0, dz1, side0 = 0, side1 = 0, yaw = 0) {
  R.pelvis.position.y = hy;
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, side = i ? side1 : side0;
    legIK(hy, i ? dz1 : dz0, _lg);
    R.hip[i].rotation.set(_lg[0], 0, s * side); R.knee[i].rotation.set(_lg[1], 0, 0);
    R.ski[i].rotation.set(-(_lg[0] + _lg[1]), s * yaw, -s * side);
  }
}
function figPoleArms(R, ph) {
  let k = 0; while (k < FIG_POLE.length - 2 && ph > FIG_POLE[k + 1][0]) k++;
  const a = FIG_POLE[k], b = FIG_POLE[k + 1], t = smooth(a[0], b[0], ph);
  for (let i = 0; i < 2; i++) figArm(R, i, lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t));
}
// Stiller riggen. t er tid eller fase. o: { len: skilengde, pole: stavlengde }
function figPose(R, mode, t, o = {}) {
  const T = R.torso;
  R.root.rotation.z = 0; R.rifle.position.set(0.02, 0.36, -0.15); R.rifle.rotation.set(0.25, 0, 0.75); R.flag.rotation.set(0, 0, 0); R.pelvis.position.z = 0; R.torso.rotation.set(0, 0, 0);
  for (let i = 0; i < 2; i++) { R.ski[i].scale.set(1, 1, o.len || 1.9); R.pole[i].scale.set(1, o.pole || 1.45, 1); }
  switch (mode) {
    case 'skate': {
      const ph = (t / Math.PI) % 1, cr = ph < 0.08 ? 0 : ph < 0.48 ? smooth(0.08, 0.44, ph) : 1 - smooth(0.48, 0.95, ph);
      T.rotation.x = 0.32 + cr * 0.3;
      const p0 = Math.sin(t), hy = 0.84 - cr * 0.06;
      figLegs(R, hy, 0.05 + Math.max(0, -p0) * 0.12, 0.05 + Math.max(0, p0) * 0.12, 0.08 + Math.max(0, p0) * 0.28, 0.08 + Math.max(0, -p0) * 0.28, 0.26);
      figPoleArms(R, ph);
      break;
    }
    case 'dpole': {
      const cr = t < 0.08 ? 0 : t < 0.48 ? smooth(0.08, 0.44, t) : 1 - smooth(0.48, 0.95, t);
      T.rotation.x = 0.15 + cr * 0.75; figLegs(R, 0.9 - cr * 0.1, 0.06, 0.06, 0.06, 0.06); figPoleArms(R, t);
      break;
    }
    case 'tuck':
      T.rotation.x = 1.2; figLegs(R, 0.6, 0.12, 0.12, 0.08, 0.08);
      for (let i = 0; i < 2; i++) figArm(R, i, -0.75, -1.5, 1.5, 0.25);
      break;
    case 'stand':
      T.rotation.x = 0.08; figLegs(R, 0.93, 0.02, 0.02, 0.07, 0.07);
      for (let i = 0; i < 2; i++) figArm(R, i, 0.08 + Math.sin(t * 1.3 + i) * 0.04, -0.25, 0.12, 0.14);
      break;
    case 'cheer': {
      // Tilskuer: hopper og vifter med armene, flagget i den ene hånda
      const hop = Math.max(0, Math.sin(t * 5)) * 0.06;
      R.root.position.y += hop; T.rotation.x = -0.05; figLegs(R, 0.93, 0, 0, 0.06, 0.06);
      figArm(R, 0, -2.7 + Math.sin(t * 6) * 0.3, -0.3, 0, 0.35); figArm(R, 1, -2.6 + Math.sin(t * 6 + 1.5) * 0.3, -0.3, 0, 0.35);
      R.flag.rotation.set(0, Math.sin(t * 4) * 0.6, 0);
      break;
    }
    case 'bell': {
      // Kubjella: armen opp og ristes fort fra side til side, den andre armen jubler
      T.rotation.x = -0.03; figLegs(R, 0.93, 0, 0, 0.06, 0.06);
      figArm(R, 1, -2.2 + Math.sin(t * 14) * 0.25, -0.5, 0, 0.3 + Math.sin(t * 14) * 0.25); figArm(R, 0, -1.2 + Math.sin(t * 3) * 0.2, -0.6, 0, 0.3);
      R.bell.rotation.set(Math.sin(t * 14 + 0.5) * 0.6, 0, 0);
      break;
    }
    // Skiløper i bakken: lener seg inn i svingen med skiene på kant, armene fram og stavene bak
    case 'ski': {
      const lean = o.lean || 0, cr = o.crouch || 0;
      T.rotation.x = 0.32 + cr * 0.3; figLegs(R, 0.8 - cr * 0.12, 0.08, 0.08, 0.1, 0.1);
      R.root.rotation.z = -lean;
      for (let i = 0; i < 2; i++) { R.ski[i].rotation.z += lean * 0.45; figArm(R, i, -0.6, -0.55, 0.55, 0.28); }
      break;
    }
    case 'clap': {
      T.rotation.x = 0.04; figLegs(R, 0.93, 0, 0, 0.06, 0.06);
      const c = Math.abs(Math.sin(t * 9));
      for (let i = 0; i < 2; i++) figArm(R, i, -0.95, -1.2, 0, 0.05 + c * 0.32);
      break;
    }
    case 'lie':
      // På ryggen i snøen, med den ene armen som vinker etter hjelp
      R.root.rotation.x = -Math.PI / 2 + 0.06; R.root.position.y += 0.16; figLegs(R, 0.93, 0, 0, 0.12, 0.12);
      figArm(R, 0, -2.6 + Math.sin(t * 3) * 0.45, -0.2, 0, 0.5); figArm(R, 1, 0.25, -0.3, 0, 0.3);
      break;
    case 'watch':
      T.rotation.x = 0.02; figLegs(R, 0.93, 0, 0, 0.07, 0.07);
      figArm(R, 0, -0.3, -1.6, 0, 0.35); figArm(R, 1, -0.3, -1.6, 0, 0.35);
      break;
    case 'prone': {
      // Liggende skyting: kroppen flatt på matta, albuene i bakken og geværet fram
      R.root.rotation.x = Math.PI / 2 - 0.08; R.root.position.y += 0.2;
      T.rotation.x = -0.25; figLegs(R, 0.92, 0, 0, 0.12, 0.12);
      figArm(R, 0, -2.3, -1.1, 0, 0.25); figArm(R, 1, -2.0, -1.5, 0, 0.3);
      R.rifle.position.set(0.04, 0.62, 0.14); R.rifle.rotation.set(-1.32, 0, 0);
      break;
    }
    case 'stshoot':
      T.rotation.x = 0.02; figLegs(R, 0.93, 0, 0, 0.12, 0.12); R.root.rotation.y += 0.5;
      figArm(R, 0, -1.25, -0.8, 0, 0.1); figArm(R, 1, -0.5, -2.1, 0, 0.5);
      R.rifle.position.set(-0.04, 0.6, 0.16); R.rifle.rotation.set(0, -0.45, 0);
      break;
    // Hopperen: dyp hukk i tilløpet, V-stil i lufta, telemark i landingen
    case 'jinrun':
      T.rotation.x = 1.35; figLegs(R, 0.48, 0.18, 0.18, 0.06, 0.06);
      for (let i = 0; i < 2; i++) figArm(R, i, 0.5, 0, 0, 0.08);
      break;
    case 'jflight': {
      T.rotation.x = 0; figLegs(R, 0.95, 0, 0, 0.1, 0.1);
      for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; R.ski[i].rotation.set(-(o.lean || 1) + 0.15, s * 0.42, 0); figArm(R, i, 0.32, 0, 0, 0.14); }
      break;
    }
    case 'jtele':
      T.rotation.x = 0.2; figLegs(R, 0.72, 0.38, -0.32, 0.06, 0.06);
      for (let i = 0; i < 2; i++) figArm(R, i, -0.4, -0.2, 0, 1.15);
      break;
    case 'jout':
      T.rotation.x = 0.15; figLegs(R, 0.86, 0.04, 0.04, 0.08, 0.08);
      for (let i = 0; i < 2; i++) figArm(R, i, -0.2, -0.3, 0, 0.5);
      break;
  }
}

/* ---------- Tilskuere ---------- */
const SPECT_JACKETS = ['#D12A2F', '#1E5BD0', '#13212B', '#F0B94C', '#1F6E5A', '#A8237E', '#F2F4F6', '#7A3FB0', '#F07A2A', '#2FA3C9', '#5A3A2A', '#3A4A5A'];
const SPECT_HATS = ['#D12A2F', '#F2F4F6', '#1E5BD0', '#13212B', '#F0B94C', '#BA0C2F', '#1F6E5A'];
const SPECT_SKIN = ['#E8C9A8', '#F0D5B8', '#D9B08C', '#C68E67', '#8D5A3B'];
let spectCrowd = null, spectList = [];
// spots: mulige plasser {x, z, fx, fz} der (fx, fz) er punktet de ser mot. Velger n av dem og bygger folkemengden.
function buildSpectators(parent, spots, n) {
  spectList = []; spectCrowd = null;
  if (!spots.length || n <= 0) return;
  const r = mulberry32(G.seed + spots.length * 7 + n), pick = [];
  const used = new Set();
  for (let tries = 0; pick.length < n && tries < n * 6; tries++) {
    const k = Math.floor(r() * spots.length); if (used.has(k)) continue; used.add(k);
    const s = spots[k]; if (!inMap(s.x, s.z, 20) || hAt(s.x, s.z) < 1.5 || bldgAt(s.x, s.z, 1)) continue;
    pick.push(s);
  }
  if (!pick.length) return;
  const C = makeCrowd(pick.length, ['torso', 'head', 'hat', 'upper', 'fore', 'thigh', 'shin', 'boot', 'stick', 'cloth', 'bell'], parent);
  pick.forEach((s, i) => {
    const flag = r() < 0.4, bell = !flag && r() < 0.35, mode = flag ? 'cheer' : bell ? 'bell' : r() < 0.5 ? 'clap' : r() < 0.5 ? 'cheer' : 'watch';
    spectList.push({ x: s.x + (r() - 0.5) * 0.6, z: s.z + (r() - 0.5) * 0.6, y: hAt(s.x, s.z), yaw: Math.atan2(s.fx - s.x, s.fz - s.z) + (r() - 0.5) * 0.5, mode, flag, bell, t0: r() * 10, sp: 0.8 + r() * 0.5 });
    if (C.m.cloth) C.m.cloth.geometry.attributes.aFlag.array[i] = pickFlag(r);
    crowdColors(C, i, { jacket: SPECT_JACKETS[Math.floor(r() * SPECT_JACKETS.length)], pants: r() < 0.6 ? '#1B2530' : '#3A4A5A', hat: SPECT_HATS[Math.floor(r() * SPECT_HATS.length)], skin: SPECT_SKIN[Math.floor(r() * SPECT_SKIN.length)] });
  });
  spectCrowd = C;
  stepSpectators(0, true);
  if (C.m.cloth) C.m.cloth.geometry.attributes.aFlag.needsUpdate = true;
  crowdFlush(C, true);
}
// Tilskuerne nær kameraet beveger seg hver ramme, de lenger unna sjeldnere. Gir også hvor mange som står nær deg.
let spectFrame = 0, crowdNear = 0, crowdBoost = 0;
function stepSpectators(dt, all) {
  const C = spectCrowd; if (!C) { crowdNear = 0; return; }
  spectFrame++; crowdBoost = Math.max(0, crowdBoost - dt * 0.5);
  const R = C.rig, cx = camera.position.x, cz = camera.position.z, t = U.uTime.value;
  let near = 0, dmin = 1e9;
  spectList.forEach((s, i) => {
    const d = Math.hypot(s.x - cx, s.z - cz);
    if (d < 70) near++; if (d < dmin) dmin = d;
    if (!all && d > 260 && (spectFrame + i) % 8) return;
    R.root.position.set(s.x, s.y, s.z); R.root.rotation.set(0, s.yaw, 0);
    figPose(R, crowdBoost > 0.3 && s.mode !== 'cheer' && s.mode !== 'bell' ? 'cheer' : s.mode, (t + s.t0) * s.sp * (s.bell && crowdBoost > 0.3 ? 1.6 : 1));
    crowdWrite(C, i, { stick: !s.flag, cloth: !s.flag, bell: !s.bell });
  });
  crowdNear = near;
  // Står alle langt unna (noen få piksler), tegnes ikke folkemengden i det hele tatt: sparer ett kall per kroppsdel
  // i bildet og i hver skygge
  C.g.visible = all || dmin < 650;
  crowdFlush(C);
}
// Tilskuerplasser langs en sti av punkter: rader på begge sider, vendt mot løypa
function spotsAlong(pts, half, rows, every = 2.6) {
  const out = [];
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1], b = pts[k], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, tx = (b.x - a.x) / l, tz = (b.z - a.z) / l;
    for (let d = 0; d < l; d += every) for (const s of [-1, 1]) for (let row = 0; row < rows; row++) {
      const x = a.x + tx * d - tz * s * (half + 1.6 + row * 1.25), z = a.z + tz * d + tx * s * (half + 1.6 + row * 1.25);
      out.push({ x, z, fx: a.x + tx * d, fz: a.z + tz * d });
    }
  }
  return out;
}
const spectCount = (E, official) => Math.round(clamp(E.spect / (official ? 25 : 50), 24, 260));
