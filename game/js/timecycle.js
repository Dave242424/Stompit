/* ================= Fargemanus: tid på døgnet og vær ================= */
// Som i store spill med dag og natt: lyset regnes ut fra sola, men stemningen bestemmes time for time og vær for vær,
// som i et filmmanus. Her ligger eksponering, fargetoning i skygger (lift), mellomtoner (gamma) og lys (gain), metning,
// kontrast, glød, dis i lufta og hvor sterke lysstrålene er. Verdiene blandes jevnt etter solhøyden, og været legger
// seg oppå. Alt endrer seg mykt over tid, så det aldri hopper.
//   [solhøyde, eksponering, lift, gamma, gain, metning, kontrast, glød, dis, lysstråler]
const TC_KEYS = [
  [-14, 1.1, [0.0, 0.012, 0.034], [1, 1, 0.97], [0.86, 0.93, 1.1], 0.82, 1.04, 1.35, 0.9, 0],
  [-5, 1.05, [0.012, 0.0, 0.03], [1, 0.99, 0.97], [0.98, 0.92, 1.06], 0.95, 1.03, 1.15, 1.0, 0.15],
  [0, 1.02, [0.02, 0.004, 0.02], [0.98, 1, 1.02], [1.1, 0.97, 0.86], 1.12, 1.07, 1.3, 1.15, 1.0],
  [5, 1.0, [0.012, 0.006, 0.016], [0.99, 1, 1.01], [1.07, 1.0, 0.9], 1.1, 1.06, 1.12, 1.1, 0.9],
  [15, 0.97, [0.0, 0.006, 0.014], [1, 1, 1], [1.03, 1.0, 0.95], 1.05, 1.06, 1.0, 1.0, 0.6],
  [35, 0.95, [0.0, 0.004, 0.012], [1, 1, 1], [1.0, 1.0, 0.98], 1.02, 1.07, 0.92, 0.95, 0.35],
];
// Været: grått vær flater ut og kjøler ned, tåke og snø tar fargen ut, klar kulde gir litt ekstra kontrast
const TC_WEATHER = {
  clear: { exp: 1, sat: 1, con: 1, bloom: 1, haze: 1, shaft: 1, cool: 0 },
  cold: { exp: 1, sat: 1.02, con: 1.02, bloom: 1, haze: 0.85, shaft: 1, cool: 0.35 },
  cloudy: { exp: 1.05, sat: 0.88, con: 0.94, bloom: 0.9, haze: 1.1, shaft: 0.45, cool: 0.3 },
  wind: { exp: 1.02, sat: 0.95, con: 0.98, bloom: 1, haze: 1.15, shaft: 0.7, cool: 0.2 },
  fog: { exp: 1.08, sat: 0.74, con: 0.86, bloom: 1.15, haze: 1.0, shaft: 0.7, cool: 0.3 },
  snow: { exp: 1.1, sat: 0.72, con: 0.9, bloom: 0.95, haze: 1.0, shaft: 0.15, cool: 0.6 },
  storm: { exp: 1.12, sat: 0.65, con: 0.88, bloom: 0.9, haze: 1.0, shaft: 0.05, cool: 0.8 },
  rain: { exp: 1.06, sat: 0.8, con: 0.92, bloom: 0.9, haze: 1.1, shaft: 0.2, cool: 0.5 },
};
const TC = { exp: 1, lift: new THREE.Vector3(), gamma: new THREE.Vector3(1, 1, 1), gain: new THREE.Vector3(1, 1, 1), sat: 1, con: 1, bloom: 1, haze: 1, shaft: 0, init: false };
const _tcT = { lift: new THREE.Vector3(), gamma: new THREE.Vector3(), gain: new THREE.Vector3() }, _tcv = new THREE.Vector3();
function tcTarget(el, weather) {
  let a = TC_KEYS[0], b = TC_KEYS[TC_KEYS.length - 1];
  if (el <= a[0]) b = a; else if (el >= b[0]) a = b;
  else for (let i = 0; i < TC_KEYS.length - 1; i++) if (el >= TC_KEYS[i][0] && el < TC_KEYS[i + 1][0]) { a = TC_KEYS[i]; b = TC_KEYS[i + 1]; break; }
  const t = a === b ? 0 : smooth(0, 1, (el - a[0]) / (b[0] - a[0])), L = i => lerp(a[i], b[i], t);
  const V = (i, out) => out.set(lerp(a[i][0], b[i][0], t), lerp(a[i][1], b[i][1], t), lerp(a[i][2], b[i][2], t));
  const W = TC_WEATHER[weather] || TC_WEATHER.clear, T = _tcT;
  T.exp = L(1) * W.exp; V(2, T.lift); V(3, T.gamma); V(4, T.gain);
  T.sat = L(5) * W.sat; T.con = 1 + (L(6) - 1) * W.con; T.bloom = L(7) * W.bloom; T.haze = L(8) * W.haze; T.shaft = L(9) * W.shaft;
  if (W.cool) { T.gain.lerp(_tcv.set(0.96, 0.99, 1.05), W.cool * 0.6); T.lift.lerp(_tcv.set(0.0, 0.01, 0.03), W.cool * 0.5); }
  return T;
}
// Kalles hver ramme fra himmelen: glir mykt mot målet (k = hvor fort)
function tcUpdate(el, weather) {
  const T = tcTarget(el, weather), k = TC.init ? 0.04 : 1; TC.init = true;
  for (const f of ['exp', 'sat', 'con', 'bloom', 'haze', 'shaft']) TC[f] = lerp(TC[f], T[f], k);
  TC.lift.lerp(T.lift, k); TC.gamma.lerp(T.gamma, k); TC.gain.lerp(T.gain, k);
  if (typeof U !== 'undefined' && U.uHaze) U.uHaze.value = TC.haze;
}
