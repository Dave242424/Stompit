/* ================= Barneområde og skiskole ================= */
// Barneområdet er en lekeplass i snøen med figurer, port og tunnel. Det trekker barnefamilier og gjør nybegynnerne gladere.
// Skiskolen synes i bakken: en skilærer i rød jakke kjører først, og en rekke barn følger i samme spor.
BLDG_TYPES.kids = { name: 'Kids’ area', cost: 2.5e6, daily: 4000, desc: 'A snow playground with a snowman, a troll, a rainbow arch and a tunnel. More families come, and beginners are happier. Put it next to a magic carpet or a green piste.' };
BLDG_TECH.kids = 'carpet';
BLDG_SIZE.kids = [30, 22];
BLDG_NAME_SHORT.kids = 'Kids’ area';
WISH.kids = { say: () => 'The kids should have had a kids’ area!', list: () => 'A kids’ area for the little ones', hint: 'Build a kids’ area next to the magic carpet or a green piste.' };
const kidsF = () => hasBldg('kids') ? 1 : 0;

/* ---------- Figurene i barneområdet ---------- */
function kidsMesh(B, g) {
  const y0 = 0.95, M = c => new THREE.MeshLambertMaterial({ color: c }), white = M(0xF4F6F8), coal = M(0x22262A), carrot = M(0xF07A2A);
  const ball = (r, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat); m.position.set(x, y, z); g.add(m); return m; };
  // Snømann med gulrotnese og hatt
  ball(1.1, white, -9, y0 + 1, -5); ball(0.8, white, -9, y0 + 2.5, -5); ball(0.55, white, -9, y0 + 3.6, -5);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.5, 8), carrot); nose.rotation.x = Math.PI / 2; nose.position.set(-9, y0 + 3.6, -4.4); g.add(nose);
  for (const s of [-1, 1]) ball(0.07, coal, -9 + s * 0.2, y0 + 3.78, -4.52);
  g.add(box(0.9, 0.08, 0.9, coal, -9, y0 + 4.08, -5)); g.add(box(0.55, 0.5, 0.55, coal, -9, y0 + 4.35, -5));
  // Troll med stor nese, ører og lav i håret
  const troll = M(0x6B5236), moss = M(0x5E7A3A);
  g.add(box(1.4, 2, 1, troll, 8, y0 + 1, -6)); ball(0.8, troll, 8, y0 + 2.6, -6); ball(0.32, troll, 8, y0 + 2.45, -5.25);
  for (const s of [-1, 1]) { ball(0.22, troll, 8 + s * 0.8, y0 + 2.75, -6); g.add(box(0.35, 1.4, 0.35, troll, 8 + s * 0.45, y0 - 0.2, -6)); }
  ball(0.5, moss, 8, y0 + 3.2, -6.1);
  // Regnbueport ved inngangen
  const cols = [0xD12A2F, 0xF07A2A, 0xF0B94C, 0x1E9A4B, 0x1E5BD0, 0x7A3FB0];
  cols.forEach((c, i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(3.6 - i * 0.22, 0.12, 6, 24, Math.PI), M(c)); r.position.set(0, y0, 9.5); g.add(r); });
  // Tunnel å kjøre gjennom, og en liten hoppkul
  const tun = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 6, 16, 1, true, 0, Math.PI), new THREE.MeshLambertMaterial({ color: 0x2FA3C9, side: THREE.DoubleSide }));
  tun.rotation.set(Math.PI / 2, 0, Math.PI / 2); tun.position.set(0, y0, -2); g.add(tun);
  const hump = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), white); hump.scale.set(1, 0.35, 1); hump.position.set(-4, y0 - 0.1, 4); g.add(hump);
  // Små slalåmporter og et lavt gjerde rundt
  for (let k = 0; k < 4; k++) g.add(box(0.06, 1, 0.06, M(k % 2 ? 0x1E5BD0 : 0xD12A2F), 5 + (k % 2) * 1.6, y0 + 0.5, 4 - k * 2.6));
  for (const s of [-1, 1]) { g.add(box(30, 0.7, 0.1, M(0xF07A2A), 0, y0 + 0.35, s * 11)); g.add(box(0.1, 0.7, 22, M(0xF07A2A), s * 15, y0 + 0.35, 0)); }
  // Skilt
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.56), new THREE.MeshBasicMaterial({ map: bannerTexture('KIDS’ AREA', '#1E9A4B'), side: THREE.DoubleSide }));
  sign.position.set(0, y0 + 4.3, 9.6); g.add(sign);
}

/* ---------- Skiskolen i bakken ---------- */
// Grupper på en lærer og fem barn. Gruppene kjører de letteste løypene sakte i slake buer, og starter på toppen igjen etter en heistur.
const SCHOOL_KIDS = 5, SCHOOL_MAX = 4;
let school = null;
const KID_COLS = ['#F0B94C', '#2FA3C9', '#7A3FB0', '#1E9A4B', '#F07A2A', '#D12A2F', '#A8237E'];
// De letteste åpne løypene gjestene når. Finnes det ingen grønne eller blå, tar skiskolen den slakeste røde.
function schoolSlopes() {
  const all = (G.net ? G.net.slopes : []).filter(P => !P.sled && !P.bike && P.open && P.diff <= 2).sort((a, b) => a.diff - b.diff || a.avgG - b.avgG);
  const easy = all.filter(P => P.diff <= 1);
  return easy.length ? easy : all.slice(0, 1);
}
function updateSchool(dt) {
  const T = G && G.today, m = minuteOf();
  const n = T && !T.summer && (T.lessons || 0) > 0 && m > 9.5 * 60 && m < 15.5 * 60 ? Math.min(SCHOOL_MAX, crew('instructors'), Math.ceil((T.lessons || 0) / 14)) : 0;
  const slopes = n ? schoolSlopes() : [];
  if (!n || !slopes.length) { if (school) school.g.visible = false; return; }
  if (!school || school.key !== REGION.id) {
    if (school) scene.remove(school.g);
    const g = new THREE.Group(); scene.add(g);
    const C = makeCrowd(SCHOOL_MAX * (SCHOOL_KIDS + 1), ['torso', 'bib', 'head', 'hat', 'upper', 'fore', 'thigh', 'shin', 'boot', 'ski', 'pole'], g);
    for (let k = 0; k < C.n; k++) { const lead = k % (SCHOOL_KIDS + 1) === 0; crowdColors(C, k, { jacket: lead ? '#D12A2F' : KID_COLS[k % KID_COLS.length], bib: lead ? '#F4F6F7' : KID_COLS[(k + 3) % KID_COLS.length], hat: lead ? '#13212B' : KID_COLS[(k + 2) % KID_COLS.length], ski: '#13212B' }); }
    crowdFlush(C, true);
    school = { g, C, key: REGION.id, groups: [] };
  }
  school.g.visible = true;
  const S = school, R = S.C.rig, cam = camera.position;
  while (S.groups.length < SCHOOL_MAX) S.groups.push({ P: null, s: -Math.random() * 60, ph: Math.random() * 6.28, wait: 0 });
  const q = { x: 0, y: 0, z: 0 };
  S.groups.forEach((gr, gi) => {
    const base = gi * (SCHOOL_KIDS + 1);
    if (gi >= n) { for (let k = 0; k <= SCHOOL_KIDS; k++) crowdWrite(S.C, base + k, XB_HIDE); return; }
    if (!gr.P || !slopes.includes(gr.P)) { gr.P = slopes[gi % slopes.length]; gr.s = -gi * 25; }
    const P = gr.P, end = P.len2 - 6;
    if (gr.wait > 0) gr.wait -= dt; else gr.s += 2.4 * dt * (G.paused ? 0 : 1);
    if (gr.s - SCHOOL_KIDS * 3.2 > end) { gr.s = 0; gr.wait = 20 + Math.random() * 30; gr.ph = Math.random() * 6.28; }
    // Langt unna: ikke tegn dem
    slopePoint(P, clamp(gr.s, 0, end), 0, q);
    const far = Math.hypot(q.x - cam.x, q.z - cam.z) > 900;
    for (let k = 0; k <= SCHOOL_KIDS; k++) {
      const s = gr.s - k * 3.2;
      if (far || s < 0 || s > end || gr.wait > 0) { crowdWrite(S.C, base + k, XB_HIDE); continue; }
      const lat = Math.sin(s / 11 + gr.ph) * P.width * 0.22, d = Math.cos(s / 11 + gr.ph) / 11 * P.width * 0.22;
      slopePoint(P, s, lat, q); const ahead = slopePoint(P, s + 1, lat + d, { x: 0, y: 0, z: 0 });
      R.root.position.set(q.x, hAt(q.x, q.z) + 0.38, q.z);
      R.root.rotation.set(0, Math.atan2(ahead.x - q.x, ahead.z - q.z), -d * 2.5);
      const sc = k ? 0.62 : 1; R.root.scale.set(sc, sc, sc);
      figPose(R, 'stand', 0, { len: k ? 1.1 : 1.7, pole: k ? 0.01 : 1.15 });
      crowdWrite(S.C, base + k);
    }
  });
  R.root.scale.set(1, 1, 1);
  crowdFlush(S.C);
}
