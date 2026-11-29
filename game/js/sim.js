/* ================= Spillregler ================= */
const LIFT_TYPES = {
  carpet: { name: 'Magic carpet', cap: 1200, speed: 1.2, base: 0.45e6, perM: 2000, maxLen: 160, maxGrad: 0.3, hourly: 300, spacing: 0, towerH: 0, side: 0.6, hang: 0, color: 0x2F7FC9, size: [1, 1, 1] },
  tram: { name: 'Cable car', cap: 600, speed: 5.5, base: 13e6, perM: 22500, maxLen: 4200, maxGrad: 2.5, hourly: 3500, spacing: 0, towerH: 12, side: 3.2, hang: 3.6, color: 0xC23B2E, size: [3.6, 3.2, 5.2] },
  tbar: { name: 'T-bar', cap: 900, speed: 3, base: 1.4e6, perM: 3500, maxLen: 1500, maxGrad: 0.75, hourly: 1500, spacing: 24, towerH: 7, side: 1.6, hang: 1.4, color: 0x6B7A86, size: [0.15, 1.7, 0.15] },
  chair: { name: 'Chairlift', cap: 2400, speed: 5, base: 4.2e6, perM: 10000, maxLen: 2600, maxGrad: 1.3, hourly: 4500, spacing: 30, towerH: 11, side: 2.6, hang: 2.4, color: 0x2D5B8C, size: [2.4, 0.7, 0.9] },
  chair6: { name: 'Express chair', cap: 3200, speed: 6, base: 7e6, perM: 14000, maxLen: 3200, maxGrad: 1.3, hourly: 6500, spacing: 36, towerH: 13, side: 3.4, hang: 2.6, color: 0x1F6E5A, size: [3.4, 0.7, 0.9] },
  gondola: { name: 'Gondola', cap: 2800, speed: 6, base: 8.5e6, perM: 17000, maxLen: 5000, maxGrad: 1.6, hourly: 8000, spacing: 60, towerH: 15, side: 3, hang: 3.2, color: 0xA8237E, size: [2.2, 2.4, 2.2] },
};
// Heiser der gjestene står på bakken (trekk og rullebånd)
const onGroundLift = t => t === 'tbar' || t === 'carpet';
/* ---------- Forskningstreet ---------- */
const TECH = [
  { id: 'carpet', branch: 'Lifts', name: 'Magic carpet', cost: 0.8e6, days: 3, req: [], desc: 'A moving walkway for beginners. Cheap and safe, and draws families.' },
  { id: 'chair', branch: 'Lifts', name: 'Chairlift', cost: 3e6, days: 6, req: [], desc: 'Four-seaters carrying 2,400 people an hour.' },
  { id: 'rfid', branch: 'Lifts', name: 'RFID ticket gates', cost: 2.5e6, days: 5, req: ['chair'], desc: 'Faster boarding: every lift carries 15 % more.' },
  { id: 'gondola', branch: 'Lifts', name: 'Gondola', cost: 6e6, days: 10, req: ['chair'], desc: 'Eight-seaters that run in the dark and carry tourists to the view.' },
  { id: 'chair6', branch: 'Lifts', name: 'Express chair', cost: 8e6, days: 12, req: ['rfid'], desc: 'Detachable bubble six-seater: 3,200 an hour at 6 m/s.' },
  { id: 'service', branch: 'Lifts', name: 'Smart maintenance', cost: 3e6, days: 8, req: ['rfid'], desc: 'Lift operating costs drop 25 %.' },
  { id: 'wind', branch: 'Lifts', name: 'Wind-proof lifts', cost: 7e6, days: 12, req: ['gondola'], desc: 'Lifts with a top below 900 m also run in storms.' },
  { id: 'tram', branch: 'Lifts', name: 'Cable car', cost: 12e6, days: 16, req: ['gondola'], desc: 'Big cabins on long spans all the way to the top, like Fjellheisen.' },
  { id: 'lights', branch: 'Pistes and snow', name: 'Floodlights', cost: 2e6, days: 5, req: [], desc: 'Lit pistes stay open in the polar night and in the evening.' },
  { id: 'snow', branch: 'Pistes and snow', name: 'Snow guns', cost: 3e6, days: 6, req: [], desc: 'Artificial snow keeps the pistes open before the natural snow arrives.' },
  { id: 'snow2', branch: 'Pistes and snow', name: 'Automatic snowmaking', cost: 5e6, days: 10, req: ['snow'], desc: '40 % cheaper snow, and the guns work in May too.' },
  { id: 'park', branch: 'Pistes and snow', name: 'Terrain park', cost: 2.5e6, days: 6, req: [], desc: 'Big jumps and a halfpipe. A good park draws young skiers and makes slopestyle possible.' },
  { id: 'jump', branch: 'Pistes and snow', name: 'Ski jumping', cost: 5e6, days: 8, req: [], desc: 'Lets you build a normal hill (K90) and a large hill (K120), and host adult ski jumping competitions.' },
  { id: 'aval', branch: 'Pistes and snow', name: 'Avalanche protection', cost: 3e6, days: 6, req: [], desc: 'Snow fences and avalanche blasting: avalanches over pistes and lifts become rare, and you can trigger slides before opening.' },
  { id: 'groom', branch: 'Pistes and snow', name: 'Winch grooming', cost: 4e6, days: 8, req: ['snow'], desc: 'Groomers with a winch can groom black pistes. Without it the black pistes get bumpy.' },
  { id: 'hotel', branch: 'Guests', name: 'Lodging', cost: 4e6, days: 8, req: [], desc: 'Lets you build a hotel.' },
  { id: 'school', branch: 'Guests', name: 'Ski school', cost: 2e6, days: 5, req: ['carpet'], desc: '10 % more guests, and beginners are happier.' },
  { id: 'aurora', branch: 'Guests', name: 'Northern lights tourism', cost: 3.5e6, days: 7, req: ['lights'], desc: '30 % more tourists and more joy when the northern lights dance.' },
];
const LIFT_TECH = { carpet: 'carpet', chair: 'chair', chair6: 'chair6', gondola: 'gondola', tram: 'tram' };
const BLDG_TECH = { hotel: 'hotel' };
const has = id => !G || !G.research || G.research.done.includes(id);
const techById = id => TECH.find(t => t.id === id);
const techReady = t => t.req.every(has);
function startResearch(id) {
  const t = techById(id);
  if (!t || has(id) || G.research.active || !techReady(t)) return false;
  if (G.money < t.cost) { toast('You can’t afford this research.', 'bad'); return false; }
  spend(t.cost); G.research.active = id; G.research.prog = 0;
  toast(`Research started: ${t.name}. Done in ${t.days} days.`);
  saveLocal(); return true;
}
function stepResearch(dtMin) {
  const R = G.research; if (!R || !R.active) return;
  const t = techById(R.active);
  R.prog += dtMin / (t.days * 1440);
  if (R.prog >= 1) {
    R.done.push(t.id); R.active = null; R.prog = 0;
    toast(`Research done: ${t.name}! ${TECH_UNL[t.id] || ''}`, 'gold');
    if (typeof startNextResearch === 'function') startNextResearch();
    refreshToolLocks(); checkGoals(); renderPanel(); saveLocal();
  }
}
const BLDG_TYPES = {
  cafe: { name: 'Café', cost: 3e6, daily: 9000, desc: 'Guests eat and warm up. Brings income and happier guests.' },
  rental: { name: 'Ski rental', cost: 2e6, daily: 6000, desc: 'Beginners and tourists rent gear.' },
  parking: { name: 'Parking', cost: 1.5e6, daily: 2000, desc: 'Room for 800 more guests who come by car. It needs a road to the road network. Lifts within 350 m become entrances to the resort.' },
  busstop: { name: 'Bus stop', cost: 8e5, daily: 6000, desc: 'A bus route from town brings up to 450 guests a day, without parking. It needs a road. Lifts within 350 m become entrances.' },
  station: { name: 'Train station', cost: 2.2e7, daily: 30000, desc: 'A platform and a station building. With a railway from the edge of the map, trains bring up to 2,600 guests a day, more tourists and a better reputation. Lifts within 500 m become entrances.' },
  hotel: { name: 'Hotel', cost: 25e6, daily: 40000, desc: 'Up to 220 overnight guests a day, plus room sales.' },
  range: { name: 'Biathlon range', cost: 6e6, daily: 5000, desc: 'A range with five targets 50 m away. Put it at the start of a cross-country trail for biathlon races, and practice shooting yourself.' },
  kennel: { name: 'Dog kennel', cost: 4e6, daily: 7000, desc: 'A kennel with 40 sled dogs. Tourists buy dog sledding, and you can drive the team yourself.' },
  scooter: { name: 'Snowmobile safari', cost: 5e6, daily: 6000, desc: 'A garage with snowmobiles. Tourists buy safaris, and you can drive yourself.' },
  toprest: { name: 'Mountain restaurant', cost: 15e6, daily: 14000, desc: 'A restaurant with panoramic windows at a top station. Tourists who take the lift up have dinner with a view.' },
  cabins: { name: 'Cabin area', cost: 10e6, daily: 3000, desc: 'Eight cabin plots. The cabins sell one at a time and pay right away, and the owners become regulars who pay owner fees. Near a piste it’s ski-in/ski-out and a higher price.' },
  chalet: { name: 'Alpine chalet', cost: 4.5e6, daily: 2500, desc: 'A wooden chalet with a white stone base, balconies and flower boxes. 10 beds for guests who stay the night. It needs a road.' },
  nordic: { name: 'Nordic cabin', cost: 2.4e6, daily: 1200, desc: 'A stained wooden cabin with a turf roof, a deck and a woodpile. 6 beds. It needs a road.' },
  modern: { name: 'Modern cabin', cost: 5.5e6, daily: 2200, desc: 'Dark wood, big windows, a cantilevered upper floor and a hot tub on the deck. 8 beds that rent for more. It needs a road.' },
  apart: { name: 'Apartments', cost: 8.5e6, daily: 4500, desc: 'Three floors of holiday apartments with balconies. 24 beds. It needs a road.' },
  grocery: { name: 'Grocery store', cost: 3e6, daily: 5000, desc: 'Food and supplies for the guests who stay the night, and sleds for rent. Earns more the more beds there are in the village.' },
  bakery: { name: 'Bakery', cost: 2.2e6, daily: 3500, desc: 'Fresh bread and coffee. Guests eat here like at a café, and the village gets cozier.' },
  apres: { name: 'Après bar', cost: 4e6, daily: 7000, desc: 'A log lodge with a big deck, a fire pit and string lights. Busy every afternoon after the lifts close.' },
  log: { name: 'Log cabin', cost: 2.8e6, daily: 1300, desc: 'Round logs notched at the corners, a turf roof that turns green in summer, small paned windows and a woodpile. 6 beds. It needs a road.' },
  townhouse: { name: 'Townhouses', cost: 7.2e6, daily: 3600, desc: 'Three homes in a row in different colors, with lap siding, balconies and a picket fence. 18 beds. It needs a road.' },
  inn: { name: 'Mountain inn', cost: 6e6, daily: 9000, desc: 'A two-story inn with a glass veranda and a big stone chimney. Dinner for guests who stay the night, and lunch for skiers.' },
  sauna: { name: 'Sauna & hot tubs', cost: 2.6e6, daily: 2500, desc: 'A wood-fired sauna with two hot tubs on the deck. Guests who stay the night pay for an evening soak.' },
  hall: { name: 'Village hall', cost: 3.4e6, daily: 1800, desc: 'A white hall with a bell tower and a clock. Concerts and quiz nights make every house within 250 m cozier.' },
  craft: { name: 'Craft shop', cost: 1.8e6, daily: 1500, desc: 'An old storehouse on stilts that sells knitwear and woodwork. Tourists love it.' },
  shop: { name: 'Sports shop', cost: 2e6, daily: 3500, desc: 'Sells goggles, mittens, hats, wax and souvenirs. You choose the goods and prices under Economy.' },
};
const PARK_CAP = 800;
const DIFF = [
  { key: 'green', name: 'Green', max: 0.22, hex: 0x1E9A4B, css: '#1E9A4B', width: 34 },
  { key: 'blue', name: 'Blue', max: 0.36, hex: 0x1E5BD0, css: '#1E5BD0', width: 30 },
  { key: 'red', name: 'Red', max: 0.52, hex: 0xD12A2F, css: '#D12A2F', width: 26 },
  { key: 'black', name: 'Black', max: 99, hex: 0x15181B, css: '#15181B', width: 22 },
];
const SKILL_W = [[1, 0.45, 0.04, 0], [0.35, 1, 0.8, 0.12], [0.08, 0.4, 1, 1]];
// Akebakker: brede, slake løyper for kjelker. Familiene bruker bare dem, skiløperne aldri.
const SLED = { hex: 0xC8742A, css: '#C8742A', width: 10, maxG: 0.5 };
const slopeW = (a, P) => a.kind === 'sled' ? (P.sled ? 1 : 0) : a.kind === 'bike' ? (P.bike ? 1 : 0) : P.sled || P.bike ? 0 : SKILL_W[a.skill][P.diff];
const SLED_NAMES = ['Sled Hill', 'Toboggan Run', 'Family Hill', 'Steering Sled', 'Kids’ Hill', 'Pulk Hill', 'Snow Angel', 'Sugar Cube'];
const MONTH_F = { 10: 0.6, 11: 0.85, 0: 0.9, 1: 1.0, 2: 1.25, 3: 1.15, 4: 0.65, 5: 0.4 };
const SNOWLINE = [[0, 40], [5, 0], [178, 0], [192, 70], [206, 200], [218, 340], [226, 430], [240, 700], [262, 1000], [290, 1150], [318, 1100], [334, 800], [348, 420], [365, 120]];
const SEASON_DAYS = 226;
const WEATHER_NAME = { clear: 'Clear', cold: 'Cold and clear', cloudy: 'Overcast', fog: 'Fog', snow: 'Snowing', wind: 'Strong wind', storm: 'Storm', rain: 'Sleet' };
const TICKET_TOUR = 395;
const JACKETS = [[0.89, 0.34, 0.18], [0.12, 0.36, 0.82], [0.94, 0.73, 0.3], [0.17, 0.54, 0.34], [0.66, 0.14, 0.49], [0.95, 0.95, 0.95], [0.1, 0.1, 0.12], [0.16, 0.71, 0.78], [1, 0.48, 0.64]];
const SLOPE_NAMES = ['Aurora Run', 'Polar Night', 'Polar Bear', 'Birch Forest', 'Coffee Run', 'Midnight Sun', 'The Sound', 'Arctic Ocean', 'Ptarmigan', 'Reindeer', 'Arctic Fox', 'Pole Star', 'The Bridge', 'The Whale', 'The View', 'Blue Hour', 'Snow White', 'Lyngen Alps', 'Cormorant', 'Mack Bend', 'Polaria', 'White Hill', 'River Run', 'Cornice', 'Fokkstua'];

let G = null;            // lagret spilltilstand
let agents = [];         // gjester (lagres ikke)
let speedIdx = 1;
const SPEEDS = [0, 1, 4, 15, 60];

const liftById = id => G.lifts.find(l => l.id === id);
const slopeById = id => G.slopes.find(p => p.id === id);
const minuteOf = () => G.t % 1440;
const seasonStart = () => new Date(2026 + G.season, 10, 1);
function dateOf(day) { const d = seasonStart(); d.setDate(d.getDate() + day); return d; }
// Snøgrensa følger Tromsø-tabellen, løftet med kartets klima (Alpene ligger nær tusen meter høyere)
function snowlineAt(day) {
  for (let i = 0; i < SNOWLINE.length - 1; i++) {
    const [d0, h0] = SNOWLINE[i], [d1, h1] = SNOWLINE[i + 1];
    if (day <= d1) return lerp(h0, h1, clamp((day - d0) / (d1 - d0), 0, 1)) + clim().snow;
  }
  return 720 + clim().snow;
}
function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dn = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - dn);
  return Math.ceil(((t - new Date(Date.UTC(t.getUTCFullYear(), 0, 1))) / 864e5 + 1) / 7);
}
function holidayOf(date) {
  const m = date.getMonth(), d = date.getDate();
  if (m === 11 && d === 24) return { f: 0.4, name: 'Christmas Eve' };
  if (m === 11 && d === 25) return { f: 0.9, name: 'Christmas Day' };
  if ((m === 11 && d >= 26) || (m === 0 && d <= 1)) return { f: 1.8, name: 'Christmas week' };
  const diff = Math.round((date - easter(date.getFullYear())) / 864e5);
  if (diff >= -7 && diff <= 1) return { f: 2.1, name: 'Easter' };
  if (isoWeek(date) === 9 && m <= 2) return { f: 1.6, name: 'Winter break' };
  return null;
}
function rollWeather(day) {
  if (day === 0 && G.season === 0) return { type: 'clear', aurora: clim().aurora ? 0.8 : 0, temp: -4, wind: 3, fresh: 0, windDir: 1 };
  const r = mulberry32(G.seed + day * 7919 + G.season * 104729);
  const m = dateOf(day).getMonth(), spring = m >= 3 && m <= 4 || m === 9, P = m >= 5 && m <= 8 ? WEATHER_P.summer : spring ? WEATHER_P.spring : WEATHER_P.winter;
  let x = r(), type = 'cloudy';
  for (const k in P) { if (x < P[k]) { type = k; break; } x -= P[k]; }
  const base = { 10: -2, 11: -4, 0: -5, 1: -5, 2: -3, 3: 0, 4: 4, 5: 9, 6: 13, 7: 12, 8: 7, 9: 2 }[m] || 0;
  let temp = base + (r() - 0.5) * 6 + { clear: -2, cold: -13, cloudy: 0, fog: 1, snow: -1, wind: -1, storm: 0, rain: 4 }[type];
  if (type === 'rain') temp = Math.max(temp, 0.5 + r() * 3);
  if (type === 'snow' || type === 'storm') temp = Math.min(temp, -0.5);
  const wind = { clear: 3, cold: 2, cloudy: 5, fog: 2, snow: 6, wind: 15, storm: 23, rain: 8 }[type] + r() * 4;
  const fresh = type === 'snow' ? 6 + r() * 16 : type === 'storm' ? 14 + r() * 22 : 0;
  const dark = m >= 8 || m <= 2;
  const aurora = clim().aurora && dark && m !== 8 && (type === 'clear' || type === 'cold' || (type === 'cloudy' && r() < 0.35)) && r() < 0.7 ? 0.4 + r() * 0.6 : 0;
  return { type, aurora, temp: Math.round(temp), wind: Math.round(wind), fresh: Math.round(fresh), windDir: r() * TAU };
}

/* ---------- Ny verden ---------- */
function newGame() {
  G = { v: 1, roads: [], roadsV: 1, region: REGION.id, research: { done: ['lights'], active: null, prog: 0 }, promos: [], money: 40e6, t: 9 * 60, season: 0, price: 495, rep: 0.5, lifts: [], slopes: [], bldgs: [], park: [], jumps: [], xc: [], staff: { groomers: 1, patrol: 0 }, nextId: 1,
    events: { sched: [], hosted: {}, best: {}, unlocked: {} }, days: [], bestDay: 0, goals: {}, flags: {}, seed: (Math.random() * 1e9) | 0, totals: { guests: 0, profit: 0 } };
  CLEAR.fill(0);
  for (const l of META.lifts || []) addLift(l.type, l.a, l.b, { name: l.name || undefined, free: true });
  const st = (META.lifts && META.lifts[0] && META.lifts[0].a) || META.start;
  const pk = findSpot(st.x, st.z, 40, 320) || { x: st.x - 60, z: st.z - 40 };
  autoAccess(addBldg('parking', pk.x, pk.z, { free: true }));
  afterLoad();
}
function serialize() {
  return {
    v: 1, region: REGION.id, gen: REGION.id === 'gen' ? REGION.gen : undefined, research: G.research, promos: G.promos || [], money: G.money, t: Math.floor(G.t / 1440) * 1440 + 8 * 60, season: G.season, price: G.price, rep: G.rep, nextId: G.nextId,
    days: G.days.slice(-40), bestDay: G.bestDay, goals: G.goals, flags: G.flags, seed: G.seed, totals: G.totals, settings: G.settings, events: G.events, eventBoost: G.eventBoost, aval: G.aval, staff: G.staff, loan: G.loan, snowMode: G.snowMode, hist: G.hist, snowSt: G.snowSt, goods: G.goods, prices: G.prices, seasonCards: G.seasonCards || 0,
    lifts: G.lifts.map(L => ({ id: L.id, type: L.type, a: L.a, b: L.b, name: L.name, closed: !!L.closed, free: !!L.free })),
    slopes: G.slopes.map(P => ({ id: P.id, pts: P.pts, name: P.name, lit: P.lit, cannons: P.cannons, sled: P.sled, bike: P.bike, from: P.from, to: P.to, wear: P.wear, groomed: P.groomed, groomer: P.groomer })),
    bldgs: G.bldgs.map(B => ({ id: B.id, type: B.type, x: B.x, z: B.z, rot: B.rot, base: Math.round(B.base * 100) / 100, sold: B.sold || undefined, soldRev: B.soldRev || undefined, grand: B.grand || undefined, decor: B.decor || undefined })),
    park: G.park.map(o => ({ id: o.id, type: o.type, x: o.x, z: o.z, dx: o.dx, dz: o.dz })),
    xc: (G.xc || []).map(X => ({ id: X.id, pts: X.pts, name: X.name, lit: X.lit, loop: X.loop, wear: X.wear })),
    jumps: G.jumps.map(o => ({ id: o.id, type: o.type, x: o.x, z: o.z, dx: o.dx, dz: o.dz, Ht: o.Ht, record: o.record })),
    roads: ROADS_G().map(R => ({ id: R.id, kind: R.kind, style: R.style && R.style !== 'road' ? R.style : undefined, round: R.round, name: R.name, pts: R.pts })), roadsV: 1, reviews: (G.reviews || []).slice(0, 30), teamNext: G.teamNext, team: (G.team || []).map(m => ({ id: m.id, role: m.role, skill: m.skill, morale: Math.round(m.morale * 100) / 100, days: m.days, hired: m.hired, train: m.train || 0 })),
  };
}
function loadGame(data) {
  G = Object.assign({}, data, { lifts: [], slopes: [], bldgs: [], park: [], jumps: [], xc: [], roads: [] });
  CLEAR.fill(0);
  for (const o of data.jumps || []) addJump(o.type, o.x, o.z, o.dx, o.dz, { id: o.id, free: true, Ht: o.Ht, record: o.record });
  for (const l of data.lifts) addLift(l.type, l.a, l.b, { id: l.id, name: l.name, free: true, closed: l.closed, isFree: l.free != null ? l.free : l.name === 'Fjellheisen' });
  // Eldre lagringer uten forskning: lås opp det anlegget allerede bruker
  if (!G.research) {
    const done = TECH.map(t => t.id).filter(id => (LIFT_TECH[id] && G.lifts.some(L => LIFT_TECH[L.type] === id)) || (id === 'lights' && G.slopes.some(P => P.lit)) || (id === 'snow' && G.slopes.some(P => P.cannons)) || (id === 'hotel' && G.bldgs.some(B => B.type === 'hotel')));
    G.research = { done, active: null, prog: 0 };
  }
  for (const p of data.slopes) Object.assign(addSlope(p.pts, { id: p.id, name: p.name, free: true, lit: p.lit, cannons: p.cannons, sled: p.sled, bike: p.bike, from: p.from, to: p.to }), { wear: p.wear || 0, groomed: p.groomed !== false, groomer: p.groomer == null ? 0 : p.groomer });
  for (const b of data.bldgs) addBldg(b.type, b.x, b.z, { id: b.id, free: true, rot: b.rot, base: b.base, sold: b.sold, soldRev: b.soldRev, grand: b.grand, decor: b.decor });
  for (const r of data.roads || []) addRoad(r.kind, r.pts, { id: r.id, name: r.name, free: true, style: r.style, round: r.round });
  for (const X of data.xc || []) Object.assign(addXC(X.pts, { id: X.id, name: X.name, lit: X.lit, loop: X.loop, free: true }), { wear: X.wear || 0 });
  for (const o of data.park || []) parkClearsTrees(addPark(o.type, o.x, o.z, o.dx, o.dz, { id: o.id, free: true }));
  // Lagringer fra før veiene: lag adkomstveier til parkeringen, eller la den regnes som tilkoblet
  if (!data.roadsV) legacyRoads();
  evState();
  afterLoad();
}
function afterLoad() {
  agents = []; if (typeof UNDO !== 'undefined') { UNDO.length = 0; syncUndo(); }
  rebuildNetwork(); paintRoads(); updateMaskTex(); drawLights(); buildMarkers(); teamSync();
  startDay(true);
}
// Ett lagret anlegg per kart
const saveKey = r => r === 'tromsdalen' ? 'tromso-skitycoon-v1' : 'tromso-skitycoon-v1-' + r;
function saveLocal() { if (PLAY) return; try { if (G) localStorage.setItem(saveKey(REGION.id), JSON.stringify(serialize())); } catch (e) { /* lagring er valgfritt */ } }
function readLocal(r = REGION.id) { try { const s = localStorage.getItem(saveKey(r)); return s ? JSON.parse(s) : null; } catch (e) { return null; } }

/* ---------- Heiser ---------- */
function liftGeometry(L) {
  const T = LIFT_TYPES[L.type];
  const dx = L.b.x - L.a.x, dz = L.b.z - L.a.z, len2 = Math.hypot(dx, dz) || 1;
  L.px = dz / len2; L.pz = -dx / len2; L.dx = dx / len2; L.dz = dz / len2;
  const ha = hAt(L.a.x, L.a.z), hb = hAt(L.b.x, L.b.z);
  const path = [{ x: L.a.x, y: ha + 6, z: L.a.z }];
  if (L.type === 'carpet') {
    // Rullebånd følger bakken
    const nS = Math.max(1, Math.ceil(len2 / 8));
    for (let k = 1; k < nS; k++) { const t = k / nS, x = L.a.x + dx * t, z = L.a.z + dz * t; path.push({ x, y: hAt(x, z) + 0.35, z }); }
    path[0].y = ha + 0.35;
  } else if (L.type !== 'tram') {
    const nT = Math.max(0, Math.ceil(len2 / (L.type === 'tbar' ? 70 : 110)) - 1);
    for (let k = 1; k <= nT; k++) { const t = k / (nT + 1), x = L.a.x + dx * t, z = L.a.z + dz * t; path.push({ x, y: hAt(x, z) + T.towerH, z }); }
  }
  path.push({ x: L.b.x, y: hb + (L.type === 'carpet' ? 0.35 : 6), z: L.b.z });
  for (let it = 0; it < (L.type === 'carpet' ? 0 : 30); it++) { // sett inn master der kabelen går for nær bakken
    let worst = null;
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1];
      for (let s = 1; s < 12; s++) {
        const t = s / 12, x = lerp(a.x, b.x, t), z = lerp(a.z, b.z, t), c = lerp(a.y, b.y, t) - T.hang - hAt(x, z) - Math.hypot(b.x - a.x, b.z - a.z) * (L.type === 'tram' ? 0.012 : 0.008) * 4 * t * (1 - t);
        if (c < 2.5 && (!worst || c < worst.c)) worst = { c, i, x, z };
      }
    }
    if (!worst) break;
    path.splice(worst.i + 1, 0, { x: worst.x, z: worst.z, y: hAt(worst.x, worst.z) + Math.max(T.towerH, T.hang + 6) });
  }
  L.path = path; L.cum = [0];
  for (let i = 1; i < path.length; i++) L.cum.push(L.cum[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y, path[i].z - path[i - 1].z));
  L.plen = L.cum[L.cum.length - 1];
  L.len = Math.hypot(len2, hb - ha); L.len2 = len2; L.vert = hb - ha; L.botH = ha; L.topH = hb;
}
// Kabelens nedheng midt i spennet
function spanSag(L, i) { const a = L.path[i], b = L.path[i + 1]; return Math.hypot(b.x - a.x, b.z - a.z) * (L.type === 'tram' ? 0.012 : 0.008); }
function liftCost(type, len) { const T = LIFT_TYPES[type]; return T.base + T.perM * len; }
function liftPoint(L, t, side, onGround, out) {
  const T = LIFT_TYPES[L.type], d = clamp(t, 0, 1) * L.plen;
  let i = 1; while (i < L.path.length - 1 && L.cum[i] < d) i++;
  const a = L.path[i - 1], b = L.path[i], f = clamp((d - L.cum[i - 1]) / ((L.cum[i] - L.cum[i - 1]) || 1), 0, 1);
  out.x = lerp(a.x, b.x, f) + L.px * side * T.side; out.z = lerp(a.z, b.z, f) + L.pz * side * T.side;
  out.y = onGround ? hAt(out.x, out.z) : lerp(a.y, b.y, f) - T.hang - spanSag(L, i - 1) * 4 * f * (1 - f);
  return out;
}
function liftName(type, x, z) {
  let best = LANDMARKS[0], bd = 1e9;
  for (const l of LANDMARKS) { if (l.kind === 'water') continue; const d = dist2d(x, z, l.x, l.z); if (d < bd) { bd = d; best = l; } }
  const base = best.name.replace(' sentrum', '').replace('Ishavskatedralen', 'Cathedral');
  const suf = { tbar: 'T-bar', chair: 'Chair', gondola: 'Gondola', tram: 'Tram', carpet: 'Carpet', chair6: 'Express' }[type];
  let n = base + ' ' + suf, k = 2;
  while (G.lifts.some(L => L.name === n)) n = base + ' ' + suf + ' ' + (k++);
  return n;
}
function addLift(type, a, b, o = {}) {
  const L = { id: o.id || G.nextId++, type, a: { x: a.x, z: a.z }, b: { x: b.x, z: b.z }, name: o.name || liftName(type, b.x, b.z),
    closed: !!o.closed, queue: [], acc: 0, phase: Math.random() * 100, open: false, slopesFrom: [], free: o.isFree != null ? !!o.isFree : !!o.free };
  liftGeometry(L);
  // Planert tomt rundt stasjonene (ikke for rullebånd og heisene kartet starter med)
  if (type !== 'carpet' && !L.free && !o.noPad) { addLiftPads(L); liftGeometry(L); }
  markClearLift(L);
  if (!o.free) G.money -= liftCost(type, L.len);
  G.nextId = Math.max(G.nextId, L.id + 1);
  G.lifts.push(L); buildLiftMesh(L);
  if (L.pads) refreshNearEdits(L.pads);
  return L;
}
// Ledig, flat tomt i nærheten (ingen ekte bygg, ingen veier under)
function findSpot(x, z, rMin, rMax) {
  let best = null;
  for (let r = rMin; r <= rMax; r += 15) for (let a = 0; a < 24; a++) {
    const px = x + Math.cos(a / 24 * 6.283) * r, pz = z + Math.sin(a / 24 * 6.283) * r;
    if (!isLand(px, pz) || hAt(px, pz) < 3) continue;
    const g = gradAt(px, pz), sl = Math.hypot(g.gx, g.gz);
    if (sl > 0.18 || bldgAt(px, pz, 30)) continue;
    const sc = sl * 400 + r;
    if (!best || sc < best.sc) best = { x: px, z: pz, sc };
  }
  return best;
}
function validateLift(type, a, b) {
  const T = LIFT_TYPES[type], L = { type, a, b }; liftGeometry(L);
  const errs = [];
  if (L.len2 < 80) errs.push('The lift must be at least 80 m long.');
  if (L.len > T.maxLen) errs.push(`${T.name} can be at most ${fmtM(T.maxLen)} long.`);
  if (L.vert < (type === 'carpet' ? 3 : 20)) errs.push(`The top station must be at least ${type === 'carpet' ? 3 : 20} m higher than the base station.`);
  if (L.vert / L.len2 > T.maxGrad) errs.push(`Too steep for a ${T.name.toLowerCase()} (${Math.round(L.vert / L.len2 * 100)} %).`);
  for (const p of L.path) if (hAt(p.x, p.z) < 1.2) { errs.push('Stations and towers can’t stand in the sea.'); break; }
  for (const p of L.path) if (bldgAt(p.x, p.z, 6)) { errs.push('A station or tower ends up on top of a house.'); break; }
  const cost = liftCost(type, L.len);
  if (cost > G.money) errs.push('You can’t afford it.');
  return { L, errs, cost };
}

/* ---------- Løyper ---------- */
function samplePath(pts) {
  const out = []; let d = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], l = dist2d(a.x, a.z, b.x, b.z), n = Math.max(1, Math.round(l / 5));
    for (let k = (i ? 1 : 0); k <= n; k++) {
      const t = k / n, x = lerp(a.x, b.x, t), z = lerp(a.z, b.z, t);
      if (out.length) d += dist2d(x, z, out[out.length - 1].x, out[out.length - 1].z);
      out.push({ x, z, y: hAt(x, z), d });
    }
  }
  return out;
}
function slopeStats(samples) {
  let len = 0, climb = 0, maxG = 0, forest = 0, minH = 1e9, maxH = -1e9, wet = false; const houses = new Set();
  for (let k = 0; k < samples.length; k++) {
    const s = samples[k];
    minH = Math.min(minH, s.y); maxH = Math.max(maxH, s.y);
    if (s.y < 1.2) wet = true;
    if (k % 2 === 0) { const hb = bldgAt(s.x, s.z, 9); if (hb) houses.add(hb.id); }
    const [i, j] = cellOf(s.x, s.z); if (FOREST[i * N + j] > 60 && !CLEAR[i * N + j]) forest += 5;
    if (k) { const p = samples[k - 1]; len += Math.hypot(s.d - p.d, s.y - p.y); if (s.y > p.y) climb += s.y - p.y; }
    const q = samples[Math.min(k + 8, samples.length - 1)];
    if (q.d - s.d > 20) maxG = Math.max(maxG, (s.y - q.y) / (q.d - s.d));
  }
  const drop = samples[0].y - samples[samples.length - 1].y;
  let diff = DIFF.findIndex(D => maxG <= D.max);
  return { len, climb, maxG, avgG: drop / Math.max(1, samples[samples.length - 1].d), drop, forest: Math.min(forest, len), minH, maxH, wet, diff, houses: houses.size };
}
function slopeCost(st, lit, cannons, sled) {
  return Math.round(st.len * (sled ? 300 : 600) + st.forest * 1800 + (lit ? st.len * 2500 : 0) + (cannons ? st.len * 3500 : 0));
}
function markClear(P, v) {
  const r = P.width / 2 + CELL * 0.6;
  for (const s of P.samples) {
    const [ci, cj] = cellOf(s.x, s.z), cr = Math.ceil(r / CELL);
    for (let i = ci - cr; i <= ci + cr; i++) for (let j = cj - cr; j <= cj + cr; j++) {
      if (i < 0 || j < 0 || i >= N || j >= N) continue;
      if (dist2d(j * CELL - HALF, i * CELL - HALF, s.x, s.z) <= r) CLEAR[i * N + j] = v;
    }
  }
}
function markClearLift(L) {
  for (const e of L.pads || []) {
    const rr = Math.hypot(e.pw, e.pd) / 2 + 3, [ci, cj] = cellOf(e.cx, e.cz), n = Math.ceil(rr / CELL) + 1;
    for (let i = Math.max(0, ci - n); i <= Math.min(N - 1, ci + n); i++) for (let j = Math.max(0, cj - n); j <= Math.min(N - 1, cj + n); j++) if (dist2d(j * CELL - HALF, i * CELL - HALF, e.cx, e.cz) <= rr) CLEAR[i * N + j] = 255;
  }
  const r = LIFT_TYPES[L.type].side + (onGroundLift(L.type) ? 5 : 9), cr = Math.ceil(r / CELL);
  for (let d = 0; d <= L.len2; d += CELL * 0.7) {
    const x = L.a.x + L.dx * d, z = L.a.z + L.dz * d, [ci, cj] = cellOf(x, z);
    for (let i = ci - cr; i <= ci + cr; i++) for (let j = cj - cr; j <= cj + cr; j++) {
      if (i < 0 || j < 0 || i >= N || j >= N) continue;
      if (dist2d(j * CELL - HALF, i * CELL - HALF, x, z) <= r) CLEAR[i * N + j] = 255;
    }
  }
}
function rebuildClear() { CLEAR.fill(0); for (const P of G.slopes) markClear(P, 255); for (const L of G.lifts) markClearLift(L); for (const o of PARKS()) parkClearsTrees(o); for (const o of JUMPS()) jumpClearsTrees(o); for (const B of G.bldgs) bldgClearsTrees(B); for (const X of XCS()) markClear(X, 255); for (const R of ROADS_G()) markClear(R, 255); updateMaskTex(); }
function slopePoint(P, s, lat, out) {
  const sm = P.samples;
  let i = clamp(Math.floor(s / 5), 0, sm.length - 2);
  while (i < sm.length - 2 && sm[i + 1].d < s) i++;
  while (i > 0 && sm[i].d > s) i--;
  const a = sm[i], b = sm[i + 1];
  const f = clamp((s - a.d) / ((b.d - a.d) || 1), 0, 1);
  const tx = (b.x - a.x) / ((b.d - a.d) || 1), tz = (b.z - a.z) / ((b.d - a.d) || 1);
  out.x = lerp(a.x, b.x, f) - tz * lat; out.z = lerp(a.z, b.z, f) + tx * lat; out.y = hAt(out.x, out.z) + 0.3;
  return out;
}
function addSlope(pts, o = {}) {
  const samples = samplePath(pts), st = slopeStats(samples);
  const P = Object.assign({ id: o.id || G.nextId++, pts: pts.map(p => ({ x: Math.round(p.x * 10) / 10, z: Math.round(p.z * 10) / 10 })), samples },
    st, { width: o.width || (o.sled ? SLED.width : o.bike ? BIKE.width : DIFF[st.diff].width), sled: !!o.sled, bike: !!o.bike, lit: !!o.lit, cannons: !!o.cannons, from: o.from || null, to: o.to || null, branches: [], open: false, wear: 0, groomed: true, groomer: 0 });
  P.len2 = samples[samples.length - 1].d;
  P.name = o.name || (o.bike ? BIKE_NAMES.find(n => !G.slopes.some(Q => Q.name === n)) || 'Bike trail ' + (G.slopes.length + 1) : o.sled ? SLED_NAMES.find(n => !G.slopes.some(Q => Q.name === n)) || 'Sled run ' + (G.slopes.length + 1) : nextSlopeName());
  P.grad = samples.map((s, k) => { const q = samples[Math.min(k + 4, samples.length - 1)], p = samples[Math.max(k - 4, 0)]; return Math.max(0, (p.y - q.y) / Math.max(1, q.d - p.d)); });
  if (!o.free) G.money -= slopeCost(st, P.lit, P.cannons, P.sled || P.bike);
  G.nextId = Math.max(G.nextId, P.id + 1);
  markClear(P, 255);
  G.slopes.push(P); buildSlopeMesh(P);
  return P;
}
function nextSlopeName() {
  for (const n of SLOPE_NAMES) if (!G.slopes.some(P => P.name === n)) return n;
  return 'Piste ' + (G.slopes.length + 1);
}
function nearestLiftEnd(x, z, which, maxD) {
  let best = null;
  for (const L of G.lifts) { const p = which === 'top' ? L.b : L.a, d = dist2d(x, z, p.x, p.z); if (d < maxD && (!best || d < best.d)) best = { L, d, x: p.x, z: p.z }; }
  return best;
}
function nearestSlopeSample(x, z, maxD, exclude) {
  let best = null;
  for (const P of G.slopes) {
    if (P.id === exclude) continue;
    for (const s of P.samples) { const d = dist2d(x, z, s.x, s.z); if (d < maxD && (!best || d < best.d)) best = { P, d, s: s.d, x: s.x, z: s.z }; }
  }
  return best;
}

/* ---------- Bygninger ---------- */
function addBldg(type, x, z, o = {}) {
  const B = { id: o.id || G.nextId++, type, x, z, rot: o.rot != null ? o.rot : Math.round(Math.random() * 4) * Math.PI / 2, sold: o.sold || 0, soldRev: o.soldRev || 0 };
  if (o.grand) B.grand = 1;
  if (o.decor) B.decor = Object.assign({}, o.decor);
  const fit = padFit(type, x, z, B.rot);
  B.base = o.base != null ? o.base : fit.base;
  if (!o.free) G.money -= BLDG_TYPES[type].cost + fit.cost;
  G.nextId = Math.max(G.nextId, B.id + 1);
  G.bldgs.push(B);
  applyPad(B); bldgClearsTrees(B);
  buildBldgMesh(B);
  return B;
}

/* ---------- Nettverk ---------- */
function rebuildNetwork() {
  for (const P of G.slopes) P.branches = [];
  for (const L of G.lifts) { L.slopesFrom = []; L.isBase = false; }
  for (const P of G.slopes) {
    if (P.from && P.from.type === 'lift') { const L = liftById(P.from.id); if (L) L.slopesFrom.push(P); else P.from = null; }
    else if (P.from && P.from.type === 'slope') { const Q = slopeById(P.from.id); if (Q) Q.branches.push({ s: P.from.s, P }); else P.from = null; }
    if (P.to && !(P.to.type === 'lift' ? liftById(P.to.id) : slopeById(P.to.id))) P.to = null;
  }
  // Bare tomter med vei (eller jernbane til stasjonen) slipper gjestene inn
  roadNet();
  const lots = G.bldgs.filter(B => LOT_CAR.has(B.type) && B.conn), stations = G.bldgs.filter(B => B.type === 'station' && B.conn);
  for (const L of G.lifts) L.isBase = lots.some(B => dist2d(B.x, B.z, L.a.x, L.a.z) < 350) || stations.some(B => dist2d(B.x, B.z, L.a.x, L.a.z) < 500);
  const seenL = new Set(), seenP = new Set(), stack = G.lifts.filter(L => L.isBase).map(L => ['L', L]);
  while (stack.length) {
    const [k, o] = stack.pop();
    if (k === 'L') { if (seenL.has(o)) continue; seenL.add(o); o.slopesFrom.forEach(P => stack.push(['P', P])); }
    else {
      if (seenP.has(o)) continue; seenP.add(o);
      o.branches.forEach(b => stack.push(['P', b.P]));
      if (o.to) { const t = o.to.type === 'lift' ? liftById(o.to.id) : slopeById(o.to.id); if (t) stack.push([o.to.type === 'lift' ? 'L' : 'P', t]); }
    }
  }
  const lifts = [...seenL], slopes = [...seenP];
  const bases = lifts.filter(L => L.isBase);
  G.net = {
    lifts, slopes, bases,
    vert: lifts.length ? Math.max(...lifts.map(L => L.topH)) - Math.min(...bases.map(L => L.botH)) : 0,
    carCap: G.bldgs.filter(B => B.type === 'parking' && B.conn).length * PARK_CAP,
    busCap: G.bldgs.filter(B => B.type === 'busstop' && B.conn).length * BUS_CAP,
    trainCap: stations.length * TRAIN_CAP, stations: stations.length,
    unlinked: G.bldgs.filter(B => LOT_ANY.has(B.type) && !B.conn),
    hotels: G.bldgs.filter(B => B.type === 'hotel' && B.conn).length,
    cafes: G.bldgs.filter(B => B.type === 'cafe' || B.type === 'bakery' || B.type === 'inn').length,
    rentals: G.bldgs.filter(B => B.type === 'rental').length,
    sightBases: bases.filter(L => L.type === 'tram' || L.type === 'gondola'),
  };
  G.net.parkingCap = G.net.carCap + G.net.busCap + G.net.trainCap;
}

/* ---------- Døgnet ---------- */
function sunElev(m) { const T = G.today, k = clamp(m / 10, 0, 143.999), i = Math.floor(k); return lerp(T.sunTab[i], T.sunTab[i + 1], k - i); }
const sunOK = m => sunElev(m) > -8;  // blåtimen i mørketida er lys nok til å stå på ski
function snowOK(P) { const mo = new Date(G.today.date).getMonth(); return P.minH >= G.today.snowline - 40 || (P.cannons && snowMode() !== 'off' && cannonMonths(mo)); }
function windOK(top) { const w = G.today.weather.type; return !(w === 'storm' && top > (has('wind') ? 900 : 550)) && !(w === 'wind' && top > 750 && !has('wind')); }
function slopeOpenAt(P, m) {
  if (P.bike) return bikeOpen(P) && windOK(P.maxH) && m >= 9 * 60 && m <= (G.today.midnightSun ? 23.5 : 21) * 60 && sunOK(m);
  if (!snowOK(P) || !windOK(P.maxH) || P.avalUntil > G.t) return false;
  const close = P.lit ? 21 * 60 : G.today.midnightSun ? 23.5 * 60 : 16.5 * 60;
  if (m < 9 * 60 || m > close) return false;
  return P.lit || sunOK(m);
}
function liftOpenAt(L, m) {
  if (L.closed || (!windOK(L.topH) && !onGroundLift(L.type)) || L.avalUntil > G.t) return false;
  if (G.today.summer && !summerLift(L)) return false;
  const sight = L.type === 'tram' || L.type === 'gondola', anyLit = L.slopesFrom.some(P => P.lit);
  let close = anyLit ? 21 * 60 : 16 * 60;
  if (sight) close = Math.max(close, 22 * 60);
  if (G.today.midnightSun) close = Math.max(close, 23.5 * 60);
  if (m < 9 * 60 || m > close) return false;
  return sight || anyLit || sunOK(m);
}
function startDay(silent) {
  const day = Math.floor(G.t / 1440);
  if (day >= seasonDays()) { endSeason(); return; }
  const date = dateOf(day);
  const sunTab = []; for (let m = 0; m <= 1440; m += 10) sunTab.push(sunAt(date, m).el);
  G.today = { day, date: +date, weather: rollWeather(day), snowline: snowlineAt(day), sunTab, holiday: holidayOf(date),
    skiers: 0, tourists: 0, revenue: 0, costs: 0, revCat: {}, costCat: {}, sales: {}, satSum: 0, satN: 0, arrivals: [], told: {} };
  G.today.midnightSun = sunTab[138] > 0;
  G.today.summer = G.today.snowline - clim().snow > 600;
  G.today.polarNight = Math.max(...sunTab) < 0;
  rebuildNetwork();
  eventsStartDay();
  avalDay();
  for (const L of G.lifts) L.closedMsg = null;
  // Faste kostnader: bemanning, preparering, snøproduksjon
  const mo = date.getMonth();
  let fixed = 25000 + G.lifts.length * 7000 + G.bldgs.reduce((s, B) => s + BLDG_TYPES[B.type].daily, 0) + roadUpkeep();
  fixed += cannonCost(G.today); cannonDay(G.today);

  spend(fixed);
  businessDay(G.today);
  seasonalDay(G.today, !silent);
  if (!shipRoute && G.lifts.length) buildShipRoute();
  shipsDay(G.today);
  snowDay();
  computeDemand();
  sellSeasonCards();
  if (!silent) { dayNotes(); summerNotes(); }
}
function dayNotes() {
  const T = G.today, w = T.weather;
  if (G.slopes.length && T.skiPlan < 10 && !T.summer) { const is = guestIssues(); if (is.length) toast('Few guests today: ' + is[0], 'bad'); }
  if (T.holiday) toast(`${T.holiday.name}: lots of extra people want to ski today.`, 'gold');
  if (w.type === 'storm') toast('Storm: lifts above 550 m stay closed today.', 'bad');
  else if (w.type === 'wind' && !has('wind')) toast('Strong wind: lifts with a top above 750 m are stopped today.', 'bad');
  else if (w.type === 'fog') toast('Thick fog on the mountain. Tourists stay home, and visibility on the hill is poor.');
  else if (w.type === 'rain') toast(T.summer ? `${weatherName(w)} and ${fmtTemp(w.temp)}. Few tourists and bikers today.` : `${weatherName(w)} and ${fmtTemp(w.temp)}. Wet, heavy snow and few guests today.`, 'bad');
  else if (w.type === 'cold') toast(`Bitterly cold: ${fmtTemp(w.temp)}. Hot chocolate and mittens sell well today.`);
  else if (w.fresh >= 15 && !T.summer) toast(`${w.fresh} cm of fresh snow overnight! A powder day on the mountain.`, 'gold');
  const S = snowSt();
  if (!T.summer && S.ice > 0.5 && w.temp < 0 && w.fresh < 3) toast('The mild weather has frozen to ice on the pistes. The groomers are doing what they can.', 'bad');
  if (T.polarNight && T.day > 0 && !G.flags.toldPolar) { G.flags.toldPolar = true; toast('The polar night is here. The sun won’t rise above the horizon until mid-January. Lit pistes keep the resort going.', 'gold'); }
  if (!T.polarNight && G.flags.toldPolar && !G.flags.toldSunBack) { G.flags.toldSunBack = true; toast('The sun is back!', 'gold'); }
  if (T.midnightSun && !G.flags.toldMidnight) { G.flags.toldMidnight = true; toast('Midnight sun: the lifts can run until midnight as long as there is snow at the top.', 'gold'); }
}
function computeDemand() {
  const T = G.today, net = G.net, date = new Date(T.date), mo = date.getMonth(), wd = date.getDay();
  const ok = net.slopes.filter(P => snowOK(P) && !P.sled && !P.bike), sledOk = net.slopes.filter(P => snowOK(P) && P.sled);
  const km = ok.reduce((s, P) => s + P.len, 0) / 1000, litKm = ok.filter(P => P.lit).reduce((s, P) => s + P.len, 0) / 1000;
  const diffs = new Set(ok.map(P => P.diff)).size;
  // Lysvindu (minutter med dagslys mellom 09 og 16)
  let first = -1, last = -1;
  for (let m = 540; m <= 960; m += 10) if (sunOK(m)) { if (first < 0) first = m; last = m; }
  const lightMin = first < 0 ? 0 : last - first;
  let ski = km > 0 ? 12000 * REGION.demand * (has('school') ? 1.1 : 1) * (1 + 0.06 * kidsF()) * (G.lifts.some(L => L.type === 'carpet') ? 1.05 : 1) * (1 - Math.exp(-km / 5)) * (0.55 + 0.45 * clamp(net.vert / 900, 0, 1)) * (0.7 + 0.1 * diffs) : 0;
  ski *= clamp(Math.pow(495 / G.price, 1.5), 0.15, 2.2) * (0.45 + 1.1 * G.rep) * (MONTH_F[mo] || 0.3);
  const weekF = wd === 0 || wd === 6 ? 1.7 : wd === 5 ? 1.15 : 1;
  const wF = W_DEMAND[T.weather.type] * (T.weather.temp < -15 ? 0.8 : 1);
  ski *= weekF * wF * (T.holiday ? T.holiday.f : 1);
  const darkF = litKm > 0 ? Math.max(lightMin / 360, 0.6 + 0.4 * clamp(litKm / 2.5, 0, 1)) : Math.max(0.35, Math.min(1, lightMin / 300));
  ski *= darkF * (1 + promoBoost('ski')) * (1 + parkAppeal()) * (1 + jumpAppeal()) * (net.stations ? 1.06 : 1);
  if (T.event) ski += evById(T.event).spect * 0.25;
  // Lokale skiløpere kommer uansett når det finnes en løype
  if (km > 0) ski = Math.max(ski, (120 + 180 * Math.min(km, 4)) * Math.max(darkF, 0.45) * (T.weather.type === 'storm' ? 0.4 : T.weather.type === 'rain' ? 0.5 : 1) * (1 + promoBoost('ski')));
  const occ = clamp(0.25 + 0.6 * G.rep, 0, 0.95) * (MONTH_F[mo] || 0.3);
  const hotelGuests = km > 0 ? net.hotels * 220 * occ : 0;
  const vStay = km > 0 ? villageStay(occ) : { guests: 0, rev: 0 };
  T.villageGuests = Math.round(vStay.guests); T.villageRev = vStay.rev;
  if (km > 0) ski += (G.seasonCards || 0) * 0.03 * (MONTH_F[mo] || 0.3);
  T.parkFull = ski > net.parkingCap * 0.92 * 1.05;
  ski = Math.min(ski, net.parkingCap * 0.92) + hotelGuests + vStay.guests + (km > 0 ? cabinGuests(weekF, mo) : 0);
  let tour = 0;
  if (net.sightBases.length) {
    tour = 160 * ({ 10: 0.6, 11: 0.9, 0: 1, 1: 1.1, 2: 1.15, 3: 0.9, 4: 0.8, 5: 1.3, 6: 1.7, 7: 1.5, 8: 1.0, 9: 0.6 }[mo] || 1) * (weekF > 1 ? 1.3 : 1)
      * W_TOUR[T.weather.type] * (1 + T.weather.aurora * 1.6) * (has('aurora') ? 1.3 : 1) * (1 + promoBoost('tour'))
      * (1 + (hasBldg('kennel') ? 0.2 : 0) + (hasBldg('scooter') && !T.summer ? 0.15 : 0) + (hasBldg('toprest') ? 0.25 : 0) + (net.stations ? 0.25 : 0)) * seasonTourF(T);
    tour = Math.min(tour, Math.max(60, net.parkingCap - ski));
  }
  // Barnefamilier som vil ake: helg, ferie, fint vær og en billig akebakke
  const sledKm = sledOk.reduce((s, P) => s + P.len, 0) / 1000, sledLit = sledOk.some(P => P.lit);
  let sled = sledKm > 0 ? 300 * REGION.demand * (1 - Math.exp(-sledKm / 0.7)) * weekF * (T.holiday ? T.holiday.f : 1) * W_DEMAND[T.weather.type] * (T.weather.temp < -12 ? 0.6 : 1)
    * clamp(Math.pow(120 / prices().sled, 1.3), 0.2, 2.2) * (0.6 + 0.8 * G.rep) * (MONTH_F[mo] || 0.3) * (sledLit ? Math.max(darkF, 0.7) : darkF) * (1 + promoBoost('ski') * 0.5) : 0;
  sled = Math.min(sled, Math.max(0, net.parkingCap * 0.95 - ski));
  const bike = Math.min(bikeDemand(T, net, weekF), Math.max(0, net.parkingCap * 0.95 - ski - sled));
  const xcG = Math.min(xcDemand(T, weekF, darkF), Math.max(0, net.parkingCap * 0.95 - ski - sled - bike));
  T.xcPlan = Math.round(xcG);
  T.skiPlan = Math.round(ski); T.tourPlan = Math.round(tour); T.sledPlan = Math.round(sled); T.bikePlan = Math.round(bike); T.hotelRev = net.hotels * 110 * occ * 1450;
  T.gpa = Math.max(1, Math.ceil((T.skiPlan + T.tourPlan + T.sledPlan + T.bikePlan + T.xcPlan) / 650));
  const r = mulberry32(G.seed + T.day * 31 + 7), arr = [];
  const tri = () => (r() + r() + r()) / 3;
  const dayStart = litKm > 0 ? 540 : Math.max(540, first), dayEnd = litKm > 0 ? 900 : Math.min(840, last - 60);
  const groups = Math.round(T.skiPlan / T.gpa);
  const eveShare = litKm > 0 ? (T.polarNight ? 0.35 : 0.15) * clamp(Math.pow(295 / prices().evening, 1.2), 0.3, 1.8) : 0;
  for (let i = 0; i < groups; i++) {
    if (r() < eveShare) arr.push({ m: 990 + r() * 150, kind: 'ski' });
    else if (dayEnd > dayStart) arr.push({ m: dayStart + tri() * tri() * 1.6 * (dayEnd - dayStart), kind: 'ski' });
  }
  const tg = Math.round(T.tourPlan / T.gpa);
  for (let i = 0; i < tg; i++) arr.push({ m: 600 + (T.weather.aurora > 0 && r() < 0.5 ? 480 + r() * 180 : r() * 660), kind: 'tour' });
  const shipTour = shipArrivals(T, arr, net.sightBases.length > 0); T.tourPlan += shipTour; T.shipTour = shipTour;
  const sg = Math.round(T.sledPlan / T.gpa);
  for (let i = 0; i < sg; i++) arr.push({ m: sledLit && r() < 0.3 ? 960 + r() * 120 : 600 + tri() * 360, kind: 'sled' });
  const bg = Math.round(T.bikePlan / T.gpa);
  for (let i = 0; i < bg; i++) arr.push({ m: 600 + tri() * (T.midnightSun ? 720 : 540), kind: 'bike' });
  const xg = Math.round(T.xcPlan / T.gpa), xcLit = XCS().some(X => X.lit);
  for (let i = 0; i < xg; i++) arr.push({ m: xcLit && r() < (T.polarNight ? 0.55 : 0.35) ? 1000 + r() * 180 : 570 + tri() * 330, kind: 'xc' });
  arr.sort((a, b) => b.m - a.m);
  T.arrivals = arr;
}
// Etter bygging midt på dagen: ny etterspørsel for resten av dagen
function refreshDemand() {
  if (!G.today) return;
  rebuildNetwork();
  const m = minuteOf();
  computeDemand();
  G.today.arrivals = G.today.arrivals.filter(a => a.m > m);
}
/* ---------- Reklame ---------- */
const PROMOS = [
  { id: 'poster', name: 'Posters in town', cost: 0.25e6, days: 7, ski: 0.15, tour: 0, desc: 'Posters at bus stops and downtown.' },
  { id: 'kids', name: 'Free lift tickets for kids', cost: 0.4e6, days: 3, ski: 0.5, tour: 0, rep: 0.04, desc: 'Families flock in, and people speak well of the resort.' },
  { id: 'social', name: 'Social media campaign', cost: 0.8e6, days: 14, ski: 0.3, tour: 0.1, desc: 'Videos from the slopes reach young skiers across the region.' },
  { id: 'aurora', name: 'Northern lights packages for tourists', cost: 1.5e6, days: 21, ski: 0.1, tour: 0.6, desc: 'Travel agencies sell a ski day with northern lights in the evening.' },
  { id: 'tv', name: 'National TV ads', cost: 4e6, days: 30, ski: 0.6, tour: 0.3, desc: 'Prime-time ads make the resort known across the country.' },
];
const promoDay = () => G.season * 400 + Math.floor(G.t / 1440);
function activePromos() { return (G.promos || []).filter(p => p.until > promoDay()); }
function promoBoost(kind) { return Math.min(1.2, activePromos().reduce((s, p) => s + (PROMOS.find(x => x.id === p.id) || {})[kind] || 0, 0)) + (kind === 'ski' ? eventBoost() : 0); }
function startPromo(id) {
  const P = PROMOS.find(x => x.id === id);
  if (!P || activePromos().some(p => p.id === id)) return;
  if (G.money < P.cost) { toast('You can’t afford this campaign.', 'bad'); return; }
  spend(P.cost); G.promos = activePromos(); G.promos.push({ id, until: promoDay() + P.days });
  if (P.rep) G.rep = clamp(G.rep + P.rep, 0, 1);
  refreshDemand(); saveLocal();
  toast(`${P.name} is running. Expected today: ${NF.format(G.today.skiPlan)} skiers.`, 'good');
}
// Hvorfor kommer det ingen? Første hinder i rekka vises for spilleren.
function guestIssues() {
  const out = [], net = G.net;
  if (!G.lifts.length) out.push('You have no lifts yet.');
  else if (!net.bases.length) out.push(G.bldgs.some(B => LOT_CAR.has(B.type)) && !G.bldgs.some(B => LOT_CAR.has(B.type) && B.conn)
    ? 'Your parking isn’t connected to a road, so nobody can get there. Select it and plan an access road.'
    : 'No lift has parking, a bus stop or a station within reach of its base station. Build parking by the lift.');
  else if (!net.slopes.length) out.push('No pistes start at the top of a lift that guests can reach from the parking lot. Start the piste at a top station and end it at a base station.');
  else if (!net.slopes.some(snowOK) && !(G.today && G.today.summer)) out.push('There is too little snow on the pistes. Wait for more snow, or research snow guns.');
  if (G.today && G.today.polarNight && !G.slopes.some(P => P.lit) && G.slopes.length) out.push('It’s the polar night. Light the pistes to get many more guests.');
  if (net.unlinked && net.unlinked.length && net.bases.length) { const n = net.unlinked.length; out.push(`${n === 1 ? 'One building has' : n + ' buildings have'} no road or railway (${[...new Set(net.unlinked.map(B => BLDG_TYPES[B.type].name.toLowerCase()))].join(', ')}). Select ${n === 1 ? 'it' : 'them'} to plan a connection.`); }
  if (G.today && G.today.parkFull && !G.today.summer) out.push('Arrivals are full: the parking, buses and trains are at capacity. More people will come if you build more parking, a bus stop or a train station by a lift.');
  if (G.price > 750) out.push('The day pass is expensive, and it scares guests away.');
  return out;
}
function spend(v, cat = 'drift') { G.money -= v; if (G.today) { G.today.costs += v; const c = G.today.costCat || (G.today.costCat = {}); c[cat] = (c[cat] || 0) + v; } }
// Inntekt per sted (heisinngang, bygning, langrennsløype) til infokartet
function revAt(key, v) { const T = G.today; if (!T || !(v > 0)) return; const R = T.revAt || (T.revAt = {}); R[key] = (R[key] || 0) + v; if (typeof moneyAt === 'function') moneyAt(key, v); }
function earn(v, cat = 'other') { G.money += v; G.today.revenue += v; const c = G.today.revCat || (G.today.revCat = {}); c[cat] = (c[cat] || 0) + v; }

/* ---------- Gjestene ---------- */
const _p = { x: 0, y: 0, z: 0 };
function spawnAgent(kind) {
  const T = G.today, net = G.net;
  if (kind === 'xc') { spawnXC(T); return; }
  let bases = kind === 'tour' ? net.sightBases : kind === 'sled' ? net.bases.filter(L => L.slopesFrom.some(P => P.sled)) : kind === 'bike' ? net.bases.filter(L => L.slopesFrom.some(P => P.bike)) : net.bases.filter(L => L.slopesFrom.some(P => !P.sled && !P.bike) || !onGroundLift(L.type));
  bases = bases.filter(L => L.open);
  if (!bases.length) return;
  const L = bases[Math.floor(Math.random() * bases.length)];
  const skill = kind === 'tour' || kind === 'sled' ? 0 : kind === 'bike' ? 1 : (Math.random() < (G.lifts.some(L => L.type === 'carpet') ? 0.38 : 0.3) + 0.05 * kidsF() ? 0 : Math.random() < 0.7 ? 1 : 2);
  const a = { kind, skill, gpa: T.gpa, state: 'queue', L, P: null, s: 0, t: 0, x: L.a.x, y: L.botH, z: L.a.z,
    col: kind === 'tour' ? (Math.random() < 0.6 ? [0.2, 0.24, 0.3] : [0.75, 0.2, 0.18]) : JACKETS[Math.floor(Math.random() * JACKETS.length)],
    runs: 0, maxRuns: 3 + Math.floor(Math.random() * 7), leaveAt: minuteOf() + 180 + Math.random() * 200,
    sat: 0.68 + (net.cafes ? 0.06 : 0) + (kind === 'tour' ? 0.05 : 0) + (net.stations ? 0.03 : 0) + (net.busCap ? 0.01 : 0) + (skill === 0 && kind === 'ski' ? 0.05 * kidsF() : 0), lat: (Math.random() - 0.5) * 1.4, phase: Math.random() * 6.28, ox: 0, oz: 0 };
  L.queue.push(a); agents.push(a); guestInit(a, L.name);
  const rev0 = T.revenue;
  if (kind === 'tour') { T.tourists += a.gpa; earn(TICKET_TOUR * a.gpa, 'tickets'); }
  else if (kind === 'sled') { T.sledders = (T.sledders || 0) + a.gpa; earn(prices().sled * a.gpa, 'tickets'); }
  else if (kind === 'bike') { T.bikers = (T.bikers || 0) + a.gpa; earn(prices().bike * a.gpa, 'tickets'); }
  else { T.skiers += a.gpa; if (Math.random() >= seasonShare()) earn((minuteOf() >= 990 ? prices().evening : G.price) * a.gpa, 'tickets'); }
  sellGoods(a); arrivalWishes(a);
  revAt('L' + L.id, T.revenue - rev0); a.spent = T.revenue - rev0;
}
function leave(a, d = 0) {
  if (a.dead) return;
  a.dead = true; a.sat = clamp(a.sat + d, 0, 1);
  guestLeave(a);
  G.today.satSum += a.sat * a.gpa; G.today.satN += a.gpa;
}
function joinQueue(a, L) { a.state = 'queue'; a.L = L; a.P = null; L.queue.push(a); }
function chooseSlope(a, list) {
  let tot = 0; const w = list.map(P => { const v = P.open ? slopeW(a, P) : 0; tot += v; return v; });
  if (tot < 0.05) return null;
  let r = Math.random() * tot;
  for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; }
  return list[list.length - 1];
}
function startSlope(a, P, s0) {
  a.state = 'ski'; a.P = P; a.s = s0; a.L = null; slopeWishes(a, P);
  const fit = a.kind === 'sled' ? 0.8 : SKILL_W[a.skill][P.diff]; a.sat += (fit - 0.45) * 0.09 + (has('school') && a.skill === 0 ? 0.03 : 0) + ((COND[P.cond] || {}).sat || [0, 0, 0])[a.skill];
}
function walkToLift(a) {
  let best = null;
  for (const L of G.lifts) if (L.open) { const d = dist2d(a.x, a.z, L.a.x, L.a.z); if (d < 450 && (!best || d < best.d)) best = { L, d }; }
  if (!best) { leave(a, -0.06); return; }
  a.state = 'walk'; a.wx0 = a.x; a.wz0 = a.z; a.L = best.L; a.wlen = Math.max(5, best.d); a.wt = 0; a.sat -= 0.03; wish(a, 'walk', null, 0.12);
}
function endSlope(a) {
  const P = a.P, m = minuteOf(); a.runs++; a.sat += 0.03;
  P.wear = Math.min(1, (P.wear || 0) + a.gpa / (P.len * 0.4 + 80));
  guestRun(a, P);
  if (a.runs >= a.maxRuns || m >= a.leaveAt) { leave(a); return; }
  // Sulten eller kald: en pause på kafeen
  if (guestBreak(a)) return;
  if (P.to && P.to.type === 'lift') { const L = liftById(P.to.id); if (L && L.open) { joinQueue(a, L); return; } }
  else if (P.to && P.to.type === 'slope') { const Q = slopeById(P.to.id); if (Q && Q.open) { startSlope(a, Q, P.to.s); return; } }
  walkToLift(a);
}
function arriveTop(a) {
  const L = a.L;
  if (a.kind === 'tour') {
    a.state = 'view'; a.until = minuteOf() + 20 + Math.random() * 25; glog(a, `Took ${L.name} up for the view`);
    const ang = Math.random() * 6.28, r = 10 + Math.random() * 25; a.ox = Math.cos(ang) * r; a.oz = Math.sin(ang) * r;
    a.sat += 0.12 + (G.today.weather.aurora && U.uNight.value > 0.6 ? (has('aurora') ? 0.4 : 0.25) : 0) + (G.today.weather.type === 'clear' ? 0.08 : 0);
    if (G.today.weather.aurora && U.uNight.value > 0.6) wish(a, 'aurora', null, 0.5);
    else if (G.today.midnightSun && minuteOf() > 1260) wish(a, 'sun', null, 0.4);
    else if (G.today.weather.type === 'clear') wish(a, 'view', null, 0.1);
    return;
  }
  const P = chooseSlope(a, L.slopesFrom);
  if (P) { startSlope(a, P, 0); return; }
  if (!onGroundLift(L.type)) { a.state = 'down'; a.t = 1; a.sat -= 0.08; }
  else leave(a, -0.15);
}
const SPD = [[3.5, 7, 7.5], [5.5, 13, 14], [7.5, 20, 22]];
function stepAgents(dt) {
  const m = minuteOf(), T = G.today;
  while (T.arrivals.length && T.arrivals[T.arrivals.length - 1].m <= m) spawnAgent(T.arrivals.pop().kind);
  for (const L of G.lifts) {
    const Ty = LIFT_TYPES[L.type];
    if (L.open) {
      L.phase += dt * Ty.speed;
      L.acc = Math.min(L.acc + Ty.cap * (has('rfid') ? 1.15 : 1) * liftCrewF() / 3600 / T.gpa * dt, 3);
      while (L.acc >= 1 && L.queue.length) { L.acc--; const a = L.queue.shift(); if (!a.dead) { a.state = 'up'; a.t = 0; if ((a.qT || 0) < 90) wish(a, 'noqueue', null, 0.015); guestBoard(a, L); a.qT = 0; } }
    } else if (L.queue.length) { for (const a of L.queue) leave(a, -0.12); L.queue = []; }
  }
  for (const a of agents) {
    if (a.dead) continue;
    switch (a.state) {
      // De første minuttene i kø er greit, etter det blir gjestene stadig mer misfornøyde
      case 'queue': a.qT = (a.qT || 0) + dt; if (a.qT > 240) a.sat -= 0.003 * dt / 60; if (a.qT > 900) wish(a, 'queue', a.L, 0.6); if (a.qT > 300 && liftCrewF() < 0.99) wish(a, 'liftops', null, 0.02); break;
      case 'up': a.t += dt * LIFT_TYPES[a.L.type].speed / a.L.len; if (a.t >= 1) arriveTop(a); break;
      case 'down': a.t -= dt * LIFT_TYPES[a.L.type].speed / a.L.len; if (a.t <= 0) leave(a); break;
      case 'view': if (m >= a.until) { a.state = 'down'; a.t = 1; } break;
      case 'xc': stepXCAgent(a, dt); break;
      case 'eat': guestEatStep(a, m); break;
      case 'walk': a.wt += dt * 1.3 / a.wlen; if (a.wt >= 1) { if (a.L.open) joinQueue(a, a.L); else leave(a, -0.05); } break;
      case 'ski': {
        const P = a.P, k = clamp(Math.floor(a.s / 5), 0, P.grad.length - 1), sp = SPD[a.skill];
        const v = Math.min(sp[2], sp[0] + P.grad[k] * sp[1]);
        const s0 = a.s; a.s += v * dt;
        for (const br of P.branches) if (s0 < br.s && a.s >= br.s && br.P.open) {
          const w = slopeW(a, br.P), wc = slopeW(a, P);
          if (Math.random() < w / (w + wc + 0.01) * 0.85) { startSlope(a, br.P, 0); break; }
        }
        if (a.state === 'ski' && a.s >= a.P.len2) endSlope(a);
        break;
      }
    }
  }
  if (agents.length > 50 && agents.some(a => a.dead)) agents = agents.filter(a => !a.dead);
}
function agentPos(a, out) {
  switch (a.state) {
    case 'queue': {
      const L = a.L, i = a.qi || 0;
      if (L.type === 'carpet') {
        const row = Math.floor(i / 8), col = i % 8;
        out.x = L.a.x - L.dx * (8 + row * 1.3) + L.px * (col - 3.5) * 1.3; out.z = L.a.z - L.dz * (8 + row * 1.3) + L.pz * (col - 3.5) * 1.3;
        out.y = hAt(out.x, out.z); return out;
      }
      // I kø-slusene ved siden av bunnstasjonen: fire rader fram til billettportene, så en klynge utenfor
      const s = LIFT_TYPES[L.type].side; let lx, lz;
      if (i < 24) { lx = -(s + 1.9) - Math.floor(i / 4) * 1.05; lz = 3.2 + (i % 4) * 1.2; }
      else { const j = i - 24; lx = -(s + 8.6) - Math.floor(j / 7) * 1.1; lz = 2.2 + (j % 7) * 1.15; }
      const jit = ((i * 7919) % 13) / 13 - 0.5;
      out.x = L.a.x + L.px * lx + L.dx * (lz + jit * 0.25); out.z = L.a.z + L.pz * lx + L.dz * (lz + jit * 0.25);
      out.y = lx > -(s + 3) ? Math.max(hAt(out.x, out.z), hAt(L.a.x, L.a.z) + 0.4) : hAt(out.x, out.z);
      return out;
    }
    case 'up': return liftPoint(a.L, a.t, 1, onGroundLift(a.L.type), out);
    case 'down': return liftPoint(a.L, a.t, -1, false, out);
    case 'view': out.x = a.L.b.x + a.ox; out.z = a.L.b.z + a.oz; out.y = hAt(out.x, out.z); return out;
    case 'xc': return slopePoint(a.X, a.s, a.lat * 1.6, out);
    case 'eat': out.x = a.B.x + a.ox; out.z = a.B.z + a.oz; out.y = hAt(out.x, out.z); return out;
    case 'walk': out.x = lerp(a.wx0, a.L.a.x, a.wt); out.z = lerp(a.wz0, a.L.a.z, a.wt); out.y = hAt(out.x, out.z); return out;
    case 'ski': return slopePoint(a.P, a.s, clamp(a.lat + (a.av || 0) + (a.hold > 0 || a.hurt ? 0 : 0.3 * Math.sin(a.s / 16 + a.phase)), -1.15, 1.15) * a.P.width * 0.4, out);
  }
  return out;
}

/* ---------- Tiden går ---------- */
function stepSim(dtMin) {
  if (!G.today) return;
  let left = dtMin;
  while (left > 0) {
    const day = Math.floor(G.t / 1440);
    const step = Math.min(left, 0.08, (day + 1) * 1440 - G.t + 1e-6);
    G.t += step; left -= step;
    if (Math.floor(G.t / 1440) !== day) { endDay(); if (!G.today || G.paused) return; continue; }
    const m = minuteOf();
    for (const L of G.lifts) {
      const was = L.open; L.open = liftOpenAt(L, m);
      if (L.open) spend(LIFT_TYPES[L.type].hourly * (has('service') ? 0.75 : 1) * step / 60);
      L.wasOpen = was;
    }
    for (const P of G.slopes) {
      P.open = slopeOpenAt(P, m);
      if (P.open && P.lit && U.uNight.value > 0.3) spend(P.len / 1000 * 1200 * step / 60);
    }
    stepAgents(step * 60);
    stepResearch(step);
    stepAvalanche(step);
    if (Math.floor(G.t / 60) !== Math.floor((G.t - step) / 60)) snowNow();
    timedNotes(m);
  }
}
function timedNotes(m) {
  const T = G.today;
  shipNotes(m);
  if (T.weather.aurora > 0.3 && m >= 1080 && !T.told.aur && sunElev(m) < -10) {
    T.told.aur = true;
    toast(G.slopes.some(P => P.lit) ? `Northern lights over ${META.name}! The evening skiers on the lit trails are cheering.` : `Northern lights over ${META.name}! The gondolas fill up with tourists.`, 'good');
  }
}
function endDay() {
  const T = G.today;
  for (const a of agents) leave(a);
  agents = []; for (const L of G.lifts) L.queue = [];
  villageDay(T);
  if (T.hotelRev) { earn(T.hotelRev, 'hotel'); const hs = G.bldgs.filter(B => B.type === 'hotel' && B.conn); for (const B of hs) revAt('B' + B.id, T.hotelRev / hs.length); }
  G.lastRevAt = T.revAt || G.lastRevAt;
  const guests = T.skiers + T.tourists + (T.sledders || 0) + (T.bikers || 0) + (T.xcSkiers || 0), sat = T.satN ? T.satSum / T.satN : null;
  // Omdømmet følger hvor fornøyde gjestene er, men jevnt: én dårlig dag drar det ikke langt ned
  if (sat != null) G.rep = clamp(G.rep * 0.88 + sat * 0.12, 0, 1);
  const res = T.revenue - T.costs;
  const rd = o => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, Math.round(v)]));
  G.days.push({ day: T.day, date: T.date, skiers: T.skiers, tourists: T.tourists, sledders: T.sledders || 0, bikers: T.bikers || 0, xcSkiers: T.xcSkiers || 0, rev: Math.round(T.revenue), cost: Math.round(T.costs), res: Math.round(res), sat,
    revCat: rd(T.revCat), costCat: rd(T.costCat), sales: Object.fromEntries(Object.entries(T.sales || {}).map(([k, v]) => [k, { n: Math.round(v.n), rev: Math.round(v.rev) }])) });
  if (G.days.length > 60) G.days.shift();
  histPush(T, guests, res);
  G.bestDay = Math.max(G.bestDay, T.skiers);
  G.totals.guests += guests; G.totals.profit += res;
  eventsEndDay(T);
  dayInjuries(T);
  checkGoals();
  saveLocal();
  startDay();
}
function endSeason() {
  G.today = null; G.paused = true;
  showSeasonEnd();
}
function nextSeason() {
  G.season++; G.t = 8 * 60; G.seasonCards = 0; G.paused = false; G.days = []; G.hist = []; G.flags.toldPolar = false; G.flags.toldSunBack = false; G.flags.toldMidnight = false;
  startDay();
  saveLocal();
}

/* ---------- Mål ---------- */
const GOALS = [
  { id: 'lift', text: 'Build your first new lift', test: () => G.lifts.some(L => L.type !== 'tram') },
  { id: 'slope', text: 'Make three pistes connected to a lift', test: () => G.slopes.filter(P => P.from).length >= 3 },
  { id: 'ski', text: 'Ski a piste yourself', test: () => !!G.flags.skied },
  { id: 'vm', text: 'Host the World Championships', test: () => !!(G.events && G.events.hosted.vm) },
  { id: 'vmgold', text: 'Win World Championship gold', test: () => !!(G.events && G.events.medals && Object.values(G.events.medals).some(r => r === 1)) },
  { id: 'light', text: 'Light a piste before the polar night', test: () => G.slopes.some(P => P.lit) },
  { id: 'g500', text: 'Welcome 500 skiers in one day', test: () => G.bestDay >= 500 },
  { id: 'tind', get text() { return `Build a lift to the top of ${META.top.name}`; }, test: () => G.lifts.some(L => L.topH > hAt(META.top.x, META.top.z) - 160) },
  { id: 'flip', text: 'Do a backflip on skis', test: () => !!G.flags.flip },
  { id: 'tech', text: 'Research the gondola', test: () => has('gondola') },
  { id: 'parkg', text: 'Build a terrain park with five features', test: () => PARKS().length >= 5 },
  { id: 'animals', text: 'See reindeer, moose and ptarmigan while skiing', test: () => !!(G.flags.seen && G.flags.seen.rein && G.flags.seen.elg && G.flags.seen.rype) },
  { id: 'wing', text: 'Fly a wingsuit from a peak and land with the parachute', test: () => !!G.flags.wing },
  { id: 'fullhouse', text: 'Shoot a clean sweep at the range', test: () => !!G.flags.fullHouse },
  { id: 'kpoint', text: 'Jump past the K-point on a ski jump', test: () => !!G.flags.kpoint },
  { id: 'escape', text: 'Escape an avalanche you triggered yourself', test: () => !!G.flags.escaped },
  { id: 'event', text: 'Host a competition', test: () => !!G.events && Object.keys(G.events.hosted).length > 0 },
  { id: 'm100', text: 'Have $10M in the bank', test: () => G.money >= 100e6 },
];
function checkGoals() {
  if (G.events) checkEvents();
  for (const g of GOALS) if (!G.goals[g.id] && g.test()) { G.goals[g.id] = true; toast('Goal reached: ' + g.text, 'gold'); }
}
