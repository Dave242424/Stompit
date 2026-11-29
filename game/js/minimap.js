/* ================= Minikart ================= */
// Kart i hjørnet mens du står på ski: terreng med skygge, løyper, heiser og en pil der du er. Nord er opp.
const MM_KEY = 'tromso-skitycoon-minimap';
const MM_SPANS = [1600, 4000, 10000];
const MM = { base: null, day: -2, last: 0, zoom: 0, hidden: false };
(() => { try { const v = localStorage.getItem(MM_KEY); if (v === 'off') MM.hidden = true; else if (v != null) MM.zoom = clamp(+v || 0, 0, MM_SPANS.length - 1); } catch (e) { /* valgfritt */ } })();
// Terrengbildet, en piksel per rute: sjø, snø over snøgrensa, skog, og lys fra nordvest
function mmBase() {
  const c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'), img = g.createImageData(N, N), d = img.data;
  const sl = G.today ? G.today.snowline : 300, summer = isSummer();
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const k = i * N + j, h = HM[k], o = k * 4;
    let r, gg, b;
    if (h < 0.9) { r = 46; gg = 92; b = 124; }
    else {
      const gx = (HM[i * N + Math.min(j + 1, N - 1)] - HM[i * N + Math.max(j - 1, 0)]) / (2 * CELL), gz = (HM[Math.min(i + 1, N - 1) * N + j] - HM[Math.max(i - 1, 0) * N + j]) / (2 * CELL);
      const sh = clamp(1 + (gx + gz) * 0.9, 0.55, 1.25), forest = FOREST[k] > 110 && !CLEAR[k];
      if (h > sl && !summer) [r, gg, b] = forest ? [176, 190, 182] : [234, 240, 244];
      else [r, gg, b] = forest ? [60, 92, 68] : h > 650 ? [138, 136, 120] : [122, 142, 104];
      r *= sh; gg *= sh; b *= sh;
    }
    d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}
function mmShow(on) { const cv = $('minimap'); if (cv) cv.hidden = !on || MM.hidden; }
// Klikk eller M: nærmere, lenger unna, hele kartet, skjult
function mmCycle() {
  if (MM.hidden) { MM.hidden = false; MM.zoom = 0; }
  else if (MM.zoom < MM_SPANS.length - 1) MM.zoom++;
  else MM.hidden = true;
  try { localStorage.setItem(MM_KEY, MM.hidden ? 'off' : String(MM.zoom)); } catch (e) { /* valgfritt */ }
  mmShow(mode === 'ski'); MM.last = 0;
  flash(MM.hidden ? 'Minimap hidden' : 'Minimap', MM.hidden ? 'Press M to show it again' : `${NF1.format(MM_SPANS[MM.zoom] / 1000)} km across · M switches`, 1);
}
function drawMinimap(now) {
  const cv = $('minimap'); if (!cv || cv.hidden || mode !== 'ski') return;
  if (now - MM.last < 100) return; MM.last = now;
  const day = G.today ? G.today.day : -1;
  if (!MM.base || MM.day !== day) { MM.base = mmBase(); MM.day = day; }
  const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
  if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  // Med to spillere: midt mellom dere, og begge pilene
  const two = splitOn(), cx = two ? (sk.pos.x + sk2.pos.x) / 2 : sk.pos.x, cz = two ? (sk.pos.z + sk2.pos.z) / 2 : sk.pos.z, span = MM_SPANS[MM.zoom], sc = W / span, spanZ = H / sc;
  const X = x => (x - cx) * sc + W / 2, Y = z => (z - cz) * sc + H / 2;
  g.fillStyle = '#2E5C7C'; g.fillRect(0, 0, W, H);
  g.imageSmoothingEnabled = true;
  // Kildeutsnittet klippes til bildet så kantene av kartet blir riktige
  const s0x = (cx - span / 2 + HALF) / CELL, s0y = (cz - spanZ / 2 + HALF) / CELL, sw = span / CELL, sh = spanZ / CELL;
  const ax = Math.max(0, s0x), ay = Math.max(0, s0y), bx = Math.min(N, s0x + sw), by = Math.min(N, s0y + sh);
  if (bx > ax && by > ay) g.drawImage(MM.base, ax, ay, bx - ax, by - ay, (ax - s0x) / sw * W, (ay - s0y) / sh * H, (bx - ax) / sw * W, (by - ay) / sh * H);
  const inView = s => s.x > cx - span && s.x < cx + span && s.z > cz - spanZ && s.z < cz + spanZ;
  const line = (S, step) => { g.beginPath(); let on = false; for (let k = 0; k < S.length; k += step) { const s = S[k]; if (!on) { g.moveTo(X(s.x), Y(s.z)); on = true; } else g.lineTo(X(s.x), Y(s.z)); } const e = S[S.length - 1]; g.lineTo(X(e.x), Y(e.z)); g.stroke(); };
  const step = MM.zoom === 0 ? 2 : MM.zoom === 1 ? 4 : 8;
  g.lineCap = g.lineJoin = 'round';
  // Veiene og jernbanen du har bygd, under løypene
  for (const R of ROADS_G()) { if (!R.samples.some((s, k) => k % 8 === 0 && inView(s))) continue; g.strokeStyle = R.kind === 'rail' ? '#5B4A3C' : '#5A6470'; g.lineWidth = Math.max(1.5, R.width * sc); line(R.samples, step); }
  // Løyper i vanskelighetsfargen, sykkel og aking i egne farger, langrenn stiplet
  for (const P of G.slopes) {
    if (P.ribbon && !P.ribbon.visible) continue;
    if (!P.samples.some((s, k) => k % 8 === 0 && inView(s))) continue;
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(3.5, P.width * sc + 2); line(P.samples, step);
    g.strokeStyle = P.bike ? BIKE.css : P.sled ? SLED.css : DIFF[P.diff].css; g.lineWidth = Math.max(2, P.width * sc); line(P.samples, step);
  }
  g.setLineDash([4, 3]);
  for (const Xc of XCS()) { if (!Xc.samples.some((s, k) => k % 8 === 0 && inView(s))) continue; g.strokeStyle = XC.css; g.lineWidth = 2.2; line(Xc.samples, step); }
  g.setLineDash([]);
  // Heiser: mørk strek med stasjoner i endene
  for (const L of G.lifts) {
    g.strokeStyle = '#13212B'; g.lineWidth = 1.8;
    g.beginPath(); g.moveTo(X(L.a.x), Y(L.a.z)); g.lineTo(X(L.b.x), Y(L.b.z)); g.stroke();
    g.fillStyle = L.open ? '#13212B' : '#8A949A';
    for (const e of [L.a, L.b]) { g.beginPath(); g.arc(X(e.x), Y(e.z), 2.8, 0, TAU); g.fill(); }
  }
  // Bygninger, hoppbakker og terrengpark
  g.fillStyle = '#5A3A2A';
  for (const B of G.bldgs) { const s = Math.max(2.5, (BLDG_SIZE[B.type] || [12, 10])[0] * sc); g.fillRect(X(B.x) - s / 2, Y(B.z) - s / 2, s, s); }
  // Neste mål i et renn
  const C = sk.comp;
  // Frikjøring: linja du planla, i oransje
  if (C && C.fr && C.fr.plan) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath(); C.fr.plan.forEach((q, i) => i ? g.lineTo(X(q.x), Y(q.z)) : g.moveTo(X(q.x), Y(q.z))); g.stroke(); g.strokeStyle = '#F07A2A'; g.lineWidth = 2.2; g.stroke(); }
  if (C && C.next && C.next.visible) { const p = C.next.position; g.fillStyle = '#5BE3A0'; g.strokeStyle = '#13212B'; g.lineWidth = 1.5; g.beginPath(); g.arc(X(p.x), Y(p.z), 4, 0, TAU); g.fill(); g.stroke(); }
  const MT = missionTarget();
  if (MT) { g.fillStyle = '#F07A2A'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(clamp(X(MT.x), 6, W - 6), clamp(Y(MT.z), 6, H - 6), 5, 0, TAU); g.fill(); g.stroke(); }
  // Deg: pil i fartsretningen
  const arrow = (S, col) => {
    const v = S.vel, hs = Math.hypot(v.x, v.z), dx = hs > 1 ? v.x / hs : Math.sin(S.psi), dz = hs > 1 ? v.z / hs : Math.cos(S.psi);
    const px = clamp(X(S.pos.x), 8, W - 8), pz = clamp(Y(S.pos.z), 8, H - 8), nx = -dz, nz = dx;
    g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(px + dx * 9, pz + dz * 9); g.lineTo(px - dx * 6 + nx * 6, pz - dz * 6 + nz * 6); g.lineTo(px - dx * 3, pz - dz * 3); g.lineTo(px - dx * 6 - nx * 6, pz - dz * 6 - nz * 6); g.closePath();
    g.stroke(); g.fill();
  };
  if (two) arrow(sk2, '#F07A2A');
  arrow(sk, '#D12A2F');
  // Nordpil og målestokk
  g.fillStyle = 'rgba(11,22,32,.7)'; g.fillRect(W - 20, 4, 16, 16);
  g.fillStyle = '#fff'; g.font = '700 11px "Barlow Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', W - 12, 12.5);
  const bar = span >= 6000 ? 2000 : span >= 3000 ? 1000 : 500, bw = bar * sc;
  g.fillStyle = 'rgba(11,22,32,.7)'; g.fillRect(4, H - 18, bw + 36, 14);
  g.fillStyle = '#fff'; g.fillRect(8, H - 12, bw, 2.5); g.textAlign = 'left'; g.font = '600 10px "Barlow Condensed",sans-serif'; g.fillText(bar >= 1000 ? bar / 1000 + ' km' : bar + ' m', bw + 12, H - 10.5);
}
