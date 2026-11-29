/* ================= Sommersesong ================= */
// Med sommer går sesongen hele året (1. nov – 31. okt). Uten sommer slutter den når snøen smelter i juni.
const settings = () => G.settings || (G.settings = { summer: true });
const seasonDays = () => settings().summer ? 365 : 226;
const isSummer = () => !!(G.today && G.today.summer);
// Sykkelløyper: smale grusstier som bare er åpne når snøen er borte
const BIKE = { hex: 0x7A5230, css: '#7A5230', width: 3.5, maxG: 0.75 };
const BIKE_NAMES = ['Gravel Trail', 'Root Run', 'Mountain Biker', 'Heather Trail', 'Autumn Colors', 'Midnight Sun Trail', 'Birch Path', 'Scree Run'];
const bikeOpen = P => G.today && G.today.snowline > P.maxH + 30;
// Årstiden i bildet: sommergrønt, høstfarger og løv på trærne
function seasonVisual(day) {
  U.uSummer.value = smooth(212, 236, day) * (1 - smooth(300, 318, day));
  U.uFall.value = smooth(298, 315, day) * (1 - smooth(334, 348, day));
  const kind = day < 192 ? 'winter' : day < 218 ? 'bare' : day < 305 ? 'summer' : day < 340 ? 'fall' : day < 356 ? 'bare' : 'winter';
  setTreeSeason(kind);
}
// Hvilke heiser som går om sommeren: gondoler og kabinbaner for turister, stolheiser med sykkelløyper
function summerLift(L) {
  if (L.type === 'tram' || L.type === 'gondola') return true;
  if (onGroundLift(L.type)) return false;
  return L.slopesFrom.some(P => P.bike);
}
function summerNotes() {
  const T = G.today;
  if (T.summer && !G.flags.toldSummer) { G.flags.toldSummer = true; G.flags.toldFirstSnow = false; toast('Summer is here! Build bike trails from the top of a chairlift, and welcome tourists under the midnight sun.', 'gold'); }
  if (!T.summer && G.flags.toldSummer && !G.flags.toldFirstSnow && T.day > 300) { G.flags.toldFirstSnow = true; toast('First snow on the mountain. The winter season is getting close.', 'gold'); }
}
// Syklister: helg, fint vær og en god løype gir mange
function bikeDemand(T, net, weekF) {
  if (!T.summer) return 0;
  const km = net.slopes.filter(P => P.bike && bikeOpen(P)).reduce((s, P) => s + P.len, 0) / 1000;
  if (!km) return 0;
  return 420 * REGION.demand * (1 - Math.exp(-km / 2.5)) * weekF * W_DEMAND[T.weather.type] * (T.weather.type === 'rain' ? 0.6 : 1)
    * clamp(Math.pow(395 / prices().bike, 1.4), 0.15, 2.2) * (0.5 + G.rep) * (1 + promoBoost('ski') * 0.6);
}

/* ---------- Terrengsykkel ---------- */
function bikeMesh() {
  const g = new THREE.Group(), frame = new THREE.MeshLambertMaterial({ color: 0xD12A2F }), dark = new THREE.MeshLambertMaterial({ color: 0x16191C }), grey = new THREE.MeshLambertMaterial({ color: 0x7A838A });
  const tube = (a, b, r, m) => { const v = new THREE.Vector3().subVectors(b, a), c = CYLG(r, r, v.length(), 6); const mm = new THREE.Mesh(c, m); mm.position.copy(a).addScaledVector(v, 0.5); mm.quaternion.setFromUnitVectors(_up, v.normalize()); g.add(mm); };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const bb = V3(0, 0.33, 0), seat = V3(0, 0.88, -0.18), head = V3(0, 0.82, 0.42), rearA = V3(0, 0.34, -0.55), frontA = V3(0, 0.34, 0.62);
  tube(bb, seat, 0.025, frame); tube(bb, head, 0.03, frame); tube(seat, head, 0.025, frame);
  tube(bb, rearA, 0.018, frame); tube(seat, rearA, 0.016, frame); tube(head, frontA, 0.022, grey);
  tube(V3(-0.36, 0.98, 0.45), V3(0.36, 0.98, 0.45), 0.014, dark); tube(head, V3(0, 0.98, 0.45), 0.02, dark);
  g.add(box(0.12, 0.04, 0.26, dark, 0, 0.91, -0.2));
  const wheels = [];
  for (const z of [-0.55, 0.62]) {
    const w = new THREE.Group(); w.position.set(0, 0.34, z);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.045, 6, 20), dark); tire.rotation.y = Math.PI / 2; w.add(tire);
    for (let k = 0; k < 3; k++) { const s = box(0.01, 0.6, 0.02, grey, 0, 0, 0); s.rotation.x = k * Math.PI / 3; w.add(s); }
    g.add(w); wheels.push(w);
  }
  const crank = new THREE.Group(); crank.position.copy(bb);
  crank.add(box(0.02, 0.34, 0.04, grey, 0.07, 0, 0)); crank.add(box(0.02, 0.34, 0.04, grey, -0.07, 0, 0));
  g.add(crank);
  g.userData = { wheels, crank };
  return g;
}
