/* ================= Liv i landsbyen ================= */
// Røyk fra pipene (mest når det er kaldt og om kvelden), damp fra stampene, folk som går mellom husene og
// tjenestene (langs veien når det går en vei der) og barn som aker i småbakkene om vinteren. Det er bare stemning:
// økonomien påvirkes ikke, og det tegnes bare når kameraet er nær nok til å se det.
const VL = { smoke: null, walk: null, sled: null, emit: [], emitT: 0, walkers: [], kids: [], planT: 0, spots: null, spotsV: -1, t: 0 };
const VL_MAXP = 900, VL_MAXW = 90, VL_MAXK = 10;

// Pipene merkes når husene bygges (kitChimney, stålpipene og stampene), i byggets eget rom. kind 0 = røyk, 1 = damp.
function smokeMark(K, x, y, z, kind = 0) { const v = new THREE.Vector3(x, y, z); if (K.base) v.applyMatrix4(K.base); (K.smoke || (K.smoke = [])).push([v.x, v.y, v.z, kind]); }

/* ---------- Røyk og damp ---------- */
function vlSmokeInit() {
  if (VL.smoke) return VL.smoke;
  const n = VL_MAXP, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), a = new Float32Array(n), k = new Float32Array(n), sd = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3 + 1] = -1e5; sd[i] = Math.random(); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('aA', new THREE.BufferAttribute(a, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aK', new THREE.BufferAttribute(k, 1).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('aS', new THREE.BufferAttribute(sd, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 900 }, uNight: U.uNight, uSunCol: U.uSunCol },
    transparent: true, depthWrite: false,
    vertexShader: `attribute float aA; attribute float aK; attribute float aS; varying float vA; varying float vK; varying float vS;
      uniform float uScale; void main(){ vA = aA; vK = aK; vS = aS; vec4 mv = modelViewMatrix * vec4(position, 1.0);
      float life = 1.0 - aA; gl_PointSize = min(uScale * (aK > 0.5 ? 0.45 + 1.1 * life : 0.4 + 2.0 * life) * (0.8 + 0.4 * aS) / max(-mv.z, 1.0), 36.0 * uScale / 900.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vA; varying float vK; varying float vS; uniform float uNight; uniform vec3 uSunCol;
      void main(){ vec2 c = gl_PointCoord - 0.5; float r = length(c); if (r > 0.5 || vA <= 0.0) discard;
        float life = 1.0 - vA, fade = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.55, 1.0, life));
        // Litt ujevn kant, så røyken ser luftig ut og ikke som runde baller
        float n = 0.5 + 0.5 * sin(c.x * 19.0 + vS * 40.0) * sin(c.y * 17.0 - vS * 23.0);
        float a = (1.0 - smoothstep(0.08, 0.5, r + n * 0.08)) * fade * (vK > 0.5 ? 0.18 : 0.24) * (1.0 - 0.45 * uNight);
        vec3 col = vK > 0.5 ? vec3(0.93, 0.94, 0.96) : mix(vec3(0.6, 0.6, 0.62), vec3(0.8, 0.8, 0.82), life);
        col *= mix(vec3(1.0), uSunCol * 0.6 + 0.35, 0.35) * (1.0 - 0.8 * uNight);
        gl_FragColor = vec4(col, a); }`,
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 24; pts.userData.noShadow = true; scene.add(pts);
  return (VL.smoke = { pts, pos, a, k, vel: new Float32Array(n * 3), life: new Float32Array(n), n, next: 0 });
}
// Hvor kameraet ser: i byggemodus midten av bildet, på ski skiløperen
function vlFocus() { return mode === 'ski' && sk.model ? { x: sk.pos.x, z: sk.pos.z, far: false } : typeof WALK !== 'undefined' && WALK.on ? { x: WALK.x, z: WALK.z, far: false } : { x: camCtl.tx, z: camCtl.tz, far: camCtl.dist > 1100 }; }
function vlEmitters(F) {
  VL.emit = [];
  if (F.far) return;
  for (const B of G.bldgs) {
    const L = B.mesh && B.mesh.userData.smoke; if (!L || !L.length) continue;
    if (Math.abs(B.x - F.x) > 520 || Math.abs(B.z - F.z) > 520) continue;
    B.mesh.updateMatrixWorld();
    for (const [x, y, z, kind] of L) { const v = B.mesh.localToWorld(new THREE.Vector3(x, y, z)); VL.emit.push({ x: v.x, y: v.y, z: v.z, kind, ph: Math.random() }); }
  }
  // Ovnsrøret på betjeningshyttene ved heisene (heisgruppa står i origo, så punktene er alt i verdenskoordinater)
  for (const L of G.lifts) {
    const S = L.mesh && L.mesh.userData.smoke; if (!S) continue;
    for (const [x, y, z, kind] of S) if (Math.abs(x - F.x) < 520 && Math.abs(z - F.z) < 520) VL.emit.push({ x, y, z, kind, ph: Math.random() });
  }
}
function vlSmokeFrame(dt, F) {
  if (!VL.emit.length && !VL.smoke) return;
  const S = vlSmokeInit(), T = G.today, W = T ? T.weather : { temp: -5, wind: 2, windDir: 0 }, m = minuteOf();
  // Kaldt og kveld: alle pipene ryker. Sommer: bare noen (det lages mat), og dampen synes mindre.
  const cold = T && T.summer ? 0.12 : clamp((8 - W.temp) / 12, 0.25, 1), eve = m > 960 || m < 480 ? 1.4 : 1;
  const wx = Math.cos(W.windDir || 0) * Math.min(W.wind || 2, 8) * 0.12, wz = Math.sin(W.windDir || 0) * Math.min(W.wind || 2, 8) * 0.12;
  if (!F.far) for (const e of VL.emit) {
    const rate = e.kind ? (T && T.summer ? 0.8 : 1.6) : 1.3 * cold * eve * (0.6 + 0.8 * e.ph);
    if (Math.random() > rate * dt) continue;
    const j = S.next; S.next = (S.next + 1) % S.n;
    S.pos[j * 3] = e.x + (Math.random() - 0.5) * (e.kind ? 1.4 : 0.25); S.pos[j * 3 + 1] = e.y; S.pos[j * 3 + 2] = e.z + (Math.random() - 0.5) * (e.kind ? 1.4 : 0.25);
    S.vel[j * 3] = (Math.random() - 0.5) * 0.2; S.vel[j * 3 + 1] = e.kind ? 0.35 + Math.random() * 0.2 : 0.7 + Math.random() * 0.45; S.vel[j * 3 + 2] = (Math.random() - 0.5) * 0.2;
    S.life[j] = e.kind ? 2.0 + Math.random() * 0.8 : 4 + Math.random() * 2; S.a[j] = 1; S.k[j] = e.kind;
  }
  const t = VL.t;
  for (let j = 0; j < S.n; j++) {
    if (S.a[j] <= 0) continue;
    const h = 1 - S.a[j];
    // Vinden tar tak i røyken når den kommer høyere opp, og den virvler litt
    S.vel[j * 3] += (wx * (0.4 + h) - S.vel[j * 3]) * dt * 0.6 + Math.sin(t * 1.3 + j) * 0.05 * dt;
    S.vel[j * 3 + 2] += (wz * (0.4 + h) - S.vel[j * 3 + 2]) * dt * 0.6 + Math.cos(t * 1.1 + j * 0.7) * 0.05 * dt;
    S.vel[j * 3 + 1] *= Math.exp(-0.12 * dt);
    S.pos[j * 3] += S.vel[j * 3] * dt; S.pos[j * 3 + 1] += S.vel[j * 3 + 1] * dt; S.pos[j * 3 + 2] += S.vel[j * 3 + 2] * dt;
    S.a[j] = Math.max(0, S.a[j] - dt / S.life[j]);
    if (S.a[j] <= 0) S.pos[j * 3 + 1] = -1e5;
  }
  const g = S.pts.geometry; g.attributes.position.needsUpdate = true; g.attributes.aA.needsUpdate = true; g.attributes.aK.needsUpdate = true;
  S.pts.material.uniforms.uScale.value = 900 * renderer.getPixelRatio() * (innerHeight / 900);
}

/* ---------- Folk som går i landsbyen ---------- */
const VL_SERV = new Set(['cafe', 'shop', 'rental', 'hotel', 'grocery', 'bakery', 'apres', 'inn', 'sauna', 'hall', 'craft']);
function vlInitMeshes() {
  if (VL.walk) return;
  VL.walk = new THREE.InstancedMesh(teamFigGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), VL_MAXW + VL_MAXK);
  VL.walk.setColorAt(0, new THREE.Color(1, 1, 1)); VL.walk.count = 0; VL.walk.frustumCulled = false; VL.walk.userData.noShadow = true; scene.add(VL.walk);
  VL.sled = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.12, 1.0), new THREE.MeshLambertMaterial({ color: 0xC8302A }), VL_MAXK);
  VL.sled.count = 0; VL.sled.frustumCulled = false; VL.sled.userData.noShadow = true; scene.add(VL.sled);
}
// Foran et bygg: der døra er (byggene vender +z mot veien)
const vlFront = B => { const [, d] = bsize(B.type), [x, z] = toWorld(B.x, B.z, B.rot, (hash2(B.id, 3) - 0.5) * 3, d / 2 + 2.5); return { x, z }; };
// Veien mellom to steder: langs fortauet når begge ligger ved samme vei, ellers rett fram
function vlPath(a, b) {
  const pts = [a];
  // Gangstier først (folk går midt på stien), så veier (på fortauet)
  if (G.roads && G.roads.length) for (const kind of ['path', 'road']) {
    const h = roadHashAll(), lim = kind === 'path' ? 22 : 30, fa = hashNear(h, a.x, a.z, lim, kind), fb = hashNear(h, b.x, b.z, lim, kind);
    if (fa && fb && fa.R === fb.R && Math.abs(fa.k - fb.k) > 1) {
      const R = fa.R, S = R.samples, st = fa.k < fb.k ? 1 : -1, side = kind === 'path' ? 0.35 : R.style === 'street' ? R.width / 2 - 0.9 : R.width / 2 + 0.9;
      // Fortauet på den siden der startpunktet ligger
      const q0 = S[Math.max(0, fa.k - 1)], q1 = S[Math.min(S.length - 1, fa.k + 1)], tx = q1.x - q0.x, tz = q1.z - q0.z, sgn = Math.sign((a.x - S[fa.k].x) * -tz + (a.z - S[fa.k].z) * tx) || 1;
      for (let k = fa.k; k !== fb.k + st; k += st) {
        const p0 = S[Math.max(0, k - 1)], p1 = S[Math.min(S.length - 1, k + 1)], lx = p1.x - p0.x, lz = p1.z - p0.z, l = Math.hypot(lx, lz) || 1;
        pts.push({ x: S[k].x - lz / l * side * sgn, z: S[k].z + lx / l * side * sgn });
      }
      break;
    }
  }
  pts.push(b);
  let len = 0; for (let i = 1; i < pts.length; i++) len += dist2d(pts[i - 1].x, pts[i - 1].z, pts[i].x, pts[i].z);
  return { pts, len };
}
const VL_BAR = new Set(['apres', 'inn', 'hall', 'toprest', 'cafe']);
function vlSpawnWalker(houses, servs) {
  const H = houses[Math.floor(Math.random() * houses.length)], near = servs.filter(S => dist2d(S.x, S.z, H.x, H.z) < 450);
  // Om kvelden går folk til afterskibaren og kroa, og etter klokka åtte hjem igjen i små flokker
  const m = minuteOf(), eve = m > 960 && m < 1400, bars = eve ? near.filter(S => VL_BAR.has(S.type)) : [];
  const dest = bars.length && Math.random() < 0.75 ? bars[Math.floor(Math.random() * bars.length)] : near.length && Math.random() < 0.8 ? near[Math.floor(Math.random() * near.length)] : houses[Math.floor(Math.random() * houses.length)];
  if (!dest || dest === H) return;
  const out = eve && VL_BAR.has(dest.type) ? m < 1200 ? Math.random() < 0.8 : Math.random() < 0.15 : Math.random() < 0.5, a = vlFront(out ? H : dest), b = vlFront(out ? dest : H), P = vlPath(a, b);
  if (P.len < 8 || P.len > 700) return;
  // Familier og venner går sammen, to eller tre ved siden av hverandre (flere i følge om kvelden)
  const n = eve ? 2 + Math.floor(Math.random() * 3) : Math.random() < 0.35 ? 2 + (Math.random() < 0.3 ? 1 : 0) : 1, sp = 1.15 + Math.random() * 0.35;
  for (let i = 0; i < n && VL.walkers.length < VL_MAXW; i++) VL.walkers.push({ P, d: -i * 0.9, sp, off: (i - (n - 1) / 2) * 0.75, col: JACKETS[Math.floor(Math.random() * JACKETS.length)], kid: i > 0 && Math.random() < 0.4, ph: Math.random() * 6 });
}
const vlAt = (P, d) => { let left = d; for (let i = 1; i < P.pts.length; i++) { const a = P.pts[i - 1], b = P.pts[i], l = dist2d(a.x, a.z, b.x, b.z); if (left <= l || i === P.pts.length - 1) { const f = l ? clamp(left / l, 0, 1) : 0; return { x: lerp(a.x, b.x, f), z: lerp(a.z, b.z, f), dx: (b.x - a.x) / (l || 1), dz: (b.z - a.z) / (l || 1) }; } left -= l; } return { x: P.pts[0].x, z: P.pts[0].z, dx: 0, dz: 1 }; };
// Akebakker: små skråninger rett ved husene (finnes på nytt når landsbyen endres)
function vlSledSpots(houses) {
  const out = [];
  for (const H of houses) {
    if (out.length >= 3) break;
    for (let a = 0; a < TAU && out.length < 3; a += 0.7) for (const r of [45, 70]) {
      const x = H.x + Math.cos(a) * r, z = H.z + Math.sin(a) * r; if (!inMap(x, z) || bldgAt(x, z, 8)) continue;
      const g = gradAt(x, z), sl = Math.hypot(g.gx, g.gz); if (sl < 0.12 || sl > 0.32) continue;
      if (out.some(o => dist2d(o.x, o.z, x, z) < 60)) continue;
      const dx = -g.gx / sl, dz = -g.gz / sl, ex = x + dx * 22, ez = z + dz * 22; if (bldgAt(ex, ez, 6) || hAt(ex, ez) < 1.5) continue;
      out.push({ x, z, dx, dz, len: 22 }); break;
    }
  }
  return out;
}
function vlPeopleFrame(dt, F) {
  const T = G.today; if (!T) return;
  const houses = G.bldgs.filter(B => VSTYLE[B.type]), m = minuteOf();
  if (!houses.length && !VL.walkers.length) { if (VL.walk) VL.walk.count = 0; if (VL.sled) VL.sled.count = 0; return; }
  vlInitMeshes();
  const beds = houses.reduce((s, B) => s + VSTYLE[B.type].beds, 0);
  // Flest ute om ettermiddagen og tidlig kveld, nesten ingen om natta
  const dayK = m < 420 || m > 1415 ? 0.05 : m < 600 ? 0.4 : m < 900 ? 0.65 : m < 1260 ? 1 : 0.8;
  const want = F.far ? 0 : Math.round(clamp(beds / 4, 3, VL_MAXW) * dayK);
  VL.planT -= dt;
  if (VL.planT <= 0) {
    VL.planT = 0.6;
    const servs = G.bldgs.filter(B => VL_SERV.has(B.type));
    if (VL.walkers.length < want && houses.length) vlSpawnWalker(houses, servs);
    if (VL.spotsV !== G.bldgs.length) { VL.spotsV = G.bldgs.length; VL.spots = vlSledSpots(houses); }
  }
  const M = VL.walk, sp = SPEEDS[speedIdx] ? Math.min(4, SPEEDS[speedIdx]) : 0, t = VL.t;
  let n = 0;
  VL.walkers = VL.walkers.filter(w => (w.d += w.sp * dt * sp) < w.P.len + 1);
  for (const w of VL.walkers) {
    if (w.d < 0 || n >= VL_MAXW) continue;
    const q = vlAt(w.P, w.d), sx = -q.dz, sz = q.dx, x = q.x + sx * w.off, z = q.z + sz * w.off, s = w.kid ? 0.62 : 1;
    const bob = Math.abs(Math.sin(t * 7.5 * w.sp + w.ph)) * 0.06 * (sp ? 1 : 0);
    _v.set(x, hAt(x, z) - 0.05 + bob, z); _q.setFromEuler(_e.set(0, Math.atan2(q.dx, q.dz), Math.sin(t * 7.5 * w.sp + w.ph) * 0.04)); _s.set(s, s, s);
    M.setMatrixAt(n, _m4.compose(_v, _q, _s)); M.setColorAt(n, _col.setRGB(...w.col)); n++;
  }
  // Barn på akebrett om vinteren, på dagtid: ned bakken, og så gå opp igjen
  let ns = 0;
  const sledOn = !T.summer && m > 560 && m < 960 && !F.far && VL.spots && VL.spots.length;
  if (sledOn) for (let si = 0; si < VL.spots.length; si++) {
    const o = VL.spots[si];
    for (let k = 0; k < 3 && n < VL_MAXW + VL_MAXK && ns < VL_MAXK; k++) {
      const cyc = 22, ph = ((t * (sp ? 1 : 0) * 0.6 + k * 7.3 + si * 3.1) % cyc) / cyc, down = ph < 0.3, f = down ? smooth(0, 0.3, ph) : 1 - (ph - 0.3) / 0.7;
      const x = o.x + o.dx * o.len * f + (k - 1) * 1.6, z = o.z + o.dz * o.len * f, y = hAt(x, z), ry = Math.atan2(o.dx, o.dz) + (down ? 0 : Math.PI);
      _v.set(x, y + (down ? -0.45 : -0.05), z); _q.setFromEuler(_e.set(down ? -0.25 : 0, ry, 0)); _s.set(0.6, down ? 0.5 : 0.6, 0.6);
      M.setMatrixAt(n, _m4.compose(_v, _q, _s)); M.setColorAt(n, _col.setRGB(...JACKETS[(si * 3 + k) % JACKETS.length])); n++;
      // Akebrettet: under barnet ned bakken, på slep bak barnet opp igjen
      const bx = down ? x : x - o.dx * 1.1, bz = down ? z : z - o.dz * 1.1;
      _v.set(bx, hAt(bx, bz) + 0.08, bz); _q.setFromEuler(_e.set(0, Math.atan2(o.dx, o.dz), 0)); _s.set(1, 1, 1);
      VL.sled.setMatrixAt(ns++, _m4.compose(_v, _q, _s));
    }
  }
  M.count = n; M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true;
  VL.sled.count = ns; VL.sled.instanceMatrix.needsUpdate = true;
}

/* ---------- Hver ramme ---------- */
/* ---------- Kveldslys: levende lys i vinduene og fakler langs stiene ---------- */
// Lysene er punkter som flakker hver for seg. De tennes når det mørkner, og faklene har en stolpe som står der hele tida om vinteren.
const VLL = { pts: null, posts: null, key: '', max: 1200 };
function vllInit() {
  if (VLL.pts) return;
  const n = VLL.max, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aSz', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('aPh', new THREE.BufferAttribute(new Float32Array(n), 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uScale: { value: 600 }, uNight: { value: 0 } },
    vertexShader: `attribute vec3 aCol; attribute float aSz; attribute float aPh; uniform float uT; uniform float uScale; varying vec3 vC;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        float fl = 0.78 + 0.22 * sin(uT * 9.0 + aPh * 6.3) * sin(uT * 5.3 + aPh * 13.1) + 0.08 * sin(uT * 23.0 + aPh * 3.0);
        gl_PointSize = clamp(aSz * uScale * fl / max(-mv.z, 1.0), 1.0, 70.0); vC = aCol * fl; }`,
    fragmentShader: `uniform float uNight; varying vec3 vC; void main(){ vec2 c = gl_PointCoord - 0.5; float r = length(c); float a = 1.0 - smoothstep(0.0, 0.5, r); a = a * a * uNight; if (a < 0.01) discard; gl_FragColor = vec4(vC * a, a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  VLL.pts = new THREE.Points(g, mat); VLL.pts.frustumCulled = false; VLL.pts.renderOrder = 5; VLL.pts.userData.noShadow = true; scene.add(VLL.pts);
  const pg = mergeParts([[new THREE.CylinderGeometry(0.045, 0.06, 1.35, 6), mtx(0, 0.67, 0), [0.28, 0.2, 0.13]], [new THREE.CylinderGeometry(0.09, 0.06, 0.18, 6), mtx(0, 1.38, 0), [0.15, 0.12, 0.1]]]);
  VLL.posts = new THREE.InstancedMesh(pg, new THREE.MeshLambertMaterial({ vertexColors: true }), 400); VLL.posts.count = 0; VLL.posts.frustumCulled = false; scene.add(VLL.posts);
}
function vlLights(F) {
  const nPath = typeof ROADS_G === 'function' ? ROADS_G().filter(R => R.kind === 'path').length : 0;
  const key = Math.round(F.x / 80) + ',' + Math.round(F.z / 80) + ',' + G.bldgs.length + ',' + nPath + ',' + (typeof RV !== 'undefined' ? RV : 0) + ',' + F.far;
  if (key === VLL.key) return; VLL.key = key; vllInit();
  const g = VLL.pts.geometry, P = g.attributes.position.array, C = g.attributes.aCol.array, S = g.attributes.aSz.array, H = g.attributes.aPh.array, v = new THREE.Vector3();
  let n = 0, np = 0;
  const put = (x, y, z, r, gg, b, sz) => { if (n >= VLL.max) return; P[n * 3] = x; P[n * 3 + 1] = y; P[n * 3 + 2] = z; C[n * 3] = r; C[n * 3 + 1] = gg; C[n * 3 + 2] = b; S[n] = sz; H[n] = Math.random() * 10; n++; };
  if (!F.far) {
    for (const B of G.bldgs) {
      const W = B.mesh && B.mesh.userData.wins; if (!W || Math.abs(B.x - F.x) > 650 || Math.abs(B.z - F.z) > 650) continue;
      B.mesh.updateMatrixWorld();
      for (const [x, y, z] of W) { v.set(x, y, z); B.mesh.localToWorld(v); put(v.x, v.y, v.z, 1, 0.62, 0.26, 0.2); }
    }
    // Fakler langs gangstiene: en for hver fjortende meter, annenhver side
    if (nPath) for (const R of ROADS_G()) {
      if (R.kind !== 'path' || !R.samples || R.samples.length < 2) continue;
      let acc = 7, side = 1;
      for (let i = 1; i < R.samples.length; i++) {
        const a = R.samples[i - 1], b = R.samples[i], l = dist2d(a.x, a.z, b.x, b.z); if (!l) continue;
        acc += l; if (acc < 14) continue; acc = 0; side = -side;
        if (Math.abs(b.x - F.x) > 650 || Math.abs(b.z - F.z) > 650 || np >= 400) continue;
        const o = (R.width || 2.4) / 2 + 0.7, x = b.x - (b.z - a.z) / l * o * side, z = b.z + (b.x - a.x) / l * o * side, y = hAt(x, z);
        _m4.makeTranslation(x, y - 0.05, z); VLL.posts.setMatrixAt(np++, _m4);
        put(x, y + 1.55, z, 1, 0.5, 0.14, 0.55); put(x, y + 1.75, z, 1, 0.78, 0.35, 0.3);
      }
    }
  }
  g.setDrawRange(0, n); for (const k of ['position', 'aCol', 'aSz', 'aPh']) g.attributes[k].needsUpdate = true;
  VLL.posts.count = np; VLL.posts.instanceMatrix.needsUpdate = true;
}
function vlLightsFrame() {
  if (!VLL.pts) return;
  const night = U.uNight.value, u = VLL.pts.material.uniforms;
  u.uT.value = VL.t; u.uNight.value = smooth(0.2, 0.6, night); u.uScale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * DEG / 2));
  VLL.pts.visible = night > 0.2; VLL.posts.visible = !isSummer() || night > 0.2;
}
function villageLife(dt) {
  if (!G || typeof scene === 'undefined') return;
  VL.t += dt; const F = vlFocus();
  VL.emitT -= dt; if (VL.emitT <= 0) { VL.emitT = 0.5; vlEmitters(F); vlLights(F); }
  vlSmokeFrame(dt, F); vlPeopleFrame(dt, F); vlLightsFrame();
}
