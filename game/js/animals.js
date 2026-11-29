/* ================= Dyr i fjellet ================= */
const ANIMAL_TYPES = {
  rein: { name: 'rein', ub: 'a reindeer', r: 1.0, walk: 1.2, run: 9, flee: 45, herd: [6, 15], groups: 7, minH: 120, maxH: 950, where: 'open', max: 120 },
  elg: { name: 'elg', ub: 'a moose', r: 1.7, walk: 1.0, run: 8, flee: 40, herd: [1, 2], groups: 7, minH: 5, maxH: 380, where: 'forest', max: 16 },
  rype: { name: 'rype', ub: 'ryper', r: 0, walk: 0.5, run: 14, flee: 24, herd: [4, 9], groups: 12, minH: 200, maxH: 1150, where: 'shrub', max: 110, bird: true },
  rev: { name: 'fjellrev', ub: 'an arctic fox', r: 0.4, walk: 1.6, run: 7, flee: 38, herd: [1, 1], groups: 3, minH: 300, maxH: 1150, where: 'open', max: 3 },
  orn: { name: 'sea eagle', ub: 'a sea eagle', r: 0, walk: 11, run: 14, flee: 0, herd: [1, 1], groups: 2, minH: 0, maxH: 400, where: 'coast', max: 2, soar: true },
};
let animals = [], animalRegion = null, animalMeshes = null, animalT = 0;
const _am = new THREE.Matrix4(), _aq = new THREE.Quaternion(), _av = new THREE.Vector3(), _as = new THREE.Vector3(1, 1, 1), _ae = new THREE.Euler();

// Slår sammen deler med farge og et ekstra attributt: aLeg.x (0 kropp, ±1 bein i diagonalpar, 2 vinge, 3 hode), aLeg.y (leddhøyde)
function mergeAnimal(parts) {
  const g = mergeParts(parts.map(p => [p[0], p[1], p[2]]));
  const n = g.attributes.position.count, leg = new Float32Array(n * 2); let o = 0;
  for (const p of parts) {
    const k = (p[0].index ? p[0].index.count : p[0].attributes.position.count);
    for (let i = 0; i < k; i++) { leg[(o + i) * 2] = p[3] || 0; leg[(o + i) * 2 + 1] = p[4] || 0; }
    o += k;
  }
  g.setAttribute('aLeg', new THREE.BufferAttribute(leg, 2));
  return g;
}
const CYL = (r0, r1, h, s = 6) => new THREE.CylinderGeometry(r1, r0, h, s);
const SPH = (r, a = 8, b = 6) => new THREE.SphereGeometry(r, a, b);
function animalGeo(type) {
  const P = [];
  const legs = (x, zf, zb, hip, len, r, col, hoof) => {
    for (const [lx, lz, ph] of [[x, zf, 1], [-x, zf, -1], [x, zb, -1], [-x, zb, 1]]) {
      P.push([CYL(r, r * 0.8, len), mtx(lx, hip - len / 2, lz), col, ph, hip]);
      if (hoof) P.push([BOXG(r * 2.2, 0.08, r * 2.6), mtx(lx, 0.04, lz), hoof, ph, hip]);
    }
  };
  if (type === 'rein') {
    const body = [0.47, 0.42, 0.37], light = [0.86, 0.83, 0.77], ant = [0.56, 0.49, 0.4], dark = [0.16, 0.14, 0.13];
    P.push([SPH(0.5, 10, 8), mtx(0, 1.05, 0, 0, 0, 0).multiply(new THREE.Matrix4().makeScale(0.62, 0.62, 1.45)), body]);
    P.push([SPH(0.32, 8, 6), mtx(0, 0.96, 0.12).multiply(new THREE.Matrix4().makeScale(0.95, 0.75, 1.6)), light]);
    P.push([CYL(0.16, 0.12, 0.75), mtx(0, 1.35, 0.78, 0.75, 0, 0), light, 3, 1.15]);
    P.push([BOXG(0.2, 0.22, 0.5), mtx(0, 1.62, 1.12, 0.35, 0, 0), body, 3, 1.15]);
    P.push([BOXG(0.12, 0.1, 0.1), mtx(0, 1.55, 1.37), dark, 3, 1.15]);
    for (const s of [-1, 1]) {
      P.push([CYL(0.025, 0.02, 0.75), mtx(s * 0.18, 2.0, 0.95, -0.35, 0, s * 0.45), ant, 3, 1.15]);
      P.push([CYL(0.02, 0.015, 0.4), mtx(s * 0.38, 2.25, 1.05, -0.9, 0, s * 0.2), ant, 3, 1.15]);
      P.push([CYL(0.02, 0.015, 0.35), mtx(s * 0.25, 1.9, 1.2, 0.6, 0, s * 0.3), ant, 3, 1.15]);
    }
    P.push([BOXG(0.16, 0.12, 0.12), mtx(0, 1.18, -0.7), light]);
    legs(0.17, 0.48, -0.5, 0.9, 0.9, 0.055, body, dark);
  } else if (type === 'elg') {
    const body = [0.24, 0.17, 0.12], legc = [0.62, 0.58, 0.52], ant = [0.68, 0.6, 0.48];
    P.push([SPH(0.6, 10, 8), mtx(0, 1.75, 0).multiply(new THREE.Matrix4().makeScale(0.75, 0.85, 1.7)), body]);
    P.push([SPH(0.45, 8, 6), mtx(0, 2.05, 0.55).multiply(new THREE.Matrix4().makeScale(1, 0.9, 1)), body]);
    P.push([CYL(0.2, 0.17, 0.6), mtx(0, 2.0, 1.1, 1.1, 0, 0), body, 3, 1.9]);
    P.push([BOXG(0.3, 0.32, 0.75), mtx(0, 1.85, 1.55, 0.5, 0, 0), body, 3, 1.9]);
    P.push([BOXG(0.12, 0.35, 0.1), mtx(0, 1.55, 1.35), body, 3, 1.9]);
    for (const s of [-1, 1]) P.push([BOXG(0.6, 0.06, 0.35), mtx(s * 0.45, 2.35, 1.25, 0, 0, s * 0.35), ant, 3, 1.9]);
    legs(0.24, 0.75, -0.7, 1.4, 1.4, 0.075, legc, [0.15, 0.13, 0.12]);
  } else if (type === 'rev') {
    const w = [0.95, 0.95, 0.97], d = [0.12, 0.12, 0.13];
    P.push([SPH(0.2, 8, 6), mtx(0, 0.4, 0).multiply(new THREE.Matrix4().makeScale(0.85, 0.85, 1.7)), w]);
    P.push([SPH(0.13, 8, 6), mtx(0, 0.52, 0.38), w, 3, 0.45]);
    P.push([BOXG(0.08, 0.08, 0.12), mtx(0, 0.49, 0.53), w, 3, 0.45]);
    P.push([BOXG(0.04, 0.04, 0.04), mtx(0, 0.5, 0.6), d, 3, 0.45]);
    for (const s of [-1, 1]) P.push([BOXG(0.05, 0.09, 0.03), mtx(s * 0.07, 0.66, 0.38), w, 3, 0.45]);
    P.push([SPH(0.11, 8, 6), mtx(0, 0.38, -0.48, 0.6, 0, 0).multiply(new THREE.Matrix4().makeScale(0.9, 0.9, 2.4)), w]);
    legs(0.08, 0.2, -0.2, 0.32, 0.32, 0.03, w);
  } else if (type === 'rype') {
    const w = [0.96, 0.96, 0.98], d = [0.1, 0.1, 0.1];
    P.push([SPH(0.15, 8, 6), mtx(0, 0.17, 0).multiply(new THREE.Matrix4().makeScale(0.9, 0.85, 1.25)), w]);
    P.push([SPH(0.085, 8, 6), mtx(0, 0.3, 0.14), w]);
    P.push([BOXG(0.03, 0.03, 0.05), mtx(0, 0.29, 0.23), d]);
    P.push([BOXG(0.12, 0.03, 0.1), mtx(0, 0.18, -0.2), d]);
    for (const s of [-1, 1]) P.push([BOXG(0.32, 0.025, 0.16), mtx(s * 0.2, 0.2, 0), w, 2, 0.2]);
  } else if (type === 'orn') {
    const b = [0.27, 0.2, 0.14], wt = [0.92, 0.9, 0.84], y = [0.92, 0.75, 0.2];
    P.push([SPH(0.22, 8, 6), mtx(0, 0, 0).multiply(new THREE.Matrix4().makeScale(0.9, 0.8, 2.2)), b]);
    P.push([SPH(0.13, 8, 6), mtx(0, 0.05, 0.48), wt]);
    P.push([BOXG(0.06, 0.06, 0.12), mtx(0, 0.02, 0.62), y]);
    P.push([BOXG(0.32, 0.04, 0.3), mtx(0, 0, -0.55), wt]);
    for (const s of [-1, 1]) P.push([BOXG(1.1, 0.04, 0.42), mtx(s * 0.62, 0.02, 0), b, 2, 0]);
  }
  return mergeAnimal(P);
}
function animalMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = sh => {
    litHook(sh);
    sh.uniforms.uAT = U.uTime;
    sh.vertexShader = 'attribute vec2 aLeg; attribute vec4 aAnim; uniform float uAT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      if(aLeg.x>-1.5&&aLeg.x<1.5&&aLeg.x!=0.0){
        float a=sin(uAT*aAnim.y+aAnim.x+(aLeg.x>0.0?0.0:3.14159))*aAnim.z;
        vec3 p=transformed-vec3(0.0,aLeg.y,0.0); float c=cos(a), s=sin(a);
        transformed=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c)+vec3(0.0,aLeg.y,0.0);
      } else if(aLeg.x>1.5&&aLeg.x<2.5){
        float a=sin(uAT*aAnim.y+aAnim.x)*aAnim.z*sign(transformed.x);
        vec3 p=transformed-vec3(0.0,aLeg.y,0.0); float c=cos(a), s=sin(a);
        transformed=vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z)+vec3(0.0,aLeg.y,0.0);
      } else if(aLeg.x>2.5){
        float a=aAnim.w*0.9;
        vec3 p=transformed-vec3(0.0,aLeg.y,0.3); float c=cos(a), s=sin(a);
        transformed=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c)+vec3(0.0,aLeg.y,0.3);
      }`);
  };
  return m;
}
function buildAnimals() {
  if (animalMeshes) for (const k in animalMeshes) { scene.remove(animalMeshes[k]); animalMeshes[k].geometry.dispose(); }
  animalMeshes = {}; animals = []; animalRegion = REGION.id;
  const mat = animalMaterial();
  for (const [k, A] of Object.entries(ANIMAL_TYPES)) {
    const M = new THREE.InstancedMesh(animalGeo(k), mat, A.max);
    M.geometry.setAttribute('aAnim', new THREE.InstancedBufferAttribute(new Float32Array(A.max * 4), 4).setUsage(THREE.DynamicDrawUsage));
    M.count = 0; M.frustumCulled = false; scene.add(M); animalMeshes[k] = M;
  }
  // Fast plassering per kart: dyrene har sine beiteområder
  let seed = 7; for (const c of REGION.id) seed = (seed * 31 + c.charCodeAt(0)) | 0;
  const r = mulberry32(seed);
  for (const [k, A] of Object.entries(ANIMAL_TYPES)) {
    let made = 0, tries = 0;
    while (made < A.groups && tries++ < 4000) {
      const x = (r() - 0.5) * (S - 600), z = (r() - 0.5) * (S - 600);
      if (!habitat(A, x, z)) continue;
      made++;
      const n = A.herd[0] + Math.floor(r() * (A.herd[1] - A.herd[0] + 1));
      for (let i = 0; i < n && animals.filter(a => a.k === k).length < A.max; i++) {
        const ax = x + (r() - 0.5) * 30, az = z + (r() - 0.5) * 30;
        animals.push({ k, A, x: ax, z: az, hx: x, hz: z, y: hAt(ax, az), hd: r() * TAU, st: 'graze', tm: r() * 8, sp: 0, ph: r() * 10, head: 0, alt: 0, vy: 0 });
      }
    }
  }
}
function habitat(A, x, z) {
  if (!isLand(x, z)) return A.where === 'coast' && hAt(x, z) < 1 && inMap(x, z, 400);
  if (A.where === 'coast') return false;
  const h = hAt(x, z); if (h < A.minH || h > A.maxH) return false;
  const g = gradAt(x, z); if (Math.hypot(g.gx, g.gz) > 0.55) return false;
  const [i, j] = cellOf(x, z), f = FOREST[i * N + j], u = URBAN[i * N + j];
  if (u > 20 || bldgAt(x, z, 40)) return false;
  if (A.where === 'forest') return f > 120;
  if (A.where === 'open') return f < 50;
  return f < 110;
}
// Dyrene beiter, rusler og flykter fra skiløperen. Fugler flyr opp og lander et stykke unna.
function updateAnimals(dt) {
  if (!animalMeshes || animalRegion !== REGION.id) buildAnimals();
  animalT += dt;
  const ski = mode === 'ski', tx = ski ? sk.pos.x : camCtl.tx, tz = ski ? sk.pos.z : camCtl.tz;
  const far = ski ? 1200 : camCtl.dist > 3200 ? 0 : 900 + camCtl.dist * 0.4;
  const cnt = {};
  for (const k in animalMeshes) cnt[k] = 0;
  const sp = ski ? sk.vel.length() : 0;
  for (const a of animals) {
    const A = a.A, d = dist2d(a.x, a.z, tx, tz);
    if (d > far + 200) continue;
    a.tm -= dt;
    if (A.soar) {
      // Havørna seiler i store sirkler
      a.ph += dt * 0.06; a.x = a.hx + Math.cos(a.ph) * 180; a.z = a.hz + Math.sin(a.ph) * 180; a.hd = Math.atan2(-Math.sin(a.ph), Math.cos(a.ph));
      a.y = Math.max(hAt(a.x, a.z), 0) + 140 + Math.sin(a.ph * 3) * 20; a.sp = 11;
    } else {
      const threat = ski && !sk.ride && d < (a.flee != null ? a.flee : A.flee);
      if (threat && a.st !== 'flee' && a.st !== 'fly') {
        a.st = A.bird ? 'fly' : 'flee'; a.tm = A.bird ? 2.5 + Math.random() * 2 : 4 + Math.random() * 3;
        a.hd = Math.atan2(a.x - tx, a.z - tz) + (Math.random() - 0.5) * 0.8;
        if (A.bird) { a.vy = 4 + Math.random() * 2; if (d < 30) sfx('flutter'); }
      }
      if (a.st === 'fly') {
        a.sp = A.run; a.alt = Math.max(0, a.alt + a.vy * dt); a.vy -= 1.6 * dt;
        if (a.tm <= 0 && a.alt <= 0.05) { a.st = 'graze'; a.tm = 5 + Math.random() * 10; a.alt = 0; a.hx = a.x; a.hz = a.z; }
      } else if (a.st === 'flee') { a.sp = A.run; if (a.tm <= 0) { a.st = 'graze'; a.tm = 4 + Math.random() * 8; a.hx = a.x; a.hz = a.z; } }
      else if (a.st === 'walk') { a.sp = A.walk; if (a.tm <= 0 || dist2d(a.x, a.z, a.tx, a.tz) < 2) { a.st = 'graze'; a.tm = 4 + Math.random() * 12; } else a.hd = Math.atan2(a.tx - a.x, a.tz - a.z); }
      else { a.sp = 0; if (a.tm <= 0) { a.st = 'walk'; a.tm = 6 + Math.random() * 10; a.tx = a.hx + (Math.random() - 0.5) * 140; a.tz = a.hz + (Math.random() - 0.5) * 140; } }
      if (a.sp > 0) {
        const nx = a.x + Math.sin(a.hd) * a.sp * dt, nz = a.z + Math.cos(a.hd) * a.sp * dt;
        if (a.st === 'fly' || (isLand(nx, nz) && !bldgAt(nx, nz, 1))) { a.x = nx; a.z = nz; } else { a.hd += Math.PI * (0.5 + Math.random()); a.st = 'graze'; a.tm = 2; }
      }
      a.y = hAt(a.x, a.z) + (A.bird ? a.alt : 0);
      a.head = lerp(a.head, a.st === 'graze' ? 1 : 0, 1 - Math.exp(-2 * dt));
      // Kollisjon med skiløperen
      if (ski && A.r > 0 && d < A.r + 0.6 && sp > 3 && sk.crash <= 0 && sk.ground) crash(`Straight into ${A.ub}!`, 'The animals on the mountain come first');
      // Like forbi i fart: et nesten-treff i flow-kjeden. Elgen er størst og gir mest.
      else if (ski && A.r > 0 && d < A.r + 3.5 && sp > 9) flowNear(a, A.ub.replace(/^an? /, ''), a.k === 'elg' ? 250 : a.k === 'rev' ? 150 : 120);
    }
    if (ski && d < 70 && !A.soar || ski && A.soar && d < 400) seeAnimal(a.k);
    if (d > far) continue;
    const M = animalMeshes[a.k], i = cnt[a.k]++;
    _av.set(a.x, a.y, a.z); _aq.setFromEuler(_ae.set(A.soar ? 0 : 0, a.hd, A.soar ? Math.sin(a.ph * 2) * 0.3 : 0)); _as.setScalar(1);
    M.setMatrixAt(i, _am.compose(_av, _aq, _as));
    const aa = M.geometry.attributes.aAnim.array;
    const flying = A.bird && a.st === 'fly';
    aa[i * 4] = a.ph; aa[i * 4 + 1] = A.soar ? 2.2 : flying ? 22 : a.sp * (a.k === 'rev' ? 3.5 : a.k === 'elg' ? 1.6 : 2.2); aa[i * 4 + 2] = A.soar ? 0.18 : flying ? 0.9 : A.bird ? 0 : Math.min(0.55, a.sp * 0.12); aa[i * 4 + 3] = a.head;
  }
  for (const k in animalMeshes) { const M = animalMeshes[k]; M.count = cnt[k]; M.instanceMatrix.needsUpdate = true; M.geometry.attributes.aAnim.needsUpdate = true; }
}
function seeAnimal(k) {
  if (!G.flags.seen) G.flags.seen = {};
  if (G.flags.seen[k]) return;
  G.flags.seen[k] = true;
  flash(`You saw ${ANIMAL_TYPES[k].ub}!`, '', 1.6);
  checkGoals();
}
