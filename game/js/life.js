/* ================= Liv og stemning ================= */
// Når du bygger, vokser bygget opp av bakken i en sky av snø og støv. Der anlegget tjener penger, stiger små tall opp.
// Om ettermiddagen samles folk til afterski utenfor kafeene, under en lyslenke.
const LIFE = { anims: [], dust: null, money: {}, mt: 0, apres: null, t: 0 };

/* ---------- Snø og støv når noe bygges ---------- */
function dustInit() {
  if (LIFE.dust) return LIFE.dust;
  const n = 700, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), a = new Float32Array(n);
  for (let i = 0; i < n; i++) pos[i * 3 + 1] = -1e5;
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aA', new THREE.BufferAttribute(a, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 1100 } }, transparent: true, depthWrite: false,
    vertexShader: 'attribute float aA; varying float vA; uniform float uScale; void main(){ vA=aA; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=uScale*(0.7+1.6*(1.0-aA))/max(-mv.z,1.0); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'varying float vA; void main(){ vec2 c=gl_PointCoord-0.5; float r=length(c); if(r>0.5||vA<0.01) discard; gl_FragColor=vec4(vec3(0.92,0.93,0.95),vA*0.5*(1.0-smoothstep(0.12,0.5,r))); }',
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 25; pts.userData.noShadow = true; scene.add(pts);
  return (LIFE.dust = { pts, pos, a, vel: new Float32Array(n * 3), n, next: 0, live: 0 });
}
function dustPuff(x, z, r = 8, k = 24) {
  const D = dustInit(), y0 = hAt(x, z);
  for (let i = 0; i < k; i++) {
    const j = D.next; D.next = (D.next + 1) % D.n;
    const ang = Math.random() * TAU, rr = Math.sqrt(Math.random()) * r, sp = 1.5 + Math.random() * 3.5;
    D.pos[j * 3] = x + Math.cos(ang) * rr; D.pos[j * 3 + 1] = y0 + 0.4 + Math.random() * 1.2; D.pos[j * 3 + 2] = z + Math.sin(ang) * rr;
    D.vel[j * 3] = Math.cos(ang) * sp; D.vel[j * 3 + 1] = 1.5 + Math.random() * 3.5; D.vel[j * 3 + 2] = Math.sin(ang) * sp;
    D.a[j] = 1;
  }
  D.live = 2.2;
}
// Kalles for alt du bygger selv (se pushUndo)
function buildFX(kind, o) {
  if (!o) return;
  if (!LIFE.sfxT || performance.now() - LIFE.sfxT > 250) { sfx('build'); LIFE.sfxT = performance.now(); }
  if (kind === 'bldg') {
    const [w, d] = bsize(o.type); dustPuff(o.x, o.z, Math.hypot(w, d) / 2, 46);
    if (o.mesh) { o.mesh.scale.set(0.9, 0.02, 0.9); LIFE.anims.push({ m: o.mesh, t: 0, dur: 0.85 }); }
  } else if (kind === 'lift') { for (const p of o.path || [o.a, o.b]) dustPuff(p.x, p.z, 4, 9); }
  else if (o.samples) { const S = o.samples, st = Math.max(1, Math.round(S.length / 14)); for (let k = 0; k < S.length; k += st) dustPuff(S[k].x, S[k].z, (o.width || 6) / 2, 6); }
  else if (o.cx != null || o.x != null) dustPuff(o.cx != null ? o.cx : o.x, o.cz != null ? o.cz : o.z, 12, 26);
}
const easeBack = t => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

/* ---------- Penger som stiger opp der de tjenes ---------- */
function moneyAt(key, v) { LIFE.money[key] = (LIFE.money[key] || 0) + v; }
function moneyPops() {
  const host = $('bubbles'); if (!host || mode !== 'build' || camCtl.dist > 3200 || !SPEEDS[speedIdx]) { LIFE.money = {}; return; }
  const items = Object.entries(LIFE.money).filter(([, v]) => v >= 50).sort((a, b) => b[1] - a[1]).slice(0, 5);
  LIFE.money = {};
  for (const [key, v] of items) {
    const t = key[0], id = +key.slice(1), o = t === 'L' ? liftById(id) : t === 'B' ? G.bldgs.find(B => B.id === id) : t === 'X' ? XCS().find(X => X.id === id) : null; if (!o) continue;
    const p = t === 'L' ? o.a : t === 'X' ? o.samples[0] : o;
    _v.set(p.x, hAt(p.x, p.z) + 30, p.z); const d = _v.distanceTo(camera.position); _v.project(camera);
    if (_v.z > 1 || Math.abs(_v.x) > 0.92 || Math.abs(_v.y) > 0.9 || d > 3500) continue;
    const el = document.createElement('div'); el.className = 'mpop'; el.textContent = '+' + (v >= 10000 * FX ? krShort(v) : kr(v));
    el.style.left = Math.round((_v.x + 1) / 2 * innerWidth) + 'px'; el.style.top = Math.round((1 - _v.y) / 2 * innerHeight) + 'px';
    host.appendChild(el); setTimeout(() => el.remove(), 1900);
  }
}

/* ---------- Afterski ved kafeene ---------- */
function apresInit() {
  if (LIFE.apres) return LIFE.apres;
  const fig = new THREE.InstancedMesh(teamFigGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), 160);
  fig.setColorAt(0, new THREE.Color(1, 1, 1)); fig.count = 0; fig.frustumCulled = false; fig.userData.noShadow = true; scene.add(fig);
  const n = 240, geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const lamps = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.55, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
  lamps.frustumCulled = false; lamps.userData.noShadow = true; scene.add(lamps);
  return (LIFE.apres = { fig, lamps, pos, col });
}
const APRES_COL = [[1, 0.78, 0.38], [1, 0.42, 0.36], [0.45, 0.8, 1], [0.6, 1, 0.55], [1, 0.9, 0.5]];
function apresFrame() {
  const T = G && G.today; if (!T) return;
  const m = minuteOf(), on = m >= 920 && m <= 1150 && (T.skiers || 0) > 30 && !(mode === 'build' && camCtl.dist > 2600);
  const A = on || LIFE.apres ? apresInit() : null; if (!A) return;
  let nf = 0, nl = 0;
  if (on) {
    // Flest folk rundt 16:30, så går de hjem
    const peak = clamp(Math.min((m - 920) / 50, (1150 - m) / 70), 0, 1);
    const spots = G.bldgs.filter(B => B.type === 'apres' || B.type === 'cafe' || B.type === 'toprest' || B.type === 'hotel' || B.type === 'bakery').slice(0, 8);
    for (const B of spots) {
      const [w, d] = bsize(B.type), n = Math.round(clamp(T.skiers / 90, 4, 18) * peak), t = U.uTime.value;
      for (let i = 0; i < n && nf < 160; i++) {
        const h1 = hash2(B.id * 31 + i, 7), h2 = hash2(i * 17, B.id + 3), lx = (h1 - 0.5) * (w + 4), lz = d / 2 + 3 + h2 * 7;
        const [x, z] = toWorld(B.x, B.z, B.rot, lx, lz);
        const bob = Math.abs(Math.sin(t * (5 + h1 * 2) + i)) * 0.22 * (0.4 + 0.6 * h2);
        _v.set(x, hAt(x, z) + bob, z); _q.setFromEuler(_e.set(0, (B.rot || 0) + Math.PI + (h2 - 0.5) * 1.6 + Math.sin(t * 0.7 + i) * 0.3, Math.sin(t * 5 + i) * 0.06)); _s.set(1, 1, 1);
        _m4.compose(_v, _q, _s); A.fig.setMatrixAt(nf, _m4); A.fig.setColorAt(nf, _col.setRGB(...JACKETS[Math.floor(h1 * JACKETS.length) % JACKETS.length])); nf++;
      }
      // Lyslenke i en bue foran kafeen
      for (let k = 0; k <= 16 && nl < 240; k++) {
        const u = k / 16, lx = (u - 0.5) * (w + 6), lz = d / 2 + 6 - Math.sin(u * Math.PI) * 2.5, [x, z] = toWorld(B.x, B.z, B.rot, lx, lz);
        A.pos[nl * 3] = x; A.pos[nl * 3 + 1] = hAt(x, z) + 3.4 - Math.sin(u * Math.PI) * 0.8; A.pos[nl * 3 + 2] = z;
        const c = APRES_COL[k % APRES_COL.length], g = 0.35 + 0.65 * Math.max(U.uNight.value, 0.35) * peak * (0.85 + 0.15 * Math.sin(t * 3 + k));
        A.col[nl * 3] = c[0] * g; A.col[nl * 3 + 1] = c[1] * g; A.col[nl * 3 + 2] = c[2] * g; nl++;
      }
    }
  }
  A.fig.count = nf; A.fig.instanceMatrix.needsUpdate = true; if (A.fig.instanceColor) A.fig.instanceColor.needsUpdate = true;
  A.lamps.geometry.setDrawRange(0, nl); A.lamps.geometry.attributes.position.needsUpdate = true; A.lamps.geometry.attributes.color.needsUpdate = true;
}

/* ---------- Hver ramme ---------- */
function lifeFrame(dt) {
  // Bygg som vokser opp av bakken
  for (const a of LIFE.anims) { a.t = Math.min(1, a.t + dt / a.dur); const k = easeBack(a.t); a.m.scale.set(0.9 + 0.1 * a.t, Math.max(0.02, k), 0.9 + 0.1 * a.t); }
  LIFE.anims = LIFE.anims.filter(a => a.t < 1 || (a.m.scale.set(1, 1, 1), false));
  const D = LIFE.dust;
  if (D && D.live > 0) {
    D.live -= dt;
    for (let j = 0; j < D.n; j++) {
      if (D.a[j] <= 0) continue;
      D.vel[j * 3 + 1] -= 3.5 * dt; const drag = Math.exp(-1.6 * dt); D.vel[j * 3] *= drag; D.vel[j * 3 + 2] *= drag;
      D.pos[j * 3] += D.vel[j * 3] * dt; D.pos[j * 3 + 1] += D.vel[j * 3 + 1] * dt; D.pos[j * 3 + 2] += D.vel[j * 3 + 2] * dt;
      D.a[j] = Math.max(0, D.a[j] - dt / 1.6);
    }
    D.pts.geometry.attributes.position.needsUpdate = true; D.pts.geometry.attributes.aA.needsUpdate = true;
    D.pts.material.uniforms.uScale.value = 900 * renderer.getPixelRatio();
  }
  LIFE.mt += dt; if (LIFE.mt > 1.6) { LIFE.mt = 0; moneyPops(); }
  apresFrame();
}
