/* ================= Lotta: hinderet i løypene på Stomp Mountain ================= */
// En rund tegneseriefigur i rød dress, rød i fjeset, med armene ut til siden. Hun står i alle vanlige løyper (ikke i parken),
// omtrent hver 30. meter og på ulike steder i bredden. Treffer du henne, ramler du. Tett forbi eller over henne gir flow.
// Tegnes som én InstancedMesh (ett tegnekall) med de nærmeste figurene.
const LOTTA = { step: 30, max: 48, near: 260, list: [], mesh: null };

// Figuren: kuler og sylindre slått sammen til én geometri med farge per hjørne. Fronten er +z, føttene på y = 0.
function lottaGeo() {
  const parts = [], C = c => new THREE.Color(c);
  const add = (g, color, pos, rot, scl) => {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot || [0, 0, 0]))), new THREE.Vector3(...(scl || [1, 1, 1])));
    g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(m); parts.push([g, C(color)]);
  };
  const red = 0xD0262C, dark = 0x9E1A20, face = 0xE2574C, cheek = 0xC8323A, hair = 0xE6C065, ink = 0x1A1416, boot = 0x2A2D33, white = 0xF4F1EC;
  // Kroppen: rund og bred, dressen litt mørkere nederst
  add(new THREE.SphereGeometry(0.5, 18, 14), red, [0, 0.72, 0], null, [1.04, 1.08, 0.88]);
  add(new THREE.TorusGeometry(0.47, 0.035, 6, 24), dark, [0, 0.6, 0], [Math.PI / 2, 0, 0], [1.08, 0.92, 1]);
  add(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 4), dark, [0, 0.8, 0.445], [-0.1, 0, 0]);
  // Beina og støvlene
  for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.13, 0.12, 0.32, 10), red, [s * 0.19, 0.2, 0]);
    add(new THREE.BoxGeometry(0.2, 0.12, 0.32), boot, [s * 0.19, 0.06, 0.04]);
    // Armene ut til siden og litt opp, som et levende stoppskilt, med votter
    add(new THREE.CylinderGeometry(0.095, 0.085, 0.5, 8), red, [s * 0.66, 1.0, 0], [0, 0, -s * 1.05]);
    add(new THREE.SphereGeometry(0.1, 8, 6), boot, [s * 0.88, 1.13, 0]);
  }
  // Hodet: rødt i fjeset, røde kinn, blond hårknute og en lue med dusk
  add(new THREE.SphereGeometry(0.21, 16, 12), face, [0, 1.39, 0.01]);
  for (const s of [-1, 1]) {
    add(new THREE.SphereGeometry(0.055, 8, 6), cheek, [s * 0.11, 1.35, 0.165], null, [1, 0.8, 0.5]);
    add(new THREE.SphereGeometry(0.026, 6, 5), ink, [s * 0.072, 1.43, 0.188]);
  }
  add(new THREE.SphereGeometry(0.045, 8, 6), cheek, [0, 1.38, 0.21]);
  add(new THREE.TorusGeometry(0.06, 0.013, 4, 10, Math.PI), ink, [0, 1.31, 0.19], [0, 0, Math.PI]);
  add(new THREE.SphereGeometry(0.215, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hair, [0, 1.4, -0.025], [-0.25, 0, 0]);
  add(new THREE.SphereGeometry(0.09, 8, 6), hair, [0, 1.47, -0.2]);
  add(new THREE.SphereGeometry(0.2, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), red, [0, 1.47, 0], [-0.12, 0, 0], [1.05, 0.85, 1.05]);
  add(new THREE.TorusGeometry(0.19, 0.03, 6, 18), white, [0, 1.48, 0.005], [Math.PI / 2 - 0.12, 0, 0]);
  add(new THREE.SphereGeometry(0.07, 8, 6), white, [0, 1.68, -0.03]);
  // Slå sammen
  let n = 0; for (const [g] of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  for (const [g, c] of parts) {
    const P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++, o++) {
      pos[o * 3] = P.getX(i); pos[o * 3 + 1] = P.getY(i); pos[o * 3 + 2] = P.getZ(i);
      nor[o * 3] = N.getX(i); nor[o * 3 + 1] = N.getY(i); nor[o * 3 + 2] = N.getZ(i);
      col[o * 3] = c.r; col[o * 3 + 1] = c.g; col[o * 3 + 2] = c.b;
    }
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// Plasseres når fjellet bygges (fra mtnLifeInit): samme steder hver gang
function lottaInit() {
  if (LOTTA.mesh && LOTTA.mesh.parent) LOTTA.mesh.parent.remove(LOTTA.mesh);
  LOTTA.list = []; LOTTA.mesh = null;
  if (!MTN.built) return;
  const r = mulberry32(4242); let host = null;
  for (const P of Object.values(MTN.built.slopes)) {
    if (mtnNoPeople(P) || P._roll || !P.samples || !P.len2 || P.len2 < 120) continue;
    host = host || P.mesh;
    for (let s = 45 + r() * 15; s < P.len2 - 35; s += LOTTA.step * (0.8 + r() * 0.4)) {
      const lat = (r() * 2 - 1) * P.width * 0.38, F = slopeFrame(P, s, lat);
      LOTTA.list.push({ x: F.x, z: F.z, y: pisteY(F.x, F.z) - 0.05, up: Math.atan2(-F.tx, -F.tz), hd: Math.atan2(-F.tx, -F.tz), ph: r() * TAU, hit: 0, roll: 0, flowT: 0, over: 0 });
    }
  }
  if (!host || !LOTTA.list.length) return;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const m = new THREE.InstancedMesh(lottaGeo(), mat, LOTTA.max);
  m.frustumCulled = false; m.castShadow = true; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  host.add(m); LOTTA.mesh = m;
}

const _lM = new THREE.Matrix4(), _lQ = new THREE.Quaternion(), _lE = new THREE.Euler(0, 0, 0, 'YXZ'), _lP = new THREE.Vector3(), _lS = new THREE.Vector3(1, 1, 1);
// Hver frame (fra mtnLifeStep): treff, flow og de nærmeste figurene
function lottaStep(dt) {
  const m = LOTTA.mesh; if (!m) return;
  const cp = camera.position, p = sk.pos, sp = sk.vel.length(), t = U.uTime.value;
  const live = mode === 'ski' && !sk.ride && !sk.wing && !PLAY.menu && !RP.on;
  const canHit = live && sk.crash <= 0;
  const near = [];
  for (const L of LOTTA.list) {
    if (L.hit > 0) { L.hit -= dt; L.roll = lerp(L.roll, 1.45, 1 - Math.exp(-8 * dt)); } else L.roll = lerp(L.roll, 0, 1 - Math.exp(-3 * dt));
    const dx = p.x - L.x, dz = p.z - L.z, d2 = dx * dx + dz * dz;
    if (d2 < 900) {
      // Hun snur seg mot deg når du kommer
      const da = ((Math.atan2(dx, dz) - L.hd) % TAU + TAU * 1.5) % TAU - Math.PI; L.hd += clamp(da, -dt * 3, dt * 3);
      const d = Math.sqrt(d2), hy = p.y - L.y;
      if (canHit && L.hit <= 0 && d < 0.95 && hy < 1.75 && sp > 1.5) {
        L.hit = 4; crash('Ran into Lotta!', 'She is not moving. Go around her');
      } else if (canHit && L.hit <= 0 && d < 1.6 && hy >= 1.75 && !sk.ground && L.over < t) {
        L.over = t + 6;
        if (flowOn()) { const pv = flowAdd('animal', 250, 'Over Lotta'); if (pv) flowPop(`Over Lotta +${NF.format(pv)}`); }
        flash('Over Lotta!', '', 1.6);
      } else if (canHit && L.hit <= 0 && d < 3 && sk.ground && sp >= 9) flowNear(L, 'Lotta', 120);
    } else if (d2 > 3600) { const da = ((L.up - L.hd) % TAU + TAU * 1.5) % TAU - Math.PI; L.hd += da * Math.min(1, dt * 0.5); }
    const dc = (L.x - cp.x) ** 2 + (L.z - cp.z) ** 2;
    if (dc < LOTTA.near * LOTTA.near) near.push([dc, L]);
  }
  if (near.length > LOTTA.max) near.sort((a, b) => a[0] - b[0]);
  const n = Math.min(near.length, LOTTA.max);
  for (let i = 0; i < n; i++) {
    const L = near[i][1], sw = Math.sin(t * 2.2 + L.ph);
    // Vugger litt fra side til side. Når du har truffet henne, ligger hun på ryggen en stund.
    _lE.set(-L.roll, L.hd, sw * 0.06 * (1 - L.roll / 1.45)); _lQ.setFromEuler(_lE); _lP.set(L.x, L.y, L.z);
    _lM.compose(_lP, _lQ, _lS); m.setMatrixAt(i, _lM);
  }
  m.count = n; m.instanceMatrix.needsUpdate = true;
}
