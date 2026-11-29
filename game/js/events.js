/* ================= Renn og konkurranser ================= */
const EVENTS = [
  { id: 'club', name: 'Club slalom', kind: 'race', disc: 'sl', cost: 0.25e6, spect: 300, sponsor: 0.2e6, rep: 0.02, prize: [40000, 20000, 10000], field: 24, level: 1.05,
    desc: 'Local clubs race slalom on the steepest red or black piste.' },
  { id: 'slopestyle', name: 'Slopestyle in the terrain park', kind: 'park', cost: 0.6e6, spect: 900, sponsor: 0.6e6, rep: 0.04, prize: [80000, 40000, 20000], field: 18, top: 84,
    desc: 'The young riders show off tricks over jumps and rails. The judges score tricks, variety and control.' },
  { id: 'skicross', name: 'National Cup ski cross', kind: 'cross', cost: 0.8e6, spect: 1800, sponsor: 1e6, rep: 0.04, prize: [70000, 35000, 18000], field: 4,
    desc: 'Four racers at once on a course with rollers, jumps and banked turns. First across the line wins. Stay inside the net.' },
  { id: 'parallel', name: 'Parallel slalom', kind: 'parallel', cost: 0.5e6, spect: 1200, sponsor: 0.6e6, rep: 0.03, prize: [60000, 30000, 15000], field: 8,
    desc: 'Two at a time on parallel courses with red and blue gates. Win the quarterfinal, the semifinal and the final. With two players you race each other on a split screen.' },
  { id: 'bigair', name: 'Big air', kind: 'bigair', cost: 1e6, spect: 3000, sponsor: 1.4e6, rep: 0.05, prize: [90000, 45000, 22000], field: 14, top: 92,
    desc: 'Three jumps on the biggest kicker in the park. The two best count. The judges score difficulty, height and landing.' },
  { id: 'freeride', name: 'Freeride Challenge', kind: 'freeride', cost: 1.2e6, spect: 1400, sponsor: 1.5e6, rep: 0.06, prize: [150000, 75000, 35000], field: 16, top: 87,
    desc: 'From a mountain top down into untouched snow. The judges look at line choice, speed, air and control.' },
  { id: 'jumpkids', name: 'Kids’ and juniors’ ski jumping', kind: 'jump', hill: 'k30', cost: 0.15e6, spect: 350, sponsor: 0.15e6, rep: 0.02, prize: [20000, 10000, 5000], field: 20,
    desc: 'The clubs send their youngest jumpers to the small hill. Two rounds, distance and style.' },
  { id: 'jumpnc', name: 'National Cup ski jumping', kind: 'jump', hill: 'k90', cost: 1.5e6, spect: 2500, sponsor: 2e6, rep: 0.05, prize: [100000, 50000, 25000], field: 30,
    desc: 'The country’s best jumpers on the normal hill. Two rounds with five judges.' },
  { id: 'jumpwc', name: 'Ski Jumping World Cup', kind: 'jump', hill: 'k120', cost: 10e6, spect: 15000, sponsor: 18e6, rep: 0.14, prize: [600000, 300000, 150000], field: 40, boost: 0.3,
    desc: 'The world’s best jumpers on the large hill under the northern lights. The TV broadcast brings 30 % more skiers for a month.' },
  { id: 'xcrace', name: 'Cross-country citizen race', kind: 'xc', laps: 2, cost: 0.2e6, spect: 500, sponsor: 0.25e6, rep: 0.02, prize: [30000, 15000, 8000], field: 30, level: 1.02,
    desc: 'Mass start: 30 citizen and club racers ski two laps in free technique, and the first to the finish wins. Skate with W, pole with Q, and save your energy for the sprint.' },
  { id: 'biathlon', name: 'National Cup biathlon', kind: 'xc', shoot: true, laps: 3, cost: 1.2e6, spect: 2200, sponsor: 1.8e6, rep: 0.05, prize: [90000, 45000, 22000], field: 30, level: 0.93,
    desc: 'Mass start with three laps: prone shooting after the first and standing after the second. Every miss means a penalty loop behind the range. Your pulse makes the sights shaky.' },
  { id: 'xcrelay', name: 'Cross-country relay', kind: 'xc', relay: true, laps: 2, cost: 0.6e6, spect: 1600, sponsor: 0.7e6, rep: 0.03, prize: [60000, 30000, 15000], field: 8, level: 0.98,
    desc: 'Teams of four. Your teammates ski the first three legs, and you ski the anchor leg. Teams go out in the order they tag, so you may have to chase.' },
  { id: 'birelay', name: 'Biathlon relay', kind: 'xc', relay: true, shoot: true, laps: 3, cost: 1.5e6, spect: 2800, sponsor: 2.2e6, rep: 0.05, prize: [100000, 50000, 25000], field: 8, level: 0.92,
    desc: 'Teams of four with shooting on every leg. You ski the anchor leg with prone and standing shooting, and every miss means a penalty loop.' },
  { id: 'wc', name: 'Giant Slalom World Cup', kind: 'race', disc: 'gs', cost: 8e6, spect: 9000, sponsor: 12e6, rep: 0.12, prize: [500000, 250000, 120000], field: 40, level: 0.9, boost: 0.3,
    desc: 'The world’s best race giant slalom on the longest steep piste. The TV broadcast makes the resort famous, and 30 % more skiers come for a month.' },
  { id: 'vm', name: 'World Championships', kind: 'vm', cost: 40e6, spect: 40000, sponsor: 70e6, rep: 0.2, prize: [800000, 400000, 200000], field: 40, boost: 0.45,
    desc: 'The world’s best in four events: giant slalom, large hill ski jumping, and mass starts in cross-country and biathlon. You can enter all of them and fight for medals. The TV broadcast brings 45 % more guests for a month.' },
];
// Øvelsene i VM: samme løyper og bakker som de andre rennene, men med verdenseliten
const VM_SUB = [
  { base: 'wc', id: 'vm-gs', name: 'World Championships giant slalom', level: 0.86, field: 40 },
  { base: 'jumpwc', id: 'vm-jump', name: 'World Championships large hill', field: 40 },
  { base: 'xcrace', id: 'vm-xc', name: 'World Championships cross-country mass start', laps: 3, level: 0.9, field: 30 },
  { base: 'biathlon', id: 'vm-bi', name: 'World Championships biathlon mass start', laps: 3, level: 0.86, field: 30 },
].map(o => Object.assign({}, EVENTS.find(e => e.id === o.base), o, { vm: true, prize: [800000, 400000, 200000], spect: 10000 }));
const NATION_COL = { NOR: '#BA0C2F', SWE: '#1E5BD0', AUT: '#D12A2F', SUI: '#D12A2F', ITA: '#1E9A4B', FRA: '#1E5BD0', USA: '#13212B', GER: '#13212B', SLO: '#2FA3C9', CAN: '#D12A2F', FIN: '#F2F4F6' };
const MEDAL = ['', 'gold', 'silver', 'bronze'];
const FIRST = ['Ingrid', 'Sindre', 'Mia', 'Henrik', 'Thea', 'Jonas', 'Emma', 'Lars', 'Sofie', 'Magnus', 'Nora', 'Even', 'Ida', 'Kasper', 'Tiril', 'Eirik', 'Maren', 'Ole', 'Hedda', 'Vetle', 'Live', 'Tobias', 'Selma', 'Aksel'];
const LAST = ['Johansen', 'Hansen', 'Pedersen', 'Nilsen', 'Berg', 'Haugen', 'Eriksen', 'Lund', 'Strand', 'Moe', 'Bakken', 'Solberg', 'Myhre', 'Isaksen', 'Pettersen', 'Lie', 'Dahl', 'Sørensen', 'Jakobsen', 'Holm'];
const WC_NAMES = [['Lukas', 'Huber', 'AUT'], ['Marco', 'Brunner', 'SUI'], ['Luca', 'Ferrari', 'ITA'], ['Théo', 'Martin', 'FRA'], ['Jake', 'Miller', 'USA'], ['Erik', 'Lindqvist', 'SWE'],
  ['Felix', 'Wagner', 'GER'], ['Žan', 'Kovač', 'SLO'], ['Liam', 'Tremblay', 'CAN'], ['Jonas', 'Gruber', 'AUT'], ['Nico', 'Meier', 'SUI'], ['Paolo', 'Rossi', 'ITA'], ['Hugo', 'Bernard', 'FRA'], ['Oskar', 'Berg', 'NOR']];
const CLUBS = ['Tromsø SLK', 'Kroken IL', 'Lyngen SK', 'Kvaløya SK', 'Balsfjord IL', 'Narvik SLK', 'Alta IF', 'Harstad SK'];

function evState() { if (!G.events) G.events = { sched: [], hosted: {}, best: {}, unlocked: {} }; return G.events; }
const evById = id => EVENTS.find(e => e.id === id) || VM_SUB.find(e => e.id === id);
// Offisielt løp: på renndagen, én gang (i VM én gang per øvelse)
const officialFor = E => E.vm ? isEventToday('vm') && !(G.today.vmRun || {})[E.id] : isEventToday(E.id) && !G.today.eventRun;
function markRun(E) { if (E.vm) (G.today.vmRun || (G.today.vmRun = {}))[E.id] = true; else G.today.eventRun = true; }
const absDay = d => G.season * 400 + d;
function isEventToday(id) { return !!(G.today && G.today.event === id); }

/* ---------- Løyper og krav ---------- */
function raceCourse(E) {
  const gs = E.disc === 'gs', list = (G.net ? G.net.slopes : []).filter(P => !P.sled && !P.bike && P.diff >= 2 && P.drop >= (gs ? 350 : 120) && P.len >= (gs ? 900 : 300));
  return list.sort((a, b) => b.drop - a.drop)[0] || null;
}
// Den lengste rundløypa med snø og parkering, og for skiskyting med stadion ved starten
const xcCourse = E => XCS().filter(X => X.loop && X.len >= 1000 && xcReachable(X) && xcOpen(X) && (!E.shoot || rangeNear(X))).sort((a, b) => b.len - a.len)[0] || null;
// Forventet tid per runde for en god turløper: tregere jo mer stigning løypa har
const xcPar = X => X.len2 / clamp(7 / (1 + (X.climb || 0) / Math.max(X.len, 1) * 9), 4, 7);
// Skicross: den lengste røde eller svarte løypa med nok fall og bredde
function crossCourse() { return (G.net ? G.net.slopes : []).filter(P => !P.sled && !P.bike && P.diff >= 1 && P.len >= 450 && P.drop >= 90 && P.width >= 20).sort((a, b) => (b.drop - Math.abs(b.avgG - 0.22) * 900) - (a.drop - Math.abs(a.avgG - 0.22) * 900))[0] || null; }
// Big air: det største hoppet i parken
function bigKick() { const k = PARKS().filter(o => o.type === 'bigair' || o.type === 'kickL'); return k.sort((a, b) => b.T.h - a.T.h)[0] || null; }
function freerideCourse() {
  const tops = (G.net ? G.net.lifts : []).filter(L => L.topH >= 600);
  if (!tops.length) return null;
  let best = null;
  for (const pk of META.peaks || []) {
    const h = hAt(pk.x, pk.z); if (h < 650 || !inMap(pk.x, pk.z, 250)) continue;
    const d = Math.min(...tops.map(L => dist2d(L.b.x, L.b.z, pk.x, pk.z)));
    if (d > 2500) continue;
    const sc = h - d * 0.25;
    if (!best || sc > best.sc) best = { pk, h, sc };
  }
  return best;
}
function eventReqs(E) {
  const net = G.net || { lifts: [], slopes: [] }, guests = G.totals.guests + (G.today ? G.today.skiers + G.today.tourists : 0);
  const pk = PARKS();
  if (E.vm) {
    const vmOK = !!evState().unlocked.vm;
    const course = E.kind === 'race' ? !!raceCourse(E) : E.kind === 'jump' ? JUMPS().some(o => o.type === 'k120') : !!xcCourse(E);
    return [['The World Championships are unlocked', vmOK], [E.kind === 'race' ? 'Giant slalom piste' : E.kind === 'jump' ? 'Large hill (K120)' : E.shoot ? 'Loop with a biathlon range' : 'Cross-country loop', course]];
  }
  switch (E.id) {
    case 'xcrelay': return [
      ['A cross-country loop of at least 1 km', !!xcCourse(E)],
      ['Has hosted a cross-country citizen race', !!evState().hosted.xcrace]];
    case 'birelay': return [
      ['A loop with a biathlon range at the start', !!xcCourse(E)],
      ['Has hosted National Cup biathlon', !!evState().hosted.biathlon],
      ['Reputation of at least 60 %', G.rep >= 0.6]];
    case 'vm': return [
      ['Has hosted the Giant Slalom World Cup', !!evState().hosted.wc],
      ['Has hosted the Ski Jumping World Cup', !!evState().hosted.jumpwc],
      ['Has hosted a biathlon relay', !!evState().hosted.birelay],
      ['At least two hotels', G.bldgs.filter(B => B.type === 'hotel').length >= 2],
      ['Reputation of at least 85 %', G.rep >= 0.85],
      ['At least five on the ski patrol', staff().patrol >= 5]];
    case 'club': return [
      ['A red or black piste with at least 120 m of vertical', !!raceCourse(E)],
      ['At least two lifts that guests can reach', net.lifts.length >= 2],
      ['2,000 guests in total', guests >= 2000]];
    case 'slopestyle': return [
      ['The Terrain park research', has('park')],
      ['At least four park features, with a big kicker and a rail', pk.length >= 4 && pk.some(o => o.type === 'kickL') && pk.some(o => o.type === 'rail')],
      ['Reputation of at least 55 %', G.rep >= 0.55]];
    case 'skicross': return [
      ['The Terrain park research', has('park')],
      ['A blue, red or black piste of at least 450 m with 90 m of vertical', !!crossCourse()],
      ['Reputation of at least 50 %', G.rep >= 0.5]];
    case 'parallel': return [
      ['A blue, red or black piste of at least 260 m that is at least 20 m wide', !!parCourse()],
      ['At least two lifts that guests can reach', net.lifts.length >= 2],
      ['Reputation of at least 50 %', G.rep >= 0.5]];
    case 'bigair': return [
      ['The Terrain park research', has('park')],
      ['A big air jump or a big kicker in the park', !!bigKick()],
      ['Reputation of at least 55 %', G.rep >= 0.55]];
    case 'freeride': return [
      ['A lift with its top above 600 m, and a peak above 650 m nearby', !!freerideCourse()],
      ['Reputation of at least 60 %', G.rep >= 0.6],
      ['At least two on the ski patrol', staff().patrol >= 2],
      ['15,000 guests in total', guests >= 15000]];
    case 'jumpkids': return [
      ['A small ski jump (K30)', JUMPS().some(o => o.type === 'k30')],
      ['1,000 guests in total', guests >= 1000]];
    case 'jumpnc': return [
      ['A normal hill (K90)', JUMPS().some(o => o.type === 'k90')],
      ['Reputation of at least 60 %', G.rep >= 0.6],
      ['At least one on the ski patrol', staff().patrol >= 1]];
    case 'jumpwc': return [
      ['A large hill (K120)', JUMPS().some(o => o.type === 'k120')],
      ['At least one hotel', G.bldgs.some(B => B.type === 'hotel')],
      ['Reputation of at least 75 %', G.rep >= 0.75],
      ['At least three on the ski patrol', staff().patrol >= 3],
      ['Has hosted National Cup ski jumping', !!evState().hosted.jumpnc]];
    case 'xcrace': return [
      ['A cross-country loop of at least 1 km, with snow and parking nearby', !!xcCourse(E)],
      ['1,500 guests in total', guests >= 1500]];
    case 'biathlon': return [
      ['A loop of at least 1 km with a biathlon range at the start', !!xcCourse(E)],
      ['Reputation of at least 55 %', G.rep >= 0.55],
      ['At least one on the ski patrol', staff().patrol >= 1],
      ['Has hosted a cross-country citizen race', !!evState().hosted.xcrace]];
    case 'wc': return [
      ['A red or black piste with at least 350 m of vertical and 900 m of length', !!raceCourse(E)],
      ['An express chair, gondola or cable car', net.lifts.some(L => L.type === 'chair6' || L.type === 'gondola' || L.type === 'tram')],
      ['At least one hotel', G.bldgs.some(B => B.type === 'hotel')],
      ['Reputation of at least 70 %', G.rep >= 0.7],
      ['At least three on the ski patrol', staff().patrol >= 3],
      ['Has hosted a club race', !!evState().hosted.club]];
  }
  return [];
}
const eventReady = E => eventReqs(E).every(r => r[1]);
function checkEvents() {
  const ev = evState();
  for (const E of EVENTS) if (!ev.unlocked[E.id] && eventReady(E)) { ev.unlocked[E.id] = true; toast(`New competition unlocked: ${E.name}. See the Events tab.`, 'gold'); }
}

/* ---------- Arrangere ---------- */
function arrangeEvent(id) {
  const E = evById(id), ev = evState();
  if (!E || ev.sched.some(s => s.id === id) || !eventReady(E)) return;
  if (G.money < E.cost) { toast('You can’t afford to host this.', 'bad'); return; }
  const today = Math.floor(G.t / 1440);
  let day = -1;
  for (let d = today + 2; d < today + 10; d++) if (dateOf(d).getDay() === 6 && !ev.sched.some(s => s.day === absDay(d))) { day = d; break; }
  if (day < 0 || day >= seasonDays()) { toast('The season is too close to the end to host more competitions.', 'bad'); return; }
  spend(E.cost); ev.sched.push({ id, day: absDay(day) });
  toast(`${E.name} will be held on Saturday, ${fmtDate(dateOf(day))}.`, 'good'); saveLocal();
}
function eventsStartDay() {
  const ev = evState(), T = G.today, abs = absDay(T.day);
  ev.sched = ev.sched.filter(s => s.day >= abs);
  const s = ev.sched.find(x => x.day === abs); if (!s) return;
  const E = evById(s.id); T.event = E.id;
  T.eventSpect = Math.round(E.spect * (0.6 + 0.8 * G.rep) * ({ storm: 0.4, snow: 0.85 }[T.weather.type] || 1));
  earn(E.sponsor + T.eventSpect * 160, 'events');
  toast(`Today: ${E.name}! ${NF.format(T.eventSpect)} spectators are expected. Race yourself from the Events tab.`, 'gold');
}
function eventsEndDay(T) {
  if (!T.event) return;
  const E = evById(T.event), ev = evState();
  ev.hosted[E.id] = (ev.hosted[E.id] || 0) + 1;
  ev.sched = ev.sched.filter(s => s.day !== absDay(T.day));
  G.rep = clamp(G.rep + E.rep, 0, 1);
  if (E.boost) G.eventBoost = { until: absDay(T.day) + 30, ski: E.boost };
  toast(`${E.name} was a success with ${NF.format(T.eventSpect)} spectators. Your reputation went up.`, 'gold');
}
const eventBoost = () => G.eventBoost && G.eventBoost.until > promoDay() ? G.eventBoost.ski : 0;

/* ---------- Kjøre selv ---------- */
let compGroup = null;
function slopeFrame(P, s, lat = 0) {
  const a = slopePoint(P, s - 1.5, 0, { x: 0, y: 0, z: 0 }), b = slopePoint(P, s + 1.5, 0, { x: 0, y: 0, z: 0 });
  const tl = Math.hypot(b.x - a.x, b.z - a.z) || 1, tx = (b.x - a.x) / tl, tz = (b.z - a.z) / tl;
  const c = slopePoint(P, s, lat, { x: 0, y: 0, z: 0 });
  return { x: c.x, z: c.z, tx, tz, nx: -tz, nz: tx };
}
function makeGates(P, gs) {
  const sp = gs ? 30 : 19, amp = Math.min(P.width * (gs ? 0.24 : 0.17), gs ? 6 : 3.6), hw = gs ? 4.2 : 3.2, out = [];
  for (let s = 40, k = 0; s < P.len2 - 45; s += sp, k++) {
    const f = slopeFrame(P, s, (k % 2 ? 1 : -1) * amp);
    out.push({ ...f, hw, red: k % 2 === 0 });
  }
  return out;
}
// Forventet tid for en god klubbløper, i sekunder
function racePar(P, gs) {
  const v = clamp(6 + 26 * P.avgG, 8, 21) * (gs ? 0.92 : 0.74);
  return (P.len2 - 50) / v;
}
function bannerTexture(text, bg) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 96;
  const c = cv.getContext('2d'); c.fillStyle = bg; c.fillRect(0, 0, 1024, 96);
  c.fillStyle = '#fff'; c.font = '700 70px "Barlow Condensed","Arial Narrow",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, 512, 52);
  return new THREE.CanvasTexture(cv);
}
function arch(x, z, nx, nz, w, text, bg) {
  const g = new THREE.Group(), y = hAt(x, z) + 0.35, mat = MAT.dark;
  for (const s of [-1, 1]) g.add(box(0.25, 4.8, 0.25, mat, x + nx * s * w / 2, y + 2.4, z + nz * s * w / 2));
  const bh = w * 96 / 1024;
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(w, bh), new THREE.MeshBasicMaterial({ map: bannerTexture(text, bg), side: THREE.DoubleSide }));
  ban.position.set(x, y + 4.8 - bh / 2, z); ban.rotation.y = Math.atan2(nx, nz) - Math.PI / 2; g.add(ban);
  // Fjærflagg utenfor stolpene, to på hver side
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
    const o = w / 2 + 1.8 + i * 2.4, fx = x + nx * s * o, fz = z + nz * s * o;
    g.add(featherFlag(fx, fz, Math.atan2(nx, nz) - Math.PI / 2, (i + (s > 0 ? 1 : 0)) % 3));
  }
  return g;
}
// Fjærflagg (egne design): en bøyd stang og en høy, smal duk med avrundet topp
const FFLAG_MAT = [];
function flagTexture(k) {
  if (FFLAG_MAT[k]) return FFLAG_MAT[k];
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 512;
  const c = cv.getContext('2d'), D = [['#E5484D', '#FFFFFF', 'STOMP IT'], ['#13212B', '#5BE3A0', 'STOMP IT'], ['#2F86C9', '#FFFFFF', 'PIVAN']][k];
  c.fillStyle = D[0]; c.fillRect(0, 0, 128, 512);
  c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(0, 0, 14, 512);
  c.save(); c.translate(70, 256); c.rotate(-Math.PI / 2); c.fillStyle = D[1]; c.font = '900 64px Arial Black, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(D[2], 0, 0, 440); c.restore();
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; FFLAG_MAT[k] = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide });
  return FFLAG_MAT[k];
}
function featherFlag(x, z, ry, k) {
  const g = new THREE.Group(), y = hAt(x, z) + 0.3, W = 0.85, H = 3.3;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 4.2, 6), MAT.dark); pole.position.set(x, y + 2.1, z); g.add(pole);
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0, H); sh.quadraticCurveTo(W * 1.05, H, W, H * 0.78); sh.lineTo(W * 0.82, H * 0.05); sh.lineTo(0, 0);
  const geo = new THREE.ShapeGeometry(sh, 8), pa = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pa.count; i++) uv.setXY(i, pa.getX(i) / W, pa.getY(i) / H);
  const f = new THREE.Mesh(geo, flagTexture(k)); f.position.set(x, y + 0.75, z); f.rotation.y = ry + (k - 1) * 0.25; g.add(f);
  return g;
}
function newCompGroup() {
  if (compGroup) { scene.remove(compGroup); compGroup.traverse(c => { if (c.geometry) c.geometry.dispose(); }); }
  compGroup = new THREE.Group(); scene.add(compGroup); spectCrowd = null; spectList = [];
  return compGroup;
}
// Tilskuerne: i målområdet og ved noen porter i alpint, på stadion og i den bratteste motbakken i langrenn, langs parken i slopestyle
function compSpectators(C) {
  let n = spectCount(C.E, C.official);
  let spots = [];
  if (C.kind === 'race') {
    const S = C.P.samples, fin = S.filter(s => s.d > C.P.len2 - 140 && s.d < C.P.len2 - 12), mid = S.filter(s => Math.abs(s.d - C.P.len2 * 0.55) < 25);
    spots = [...spotsAlong(fin, C.P.width * 0.5, 4, 2.2), ...spotsAlong(mid, C.P.width * 0.5, 2, 2.6)];
  } else if (C.kind === 'xc') {
    const S = C.X.samples, sh = trailShape(C.X);
    let kc = 0; for (let k = 0; k < S.length; k++) if (sh.g[k] > sh.g[kc]) kc = k;
    const stad = S.filter(s => s.d < 70 || s.d > C.X.len2 - 70), climb = S.slice(Math.max(0, kc - 6), kc + 7);
    spots = [...spotsAlong(stad.filter(s => s.d < 70), XC.width / 2, 4, 2.2), ...spotsAlong(stad.filter(s => s.d >= 70), XC.width / 2, 3, 2.4), ...spotsAlong(climb, XC.width / 2, 2, 2)];
  } else if (C.kind === 'park' && C.preset && C.preset.course) {
    // Slopestyle-løypa: publikum på voll langs hele løypa, tettest ved det store hoppet og i målområdet
    const CC = C.preset.course, D = crsMake(CC), h = CC.half + 1, last = D.secs[D.secs.length - 2];
    const line = (z0, z1) => [{ x: 0, z: z0 }, { x: 0, z: z1 }];
    spots = [...spotsAlong(line(last.z + 20, D.zFin + 60), h, 4, 2.0), ...spotsAlong(line(D.secs[2].z, last.z), h, 2, 3.4)];
    n = 240;
  } else if (C.kind === 'park') {
    const els = PARKS().slice().sort((a, b) => hAt(b.x, b.z) - hAt(a.x, a.z));
    spots = spotsAlong(els.map(o => ({ x: o.x, z: o.z })), 9, 3, 2.6);
  } else if (C.kind === 'parallel') {
    const S = C.P.samples.filter(s => s.d > C.s0 + C.L - 70 && s.d < C.s0 + C.L - 4);
    spots = spotsAlong(S, PAR_LANE + 4.5, 4, 2.2);
  } else if (C.kind === 'cross') {
    const P = XB.pts, k3 = XB.kick[2];
    spots = [...spotsAlong(P.filter(p => p.d > XB.L - 80), XB_W / 2 + 1, 4, 2.2), ...spotsAlong(P.filter(p => Math.abs(p.d - k3 - 15) < 18), XB_W / 2 + 1, 3, 2.4), ...spotsAlong(P.filter(p => p.d < 25), XB_W / 2 + 1, 2, 2.6)];
  } else if (C.kind === 'bigair') {
    const o = C.o, L = o.T.len, W = (u, v) => ({ x: o.x + o.dx * u + o.px * v, z: o.z + o.dz * u + o.pz * v });
    for (let u = L + 8; u < L + 60; u += 2.4) for (const s of [-1, 1]) for (let row = 0; row < 5; row++) { const p = W(u, s * ((o.prof ? o.prof.vMax : o.T.w / 2) + 4 + row * 1.3)), c = W(u, 0); spots.push({ x: p.x, z: p.z, fx: c.x, fz: c.z }); }
    for (let row = 0; row < 4; row++) for (let v = -12; v <= 12; v += 1.4) { const p = W(Math.max(L + 75, (o.len || 0) + 12) + row * 1.3, v), c = W(L + 20, 0); spots.push({ x: p.x, z: p.z, fx: c.x, fz: c.z }); }
  }
  buildSpectators(compGroup, spots, n);
}
function buildCompMeshes(C) {
  newCompGroup();
  if (C.kind === 'race') {
    const parts = [], red = [0.86, 0.13, 0.15], blue = [0.1, 0.32, 0.82];
    for (const g of C.gates) {
      const col = g.red ? red : blue, ang = Math.atan2(g.tx, g.tz);
      for (const s of [-1, 1]) {
        const px = g.x + g.nx * s * g.hw, pz = g.z + g.nz * s * g.hw, py = hAt(px, pz) + 0.3;
        parts.push([new THREE.CylinderGeometry(0.035, 0.035, 1.9, 6), mtx(px, py + 0.95, pz), col]);
        if (C.E.disc === 'gs') parts.push([new THREE.BoxGeometry(0.75, 0.55, 0.02), mtx(px - g.nx * s * 0.4, py + 1.45, pz - g.nz * s * 0.4, 0, ang, 0), col]);
        else parts.push([new THREE.BoxGeometry(0.3, 0.3, 0.02), mtx(px - g.nx * s * 0.16, py + 1.72, pz - g.nz * s * 0.16, 0, ang, 0), col]);
      }
    }
    const m = new THREE.Mesh(mergeParts(parts), new THREE.MeshLambertMaterial({ vertexColors: true }));
    compGroup.add(m);
    const s0 = slopeFrame(C.P, C.s0 + 10), f = C.fin;
    compGroup.add(arch(s0.x, s0.z, s0.nx, s0.nz, Math.min(C.P.width * 0.7, 18), 'START', '#13212B'));
    compGroup.add(arch(f.x, f.z, f.nx, f.nz, Math.min(C.P.width * 0.8, 20), 'FINISH', '#D12A2F'));
    // Pil over neste port
    C.next = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.4, 8), new THREE.MeshBasicMaterial({ color: 0x5BE3A0, transparent: true, opacity: 0.85, depthTest: false }));
    C.next.rotation.x = Math.PI; C.next.renderOrder = 30; compGroup.add(C.next);
  }
  if (C.kind === 'cross') xbMesh(compGroup);
  if (C.kind === 'parallel') parMesh(C);
  if (C.kind !== 'freeride' && C.kind !== 'peakrun' && C.kind !== 'endless') compSpectators(C);
  if (C.kind === 'xc') {
    const S = C.X.samples, a = S[0], b = S[Math.min(3, S.length - 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    compGroup.add(arch(a.x + (b.x - a.x) / l * 6, a.z + (b.z - a.z) / l * 6, -(b.z - a.z) / l, (b.x - a.x) / l, 9, 'START · FINISH', '#2C6E49'));
    C.next = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.4, 8), new THREE.MeshBasicMaterial({ color: 0x5BE3A0, transparent: true, opacity: 0.85, depthTest: false }));
    C.next.rotation.x = Math.PI; C.next.renderOrder = 30; compGroup.add(C.next);
  }
}
function startComp(id) {
  const E = evById(id); if (!E || !eventReady(E)) return;
  if (E.kind === 'jump') { startJumpComp(E); return; }
  if (E.kind === 'vm') return;
  const C = { E, kind: E.kind, official: officialFor(E) };
  let st;
  if (E.kind === 'race') {
    const P = raceCourse(E); if (!P) return;
    C.P = P; C.gates = makeGates(P, E.disc === 'gs'); C.fin = slopeFrame(P, P.len2 - 25); C.par = racePar(P, E.disc === 'gs');
    let a = slopeFrame(P, 2);
    for (let d = 2; d < 40 && bldgAt(a.x, a.z, 2.5); d += 2) a = slopeFrame(P, d);
    st = { x: a.x, z: a.z, psi: Math.atan2(a.tx, a.tz) };
    C.s0 = Math.max(2, Math.round((a.x - P.samples[0].x) * a.tx + (a.z - P.samples[0].z) * a.tz));
  } else if (E.kind === 'xc') {
    const X = xcCourse(E); if (!X) return;
    const S = X.samples;
    let k = 0; while (k < S.length / 4 && bldgAt(S[k].x, S[k].z, 2.5)) k++;
    const a = S[k], b = S[Math.min(k + 6, S.length - 1)];
    C.X = X; C.k0 = k; C.laps = E.laps; C.range = rangeNear(X); C.par = xcPar(X) * E.laps;
    C.prevGear = sk.gear; setGear('xc');
    st = { x: a.x, z: a.z, psi: Math.atan2(b.x - a.x, b.z - a.z) };
  } else if (E.kind === 'park') {
    const els = PARKS().slice().sort((a, b) => hAt(b.x, b.z) - hAt(a.x, a.z));
    const top = els[0], q = parkStart(top), b = { x: q.x - top.dx * 20, z: q.z - top.dz * 20 };
    st = isLand(b.x, b.z) ? { x: b.x, z: b.z, psi: q.psi } : q;
    C.finishH = Math.round(Math.min(...els.map(o => hAt(o.x + o.dx * o.T.len, o.z + o.dz * o.T.len))) - 12);
    C.value = els.reduce((s, o) => s + o.T.value, 0); C.limit = 120;
  } else if (E.kind === 'cross') {
    const P = crossCourse(); if (!P) return;
    C.P = P; xbBuild(P); const a = xbPos(0, XB_LANES[1], { x: 0, z: 0 });
    st = { x: a.x, z: a.z, psi: Math.atan2(a.tx, a.tz) };
  } else if (E.kind === 'parallel') {
    const P = parCourse(); if (!P) return;
    C.P = P; C.heat = 0; parBuild(C); const a = slopeFrame(P, C.s0, -PAR_LANE);
    st = { x: a.x, z: a.z, psi: Math.atan2(a.tx, a.tz) };
  } else if (E.kind === 'bigair') {
    const o = bigKick(); if (!o) return;
    // Starten ligger der fallet ned til hoppet gir rundt 65 km/t i hukk, uansett hvor bratt bakken er
    C.o = o; const h0 = hAt(o.x, o.z), at = u => ({ x: o.x - o.dx * u, z: o.z - o.dz * u });
    let back = 25; while (back < 90 && (hAt(at(back).x, at(back).z) - h0 < 18 || !isLand(at(back).x, at(back).z))) back += 5;
    if (back >= 90) { back = 70; while (back > 30 && !isLand(at(back).x, at(back).z)) back -= 10; }
    st = { x: o.x - o.dx * back, z: o.z - o.dz * back, psi: Math.atan2(o.dx, o.dz) };
  } else {
    const fr = freerideCourse(); if (!fr) return;
    const q = peakSpot(fr.pk); st = { x: q.x, z: q.z, psi: null };
    C.peak = fr.pk.name; C.startH = fr.h; C.finishH = Math.round(fr.h - clamp((fr.h - 60) * 0.55, 250, 650)); C.limit = 480;
  }
  C.start = st;
  enterSki(st.x, st.z, st.psi, E.name);
  C.start.psi = sk.psi;
  sk.comp = C; buildCompMeshes(C); resetComp();
}
function resetComp() {
  const C = sk.comp;
  if (C.kind === 'skijump') { startJumpRun(C.o); Object.assign(C, { done: false, tricks: 0, t: 0 }); C.jumpRes = null; return; }
  C.relay = null; C.myGo = false;
  Object.assign(C, { t: 0, count: 4.2, crashes: 0, tricks: 0, penalty: 0, gi: 0, missed: 0, done: false, kinds: new Set(), lap: 0, k: C.k0 || 0, half: false, misses: 0, off: false });
  closeShoot(); sk.stamina = 1; sk.pen = null;
  placeSkier(C.start.x, C.start.z, C.start.psi); sk.score = 0; flowClear(); clearTracks();
  ghostStart(C);
  if (C.kind === 'xc') { if (C.rc) compGroup.remove(C.rc.g); setupMass(C, compGroup); }
  if (C.kind === 'cross') { xbStart(C); C.myD = 0; }
  if (C.kind === 'parallel') parReset(C);
  if (C.kind === 'endless') endlessReset(C);
  if (C.kind === 'bigair') { C.run = 0; C.scores = []; C.runBest = 0; C.flew = false; C.landT = 0; C.maxAir = 0; }
  if (C.fr) { frRestart(C); return; }
  if (C.E.preset) { flash(C.preset.name, presetIntro(C), 1.6); return; }
  flash(C.official ? 'Official race' : 'Training run', C.kind === 'race' ? 'Ride through all the gates' : C.kind === 'cross' ? (twoP ? 'Players 1 and 2 against two others. First to the finish wins.' : 'First to the finish wins. Stay inside the net.') : C.kind === 'parallel' ? (C.two ? 'Player 1 on the red course, player 2 on the blue' : `${PAR_HEATS[C.heat]} · you race the red course`) : C.kind === 'bigair' ? 'Three jumps, the two best count' : C.kind === 'park' ? 'Do as many tricks as you can before the finish' : C.kind === 'xc' ? `${C.laps} laps · W skates, Q poles` : `Get down below ${NF.format(C.finishH)} m`, 1.4);
}
function restartComp() { if (!sk.comp) return; if (sk.comp.kind === 'jump') startJumpRun(sk.comp.o); else resetComp(); }
function abortComp() {
  const C = sk.comp; closeShoot(); sk.pen = null; spectCrowd = null; spectList = []; XB = null;
  if (C && C.prevGear) setGear(C.prevGear);
  if (C && C.fr && C.fr.heli) { scene.remove(C.fr.heli); C.fr.heli = null; }
  if (compGroup) { scene.remove(compGroup); compGroup.traverse(c => { if (c.geometry) c.geometry.dispose(); }); compGroup = null; }
  sk.comp = null;
}
function stepComp(dt) {
  const C = sk.comp; if (!C || C.done || C.kind === 'jump') return;
  // Frikjøring: står stille på toppen mens du planlegger linja og flyr opp
  if (C.fr && C.fr.phase !== 'ride') { frHold(C); return; }
  if (C.count > 0) {
    const before = Math.ceil(C.count); C.count -= dt; const after = Math.ceil(C.count);
    sk.pos.set(C.start.x, hS(C.start.x, C.start.z), C.start.z); sk.vel.set(0, 0, 0); sk.psi = C.start.psi; sk.ground = true;
    if (after < before && after <= 3) { if (after > 0) { sfx('beep'); flash(String(after), '', 0.9); } else { sfx('go'); flash('Go!', '', 0.8); } }
    return;
  }
  C.t += dt;
  const p = sk.pos;
  if (C.kind === 'race') {
    const g = C.gates[C.gi];
    if (g) {
      // Porten teller bare når du er i nærheten, så svingete løyper ikke krysser linja et annet sted
      // Mens du ligger etter et fall, teller ikke porter og mål: du må kjøre gjennom selv
      if (sk.crash <= 0 && (p.x - g.x) * g.tx + (p.z - g.z) * g.tz > 0 && dist2d(p.x, p.z, g.x, g.z) < 120) {
        const l = Math.abs((p.x - g.x) * g.nx + (p.z - g.z) * g.nz);
        if (l <= g.hw) sfx('gate'); else { C.penalty += 3; C.missed++; sfx('miss'); flash('Missed a gate!', '+3 seconds', 1); }
        C.gi++;
        if (C.gi % 5 === 0) ghostSplit(C, 'g' + C.gi, C.t + C.penalty);
      }
      const n = C.gates[C.gi] || C.fin;
      C.next.visible = true; C.next.position.set(n.x, hAt(n.x, n.z) + 3.4 + Math.sin(U.uTime.value * 4) * 0.2, n.z);
    } else {
      C.next.position.set(C.fin.x, hAt(C.fin.x, C.fin.z) + 4.4, C.fin.z);
      if (sk.crash <= 0 && (p.x - C.fin.x) * C.fin.tx + (p.z - C.fin.z) * C.fin.tz > 0 && dist2d(p.x, p.z, C.fin.x, C.fin.z) < 120) finishComp();
    }
  } else if (C.kind === 'xc') stepXCComp(C, p, dt);
  else if (C.kind === 'cross') xbStep(C, dt);
  else if (C.kind === 'parallel') parStep(C, dt);
  else if (C.kind === 'bigair') stepBigAir(C, dt);
  else if (C.kind === 'endless') endlessStep(C, dt);
  else {
    if (C.fr) frTrack(C, dt);
    if ((sk.ground && sk.crash <= 0 && p.y < C.finishH) || C.t >= C.limit) { if (C.kind === 'peakrun') finishPeakRun(C); else finishComp(); }
  }
}
// Følger hvor langt du har kommet i løypa. Snarveier teller ikke: du må tilbake der du forlot løypa.
function stepXCComp(C, p, dt) {
  if (C.mass) stepRacers(C, dt);
  if (C.relay && !C.myGo) {
    if (C.t < C.relay.myGap) { sk.pos.set(C.start.x, hS(C.start.x, C.start.z), C.start.z); sk.vel.set(0, 0, 0); sk.psi = C.start.psi; return; }
    C.myGo = true; sfx('go'); crowdBoost = 1; flash('Tag! Go!', `Your teammate came in as no. ${1 + C.racers.filter(R => R.delay < C.relay.myGap - 0.6).length}`, 1.6);
  }
  if (shoot || sk.pen) return;
  const S = C.X.samples, n = S.length;
  let best = C.k, bd = Infinity;
  for (let k = Math.max(0, C.k - 3); k < Math.min(n, C.k + 14); k++) { const d = dist2d(p.x, p.z, S[k].x, S[k].z); if (d < bd) { bd = d; best = k; } }
  C.off = bd > 22;
  if (!C.off) C.k = best;
  if (C.k > n * 0.5) C.half = true;
  if (C.half && C.k >= n - 3) {
    C.lap++; C.k = 0; C.half = false; sfx('gate'); ghostSplit(C, 'l' + C.lap, C.t);
    if (C.lap >= C.laps) { finishComp(); return; }
    if (C.E.shoot && C.range) {
      // Inn på standplass: liggende etter første runde, stående etter andre
      const B = C.range, standing = C.lap % 2 === 0, [mx, mz] = toWorld(B.x, B.z, B.rot, 0, 4);
      placeSkier(mx, mz, Math.atan2(-Math.sin(B.rot || 0), -Math.cos(B.rot || 0)));
      const back = () => { const a = S[0], b = S[Math.min(6, n - 1)]; placeSkier(a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z)); flash(`Lap ${C.lap + 1} of ${C.laps}`, `${ordinal(massPlace(C))} place`, 1.4); };
      startShooting(standing, miss => {
        C.misses += miss;
        if (!C.mass) { C.penalty += miss * 25; back(); }
        else if (miss) startPenalty(C, miss, back);
        else back();
      });
    } else flash(`Lap ${C.lap + 1} of ${C.laps}`, C.mass ? `${ordinal(massPlace(C))} place` : fmtRace(C.t + C.penalty), 1.4);
    crowdBoost = 1;
  }
  const nx = S[Math.min(n - 1, C.k + 8)];
  C.next.visible = true; C.next.position.set(nx.x, hAt(nx.x, nx.z) + 3.2 + Math.sin(U.uTime.value * 4) * 0.2, nx.z);
}
const r1 = v => Math.round(v * 10) / 10;
function judgeComp(C) {
  if (C.kind === 'park') return clamp(r1(clamp(C.tricks / (C.value * 1.3), 0, 1.15) * 80 + Math.min(4, C.kinds.size) * 4 - C.crashes * 8), 1, 99);
  const vs = (C.startH - sk.pos.y) / Math.max(C.t, 1);
  return clamp(r1(clamp(vs / 5, 0, 1) * 40 + clamp(C.tricks / 900, 0, 1) * 30 + Math.max(0, 30 - C.crashes * 12)), 1, 99);
}
function fmtRace(s) { const m = Math.floor(s / 60), r = s - m * 60; return (m ? m + ':' + (r < 10 ? '0' : '') : '') + NF2.format(r); }
const NF2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const timed = E => E.kind === 'race' || E.kind === 'xc' || E.kind === 'cross';
function fmtResult(E, v) { if (!isFinite(v)) return 'DNF'; if (E.kind === 'parallel') return ordinal(v) + ' place'; return timed(E) ? fmtRace(v) : NF1.format(v) + ' p'; }
function makeField(E, C) {
  const r = mulberry32(G.seed + absDay(G.today ? G.today.day : 0) * 13 + E.id.length * 101), out = [];
  for (let i = 0; i < E.field; i++) {
    let name, team;
    if (E.id === 'wc' || E.vm) { const n = WC_NAMES.length, w = WC_NAMES[(i * 5 + 3 + Math.floor(i / n) * 3) % n]; name = WC_NAMES[i % n][0] + ' ' + w[1]; team = w[2]; }
    else { name = FIRST[Math.floor(r() * FIRST.length)] + ' ' + LAST[Math.floor(r() * LAST.length)]; team = CLUBS[Math.floor(r() * CLUBS.length)]; }
    let v = timed(E) ? C.par * E.level * (0.97 + i / E.field * 0.32 + r() * 0.025) : clamp(r1(E.top * (1 - i / E.field * 0.55) - r() * 3), 5, 99);
    // Skiskytterne bommer også av og til
    const miss = E.shoot ? Math.floor(r() * r() * 5.5) : 0; v += miss * 25;
    out.push({ name, team, v, miss });
  }
  return out;
}
function finishComp() {
  if (sk.comp && sk.comp.E.preset) { finishPreset(); return; }
  const C = sk.comp, E = C.E; C.done = true; sfx('finish');
  sk.vel.multiplyScalar(0.3);
  const race = timed(E), v = race ? (C.meT != null ? C.meT : C.t) + (C.mass ? 0 : C.penalty) + (C.relay ? C.relay.base : 0) : E.kind === 'bigair' ? bigAirTotal(C) : judgeComp(C);
  crowdBoost = 2;
  const gs = ghostSave(C, v);
  const field = C.mass ? massField(C) : C.kind === 'cross' ? xbField(C) : E.kind === 'bigair' ? makeField(E, C).map(x => ({ ...x, v: r1(x.v * 1.85) })) : makeField(E, C), me = C.relay ? { name: REGION.name, team: avatarName(), v, me: true, miss: C.misses } : { name: avatarName(), team: E.vm ? 'NOR' : REGION.name, v, me: true, miss: C.misses };
  const p2 = C.kind === 'cross' && C.p2 ? { name: 'Player 2', team: REGION.name, v: C.p2.done ? C.p2.t : Infinity, me2: true } : null;
  if (p2) field.push(p2);
  const all = [...field, me].sort((a, b) => race ? a.v - b.v : b.v - a.v), rank = all.indexOf(me) + 1;
  const ev = evState(), prev = ev.best[E.id], better = prev == null || (race ? v < prev : v > prev);
  if (better) ev.best[E.id] = v;
  let prize = 0;
  if (E.vm && rank <= 3) { const md = ev.medals || (ev.medals = {}); md[E.id] = Math.min(md[E.id] || 9, rank); }
  if (C.official) { markRun(E); prize = E.prize[rank - 1] || 0; if (prize) earn(prize, 'events'); if (rank === 1) G.rep = clamp(G.rep + 0.01, 0, 1); }
  saveLocal();
  const rows = all.slice(0, 8);
  if (rank > 8) rows.push(me);
  const detail = E.kind === 'cross' ? `Ski cross with four racers${C.crashes ? ` · ${C.crashes} ${C.crashes === 1 ? 'crash' : 'crashes'}` : ''}` : E.kind === 'bigair' ? `The jumps: ${C.scores.map(x => NF1.format(x)).join(', ')}. The two best count.` : E.kind === 'xc' ? `${C.relay ? `The anchor leg over ${C.laps} laps` : `${C.laps} laps${C.mass ? ' with a mass start' : ''}`}${E.shoot ? ` · ${C.misses} ${C.misses === 1 ? 'miss' : 'misses'}${C.mass ? ` and ${C.misses} ${C.misses === 1 ? 'penalty loop' : 'penalty loops'}` : ` (+${C.penalty} s)`}` : ''}${C.crashes ? ` · ${C.crashes} ${C.crashes === 1 ? 'crash' : 'crashes'}` : ''}`
    : race ? `${C.missed ? `${C.missed} ${C.missed === 1 ? 'gate' : 'gates'} missed (+${C.penalty} s)` : 'All gates cleared'}${C.crashes ? ` · ${C.crashes} ${C.crashes === 1 ? 'crash' : 'crashes'}` : ''}`
    : `${NF.format(C.tricks)} trick points · ${C.kinds.size} ${C.kinds.size === 1 ? 'kind of trick' : 'kinds of tricks'}${C.crashes ? ` · ${C.crashes} ${C.crashes === 1 ? 'crash' : 'crashes'}` : ''}`;
  const html = `<div class="card" role="dialog" aria-modal="true" aria-label="Result"><div class="hero" style="background:radial-gradient(110% 90% at 50% -20%,rgba(240,185,76,.38),transparent 60%),var(--night)">
    <div class="eyebrow">${C.official ? 'Official result' : 'Training run'} · ${esc(E.name)}</div><h1>${E.vm && rank <= 3 ? `World Championship ${MEDAL[rank]}!` : rank === 1 ? 'You won!' : `${ordinal(rank)} place`}</h1>
    <p class="lede">${race ? 'Time' : 'Points'}: <b>${fmtResult(E, v)}</b> of ${all.length} racers. ${esc(detail)}.${better && prev != null ? ' New personal best!' : ''}${gs === 'better' ? ' The ghost has been replaced by this run.' : gs === 'first' ? ' The run is saved as a ghost, so next time you race against it.' : ''}${prize ? ` The ${kr(prize)} prize goes into the till.` : ''}${p2 ? ` Player 2 ${C.p2.done ? `finished ${ordinal(all.indexOf(p2) + 1)}` : 'didn’t finish'}.` : ''}</p></div>
    <div class="body"><table class="days results"><thead><tr><th>#</th><th>Name</th><th>${E.id === 'wc' || E.vm ? 'Nation' : C.relay ? 'Anchor leg' : 'Club'}</th>${E.shoot ? '<th>Misses</th>' : ''}<th>${race ? 'Time' : 'Points'}</th></tr></thead><tbody>
    ${rows.map(x => `<tr class="${x.me || x.me2 ? 'me' : ''}"><td>${all.indexOf(x) + 1}</td><td>${esc(x.name)}</td><td>${esc(x.team)}</td>${E.shoot ? `<td>${x.miss || 0}</td>` : ''}<td>${fmtResult(E, x.v)}</td></tr>`).join('')}</tbody></table>
    <div class="btnrow"><button class="btn pri" data-m="again" data-primary>Try again</button><button class="btn" data-m="back">Back to the resort</button></div></div></div>`;
  showModal(html, m => { if (m === 'again' && sk.comp) { sk.comp.official = officialFor(E); resetComp(); } else exitSki(); });
}
function compHUD() {
  const C = sk.comp; if (!C) return '';
  if (C.E.preset) return presetHUD(C);
  if (C.kind === 'race') return `<b>${esc(C.E.name)}</b><span class="num">${fmtRace(C.t + C.penalty)}</span><small>Gate ${Math.min(C.gi + 1, C.gates.length)} of ${C.gates.length}${C.penalty ? ` · +${C.penalty} s` : ''}${ghostHUD(C)}</small>`;
  if (C.kind === 'xc' && C.relay && !C.myGo && C.count <= 0) return `<b>${esc(C.E.name)}</b><span class="num">${Math.ceil(C.relay.myGap - C.t)} s</span><small>Waiting for the tag · your teammate is coming</small>`;
  if (C.kind === 'xc') return `<b>${esc(C.E.name)}</b><span class="num">${C.mass ? ordinal(massPlace(C)) + ' place' : fmtRace(C.t + C.penalty)}</span><small>${C.mass ? fmtRace(C.t) + ' · ' : ''}Lap ${Math.min(C.lap + 1, C.laps)} of ${C.laps}${C.E.shoot ? ` · ${C.misses} ${C.misses === 1 ? 'miss' : 'misses'}` : ''}${sk.pen ? ` · penalty loop ${sk.pen.n - sk.pen.left + 1} of ${sk.pen.n}` : ''}${ghostHUD(C)}${C.off ? ' · <b class="neg">back to the trail!</b>' : ''} · energy ${stamBar()}</small>`;
  if (C.kind === 'parallel') return parHUD(C);
  if (C.kind === 'peakrun') return peakHUD(C);
  if (C.kind === 'cross') return `<b>${esc(C.E.name)}</b><span class="num">${ordinal(xbPlace(C))} place</span><small>${C.meT != null ? `Finished in ${fmtRace(C.meT)} · waiting for player 2` : `${fmtRace(C.t)} · ${Math.max(0, Math.round(XB.L - (C.myD || 0)))} m to go${ghostHUD(C)}`}</small>`;
  if (C.kind === 'bigair') return `<b>Big air</b><span class="num">Jump ${Math.min(C.run + 1, 3)} of 3</span><small>${C.scores.length ? C.scores.map(x => NF1.format(x)).join(' · ') : 'Pick up speed, jump and show your best trick'}</small>`;
  if (C.kind === 'park') return `<b>Slopestyle</b><span class="num">${NF.format(C.tricks)} p</span><small>${Math.max(0, Math.ceil(C.limit - C.t))} s left · finish below ${NF.format(C.finishH)} m${ghostHUD(C)}</small>`;
  return `<b>Freeride from ${esc(C.peak)}</b><span class="num">${fmtRace(C.t)}</span><small>Finish below ${NF.format(C.finishH)} m · now ${NF.format(Math.round(sk.pos.y))} m${ghostHUD(C)}</small>`;
}

/* ---------- Fanen Renn ---------- */
function eventsBody() {
  const ev = evState();
  let s = `<p class="muted">Competitions unlock as the resort grows. Host them for spectators, sponsors and a better reputation, or race yourself and try to win.</p><div class="techs">`;
  for (const E of EVENTS) {
    const req = eventReqs(E), ready = req.every(r => r[1]), sch = ev.sched.find(x => x.id === E.id), today = isEventToday(E.id), best = ev.best[E.id];
    const disc = E.kind === 'race' ? (E.disc === 'gs' ? 'Giant slalom' : 'Slalom') : E.kind === 'park' ? 'Slopestyle' : E.kind === 'jump' ? 'Ski jumping' : E.kind === 'xc' ? (E.relay ? (E.shoot ? 'Biathlon, relay' : 'Cross-country, relay') : E.shoot ? 'Biathlon, mass start' : 'Cross-country, mass start') : E.kind === 'vm' ? 'Championship' : E.kind === 'cross' ? 'Ski cross' : E.kind === 'parallel' ? 'Parallel slalom' : E.kind === 'bigair' ? 'Big air' : 'Freeride';
    s += `<div class="tech${ready ? '' : ' locked'}${today ? ' today' : ''}"><div class="th"><b>${esc(E.name)}</b><span class="muted">${disc}</span></div><p>${esc(E.desc)}</p>`;
    s += `<ul class="reqs">${req.map(([t, ok]) => `<li class="${ok ? 'ok' : ''}">${esc(t)}</li>`).join('')}</ul>`;
    s += `<dl class="kv"><dt>Spectators</dt><dd>approx. ${NF.format(E.spect)}</dd><dt>Sponsors</dt><dd>${kr(E.sponsor)}</dd><dt>Prize for a win</dt><dd>${kr(E.prize[0])}</dd>`
      + (best != null ? `<dt>Your best</dt><dd>${fmtResult(E, best)}</dd>` : '') + (ev.hosted[E.id] ? `<dt>Hosted</dt><dd>${ev.hosted[E.id]} ${ev.hosted[E.id] === 1 ? 'time' : 'times'}</dd>` : '') + '</dl>';
    let b = '';
    if (today) b += `<span class="tstat run">Today!</span>`;
    else if (sch) b += `<span class="tstat run">Saturday, ${fmtDate(dateOf(sch.day - G.season * 400))}</span>`;
    else if (ready) b += `<button class="btn" data-act="arrange" data-id="${E.id}" ${G.money < E.cost ? 'disabled' : ''}>Host · ${kr(E.cost)}</button>`;
    if (ready && E.kind !== 'vm') b += `<button class="btn pri" data-act="runcomp" data-id="${E.id}">${today && !G.today.eventRun ? 'Run the official race' : 'Race yourself'}</button>`;
    if (b) s += `<div class="btnrow">${b}</div>`;
    if (E.kind === 'vm' && (ready || ev.unlocked.vm)) {
      const md = ev.medals || {};
      s += `<div class="startlist">${VM_SUB.map(V => { const ok = eventReady(V), off = officialFor(V); return `<button class="btn${off ? ' pri' : ''}" data-act="runcomp" data-id="${V.id}" ${ok ? '' : 'disabled'}><span>${esc(V.name)}</span><span class="muted">${md[V.id] ? 'You have ' + MEDAL[md[V.id]] : off ? 'Official today!' : ok ? 'Train' : 'missing a hill or piste'}</span></button>`; }).join('')}</div>`;
    }
    s += '</div>';
  }
  return s + '</div>';
}
// Hver ramme i et renn: løperne og tilskuerne beveger seg, og hopperen før deg hopper
function compFrame(dt) {
  const C = sk.comp; if (!C) return;
  if (C.rc) drawRacers(C, dt);
  if (C.xr) xbDraw(C);
  if (C.kind === 'parallel') parDraw(C);
  if (C.kind === 'jump') stepPrevJumper(C, dt);
  else ghostStep(C, dt);
  stepSpectators(dt);
}

/* ---------- Big air ---------- */
// Hvert hopp: fra start til du har landet (eller falt). Dommerne ser på trikset, høyden og landingen.
function stepBigAir(C, dt) {
  if (!sk.ground) { C.flew = C.flew || sk.air > 0.5; C.maxAir = Math.max(C.maxAir, sk.air); }
  if (C.flew && (sk.ground || sk.crash > 0)) C.landT += dt;
  if ((C.flew && C.landT > (sk.crash > 0 ? 1.6 : 1.1)) || C.t > 30) endBigAirRun(C);
}
function endBigAirRun(C) {
  const pts = C.runBest || 0, fell = C.crashes > (C.crashSeen || 0);
  C.crashSeen = C.crashes;
  const sc = !C.flew ? 0 : fell ? r1(6 + Math.random() * 8) : r1(clamp(20 + 76 * (1 - Math.exp(-pts / 420)) + Math.min(6, C.maxAir * 2), 10, 99));
  C.scores.push(sc); C.run++;
  crowdBoost = sc > 60 ? 2 : 0.8;
  flash(`${NF1.format(sc)} points`, fell ? 'Fell on the landing' : !C.flew ? 'You didn’t jump' : C.runLabel || 'Straight jump', 2);
  if (C.run >= 3) { finishComp(); return; }
  C.runBest = 0; C.runLabel = ''; C.flew = false; C.landT = 0; C.maxAir = 0; C.t = 0; C.count = 2.2;
  placeSkier(C.start.x, C.start.z, C.start.psi);
}
const bigAirTotal = C => r1(C.scores.slice().sort((a, b) => b - a).slice(0, 2).reduce((s, x) => s + x, 0));
