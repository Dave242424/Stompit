/* ================= Egne fjell: laget i kode for ett formål, ikke ekte steder ================= */
// Hvert fjell er en høydeformel. Den samme formelen gir både kartet (9 x 9 km) og fjellene rundt (64 x 64 km),
// så det henger sømløst sammen. Snøgrensa ligger langt nede, så det er alltid vinter.
const sfbm = (x, z, oct, f0) => { let s = 0, a = 0.5, f = f0, t = 0; for (let k = 0; k < oct; k++) { s += a * vnoise(x * f + k * 17.3, z * f - k * 9.1); t += a; a *= 0.5; f *= 2.03; } return s / t; };
const sridge = (x, z, oct, f0) => {
  let s = 0, a = 0.5, f = f0, t = 0, w = 1;
  for (let k = 0; k < oct; k++) { let n = 1 - Math.abs(vnoise(x * f + k * 31.7, z * f + k * 7.9) * 2 - 1); n *= n; s += a * n * w; w = clamp(n * 1.5, 0, 1); t += a; a *= 0.5; f *= 2.1; }
  return s / t;
};
// Myk overgang mellom to funksjoner rundt et punkt (bredde w), så skjøtene ikke får knekk
const sblend = (a, b, z, z0, w) => lerp(a, b, smooth(z0 - w, z0 + w, z));
// Fjellene rundt: rygger og tinder som vokser med avstanden fra det som er bygd for formålet
const backdrop = (x, z, seed) => sridge(x + seed, z - seed * 0.7, 6, 1 / 2600) * 1150 + sfbm(x - seed, z + seed, 4, 1 / 5200) * 320;
// Sidene stiger først bratt og flater så ut, så fjellene rundt ikke blir uendelig høye
const bankUp = (d, W, h, len) => d < W ? 0 : h * (1 - Math.exp(-(d - W) / len));

/* ---------- Stomp Slopestyle: en løype formet rundt elementene ---------- */
// Løypa er tegnet seksjon for seksjon, slik ekte slopestyle-løyper bygges: dropp-inn fra startdekket, slake dekk med rails,
// tilløp inn mot hvert hopp, bygd unnarenn og en flat utkjøring som bremser farten før neste seksjon. Hellingen i
// tilløpene, dropp-inn og utkjøringene er ikke valgt på øyet: den regnes ut med den samme friksjonen og luftmotstanden
// som skiløperen har (ski.js), så du kommer til hvert element i riktig fart uten å bremse eller hukke.
// Hver seksjon har tre linjer side om side: lett til venstre, middels i midten og vanskelig til høyre (sett nedover).
const COURSE = {
  z0: -520, y0: 2380, half: 40,
  // x for linjene sett nedover: railsene i tre linjer (venstre, midten, høyre), hoppene to proffhopp side om side
  rails: [13, 0, -13], kicks: [11, -11],
  // Hoppseksjonene: dekk på 6°, unnarenn på 29°. Fartsmålene gir bord på 16, 17 og 19 m. Etter landing tar en svak motbakke
  // farten ned til rails-fart, så det er 50–70 m mellom hvert element.
  plan: [
    { k: 'start', len: 14, deg: 5 },
    { k: 'drop', len: 40, v: 11 },
    { k: 'rails', len: 48, deg: 5.5, hits: [['box', 'rail', 'kink'], ['pad', 'tube', 'donkey']] },
    { k: 'runin', len: 40, v: 18 },
    { k: 'jump', deck: 6, land: 29, kick: ['kickP', 'kickP'] },
    { k: 'runout', len: 50, v: 12 },
    { k: 'rails', len: 48, deg: 5.5, hits: [['flatbar', 'downrail', 'dfd'], ['box', 'rainbow', 'aframe']] },
    { k: 'runin', len: 40, v: 18.7 },
    { k: 'jump', deck: 6, land: 29, kick: ['kickP', 'kickP'] },
    { k: 'runout', len: 50, v: 12 },
    { k: 'rails', len: 48, deg: 5.5, hits: [['downbox', 'tubedown', 'stairs'], ['flatbar', 'tuberainbow', 'cannon']] },
    { k: 'runin', len: 44, v: 19.4 },
    { k: 'jump', deck: 6, land: 29, kick: ['kickP', 'kickP'] },
    { k: 'finish', len: 150, deg: 1.5 },
  ],
  D: null,
};
// Stomp Park Slopestyle: en lengre linje med fire railseksjoner og fire proffhopp, på et eget fjell med skog rundt
const SLOPE = {
  z0: -620, y0: 2240, half: 40,
  rails: [13, 0, -13], kicks: [11, -11],
  plan: [
    { k: 'start', len: 14, deg: 5 },
    { k: 'drop', len: 40, v: 11 },
    { k: 'rails', len: 48, deg: 5.5, hits: [['box', 'flatbar', 'kink'], ['pad', 'donkey', 'rainbow']] },
    { k: 'runin', len: 40, v: 18 },
    { k: 'jump', deck: 6, land: 29, kick: ['kickP', 'kickP'] },
    { k: 'runout', len: 50, v: 12 },
    { k: 'rails', len: 48, deg: 5.5, hits: [['tube', 'downrail', 'dfd'], ['log', 'tuberainbow', 'aframe']] },
    { k: 'runin', len: 40, v: 18.6 },
    { k: 'jump', deck: 6, land: 29, kick: ['kickP', 'kickP'] },
    { k: 'runout', len: 50, v: 12 },
    { k: 'rails', len: 48, deg: 5.5, hits: [['flatbar', 'downbox', 'stairs'], ['box', 'cannon', 'kink']] },
    { k: 'runin', len: 42, v: 19.1 },
    { k: 'jump', deck: 6, land: 29, kick: ['kickP', 'kickP'] },
    { k: 'runout', len: 50, v: 12.5 },
    { k: 'rails', len: 48, deg: 5.5, hits: [['pad', 'tubedown', 'dfd'], ['rail', 'rainbow', 'stairs']] },
    { k: 'runin', len: 44, v: 19.6 },
    { k: 'jump', deck: 6, land: 29, kick: ['kickP', 'kickP'] },
    { k: 'finish', len: 150, deg: 1.5 },
  ],
  D: null,
};
// Stomp Park på Stomp Mountain: rett ned fallinja på vestsida av fjellet. Bygd som en slopestyle-finale: én railseksjon
// øverst, så de tre proffhoppene på rad og to railseksjoner nederst. Mellom hoppene er det én strekning som tar farten
// fra landingen ned til farten neste hopp er bygd for (en svak motbakke), så hoppene kommer tett som i en finale.
// Den siste rail-raden ender der bakken faller fra (roll), så du får luft av enden, og i midten står en boks med knekk
// opp som kaster deg opp i lufta.
// (fra A til B, nesten rett sør). Terrenget der er jevnt med helling rundt 0,20, men en slopestyle-løype med disse fartene
// trenger rundt 0,18 i snitt. Derfor formes fjellet etter løypa: innenfor parken ligger løypeprofilen, ut til sidene går
// det over til urørt terreng på 110 m, og avviket fra terrenget er høyst rundt 12 m (se mtnParkH).
const MTN_PARK = {
  A: [-2080, 600], B: [-2074, 1409], z0: 0, y0: 0, half: 45, W: 45, F: 110,
  rails: [13, 0, -13], kicks: [11, -11],
  plan: [
    // Startdekket er brattere enn i de andre løypene: høydekartet (14 m ruter) gjør 5° ujevnt, og du skal rulle i gang med en gang
    { k: 'start', len: 14, deg: 10 },
    { k: 'drop', len: 40, v: 11 },
    { k: 'rails', len: 48, deg: 7, hits: [['box', 'rail', 'kink'], ['pad', 'tube', 'donkey']] },
    { k: 'runin', len: 40, v: 18 },
    { k: 'jump', deck: 6, land: 29, kick: ['kickP', 'kickP'] },
    { k: 'runout', len: 46, v: 18.7 },
    { k: 'jump', deck: 6, land: 29, kick: ['kickP', 'kickP'] },
    { k: 'runout', len: 46, v: 19.4 },
    { k: 'jump', deck: 6, land: 29, kick: ['kickP', 'kickP'] },
    { k: 'runout', len: 50, v: 12 },
    { k: 'rails', len: 48, deg: 7, hits: [['flatbar', 'downrail', 'dfd'], ['box', 'rainbow', 'aframe']] },
    { k: 'rails', len: 48, deg: 7, hits: [['downbox', 'tubedown', 'stairs'], ['flatbar', 'kinkbox', 'cannon']] },
    { k: 'roll', len: 24, deg: 17 },
    { k: 'finish', len: 130, deg: 8 },
  ],
  D: null, fr: null,
};
// Retningen (d), sideveis (m), lengden, toppen og høyden løypa legges i (off: midt mellom største graving og fylling)
function mtnParkFrame(raw) {
  const P = MTN_PARK; if (P.fr) return P.fr;
  const [ax, az] = P.A, [bx, bz] = P.B, l = Math.hypot(bx - ax, bz - az), d = [(bx - ax) / l, (bz - az) / l], m = [d[1], -d[0]], L = crsMake(P).zEnd;
  const top = raw(ax, az); let lo = 1e9, hi = -1e9;
  for (let s = 0; s <= L; s += 5) { const r = raw(ax + d[0] * s, az + d[1] * s) - top - crsY(P, s); lo = Math.min(lo, r); hi = Math.max(hi, r); }
  P.fr = { d, m, L, top, off: (lo + hi) / 2, cut: (hi - lo) / 2 };
  return P.fr;
}
// Høyden med parken formet inn: h er det urørte terrenget i punktet, raw gir det urørte terrenget hvor som helst
function mtnParkH(x, z, h, raw) {
  const P = MTN_PARK, F = mtnParkFrame(raw), rx = x - P.A[0], rz = z - P.A[1], s = rx * F.d[0] + rz * F.d[1], lat = Math.abs(rx * F.m[0] + rz * F.m[1]);
  if (s < -150 || s > F.L + 130 || lat > P.W + P.F) return h;
  // Profilen langs løypa. Over starten fortsetter den i startdekkets helling og går over til urørt terreng på 150 m (en kort,
  // bratt overgang gir en knekk som høydekartet runder av til en grop der du starter). Etter mål fortsetter den i terrengets helling.
  const yE = crsY(P, F.L), t = s < 0 ? F.top + F.off - s * Math.tan(P.plan[0].deg * DEG) : s > F.L ? F.top + F.off + yE - (s - F.L) * 0.2 : F.top + F.off + crsY(P, s);
  // Snøvoller på 2,5 m langs kantene
  const wall = 2.5 * smooth(P.W - 4, P.W + 6, lat) * (1 - smooth(P.W + 30, P.W + 60, lat));
  const w = (1 - smooth(P.W, P.W + P.F, lat)) * smooth(-150, 0, s) * (1 - smooth(F.L, F.L + 130, s));
  return lerp(h, t + wall, w);
}
// Punktene langs midten av en slopestyle-løype (for løypa i spillet)
function crsPts(C) { const D = crsMake(C), out = []; for (let z = C.z0 + 3; z < D.zEnd - 8; z += 25) out.push([0, z]); out.push([0, D.zEnd - 8]); return out; }
// Fart langs bakken: et steg på dz meter vannrett med helling tanA (positiv nedover). Samme modell som skiløperen og hoppene.
const CRS_MU = 0.045, CRS_K = 0.0042;
function crsStep(v2, tanA, dz) {
  const c = 1 / Math.hypot(1, tanA), sn = tanA * c, ds = dz / c;
  return Math.max(0.25, v2 + 2 * (9.81 * (sn - CRS_MU * c) - CRS_K * v2) * ds);
}
// Hellingen i hvert punkt: seksjonenes helling med myke overganger (8 m til hver side av skjøten)
function crsTan(secs, z) {
  let a = secs[0].tan;
  for (let i = 1; i < secs.length; i++) { const zb = secs[i].z; if (z < zb - 9) break; a = lerp(a, secs[i].tan, smooth(zb - 8, zb + 8, z)); }
  return a;
}
// En slopestyle-løype regnet ut fra planen sin (C): Stomp Slopestyle Course, Stomp Park Slopestyle og parken på Stomp Mountain.
// z går nedover langs løypa fra C.z0. Hver linje har en sideveis plass: C.rails for railsene og C.kicks for hoppene.
const courseDesign = () => crsMake(COURSE);
function crsMake(C) {
  if (C.D) return C.D;
  // Hoppseksjonene deles i to: et slakt dekk for hoppkantene og bordene, og et bratt stykke der unnarennene ligger.
  // Dekket er så langt som den lengste hoppkanten med bord ved farten tilløpet er regnet for, så kulene står på linje.
  const secs = []; let z = C.z0, vPlan = 12;
  for (const S of C.plan) {
    if (S.v) vPlan = S.v;
    if (S.k !== 'jump') { secs.push({ ...S, z, tan: S.deg != null ? Math.tan(S.deg * DEG) : Math.tan(10 * DEG) }); z += S.len; continue; }
    const s0 = Math.tan(S.deck * DEG), pl = S.kick.map(t => kickPlan(t, vPlan, s0));
    // Unnarennet i terrenget: så langt at du lander i det også med 20 % for mye fart (flyturen blir da 40 % lengre), og litt til
    const deckLen = Math.ceil(Math.max(...pl.map(q => q.lk + q.gap)) + 6 + 8), landLen = Math.round(Math.max(...pl.map(q => q.reach)) * 0.8 + 8);
    secs.push({ k: 'jump', kick: S.kick, z, len: deckLen, tan: s0, deg: S.deck }); z += deckLen;
    secs.push({ k: 'land', z, len: landLen, tan: Math.tan(S.land * DEG), deg: S.land }); z += landLen;
  }
  const DZ = 0.5;
  // Kjør løypa fra starten med farten v2 i punktet z (stående start), til zEnd
  const run = (zStart, v2, zEnd) => { for (let q = zStart; q < zEnd; q += DZ) v2 = crsStep(v2, crsTan(secs, q + DZ / 2), DZ); return v2; };
  // Seksjonene med et fartsmål løses en etter en: hellingen finnes ved halvering, så farten ved slutten av seksjonen
  // (der neste element står) blir målet. Klarer ikke slakeste tillatte helling å bremse nok, blir utkjøringen lengre.
  let v2 = 0.25;
  for (let i = 0; i < secs.length; i++) {
    const S = secs[i], zA = S.z;
    if (S.v != null) {
      const tgt = S.v * S.v;
      for (let grow = 0; grow < 8; grow++) {
        let lo = Math.tan((S.k === 'runout' ? -7 : -3) * DEG), hi = Math.tan(30 * DEG);
        const endV = t => { S.tan = t; return run(zA, v2, zA + S.len); };
        if (endV(lo) > tgt && S.k === 'runout') { S.len += 10; for (let j = i + 1; j < secs.length; j++) secs[j].z += 10; continue; }
        for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (endV(m) < tgt) lo = m; else hi = m; }
        S.tan = (lo + hi) / 2; break;
      }
    }
    v2 = run(zA, v2, zA + S.len);
  }
  // Høydeprofilen og farten i hvert punkt (stående start øverst)
  const zA = C.z0 - 4, n = Math.ceil((secs[secs.length - 1].z + secs[secs.length - 1].len - zA) / DZ) + 1;
  const Y = new Float32Array(n), V = new Float32Array(n);
  let y = C.y0, w2 = 0.25;
  for (let i = 0; i < n; i++) { const q = zA + i * DZ, t = crsTan(secs, q + DZ / 2); Y[i] = y; V[i] = Math.sqrt(w2); if (q >= C.z0) w2 = crsStep(w2, t, DZ); y -= t * DZ; }
  // Elementene: to rail-rader i hver rail-seksjon og ett hopp per linje i hoppseksjonene, med farten de er regnet for
  const vAt = q => V[clamp(Math.round((q - zA) / DZ), 0, n - 1)];
  const feats = [];
  for (const S of secs) {
    if (S.k === 'rails') S.hits.forEach((row, r) => row.forEach((type, l) => feats.push({ type, x: C.rails[l], z: S.z + (r ? 33 : 9), line: l, sec: S.k })));
    // Hoppene: kulene på linje der bakken begynner å stupe, hoppkantene så langt foran som hver av dem trenger
    if (S.k === 'jump') S.kick.forEach((type, l) => {
      const zKn = S.z + S.len - 8, s0 = S.tan; let zk = zKn - 20;
      for (let it = 0; it < 3; it++) { const q = kickPlan(type, vAt(zk), s0); zk = zKn - q.lk - q.gap; }
      feats.push({ type, x: C.kicks[l], z: Math.round(zk * 10) / 10, line: l, vIn: +vAt(zk).toFixed(2), sec: S.k });
    });
  }
  const last = secs[secs.length - 1];
  C.D = { secs, zA, DZ, Y, V, feats, zEnd: last.z + last.len, zFin: last.z + 46, vAt };
  return C.D;
}
const courseY = z => crsY(COURSE, z);
function crsY(C, z) {
  const D = crsMake(C), f = (z - D.zA) / D.DZ;
  if (f <= 0) return D.Y[0] + (-f * D.DZ) * 0.55;
  if (f >= D.Y.length - 1) return D.Y[D.Y.length - 1] - (f - D.Y.length + 1) * D.DZ * 0.02;
  const i = Math.floor(f), t = f - i; return lerp(D.Y[i], D.Y[i + 1], t);
}

/* ---------- Stomp Mountain: hele fjellet ---------- */
// Høydemodellen fra skissen, bygd av rygger slik ekte fjell er formet: hovedryggen øst-vest med toppen i midten
// (bratt nordvegg mot nord, slakere mot sør), rygger og daler på tvers av forsida (vestryggen skjermer parken,
// midtryggen bærer midtstasjonen, østryggen bærer utforløypa), et søkk (Sun Bowl), en bre på en hylle i nordøst,
// renner, rygger og klippebånd i nordveggen, to bekker, flate plasser til stasjonene og en terrasse i dalen der
// landsbyen ligger. Meter: x øst, z sør. Tallene i støyen er de samme som i skissen, så fjellet blir likt kartet.
const SMN = {
  warp: [[0.338614848, -0.940925069, 5.076291982], [-0.995376554, -0.096049546, 1.795690071], [0.943138681, 0.3323995, 2.408706678], [-0.839107724, 0.543965282, 0.284464043], [0.953442287, 0.301575538, 6.277823531], [-0.575776744, -0.81760696, 1.473427597]],
  big: [[0.85866671, 0.51253437, 1.487880413], [0.316481935, -0.948598537, 3.657724073], [0.83015524, 0.557532311, 2.721336566], [-0.99133833, 0.131332841, 1.003639601], [-0.096888506, -0.995295241, 0.714201301], [-0.775363438, 0.631515272, 3.246678567], [-0.906466421, 0.422277903, 3.686855424], [-0.07647941, -0.997071161, 6.008227162], [-0.213190704, 0.977010606, 4.074822102], [-0.331661176, -0.943398571, 1.839164466], [0.999956175, 0.009362058, 6.116250906], [-0.29939505, 0.954129239, 1.972774051]],
  small: [[0.691085436, 0.722773076, 3.13696281], [-0.803513901, -0.595285991, 0.18025304], [0.59829915, 0.801272817, 5.831949857], [0.903704335, 0.428157067, 0.815369724], [0.947702558, -0.319154916, 3.907294614], [-0.679871556, 0.733331212, 3.213063507]],
};
function smFbm(x, z, P, f0, amp, gain) {
  let s = 0, a = amp, f = f0;
  for (let o = 0; o < P.length; o += 3) { for (let k = 0; k < 3; k++) { const p = P[o + k]; s += a / 3 * Math.sin((x * p[0] + z * p[1]) * f * 6.283 + p[2]); } a *= gain; f *= 2.1; }
  return s;
}
const smG = (x, z, cx, cz, rx, rz) => Math.exp(-(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2));
const smMax = (a, b, k) => { const h = clamp(0.5 + 0.5 * (a - b) / k, 0, 1); return b + (a - b) * h + k * h * (1 - h); };
const smDrop = (d, S0, L, S1) => S0 * L * (1 - Math.exp(-d / L)) + S1 * d;
function smInterp(v, xs, ys) {
  if (v <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++) if (v <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (v - xs[i - 1]) / (xs[i] - xs[i - 1]);
  return ys[ys.length - 1];
}
// Høyden fra en rygg (polylinje med høyder): høyden langs ryggen minus fallet ut til sidene
function smRidge(x, z, R, side) {
  let best = -1e9;
  for (let i = 0; i < R.length - 1; i++) {
    const a = R[i], b = R[i + 1], vx = b[0] - a[0], vz = b[1] - a[1], L2 = vx * vx + vz * vz;
    const t = clamp(((x - a[0]) * vx + (z - a[1]) * vz) / L2, 0, 1), px = a[0] + vx * t, pz = a[1] + vz * t;
    const hv = a[2] + (b[2] - a[2]) * t - side(x, Math.hypot(x - px, z - pz), z < pz);
    if (hv > best) best = hv;
  }
  return best;
}
const SM_R1 = [[-3500, -1180, 2000], [-2700, -1300, 2250], [-2000, -1460, 2380], [-1350, -1400, 2460], [-700, -1500, 2590], [0, -1430, 2700], [650, -1330, 2600], [1450, -1240, 2430], [2200, -1330, 2490], [2900, -1220, 2300], [3500, -1100, 2100]];
const SM_R5 = [[-3500, -3420, 1830], [-1200, -3480, 1760], [0, -3460, 1740], [1500, -3440, 1780], [3500, -3380, 1850]];
// Nordsida er bratt (nordveggen), unntatt over breen i nordøst, der den er slak øverst. Sørsida er slakere.
// Over breen er nordsida en slak hylle (7 grader) med buet kant, og så et bratt fall ned i dalen.
const smSoftplus = (v, k) => v / k > 30 ? v : k * Math.log1p(Math.exp(v / k));
function smSide1(x, d, north) {
  if (!north) return smDrop(d, 0.18, 400, 0.36);
  const bre = smooth(500, 1600, x) * (1 - smooth(2300, 3300, x));
  const edge = 820 + 140 * Math.sin(x / 380) + 60 * Math.sin(x / 150 + 1);
  return (1 - bre) * smDrop(d, 0.95, 480, 0.46) + bre * (0.13 * d + 0.9 * smSoftplus(d - edge, 70));
}
const smSide5 = (x, d) => smDrop(d, 0.45, 420, 0.13);
function mountainH(x, z) {
  // Grunnflata: sør for ryggen en jevn helling ned mot dalen, i nord dalbunnen på 1 500 m
  let h = z < -1300 ? 1500 + 650 * smooth(-2300, -1300, z) : smInterp(z, [-1300, -500, 0, 700, 1250, 2000, 2800, 3300, 3500, 4500], [2150, 1960, 1820, 1640, 1540, 1340, 1090, 950, 935, 920]);
  h = smMax(h, smRidge(x, z, SM_R1, smSide1), 80);
  // Rygger og daler på tvers av forsida
  const xw = x + 70 * Math.sin(z / 700);
  const prof = Math.exp(-(((xw + 2050) / 560) ** 2)) + Math.exp(-(((xw - 230) / 520) ** 2)) + Math.exp(-(((xw - 2650) / 470) ** 2))
    - Math.exp(-(((xw + 3200) / 420) ** 2)) - 0.8 * Math.exp(-(((xw + 640) / 380) ** 2)) - 0.9 * Math.exp(-(((xw - 1420) / 480) ** 2)) - Math.exp(-(((xw - 3300) / 380) ** 2));
  h += 170 * smooth(-1350, -200, z) * (1 - smooth(2600, 3350, z)) * prof;
  h = smMax(h, smRidge(x, z, SM_R5, smSide5), 80);
  // Sun Bowl
  h -= 250 * smG(x, z, 1450, -680, 640, 560) * smooth(-1380, -1120, z);
  // Nordveggen: renner (Three Sisters), rygger (Spine Field) og klippebånd (The Wall)
  if (z < -1380) {
    for (let k = 0; k < 3; k++) {
      const w = [-1760, -1590, -1420][k] + 22 * Math.sin(z / 85 + k) + 12 * Math.sin(z / 37 + 2 * k);
      h -= 52 * Math.exp(-(((x - w) / 24) ** 2)) * smooth(-2250, -1850, z) * (1 - smooth(-1560, -1470, z));
    }
    h += 20 * (0.55 + 0.45 * Math.sin(x / 140 + z / 90)) * Math.abs(Math.sin((x - 300) / 52 + 0.6 * Math.sin(z / 120))) * smooth(250, 450, x) * (1 - smooth(850, 980, x)) * smooth(-2100, -1800, z) * (1 - smooth(-1560, -1480, z));
    for (let k = 0; k < 2; k++) {
      const band = Math.exp(-(((x + 380) / 760) ** 2)) * (0.6 + 0.4 * Math.sin(x / 210 + k));
      const zz = [-1730, -1910][k] + 35 * Math.sin(x / 160 + k * 2) + 15 * Math.sin(x / 61);
      h += 26 * band * (smooth(zz - 5, zz + 5, z) - 0.5);
    }
  }
  // Bekkene: vest for midtryggen og Elgbekken
  h -= 42 * Math.exp(-(((x + 560 - 40 * Math.sin(z / 300)) / 260) ** 2)) * smooth(1200, 1800, z) * (1 - smooth(3200, 3500, z));
  h -= 40 * Math.exp(-(((x - 2080 - 50 * Math.sin(z / 260)) / 240) ** 2)) * smooth(1300, 1900, z) * (1 - smooth(3200, 3500, z));
  // Flate plasser: midtstasjonen, parktoppen og toppstasjonen
  for (const [cx, cz, r, ref] of [[230, 900, 170, 1950.2], [-1000, 760, 110, 1687.9], [40, -1400, 100, 2695.5]]) { const w = smG(x, z, cx, cz, r, r) ** 2; h = h * (1 - w) + ref * w; }
  // Naturlig ujevnhet, mindre i parkhellinga og ingenting på terrassen
  const park = smG(x, z, -1300, 1500, 600, 900);
  const n = smFbm(x + 0.3 * smFbm(x, z, SMN.warp, 1 / 1500, 300, 0.45), z, SMN.big, 1 / 900, 14, 0.45) + smFbm(x, z, SMN.small, 1 / 260, 1.6, 0.5);
  h += n * (1 - 0.85 * park) * (1 - smooth(3250, 3400, z));
  // Terrassen i dalen (landsbyen og arenaen) og elva
  const tz = 3330 + 60 * Math.sin(x / 500) + 40 * Math.sin(x / 190);
  const ter = smooth(tz - 40, tz + 40, z) * smooth(-1900, -1600, x) * (1 - smooth(2700, 3000, x));
  h = h * (1 - ter) + Math.min(h, 945 - 0.025 * Math.max(z - 3330, 0)) * ter;
  if (z > 3700) h = Math.min(h, 945 - 0.025 * (z - 3330) + 25 * smooth(1800, 3400, Math.abs(x - 400)));
  h -= 12 * Math.exp(-(((z - 3990 - 55 * Math.sin(x / 650)) / 20) ** 2));
  return h;
}
const SYNTH = {
  // Stomp Park: en lang, slak og jevn bakke for slopestyle, som slynger seg mellom fjellryggene
  park: {
    lat: 46.6, lon: 8.1, treeLine: 1750, W: 240,
    cx: z => 220 * Math.sin(z / 1700) + 110 * Math.sin(z / 760 + 1.3),
    center(z) {
      const g0 = 0.27, z0 = -3800, z1 = 2700;
      const ramp = zz => 2700 - (g0 * (zz - z0) - 0.05 * 650 * (Math.cos(zz / 650) - Math.cos(z0 / 650)));
      const top = 2700 + (z0 - z) * 0.6, bottom = ramp(z1) - (z - z1) * 0.02;
      return sblend(sblend(top, ramp(z), z, z0, 120), bottom, z, z1, 160);
    },
    h(x, z) {
      const d = Math.abs(x - this.cx(z)), W = this.W, c = this.center(z);
      const bank = bankUp(d, W, 520, 650);
      const mtn = backdrop(x, z, 11) * smooth(W + 250, W + 1900, d);
      const relief = (sfbm(x, z, 4, 1 / 90) - 0.5) * 24 * smooth(W, W + 220, d);
      return c + bank + mtn + relief;
    },
    clear(x, z) { return Math.abs(x - this.cx(z)) < this.W + 50; },
  },
  // Stomp Slopestyle: et bredt løp formet rundt hoppene og railsene (se COURSE over), med høye snøvoller og fjell rundt
  course: {
    lat: 46.9, lon: 9.4, treeLine: 2150, W: 46,
    cx: z => 0,
    h(x, z) {
      const d = Math.abs(x), W = this.W, c = courseY(z);
      const bank = bankUp(d, W, 190, 320) + 4 * smooth(W - 4, W + 6, d);
      const far = Math.hypot(x / 1.2, (z - 200) / 1.6);
      const mtn = backdrop(x, z, 63) * smooth(500, 2600, far);
      const relief = (sfbm(x, z, 4, 1 / 90) - 0.5) * 20 * smooth(W + 6, W + 160, d);
      return c + bank + mtn + relief;
    },
    clear(x, z) { return Math.abs(x) < this.W + 80 && z > COURSE.z0 - 200 && z < COURSE.z0 + 1400; },
  },
  // Stomp Park Slopestyle: samme oppbygging som Stomp Slopestyle, men lengre, og med skog og et annet fjell rundt
  slope: {
    lat: 46.6, lon: 8.1, treeLine: 2350, W: 46,
    cx: z => 0,
    h(x, z) {
      const d = Math.abs(x), W = this.W, c = crsY(SLOPE, z);
      const bank = bankUp(d, W, 190, 320) + 4 * smooth(W - 4, W + 6, d);
      const far = Math.hypot(x / 1.2, (z - 300) / 1.7);
      const mtn = backdrop(x, z, 41) * smooth(560, 2800, far);
      const relief = (sfbm(x + 300, z, 4, 1 / 90) - 0.5) * 22 * smooth(W + 6, W + 160, d);
      return c + bank + mtn + relief;
    },
    clear(x, z) { return Math.abs(x) < this.W + 80 && z > SLOPE.z0 - 200 && z < SLOPE.z0 + 1500; },
  },
  // Big Air Arena: startpodium, bratt tilløp, gigahopp og flat arena med publikum
  bigair: {
    lat: 47.1, lon: 10.2, treeLine: 1150, W: 170,
    center(z) {
      const deck = 720, inrun = zz => deck - (zz + 240) * 0.36, land = zz => inrun(-70) - (zz + 70) * 0.55, flat = 600;
      let h = sblend(deck + (-300 - z) * 0.35, deck, z, -300, 25);
      h = sblend(h, inrun(z), z, -240, 12);
      h = sblend(h, land(z), z, -70, 10);
      h = sblend(h, Math.max(flat, land(z)), z, 30, 40);
      return sblend(h, flat - (z - 200) * 0.01, z, 200, 60);
    },
    h(x, z) {
      const d = Math.abs(x), W = this.W, c = this.center(z);
      const side = bankUp(d, W, 260, 520);
      const far = Math.hypot(x / 1.4, z - 200);
      const mtn = backdrop(x, z, 23) * smooth(700, 2600, far);
      const relief = (sfbm(x, z, 4, 1 / 110) - 0.5) * 18 * smooth(W, W + 200, d);
      return c + side + mtn + relief;
    },
    clear(x, z) { return Math.abs(x) < this.W + 60 && z > -340 && z < 700; },
  },
  // Ski Jump Arena: en li på rundt 35 grader som passer en stor hoppbakke, med flat utkjøring
  jump: {
    lat: 61.1, lon: 10.4, treeLine: 1050, W: 90,
    center(z) {
      const inr = zz => 1020 - (zz + 520) * 0.7, land = zz => inr(-380) - (zz + 380) * 0.72, flat = 650;
      let h = sblend(1020 + (-520 - z) * 0.45, inr(z), z, -520, 25);
      h = sblend(h, land(z), z, -380, 15);
      h = sblend(h, Math.max(flat, land(z)), z, -40, 60);
      return sblend(h, flat - (z - 180) * 0.01, z, 180, 70);
    },
    h(x, z) {
      const d = Math.abs(x), W = this.W, c = this.center(z);
      const side = bankUp(d, W, 240, 480);
      const mtn = backdrop(x, z, 37) * smooth(600, 2600, Math.hypot(x / 1.3, z));
      const relief = (sfbm(x, z, 4, 1 / 100) - 0.5) * 16 * smooth(W, W + 180, d);
      return c + side + mtn + relief;
    },
    clear(x, z) { return Math.abs(x) < this.W + 40 && z > -900 && z < 450; },
  },
  // Alpine Peak: et klassisk fjell. Hovedformen faller hele veien fra toppen til landsbyen,
  // og ryggene og rennene går i fallinjen, så det alltid finnes en vei ned.
  // Stomp Mountain: hele fjellet med alt (se mountainH over og mountain.js). Fjellene rundt vokser fram fra 5 km ut.
  mountain: {
    lat: 46.5, lon: 9.8, treeLine: 1700, W: 0, dense: true, fmax: 0.65, fthr: 0.2, rock: 0.85,
    // Fjellene rundt: høye nok til at det står snøkledde topper i horisonten, ikke et grått platå
    raw(x, z) { return mountainH(x, z) + backdrop(x, z, 77) * 1.7 * smooth(5200, 11000, Math.hypot(x, (z - 300) * 0.95)); },
    // Med Stomp Park formet inn (se MTN_PARK)
    h(x, z) { return mtnParkH(x, z, this.raw(x, z), (a, b) => this.raw(a, b)); },
    // Ingen skog i landsbyen, på plassen under big air, på arenaen, ved midtstasjonen, i parken og ved hoppbakken
    // Kantene er ujevne, som ekte hogstflater: avrundede firkanter og sirkler som bølger med støy
    clear(x, z) {
      const n = vnoise(x * 0.006 + 11, z * 0.006 - 7) * 0.65 + vnoise(x * 0.021 + 5, z * 0.021 + 3) * 0.35 - 0.5;
      const se = (dx, dz, a, b) => (Math.abs(dx) / a) ** 4 + (Math.abs(dz) / b) ** 4 < 1 + 0.7 * n, ci = (dx, dz, r) => Math.hypot(dx, dz) < r * (1 + 0.32 * n);
      return se(x - 500, z - 3600, 1400, 310) || ci(x + 1460, z - 3400, 175) || ci(x - 2000, z - 3400, 265)
        || ci(x - 230, z - 900, 155) || se(x + 1225, z - 1575, 580, 880) || ci(x - 2700, z - 3000, 225) || se(x + 2085, z - 1010, 190, 500);
    },
  },
  alpine: {
    lat: 46.3, lon: 7.4, treeLine: 1900, W: 0,
    h(x, z) {
      const t = clamp((z + 2700) / 5700, 0, 1);
      let base = 1150 + 1850 * Math.pow(1 - t, 1.6);
      if (z < -2700) base = 3000 - (-2700 - z) * 0.55;
      // Toppen er en tind, nederst er fjellet bredt
      const cx = 500 * (1 - t), wid = 1300 + 1900 * t, lat = Math.exp(-Math.pow(x - cx, 2) / (2 * wid * wid));
      let h = 1150 + (base - 1150) * (0.42 + 0.58 * lat);
      // Rygger og renner langs fallinjen, tydeligst høyt oppe
      const amp = 210 * Math.pow(1 - t, 0.7) + (z < -2700 ? 120 : 0);
      const w1 = 1 - Math.abs(Math.sin((x + 380 * vnoise(z / 900 + 3, 7)) / 430)), w2 = 1 - Math.abs(Math.sin((x * 0.6 + z * 0.15 + 250 * vnoise(z / 700, 3)) / 260));
      h += amp * (0.7 * w1 * w1 + 0.3 * w2 * w2) - amp * 0.4;
      h += (sfbm(x, z, 4, 1 / 140) - 0.5) * 22 * (0.4 + 0.6 * (1 - t));
      return h + backdrop(x, z, 51) * smooth(4200, 9000, Math.hypot(x, z + 600)) * 0.9;
    },
    clear(x, z) { return z > 2850 && Math.abs(x) < 700; },
  },
};
// Navnene på toppene og stedene på hvert kart
const SYNTH_NAMES = {
  park: { peaks: ['Stomp Peak', 'Kicker Ridge', 'Rail Horn'], place: ['Park Base', 0, 2950] },
  course: { peaks: ['Drop-in Peak', 'Judges Ridge'], place: ['Course Finish', 0, 520] },
  slope: { peaks: ['Kicker Ridge', 'Rail Horn'], place: ['Park Base', 0, 560] },
  bigair: { peaks: ['Arena Crest', 'Tower Peak'], place: ['Big Air Arena', 0, 320] },
  jump: { peaks: ['Hill Top', 'Jumpers Peak'], place: ['Ski Jump Arena', 0, 260] },
  alpine: { peaks: ['Stomp Peak', 'North Tower', 'Grand Couloir', 'Little Horn'], place: ['Alpine Village', 0, 3250] },
  mountain: { peaks: ['Stomp Peak', 'East Tower', 'West Horn', 'Judges Ridge'], place: ['Stomp Village', 230, 3600] },
};
function synthLoad(R) {
  const D = R.synth === 'gen' ? genDef(R.gen) : SYNTH[R.synth], hf = (x, z) => D.h(x, z);
  LATC = D.lat; LONC = D.lon; MX = 111320 * Math.cos(LATC * Math.PI / 180);
  BLDGS.length = 0; BGRID.clear(); ROADS.length = 0;
  HM = new Float32Array(N * N);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) HM[i * N + j] = hf(j * CELL - HALF, i * CELL - HALF);
  // Stomp Mountain: løypene graves ut i terrenget før skogen legges (mountain.js)
  if (R.synth === 'mountain' && typeof mtnGrade === 'function') mtnGrade();
  // Arealdekke: skog under tregrensa der det ikke er for bratt, bart berg i stup, resten åpent (under snøen)
  COVER = new Uint8Array(CR * CR);
  for (let i = 0; i < CR; i++) for (let j = 0; j < CR; j++) {
    const x = (j + 0.5) / CR * S - HALF, z = (i + 0.5) / CR * S - HALF, ii = clamp(Math.floor(i / 2), 1, N - 2), jj = clamp(Math.floor(j / 2), 1, N - 2), k = ii * N + jj;
    const h = HM[k], s = Math.hypot(HM[k + 1] - HM[k - 1], HM[k + N] - HM[k - N]) / (2 * CELL);
    let c = 3;
    if (h < 0.8) c = 7;
    else if (s > (D.rock || 0.95)) c = 5;
    else if (h < D.treeLine - 80 * vnoise(x * 0.01, z * 0.01) && s < (D.fmax || (D.dense ? 0.9 : 0.75)) && sfbm(x, z, 3, 1 / 350) > (D.fthr != null ? D.fthr : D.dense ? 0.14 : 0.42) && !D.clear(x, z)) c = 1;
    COVER[i * CR + j] = c;
  }
  CANOPY = null; TREEH = null;
  // Fjellene rundt
  const nf = 257, sf = 64000; FAR = new Int16Array(nf * nf);
  for (let i = 0; i < nf; i++) for (let j = 0; j < nf; j++) FAR[i * nf + j] = Math.round(hf(j / (nf - 1) * sf - sf / 2, i / (nf - 1) * sf - sf / 2));
  // Toppene: de høyeste lokale toppene i kartet, med god avstand mellom
  const cand = [];
  for (let i = 20; i < N - 20; i += 4) for (let j = 20; j < N - 20; j += 4) {
    const h = HM[i * N + j]; let top = true;
    for (let a = -8; a <= 8 && top; a += 4) for (let b = -8; b <= 8; b += 4) if ((a || b) && HM[(i + a) * N + j + b] > h) { top = false; break; }
    if (top) cand.push({ x: j * CELL - HALF, z: i * CELL - HALF, h });
  }
  cand.sort((a, b) => b.h - a.h);
  // Et laget fjell: navnene kommer fra frøet, og landsbyen ligger på det første tørre stedet nedenfor fjellet
  let names = SYNTH_NAMES[R.synth];
  if (R.synth === 'gen' && !R.names) R.names = genNames(R.gen.seed, R.gen.shape);
  if (R.synth === 'gen') { let pz = 3250; while (pz > 1500 && hf(0, pz) < 10) pz -= 25; names = { peaks: R.names.peaks, place: [R.names.place, 0, pz] }; }
  const peaks = [];
  for (const c of cand) { if (peaks.length >= names.peaks.length) break; if (peaks.some(p => dist2d(p.x, p.z, c.x, c.z) < 1500)) continue; peaks.push({ name: names.peaks[peaks.length], x: Math.round(c.x), z: Math.round(c.z), h: Math.round(c.h) }); }
  const pl = names.place;
  LANDMARKS = [...peaks.map(p => ({ name: p.name, x: p.x, z: p.z, kind: 'peak' })), { name: pl[0], x: pl[1], z: pl[2], kind: 'place' }];
  META = { id: R.id, name: R.name, latc: LATC, lonc: LONC, landmarks: LANDMARKS, top: peaks[0] || { name: pl[0], x: 0, z: 0 }, peaks, lifts: synthLifts(R.synth), start: { x: pl[1], z: pl[2] }, far: { n: nf, s: sf }, synth: R.synth };
  if (!R.cam) R.cam = R.synth === 'gen' ? { tx: 0, tz: -200, dist: 6200, yaw: 0, pitch: 0.42 } : { tx: 0, tz: R.synth === 'park' ? -400 : R.synth === 'alpine' ? -200 : R.synth === 'course' || R.synth === 'slope' ? 100 : 0, dist: R.synth === 'park' || R.synth === 'alpine' ? 6200 : 1600, yaw: 0, pitch: 0.42 };
}
// Heiser som pynt på alpinfjellet (de virker som vanlige heiser)
function synthLifts(kind) {
  if (kind !== 'alpine') return [];
  return [
    { type: 'gondola', name: 'Village Gondola', a: { x: -120, z: 3050 }, b: { x: 260, z: 600 } },
    { type: 'chair6', name: 'Summit Express', a: { x: 300, z: 520 }, b: { x: 560, z: -2100 } },
  ];
}
