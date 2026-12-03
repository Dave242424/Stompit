/* ================= Rails, bokser og andre elementer: utseendet ================= */
// Bygd som i ekte parker: glidflaten er et kraftig stålrør, en firkantbjelke eller to rør ved siden av hverandre, og den står på
// en ramme med sidepaneler helt ned i snøen (så skiene ikke kan hekte seg under), i sterke farger. Rørene er svarte plastrør
// (PE) med fargestriper og hule ender, på lave stålbukker. Boksene har hvit plasttopp med stålkanter. Gate-railen står på bein.
let JIB = null;
function jibKit() {
  if (JIB) return JIB;
  const tex = (w, h, draw, rep) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } return t; };
  // Plasttoppen på boksene: hvit med riper etter stålkanter, en tynn linje langs hver side og et lite merke
  const deck = tex(512, 128, (c, w, h) => {
    c.fillStyle = '#EEF1F3'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#1E5BD0'; c.fillRect(0, 9, w, 3); c.fillRect(0, h - 12, w, 3);
    c.fillStyle = 'rgba(19,33,43,0.8)'; c.font = '800 italic 30px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('STOMP', w / 2, h / 2 + 1);
    for (let k = 0; k < 220; k++) { c.fillStyle = `rgba(40,50,60,${0.03 + Math.random() * 0.07})`; c.fillRect(Math.random() * w, 14 + Math.random() * (h - 28), 6 + Math.random() * 60, 1); }
  }, true);
  deck.rotation = Math.PI / 2; deck.center.set(0.5, 0.5);
  // Uten merke, til bokser som er satt sammen av mange korte stykker (knekk og bue)
  const deckP = tex(512, 128, (c, w, h) => {
    c.fillStyle = '#EEF1F3'; c.fillRect(0, 0, w, h); c.fillStyle = '#1E5BD0'; c.fillRect(0, 9, w, 3); c.fillRect(0, h - 12, w, 3);
    for (let k = 0; k < 60; k++) { c.fillStyle = `rgba(40,50,60,${0.03 + Math.random() * 0.06})`; c.fillRect(0, 14 + Math.random() * (h - 28), w, 1); }
  }, true);
  deckP.rotation = Math.PI / 2; deckP.center.set(0.5, 0.5);
  // Svart plastrør: matt svart med fire fargestriper på langs (slik vannrør og gassrør har) og lyse riper der folk har sklidd
  const pipe = stripe => tex(256, 128, (c, w, h) => {
    c.fillStyle = '#0E0F11'; c.fillRect(0, 0, w, h);
    for (let k = 0; k < 160; k++) { c.fillStyle = `rgba(150,155,165,${0.02 + Math.random() * 0.05})`; c.fillRect(Math.random() * w, Math.random() * h, 1, 6 + Math.random() * 40); }
    c.fillStyle = stripe; c.fillRect(w * 0.47, 0, w * 0.06, h);
  }, true);
  const peB = pipe('#2C6FE0'), peY = pipe('#E8B21E');
  for (const t of [peB, peY]) t.repeat.set(4, 1);
  // Bark og årringer til stokken
  const bark = tex(128, 256, (c, w, h) => {
    c.fillStyle = '#8A6A4C'; c.fillRect(0, 0, w, h);
    for (let k = 0; k < 90; k++) { c.fillStyle = `rgba(${60 + Math.random() * 40},${40 + Math.random() * 25},20,${0.25 + Math.random() * 0.3})`; c.fillRect(Math.random() * w, 0, 1 + Math.random() * 3, h); }
    for (let k = 0; k < 40; k++) { c.fillStyle = 'rgba(160,130,95,0.25)'; c.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 2 + Math.random() * 8); }
  }, true);
  const rings = tex(64, 64, (c, w, h) => {
    c.fillStyle = '#C9A877'; c.fillRect(0, 0, w, h);
    for (let r = 4; r < 32; r += 3) { c.strokeStyle = `rgba(110,75,40,${0.3 + Math.random() * 0.3})`; c.lineWidth = 1; c.beginPath(); c.arc(32, 32, r, 0, Math.PI * 2); c.stroke(); }
    c.strokeStyle = '#5A4130'; c.lineWidth = 3; c.beginPath(); c.arc(32, 32, 31, 0, Math.PI * 2); c.stroke();
  });
  const env = skinEnv();
  JIB = {
    tex: { deck, peB, peY, bark, rings },
    steel: new THREE.MeshLambertMaterial({ vertexColors: true, envMap: env, combine: THREE.MixOperation, reflectivity: 0.38 }),
    paint: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
    deck: new THREE.MeshLambertMaterial({ map: deck }), deckP: new THREE.MeshLambertMaterial({ map: deckP }),
    peB: new THREE.MeshLambertMaterial({ map: peB, envMap: env, combine: THREE.MixOperation, reflectivity: 0.1 }),
    peY: new THREE.MeshLambertMaterial({ map: peY, envMap: env, combine: THREE.MixOperation, reflectivity: 0.1 }),
    peIn: new THREE.MeshLambertMaterial({ color: 0x08090A, side: THREE.BackSide }),
    peEnd: new THREE.MeshLambertMaterial({ color: 0x15171A, side: THREE.DoubleSide }),
    bark: new THREE.MeshLambertMaterial({ map: bark }),
    rings: new THREE.MeshLambertMaterial({ map: rings }),
    snow: null,
  };
  return JIB;
}
const JC = { steel: [0.6, 0.63, 0.67], post: [0.95, 0.45, 0.1], dark: [0.13, 0.15, 0.17], black: [0.055, 0.06, 0.065], blue: [0.1, 0.33, 0.8], red: [0.78, 0.13, 0.12], green: [0.13, 0.52, 0.3], orange: [0.94, 0.45, 0.08],
  yellow: [0.95, 0.74, 0.14], pink: [0.86, 0.2, 0.5], white: [0.93, 0.95, 0.97], snow: [0.94, 0.96, 0.99], concrete: [0.66, 0.68, 0.7], wood: [0.42, 0.3, 0.2], teal: [0.08, 0.58, 0.62] };
const JCYL = (r, l, n = 14) => { const g = new THREE.CylinderGeometry(r, r, l, n); g.rotateX(Math.PI / 2); return g; };
const J_ID = new THREE.Matrix4();
// Flater satt sammen av firkanter (hjørnene i rekkefølge rundt), med flate normaler. Med colOf får hvert hjørne sin farge.
function quadGeo(quads, colOf) {
  const pos = [], col = []; for (const [a, b, c, d] of quads) for (const q of [a, b, c, a, c, d]) { pos.push(...q); if (colOf) col.push(...colOf(q)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (colOf) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
// Klistremerket på sidepanelene: parkens eget merke, hvitt med mørk skrift og en farget stripe
let JIB_DECAL = null;
function jibDecalMat() {
  if (JIB_DECAL) return JIB_DECAL;
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const c = cv.getContext('2d');
  const r = 26; c.fillStyle = '#F4F6F8'; c.beginPath(); c.moveTo(r, 6); c.lineTo(512 - r, 6); c.quadraticCurveTo(506, 6, 506, r + 6); c.lineTo(506, 122 - r); c.quadraticCurveTo(506, 122, 512 - r, 122); c.lineTo(r, 122); c.quadraticCurveTo(6, 122, 6, 122 - r); c.lineTo(6, r + 6); c.quadraticCurveTo(6, 6, r, 6); c.fill();
  c.fillStyle = '#F0B94C'; c.fillRect(6, 96, 500, 12);
  c.fillStyle = '#13212B'; c.font = '800 italic 74px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('STOMP IT', 256, 54);
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 4;
  JIB_DECAL = new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: 0.05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  return JIB_DECAL;
}
// Et element av typen rail eller pad. Lokalt: z langs elementet, x på tvers, y opp fra snøen ved starten.
function buildJibMesh(o, g) {
  const K = jibKit(), T = o.T, ang = Math.atan2(o.dx, o.dz), y0 = hAt(o.x, o.z), lift = o.lift;
  const steel = [], paint = [], extra = [], decals = [];
  const ground = u => hAt(o.x + o.dx * u, o.z + o.dz * u) - y0;
  const add = (mesh, u, y, rx = 0) => { mesh.position.set(0, y, u); mesh.rotation.x = rx; extra.push(mesh); };
  const col = JC[T.col] || JC.black;
  if (T.kind === 'pad') {
    // Butter-pad: lav plattform med plasttopp, malte sider og snøramper i hver ende
    const half = T.w / 2, L = T.len - 0.8, gm = ground(T.len / 2);
    const top = new THREE.Mesh(new THREE.BoxGeometry(T.w - 0.1, 0.04, L), K.deck);
    add(top, T.len / 2, gm + T.h + lift - 0.02);
    for (const s of [-1, 1]) { paint.push([BOXG(0.06, T.h, L), mtxS(s * (half - 0.03), gm + T.h / 2 + lift - 0.04, T.len / 2), col]); steel.push([BOXG(0.04, 0.045, L), mtxS(s * (half - 0.03), gm + T.h + lift - 0.02, T.len / 2), JC.steel]); }
    for (const u of [0.4, T.len - 0.4]) paint.push([BOXG(T.w, T.h, 0.06), mtxS(0, gm + T.h / 2 + lift - 0.04, u), col]);
    rampSnow(o, g, -1, T.len + 1, half + 0.5);
  } else {
    const ly = u => railTop(o, u) - y0;
    const n = Math.max(2, Math.ceil(T.len / (T.prof && T.prof !== 'flat' ? 0.6 : T.len / 3)));
    const seg = [];
    for (let a = 0; a < n; a++) {
      const u0 = T.len * a / n, u1 = T.len * (a + 1) / n, ya = ly(u0), yb = ly(u1);
      seg.push({ u0, u1, ya, yb, sl: Math.hypot(u1 - u0, yb - ya), pitch: Math.atan2(yb - ya, u1 - u0), um: (u0 + u1) / 2, ym: (ya + yb) / 2 });
    }
    const look = T.look || 'rail', head = T.head || 'round';
    // Glidflaten
    const round = (r, x = 0) => {
      for (const S of seg) { steel.push([JCYL(r, S.sl + 0.01), mtxS(x, S.ym - r, S.um, 0, -S.pitch), JC.steel]); steel.push([new THREE.SphereGeometry(r, 12, 8), mtxS(x, S.yb - r, S.u1), JC.steel]); }
      steel.push([new THREE.SphereGeometry(r, 12, 8), mtxS(x, seg[0].ya - r, 0), JC.steel]);
    };
    const square = (w, h) => { for (const S of seg) steel.push([BOXG(w, h, S.sl + 0.03), mtxS(0, S.ym - h / 2, S.um, 0, -S.pitch), JC.steel]); };
    // Rammen med sidepaneler: smal øverst under glidflaten, bredere nede i snøen, lukket i begge ender
    const skirt = (drop, wt, wb, c) => {
      const N = [0, ...seg.map(S => S.u1)].map(u => ({ u, yt: ly(u) - drop, yg: ground(u) + lift - 0.1 })), Q = [];
      for (let k = 0; k < N.length - 1; k++) { const a = N[k], b = N[k + 1]; if (Math.max(a.yt - a.yg, b.yt - b.yg) < 0.03) continue;
        for (const s of [-1, 1]) Q.push([[s * wt, a.yt, a.u], [s * wb, Math.min(a.yg, a.yt), a.u], [s * wb, Math.min(b.yg, b.yt), b.u], [s * wt, b.yt, b.u]]); }
      for (const a of [N[0], N[N.length - 1]]) if (a.yt - a.yg > 0.03) Q.push([[-wt, a.yt, a.u], [wt, a.yt, a.u], [wb, a.yg, a.u], [-wb, a.yg, a.u]]);
      // Mørkere ned mot snøen: skyggen under rammen og grå snøsprut nederst på panelet (målt fra snøen du ser)
      const shadeOf = q => { const gy = jibSnowY(o, o.x + o.dx * q[2], o.z + o.dz * q[2]) - y0, k = 0.48 + 0.52 * smooth(0, 0.5, q[1] - gy); return [c[0] * k, c[1] * k, c[2] * k]; };
      if (Q.length) paint.push([quadGeo(Q, shadeOf), J_ID, null]);
      // Klistremerker på begge sider, der panelet er høyt nok
      for (let u = Math.min(1.6, T.len * 0.3); u < T.len - 1; u += Math.max(3.2, T.len * 0.42)) {
        const pTop = ly(u) - drop, pBot = ground(u) + lift - 0.1, yt = pTop - 0.05, yg = ground(u) + lift + 0.06, H = yt - yg; if (H < 0.2) continue;
        // Midt på panelet, som heller utover nedover: merket følger skråningen
        const h = Math.min(0.24, H * 0.62), w = h * 4, ym = (yt + yg) / 2, xm = wt + (wb - wt) * (pTop - ym) / (pTop - pBot), tilt = Math.atan2(wb - wt, pTop - pBot);
        for (const s of [-1, 1]) { const q = new THREE.PlaneGeometry(w, h); q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(s * (xm + 0.006), ym, u), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, s * Math.PI / 2, 0, 'YXZ')), new THREE.Vector3(1, 1, 1))); decals.push(q); }
      }
      if (lift < 0.5) jibBerm(o, g, N.map(a => a.u), wb + 0.02);
      // En mørk list øverst, der panelet møter stålet, og skjøter mellom platene med et par meters mellomrom
      for (const S of seg) paint.push([BOXG(wt * 2 + 0.012, 0.03, S.sl + 0.02), mtxS(0, S.ym - drop + 0.012, S.um, 0, -S.pitch), JC.dark]);
      for (let u = 1.6; u < T.len - 0.8; u += 2.0) { const yt = ly(u) - drop, yg = ground(u) + lift - 0.1, H = yt - yg; if (H < 0.12) continue;
        for (const sd of [-1, 1]) { const dx = wb - wt, L = Math.hypot(dx, H); paint.push([BOXG(0.012, L, 0.035), mtxS(sd * ((wt + wb) / 2 + 0.004), (yt + yg) / 2, u, 0, 0, sd * Math.atan2(dx, H)), JC.dark]); } }
    };
    // Bein med tverrfot og skråstag (gate-rails og bukkene under rørene)
    const legs = (us, top, c, wFoot = 0.56) => {
      for (const u of us) { const gl = ground(u) + lift - 0.08, tp = top(u), H = tp - gl; if (H < 0.08) continue;
        paint.push([BOXG(0.06, H, 0.06), mtxS(0, (tp + gl) / 2, u), c]); paint.push([BOXG(wFoot, 0.05, 0.07), mtxS(0, gl + 0.03, u), c]);
        if (H > 0.3) for (const s of [-1, 1]) { const dx = wFoot / 2 - 0.04, dy = H * 0.62; paint.push([BOXG(0.034, Math.hypot(dx, dy), 0.034), mtxS(s * dx / 2, gl + 0.04 + dy / 2, u, 0, 0, s * Math.atan2(dx, dy)), c]); } }
    };
    const postUs = []; for (let u = 0.5; u < T.len - 0.3; u += 2.1) postUs.push(u); postUs.push(T.len - 0.5);
    if (look === 'rail') {
      if (head === 'square') { square(0.11, 0.07); skirt(0.07, 0.05, 0.2, col); }
      else if (head === 'double') { for (const s of [-1, 1]) round(0.045, s * 0.085); skirt(0.085, 0.11, 0.24, col); }
      else { round(0.052); skirt(0.092, 0.035, 0.2, col); }
    } else if (look === 'stairs') {
      // Gate-rail: rundt rekkverk på bein, ved siden av en trapp med snø på trinnene
      round(0.042);
      legs(postUs, u => ly(u) - 0.08, JC.dark, 0.4);
      const steps = Math.max(4, Math.round((ly(0) - ly(T.len)) / 0.2)), run = T.len / steps;
      for (let k = 0; k < steps; k++) {
        const u = run * (k + 0.5), top = lerp(ly(0), ly(T.len), (k + 0.5) / steps) - 0.85, gl = ground(u) + lift - 0.1;
        paint.push([BOXG(1.5, Math.max(0.1, top - gl), run + 0.01), mtxS(-0.95, (top + gl) / 2, u), JC.concrete]);
        paint.push([BOXG(1.5, 0.05, run + 0.01), mtxS(-0.95, top + 0.025, u), JC.snow]);
      }
    } else if (look === 'box') {
      // Boks: hvit plasttopp, stålkanter langs sidene og paneler ned i snøen
      for (const S of seg) {
        const top = new THREE.Mesh(new THREE.BoxGeometry(T.w, 0.035, S.sl + 0.01), n > 3 ? K.deckP : K.deck); top.position.set(0, S.ym - 0.018, S.um); top.rotation.x = -S.pitch; extra.push(top);
        for (const s of [-1, 1]) steel.push([BOXG(0.04, 0.055, S.sl + 0.02), mtxS(s * (T.w / 2 + 0.012), S.ym - 0.03, S.um, 0, -S.pitch), JC.steel]);
      }
      skirt(0.05, T.w / 2 - 0.01, T.w / 2 + 0.07, col);
    } else if (look === 'tube') {
      // Plastrør: et tykt svart rør i ett stykke per knekk, hule ender, på lave stålbukker
      const R = T.r || 0.2, M = T.stripe === 'yellow' ? K.peY : K.peB, wall = 0.028;
      for (const S of seg) { const tb = new THREE.Mesh(new THREE.CylinderGeometry(R, R, S.sl + 0.05, 28, 1, true), M); tb.geometry.rotateX(Math.PI / 2); tb.position.set(0, S.ym - R, S.um); tb.rotation.x = -S.pitch; extra.push(tb); }
      for (const [S, u, y] of [[seg[0], 0, seg[0].ya], [seg[n - 1], T.len, seg[n - 1].yb]]) {
        const inn = new THREE.Mesh(new THREE.CylinderGeometry(R - wall, R - wall, 0.9, 20, 1, true), K.peIn); inn.geometry.rotateX(Math.PI / 2);
        const dir = u ? -1 : 1, c = Math.cos(S.pitch), sn = Math.sin(S.pitch);
        inn.position.set(0, y - R + dir * 0.43 * sn, u + dir * 0.43 * c); inn.rotation.x = -S.pitch; extra.push(inn);
        const ring = new THREE.Mesh(new THREE.RingGeometry(R - wall, R, 28), K.peEnd); ring.position.set(0, y - R - dir * 0.026 * sn, u - dir * 0.026 * c); ring.rotation.x = -S.pitch; extra.push(ring);
      }
      // Bukker: to stolper og en tverrbjelke under røret. Kanonrøret står fast i snøen i starten og har én bukk.
      const us = T.prof === 'up' ? [T.len * 0.58] : T.len > 8 ? [1.1, T.len / 2, T.len - 1.1] : [1.1, T.len - 1.1];
      for (const u of us) { const gl = ground(u) + lift - 0.08, yc = ly(u) - R, H = yc - gl; if (H < R + 0.06) continue;
        for (const s of [-1, 1]) paint.push([BOXG(0.06, H, 0.06), mtxS(s * (R + 0.06), gl + H / 2, u), JC.dark]);
        paint.push([BOXG(R * 2 + 0.3, 0.06, 0.08), mtxS(0, yc - R - 0.03, u), JC.dark]); paint.push([BOXG(R * 2 + 0.5, 0.05, 0.09), mtxS(0, gl + 0.03, u), JC.dark]); }
    } else if (look === 'log') {
      // Stokk: bark rundt og årringer i endene, med to korte grenstumper, liggende på to tverrstokker
      const R = 0.21, yc = ly(T.len / 2) - R, pitch = -Math.atan2(ly(T.len) - ly(0), T.len);
      const lg = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 1.08, T.len, 16), [K.bark, K.rings, K.rings]); lg.geometry.rotateX(Math.PI / 2); add(lg, T.len / 2, yc, pitch);
      for (const [u, a] of [[1.6, 0.7], [4.8, -0.9]]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.32, 8), K.bark); st.position.set(Math.sin(a) * 0.22, ly(u) - R + Math.cos(a) * 0.22, u); st.rotation.z = -a; extra.push(st); }
      for (const u of [0.9, T.len - 0.9]) { const gl = ground(u) + lift; const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.4, 12), K.bark); cr.rotation.z = Math.PI / 2; cr.position.set(0, Math.max(gl + 0.1, yc - R - 0.08), u); extra.push(cr); }
    }
    if (T.ramp) rampSnow(o, g, -3.9, 0.35, 1.15);
  }
  const grp = new THREE.Group();
  if (steel.length) grp.add(new THREE.Mesh(mergeParts(steel), K.steel));
  if (paint.length) grp.add(new THREE.Mesh(mergeParts(paint), K.paint));
  for (const m of extra) grp.add(m);
  // Alle klistremerkene på elementet i én tegning
  if (decals.length) {
    const pos = [], nor = [], uv = [], idx = []; let base = 0;
    for (const q of decals) { pos.push(...q.attributes.position.array); nor.push(...q.attributes.normal.array); uv.push(...q.attributes.uv.array); for (const i of q.index.array) idx.push(base + i); base += q.attributes.position.count; }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); dg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); dg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); dg.setIndex(idx);
    const dm = new THREE.Mesh(dg, jibDecalMat()); grp.add(dm);
  }
  grp.position.set(o.x, y0, o.z); grp.rotation.y = ang;
  grp.traverse(m => { if (m.isMesh) { m.castShadow = m.material !== JIB_DECAL; m.receiveShadow = true; } });
  g.add(grp);
}
// Snøkanten langs foten av rammen: snøen skyves opp mot panelet (ca. 12 cm) og flater ut over 35 cm, på begge sider og
// rundt endene. Samme snø som parken rundt.
// Snøen du ser ved elementet: løypebåndet (pisteY) når elementet står i løypa, ellers terrenget
const jibSnowY = (o, x, z) => o.lift > 0.2 && typeof pisteY === 'function' ? pisteY(x, z) : hAt(x, z) + o.lift;
function jibBerm(o, g, us, w0) {
  const u0 = us[0] - 0.3, u1 = us[us.length - 1] + 0.3, nu = Math.max(6, Math.ceil((u1 - u0) / 0.3)), prof = [[0, 1], [0.08, 0.8], [0.2, 0.42], [0.34, 0.12], [0.48, -0.15]];
  const pos = [], col = [], uv = [], idx = [], row = prof.length * 2;
  for (let a = 0; a <= nu; a++) {
    const u = u0 + (u1 - u0) * a / nu, end = Math.min(1, Math.min(u - u0, u1 - u) / 0.3);
    for (const s of [-1, 1]) {
      // Ujevn høyde og bredde langs foten, som snø som er skjøvet opp med spade og tråkket til
      const hh = 0.1 + 0.045 * Math.sin(u * 2.3 + s * 1.7) * Math.sin(u * 0.83 + s) + 0.02 * Math.sin(u * 7.1 + s * 3), ww = 1 + 0.25 * Math.sin(u * 1.37 + s * 2.1);
      for (const [dv, f] of prof) {
        const v = s * (w0 + dv * ww), x = o.x + o.dx * u + o.px * v, z = o.z + o.dz * u + o.pz * v;
        pos.push(x, jibSnowY(o, x, z) + lerp(-0.02, f > 0 ? hh * f : 0.04 * f, end), z);
        // Litt mørkere helt inntil panelet (skygge i hjørnet)
        const sh = dv === 0 ? 0.74 : dv < 0.1 ? 0.8 : 0.86; col.push(sh, sh + 0.03, sh + 0.07); uv.push(v * 0.5, u * 0.5);
      }
    }
  }
  const P = prof.length;
  for (let a = 0; a < nu; a++) for (let sIdx = 0; sIdx < 2; sIdx++) for (let b = 0; b < P - 1; b++) {
    const i0 = a * row + sIdx * P + b, i1 = i0 + 1, i2 = i0 + row, i3 = i2 + 1;
    if (sIdx) idx.push(i0, i2, i1, i1, i2, i3); else idx.push(i0, i1, i2, i1, i3, i2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  // Flaten skal peke opp
  const nrm = geo.attributes.normal; let up = 0; for (let k = 1; k < nrm.count * 3; k += 3) up += nrm.array[k];
  if (up < 0) { for (let t = 0; t < idx.length; t += 3) { const q = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = q; } geo.setIndex(idx); geo.computeVertexNormals(); }
  const m = new THREE.Mesh(geo, snowParkMat()); m.renderOrder = 2; m.receiveShadow = true; g.add(m);
}
// Snø over rampen eller paden: et rutenett som følger høyden fra elementet, med samme rillemønster som hoppene
function rampSnow(o, g, u0, u1, vMax) {
  const pos = [], col = [], uv = [], idx = [], du = 0.3, dv = 0.25, nu = Math.ceil((u1 - u0) / du), nv = Math.ceil(vMax * 2 / dv);
  for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) {
    const u = u0 + (u1 - u0) * a / nu, v = -vMax + vMax * 2 * b / nv, x = o.x + o.dx * u + o.px * v, z = o.z + o.dz * u + o.pz * v, h = parkHOne(o, x, z);
    pos.push(x, hAt(x, z) + Math.max(0, h) + o.lift - (h > 0.01 ? 0 : 0.04), z); col.push(0.84, 0.87, 0.92); uv.push(v * 0.5, u * 0.5);
  }
  for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) { const i0 = a * (nv + 1) + b, i1 = i0 + 1, i2 = i0 + nv + 1, i3 = i2 + 1; idx.push(i0, i2, i1, i1, i2, i3); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  // Flaten skal peke opp
  const nrm = geo.attributes.normal; let up = 0; for (let k = 1; k < nrm.count * 3; k += 3) up += nrm.array[k];
  if (up < 0) { for (let t = 0; t < idx.length; t += 3) { const q = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = q; } geo.setIndex(idx); geo.computeVertexNormals(); }
  const m = new THREE.Mesh(geo, snowParkMat()); m.renderOrder = 2; m.receiveShadow = true; g.add(m);
}
// Snøen på hopp, ramper og halfpipe: samme snø og samme lys som løypa rundt, så de ser ut som de er formet av snøen
// på stedet. Fin kordfløyel langs elementet nær deg. Fargen i hjørnene er fargestoffet som markerer kanter og landing.
let SNOW_PARK = null;
const PARK_VS = `attribute vec3 color; varying vec3 vPos; varying vec3 vNrm; varying vec2 vUv; varying vec3 vCol;
void main(){ vec4 wp=modelMatrix*vec4(position,1.0); vPos=wp.xyz; vNrm=normal; vUv=uv; vCol=color; gl_Position=projectionMatrix*viewMatrix*wp; }`;
const PARK_FS = GLSL_COMMON + `
varying vec3 vPos; varying vec3 vNrm; varying vec2 vUv; varying vec3 vCol;
void main(){
  vec3 n=normalize(vNrm); float dist=length(vPos-uCam), near=1.0-smoothstep(40.0,380.0,dist);
  float pc=vUv.x*220.0, cF=(1.0-smoothstep(0.5,1.5,fwidth(pc)))*(1.0-smoothstep(4.0,45.0,dist));
  float dye=clamp((vCol.b-vCol.r-0.06)*1.9,0.0,1.0);
  vec3 snow=vec3(0.89,0.905,0.93)*(1.0+sin(pc)*0.05*cF)*(0.93+0.07*clamp(vCol.r/0.84,0.0,1.1));
  vec3 col=mix(snow,vec3(0.12,0.4,0.86),dye);
  gSnow=1.0-dye*0.6;
  vec3 c=shade(col,n,vPos);
  // Bratte snøvegger i skygge får lys som spretter fra den solbelyste snøen rundt, så de er lyseblå og ikke mørke
  float wall=1.0-clamp(n.y,0.0,1.0);
  c+=col*(uSunCol*0.34+uSkyCol*0.12)*wall*(1.0-0.7*smoothstep(0.0,0.3,dot(n,uSunDir))*gSV);
  vec3 vd=normalize(uCam-vPos), hv=normalize(uSunDir+vd+vec3(0.0,1e-3,0.0));
  c+=uSunCol*pow(max(dot(n,hv),0.0),48.0)*0.2*near*gSV*(1.0-dye);
  gl_FragColor=vec4(fogit(c,vPos),1.0);
}`;
function snowParkMat() {
  if (!SNOW_PARK) SNOW_PARK = new THREE.ShaderMaterial({ uniforms: U, vertexShader: PARK_VS, fragmentShader: PARK_FS, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, extensions: { derivatives: true } });
  return SNOW_PARK;
}
// Vimpel og banner langs hoppene
let FLAG_GEO = null;
function pennant(col) {
  if (!FLAG_GEO) { FLAG_GEO = new THREE.BufferGeometry(); FLAG_GEO.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.32, 0, 0, -0.02, 0, 0, 0.15, 0.62], 3)); FLAG_GEO.computeVertexNormals(); }
  return new THREE.Mesh(FLAG_GEO, new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide }));
}
let BANNER_MAT = null;
function bannerMat() {
  if (BANNER_MAT) return BANNER_MAT;
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const c = cv.getContext('2d');
  c.fillStyle = '#1E5BD0'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#F0B94C'; c.fillRect(0, 0, 512, 10); c.fillRect(0, 118, 512, 10);
  c.fillStyle = '#fff'; c.font = '800 italic 78px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('STOMP IT', 256, 68);
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 4;
  BANNER_MAT = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide });
  return BANNER_MAT;
}
