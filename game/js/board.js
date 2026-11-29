/* ================= Toppløp og felles toppliste ================= */
// Toppløp: fra en fjelltopp ned under en fast høyde, på tid. Terrenget er likt for alle, så tidene kan sammenlignes.
// Topplisten deles av alle som åpner spillet: hver spiller har ett dokument (board/<id>) med beste tid per toppløp.
// Alle som er logget inn kan lese den. Om du får lagre tider, avgjør tilgangen din til artefakten.
let BOARD = null;
const peakKey = i => `peak-${REGION.id}-${i}`;
const peakFinish = h => Math.round(h - clamp((h - 60) * 0.55, 200, 600));
async function boardInit() {
  if (!window.claude || typeof window.claude.use !== 'function') return;
  const db = await window.claude.use('db'); if (!db) return;
  const user = await window.claude.use('user'), uid = user ? await user.id() : null;
  BOARD = { db, user, uid, docs: {}, canWrite: !!uid, names: {} };
  db.collection('board').onSnapshot(snap => {
    const d = {};
    for (const doc of snap.docs) if (doc.exists) d[doc.id] = doc.data();
    BOARD.docs = d; boardNames();
    if (mode === 'build' && panelState.skiStart) renderPanel();
  }, () => { BOARD.dead = true; });
}
// Navnene: kallenavnet spilleren har gitt skiløperen sin, ellers navnet fra kontoen
async function boardNames() {
  if (!BOARD || !BOARD.user) return;
  const ids = Object.keys(BOARD.docs); if (!ids.length) return;
  const ps = await BOARD.user.profiles(ids);
  for (const id of ids) BOARD.names[id] = (ps[id] && ps[id].name) || '';
}
const boardName = id => { const d = BOARD.docs[id] || {}, nick = typeof d.nick === 'string' ? d.nick.trim().slice(0, 24) : ''; return nick || BOARD.names[id] || 'Skier'; };
// Beste tider for ett toppløp, raskest først. Dataene kommer fra andre spillere, så alt sjekkes.
// byPts: resultatet er poeng (flest er best) i stedet for tid
function boardTop(key, n = 10, byPts = false) {
  if (!BOARD) return [];
  const out = [];
  for (const [id, d] of Object.entries(BOARD.docs)) { const r = d && d.runs && d.runs[key]; if (r && typeof r.t === 'number' && isFinite(r.t) && (byPts ? r.t > 0 && r.t < 1e6 : r.t > 5 && r.t < 3600)) out.push({ id, t: r.t, me: id === BOARD.uid }); }
  return out.sort((a, b) => byPts ? b.t - a.t : a.t - b.t).slice(0, n);
}
async function boardSubmit(key, t, byPts = false) {
  if (!BOARD || !BOARD.uid) return 'av';
  if (!BOARD.canWrite) return 'lese';
  const mine = BOARD.docs[BOARD.uid] || {}, runs = Object.assign({}, mine.runs || {}), prev = runs[key], nick = (avatar.name || '').trim().slice(0, 24);
  const worse = prev && typeof prev.t === 'number' && (byPts ? prev.t >= t : prev.t <= t);
  if (worse && mine.nick === nick) return 'treg';
  if (!worse) runs[key] = { t: Math.round(t * 100) / 100, at: Date.now() };
  try { await BOARD.db.doc('board/' + BOARD.uid).set({ nick, runs }); return 'lagret'; }
  catch (e) { if (e && (e.code === 'invalid_argument' || e.code === 'not_granted')) BOARD.canWrite = false; return 'lese'; }
}

/* ---------- Toppløpet ---------- */
function startPeakRun(i) {
  const pk = (META.peaks || [])[i]; if (!pk) return;
  const h = hAt(pk.x, pk.z), q = peakSpot(pk);
  const E = { id: peakKey(i), name: `Peak run from ${pk.name}`, kind: 'peakrun', prize: [], spect: 0, field: 0 };
  const C = { E, kind: 'peakrun', official: false, peak: pk.name, peakI: i, finishH: peakFinish(h), limit: 900, start: { x: q.x, z: q.z, psi: null } };
  alpineGear(); enterSki(q.x, q.z, null, E.name);
  C.start.psi = sk.psi;
  sk.comp = C; buildCompMeshes(C); resetComp();
  flash(E.name, `Timed, down below ${NF.format(C.finishH)} m`, 1.6);
}
function finishPeakRun(C) {
  C.done = true; sfx('finish'); sk.vel.multiplyScalar(0.3);
  const ok = C.t < C.limit, t = C.t, ev = evState(), prev = ev.best[C.E.id], better = ok && (prev == null || t < prev);
  if (better) ev.best[C.E.id] = t;
  const gs = ok ? ghostSave(C, t) : '';
  saveLocal();
  const show = status => {
    const top = boardTop(C.E.id), rank = BOARD ? boardTop(C.E.id, 1000).findIndex(r => r.me) + 1 : 0;
    const note = !BOARD ? 'The leaderboard is shared when the game is opened on claude.ai and you are signed in. Your best time is saved on this device.'
      : status === 'lese' ? 'You can see the leaderboard, but only the game’s owner and people invited as editors can post times.'
      : status === 'lagret' ? 'Your time is on the shared leaderboard.' : status === 'treg' ? 'You already have a faster time on the leaderboard.' : '';
    const rows = top.map((r, k) => `<tr class="${r.me ? 'me' : ''}"><td>${k + 1}</td><td>${esc(boardName(r.id))}</td><td>${fmtRace(r.t)}</td></tr>`).join('');
    showModal(`<div class="card" role="dialog" aria-modal="true" aria-label="Peak run"><div class="hero" style="background:radial-gradient(110% 90% at 50% -20%,rgba(240,185,76,.38),transparent 60%),var(--night)">
      <div class="eyebrow">Peak run · ${esc(C.peak)}</div><h1>${ok ? fmtRace(t) : 'Did not finish'}</h1>
      <p class="lede">${ok ? `Down below ${NF.format(C.finishH)} m.${better && prev != null ? ' New personal best!' : prev != null ? ` Your best is ${fmtRace(Math.min(prev, t))}.` : ''}${gs === 'first' ? ' The run is saved as a ghost.' : gs === 'better' ? ' The ghost has been replaced by this run.' : ''}${rank ? ` You are ${ordinal(rank)} on the leaderboard.` : ''}` : 'Time ran out.'}</p></div>
      <div class="body">${top.length ? `<div class="sec">Shared leaderboard</div><table class="days results"><thead><tr><th>#</th><th>Name</th><th>Time</th></tr></thead><tbody>${rows}</tbody></table>` : ''}
      ${note ? `<p class="muted">${note}</p>` : ''}
      <div class="btnrow"><button class="btn pri" data-m="again" data-primary>Run again</button><button class="btn" data-m="back">Back to the resort</button></div></div></div>`,
      m => { if (m === 'again' && sk.comp) resetComp(); else exitSki(); });
  };
  if (ok && BOARD) boardSubmit(C.E.id, t).then(show); else show(BOARD ? 'av' : '');
}
function peakHUD(C) {
  const top = boardTop(C.E.id, 1)[0], best = evState().best[C.E.id];
  const rec = top ? ` · record ${fmtRace(top.t)} (${esc(boardName(top.id))})` : best != null ? ` · your best ${fmtRace(best)}` : '';
  return `<b>Peak run from ${esc(C.peak)}</b><span class="num">${fmtRace(C.t)}</span><small>Finish below ${NF.format(C.finishH)} m · now ${NF.format(Math.round(sk.pos.y))} m${rec}${ghostHUD(C)}</small>`;
}
// Knappene i startpanelet: én per fjelltopp med rekorden ved siden av
function peakRunButtons() {
  const pks = (META.peaks || []).map((pk, i) => ({ pk, i })).filter(o => hAt(o.pk.x, o.pk.z) > 300 && inMap(o.pk.x, o.pk.z, 200));
  if (!pks.length) return '';
  let s = `<div class="sec">Timed peak runs</div>`;
  for (const { pk, i } of pks) {
    const top = boardTop(peakKey(i), 1)[0], best = evState().best[peakKey(i)];
    const rec = top ? `record ${fmtRace(top.t)} · ${esc(boardName(top.id))}` : best != null ? `your best ${fmtRace(best)}` : `${NF.format(Math.round(hAt(pk.x, pk.z)))} m`;
    s += `<button class="btn" data-act="peakrun" data-i="${i}"><span>From ${esc(pk.name)}</span><span class="muted">${rec}</span></button>`;
  }
  return s + `<p class="muted">${BOARD ? 'The leaderboard is shared with everyone who opens the game.' : 'The leaderboard is shared when the game is opened on claude.ai and you are signed in.'}</p>`;
}
