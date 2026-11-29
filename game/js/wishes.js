/* ================= Gjester med ønsker ================= */
// Gjestene sier fra om hva de savner og hva de liker. Ønskene telles gjennom dagen, og de vanligste vises i Oversikt med et tips.
const WISH = {
  queue: { say: o => `The queue at ${o.name} is too long!`, list: o => `A shorter queue at ${o.name}`, hint: 'Build another lift next to it, or switch to a faster lift.' },
  price: { say: o => `${o} is way too expensive.`, list: o => `${o} is too expensive`, hint: 'Lower the price under Economy.' },
  goods: { say: o => `${o} costs an arm and a leg!`, list: o => `${o} is too expensive`, hint: 'Adjust the prices under Sales in Economy.' },
  cafe: { say: () => 'I could use something hot to drink …', list: () => 'We miss a café', hint: 'Build a café near a base station.' },
  ice: { say: o => `Nothing but ice on ${o.name}.`, list: o => `Icy on ${o.name}`, hint: 'More groomers keep the pistes nice when it freezes.' },
  thin: { say: o => `Rocks on ${o.name}!`, list: o => `Too little snow on ${o.name}`, hint: 'Snow guns on the piste make snow even when nature doesn’t.' },
  slush: { say: o => `Heavy slush on ${o.name}.`, list: o => `Slush on ${o.name}`, hint: 'Come early in the day, or groom the piste in the evening.' },
  moguls: { say: o => `So many moguls on ${o.name}.`, list: o => `Moguls on ${o.name}`, hint: 'More groomers, or groom the piste more often.' },
  green: { say: () => 'Aren’t there any gentle slopes here?', list: () => 'More green pistes for beginners', hint: 'Build a gentle green piste, ideally with a magic carpet.' },
  black: { say: () => 'Where are the steep pistes?', list: () => 'Black pistes for the experts', hint: 'Build a steep piste from a high top.' },
  dark: { say: () => 'I can’t see anything in the dark.', list: () => 'Lights on the pistes', hint: 'Light the pistes. It requires research.' },
  sled: { say: () => 'The kids want to go sledding!', list: () => 'A sled run for the kids', hint: 'Choose Sled run in the piste tool.' },
  park: { say: () => 'Where are the jumps and rails?', list: () => 'A terrain park', hint: 'Research the terrain park and build jumps and rails.' },
  xc: { say: () => 'I want to go cross-country skiing.', list: () => 'Cross-country trails', hint: 'Build a cross-country trail near a parking lot.' },
  xclit: { say: () => 'A floodlit trail would be nice after work.', list: () => 'Lights on the cross-country trail', hint: 'Turn on Floodlit for the trail.' },
  bike: { say: () => 'Can we bike down from here?', list: () => 'Bike trails in the summer', hint: 'Build a bike trail from the top of a chairlift or gondola.' },
  parking: { say: () => 'Couldn’t find a parking spot!', list: () => 'The parking lot is full', hint: 'Build more parking, a bus stop or a train station near a base station, connected to the road network.' },
  service: { say: () => 'Such a long line at the café!', list: () => 'Long lines at the café and the shop', hint: 'Hire more service staff under Operations.' },
  school: { say: () => 'We’d have liked a ski lesson.', list: () => 'Ski lessons for beginners', hint: 'Hire more ski instructors under Operations.' },
  liftops: { say: () => 'The lift is so slow.', list: () => 'The lifts are slow', hint: 'Hire lift attendants under Operations, one per lift.' },
  walk: { say: () => 'Such a long walk to the lift …', list: () => 'The pistes should end at a lift', hint: 'Let the pistes end at the base station of a lift.' },
  // Det gjestene liker
  snow: { good: true, say: () => 'What conditions!', list: () => 'Lovely conditions' },
  aurora: { good: true, say: () => 'Look at the northern lights!', list: () => 'The northern lights' },
  noqueue: { good: true, say: () => 'No lines today!', list: () => 'No lines' },
  view: { good: true, say: () => 'What a view!', list: () => 'The view from the top' },
  sun: { good: true, say: () => 'Midnight sun!', list: () => 'The midnight sun' },
  fun: { good: true, say: o => `${o.name} is fantastic!`, list: o => `${o.name}` },
};
// Hver gjest sier hvert ønske bare én gang. p er sjansen for at gjesten nevner det.
function wish(a, id, o, p = 1) {
  const T = G.today; if (!T || !a || Math.random() > p) return;
  const seen = a.wished || (a.wished = new Set()); if (seen.has(id)) return; seen.add(id);
  const W = WISH[id], key = id + (o && o.id != null ? ':' + o.id : typeof o === 'string' ? ':' + o : '');
  const ws = T.wishes || (T.wishes = {});
  const e = ws[key] || (ws[key] = { id, n: 0, text: W.list(o), good: !!W.good });
  e.n += a.gpa;
  guestThought(a, W, o);
  // Snakkeboble over gjesten, bare for noen av dem
  if (Math.random() < 0.35) { a.say = W.say(o); a.sayUntil = performance.now() + 6000; }
}
// Ønsker som ikke kommer fra en hendelse i bakken, men fra hva anlegget mangler
function arrivalWishes(a) {
  const T = G.today, net = G.net, winter = !T.summer;
  if (T.parkFull && a.kind !== 'tour') wish(a, 'parking', null, 0.35);
  if (a.kind === 'ski') {
    if (G.price > 595) wish(a, 'price', minuteOf() >= 990 ? 'The evening pass' : 'The day pass', clamp((G.price - 545) / 500, 0, 0.8));
    if (a.skill === 0 && !net.slopes.some(P => P.diff === 0 && !P.sled && !P.bike)) wish(a, 'green', null, 0.6);
    if (a.skill === 2 && !net.slopes.some(P => P.diff === 3 && !P.sled && !P.bike)) wish(a, 'black', null, 0.35);
    if (winter && a.skill === 0 && !net.slopes.some(P => P.sled)) wish(a, 'sled', null, 0.12);
    if (winter && a.skill === 0 && has('carpet') && !hasBldg('kids')) wish(a, 'kids', null, 0.1);
    if (winter && a.skill >= 1 && !PARKS().length) wish(a, 'park', null, 0.1);
    if (winter && !XCS().length) wish(a, 'xc', null, 0.06);
    else if (winter && T.polarNight && !XCS().some(X => X.lit)) wish(a, 'xclit', null, 0.04);
  }
  if (a.kind === 'sled' && prices().sled > 180) wish(a, 'price', 'The sledding pass', clamp((prices().sled - 150) / 250, 0, 0.8));
  if (a.kind === 'bike' && prices().bike > 550) wish(a, 'price', 'The bike pass', clamp((prices().bike - 500) / 500, 0, 0.8));
  if (a.kind === 'xc' && prices().xc > 120) wish(a, 'price', 'The trail fee', clamp((prices().xc - 100) / 200, 0, 0.8));
  if (a.kind === 'tour' && T.summer && !net.slopes.some(P => P.bike)) wish(a, 'bike', null, 0.15);
  if (a.kind !== 'tour' && !net.cafes && !G.bldgs.some(B => B.type === 'hotel')) wish(a, 'cafe', null, 0.3);
}
// Hvordan løypa var å kjøre
function slopeWishes(a, P) {
  const c = P.cond, T = G.today;
  if (c === 'ice' || (c === 'hard' && a.skill === 0)) wish(a, 'ice', P, 0.35);
  else if (c === 'thin') wish(a, 'thin', P, 0.5);
  else if (c === 'slush') wish(a, 'slush', P, 0.2);
  else if (c === 'moguls' && a.skill < 2) wish(a, 'moguls', P, 0.25);
  else if ((c === 'groomed' || c === 'newsnow') && T.weather.type === 'clear') wish(a, 'snow', null, 0.05);
  if (!P.lit && !sunOK(minuteOf()) && !P.bike) wish(a, 'dark', null, 0.4);
  if (SKILL_W[a.skill] && SKILL_W[a.skill][P.diff] >= 1 && P.len > 900 && !P.sled) wish(a, 'fun', P, 0.015);
}
// Lista i Oversikt: de vanligste klagene med tips, og det gjestene liker best
function wishesBody() {
  const T = G.today, ws = Object.values((T && T.wishes) || {});
  if (!ws.length) return '';
  const bad = ws.filter(w => !w.good).sort((a, b) => b.n - a.n).slice(0, 5), good = ws.filter(w => w.good).sort((a, b) => b.n - a.n).slice(0, 3);
  let s = `<div class="sec">What the guests say</div><ul class="wishes">`;
  for (const w of bad) s += `<li><span class="wn num">${NF.format(Math.round(w.n))}</span><div><b>${esc(w.text)}</b><small>${esc(WISH[w.id].hint || '')}</small></div></li>`;
  for (const w of good) s += `<li class="good"><span class="wn num">${NF.format(Math.round(w.n))}</span><div><b>${esc(w.text)}</b><small>The guests are happy with this.</small></div></li>`;
  return s + '</ul>';
}

/* ---------- Snakkebobler ---------- */
// Noen få bobler over gjester i nærheten av kameraet, som forsvinner etter noen sekunder
const _bp = { x: 0, y: 0, z: 0 }, _bv = new THREE.Vector3();
let bubbleEls = [];
function updateBubbles() {
  const host = $('bubbles'); if (!host) return;
  const now = performance.now(), show = [];
  const skiM = mode === 'ski';
  if (skiM || camCtl.dist < 2600) {
    for (const a of agents) {
      if (a.dead || !a.say || a.sayUntil < now) continue;
      agentPos(a, _bp); _bv.set(_bp.x, _bp.y + (skiM ? 2.2 : 3), _bp.z);
      const d = _bv.distanceTo(camera.position); if (d > (skiM ? 80 : 1800)) continue;
      _bv.project(camera); if (_bv.z > 1 || Math.abs(_bv.x) > 0.95 || Math.abs(_bv.y) > 0.95) continue;
      show.push({ a, x: (_bv.x + 1) / 2 * innerWidth, y: (1 - _bv.y) / 2 * innerHeight, d, age: a.sayUntil - now });
    }
  }
  show.sort((p, q) => q.age - p.age);
  // Ikke flere bobler oppå hverandre: hopp over en boble som ligger tett inntil en som alt vises
  for (let i = 0; i < show.length; i++) for (let j = 0; j < i; j++) if (!show[j].skip && Math.abs(show[i].x - show[j].x) < 150 && Math.abs(show[i].y - show[j].y) < 36) { show[i].skip = true; break; }
  for (let i = show.length - 1; i >= 0; i--) if (show[i].skip) show.splice(i, 1);
  show.length = Math.min(show.length, 4);
  while (bubbleEls.length < show.length) { const el = document.createElement('div'); el.className = 'bubble'; host.appendChild(el); bubbleEls.push(el); }
  bubbleEls.forEach((el, i) => {
    const b = show[i];
    if (!b) { el.hidden = true; return; }
    el.hidden = false;
    if (el.textContent !== b.a.say) el.textContent = b.a.say;
    el.style.transform = `translate(${Math.round(b.x)}px,${Math.round(b.y)}px) translate(-50%,-100%)`;
    el.style.opacity = String(clamp(b.age / 800, 0, 1));
  });
}
