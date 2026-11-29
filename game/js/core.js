'use strict';
/* ================= Kartgrunnlag ================= */
// 640 × 640 høydepunkter over 9 × 9 km rundt kartets midtpunkt. x = øst, z = sør, y = moh.
const N = 640, S = 9000, HALF = S / 2, CELL = S / (N - 1);
let LATC = 69.625, LONC = 19.05, MX = 111320 * Math.cos(LATC * Math.PI / 180);
const MY = 110950;
const DEG = Math.PI / 180;
const ll2xz = (lat, lon) => ({ x: (lon - LONC) * MX, z: (LATC - lat) * MY });
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const dist2d = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

let HM = null, COVER = null, CANOPY = null, TREEH = null, CR = 1280;
async function unpack(b64) {
  const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const stream = new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}
/* ================= Kartene ================= */
const REGIONS = [
  { id: 'tromsdalen', name: 'Tromsdalen', tag: 'City and mountain',
    sub: 'Fjellheisen, Fløya and Tromsdalstinden right above Tromsø. Over 10,000 real houses, the Tromsø Bridge and city lights in the polar night.',
    intro: 'You have bought the Fjellheisen cable car and the mountainside above Tromsø. Build lifts and pistes from Storsteinen to Tromsdalstinden.',
    hint: 'Fjellheisen only carries tourists up to Storsteinen. Build a piste from the top, or a T-bar on the plateau towards Fløya, to get skiers.',
    demand: 1, cam: { tx: -1150, tz: -650, dist: 5600, yaw: -2.25, pitch: 0.5 } },
  { id: 'kattfjord', name: 'Kattfjordeidet and Lille Blåmann', tag: 'Wilderness on Kvaløya',
    sub: 'Kattfjordeidet, Litje-Blåmannen and the sharp peaks towards Ersfjordbotn. No lifts yet, so you start from scratch.',
    intro: 'You have permission to build a ski resort in Kattfjordeidet on Kvaløya, next to Litje-Blåmannen.',
    hint: 'There are no lifts here yet. Build a T-bar or a chairlift from the parking lot in Kattfjordeidet, and make pistes back down. Litje-Blåmannen is to the southeast.',
    demand: 0.75, cam: { tx: 900, tz: 300, dist: 5800, yaw: -2.35, pitch: 0.5 } },
  { id: 'lyngen', name: 'Lyngen Alps', tag: 'Alpine peaks',
    sub: 'Lyngseidet and Kjosen beneath Store Kjostinden and Istind, almost 1,500 meters straight up from the fjord, with glaciers and one small T-bar.',
    intro: 'You are building a ski resort in the Lyngen Alps, between Lyngseidet and Kjosen.',
    hint: 'There is only one small T-bar at Lyngseidet. Build lifts up towards the peaks, but watch out: the mountains in Lyngen are very steep.',
    demand: 0.7, cam: { tx: -300, tz: -700, dist: 6200, yaw: 0.64, pitch: 0.38 } },
  { id: 'kroken', name: 'Kroken', tag: 'The ski hill',
    sub: 'The ski hill in Kroken with three real T-bars from OpenStreetMap, among them Bamsetrekket. Nordfjellet and Blåmannen right behind.',
    intro: 'You have taken over the ski hill in Kroken. The T-bars are ready, but you have to make the pistes yourself.',
    hint: 'Three T-bars are already on the hill. Make pistes from the top of the lifts back down, and the skiers will come.',
    demand: 0.95, cam: { tx: -700, tz: -150, dist: 4200, yaw: -2.89, pitch: 0.42 } },
  // Verdenskartene. clim: snøgrensa ligger så mange meter høyere enn i Tromsø, tidssone, sommertid og om det er nordlys.
  { id: 'chamonix', name: 'Chamonix', tag: 'Alps · France', world: true, demand: 1.25, clim: { snow: 950, tz: 1, dst: 'eu', aurora: false },
    sub: 'The Chamonix valley under the Aiguille du Midi, with Brévent and La Flégère on the sunny side. Real lifts and over 9,000 buildings.',
    intro: 'You are building in the Chamonix valley, one of the oldest ski towns in the world.', hint: 'Start with a lift from the valley floor, and make pistes back down to the town.' },
  { id: 'zermatt', name: 'Zermatt', tag: 'Alps · Switzerland', world: true, demand: 1.3, clim: { snow: 1150, tz: 1, dst: 'eu', aurora: false },
    sub: 'Zermatt and the Matterhorn, with the high slopes above Furi and Schwarzsee. Some of the highest terrain on any map.',
    intro: 'You are building under the Matterhorn, above the car-free village of Zermatt.', hint: 'The village lies low in the valley. Build lifts up towards Furi and Schwarzsee, and pistes back down.' },
  { id: 'stanton', name: 'St. Anton', tag: 'Alps · Austria', world: true, demand: 1.2, clim: { snow: 900, tz: 1, dst: 'eu', aurora: false },
    sub: 'St. Anton am Arlberg, the Valluga and the long valley towards St. Christoph. Steep, open bowls above the tree line.',
    intro: 'You are building in St. Anton am Arlberg, the cradle of alpine skiing.', hint: 'Build from the village up towards the Valluga, and give the open bowls some pistes.' },
  { id: 'whistler', name: 'Whistler', tag: 'Coast Mountains · Canada', world: true, demand: 1.25, clim: { snow: 550, tz: -8, dst: 'us', aurora: false },
    sub: 'Whistler and Blackcomb, rising almost 1,600 m above the village, with old-growth forest on the lower slopes.',
    intro: 'You are building between Whistler and Blackcomb, above the village.', hint: 'The forest is thick down low. Cut pistes from the village up into the alpine.' },
  { id: 'jackson', name: 'Jackson Hole', tag: 'Rockies · USA', world: true, demand: 1.15, clim: { snow: 1250, tz: -7, dst: 'us', aurora: false },
    sub: 'Teton Village under Rendezvous Mountain, with long, steep faces and cold, dry snow.',
    intro: 'You are building at Teton Village, under the steep faces of Rendezvous Mountain.', hint: 'Build a long lift from Teton Village towards Rendezvous Mountain, and pistes down the faces.' },
  { id: 'niseko', name: 'Niseko', tag: 'Hokkaido · Japan', world: true, demand: 1.2, clim: { snow: 150, tz: 9, dst: '', aurora: false },
    sub: 'Niseko Annupuri and the villages around it, famous for deep, light powder all winter.',
    intro: 'You are building on Niseko Annupuri, in the powder capital of Japan.', hint: 'Build lifts from Hirafu up the mountain. The trees are open, so off-piste powder is everywhere.' },
  { id: 'are', name: 'Åre', tag: 'Jämtland · Sweden', world: true, demand: 1.05, clim: { snow: 200, tz: 1, dst: 'eu', aurora: true },
    sub: 'Åre village by the lake, under Åreskutan. The biggest ski resort in Scandinavia.',
    intro: 'You are building in Åre, under Åreskutan and above the frozen lake.', hint: 'Build lifts from the village up Åreskutan, and pistes back down to the lake.' },
  { id: 'hemsedal', name: 'Hemsedal', tag: 'Hallingdal · Norway', world: true, demand: 1.05, clim: { snow: 350, tz: 1, dst: 'eu', aurora: false },
    sub: 'Hemsedal Skisenter under Totten, with steep pistes and a long season in the Scandinavian Alps.',
    intro: 'You are building in Hemsedal, under Totten.', hint: 'Build lifts from the base area up towards Totten, and pistes back down.' },
  // Egne fjell, laget i kode for ett formål (se synth.js). Bare til ferdige løyper, ikke til å bygge anlegg.
  { id: 'stomppark', name: 'Stomp Park', tag: 'Made for slopestyle', synth: 'park', demand: 1, clim: { snow: -3000, tz: 1, dst: 'eu', aurora: false },
    sub: 'A long, smooth and gentle mountainside built for jumps and rails.', intro: 'Stomp Park.', hint: '' },
  { id: 'stompcourse', name: 'Stomp Slopestyle', tag: 'A course shaped around its features', synth: 'course', demand: 1, clim: { snow: -3000, tz: 1, dst: 'eu', aurora: false },
    sub: 'A competition course: rails, jumps, rails, jumps, rails and the biggest jump last, with three rail lines and two pro jumps in every section.', intro: 'Stomp Slopestyle.', hint: '' },
  { id: 'stompslope', name: 'Stomp Park Slopestyle', tag: 'A long line of rails and pro jumps', synth: 'slope', demand: 1, clim: { snow: -3000, tz: 1, dst: 'eu', aurora: false },
    sub: 'Four rail sections and four pro jumps in a row, shaped so you hit every jump at the right speed.', intro: 'Stomp Park Slopestyle.', hint: '' },
  { id: 'bigairarena', name: 'Big Air Arena', tag: 'Made for big air', synth: 'bigair', demand: 1, clim: { snow: -3000, tz: 1, dst: 'eu', aurora: false },
    sub: 'A start deck, a steep inrun, one giant jump and a crowd at the bottom.', intro: 'Big Air Arena.', hint: '' },
  { id: 'jumparena', name: 'Ski Jump Arena', tag: 'Made for ski jumping', synth: 'jump', demand: 1, clim: { snow: -3000, tz: 1, dst: 'eu', aurora: false },
    sub: 'A steep mountainside with a large hill and a flat outrun.', intro: 'Ski Jump Arena.', hint: '' },
  // Skogkartet: et oppdiktet skogsfjell med slake åser og tett skog overalt. Det kan bygges anlegg på.
  { id: 'forestvalley', name: 'Forest Valley', tag: 'Made up · dense forest everywhere', synth: 'gen', tycoon: true, demand: 1.05,
    gen: { lat: 61.3, lon: 11.2, seed: 6170, shape: 'hills', dense: true, tl: 1500 }, clim: { snow: 150, tz: 1, dst: 'eu', aurora: false },
    sub: 'Rolling hills covered in thick spruce and pine forest, with a village by the river at the bottom. Pistes have to be cut through the trees.',
    intro: 'You are building in Forest Valley, where the forest covers every hill.', hint: 'Build lifts from the village up the hills. Every piste is a cut through the forest.' },
  { id: 'alpinepeak', name: 'Alpine Peak', tag: 'Made for skiing', synth: 'alpine', demand: 1, clim: { snow: -3000, tz: 1, dst: 'eu', aurora: false },
    sub: 'A classic big mountain with ridges, bowls, forest and a village at the bottom.', intro: 'Alpine Peak.', hint: '' },
  // Stomp Mountain: hele fjellet med alt (synth.js og mountain.js). Hovedvalget i Ride.
  { id: 'stompmountain', name: 'Stomp Mountain', tag: 'The whole mountain', synth: 'mountain', demand: 1, clim: { snow: -3000, tz: 1, dst: 'eu', aurora: false },
    sub: 'One big mountain with everything: a freeride face, a glacier, a bowl, a park, big air, a race arena and a village.', intro: 'Stomp Mountain.', hint: '',
    cam: { tx: 300, tz: 700, dist: 7600, yaw: 0, pitch: 0.5 } },
];
// Verdenskartene vises i menyen (kan slås av her om noe må rettes)
const WORLD_ON = true;
// Klima for Tromsø-kartene: snøgrensa som i tabellen, norsk tid og nordlys
const CLIM_NORTH = { snow: 0, tz: 1, dst: 'eu', aurora: true };
const clim = () => REGION.clim || CLIM_NORTH;
let REGION = REGIONS[0];
// Kartdata: Tromsø-kartene ligger inne i siden, verdenskartene hentes som egne filer første gang du åpner dem
const MAPDATA = {};
async function mapData(id) {
  if (MAPDATA[id]) return MAPDATA[id];
  const el = k => document.getElementById(k + '-' + id);
  let d;
  if (el('meta')) { d = { meta: JSON.parse(el('meta').textContent) }; for (const k of ['dem', 'cover', 'bldg', 'roads', 'canopy', 'treeh', 'far']) if (el(k)) d[k] = el(k).textContent.trim(); }
  else { const r = await fetch('maps/' + id + '.json'); if (!r.ok) throw new Error('Could not load the map ' + id); d = await r.json(); }
  return (MAPDATA[id] = d);
}
async function loadRegion(id) {
  REGION = REGIONS.find(r => r.id === id) || (id === 'gen' && genRestore()) || REGIONS[0];
  if (REGION.synth) { synthLoad(REGION); return; }
  const D = await mapData(REGION.id);
  META = D.meta;
  LATC = META.latc; LONC = META.lonc; MX = 111320 * Math.cos(LATC * Math.PI / 180);
  LANDMARKS = META.landmarks.map(l => Object.assign({}, l));
  BLDGS.length = 0; BGRID.clear(); ROADS.length = 0;
  const d = new Int16Array(await unpack(D.dem));
  HM = new Float32Array(N * N);
  // Nytt format (dem2): første kolonne er forskjellen fra raden over, så høye fjell ikke går rundt i 16 bit
  let col = META.dem2 ? META.q0 : 0;
  for (let i = 0; i < N; i++) {
    let acc;
    if (META.dem2) { if (i) col += d[i * N]; acc = col; HM[i * N] = acc / 20 - 20; }
    else { acc = d[i * N]; HM[i * N] = acc / 20 - 20; }
    for (let j = 1; j < N; j++) { acc += d[i * N + j]; HM[i * N + j] = acc / 20 - 20; }
  }
  COVER = new Uint8Array(await unpack(D.cover));
  // Trehøyde fra Meta/WRI (laser og satellitt, 1 m): andel tretopper over 2 m og snitthøyden per rute
  const opt = async k => D[k] ? new Uint8Array(await unpack(D[k])) : null;
  CANOPY = await opt('canopy'); TREEH = await opt('treeh');
  // Fjellene rundt kartet (bare til å se på): grove høyder i meter for 64 x 64 km
  FAR = D.far && META.far ? new Int16Array(await unpack(D.far)) : null;
  parseBuildings(new Int16Array(await unpack(D.bldg)));
  parseRoads(new Int16Array(await unpack(D.roads)));
  // Verdenskartene har ikke faste kameravinkler: se mot den høyeste toppen fra bunnen av kartet
  if (!REGION.cam) { const t = META.top || { x: 0, z: 0 }, st = META.start || { x: 0, z: 0 }; REGION.cam = { tx: (t.x + st.x) / 2, tz: (t.z + st.z) / 2, dist: 5800, yaw: Math.atan2(st.x - t.x, st.z - t.z), pitch: 0.42 }; }
}

// Høyde som følger trekantene i terrengmeshen nøyaktig
function hAt(x, z) {
  let fj = (x + HALF) / CELL, fi = (z + HALF) / CELL;
  if (fj < 0) fj = 0; else if (fj > N - 1.0001) fj = N - 1.0001;
  if (fi < 0) fi = 0; else if (fi > N - 1.0001) fi = N - 1.0001;
  const j = fj | 0, i = fi | 0, tx = fj - j, tz = fi - i, k = i * N + j;
  const a = HM[k], b = HM[k + 1], c = HM[k + N], d = HM[k + N + 1];
  return (tx + tz <= 1) ? a + (b - a) * tx + (c - a) * tz : d + (c - d) * (1 - tx) + (b - d) * (1 - tz);
}
function gradAt(x, z) {
  const e = CELL;
  return { gx: (hAt(x + e, z) - hAt(x - e, z)) / (2 * e), gz: (hAt(x, z + e) - hAt(x, z - e)) / (2 * e) };
}
function normalAt(x, z) {
  const g = gradAt(x, z), l = Math.hypot(g.gx, 1, g.gz);
  return { x: -g.gx / l, y: 1 / l, z: -g.gz / l };
}
const inMap = (x, z, m = 0) => Math.abs(x) < HALF - m && Math.abs(z) < HALF - m;
const cellOf = (x, z) => [clamp(Math.round((z + HALF) / CELL), 0, N - 1), clamp(Math.round((x + HALF) / CELL), 0, N - 1)];
const isLand = (x, z) => inMap(x, z) && hAt(x, z) > 1.0;

/* ================= Støy og tilfeldighet ================= */
function hash2(i, j) {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vnoise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return lerp(lerp(hash2(i, j), hash2(i + 1, j), u), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), u), v);
}
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* ================= Skog, bebyggelse og ryddede traseer ================= */
// Arealdekke fra ESA WorldCover 2021 (10 m): 1 skog, 2 kratt, 3 gress/myr, 4 bebygd, 5 bart, 6 snø/is, 7 vann, 8 mose/lav
let FOREST, URBAN, CLEAR, ROCK, META, FAR = null;
const coverAt = (x, z) => COVER[clamp(Math.floor((z + HALF) / S * CR), 0, CR - 1) * CR + clamp(Math.floor((x + HALF) / S * CR), 0, CR - 1)];
function buildMasks() {
  if (typeof FAR_TREES !== 'undefined') FAR_TREES.dirty = true;
  FOREST = new Uint8Array(N * N); URBAN = new Uint8Array(N * N); CLEAR = new Uint8Array(N * N); ROCK = new Uint8Array(N * N);
  for (let i = 1; i < N - 1; i++) for (let j = 1; j < N - 1; j++) {
    const k = i * N + j, h = HM[k];
    if (h < 1) continue;
    const x = j * CELL - HALF, z = i * CELL - HALF;
    const ci = Math.floor((z + HALF) / S * CR), cj = Math.floor((x + HALF) / S * CR);
    let tr = 0, bu = 0, ba = 0, mo = 0, n = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const ii = clamp(ci + a, 0, CR - 1), jj = clamp(cj + b, 0, CR - 1), c = COVER[ii * CR + jj];
      n++; if (c === 1) tr++; else if (c === 4) bu++; else if (c === 5) ba++; else if (c === 8) mo++;
    }
    const s = Math.hypot(HM[k + 1] - HM[k - 1], HM[k + N] - HM[k - N]) / (2 * CELL);
    // Skogen: trehøydekartet viser lysninger, glissen fjellbjørk og tett skog. Der det mangler trær som ESA-kartet har, blir det glissent.
    const f = CANOPY ? Math.max(CANOPY[k] / 255, tr / n * 0.45) : tr / n;
    FOREST[k] = Math.round(f * smooth(1.0, 0.7, s) * 255);
    URBAN[k] = Math.round(bu / n * 255);
    // Stein: bart fjell og lav over tregrensa, ur i bratte lier, flekkvis, og lite der skogen er tett
    const alp = smooth(160, 420, h), scree = smooth(0.48, 0.75, s) * (1 - smooth(1.2, 1.6, s)), patch = 0.35 + 1.2 * vnoise(x * 0.011 + 17, z * 0.011 - 5);
    const bare = (ba + mo) / n, r = (ba / n * 0.85 + mo / n * 0.3 + scree * (0.25 + 0.5 * alp) * (0.15 + 0.85 * bare) + alp * 0.05 + 0.012) * patch * (1 - FOREST[k] / 255 * 0.75) * (1 - URBAN[k] / 255);
    ROCK[k] = Math.round(clamp(r, 0, 1) * 255);
  }
  buildAvalanche();
}
// Deterministiske trær per rute: samme svar for tegning og kollisjon. out: x, z, skala, art (0 bjørk, 1 gran)
// Andelen bartrær (gran) per kart: nesten bare bjørk i Troms, mest gran og andre bartrær i Alpene og Nord-Amerika
const CONIFER = { tromsdalen: 0.05, kattfjord: 0.05, lyngen: 0.04, kroken: 0.06, chamonix: 0.85, zermatt: 0.8, stanton: 0.85, whistler: 0.95, jackson: 0.9, niseko: 0.45, are: 0.6, hemsedal: 0.5, alpinepeak: 0.8 };
const coniferShare = () => (typeof REGION !== 'undefined' && REGION && CONIFER[REGION.id]) ?? 0.7;
// Treslagene: 0–2 bjørk, 3 gran, 4 smal fjellgran/edelgran, 5 furu, 6 snøtre (helt nedsnødd ved tregrensa), 7 lerk (naken om vinteren).
// Blandingen av bartrær per område: [gran, smal gran, furu, lerk, snøtre]
const TREE_NAMES = ['birch', 'birch', 'birch', 'spruce', 'fir', 'pine', 'snow-covered tree', 'larch'];
const TREE_H = [8.5, 8.5, 5.5, 11, 13, 13.5, 7.5, 12];
const TREE_MIX = {
  nordic: [0.66, 0, 0.34, 0, 0], hemsedal: [0.56, 0.04, 0.36, 0, 0.04], are: [0.56, 0.04, 0.34, 0, 0.06],
  alps: [0.54, 0.08, 0.16, 0.16, 0], whistler: [0.36, 0.48, 0.08, 0, 0.08], jackson: [0.32, 0.46, 0.18, 0, 0.04], niseko: [0.18, 0.58, 0, 0, 0.24],
};
const TREE_REG = { tromsdalen: 'nordic', kattfjord: 'nordic', lyngen: 'nordic', kroken: 'nordic', hemsedal: 'hemsedal', are: 'are', chamonix: 'alps', zermatt: 'alps', stanton: 'alps', alpinepeak: 'alps', whistler: 'whistler', jackson: 'jackson', niseko: 'niseko' };
const treeMix = () => TREE_MIX[(typeof REGION !== 'undefined' && REGION && TREE_REG[REGION.id]) || 'alps'];
// Velger bartre: lav skog (nær tregrensa) får flere snøtrær og lerk, færre høye graner
function coniferKind(r, low) {
  const M = treeMix(), w = [M[0] * (low ? 0.6 : 1), M[1], M[2] * (low ? 0.7 : 1), M[3] * (low ? 1.3 : 1), M[4] * (low ? 3 : 0.25)];
  let t = r * (w[0] + w[1] + w[2] + w[3] + w[4]);
  for (let k = 0; k < 5; k++) { if (t < w[k]) return [3, 4, 5, 7, 6][k]; t -= w[k]; }
  return 3;
}
function cellTrees(i, j, out) {
  const k = i * N + j, f = FOREST[k];
  if (!f || CLEAR[k]) return 0;
  // Langs løypekantene står skogen tett, som en vegg du kjører forbi
  const edge = f > 30 && (CLEAR[k - 1] || CLEAR[k + 1] || CLEAR[k - N] || CLEAR[k + N]) ? 1 : 0;
  const n = Math.min(6, Math.floor(f / 255 * 3.4 + hash2(i * 3 + 1, j * 5 + 2)) + edge);
  const h = HM[k], th = TREEH ? TREEH[k] / 2 : 0, cs = coniferShare(); let c = 0;
  // Ved siden av ryddede ruter: ingen trær midt i en vei du har bygd (trærne kan stå hvor som helst i ruta)
  const byClear = CLEAR[k - 1] || CLEAR[k + 1] || CLEAR[k - N] || CLEAR[k + N];
  for (let t = 0; t < n; t++) {
    const x = (j - 0.5 + hash2(i * 7 + t, j * 13 + 1)) * CELL - HALF, z = (i - 0.5 + hash2(i * 11 + 3, j * 17 + t)) * CELL - HALF;
    if (bldgAt(x, z, 2.5)) continue;
    if (byClear && typeof roadTreeBlock === 'function' && roadTreeBlock(x, z)) continue;
    const r = hash2(i + t * 31, j * 3);
    out[c * 4] = x; out[c * 4 + 1] = z;
    const r2 = hash2(i * 5 + t, j * 9), hi = clamp((h - 120) / 260, 0, 1);
    // Med trehøyden fra kartet: lave fjellbjørker der trærne er lave, høye trær i lia
    // Troms: gran bare lavt nede. Ellers: bartrær etter kartet, færre der trærne er lave (fjellbjørk mot tregrensa).
    const r3 = hash2(i * 13 + t * 5, j * 7 + 3), con = cs < 0.1 ? h < 160 && r2 < 0.08 && (!th || th > 9) : r3 < cs * (th ? (th > 5 ? 1.1 : 0.45) : 1);
    const low = th ? th < 7 : hi > 0.75;
    out[c * 4 + 3] = con ? coniferKind(hash2(i * 17 + t * 3, j * 19 + 5), low) : (th ? th < 4.5 && r2 < 0.8 : r2 < 0.25 + hi * 0.55) ? 2 : r2 < 0.6 ? 1 : 0;
    const sp = out[c * 4 + 3];
    // Størrelsen varierer mye: unge trær, gamle kjemper og alt imellom
    out[c * 4 + 2] = th ? clamp(th * (0.6 + 0.8 * r) / TREE_H[sp], 0.3, 1.9) : sp >= 3 ? 0.6 + 0.9 * r * r + 0.15 : (0.7 + 0.6 * r) * lerp(1, 0.75, hi);
    c++;
  }
  return c;
}

// Steinblokker per rute, også deterministiske. out: x, z, radius, toppen over bakken (etter snøen). Små steiner forsvinner under snøen om vinteren.
// Vinden blåser snøen av rabbene, så på fjellet ligger det bare rundt halvparten av snødybden over steinene
function rockBury(h) { const T = G && G.today; if (!T || T.summer) return 0; return snowSt().depth / 100 * 0.5 * smooth(T.snowline - 60, T.snowline + 40, h); }
function cellRocks(i, j, out) {
  const k = i * N + j, f = ROCK ? ROCK[k] : 0;
  if (f < 30 || CLEAR[k] || HM[k] < 2) return 0;
  // Steinene samler seg i urer under stup og i blokkmark. Mellom disse feltene er det nesten ingen.
  const x0 = j * CELL - HALF, z0 = i * CELL - HALF, field = vnoise(x0 * 0.016 + 3.1, z0 * 0.016 - 7.3) * 0.75 + vnoise(x0 * 0.05 - 1.3, z0 * 0.05 + 4.7) * 0.25;
  const pr = smooth(0.45, 0.9, f / 255 * smooth(0.4, 0.78, field) * 1.2);
  const n = Math.floor(pr * 3.2 + hash2(i * 13 + 7, j * 3 + 11) * 0.9), bury = rockBury(HM[k]) * 1.3;
  let c = 0;
  for (let t = 0; t < n; t++) {
    const x = (j - 0.5 + hash2(i * 19 + t, j * 7 + 3)) * CELL - HALF, z = (i - 0.5 + hash2(i * 5 + 9, j * 23 + t)) * CELL - HALF;
    const u = hash2(i * 29 + t * 3, j * 31 + 1), r = 0.35 + 2.3 * u * u * u * (0.55 + pr * 0.7), top = r * 0.42 - bury;
    // Steiner fra nabocellen som havner inne i en ryddet løype, er borte: løypene er preparert
    const [ri, rj] = cellOf(x, z);
    if (top < 0.12 || CLEAR[ri * N + rj] || bldgAt(x, z, r + 1)) continue;
    out[c * 4] = x; out[c * 4 + 1] = z; out[c * 4 + 2] = r; out[c * 4 + 3] = top; c++;
  }
  return c;
}

/* ================= Bygninger og veier (OpenStreetMap via Overture Maps) ================= */
// Bygg: [antall punkter, høyde dm, type, x0, z0, x1, z1 …] i halvmeter. Type: 0 hus, 1 uthus/garasje, 2 blokk/næring, 3 kirke, 4 industri
const BLDGS = [], BGRID = new Map(), BG = 60;
function parseBuildings(a) {
  let o = 0;
  while (o < a.length) {
    const n = a[o], h = a[o + 1] / 10, kind = a[o + 2]; o += 3;
    const pts = new Float32Array(n * 2);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < n; i++) {
      const x = a[o + i * 2] / 2, z = a[o + i * 2 + 1] / 2; pts[i * 2] = x; pts[i * 2 + 1] = z;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    }
    o += n * 2;
    if (x0 < -HALF + 5 || x1 > HALF - 5 || z0 < -HALF + 5 || z1 > HALF - 5) continue;
    const B = { pts, n, h, kind, x0, x1, z0, z1, id: BLDGS.length };
    BLDGS.push(B);
    for (let gx = Math.floor(x0 / BG); gx <= Math.floor(x1 / BG); gx++) for (let gz = Math.floor(z0 / BG); gz <= Math.floor(z1 / BG); gz++) {
      const key = gx * 100000 + gz; if (!BGRID.has(key)) BGRID.set(key, []); BGRID.get(key).push(B);
    }
  }
}
function inPoly(B, x, z) {
  let c = false; const p = B.pts;
  for (let i = 0, j = B.n - 1; i < B.n; j = i++) {
    const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}
// Finner bygget i punktet (med margin pad meter rundt omrisset)
function bldgAt(x, z, pad = 0) {
  const list = BGRID.get(Math.floor(x / BG) * 100000 + Math.floor(z / BG));
  if (!list) return null;
  for (const B of list) {
    if (x < B.x0 - pad || x > B.x1 + pad || z < B.z0 - pad || z > B.z1 + pad) continue;
    if (pad === 0 ? inPoly(B, x, z) : (inPoly(B, x, z) || inPoly(B, x + pad, z) || inPoly(B, x - pad, z) || inPoly(B, x, z + pad) || inPoly(B, x, z - pad))) return B;
  }
  return null;
}
// Vei: [antall punkter, klasse (+10 = bru), x0, z0 …]. Klasse 1 hovedvei, 2 gate, 3 adkomst, 4 gangvei/sti
const ROADS = [];
function parseRoads(a) {
  let o = 0;
  while (o < a.length) {
    const n = a[o], k = a[o + 1]; o += 2;
    const pts = new Float32Array(n * 2);
    for (let i = 0; i < n * 2; i++) pts[i] = a[o + i] / 2;
    o += n * 2;
    ROADS.push({ n, cls: k % 10, bridge: k >= 10, pts });
  }
}

/* ================= Stedsnavn ================= */
let LANDMARKS = [];

/* ================= Formatering ================= */
const NF = new Intl.NumberFormat('en-US');
const NF1 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
// Pengene regnes i norske kroner inne i spillet, men vises i dollar (omtrent ti kroner dollaren)
const FX = 10;
function kr(v) {
  const a = Math.abs(v) / FX, s = v < 0 ? '−' : '';
  if (a >= 1e6) return s + '$' + NF1.format(a / 1e6) + 'M';
  return s + '$' + NF.format(Math.round(a));
}
// Kort pengeformat til knapper: $250k, $1.2M
const krShort = v => { const a = Math.abs(v) / FX; return (v < 0 ? '−' : '') + '$' + (a >= 1e6 ? NF1.format(a / 1e6) + 'M' : a >= 1e3 ? NF.format(Math.round(a / 1e3)) + 'k' : NF.format(Math.round(a))); };
const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const fmtM = m => NF.format(Math.round(m)) + ' m';
const pad2 = n => String(n).padStart(2, '0');
const fmtClock = m => pad2(Math.floor(m / 60) % 24) + ':' + pad2(Math.floor(m % 60));
const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDate = d => MON[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ================= Sola over Tromsø ================= */
// Sommertid etter europeiske eller amerikanske regler
function isDST(date) {
  const y = date.getFullYear(), rule = clim().dst;
  if (rule === 'eu') { const lastSun = m => { const d = new Date(y, m + 1, 0); d.setDate(d.getDate() - d.getDay()); return d; }; return date >= lastSun(2) && date < lastSun(9); }
  if (rule === 'us') { const nthSun = (m, n) => { const d = new Date(y, m, 1); d.setDate(1 + (7 - d.getDay()) % 7 + (n - 1) * 7); return d; }; return date >= nthSun(2, 2) && date < nthSun(10, 1); }
  return false;
}
function dayOfYear(d) { return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5); }
function sunAt(date, minute) {
  // Sør for ekvator følger sesongen den lokale vinteren, så sola står som der i juni–oktober
  const decl = -23.44 * Math.cos(2 * Math.PI * (dayOfYear(date) + 10 + (LATC < 0 ? 182 : 0)) / 365) * DEG;
  const lat = LATC * DEG;
  const solarMin = minute - (isDST(date) ? 60 : 0) + (LONC - 15 * clim().tz) * 4;
  const H = (solarMin / 60 - 12) * 15 * DEG;
  const el = Math.asin(Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(H));
  const azN = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(lat) - Math.tan(decl) * Math.cos(lat)) + Math.PI;
  return { el: el / DEG + 0.6, x: Math.sin(azN) * Math.cos(el), y: Math.sin(el), z: -Math.cos(azN) * Math.cos(el) };
}
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, day);
}
