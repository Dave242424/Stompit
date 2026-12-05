/* ================= Kamera ================= */
const camCtl = { tx: -1150, tz: -650, dist: 5600, yaw: -2.25, pitch: 0.5 };
const keys = new Set();
// Tastene med tidspunkt (ms, samme klokke som performance.now). Med få bilder i sekundet regnes hvert lille fysikksteg med
// tastene slik de var akkurat da (se skiFrame), ikke slik de var da bildet startet. Da er det like presist å slippe en
// skru i 18 bilder i sekundet som i 60.
const KEYLOG = [];
function keyLog(code, down, t) { KEYLOG.push({ code, down, t }); if (KEYLOG.length > 64) KEYLOG.splice(0, KEYLOG.length - 64); }
// Tastene ved tidspunktet t: det som ble trykket etter t, var ikke nede ennå, og det som ble sluppet etter t, var fortsatt nede
function keysAt(t, base, out) {
  out.clear(); base.forEach(k => out.add(k));
  for (let i = KEYLOG.length - 1; i >= 0 && KEYLOG[i].t > t; i--) { const e = KEYLOG[i]; if (e.down) out.delete(e.code); else out.add(e.code); }
  return out;
}
const CAMMIN = 7;
function applyCam() {
  if (WALK.on) { walkCam(); return; }
  const c = camCtl;
  c.tx = clamp(c.tx, -HALF, HALF); c.tz = clamp(c.tz, -HALF, HALF);
  c.pitch = clamp(c.pitch, 0.1, 1.5); c.dist = clamp(c.dist, CAMMIN, 15000);
  // Helt ned på gatenivå: jo nærmere du zoomer, jo flatere ser kameraet, til det står i øyehøyde og ser bortover gata
  const close = 1 - smooth(10, 110, c.dist), pe = Math.min(c.pitch, lerp(c.pitch, 0.12, close));
  const ty = Math.max(hAt(c.tx, c.tz), 0) + close * 1.6, cp = Math.cos(pe);
  const x = c.tx + Math.sin(c.yaw) * cp * c.dist, z = c.tz + Math.cos(c.yaw) * cp * c.dist;
  let y = ty + Math.sin(pe) * c.dist;
  // Kameraet holder seg over bakken: noen meter i oversikten, i øyehøyde helt nede
  const gy = inMap(x, z) ? Math.max(hAt(x, z), 0) : 0, minY = lerp(6 + Math.min(19, c.dist * 0.15), 1.7, close); if (y < gy + minY) y = gy + minY;
  camera.position.set(x, y, z); camera.lookAt(c.tx, ty, c.tz);
  camNear(y - gy); streetCam(close > 0.8);
}
// Nede på gata skjules kartnavnene, så de ikke dekker husene
function streetCam(on) { if (document.body.classList.contains('streetcam') !== on) document.body.classList.toggle('streetcam', on); }
// Nærplanet følger høyden over bakken, så det du står helt inntil ikke klippes bort, uten å miste presisjon i oversikten
function camNear(h) {
  const n = clamp(h * 0.25, 0.3, 2);
  if (Math.abs(camera.near - n) > 0.05) { camera.near = n; camera.updateProjectionMatrix(); }
}

/* ---------- Gå rundt ---------- */
// Gå rundt i anlegget i øyehøyde: WASD eller pilene går, Shift løper, dra med musa for å se deg rundt, Esc avslutter
const WALK = { on: false, x: 0, z: 0, h: 0, l: 0, bob: 0 };
function walkStart() {
  if (mode !== 'build' || WALK.on) return;
  WALK.on = true; WALK.x = camCtl.tx; WALK.z = camCtl.tz; WALK.h = camCtl.yaw + Math.PI; WALK.l = -0.05; WALK.bob = 0;
  if (!inMap(WALK.x, WALK.z) || hAt(WALK.x, WALK.z) < 0.6) { WALK.on = false; toast('Find a spot on land to walk from: zoom in somewhere first.', 'bad'); return; }
  document.body.classList.add('walking'); walkHint(true); syncCamBtns();
}
function walkEnd() {
  if (!WALK.on) return;
  WALK.on = false; document.body.classList.remove('walking'); walkHint(false);
  camCtl.tx = WALK.x + Math.sin(WALK.h) * 18; camCtl.tz = WALK.z + Math.cos(WALK.h) * 18; camCtl.yaw = WALK.h + Math.PI; camCtl.dist = 40; camCtl.pitch = 0.35;
  syncCamBtns();
}
function walkStep(dt) {
  const run = keys.has('ShiftLeft') || keys.has('ShiftRight'), sp = (run ? 9 : 4.2) * dt;
  let f = 0, st = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) f += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) f -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) st += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) st -= 1;
  if (keys.has('KeyQ')) WALK.h += 1.6 * dt;
  if (keys.has('KeyE')) WALK.h -= 1.6 * dt;
  if (!f && !st) return;
  const l = Math.hypot(f, st), fx = Math.sin(WALK.h), fz = Math.cos(WALK.h), rx = -fz, rz = fx;
  const nx = WALK.x + (fx * f + rx * st) / l * sp, nz = WALK.z + (fz * f + rz * st) / l * sp;
  // Ikke ut i sjøen og ikke ut av kartet
  if (inMap(nx, nz) && hAt(nx, nz) > 0.5) { WALK.x = nx; WALK.z = nz; WALK.bob += sp * (run ? 1.1 : 1.6); }
}
function walkCam() {
  const gy = Math.max(hAt(WALK.x, WALK.z), 0), y = gy + 1.7 + Math.sin(WALK.bob * 2.2) * 0.035;
  WALK.l = clamp(WALK.l, -1.2, 1.2);
  camera.position.set(WALK.x, y, WALK.z);
  camera.lookAt(WALK.x + Math.sin(WALK.h) * Math.cos(WALK.l), y + Math.sin(WALK.l), WALK.z + Math.cos(WALK.h) * Math.cos(WALK.l));
  camNear(1.7); streetCam(true);
}
function walkHint(on) {
  let el = document.getElementById('walkhint');
  if (!el) { el = document.createElement('div'); el.id = 'walkhint'; el.className = 'camhint'; document.body.appendChild(el); }
  el.hidden = !on;
  if (on) el.innerHTML = '<b>Walking</b><span><span class="kbd">W A S D</span> walk · <span class="kbd">Shift</span> run · drag to look around</span><button type="button" class="btn" data-cam="walkend">Stop <span class="kbd">Esc</span></button>';
}
const _ray = new THREE.Raycaster(), _ndc = new THREE.Vector2();
function screenRay(cx, cy) {
  const r = canvas.getBoundingClientRect();
  _ndc.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1);
  _ray.setFromCamera(_ndc, camera); return _ray.ray;
}
function rayTerrain(o, d) {
  let t = 0, prev = 0;
  for (let n = 0; n < 3000 && t < 40000; n++) {
    const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
    const g = y - (inMap(x, z) ? Math.max(hAt(x, z), 0.7) : 0.7);
    if (g < 0) {
      let lo = prev, hi = t;
      for (let k = 0; k < 24; k++) {
        const mid = (lo + hi) / 2, mx = o.x + d.x * mid, mz = o.z + d.z * mid;
        if (o.y + d.y * mid - (inMap(mx, mz) ? Math.max(hAt(mx, mz), 0.7) : 0.7) < 0) hi = mid; else lo = mid;
      }
      const x2 = o.x + d.x * hi, z2 = o.z + d.z * hi;
      return inMap(x2, z2) ? { x: x2, y: Math.max(hAt(x2, z2), 0.7), z: z2 } : null;
    }
    if (d.y >= 0 && y > 3000) break;
    prev = t; t += clamp(g * 0.35, 1, 60);
  }
  return null;
}
const pickGround = (cx, cy) => { const r = screenRay(cx, cy); return rayTerrain(r.origin, r.direction); };

function panBy(dx, dy) {
  if (typeof GUEST !== 'undefined') GUEST.follow = null;
  const wpp = 2 * camCtl.dist * Math.tan(camera.fov * DEG / 2) / canvas.clientHeight;
  const s = Math.sin(camCtl.yaw), c = Math.cos(camCtl.yaw), k = 1 / Math.max(Math.sin(camCtl.pitch), 0.35);
  camCtl.tx += -c * dx * wpp - s * dy * wpp * k;
  camCtl.tz += s * dx * wpp - c * dy * wpp * k;
}
function zoomAt(factor, cx, cy) {
  const hit = cx != null ? pickGround(cx, cy) : null;
  if (WALK.on) return;
  const nd = clamp(camCtl.dist * factor, CAMMIN, 15000), f = nd / camCtl.dist;
  if (hit) { camCtl.tx += (hit.x - camCtl.tx) * (1 - f); camCtl.tz += (hit.z - camCtl.tz) * (1 - f); }
  camCtl.dist = nd;
}
function updateCamKeys(dt) {
  if (mode !== 'build') return;
  if (WALK.on) { walkStep(dt); return; }
  const sp = camCtl.dist * 0.9 * dt, h = canvas.clientHeight;
  const toPx = sp / (2 * camCtl.dist * Math.tan(camera.fov * DEG / 2) / h);
  if (keys.has('KeyW') || keys.has('ArrowUp')) panBy(0, toPx);
  if (keys.has('KeyS') || keys.has('ArrowDown')) panBy(0, -toPx);
  if (keys.has('KeyA') || keys.has('ArrowLeft')) panBy(toPx, 0);
  if (keys.has('KeyD') || keys.has('ArrowRight')) panBy(-toPx, 0);
  if (keys.has('KeyQ')) camCtl.yaw += 1.4 * dt;
  if (keys.has('KeyE')) camCtl.yaw -= 1.4 * dt;
  if (keys.has('KeyR')) camCtl.pitch += 0.9 * dt;
  if (keys.has('KeyF')) camCtl.pitch -= 0.9 * dt;
  if (keys.has('Equal') || keys.has('NumpadAdd')) camCtl.dist *= Math.exp(-1.5 * dt);
  if (keys.has('Minus') || keys.has('NumpadSubtract')) camCtl.dist *= Math.exp(1.5 * dt);
}

/* ---------- Pekere: mus og berøring ---------- */
const ptrs = new Map(); let drag = null, gest = null, lastClick = { t: 0, x: 0, y: 0 }, hoverXY = null;
function initInput() {
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    if (mode !== 'build') return;
    canvas.focus({ preventScroll: true });
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { }
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) drag = { moved: false, btn: e.button, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, touch: e.pointerType === 'touch' };
    else { if (drag) drag.moved = true; gest = gestureState(); }
  });
  canvas.addEventListener('pointermove', e => {
    if (mode !== 'build') return;
    hoverXY = { x: e.clientX, y: e.clientY };
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size >= 2 && gest) {
      const g = gestureState();
      zoomAt(gest.d / g.d, null, null);
      camCtl.yaw -= g.a - gest.a;
      camCtl.pitch += (g.my - gest.my) * 0.004;
      panBy(g.mx - gest.mx, 0);
      gest = g; return;
    }
    if (tool.spin) { if (SPIN.el && !SPIN.el.hidden) { SPIN.el.style.left = e.clientX + 16 + 'px'; SPIN.el.style.top = e.clientY + 14 + 'px'; } return; }
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > (drag.touch ? 10 : 5)) drag.moved = true;
    if (drag.moved) {
      if (WALK.on) { WALK.h -= dx * 0.004; WALK.l -= dy * 0.003; }
      else if (drag.btn === 2 || drag.btn === 1 || e.shiftKey) { camCtl.yaw -= dx * 0.005; camCtl.pitch += dy * 0.004; }
      else panBy(dx, dy);
    }
    drag.x = e.clientX; drag.y = e.clientY;
  });
  const up = e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) gest = null;
    if (ptrs.size === 0 && drag) {
      if (!drag.moved && drag.btn === 0) {
        const now = performance.now(), dbl = now - lastClick.t < 380 && Math.hypot(e.clientX - lastClick.x, e.clientY - lastClick.y) < 12;
        lastClick = { t: now, x: e.clientX, y: e.clientY };
        onClick(e.clientX, e.clientY, dbl);
      } else if (!drag.moved && drag.btn === 2) onCancel();
      drag = null;
    }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { hoverXY = null; tool.hoverKey = null; });
  canvas.addEventListener('wheel', e => { if (mode !== 'build') return; e.preventDefault(); zoomAt(Math.exp(e.deltaY * 0.0012), e.clientX, e.clientY); }, { passive: false });
}
function gestureState() {
  const p = [...ptrs.values()];
  return { d: Math.max(10, Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y)), a: Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x), mx: (p[0].x + p[1].x) / 2, my: (p[0].y + p[1].y) / 2 };
}

/* ================= Verktøy ================= */
const tool = { kind: 'select', sub: null, pts: [], from: null, hover: null, preview: null, lit: false, cannons: false, rot: 0 };
let selected = null;
const PMIN = { on: false };
function setTool(kind, sub) {
  tool.kind = kind; tool.sub = sub || null; tool.pts = []; tool.ctrl = null; tool.segN = []; tool.from = null; tool.preview = null; tool.hover = null; tool.auto = null; tool.autoFor = null; tool.acc = null; tool.startSnap = null; tool.bRotSet = false; tool.moving = null; tool.liftTop = null; tool.frozen = false; tool.spin = null; if (typeof spinLabel === 'function' && SPIN.el) spinLabel(null);
  document.body.classList.toggle('building', kind !== 'select'); if (kind === 'select') PMIN.on = false; syncBuildUI();
  clearPreview();
  document.querySelectorAll('.tool').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tool === kind && (kind === 'park' || kind === 'jump' || (b.dataset.sub || null) === (sub || null)))));
  if (kind !== 'select') select(null, true);
  renderPanel();
  if (typeof syncDock === 'function') syncDock();
}
function onCancel() {
  if (tool.spin) { spinCancel(); return; }
  if ((tool.kind === 'slope' || tool.kind === 'xc') && tool.pts.length) { tool.pts = []; tool.from = null; clearPreview(); renderPanel(); return; }
  if (tool.kind === 'lift' && tool.liftTop) { tool.liftTop = null; tool.hoverKey = null; clearPreview(); renderPanel(); return; }
  if (tool.kind === 'lift' && tool.pts.length) { tool.pts = []; clearPreview(); renderPanel(); return; }
  if (tool.kind === 'road' && tool.ctrl) { tool.ctrl = null; tool.hoverKey = null; clearPreview(); renderPanel(); return; }
  if (tool.kind === 'road' && (tool.pts.length || tool.auto)) { tool.pts = []; tool.segN = []; tool.ctrl = null; tool.auto = null; tool.autoFor = null; tool.startSnap = null; tool.hoverKey = null; clearPreview(); renderPanel(); return; }
  if (tool.kind !== 'select') { setTool('select'); return; }
  select(null);
}
function select(sel, quiet) {
  if (selected && selected.kind === 'slope' && selected.obj.ribbon) selected.obj.ribbon.material.uniforms.uSel.value = 0;
  if (selected && selected.kind === 'lift' && selected.obj.stMat) selected.obj.stMat.emissive.setHex(0);
  if (selected && selected.kind === 'road' && selected.obj.ribbon) selected.obj.ribbon.material.uniforms.uSel.value = 0;
  selected = sel;
  if (sel) panelState.research = false;
  if (sel && sel.kind === 'slope' && sel.obj.ribbon) sel.obj.ribbon.material.uniforms.uSel.value = 1;
  if (sel && sel.kind === 'lift' && sel.obj.stMat) sel.obj.stMat.emissive.setHex(0x5A0F44);
  if (sel && sel.kind === 'road' && sel.obj.ribbon) sel.obj.ribbon.material.uniforms.uSel.value = 1;
  if (!quiet) renderPanel();
}
function pickAt(p) {
  let best = null;
  const cand = (kind, obj, d) => { if (!best || d < best.d) best = { kind, obj, d }; };
  for (const B of G.bldgs) { const d = dist2d(p.x, p.z, B.x, B.z); if (d < 40) cand('bldg', B, d * 0.7); }
  // Ansatte og gjester kan klikkes på når du er nær nok til å se dem
  if (camCtl.dist < 1600) { const r = Math.max(5, camCtl.dist * 0.014); for (const m of team()) if (m.vis) { const d = dist2d(p.x, p.z, m.x, m.z); if (d < r) cand('staff', m, d * 0.2); } }
  if (camCtl.dist < 1600) { const r = Math.max(5, camCtl.dist * 0.014); for (const a of agents) { if (a.dead || !a.log || (a.L && a.L.type === 'tram' && (a.state === 'up' || a.state === 'down'))) continue; const d = dist2d(p.x, p.z, a.x, a.z); if (d < r) cand('guest', a, d * 0.25); } }
  for (const L of G.lifts) {
    const t = clamp(((p.x - L.a.x) * L.dx + (p.z - L.a.z) * L.dz) / L.len2, 0, 1);
    const d = dist2d(p.x, p.z, L.a.x + L.dx * L.len2 * t, L.a.z + L.dz * L.len2 * t); if (d < 32) cand('lift', L, d);
  }
  for (const P of G.slopes) for (const s of P.samples) { const d = dist2d(p.x, p.z, s.x, s.z); if (d < P.width * 0.6 + 8) cand('slope', P, d + 2); }
  for (const R of ROADS_G()) for (let k = 0; k < R.samples.length; k += 2) { const s = R.samples[k], d = dist2d(p.x, p.z, s.x, s.z); if (d < R.width / 2 + 6) cand('road', R, d + 4); }
  for (const o of PARKS()) { const d = dist2d(p.x, p.z, o.cx, o.cz); if (d < (o.len || o.T.len) / 2 + 8) cand('park', o, d * 0.5); }
  for (const X of XCS()) for (let k = 0; k < X.samples.length; k += 2) { const s = X.samples[k], d = dist2d(p.x, p.z, s.x, s.z); if (d < X.width + 8) cand('xc', X, d + 2); }
  for (const o of JUMPS()) {
    const Gm = jumpGeom(o.type), wx = p.x - o.x, wz = p.z - o.z, u = wx * o.dx + wz * o.dz, v = Math.abs(wx * o.px + wz * o.pz);
    if (u > Gm.uTop - 5 && u < Gm.xO + 10 && v < o.T.w / 2 + 10) cand('jump', o, v * 0.6);
  }
  return best;
}

/* ---------- Forhåndsvisning ---------- */
function clearPreview() {
  for (const c of [...previewGroup.children]) { previewGroup.remove(c); if (c.geometry) c.geometry.dispose(); if (c.material && c.material.uniforms) c.material.dispose(); }
}
function ring(x, z, r, ok = true) {
  const g = new THREE.RingGeometry(r * 0.72, r, 32); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, ok ? MAT.over : MAT.bad); m.position.set(x, hAt(x, z) + 2, z); m.renderOrder = 20; previewGroup.add(m);
  const lg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, hAt(x, z), z), new THREE.Vector3(x, hAt(x, z) + 40, z)]);
  const l = new THREE.Line(lg, MAT.overLine); l.renderOrder = 20; previewGroup.add(l);
}
/* ---------- Snu bygg med Shift ---------- */
// Hold Shift: bygget låses der det står, og en ring med håndtak rundt det følger musa. Vinkelen går i trinn på 15°,
// Alt gir helt fri vinkel, og retningen der fronten vender mot veien fester seg når du er nær den.
// Et bygg som allerede står, snus på stedet: slipp Shift (eller klikk) for å bruke den nye vinkelen, Esc angrer.
const SPIN = { mat: null, bad: null, el: null };
function spinStart(sticky) {
  if (mode !== 'build' || tool.spin) return false;
  if (tool.kind === 'select' && selected && selected.kind === 'bldg') {
    const B = selected.obj; moveBldg(B); tool.spin = { x: B.x, z: B.z, existing: true, r0: B.rot || 0, sticky: !!sticky };
  } else if ((tool.kind === 'bldg' || tool.kind === 'tmpl') && tool.hover) {
    tool.spin = { x: tool.hover.x, z: tool.hover.z, existing: false, r0: tool.bRot || 0, sticky: !!sticky };
  } else return false;
  tool.hoverKey = null; renderPanel(); return true;
}
function spinAngle() {
  const S = tool.spin; if (!S || !hoverXY) return;
  const q = pickGround(hoverXY.x, hoverXY.y); if (!q) return;
  const dx = q.x - S.x, dz = q.z - S.z; if (Math.hypot(dx, dz) < 2) return;
  let a = Math.atan2(dx, dz), snapRoad = false;
  if (!keys.has('AltLeft') && !keys.has('AltRight')) {
    const road = tool.kind === 'bldg' ? busStopFacing(S.x, S.z) : null;
    const dr = road == null ? 9 : Math.abs(Math.atan2(Math.sin(a - road), Math.cos(a - road)));
    if (dr < 0.12) { a = road; snapRoad = true; } else a = Math.round(a / (Math.PI / 12)) * (Math.PI / 12);
  }
  tool.bRot = (a % TAU + TAU) % TAU; tool.bRotSet = true;
  spinLabel(Math.round(tool.bRot * 180 / Math.PI) % 360 + '°' + (snapRoad ? ' · faces the road' : ''));
}
function spinLabel(t) {
  if (!SPIN.el) { SPIN.el = document.createElement('div'); SPIN.el.id = 'spinlbl'; document.body.appendChild(SPIN.el); }
  SPIN.el.hidden = !t || !hoverXY; if (!t || !hoverXY) return;
  SPIN.el.textContent = t; SPIN.el.style.left = hoverXY.x + 16 + 'px'; SPIN.el.style.top = hoverXY.y + 14 + 'px';
}
// Ringen rundt bygget: merker for hver 45°, en strek ut fra midten og en pil i den retningen fronten vender
function spinGizmo(x, z, y, r, a, ok) {
  if (!SPIN.mat) { SPIN.mat = new THREE.MeshBasicMaterial({ color: 0x5DC0FA, transparent: true, opacity: 0.9, depthTest: false }); SPIN.bad = new THREE.MeshBasicMaterial({ color: 0xD12A2F, transparent: true, opacity: 0.9, depthTest: false }); }
  const mat = ok ? SPIN.mat : SPIN.bad, yy = y + 0.8, add = (g, px, pz, ry) => { const m = new THREE.Mesh(g, mat); m.position.set(px, yy, pz); if (ry != null) m.rotation.y = ry; m.renderOrder = 21; previewGroup.add(m); };
  const rg = new THREE.RingGeometry(r - 0.45, r, 72); rg.rotateX(-Math.PI / 2); add(rg, x, z);
  for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4, g = new THREE.BoxGeometry(0.3, 0.1, k % 2 ? 1.2 : 2.2); add(g, x + Math.sin(t) * (r - 0.2), z + Math.cos(t) * (r - 0.2), t); }
  const sg = new THREE.BoxGeometry(0.35, 0.1, r); add(sg, x + Math.sin(a) * r / 2, z + Math.cos(a) * r / 2, a);
  const cg = new THREE.ConeGeometry(1.5, 3.2, 3); cg.rotateX(Math.PI / 2); add(cg, x + Math.sin(a) * (r + 1.6), z + Math.cos(a) * (r + 1.6), a);
  const hg = new THREE.CylinderGeometry(1.1, 1.1, 0.2, 20); add(hg, x, z);
}
function spinCancel() {
  const S = tool.spin; if (!S) return;
  tool.spin = null; tool.bRot = S.r0; tool.hoverKey = null; spinLabel(null);
  if (S.existing) { const B = tool.moving; setTool('select'); if (B) select({ kind: 'bldg', obj: B }); }
  else renderPanel();
}
// Slipp Shift: et nytt bygg følger musa igjen med den nye vinkelen, et bygg som står snus på stedet
function spinEnd() {
  const S = tool.spin; if (!S || S.sticky) return;
  if (S.existing) { spinApply(); return; }
  tool.spin = null; tool.hoverKey = null; spinLabel(null); renderPanel();
}
function spinApply() {
  const S = tool.spin; if (!S) return;
  tool.spin = null; tool.hoverKey = null; spinLabel(null);
  const B = tool.moving;
  if (!B || Math.abs(Math.atan2(Math.sin((tool.bRot || 0) - S.r0), Math.cos((tool.bRot || 0) - S.r0))) < 1e-3) { setTool('select'); if (B) select({ kind: 'bldg', obj: B }); return; }
  const fit = padFit(B.type, S.x, S.z, tool.bRot || 0), errs = bldgErrors(B.type, S.x, S.z, fit);
  if (errs.length) { toast(errs[0], 'bad'); setTool('select'); select({ kind: 'bldg', obj: B }); return; }
  finishMove({ x: S.x, z: S.z }, true);
}
// Løypa festes til en heis eller løype bare når du peker rett ved den. Hold Shift for å plassere helt fritt.
const SNAP = { liftTop: 45, liftBottom: 40, slopeStart: 25, slopeEnd: 20 };
const snapOff = () => keys.has('ShiftLeft') || keys.has('ShiftRight');
function snapSlopeStart(p) {
  if (snapOff()) return { x: p.x, z: p.z, from: null, label: 'Free placement (Shift)' };
  const L = nearestLiftEnd(p.x, p.z, 'top', SNAP.liftTop);
  if (L) return { x: L.x + (p.x - L.x) * 0.15, z: L.z + (p.z - L.z) * 0.15, from: { type: 'lift', id: L.L.id }, label: 'Starts at the top of ' + L.L.name };
  const s = nearestSlopeSample(p.x, p.z, SNAP.slopeStart);
  if (s) return { x: s.x, z: s.z, from: { type: 'slope', id: s.P.id, s: s.s }, label: 'Branches off from ' + s.P.name };
  return { x: p.x, z: p.z, from: null, label: null };
}
function snapSlopeEnd(p) {
  if (snapOff()) return { x: p.x, z: p.z, to: null, label: 'Free placement (Shift)' };
  const L = nearestLiftEnd(p.x, p.z, 'bottom', SNAP.liftBottom);
  if (L) return { x: L.x - L.L.dx * 14, z: L.z - L.L.dz * 14, to: { type: 'lift', id: L.L.id }, label: 'Ends at ' + L.L.name };
  const s = nearestSlopeSample(p.x, p.z, SNAP.slopeEnd, null);
  if (s && tool.pts.length) return { x: s.x, z: s.z, to: { type: 'slope', id: s.P.id, s: s.s }, label: 'Joins ' + s.P.name };
  return { x: p.x, z: p.z, to: null, label: null };
}
// Når musa er utenfor kartet (på et panel eller en knapp), står forhåndsvisningen stille på det du har klikket
function frozenPoint() {
  const k = tool.kind;
  if (k === 'lift') return tool.liftTop ? { x: tool.liftTop.x, z: tool.liftTop.z, y: hAt(tool.liftTop.x, tool.liftTop.z) } : null;
  if ((k === 'slope' || k === 'xc' || k === 'road') && tool.pts.length) { const q = tool.pts[tool.pts.length - 1]; return { x: q.x, z: q.z, y: hAt(q.x, q.z) }; }
  return null;
}
function updatePreview() {
  if (mode !== 'build' || drag && drag.moved) return;
  if (tool.kind === 'road' && tool.auto) return;
  let p;
  if (tool.spin) { spinAngle(); p = { x: tool.spin.x, z: tool.spin.z, y: hAt(tool.spin.x, tool.spin.z) }; tool.frozen = true; }
  else if (!hoverXY) { p = frozenPoint(); if (!p) return; tool.frozen = true; } else { p = pickGround(hoverXY.x, hoverXY.y); tool.frozen = false; }
  const key = (tool.spin ? 'S' : '') + (tool.frozen ? 'F' : '') + (p ? Math.round(p.x / 3) + ',' + Math.round(p.z / 3) + tool.kind + tool.sub + tool.rot + (tool.bRot || 0) + snapOff() + !!tool.sled + !!tool.bike + tool.pts.length + tool.lit + tool.cannons + (tool.acc ? (tool.acc.pending ? 'p' : 'd') : '') + (tool.liftTop ? tool.liftTop.x + ',' + tool.liftTop.z : '') : 'none');
  if (key === tool.hoverKey) return;
  tool.hoverKey = key; tool.hover = p;
  clearPreview();
  if (!p) { tool.preview = null; return; }
  if (tool.kind === 'lift') {
    if (!tool.pts.length) { ring(p.x, p.z, 16, isLand(p.x, p.z)); tool.preview = null; }
    else {
      let a = tool.pts[0], b = tool.liftTop || { x: p.x, z: p.z };
      if (hAt(b.x, b.z) < hAt(a.x, a.z)) [a, b] = [b, a];
      const v = validateLift(tool.sub, a, b); tool.preview = v;
      const pts = v.L.path.map(q => new THREE.Vector3(q.x, q.y, q.z));
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), v.errs.length ? new THREE.LineBasicMaterial({ color: 0xD12A2F, depthTest: false }) : MAT.overLine);
      l.renderOrder = 20; previewGroup.add(l);
      ring(a.x, a.z, 16, !v.errs.length); ring(b.x, b.z, 16, !v.errs.length);
    }
    renderPanel();
  } else if (tool.kind === 'slope') {
    if (!tool.pts.length) { const s = snapSlopeStart(p); ring(s.x, s.z, s.from ? 22 : 14, true); tool.preview = { start: s }; }
    else {
      const e = snapSlopeEnd(p), pts = [...tool.pts, { x: e.x, z: e.z }];
      const samples = samplePath(pts);
      if (samples.length > 1) {
        const st = slopeStats(samples);
        const wd = tool.bike ? BIKE.width : tool.sled ? SLED.width : DIFF[st.diff].width;
        const m = new THREE.Mesh(ribbonGeometry(samples, wd, 1.2), pisteMaterial(tool.bike ? BIKE.hex : tool.sled ? SLED.hex : DIFF[st.diff].hex, true, wd, false));
        if (tool.bike) m.material.uniforms.uDirt.value = 1;
        m.renderOrder = 15; previewGroup.add(m);
        const cst = slopeCost(st, tool.lit, tool.cannons, tool.sled || tool.bike);
        tool.preview = { st, end: e, cost: cst, errs: slopeErrors(st, cst), aval: samples.some(s => avalAt(s.x, s.z)), samples };
      }
      if (e.to) ring(e.x, e.z, 22, true);
    }
    renderPanel();
  } else if (tool.kind === 'bldg') {
    // Bussholdeplassen, husene og tjenestene vender fronten mot nærmeste vei
    if ((tool.sub === 'busstop' || VILLAGE_KIT[tool.sub]) && !tool.bRotSet) { const r = busStopFacing(p.x, p.z); if (r != null) tool.bRot = r; }
    const fit = padFit(tool.sub, p.x, p.z, tool.bRot || 0), errs = bldgErrors(tool.sub, p.x, p.z, fit);
    const [w, d] = BLDG_SIZE[tool.sub], hgt = { cafe: 8, rental: 7, parking: 2, hotel: 17, shop: 5, range: 4, busstop: 3, station: 6 }[tool.sub] || 6;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, d), errs.length ? MAT.bad : MAT.over);
    m.position.set(p.x, fit.base + hgt / 2, p.z); m.rotation.y = tool.bRot || 0; m.renderOrder = 20; previewGroup.add(m);
    // Omrisset av tomta som planeres
    const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, b]) => { const [qx, qz] = toWorld(p.x, p.z, tool.bRot || 0, a * (w / 2 + 3 + PAD_BLEND * 0.5), b * (d / 2 + 3 + PAD_BLEND * 0.5)); return new THREE.Vector3(qx, Math.max(fit.base, hAt(qx, qz)) + 0.5, qz); });
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), MAT.overLine); l.renderOrder = 20; previewGroup.add(l);
    tool.preview = { errs, fit, x: p.x, z: p.z };
    lotPreview(tool.sub, p.x, p.z, tool.bRot || 0);
    if (tool.spin) spinGizmo(p.x, p.z, fit.base, Math.hypot(w, d) / 2 + 4, tool.bRot || 0, !errs.length);
    renderPanel();
  } else if (tool.kind === 'tmpl') {
    tplPreview(p);
    if (tool.spin) spinGizmo(p.x, p.z, hAt(p.x, p.z), 26, tool.bRot || 0, true);
    renderPanel();
  } else if (tool.kind === 'road') {
    roadPreview(p);
    renderPanel();
  } else if (tool.kind === 'park') {
    const T = PARK_TYPES[tool.sub], d = parkDir(p.x, p.z, tool.rot), x0 = p.x - d.dx * T.len / 2, z0 = p.z - d.dz * T.len / 2;
    const errs = parkErrors(tool.sub, x0, z0, d.dx, d.dz);
    previewPark(tool.sub, x0, z0, d.dx, d.dz, !errs.length);
    tool.preview = { errs, x: x0, z: z0, dx: d.dx, dz: d.dz };
    renderPanel();
  } else if (tool.kind === 'xc') {
    if (!tool.pts.length) { ring(p.x, p.z, 10, isLand(p.x, p.z)); tool.preview = null; }
    else {
      const first = tool.pts[0], closing = tool.pts.length >= 3 && dist2d(p.x, p.z, first.x, first.z) < 45;
      const pts = closing ? [...tool.pts, first] : [...tool.pts, { x: p.x, z: p.z }], samples = samplePath(pts);
      if (samples.length > 1) {
        const st = xcStats(samples), cost = xcCost(st, tool.lit);
        const m = new THREE.Mesh(ribbonGeometry(samples, XC.width, 1.2), pisteMaterial(XC.hex, true, XC.width, false)); m.renderOrder = 15; previewGroup.add(m);
        tool.preview = { st, cost, closing, errs: xcErrors(st, cost) };
      }
      if (closing) ring(first.x, first.z, 14, true);
    }
    renderPanel();
  } else if (tool.kind === 'jump') {
    const d = jumpDir(p.x, p.z, tool.rot), fit = jumpFit(tool.sub, p.x, p.z, d.dx, d.dz), errs = jumpErrors(tool.sub, p.x, p.z, d.dx, d.dz, fit);
    previewJump(tool.sub, p.x, p.z, d.dx, d.dz, !errs.length);
    tool.preview = { errs, fit, x: p.x, z: p.z, dx: d.dx, dz: d.dz };
    renderPanel();
  } else if (tool.kind === 'demolish' || tool.kind === 'select') {
    const h = pickAt(p); tool.preview = h;
    if (h) {
      if (h.kind === 'bldg') ring(h.obj.x, h.obj.z, 30, tool.kind !== 'demolish');
      if (h.kind === 'guest' || h.kind === 'staff') ring(h.obj.x, h.obj.z, Math.max(3, camCtl.dist * 0.012), true);
      if (h.kind === 'lift') { ring(h.obj.a.x, h.obj.a.z, 18, tool.kind !== 'demolish'); ring(h.obj.b.x, h.obj.b.z, 18, tool.kind !== 'demolish'); }
      if (h.kind === 'xc') { const s = h.obj.samples; ring(s[0].x, s[0].z, 12, tool.kind !== 'demolish'); }
      if (h.kind === 'park') ring(h.obj.cx, h.obj.cz, (h.obj.len || h.obj.T.len) / 2 + 4, tool.kind !== 'demolish');
      if (h.kind === 'jump') ring(h.obj.x, h.obj.z, 20, tool.kind !== 'demolish');
      if (h.kind === 'slope' || h.kind === 'road') { const s = h.obj.samples; ring(s[0].x, s[0].z, 14, tool.kind !== 'demolish'); ring(s[s.length - 1].x, s[s.length - 1].z, 14, tool.kind !== 'demolish'); }
    }
    canvas.style.cursor = h ? 'pointer' : '';
  }
}
function slopeErrors(st, cost) {
  const e = [];
  if (st.drop < (tool.sled ? 15 : 25)) e.push(`The piste must drop at least ${tool.sled ? 15 : 25} m.`);
  if (st.climb > (tool.sled ? 8 : tool.bike ? 40 : 25)) e.push('The piste goes uphill too much.');
  if (tool.bike && st.maxG > BIKE.maxG) e.push(`Too steep for biking (${Math.round(Math.atan(st.maxG) / DEG)}°).`);
  else if (tool.sled && st.maxG > SLED.maxG) e.push(`Too steep for sledding (${Math.round(Math.atan(st.maxG) / DEG)}°). A sled run can’t be steeper than ${Math.round(Math.atan(SLED.maxG) / DEG)}°.`);
  else if (st.maxG > 1.25) e.push(`Too steep to groom (${Math.round(Math.atan(st.maxG) / DEG)}°).`);
  if (st.wet) e.push('The piste can’t go across the sea.');
  if (st.houses) e.push(`The piste goes through ${st.houses === 1 ? 'a house' : st.houses + ' houses'}. Route it around the buildings.`);
  if (cost > G.money) e.push('You can’t afford it.');
  return e;
}
function bldgErrors(type, x, z, fit) {
  const e = [], [w, d] = BLDG_SIZE[type], r = Math.hypot(w, d) / 2;
  fit = fit || padFit(type, x, z, tool.bRot || 0);
  if (!isLand(x, z) || hAt(x, z) < 2 || fit.base < 1.5) e.push('Must be on land.');
  if (fit.cut > 14 || fit.fill > 14) e.push(`The site is too steep: ${Math.round(Math.max(fit.cut, fit.fill))} m would have to be dug out or filled.`);
  // Hele tomta (også endene på lange tomter som stasjonen) må være fri for hus
  const houseOn = () => { const rot = tool.bRot || 0; for (let a = -0.5; a <= 0.5001; a += Math.min(0.5, 8 / w)) for (let b = -0.5; b <= 0.5001; b += Math.min(0.5, 8 / d)) { const [px, pz] = toWorld(x, z, rot, a * w, b * d); if (bldgAt(px, pz, 2)) return true; } return false; };
  // Hus og tjenester i landsbyen kan stå tett, som i en ekte landsbygate
  const vil = t => !!(typeof VILLAGE_KIT !== 'undefined' && VILLAGE_KIT[t]);
  if (G.bldgs.some(B => B !== tool.moving && dist2d(B.x, B.z, x, z) < (vil(type) && vil(B.type) ? (r + Math.hypot(...bsize(B.type)) / 2) * 0.75 + 2 : (r + Math.hypot(...bsize(B.type)) / 2) * 0.9 + 12)) || bldgAt(x, z, r * 0.8) || houseOn()) e.push('Too close to another building.');
  if (G.slopes.some(P => P.samples.some(s => dist2d(s.x, s.z, x, z) < r + P.width / 2 + 6))) e.push('Too close to a piste. The site would change the piste.');
  if (JUMPS().some(o => { const Gm = jumpGeom(o.type), wx = x - o.x, wz = z - o.z, u = wx * o.dx + wz * o.dz, v = Math.abs(wx * o.px + wz * o.pz); return u > Gm.uTop - r && u < Gm.xO + r && v < o.T.w / 2 + r + 10; })) e.push('Too close to a ski jump.');
  if (type === 'toprest' && !nearTop(x, z)) e.push('The mountain restaurant must be at a top station, within 120 m.');
  if (BLDG_TYPES[type].cost * (tool.moving ? 0 : 1) + fit.cost > G.money) e.push('You can’t afford it.');
  return e;
}

/* ---------- Klikk ---------- */
function onClick(cx, cy, dbl) {
  let p = pickGround(cx, cy);
  if (tool.spin) {
    if (tool.spin.existing) { spinApply(); return; }
    p = { x: tool.spin.x, z: tool.spin.z, y: hAt(tool.spin.x, tool.spin.z) }; tool.spin = null; spinLabel(null);
  }
  if (tool.kind === 'select') { const h = p && pickAt(p); select(h ? { kind: h.kind, obj: h.obj } : null); return; }
  if (!p) return;
  if (tool.kind === 'lift') {
    if (!tool.pts.length) { if (isLand(p.x, p.z)) { tool.pts = [{ x: p.x, z: p.z }]; tool.hoverKey = null; renderPanel(); } return; }
    // Andre klikk setter toppstasjonen. Du ser prisen og bygger med ✓ (eller Enter, eller dobbeltklikk). Klikk igjen for å flytte toppen.
    tool.liftTop = { x: p.x, z: p.z }; tool.hoverKey = null;
    if (dbl) { buildLift(); return; }
    renderPanel();
    return;
  }
  if (tool.kind === 'slope') {
    if (!tool.pts.length) { const s = snapSlopeStart(p); tool.pts = [{ x: s.x, z: s.z }]; tool.from = s.from; tool.hoverKey = null; renderPanel(); return; }
    const e = snapSlopeEnd(p);
    if (dbl && tool.pts.length >= 2) { finishSlope(null); return; }
    tool.pts.push({ x: e.x, z: e.z }); tool.hoverKey = null;
    if (e.to) { finishSlope(e.to); return; }
    renderPanel();
    return;
  }
  if (tool.kind === 'tmpl') { tplClick(p); return; }
  if (tool.kind === 'bldg') {
    const fit = padFit(tool.sub, p.x, p.z, tool.bRot || 0), errs = bldgErrors(tool.sub, p.x, p.z, fit);
    if (errs.length) { toast(errs[0], 'bad'); return; }
    if (tool.moving) { finishMove(p); return; }
    // Parkering, hotell og bussholdeplass trenger vei: adkomstveien bygges sammen med tomta
    const acc = lotAccessPlan(tool.sub, p.x, p.z, tool.bRot || 0), rc = acc && acc.route;
    if (rc && BLDG_TYPES[tool.sub].cost + fit.cost + rc.cost > G.money) { toast(`You can’t afford the ${BLDG_TYPES[tool.sub].name.toLowerCase()} and its access road (${kr(rc.cost)}).`, 'bad'); return; }
    const m0 = G.money, { B, R, cost: rcost } = placeLot(tool.sub, p.x, p.z, tool.bRot || 0, acc);
    pushUndo([['bldg', B], ['road', R]], m0 - G.money, BLDG_TYPES[B.type].name + (R ? ' and its access road' : ''));
    toast(`${BLDG_TYPES[B.type].name} built for ${kr(BLDG_TYPES[B.type].cost + fit.cost)}${fit.cost ? ', including groundwork' : ''}${R ? `, with a ${fmtM(R.len)} access road for ${kr(rcost)}` : ''}.`, 'good'); crewNotice();
    if (R) paintRoads();
    updateMaskTex();
    afterBuild(); tool.hoverKey = null; tool.acc = null;
    if (acc && acc.none) toast(`The ${BLDG_TYPES[B.type].name.toLowerCase()} isn’t connected to a road, so nobody can get there. Select it to plan an access road.`, 'bad');
    if (B.type === 'station') { setTool('select'); select({ kind: 'bldg', obj: B }); toast('Now plan a railway to the station from the edge of the map.', 'gold'); }
    return;
  }
  if (tool.kind === 'park') {
    const T = PARK_TYPES[tool.sub], d = parkDir(p.x, p.z, tool.rot), x0 = p.x - d.dx * T.len / 2, z0 = p.z - d.dz * T.len / 2;
    const errs = parkErrors(tool.sub, x0, z0, d.dx, d.dz);
    if (errs.length) { toast(errs[0], 'bad'); return; }
    const m0 = G.money, P = addPark(tool.sub, x0, z0, d.dx, d.dz);
    pushUndo([['park', P]], m0 - G.money, T.name);
    parkClearsTrees(P); updateMaskTex();
    toast(`${T.name} built for ${kr(T.cost)}.`, 'good');
    afterBuild(); tool.hoverKey = null;
    return;
  }
  if (tool.kind === 'xc') {
    if (!isLand(p.x, p.z)) return;
    const first = tool.pts[0];
    if (tool.pts.length >= 3 && dist2d(p.x, p.z, first.x, first.z) < 45) { finishXC(true); return; }
    if (dbl && tool.pts.length >= 2) { finishXC(false); return; }
    tool.pts.push({ x: p.x, z: p.z }); tool.hoverKey = null; renderPanel();
    return;
  }
  if (tool.kind === 'jump') {
    const d = jumpDir(p.x, p.z, tool.rot), fit = jumpFit(tool.sub, p.x, p.z, d.dx, d.dz), errs = jumpErrors(tool.sub, p.x, p.z, d.dx, d.dz, fit);
    if (errs.length) { toast(errs[0], 'bad'); return; }
    const m0 = G.money, o = addJump(tool.sub, p.x, p.z, d.dx, d.dz);
    pushUndo([['jump', o]], m0 - G.money, o.T.name);
    toast(`${o.T.name} K${o.T.K} built for ${kr(fit.cost)}.`, 'good');
    updateMaskTex(); afterBuild(); setTool('select'); select({ kind: 'jump', obj: o });
    return;
  }
  if (tool.kind === 'road') { roadClick(p, dbl); return; }
  if (tool.kind === 'demolish') { const h = pickAt(p); if (h && h.kind !== 'guest' && h.kind !== 'staff') select({ kind: h.kind, obj: h.obj }); return; }
}
// Bygg heisen når både bunn- og toppstasjon er satt
function buildLift() {
  if (tool.kind !== 'lift' || !tool.pts.length || !tool.liftTop) return;
  let a = tool.pts[0], b = tool.liftTop;
  if (hAt(b.x, b.z) < hAt(a.x, a.z)) [a, b] = [b, a];
  const v = validateLift(tool.sub, a, b);
  if (v.errs.length) { toast(v.errs[0], 'bad'); return; }
  const m0 = G.money, L = addLift(tool.sub, a, b);
  pushUndo([['lift', L]], m0 - G.money, L.name);
  toast(`${L.name} is built for ${kr(v.cost)}. Make a piste from the top.`, 'good'); crewNotice();
  afterBuild(); setTool('select'); select({ kind: 'lift', obj: L });
}
// Angre siste punkt i verktøyet (heis: først toppstasjonen, så bunnen)
function undoPoint() {
  if (tool.kind === 'lift') { if (tool.liftTop) tool.liftTop = null; else tool.pts = []; }
  // Veier: angre knekkpunktet i en bue, ellers hele det siste stykket (en bue er mange punkter)
  else if (tool.kind === 'road' && tool.ctrl) tool.ctrl = null;
  else if (tool.kind === 'road' && tool.segN && tool.segN.length) { const n = tool.segN.pop(); tool.pts.splice(-n, n); if (!tool.pts.length) { tool.startSnap = null; tool.segN = []; } }
  else { tool.pts.pop(); if (!tool.pts.length) { tool.from = null; tool.startSnap = null; } }
  tool.hoverKey = null; clearPreview(); renderPanel();
}
// Retning for en hoppbakke: fallinjen litt nedenfor hoppkanten
function jumpDir(x, z, rot = 0) {
  const a = parkDir(x, z, 0), b = parkDir(x + a.dx * 40, z + a.dz * 40, 0), c = parkDir(x + a.dx * 80, z + a.dz * 80, 0);
  const ang = Math.atan2(a.dx + b.dx + c.dx, a.dz + b.dz + c.dz) + rot;
  return { dx: Math.sin(ang), dz: Math.cos(ang) };
}
function finishXC(loop) {
  if (tool.pts.length < 2) { toast('Click more points along the trail.', 'bad'); return; }
  const pts = loop ? [...tool.pts, tool.pts[0]] : tool.pts, samples = samplePath(pts), st = xcStats(samples), cost = xcCost(st, tool.lit), errs = xcErrors(st, cost);
  if (errs.length) { toast(errs[0], 'bad'); return; }
  const m0 = G.money, X = addXC(tool.pts, { loop, lit: tool.lit });
  pushUndo([['xc', X]], m0 - G.money, X.name);
  toast(`${X.name} (${NF1.format(X.len / 1000)} km${loop ? ', loop' : ''}) opened for ${kr(cost)}.`, 'good');
  if (!xcReachable(X)) toast('No parking within 500 m of the trail. Guests won’t find it.', 'bad');
  updateMaskTex(); afterBuild(); setTool('select'); select({ kind: 'xc', obj: X });
}
function finishSlope(to) {
  if (tool.pts.length < 2) { toast('Click at least one more point further down the terrain.', 'bad'); return; }
  const samples = samplePath(tool.pts), st = slopeStats(samples), cost = slopeCost(st, tool.lit, tool.cannons, tool.sled || tool.bike), errs = slopeErrors(st, cost);
  if (errs.length) { toast(errs[0], 'bad'); return; }
  const m0 = G.money, P = addSlope(tool.pts, { from: tool.from, to, lit: tool.lit, cannons: tool.cannons, sled: tool.sled, bike: tool.bike });
  pushUndo([['slope', P]], m0 - G.money, P.name);
  toast(`${P.name} (${P.bike ? 'bike trail' : P.sled ? 'sled run' : DIFF[P.diff].name.toLowerCase()}) opened for ${kr(cost)}.`, 'good');
  if (!P.from) toast('The piste doesn’t start at a lift. Guests won’t find it.', 'bad');
  else if (!P.to) toast('The piste doesn’t end at a lift. Guests will have to walk a bit.', 'bad');
  updateMaskTex(); afterBuild(); setTool('select'); select({ kind: 'slope', obj: P });
}
// Parkelementer som havner i en ny løype løftes opp over løypebåndet
function refreshParkLift() {
  for (const o of PARKS()) { const l = onPisteAt(o.cx, o.cz) ? 0.38 : 0.04; if (l !== o.lift) { o.lift = l; removeMesh(o); buildParkMesh(o); } }
}
function afterBuild() { if (typeof FAR_TREES !== 'undefined') FAR_TREES.dirty = true; if (typeof teamAssign === 'function' && G.team) teamAssign(); refreshParkLift(); rebuildAvalInfra(); snowNow(); buildMarkers(); rebuildNetwork(); drawLights(); refreshDemand(); refreshLabels(); checkGoals(); saveLocal(); updateTrees(treeFocus.x, treeFocus.z, treeFocus.r, true); }
function demolish(sel, opt = {}) {
  const o = sel.obj; let refund = 0;
  if (sel.kind === 'lift') {
    refund = o.free ? 0 : liftCost(o.type, o.len) * 0.3;
    for (const a of agents) if (a.L === o) leave(a, -0.1);
    removeMesh(o); G.lifts.splice(G.lifts.indexOf(o), 1); if (o.pads) removeLiftPads(o); rebuildClear();
  } else if (sel.kind === 'slope') {
    refund = slopeCost(o, o.lit, o.cannons) * 0.3;
    for (const a of agents) if (a.P === o) leave(a, -0.1);
    removeMesh(o); G.slopes.splice(G.slopes.indexOf(o), 1);
    rebuildClear();
  } else if (sel.kind === 'xc') {
    refund = xcCost(o, o.lit) * 0.3;
    removeXC(o);
  } else if (sel.kind === 'jump') {
    refund = o.T.cost * 0.3;
    removeJump(o); rebuildClear();
  } else if (sel.kind === 'park') {
    refund = o.T.cost * 0.3;
    removeMesh(o); G.park.splice(G.park.indexOf(o), 1); rebuildClear();
  } else if (sel.kind === 'road') {
    refund = roadCost(o, o.kind) * 0.3;
    removeRoad(o); rebuildClear(); paintRoads();
  } else {
    refund = BLDG_TYPES[o.type].cost * 0.3;
    removeMesh(o); removeMesh(o, 'extra'); G.bldgs.splice(G.bldgs.indexOf(o), 1); removeEdit(o); rebuildClear();
  }
  if (opt.refund != null) refund = opt.refund;
  G.money += refund;
  if (!opt.quiet) toast(`${o.name || BLDG_TYPES[o.type].name} is demolished. You got ${kr(refund)} back.`);
  selected = null; afterBuild(); renderPanel(); if (typeof syncUndo === 'function') syncUndo();
}
