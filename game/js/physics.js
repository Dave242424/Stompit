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
// Retningen trikset har (A.f og A.s) i samme mål som før: salto og skru i åpen fart
const AIR_FLIP = 2.4, AIR_SPIN = 3.4;
// Med hjelp: når du kan starte trikset (win, sekunder etter satsen)
const AIR_HELP = { easy: { win: 99 }, mid: { win: 0.5 } };
const airHelp = () => AIR_HELP[trickMode] || AIR_HELP.easy;
// På bakken: trikseknappene lader satsen. Med tohåndsstyring er det piltastene (de gjør ikke noe annet). Med klassisk styring
// er det S/W/A/D mens du lader med Space. Uten Space er de brems, hukk og sving: en sving rett før kanten blir ikke en skru.
function setStep(dt, I, steer) {
  if (!gearOf().tricks) { sk.setF = sk.setS = 0; return; }
  let fk = 0, st = 0;
  if (I.th) { fk = I.rf; st = I.rs; }
  else if (sk.loadOn) { fk = (I.brake ? 1 : 0) - (I.tuck ? 1 : 0); st = steer; }
  const k = dt / 0.26;
  sk.setF = fk ? clamp((sk.setF || 0) + fk * k, -1, 1) : stepTo(sk.setF || 0, 0, dt * 5);
  sk.setS = st ? clamp((sk.setS || 0) + st * k, -1, 1) : stepTo(sk.setS || 0, 0, dt * 5);
}
// I det du letter: satsen blir rotasjonsmomentet. Et kort trykk gir en liten sats, et holdt trykk full, og spensten
// du har ladet (pop) gir litt ekstra. En dump på noen centimeter er ingen sats.
function airStart(load = 0) {
  const sF = sk.setF || 0, sS = sk.setS || 0;
  // popF: uten hjelp skrur og salter du 10 % saktere uten ladet pop og 10 % fortere med fullt
  const A = sk.airL = { f: 0, s: 0, vf: 0, vs: 0, tf: null, ts: null, tuck: 0, set: 0, hint: false, pop: 1 + 0.25 * load, popF: 0.9 + 0.2 * load, ns: 0, nf: 0, n0: 0, nfW: 0, vRel: 0, hs: 0, hf: 0, hs0: 0, hf0: 0, sHeld: 0, fHeld: 0, setS: 0, setF: 0 };
  // En liten dump rett før hoppkanten bruker ikke opp satsen: den står til du letter ordentlig
  if (!gearOf().tricks || sk.akja || (Math.abs(sF) < 0.15 && Math.abs(sS) < 0.15) || airLeft() < 0.3) return;
  sk.setF = sk.setS = 0;
  const S = trickSens() * (gearOf().spin || 1), pop = 1 + 0.25 * load, amt = x => Math.abs(x) < 0.15 ? 0 : Math.sign(x) * (0.5 + 0.5 * Math.abs(x)) * pop;
  A.f = amt(sF) * AIR_FLIP * S; A.s = amt(sS) * AIR_SPIN * S; A.set = Math.max(Math.abs(amt(sF)), Math.abs(amt(sS)));
  sk.firstRot = Math.abs(sF) >= Math.abs(sS) ? 'flip' : 'spin';
  // Med hjelp: satsen er trikset du har ladet. Et kort trykk er 180 (eller én salto), et lengre hold 360. Skruen er i gang
  // fra kanten i rolig fart (fortere med et ladet pop), og holder du A/D videre i lufta, skrur du videre derfra.
  if (trickMode !== 'real') {
    A.ns = Math.abs(sS) >= 0.15 ? Math.sign(sS) * (Math.abs(sS) > 0.75 ? 2 : 1) : 0; A.n0 = Math.abs(A.ns); A.nf = Math.abs(sF) >= 0.15 ? Math.sign(sF) : 0; A.nfW = Math.abs(A.nf);
    A.vf = 0; A.vs = A.ns ? Math.sign(A.ns) * ROT.sMin * Math.min(1, S) * pop : 0; A.vRel = Math.abs(A.vs);
  } else {
    // Uten hjelp: satsen kaster rotasjonen i gang fra kanten i åpen fart, som om du allerede hadde holdt tasten et
    // øyeblikk. Holder du tasten videre i lufta, fortsetter den derfra. Slipper du, stopper kroppen.
    const pF = A.popF, sd = Math.abs(sS) >= 0.15 ? Math.sign(sS) : 0, fd = Math.abs(sF) >= 0.15 ? Math.sign(sF) : 0;
    A.setS = sd; A.setF = fd; A.hs0 = sd ? ROT_F.up : 0; A.hf0 = fd ? ROT_F.up : 0;
    A.vs = sd * ROT_F.sOpen * S * pF * (0.6 + 0.4 * Math.abs(sS)); A.vf = fd * ROT_F.fOpen * S * pF * (0.6 + 0.4 * Math.abs(sF));
    A.s = sd * AIR_SPIN * S; A.f = fd * AIR_FLIP * S;
  }
}
/* ---------- Uten hjelp: hold for å rotere, slipp for å stoppe ---------- */
// Skru (A/D): så lenge du holder tasten, vrir kroppen seg rundt. Den kommer opp i åpen fart (250 grader i sekundet) på
// under et femtedels sekund, og holder du videre, trekker den seg sammen og går fortere, opp mot 630 grader i sekundet
// etter 0,85 s (det proffene gjør i en 1080 på et slopestyle-hopp). Et ladet pop gir 10 % mer, ingen lading 10 % mindre,
// og et grep (sammentrukket) 12 % mer. Slipper du, åpner kroppen seg og bremser rotasjonen: fra full fart glir den rundt
// 85 grader til, fra åpen fart 15. Ingen autopilot: der kroppen stopper, lander du. Mot rotasjonen (den andre tasten)
// bremser du fortere, og først når kroppen står stille, kan du skru den andre veien.
// Salto (W/S): det samme, 230 grader i sekundet åpen og 400 sammentrukket. Slipper du, stopper saltoen etter rundt 50 grader.
// Skråskru (S eller W sammen med A/D): saltoen går i takt med skruen (55 % av farten), så en cork 720 er én gang rundt
// på skrå mens du skrur to. Slipper du salto-tasten, stopper skråstillingen som en salto.
const ROT_F = { sOpen: 4.4, sTuck: 11, fOpen: 4.0, fTuck: 7.0, up: 0.18, pro0: 0.35, pro1: 0.85, acc: 30, sStop: 40, fStop: 30, check: 1.7, corkK: 0.55, grab: 1.12 };
function airRotFree(dt, fk, st2, A, S, tuckKey) {
  const pF = A.popF || 1, gk = tuckKey ? ROT_F.grab : 1;
  // Hvor fort kroppen går etter hvor lenge tasten er holdt: åpen fart med en gang, sammentrukket og raskere etter hvert
  const speed = (h, open, tuck) => (h < ROT_F.pro0 ? open * smooth(0, ROT_F.up, h) : lerp(open, tuck, smooth(ROT_F.pro0, ROT_F.pro1, h))) * S * pF * gk;
  // Én akse: hold med rotasjonen for å gå fortere, slipp for å bremse, mot rotasjonen for å bremse hardt
  const axis = (key, v, held, h, h0, open, tuck, stop, rate) => {
    const d = Math.sign(key);
    if (d && (Math.abs(v) < 0.3 || Math.sign(v) === d)) {
      if (held !== d) { held = d; h = h0; } else h += dt;
      const tg = d * (rate != null ? rate : speed(h, open, tuck));
      // Opp i fart går det fort (kroppen kaster seg rundt), ned i fart (åpner seg) går det som når du slipper
      v = Math.abs(tg) >= Math.abs(v) ? stepTo(v, tg, ROT_F.acc * dt) : stepTo(v, tg, stop * dt);
    } else { held = 0; h = 0; v = stepTo(v, 0, stop * (d ? ROT_F.check : 1) * dt); }
    return [v, held, h];
  };
  const sd = Math.sign(st2), fd = Math.sign(fk);
  [A.vs, A.sHeld, A.hs] = axis(sd, A.vs || 0, A.sHeld, A.hs, A.hs0 || 0, ROT_F.sOpen, ROT_F.sTuck, ROT_F.sStop, null);
  if (A.sHeld) A.hs0 = 0;
  // Skråskru: med skruen i gang går saltoen (skråstillingen) i takt med den
  airTrickMode(fd, Math.abs(A.vs) > 0.3 ? Math.sign(A.vs) : sd);
  const corkR = sk.off && Math.abs(A.vs) > 0.3 ? Math.max(2.0, ROT_F.corkK * Math.abs(A.vs)) : null;
  [A.vf, A.fHeld, A.hf] = axis(fd, A.vf || 0, A.fHeld, A.hf, A.hf0 || 0, ROT_F.fOpen, ROT_F.fTuck, ROT_F.fStop, corkR);
  if (A.fHeld) A.hf0 = 0;
  // Samme form som med hjelp for resten av koden: retningen trikset har
  A.s = Math.abs(A.vs) > 0.3 ? Math.sign(A.vs) * AIR_SPIN * S : A.sHeld ? A.sHeld * AIR_SPIN * S : 0;
  A.f = Math.abs(A.vf) > 0.3 ? Math.sign(A.vf) * AIR_FLIP * S : A.fHeld ? A.fHeld * AIR_FLIP * S : 0;
  if ((fd || sd) && !sk.firstRot) sk.firstRot = fd && !sd ? 'flip' : 'spin';
  // Kroppsformen: sammentrukket når du har holdt en stund, strak med armene ut mens den bremser
  const holdK = Math.max(A.sHeld ? smooth(0.15, ROT_F.pro1, A.hs) : 0, A.fHeld ? smooth(0.15, ROT_F.pro1, A.hf) : 0);
  const brake = (!A.sHeld && Math.abs(A.vs) > 0.4) || (!A.fHeld && Math.abs(A.vf) > 0.4);
  A.tuck = lerp(A.tuck || 0, Math.max(holdK, tuckKey ? 1 : 0), 1 - Math.exp(-10 * dt));
  A.ext = lerp(A.ext || 0, brake ? 0.9 : 0, 1 - Math.exp(-10 * dt));
  sk.flipV = A.vf; sk.spinV = A.vs; sk.flipTgt = sk.spinTgt = null;
}
/* ---------- Med hjelp: hold for å skru, slipp så fullfører kroppen ---------- */
// Skru (A/D): kroppen skrur så lenge du holder tasten, som når du vrir skuldrene rundt i lufta. Den kommer opp i rolig, åpen
// fart (300 grader i sekundet) på et knapt kvart sekund. Holder du lenger enn 0,4 s, trekker den seg sammen og skrur fortere
// og fortere, opp mot proffart (630 grader i sekundet) etter 0,85 s: 900 får du ved å holde det meste av lufta på
// proffhoppet, 1080 med ladet pop (opptil 25 % raskere skru, også i toppfart), 1440 på big air-hoppet. Slipper du, ser kroppen
// hvor den ville glidd av seg selv. Er det under
// 57 grader, stopper den der (høyst så langt at landingen fortsatt er ren), så et kort trykk bare vrir skiene litt, og du lander
// i en ny retning. Ellers fullfører den til nærmeste halve runde og glir inn før landingen. Satsen på bakken (Space + A/D)
// setter skruen i gang fra kanten og gir minst 180 (360 med et langt hold).
// Salto (W/S): én salto med en gang, og én til for hver 0,3 s du holder. Slipper du, roterer kroppen akkurat dit med jevn fart
// fordelt over lufttida, og er ferdig litt før landingen.
// Skråskruer (cork, bio, rodeo, misty): korkene følger skruen. Høyst én gang opp ned for hver 450 grader skru, så en cork 720
// har én og en dobbel cork trenger minst 900. Hold salto-tasten minst 0,3 s for en dobbel. Skråstillingen går i takt med skruen
// og er ferdig litt før den.
// Ekte skikjørere er ferdige i god tid: de siste tidelene åpner kroppen seg og ser ned mot landingen. Jo større hopp, jo
// tidligere er kroppen ferdig (margin + land ganger hvor stort hoppet er).
const ROT = { fStep: 0.3, sMin: 5.2, sMax: 11, fMin: 5, fMax: 7.5, margin: 0.14, land: 0.12, sNat: 6, fNat: 5, ease: 60, up: 0.22, pro0: 0.4, pro1: 0.85, corkK: 0.55, stop: 22, coast: 16, commit: 1.0, perCork: 2.5 * Math.PI };
// Hvor langt en liten vridning kan gå og fortsatt gi en ren landing (se landTrick): 24 grader med full hjelp
const spinKeep = () => (0.3 + 0.2 * trickE()) * 0.85;
function airRotHelp(dt, fk, st2, A, S, H, tl, late) {
  const T = Math.max(0.05, tl - ROT.margin - ROT.land * smooth(0.6, 2.2, sk.air + tl)), can = !late && tl > 0.3;
  const sMax = ROT.sMax * S, fMax = ROT.fMax * S * (sk.off ? 0.8 : 1), sK = Math.min(1, S), sLo = Math.min(ROT.sMin * sK, sMax);
  // Salto: n er antall hele salti med fortegn for retningen. Bare i vinduet etter satsen (med full hjelp når som helst).
  if (!fk || !can || sk.air >= H.win) A.hfOn = false;
  else if (!(A.nf && Math.sign(A.nf) !== Math.sign(fk))) {
    if (!A.hfOn) { A.hfOn = true; A.hf = Math.abs(A.nf || 0) * ROT.fStep; } else A.hf += dt;
    const want = 1 + Math.floor(A.hf / ROT.fStep), reach = Math.abs(sk.flip) + fMax * T;
    let n = Math.abs(A.nf || 0);
    // I en skråskru går korken i takt med skruen, så det er skruen som avgjør hvor mange som rekkes (se under)
    while (n < want && (sk.off || (n + 1) * TAU <= reach + TAU * 0.12)) n++;
    A.nf = Math.sign(fk) * n; A.nfW = Math.max(A.nfW || 0, n);
  }
  // Skru: holder du tasten, skrur kroppen fritt (A.free er retningen). Mot skruen du allerede har, skjer ingenting.
  const sd = Math.sign(st2), against = !!st2 && ((A.ns && Math.sign(A.ns) !== sd) || (Math.abs(A.vs || 0) > 1 && Math.sign(A.vs) !== sd));
  const hold = !!st2 && can && !against && (!!A.free || sk.air < H.win);
  if (hold) {
    if (!A.free) { A.free = sd; A.hs = 0; A.ns = 0; A.keep = null; } else A.hs += dt;
    const h = A.hs, vH = (h < ROT.pro0 ? sLo * smooth(0, ROT.up, h) : lerp(sLo, sMax, smooth(ROT.pro0, ROT.pro1, h))) * (A.pop || 1);
    A.vsT = sd * Math.min(sMax * (A.pop || 1), Math.max(vH, Math.abs(A.vs || 0)));
  } else if (A.free) {
    // Sluppet: hvor ville kroppen glidd av seg selv (ROT.coast, rausere enn bremsen uten hjelp)? Under 57 grader blir det en
    // liten vridning, ellers nærmeste halve runde (aldri lenger enn kroppen rekker i farten den har, og ferdig litt før landingen)
    const d = A.free, a = Math.abs(sk.spin), v = Math.abs(A.vs || 0), p = Math.min(a + v * v / (2 * ROT.coast), a + v * T);
    let k = p < ROT.commit ? 0 : Math.max(1, Math.round(p / Math.PI));
    if (k && sk.off) k = Math.max(k, 2);
    k = Math.max(k, A.n0 || 0);
    A.free = 0; A.vRel = v;
    if (k) { A.ns = d * k; A.keep = null; } else { A.ns = 0; A.keep = d * Math.min(p, spinKeep()); }
  }
  // En sats som ikke rekkes (lite hopp) blir så mye som rekkes
  const fit = (nk, per, vmax, cur) => { const n = Math.abs(A[nk] || 0); if (!n) return; const m = Math.max(Math.ceil(Math.abs(cur) / per - 0.05), Math.min(n, Math.floor((Math.abs(cur) + vmax * T) / per + 0.12))); A[nk] = Math.sign(A[nk]) * m; };
  if (sk.air < 0.05 || late) { if (!A.free) fit('ns', Math.PI, sMax, sk.spin); fit('nf', TAU, fMax, sk.flip); }
  // Skråskru: høyst én kork for hver 450 grader skru. Det er skruen når den er bestemt, eller (mens du holder) så langt den
  // kommer det neste drøye tredelssekundet. Og aldri flere enn kroppen rekker å vri seg gjennom før landingen.
  const spinTo = A.free ? Math.abs(sk.spin) + (A.vs || 0) ** 2 / (2 * ROT.coast) : Math.abs(A.ns || 0) * Math.PI;
  const spinCap = A.free ? Math.abs(sk.spin) + Math.abs(A.vs || 0) * Math.min(T, 0.35) : spinTo;
  if (sk.off && A.nf) { const cap = Math.max(1, Math.min(Math.floor(spinCap / ROT.perCork + 1e-6), Math.floor((Math.abs(sk.flip) + fMax * 1.6 * T) / TAU + 0.05))); A.nf = Math.sign(A.nf) * Math.max(Math.ceil(Math.abs(sk.flip) / TAU - 0.05), Math.min(A.nfW || 1, cap)); }
  if ((fk || st2) && !sk.firstRot) sk.firstRot = fk && !st2 ? 'flip' : 'spin';
  // Samme form som før for resten av koden: retningen på trikset, og satsen som om du holdt knappen
  const sDir = A.free || (A.ns ? Math.sign(A.ns) : 0);
  A.s = sDir ? sDir * AIR_SPIN * S : 0; A.f = A.nf ? Math.sign(A.nf) * AIR_FLIP * S : 0;
  airTrickMode(A.nf ? Math.sign(A.nf) : 0, sDir);
  // Farten mot et mål: resten av veien delt på tida som er igjen, innenfor min og max, og myk inn mot slutten. Er målet bak
  // deg (litt for langt), vrir kroppen seg rolig tilbake.
  const drive = (goal, cur, vmin, vmax) => {
    const left = goal - cur, L = Math.abs(left);
    if (L <= 0.003) return 0;
    let v = clamp(L / T, vmin, vmax);
    v = Math.min(v, Math.sqrt(2 * ROT.ease * L) + 0.6, L / dt);
    return Math.sign(left) * v;
  };
  let vs = 0, goal = null;
  if (A.free) vs = A.vsT;
  else if (A.ns) {
    goal = A.ns * Math.PI;
    // Etter et raskt hold holder kroppen mye av farten videre inn mot landingen
    vs = drive(goal, sk.spin, Math.max(sLo, Math.min(sMax, (A.vRel || 0) * 0.8)), sMax * (A.pop || 1));
    if (vs * A.ns < 0) vs = Math.sign(vs) * Math.min(Math.abs(vs), 3);
  } else if (A.keep != null) {
    // Liten vridning: kroppen bremser av seg selv og blir stående der
    goal = A.keep; const left = goal - sk.spin;
    vs = Math.abs(left) <= 0.003 ? 0 : Math.sign(left) * Math.min(Math.sqrt(2 * ROT.stop * Math.abs(left)), Math.abs(left) / dt);
  }
  // Salto: i takt med skruen når det er en skråskru, ellers egen fart mot målet
  let vf = drive((A.nf || 0) * TAU, sk.flip, Math.min(ROT.fMin * sK, fMax), fMax);
  // Mens du holder skruen, går korken litt over halvparten så fort som skruen (én kork på en 720), og fortere når du har holdt
  // salto-tasten lenge nok til en dobbel (to korker på en 1080). Når skruen er bestemt, går
  // resten av korken i takt med resten av skruen, så begge er ferdige sammen (korken litt før).
  if (sk.off && A.nf && Math.abs(A.vs || 0) > 1) {
    const fLeft = (A.nf * TAU - sk.flip) * Math.sign(A.nf), sLeft = Math.max(0.08, spinTo - 0.35 - Math.abs(sk.spin));
    const r = A.free ? ROT.corkK * ((A.nfW || 1) > 1 ? 1.4 : 1) : fLeft / sLeft;
    vf = fLeft > 0.003 ? Math.sign(A.nf) * Math.min(fMax * 1.6, fLeft / dt, r * Math.abs(A.vs)) : 0;
  }
  if (!A.nf) vf = 0;
  const k = 1 - Math.exp(-14 * dt);
  A.vs = lerp(A.vs || 0, vs, k); A.vf = lerp(A.vf || 0, vf, k);
  // Ingen overskyting: aldri forbi målet
  if (goal != null) { const left = goal - sk.spin; if (Math.abs(A.vs) * dt > Math.abs(left)) A.vs = left / dt; }
  if (A.nf) { const left = (A.nf * TAU - sk.flip) * Math.sign(A.nf); if (Math.abs(A.vf) * dt > Math.max(0, left)) A.vf = Math.sign(A.nf) * Math.max(0, left) / dt; }
  // Kroppsformen etter farten: sammentrukket når det går fort, strak med armene ut når det går rolig
  const rs = Math.abs(A.vs) / (ROT.sNat * S), rf = Math.abs(A.vf) / (ROT.fNat * S), r = Math.max(sDir ? rs : 0, A.nf ? rf : 0);
  const rot = (sDir || A.nf) && (Math.abs(A.vs) > 0.3 || Math.abs(A.vf) > 0.3);
  A.tuck = lerp(A.tuck || 0, rot ? clamp((r - 0.85) / 0.8, 0, 1) : 0, 1 - Math.exp(-10 * dt));
  A.ext = lerp(A.ext || 0, rot ? clamp((0.75 - r) / 0.4, 0, 1) : 0, 1 - Math.exp(-8 * dt));
  sk.flipV = A.vf; sk.spinV = A.vs; sk.flipTgt = sk.spinTgt = null;
}
// fk/st2: trikseknappene nå (salto bak +1 / fram -1, skru venstre +1 / høyre -1). tuckKey: holder et grep.
function airRot(dt, fk, st2, tuckKey) {
  const A = sk.airL || (sk.airL = { f: 0, s: 0, vf: 0, vs: 0, tf: null, ts: null, tuck: 0, set: 0, hint: false, popF: 1 });
  const S = trickSens() * (gearOf().spin || 1);
  if (trickMode === 'real') { airRotFree(dt, fk, st2, A, S, tuckKey); return; }
  const tl = airLeft();
  airRotHelp(dt, fk, st2, A, S, airHelp(), tl, tl < 0.28);
}
