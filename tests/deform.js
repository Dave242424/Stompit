// Måler ledddeformasjonen på kroppen: for knær, albuer, hofter, skuldre og magen, hvor langt punktene på stoffet ligger fra
// beinet (leddlinja) i en stilling, delt på avstanden i hvilestilling. Under 1 er stoffet klemt inn, over 1 bulet ut.
// Skriver 5-persentilen (de mest klemte punktene), minimum og vinkelen i leddet. node tests/deform.js [stilling ...]
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8766', PAGE = process.env.PAGE || 'test-dev.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 400, height: 300 } });
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', 'low'); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + '/' + PAGE); await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  const poses = process.argv.slice(2).length ? process.argv.slice(2) : ['stand', 'tuck', 'carve', 'grab', 'eagle', 'daffy'];
  const r = await p.evaluate(async ([poses, process_nomorph]) => {
    await startMountain('village'); sk.hold = false;
    const S = SKP.skin, M = SKIER_MESH, R = M.rest, geo = S.mesh.geometry, pos = geo.attributes.position, n = pos.count;
    const V3 = a => new THREE.Vector3(a[0], a[1], a[2]), B = S.bones, BIx = BI;
    const segD = (p, a, b) => { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq())); return p.distanceTo(a.clone().addScaledVector(ab, t)); };
    const polyD = (p, pts) => { let m = 1e9; for (let k = 0; k < pts.length - 1; k++) m = Math.min(m, segD(p, pts[k], pts[k + 1])); return m; };
    const along = (p, a, b) => p.clone().sub(a).dot(b.clone().sub(a).normalize());
    // Områdene i hvilestilling (A-stilling) og leddlinjene der
    const regions = {};
    const add = (name, rest, pick) => { const ids = []; const v = new THREE.Vector3(); for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i); if (pick(v)) ids.push(i); } regions[name] = { rest, ids, d0: ids.map(i => polyD(v.fromBufferAttribute(pos, i), rest)) }; };
    for (const i of [0, 1]) {
      const s = i ? -1 : 1, H = V3(R['H' + i]), K = V3(R['K' + i]), A = V3(R['A' + i]), Sh = V3(R['S' + i]), E = V3(R['E' + i]), W = V3(R['W' + i]), P = V3(R.P), C = V3(R.C);
      add('kne' + i, [H, K, A], v => Math.abs(along(v, H, A) - 0.46) < 0.07 && polyD(v, [H, A]) < 0.2 && v.x * s > 0.02);
      add('albue' + i, [Sh, E, W], v => Math.abs(along(v, Sh, W) - 0.3) < 0.06 && polyD(v, [Sh, W]) < 0.16);
      add('hofte' + i, [H.clone().add(new THREE.Vector3(0, 0.22, 0)), H, K], v => { const d = along(v, H, K); return d > -0.06 && d < 0.14 && v.x * s > 0.01 && polyD(v, [H, K]) < 0.2 && v.y < 1.15; });
      add('skulder' + i, [Sh.clone().add(new THREE.Vector3(0, -0.24, 0)), Sh, E], v => { const d = along(v, Sh, E); return d > -0.05 && d < 0.1 && v.x * s > 0.1 && polyD(v, [Sh, E]) < 0.17; });
    }
    add('mage', [V3(R.P), V3(R.C)], v => v.y > R.P[1] + 0.02 && v.y < R.P[1] + 0.3 && Math.abs(v.x) < 0.25 && v.z > R.P[2]);
    const wp = (b, out) => b.getWorldPosition(out), yAx = b => new THREE.Vector3(0, 1, 0).applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()));
    const posed = name => {
      const i = name.slice(-1), j = BIx;
      const T = (k) => wp(B[j[k]], new THREE.Vector3());
      if (name.startsWith('kne')) { const H = T('thigh' + i), K = T('shin' + i); return [H, K, K.clone().addScaledVector(yAx(B[j['shin' + i]]), 0.45)]; }
      if (name.startsWith('albue')) { const Sh = T('upper' + i), E = T('fore' + i); return [Sh, E, E.clone().addScaledVector(yAx(B[j['fore' + i]]), 0.3)]; }
      if (name.startsWith('hofte')) { const H = T('thigh' + i); return [H.clone().addScaledVector(yAx(B[j.pelvis]), 0.22), H, T('shin' + i)]; }
      if (name.startsWith('skulder')) { const Sh = T('upper' + i); return [Sh.clone().addScaledVector(yAx(B[j.chest]), -0.24), Sh, T('fore' + i)]; }
      return [T('pelvis'), T('chest')];
    };
    const angle = pts => { if (pts.length < 3) return 0; const a = pts[1].clone().sub(pts[0]).normalize(), c = pts[2].clone().sub(pts[1]).normalize(); return Math.round(Math.acos(Math.max(-1, Math.min(1, a.dot(c)))) * 57.3); };
    // Punktet slik skjermkortet regner det: korrigeringene (morph targets) først, så skjelettet (boneTransform tar ikke med morf)
    const MA = geo.morphAttributes.position || [], sIdx = geo.attributes.skinIndex, sW = geo.attributes.skinWeight, _m = new THREE.Matrix4(), _b = new THREE.Vector3(), _t = new THREE.Vector3();
    const skinned = (i, out) => {
      _b.fromBufferAttribute(pos, i); const I = S.mesh.morphTargetInfluences || [];
      if (!process_nomorph) for (let k = 0; k < MA.length; k++) if (I[k]) _b.addScaledVector(_t.fromBufferAttribute(MA[k], i), I[k]);
      _b.applyMatrix4(S.mesh.bindMatrix); out.set(0, 0, 0);
      const ws = [sW.getX(i), sW.getY(i), sW.getZ(i), sW.getW(i)], bs = [sIdx.getX(i), sIdx.getY(i), sIdx.getZ(i), sIdx.getW(i)];
      for (let c = 0; c < 4; c++) { const w = ws[c]; if (!w) continue; const bi = bs[c]; _m.multiplyMatrices(S.mesh.skeleton.bones[bi].matrixWorld, S.mesh.skeleton.boneInverses[bi]); out.addScaledVector(_t.copy(_b).applyMatrix4(_m), w); }
      return out.applyMatrix4(S.mesh.bindMatrixInverse).applyMatrix4(S.mesh.matrixWorld);
    };
    const measure = () => {
      syncSkins(); sk.model.updateMatrixWorld(true); S.mesh.skeleton.update();
      const out = {}, v = new THREE.Vector3();
      for (const [name, Rg] of Object.entries(regions)) {
        const pts = posed(name), ratios = Rg.ids.map((id, k) => { skinned(id, v); return polyD(v, pts) / Math.max(0.01, Rg.d0[k]); }).sort((a, b) => a - b);
        out[name] = `${angle(pts)}° p5 ${ratios[Math.floor(ratios.length * 0.05)].toFixed(2)} min ${ratios[0].toFixed(2)} (${Rg.ids.length})`;
      }
      return out;
    };
    const x = sk.pos.x, z = sk.pos.z, run = (k, f) => { for (let q = 0; q < k; q++) { keys.clear(); f && f(q); skiFrame(1 / 60); } };
    const res = {};
    for (const pose of poses) {
      placeSkier(x, z, 0); sk.vel.set(0, 0, 0); run(30);
      if (pose === 'tuck') { sk.vel.set(0, 0, 14); run(40, () => keys.add('KeyW')); }
      if (pose === 'carve') { sk.vel.set(0, 0, 13); run(40, () => keys.add('KeyA')); }
      if (['grab', 'eagle', 'daffy'].includes(pose)) {
        sk.ground = false; sk.air = 0.5; sk.airL = null; sk.pos.y += 3; sk.vel.set(0, 4, 0);
        const ks = { grab: ['KeyQ'], eagle: ['ShiftLeft', 'KeyE', 'KeyW'], daffy: ['ShiftLeft', 'KeyE'] }[pose];
        run(22, () => ks.forEach(k => keys.add(k)));
      }
      res[pose] = measure();
    }
    return res;
  }, [poses, !!process.env.NOMORPH]);
  for (const [pose, o] of Object.entries(r)) { console.log(pose); for (const [k, v] of Object.entries(o)) console.log('  ', k.padEnd(9), v); }
  console.log('feil:', errs.length ? errs.join(' | ') : 'ingen');
  await b.close();
})();
