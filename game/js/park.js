/* ================= Terrengpark ================= */
// Elementene ligger langs en retning (dx, dz) nedover bakken. Lokalt: u langs elementet fra start, v på tvers.
const PARK_TYPES = {
  kickS: { name: 'Small kicker', cost: 0.15e6, len: 7, w: 5, h: 1.5, kind: 'kick', value: 80, desc: 'A small jump to learn to fly. Soft lip and short air.' },
  kickM: { name: 'Medium kicker', cost: 0.3e6, len: 11, w: 6, h: 2.6, kind: 'kick', value: 180, desc: 'Enough air for a backflip if you have speed.' },
  kickL: { name: 'Big kicker', cost: 0.6e6, len: 16, w: 7, h: 4.2, kind: 'kick', value: 320, desc: 'Big air: double backflip and 720 for the brave.' },
  // Proffhopp i slopestyle-løypene: kort og bratt hoppkant (32°), bord på 15–20 m ved farten løypa er regnet for. Ikke i byggemenyen.
  kickP: { name: 'Pro jump', cost: 0, len: 12, w: 8, h: 3.6, kind: 'kick', hidden: true, value: 380, desc: 'A competition-size slopestyle jump with a long table, a rounded knuckle and a steep landing.' },
  bigair: { name: 'Big air jump', cost: 2.5e6, len: 26, w: 10, h: 7.2, kind: 'kick', value: 450, desc: 'A giant jump for big air contests. Needs a long run-in and a steep landing.' },
  rail: { name: 'Flat rail', cost: 0.2e6, len: 12, w: 0.3, h: 0.6, kind: 'rail', look: 'rail', col: 'black', value: 140, desc: 'A round steel rail on a skirted frame. Come in straight for a 50-50, turning for a slide. Space hops on the rail, and near the end it pops you off.' },
  flatbar: { name: 'Flat bar', cost: 0.2e6, len: 10, w: 0.34, h: 0.5, kind: 'rail', prof: 'flat', look: 'rail', head: 'square', col: 'yellow', value: 130, desc: 'A square steel bar, a little wider than a round rail. A good first rail.' },
  donkey: { name: 'Double-barrel rail', cost: 0.26e6, len: 11, w: 0.42, h: 0.6, kind: 'rail', prof: 'flat', look: 'rail', head: 'double', col: 'red', value: 150, desc: 'Two round tubes side by side. Wide enough to lock into a slide.' },
  box: { name: 'Box', cost: 0.18e6, len: 8, w: 0.9, h: 0.45, kind: 'rail', prof: 'flat', look: 'box', col: 'blue', value: 110, desc: 'A wide, low box with a plastic top that’s easy to hit. Press on it with Shift + W or S.' },
  rainbow: { name: 'Rainbow rail', cost: 0.32e6, len: 10, w: 0.3, h: 0.5, arc: 1.1, kind: 'rail', prof: 'arc', look: 'rail', col: 'red', value: 210, desc: 'The rail runs in an arc: up, over the top and down again.' },
  kink: { name: 'Flat-down rail', cost: 0.36e6, len: 14, w: 0.3, h: 0.6, kind: 'rail', prof: 'kink', look: 'rail', head: 'square', col: 'blue', ramp: true, value: 230, desc: 'Up a snow lip, flat and then steep down. Keep your balance through the kink.' },
  downrail: { name: 'Down rail', cost: 0.3e6, len: 10, w: 0.3, h: 1.05, h1: 0.45, drop: 0.9, kind: 'rail', prof: 'down', look: 'rail', col: 'black', ramp: true, value: 220, desc: 'Up a small snow lip and down a steep rail.' },
  dfd: { name: 'Down-flat-down rail', cost: 0.42e6, len: 15, w: 0.3, h: 1.1, kind: 'rail', prof: 'dfd', look: 'rail', col: 'orange', ramp: true, value: 280, desc: 'Down, flat and down again: two kinks to ride through.' },
  uprail: { name: 'Up rail', cost: 0.32e6, len: 8, w: 0.3, h: 0.35, rise: 0.8, kind: 'rail', prof: 'up', look: 'rail', col: 'green', value: 240, desc: 'The rail climbs as you slide. Bring speed.' },
  aframe: { name: 'A-frame box', cost: 0.4e6, len: 13, w: 0.8, h: 1.0, kind: 'rail', prof: 'ufd', look: 'box', col: 'pink', value: 260, desc: 'Up, flat across the top and down the other side.' },
  tube: { name: 'Tube', cost: 0.22e6, len: 9, w: 0.6, h: 0.62, r: 0.28, kind: 'rail', prof: 'flat', look: 'tube', stripe: 'blue', value: 150, desc: 'A thick black plastic pipe on low stands. Round and slippery, good for presses.' },
  tubedown: { name: 'Down tube', cost: 0.3e6, len: 9, w: 0.6, h: 1.05, h1: 0.6, drop: 0.85, r: 0.28, kind: 'rail', prof: 'down', look: 'tube', stripe: 'yellow', ramp: true, value: 210, desc: 'A black pipe going down from a snow lip.' },
  tuberainbow: { name: 'Rainbow tube', cost: 0.34e6, len: 10, w: 0.6, h: 0.5, arc: 0.9, r: 0.2, kind: 'rail', prof: 'arc', look: 'tube', stripe: 'yellow', value: 230, desc: 'A black pipe bent into an arc.' },
  cannon: { name: 'Cannon tube', cost: 0.34e6, len: 6.5, w: 0.6, h: 0.42, rise: 1.0, r: 0.2, kind: 'rail', prof: 'up', look: 'tube', stripe: 'blue', value: 250, desc: 'A pipe pointing up out of the snow like a cannon. Slide up it and launch off the end.' },
  log: { name: 'Log jib', cost: 0.12e6, len: 7, w: 0.45, h: 0.42, kind: 'rail', prof: 'flat', look: 'log', value: 120, desc: 'A real tree trunk, rough and natural.' },
  // Boks med knekk opp i enden: flat over det meste, så bøyer den oppover og kaster deg opp i lufta (skru av enden)
  kinkbox: { name: 'Kink-up box', cost: 0.36e6, len: 12, w: 0.9, h: 0.5, rise: 0.6, kind: 'rail', prof: 'fu', look: 'box', col: 'teal', value: 270, desc: 'A long box that kinks up at the end and throws you into the air. Spin off the kink.' },
  downbox: { name: 'Down box', cost: 0.28e6, len: 9, w: 0.9, h: 0.95, h1: 0.35, drop: 0.8, kind: 'rail', prof: 'down', look: 'box', col: 'green', ramp: true, value: 170, desc: 'A wide box going down. The step up from the flat box.' },
  stairs: { name: 'Stair rail', cost: 0.5e6, len: 10, w: 0.3, h: 1.0, h1: 0.5, drop: 1.6, kind: 'rail', prof: 'down', look: 'stairs', ramp: true, value: 300, desc: 'A handrail down a snow-covered stair set, like in the city.' },
  pad: { name: 'Butter pad', cost: 0.16e6, len: 9, w: 3.4, h: 0.32, kind: 'pad', col: 'blue', value: 100, desc: 'A low, wide platform for presses and butters (Shift + W or S). Tricks on it count extra.' },
  pipe: { name: 'Halfpipe', cost: 3e6, len: 90, w: 17, h: 4.6, kind: 'pipe', value: 500, desc: 'Ride from wall to wall and do tricks over the lip. Needs a gentle slope.' },
  // Kul på tvers av løypa (Rollercoaster på Stomp Mountain). Står ikke i byggemenyen.
  roller: { name: 'Roller', cost: 0, len: 22, up: 12, w: 30, h: 1.2, kind: 'roller', hidden: true, value: 0, desc: 'A snow roller across the piste.' },
};
const PARK_TECH = { kickL: 'park', pipe: 'park', bigair: 'park', rainbow: 'park', kink: 'park', dfd: 'park', stairs: 'park', uprail: 'park', kinkbox: 'park', aframe: 'park', tuberainbow: 'park', cannon: 'park' };
const PARKS = () => (G && G.park) || [];

function parkFrame(o) {
  const T = PARK_TYPES[o.type];
  o.px = o.dz; o.pz = -o.dx; o.T = T;
  o.prof = T.kind === 'kick' ? jumpProf(o.type, o.x, o.z, o.dx, o.dz, o.vIn) : null;
  o.len = o.prof ? o.prof.len : T.len;
  o.r = o.len / 2 + T.w / 2 + (o.prof ? o.prof.vMax : 8);
  o.cx = o.x + o.dx * o.len / 2; o.cz = o.z + o.dz * o.len / 2;
}
/* ---------- Hopp: hoppkant, bord med kul og unnarenn som én enhet ---------- */
// lip: vinkelen ut av hoppkanten (mot vannrett). gap: bordet fra kanten til kulen. land: brattest vanlige unnarenn (grader).
// need: unnarennet er minst så langt fra kulen.
const JUMP_DIM = {
  kickS: { lip: 20, gap: 4, land: 30, need: 22, run: 30 }, kickM: { lip: 26, gap: 8, land: 32, need: 24, run: 45 },
  kickL: { lip: 30, gap: 13, land: 34, need: 32, run: 65 }, bigair: { lip: 32, gap: 20, land: 36, need: 44, run: 100 },
  kickP: { lip: 32, gap: 18, land: 37, need: 34, run: 80 },
};
const JP_DU = 0.5, KICK_P = 2.6;
// Et freeski-hopp, slik de bygges: en høy hoppkant med dyp, krummet overgang opp til en skarp kant og loddrette, skårne
// vegger. Bak kanten faller det bratt ned i en lav gap-bunn, og så reiser kulen seg som en tydelig, rundet topp som står
// høyt over bakken. Fra toppen av kulen stuper et bratt unnarenn ned i utkjøringen.
// Hoppkanten: høyden er typens høyde, og lengden følger av utgangsvinkelen og hellingen der den står
const kickLen = (T, D, s0) => clamp(T.h * KICK_P / (Math.tan(D.lip * DEG) + s0), T.len * 0.55, T.len * 1.25);
// Fallet bak kanten og hvor mye kulen reiser seg igjen
const kickDrop = hLip => clamp(hLip * 0.56, 0.7, 3.4), kickBump = hLip => clamp(hLip * 0.36, 0.5, 2.4);
// Hvor langt du flyr fra kanten til høyden der kulen er, med farten ut av kanten
function kickReach(D, v2, hLip) {
  const vt = Math.sqrt(v2), vx = vt * Math.cos(D.lip * DEG), vy = vt * Math.sin(D.lip * DEG), dK = kickDrop(hLip) - kickBump(hLip) + 0.3;
  return vx * (vy + Math.sqrt(vy * vy + 2 * 9.81 * dK)) / 9.81;
}
// Bordet (fra kanten til toppen av kulen): så langt at farten tar deg akkurat over kulen
// Når farten er kjent (slopestyle-løypene), står kulen på 68 % av flyturen: med 15 % for lite fart lander du på kulen, med
// riktig fart en tredjedel ned i unnarennet, og med 15 % for mye fart fortsatt i unnarennet.
const kickGap = (D, reach, known) => known ? clamp(reach * 0.68, D.gap * 0.35, Math.min(26, Math.max(D.gap, reach * 0.8))) : clamp(reach * 0.72, D.gap * 0.35, D.gap);
// Farten opp hoppkanten, meter for meter med samme friksjon og luftmotstand som skiløperen
function kickClimb(v2, ky, lk, u0 = 0) {
  for (let u = u0; u < lk; u += 1) { const ya = ky(u), yb = ky(Math.min(lk, u + 1)), ds = Math.hypot(Math.min(1, lk - u), yb - ya); v2 = Math.max(1, v2 + 2 * (-9.81 * (yb - ya) / ds - 0.045 * 9.81 / ds - 0.0042 * v2) * ds); }
  return v2;
}
// Anslag for slopestyle-løypa: hoppkanten og bordet for farten v på et jevnt dekk med helling s0 (samme regning som jumpProf)
function kickPlan(type, v, s0) {
  const T = PARK_TYPES[type], D = JUMP_DIM[type], lk = kickLen(T, D, s0), tanA = Math.tan(D.lip * DEG);
  const ky = u => -s0 * u + (tanA + s0) * lk / KICK_P * Math.pow(u / lk, KICK_P), hLip = (tanA + s0) * lk / KICK_P;
  const reach = kickReach(D, kickClimb(v * v, ky, lk), hLip), gap = kickGap(D, reach, true);
  return { lk, gap, reach, hLip, need: Math.max(D.need, Math.min(48, reach * 0.4 + 14)) };
}
// Høydeprofilen langs midten (absolutt høyde) regnes ut fra terrenget der hoppet står.
// vIn: farten skiløperen har ved foten av hoppkanten, når løypa er regnet for den (slopestyle-løypa). Ellers anslås
// farten fra et vanlig tilløp, og bordet blir aldri lengre enn typen tilsier.
// Grunnflaten hoppene står på: den samme myke flaten som fysikken bruker (hT, ski.js). Med trekant-høyden (hAt) ville hver
// trekantkant i høydekartet blitt en liten knekk i hoppet, og du ville sprettet opp hoppkanten.
const jumpBase = (x, z) => typeof hT === 'function' ? hT(x, z) : hAt(x, z);
function jumpProf(type, x, z, dx, dz, vIn) {
  const T = PARK_TYPES[type], D = JUMP_DIM[type], du = JP_DU, l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  const tc = u => jumpBase(x + dx * u, z + dz * u);
  const s0 = clamp((tc(-4) - tc(4)) / 8, -0.2, 0.8), tanA = Math.tan(D.lip * DEG), y0 = tc(0), lk = kickLen(T, D, s0);
  // Hoppkanten krummer seg fra fallet i tilløpet opp til utgangsvinkelen
  const kick = u => y0 - s0 * u + (tanA + s0) * lk / KICK_P * Math.pow(u / lk, KICK_P);
  const yLip = kick(lk), hLip = yLip - tc(lk);
  // Farten ut av kanten: kjent fart ved foten av kanten, eller et vanlig tilløp kjørt meter for meter
  let v2 = vIn ? vIn * vIn : 9;
  if (!vIn) for (let u = -D.run; u < 0; u += 1) { const ya = tc(u), yb = tc(u + 1), ds = Math.hypot(1, yb - ya); v2 = Math.max(1, v2 + 2 * (-9.81 * (yb - ya) / ds - 0.045 * 9.81 / ds - 0.0042 * v2) * ds); }
  v2 = kickClimb(v2, kick, lk);
  const reach = kickReach(D, v2, hLip);
  // Vanlig fart lander rett etter kulen. Mer fart lander lenger ned i unnarennet.
  const gap = kickGap(D, reach, !!vIn), uk = lk + gap, rk = Math.max(2.5, T.h * 0.9);
  const Lr = vIn ? Math.max(D.need, Math.min(48, reach * 0.4 + 14)) : D.need;
  const sTab = (tc(lk) - tc(uk)) / gap, sLand = (tc(uk) - tc(uk + Lr)) / Lr;
  let drop = kickDrop(hLip), bump = kickBump(hLip), tSl = clamp(sTab - 0.12, 0.02, 0.32);
  // Veggen bak kanten og forsiden av kulen får plass på bordet: på korte bord er fallet og kulen lavere, og forsiden
  // av kulen er aldri brattere enn rundt 35 grader, så du lander på den (hardt) i stedet for å kjøre inn i en vegg
  const wl = Math.min(0.6 + drop * 0.3, gap * 0.3);
  let rUp = clamp(gap * 0.38, 2.2, 5);
  rUp = Math.min(rUp, Math.max(0.8, gap - wl - 0.4));
  bump = Math.min(bump, rUp * 0.45); drop = Math.min(drop, Math.max(0.4, (gap - rUp) * 0.6) + bump * 0.6);
  // Unnarennet: så bratt at det møter bakken igjen, aldri slakere enn 30 grader
  const yKnOf = () => yLip - drop - gap * tSl + bump;
  const landTan = () => { const hk = yKnOf() - tc(uk); return (Math.max(hk, 0.3) + sLand * Lr) / (Lr - rk / 2); };
  let tanL = landTan();
  // I slake bakker bygges gap-bunnen høyere, så kulen står høyt nok til at unnarennet blir bratt. I løypa som er formet
  // for hoppene, stuper bakken under unnarennet, så der blir det bratt av seg selv. Ellers må unnarennet være langt nok
  // til at du lander i det også med litt for mye fart, så det kan ikke være brattere enn bakken tillater.
  const minL = Math.tan((vIn ? 28 : 24) * DEG);
  if (tanL < minL) { drop = Math.min(drop, 0.7); tSl = 0; tanL = landTan(); }
  tanL = clamp(tanL, minL, Math.tan(D.land * DEG));
  tanL = Math.min(Math.max(tanL, sLand + 0.15), Math.tan(42 * DEG));
  const yKn = yKnOf(), floor = u => yLip - drop - (u - lk) * tSl;
  const Y = [], G = [], maxU = uk + Lr * 2.5;
  let ue = maxU;
  for (let i = 0; ; i++) {
    const u = i * du, g = tc(u); let y;
    if (u <= lk) y = Math.max(kick(u), g);
    else if (u <= uk) {
      // Bratt vegg ned fra kanten, gap-bunnen, og kulen som reiser seg til en rundet topp
      y = lerp(yLip, floor(u), smooth(lk, lk + wl, u)) + bump * smooth(Math.max(uk - rUp, lk + wl), uk, u);
    } else { const s = u - uk; y = yKn - (s < rk ? tanL * s * s / (2 * rk) : tanL * rk / 2 + tanL * (s - rk)); }
    G.push(g);
    if (u > uk && y <= g) ue = Math.min(ue, u);
    if (u >= ue) y = g;
    Y.push(Math.max(y, g));
    if (u >= ue + 8 || u >= maxU) break;
  }
  // Myk overgang nederst i unnarennet, så du ikke får et brått kne mot flata
  const H = Y.map((y, i) => y - G[i]), i0 = Math.max(0, Math.floor((ue - 10) / du)), i1 = H.length - 1;
  for (let pass = 0; pass < 3; pass++) { const c = H.slice(); for (let i = i0; i <= i1; i++) { let a = 0, m = 0; for (let k = -4; k <= 4; k++) { const j = clamp(i + k, 0, i1); a += c[j]; m++; } H[i] = Math.min(c[i] + 0.15, a / m); } }
  H[i1] = 0;
  let hMax = 0; for (const h of H) hMax = Math.max(hMax, h);
  const prof = { du, n: H.length, H: Float32Array.from(H), Yc: Float32Array.from(H.map((h, i) => h + G[i])), lk, uk, ue, len: (H.length - 1) * du, tanL, hMax, hLip, tSl, gap, rUp };
  // Hoppkanten er smal med loddrette, skårne snøvegger. Kulen og unnarennet er bredere med bratte kanter, og unnarennet vifter ut.
  prof.half0 = T.w * 0.34; prof.half1 = T.w / 2 + 1.2; prof.bank0 = 6; prof.bank1 = 1.25; prof.fan = 0.11;
  prof.vMax = prof.half1 + prof.fan * Math.max(0, prof.len - uk) + hMax / prof.bank1 + 1;
  return prof;
}
// Høyde (absolutt) og stigning langs midten av hoppet
function jumpY(P, u) {
  const f = clamp(u / P.du, 0, P.n - 1.0001), i = Math.floor(f), t = f - i;
  return { y: lerp(P.Yc[i], P.Yc[i + 1], t), dy: (P.Yc[i + 1] - P.Yc[i]) / P.du };
}
const dsmooth = (a, b, v) => { const t = (v - a) / (b - a); return t <= 0 || t >= 1 ? 0 : 6 * t * (1 - t) / (b - a); };
// Høyde over terrenget fra ett element i punktet (x, z). Med out fylles også stigningen (gx, gz).
function parkHOne(o, x, z, out) {
  const T = o.T, wx = x - o.x, wz = z - o.z, u = wx * o.dx + wz * o.dz, v = wx * o.px + wz * o.pz, av = Math.abs(v), sv = v < 0 ? -1 : 1;
  let h = 0, du = 0, dv = 0;
  if (T.kind === 'kick') {
    // Toppen er vannrett på tvers, med skrå snøkanter på sidene. Stigningen regnes for hele flaten og trekkes fra terrengets.
    const P = o.prof;
    if (P && u >= 0 && u <= P.len && av < P.vMax) {
      // Bak kanten blir bordet bredere over noen meter, med skrå sider: ingen vegg rett ved siden av hoppkanten
      const J = jumpY(P, u), kick = u <= P.lk, tw = kick ? 0 : smooth(P.lk, P.lk + 8, u);
      const half = kick ? P.half0 : lerp(P.half0, P.half1 + (P.fan || 0) * Math.max(0, u - P.uk), tw), bank = kick ? P.bank0 : lerp(P.bank0, P.bank1, smooth(P.lk, P.lk + 1.2, u));
      const side = Math.max(0, av - half) * bank, g = jumpBase(x, z);
      h = J.y - side - g;
      if (h > 0) {
        // Stigningen: hoppets egen minus grunnflatens, regnet som fysikken regner (nS i ski.js), så normalen stemmer med høyden
        if (out) { const e = 1.5, tgx = (jumpBase(x + e, z) - jumpBase(x - e, z)) / (2 * e), tgz = (jumpBase(x, z + e) - jumpBase(x, z - e)) / (2 * e), su = J.dy, sv2 = av > half ? -bank * sv : 0;
          out.gx = su * o.dx + sv2 * o.px - tgx; out.gz = su * o.dz + sv2 * o.pz - tgz; out.o = o; }
        return h;
      }
      h = 0;
    }
    if (out) { out.gx = 0; out.gz = 0; out.o = o; }
    return 0;
  } else if (T.kind === 'rail' && T.ramp) {
    // Snørampe som tar deg opp til starten av railen
    if (u >= -3.6 && u <= 0.15 && av < 0.95) {
      if (o.rampTop == null) o.rampTop = railTop(o, 0) - (o.lift || 0) - hAt(o.x, o.z) - 0.18;
      const top = Math.max(0.2, o.rampTop), k = clamp((u + 3.6) / 3.45, 0, 1), sd = 1 - smooth(0.6, 0.95, av);
      h = top * k * sd; du = top / 3.45 * sd * (u < -0.15 ? 1 : 0); dv = -top * k * dsmooth(0.6, 0.95, av) * sv;
    }
  } else if (T.kind === 'pad') {
    // Lav plattform med korte ramper i hver ende og skrå sider
    const half = T.w / 2;
    if (u >= -0.9 && u <= T.len + 0.9 && av < half + 0.4) {
      const a = smooth(-0.9, 0.4, u) * smooth(T.len + 0.9, T.len - 0.4, u), b = 1 - smooth(half, half + 0.4, av);
      h = T.h * a * b; du = T.h * b * (dsmooth(-0.9, 0.4, u) * smooth(T.len + 0.9, T.len - 0.4, u) + smooth(-0.9, 0.4, u) * dsmooth(T.len + 0.9, T.len - 0.4, u)); dv = -T.h * a * dsmooth(half, half + 0.4, av) * sv;
    }
  } else if (T.kind === 'roller') {
    // Som i skicross: jevn oppkjøring (krummer oppover), en knekk på toppen der du letter i fart, og en bakside som flater ut.
    // Stigningen på toppen er 1,5·h/up = 0,15 opp og 1,5·h/(len − up) = 0,18 ned.
    const half = T.w / 2, Lu = T.up, Ld = T.len - T.up;
    if (u > 0 && u < T.len && av < half + 3) {
      const b = 1 - smooth(half - 2, half + 3, av), db = -dsmooth(half - 2, half + 3, av) * sv;
      let f, df;
      if (u <= Lu) { const t = u / Lu; f = t * Math.sqrt(t); df = 1.5 * Math.sqrt(t) / Lu; }
      else { const t = 1 - (u - Lu) / Ld; f = t * Math.sqrt(t); df = -1.5 * Math.sqrt(t) / Ld; }
      h = T.h * f * b; du = T.h * df * b; dv = T.h * f * db;
    }
  } else if (T.kind === 'pipe') {
    const flat = 2.5, half = T.w / 2;
    if (u >= -2 && u <= T.len + 2 && av < half + 4) {
      let w = 0, dw = 0;
      if (av > flat && av <= half) { const t = (av - flat) / (half - flat); w = T.h * Math.pow(t, 2.2); dw = T.h * 2.2 * Math.pow(t, 1.2) / (half - flat); }
      else if (av > half) { w = T.h * smooth(half + 4, half + 2, av); dw = T.h * dsmooth(half + 4, half + 2, av); }
      const b = smooth(-2, 8, u) * smooth(T.len + 2, T.len - 6, u);
      const db = dsmooth(-2, 8, u) * smooth(T.len + 2, T.len - 6, u) + smooth(-2, 8, u) * dsmooth(T.len + 2, T.len - 6, u);
      h = w * b; du = w * db; dv = dw * b * sv;
    }
  }
  if (out) { out.gx = du * o.dx + dv * o.px; out.gz = du * o.dz + dv * o.pz; out.o = o; }
  return h;
}
// Det høyeste elementet i punktet bestemmer høyden og stigningen
const PQ = { h: 0, gx: 0, gz: 0, o: null }, _pq = { gx: 0, gz: 0, o: null };
function parkQuery(x, z) {
  PQ.h = 0; PQ.gx = 0; PQ.gz = 0; PQ.o = null;
  for (const o of PARKS()) {
    if ((o.T.kind === 'rail' && !o.T.ramp) || Math.abs(x - o.cx) > o.r || Math.abs(z - o.cz) > o.r) continue;
    const h = parkHOne(o, x, z, _pq);
    if (h > PQ.h) { PQ.h = h; PQ.gx = _pq.gx; PQ.gz = _pq.gz; PQ.o = o; }
  }
  return PQ;
}
function parkH(x, z) {
  let h = 0;
  for (const o of PARKS()) {
    if ((o.T.kind === 'rail' && !o.T.ramp) || Math.abs(x - o.cx) > o.r || Math.abs(z - o.cz) > o.r) continue;
    h = Math.max(h, parkHOne(o, x, z));
  }
  return h;
}
// Løfter elementet over løypebåndet når det står i en løype, så det ikke forsvinner under
function onPisteAt(x, z) {
  for (const P of G.slopes) for (let k = 0; k < P.samples.length; k += 2) { const s = P.samples[k]; if (dist2d(x, z, s.x, s.z) < P.width / 2) return true; }
  return false;
}

/* ---------- Modeller ---------- */
function buildParkMesh(o) {
  const T = o.T, g = new THREE.Group(), lift = o.lift;
  if (T.kind === 'rail' || T.kind === 'pad') {
    buildJibMesh(o, g);
  } else if (T.kind === 'roller') {
    // Kulen: rutenett over løypa, tettere rundt toppen så knekken blir skarp
    const vMax = T.w / 2 + 3, us = [];
    for (let u = 0; u <= T.len + 1e-6; u += 0.6) us.push(u);
    us.push(T.up - 0.15, T.up, T.up + 0.15); us.sort((a, b) => a - b);
    const nu = us.length - 1, nv = Math.ceil(vMax * 2 / 1.2), pos = [], col = [], idx = [], uvs = [];
    for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) {
      const u = us[a], v = lerp(-vMax, vMax, b / nv), x = o.x + o.dx * u + o.px * v, z = o.z + o.dz * u + o.pz * v, h = parkHOne(o, x, z);
      pos.push(x, jumpBase(x, z) + h + lift, z); uvs.push(v * 0.5, u * 0.5);
      // Blå strek over toppen, som på hoppkantene i parken, så du ser kulen i god tid
      const sh = 0.85 + 0.03 * Math.sin(u * 1.3) * Math.sin(v * 1.7), lp = (1 - smooth(0.12, 0.42, Math.abs(u - T.up))) * (1 - smooth(T.w / 2 - 2, T.w / 2 - 0.5, Math.abs(v))) * 0.8;
      col.push(lerp(sh, 0.15, lp), lerp(sh * 1.01, 0.5, lp), lerp(sh * 1.04, 0.92, lp));
    }
    for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) { const i0 = a * (nv + 1) + b, i1 = i0 + 1, i2 = i0 + nv + 1, i3 = i2 + 1; idx.push(i0, i1, i2, i1, i3, i2); }
    const ax = pos[3] - pos[0], az = pos[5] - pos[2], i2p = (nv + 1) * 3, bx = pos[i2p] - pos[0], bz = pos[i2p + 2] - pos[2];
    if (az * bx - ax * bz < 0) for (let t = 0; t < idx.length; t += 3) { const q = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = q; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, snowParkMat()); m.renderOrder = 2; m.receiveShadow = true; g.add(m);
  } else {
    // Snøform som eget rutenett over terrenget, med farget linje ved kanten
    const pipe = T.kind === 'pipe', J = o.prof, vMax = pipe ? T.w / 2 + 4 : J.vMax;
    const us = [];
    if (pipe) { for (let u = -2; u <= T.len + 2 + 1e-6; u += 2) us.push(u); }
    else { for (let u = 0; u <= J.len + 1e-6; u += 0.5) { us.push(u); if (Math.abs(u - J.lk) < 0.26) us.push(J.lk + 0.04); } us.sort((a, b) => a - b); }
    const nu = us.length - 1, nv = Math.max(6, Math.ceil(vMax * 2 / (pipe ? 0.4 : 0.3)));
    const pos = [], col = [], idx = [], uvs = [];
    for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) {
      const u = us[a], v = lerp(-vMax, vMax, b / nv);
      const x = o.x + o.dx * u + o.px * v, z = o.z + o.dz * u + o.pz * v, h = parkHOne(o, x, z);
      pos.push(x, jumpBase(x, z) + h + lift, z); uvs.push(v * 0.5, u * 0.5);
      // Blå farge på kanten av hoppet og en blå strek over kulen, så du ser hvor du skal lande
      const lip = pipe ? smooth(T.h * 0.86, T.h * 0.96, h) * smooth(T.w / 2 + 1.2, T.w / 2 + 0.2, Math.abs(v)) : smooth(J.lk - 0.55, J.lk - 0.25, u) * (u <= J.lk + 0.01 ? 1 : 0) * (Math.abs(v) < J.half0 + 0.3 ? 1 : 0)
        + (pipe ? 0 : (1 - smooth(0.1, 0.35, Math.abs(u - J.uk))) * (Math.abs(v) < J.half1 ? 0.8 : 0))
        // Stiplede linjer langs kantene av unnarennet og prikker midt på bordet, så du ser hvor du skal lande
        + (pipe ? 0 : (u > J.uk + 1.5 && u < J.ue - 3 && Math.abs(Math.abs(v) - (J.half1 + (J.fan || 0) * (u - J.uk) - 0.45)) < 0.2 && Math.sin(u * 1.4) > 0.1 ? 0.75 : 0))
        + (pipe ? 0 : (u > J.lk + 1.2 && u < J.uk - 1 && Math.abs(v) < 0.2 && Math.sin(u * 1.9) > 0.55 ? 0.6 : 0));
      const sh = (0.84 + 0.04 * Math.sin(u * 1.7) * Math.sin(v * 2.1)) * (pipe ? 1 : 1 - 0.05 * smooth(J.half1, J.half1 + 1.5, Math.abs(v)) * (h > 0.05 ? 1 : 0));
      const lp = Math.min(1, lip) * 0.85;
      col.push(lerp(sh, 0.15, lp), lerp(sh * 1.01, 0.5, lp), lerp(sh * 1.04, 0.92, lp));
    }
    for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) {
      const i0 = a * (nv + 1) + b, i1 = i0 + 1, i2 = i0 + nv + 1, i3 = i2 + 1;
      idx.push(i0, i1, i2, i1, i3, i2);
    }
    // Trekantene vendes så flaten peker opp. Da kan den være ensidig, og den skygger ikke for seg selv (ingen striper).
    const ax = pos[3] - pos[0], ay = pos[4] - pos[1], az = pos[5] - pos[2], i2p = (nv + 1) * 3, bx = pos[i2p] - pos[0], by = pos[i2p + 1] - pos[1], bz = pos[i2p + 2] - pos[2];
    if (az * bx - ax * bz < 0) for (let t = 0; t < idx.length; t += 3) { const q = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = q; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    // Snøen med riller fra tråkkemaskinen
    const m = new THREE.Mesh(geo, snowParkMat());
    m.renderOrder = 2; m.receiveShadow = true; g.add(m);
    // Vimpler på bambusstenger ved hoppkanten og kulen (eller starten av halfpipen), og et banner ved siden av bordet
    const flags = pipe ? [[0, T.w / 2 + 3], [T.len, T.w / 2 + 3]] : [[J.lk, J.half0 + 0.7], [J.uk, J.half1 + 0.4], [(J.lk + J.uk) / 2, J.half1 + 0.6]];
    const bamboo = MAT.bamboo || (MAT.bamboo = new THREE.MeshLambertMaterial({ color: 0xC9B48A }));
    let fk = 0;
    for (const [flagU, flagV] of flags) for (const s of [-1, 1]) {
      const x = o.x + o.dx * flagU + o.px * s * flagV, z = o.z + o.dz * flagU + o.pz * s * flagV, y = jumpBase(x, z) + lift + parkHOne(o, x, z);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 2.1, 6), bamboo); pole.position.set(x, y + 1.05, z); g.add(pole);
      const fl = pennant(fk++ % 2 ? 0x1E5BD0 : 0xF26B1D); fl.position.set(x, y + 1.7, z); fl.rotation.y = Math.atan2(-o.dx, -o.dz); g.add(fl);
    }
    if (!pipe) for (const s of [-1, 1]) {
      // Banneret står på tvers av fartsretningen ved siden av bordet, så du ser det fra tilløpet og fra siden
      const bu = J.lk + 2.5, bv = s * (J.half1 + 2.2), x = o.x + o.dx * bu + o.px * bv, z = o.z + o.dz * bu + o.pz * bv, y = hAt(x, z) + lift;
      const bn = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), bannerMat()); bn.position.set(x, y + 0.9, z); bn.rotation.y = Math.atan2(o.px, o.pz) + (s > 0 ? Math.PI : 0) + Math.PI / 2 * 0; g.add(bn);
      for (const e of [-1.3, 1.3]) { const px = x + o.dx * e, pz = z + o.dz * e; const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 6), MAT.metal); pl.position.set(px, hAt(px, pz) + lift + 0.6, pz); g.add(pl); }
    }
  }
  scene.add(g); o.mesh = g;
}
function addPark(type, x, z, dx, dz, o = {}) {
  const l = Math.hypot(dx, dz) || 1;
  const P = { id: o.id || G.nextId++, type, x, z, dx: dx / l, dz: dz / l };
  if (o.vIn) P.vIn = o.vIn;
  parkFrame(P);
  P.name = PARK_TYPES[type].name;
  P.lift = onPisteAt(P.cx, P.cz) ? 0.38 : 0.04;
  if (P.T.ramp) P.rampTop = railTop(P, 0) - P.lift - hAt(P.x, P.z) - 0.18;
  if (!o.free) G.money -= PARK_TYPES[type].cost;
  G.nextId = Math.max(G.nextId, P.id + 1);
  G.park.push(P); buildParkMesh(P);
  return P;
}
function parkClearsTrees(P) {
  const T = P.T, r = T.len / 2 + T.w / 2 + 4, [ci, cj] = cellOf(P.cx, P.cz), n = Math.ceil(r / CELL) + 1;
  for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) {
    if (i < 0 || j < 0 || i >= N || j >= N) continue;
    if (dist2d(j * CELL - HALF, i * CELL - HALF, P.cx, P.cz) <= r) CLEAR[i * N + j] = 255;
  }
}
// Retning nedover i fallinjen, med valgfri dreining
function parkDir(x, z, rot = 0) {
  const g = gradAt(x, z), l = Math.hypot(g.gx, g.gz);
  let a = l > 0.02 ? Math.atan2(-g.gx, -g.gz) : 0;
  a += rot;
  return { dx: Math.sin(a), dz: Math.cos(a) };
}
// Hele lengden et element tar: for hopp med bord, kul og unnarenn
function parkFootLen(type, x, z, dx, dz) { const T = PARK_TYPES[type]; return T.kind === 'kick' ? jumpProf(type, x, z, dx, dz).len : T.len; }
function parkErrors(type, x, z, dx, dz) {
  const T = PARK_TYPES[type], e = [], L = parkFootLen(type, x, z, dx, dz), W = T.kind === 'kick' ? T.w + 6 : T.w;
  for (const f of [0, 0.25, 0.5, 0.75, 1]) {
    const px = x + dx * L * f, pz = z + dz * L * f;
    if (!isLand(px, pz) || hAt(px, pz) < 2) { e.push('Must be on land.'); break; }
    if (bldgAt(px, pz, W / 2 + 2)) { e.push('In the way of a house.'); break; }
  }
  const cx = x + dx * L / 2, cz = z + dz * L / 2;
  if (PARKS().some(o => dist2d(o.cx, o.cz, cx, cz) < (o.len + L) / 2 + 2 && Math.abs((cx - o.cx) * o.px + (cz - o.cz) * o.pz) < (o.T.w + T.w) / 2 + (o.prof || T.kind === 'kick' ? 6 : 2))) e.push('Overlaps another park feature.');
  const g = gradAt(x + dx * T.len / 2, z + dz * T.len / 2), sl = Math.hypot(g.gx, g.gz);
  if (sl > (T.kind === 'pipe' ? 0.36 : 0.7)) e.push('Too steep here.');
  // Hoppet trenger fall i bakken der unnarennet skal ligge
  if (T.kind === 'kick') { const D = JUMP_DIM[type], u0 = T.len + D.gap, u1 = u0 + D.need, fall = (hAt(x + dx * u0, z + dz * u0) - hAt(x + dx * u1, z + dz * u1)) / D.need; if (fall < 0.12) e.push('Too flat for a landing. Put the jump where the slope falls away.'); }
  if (T.kind === 'pipe' && sl < 0.06) e.push('The halfpipe needs some fall line to keep your speed.');
  // Railen må ikke komme for høyt over snøen der bakken faller fra den (ned, flat, opp)
  if (T.kind === 'rail' && T.prof && T.prof !== 'flat' && T.prof !== 'arc') {
    const tmp = { x, z, dx, dz, T, lift: 0 };
    for (let f = 0; f <= 1.0001; f += 0.1) { const u = T.len * f; if (railTop(tmp, u) - hAt(x + dx * u, z + dz * u) > 2.4) { e.push('The slope falls too fast here: the rail would be too high off the snow.'); break; } }
    if (T.prof === 'up' && sl > 0.35) e.push('Too steep for an up rail.');
  }
  if (T.kind === 'pad' && sl > 0.32) e.push('Too steep for a butter pad.');
  if (PARK_TECH[type] && !has(PARK_TECH[type])) e.push('Requires the Terrain park research.');
  if (T.cost > G.money) e.push('You can’t afford it.');
  return e;
}
function previewPark(type, x, z, dx, dz, ok) {
  const T = PARK_TYPES[type], w = Math.max(T.w, 1.5), lineMat = ok ? MAT.overLine : new THREE.LineBasicMaterial({ color: 0xD12A2F, depthTest: false });
  const J = T.kind === 'kick' ? jumpProf(type, x, z, dx, dz) : null, L = J ? J.len : T.len;
  const outline = (u0, u1, half, yOf) => {
    const pts = [];
    for (const [u, v] of [[u0, -half], [u1, -half], [u1, half], [u0, half], [u0, -half]]) { const px = x + dx * u + dz * v, pz = z + dz * u - dx * v; pts.push(new THREE.Vector3(px, yOf(u, px, pz) + 1.2, pz)); }
    const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat); ln.renderOrder = 20; previewGroup.add(ln);
  };
  if (J) {
    // Hoppkanten, bordet og unnarennet hver for seg, i høyden de får
    const yJ = u => jumpY(J, u).y;
    outline(0, J.lk, w / 2, yJ); outline(J.lk, J.uk, J.half1, yJ); outline(J.uk, J.ue, J.half1, yJ);
  } else outline(0, L, w / 2, (u, px, pz) => hAt(px, pz) + 0.3);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(1.2, 3.2, 8), ok ? MAT.over : MAT.bad);
  const ex = x + dx * (L + 3), ez = z + dz * (L + 3);
  tip.position.set(ex, hAt(ex, ez) + 2, ez); tip.rotation.order = 'YXZ'; tip.rotation.set(Math.PI / 2, Math.atan2(dx, dz), 0);
  tip.renderOrder = 20; previewGroup.add(tip);
}
// Parken trekker unge skiløpere når den ligger ved en løype gjestene når
function parkAppeal() {
  const near = PARKS().filter(o => (G.net ? G.net.slopes : []).some(P => P.samples.some(s => dist2d(s.x, s.z, o.cx, o.cz) < P.width / 2 + 30)));
  const v = near.reduce((s, o) => s + o.T.value, 0);
  return Math.min(0.18, v / 5000);
}
// Startpunkt litt ovenfor et element, med front mot det
function parkStart(o) {
  const back = o.T.kind === 'pipe' ? 8 : (JUMP_DIM[o.type] && JUMP_DIM[o.type].run) || 34;
  let x = o.x - o.dx * back, z = o.z - o.dz * back;
  if (!isLand(x, z)) { x = o.x - o.dx * 6; z = o.z - o.dz * 6; }
  return { x, z, psi: Math.atan2(o.dx, o.dz) };
}

/* ---------- Rail: skiløperen låses til railen og sklir bortover ---------- */
function railTop(o, u) {
  const T = o.T, f = clamp(u / T.len, 0, 1), g0 = hAt(o.x, o.z), g1 = hAt(o.x + o.dx * T.len, o.z + o.dz * T.len);
  if (T.prof === 'arc') return lerp(g0, g1, f) + T.h + T.arc * Math.sin(Math.PI * f) + o.lift;
  if (T.prof === 'kink') return (f < 0.4 ? g0 + 0.35 : lerp(g0 + 0.35, Math.min(g1, g0 - 0.6), (f - 0.4) / 0.6)) + T.h + o.lift;
  // Ned: brattere enn bakken, minst drop meter ned og høyst h1 over snøen i enden
  if (T.prof === 'down') return lerp(g0 + T.h, Math.min(g1 + (T.h1 ?? 0.45), g0 + T.h - (T.drop || 0.8)), f) + o.lift;
  if (T.prof === 'dfd') { const y0 = g0 + T.h, y1 = y0 - 0.6, y3 = Math.min(g1 + 0.45, y1 - 0.6); return (f < 0.3 ? lerp(y0, y1, smooth(0, 1, f / 0.3) * 0.3 + f / 0.3 * 0.7) : f < 0.65 ? y1 : lerp(y1, y3, (f - 0.65) / 0.35)) + o.lift; }
  // Opp: stiger rise meter fra start til slutt
  if (T.prof === 'up') return g0 + T.h + T.rise * f + o.lift;
  // Knekk opp i enden: følger bakken de første 65 %, så bøyer den jevnt oppover (brattest helt i enden)
  if (T.prof === 'fu') { const k = Math.max(0, (f - 0.65) / 0.35); return lerp(g0, g1, f) + T.h + T.rise * k * k + o.lift; }
  // Opp, flatt over toppen og ned igjen (A-ramme): starter lavt så du kjører rett på
  if (T.prof === 'ufd') { const ya = g0 + 0.28, top = lerp(g0, g1, 0.3) + T.h, yb = Math.min(g1 + 0.4, top - 0.5); return (f < 0.3 ? lerp(ya, top, f / 0.3) : f < 0.6 ? top : lerp(top, yb, (f - 0.6) / 0.4)) + o.lift; }
  return lerp(g0, g1, f) + T.h + o.lift;
}
// Toppen av railen i fysikken. Løypesnøen, railen og skiløperen tegnes o.lift over terrenget (se sk.yOff i skiBody), mens
// fysikken regner fra terrenget. Derfor trekkes o.lift fra her: en rail på 0,6 m står 0,6 m over snøen du kjører på.
const railY = (o, u) => railTop(o, u) - o.lift;
// Stigningen på railen der du er (buen og knekken skifter underveis)
function railSlope(o, u) {
  const L = o.T.len, a = Math.max(0, u - 0.3), b = Math.min(L, u + 0.3);
  return (railY(o, b) - railY(o, a)) / (b - a || 1);
}
// På railen: 50-50 (skiene langs railen) eller slide (på tvers). Railen bærer deg: følger den bakken, holder du farten, går
// den brattere ned, får du litt ekstra, og går den opp, mister du litt. A/D vrir deg en kvart runde som låser seg, høyst to
// ganger per rail. Shift + W/S gir nose- eller tailpress, og med A/D samtidig blir vridningen en butter på tuppen eller halen.
// Space gir et lite hopp der du lander på samme rail igjen, og du kan vri deg i hoppet. Bare et pop de siste meterne (der
// hoppet ikke rekker ned på railen igjen) tar deg av: hold Space og A/D (eller W/S) for skru eller salto av.
// Kommer du inn med skru, blir det 90 on eller 270 on.
// Hva railen er laget av, for lyden: 0 stål, 1 plast (bokser og tuber), 2 tre
const railKind = T => T.look === 'box' || T.look === 'tube' ? 1 : T.look === 'log' ? 2 : 0;
const quarterName = r => { const q = ((Math.round(r / (Math.PI / 2)) % 4) + 4) % 4; return q === 0 ? '50-50' : q === 2 ? 'switch 50-50' : 'slide'; };
// Poengene for hele turen på railen, med hoppene på den. t er tida fra du kom på til du forlot den.
function railScore(o, R, t) {
  const T = o.T;
  if (t < 0.25) return;
  const parts = [];
  // Inn på railen fra lufta: skruen (90 on, 270 on) og saltoen eller korken du landet på railen med (backflip on)
  if (R.spinIn || R.flipIn) parts.push([R.flipIn, R.spinIn].filter(Boolean).join(' ') + ' on');
  parts.push(R.style0);
  // To vridninger samme vei er en 180 på railen (på tuppen eller halen: butter), ellers switch-ups
  const turn = R.maxQ >= 2 ? R.maxQ * 90 : 0;
  if (turn) parts.push(R.butter ? (R.pressEnd === 'nose' ? 'nose' : 'tail') + ' butter ' + turn : turn + ' spin');
  else if (R.ups) parts.push(R.ups + ' switch-up' + (R.ups > 1 ? 's' : ''));
  // Hoppene på railen, med vridningen i hvert av dem (hop 180)
  if (R.hopL) parts.push(...R.hopL.slice(0, 3));
  if (R.press > 0.3 && !(turn && R.butter)) parts.push((R.pressEnd === 'nose' ? 'nose' : 'tail') + ' press');
  const hopPts = (R.hopQ || []).reduce((s, q) => s + 120 + q * 80, 0);
  const pts = Math.round(T.value * 0.35 + t * 60 + (R.spinIn ? R.spinIn / 90 * 80 : 0) + [0, 150, 400, 750, 1200][Math.min(R.nfIn || 0, 4)] + (R.lip ? 60 : 0) + R.ups * 70 + R.press * 90 + turn * (R.butter ? 0.8 : 0.5) + hopPts);
  const label = parts.join(' + ');
  addTrickPoints(pts, `${label.charAt(0).toUpperCase() + label.slice(1)} on the ${T.name.toLowerCase()}! ${t.toFixed(1)} s`, 'rail');
}
function railLeave(o, jumped, load = 0) {
  const R = sk.railS || {}, t = sk.railT, T = o.T, slide = Math.abs(Math.sin(R.rot || 0)) > 0.7;
  sk.rail = null; sk.railHop = null; sk.ground = false; sk.air = 0; sk.flip = sk.spin = sk.flipV = sk.spinV = 0; sk.flipTgt = sk.spinTgt = null; sk.grab = null; sk.off = null; sk.firstRot = null;
  // dir: hvilken vei du vred deg på railen (netto kvarte runder). Skrur du av den andre veien, er det en pretzel.
  sk.hS = sk.hB = sk.hT = 0; sk.offRail = jumped ? { slide, dir: Math.sign(Math.round((R.rotT || 0) / (Math.PI / 2))) } : null; sk.railOff = o; jlStart('rail');
  if (jumped) sfx('railPop', railKind(T));
  sk.airL = null; sk.style = null; if (jumped) airStart(load); else sk.setF = sk.setS = 0;
  // Rotert en halv runde på railen: du kjører switch videre. Kroppen står der den sto, så vridningen på railen trekkes fra
  // (og hele runder tas bort, så den ikke snurrer tilbake i lufta). En slide retter seg ut i lufta.
  const flipPsi = Math.abs(Math.cos(R.rot || 0)) > 0.7 && Math.cos(R.rot) < 0;
  if (flipPsi) sk.psi += Math.PI;
  if (sk.pose) sk.pose.hyaw = angW((sk.pose.hyaw || 0) - (flipPsi ? Math.PI : 0));
  railScore(o, R, t);
}
// Hvor et hopp fra railen (vh m/s opp, sp m/s langs railen fra u) lander på den igjen, eller Infinity når railen tar slutt
// først. Banen regnes mot railen selv, så hopp over en knekk eller en bue lander der de faktisk lander.
function railHopLands(o, u, sp, vh) {
  const L = o.T.len, d = 0.02;
  let x = u, y = railY(o, clamp(u, 0, L)), vy = railSlope(o, u) * sp + vh;
  for (let k = 0; k < 90; k++) {
    vy -= 9.81 * d; x += sp * d; y += vy * d;
    if (x > L) return Infinity;
    if (k > 1 && y <= railY(o, x)) return x;
  }
  return Infinity;
}
// Et lite hopp på railen: du letter rett opp (skiene blir stående i vinkelen de hadde) og lander på den igjen lenger fram.
// Turen på railen fortsetter, så poengene kommer først når du forlater den.
function railHopStart(o, R, vh, load) {
  sk.rail = null; sk.ground = false; sk.air = 0; sk.flip = sk.spin = sk.flipV = sk.spinV = 0; sk.flipTgt = sk.spinTgt = null; sk.grab = null; sk.off = null; sk.firstRot = null;
  sk.hS = sk.hB = sk.hT = 0; sk.offRail = null; sk.railOff = null; sk.press = null;
  sk.railHop = { o, R, t: sk.railT, rot: R.rotT };
  sk.vel.y += vh;
  sfx('railPop', railKind(o.T)); jlStart('hop');
  sk.airL = null; sk.style = null; airStart(load);
}
// Bommer du på railen etter et hopp (lander i snøen), får du poengene for turen så langt
function railHopMiss() {
  const H = sk.railHop; if (!H) return;
  sk.railHop = null; railScore(H.o, H.R, H.t);
}
function railPhysics(dt) {
  const p = sk.pos, v = sk.vel;
  if (sk.rail) {
    const o = sk.rail, T = o.T, R = sk.railS, u = (p.x - o.x) * o.dx + (p.z - o.z) * o.dz;
    const along = v.x * o.dx + v.z * o.dz, I = skiInput();
    // Space på railen: hold for å lade (du synker sammen), slipp for å hoppe. Et kort trykk gir et lite hopp, full lading
    // (0,45 s) et litt høyere. Rekker hoppet ned på railen igjen, lander du på den. Ellers er du på de siste meterne, og det
    // blir et pop av railen. Slutter railen mens du lader, popper du fra enden med det du har ladet.
    // Holdt du mellomrom da du kom inn på railen (ollie opp på den), må du slippe først.
    const held = !!I.jump;
    if ((held || sk.jumpReq) && !R.jumpHeld) { if (!sk.loadOn) { sk.loadOn = true; sk.load = 0; } sk.load = Math.min(1, sk.load + dt / 0.45); }
    sk.jumpReq = false;
    const release = sk.loadOn && !held, atEnd = u > T.len || u < -0.5 || along < 0.8;
    // Hoppet på railen: 1,8–2,7 m/s opp, 15–35 cm over railen. Det må lande minst en meter før enden.
    if (release && !atEnd) {
      const ld = sk.load, vh = 1.8 + 0.9 * ld;
      if (railHopLands(o, u, along, vh) <= T.len - 1) { sk.loadOn = false; sk.load = 0; railHopStart(o, R, vh, ld); return true; }
    }
    if (atEnd || release) {
      const jumped = release || sk.loadOn, ld = sk.loadOn ? sk.load : 0;
      // Pop av railen: som en ollie fra snøen, men litt mindre (du står på en smal stang): 1,5–2,8 m/s, høyst 40 cm opp
      if (jumped) v.y += 1.5 + 1.3 * ld;
      sk.loadOn = false; sk.load = 0;
      railLeave(o, jumped, ld);
      return true;
    }
    R.jumpHeld = R.jumpHeld && held;
    // Skru eller salto i lufta: tohånd med piltastene, klassisk med A/D (skru) og W/S (salto) mens du lader med Space
    const st = (I.left ? 1 : 0) - (I.right ? 1 : 0), wide = T.w > 0.5;
    if (I.th || sk.loadOn) setStep(dt, I, st); else sk.setF = sk.setS = 0;
    // Vridning: hvert nytt trykk på A eller D vrir deg en kvart runde, og der blir du stående. Høyst to per rail.
    // Mens du lader et hopp eller pop, setter A/D skruen i lufta i stedet.
    const spinK = st && !(sk.loadOn && !I.th);
    // Bare et trykk på railen teller: holdt du A/D da du kom inn (slide), vrir du deg ikke før du trykker på nytt
    if (spinK && st !== R.lastSt && R.ups < 2) {
      R.rotT += st * Math.PI / 2; R.ups++; R.hop = 1; sfx('railUp', railKind(T));
      if (I.skid && (I.tuck || I.brake)) R.butter = true;
    }
    R.lastSt = spinK ? st : 0;
    R.maxQ = Math.max(R.maxQ || 0, Math.round(Math.abs(R.rotT - R.rot0) / (Math.PI / 2)));
    // Vridningen med fjær: skiene vris litt forbi og tilbake (som når du kaster dem rundt med hofta)
    R.rotV = (R.rotV || 0) + ((R.rotT - R.rot) * 225 - (R.rotV || 0) * 15) * dt; R.rot += R.rotV * dt;
    // Press på bokser, tuber og stokker (og litt på smale rails)
    const pr = I.skid && (I.tuck || I.brake) ? (I.tuck ? 1 : -1) : 0;
    if (pr) { R.press += dt * (wide ? 1 : 0.6); R.pressEnd = pr > 0 ? 'nose' : 'tail'; }
    sk.press = pr ? { end: pr > 0 ? 'nose' : 'tail', rail: true } : null;
    // Farten: railen bærer deg. I forhold til bakken under gir en rail som går brattere ned 60 % av tyngden, og en som går
    // opp tar 60 %. En rail som følger bakken holder farten. Skiene på tvers (slide) og en press bremser litt (0,3 og
    // 0,2 m/s per sekund), så en 50-50 går fortest.
    const slope = railSlope(o, u), gs = (hAt(o.x + o.dx * T.len, o.z + o.dz * T.len) - hAt(o.x, o.z)) / T.len;
    const acc = -(slope - gs) * 9.81 * 0.6 - 0.3 * Math.abs(Math.sin(R.rot)) - (pr ? 0.2 : 0);
    const sp = Math.max(0, along + acc * dt);
    v.set(o.dx * sp, slope * sp, o.dz * sp);
    // Innlåsingen er en fjær, ikke et rykk: du traff railen litt til siden eller litt over den, og knærne og hofta trekker
    // deg inn på den i løpet av en tidel eller to
    R.sideV += (-R.side * 480 - R.sideV * 44) * dt; R.side += R.sideV * dt;
    R.dyV += (-R.dy * 900 - R.dyV * 60) * dt; R.dy = Math.max(-0.3, R.dy + R.dyV * dt);
    p.x = o.x + o.dx * (u + sp * dt) + o.px * R.side; p.z = o.z + o.dz * (u + sp * dt) + o.pz * R.side; p.y = railY(o, u + sp * dt) + R.dy;
    sk.psi = Math.atan2(o.dx, o.dz); sk.railT += dt; sk.tech = 'rail'; sk.railRot = R.rot;
    return true;
  }
  // Kom vi inn på en rail? Skiene må ned på den ovenfra. Med hjelp er det litt mer margin til siden og på vinkelen.
  const E = trickE(), easy = E > 0, H = !sk.ground ? sk.railHop : null;
  for (const o of PARKS()) {
    if (o.T.kind !== 'rail') continue;
    const T = o.T, wx = p.x - o.x, wz = p.z - o.z, u = wx * o.dx + wz * o.dz, vv = wx * o.px + wz * o.pz;
    // Fra bakken kjører du inn i starten. Fra lufta kan du lande på railen hvor som helst til siste meteren (hopp opp og
    // ned på samme rail, eller over fra en annen), men ikke rett etter at du hoppet av den, mens du fortsatt er på vei opp.
    // Fangsonen til siden er en halv railbredde pluss 0,3 m (0,6 m med full hjelp): lenger ut kjører du forbi.
    const late = u > T.len * 0.65, along = v.x * o.dx + v.z * o.dz, hsp = Math.hypot(v.x, v.z);
    if (u < (sk.ground ? -0.55 * along - 0.6 : -0.5) || u > (late && !sk.ground ? T.len - 0.8 : T.len * 0.65) || Math.abs(vv) > T.w / 2 + 0.3 + 0.3 * E) continue;
    if (o === sk.railOff && !sk.ground && (v.y > 0 || sk.air < 0.2)) continue;
    // Et hopp på railen lander på den igjen (farten går langs railen, men kan være lav)
    const hop = H && H.o === o ? H : null;
    // Vinkelen inn: høyst 35 grader på railen med full hjelp (30 med litt, 25 uten). Mer på tvers glir du ikke på den.
    if (hop ? along < 0.8 : along < (easy ? 1.8 : 2.5) || along < hsp * Math.cos((25 + 10 * E) * Math.PI / 180)) continue;
    const top = railY(o, clamp(u, 0, T.len));
    // Fra bakken: står railen over snøen uten en snøkant opp til den, må du hoppe opp på den. Med hjelp tar skiløperen et
    // lite hopp selv, akkurat høyt nok og akkurat tidsnok til at toppen av hoppet er over starten av railen. Uten hjelp kjører
    // du rett inn i enden.
    if (sk.ground && p.y < top - 0.3) {
      if (u > 0.3 || T.ramp) continue;
      if (!easy) { if (u > -0.25 && Math.abs(vv) < T.w / 2 + 0.15) { crash('Hit the rail!', 'Pop onto it with Space'); return true; } continue; }
      const vy = Math.sqrt(2 * 9.81 * (top - p.y + 0.12));
      if (u < -along * vy / 9.81 - 0.3 || u > -0.1) continue;
      v.y = Math.max(v.y, vy); sk.loadOn = false; sk.load = 0;
      takeoff(); airStart(0); sfx('jump');
      return false;
    }
    if (u < -0.5) continue;
    // Fra lufta: på vei ned (eller på toppen av hoppet), med skiene mellom 0,35 m over og 0,25 m under toppen av railen.
    // Treffer du litt lavt, løfter knærne deg opp på den.
    if (!sk.ground && (v.y > 0.5 || p.y > top + 0.35 || p.y < top - 0.25)) continue;
    // Hoppet på railen: først når du er på vei ned mot den (fortere ned enn railen faller) og skiene er nede ved den
    if (hop && (v.y >= railSlope(o, u) * along || p.y > top + 0.05)) continue;
    // Kommer du i lufta med salto, må den være nesten ferdig. Skru er lov: da blir det 90 on eller 270 on.
    if (!sk.ground) { const fr = ((sk.flip % TAU) + TAU) % TAU; if (fr > (easy ? 1.2 : 0.8) && fr < TAU - (easy ? 1.2 : 0.8)) continue; }
    const I = skiInput(), st = (I.left ? 1 : 0) - (I.right ? 1 : 0), spinIn = !sk.ground ? sk.spin : 0, q = Math.round(spinIn / (Math.PI / 2));
    const latV = v.x * o.px + v.z * o.pz;
    if (hop) {
      // Ned på railen igjen: samme tur, med vridningen fra hoppet lagt til (den teller ikke som vridning på railen)
      const R = hop.R, dq = q * Math.PI / 2;
      R.rotT = hop.rot + dq; R.rot0 += dq; R.rot = R.rotT + clamp(angW(spinIn - dq), -0.5, 0.5); R.rotV = 0;
      (R.hopL || (R.hopL = [])).push('hop' + (q ? ' ' + Math.abs(q) * 90 : '')); (R.hopQ || (R.hopQ = [])).push(Math.abs(q));
      R.jumpHeld = !!I.jump; R.lastSt = st; R.side = vv; R.sideV = latV * 0.4; R.dy = p.y - top; R.dyV = Math.min(0, v.y - railSlope(o, u) * along) * 0.4;
      jlTouch(v.y, 'rail'); jlQ('rail');
      // Kroppen fortsetter fra vinkelen den hadde i lufta (skruen blir vridningen på railen)
      if (sk.pose) sk.pose.hyaw = (sk.pose.hyaw || 0) + spinIn;
      sk.railS = R; sk.railT = hop.t + sk.air; sk.railHop = null;
      sk.rail = o; sk.ground = true; sk.flip = sk.spin = sk.flipV = sk.spinV = 0; sk.off = null; sk.loadOn = false; sk.load = 0; sk.grab = null; sk.airL = null; sk.railRot = R.rot;
      sk.landKick = 2.5;
      sfx('railOn', railKind(T));
      return true;
    }
    // Inn rett fram: 50-50. Svinger du eller roterer inn: slide på tvers.
    let rot = q ? q * Math.PI / 2 : st ? st * Math.PI / 2 : 0;
    if (Math.abs(q) % 2 === 0 && q) rot = q * Math.PI / 2;
    const spinName = Math.abs(q) * 90, nfIn = !sk.ground ? Math.round(Math.abs(sk.flip) / TAU) : 0;
    const flipIn = nfIn ? ['', '', 'double ', 'triple ', 'quad '][Math.min(nfIn, 4)] + (sk.off ? OFFAXIS[sk.off].name : sk.flip > 0 ? 'backflip' : 'frontflip') : '';
    // Lipslide: kommer du inn fra siden og vrir deg så halene går over railen først (ikke tuppene). Enden som leder i siste
    // kvarte runde av vridningen er tuppene ved 90 on og halene ved 270 on. o.px/o.pz peker til venstre for railen.
    const lead = Math.abs(q) % 4 === 3 ? -1 : 1;
    const lip = Math.abs(Math.sin(rot)) > 0.7 && Math.abs(latV) > Math.max(0.6, 0.08 * hsp) && Math.sign(rot) * Math.sign(latV) * lead < 0;
    // Skiene settes ikke på plass med en gang: de starter i vinkelen du kom inn med, og fjæra drar dem til nærmeste kvarte runde
    const rot1 = !sk.ground ? rot + clamp(angW(spinIn - q * Math.PI / 2), -0.5, 0.5) : rot;
    // Hvor du traff: litt til siden og litt over (eller på snøkanten litt under). Fjæra trekker deg inn på railen.
    // Hoppet fra en annen rail og landet på denne: turen på den første gir poeng først
    if (sk.railHop) railHopMiss();
    sk.railS = { rot: rot1, rotT: rot, rot0: rot, maxQ: 0, butter: false, ups: 0, press: 0, pressEnd: null, lastSt: st, spinIn: spinName, flipIn, nfIn, style0: lip ? 'lipslide' : quarterName(rot), lip, jumpHeld: !!I.jump,
      side: vv, sideV: latV * 0.4, dy: p.y - top, dyV: Math.min(0, v.y) * 0.4 };
    // Kroppen snur seg ikke på et blunk: den står i vinkelen du kom inn med (og skruen du hadde i lufta), og vris rolig inn
    // langs railen
    if (sk.pose) sk.pose.hyaw = (sk.pose.hyaw || 0) + clamp(angW(sk.psi - Math.atan2(o.dx, o.dz)), -0.7, 0.7) + spinIn;
    if (!sk.ground) { jlTouch(v.y, 'rail'); jlQ('rail'); }
    sk.rail = o; sk.railT = 0; sk.railHop = null; sk.ground = true; sk.flip = sk.spin = sk.flipV = sk.spinV = 0; sk.off = null; sk.loadOn = false; sk.load = 0; sk.grab = null; sk.railRot = rot;
    // Innlåsingen: knærne tar imot, hardere jo mer fart du har nedover (og til siden) når skiene treffer
    sk.landKick = Math.max(2.5, 2 - v.y * 0.9 + Math.abs(latV) * 0.8);
    sfx('railOn', railKind(T));
    return true;
  }
  return false;
}
// Halfpipen: på toppen av veggen går farten rett opp, så du lander i pipen igjen
function pipeAssist() {
  const q = parkQuery(sk.pos.x, sk.pos.z), o = q.o;
  if (!o || o.T.kind !== 'pipe' || q.h < o.T.h * 0.7) return;
  const v = sk.vel, vside = (sk.pos.x - o.x) * o.px + (sk.pos.z - o.z) * o.pz, vc = v.x * o.px + v.z * o.pz;
  if (vc * vside <= 0) return;
  v.x -= vc * o.px; v.z -= vc * o.pz; v.y = Math.sqrt(v.y * v.y + vc * vc * 0.9);
}

/* ---------- Trikspoeng ---------- */
// Kombo: hvert triks innen 3,5 s på bakken etter det forrige øker gangeren med 0,5, opp til 4. Fall nullstiller den.
function addTrickPoints(pts, label, kind, note) {
  if (label) RP.label = label.replace(/!$/, '');
  // Kjører du fritt, går poengene inn i flow-kjeden (flow.js) og blir dine når kjeden bankes
  if (flowTrick(pts, label, kind, note)) { if (typeof crowdNear !== 'undefined' && crowdNear > 3 && pts >= 50) { sfx('cowbell', crowdNear / 10); crowdReact('cheer', pts); } return; }
  const cb = sk.combo || (sk.combo = { n: 0, t: 0 });
  cb.n++; cb.t = 0; const mult = Math.min(4, 1 + 0.5 * (cb.n - 1));
  pts = Math.round(pts * mult);
  sk.score = (sk.score || 0) + pts;
  if (sk.comp && sk.pid !== 1 && sk.comp.kind !== 'race' && sk.comp.count <= 0) { sk.comp.tricks += pts; if (kind) sk.comp.kinds.add(kind); if (pts > (sk.comp.runBest || 0)) { sk.comp.runBest = pts; sk.comp.runLabel = label; } }
  if (label) flash(label, `${note ? note + ' · ' : ''}+${pts} points${mult > 1 ? ` · combo ×${NF1.format(mult)}` : ''} · ${sk.score} total`, 1.7);
  if (typeof crowdNear !== 'undefined' && crowdNear > 3 && pts >= 50) { sfx('cowbell', crowdNear / 10); crowdReact('cheer', pts); }
  sfx('trick');
}
