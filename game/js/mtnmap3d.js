/* ================= 3D-kartet over Stomp Mountain ================= */
// Et eget lite terrengnett av fjellet (høyden fra SYNTH.mountain.h), med kartbildet, løypene og heisene malt oppå.
// Det har sin egen lille renderer med to tegnekall, og tegnes bare når kameraet flytter seg eller noe velges, aldri hvert
// bilde. På Low-grafikk, eller hvis nettleseren ikke klarer en renderer til, brukes det flate kartet.
// Høydene vises 1,3 ganger så høye som de er, så formen på fjellet synes på avstand (som på et løypekart)
const M3_KEY = 'stomp-map3d', M3_NX = 150, M3_NZ = 188, M3_FOV = 34, M3_EX = 1.3;
const M3 = {
  on: (() => { try { return localStorage.getItem(M3_KEY) !== 'off'; } catch (e) { return true; } })(),
  fail: false, r: null, scene: null, cam: null, cv: null, tex: null, img: null, H: null, lo: 0, sel: null, raf: 0, w: 0, h: 0, ms: 0,
  // Kameraet: punktet det ser på (tx, tz), retningen (yaw 0 = fra landsbyen mot nord), vinkelen ned og avstanden
  v: null, fitD: 0,
};
const m3Want = () => M3.on && !M3.fail && typeof gfxLevel !== 'undefined' && gfxLevel !== 'low';
function m3Set(on) { M3.on = !!on; try { localStorage.setItem(M3_KEY, on ? 'on' : 'off'); } catch (e) { /* valgfritt */ } }
// Høyden i rutenettet (samme som nettet viser), bilineært
function m3H(x, z) {
  const M = MTN_MAP, fx = clamp((x - M.x0) / M.w * M3_NX, 0, M3_NX), fz = clamp((z - M.z0) / M.h * M3_NZ, 0, M3_NZ);
  const i = Math.min(M3_NX - 1, Math.floor(fx)), j = Math.min(M3_NZ - 1, Math.floor(fz)), u = fx - i, w = fz - j, n = M3_NX + 1, H = M3.H;
  const a = H[j * n + i], b = H[j * n + i + 1], c = H[(j + 1) * n + i], d = H[(j + 1) * n + i + 1];
  return (a * (1 - u) + b * u) * (1 - w) + (c * (1 - u) + d * u) * w;
}
// Bygges første gang kartet vises i 3D. Gir false hvis det ikke går (da brukes 2D).
function m3Build() {
  if (M3.scene) return true;
  if (M3.fail) return false;
  let r;
  try { r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { M3.fail = true; return false; }
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  r.domElement.className = 'mm-3d';
  r.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); M3.fail = true; }, false);
  const t0 = performance.now(), M = MTN_MAP, n = M3_NX + 1, nz = M3_NZ + 1, H = new Float32Array(n * nz);
  let lo = 1e9;
  for (let j = 0; j < nz; j++) for (let i = 0; i < n; i++) { const h = mtnH(M.x0 + M.w * i / M3_NX, M.z0 + M.h * j / M3_NZ); H[j * n + i] = h; if (h < lo) lo = h; }
  for (let k = 0; k < H.length; k++) H[k] = lo + (H[k] - lo) * M3_EX;
  M3.H = H; M3.lo = lo; M3.ms = Math.round(performance.now() - t0);
  // Terrenget: kartbildet som tekstur, og lyset fra nordvest bakt inn i fargen til hvert hjørne
  const pos = new Float32Array(n * nz * 3), uv = new Float32Array(n * nz * 2), col = new Float32Array(n * nz * 3);
  const dx = M.w / M3_NX, dz = M.h / M3_NZ, L = new THREE.Vector3(-0.55, 0.72, -0.42).normalize(), N = new THREE.Vector3();
  for (let j = 0; j < nz; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, h = H[k];
    pos[k * 3] = M.x0 + dx * i; pos[k * 3 + 1] = h; pos[k * 3 + 2] = M.z0 + dz * j;
    uv[k * 2] = i / M3_NX; uv[k * 2 + 1] = 1 - j / M3_NZ;
    const hl = H[j * n + Math.max(0, i - 1)], hr = H[j * n + Math.min(M3_NX, i + 1)], hu = H[Math.max(0, j - 1) * n + i], hd = H[Math.min(M3_NZ, j + 1) * n + i];
    N.set((hl - hr) / (dx * (i > 0 && i < M3_NX ? 2 : 1)), 1, (hu - hd) / (dz * (j > 0 && j < M3_NZ ? 2 : 1))).normalize();
    const s = clamp(0.74 + 0.34 * N.dot(L), 0.55, 1.04);
    col[k * 3] = col[k * 3 + 1] = col[k * 3 + 2] = s;
  }
  const idx = new Uint32Array(M3_NX * M3_NZ * 6);
  for (let j = 0, q = 0; j < M3_NZ; j++) for (let i = 0; i < M3_NX; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx.set([a, c, b, b, c, d], q); q += 6; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere();
  // Teksturen: samme forhold som kartet (6000 × 7500 m), 3,75 m per piksel
  const cv = document.createElement('canvas'); cv.width = 1600; cv.height = 2000; M3.cv = cv;
  const tex = new THREE.CanvasTexture(cv); tex.anisotropy = Math.min(4, r.capabilities.getMaxAnisotropy()); M3.tex = tex;
  const scene = new THREE.Scene(), terr = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, vertexColors: true }));
  scene.add(terr);
  // Sidene ned til en sokkel, så fjellet står som en modell på bordet
  const base = lo - 260, sp = [], sc = [], side = (x, z, h, s) => { sp.push(x, h, z, x, base, z); sc.push(s, s * 1.05, s * 1.12, s * 0.6, s * 0.64, s * 0.7); };
  const edge = (cnt, at, s) => { const o = sp.length / 3; for (let t = 0; t <= cnt; t++) { const [x, z, h] = at(t); side(x, z, h, s); } return [o, cnt]; };
  const strips = [
    edge(M3_NX, t => [M.x0 + dx * t, M.z0 + M.h, H[M3_NZ * n + t]], 0.30),
    edge(M3_NZ, t => [M.x0 + M.w, M.z0 + dz * t, H[t * n + M3_NX]], 0.22),
    edge(M3_NZ, t => [M.x0, M.z0 + dz * t, H[t * n]], 0.26),
    edge(M3_NX, t => [M.x0 + dx * t, M.z0, H[t]], 0.2),
  ], si = [];
  for (const [o, cnt] of strips) for (let t = 0; t < cnt; t++) { const a = o + t * 2; si.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3)); sg.setIndex(si);
  scene.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  M3.r = r; M3.scene = scene; M3.cam = new THREE.PerspectiveCamera(M3_FOV, 0.8, 50, 60000);
  const img = new Image(); img.crossOrigin = 'anonymous'; img.decoding = 'async';
  img.onload = () => { M3.img = img; m3Paint(M3.sel); m3Kick(); };
  img.onerror = () => { M3.img = null; };
  img.src = M.img;
  m3Paint(null);
  return true;
}
// Maler kartbildet, løypene, skogsløypene og heisene inn i teksturen (på nytt når du velger en løype)
function m3Paint(sel) {
  M3.sel = sel;
  const c = M3.cv; if (!c) return;
  const g = c.getContext('2d'), M = MTN_MAP, k = c.width / M.w;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#DCE5EE'; g.fillRect(0, 0, c.width, c.height);
  if (M3.img) try { g.drawImage(M3.img, 0, 0, c.width, c.height); } catch (e) { /* bildet mangler */ }
  g.setTransform(k, 0, 0, k, -M.x0 * k, -M.z0 * k); g.lineCap = 'round'; g.lineJoin = 'round';
  const path = pts => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); };
  const run = getComputedStyle(document.documentElement).getPropertyValue('--run').trim() || '#FF7A1A';
  for (const l of [...mtnLines()].sort((a, b) => b.w - a.w)) {
    const w = l.w * 1.15;
    if (sel && sel.kind === 'run' && sel.k === l.k) { path(l.pts); g.globalAlpha = 0.5; g.strokeStyle = run; g.lineWidth = w + 90; g.stroke(); g.globalAlpha = 1; }
    path(l.pts); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = w + 26; g.stroke();
    g.globalAlpha = 0.95; g.strokeStyle = MTN_COL[l.c]; g.lineWidth = w; g.stroke(); g.globalAlpha = 1;
  }
  for (const [, w, a] of /** @type {any[]} */ (MTN.glades || [])) {
    const pp = []; for (let i = 0; i < a.length; i += 2) pp.push([a[i], a[i + 1]]);
    path(pp); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = w * 0.5 + 22; g.stroke();
    g.setLineDash([34, 26]); g.lineCap = 'butt'; g.strokeStyle = 'rgba(21,24,27,.9)'; g.lineWidth = w * 0.5; g.stroke(); g.setLineDash([]); g.lineCap = 'round';
  }
  for (const L of mtnLiftList()) {
    const [a, b] = L.pts;
    path([a, b]); g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 20; g.stroke(); g.strokeStyle = '#121A23'; g.lineWidth = 8; g.stroke();
    for (const p of [a, b]) { g.beginPath(); g.arc(p[0], p[1], 22, 0, Math.PI * 2); g.fillStyle = '#121A23'; g.fill(); g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke(); }
  }
  if (M3.tex) M3.tex.needsUpdate = true;
}
// Kameraet: avstanden som viser hele fjellet i boksen
function m3Cam(v) {
  const c = M3.cam, ty = m3H(v.tx, v.tz), cp = Math.cos(v.pitch);
  c.position.set(v.tx + v.dist * Math.sin(v.yaw) * cp, ty + v.dist * Math.sin(v.pitch), v.tz + v.dist * Math.cos(v.yaw) * cp);
  c.lookAt(v.tx, ty, v.tz); c.updateMatrixWorld();
}
function m3Fit() {
  const M = MTN_MAP, v = { tx: M.x0 + M.w / 2, tz: M.z0 + M.h * 0.5, yaw: 0, pitch: 0.7, dist: 9000 }, P = new THREE.Vector3();
  const pts = []; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const x = M.x0 + M.w * i / 4, z = M.z0 + M.h * j / 4; pts.push([x, m3H(x, z), z]); }
  // Avstanden der alt så vidt får plass, så midten av fjellet midt i boksen i høyden (ellers blir det mye himmel over)
  const fitD = () => {
    let a = 2000, b = 40000;
    for (let it = 0; it < 22; it++) {
      v.dist = (a + b) / 2; m3Cam(v);
      const ok = pts.every(([x, y, z]) => { P.set(x, y, z).project(M3.cam); return Math.abs(P.x) < 0.94 && Math.abs(P.y) < 0.94; });
      if (ok) b = v.dist; else a = v.dist;
    }
    v.dist = b; m3Cam(v);
  };
  for (let pass = 0; pass < 3; pass++) {
    fitD();
    let y0 = 1, y1 = -1; for (const [x, y, z] of pts) { P.set(x, y, z).project(M3.cam); y0 = Math.min(y0, P.y); y1 = Math.max(y1, P.y); }
    const c = (y0 + y1) / 2, d = -c * v.dist * Math.tan(M3_FOV * Math.PI / 360) / Math.sin(v.pitch);
    v.tz = clamp(v.tz + d, M.z0, M.z0 + M.h);
  }
  fitD(); M3.fitD = v.dist; return v;
}
function m3Kick() {
  if (M3.raf || !M3.r) return;
  M3.raf = requestAnimationFrame(() => { M3.raf = 0; if (!M3.r.domElement.isConnected) return; try { M3.r.render(M3.scene, M3.cam); } catch (e) { M3.fail = true; } });
}
// Visningen kartet bruker (samme grensesnitt som det flate kartet i mtnMapWire)
function m3View(map) {
  if (!m3Build()) return null;
  const M = MTN_MAP, cv = M3.r.domElement, P = new THREE.Vector3(), R = new THREE.Raycaster();
  map.insertBefore(cv, map.querySelector('.mm-ov'));
  if (!M3.v) M3.v = m3Fit();
  const v = M3.v, clampT = () => { v.tx = clamp(v.tx, M.x0, M.x0 + M.w); v.tz = clamp(v.tz, M.z0, M.z0 + M.h); v.dist = clamp(v.dist, 450, M3.fitD * 1.35); };
  const size = () => {
    const r = map.getBoundingClientRect(), w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (w !== M3.w || h !== M3.h) { M3.w = w; M3.h = h; M3.r.setSize(w, h, false); M3.cam.aspect = w / h; M3.cam.updateProjectionMatrix(); }
    return r;
  };
  // Meter per piksel der kameraet ser (eller ved et punkt i avstanden d)
  const mpp = d => 2 * (d || v.dist) * Math.tan(M3_FOV * Math.PI / 360) / Math.max(1, M3.h);
  return {
    is3d: true,
    scale: () => v.dist,
    zoomed: () => v.dist < M3.fitD * 0.5,
    mpp: () => mpp(),
    // Strålen fra skjermen gjennom kameraet, fulgt til den treffer terrenget
    toWorld(cx, cy) {
      const r = map.getBoundingClientRect(); R.setFromCamera({ x: (cx - r.left) / r.width * 2 - 1, y: 1 - (cy - r.top) / r.height * 2 }, M3.cam);
      const o = R.ray.origin, d = R.ray.direction, step = Math.max(6, v.dist / 400);
      let t0 = 0, hit = -1, inside = false;
      for (let t = 0; t < 70000; t += step) {
        const x = o.x + d.x * t, z = o.z + d.z * t;
        if (x < M.x0 || x > M.x0 + M.w || z < M.z0 || z > M.z0 + M.h) { if (inside || (d.y > 0 && o.y + d.y * t > 6000)) break; t0 = t; continue; }
        inside = true;
        if (o.y + d.y * t <= m3H(x, z)) { hit = t; break; }
        t0 = t;
      }
      if (hit < 0) return null;
      for (let i = 0; i < 8; i++) { const m = (t0 + hit) / 2, x = o.x + d.x * m, z = o.z + d.z * m; if (o.y + d.y * m <= m3H(x, z)) hit = m; else t0 = m; }
      const x = o.x + d.x * hit, z = o.z + d.z * hit;
      return { x, z, mpp: mpp(hit) };
    },
    begin: () => ({ ...v }),
    pan(s, dx, dy) {
      const k = mpp(s.dist), cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), f = 1 / Math.max(0.35, Math.sin(s.pitch));
      v.tx = s.tx - cy * dx * k - sy * dy * k * f; v.tz = s.tz + sy * dx * k - cy * dy * k * f; clampT();
    },
    orbit(s, dx, dy) { v.yaw = s.yaw - dx * 0.006; v.pitch = clamp(s.pitch + dy * 0.004, 0.42, 1.45); },
    zoomAt(f, cx, cy) {
      const q = cx == null ? null : this.toWorld(cx, cy), d0 = v.dist;
      v.dist = clamp(d0 / f, 450, M3.fitD * 1.35);
      if (q) { const u = 1 - v.dist / d0; v.tx += (q.x - v.tx) * u; v.tz += (q.z - v.tz) * u; }
      clampT();
    },
    fit() { M3.v = m3Fit(); Object.assign(v, M3.v); M3.v = v; },
    select(sel) { if (M3.sel !== sel) m3Paint(sel); },
    // Posisjonene på skjermen for merkene oppå kartet, etter at kameraet er flyttet
    frame() {
      const r = size(); m3Cam(v); m3Kick();
      /** @type {(x: number, z: number, up?: number) => [number, number, boolean]} */
      const proj = (x, z, up = 0) => { P.set(x, m3H(x, z) + up, z).project(M3.cam); return [(P.x + 1) / 2 * r.width, (1 - P.y) / 2 * r.height, P.z > 1]; };
      return proj;
    },
  };
}
