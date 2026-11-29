/* ================= Bilder av byggene i byggemenyen ================= */
// Hvert bygg tegnes én gang i en liten egen scene (eget lys, ingen tåke, skrått forfra) og legges på kortet i menyen
// i stedet for ikonet. Det skjer første gang du åpner en meny, ett bygg om gangen, så spillet ikke hakker.
// Går noe galt med et bygg, beholder kortet ikonet.
const THUMB = { url: {}, queue: [], busy: false, scene: null, cam: null, rt: null, W: 280, H: 160, white: null, black: null };
function thumbInit() {
  if (THUMB.scene) return;
  const S = new THREE.Scene();
  S.add(new THREE.HemisphereLight(0xDDE8F4, 0x6B7380, 0.95));
  const sun = new THREE.DirectionalLight(0xFFF1DC, 1.05); sun.position.set(40, 70, 55); S.add(sun);
  const fill = new THREE.DirectionalLight(0xB9CCE6, 0.3); fill.position.set(-50, 20, -10); S.add(fill);
  THUMB.scene = S; THUMB.cam = new THREE.PerspectiveCamera(28, THUMB.W / THUMB.H, 0.5, 2000);
  THUMB.rt = new THREE.WebGLRenderTarget(THUMB.W * 2, THUMB.H * 2, { samples: 0 });
  THUMB.rt.texture.encoding = THREE.sRGBEncoding;
  const tex = (v) => { const t = new THREE.DataTexture(new Uint8Array([v, v, v, 255]), 1, 1); t.needsUpdate = true; return t; };
  THUMB.white = tex(255); THUMB.black = tex(0);
}
// Bygget som en løs gruppe, uten å røre spillet
function thumbGroup(type) {
  const B = { id: 7, type, x: 0, z: 0, rot: 0, base: 0.6, sold: 0, soldRev: 0, decor: { flowers: true, lanterns: true, lights: false, xmas: false } };
  buildBldgMesh(B);
  const g = B.mesh; if (!g) return null;
  scene.remove(g); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0);
  return g;
}
// Heisene: bunnstasjonen på flat mark, kablene et stykke ut og et par vogner på vei opp og ned
function liftThumbGroup(type) {
  const T = LIFT_TYPES[type]; if (!T) return null;
  kitMats();
  const g = new THREE.Group(), L = { type, name: T.name }, parts = [], col = C3(T.color);
  if (!THUMB.cm) { THUMB.cm = new THREE.MeshLambertMaterial({ vertexColors: true }); THUMB.gm = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide }); }
  if (type === 'carpet') {
    const len = 20;
    parts.push([BOXG(1.3, 0.3, len), mtxS(0, 0.15, len / 2), LC.dark], [BOXG(1.0, 0.05, len), mtxS(0, 0.32, len / 2), col]);
    for (const x of [-0.75, 0.75]) { parts.push([BOXG(0.06, 0.06, len), mtxS(x, 0.95, len / 2), LC.steel]); for (let z = 0; z <= len; z += 2.5) parts.push([BOXG(0.06, 0.9, 0.06), mtxS(x, 0.5, z), LC.steel]); }
    parts.push([BOXG(2.6, 2.4, 2.2), mtxS(2.2, 1.2, -0.6), col], [BOXG(2.9, 0.25, 2.5), mtxS(2.2, 2.5, -0.6), LC.snow], [BOXG(2.62, 0.7, 2.22), mtxS(2.2, 1.6, -0.6), LC.glass]);
    const pad = kitPad(9, len + 5, 0); pad.position.z = len / 2 - 1; g.add(pad);
  } else {
    parts.push(...stationParts(L, 0));
    const K = kit(); K.base = new THREE.Matrix4(); K.flat0 = type === 'tram' ? 0.4 : 0.8;
    (type === 'tram' ? tramKit : stationKit)(K, L, 0); K.base = null;
    liftKitMerge(K, parts); kitFlush(K, g); liftSigns(g, K.signs || []);
    const s = T.side, k = 0.3, put = (x, z, ry) => {
      for (const [geo, mat] of [[carrierGeo(type), THUMB.cm], [carrierGlassGeo(type), THUMB.gm]]) if (geo) { const m = new THREE.Mesh(geo, mat); m.position.set(x, (type === 'tram' ? 6.4 : 6) + Math.max(0, z - 4) * k, z); m.rotation.y = ry; g.add(m); }
    };
    if (type === 'tram') {
      g.add(kitPad(16, 21, 0.39).translateZ(-4));
      put(T.side, 8.5, 0);
    } else {
      const pad = kitPad(2 * s + 19, 22, 0.79); pad.position.set(-1.75, pad.position.y, -2.5); g.add(pad);
      put(s, 6.5, 0); put(-s, 10.5, Math.PI);
    }
    // Kablene ut fra stasjonen
    const len = 12, n = Math.hypot(1, k), y0 = type === 'tram' ? 6.4 : 6;
    for (const x of [-T.side, T.side]) parts.push([CYLG(0.04, 0.04, len * n, 5), mtxS(x, y0 + (len / 2 - 2) * k + 0.6, 4 + len / 2 - 2, 0, Math.atan2(1, k)), LC.dark]);
  }
  g.add(new THREE.Mesh(mergeParts(parts), THUMB.cm));
  g.rotation.y = THUMB.rot != null ? THUMB.rot : -1.0; g.userData.zoom = 0.72;
  return g;
}
function thumbRender(type) {
  thumbInit();
  const g = type.startsWith('lift:') ? liftThumbGroup(type.slice(5)) : thumbGroup(type); if (!g) return null;
  THUMB.scene.add(g); g.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
  const r = Math.max(sz.x, sz.z * 0.9, sz.y * 1.4) * 0.62 + 2;
  // Skrått forfra (byggene vender +z), litt fra høyre og ovenfra
  const d = r / Math.tan(THUMB.cam.fov * Math.PI / 360) * 0.9 * (g.userData.zoom || 1);
  THUMB.cam.position.set(c.x + d * 0.55, c.y + d * 0.5, c.z + d * 0.68); THUMB.cam.lookAt(c.x, c.y - sz.y * 0.08, c.z); THUMB.cam.updateMatrixWorld();
  // Lysmasker for terrengskygge, himmelskygge og gatelys gjelder ikke her: midlertidig nøytrale
  const keep = { sh: U.tTerrSh.value, ao: U.tTerrAO.value, li: U.tLight.value, n: U.uNight.value };
  U.tTerrSh.value = THUMB.white; U.tTerrAO.value = THUMB.white; U.tLight.value = THUMB.black; U.uNight.value = 0;
  const prevT = renderer.getRenderTarget(), prevC = renderer.getClearColor(new THREE.Color()), prevA = renderer.getClearAlpha();
  let url = null;
  try {
    renderer.setRenderTarget(THUMB.rt); renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.render(THUMB.scene, THUMB.cam);
    const W = THUMB.rt.width, H = THUMB.rt.height, px = new Uint8Array(W * H * 4);
    renderer.readRenderTargetPixels(THUMB.rt, 0, 0, W, H, px);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'), im = cx.createImageData(W, H);
    for (let y = 0; y < H; y++) im.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
    cx.putImageData(im, 0, 0);
    // Litt mindre og mykere: tegnes ned til halv størrelse (det glatter kantene)
    const out = document.createElement('canvas'); out.width = THUMB.W; out.height = THUMB.H; const oc = out.getContext('2d');
    oc.imageSmoothingQuality = 'high'; oc.drawImage(cv, 0, 0, THUMB.W, THUMB.H);
    url = out.toDataURL('image/png');
  } catch (e) { url = null; }
  renderer.setRenderTarget(prevT); renderer.setClearColor(prevC, prevA);
  U.tTerrSh.value = keep.sh; U.tTerrAO.value = keep.ao; U.tLight.value = keep.li; U.uNight.value = keep.n;
  THUMB.scene.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  return url;
}
function thumbApply(btn, url) {
  const sw = btn.querySelector('.sw'); if (!sw || !url) return;
  sw.style.setProperty('--thumb', `url(${url})`); sw.classList.add('thumb');
}
// Når en meny åpnes: bilder for byggene i den, ett om gangen
function thumbsFor(fly) {
  if (!fly || typeof renderer === 'undefined' || !renderer) return;
  for (const btn of fly.querySelectorAll('.tool[data-tool="bldg"], .tool[data-tool="lift"]')) {
    const sub = btn.dataset.sub, lift = btn.dataset.tool === 'lift', t = lift ? 'lift:' + sub : sub;
    if (!sub || !(lift ? LIFT_TYPES[sub] : BLDG_TYPES[t])) continue;
    if (THUMB.url[t]) { thumbApply(btn, THUMB.url[t]); continue; }
    if (!THUMB.queue.some(q => q.t === t)) THUMB.queue.push({ t, btn });
  }
  thumbPump();
}
function thumbPump() {
  if (THUMB.busy || !THUMB.queue.length) return;
  THUMB.busy = true;
  setTimeout(() => {
    const q = THUMB.queue.shift();
    try { if (q && !THUMB.url[q.t]) THUMB.url[q.t] = thumbRender(q.t) || ''; } catch (e) { THUMB.url[q.t] = ''; }
    if (q && THUMB.url[q.t]) { const lift = q.t.startsWith('lift:'); document.querySelectorAll(`#tools .tool[data-tool="${lift ? 'lift' : 'bldg'}"][data-sub="${lift ? q.t.slice(5) : q.t}"]`).forEach(b => thumbApply(b, THUMB.url[q.t])); }
    THUMB.busy = false; thumbPump();
  }, 30);
}
