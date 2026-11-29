/* ================= Banklån, hyttefelt og ansatte ================= */

/* ---------- Banklån ---------- */
// Lån for å bygge raskere. Renta trekkes hver dag, og du betaler tilbake når du vil.
const LOAN = { step: 10e6, rate: 0.12 };
const loan = () => G.loan || (G.loan = { debt: 0 });
const loanMax = () => Math.min(250e6, 30e6 + G.lifts.filter(L => !L.free).length * 15e6 + G.bldgs.filter(B => B.type === 'hotel' || B.type === 'cabins').length * 10e6 + Math.max(0, G.totals.profit) * 0.25);
const loanDaily = () => loan().debt * LOAN.rate / 365;
function takeLoan(n) {
  const Lo = loan(), amt = Math.min(n, Math.floor((loanMax() - Lo.debt) / 1e6) * 1e6);
  if (amt <= 0) { toast('The bank won’t lend you more right now. The credit limit grows as the resort grows.', 'bad'); return; }
  Lo.debt += amt; G.money += amt;
  toast(`You borrowed ${kr(amt)}. The interest is ${Math.round(LOAN.rate * 100)} % a year and is charged every day.`, 'good'); saveLocal();
}
function repayLoan(n) {
  const Lo = loan(), amt = Math.min(n, Lo.debt, Math.max(0, G.money));
  if (amt <= 0) { toast(Lo.debt ? 'You don’t have the money to pay down right now.' : 'You don’t have a loan.', 'bad'); return; }
  Lo.debt -= amt; G.money -= amt;
  toast(Lo.debt ? `You paid down ${kr(amt)}. Remaining debt ${kr(Lo.debt)}.` : 'The loan is paid off!', 'good'); saveLocal();
}
function loanBody() {
  const Lo = loan(), max = loanMax(), room = Math.max(0, max - Lo.debt);
  let s = `<div class="sec">Bank loan</div><dl class="kv"><dt>Debt</dt><dd class="${Lo.debt ? 'neg' : ''}">${kr(Lo.debt)}</dd><dt>Credit limit</dt><dd>${kr(max)}</dd>
    <dt>Interest</dt><dd>${Math.round(LOAN.rate * 100)} % a year · ${kr(loanDaily())}/day</dd></dl>`;
  s += `<div class="btnrow"><button class="btn pri" data-act="loan" data-d="1" ${room < 1e6 ? 'disabled' : ''}>Borrow ${kr(Math.min(LOAN.step, room))}</button>`
    + (Lo.debt ? `<button class="btn" data-act="loan" data-d="-1" ${G.money < 1 ? 'disabled' : ''}>Pay down ${kr(Math.min(LOAN.step, Lo.debt))}</button><button class="btn" data-act="loan" data-d="-9" ${G.money < Lo.debt ? 'disabled' : ''}>Pay it all</button>` : '') + '</div>';
  return s + `<p class="muted">The credit limit grows with every lift, hotel and cabin area you build, and with your profit.</p>`;
}

/* ---------- Hyttefelt ---------- */
// Åtte tomter. Hyttene selges én og én, og eierne blir faste gjester som betaler felleskostnader.
const CABINS = { n: 8, price: 3.2e6, fee: 450 };
const skiInOut = B => G.slopes.some(P => !P.bike && P.samples.some((s, k) => k % 3 === 0 && dist2d(s.x, s.z, B.x, B.z) < 160));
// Prisen faller litt jo flere hytter som allerede er solgt i området
const cabinPrice = B => Math.round(CABINS.price * (skiInOut(B) ? 1.5 : 1) * (0.7 + 0.6 * G.rep) / (1 + cabinsSold() * 0.03) / 1e5) * 1e5;
const cabinsSold = () => G.bldgs.reduce((s, B) => s + (B.type === 'cabins' ? B.sold || 0 : 0), 0);
function cabinDay(T) {
  for (const B of G.bldgs) {
    if (B.type !== 'cabins' || (B.sold || 0) >= CABINS.n) continue;
    const p = 0.07 * (0.5 + G.rep) * (skiInOut(B) ? 1.4 : 1) * (T.summer ? 0.6 : 1);
    if (Math.random() < p) {
      const pr = cabinPrice(B); B.sold = (B.sold || 0) + 1; B.soldRev = (B.soldRev || 0) + pr;
      earn(pr, 'cabins'); revAt('B' + B.id, pr); removeMesh(B); buildBldgMesh(B);
      toast(`Cabin sold for ${kr(pr)}! ${B.sold} of ${CABINS.n} are sold in the cabin area.`, 'good');
    }
  }
  const sold = cabinsSold(); if (sold) earn(sold * CABINS.fee * (T.summer ? 0.6 : 1), 'cabins');
}
// Hytteeierne kommer i helgene og i feriene, og de trenger ikke parkering
function cabinGuests(weekF, mo) { return cabinsSold() * 3.5 * weekF * (MONTH_F[mo] || 0.4); }
function cabinsInfo(B) {
  const sold = B.sold || 0;
  return `<dl class="kv"><dt>Sold</dt><dd>${sold} of ${CABINS.n} cabins</dd><dt>Price now</dt><dd>${kr(cabinPrice(B))}</dd><dt>Ski-in/ski-out</dt><dd>${skiInOut(B) ? 'Yes, 50 % higher price' : 'No, build near a piste'}</dd>
    ${B.soldRev ? `<dt>Sales so far</dt><dd class="pos">${kr(B.soldRev)}</dd>` : ''}<dt>Owner fees</dt><dd>${kr(CABINS.fee)} per sold cabin per day</dd></dl>`;
}

/* ---------- Ansatte ---------- */
// Heisvakter, servicepersonale og skilærere, i tillegg til tråkkemaskiner og skipatrulje
const CREW = {
  liftops: { name: 'Lift attendants', one: 'lift attendant', pay: 1900, desc: 'One per lift. Without enough attendants the lifts run slower, and the queues get long.' },
  service: { name: 'Service staff', one: 'service worker', pay: 1700, desc: 'Three per café, two per ski rental and shop, four per hotel. Too few means queues in the café and fewer sales.' },
  instructors: { name: 'Ski instructors', one: 'ski instructor', pay: 2400, desc: 'Each instructor teaches 14 students a day. Requires the Ski school research and a ski rental.' },
};
const crew = k => { const S = staff(); if (S[k] == null) S[k] = k === 'liftops' ? G.lifts.length : k === 'service' ? crewNeed('service') : 0; return S[k]; };
function crewNeed(k) {
  if (k === 'liftops') return G.lifts.length;
  if (k === 'service') return G.bldgs.reduce((s, B) => s + ({ cafe: 3, rental: 2, shop: 2, hotel: 4, toprest: 5, kennel: 3, scooter: 2 }[B.type] || 0), 0);
  return 0;
}
const crewF = k => { const need = crewNeed(k); return need ? Math.min(1, crew(k) / need) : 1; };
const liftCrewF = () => (0.75 + 0.25 * crewF('liftops')) * teamF('liftops');
const serviceF = () => (0.55 + 0.45 * crewF('service')) * teamF('service');
const lessonCap = () => { const L = teamOf('instructors'); return L.length ? L.reduce((s, m) => s + 10 + 2 * m.skill, 0) : crew('instructors') * 14; };
function hireCrew(k, d) {
  const S = staff(); S[k] = clamp(crew(k) + d, 0, 60); teamSync();
  toast(d > 0 ? `New ${CREW[k].one} hired. ${CREW[k].name}: ${S[k]}.` : `${CREW[k].name}: ${S[k]}.`, d > 0 ? 'good' : ''); saveLocal();
}
const crewPay = () => Object.keys(CREW).reduce((s, k) => s + (teamOf(k).length === crew(k) ? teamPay(k) : crew(k) * CREW[k].pay), 0);
function crewShort() {
  const out = [];
  for (const k of ['liftops', 'service']) { const m = crewNeed(k) - crew(k); if (m > 0) out.push(`${m} ${m === 1 ? CREW[k].one : CREW[k].name.toLowerCase()}`); }
  return out;
}
function crewBody() {
  const T = G.today;
  let s = `<div class="sec">Staff</div>`;
  for (const k of Object.keys(CREW)) {
    const C = CREW[k], n = crew(k), need = crewNeed(k), short = need && n < need;
    const status = k === 'instructors' ? `${T && T.lessons ? `${NF.format(Math.round(T.lessons))} students today · ` : ''}room for ${NF.format(lessonCap())}` : `needs ${need}${short ? ` · <span class="neg">${need - n} short</span>` : ''}`;
    s += `<div class="crew"><div><b>${C.name}: ${n}</b><small>${status} · ${kr(C.pay)}/day each</small><small class="muted">${C.desc}</small></div>
      <span class="gp"><button class="pm" data-act="crew" data-k="${k}" data-d="-1" ${n ? '' : 'disabled'} aria-label="Let one ${C.one} go">−</button><b class="num">${n}</b><button class="pm" data-act="crew" data-k="${k}" data-d="1" aria-label="Hire one ${C.one}">+</button></span></div>`;
    s += teamRows(k);
  }
  return s + `<p class="muted">Total wages: ${kr(crewPay())} per day.</p>`;
}
// Hver morgen: renter, hyttesalg og lønn
function businessDay(T) {
  teamDay(T);
  if (loan().debt) spend(loanDaily(), 'interest');
  cabinDay(T);
  const pay = crewPay(); if (pay) spend(pay, 'staff');
}
// Etter bygging: si fra hvis det nye trenger folk
function crewNotice() { const s = crewShort(); if (s.length) toast(`The new building needs staff: ${s.join(' and ')}. Hire them under the Operations tab.`, 'gold'); }
