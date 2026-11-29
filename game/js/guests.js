/* ================= Gjester som lever ================= */
// Hver gjest i bakken (en liten gruppe) har navn, hjemsted, behov (energi, sult, varme), tanker og en dagbok over dagen.
// Sultne og kalde gjester tar en pause på kafeen. Når de drar, gir noen av dem en anmeldelse med stjerner.
const G_FIRST = ['Emma', 'Nora', 'Sofie', 'Ingrid', 'Sara', 'Maja', 'Ella', 'Olivia', 'Ida', 'Thea', 'Hedda', 'Linnea', 'Tiril', 'Marte', 'Siri', 'Hanna', 'Mia', 'Aisha', 'Lena', 'Aino', 'Freya', 'Chloe', 'Anna', 'Julia', 'Elsa', 'Kari', 'Nina', 'Selma',
  'Jakob', 'Emil', 'Noah', 'Oliver', 'Filip', 'Lukas', 'Henrik', 'Aksel', 'Isak', 'Magnus', 'Liam', 'Elias', 'Mats', 'Sander', 'Jonas', 'Tobias', 'Kristian', 'Anders', 'Ola', 'Lars', 'Amir', 'Yusuf', 'Sven', 'Kai', 'Mikko', 'Lucas', 'Max', 'Ben', 'Leo', 'Hugo'];
const G_LAST = ['Hansen', 'Johansen', 'Olsen', 'Larsen', 'Andersen', 'Pedersen', 'Nilsen', 'Kristiansen', 'Jensen', 'Karlsen', 'Berg', 'Haugen', 'Hagen', 'Lund', 'Moen', 'Strand', 'Eide', 'Solberg', 'Bakke', 'Lie', 'Dahl', 'Lien', 'Ali', 'Nguyen', 'Svensson', 'Virtanen', 'Becker', 'Martin', 'Rossi', 'Novak'];
const G_FROM = ['nearby', 'nearby', 'nearby', 'nearby', 'Oslo', 'Bergen', 'Trondheim', 'Bodø', 'Stockholm', 'Helsinki', 'Copenhagen', 'London', 'Hamburg', 'Amsterdam', 'Paris', 'Milan', 'Tokyo', 'Toronto'];
const G_SKILL = ['Beginner', 'Intermediate', 'Expert'];
const GUEST = { pid: 1, follow: null, ring: null, t: 0 };
const gpick = (a, list, k) => list[Math.floor(hash2(a.pid * 13 + k, ((G && G.seed) || 1) % 9973) * list.length) % list.length];
const gName = a => a.pid ? `${gpick(a, G_FIRST, 1)} ${gpick(a, G_LAST, 2)}` : 'Guest';
const gFrom = a => { const f = gpick(a, G_FROM, 3); return f === 'nearby' ? `${META.name || REGION.name}` : f; };
const gClock = m => fmtClock(Math.round(m));
function glog(a, text, kind = '') { if (!a || !a.log) return; a.log.push([minuteOf(), text, kind]); if (a.log.length > 18) a.log.shift(); }
// Hvordan gjesten kom: bil, buss, tog eller fra hotellet, etter hva anlegget har
function arrivalMode() {
  const n = G.net || {}, w = [['car', n.carCap || 0], ['bus', n.busCap || 0], ['train', n.trainCap || 0], ['hotel', (n.hotels || 0) * 220]];
  const tot = w.reduce((s, x) => s + x[1], 0); if (!tot) return 'car';
  let r = Math.random() * tot; for (const [k, v] of w) { r -= v; if (r <= 0) return k; } return 'car';
}
const MODE_TXT = { car: 'by car', bus: 'by bus', train: 'by train', hotel: 'from the hotel' };
function guestInit(a, where) {
  a.pid = GUEST.pid++; a.arr = minuteOf(); a.meal = a.arr - Math.random() * 90; a.warm = a.arr; a.log = []; a.mode = a.kind === 'tour' && Math.random() < 0.3 ? 'bus' : arrivalMode();
  glog(a, `Arrived ${MODE_TXT[a.mode]}${where ? ' at ' + where : ''}`, 'arrive');
}
// Behovene regnes ut fra tiden: energi går ned med hver tur, sult og kulde øker til de spiser og varmer seg
function gNeeds(a) {
  const T = G.today, m = minuteOf(), W = T ? T.weather : { temp: -4, wind: 4 };
  const cold = clamp(0.35 + (-W.temp) / 22 + (W.wind || 0) / 28, 0.2, 1.6) * (T && T.summer ? 0.2 : 1);
  return {
    energy: clamp(1 - (a.runs || 0) * (0.06 + 0.03 * (2 - (a.skill || 0)) / 2) - (m - (a.arr || m)) / 760, 0, 1),
    hunger: clamp((m - (a.meal != null ? a.meal : m)) / 230, 0, 1),
    warmth: clamp(1 - (m - (a.warm != null ? a.warm : m)) / 340 * cold, 0, 1),
  };
}
function gStatus(a) {
  if (a.dead) return 'Went home';
  const q = a.qT ? Math.round(a.qT / 60) : 0;
  switch (a.state) {
    case 'queue': return `In line at ${a.L.name}${q ? ` (${q} min)` : ''}`;
    case 'up': return `Riding ${a.L.name}`;
    case 'down': return `Riding ${a.L.name} down`;
    case 'view': return `Enjoying the view at the top of ${a.L.name}`;
    case 'ski': return `${a.kind === 'sled' ? 'Sledding' : a.kind === 'bike' ? 'Biking' : 'Skiing'} ${a.P.name}`;
    case 'walk': return `Walking to ${a.L.name}`;
    case 'xc': return `Cross-country skiing on ${a.X.name}`;
    case 'eat': return `Having a break at the ${BLDG_TYPES[a.B.type].name.toLowerCase()}`;
  }
  return 'On the hill';
}
function gThought(a) {
  if (a.dead) return a.review ? a.review.text : 'Home again.';
  if (a.say && a.sayUntil > performance.now() - 20000) return a.say;
  const n = gNeeds(a);
  if (a.state === 'eat') return 'Hot chocolate and a waffle. Perfect.';
  if (a.state === 'queue' && (a.qT || 0) > 420) return 'This line is taking forever.';
  if (n.hunger > 0.8) return 'I’m starving.';
  if (n.warmth < 0.25) return 'My toes are freezing.';
  if (n.energy < 0.2) return 'My legs are done for today.';
  if (a.state === 'ski' && a.P) { const f = SKILL_W[a.skill] ? SKILL_W[a.skill][a.P.diff] : 1; return a.kind === 'sled' ? 'Wheee!' : f >= 1 ? 'This is my kind of piste!' : f < 0.3 ? 'This is way too steep for me …' : 'A bit tricky, but fun.'; }
  if (a.state === 'view') return 'What a view!';
  return a.sat > 0.75 ? 'What a great day.' : a.sat > 0.55 ? 'A nice day on the mountain.' : 'Not my best day.';
}

/* ---------- Hendelser i dagen ---------- */
function guestBoard(a, L) { if (!a.log) return; const w = Math.round((a.qT || 0) / 60); a.qMax = Math.max(a.qMax || 0, w); if (w >= 2) glog(a, `Waited ${w} min for ${L.name}`, w >= 10 ? 'bad' : ''); }
function guestRun(a, P) {
  if (!a.log) return;
  const f = a.kind === 'sled' ? 1 : SKILL_W[a.skill] ? SKILL_W[a.skill][P.diff] : 1;
  glog(a, `${a.kind === 'sled' ? 'Sledded' : a.kind === 'bike' ? 'Biked' : 'Skied'} ${P.name}${a.kind === 'ski' ? ` (${DIFF[P.diff].name.toLowerCase()})` : ''}: ${f >= 1 ? 'loved it' : f >= 0.6 ? 'good run' : f >= 0.3 ? 'a bit hard' : 'far too steep'}`, f >= 1 ? 'good' : f < 0.3 ? 'bad' : '');
  if (f >= 1 && !a.bestSay && P.len > 600) a.bestSay = `${P.name} was great.`;
}
function guestThought(a, W, o) {
  if (!a || !a.log) return;
  const s = W.say(o);
  glog(a, `“${s}”`, W.good ? 'good' : 'bad');
  if (W.good) { if (!a.bestSay) a.bestSay = s; } else if (!a.worstSay) a.worstSay = s;
}
// Etter en tur: trenger gjesten en pause? Da går de til nærmeste kafé (eller hotell) hvis den er i nærheten.
function guestBreak(a) {
  if (!a.log || a.kind === 'tour') return false;
  const n = gNeeds(a);
  if (n.hunger < 0.75 && n.warmth > 0.2) return false;
  let best = null;
  for (const B of G.bldgs) if (B.type === 'cafe' || B.type === 'hotel' || B.type === 'bakery' || B.type === 'apres' || B.type === 'inn') { const d = dist2d(B.x, B.z, a.x, a.z); if (d < 650 && (!best || d < best.d)) best = { B, d }; }
  if (!best) { if (n.hunger > 0.85) wish(a, 'cafe', null, 0.5); return false; }
  const m = minuteOf(), ang = Math.random() * TAU, [w, d] = bsize(best.B.type), r = Math.hypot(w, d) / 2 + 4 + Math.random() * 6;
  a.state = 'eat'; a.B = best.B; a.L = null; a.P = null; a.until = m + 16 + Math.random() * 22; a.ox = Math.cos(ang) * r; a.oz = Math.sin(ang) * r;
  glog(a, n.hunger >= 0.75 ? `Stopped for lunch at the ${BLDG_TYPES[best.B.type].name.toLowerCase()}` : `Went inside to warm up at the ${BLDG_TYPES[best.B.type].name.toLowerCase()}`);
  return true;
}
function guestEatStep(a, m) {
  if (m < a.until) return;
  const v = 140 * a.gpa;
  earn(v, 'food'); revAt('B' + a.B.id, v); a.spent = (a.spent || 0) + v;
  a.meal = a.warm = m; a.sat = clamp(a.sat + 0.05, 0, 1);
  glog(a, `Lunch and a hot drink: ${kr(140)} each`, 'good');
  a.x = a.B.x + a.ox; a.z = a.B.z + a.oz;
  walkToLift(a);
}
function guestLeave(a) {
  if (!a.log || a.reviewed) return;
  a.reviewed = true;
  // Stjernene: veldig fornøyd gir 5, middels 3. Lang kø trekker ned.
  const stars = clamp(Math.round((a.sat - 0.42) / 0.11 - ((a.qMax || 0) >= 15 ? 1 : 0)), 1, 5);
  a.stars = stars;
  glog(a, `Went home at ${gClock(minuteOf())}. ${'★'.repeat(stars)}${'☆'.repeat(5 - stars)}`, 'end');
  if (Math.random() < 0.3 || (selected && selected.obj === a)) {
    const rv = { n: gName(a), f: gFrom(a), s: stars, t: reviewText(a, stars), d: G.today ? G.today.day : 0, date: G.today ? G.today.date : null };
    (G.reviews || (G.reviews = [])).unshift(rv); if (G.reviews.length > 60) G.reviews.length = 60;
    a.review = rv;
  }
}
// Anmeldelsen: en innledning etter stjernene, og det gjesten husker best eller verst fra dagen
function reviewText(a, s) {
  const pick = arr => arr[Math.floor(hash2(a.pid * 31 + s, 17) * arr.length) % arr.length];
  const best = a.bestSay ? ` “${a.bestSay}”` : '', worst = a.worstSay ? ` “${a.worstSay}”` : '';
  const q = a.qMax || 0, runs = a.runs || 0;
  const good = runs >= 6 ? ` ${runs} runs and still smiling.` : a.meal > a.arr + 30 ? ' Lunch at the café was nice.' : '', bad = q >= 10 ? ` We waited ${q} minutes for the lift.` : '';
  if (s >= 5) return pick(['A fantastic day!', 'Perfect day on the mountain.', 'We’ll be back!', 'Best day of the trip.']) + (best || good);
  if (s === 4) return pick(['A really nice day.', 'Great skiing.', 'Lovely day out.', 'Good conditions, friendly place.']) + (worst ? ' Only thing:' + worst : bad ? ' Only thing:' + bad.replace(' We', ' we') : good || best);
  if (s === 3) return pick(['OK, but …', 'Mixed feelings.', 'Fine, nothing special.']) + (worst || bad || '');
  return pick(['Disappointing.', 'Not worth the money.', 'We expected more.']) + (worst || bad || '');
}

/* ---------- Panelet for en gjest ---------- */
function needBar(label, v, good = true, txt = '') {
  const c = good ? (v > 0.6 ? 'ok' : v > 0.3 ? 'mid' : 'low') : (v < 0.4 ? 'ok' : v < 0.7 ? 'mid' : 'low');
  return `<div class="need ${c}"><span>${label}</span><i><b style="width:${Math.round(clamp(v, 0, 1) * 100)}%"></b></i><em>${txt || Math.round(clamp(v, 0, 1) * 100) + ' %'}</em></div>`;
}
function guestHTML(a) {
  const n = gNeeds(a), grp = a.gpa > 1 ? `Group of ${a.gpa}` : 'Alone';
  let s = head(esc(gName(a)), `<span class="diff d-guest">${grp}</span>`) + '<div class="pb">';
  s += `<span class="status ${a.dead ? 'st-closed' : 'st-open'}">${esc(gStatus(a))}</span>`;
  s += `<blockquote class="thought">${esc(gThought(a))}</blockquote>`;
  s += '<div class="needs">' + needBar('Happiness', a.sat) + (a.dead ? '' : needBar('Energy', n.energy) + needBar('Hunger', n.hunger, false, n.hunger > 0.75 ? 'Hungry' : n.hunger > 0.4 ? 'Peckish' : 'Full') + needBar('Warmth', n.warmth)) + '</div>';
  s += `<dl class="kv"><dt>From</dt><dd>${esc(gFrom(a))}</dd><dt>${a.kind === 'ski' ? 'Skier' : 'Guest'}</dt><dd>${a.kind === 'tour' ? 'Sightseeing' : a.kind === 'sled' ? 'Sledding' : a.kind === 'bike' ? 'Biking' : a.kind === 'xc' ? 'Cross-country' : G_SKILL[a.skill] || ''}</dd>
    <dt>Came</dt><dd>${MODE_TXT[a.mode] || ''} at ${gClock(a.arr || 0)}</dd><dt>Runs today</dt><dd>${a.runs || 0}</dd><dt>Spent</dt><dd>${kr((a.spent || 0) / Math.max(1, a.gpa))} each</dd></dl>`;
  if (a.review) s += `<div class="review"><b>${'★'.repeat(a.review.s)}<span>${'★'.repeat(5 - a.review.s)}</span></b><p>${esc(a.review.t)}</p></div>`;
  s += '<div class="sec">Today</div><ol class="diary">' + (a.log || []).slice().reverse().map(([m, t, k]) => `<li class="${k}"><time>${gClock(m)}</time><span>${esc(t)}</span></li>`).join('') + '</ol>';
  const f = GUEST.follow === a;
  s += `<div class="btnrow">${a.dead ? '' : `<button class="btn${f ? ' pri' : ''}" data-act="gfollow" aria-pressed="${f}">${f ? 'Following' : 'Follow'}</button>`}<button class="btn" data-act="gnext">Another guest</button></div>`;
  return s + '</div>';
}
function selectGuest(a, follow) { if (!a) return; select({ kind: 'guest', obj: a }); if (follow) GUEST.follow = a; renderPanel(); }
function randomGuest(exclude) {
  const live = agents.filter(a => !a.dead && a.log && a !== exclude && !(a.L && a.L.type === 'tram' && (a.state === 'up' || a.state === 'down')));
  return live.length ? live[Math.floor(Math.random() * live.length)] : null;
}
function reviewsHTML(all) {
  const R = G.reviews || []; if (!R.length) return '';
  const last = R.slice(0, 20), avg = last.reduce((s, r) => s + r.s, 0) / last.length;
  let s = `<div class="sec">Reviews <span class="stars">${'★'.repeat(Math.round(avg))}</span> <span class="muted">${NF1.format(avg)} from ${last.length}</span></div><ul class="reviews">`;
  for (const r of R.slice(0, all ? 15 : 3)) s += `<li><header><b>${esc(r.n)}</b><span class="muted">${esc(r.f)}</span><em>${'★'.repeat(r.s)}<span>${'★'.repeat(5 - r.s)}</span></em></header><p>${esc(r.t)}</p></li>`;
  s += '</ul>';
  if (R.length > 3) s += `<div class="btnrow"><button class="btn" data-act="reviews">${all ? 'Fewer reviews' : 'All reviews'}</button></div>`;
  return s;
}

/* ---------- Hver ramme: følg gjesten, ring rundt den valgte, og oppdater panelet ---------- */
function guestFrame(dt) {
  const sel = selected && selected.kind === 'guest' ? selected.obj : null;
  if (!GUEST.ring) {
    const g = new THREE.RingGeometry(1.6, 2.3, 28); g.rotateX(-Math.PI / 2);
    GUEST.ring = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x5DC0FA, transparent: true, opacity: 0.9, depthTest: false }));
    GUEST.ring.renderOrder = 30; GUEST.ring.userData.noShadow = true; scene.add(GUEST.ring);
  }
  GUEST.ring.visible = !!(sel && !sel.dead && mode === 'build');
  if (GUEST.ring.visible) { GUEST.ring.position.set(sel.x, (sel.y || hAt(sel.x, sel.z)) + 0.25, sel.z); const k = clamp(camCtl.dist / 160, 1, 6); GUEST.ring.scale.set(k, 1, k); }
  const F = GUEST.follow;
  if (F && (F.dead || !sel || sel !== F || mode !== 'build')) GUEST.follow = null;
  else if (F) {
    const t = 1 - Math.exp(-3.5 * dt);
    camCtl.tx += (F.x - camCtl.tx) * t; camCtl.tz += (F.z - camCtl.tz) * t;
    if (camCtl.dist > 420) camCtl.dist += (260 - camCtl.dist) * t;
  }
  GUEST.t += dt;
  if (sel && GUEST.t > 1 && mode === 'build' && tool.kind === 'select') { GUEST.t = 0; renderPanel(); }
}
