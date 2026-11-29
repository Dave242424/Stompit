/* ================= Snøkanoner ================= */
// Auto: kanonene går når naturlig snø mangler. På: lager snø hver natt, bedre føre, mer strøm. Av: sparer strøm, men løypene stenger uten naturlig snø.
const SNOW_MODES = { auto: 'Auto', on: 'Every night', off: 'Off' };
const snowMode = () => (G && G.snowMode) || 'auto';
const cannonMonths = mo => mo >= 10 || mo <= (has('snow2') ? 4 : 3);
// Strømregning i dag for snøproduksjonen
function cannonCost(T) {
  const mo = new Date(T.date).getMonth(), md = snowMode(); if (md === 'off' || !cannonMonths(mo) || T.summer) return 0;
  return G.slopes.reduce((s, P) => s + (P.cannons && (md === 'on' || P.minH < T.snowline) ? P.len / 1000 * 14000 * (has('snow2') ? 0.6 : 1) * (md === 'on' ? 1.35 : 1) : 0), 0);
}
// Om morgenen: kunstsnøen fra natta gjør løypene jevnere
function cannonDay(T) {
  T.snowmaking = cannonCost(T) > 0;
  if (snowMode() === 'on' && T.snowmaking) for (const P of G.slopes) if (P.cannons) P.wear = Math.max(0, (P.wear || 0) - 0.25);
}
function snowmakingBody() {
  const T = G.today, n = G.slopes.filter(P => P.cannons).length;
  if (!n) return `<div class="sec">Snowmaking</div><p class="muted">No pistes have snow guns. Choose snow guns when you make a piste (requires research).</p>`;
  let s = `<div class="sec">Snowmaking</div><div class="geartabs" role="group" aria-label="Snow guns">${Object.entries(SNOW_MODES).map(([k, v]) => `<button class="btn${snowMode() === k ? ' pri' : ''}" data-act="snowmode" data-id="${k}" aria-pressed="${snowMode() === k}">${v}</button>`).join('')}</div>`;
  s += `<dl class="kv"><dt>Pistes with snow guns</dt><dd>${n}</dd><dt>Power today</dt><dd>${kr(cannonCost(T))}</dd></dl>`;
  s += `<p class="muted">${snowMode() === 'auto' ? 'The guns run at night when there is too little natural snow.' : snowMode() === 'on' ? 'The guns run every night. The pistes get more even, but the power bill goes up.' : 'The guns are off. Pistes without natural snow close.'} At night you can see them spraying snow.</p>`;
  return s;
}

/* ---------- Kanonene i 3D ---------- */
let gunGroup = null, gunKey = null, guns = [], gunPts = null;
const GUN_N = 3000, gp = { p: new Float32Array(GUN_N * 3), v: new Float32Array(GUN_N * 3), age: new Float32Array(GUN_N), next: 0 };
function buildGuns() {
  if (gunGroup) { scene.remove(gunGroup); gunGroup.traverse(c => { if (c.geometry) c.geometry.dispose(); }); }
  gunGroup = new THREE.Group(); scene.add(gunGroup); guns = [];
  const parts = [], grey = [0.55, 0.58, 0.6], blue = [0.18, 0.42, 0.75], dark = [0.16, 0.18, 0.2];
  for (const P of G.slopes) {
    if (!P.cannons) continue;
    let side = 1;
    for (let s = 30; s < P.len2 - 20; s += 65) {
      const f = slopeFrame(P, s, 0), off = P.width / 2 + 2.5, x = f.x + f.nx * off * side, z = f.z + f.nz * off * side, y = hAt(x, z);
      // Viften peker inn over løypa og litt nedover bakken
      const ang = Math.atan2(-f.nx * side + f.tx * 0.4, -f.nz * side + f.tz * 0.4);
      parts.push([new THREE.CylinderGeometry(0.08, 0.1, 3.2, 6), mtx(x, y + 1.6, z), grey]);
      parts.push([new THREE.CylinderGeometry(0.55, 0.45, 1.1, 10), mtx(x + Math.sin(ang) * 0.4, y + 3.3, z + Math.cos(ang) * 0.4, Math.PI / 2 - 0.45, ang, 0, 'YXZ'), blue]);
      parts.push([new THREE.BoxGeometry(0.4, 0.5, 0.4), mtx(x, y + 0.25, z), dark]);
      guns.push({ x: x + Math.sin(ang) * 0.9, y: y + 3.5, z: z + Math.cos(ang) * 0.9, dx: Math.sin(ang), dz: Math.cos(ang), acc: Math.random() });
      side = -side;
    }
  }
  if (parts.length) gunGroup.add(new THREE.Mesh(mergeParts(parts), new THREE.MeshLambertMaterial({ vertexColors: true })));
}
function updateGuns(dt) {
  if (!G || !G.today) return;
  const key = G.slopes.filter(P => P.cannons).map(P => P.id).join(',');
  if (key !== gunKey) { gunKey = key; buildGuns(); }
  if (!gunPts) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(gp.p, 3).setUsage(THREE.DynamicDrawUsage));
    gunPts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xF4F8FF, size: 1.3, sizeAttenuation: true, transparent: true, opacity: 0.55, depthWrite: false }));
    gunPts.frustumCulled = false; scene.add(gunPts);
    for (let i = 0; i < GUN_N; i++) gp.p[i * 3 + 1] = -9999;
  }
  const m = minuteOf(), on = G.today.snowmaking && (m >= 21 * 60 || m < 7 * 60) && !G.today.summer;
  gunGroup.visible = !G.today.summer;
  const W = G.today.weather, wx = Math.cos(W.windDir || 0) * (W.wind || 2) * 0.25, wz = Math.sin(W.windDir || 0) * (W.wind || 2) * 0.25;
  if (on) {
    const cx = camera.position.x, cz = camera.position.z;
    for (const g of guns) {
      if (Math.abs(g.x - cx) > 900 || Math.abs(g.z - cz) > 900) continue;
      g.acc += dt * 40;
      while (g.acc >= 1) {
        g.acc--; const i = gp.next; gp.next = (gp.next + 1) % GUN_N;
        const sp = 11 + Math.random() * 6, spread = (Math.random() - 0.5) * 0.5;
        gp.p[i * 3] = g.x; gp.p[i * 3 + 1] = g.y; gp.p[i * 3 + 2] = g.z;
        gp.v[i * 3] = (g.dx + spread * g.dz) * sp; gp.v[i * 3 + 1] = 3 + Math.random() * 3; gp.v[i * 3 + 2] = (g.dz - spread * g.dx) * sp; gp.age[i] = 0;
      }
    }
  }
  for (let i = 0; i < GUN_N; i++) {
    if (gp.p[i * 3 + 1] < -9000) continue;
    gp.age[i] += dt;
    if (gp.age[i] > 3.2) { gp.p[i * 3 + 1] = -9999; continue; }
    const d = Math.exp(-0.9 * dt);
    gp.v[i * 3] = gp.v[i * 3] * d + wx * dt; gp.v[i * 3 + 1] = gp.v[i * 3 + 1] * d - 2.2 * dt; gp.v[i * 3 + 2] = gp.v[i * 3 + 2] * d + wz * dt;
    gp.p[i * 3] += gp.v[i * 3] * dt; gp.p[i * 3 + 1] += gp.v[i * 3 + 1] * dt; gp.p[i * 3 + 2] += gp.v[i * 3 + 2] * dt;
  }
  gunPts.geometry.attributes.position.needsUpdate = true;
}
