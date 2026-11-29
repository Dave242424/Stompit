/* ================= Spøkelsesløper ================= */
// Din beste tur i hvert renn tas opp og spilles av som en gjennomsiktig løper. Mellomtidene viser om du er foran eller bak.
const GHOST_KEY = 'tromso-skitycoon-ghosts', GHOST_MODES = ['stand', 'tuck', 'skate', 'dpole'];
let ghostStore = (() => { try { return JSON.parse(localStorage.getItem(GHOST_KEY) || '{}'); } catch (e) { return {}; } })();
const ghostKey = C => `${REGION.id}:${C.E.id}:${C.P ? 'p' + C.P.id : C.X ? 'x' + C.X.id : C.peak || 'park'}`;
const ghostLower = C => C.kind === 'race' || C.kind === 'xc' || C.kind === 'cross' || C.kind === 'peakrun' || !!(C.E && C.E.preset && C.kind !== 'park');
function ghostStart(C) {
  // Den uendelige løypa går i ring, så der er det ikke noe spøkelse å kjøre mot
  if (C.kind === 'endless') { C.rec = null; C.ghost = null; return; }
  C.rec = { dt: C.kind === 'xc' ? 0.25 : 0.125, f: [], next: 0, s: {} };
  C.ghost = ghostStore[ghostKey(C)] || null; C.splitMsg = null;
  if (C.ghost && !C.gc) {
    C.gc = makeCrowd(1, ['torso', 'head', 'hat', 'upper', 'fore', 'thigh', 'shin', 'boot', 'ski', 'pole'], compGroup);
    for (const k in C.gc.m) { const m = C.gc.m[k].material; m.transparent = true; m.opacity = 0.42; m.depthWrite = false; }
    crowdColors(C.gc, 0, { jacket: '#9FE6FF', pants: '#9FE6FF', hat: '#E6FBFF', ski: '#E6FBFF', skin: '#E6FBFF', dark: '#9FE6FF', pole: '#E6FBFF' }); crowdFlush(C.gc, true);
  }
}
// Hva kroppen gjør akkurat nå, i en kode som spøkelset kan spille av
function ghostMode() { return sk.tech === 'skate' ? 2 : sk.tech === 'pole' ? 3 : sk.tuck ? 1 : 0; }
function ghostStep(C, dt) {
  const R = C.rec; if (!R) return;
  const running = C.count <= 0 && !C.done;
  if (running && C.t >= R.next) {
    R.next += R.dt;
    const p = sk.pos, r1 = v => Math.round(v * 10) / 10;
    R.f.push(r1(p.x), r1(p.y), r1(p.z), Math.round(sk.psi * 100) / 100, ghostMode(), Math.round((sk.pose ? sk.pose.lean : 0) * 100) / 100);
  }
  const Gh = C.ghost; if (!Gh || !C.gc) return;
  const n = Gh.f.length / 6, ft = (running || C.done ? C.t : 0) / Gh.dt, i = Math.min(Math.floor(ft), n - 1), j = Math.min(i + 1, n - 1), u = clamp(ft - i, 0, 1), F = Gh.f;
  const R3 = C.gc.rig, a = i * 6, b = j * 6;
  let psiD = F[b + 3] - F[a + 3]; while (psiD > Math.PI) psiD -= TAU; while (psiD < -Math.PI) psiD += TAU;
  R3.root.position.set(lerp(F[a], F[b], u), lerp(F[a + 1], F[b + 1], u) + 0.02, lerp(F[a + 2], F[b + 2], u));
  R3.root.rotation.set(0, F[a + 3] + psiD * u, F[a + 5] || 0);
  const md = GHOST_MODES[F[a + 4]] || 'stand';
  figPose(R3, md, md === 'dpole' ? (U.uTime.value * 0.9) % 1 : U.uTime.value * 5.5, { len: C.kind === 'xc' ? 1.9 : 1.65, pole: C.kind === 'xc' ? 1.45 : 1.15 });
  crowdWrite(C.gc, 0, ft >= n - 1 && C.t > 2 ? { torso: 1, head: 1, hat: 1, upper: 1, fore: 1, thigh: 1, shin: 1, boot: 1, ski: 1, pole: 1 } : null); crowdFlush(C.gc);
}
// Mellomtid ved en port eller etter en runde, sammenlignet med spøkelset
function ghostSplit(C, id, t) {
  if (!C.rec) return;
  C.rec.s[id] = t;
  const g = C.ghost && C.ghost.s && C.ghost.s[id];
  if (g == null) return;
  const d = t - g;
  C.splitMsg = { txt: (d <= 0 ? '−' : '+') + NF2.format(Math.abs(d)), good: d <= 0, until: C.t + 3 };
}
function ghostHUD(C) {
  const M = C.splitMsg;
  if (M && C.t < M.until) return ` · <b class="${M.good ? 'pos' : 'neg'}">${M.txt}</b> vs. best`;
  return C.ghost ? ' · ghost: your best' : '';
}
// Etter målgang: er turen bedre enn den forrige, blir den det nye spøkelset
function ghostSave(C, v) {
  if (!C.rec || !C.rec.f.length) return '';
  const key = ghostKey(C), old = ghostStore[key], better = !old || (ghostLower(C) ? v < old.v : v > old.v);
  if (!better) return '';
  ghostStore[key] = { v, dt: C.rec.dt, f: C.rec.f, s: C.rec.s, at: Date.now() };
  // Behold de tolv siste, så lagringen ikke blir for stor
  const keys = Object.keys(ghostStore).sort((a, b) => (ghostStore[b].at || 0) - (ghostStore[a].at || 0));
  for (const k of keys.slice(12)) delete ghostStore[k];
  try { localStorage.setItem(GHOST_KEY, JSON.stringify(ghostStore)); } catch (e) { /* for stort eller blokkert */ }
  return old ? 'better' : 'first';
}
