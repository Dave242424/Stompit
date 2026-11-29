/* ================= Ansatte som personer ================= */
// Hver ansatt har navn, ferdighet (1–5 stjerner), arbeidslyst og en arbeidsplass. Dyktige ansatte får heisene til å gå
// jevnere, selger mer, gir bedre skitimer og tar seg bedre av skadde gjester. For mye arbeid gjør dem slitne, og da kan
// noen slutte. Opplæring gir en stjerne til. Heisvaktene står ved bunnstasjonene, og skipatruljen kjører i løypene.
const TEAM_ROLES = {
  liftops: { name: 'Lift attendant', many: 'Lift attendants', pay: () => CREW.liftops.pay, vest: [0.96, 0.82, 0.12] },
  service: { name: 'Service worker', many: 'Service staff', pay: () => CREW.service.pay, vest: [0.2, 0.55, 0.85] },
  instructors: { name: 'Ski instructor', many: 'Ski instructors', pay: () => CREW.instructors.pay, vest: [0.85, 0.2, 0.2] },
  patrol: { name: 'Ski patroller', many: 'Ski patrol', pay: () => PATROL.daily, vest: [0.8, 0.1, 0.12] },
};
const TRAIN = { cost: 25000, days: 3 };
const team = () => G.team || (G.team = []);
const teamOf = r => team().filter(m => m.role === r);
const roleCount = r => r === 'patrol' ? staff().patrol : crew(r);
const tName = m => `${G_FIRST[Math.floor(hash2(m.id * 17 + 3, ((G && G.seed) || 1) % 7919) * G_FIRST.length) % G_FIRST.length]} ${G_LAST[Math.floor(hash2(m.id * 29 + 5, ((G && G.seed) || 1) % 6007) * G_LAST.length) % G_LAST.length]}`;
const tStars = n => `<span class="tstars">${'★'.repeat(n)}<span>${'★'.repeat(5 - n)}</span></span>`;
const tWage = m => Math.round(TEAM_ROLES[m.role].pay() * (0.82 + 0.09 * m.skill));
// Nye ansatte: de fleste er nye i jobben, noen har erfaring
function newMember(role, skill) {
  G.teamNext = Math.max(G.teamNext || 1, team().reduce((s, m) => Math.max(s, m.id + 1), 1));
  const r = Math.random(), m = { id: G.teamNext++, role, skill: skill || (r < 0.45 ? 1 : r < 0.8 ? 2 : r < 0.95 ? 3 : 4), morale: 0.72 + Math.random() * 0.15, days: 0, hired: G.today ? G.today.day : 0, train: 0 };
  team().push(m); return m;
}
// Antallet ansatte styres fortsatt av +/− i Drift. Lista følger antallet: nye får plass, og ved færre går de minst erfarne.
function teamSync() {
  if (!G) return;
  for (const r of Object.keys(TEAM_ROLES)) {
    const want = roleCount(r), list = teamOf(r);
    for (let i = list.length; i < want; i++) newMember(r);
    if (list.length > want) { list.sort((a, b) => a.skill - b.skill || a.days - b.days); for (const m of list.slice(0, list.length - want)) team().splice(team().indexOf(m), 1); }
  }
  teamAssign();
}
// Hvor hver ansatt jobber: én heisvakt per heis, servicefolk på byggene, patruljen på løypene
function teamAssign() {
  const lifts = G.lifts.slice(), svc = G.bldgs.filter(B => ({ cafe: 3, rental: 2, shop: 2, hotel: 4, toprest: 5, kennel: 3, scooter: 2 })[B.type]);
  teamOf('liftops').forEach((m, i) => { const L = lifts[i]; m.at = L ? 'L' + L.id : null; });
  const slots = []; for (const B of svc) for (let k = 0; k < ({ cafe: 3, rental: 2, shop: 2, hotel: 4, toprest: 5, kennel: 3, scooter: 2 })[B.type]; k++) slots.push(B);
  teamOf('service').forEach((m, i) => { const B = slots[i]; m.at = B ? 'B' + B.id : null; });
  const school = G.bldgs.find(B => B.type === 'kids') || G.bldgs.find(B => B.type === 'rental');
  teamOf('instructors').forEach(m => { m.at = school ? 'B' + school.id : null; });
  const sl = G.slopes.filter(P => !P.bike);
  teamOf('patrol').forEach((m, i) => { const P = sl[i % Math.max(1, sl.length)]; m.at = P ? 'P' + P.id : null; });
}
function teamWhere(m) {
  if (!m.at) return m.role === 'liftops' ? 'Spare, no lift to run' : m.role === 'service' ? 'Spare, helping where needed' : m.role === 'patrol' ? 'At the patrol hut' : 'Waiting for students';
  const t = m.at[0], id = +m.at.slice(1);
  if (t === 'L') { const L = liftById(id); return L ? `Runs ${L.name}` : '–'; }
  if (t === 'B') { const B = G.bldgs.find(x => x.id === id); return B ? `${m.role === 'instructors' ? 'Teaches at the' : 'Works at the'} ${BLDG_TYPES[B.type].name.toLowerCase()}` : '–'; }
  if (t === 'P') { const P = slopeById(id); return P ? `Patrols ${P.name}` : '–'; }
  return '–';
}
// Snitt for en rolle: ferdighet og arbeidslyst gir en faktor rundt 1. To stjerner og vanlig arbeidslyst (0,8) gir akkurat 1.
function teamF(role) {
  const L = teamOf(role); if (!L.length) return 1;
  const sk = L.reduce((s, m) => s + m.skill, 0) / L.length, mo = L.reduce((s, m) => s + m.morale, 0) / L.length;
  return (0.93 + 0.035 * sk) * (0.9 + 0.125 * mo);
}
const teamPay = role => teamOf(role).reduce((s, m) => s + tWage(m), 0);

/* ---------- Hver morgen ---------- */
function teamDay(T) {
  teamSync();
  const quit = [];
  for (const m of team()) {
    m.days++;
    const need = m.role === 'patrol' ? Math.ceil(G.slopes.length / 3) : crewNeed(m.role), have = roleCount(m.role);
    // For få på jobb: alle jobber mer og blir slitne. Ellers går arbeidslysten sakte tilbake mot det normale.
    if (need && have < need) m.morale -= 0.05 * Math.min(2, need / Math.max(1, have) - 0.6);
    else m.morale += (0.82 - m.morale) * 0.12;
    if (T && (T.weather.type === 'storm' || T.weather.temp < -18) && (m.role === 'liftops' || m.role === 'patrol')) m.morale -= 0.03;
    if (G.rep > 0.75) m.morale += 0.01;
    if (m.train && T && T.day >= m.train) { m.train = 0; m.skill = Math.min(5, m.skill + 1); m.morale = Math.min(1, m.morale + 0.08); toast(`${tName(m)} finished the course and is now ${m.skill}-star.`, 'good'); }
    // Erfaring: en stjerne til etter lang tid i jobben (opp til fire)
    if (m.skill < 4 && m.days > 0 && m.days % (35 + m.skill * 15) === 0) { m.skill++; }
    m.morale = clamp(m.morale, 0, 1);
    if (m.morale < 0.22 && Math.random() < 0.35) quit.push(m);
  }
  for (const m of quit) {
    team().splice(team().indexOf(m), 1);
    if (m.role === 'patrol') staff().patrol = Math.max(0, staff().patrol - 1); else staff()[m.role] = Math.max(0, crew(m.role) - 1);
    toast(`${tName(m)} (${TEAM_ROLES[m.role].name.toLowerCase()}) quit. They were worn out from too much work. Hire more ${TEAM_ROLES[m.role].many.toLowerCase()} under Operations.`, 'bad');
  }
  if (quit.length) teamAssign();
}
function trainMember(m) {
  if (m.train) return;
  if (m.skill >= 5) { toast(`${tName(m)} already has five stars.`); return; }
  if (G.money < TRAIN.cost) { toast('You can’t afford the course.', 'bad'); return; }
  spend(TRAIN.cost, 'staff'); m.train = (G.today ? G.today.day : 0) + TRAIN.days;
  toast(`${tName(m)} starts a course. Back in ${TRAIN.days} days with one more star.`, 'good'); saveLocal();
}
function fireMember(m) {
  team().splice(team().indexOf(m), 1);
  if (m.role === 'patrol') staff().patrol = Math.max(0, staff().patrol - 1); else staff()[m.role] = Math.max(0, crew(m.role) - 1);
  teamAssign(); toast(`${tName(m)} has left.`); saveLocal();
}

/* ---------- Panelet ---------- */
function moraleTxt(v) { return v > 0.75 ? 'Happy at work' : v > 0.5 ? 'Fine' : v > 0.3 ? 'Tired' : 'Worn out'; }
function teamRows(role) {
  const L = teamOf(role); if (!L.length) return '';
  return '<ul class="team">' + L.map(m => `<li><button data-act="tmember" data-id="${m.id}"><b>${esc(tName(m))}</b>${tStars(m.skill)}<small>${esc(teamWhere(m))}${m.train ? ' · on a course' : ''}</small><i class="mor ${m.morale > 0.6 ? 'ok' : m.morale > 0.3 ? 'mid' : 'low'}" title="${moraleTxt(m.morale)}"><b style="width:${Math.round(m.morale * 100)}%"></b></i></button></li>`).join('') + '</ul>';
}
function memberHTML(m) {
  const R = TEAM_ROLES[m.role];
  let s = head(esc(tName(m)), `<span class="diff d-guest">${R.name}</span>`) + '<div class="pb">';
  s += `<span class="status ${m.morale > 0.3 ? 'st-open' : 'st-closed'}">${esc(teamWhere(m))}${m.train ? ' · on a course' : ''}</span>`;
  s += `<blockquote class="thought">${esc(m.morale > 0.75 ? 'I love this job.' : m.morale > 0.5 ? 'A normal day at work.' : m.morale > 0.3 ? 'We are too few. I’m tired.' : 'I can’t keep doing double shifts.')}</blockquote>`;
  s += `<dl class="kv"><dt>Skill</dt><dd>${tStars(m.skill)}</dd><dt>Mood</dt><dd>${moraleTxt(m.morale)}</dd><dt>Employed</dt><dd>${m.days} ${m.days === 1 ? 'day' : 'days'}</dd><dt>Wage</dt><dd>${kr(tWage(m))}/day</dd></dl>`;
  s += `<div class="needs">${needBar('Mood', m.morale)}</div>`;
  s += `<p class="muted">${m.role === 'liftops' ? 'Skilled attendants keep the lift running smoothly, so more people get up each hour.' : m.role === 'service' ? 'Skilled service staff serve faster, so guests buy more and wait less.' : m.role === 'instructors' ? 'Skilled instructors can take more students, and the students learn faster.' : 'A skilled patroller gets to injured guests quickly, which protects your reputation.'} Each star costs a bit more in wages.</p>`;
  s += `<div class="btnrow"><button class="btn pri" data-act="ttrain" data-id="${m.id}" ${m.train || m.skill >= 5 ? 'disabled' : ''}>${m.train ? 'On a course' : m.skill >= 5 ? 'Fully trained' : `Course · ${kr(TRAIN.cost)}`}</button><button class="btn danger" data-act="tfire" data-id="${m.id}">Let go</button></div>`;
  return s + '</div>';
}

/* ---------- På kartet: heisvakter ved stasjonene og skipatruljen i løypene ---------- */
const TEAMV = { mesh: null, t: 0 };
// Folk som går: bukser og støvler, jakke i personens farge (fargen settes per figur), armer med votter, skjerf, ansikt og lue med dusk
function teamFigGeo() {
  const parts = [], skin = [0.82, 0.62, 0.48], dark = [0.12, 0.13, 0.15], pants = [0.16, 0.18, 0.23], W = [1, 1, 1];
  for (const x of [-0.1, 0.1]) {
    parts.push([new THREE.CylinderGeometry(0.085, 0.072, 0.82, 6), mtx(x, 0.45, 0), pants]);
    parts.push([new THREE.BoxGeometry(0.13, 0.11, 0.25), mtx(x, 0.06, 0.03), dark]);
  }
  parts.push([new THREE.CylinderGeometry(0.2, 0.17, 0.62, 8), mtx(0, 1.14, 0), W]);
  parts.push([new THREE.CylinderGeometry(0.215, 0.205, 0.13, 8), mtx(0, 0.86, 0), W]);
  for (const x of [-1, 1]) {
    parts.push([new THREE.CylinderGeometry(0.062, 0.056, 0.56, 6), mtx(x * 0.255, 1.1, 0.02, 0.12, 0, x * 0.1), W]);
    parts.push([new THREE.SphereGeometry(0.06, 6, 4), mtx(x * 0.285, 0.82, 0.05), dark]);
  }
  parts.push([new THREE.CylinderGeometry(0.13, 0.15, 0.1, 8), mtx(0, 1.47, 0), [0.88, 0.86, 0.8]]);
  parts.push([new THREE.CylinderGeometry(0.06, 0.07, 0.08, 6), mtx(0, 1.53, 0), skin]);
  parts.push([new THREE.SphereGeometry(0.125, 10, 8), mtx(0, 1.65, 0.01), skin]);
  parts.push([new THREE.SphereGeometry(0.135, 10, 6, 0, TAU, 0, Math.PI / 2), mtx(0, 1.68, 0), dark]);
  parts.push([new THREE.SphereGeometry(0.045, 6, 4), mtx(0, 1.83, 0), [0.92, 0.92, 0.9]]);
  return mergeParts(parts);
}
function teamFrame(dt) {
  if (!G || !G.team) return;
  if (!TEAMV.mesh) {
    TEAMV.mesh = new THREE.InstancedMesh(teamFigGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), 120);
    TEAMV.mesh.setColorAt(0, new THREE.Color(1, 1, 1)); TEAMV.mesh.count = 0; TEAMV.mesh.frustumCulled = false; TEAMV.mesh.userData.noShadow = true; scene.add(TEAMV.mesh);
  }
  const M = TEAMV.mesh, m0 = minuteOf(), open = m0 >= 520 && m0 <= 1000, far = mode === 'build' && camCtl.dist > 2600;
  TEAMV.t += dt;
  let n = 0;
  for (const m of team()) {
    m.vis = false;
    if (far || !m.at || m.train || n >= 120) continue;
    const t = m.at[0], id = +m.at.slice(1);
    if (t === 'L' && m.role === 'liftops') {
      const L = liftById(id); if (!L || !(L.open || open)) continue;
      m.x = L.a.x + L.px * 7 - L.dx * 3; m.z = L.a.z + L.pz * 7 - L.dz * 3; m.y = hAt(m.x, m.z); m.hd = Math.atan2(-L.px, -L.pz);
    } else if (t === 'P' && m.role === 'patrol') {
      const P = slopeById(id); if (!P || !P.open) continue;
      // Kjører rolig ned løypa og stopper innimellom
      const s = ((TEAMV.t * 4 + m.id * 137) % (P.len2 + 60)); if (s > P.len2) continue;
      slopePoint(P, s, P.width * 0.32 * Math.sin(m.id), _p); m.x = _p.x; m.z = _p.z; m.y = _p.y - 0.3;
      slopePoint(P, s + 3, P.width * 0.32 * Math.sin(m.id), _p); m.hd = Math.atan2(_p.x - m.x, _p.z - m.z);
    } else continue;
    m.vis = true;
    _v.set(m.x, m.y, m.z); _q.setFromEuler(_e.set(0, m.hd || 0, 0)); _s.set(1, 1, 1);
    _m4.compose(_v, _q, _s); M.setMatrixAt(n, _m4); M.setColorAt(n, _col.setRGB(...TEAM_ROLES[m.role].vest)); n++;
  }
  M.count = n; M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true;
}
