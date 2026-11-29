/* ================= Kroppen: én sammenhengende figur med skjelett ================= */
// De gamle kroppsdelene (rør, kuler og overkroppen) står igjen som usynlige bærere av posituren: fysikken, filledukken og
// reprisen stiller dem som før. Hver ramme legges et skjelett etter dem, og én sammenhengende kropp følger med: jakke,
// bukser, ermer og hette bøyer seg mykt i leddene, blafrer i farten og svinger etter landinger.
// Klærne er beskrevet som data (OUTFITS), så flere stiler kan legges til senere.
const SKIN_LAYER = 31, SKINS = [];
// Hjelpeledd (knee, elbow) står midt mellom de to beina de ligger mellom og holder volumet når leddet bøyes,
// så klærne ikke klemmes sammen som en bøyd hageslange. head følger hodet, så halsen henger sammen med kroppen.
const BODY_BONES = ['pelvis', 'chest', 'thigh0', 'shin0', 'thigh1', 'shin1', 'upper0', 'fore0', 'upper1', 'fore1', 'knee0', 'knee1', 'elbow0', 'elbow1', 'head'];
const BI = {}; BODY_BONES.forEach((b, i) => { BI[b] = i; });
// Hvilestillingen klærne er tegnet i: rett opp og ned, armene langs siden
const REST = (() => {
  const v = (x, y, z) => new THREE.Vector3(x, y, z), R = { P: v(0, 1.10, -0.03), C: v(0, 1.66, -0.03), Hd: v(0, 1.895, -0.03) };
  for (const i of [0, 1]) {
    const s = i ? -1 : 1;
    R['H' + i] = v(s * 0.1, 1.07, -0.03); R['K' + i] = v(s * 0.1, 0.61, -0.03); R['A' + i] = v(s * 0.1, 0.16, -0.03);
    R['S' + i] = v(s * 0.21, 1.61, -0.03); R['E' + i] = v(s * 0.21, 1.31, -0.03); R['W' + i] = v(s * 0.21, 1.01, -0.03);
  }
  return R;
})();
// Klesstilen (uten vannrette bånd rundt bryst og ermer: de leste som stive ringer, feltene kommer fra mønstrene). Mål i meter: radiene er før bredden på overkroppen (1,2) og dunkanalene
// girth gjør jakka smalere eller rundere over magen, shell er et glatt skall uten dunkanaler.
const OUTFITS = {
  // Den nye kroppen laget i Blender (skiermesh.js): skalljakke med hette, glidelås, brystlomme og lommeklaffer, cargobukse
  // med knesømmer, og bakt skygge i foldene. Modellert i A-stilling, med egen hvilestilling for skjelettet (SKIER_MESH.rest).
  pro: { name: 'Pro shell', desc: 'Freeride shell with hood and zips, cargo pants', mesh: true, shell: true, hood: true },
  baggy: { name: 'Baggy freeride', desc: 'Long down jacket and wide pants', hem: -0.2, puff: 0.014, baffle: 0.082, sleeveR: 0.084, legR: 0.112, kneeR: 0.102, flare: 0.12, hood: true, band: [9, 9], sleeveBand: [9, 9] },
  slim: { name: 'Slim race', desc: 'Short, tight shell and narrow pants', hem: -0.07, puff: 0.003, baffle: 0.06, sleeveR: 0.074, legR: 0.094, kneeR: 0.086, flare: 0.09, hood: false, girth: 0.93, shell: true, band: [9, 9], sleeveBand: [9, 9] },
  puffer: { name: 'Big puffer', desc: 'Thick, short down jacket with a hood', hem: -0.13, puff: 0.034, baffle: 0.068, sleeveR: 0.093, legR: 0.104, kneeR: 0.096, flare: 0.106, hood: true, girth: 1.05, band: [9, 9], sleeveBand: [9, 9] },
  anorak: { name: 'Long anorak', desc: 'Oversized shell that hangs over the hips', hem: -0.25, puff: 0.005, baffle: 0.12, sleeveR: 0.09, legR: 0.114, kneeR: 0.104, flare: 0.126, hood: true, girth: 1.07, shell: true, band: [9, 9], sleeveBand: [9, 9] },
};
let outfitId = 'pro';
// Mønstre på jakka i aksentfargen (stripefargen). Egne design: masker tegnet i samme oppsett som jakkestoffet.
const PATTERNS = {
  none: { name: 'Plain' }, yoke: { name: 'Retro yoke' }, split: { name: 'Two-tone' }, chevron: { name: 'Chevron' },
  check: { name: 'Lumber check' }, camo: { name: 'Snow camo' }, aurora: { name: 'Aurora' },
};
const PAT_TEX = {};
function patTex(id) {
  if (!PATTERNS[id] || id === 'none') return null;
  if (PAT_TEX[id]) return PAT_TEX[id];
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d');
  c.fillStyle = '#000'; c.fillRect(0, 0, 512, 512);
  // Oppsettet: overkroppen x 0–320 (fronten på kantene, ryggen på 160), ermene x 320–512.
  // Høyden: y = (1 - v) * 512. Overkroppen fra kanten nede (y 476) til kragen (y 77); ermet fra skulderen (y 461) til mansjetten (y 184).
  const W = (a = 1) => `rgba(255,255,255,${a})`, rnd = (() => { let q = 7; return () => (q = (q * 16807) % 2147483647) / 2147483647; })();
  if (id === 'yoke') {
    // Skuldre og bryst i aksentfargen med en takket kant, som på gamle skijakker
    c.fillStyle = W(); c.beginPath(); c.moveTo(0, 0); c.lineTo(320, 0);
    for (let x = 320; x >= 0; x -= 20) c.lineTo(x, x % 40 ? 196 : 176);
    c.closePath(); c.fill();
    c.fillRect(320, 392, 192, 120); for (let x = 320; x < 512; x += 24) { c.beginPath(); c.moveTo(x, 392); c.lineTo(x + 12, 378); c.lineTo(x + 24, 392); c.fill(); }
    c.fillStyle = '#000'; c.fillRect(0, 204, 320, 6);
  } else if (id === 'split') {
    c.fillStyle = W(); c.fillRect(0, 300, 320, 212); c.fillRect(320, 0, 192, 300);
    c.fillStyle = '#000'; c.fillRect(0, 294, 320, 4);
  } else if (id === 'chevron') {
    // V-er som peker ned mot fronten, rundt hele jakka
    c.fillStyle = W();
    for (const off of [0, 62]) { c.beginPath(); for (let x = 0; x <= 320; x += 4) { const df = Math.min(x, 320 - x); c.lineTo(x, 214 + off - 0.5 * df); } for (let x = 320; x >= 0; x -= 4) { const df = Math.min(x, 320 - x); c.lineTo(x, 214 + off - 0.5 * df + 30); } c.fill(); }
    c.fillRect(320, 300, 192, 26); c.fillRect(320, 344, 192, 12);
  } else if (id === 'check') {
    // Rutete flanell: brede striper på kryss, der de møtes blir det fullt
    for (let y = 0; y < 512; y += 64) { c.fillStyle = W(0.5); c.fillRect(0, y, 512, 30); c.fillStyle = W(0.9); c.fillRect(0, y + 40, 512, 3); }
    c.globalCompositeOperation = 'lighter';
    for (let x = 0; x < 320; x += 64) { c.fillStyle = W(0.5); c.fillRect(x, 0, 30, 512); c.fillStyle = W(0.9); c.fillRect(x + 40, 0, 3, 512); }
    for (let x = 320; x < 512; x += 48) { c.fillStyle = W(0.5); c.fillRect(x, 0, 22, 512); }
    c.globalCompositeOperation = 'source-over';
  } else if (id === 'camo') {
    // Kamuflasje for snø: to nyanser av runde flekker
    for (const [a, n, r] of [[0.5, 46, 34], [1, 34, 22]]) { c.fillStyle = W(a); for (let i = 0; i < n; i++) { const x = rnd() * 512, y = rnd() * 512, rx = r * (0.6 + rnd()), ry = r * (0.4 + rnd() * 0.6); c.beginPath(); c.ellipse(x, y, rx, ry, rnd() * Math.PI, 0, TAU); c.fill(); if (x < 340 && x > 300) { c.beginPath(); c.ellipse(x - 320, y, rx, ry, 0, 0, TAU); c.fill(); } } }
  } else if (id === 'aurora') {
    // Bølgende bånd som nordlyset, myke i kantene
    for (const [y0, amp, w, a] of [[170, 26, 34, 1], [236, 20, 20, 0.7], [290, 14, 10, 0.5]]) {
      for (let x = 0; x <= 512; x += 2) {
        const u = x < 320 ? x / 320 : (x - 320) / 192, yc = (x < 320 ? y0 : 128 + y0 * 0.6) + amp * Math.sin(u * TAU * 2) + amp * 0.4 * Math.sin(u * TAU * 5 + 1);
        const g = c.createLinearGradient(0, yc - w, 0, yc + w); g.addColorStop(0, W(0)); g.addColorStop(0.35, W(a)); g.addColorStop(0.65, W(a)); g.addColorStop(1, W(0));
        c.fillStyle = g; c.fillRect(x, yc - w, 2, w * 2);
      }
    }
  }
  const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  return (PAT_TEX[id] = t);
}

/* ---------- Stoffet: dunkanaler, glidelås, lommer og sømmer ---------- */
let CLOTH_TEX = null;
function clothTextures() {
  if (CLOTH_TEX) return CLOTH_TEX;
  const mk = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); draw(c, w, h); const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  // Jakka: overkroppen i venstre del (x 0–320, fronten midt på), ermene til høyre (x 320–512). 512 px høyt = 1 m.
  const jacket = mk(512, 512, (c, w, h) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    // Dunkanaler: lysere midt i hver kanal, mørkere i sømmen
    const baffles = (x0, x1, step) => {
      for (let y = 0; y < h; y += step) {
        const g = c.createLinearGradient(0, y, 0, y + step);
        g.addColorStop(0, 'rgba(0,0,0,0.045)'); g.addColorStop(0.18, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.0)'); g.addColorStop(0.82, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.055)');
        c.fillStyle = g; c.fillRect(x0, y, x1 - x0, step);
        c.fillStyle = 'rgba(0,0,0,0.08)'; c.fillRect(x0, y, x1 - x0, 1.5);
      }
    };
    baffles(0, 320, 42); baffles(320, 512, 36);
    // Fronten ligger på kanten av feltet (x 0 og 320): glidelås med klaff, delt på begge kanter
    c.fillStyle = 'rgba(0,0,0,0.42)'; c.fillRect(0, 0, 1.5, h); c.fillRect(318.5, 0, 1.5, h);
    c.fillStyle = 'rgba(0,0,0,0.16)'; c.fillRect(0, 0, 7, h); c.fillRect(313, 0, 7, h);
    c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(7, 0, 2, h);
    // Lommer foran på hver side, nederst på jakka (rundt 50 grader fra fronten)
    for (const x of [30, 262]) { c.strokeStyle = 'rgba(0,0,0,0.38)'; c.lineWidth = 2; c.strokeRect(x, 362, 30, 58); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x - 2, 358, 34, 7); }
    // Brystlomme på venstre side og sidesømmer under armene
    c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 2; c.strokeRect(22, 222, 24, 28);
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(79, 0, 2, h); c.fillRect(239, 0, 2, h);
    // Sømmen langs ermet (innsiden på det ene, utsiden på det andre)
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(367, 0, 2, h); c.fillRect(463, 0, 2, h);
  });
  // Skallet: samme snitt, men glatt stoff med panelsømmer i stedet for dunkanaler
  const shell = mk(512, 512, (c, w, h) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) { c.fillStyle = `rgba(0,0,0,${0.015 + 0.02 * Math.random()})`; c.fillRect(0, y, w, 1); }
    c.fillStyle = 'rgba(0,0,0,0.42)'; c.fillRect(0, 0, 1.5, h); c.fillRect(318.5, 0, 1.5, h);
    c.fillStyle = 'rgba(0,0,0,0.14)'; c.fillRect(0, 0, 6, h); c.fillRect(314, 0, 6, h);
    // Panelsøm over brystet og ned langs sidene
    c.strokeStyle = 'rgba(0,0,0,0.26)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, 168); c.quadraticCurveTo(80, 150, 160, 160); c.quadraticCurveTo(240, 150, 320, 168); c.stroke();
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(79, 0, 2, h); c.fillRect(239, 0, 2, h);
    // Lommer med glidelås på skrå
    for (const [x, d] of [[30, 1], [290, -1]]) { c.fillStyle = 'rgba(0,0,0,0.4)'; c.save(); c.translate(x, 340); c.rotate(d * 0.5); c.fillRect(-2, 0, 3, 64); c.restore(); }
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(367, 0, 2, h); c.fillRect(463, 0, 2, h);
    // Albuforsterkning
    c.fillStyle = 'rgba(0,0,0,0.08)'; c.fillRect(400, 300, 50, 70);
  });
  // Buksa: én bukselegg rundt (x 0–256, fronten midt på). Sidesøm, lårlomme, knesøm og forsterket kant nederst.
  const pants = mk(256, 512, (c, w, h) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) { c.fillStyle = `rgba(0,0,0,${0.03 + 0.03 * Math.random()})`; c.fillRect(0, y, w, 1); }
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(62, 0, 2, h); c.fillRect(192, 0, 2, h);
    // Lårlommer med klaff på utsiden
    for (const x of [40, 170]) { c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 2; c.strokeRect(x, 150, 46, 64); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x - 2, 146, 50, 14); }
    // Knesøm foran (fronten ligger på kantene) og forsterkning nederst
    c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, 222); c.quadraticCurveTo(14, 226, 28, 236); c.stroke(); c.beginPath(); c.moveTo(256, 222); c.quadraticCurveTo(242, 226, 228, 236); c.stroke();
    c.fillStyle = 'rgba(0,0,0,0.28)'; c.fillRect(0, 470, w, 42);
  });
  // Buffen: striper
  const buff = mk(128, 64, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,0.35)'; for (let x = 0; x < w; x += 16) c.fillRect(x, 0, 6, h); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(0, 26, w, 6); });
  CLOTH_TEX = { jacket, shell, pants, buff, n: clothNormals(), mic: clothMicro() };
  return CLOTH_TEX;
}
// Vevet i stoffet, bakt fra nodetrærne i Blender (tools/skier/materials.py, clothbake.js): små fliser på 4 x 4 cm med normalen
// (R, G) og ruheten (B). Legges oppå normal-kartet under, og ruheten styrer glansen. Slås på når bildene er lastet (MIC_ON).
const MIC_ON = { value: 0 };
function clothMicro() {
  const out = {}, B = typeof CLOTH_BAKE !== 'undefined' ? CLOTH_BAKE : null; let left = 0;
  for (const w of ['ripstop', 'twill', 'knit']) {
    const t = new THREE.Texture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; out[w] = { tex: t, r: B && B[w] ? B[w].r : 0.5 };
    if (!B || !B[w]) continue;
    left++; const im = new Image();
    im.onload = () => { t.image = im; t.needsUpdate = true; if (--left === 0) MIC_ON.value = 1; };
    im.src = B[w].src;
  }
  return out;
}
// Normal map for stoffet, regnet ut fra et høydekart i samme oppsett som fargene (512 px = 1 m):
// dunkanaler som runde puter med søm mellom, folder der kroppen bøyer seg (innsiden av albuen, armhulen, sidene,
// bak kneet og stablet stoff over støvlene, alle på skrå og bølgete, ikke som ringer), ripstop-ruter og litt ujevnhet.
// Lyset regnes per piksel med denne (se clothHook), så putene og foldene fanger sola.
function clothNormals() {
  const rnd = mulberry32(77);
  // Fure (negativ) med en liten rygg på hver side, langs linja a*x + b*y = c (avstand d i piksler)
  const crease = (d, w) => -Math.exp(-(d * d) / (w * w)) + 0.35 * Math.exp(-((Math.abs(d) - w * 1.6) ** 2) / (w * w * 0.8));
  const make = (W, H, hf, K) => {
    const h = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) h[y * W + x] = hf(x, y) + (rnd() - 0.5) * 0.04;
    // Litt utjevning, så det ikke flimrer på avstand
    const s = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let t = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) t += h[Math.min(H - 1, Math.max(0, y + j)) * W + (x + i + W) % W]; s[y * W + x] = t / 9; }
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), im = c.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = s[y * W + (x + 1) % W] - s[y * W + (x - 1 + W) % W], dy = s[Math.min(H - 1, y + 1) * W + x] - s[Math.max(0, y - 1) * W + x];
      // Tangentrom som i three.js: x langs u, y langs v (v går oppover, lerretet nedover)
      let nx = -dx * K, ny = dy * K, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      const o = (y * W + x) * 4; im.data[o] = (nx * 0.5 + 0.5) * 255; im.data[o + 1] = (ny * 0.5 + 0.5) * 255; im.data[o + 2] = (nz * 0.5 + 0.5) * 255; im.data[o + 3] = 255;
    }
    c.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
  };
  const rip = (x, y) => (x % 7 < 1 || y % 7 < 1 ? 0.05 : 0);
  // Folder som er felles for dunjakka og skallet
  const jacketFolds = (x, y) => {
    let f = 0;
    if (x >= 320) {
      // Ermene (begge bruker feltet 320–512, fronten på kantene): V-folder på innsiden av albuen, og skrå folder fra armhula
      const u = (x - 320) / 192, fr = Math.min(u, 1 - u) * 192;
      if (fr < 46) for (let k = -2; k <= 2; k++) { const yc = 322 + k * 9 + (u < 0.5 ? 1 : -1) * fr * 0.45; f += crease(y - yc, 2.4) * 0.5 * (1 - fr / 46); }
      for (const xi of [368, 464]) { const dx = x - xi; if (Math.abs(dx) < 34 && y > 400) for (let k = -1; k <= 1; k++) f += crease((y - 470) + Math.abs(dx) * 0.9 - k * 10, 2.2) * 0.4 * (1 - Math.abs(dx) / 34); }
    } else {
      // Overkroppen: skrå drapering fra armhula ned mot midjen på begge sider, og stoff som stuer seg over kanten
      for (const xs of [80, 240]) { const dx = x - xs; if (Math.abs(dx) < 60 && y > 190 && y < 370) for (let k = 0; k < 3; k++) f += crease((y - 215 - k * 42) - Math.abs(dx) * 0.7, 3) * 0.35 * (1 - Math.abs(dx) / 60) * (1 - (y - 190) / 260); }
      if (y > 440) f += 0.25 * Math.sin(x * 0.11 + Math.sin(x * 0.031) * 2.2) * ((y - 440) / 72);
    }
    return f;
  };
  // Dunjakka: putene er litt bølgete på tvers, så de ikke blir stive ringer
  const jacket = make(512, 512, (x, y) => {
    const step = x < 320 ? 42 : 36, yy = y + 2.6 * Math.sin(x * 0.05 + Math.floor(y / step) * 1.7), fr = ((yy % step) + step) % step / step;
    return 0.55 * Math.pow(Math.sin(Math.PI * fr), 0.55) + rip(x, y) * 0.5 + jacketFolds(x, y);
  }, 5.5);
  const shell = make(512, 512, (x, y) => {
    let h = rip(x, y) + jacketFolds(x, y) * 1.15;
    if (x < 320) h += crease(y - (160 + 18 * Math.cos((x / 320) * Math.PI * 2)), 1.8) * 0.3;
    return h;
  }, 5.5);
  // Buksa (256 × 512, fronten på kantene): folder bak kneet, en myk bule foran, stablet stoff over støvelen, drapering over låret
  const pants = make(256, 512, (x, y) => {
    const u = x / 256, back = 1 - Math.min(1, Math.abs(u - 0.5) / 0.28), front = 1 - Math.min(1, Math.min(u, 1 - u) / 0.22);
    let h = rip(x, y) * 0.6;
    for (let k = -2; k <= 2; k++) { const yc = 244 + k * 8 + 10 * Math.pow((u - 0.5) / 0.28, 2); h += crease(y - yc, 2.2) * 0.5 * Math.max(0, back); }
    h += 0.35 * Math.max(0, front) * Math.exp(-((y - 244) ** 2) / 900);
    if (y > 360) for (let k = 0; k < 9; k++) { const yc = 372 + k * 13 + 5 * Math.sin(u * Math.PI * 2 * 3 + k * 1.3) + 3 * Math.sin(u * Math.PI * 2 * 5 + k); h += crease(y - yc, 2.6) * 0.45 * Math.min(1, (y - 360) / 40); }
    for (let k = 0; k < 3; k++) h += crease((y - 60 - k * 38) - (u < 0.5 ? u : 1 - u) * 120, 3) * 0.18;
    return h;
  }, 5.5);
  return { jacket, shell, pants };
}
// Himmel og snø som speiler seg i brillene og hjelmen
let SKIN_ENV = null;
function skinEnv() {
  if (SKIN_ENV) return SKIN_ENV;
  const face = top => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, 64);
    if (top === 1) { g.addColorStop(0, '#3E7FC4'); g.addColorStop(1, '#6FA6DA'); } else if (top === -1) { g.addColorStop(0, '#E9EEF2'); g.addColorStop(1, '#C9D3DB'); }
    else { g.addColorStop(0, '#4D8ACB'); g.addColorStop(0.45, '#BBD7EE'); g.addColorStop(0.52, '#FFFFFF'); g.addColorStop(0.6, '#E2E8EE'); g.addColorStop(1, '#AEB9C3'); }
    c.fillStyle = g; c.fillRect(0, 0, 64, 64); return cv; };
  SKIN_ENV = new THREE.CubeTexture([face(0), face(0), face(1), face(-1), face(0), face(0)]); SKIN_ENV.needsUpdate = true;
  return SKIN_ENV;
}

/* ---------- Geometrien ---------- */
// Ringer langs et lem i hvilestillingen. Hver ring: senter, radius på tvers (rx) og på langs (rz), vekter mot beina,
// hvor løs stoffet er, materialet og v (meter langs stoffet). u går rundt, fronten midt på.
// Per punkt rundt ringen kan en ring også ha: f(a) som ganger radien (folder i stoffet), wf(a, sx, cz) som gir egne
// vekter (så forsiden av jakka kan følge lårene, og armhulen kroppen), ao(a, sx, cz) som er innbakt skygge (0–1), og
// dy(a, sx, cz) som hever eller senker punktet (en ring som skrår, som buffen som går høyere bak i nakken).
function bodyGeometry(O) {
  const pos = [], nor = [], uv = [], sIdx = [], sW = [], loose = [], col = [], byMat = [[], [], [], [], []];
  const _n = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
  const piece = (rings, sides, u0, u1) => {
    const base = pos.length / 3, nR = rings.length, W1 = sides + 1;
    for (let j = 0; j < nR; j++) {
      const R = rings[j];
      for (let k = 0; k <= sides; k++) {
        const a = ((k % sides) / sides) * TAU, sx = Math.sin(a), cz = Math.cos(a), f = R.f ? R.f(a, sx, cz) : 1;
        pos.push(R.c[0] + sx * R.rx * f, R.c[1] + (R.dy ? R.dy(a, sx, cz) : 0), R.c[2] + cz * R.rz * f);
        uv.push(u0 + (u1 - u0) * (k / sides), R.v);
        let bw = (R.wf && R.wf(a, sx, cz)) || R.w;
        bw = bw.filter(q => q[1] > 1e-4).sort((p, q) => q[1] - p[1]).slice(0, 4); while (bw.length < 4) bw.push([0, 0]);
        const tot = bw.reduce((t, q) => t + q[1], 0) || 1;
        for (const [bi, w] of bw) { sIdx.push(bi); sW.push(w / tot); }
        loose.push(R.loose || 0);
        // Innbakt skygge: kroker og dalene i foldene er mørkere
        const c = clamp((R.ao ? R.ao(a, sx, cz) : 1) * (f < 1 ? 1 - (1 - f) * 1.7 : 1 + (f - 1) * 0.5), 0.35, 1.06);
        col.push(c, c, c);
      }
    }
    // Normalene fra rutenettet (naboene rundt ringen og langs lemmet), så foldene fanger lyset
    const P = (j, k) => { const o = (base + clamp(j, 0, nR - 1) * W1 + ((k % sides) + sides) % sides) * 3; return _n.set(pos[o], pos[o + 1], pos[o + 2]); };
    for (let j = 0; j < nR; j++) for (let k = 0; k <= sides; k++) {
      _a.copy(P(j, k + 1)).sub(P(j, k - 1));
      let j0 = j - 1, j1 = j + 1;
      // To ringer på samme sted (kanten på jakka): se forbi den ene
      if (j1 < nR && Math.abs(rings[j1].c[1] - rings[j].c[1]) < 1e-6 && rings[j1].c[1] === rings[j].c[1] && j0 >= 0) j1 = j;
      else if (j0 >= 0 && rings[j0].c[1] === rings[j].c[1] && j1 < nR) j0 = j;
      _b.copy(P(j1, k)).sub(P(j0, k));
      const R = rings[j], o = (base + j * W1 + k) * 3;
      _n.crossVectors(_a, _b);
      if (_n.lengthSq() < 1e-14) _n.set(pos[o] - R.c[0], 0, pos[o + 2] - R.c[2]);
      _n.normalize();
      // Alltid utover fra midten av ringen
      if (_n.x * (pos[o] - R.c[0]) + _n.z * (pos[o + 2] - R.c[2]) < 0 && Math.abs(_n.y) < 0.98) _n.negate();
      else if (Math.abs(_n.y) >= 0.98 && R.capUp != null && Math.sign(_n.y) !== R.capUp) _n.negate();
      nor.push(_n.x, _n.y, _n.z);
    }
    for (let j = 0; j < nR - 1; j++) {
      const m = rings[j].mat, L = byMat[m];
      for (let k = 0; k < sides; k++) {
        const a = base + j * W1 + k, b = a + W1;
        // Ringene går oppover eller nedover; vendingen holder framsiden ut
        if (rings[j + 1].c[1] > rings[j].c[1]) L.push(a, a + 1, b, a + 1, b + 1, b); else L.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  };
  const puff = (d, amp, step) => 1 + amp * Math.pow(Math.sin(Math.PI * d / step), 2);
  const bell = (x, w) => 1 - smooth(0, w, Math.abs(x));
  // Overkroppen: fra setet i buksa opp til kragen. Jakka er lang og faller rett ned, med en kant som stikker ut over buksa.
  {
    // En kropp er bredere enn den er dyp. Skuldrene skrår ned fra halsen (kappemuskelen), og ermene sitter utenpå.
    // [høyde over hofta, halv bredde, halv dybde]
    const P = REST.P, rings = [], hipW = 0.2, hipD = 0.15, seat0 = -0.27;
    // Skuldrene på jakka er runde og går ut over toppen av ermene, så ermet glir inn under skulderen
    const prof = [[O.hem, 0.203, 0.163], [O.hem + 0.035, 0.208, 0.168], [0.0, 0.204, 0.16], [0.13, 0.196, 0.15], [0.3, 0.21, 0.156], [0.42, 0.222, 0.152], [0.47, 0.228, 0.142],
      [0.515, 0.205, 0.126], [0.55, 0.16, 0.108], [0.58, 0.108, 0.094], [0.62, 0.082, 0.086], [0.655, 0.078, 0.084], [0.665, 0.066, 0.074]];
    const rAt = y => {
      // Under jakka: setet i buksa, avrundet nederst
      if (y < O.hem) { const t = Math.sqrt(clamp((y - seat0) / (O.hem - seat0), 0, 1)); return [hipW * t, hipD * t]; }
      for (let k = 0; k < prof.length - 1; k++) if (y <= prof[k + 1][0]) { const t = smooth(0, 1, (y - prof[k][0]) / (prof[k + 1][0] - prof[k][0])); return [lerp(prof[k][1], prof[k + 1][1], t), lerp(prof[k][2], prof[k + 1][2], t)]; }
      return [0.06, 0.06]; };
    const ys = []; for (let y = seat0 + 0.004; y <= 0.665 + 1e-6; y += 0.012) ys.push(+y.toFixed(4));
    // Kanten: to ringer på samme høyde, buksa innenfor og jakka utenfor
    const hemI = ys.findIndex(y => y >= O.hem); ys.splice(hemI, 0, O.hem, O.hem);
    ys.forEach((y, j) => {
      const jacket = y > O.hem || (y === O.hem && ys[j - 1] === O.hem), coll = y > 0.565;
      let [rx, rz] = y === O.hem && !jacket ? [hipW, hipD] : rAt(y);
      if (jacket && !coll && y > O.hem + 0.02 && y < 0.5) { const pf = puff(y - O.hem, O.puff, O.baffle); rx *= pf; rz *= pf; }
      // Smalere eller rundere jakke, men aldri innenfor buksa ved kanten
      if (jacket && O.girth && O.girth !== 1) { const g = 1 + (O.girth - 1) * smooth(O.hem + 0.06, 0.2, y) * (1 - smooth(0.46, 0.56, y)); rx *= g; rz *= g; }
      const wc = smooth(0.1, 0.42, y), band = jacket && y > O.band[0] && y < O.band[1];
      // Nederst følger forsiden lårene: jakka skyves opp og legger seg over fanget når knærne løftes, i stedet for at
      // lårene stikker gjennom. Setet i buksa følger lårene hele veien rundt.
      const low = 1 - smooth(O.hem - 0.02, 0.06, y);
      rings.push({ c: [P.x, P.y + y, P.z], rx, rz, w: [[BI.pelvis, 1 - wc], [BI.chest, wc]], v: 0.25 + y * 0.9, mat: !jacket ? 2 : band ? 1 : 0,
        wf: low > 0.01 ? (a, sx, cz) => {
          const lift = low * (jacket ? 0.58 * smooth(-0.2, 0.75, cz) : 0.5 * (0.6 + 0.4 * smooth(-0.5, 0.5, cz))), l0 = smooth(-0.3, 0.3, sx);
          return [[BI.pelvis, (1 - wc) * (1 - lift)], [BI.chest, wc * (1 - lift)], [BI.thigh0, lift * l0], [BI.thigh1, lift * (1 - l0)]];
        } : null,
        // Under armene, innenfor kanten og setet under jakka ligger i skygge
        ao: (a, sx, cz) => (!jacket ? 0.62 : 1) * (1 - 0.3 * smooth(0.72, 1, Math.abs(sx)) * bell(y - 0.4, 0.16)) * (jacket && y < O.hem + 0.012 ? 0.8 : 1) * (coll ? 0.92 : 1),
        // Jakka henger litt ujevnt: svake folder på skrå over magen og ryggen
        f: jacket && !coll ? a => 1 + 0.012 * Math.sin(2 * a + y * 11) * bell(y - 0.12, 0.2) : null,
        loose: jacket ? 0.9 * (1 - smooth(O.hem, O.hem + 0.2, y)) : 0.15 * (1 - smooth(seat0, -0.1, y)) });
    });
    piece(rings, 32, 0, 320 / 512);
  }
  // Hetta ligger flatt nedover ryggen bak kragen
  if (O.hood) {
    const C = REST.C, rings = [];
    for (let k = 0; k <= 12; k++) { const t = k / 12, y = 0.025 - t * 0.19, sn = Math.sin(Math.PI * Math.min(1, t * 1.02 + 0.03));
      rings.push({ c: [C.x, C.y + y, C.z - 0.104 - 0.012 * sn], rx: 0.02 + 0.094 * Math.pow(sn, 0.7), rz: 0.01 + 0.026 * sn, w: [[BI.chest, 1]], v: 0.1 + t * 0.2, mat: 0, loose: 0.5 * t,
        ao: (a, sx, cz) => 0.82 + 0.18 * smooth(-0.4, 0.2, -cz) }); }
    piece(rings, 16, 0, 320 / 512);
  }
  // Ermene: en rund skulder (en kule rundt skulderleddet, så den ser lik ut uansett hvor armen peker), og så ermet ned til
  // mansjetten. Dunkanaler, et felt i stripefargen, folder i albuen og mot mansjetten.
  for (const i of [0, 1]) {
    const S = REST['S' + i], s = i ? -1 : 1, rings = [], len = 0.6, R0 = O.sleeveR, eb = 0.3;
    const ring = (d, r) => {
      const cuff = d > len - 0.07, we = bell(d - eb, 0.075), up = d < eb;
      const band = (d > O.sleeveBand[0] && d < O.sleeveBand[1]) || cuff;
      const pit = 1 - smooth(-0.02, 0.11, d), fa = smooth(0.36, 0.48, d) * (1 - smooth(len - 0.09, len - 0.06, d));
      rings.push({ c: [S.x, S.y - d, S.z], rx: r, rz: r, v: 0.1 + d * 0.9, mat: band ? 1 : 0, loose: 0.55 * smooth(0.04, 0.3, d) * (cuff ? 0.6 : 1),
        w: [[BI['upper' + i], up ? 1 - we : 0], [BI['elbow' + i], we], [BI['fore' + i], up ? 0 : 1 - we]],
        // Skulderen og innsiden av ermet øverst (armhulen) holder seg delvis til kroppen: 60 % øverst på skulderen, ned til 0
        // 8 cm ned på armen. Da bøyer skulderen seg som en deltamuskel i stedet for å snu rundt som et kuleledd.
        wf: pit > 0.01 || d < 0.08 ? (a, sx) => {
          const cap = 0.6 * (1 - smooth(-0.09, 0.08, d));
          const wc = Math.max(0.55 * pit * Math.max(0, -s * sx), cap);
          return [[BI['upper' + i], (up ? 1 - we : 0) * (1 - wc)], [BI['elbow' + i], we * (1 - wc)], [BI.chest, wc]];
        } : null,
        // Folder: tverrfolder på innsiden av albuen, og stoff som stuer seg mot mansjetten
        f: d > 0.02 ? (a, sx, cz) => 1 - 0.075 * bell(d - eb, 0.055) * Math.max(0, cz) * (0.55 + 0.45 * Math.sin(d * TAU / 0.027)) + 0.028 * fa * Math.sin(d * TAU / 0.046 + 1.3 * Math.sin(2 * a + i)) : null,
        ao: (a, sx, cz) => 1 - 0.36 * Math.max(0, -s * sx) * (1 - smooth(0.0, 0.2, d)) - 0.14 * bell(d - eb, 0.05) * Math.max(0, cz) });
    };
    // Skulderhetta er flatere enn en halvkule (ikke 0,95 men 0,7 av radien ut over leddet), så skulderen ikke står ut som en ball
    // Lukket på toppen (første ring er et punkt), så det aldri blir et hull i skulderen
    for (let q = 0; q <= 6; q++) { const ph = (q / 7) * Math.PI / 2; ring(-R0 * 0.45 * Math.cos(ph), Math.max(R0 * 0.004, R0 * Math.sin(ph))); }
    for (let d = 0; d <= len - 0.02 + 1e-6; d += 0.0125) {
      const t = d / len, r0 = lerp(R0, R0 * 0.8, smooth(0.12, 0.95, t)), cuff = d > len - 0.07;
      let r = cuff ? R0 * 0.78 : r0 * puff(d, O.puff * 0.8, O.baffle * 0.82);
      if (d > len - 0.035) r = lerp(R0 * 0.78, 0.05, smooth(len - 0.035, len - 0.02, d));
      ring(d, r);
    }
    piece(rings, 18, 320 / 512, 1);
  }
  // Buksene: vide og rette (baggy), fra hofta inne i overkroppen ned over støvelen. Kneet holder volumet når det bøyes,
  // stoffet har folder bak kneet, henger i myke folder over låret og stuer seg i ringer over støvelen.
  for (const i of [0, 1]) {
    const H = REST['H' + i], s = i ? -1 : 1, rings = [], len = 0.99, kn = 0.46;
    for (let d = -0.04; d <= len + 1e-6; d += 0.0135) {
      const t = d / len;
      let r = d < kn ? lerp(O.legR, O.kneeR, smooth(0, kn, d)) : lerp(O.kneeR, O.flare, smooth(kn, 0.93, d));
      if (d > len - 0.03) r = lerp(O.flare, O.flare * 0.8, smooth(len - 0.03, len, d));
      const wk = bell(d - kn, 0.095), up = d < kn, wp0 = 0.6 * (1 - smooth(-0.04, 0.1, d)), kb = bell(d - kn, 0.07);
      const st = smooth(0.58, 0.74, d) * (1 - smooth(len - 0.05, len - 0.01, d)), dr = smooth(0.06, 0.16, d) * (1 - smooth(0.34, 0.44, d));
      rings.push({ c: [H.x + s * 0.006 * Math.sin(Math.PI * t), H.y - d, H.z], rx: r, rz: r * 1.05, v: 0.96 - d * 0.95, mat: 2, loose: 0.45 * smooth(0.55, 0.95, d) + 0.08,
        w: [[BI['thigh' + i], up ? 1 - wk : 0], [BI['knee' + i], wk], [BI['shin' + i], up ? 0 : 1 - wk]],
        wf: wp0 > 0.01 ? (a, sx) => { const wp = wp0 * (0.75 + 0.25 * Math.max(0, -s * sx)); return [[BI['thigh' + i], (1 - wk) * (1 - wp)], [BI['knee' + i], wk * (1 - wp)], [BI.pelvis, wp]]; } : null,
        // Foldene går på skrå (fasen skifter rundt leggen), så det blir myke draperinger og ikke ringer som på et trekkspill
        f: (a, sx, cz) => 1 + 0.016 * dr * Math.sin(3 * a + d * 16 + i * 2) - 0.055 * kb * Math.max(0, -cz) * (0.5 + 0.5 * Math.sin(d * TAU / 0.038 + 1.2 * sx)) + 0.025 * kb * Math.max(0, cz)
          + 0.024 * st * Math.sin(d * TAU / 0.085 + 2.4 * Math.sin(a + i * 1.7) + 0.8 * Math.sin(3 * a)),
        ao: (a, sx, cz) => (1 - 0.42 * (1 - smooth(0.0, 0.15, d))) * (1 - 0.26 * Math.max(0, -s * sx) * (1 - smooth(0.1, 0.42, d))) * (1 - 0.2 * kb * Math.max(0, -cz)) });
    }
    piece(rings, 22, 0, 1);
  }
  // Halsen med buffen: fra innenfor kragen opp til haka. Nederst følger den brystet og øverst hodet, så hodet aldri
  // svever løst over kroppen når det snur eller nikker.
  {
    const P = REST.P, rings = [];
    for (const [y, rx, rz, wh] of [[0.6, 0.062, 0.066, 0], [0.622, 0.06, 0.065, 0.3], [0.64, 0.059, 0.066, 0.75], [0.654, 0.066, 0.072, 1], [0.662, 0.068, 0.074, 1], [0.666, 0.064, 0.069, 1]])
      rings.push({ c: [0, P.y + y, P.z + lerp(0.006, 0.014, wh)], rx, rz, w: [[BI.chest, 1 - wh], [BI.head, wh]], v: (y - 0.6) / 0.33, mat: 4, loose: 0,
        f: a => 1 + 0.02 * Math.sin(5 * a + y * 60), ao: () => 0.72 + 0.28 * smooth(0.6, 0.66, y),
        // Bak går buffen opp til kanten av hjelmen, så nakken aldri er bar
        dy: (a, sx, cz) => 0.046 * wh * smooth(-0.55, 0.75, -cz) });
    piece(rings, 20, 0, 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(sIdx, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sW, 4));
  g.setAttribute('aLoose', new THREE.Float32BufferAttribute(loose, 1));
  const idx = []; let start = 0;
  for (let m = 0; m < byMat.length; m++) { if (byMat[m].length) { g.addGroup(start, byMat[m].length, m); idx.push(...byMat[m]); start += byMat[m].length; } }
  g.setIndex(idx);
  return g;
}

/* ---------- Hodet ---------- */
// Hjelm som går ned over ørene og nakken, store briller med speilglass og bånd rundt hjelmen, og ansiktet under:
// nese, kinn og hake i hudfargen. Buffen rundt halsen er en del av kroppen (se bodyGeometry).
function buildHead(mats) {
  const g = new THREE.Group(), add = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); g.add(m); return m; };
  const dark = new THREE.MeshLambertMaterial({ color: 0x14181C, side: THREE.DoubleSide });
  // Ansiktet: litt smalere enn det er høyt, med nese og hake
  const face = add(new THREE.Mesh(new THREE.SphereGeometry(1, 22, 16), mats.skin), 0, -0.05, 0.026); face.scale.set(0.075, 0.093, 0.077);
  const nose = add(new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mats.skin), 0, -0.06, 0.097); nose.scale.set(0.013, 0.021, 0.018);
  const chin = add(new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mats.skin), 0, -0.118, 0.068); chin.scale.set(0.034, 0.024, 0.03);
  // Hjelmen og brillene fra Blender (skierhead.js), hvis de finnes. Ellers de enkle formene under.
  const HB = typeof SKIER_HEAD !== 'undefined' ? SKIER_HEAD : null;
  // Hjelmen: skallet over toppen ned til brynene, og lenger ned over ørene og bakhodet
  const R = 0.122, hs = m => { m.scale.set(1, 1, 1.12); return m; };
  if (!HB) {
  mats.helm.side = THREE.DoubleSide;
  hs(add(new THREE.Mesh(new THREE.SphereGeometry(R, 30, 12, 0, TAU, 0, Math.PI * 0.47), mats.helm)));
  hs(add(new THREE.Mesh(new THREE.SphereGeometry(R, 26, 8, Math.PI / 2 + 0.98, TAU - 1.96, Math.PI * 0.46, Math.PI * 0.27), mats.helm)));
  // En mørk list rundt kanten foran, som skyggen under hjelmkanten
  hs(add(new THREE.Mesh(new THREE.SphereGeometry(R * 0.985, 22, 2, Math.PI / 2 - 1.0, 2.0, Math.PI * 0.455, Math.PI * 0.035), dark))).userData.noShadow = true;
  // Luftespalter som ligger nedfelt i skallet (tre buer over toppen)
  for (const x of [-0.042, 0, 0.042]) {
    const rr = Math.sqrt(R * R - x * x) + 0.0008, tg = new THREE.TorusGeometry(rr, 0.0036, 4, 10, 0.62); tg.rotateZ(Math.PI / 2 - 0.31 + 0.25);
    const v = hs(add(new THREE.Mesh(tg, dark), x, 0, 0)); v.rotation.y = -Math.PI / 2; v.userData.noShadow = true;
  }
  // Brillene: stort glass som bøyer seg rundt ansiktet, en mørk ramme bak og båndet rundt hjelmen
  mats.goggle.side = THREE.DoubleSide;
  const lens = add(new THREE.Mesh(new THREE.SphereGeometry(0.113, 22, 8, Math.PI / 2 - 1.08, 2.16, 1.32, 0.72), mats.goggle), 0, -0.012, -0.004); lens.scale.set(1, 1, 1.1);
  const frame = add(new THREE.Mesh(new THREE.SphereGeometry(0.1105, 22, 8, Math.PI / 2 - 1.17, 2.34, 1.23, 0.9), dark), 0, -0.012, -0.004); frame.scale.set(1, 1, 1.1); frame.userData.noShadow = true;
  const strapMat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); strapMat.color = mats.band.color;
  hs(add(new THREE.Mesh(new THREE.CylinderGeometry(0.1255, 0.1255, 0.034, 28, 1, true, 1.02, TAU - 2.04), strapMat), 0, -0.012, 0));
  }
  // Hjelmen litt blank, brillene speiler himmelen og snøen
  const env = skinEnv();
  mats.helm.envMap = env; mats.helm.combine = THREE.MixOperation; mats.helm.reflectivity = 0.16; mats.helm.needsUpdate = true;
  mats.goggle.envMap = env; mats.goggle.combine = THREE.MixOperation; mats.goggle.reflectivity = 0.5; mats.goggle.needsUpdate = true;
  // Buffen er trukket opp over haka og munnen, som freeskiere har den (den møter buffen rundt halsen)
  const buffMat = new THREE.MeshLambertMaterial({ map: clothTextures().buff, side: THREE.DoubleSide }); buffMat.color = mats.band.color; dustHook(buffMat);
  const mask = add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.074, 0.078, 22, 1, true, -1.75, 3.5), buffMat), 0, -0.11, 0.03); mask.scale.set(1, 1, 1.14);
  // Tolv småbiter blir fem (én per materiale): færre tegnekall for hvert hode
  mergeByMaterial(g);
  // Delene fra Blender har bakt skygge (fargene per hjørne), så de legges til etter sammenslåingen. Materialene deler farge
  // med de vanlige, så skiløper-editoren virker som før.
  if (HB) {
    const hm = new THREE.MeshLambertMaterial({ vertexColors: true, envMap: env, combine: THREE.MixOperation, reflectivity: 0.16 }); hm.color = mats.helm.color; dustHook(hm);
    const dk = new THREE.MeshLambertMaterial({ color: 0x14181C, vertexColors: true });
    const st = new THREE.MeshLambertMaterial({ vertexColors: true }); st.color = mats.band.color;
    const MAT = { helm: hm, dark: dk, band: st, goggle: mats.goggle };
    for (const P of HB) {
      const raw = atob(P.b64), u8 = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u8[i] = raw.charCodeAt(i);
      const n = P.n, al = x => (x + 3) & ~3, B = u8.buffer; let o = 0;
      const pos = new Float32Array(B, o, n * 3); o += n * 12; const nr = new Int8Array(B, o, n * 3); o += al(n * 3); const cq = new Uint8Array(B, o, n); o += al(n);
      const idx = new Uint16Array(B, o, P.m), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
      for (let i = 0; i < n * 3; i++) nor[i] = nr[i] / 127;
      for (let i = 0; i < n; i++) col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = cq[i] / 255;
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(Float32Array.from(pos), 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(new THREE.BufferAttribute(Uint16Array.from(idx), 1)); geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, MAT[P.mat] || dk); if (P.mat === 'dark' || P.mat === 'goggle') m.userData.noShadow = true; g.add(m);
    }
  }
  return g;
}

/* ---------- Stoffet i shaderen: blafring, sviing og kantlys ---------- */
// Snø på klærne: etter fall og i pudder fester snøen seg på oversida av jakka, buksa, hjelmen og vottene,
// i flekker, og faller av igjen etter hvert (DUST_U settes av people.js)
const DUST_U = { value: 0 };
const DUST_VS = 'vDust = uDust * smoothstep( 0.25, 0.85, inverseTransformDirection( normalize( transformedNormal ), viewMatrix ).y ) * smoothstep( 0.2, 0.62, fract( sin( dot( floor( transformed * 18.0 ), vec3( 12.9898, 78.233, 37.719 ) ) ) * 43758.5453 ) );';
const DUST_FS = 'diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.93, 0.95, 0.98 ), clamp( vDust, 0.0, 0.7 ) );';
function dustHook(m) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uDust = DUST_U;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uDust; varying float vDust;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n' + DUST_VS);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDust;').replace('#include <color_fragment>', '#include <color_fragment>\n' + DUST_FS);
  };
  m.customProgramCacheKey = () => 'dust'; m.needsUpdate = true;
}
// Stoffet beholder Lambert (så skyggemasken med de to kaskadene og fjellskyggen virker), men lyset fra sola regnes på nytt
// per piksel med normal map: sollyset skaleres med forholdet mellom N·L for den nye og den glatte normalen (0,55–1,5),
// og det kommer et bredt Blinn-Phong-høylys som på nylon. Normalen fra kartet regnes uten tangenter, fra deriverte.
const CLOTH_FS = `
uniform sampler2D uNrm; uniform float uNrmK; uniform float uSpec; uniform float uShin; uniform vec3 uSunDir;
uniform sampler2D uMic; uniform vec2 uMicRep; uniform float uMicK; uniform float uMicR; uniform float uMicOn;
varying vec3 vNrmV; varying vec3 vViewP;
vec3 clothPerturb( vec3 eye, vec3 N, vec3 mapN, vec2 uv ) {
  vec3 q0 = dFdx( eye ), q1 = dFdy( eye ); vec2 st0 = dFdx( uv ), st1 = dFdy( uv );
  vec3 q1p = cross( q1, N ), q0p = cross( N, q0 ), T = q1p * st0.x + q0p * st1.x, B = q1p * st0.y + q0p * st1.y;
  float det = max( dot( T, T ), dot( B, B ) ), sc = det == 0.0 ? 0.0 : inversesqrt( det );
  return normalize( T * ( mapN.x * sc ) + B * ( mapN.y * sc ) + N * mapN.z );
}`;
const CLOTH_LIGHT = `vec3 clothSpec = vec3( 0.0 );
#ifdef USE_MAP
if ( uNrmK + uMicK * uMicOn > 0.0 ) {
  vec3 nV = normalize( vNrmV ) * ( gl_FrontFacing ? 1.0 : -1.0 );
  vec3 mapN = texture2D( uNrm, vUv ).xyz * 2.0 - 1.0; mapN.xy *= uNrmK;
  vec3 mic = texture2D( uMic, vUv * uMicRep ).xyz; mapN.xy += ( mic.xy * 2.0 - 1.0 ) * ( uMicK * uMicOn );
  float micS = mix( 1.0, ( 1.0 - mic.z ) / max( 1.0 - uMicR, 0.05 ), uMicOn );
  vec3 nP = clothPerturb( -vViewP, nV, mapN, vUv ), Lv = normalize( ( viewMatrix * vec4( uSunDir, 0.0 ) ).xyz ), Vv = normalize( vViewP );
  float d0 = dot( nV, Lv ), d1 = dot( nP, Lv );
  vec3 E = reflectedLight.directDiffuse / max( diffuseColor.rgb * RECIPROCAL_PI, vec3( 0.004 ) );
  reflectedLight.directDiffuse *= d0 > 0.08 ? clamp( max( d1, 0.0 ) / d0, 0.55, 1.5 ) : 1.0;
  reflectedLight.indirectDiffuse *= 0.8 + 0.2 * clamp( mapN.z, 0.0, 1.0 );
  clothSpec = E * RECIPROCAL_PI * uSpec * micS * pow( max( dot( nP, normalize( Lv + Vv ) ), 0.0 ), uShin ) * step( 0.0, d1 );
}
#endif
vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
outgoingLight += clothSpec;`;
function clothHook(sh, CU, PU, NU) {
  litHook(sh);
  Object.assign(sh.uniforms, CU); sh.uniforms.uDust = DUST_U;
  if (NU) Object.assign(sh.uniforms, NU, { uSunDir: U.uSunDir });
  if (PU) {
    // Mønsteret i aksentfargen legges oppå stoffet: sømmer og dunkanaler blir med, og skyggene kommer etterpå
    Object.assign(sh.uniforms, PU);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uPat; uniform float uPatOn; uniform vec3 uPatCol;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n#ifdef USE_MAP\n{ float pm = texture2D( uPat, vUv ).r * uPatOn; diffuseColor.rgb = mix( diffuseColor.rgb, uPatCol * texelColor.rgb, pm ); }\n#endif');
  }
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLoose; uniform vec3 uAir; uniform float uRip; uniform float uTime; uniform vec3 uBounce; varying float vRim; uniform float uDust; varying float vDust;')
    .replace('#include <skinning_vertex>', `#include <skinning_vertex>
    { float ph = uTime * 17.0 + transformed.y * 19.0 + transformed.x * 13.0 + transformed.z * 9.0;
      transformed += aLoose * ( uAir * ( 0.7 + 0.3 * sin( ph ) ) + vec3( sin( ph * 1.31 ), sin( ph * 0.77 ) * 0.5, cos( ph * 1.07 ) ) * uRip + uBounce ); }`)
    .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvRim = 1.0 - abs( dot( normalize( transformedNormal ), normalize( -mvPosition.xyz ) ) );\n' + DUST_VS + (NU ? '\nvNrmV = normalize( transformedNormal ); vViewP = -mvPosition.xyz;' : ''));
  if (NU) {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNrmV; varying vec3 vViewP;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + CLOTH_FS)
      .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', CLOTH_LIGHT);
  }
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRim; uniform float uSheen; varying float vDust;').replace('#include <color_fragment>', '#include <color_fragment>\n' + DUST_FS)
    .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'outgoingLight += ( reflectedLight.indirectDiffuse * 1.4 + reflectedLight.directDiffuse * 0.5 ) * uSheen * pow( vRim, 2.2 );\ngl_FragColor = vec4( outgoingLight, diffuseColor.a );');
}

/* ---------- Bygg kroppen på en skiløper ---------- */
// Samme snitt deler geometri, så det er billig å bytte klær
const OUTFIT_GEO = {};
const outfitGeo = id => OUTFIT_GEO[id] || (OUTFIT_GEO[id] = OUTFITS[id].mesh ? meshGeometry(SKIER_MESH) : bodyGeometry(OUTFITS[id]));
// Den ferdige kroppen fra Blender: pakkes ut fra base64 til de samme attributtene som bodyGeometry lager
function meshGeometry(M) {
  const raw = atob(M.b64), u8 = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u8[i] = raw.charCodeAt(i);
  const n = M.n, al = x => (x + 3) & ~3, B = u8.buffer; let o = 0;
  const pos = new Float32Array(B, o, n * 3); o += n * 12;
  const nr = new Int8Array(B, o, n * 3); o += al(n * 3);
  const uq = new Uint16Array(B, o, n * 2); o += al(n * 4);
  const cq = new Uint8Array(B, o, n); o += al(n);
  const lq = new Uint8Array(B, o, n); o += al(n);
  const si = new Uint8Array(B, o, n * 4); o += n * 4;
  const sw = new Uint8Array(B, o, n * 4); o += n * 4;
  const idx = M.i32 ? new Uint32Array(B, o, M.m) : new Uint16Array(B, o, M.m);
  const [u0, us] = M.uvs, nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), lo = new Float32Array(n), sk = new Uint16Array(n * 4), skw = new Float32Array(n * 4);
  for (let i = 0; i < n * 3; i++) nor[i] = nr[i] / 127;
  for (let i = 0; i < n * 2; i++) uv[i] = u0 + uq[i] / 65535 * us;
  for (let i = 0; i < n; i++) { const c = cq[i] / 255; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = c; lo[i] = lq[i] / 255; }
  for (let i = 0; i < n * 4; i++) { sk[i] = si[i]; skw[i] = sw[i] / 255; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(Float32Array.from(pos), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(sk, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skw, 4)); g.setAttribute('aLoose', new THREE.Float32BufferAttribute(lo, 1));
  g.setIndex(new THREE.BufferAttribute(M.i32 ? Uint32Array.from(idx) : Uint16Array.from(idx), 1));
  for (const [s, c, m] of M.groups) g.addGroup(s, c, m);
  // Korrigerende shape keys fra Blender (knær, hofter, albuer, skuldre): forskyvninger i hvilestilling, i 0,1 mm
  if (M.morph && M.morph.length) {
    o += al(M.m * (M.i32 ? 4 : 2)); const L = [];
    for (let t = 0; t < M.morph.length; t++) { const q = new Int16Array(B, o, n * 3), f = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) f[i] = q[i] / 10000; L.push(new THREE.Float32BufferAttribute(f, 3)); o += al(n * 6); }
    g.morphAttributes.position = L; g.morphTargetsRelative = true; g.userData.morph = M.morph;
  }
  return g;
}
// Hvor mye av hver korrigering: etter vinkelen i leddet. Kne og albue: bøyen. Hofte: bare framover (ikke spagat sidelengs).
// Skulder: hvor nær armen er å henge rett ned (modellen er laget med armene 40° ut, og der trengs ingen korrigering).
const _mY0 = new THREE.Vector3(), _mY1 = new THREE.Vector3(), _mZ = new THREE.Vector3();
const yOf = (b, out) => out.set(0, 1, 0).applyQuaternion(b.quaternion), zOf = (b, out) => out.set(0, 0, 1).applyQuaternion(b.quaternion);
function morphInfluence(m, B) {
  const i = m.i, at = m.deg * DEG;
  if (m.kind === 'knee' || m.kind === 'elbow') {
    const a = m.kind === 'knee' ? ['thigh', 'shin'] : ['upper', 'fore'];
    yOf(B[BI[a[0] + i]], _mY0); yOf(B[BI[a[1] + i]], _mY1);
    return clamp(Math.acos(clamp(_mY0.dot(_mY1), -1, 1)) / at, 0, 1);
  }
  if (m.kind === 'hip') {
    yOf(B[BI.pelvis], _mY0); zOf(B[BI.pelvis], _mZ); yOf(B[BI['thigh' + i]], _mY1);
    return clamp(Math.atan2(_mY1.dot(_mZ), -_mY1.dot(_mY0)) / at, 0, 1);
  }
  // Skulderen: bare når armen går ned langs siden (i planet foran/bak brystet). En arm som er framme eller bak, får ingen.
  yOf(B[BI.chest], _mY0); zOf(B[BI.chest], _mZ); yOf(B[BI['upper' + i]], _mY1);
  const fz = Math.abs(_mY1.dot(_mZ)), dn = -_mY1.dot(_mY0), sx = Math.sqrt(Math.max(0, 1 - fz * fz - dn * dn));
  const a = Math.atan2(sx, dn), a0 = 40 * DEG;
  return clamp((a0 - a) / (a0 - at), 0, 1) * (1 - smooth(0.25, 0.6, fz));
}
// Hvilestillingen til skjelettet for en kropp modellert i en annen stilling (A-stilling): samme regler som syncSkin bruker
// for beina (Y langs lemmet, X = Y × fram, så bøyeplanet er det samme), så bevegelsene styrer den akkurat som den gamle.
let MESH_INV = null;
function meshBindInverses(R) {
  if (MESH_INV) return MESH_INV;
  const V = a => new THREE.Vector3(a[0], a[1], a[2]), Zf = new THREE.Vector3(0, 0, 1), ex = new THREE.Vector3(1, 0, 0), up = new THREE.Vector3(0, 1, 0), M = {};
  const mk = (o, X, Y) => new THREE.Matrix4().makeBasis(X, Y, new THREE.Vector3().crossVectors(X, Y).normalize()).setPosition(o);
  const limb = (a, b, c, k0, k1, kh) => {
    const Y0 = V(b).sub(V(a)).normalize(), X0 = new THREE.Vector3().crossVectors(Y0, Zf); X0.addScaledVector(Y0, -X0.dot(Y0)).normalize();
    const Y1 = V(c).sub(V(b)).normalize(), X1 = X0.clone().addScaledVector(Y1, -X0.dot(Y1)).normalize();
    M[k0] = mk(V(a), X0, Y0); M[k1] = mk(V(b), X1, Y1);
    const q0 = new THREE.Quaternion().setFromRotationMatrix(M[k0]), q1 = new THREE.Quaternion().setFromRotationMatrix(M[k1]);
    M[kh] = new THREE.Matrix4().compose(V(b), q0.clone().slerp(q1, 0.5), new THREE.Vector3(1, 1, 1));
  };
  M.pelvis = mk(V(R.P), ex, up); M.chest = mk(V(R.C), ex, up); M.head = mk(V(R.Hd), ex, up);
  for (const i of [0, 1]) { limb(R['H' + i], R['K' + i], R['A' + i], 'thigh' + i, 'shin' + i, 'knee' + i); limb(R['S' + i], R['E' + i], R['W' + i], 'upper' + i, 'fore' + i, 'elbow' + i); }
  return (MESH_INV = BODY_BONES.map(b => M[b].clone().invert()));
}
// UV-ene er 1 enhet ≈ 2 m rundt overkroppen og 1,1 m i høyden, 0,6 m rundt beinet og 1,05 m langs det, og 0,6 x 0,33 m på buffen
const MIC_REP = [{ w: 'ripstop', u: 50, v: 28, k: 0.55 }, { w: 'ripstop', u: 50, v: 28, k: 0.55 }, { w: 'twill', u: 15, v: 26, k: 0.7 }, { w: 'knit', u: 15, v: 8, k: 0.9 }];
function bodyStyle(S, outfit, pattern) {
  if (!S || !S.mesh) return;
  const id = OUTFITS[outfit] ? outfit : 'baggy', T = clothTextures();
  if (S.outfit !== id) {
    S.outfit = id; S.mesh.geometry = outfitGeo(id); S.mesh.skeleton.boneInverses = OUTFITS[id].mesh ? meshBindInverses(SKIER_MESH.rest) : S.restInv;
    bodyMorphs(S);
    const sh = OUTFITS[id].shell, map = sh ? T.shell : T.jacket; S.cloth[0].map = map; S.cloth[1].map = map;
    for (const k of [0, 1]) { const N = S.cloth[k].userData.NU; if (N) { N.uNrm.value = sh ? T.n.shell : T.n.jacket; N.uSpec.value = sh ? 0.16 : 0.12; N.uShin.value = sh ? 34 : 18; } }
  }
  const t = patTex(pattern); S.PU.uPatOn.value = t ? 1 : 0; if (t) S.PU.uPat.value = t;
}
function buildBody(inner, parts, mats) {
  const O = OUTFITS[outfitId] || OUTFITS.baggy, T = clothTextures();
  // De gamle delene blir usynlige bærere: de stilles som før, men tegnes ikke
  for (const k of ['thigh', 'shin', 'kneeJ', 'upper', 'fore', 'elbowJ', 'hand']) parts[k].forEach(m => m.traverse(o => o.layers.set(SKIN_LAYER)));
  parts.torso.traverse(o => o.layers.set(SKIN_LAYER)); parts.stripe.traverse(o => o.layers.set(SKIN_LAYER));
  // Beina i skjelettet, i hvilestilling
  const bones = BODY_BONES.map(() => new THREE.Bone()), inv = [];
  const restOf = name => {
    const R = REST, m = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
    let o;
    if (name === 'pelvis' || name === 'chest' || name === 'head') { o = name === 'pelvis' ? R.P : name === 'chest' ? R.C : R.Hd; Y.set(0, 1, 0); }
    else { const i = name.slice(-1), k = name.slice(0, -1); o = R[{ thigh: 'H', shin: 'K', upper: 'S', fore: 'E', knee: 'K', elbow: 'E' }[k] + i]; Y.set(0, -1, 0); }
    X.crossVectors(Y, Z); m.makeBasis(X, Y, Z); m.setPosition(o); return m;
  };
  BODY_BONES.forEach((b, i) => { const m = restOf(b); bones[i].position.setFromMatrixPosition(m); bones[i].quaternion.setFromRotationMatrix(m); inv.push(m.clone().invert()); inner.add(bones[i]); });
  const CU = { uAir: { value: new THREE.Vector3() }, uRip: { value: 0 }, uTime: { value: 0 }, uBounce: { value: new THREE.Vector3() }, uSheen: { value: 0.5 } };
  // Stoffet: jakka, stripen, buksa. Fargene settes av skiløper-editoren på de samme materialene.
  // Egne materialer for kroppen (med skjelett og stoffshader), men samme fargeobjekt som de andre delene, så editoren virker
  const PU = { uPat: { value: clothTextures().pants }, uPatOn: { value: 0 }, uPatCol: { value: mats.band.color } };
  const cloth = [mats.jacket, mats.band, mats.pants, mats.band].map((src, k) => {
    const M = new THREE.MeshLambertMaterial({ map: k === 2 ? T.pants : k === 3 ? T.buff : O.shell ? T.shell : T.jacket, vertexColors: true }); M.color = src.color; M.skinning = true;
    // Normal map og glans: skall 0,16 og skarpere, dunjakke 0,12 og bredere, bukser matte, buffen uten
    const NU = { uNrm: { value: k === 2 ? T.n.pants : O.shell ? T.n.shell : T.n.jacket }, uNrmK: { value: k === 3 ? 0 : k === 2 ? 0.8 : 1.0 }, uSpec: { value: k === 2 ? 0.05 : k === 3 ? 0.03 : O.shell ? 0.16 : 0.12 }, uShin: { value: k === 2 ? 10 : k === 3 ? 6 : O.shell ? 34 : 18 } };
    // Vevet: ripstop på jakka og stripen, kypert på buksa, strikk på buffen. Flisene per UV-enhet gir 4 cm (MIC_REP).
    const mw = MIC_REP[k], mc = T.mic[mw.w];
    Object.assign(NU, { uMic: { value: mc.tex }, uMicRep: { value: new THREE.Vector2(mw.u, mw.v) }, uMicK: { value: mw.k }, uMicR: { value: mc.r }, uMicOn: MIC_ON });
    M.userData.NU = NU; M.extensions = { derivatives: true };
    M.onBeforeCompile = sh => clothHook(sh, CU, k === 0 ? PU : null, NU); M.customProgramCacheKey = () => 'cloth2' + k; return M;
  });
  const geo = outfitGeo(OUTFITS[outfitId] ? outfitId : 'baggy'), mesh = new THREE.SkinnedMesh(geo, [cloth[0], cloth[1], cloth[2], cloth[2], cloth[3]]);
  mesh.frustumCulled = false;
  mesh.bind(new THREE.Skeleton(bones, OUTFITS[outfitId] && OUTFITS[outfitId].mesh ? meshBindInverses(SKIER_MESH.rest) : inv), new THREE.Matrix4());
  inner.add(mesh);
  // Votter med tommel og mansjett, rettet langs underarmen
  const gloves = [0, 1].map(i => {
    const g = new THREE.Group(), s = i ? -1 : 1;
    // Votten: en dreid profil fra håndleddet til fingertuppene, flatere enn den er bred, med fingrene krummet framover rundt
    // stavgrepet. Tommelen ligger på skrå over grepet, og mansjetten vider seg ut over ermet.
    const lg = new THREE.LatheGeometry([[0.001, -0.002], [0.044, 0], [0.05, 0.03], [0.053, 0.065], [0.05, 0.095], [0.042, 0.118], [0.026, 0.133], [0.001, 0.138]].map(([r, y]) => new THREE.Vector2(r, y)), 16);
    const LP = lg.attributes.position;
    for (let k = 0; k < LP.count; k++) {
      const y = LP.getY(k), z = LP.getZ(k) * 0.78, b = Math.max(0, y - 0.06) * 6, cb = Math.cos(b), sb = Math.sin(b);
      LP.setY(k, 0.06 + (Math.max(y, 0.06) - 0.06) * cb - (y > 0.06 ? z * sb : 0) + Math.min(0, y - 0.06)); LP.setZ(k, y > 0.06 ? (y - 0.06) * sb + z * cb : z);
    }
    lg.computeVertexNormals();
    g.add(new THREE.Mesh(lg, mats.glove));
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mats.glove); thumb.scale.set(0.018, 0.043, 0.02); thumb.position.set(s * 0.03, 0.05, 0.03); thumb.rotation.set(0.6, 0, -s * 0.55); g.add(thumb);
    const gaunt = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.068, 0.11, 18, 1, true), mats.glove); gaunt.position.y = -0.045; g.add(gaunt);
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.006, 6, 18), mats.glove); hem.rotation.x = Math.PI / 2; hem.position.y = -0.1; g.add(hem);
    mergeByMaterial(g); inner.add(g); return g;
  });
  const dark = new THREE.MeshLambertMaterial({ color: 0x0E1114 });
  // Spenner på støvlene
  for (const b of parts.boot) for (const z of [0.0, -0.06]) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.012, 0.014), dark); k.position.set(0, 0.0 + (z ? 0.05 : 0), z + 0.02); k.userData.noShadow = true; b.add(k); }
  const S = { mesh, bones, gloves, parts, root: null, CU, PU, cloth, restInv: inv, morph: null, outfit: OUTFITS[outfitId] ? outfitId : 'baggy', prev: new THREE.Vector3(), vel: new THREE.Vector3(), vy: 0, bounce: 0, bounceV: 0, t: 0, ready: false };
  bodyMorphs(S);
  SKINS.push(S);
  return S;
}
// Slår korrigeringene av og på etter om kroppen har dem (bare Pro shell)
function bodyMorphs(S) {
  const m = S.mesh.geometry.userData.morph || null; S.morph = m;
  for (const c of S.cloth) if (!!c.morphTargets !== !!m) { c.morphTargets = !!m; c.needsUpdate = true; }
  S.mesh.morphTargetInfluences = undefined; S.mesh.morphTargetDictionary = undefined; S.mesh.updateMorphTargets();
}

/* ---------- Hver ramme: skjelettet etter bærerne ---------- */
const _bP = new THREE.Vector3(), _bC = new THREE.Vector3(), _bX = new THREE.Vector3(), _bY = new THREE.Vector3(), _bZ = new THREE.Vector3(), _bN = new THREE.Vector3(), _bM = new THREE.Matrix4(),
  _bA = new THREE.Vector3(), _bB = new THREE.Vector3(), _bD = new THREE.Vector3(), _bW = new THREE.Vector3(), _bQ = new THREE.Quaternion(), _bF = new THREE.Vector3();
const _bFC = new THREE.Vector3(), _bAcc = new THREE.Vector3();
const segEnd = (m, out) => out.set(0, m.scale.y, 0).applyQuaternion(m.quaternion).add(m.position);
function setBone(b, o, X, Y) {
  _bZ.crossVectors(X, Y).normalize(); _bM.makeBasis(X, Y, _bZ); b.quaternion.setFromRotationMatrix(_bM); b.position.copy(o);
}
// Et ledd med to ben (lår/legg eller overarm/underarm): felles bøyeplan, så det ikke vris i kneet eller albuen
function limbBones(b0, b1, A, B, Cc, sign, fwd) {
  _bY.subVectors(B, A).normalize(); _bD.subVectors(Cc, B);
  _bN.crossVectors(_bA.subVectors(B, A), _bD); const nl = _bN.length();
  _bX.crossVectors(_bY, fwd); if (_bX.lengthSq() < 1e-6) _bX.set(1, 0, 0); _bX.normalize();
  if (nl > 1e-5) { _bN.multiplyScalar(sign / nl); _bX.lerp(_bN, smooth(0.004, 0.02, nl)); }
  const X1 = _bW.copy(_bX);
  _bX.addScaledVector(_bY, -_bX.dot(_bY)).normalize(); setBone(b0, A, _bX, _bY);
  _bY.copy(_bD).normalize(); X1.addScaledVector(_bY, -X1.dot(_bY)).normalize(); setBone(b1, B, X1, _bY);
}
// Hjelpeleddet står midt mellom de to beina (halve bøyen) og strekkes på tvers i bøyeplanet, så tverrsnittet holder
// seg når leddet bøyes: et kne i 120 grader blir en rund bøy og ikke et knekt rør
const _hy0 = new THREE.Vector3(), _hy1 = new THREE.Vector3();
function helperBone(h, b0, b1, at) {
  h.position.copy(at); h.quaternion.copy(b0.quaternion).slerp(b1.quaternion, 0.5);
  _hy0.set(0, 1, 0).applyQuaternion(b0.quaternion); _hy1.set(0, 1, 0).applyQuaternion(b1.quaternion);
  const ch = Math.sqrt(clamp((1 + _hy0.dot(_hy1)) / 2, 0.2, 1));
  h.scale.set(1, 1, lerp(1, 1 / ch, 0.72));
}
function syncSkin(S, dt) {
  const p = S.parts, B = S.bones;
  // Overkroppen: bekkenet følger hoftene, brystet skuldrene, så overkroppen kan vri seg mot beina
  // Ryggen kan krumme seg: bekkenet peker mot midten av ryggen, brystet videre derfra mot skuldrene
  _bP.copy(p.torso.position); segEnd(p.torso, _bC); _bY.subVectors(p.stripe.position, _bP);
  if (_bY.lengthSq() < 1e-4) _bY.subVectors(_bC, _bP); _bY.normalize();
  _bX.subVectors(p.thigh[0].position, p.thigh[1].position); _bX.addScaledVector(_bY, -_bX.dot(_bY)).normalize(); setBone(B[BI.pelvis], _bP, _bX, _bY);
  _bF.crossVectors(_bX, _bY).normalize();
  _bY.subVectors(_bC, p.stripe.position); if (_bY.lengthSq() < 1e-4) _bY.subVectors(_bC, _bP); _bY.normalize();
  _bX.subVectors(p.upper[0].position, p.upper[1].position); _bX.addScaledVector(_bY, -_bX.dot(_bY)).normalize(); setBone(B[BI.chest], _bC, _bX, _bY);
  const fwdC = _bFC.crossVectors(_bX, _bY).normalize();
  for (let i = 0; i < 2; i++) {
    _bA.copy(p.thigh[i].position); _bB.copy(p.kneeJ[i].position); segEnd(p.shin[i], _bD);
    const H = _bA.clone(), K = _bB.clone(), Af = _bD.clone();
    limbBones(B[BI['thigh' + i]], B[BI['shin' + i]], H, K, Af, -1, _bF);
    const Sh = p.upper[i].position.clone(), E = p.elbowJ[i].position.clone(), W = p.hand[i].position.clone();
    limbBones(B[BI['upper' + i]], B[BI['fore' + i]], Sh, E, W, 1, fwdC);
    helperBone(B[BI['knee' + i]], B[BI['thigh' + i]], B[BI['shin' + i]], K);
    helperBone(B[BI['elbow' + i]], B[BI['upper' + i]], B[BI['fore' + i]], E);
    // Votten følger underarmen
    const g = S.gloves[i]; g.position.copy(W); g.quaternion.copy(B[BI['fore' + i]].quaternion);
  }
  // Hodet: halsen følger med
  B[BI.head].position.copy(p.head.position); B[BI.head].quaternion.copy(p.head.quaternion);
  // Korrigeringene (shape keys) etter vinklene i leddene
  if (S.morph) { const I = S.mesh.morphTargetInfluences; for (let k = 0; k < S.morph.length; k++) I[k] = morphInfluence(S.morph[k], B); }
  // Klærne: lufta som treffer deg (i skiløperens eget rom), krusninger i fart og sviing etter landinger
  const root = S.root; if (!root) return;
  root.updateMatrixWorld();
  _bW.setFromMatrixPosition(root.matrixWorld);
  if (!S.ready) { S.prev.copy(_bW); S.ready = true; }
  const v = _bA.subVectors(_bW, S.prev).multiplyScalar(1 / Math.max(dt, 1e-3)); S.prev.copy(_bW);
  if (v.length() > 60) v.set(0, 0, 0);
  S.vel.lerp(v, 1 - Math.exp(-8 * dt));
  const sp = S.vel.length(), ay = (S.vel.y - S.vy) / Math.max(dt, 1e-3); S.vy = S.vel.y;
  // Fjærledd i stoffet (hette, jakkekant, ermer og bukseben følger aLoose): stivhet 60, demping 8. Opp og ned etter landinger,
  // og sidelengs og fram/bak når farten endrer seg (inn og ut av svinger, bremsing), så stoffet henger etter og svinger tilbake.
  S.bounceV += (-60 * S.bounce - 8 * S.bounceV - clamp(ay, -60, 60) * 0.06) * dt; S.bounce = clamp(S.bounce + S.bounceV * dt, -0.09, 0.09);
  _bQ.copy(SKP_innerQuat(root, S)).invert();
  if (!S.pv) { S.pv = S.vel.clone(); S.sw = new THREE.Vector3(); S.swV = new THREE.Vector3(); }
  const acc = _bAcc.copy(S.vel).sub(S.pv).multiplyScalar(1 / Math.max(dt, 1e-3)); S.pv.copy(S.vel); acc.applyQuaternion(_bQ);
  for (const k of ['x', 'z']) { S.swV[k] += (-60 * S.sw[k] - 8 * S.swV[k] - clamp(acc[k], -40, 40) * 0.05) * dt; S.sw[k] = clamp(S.sw[k] + S.swV[k] * dt, -0.06, 0.06); }
  const air = CUair(S.CU.uAir.value.copy(S.vel).multiplyScalar(-1).applyQuaternion(_bQ), sp);
  S.t += dt; S.CU.uTime.value = S.t; S.CU.uRip.value = Math.min(0.012, sp * sp * 0.000018); S.CU.uBounce.value.set(S.sw.x, S.bounce, S.sw.z);
  return air;
}
// Retningen fra verden inn i rommet kroppen er tegnet i (det indre rommet under modellen)
function SKP_innerQuat(root, S) { S.mesh.parent.updateMatrixWorld(); return S.mesh.parent.getWorldQuaternion(_bQ); }
// Lufta blåser klærne bakover: mest i fart, høyst noen centimeter
function CUair(a, sp) { const l = a.length(); if (l > 1e-4) a.multiplyScalar(Math.min(0.045, sp * sp * 0.00007) / l); return a; }
let _skinT = 0;
function syncSkins() {
  const now = performance.now() / 1000, dt = clamp(now - (_skinT || now), 1 / 240, 0.1); _skinT = now;
  for (const S of SKINS) if (S.root && S.root.visible && S.root.parent) syncSkin(S, dt);
}
