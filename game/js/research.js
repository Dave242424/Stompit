/* ================= Forskning: treet, køen og forslag ================= */
// Forskningen vises som et tre: én kolonne per gren, med linjer fra det som kreves til det som låses opp. Du kan
// legge forskning i kø (det som kreves legges inn først), og neste i køen starter av seg selv når en er ferdig.
// Spillet foreslår hva som passer anlegget ditt nå.
const TECH_UNL = {
  carpet: 'New lift: Magic carpet', chair: 'New lift: Chairlift', rfid: '+15 % capacity on every lift', gondola: 'New lift: Gondola',
  chair6: 'New lift: Express chair', service: '−25 % lift running costs', wind: 'Lifts below 900 m run in storms', tram: 'New lift: Cable car',
  lights: 'Floodlit pistes and trails', snow: 'Snow guns on pistes', snow2: '−40 % snow cost, guns run in May', park: 'Big jumps and a halfpipe',
  jump: 'K90 and K120 ski jumps', aval: 'Snow fences and blasting', groom: 'Groom black pistes', hotel: 'New building: Hotel',
  school: '+10 % guests, happier beginners', aurora: '+30 % tourists',
};
const TECH_BRANCHES = [['Lifts', '#5DC0FA'], ['Pistes and snow', '#5BE3A0'], ['Guests', '#F0B94C']];
const rq = () => (G.research.queue || (G.research.queue = []));
// Rekkefølgen for å nå id: først det som kreves (som ikke er gjort), så id selv
function techPath(id, out = []) {
  const t = techById(id); if (!t || has(id) || out.includes(id)) return out;
  for (const r of t.req) techPath(r, out);
  out.push(id); return out;
}
function queueResearch(id) {
  const Q = rq(), add = techPath(id).filter(x => x !== G.research.active && !Q.includes(x));
  Q.push(...add);
  if (!G.research.active) startNextResearch();
  return add.length;
}
function unqueueResearch(id) {
  const Q = rq(), i = Q.indexOf(id); if (i < 0) return;
  // Det som krever denne, må ut av køen også
  const drop = new Set([id]); let more = true;
  while (more) { more = false; for (const x of Q) if (!drop.has(x) && techById(x).req.some(r => drop.has(r))) { drop.add(x); more = true; } }
  G.research.queue = Q.filter(x => !drop.has(x));
}
// Neste i køen som kan startes. Har du ikke råd, venter den (og sier fra én gang).
function startNextResearch() {
  const R = G.research, Q = rq(); if (R.active) return;
  while (Q.length && has(Q[0])) Q.shift();
  if (!Q.length) return;
  const t = techById(Q[0]);
  if (!techReady(t)) return;
  if (G.money < t.cost) { if (R.waitFor !== t.id) { R.waitFor = t.id; toast(`Next in the research queue: ${t.name} (${kr(t.cost)}). It starts when you can afford it.`); } return; }
  R.waitFor = null; Q.shift(); startResearch(t.id);
}
// Forslag: det som hjelper anlegget mest akkurat nå
function recommendTech() {
  const ready = TECH.filter(t => !has(t.id) && techReady(t) && t.id !== G.research.active && !rq().includes(t.id)); if (!ready.length) return null;
  const T = G.today || {}, lit = G.slopes.some(P => P.lit), dark = typeof sunOK === 'function' && !sunOK(720);
  const lines = G.lifts.reduce((m, L) => Math.max(m, L.queue ? queueMin(L).min : 0), 0);
  const score = t => ({
    lights: dark && !lit ? 9 : 2, snow: (T.snowline || 0) > 150 ? 7 : 3, carpet: 5, chair: G.lifts.length >= 1 ? 6 : 4, rfid: lines > 8 ? 8 : 3,
    gondola: 4, school: 5, hotel: G.money > 30e6 ? 5 : 2, park: 4, aurora: lit && (REGION.clim || {}).aurora !== false ? 5 : 1, service: G.lifts.length > 4 ? 6 : 1,
    groom: G.slopes.some(P => P.diff === 3) ? 6 : 1, aval: (T.aval || 0) >= 3 ? 7 : 2,
  }[t.id] || 2) - t.cost / 4e6;
  const best = ready.sort((a, b) => score(b) - score(a))[0];
  const why = {
    lights: 'It is dark most of the day. Lit pistes stay open.', snow: 'The snow is thin low down. Snow guns open the pistes earlier.',
    rfid: 'The lift lines are long. Faster boarding helps right away.', carpet: 'Beginners and families love a magic carpet.',
    chair: 'Chairlifts carry far more than T-bars.', school: 'More guests and happier beginners.', service: 'You have many lifts. This cuts the running costs.',
    groom: 'Your black pistes get bumpy without winch grooming.', aval: 'The avalanche danger is high.', aurora: 'Lit pistes and northern lights draw tourists.',
  }[best.id] || TECH_UNL[best.id];
  return { t: best, why };
}
function techState(t) {
  const R = G.research, qi = rq().indexOf(t.id);
  return has(t.id) ? 'done' : R.active === t.id ? 'run' : qi >= 0 ? 'queued' : techReady(t) ? 'ready' : 'locked';
}
function techCard(t, small) {
  const st = techState(t), R = G.research, qi = rq().indexOf(t.id);
  const badge = st === 'done' ? '<span class="tbadge ok">✓ Done</span>' : st === 'run' ? `<span class="tbadge run">${Math.round(R.prog * 100)} %</span>` : st === 'queued' ? `<span class="tbadge q">#${qi + 1} in queue</span>` : st === 'locked' ? '<span class="tbadge lock">Locked</span>' : '';
  return `<button type="button" class="tnode ${st}${small ? ' small' : ''}" data-tech="${t.id}" aria-label="${esc(t.name)}"><span class="tn-top"><b>${esc(t.name)}</b>${badge}</span>
    <span class="tn-unl">${esc(TECH_UNL[t.id] || '')}</span><span class="tn-meta">${st === 'done' ? '' : `${kr(t.cost)} · ${t.days} days`}</span>${st === 'run' ? `<span class="tn-bar"><i style="width:${Math.round(R.prog * 100)}%"></i></span>` : ''}</button>`;
}
// Panelet: det som pågår, køen, et forslag og det du kan starte nå
function researchBody() {
  const R = G.research, Q = rq();
  let s = '';
  if (R.active) {
    const t = techById(R.active), left = Math.ceil((1 - R.prog) * t.days);
    s += `<div class="res-active"><div><b>${esc(t.name)}</b><span class="muted"> · ${left} ${left === 1 ? 'day' : 'days'} left</span></div><div class="bar"><i style="width:${Math.round(R.prog * 100)}%"></i></div><span class="muted">${esc(TECH_UNL[t.id])}</span></div>`;
  } else s += `<p class="muted">Nothing is being researched. Pick something below, or queue several and they run one after another.</p>`;
  if (Q.length) s += `<div class="sec">Queue</div><ol class="rqueue">${Q.map(id => { const t = techById(id); return `<li><span>${esc(t.name)}</span><em>${kr(t.cost)} · ${t.days} d</em><button class="x" data-act="runqueue" data-id="${id}" aria-label="Remove ${esc(t.name)} from the queue">×</button></li>`; }).join('')}</ol>`;
  const rc = recommendTech();
  if (rc) s += `<div class="sec">Suggested next</div><div class="rsugg"><b>${esc(rc.t.name)}</b><span>${esc(rc.why)}</span><div class="btnrow">${R.active ? '' : `<button class="btn pri" data-act="research" data-id="${rc.t.id}" ${G.money < rc.t.cost ? 'disabled' : ''}>Start · ${kr(rc.t.cost)}</button>`}<button class="btn" data-act="rqueue" data-id="${rc.t.id}">Add to queue</button></div></div>`;
  s += `<div class="btnrow"><button class="btn pri" data-act="rtree">Open the research tree</button></div>`;
  const ready = TECH.filter(t => techState(t) === 'ready');
  if (ready.length) s += `<div class="sec">Ready to research</div><div class="techs">${ready.map(t => `<div class="tech"><div class="th"><b>${esc(t.name)}</b><span class="muted">${t.days} d</span></div><p>${esc(TECH_UNL[t.id])}</p><div class="btnrow">${R.active ? '' : `<button class="btn pri" data-act="research" data-id="${t.id}" ${G.money < t.cost ? 'disabled' : ''}>Start · ${kr(t.cost)}</button>`}<button class="btn" data-act="rqueue" data-id="${t.id}">Queue</button></div></div>`).join('')}</div>`;
  const n = TECH.filter(t => has(t.id)).length;
  s += `<p class="muted">${n} of ${TECH.length} researched.</p>`;
  return s;
}
// Treet i et eget vindu
function showResearchTree(sel) {
  const depth = {}, dep = t => depth[t.id] != null ? depth[t.id] : (depth[t.id] = t.req.length ? 1 + Math.max(...t.req.map(r => dep(techById(r)))) : 0);
  TECH.forEach(dep);
  const cols = TECH_BRANCHES.map(([br, c]) => {
    const L = TECH.filter(t => t.branch === br), rows = Math.max(...L.map(t => depth[t.id])) + 1;
    let h = `<div class="tcol" style="--bc:${c}"><h4>${esc(br)}</h4>`;
    for (let r = 0; r < rows; r++) h += `<div class="trow">${L.filter(t => depth[t.id] === r).map(t => techCard(t)).join('')}</div>`;
    return h + '</div>';
  }).join('');
  const html = `<div class="card rtree" role="dialog" aria-modal="true" aria-label="Research"><div class="hero" style="background:radial-gradient(110% 90% at 10% -10%,rgba(93,192,250,.3),transparent 55%),radial-gradient(90% 80% at 95% 0%,rgba(91,227,160,.25),transparent 60%),var(--night)">
    <div class="eyebrow">Research</div><h1>The research tree</h1><p class="lede">Click something to see what it unlocks. Queue as much as you like: what it needs is added first, and the next one starts by itself.</p></div>
    <div class="body"><div class="btnrow"><button class="btn" data-m="close">Close</button></div><div class="tgrid" id="tgrid"><svg class="tlinks" id="tlinks" aria-hidden="true"></svg>${cols}</div><div class="tdetail" id="tdetail"></div></div></div>`;
  showModal(html, () => renderPanel());
  const M = $('modal');
  const detail = id => {
    const t = techById(id), st = techState(t), path = techPath(id).filter(x => x !== id && x !== G.research.active && !rq().includes(x));
    const reqs = t.req.map(r => `${has(r) ? '✓' : '○'} ${esc(techById(r).name)}`).join(' · ');
    $('tdetail').innerHTML = `<div class="td-h"><b>${esc(t.name)}</b><span class="muted">${esc(t.branch)}</span></div><p>${esc(t.desc)}</p>
      <dl class="kv"><dt>Unlocks</dt><dd>${esc(TECH_UNL[t.id])}</dd>${st !== 'done' ? `<dt>Cost</dt><dd>${kr(t.cost)}</dd><dt>Time</dt><dd>${t.days} days</dd>` : ''}${t.req.length ? `<dt>Needs</dt><dd>${reqs}</dd>` : ''}</dl>
      <div class="btnrow">${st === 'ready' && !G.research.active ? `<button class="btn pri" data-ract="start" data-id="${id}" ${G.money < t.cost ? 'disabled' : ''}>Start now · ${kr(t.cost)}</button>` : ''}
      ${st === 'ready' || st === 'locked' ? `<button class="btn${st === 'locked' || G.research.active ? ' pri' : ''}" data-ract="queue" data-id="${id}">${path.length ? `Queue with ${path.length} ${path.length === 1 ? 'step' : 'steps'} first` : 'Add to queue'}</button>` : ''}
      ${st === 'queued' ? `<button class="btn" data-ract="unqueue" data-id="${id}">Remove from the queue</button>` : ''}</div>`;
    M.querySelectorAll('.tnode').forEach(b => b.classList.toggle('sel', b.dataset.tech === id));
    // Marker veien dit
    const on = new Set([id, ...techPath(id)]); M.querySelectorAll('.tnode').forEach(b => b.classList.toggle('onpath', on.has(b.dataset.tech) && b.dataset.tech !== id));
    drawLinks(on);
  };
  const redraw = id => { const g = $('tgrid'); g.querySelectorAll('.tnode').forEach(b => { const t = techById(b.dataset.tech); b.outerHTML = techCard(t); }); if (id) detail(id); else drawLinks(new Set()); };
  const drawLinks = on => {
    const g = $('tgrid'), sv = $('tlinks'); if (!g || !sv) return;
    const gr = g.getBoundingClientRect(); sv.setAttribute('width', gr.width); sv.setAttribute('height', g.scrollHeight);
    let p = '';
    for (const t of TECH) for (const r of t.req) {
      const a = g.querySelector(`[data-tech="${r}"]`), b = g.querySelector(`[data-tech="${t.id}"]`); if (!a || !b) continue;
      const A = a.getBoundingClientRect(), B = b.getBoundingClientRect(), x1 = A.left + A.width / 2 - gr.left, y1 = A.bottom - gr.top, x2 = B.left + B.width / 2 - gr.left, y2 = B.top - gr.top, my = (y1 + y2) / 2;
      const hot = on.has(t.id) && on.has(r), cls = hot ? 'hot' : has(r) ? 'done' : '';
      p += `<path class="${cls}" d="M${x1} ${y1} C${x1} ${my}, ${x2} ${my}, ${x2} ${y2}"/>`;
    }
    sv.innerHTML = p;
  };
  M.querySelector('#tgrid').addEventListener('click', e => { const b = e.target.closest('[data-tech]'); if (b) { sfx('click'); detail(b.dataset.tech); } });
  M.querySelector('#tdetail').addEventListener('click', e => {
    const b = e.target.closest('[data-ract]'); if (!b) return;
    const id = b.dataset.id;
    if (b.dataset.ract === 'start') startResearch(id);
    else if (b.dataset.ract === 'queue') { const n = queueResearch(id); toast(`${n} added to the research queue.`, 'good'); }
    else if (b.dataset.ract === 'unqueue') unqueueResearch(id);
    refreshToolLocks(); redraw(id); saveLocal();
  });
  requestAnimationFrame(() => { drawLinks(new Set()); if (sel) detail(sel); else { const rc = recommendTech(); if (rc) detail(rc.t.id); } });
}
