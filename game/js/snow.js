/* ================= Vær og snøforhold ================= */
const WEATHER_P = {
  summer: { clear: 0.34, cloudy: 0.3, rain: 0.2, fog: 0.08, wind: 0.08 },
  winter: { clear: 0.17, cold: 0.1, cloudy: 0.24, fog: 0.06, snow: 0.22, wind: 0.08, storm: 0.08, rain: 0.05 },
  spring: { clear: 0.36, cold: 0.02, cloudy: 0.25, fog: 0.07, snow: 0.1, wind: 0.07, storm: 0.03, rain: 0.1 },
};
const W_DEMAND = { clear: 1.15, cold: 0.75, cloudy: 1, fog: 0.85, snow: 0.9, wind: 0.75, storm: 0.35, rain: 0.45 };
const W_TOUR = { clear: 1.3, cold: 1.15, cloudy: 0.9, fog: 0.35, snow: 0.6, wind: 0.5, storm: 0.15, rain: 0.4 };
const W_GREY = { clear: 0, cold: 0, cloudy: 0.4, fog: 0.55, snow: 0.6, wind: 0.2, storm: 0.75, rain: 0.65 };
const W_FOG = { clear: 4e-5, cold: 3.2e-5, cloudy: 5.5e-5, fog: 1.3e-3, snow: 8e-5, wind: 5e-5, storm: 1.2e-4, rain: 9e-5 };
const weatherName = W => W.type === 'rain' && W.temp > 2 ? 'Rain' : WEATHER_NAME[W.type];
const fmtTemp = t => (t > 0 ? '+' : t < 0 ? '−' : '') + Math.abs(Math.round(t)) + ' °C';

/* ---------- Snøforhold ---------- */
// fric: friksjon, grip: sidefeste, turn: hvor lett det er å svinge, sink: hvor dypt skiene går ned (m), bump: ujevnhet, spray: snøsprut
const COND = {
  groomed: { name: 'Fresh groomed', fric: 1, grip: 1, turn: 1, sink: 0, bump: 0, spray: 0.6, sat: [0.03, 0.03, 0.02], css: '#2C8A57' },
  packed: { name: 'Skied out', fric: 1.05, grip: 0.92, turn: 0.95, sink: 0, bump: 0.12, spray: 0.7, sat: [0, 0.01, 0.01], css: '#5D7480' },
  moguls: { name: 'Moguls', fric: 1.25, grip: 0.9, turn: 0.85, sink: 0, bump: 0.75, gap: 3.6, spray: 0.8, sat: [-0.06, -0.02, 0.02], css: '#7A5BA8' },
  hard: { name: 'Hardpack', fric: 0.85, grip: 0.7, turn: 0.9, sink: 0, bump: 0.08, spray: 0.3, sat: [-0.01, 0, 0.01], css: '#5A87A8' },
  ice: { name: 'Icy', fric: 0.7, grip: 0.42, turn: 0.8, sink: 0, bump: 0.1, spray: 0.15, sat: [-0.06, -0.04, -0.02], css: '#3B7FB8', icy: true },
  slush: { name: 'Slush', fric: 2.3, grip: 0.88, turn: 0.72, sink: 0.1, bump: 0.25, spray: 1.1, sat: [-0.03, -0.03, -0.02], css: '#9A8A5A' },
  newsnow: { name: 'Fresh snow', fric: 1.45, grip: 1, turn: 0.95, sink: 0.12, bump: 0, spray: 1.5, sat: [0, 0.03, 0.05], css: '#2F86C9' },
  powder: { name: 'Powder', fric: 1.7, grip: 1, turn: 0.92, sink: 0.3, bump: 0, spray: 2.2, css: '#2F86C9' },
  crust: { name: 'Crust', fric: 1.05, grip: 0.62, turn: 0.45, sink: 0, bump: 0.35, gap: 5, spray: 0.4, css: '#B07A2A', crust: true },
  windpack: { name: 'Wind-packed', fric: 1, grip: 0.78, turn: 0.78, sink: 0, bump: 0.45, gap: 6, spray: 0.5, css: '#6C7F8C' },
  wet: { name: 'Wet sticky snow', fric: 2.1, grip: 0.95, turn: 0.68, sink: 0.14, bump: 0.15, spray: 1.2, css: '#9A8A5A' },
  old: { name: 'Old snow', fric: 1.15, grip: 0.88, turn: 0.88, sink: 0.04, bump: 0.18, gap: 7, spray: 0.7, css: '#6C7F8C' },
  dirt: { name: 'Bare ground', fric: 1.3, grip: 1.1, turn: 1.05, sink: 0, bump: 0.3, gap: 4, spray: 0, css: '#6B8A3A' },
  thin: { name: 'Thin cover', fric: 3.4, grip: 0.8, turn: 0.75, sink: 0, bump: 0.55, gap: 3, spray: 0.2, css: '#8A5A3A' },
};
const snowSt = () => G.snowSt || (G.snowSt = { fresh: 12, depth: 60, crust: 0, ice: 0, wind: 0, wet: 0, prevTemp: -3, prevType: 'clear', day: -1 });
// Kalles når en ny dag starter: snøen setter seg, fryser, blåser eller får nysnø
function snowDay() {
  const T = G.today, W = T.weather, S = snowSt();
  if (S.day !== T.day || S.season !== G.season) {
    S.day = T.day; S.season = G.season;
    const t = W.temp;
    S.fresh *= t > 0 ? 0.25 : W.type === 'wind' || W.type === 'storm' ? 0.5 : 0.62;
    S.fresh += W.fresh;
    S.depth = clamp(S.depth + W.fresh * 0.45 - Math.max(0, t) * 2.5, 15, 320);
    if (S.prevTemp > 0 && t < -1) S.crust = 1;
    S.crust *= Math.max(0, 1 - W.fresh / 12);
    if (t > 1) S.crust *= 0.3;
    if ((S.prevType === 'rain' || S.prevTemp > 1) && t < 0) S.ice = 1; else S.ice *= W.fresh > 3 ? 0.3 : 0.75;
    S.wind = W.type === 'storm' || W.type === 'wind' ? 1 : S.wind * 0.8;
    S.wet = clamp((t + 0.5) / 3, 0, 1) * (W.type === 'rain' ? 1 : 0.8);
    S.prevTemp = t; S.prevType = W.type;
    groomNight();
  }
  snowNow();
}
// Vårsola gjør snøen våt midt på dagen
function wetNow() {
  const S = snowSt(), T = G.today; if (!T) return S.wet;
  const mo = new Date(T.date).getMonth(), sunny = T.weather.type === 'clear' || T.weather.type === 'cloudy';
  return Math.max(S.wet, mo >= 3 && mo <= 5 && sunny ? smooth(8, 26, sunElev(minuteOf())) * 0.75 : 0);
}
function slopeCond(P) {
  const S = snowSt(), T = G.today; if (!T) return 'groomed';
  if (P.bike) return 'dirt';
  if (!snowOK(P)) return T.summer ? 'dirt' : 'thin';
  if (wetNow() > 0.6) return 'slush';
  if (S.ice > 0.5 && T.weather.temp < 0) return P.groomed && P.wear < 0.5 ? 'hard' : 'ice';
  if (T.weather.fresh > 3 && (!P.groomed || P.wear > 0.25)) return 'newsnow';
  if (P.groomed && P.wear < 0.35) return 'groomed';
  if (P.diff >= 2 && P.wear > 0.6 && !P.sled) return 'moguls';
  return 'packed';
}
function offCond(x, z) {
  const S = snowSt(), T = G.today; if (!T) return 'powder';
  const h = hAt(x, z), [i, j] = cellOf(x, z), k = i * N + j, forest = FOREST[k] > 110, alpine = !forest && h > 330;
  if (h < T.snowline - 20) return T.summer ? 'dirt' : 'thin';
  if (wetNow() > 0.55) return 'wet';
  if (S.fresh > 8 && (forest || !alpine || S.wind < 0.5)) return 'powder';
  if (alpine && S.wind > 0.5) return 'windpack';
  if (S.crust > 0.5) return 'crust';
  if (S.fresh > 3) return 'powder';
  return 'old';
}
const powderDepth = () => Math.round(clamp(snowSt().fresh, 0, 80));
// Oppdaterer skyggeleggerne: global snø i terrenget og løypenes tilstand
function snowNow() {
  if (!G.today) return;
  const S = snowSt(), wet = wetNow();
  U.uFresh.value = clamp(S.fresh / 25, 0, 1);
  U.uWet.value = wet;
  U.uCrust.value = S.crust * (1 - clamp(S.fresh / 10, 0, 1));
  U.uWindPack.value = S.wind;
  for (const P of [...G.slopes, ...XCS()]) {
    P.cond = slopeCond(P);
    const u = P.ribbon && P.ribbon.material.uniforms; if (!u) continue;
    u.uWear.value = P.groomed ? P.wear : Math.max(P.wear, 0.45);
    u.uIce.value = P.cond === 'ice' ? 1 : P.cond === 'hard' ? 0.45 : 0;
    u.uSlush.value = P.cond === 'slush' ? 1 : 0;
    u.uFreshP.value = P.cond === 'newsnow' ? 1 : P.groomed ? 0 : clamp(S.fresh / 30, 0, 0.6);
    u.uMogul.value = P.cond === 'moguls' ? 1 : P.diff === 3 && !P.groomed && !P.bike ? 0.6 : 0;
    // Om sommeren er alpinløypene gress, og sykkelløypene ligger under snøen om vinteren
    P.ribbon.visible = P.bike ? bikeOpen(P) : snowOK(P) || !G.today.summer;
  }
}
// Hva skiløperen står i akkurat nå
function skierCond() {
  if (sk.ride) return null;
  // Rennbanene er preparert til konkurransen, uansett vær
  if (sk.comp && (sk.comp.kind === 'bigair' || sk.comp.kind === 'cross' || sk.comp.kind === 'parallel')) return { id: 'groomed', ...COND.groomed, piste: true };
  if (JUMPS().length && jumpQuery(sk.pos.x, sk.pos.z)) return { id: 'groomed', ...COND.groomed, piste: true };
  // Ferdige løyper: nypreparert i løypa og lett pudder utenfor, så alle får samme forhold
  if (sk.comp && sk.comp.E.preset) return sk.piste ? { id: 'groomed', ...COND.groomed, piste: true } : { id: 'powder', ...COND.powder, piste: false, sink: 0.2 };
  const P = sk.piste;
  if (P && P.cond) return { id: P.cond, ...COND[P.cond], piste: true };
  const id = offCond(sk.pos.x, sk.pos.z), C = { id, ...COND[id], piste: false };
  if (id === 'powder') C.sink = clamp(powderDepth() / 100, 0.08, 0.55);
  return C;
}
