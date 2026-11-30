/* ================= Ferdige løyper for alle ================= */
// Faste løyper på det ekte terrenget som alle kan kjøre, utenfor anlegget ditt. Hver løype bygges i en egen sandkasse
// som aldri lagres, så tycoonen din er urørt. Tidene og poengene går til den felles topplisten.
const PRESETS = [
  { id: 'tindeutfor', name: 'Tinden Downhill', region: 'tromsdalen', kind: 'race', disc: 'dh', tag: 'Downhill', desc: 'From the top of Tromsdalstinden down across the bare mountain on the east side. Steep, fast and no gates.',
    pts: [[3753, 1983], [3772, 1885], [3849, 1927], [3901, 1998], [3964, 1936], [4024, 1953], [4037, 2050], [4095, 2031], [4159, 1954], [4196, 2041], [4197, 2134], [4206, 2227], [4253, 2308], [4261, 2408], [4300, 2498], [4325, 2582], [4298, 2646], [4346, 2711], [4364, 2768]] },
  { id: 'fjellslalam', name: 'Cable Car Slalom', region: 'tromsdalen', kind: 'race', disc: 'sl', tag: 'Slalom', desc: 'Tight gates from the top of the Fjellheisen cable car, with a view over all of Tromsø.',
    pts: [[-2146, -1253], [-2241, -1225], [-2334, -1194], [-2424, -1150], [-2514, -1110], [-2589, -1044], [-2667, -982], [-2761, -950], [-2859, -931], [-2958, -929], [-3055, -931], [-3126, -1000], [-3159, -1038]] },
  { id: 'skarspark', name: 'Skarsfjellet Slopestyle', region: 'tromsdalen', kind: 'park', tag: 'Slopestyle', desc: 'Jumps, boxes and rails in a row down a gentle mountainside. Most points wins.',
    pts: [[3740, -707], [3757, -613], [3707, -527], [3634, -461], [3582, -379], [3564, -281], [3522, -191], [3472, -105], [3434, -13], [3373, 66], [3309, 143], [3244, 219], [3180, 296], [3116, 372], [3067, 430]],
    park: [['kickM', 0.07], ['box', 0.13], ['kickL', 0.21], ['rainbow', 0.3], ['kickL', 0.39], ['kink', 0.48], ['kickL', 0.57], ['tube', 0.65], ['kickM', 0.73]] },
  { id: 'bonntuva', name: 'Bønntuva Cruiser', region: 'tromsdalen', kind: 'race', disc: 'dh', tag: 'Cruiser', desc: 'Two and a half kilometers from Bønntuva down towards the sea. Steady speed all the way.',
    pts: [[-1828, 2104], [-1927, 2115], [-2027, 2108], [-2127, 2106], [-2227, 2108], [-2326, 2097], [-2409, 2041], [-2492, 1985], [-2575, 1929], [-2658, 1874], [-2741, 1818], [-2824, 1762], [-2901, 1700], [-2966, 1625], [-3038, 1556], [-3117, 1498], [-3214, 1512], [-3303, 1556], [-3401, 1571], [-3500, 1573], [-3597, 1597], [-3680, 1651], [-3764, 1702], [-3846, 1757], [-3914, 1828], [-4006, 1834]] },
  { id: 'istind', name: 'Istind Super-G', region: 'lyngen', kind: 'race', disc: 'gs', tag: 'Super-G', desc: 'Almost a thousand meters of vertical with wide gates from Istind in the Lyngen Alps.',
    pts: [[-1503, -3104], [-1432, -3166], [-1417, -3239], [-1446, -3325], [-1488, -3415], [-1514, -3511], [-1603, -3549], [-1702, -3545], [-1797, -3560], [-1890, -3549], [-1981, -3511], [-2061, -3453], [-2092, -3362], [-2114, -3267], [-2164, -3185], [-2245, -3134], [-2341, -3117], [-2367, -3185], [-2338, -3280], [-2326, -3376], [-2368, -3461], [-2425, -3543], [-2498, -3608], [-2593, -3640], [-2690, -3655], [-2772, -3712], [-2829, -3791], [-2853, -3888], [-2884, -3982]] },
  { id: 'uendelig', name: 'Endless Slopestyle', region: 'stomppark', kind: 'endless', tag: 'Endless', desc: 'The slope never ends: new jumps and rails keep appearing in front of you. Three crashes and it’s over.',
    pts: () => synthPath('park', -3550, 2550, 100) },
  { id: 'kjostfr', name: 'Kjostind Freeride', region: 'lyngen', kind: 'freeride', tag: 'Freeride Tour', desc: 'Stomp Freeride Tour. Plan your line on the map, take the heli to the top of Store Kjostinden and ride it for the judges.', peak: 'Store Kjostinden', drop: 600 },
  // Egne fjell, laget for formålet
  { id: 'stompcourse', name: 'Stomp Slopestyle Course', region: 'stompcourse', kind: 'park', course: COURSE, tag: 'Slopestyle', medal: [2400, 1400, 700],
    desc: 'A competition course shaped around its features: rails, jump, rails, jump, rails and the biggest jump last. Every rail section has an easy, a medium and a hard line, and every jump has two pro kickers side by side. The slope is worked out so you reach every jump at the right speed without braking.',
    pts: () => crsPts(COURSE) },
  { id: 'stompslope', name: 'Stomp Park Slopestyle', region: 'stompslope', kind: 'park', course: SLOPE, tag: 'Slopestyle', medal: [3200, 1900, 950],
    desc: 'A long slopestyle line: four rail sections and four pro jumps in a row, 50 to 70 meters apart, so something happens all the time. The slope is shaped so you hit every jump at the right speed without braking.',
    pts: () => crsPts(SLOPE) },
  { id: 'bigairarena', name: 'Big Air', region: 'bigairarena', kind: 'bigair', tag: 'Big air', desc: 'Drop in from the start deck and hit one giant jump in front of the crowd. Three jumps, the two best count.',
    bigair: { x: 0, z: -96, dx: 0, dz: 1, start: [0, -166] }, medal: [150, 120, 90] },
  { id: 'jumparena', name: 'Large Hill', region: 'jumparena', kind: 'skijump', tag: 'Ski jumping', desc: 'A K120 hill on a steep mountainside. Release the bar, hit the takeoff and land in telemark.',
    jump: 'k120', medal: [125, 110, 90] },
  { id: 'alpinedh', name: 'Summit Downhill', region: 'alpinepeak', kind: 'race', disc: 'dh', tag: 'Downhill', desc: 'Over five kilometers and almost 1800 meters of vertical, from the top of Stomp Peak all the way down to the village.',
    pts: [[627,-2637],[580,-2549],[526,-2465],[470,-2383],[412,-2302],[358,-2219],[314,-2130],[278,-2037],[238,-1945],[180,-1865],[117,-1787],[102,-1690],[84,-1592],[61,-1495],[43,-1397],[36,-1298],[40,-1198],[47,-1099],[32,-1001],[47,-904],[43,-804],[50,-705],[85,-611],[100,-514],[139,-422],[186,-334],[225,-243],[243,-146],[285,-55],[317,39],[346,135],[375,231],[404,326],[433,422],[462,518],[483,615],[498,714],[514,813],[529,912],[544,1011],[560,1109],[575,1208],[560,1307],[548,1406],[535,1505],[523,1605],[510,1704],[498,1803],[486,1902],[462,1999],[436,2096],[410,2192],[384,2289],[358,2385],[332,2482],[327,2501]] },
  { id: 'alpinegs', name: 'Summit Express Giant Slalom', region: 'alpinepeak', kind: 'race', disc: 'gs', tag: 'Giant slalom', desc: 'Wide gates from the top of the Summit Express down the ridges to the gondola station.',
    pts: [[590,-2060],[679,-2016],[756,-1953],[816,-1874],[864,-1786],[918,-1702],[964,-1614],[1009,-1525],[1050,-1434],[1091,-1343],[1120,-1248],[1132,-1151],[1156,-1054],[1166,-955],[1166,-856],[1197,-765],[1109,-773],[1011,-792],[916,-773],[839,-711],[775,-635],[713,-560],[650,-484],[611,-392],[548,-315],[505,-226],[454,-141],[417,-49],[382,42],[372,142],[329,231],[315,328],[329,426],[286,516]] },
  { id: 'alpineblue', name: 'Village Cruiser', region: 'alpinepeak', kind: 'race', disc: 'dh', tag: 'Cruiser', desc: 'A gentle run from the gondola station down through the forest to the village. Good for warming up.',
    pts: [[290,640],[222,713],[189,807],[148,898],[102,986],[53,1073],[1,1158],[-57,1240],[-116,1319],[-168,1404],[-215,1492],[-258,1582],[-301,1672],[-336,1766],[-340,1865],[-357,1964],[-371,2063],[-364,2161],[-360,2260],[-393,2354],[-412,2450],[-430,2548],[-455,2624]] },
  // Verdenskartene: én løype på hvert
  { id: 'stomppeakfr', name: 'Stomp Peak Freeride', region: 'alpinepeak', kind: 'freeride', tag: 'Freeride Tour', desc: 'Stomp Freeride Tour. The big face under Stomp Peak, with cliff bands and couloirs. Plan your line, heli to the top, and ride it for the judges.', peak: 'Stomp Peak', drop: 750 },
  { id: 'matterhorn', name: 'Matterhorn Downhill', region: 'zermatt', kind: 'race', disc: 'dh', tag: 'Downhill', desc: 'From Trockener Steg under the Matterhorn, almost a thousand meters down towards Furi.',
    pts: [[1680,2846],[1664,2750],[1675,2652],[1704,2556],[1722,2458],[1725,2359],[1711,2260],[1696,2161],[1700,2062],[1730,1967],[1776,1878],[1837,1799],[1902,1724],[1983,1694],[1915,1620],[1865,1534],[1872,1453],[1941,1493],[2025,1491],[2118,1524],[2088,1439],[2050,1347],[2020,1252],[2009,1180],[2089,1171],[2090,1106],[2085,1008],[2095,909],[2163,887],[2240,948],[2319,901],[2331,803],[2296,711],[2287,693]] },
  { id: 'roundhouse', name: 'Roundhouse to Village', region: 'whistler', kind: 'race', disc: 'gs', tag: 'Giant slalom', desc: 'Three kilometers of wide gates from the Roundhouse down through the forest towards Whistler Village.',
    pts: [[-1536,1625],[-1441,1607],[-1371,1538],[-1387,1447],[-1368,1350],[-1356,1253],[-1380,1157],[-1351,1066],[-1277,1003],[-1210,930],[-1154,847],[-1083,776],[-1016,704],[-1001,607],[-973,514],[-978,415],[-984,316],[-972,218],[-952,121],[-973,24],[-1028,-57],[-1072,-146],[-1098,-242],[-1112,-341],[-1148,-433],[-1171,-530],[-1192,-627],[-1174,-720],[-1140,-811],[-1144,-910],[-1162,-1008],[-1162,-1108]] },
  { id: 'areskutan', name: 'Åreskutan Downhill', region: 'are', kind: 'race', disc: 'dh', tag: 'Downhill', desc: 'The steep slopes from the top of the cable car down towards Åre village and the frozen lake.',
    pts: [[262,-1290],[297,-1200],[335,-1111],[393,-1030],[419,-935],[425,-837],[443,-742],[432,-650],[423,-553],[384,-464],[369,-367],[386,-278],[416,-208],[474,-127],[525,-53],[568,35],[632,105],[679,189],[738,270],[826,315],[887,393],[911,448]] },
  { id: 'totten', name: 'Totten Downhill', region: 'hemsedal', kind: 'race', disc: 'dh', tag: 'Downhill', desc: 'From Totten across the open mountain and down to Hemsedal Skisenter. Almost four kilometers.',
    pts: [[-238,3214],[-253,3116],[-225,3027],[-191,2954],[-205,2855],[-286,2805],[-376,2766],[-475,2758],[-573,2762],[-664,2725],[-749,2677],[-818,2605],[-879,2527],[-950,2457],[-1018,2384],[-1078,2304],[-1085,2218],[-1099,2123],[-1077,2028],[-984,2002],[-890,2013],[-799,2027],[-703,1996],[-607,1970],[-515,1932],[-438,1869],[-344,1839],[-249,1810],[-157,1775],[-63,1740],[29,1702],[126,1679],[215,1633],[307,1599],[406,1588],[504,1570],[586,1624],[672,1606],[722,1689],[780,1740]] },
  { id: 'planaiguille', name: 'Chamonix Descent', region: 'chamonix', kind: 'race', disc: 'dh', tag: 'Downhill', desc: 'From the cable car mid-station under the Aiguilles, over a thousand meters down through the forest to Chamonix.',
    pts: [[721,312],[626,295],[573,214],[533,123],[514,25],[528,-74],[443,-46],[353,-2],[277,61],[242,154],[229,253],[247,349],[180,421],[95,473],[3,513],[-94,534],[-171,597],[-200,692],[-268,741],[-352,795],[-448,821],[-547,826],[-647,822],[-741,854],[-806,929],[-865,1002],[-942,1065],[-1038,1045],[-1125,996],[-1210,944],[-1306,916],[-1405,904],[-1498,867],[-1596,849],[-1677,899],[-1735,856],[-1799,780],[-1887,786]] },
  { id: 'valluga', name: 'Galzig Giant Slalom', region: 'stanton', kind: 'race', disc: 'gs', tag: 'Giant slalom', desc: 'Wide gates from Galzig down the steep slopes above St. Anton am Arlberg.',
    pts: [[-660,1258],[-570,1224],[-492,1168],[-393,1164],[-293,1169],[-193,1171],[-100,1135],[-17,1089],[22,1000],[99,1057],[173,1123],[246,1182],[280,1275],[311,1368],[372,1442],[352,1538],[318,1630],[344,1714],[435,1741],[528,1776],[606,1837],[693,1872],[767,1930],[793,2022],[864,2092],[898,2112]] },
  { id: 'rendezvous', name: 'Bridger Downhill', region: 'jackson', kind: 'race', disc: 'dh', tag: 'Downhill', desc: 'From the top of the Bridger Gondola, fast and steep all the way down to Teton Village.',
    pts: [[-272,-1259],[-260,-1162],[-183,-1103],[-176,-1004],[-145,-942],[-48,-958],[39,-1007],[138,-1016],[230,-1054],[329,-1041],[428,-1029],[526,-1016],[624,-1000],[712,-961],[770,-881],[799,-786],[822,-689],[815,-624],[764,-571],[813,-485],[876,-408],[942,-333],[1013,-264],[1090,-201],[1099,-102],[1123,-14],[1215,13],[1309,43],[1404,74],[1475,109]] },
  { id: 'annupuri', name: 'Annupuri Cruiser', region: 'niseko', kind: 'race', disc: 'dh', tag: 'Cruiser', desc: 'From the top of the Annupuri gondola through Japanese powder and open birch forest.',
    pts: [[-1569,-456],[-1640,-388],[-1730,-357],[-1809,-392],[-1858,-473],[-1935,-508],[-2026,-488],[-2103,-426],[-2081,-354],[-2089,-258],[-2127,-167],[-2159,-77],[-2224,-4],[-2268,83],[-2343,149],[-2397,230],[-2485,277],[-2579,311],[-2672,346],[-2755,401],[-2831,466],[-2887,547],[-2939,633],[-2992,717],[-3042,803],[-3092,890],[-3136,980],[-3189,1063],[-3233,1104]] },
];
const presetKey = id => 'preset-' + id;
const PRESET_STORE = 'tromso-skitycoon-presets';
let presetStore = (() => { try { return JSON.parse(localStorage.getItem(PRESET_STORE) || '{}'); } catch (e) { return {}; } })();
const presetBest = id => (presetStore.best || {})[id];
function savePresetBest(id, v) { (presetStore.best || (presetStore.best = {}))[id] = v; try { localStorage.setItem(PRESET_STORE, JSON.stringify(presetStore)); } catch (e) { /* valgfritt */ } }
const presetPoints = Pr => Pr.kind === 'park' || Pr.kind === 'endless' || Pr.kind === 'bigair' || Pr.kind === 'skijump' || Pr.kind === 'freeride';
// Banen langs midten av et eget fjell
function synthPath(kind, z0, z1, step) { const D = SYNTH[kind], out = []; for (let z = z0; z <= z1 + 1e-6; z += step) out.push([Math.round(D.cx(z)), z]); return out; }
// Sandkassen: PLAY er satt mens du kjører en ferdig løype. Da lagres ingenting, og varslene fra anlegget er av.
let PLAY = null;

/* ---------- Mål for medaljene ---------- */
function presetPar(C) {
  if (C.kind === 'park' || C.kind === 'bigair' || C.kind === 'skijump') return null;
  if (C.kind === 'freeride') return (C.startH - C.finishH) / 4.2;
  const P = C.P, d = C.preset.disc;
  return d === 'dh' ? (P.len2 - 30) / clamp(12 + 40 * P.avgG, 14, 30) : racePar(P, d === 'gs');
}
const PARK_MEDAL = [3000, 1800, 900], ENDLESS_MEDAL = [8000, 4000, 1500];
function presetMedal(C, v) {
  const M = C.preset && C.preset.medal; if (M) return v >= M[0] ? 1 : v >= M[1] ? 2 : v >= M[2] ? 3 : 0;
  if (C.kind === 'endless') return v >= ENDLESS_MEDAL[0] ? 1 : v >= ENDLESS_MEDAL[1] ? 2 : v >= ENDLESS_MEDAL[2] ? 3 : 0;
  if (C.kind === 'park') return v >= PARK_MEDAL[0] ? 1 : v >= PARK_MEDAL[1] ? 2 : v >= PARK_MEDAL[2] ? 3 : 0;
  const par = presetPar(C); return v <= par * 0.92 ? 1 : v <= par * 1.02 ? 2 : v <= par * 1.18 ? 3 : 0;
}
// Medaljegrensene: GOLD · SILVER · BRONZE, med hver sin farge (html) eller som ren tekst
function medalLine(C, html) {
  const M = C.preset && C.preset.medal, par = !M && C.kind !== 'endless' && C.kind !== 'park' ? presetPar(C) : 0;
  const v = M ? [NF1.format(M[0]) + ' p', NF1.format(M[1]), NF1.format(M[2])]
    : C.kind === 'endless' ? [NF.format(ENDLESS_MEDAL[0]) + ' p', NF.format(ENDLESS_MEDAL[1]), NF.format(ENDLESS_MEDAL[2])]
    : C.kind === 'park' ? [NF.format(PARK_MEDAL[0]) + ' p', NF.format(PARK_MEDAL[1]), NF.format(PARK_MEDAL[2])]
    : [fmtRace(par * 0.92), fmtRace(par * 1.02), fmtRace(par * 1.18)];
  const N = ['GOLD', 'SILVER', 'BRONZE'], K = ['g', 's', 'b'];
  if (!html) return v.map((x, i) => `${N[i]} ${x}`).join(' · ');
  return v.map((x, i) => `<span class="md ${K[i]}"><i></i>${N[i]}</span> <span class="mdv">${esc(x)}</span>`).join('<span class="mdsep"> · </span>');
}

/* ---------- Tid på dagen ---------- */
// Dag (sola høyt), solnedgang (lavt, varmt lys og rosa fjelltopper) eller natt (flomlys i løypa, stjerner og nordlys)
const TOD_KEY = 'stomp-tod', TOD = { day: 'Day', golden: 'Sunset', night: 'Night' };
let presetTod = (() => { try { const v = localStorage.getItem(TOD_KEY); return TOD[v] ? v : 'day'; } catch (e) { return 'day'; } })();
function setTod(v) { if (!TOD[v]) return; presetTod = v; try { localStorage.setItem(TOD_KEY, v); } catch (e) { /* valgfritt */ } }
// Minuttet da sola står i høyden el (grader) om ettermiddagen, for kartet og datoen som gjelder
function sunsetMinute(el) {
  const d = G.today ? new Date(G.today.date) : seasonStart();
  for (let m = 12 * 60; m < 23.5 * 60; m += 5) if (sunAt(d, m).el < el) return m;
  return 18 * 60;
}
/* ---------- Start og slutt ---------- */
async function startPreset(id) {
  const Pr = PRESETS.find(p => p.id === id); if (!Pr) return;
  $('modal').hidden = true;
  if (!PLAY) { if (G) saveLocal(); PLAY = { home: REGION.id }; }
  PLAY.id = id; PLAY.menu = false;
  if (mode === 'ski') { PLAY.quit = true; exitSki(); PLAY.quit = false; }
  if (REGION.id !== Pr.region) await switchRegion(Pr.region); else if (G) resetWorld();
  newGame();
  // Fin dag i mars: klarvær, kram vinter og sola høyt. Tida står stille mens du kjører.
  G.paused = true; G.t = 120 * 1440 + 12 * 60; startDay(true);
  // Nytt sted og ny tid: fargemanuset og øyet starter på riktig verdi i stedet for å gli dit
  if (typeof TC !== 'undefined') TC.init = false; if (typeof POST !== 'undefined' && POST) POST.aeFirst = false;
  const tod = presetTod;
  if (tod === 'golden') G.t = 120 * 1440 + sunsetMinute(1.2);
  else if (tod === 'night') G.t = 120 * 1440 + Math.max(22 * 60, sunsetMinute(-14));
  G.today.weather = { type: 'clear', aurora: tod === 'night' ? 1 : 0, temp: tod === 'day' ? -6 : -11, wind: 2, fresh: 0, windDir: 1 };
  // spect: publikum (gir rundt 70 tilskuere langs parken, i målområdet og ved hoppene)
  const E = { id: presetKey(Pr.id), name: Pr.name, kind: Pr.kind, disc: Pr.disc, prize: [], preset: true, spect: 3500 };
  const C = { E, kind: Pr.kind, official: false, preset: Pr };
  let st;
  if (Pr.kind === 'bigair') {
    // Big air: ett gigahopp, start på podiet øverst
    const B = Pr.bigair, o = addPark('bigair', B.x, B.z, B.dx, B.dz, { free: true }); parkClearsTrees(o);
    C.o = o; st = { x: B.start[0], z: B.start[1], psi: Math.atan2(B.dx, B.dz) };
  } else if (Pr.kind === 'skijump') {
    C.o = presetJumpHill(Pr); st = null;
  } else if (Pr.kind === 'race' || Pr.kind === 'park' || Pr.kind === 'endless') {
    const P = addSlope((typeof Pr.pts === 'function' ? Pr.pts() : Pr.pts).map(([x, z]) => ({ x, z })), { free: true, name: Pr.name, width: Pr.course ? Pr.course.half * 2 : 0, lit: tod === 'night' });
    C.P = P;
    if (Pr.kind === 'race') {
      C.gates = Pr.disc === 'dh' ? [] : makeGates(P, Pr.disc === 'gs'); C.fin = slopeFrame(P, P.len2 - 25); C.s0 = 6;
    } else if (Pr.kind === 'endless') {
      C.lives = 3; C.feats = [];
    } else {
      // Slopestyle-løypa: elementene står der løypa er formet for dem, og hoppene har farten de er regnet for
      if (Pr.course) for (const F of crsMake(Pr.course).feats) parkClearsTrees(addPark(F.type, F.x, F.z, 0, 1, { free: true, vIn: F.vIn }));
      else for (const [type, f] of Pr.park) { const q = slopeFrame(P, P.len2 * f); parkClearsTrees(addPark(type, q.x, q.z, q.tx, q.tz, { free: true })); }
      const e = slopeFrame(P, Pr.course ? crsMake(Pr.course).zFin - P.samples[0].z : P.len2 - 25); C.fin = e;
      C.finishH = Math.round(hAt(e.x, e.z)); C.value = PARKS().reduce((s, o) => s + o.T.value, 0); C.limit = Math.max(240, Math.round(P.len2 / 8));
    }
    const a = slopeFrame(P, 6); st = { x: a.x, z: a.z, psi: Math.atan2(a.tx, a.tz) };
  } else {
    // Frikjøring fra en navngitt topp, eller fra et fast punkt (for eksempel en heisstasjon)
    const pk = Pr.start ? { name: Pr.name, x: Pr.start[0], z: Pr.start[1] } : (META.peaks || []).find(p => p.name === Pr.peak) || (META.peaks || []).slice().sort((a, b) => b.h - a.h)[0];
    const q = peakSpot(pk), h = hAt(q.x, q.z);
    st = { x: q.x, z: q.z, psi: null }; C.peak = pk.name; C.startH = Math.round(h); C.finishH = Math.round(h - Pr.drop); C.limit = 600;
  }
  afterBuild();
  // Ferdige løyper får 9 m ekstra ryddet på hver side, så porter ved kanten ikke står inne i skogen
  if (C.P) { const w0 = C.P.width; C.P.width = w0 + 18; markClear(C.P, 255); C.P.width = w0; updateMaskTex(); treeFocus = { x: 1e9, z: 1e9, r: 0 }; }
  if (Pr.kind === 'skijump') {
    // Hoppbakken har sin egen start: stå i bommen og slipp med mellomrom
    startJumpRun(C.o); C.start = { x: sk.pos.x, z: sk.pos.z, psi: sk.psi }; sk.comp = C; C.tricks = 0; C.done = false; C.t = 0;
    $('sk-exit').textContent = 'Menu';
    presetWarm();
    return;
  }
  C.start = st;
  enterSki(st.x, st.z, st.psi, Pr.name);
  C.start.psi = sk.psi; sk.comp = C; buildCompMeshes(C);
  if (Pr.kind === 'endless') { const s0 = slopeFrame(C.P, 14); compGroup.add(arch(s0.x, s0.z, s0.nx, s0.nz, Math.min(C.P.width * 0.7, 18), 'START', '#13212B')); }
  if (Pr.kind === 'park') {
    const s0 = slopeFrame(C.P, 14), f = C.fin;
    compGroup.add(arch(s0.x, s0.z, s0.nx, s0.nz, Math.min(C.P.width * 0.7, 18), 'START', '#13212B'), arch(f.x, f.z, f.nx, f.nz, Math.min(C.P.width * 0.8, 20), 'FINISH', '#D12A2F'));
  }
  resetComp();
  // Spor etter dem som kjørte før deg i rennløypene (nypreparert: få spor)
  tracksReset(); if (Pr.kind === 'race' && C.P) preTracks(C.P, 'groomed');
  if (Pr.kind === 'freeride') frSetup(C, Pr);
  // Turløypene: andre skiløpere kjører ned sammen med deg
  C.cruisers = Pr.tag === 'Cruiser' && C.P ? makeCruisers(C.P, 16) : null;
  $('sk-exit').textContent = 'Menu';
  presetWarm();
}
// Alle shaderne i løypa bygges med en gang, mens du står i starten, i stedet for midt i det første hoppet
function presetWarm() { try { shadowSweep(); renderer.compile(scene, camera); } catch (e) { /* bare en snarvei */ } if (typeof SH_FAR !== 'undefined') SH_FAR.force = true; }
async function leavePreset() {
  if (!PLAY) return;
  const home = PLAY.home, d = readLocal(home);
  PLAY.quit = true; PLAY.menu = false; $('modal').hidden = true;
  if (mode === 'ski') exitSki();
  await chooseRegion(home, !!d);
  // Å laste anlegget på nytt starter dagen igjen og trekker de faste kostnadene en gang til. Det skal ikke koste noe å kjøre løypene.
  if (d) G.money = d.money;
  PLAY = null; $('sk-exit').textContent = 'Back to the resort';
  saveLocal(); renderPanel();
  showIntro(!!d);
}
function finishPreset() {
  const C = sk.comp, Pr = C.preset, byPts = presetPoints(Pr);
  if (C.kind === 'bigair') C.tricks = bigAirTotal(C);
  if (C.kind === 'freeride' && C.fr) frJudge(C);
  const v = byPts ? (C.kind === 'freeride' ? C.frScore || 0 : C.tricks) : Math.round((C.t + (C.penalty || 0)) * 100) / 100;
  const ok = byPts || C.t < C.limit || !C.limit;
  C.done = true; sfx('finish'); sk.vel.multiplyScalar(0.3);
  const prev = presetBest(Pr.id), better = ok && (prev == null || (byPts ? v > prev : v < prev));
  if (better) savePresetBest(Pr.id, v);
  const gs = ok ? ghostSave(C, v) : '', medal = ok ? presetMedal(C, v) : 0;
  const fmtV = x => C.kind === 'freeride' ? (+x).toFixed(2) : byPts ? NF.format(x) + ' p' : fmtRace(x);
  const show = status => {
    const key = presetKey(Pr.id), top = boardTop(key, 10, byPts), rank = BOARD ? boardTop(key, 1000, byPts).findIndex(r => r.me) + 1 : 0;
    const note = !BOARD ? 'The leaderboard is shared when the game is opened on claude.ai and you are signed in. Your best is saved on this device.'
      : status === 'lese' ? 'You can see the leaderboard, but only the game’s owner and people invited as editors can post results.'
      : status === 'lagret' ? 'Your result is on the shared leaderboard.' : status === 'treg' ? 'You already have a better result on the leaderboard.' : '';
    const rows = top.map((r, k) => `<tr class="${r.me ? 'me' : ''}"><td>${k + 1}</td><td>${esc(boardName(r.id))}</td><td>${fmtV(r.t)}</td></tr>`).join('');
    const extra = C.kind === 'bigair' ? ` The jumps: ${C.scores.map(x => NF1.format(x)).join(', ')}. The two best count.` : C.kind === 'skijump' ? (C.jumpRes ? ` ${C.jumpRes.fell ? 'Fall' : NF1.format(C.jumpRes.dist) + ' meters'} · style ${NF1.format(midThree(C.jumpRes.style))}.` : '') : C.kind === 'endless' ? ` ${fmtDist(C.dist)} over ${C.lap} ${C.lap === 1 ? 'lap' : 'laps'}, ${C.kinds.size} ${C.kinds.size === 1 ? 'kind of trick' : 'kinds of tricks'}.` : C.kind === 'race' && C.gates.length ? ` ${C.missed ? `${C.missed} ${C.missed === 1 ? 'gate' : 'gates'} missed (+${C.penalty} s).` : 'All gates cleared.'}` : C.kind === 'park' ? ` ${C.kinds.size} ${C.kinds.size === 1 ? 'kind of trick' : 'kinds of tricks'}${C.crashes ? `, ${C.crashes} ${C.crashes === 1 ? 'crash' : 'crashes'}` : ''}.` : '';
    showModal(`<div class="card" role="dialog" aria-modal="true" aria-label="Result"><div class="hero" style="background:radial-gradient(110% 90% at 50% -20%,rgba(240,185,76,.38),transparent 60%),var(--night)">
      <div class="eyebrow">${esc(Pr.tag)} · ${esc(Pr.name)}</div><h1>${ok ? fmtV(v) : 'Did not finish'}</h1>
      <p class="lede">${ok ? `${medal ? `<b>${['', 'Gold', 'Silver', 'Bronze'][medal]}!</b> ` : ''}${esc(extra.trim())}${better && prev != null ? ' New personal best!' : prev != null ? ` Your best is ${fmtV(byPts ? Math.max(prev, v) : Math.min(prev, v))}.` : ''}${gs === 'first' ? ' The run is saved as a ghost.' : gs === 'better' ? ' The ghost has been replaced by this run.' : ''}${rank ? ` You are ${ordinal(rank)} on the leaderboard.` : ''}` : 'Time ran out.'}</p>
      <p class="muted medals">${medalLine(C, true)}</p></div>
      <div class="body">${C.kind === 'freeride' ? frResultHTML(C) : ''}${top.length ? `<div class="sec">Shared leaderboard</div><table class="days results"><thead><tr><th>#</th><th>Name</th><th>${byPts ? 'Points' : 'Time'}</th></tr></thead><tbody>${rows}</tbody></table>` : ''}
      ${note ? `<p class="muted">${note}</p>` : ''}
      <div class="btnrow"><button class="btn pri" data-m="again" data-primary>Ride again</button>${C.kind === 'freeride' ? '<button class="btn" data-m="frplan">New line</button>' : ''}<button class="btn" data-m="next">Next run</button><button class="btn" data-m="menu">All runs</button><button class="btn" data-m="quit">Main menu</button></div></div></div>`,
      m => presetAction(m));
  };
  if (ok && BOARD) boardSubmit(presetKey(Pr.id), v, byPts).then(show); else show(BOARD ? 'av' : '');
}
function presetAction(m) {
  if (m === 'again' && sk.comp) { PLAY.menu = false; resetComp(); }
  else if (m === 'next') { const i = PRESETS.findIndex(p => p.id === PLAY.id); startPreset(PRESETS[(i + 1) % PRESETS.length].id); }
  else if (m === 'menu') presetMenu();
  else if (m === 'quit') leavePreset();
  else if (m === 'resume') PLAY.menu = false;
  else if (m === 'frplan' && sk.comp && sk.comp.fr) { PLAY.menu = false; sk.comp.fr.plan = null; resetComp(); }
  else if (m && m.startsWith('run:')) startPreset(m.slice(4));
}

/* ---------- Menyen ---------- */
// Løypene i tre grupper: fjellene laget for Stomp It, Tromsø og Lyngen, og resten av verden
const PRESET_GROUPS = [['Stomp It mountains', r => r.synth], ['Tromsø and Lyngen', r => !r.synth && !r.world], ['Around the world', r => r.world]];
function presetCards() {
  return PRESET_GROUPS.map(([title, f]) => {
    const list = PRESETS.filter(Pr => { const r = REGIONS.find(q => q.id === Pr.region) || {}; return f(r) && (WORLD_ON || !r.world); });
    return list.length ? `<h4 class="map-group">${esc(title)}</h4>` + presetCardList(list) : '';
  }).join('');
}
// Kortene: navnet øverst, et ekte bilde av løypa fra spillet, korte merker med ikoner, rekorden med pokal og Ride i full bredde.
// Ingen forklaringstekst. Hele kortet er klikkbart.
const PC_ICON = {
  route: '<path d="M3 13c2-1 3-4 5-6s4-2 5-4"/><circle cx="3" cy="13" r="1.3"/><circle cx="13" cy="3" r="1.3"/>',
  flag: '<path d="M4 14V2.5l8 2.8-8 2.9"/>',
  speed: '<path d="M2 11a6 6 0 0 1 12 0"/><path d="M8 11l3-4"/>',
  kick: '<path d="M1.5 13h13M3 13c3 0 6-2 8-6h2v6"/>',
  rail: '<path d="M1.5 7h13M4 7v6M12 7v6"/>',
  heart: '<path d="M8 13.5S2 10 2 6a3 3 0 0 1 6-1 3 3 0 0 1 6 1c0 4-6 7.5-6 7.5z"/>',
  inf: '<path d="M4.2 5.5a2.5 2.5 0 1 0 0 5c2.3 0 5.3-5 7.6-5a2.5 2.5 0 1 1 0 5c-2.3 0-5.3-5-7.6-5z"/>',
  peak: '<path d="M1.5 13.5l4.5-9 3 5 2-3 3.5 7z"/>',
  drop: '<path d="M8 2v10M4.5 8.5L8 12l3.5-3.5"/>',
  heli: '<path d="M2 4h10M7 4v2M4 9a4 3 0 0 0 8 0 4 3 0 0 0-8 0zM12 9h2.5"/>',
  target: '<circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="2"/>',
  jumps: '<path d="M1.5 13h3l4-5h5"/><path d="M11 5l2 3"/>',
  lines: '<path d="M3 2v12M8 2v12M13 2v12"/>',
  trophy: '<path d="M5 2.5h6v3a3 3 0 0 1-6 0zM5 3.5H2.5a2.5 2.5 0 0 0 2.6 3M11 3.5h2.5a2.5 2.5 0 0 1-2.6 3M8 8.5v3M5.5 13.5h5M6.5 11.5h3"/>',
  arrow: '<path d="M3 8h10M9 4l4 4-4 4"/>',
  user: '<circle cx="8" cy="5.5" r="2.6"/><path d="M2.8 14a5.2 5.2 0 0 1 10.4 0"/>',
  sun: '<circle cx="8" cy="8" r="3"/><path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1"/>',
  dusk: '<path d="M1.5 12.5h13M4 12.5a4 4 0 0 1 8 0M8 3.5v2M3.2 6.2l1.3 1.2M12.8 6.2l-1.3 1.2"/>',
  moon: '<path d="M12.8 10.4A5.6 5.6 0 0 1 5.6 3.2a5.6 5.6 0 1 0 7.2 7.2z"/>',
  ski: '<path d="M2 12.5l11.5-9M4.5 14l11-8.6"/>',
  board: '<rect x="1.6" y="6.1" width="12.8" height="3.8" rx="1.9" transform="rotate(-30 8 8)"/><path d="M6.1 9.6l-.7-1.2M10.6 7l-.7-1.2"/>',
  wing: '<circle cx="8" cy="3" r="1.2"/><path d="M8 4.6v6.2M8 5.6L2 10.8l6-1.4 6 1.4zM8 10.8l-1.6 3M8 10.8l1.6 3"/>',
  gear: '<circle cx="8" cy="8" r="2.2"/><path d="M8 1.8v2M8 12.2v2M1.8 8h2M12.2 8h2M3.6 3.6L5 5M11 11l1.4 1.4M3.6 12.4L5 11M11 5l1.4-1.4"/>',
  home: '<path d="M2 7.5L8 2.5l6 5M3.8 6.3V13.5h8.4V6.3"/>',
  x: '<path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/>',
  play: '<path d="M4.5 2.8v10.4L13 8z"/>',
  redo: '<path d="M12.5 3.5v3.2H9.3"/><path d="M12.3 6.6A5 5 0 1 0 13 9.5"/>',
  lift: '<path d="M1.5 4.8l13-3.3M8 3.2v3.6"/><path d="M5.2 6.8h5.6v3.4H5.2zM5.6 10.2v2.6M10.4 10.2v2.6"/>',
  back: '<path d="M13 8H3.2M7 4L3 8l4 4"/>',
  map: '<path d="M1.5 3.6l4.2-1.6 4.6 2 4.2-1.6v10l-4.2 1.6-4.6-2-4.2 1.6z"/><path d="M5.7 2v10.4M10.3 4v10.4"/>',
  plus: '<path d="M8 3v10M3 8h10"/>',
  minus: '<path d="M3 8h10"/>',
  fit: '<path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/>',
  pin: '<path d="M8 14.5s-4.5-4.6-4.5-8a4.5 4.5 0 0 1 9 0c0 3.4-4.5 8-4.5 8z"/><circle cx="8" cy="6.5" r="1.6"/>',
};
const PC_STAR = '<svg class="pc-star" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.4l1.95 4.1 4.5.55-3.3 3.1.85 4.45L8 11.4l-4 2.2.85-4.45-3.3-3.1 4.5-.55z"/></svg>';
const pcIcon = (k, cls = '') => `<svg class="pc-ic ${cls}" viewBox="0 0 16 16" aria-hidden="true">${PC_ICON[k] || ''}</svg>`;
function pcHash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function pcLen(Pr) { const P = typeof Pr.pts === 'function' ? null : Pr.pts; if (!P || P.length < 2) return 0; let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; }
function pcStars(Pr) {
  if (Pr.kind === 'freeride') return 5;
  if (Pr.kind === 'race') return /blue|cruiser/i.test(Pr.tag + Pr.name) ? 2 : Pr.disc === 'dh' ? 4 : 3;
  if (Pr.kind === 'park') return Pr.course ? 4 : 2;
  return { endless: 3, bigair: 3, skijump: 4 }[Pr.kind] || 3;
}
// Merkene: det viktigste om løypa, med ikon og ett eller to ord
function presetBadges(Pr) {
  const B = [], L = pcLen(Pr), km = L ? (L >= 1000 ? (L / 1000).toFixed(1).replace('.0', '') + ' km' : Math.round(L / 10) * 10 + ' m') : null;
  if (Pr.kind === 'race') {
    if (km) B.push(['route', km]);
    if (Pr.disc === 'sl' || Pr.disc === 'gs') { const sp = Pr.disc === 'gs' ? 30 : 19; B.push(['flag', L ? Math.max(6, Math.floor((L * 1.15 - 85) / sp) + 1) + ' gates' : 'Gates']); }
    else B.push(['speed', /cruiser/i.test(Pr.tag) ? 'Steady' : 'No gates']);
  } else if (Pr.kind === 'park') {
    // Slopestyle-løypene: antall hopp og rails (railseksjonene har to rader med tre linjer)
    if (Pr.course) { const P = Pr.course.plan, k = P.filter(S => S.k === 'jump').reduce((n, S) => n + S.kick.length, 0), r = P.filter(S => S.k === 'rails').reduce((n, S) => n + S.hits.flat().length, 0); B.push(['jumps', k + ' jumps'], ['rail', r + ' rails']); }
    else { const f = Pr.park || [], rails = f.filter(([t]) => PARK_TYPES[t] && (PARK_TYPES[t].kind === 'rail' || PARK_TYPES[t].kind === 'box')).length; B.push(['kick', (f.length - rails) + ' jumps'], ['rail', rails + ' rails']); }
  } else if (Pr.kind === 'endless') B.push(['heart', '3 lives'], ['inf', 'No end']);
  else if (Pr.kind === 'freeride') { if (Pr.drop) B.push(['drop', Pr.drop + ' m']); B.push(['heli', 'Heli']); }
  else if (Pr.kind === 'bigair') B.push(['jumps', '3 jumps'], ['trophy', 'Best 2']);
  else if (Pr.kind === 'skijump') B.push(['target', 'K120'], ['jumps', 'Telemark']);
  const st = pcStars(Pr);
  return B.map(([i, t]) => `<span class="pc-b">${pcIcon(i)}${esc(t)}</span>`).join('') + `<span class="pc-b pc-dif" aria-label="Difficulty ${st} of 5">${Array.from({ length: 5 }, (_, i) => i < st ? PC_STAR.replace('pc-star', 'pc-star on') : PC_STAR).join('')}</span>`;
}
// Illustrasjonen: himmel etter tid på døgnet, fjellkjeder, og en forgrunn etter typen løype
function presetArt(Pr) {
  const W = 320, H = 132, r = mulberry32(pcHash(Pr.id)), tod = presetTod;
  const sky = tod === 'night' ? ['#060D1E', '#16264A'] : tod === 'golden' ? ['#27365F', '#F0A35E'] : ['#5E9BD8', '#CFE4F4'];
  const far = tod === 'night' ? '#1D2B4A' : tod === 'golden' ? '#5E4F6E' : '#8FA9C4', mid = tod === 'night' ? '#2C3D60' : tod === 'golden' ? '#8C7488' : '#C9D8E6';
  const snow = tod === 'night' ? '#AFC2DA' : tod === 'golden' ? '#F6E2D2' : '#F4F8FB', shade = tod === 'night' ? '#7F94B4' : tod === 'golden' ? '#D9B6A8' : '#C9D7E5';
  const ridge = (y0, amp, n, col) => { let d = `M0 ${H} L0 ${y0}`; for (let i = 1; i <= n; i++) { const x = i / n * W, y = y0 - amp * (0.35 + r() * 0.65) * (i % 2 ? 1 : 0.45); d += ` L${x.toFixed(0)} ${y.toFixed(0)}`; } return `<path d="${d} L${W} ${H}Z" fill="${col}"/>`; };
  let g = `<defs><linearGradient id="sk${Pr.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
    <linearGradient id="sn${Pr.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${snow}"/><stop offset="1" stop-color="${shade}"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#sk${Pr.id})"/>`;
  if (tod === 'night') for (let i = 0; i < 26; i++) g += `<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * 55).toFixed(0)}" r="${(0.4 + r() * 0.8).toFixed(1)}" fill="#fff" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`;
  // Nordlys: noen tynne, myke bånd i stedet for én tykk strek
  if (tod === 'night' && r() < 0.6) { const y0 = 18 + r() * 14; for (let i = 0; i < 4; i++) g += `<path d="M${10 + i * 6} ${y0 + i * 4} Q${110 + r() * 60} ${y0 - 14 + r() * 10 + i * 3} ${310 - i * 8} ${y0 - 4 + i * 5}" stroke="${i % 2 ? '#46C8B0' : '#5BE3A0'}" stroke-width="${3 - i * 0.5}" stroke-linecap="round" fill="none" opacity="${(0.32 - i * 0.06).toFixed(2)}"/>`; }
  if (tod === 'golden') g += `<circle cx="${(60 + r() * 200).toFixed(0)}" cy="62" r="13" fill="#FFD9A0" opacity="0.85"/>`;
  g += ridge(70, 34, 9, far) + ridge(88, 30, 7, mid);
  const S = `fill="url(#sn${Pr.id})"`, k = Pr.kind;
  if (k === 'skijump') {
    g += `<path d="M0 ${H} L0 92 C70 96 120 104 170 116 L320 ${H}Z" ${S}/><path d="M28 30 L40 30 L120 98 L104 98Z" fill="#3A4656"/><path d="M34 31 L112 97" stroke="#E9EEF3" stroke-width="2"/>`;
    g += `<path d="M150 112 C190 118 230 124 270 128" stroke="#D12A2F" stroke-width="2" stroke-dasharray="4 3"/><circle cx="210" cy="118" r="2.5" fill="#13212B"/>`;
    if (tod !== 'day') g += `<path d="M260 40 l-40 80 h20z" fill="#FFF3C8" opacity="0.18"/><rect x="256" y="34" width="8" height="6" fill="#FFF3C8"/>`;
  } else if (k === 'bigair') {
    g += `<path d="M0 ${H} L0 108 L320 104 L320 ${H}Z" ${S}/>`;
    for (let i = 0; i < 6; i++) g += `<path d="M${70 + i * 18} ${40 + i * 10} V104" stroke="#55606E" stroke-width="1.5"/>`;
    g += `<path d="M60 36 L180 96 L196 96 L210 84 L216 104 L60 104Z" fill="#E8EEF4" stroke="#55606E" stroke-width="1"/><path d="M196 96 L210 84" stroke="#D12A2F" stroke-width="2"/>`;
    for (let i = 0; i < 40; i++) g += `<circle cx="${(230 + r() * 85).toFixed(0)}" cy="${(102 + r() * 14).toFixed(0)}" r="1.6" fill="${['#D12A2F', '#1E5BD0', '#F0B94C', '#13212B'][i % 4]}"/>`;
    g += `<circle cx="250" cy="50" r="3" fill="#13212B"/><path d="M246 53 l5 6 l7 -9" stroke="#13212B" stroke-width="2" fill="none"/>`;
  } else if (k === 'freeride') {
    g += `<path d="M0 ${H} L0 96 L60 64 L92 30 L118 46 L150 22 L178 52 L220 60 L320 104 L320 ${H}Z" ${S}/>`;
    g += `<path d="M150 22 L140 46 L152 60 M92 30 L100 52 M178 52 L170 72 L184 86" stroke="#3B4452" stroke-width="2.5" fill="none" opacity="0.8"/>`;
    g += `<path d="M150 26 C160 50 140 70 168 88 S190 110 230 122" stroke="#F07A2A" stroke-width="2" stroke-dasharray="5 4" fill="none"/>`;
    g += `<g transform="translate(232 30)"><path d="M-14 0 h28" stroke="#13212B" stroke-width="1.5"/><ellipse cx="0" cy="6" rx="7" ry="4" fill="#D12A2F"/><path d="M7 6 h8" stroke="#D12A2F" stroke-width="2"/></g>`;
  } else {
    // Bakke på skrå over bildet
    g += `<path d="M0 ${H} L0 74 C90 82 200 104 320 112 L320 ${H}Z" ${S}/>`;
    if (k === 'race' && (Pr.disc === 'sl' || Pr.disc === 'gs')) {
      for (let i = 0; i < 6; i++) { const t = i / 5, x = 40 + t * 240, y = 82 + t * 30 + (i % 2 ? -6 : 6), c = i % 2 ? '#1E5BD0' : '#D12A2F'; g += `<path d="M${x} ${y} v-12" stroke="${c}" stroke-width="2.4"/><path d="M${x} ${y - 12} l8 3 l-8 3" fill="${c}"/>`; }
      g += `<path d="M30 84 C80 70 90 104 140 94 S200 116 250 106 S290 124 316 122" stroke="#13212B" stroke-width="1.4" stroke-dasharray="3 3" fill="none" opacity="0.55"/>`;
    } else if (k === 'race') {
      g += `<path d="M20 78 C90 90 120 84 170 100 S260 112 316 122" stroke="#13212B" stroke-width="1.6" stroke-dasharray="6 4" fill="none" opacity="0.6"/>`;
      for (let i = 0; i < 5; i++) g += `<path d="M${50 + i * 60} ${86 + i * 8} l0 -5" stroke="#F07A2A" stroke-width="2"/>`;
      g += `<g transform="translate(150 96) rotate(18)"><path d="M-9 0 h18" stroke="#13212B" stroke-width="1.6"/><circle cx="0" cy="-8" r="2.4" fill="#D12A2F"/><path d="M-2 -6 l2 5 l3 -1" stroke="#D12A2F" stroke-width="2" fill="none"/></g>`;
    } else if (k === 'endless') {
      for (let i = 0; i < 6; i++) { const t = i / 5, sc = 1 - t * 0.75, x = 290 - t * 220, y = 116 - t * 34; g += `<path d="M${x - 16 * sc} ${y} L${x + 6 * sc} ${y} L${x + 10 * sc} ${y - 9 * sc} L${x - 2 * sc} ${y - 9 * sc}Z" fill="#E3EBF2" stroke="#7E8FA3" stroke-width="0.8" opacity="${1 - t * 0.6}"/>`; }
      g += `<path d="M238 40a8 8 0 1 0 0 16c7 0 15-16 22-16a8 8 0 1 1 0 16c-7 0-15-16-22-16z" stroke="#5BE3A0" stroke-width="2.2" fill="none"/>`;
    } else {
      // Slopestyle: hopp, rail og boks nedover bakken
      const fx = [[60, 'kick'], [120, 'rail'], [178, 'kick'], [236, 'box'], [290, 'kick']];
      for (const [x, t] of fx) { const y = 78 + (x / W) * 36; if (t === 'kick') g += `<path d="M${x - 16} ${y + 3} L${x + 6} ${y + 3} L${x + 10} ${y - 8} L${x - 2} ${y - 8}Z" fill="#E6EDF3" stroke="#7E8FA3" stroke-width="0.8"/>`; else if (t === 'rail') g += `<path d="M${x - 16} ${y - 4} L${x + 16} ${y}" stroke="#13212B" stroke-width="2.2"/><path d="M${x - 10} ${y - 3} v6 M${x + 10} ${y - 1} v6" stroke="#13212B" stroke-width="1.4"/>`; else g += `<path d="M${x - 14} ${y - 4} L${x + 14} ${y} L${x + 14} ${y + 4} L${x - 14} ${y}Z" fill="#F0B94C" stroke="#7A5A1E" stroke-width="0.8"/>`; }
      if (tod !== 'day') g += `<path d="M300 30 l-30 80 h18z" fill="#FFF3C8" opacity="0.16"/>`;
    }
  }
  // Løypa selv i et lite kart i hjørnet
  const P = typeof Pr.pts === 'function' ? null : Pr.pts;
  if (P && P.length > 2 && k !== 'bigair' && k !== 'skijump') {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const bw = 58, bh = 40, sc = Math.min((bw - 10) / Math.max(1, x1 - x0), (bh - 10) / Math.max(1, z1 - z0)), ox = W - bw - 8 + (bw - (x1 - x0) * sc) / 2, oz = 8 + (bh - (z1 - z0) * sc) / 2;
    const pts = P.map(([x, z]) => `${(ox + (x - x0) * sc).toFixed(1)},${(oz + (z - z0) * sc).toFixed(1)}`);
    g += `<rect x="${W - bw - 8}" y="8" width="${bw}" height="${bh}" rx="6" fill="rgba(8,16,26,.55)" stroke="rgba(255,255,255,.18)"/><polyline points="${pts.join(' ')}" fill="none" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>`;
    const [sx, sz] = pts[0].split(','), [ex, ez] = pts[pts.length - 1].split(',');
    g += `<circle cx="${sx}" cy="${sz}" r="2.4" fill="#5BE3A0"/><circle cx="${ex}" cy="${ez}" r="2.4" fill="#F0523A"/>`;
  }
  return `<svg class="pc-art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${g}</svg>`;
}
// Bildet av løypa, tatt i spillet ved den tida på døgnet du har valgt
const runPic = Pr => `runs/${Pr.id}-${presetTod}.jpg`;
function presetCardList(list) {
  return list.map(Pr => {
    const byPts = presetPoints(Pr), top = boardTop(presetKey(Pr.id), 1, byPts)[0], best = presetBest(Pr.id), f = x => byPts ? NF.format(x) + ' p' : fmtRace(x);
    const R = REGIONS.find(r => r.id === Pr.region) || {}, sub = R.synth ? (Pr.name.toLowerCase().includes(Pr.tag.toLowerCase()) ? '' : Pr.tag) : `${Pr.tag} · ${R.name || Pr.region}`;
    const mine = top && best != null && best !== top.t ? `<small>${pcIcon('user')}${f(best)}</small>` : '';
    const rec = top ? `<div class="pc-rec">${pcIcon('trophy', 'gold')}<b>${f(top.t)}</b><span>${esc(boardName(top.id))}</span>${mine}</div>`
      : best != null ? `<div class="pc-rec">${pcIcon('trophy', 'gold')}<b>${f(best)}</b><span>${pcIcon('user')}</span></div>`
      : `<div class="pc-rec none">${pcIcon('trophy')}<b>–</b></div>`;
    return `<div class="map-card pcard${PLAY && PLAY.id === Pr.id ? ' cur' : ''}" data-m="run:${Pr.id}" role="button" tabindex="0" aria-label="${esc(Pr.name)}">
      <div class="pc-head"><h3${Pr.name.length >= 23 ? ' class="long"' : ''}>${esc(Pr.name)}</h3>${sub ? `<div class="pc-sub">${esc(sub)}</div>` : ''}</div>
      <div class="pc-top"><img src="${runPic(Pr)}" alt="" loading="lazy" decoding="async" data-pc="${Pr.id}"></div>
      <div class="pc-bs">${presetBadges(Pr)}</div>
      <div class="pc-foot">${rec}<button type="button" class="pc-ride" tabindex="-1">Ride</button></div></div>`;
  }).join('');
}
// Mangler bildet (for eksempel uten nett), tegnes illustrasjonen i stedet
function presetPicFallback(root) {
  for (const im of root.querySelectorAll('.pc-top img[data-pc]')) {
    const fb = () => { const Pr = PRESETS.find(p => p.id === im.dataset.pc); if (Pr && im.isConnected) im.outerHTML = presetArt(Pr); };
    if (im.complete && !im.naturalWidth) fb(); else im.addEventListener('error', fb, { once: true });
  }
}
let presetY = 0;
const SKI_SHORT = { allround: 'All-mountain', park: 'Park', race: 'Race', powder: 'Powder' }, TOD_ICON = { day: 'sun', golden: 'dusk', night: 'moon' };
// Åpnet fra kartet før du har begynt å spille: bildet av fjellet står bak. Kartet setter presetNextHome rett før kallet,
// og valget beholdes når menyen tegnes på nytt (keep).
let presetHome = false, presetNextHome = false;
function presetMenu(keep) {
  if (!keep) { presetY = 0; presetHome = presetNextHome; presetNextHome = false; }
  const inRun = !!(PLAY && mode === 'ski' && sk.comp && sk.comp.E.preset);
  if (inRun) { PLAY.menu = true; sk.vel.set(0, 0, 0); }
  const shown = PRESETS.filter(Pr => { const r = REGIONS.find(q => q.id === Pr.region) || {}; return WORLD_ON || !r.world; }), done = shown.filter(Pr => presetBest(Pr.id) != null).length;
  const ib = (m, icon, label, cls = '') => `<button class="btn ib${cls}" data-m="${m}" aria-label="${label}" title="${label}">${pcIcon(icon)}</button>`;
  const btns = (inRun ? `<button class="btn pri" data-m="resume" data-primary>${pcIcon('play')}Resume</button>${ib('again', 'redo', 'Restart')}` : '')
    + ib('settings', 'gear', 'Settings') + (PLAY ? ib('quit', 'home', 'Main menu') : `<button class="btn ib" data-m="close" data-primary aria-label="Close" title="Close">${pcIcon('x')}</button>`);
  const tod = `<div class="seg" role="group" aria-label="Time of day">${Object.entries(TOD).map(([k, v]) => `<button class="seg-b${presetTod === k ? ' on' : ''}" data-m="tod:${k}" aria-pressed="${presetTod === k}" aria-label="${v}" title="${v}">${pcIcon(TOD_ICON[k])}</button>`).join('')}</div>`;
  const skis = `<div class="seg" role="group" aria-label="Skis">${pcIcon('ski', 'seg-ic')}${Object.entries(SKI_TYPES).map(([k, v]) => `<button class="seg-b txt${skiType === k ? ' on' : ''}" data-m="skis:${k}" aria-pressed="${skiType === k}" title="${esc(v.name)}">${esc(SKI_SHORT[k] || v.name)}</button>`).join('')}</div>`;
  const head = `<div class="runs-head"><button class="btn mm-back" data-m="mtnmap">${pcIcon('back')}Stomp Mountain</button><h1>Runs</h1>
    <div class="runs-prog" aria-label="${done} of ${shown.length} runs ridden"><div class="bar"><i style="width:${(done / Math.max(1, shown.length) * 100).toFixed(1)}%"></i></div><span><b>${done}</b>/${shown.length}</span></div>
    <div class="runs-btns">${btns}</div></div>
    <div class="runs-ctl">${tod}${skis}</div>`;
  showModal(`<div class="card runs" role="dialog" aria-modal="true" aria-label="Runs">${head}<div class="body"><div class="maps">${presetCards()}</div></div></div>`, m => {
    // Lista ligger bak kartet over Stomp Mountain: lukker du den, er du tilbake på kartet
    if (m === 'close' || m === 'mtnmap') { mtnMap(); return; }
    if (m && m.startsWith('tod:')) { setTod(m.slice(4)); presetMenu(true); return; }
    if (m && m.startsWith('skis:')) { setSkiType(m.slice(5)); if (inRun) flash(SKI_TYPES[skiType].name, '', 1.2); presetMenu(true); return; }
    if (m === 'settings') { if (PLAY) PLAY.menu = false; showSettings(); return; }
    if (m === 'again' && PLAY) { PLAY.menu = false; resetComp(); return; }
    presetAction(m);
  });
  presetPicFallback($('modal')); menuBg(!inRun && presetHome);
  // Bildene for de andre tidene på døgnet lastes i bakgrunnen, så byttet går rett
  if (!presetMenu.pre) { presetMenu.pre = true; setTimeout(() => { for (const Pr of shown) for (const t of Object.keys(TOD)) if (t !== presetTod) { const im = new Image(); im.decoding = 'async'; im.src = `runs/${Pr.id}-${t}.jpg`; } }, 2500); }
  // Bytter du tid eller ski, blir du stående der du var i lista
  const card = $('modal').querySelector('.card.runs');
  if (card) { card.scrollTop = presetY; card.addEventListener('scroll', () => { presetY = card.scrollTop; }, { passive: true }); }
}
function presetHUD(C) {
  if (C.kind === 'bigair' || C.kind === 'skijump') {
    const top = boardTop(presetKey(C.preset.id), 1, true)[0], rec = top ? ` · record ${NF1.format(top.t)} p` : '';
    if (C.kind === 'bigair') return `<b>${esc(C.preset.name)}</b><span class="num">Jump ${Math.min(C.run + 1, 3)} of 3</span><small>${C.scores && C.scores.length ? C.scores.map(x => NF1.format(x)).join(' · ') + ' · ' : ''}${medalLine(C, true)}${rec}</small>`;
    return `<b>${esc(C.preset.name)}</b><span class="num">K${C.o.T.K}</span><small>${medalLine(C, true)}${rec}</small>`;
  }
  if (C.kind === 'freeride') {
    const top = boardTop(presetKey(C.preset.id), 1, true)[0], m = C.fr && C.fr.m, on = m && m.on + m.off > 0 ? Math.round(m.on / (m.on + m.off) * 100) : null;
    const st = !C.fr || C.fr.phase === 'plan' ? 'Planning your line' : C.fr.phase === 'heli' ? 'In the heli · space skips' : `${on != null ? `On your line ${on} %` : 'Follow the orange flags'}${m && m.drop > 3 ? ` · biggest drop ${Math.round(m.drop)} m` : ''}`;
    return `<b>${esc(C.preset.name)}</b><span class="num">${fmtRace(C.t)}</span><small>${st} · ${medalLine(C, true)}${top ? ` · record ${(+top.t).toFixed(2)} p` : ''}</small>`;
  }
  const t = C.t + (C.penalty || 0), byPts = C.kind === 'park' || C.kind === 'endless', top = boardTop(presetKey(C.preset.id), 1, byPts)[0];
  const rec = top ? ` · record ${byPts ? NF.format(top.t) + ' p' : fmtRace(top.t)}` : '';
  const g = C.kind === 'race' && C.gates.length ? `Gate ${Math.min(C.gi + 1, C.gates.length)} of ${C.gates.length}${C.penalty ? ` · +${C.penalty} s` : ''} · ` : '';
  const left = C.kind === 'park' ? `${Math.max(0, Math.ceil(C.limit - C.t))} s left · ` : C.kind === 'endless' ? `Lap ${C.lap} · ${fmtDist(C.dist)} · ${'●'.repeat(Math.max(0, C.lives - C.crashes))}${'○'.repeat(Math.min(C.lives, C.crashes))} · ` : '';
  return `<b>${esc(C.preset.name)}</b><span class="num">${byPts ? NF.format(C.tricks) + ' p' : fmtRace(t)}</span><small>${g}${left}${medalLine(C, true)}${rec}${ghostHUD(C)}</small>`;
}

/* ---------- Uendelig slopestyle ---------- */
// Bakken går i ring: nye hopp, bokser og rails legges ut et stykke foran deg og fjernes bak deg.
// Når du når bunnen, forsvinner du i en snøsky og fortsetter fra toppen i samme fart, med en helt ny rekke elementer.
const ENDLESS_MIX = [['kickM', 4], ['kickL', 4], ['kickS', 1], ['bigair', 1], ['box', 2], ['rail', 2], ['flatbar', 2], ['donkey', 2], ['rainbow', 2], ['kink', 2], ['downrail', 2], ['dfd', 1], ['uprail', 1], ['aframe', 1], ['tube', 2], ['tubedown', 2], ['tuberainbow', 1], ['cannon', 1], ['log', 1], ['downbox', 2], ['stairs', 1], ['pad', 1]];
const ENDLESS_GAP = { kickS: 30, kickM: 42, kickL: 54, bigair: 72, box: 26, rail: 28, flatbar: 26, donkey: 28, rainbow: 28, kink: 32, downrail: 30, dfd: 34, uprail: 28, aframe: 32, tube: 26, tubedown: 30, tuberainbow: 28, cannon: 30, log: 24, downbox: 28, stairs: 32, pad: 24 };
function endlessPick() {
  let r = Math.random() * ENDLESS_MIX.reduce((s, x) => s + x[1], 0);
  for (const [t, w] of ENDLESS_MIX) { if (r < w) return t; r -= w; }
  return 'kickM';
}
function endlessSpawn(C) {
  const P = C.P, type = endlessPick(), s = C.spawnS, lat = (Math.random() - 0.5) * P.width * (PARK_TYPES[type].kind === 'rail' ? 0.4 : 0.25);
  const q = slopeFrame(P, s, lat), o = addPark(type, q.x, q.z, q.tx, q.tz, { free: true });
  o.endS = s; C.feats.push(o);
  // Neste element kommer etter hele hoppet, med unnarenn og utkjøring
  C.spawnS += Math.max(ENDLESS_GAP[type], (o.len || 0) + 10) + 8 + Math.random() * 16;
}
function endlessClear(C) {
  for (const o of C.feats || []) { removeMesh(o); const i = G.park.indexOf(o); if (i >= 0) G.park.splice(i, 1); }
  C.feats = [];
}
function endlessFill(C, from) { C.spawnS = from; C.k = 0; while (C.spawnS < from + 420 && C.spawnS < C.P.len2 - 80) endlessSpawn(C); }
function endlessReset(C) { endlessClear(C); C.lap = 1; C.dist = 0; endlessFill(C, 70); }
function endlessStep(C, dt) {
  if (C.crashes >= C.lives) { finishPreset(); return; }
  if (sk.crash <= 0) C.dist += sk.vel.length() * dt;
  // Nærmeste punkt i løypa, søkt rundt forrige treff
  const P = C.P, S = P.samples, p = sk.pos;
  let k = C.k || 0, bd = 1e18;
  for (let j = Math.max(0, k - 30); j < Math.min(S.length, k + 60); j++) { const d = (S[j].x - p.x) ** 2 + (S[j].z - p.z) ** 2; if (d < bd) { bd = d; k = j; } }
  C.k = k; const s = S[k].d;
  while (C.spawnS < Math.min(s + 420, P.len2 - 80)) endlessSpawn(C);
  for (const o of C.feats.slice()) if (o.endS < s - 80) { removeMesh(o); G.park.splice(G.park.indexOf(o), 1); C.feats.splice(C.feats.indexOf(o), 1); }
  if (s > P.len2 - 50 && sk.ground && !sk.rail && sk.crash <= 0) endlessLoop(C);
}
function endlessLoop(C) {
  const sp = Math.max(8, sk.vel.length()), a = slopeFrame(C.P, 25), psi = Math.atan2(a.tx, a.tz), combo = sk.combo;
  whiteout();
  endlessClear(C); C.lap++; endlessFill(C, 90);
  placeSkier(a.x, a.z, psi); sk.vel.set(a.tx * sp, 0, a.tz * sp); sk.combo = combo;
  flash(`Lap ${C.lap}`, 'New jumps and rails ahead', 1.2);
}
function whiteout() { const w = $('whiteout'); if (!w) return; w.classList.add('on'); setTimeout(() => w.classList.remove('on'), 360); }
// Teksten når du står på start
function presetIntro(C) {
  if (C.kind === 'bigair') return 'Three jumps, the two best count';
  if (C.kind === 'skijump') return 'Space releases the bar, space again at the takeoff';
  if (C.kind === 'endless') return 'Three crashes and it’s over';
  if (C.kind === 'park') return 'Do as many tricks as you can before the finish';
  if (C.kind === 'freeride') return 'Follow your line. The judges are watching.';
  return C.gates && C.gates.length ? 'Ride through all the gates' : 'Straight down, as fast as you can';
}

// Hoppbakken på Ski Jump Arena: prøv nedover lia og velg plassen der bakken passer terrenget best
function presetJumpHill(Pr) {
  const type = Pr.jump; let best = null;
  for (let z = -760; z <= -120; z += 8) {
    const f = jumpFit(type, 0, z, 0, 1), e = jumpErrors(type, 0, z, 0, 1, f).filter(m => !/afford|research/i.test(m));
    if (e.length) continue;
    if (!best || f.earth < best.f.earth) best = { z, f };
  }
  return addJump(type, 0, best ? best.z : -420, 0, 1, { free: true });
}
