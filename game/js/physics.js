/* ================= Ski mot snø: kanting, carving, skrens og grep ================= */
// Simulering: A/D legger skiene gradvis på kant. Kantvinkelen gir en svingradius fra skiens innsving (R = R_sidecut · cos kant),
// og snøen holder bare så mye sidekraft som kanten og føret tåler. Krever svingen mer enn det, skrenser skiene, og skrensen
// spiser fart. Kroppen legger seg inn etter den sidekraften snøen faktisk gir. Arkade er den gamle, enklere styringen.
const PHYS_KEY = 'stomp-physics';
let physMode = (() => { try { return localStorage.getItem(PHYS_KEY) === 'arcade' ? 'arcade' : 'sim'; } catch (e) { return 'sim'; } })();
function setPhys(m) { physMode = m === 'arcade' ? 'arcade' : 'sim'; try { localStorage.setItem(PHYS_KEY, physMode); } catch (e) { /* valgfritt */ } }
const angW = a => Math.atan2(Math.sin(a), Math.cos(a));
const stepTo = (a, b, d) => a < b ? Math.min(b, a + d) : Math.max(b, a - d);
// Gjelder alpinski. Snowboard, kjelke, sykkel, langrenn og kjøretøy beholder sin egen styring.
const simOn = () => physMode === 'sim' && sk.gear === 'ski' && !sk.akja;
const simState = () => sk.sim || (sk.sim = { fa: 0, diveT: 0, loseT: 0, edge: 0, yawV: 0, slip: 0, fLat: 0, fl: 0, side: 1, hockey: false, catchT: 0, stepA: null, stepDir: 0, vf: 0, vl: 0, chat: 0 });
const _sf = { x: 0, y: 0, z: 0 }, _sl = { x: 0, y: 0, z: 0 };
// Skiens retning og sideretning i bakkeplanet (l = n × f peker mot venstre)
function skiAxes(n, psi) {
  let fx = Math.sin(psi), fy = 0, fz = Math.cos(psi);
  const d = fx * n.x + fz * n.z; fx -= d * n.x; fy -= d * n.y; fz -= d * n.z;
  const L = Math.hypot(fx, fy, fz); _sf.x = fx / L; _sf.y = fy / L; _sf.z = fz / L;
  _sl.x = n.y * _sf.z - n.z * _sf.y; _sl.y = n.z * _sf.x - n.x * _sf.z; _sl.z = n.x * _sf.y - n.y * _sf.x;
}
// Før farten deles opp: kanten bygges opp mot målet, og skiene vris etter buen de skjærer, etter skrensen og etter beina dine
function simYaw(dt, n, v, steer, o) {
  const S = simState(), C = o.C;
  skiAxes(n, sk.psi);
  const vf = v.x * _sf.x + v.y * _sf.y + v.z * _sf.z, vl = v.x * _sl.x + v.y * _sl.y + v.z * _sl.z, spd = Math.hypot(vf, vl);
  // Kjører du baklengs, regnes skrensen i fartsretningen. + betyr at farten går til venstre for skiene.
  const tf = vf < -0.5 ? -1 : 1, slip = spd > 0.6 ? Math.atan2(vl * tf, Math.abs(vf)) : 0;
  S.slip = slip;
  // Bratthet: carving lønner seg i bratt terreng. Der er det fart å legge seg inn på, og en ren bue holder farten og linja.
  // I slake bakker legger du deg ikke så langt inn, og en hard sving skrenser (se rot under), som når folk flest kjører.
  const kS = smooth(9 * DEG, 22 * DEG, Math.acos(clamp(n.y, -1, 1)));
  S.steep = kS;
  // Hvor mye du kan legge skiene på kant, øker med farten (du må ha fart for å legge deg inn) og med brattheten
  const eMax = (14 + 46 * smooth(2, 13, spd)) * DEG * (0.6 + 0.4 * kS);
  if (o.hockey && !S.hockey) S.side = steer || Math.sign(S.edge) || sk.lastSteer || 1;
  S.hockey = o.hockey;
  const eT = o.hockey ? S.side * 34 * DEG : o.press ? 0 : o.skid ? steer * 20 * DEG : steer * eMax;
  const grow = Math.abs(eT) > Math.abs(S.edge) && eT * S.edge >= 0;
  S.edge = stepTo(S.edge, eT, (o.hockey ? 6 : grow ? 4.5 : 7) * dt);
  const ae = Math.abs(S.edge), Rsc = o.Gr.sidecut || 16;
  // Vekt fram og bak: W/S sammen med A/D, hukk og hockeystopp flytter den. Kuler, skare og landinger dytter den ut av stilling.
  const faT = o.lean ? o.lean * 0.85 : o.hockey ? -0.5 : o.tuck && !steer ? 0.25 : 0;
  S.fa = lerp(S.fa || 0, faT, 1 - Math.exp(-4 * dt));
  let yawT;
  if (o.press) {
    // Butter: du vrir deg rundt på tuppen eller halen mens farten går videre
    yawT = steer * 4.2;
  } else if (o.hockey) {
    // Hockeystopp: skiene kastes på tvers av fartsretningen og kantene biter
    const hv = Math.atan2(v.x, v.z);
    yawT = clamp(angW(hv + S.side * 1.45 - sk.psi) * 9, -7, 7);
  } else if (o.skid) {
    // Shift + A/D: skrensesving. Skiene vris rundt 37 grader foran fartsretningen og holdes der på en lav kant,
    // så snøen både svinger deg og bremser. Står du nesten stille, blir det en pivot på stedet.
    const hv = spd > 1.5 ? Math.atan2(v.x, v.z) + (tf < 0 ? Math.PI : 0) : sk.psi;
    yawT = clamp(angW(hv + steer * 0.8 - sk.psi) * 7, -3.4, 3.4) * lerp(1, C.turn, 0.4);
  } else {
    // Carving: skia følger buen den skjærer, så lenge den holder. Lite kant gir en lang bue, mye kant en kort.
    // Framvekt trykker tuppene ned og gir en krappere bue, bakvekt en lengre
    // I høy fart kan ikke skia bøyes så krapt som formen tilsier: buen blir så lang som balansen bærer (kroppen ligger inn
    // like mye som kanten), radius v² / (g tan kanten). I lav fart er det formen på skia som bestemmer.
    const kapG = smooth(1.2 * DEG, 18 * DEG, ae) / (Rsc * Math.cos(Math.min(ae, 1.25))) * (1 + 0.3 * S.fa);
    const kapB = 9.81 * Math.max(0.3, n.y) * Math.tan(Math.min(ae, 1.2)) / Math.max(1, vf * vf);
    const kap = Math.min(kapG, kapB);
    const follow = 1 - smooth(0.12, 0.5, Math.abs(slip));
    const carve = Math.sign(S.edge) * Math.abs(vf) * kap * (0.55 + 0.45 * C.turn) * follow;
    // Skrenser skiene, retter de seg etter farten igjen. I lav fart vrir du dem med beina.
    const align = slip * 3.2 * Math.min(1, spd / 4);
    // I slake bakker vrir beina skiene litt rundere enn buen når du svinger hardt, så svingen skrenser og bremser litt.
    // I bratt terreng gjør de det ikke: der er det ren carving.
    const twist = 1.25 * (1 - kS) * smooth(10 * DEG, 24 * DEG, ae) * smooth(4, 8, spd);
    const rot = steer * (0.5 + 0.7 * (1 - smooth(3, 12, spd)) + 0.8 * (1 - smooth(0.6, 3, spd)) + twist) * lerp(1, C.turn, 0.5);
    yawT = (carve + rot) * o.turnF + align;
  }
  S.yawV = lerp(S.yawV, yawT, 1 - Math.exp(-18 * dt));
  sk.psi += S.yawV * dt;
  // Skritt: står du nesten stille og svinger, tripper du skiene rundt ett og ett
  if (!o.hockey && steer && spd < 2.2) { S.stepA = (S.stepA ?? 0) + dt * 10; S.stepDir = steer; } else S.stepA = null;
  sk.steer = o.skid ? steer * 0.5 : clamp(S.edge / (50 * DEG), -1, 1);
}
// Etter at skiene er vridd: snøen tar bort sidefarten så langt grepet rekker. Det som carves bevares som fart framover,
// det som skrenses, går tapt i friksjon.
function simGrip(dt, n, vf, vl, o) {
  const S = simState(), C = o.C, ae = Math.abs(S.edge);
  const base = 9.81 * Math.max(0.3, n.y) * C.grip * (o.Gr.grip || 1);
  // Tyngden på tvers av skiene. I en traversering setter du automatisk kantene mot fjellsiden, så du ikke sklir sidelengs ned.
  const gl = Math.abs(9.81 * o.ly);
  const hold = o.skid || o.hockey ? 0 : Math.asin(clamp((gl * 1.25 / Math.max(0.5, base) - 0.22) / 2.4, 0, 0.9));
  // Sitter du bak, mister skiene grep; litt framvekt gir mer
  const aMax = base * (0.22 + 2.4 * Math.sin(Math.min(Math.max(ae, hold), 1.2))) * (1 + 0.08 * Math.max(0, S.fa) - 0.15 * Math.max(0, -S.fa));
  const dv = Math.min(Math.abs(vl), aMax * dt * (o.press ? 0.35 : 1)), vl2 = vl - Math.sign(vl) * dv;
  const sa = Math.atan2(Math.abs(vl), Math.abs(vf) + 0.05);
  const carveK = o.hockey || o.skid || o.press ? 0 : 1 - smooth(0.05, 0.3, sa);
  S.vf = (vf < 0 ? -1 : 1) * Math.sqrt(vf * vf + (vl * vl - vl2 * vl2) * (0.94 * carveK + 0.06));
  S.vl = vl2;
  // Sidekraften fra snøen (+ mot venstre). Kroppen legger seg inn etter den.
  S.fLat = (vl2 - vl) / dt; S.fl = lerp(S.fl, S.fLat, 1 - Math.exp(-10 * dt));
  const spd = Math.hypot(vf, vl);
  // Is: kantene hugger og slipper når du er på grensen
  S.chat = Math.max(0, S.chat - dt);
  if (dv >= aMax * dt * 0.999 && C.grip < 0.8 && spd > 7 && !o.hockey && sa > 0.08) { sk.shake = Math.max(sk.shake || 0, 0.45); S.chat = 0.2; }
  // Kantskjær: du sklir mot kanten du står på, den hugger seg fast, og du går over ende
  if (!o.hockey && !o.skid && S.edge * vl > 0 && Math.abs(vl) > 7 && ae > 25 * DEG && spd > 10) S.catchT += dt; else S.catchT = Math.max(0, S.catchT - dt * 2);
  if (sk.tech === 'carve' || sk.tech === 'glide' || sk.tech === 'skid' || sk.tech === 'hockey')
    sk.tech = o.hockey ? 'hockey' : o.skid || (sa > 0.22 && spd > 4) ? 'skid' : ae > 9 * DEG && spd > 4 ? 'carve' : 'glide';
  // Balansen: helt ut av stilling en stund, og du faller. I dyp snø graver tuppene seg ned med vekten fram.
  S.loseT = Math.abs(S.fa) > 0.95 && spd > 6 ? S.loseT + dt : 0;
  S.diveT = C.sink >= 0.2 && S.fa > 0.5 && spd > 7 ? S.diveT + dt : Math.max(0, S.diveT - dt);
  if (S.catchT > 0.15) return 'edge';
  if (S.diveT > 0.7) return 'dive';
  if (S.loseT > 0.35) return S.fa > 0 ? 'front' : 'back';
  return null;
}
const SIM_FALLS = {
  edge: ['Caught an edge!', 'Let go of A/D when you slide sideways, so the skis go flat'],
  dive: ['Buried the tips!', 'Lean back in deep snow: hold S while you turn'],
  front: ['Over the handlebars!', 'Lean back a little with S while you turn'],
  back: ['Fell backwards!', 'Lean forward a little with W while you turn'],
};
// Utenfor simuleringen (plog, i lufta, på rail): kanten flates ut
function simRelax(dt) { const S = sk.sim; if (!S) return; S.edge = stepTo(S.edge, 0, 2.5 * dt); S.yawV = 0; S.stepA = null; S.catchT = 0; S.fl = lerp(S.fl, 0, 1 - Math.exp(-6 * dt)); S.hockey = false; }
// Kroppen etter fysikken: lener seg inn etter sidekraften, skiene vippes videre i knær og ankler, overkroppen følger farten
function simPose(dt, P) {
  const S = sk.sim;
  // Hvor langt kroppen legger seg inn følger sidekraften, men ikke lenger enn farten tilsier: i vanlig fart ligger en
  // skiløper 30–45 grader inn, og først i stor fart nærmer hofta seg snøen
  const mx = 0.6 + 0.4 * smooth(11, 24, sk.vel.length());
  const L = clamp(Math.atan(S.fl / 9.81), -mx, mx);
  P.lean = lerp(P.lean, -L, 1 - Math.exp(-7 * dt));
  return S;
}

/* ---------- I lufta: rotasjonsmoment ---------- */
// Trikset settes i satsen. Holder du en trikseknapp når du forlater kanten (eller mens du lader med Space), har kroppen
// rotasjonsmoment fra første øyeblikk: ingen ventetid. Et kast med knappen rett etter kanten virker også. I lufta har du
// momentet du fikk med deg, og styrer farten med kroppen: holder du knappen, trekker du deg sammen og roterer fort (mindre
// treghetsmoment), slipper du, åpner kroppen seg og rotasjonen går roligere.
// Hjelpen (innstillingene) avgjør resten:
//   easy: du kan starte en rotasjon når som helst i lufta, og kroppen fordeler resten av rotasjonen så den lander på beina
//   mid:  rotasjonen må settes i satsen eller kastet, og kroppen treffer landingen så langt den kan ved å åpne og lukke seg
//   real: alt er opp til deg. Bare en liten retting de siste tideler.
// Hjelpen styrer kroppsformen, ikke farten direkte: rotasjonsmomentet er bevart, så farten er momentet delt på
// treghetsmomentet. Sammentrukket (tuck) går fort, åpen går rolig, og strak med armene ut (ext) går roligst. Kroppen holder
// en jevn fart helt ned til landingen, i stedet for å bremse opp de siste gradene. lo/hi: hvor åpen og hvor sammentrukket
// kroppen kan bli (ganger farten med åpen kropp). tol: hvor mye for langt kroppen tåler å rotere før den heller tar en
// rotasjon til. ahead (easy): kroppen fullfører alltid den neste hele rotasjonen og holder landingsstillingen hvis det er
// tid igjen, så du får trikset du ba om og ikke en ekstra halv skru.
const AIR_SET = 0.32, AIR_FLIP = 2.4, AIR_SPIN = 3.4, AIR_IF = 0.6, AIR_IS = 0.55;
const AIR_HELP = { easy: { win: 99, lo: 0.65, hi: 1.5, tol: 0.04, ahead: true }, mid: { win: 0.5, lo: 0.55, hi: 1, tol: 0.15 }, real: { win: AIR_SET, lo: 1, hi: 1, tol: 0.08 } };
const airHelp = () => AIR_HELP[trickMode] || AIR_HELP.easy;
// På bakken: trikseknappene lader satsen. Med tohåndsstyring er det piltastene (de gjør ikke noe annet). Med klassisk styring
// er det S/W/A/D mens du lader med Space, eller et trykk rett før kanten (et kort hold: ellers er det brems, hukk og sving).
function setStep(dt, I, steer) {
  if (!gearOf().tricks) { sk.setF = sk.setS = 0; return; }
  let fk = 0, st = 0;
  if (I.th) { fk = I.rf; st = I.rs; }
  else if (sk.loadOn) { fk = (I.brake ? 1 : 0) - (I.tuck ? 1 : 0); st = steer; }
  else { fk = (I.brake && (sk.hB || 0) < 0.4 ? 1 : 0) - (I.tuck && (sk.hT || 0) < 0.4 ? 1 : 0); st = (sk.hS || 0) < 0.25 ? steer : 0; }
  const k = dt / 0.26;
  sk.setF = fk ? clamp((sk.setF || 0) + fk * k, -1, 1) : stepTo(sk.setF || 0, 0, dt * 5);
  sk.setS = st ? clamp((sk.setS || 0) + st * k, -1, 1) : stepTo(sk.setS || 0, 0, dt * 5);
}
// I det du letter: satsen blir rotasjonsmomentet. Et kort trykk gir en liten sats, et holdt trykk full, og spensten
// du har ladet (pop) gir litt ekstra. En dump på noen centimeter er ingen sats.
function airStart(load = 0) {
  const sF = sk.setF || 0, sS = sk.setS || 0;
  const A = sk.airL = { f: 0, s: 0, vf: 0, vs: 0, tf: null, ts: null, tuck: 0, set: 0, hint: false };
  // En liten dump rett før hoppkanten bruker ikke opp satsen: den står til du letter ordentlig
  if (!gearOf().tricks || sk.akja || (Math.abs(sF) < 0.15 && Math.abs(sS) < 0.15) || airLeft() < 0.3) return;
  sk.setF = sk.setS = 0;
  const S = trickSens() * (gearOf().spin || 1), pop = 1 + 0.25 * load, amt = x => Math.abs(x) < 0.15 ? 0 : Math.sign(x) * (0.5 + 0.5 * Math.abs(x)) * pop;
  A.f = amt(sF) * AIR_FLIP * S; A.s = amt(sS) * AIR_SPIN * S; A.set = Math.max(Math.abs(amt(sF)), Math.abs(amt(sS)));
  // Rotasjonen er i gang fra første ramme
  A.vf = A.f / (1 - AIR_IF); A.vs = A.s / (1 - AIR_IS);
  sk.firstRot = Math.abs(sF) >= Math.abs(sS) ? 'flip' : 'spin';
  // Med hjelp: satsen er trikset du har ladet. Et kort trykk er 180 (eller én salto), et lengre hold 360.
  if (trickMode !== 'real') { A.ns = Math.abs(sS) >= 0.15 ? Math.sign(sS) * (Math.abs(sS) > 0.75 ? 2 : 1) : 0; A.nf = Math.abs(sF) >= 0.15 ? Math.sign(sF) : 0; A.vf = A.vs = 0; }
}
/* ---------- Med hjelp: du lader trikset, kroppen gjør det ---------- */
// Hold A/D: 180 med en gang, og en halv skru til for hver 0,15 s du holder (et nytt trykk gir ett steg til). Hold S/W: én salto,
// og én til for hver 0,3 s. Slipper du, roterer kroppen akkurat dit med jevn fart fordelt over lufttida, og er ferdig litt før
// landingen (den glir mykt inn de siste gradene og ser etter landingen). Trikset kan bare lades så langt du rekker: farten er
// mellom en rolig, stilig rotasjon (min) og den raskeste kroppen klarer sammentrukket (max). Skråskruer har minst 360 i skru.
// Ekte skikjørere roterer fort (en 360 tar under et sekund) og er ferdige i god tid: de siste tidelene åpner kroppen seg
// og ser ned mot landingen. Derfor er laveste fart en rolig, åpen rotasjon (360 og 290 grader i sekundet), ikke sakte
// film over hele lufttida, og jo større hopp, jo tidligere er kroppen ferdig (margin + land ganger hvor stort hoppet er).
// Høyeste fart er proffnivå: i en slopestyle-finale skrur de 700–875 grader i sekundet (1620 og 1800 på 2,2–2,5 s lufttid),
// så du rekker 1440–1620 på proffhoppene hvis du holder skruen lenge nok. Små triks går like rolig som før (min).
// Holder du skruen forbi 720 (0,45 s), kommer en halv skru til for hver 0,09 s, og mens du holder, trekker kroppen seg
// sammen og skrur fortere og fortere (opp mot max etter 0,4 s). Ladet du skruen på bakken, er du i full fart fra kanten:
// det er da du rekker 1620, som når proffene setter rotasjonen i satsen.
const ROT = { sStep: 0.15, fStep: 0.3, sMin: 6.3, sMax: 15, fMin: 5, fMax: 8.5, margin: 0.14, land: 0.12, sNat: 6, fNat: 5, ease: 60 };
function airRotHelp(dt, fk, st2, A, S, H, tl, late) {
  const T = Math.max(0.05, tl - ROT.margin - ROT.land * smooth(0.6, 2.2, sk.air + tl)), can = !late && sk.air < H.win && tl > 0.3;
  const sMax = ROT.sMax * S, fMax = ROT.fMax * S * (sk.off ? 0.8 : 1);
  // Lading: n er antall halve skruer (eller hele salti) med fortegn for retningen
  const charge = (on, dir, nk, hk, stepT, per, vmax, cur, fast) => {
    if (!on || !can) { A[hk + 'On'] = false; return; }
    if (A[nk] && Math.sign(A[nk]) !== dir) return;
    if (!A[hk + 'On']) { A[hk + 'On'] = true; A[hk] = Math.abs(A[nk] || 0) * stepT; } else A[hk] += dt;
    const want = fast && A[hk] > 0.45 ? 4 + Math.floor((A[hk] - 0.45) / 0.09) : 1 + Math.floor(A[hk] / stepT), reach = Math.abs(cur) + vmax * T;
    let n = Math.abs(A[nk] || 0);
    while (n < want && (n + 1) * per <= reach + per * 0.12) n++;
    A[nk] = dir * n; A.full = n < want;
  };
  charge(!!st2, Math.sign(st2), 'ns', 'hs', ROT.sStep, Math.PI, sMax, sk.spin, true);
  charge(!!fk, Math.sign(fk), 'nf', 'hf', ROT.fStep, TAU, fMax, sk.flip);
  // En sats som ikke rekkes (lite hopp) blir så mye som rekkes
  const fit = (nk, per, vmax, cur) => { const n = Math.abs(A[nk] || 0); if (!n) return; const m = Math.max(Math.ceil(Math.abs(cur) / per - 0.05), Math.min(n, Math.floor((Math.abs(cur) + vmax * T) / per + 0.12))); A[nk] = Math.sign(A[nk]) * m; };
  if (sk.air < 0.05 || late) { fit('ns', Math.PI, sMax, sk.spin); fit('nf', TAU, fMax, sk.flip); }
  // Skråskru (salto og skru sammen): minst 360 i skru, hvis det rekkes
  if (A.nf && A.ns && Math.abs(A.ns) < 2 && 2 * Math.PI <= Math.abs(sk.spin) + sMax * T) A.ns = Math.sign(A.ns) * 2;
  if ((fk || st2) && !sk.firstRot) sk.firstRot = fk && !st2 ? 'flip' : 'spin';
  // Samme form som før for resten av koden: retningen på trikset, og satsen som om du holdt knappen
  A.s = A.ns ? Math.sign(A.ns) * AIR_SPIN * S : 0; A.f = A.nf ? Math.sign(A.nf) * AIR_FLIP * S : 0;
  airTrickMode(A.nf ? Math.sign(A.nf) : 0, A.ns ? Math.sign(A.ns) : 0);
  // Farten: resten av veien delt på tida som er igjen, innenfor min og max, og myk inn mot slutten
  const drive = (n, per, cur, vmin, vmax) => {
    if (!n) return 0;
    const d = Math.sign(n), left = (n * per - cur) * d;
    if (left <= 0.003) return 0;
    let v = clamp(left / T, vmin, vmax);
    v = Math.min(v, Math.sqrt(2 * ROT.ease * left) + 0.6, left / dt);
    return d * v;
  };
  // Rolig rotasjon (Calm i innstillingene) senker også laveste fart, og den er aldri over den høyeste
  const sK = Math.min(1, S), sLo = Math.min(ROT.sMin * sK, sMax), vs = drive(A.ns, Math.PI, sk.spin, A.hsOn ? lerp(sLo, sMax, smooth(0.1, 0.4, A.hs)) : sLo, sMax), vf = drive(A.nf, TAU, sk.flip, Math.min(ROT.fMin * sK, fMax), fMax);
  const k = 1 - Math.exp(-14 * dt);
  A.vs = lerp(A.vs || 0, vs, k); A.vf = lerp(A.vf || 0, vf, k);
  // Ingen overskyting: aldri forbi målet
  if (A.ns) { const left = (A.ns * Math.PI - sk.spin) * Math.sign(A.ns); if (Math.abs(A.vs) * dt > Math.max(0, left)) A.vs = Math.sign(A.ns) * Math.max(0, left) / dt; }
  if (A.nf) { const left = (A.nf * TAU - sk.flip) * Math.sign(A.nf); if (Math.abs(A.vf) * dt > Math.max(0, left)) A.vf = Math.sign(A.nf) * Math.max(0, left) / dt; }
  // Kroppsformen etter farten: sammentrukket når det går fort, strak med armene ut når det går rolig
  const rs = Math.abs(A.vs) / (ROT.sNat * S), rf = Math.abs(A.vf) / (ROT.fNat * S), r = Math.max(A.ns ? rs : 0, A.nf ? rf : 0);
  const rot = (A.ns || A.nf) && (Math.abs(A.vs) > 0.3 || Math.abs(A.vf) > 0.3);
  A.tuck = lerp(A.tuck || 0, rot ? clamp((r - 0.85) / 0.8, 0, 1) : 0, 1 - Math.exp(-10 * dt));
  A.ext = lerp(A.ext || 0, rot ? clamp((0.75 - r) / 0.4, 0, 1) : 0, 1 - Math.exp(-8 * dt));
  sk.flipV = A.vf; sk.spinV = A.vs; sk.flipTgt = sk.spinTgt = null;
}
// fk/st2: trikseknappene nå (salto bak +1 / fram -1, skru venstre +1 / høyre -1). tuckKey: holder et grep.
function airRot(dt, fk, st2, tuckKey) {
  const A = sk.airL || (sk.airL = { f: 0, s: 0, vf: 0, vs: 0, tf: null, ts: null, tuck: 0, set: 0, hint: false });
  const S = trickSens() * (gearOf().spin || 1), H = airHelp(), tl = airLeft(), late = tl < 0.28, FM = AIR_FLIP * S, SM = AIR_SPIN * S;
  if (trickMode !== 'real') { airRotHelp(dt, fk, st2, A, S, H, tl, late); return; }
  // Kastet: knappen bygger opp moment på en tidel. Bare i vinduet etter satsen, eller når som helst med full hjelp.
  if (!late && sk.air < H.win && tl > 0.3) {
    const rate = 1 / (sk.air < AIR_SET ? 0.1 : 0.13);
    if (fk) { if (fk * A.f > -0.3) A.f = stepTo(A.f, fk * Math.max(FM, Math.abs(A.f)), FM * rate * dt); else if (!H.lo) A.f = stepTo(A.f, 0, FM * 2.4 * dt); }
    if (st2) { if (st2 * A.s > -0.3) A.s = stepTo(A.s, st2 * Math.max(SM, Math.abs(A.s)), SM * rate * dt); else if (!H.lo) A.s = stepTo(A.s, 0, SM * 2.4 * dt); }
    if ((fk || st2) && !sk.firstRot) sk.firstRot = fk && !st2 ? 'flip' : 'spin';
  } else if ((fk || st2) && !late && Math.abs(A.f) < 0.3 && Math.abs(A.s) < 0.3 && !A.hint) {
    A.hint = true; flash('Set the trick at the lip', 'Hold the trick key as you take off. In the air it only tucks you.', 1.8);
  }
  // Begge rotasjonene i gang: skråskru (cork, rodeo, misty eller bio)
  airTrickMode(Math.abs(A.f) > 0.4 ? Math.sign(A.f) : 0, Math.abs(A.s) > 0.4 ? Math.sign(A.s) : 0);
  const offF = sk.off ? 0.62 : 1;
  let kMax = 0, eMax = 0;
  // Én akse: hvor fort den roterer nå. Holder du knappen (med rotasjonen), er du sammentrukket og går for fullt.
  const axis = (L, ang, per, kI, key, tk, fac) => {
    const r0 = Math.abs(L) * fac;
    if (r0 < 0.2) { A[tk] = null; return H.lo ? L * fac : 0; }
    const d = Math.sign(L), r1 = r0 / (1 - kI);
    if (key * d > 0 && !late) { A[tk] = null; kMax = 1; return d * r1; }
    if (trickMode === 'real') {
      // Uten hjelp: åpen kropp, eller sammentrukket rundt et grep. Helt til slutt rettes det siste litt (høyst en tredjedel).
      let v = tuckKey && !late ? r1 : r0; if (tuckKey && !late) kMax = 1;
      if (!tuckKey && tl < 0.45 && tl > 0.03) { const a = d * ang, tg = Math.round((a + v * tl) / per) * per, need = (tg - a) / tl; if (need > 0) v = clamp(need, v * 0.65, v * 1.35); }
      return d * v;
    }
    // Med hjelp: kroppen velger en hel rotasjon den rekker, og fordeler resten av veien jevnt over tiden som er igjen
    const T = Math.max(0.06, tl - 0.05), a = d * ang, lo = r0 * H.lo, hi = r1 * H.hi;
    if (A[tk] == null) {
      let n = Math.ceil((H.ahead ? a : a + lo * T) / per - H.tol);
      // Rekker den ikke dit selv sammentrukket, tar den forrige hele hvis det gir en mindre skjev landing
      const short = n * per - a - hi * T;
      if (short > 0) { const back = (n - 1) * per - a, over = H.ahead ? (back < -1.05 ? 9 : -back) : lo * T - back; if (over < short) n -= 1; }
      A[tk] = n * per;
    }
    // Farten som treffer hel rotasjon akkurat ved landing, innenfor det kroppen klarer å åpne og lukke seg. Er det mer
    // tid enn kroppen trenger selv helt åpen, blir den ferdig litt før og glir de siste gradene pent inn (aldri forbi).
    const left = A[tk] - a, v = left > 0 ? Math.min(clamp(left / T, lo, hi), Math.sqrt(2 * 14 * left)) : 0;
    // Kroppsformen som gir den farten: sammentrukket over r0, strak med armene ut under
    kMax = Math.max(kMax, clamp((1 - r0 / Math.max(v, 1e-3)) / kI, 0, 1));
    if (left > 0.05) eMax = Math.max(eMax, clamp((r0 - v) / (r0 * 0.55), 0, 1));
    return d * v;
  };
  const vf = axis(A.f, sk.flip, TAU, AIR_IF, fk, 'tf', offF), vs = axis(A.s, sk.spin, Math.PI, AIR_IS, st2, 'ts', 1);
  // Kroppen bruker en liten stund på å trekke seg sammen og åpne seg, så farten glir mellom de to
  const k = 1 - Math.exp(-(late ? 30 : 16) * dt);
  A.vf = lerp(A.vf, vf, k); A.vs = lerp(A.vs, vs, k);
  A.tuck = lerp(A.tuck, Math.max(kMax, tuckKey ? 1 : 0), 1 - Math.exp(-10 * dt));
  A.ext = lerp(A.ext || 0, tuckKey ? 0 : eMax, 1 - Math.exp(-8 * dt));
  sk.flipV = A.vf; sk.spinV = A.vs; sk.flipTgt = sk.spinTgt = null;
}
