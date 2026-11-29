/* ================= Julemarked, fyrverkeri, fakkeltog og påskefjell ================= */
let seasonGroup = null, seasonKey = '', fw = null, torch = null, fires = [];
function seasonalOf(T) {
  const d = new Date(T.date), m = d.getMonth(), day = d.getDate(), wd = d.getDay();
  return {
    market: m === 11 && day <= 23 && !T.summer,
    newyear: (m === 11 && day === 31) || (m === 0 && day === 1),
    torch: !T.summer && ((m === 11 && day < 24 && (wd === 6 || day === 13)) || (m === 0 && day <= 20 && wd === 6)),
    easter: !!(T.holiday && T.holiday.name === 'Easter') && !T.summer,
  };
}
// Fyrverkeriet går fra 23:40 på nyttårsaften til 00:25 første nyttårsdag
function fireworksNow() {
  const T = G.today; if (!T) return false;
  const d = new Date(T.date), m = minuteOf();
  return (d.getMonth() === 11 && d.getDate() === 31 && m >= 1420) || (d.getMonth() === 0 && d.getDate() === 1 && m < 25);
}
// Morgenmelding og virkning på gjestene
function seasonalDay(T, loud) {
  const S = T.seasonal = seasonalOf(T);
  const toast = loud ? window.toast : () => {};
  if (S.market) { earn(30000, 'other'); if (new Date(T.date).getDate() === 1) toast('The Christmas market has opened by the base station! More tourists, and the hot chocolate is selling well.', 'gold'); }
  if (S.torch) toast(`Torchlight descent tonight at 6 pm on ${torchSlope() ? torchSlope().name : 'the hill'}.`, 'gold');
  if (S.easter && T.holiday && !G.flags['easter' + G.season]) { G.flags['easter' + G.season] = true; toast('Easter on the mountain! Bonfires on the peaks, oranges and chocolate. Lots more people want to ski.', 'gold'); }
  const d = new Date(T.date); if (d.getMonth() === 11 && d.getDate() === 31) toast('New Year’s Eve! The fireworks start at 11:40 pm.', 'gold');
}
const seasonTourF = T => { const S = T.seasonal || seasonalOf(T); return (S.market ? 1.3 : 1) * (S.torch ? 1.2 : 1) * (S.newyear ? 1.25 : 1); };
// Ledig og slak plass: ikke på hus, bygg, løyper eller ved heisstasjoner
function freeSpot(x, z, rMin, rMax, rad) {
  for (let r = rMin; r <= rMax; r += 12) for (let a = 0; a < 24; a++) {
    const px = x + Math.cos(a / 24 * TAU + r) * r, pz = z + Math.sin(a / 24 * TAU + r) * r;
    if (!isLand(px, pz) || hAt(px, pz) < 3) continue;
    const g = gradAt(px, pz); if (Math.hypot(g.gx, g.gz) > 0.2 || bldgAt(px, pz, rad)) continue;
    if (G.bldgs.some(B => dist2d(B.x, B.z, px, pz) < rad + Math.hypot(...(BLDG_SIZE[B.type] || [12, 10])) / 2)) continue;
    if (G.slopes.some(P => P.samples.some((s, k) => k % 2 === 0 && dist2d(s.x, s.z, px, pz) < rad + P.width / 2))) continue;
    if (G.lifts.some(L => dist2d(L.a.x, L.a.z, px, pz) < rad + 10 || dist2d(L.b.x, L.b.z, px, pz) < rad + 10)) continue;
    return { x: px, z: pz };
  }
  return null;
}
// Lyst løype med mest fall, ellers den lengste
function torchSlope() {
  const list = G.slopes.filter(P => !P.bike && P.drop > 60);
  return list.sort((a, b) => (b.lit ? 1000 : 0) + b.drop - (a.lit ? 1000 : 0) - a.drop)[0] || null;
}

/* ---------- Bygg pyntet for dagen ---------- */
function rebuildSeasonal() {
  if (seasonGroup) { scene.remove(seasonGroup); seasonGroup.traverse(c => { if (c.geometry) c.geometry.dispose(); }); }
  seasonGroup = new THREE.Group(); scene.add(seasonGroup); torch = null; fires = [];
  const T = G.today; if (!T) return;
  const S = T.seasonal || seasonalOf(T), L0 = G.lifts[0];
  if (S.market && L0) {
    const sp = freeSpot(L0.a.x, L0.a.z, 40, 320, 18);
    if (sp) {
      const y = hAt(sp.x, sp.z), g = new THREE.Group(); g.position.set(sp.x, y, sp.z);
      const lamp = new THREE.MeshBasicMaterial({ color: 0xFFD27A }), red = new THREE.MeshLambertMaterial({ color: 0x8C2B22 }), snow = new THREE.MeshLambertMaterial({ color: 0xF2F5F8 });
      for (let k = 0; k < 7; k++) {
        const a = k / 7 * TAU, x = Math.cos(a) * 11, z = Math.sin(a) * 11, h = new THREE.Group(); h.position.set(x, 0, z); h.rotation.y = -a - Math.PI / 2;
        h.add(box(3, 2.2, 2.2, k % 2 ? red : MAT.wood, 0, 1.1, 0)); const r = roofPrism(3.4, 1.2, 2.6, snow); r.position.y = 2.2; h.add(r);
        for (let q = 0; q < 6; q++) h.add(box(0.12, 0.12, 0.12, lamp, -1.5 + q * 0.6, 2.25, 1.15));
        g.add(h);
      }
      // Juletreet med lys og stjerne
      const green = new THREE.MeshLambertMaterial({ color: 0x1F5A3A });
      for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(3.2 - k * 0.8, 3.4, 10), green); c.position.y = 2.2 + k * 2.2; g.add(c); }
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.5), new THREE.MeshBasicMaterial({ color: 0xFFE07A })); star.position.y = 9.4; g.add(star);
      for (let q = 0; q < 26; q++) { const hh = 1.2 + Math.random() * 6.8, rr = (3.4 - hh * 0.36) * 0.95, a = Math.random() * TAU; const b = box(0.18, 0.18, 0.18, new THREE.MeshBasicMaterial({ color: [0xFFD27A, 0xFF5A5A, 0x7AC8FF][q % 3] }), Math.cos(a) * rr, hh, Math.sin(a) * rr); g.add(b); }
      seasonGroup.add(g);
    }
  }
  if (S.easter) {
    // Bål ved toppstasjonene med folk rundt
    const tops = G.lifts.filter(L => L.topH > 250).slice(0, 3);
    const n = tops.length * 7, C = n ? makeCrowd(n, ['torso', 'head', 'hat', 'upper', 'fore', 'thigh', 'shin', 'boot'], seasonGroup) : null;
    tops.forEach((L, li) => {
      const sp = freeSpot(L.b.x, L.b.z, 25, 160, 6) || { x: L.b.x + 30, z: L.b.z }, x = sp.x, z = sp.z, y = hAt(x, z), g = new THREE.Group(); g.position.set(x, y, z);
      for (let k = 0; k < 4; k++) { const log = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.6, 6), MAT.wood); log.rotation.set(Math.PI / 2 - 0.4, k * Math.PI / 4, 0); log.position.y = 0.3; g.add(log); }
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.6, 8), new THREE.MeshBasicMaterial({ color: 0xFF9A2A, transparent: true, opacity: 0.85 })); flame.position.y = 1.0; g.add(flame);
      const light = new THREE.PointLight(0xFF9A4A, 1.4, 24, 1.6); light.position.y = 1.5; g.add(light);
      seasonGroup.add(g); fires.push({ flame, light });
      for (let k = 0; k < 7; k++) {
        const b = k / 7 * TAU, px = x + Math.cos(b) * 2.6, pz = z + Math.sin(b) * 2.6, R = C.rig, i = li * 7 + k;
        R.root.position.set(px, hAt(px, pz), pz); R.root.rotation.set(0, Math.atan2(x - px, z - pz), 0); figPose(R, k % 3 ? 'watch' : 'clap', k);
        crowdColors(C, i, { jacket: SPECT_JACKETS[(i * 7) % SPECT_JACKETS.length], hat: SPECT_HATS[i % SPECT_HATS.length] }); crowdWrite(C, i);
      }
    });
    if (C) crowdFlush(C, true);
  }
  if (S.torch) {
    const P = torchSlope();
    if (P) {
      const n = 30, C = makeCrowd(n, ['torso', 'head', 'hat', 'upper', 'fore', 'thigh', 'shin', 'boot', 'ski'], seasonGroup);
      for (let i = 0; i < n; i++) crowdColors(C, i, { jacket: SPECT_JACKETS[(i * 5) % SPECT_JACKETS.length], hat: '#D12A2F' });
      crowdFlush(C, true);
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
      const glow = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xFFA040, size: 2.6, sizeAttenuation: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      glow.frustumCulled = false; seasonGroup.add(glow);
      torch = { P, C, n, glow };
    }
  }
}

/* ---------- Hver ramme ---------- */
const _tp = { x: 0, y: 0, z: 0 };
function updateSeasonal(dt) {
  const T = G.today; if (!T) return;
  const S = T.seasonal || (T.seasonal = seasonalOf(T)), key = T.day + ':' + JSON.stringify(S);
  if (key !== seasonKey) { seasonKey = key; rebuildSeasonal(); }
  const tm = U.uTime.value, m = minuteOf();
  for (const f of fires) { const k = 0.85 + Math.sin(tm * 13) * 0.08 + Math.sin(tm * 7.3) * 0.07; f.flame.scale.set(k, k * (0.9 + Math.sin(tm * 9) * 0.12), k); f.light.intensity = 0.8 + U.uNight.value * 1.4 * k; }
  // Fakkeltoget: kl. 18.00–18.45 glir en lang rekke med fakler ned løypa
  if (torch) {
    const on = m >= 1080 && m <= 1125, R = torch.C.rig, pos = torch.glow.geometry.attributes.position.array, P = torch.P;
    torch.glow.visible = on;
    const lead = (m - 1080) / 45 * (P.len2 + torch.n * 7);
    for (let i = 0; i < torch.n; i++) {
      const s = lead - i * 7, show = on && s > 0 && s < P.len2;
      if (show) {
        slopePoint(P, s, Math.sin(s / 22 + i * 0.3) * P.width * 0.25, _tp);
        const f = slopeFrame(P, clamp(s, 2, P.len2 - 2), 0);
        R.root.position.set(_tp.x, _tp.y - 0.28, _tp.z); R.root.rotation.set(0, Math.atan2(f.tx, f.tz), 0);
        figPose(R, 'stand', tm + i); figArm(R, 0, -1.1, -0.6, 0, 0.2);
        R.root.updateMatrixWorld(true); R.hand[0].getWorldPosition(_v);
        pos[i * 3] = _v.x; pos[i * 3 + 1] = _v.y + 0.35; pos[i * 3 + 2] = _v.z;
      } else { pos[i * 3 + 1] = -9999; }
      crowdWrite(torch.C, i, show ? null : { torso: 1, head: 1, hat: 1, upper: 1, fore: 1, thigh: 1, shin: 1, boot: 1, ski: 1 });
    }
    crowdFlush(torch.C); torch.glow.geometry.attributes.position.needsUpdate = true;
  }
  stepFireworks(dt, fireworksNow());
}

/* ---------- Fyrverkeri ---------- */
const FW_N = 2400;
function initFireworks() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FW_N * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(FW_N * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 9, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  pts.frustumCulled = false; scene.add(pts);
  fw = { pts, p: [], rockets: [], acc: 0, next: 0 };
}
const FW_COLS = [[1, 0.35, 0.3], [0.4, 0.8, 1], [1, 0.85, 0.35], [0.5, 1, 0.55], [1, 0.45, 0.9], [1, 1, 1]];
function stepFireworks(dt, on) {
  if (!fw) { if (!on) return; initFireworks(); }
  if (on) {
    fw.acc -= dt;
    if (fw.acc <= 0) {
      fw.acc = 0.35 + Math.random() * 0.6;
      // Fra bunnstasjonene og fra byen
      const src = G.lifts.length ? G.lifts[Math.floor(Math.random() * G.lifts.length)].a : { x: 0, z: 0 };
      const city = META.start || src, s = Math.random() < 0.5 ? src : city, x = s.x + (Math.random() - 0.5) * 300, z = s.z + (Math.random() - 0.5) * 300;
      fw.rockets.push({ x, y: Math.max(hAt(x, z), 0) + 2, z, vy: 55 + Math.random() * 20, t: 1.4 + Math.random() * 0.8, c: FW_COLS[Math.floor(Math.random() * FW_COLS.length)] });
    }
  }
  for (let i = fw.rockets.length - 1; i >= 0; i--) {
    const R = fw.rockets[i]; R.t -= dt; R.y += R.vy * dt; R.vy -= 12 * dt;
    fw.p.push({ x: R.x, y: R.y, z: R.z, vx: 0, vy: 0, vz: 0, life: 0.4, age: 0, c: [1, 0.8, 0.5] });
    if (R.t <= 0) {
      fw.rockets.splice(i, 1); sfx('boom', Math.hypot(R.x - camera.position.x, R.z - camera.position.z));
      for (let k = 0; k < 140; k++) {
        const u = Math.random() * 2 - 1, a = Math.random() * TAU, r = Math.sqrt(1 - u * u), sp = 24 + Math.random() * 10;
        fw.p.push({ x: R.x, y: R.y, z: R.z, vx: r * Math.cos(a) * sp, vy: u * sp, vz: r * Math.sin(a) * sp, life: 1.8 + Math.random() * 1.2, age: 0, c: R.c });
      }
    }
  }
  if (fw.p.length > FW_N) fw.p.splice(0, fw.p.length - FW_N);
  const pos = fw.pts.geometry.attributes.position.array, col = fw.pts.geometry.attributes.color.array;
  let n = 0;
  for (let i = fw.p.length - 1; i >= 0; i--) {
    const q = fw.p[i]; q.age += dt;
    if (q.age >= q.life) { fw.p.splice(i, 1); continue; }
    const drag = Math.exp(-1.6 * dt); q.vx *= drag; q.vz *= drag; q.vy = q.vy * drag - 6 * dt;
    q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
    const f = 1 - q.age / q.life;
    pos[n * 3] = q.x; pos[n * 3 + 1] = q.y; pos[n * 3 + 2] = q.z;
    col[n * 3] = q.c[0] * f; col[n * 3 + 1] = q.c[1] * f; col[n * 3 + 2] = q.c[2] * f; n++;
  }
  fw.pts.geometry.setDrawRange(0, n);
  fw.pts.geometry.attributes.position.needsUpdate = true; fw.pts.geometry.attributes.color.needsUpdate = true;
  fw.pts.visible = n > 0;
}
function clearSeasonal() { if (seasonGroup) { scene.remove(seasonGroup); seasonGroup = null; } seasonKey = ''; torch = null; fires = []; }
