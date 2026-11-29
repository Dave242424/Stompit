/* ================= Økonomi: billetter og varer ================= */
// ref: prisen gjestene synes er rimelig. base: andel av gjestene som kjøper ved den prisen.
const GOODS = [
  { id: 'coffee', bldg: 'cafe', name: 'Coffee', cost: 8, ref: 45, base: 0.5, cold: 0.2 },
  { id: 'cocoa', bldg: 'cafe', name: 'Hot chocolate with cream', cost: 12, ref: 55, base: 0.25, cold: 0.45 },
  { id: 'waffle', bldg: 'cafe', name: 'Waffles with jam', cost: 9, ref: 50, base: 0.35 },
  { id: 'hotdog', bldg: 'cafe', name: 'Hot dog in flatbread', cost: 14, ref: 60, base: 0.32 },
  { id: 'soup', bldg: 'cafe', name: 'Fish soup', cost: 38, ref: 165, base: 0.16, cold: 0.35 },
  { id: 'easter', bldg: 'cafe', name: 'Oranges and chocolate bars (Easter)', cost: 9, ref: 39, base: 0.55, easterOnly: true },
  { id: 'burger', bldg: 'cafe', name: 'Reindeer burger', cost: 68, ref: 225, base: 0.16 },
  { id: 'beer', bldg: 'cafe', name: 'Après-ski beer', cost: 34, ref: 135, base: 0.12, eve: 0.6 },
  { id: 'skis', bldg: 'rental', name: 'Skis and boots', cost: 55, ref: 450, base: 0.08, novice: 0.45 },
  { id: 'helmet', bldg: 'rental', name: 'Helmet', cost: 8, ref: 90, base: 0.08, novice: 0.3 },
  { id: 'boardrent', bldg: 'rental', name: 'Snowboard and boots', cost: 55, ref: 450, base: 0.03, novice: 0.12 },
  { id: 'sledrent', bldg: 'rental', name: 'Sled rental', cost: 10, ref: 100, base: 0, sled: 0.55 },
  { id: 'bikerent', bldg: 'rental', name: 'Bike rental', cost: 70, ref: 590, base: 0, bike: 0.35 },
  { id: 'xcrent', bldg: 'rental', name: 'Cross-country skis', cost: 30, ref: 250, base: 0, xc: 0.12 },
  { id: 'lesson', bldg: 'rental', name: 'Ski lesson', cost: 320, ref: 790, base: 0, novice: 0.12, tech: 'school' },
  { id: 'goggles', bldg: 'shop', name: 'Goggles', cost: 260, ref: 690, base: 0.025, fog: 0.04 },
  { id: 'gloves', bldg: 'shop', name: 'Mittens', cost: 110, ref: 349, base: 0.03, cold: 0.06 },
  { id: 'hat', bldg: 'shop', name: 'Logo beanie', cost: 55, ref: 249, base: 0.04 },
  { id: 'wax', bldg: 'shop', name: 'Wax and tune', cost: 35, ref: 199, base: 0.025 },
  { id: 'dogtour', bldg: 'kennel', name: 'Dog sledding', cost: 420, ref: 1690, base: 0.01, tour: 0.3 },
  { id: 'scootertour', bldg: 'scooter', name: 'Snowmobile safari', cost: 520, ref: 1990, base: 0.01, tour: 0.25 },
  { id: 'dinner', bldg: 'toprest', name: 'Three-course dinner', cost: 240, ref: 895, base: 0.03, tour: 0.35, eve: 0.1 },
  { id: 'viewcoffee', bldg: 'toprest', name: 'Coffee and cloudberry cream', cost: 30, ref: 129, base: 0.12, tour: 0.55 },
  { id: 'souvenir', bldg: 'shop', name: 'Northern lights souvenirs', cost: 45, ref: 179, base: 0.015, tour: 0.12 },
];
const BLDG_NAME_SHORT = { cafe: 'Café', rental: 'Ski rental', shop: 'Sports shop', toprest: 'Mountain restaurant', kennel: 'Dog kennel', scooter: 'Snowmobile safari' };
const REV_CAT = { tickets: 'Lift tickets', food: 'Food and drink', rental: 'Rentals and lessons', shop: 'Shop', hotel: 'Hotel', kennel: 'Dog sledding', scooter: 'Snowmobile safari', cabins: 'Cabin sales and owner fees', village: 'Village rent and services', events: 'Events and sponsors', other: 'Other' };
function goods() {
  if (!G.goods) G.goods = {};
  for (const g of GOODS) if (!G.goods[g.id]) G.goods[g.id] = { on: true, price: g.ref };
  return G.goods;
}
function prices() { if (!G.prices) G.prices = { evening: 295, season: 3990 }; if (G.prices.sled == null) G.prices.sled = 120; if (G.prices.bike == null) G.prices.bike = 395; if (G.prices.xc == null) G.prices.xc = 0; return G.prices; }
const hasBldg = t => G.bldgs.some(B => B.type === t);
// Hva en gjestegruppe kjøper i løpet av dagen
function sellGoods(a) {
  const T = G.today, W = T.weather, gs = goods(), cold = W.temp < -8 ? 1 : W.temp < -3 ? 0.5 : 0, eve = minuteOf() > 960 ? 1 : 0;
  let variety = 0;
  for (const g of GOODS) {
    const st = gs[g.id];
    if (!st.on || !hasBldg(g.bldg) || (g.tech && !has(g.tech))) continue;
    if (g.easterOnly && !(T.seasonal && T.seasonal.easter)) continue;
    if (g.bldg === 'cafe') variety++;
    const pf = clamp(Math.pow(g.ref / Math.max(1, st.price), 1.7), 0, 1.8);
    let p = g.base + (g.cold || 0) * cold + (g.eve || 0) * eve + (g.fog && W.type === 'fog' ? g.fog : 0);
    if (a.kind === 'tour') p = g.bldg === 'cafe' ? p * 1.2 : g.tour || 0;
    else if (a.kind === 'sled') p = g.bldg === 'cafe' ? p * 1.15 + (g.id === 'cocoa' || g.id === 'waffle' ? 0.25 : 0) : g.sled || 0;
    else if (a.kind === 'xc') p = g.xc || (g.bldg === 'cafe' ? p * 1.2 : g.id === 'wax' ? 0.1 : g.bldg === 'shop' ? p * 0.5 : 0);
    else if (a.kind === 'bike') p = g.bldg === 'cafe' ? p * 1.1 : g.bldg === 'rental' ? g.bike || 0 : g.id === 'goggles' || g.id === 'gloves' ? p * 0.6 : p;
    else if (a.skill === 0) p += g.novice || 0;
    if ((g.bldg === 'kennel' || g.bldg === 'scooter') && T.summer) p *= g.bldg === 'scooter' ? 0 : 0.3;
    if (g.bldg === 'cafe' && T.seasonal && T.seasonal.market) p *= 1.15;
    p = Math.min(0.95, p * pf) * serviceF();
    if (p <= 0) continue;
    // Skikurs: bare så mange elever som skilærerne har plass til
    let n = a.gpa * p;
    if (g.id === 'lesson') { const left = lessonCap() - (T.lessons || 0); if (left <= 0) { if (a.skill === 0) wish(a, 'school', null, 0.3); continue; } n = Math.min(n, left); T.lessons = (T.lessons || 0) + n; }
    const cat = g.bldg === 'cafe' || g.bldg === 'toprest' ? 'food' : g.bldg;
    earn(n * st.price, cat); spend(n * g.cost, 'goods');
    const s = T.sales[g.id] || (T.sales[g.id] = { n: 0, rev: 0 }); s.n += n; s.rev += n * st.price;
    if (st.price > g.ref * 1.6) { a.sat -= 0.008; wish(a, 'goods', g.name, 0.25); }
  }
  a.sat += Math.min(0.05, variety * 0.01);
  if (serviceF() < 0.9 && (hasBldg('cafe') || hasBldg('shop'))) { a.sat -= 0.02; wish(a, 'service', null, 0.2); }
}
// Sesongkort selges fram til februar: kortholderne betaler ikke ved heisen, men kommer oftere
function sellSeasonCards() {
  const T = G.today, mo = new Date(T.date).getMonth(); if (!(mo >= 10 || mo <= 1) || !G.slopes.length) return;
  const km = (G.net ? G.net.slopes : G.slopes).reduce((s, P) => s + P.len, 0) / 1000;
  const pf = clamp(Math.pow(3990 / prices().season, 1.8), 0.05, 2.5), n = Math.round((8 + 30 * G.rep) * pf * clamp(km / 6, 0.15, 1.5) * (mo === 10 || mo === 11 ? 1.4 : 0.6) * (0.7 + Math.random() * 0.6));
  if (n <= 0) return;
  G.seasonCards = (G.seasonCards || 0) + n; earn(n * prices().season, 'tickets'); T.cardsSold = n;
}
const seasonShare = () => Math.min(0.45, (G.seasonCards || 0) / 3000);

/* ---------- Fanen Økonomi ---------- */
function priceRow(id, label, v, min, max, step) {
  return `<div class="pricerow"><span>${label}</span><button class="pm" data-act="price" data-id="${id}" data-d="-${step}" aria-label="Lower the price">−</button><b class="num">${v === 0 ? 'free' : kr(v)}</b><button class="pm" data-act="price" data-id="${id}" data-d="${step}" aria-label="Raise the price">+</button></div>`;
}
function econBody() {
  const T = G.today, gs = goods(), pr = prices(), Y = G.days[G.days.length - 1];
  let s = `<div class="sec">Lift tickets</div>`;
  s += priceRow('day', 'Day pass', G.price, 195, 995, 10) + priceRow('evening', 'Evening pass after 4 pm', pr.evening, 95, 695, 10) + priceRow('season', 'Season pass', pr.season, 1490, 9990, 100) + priceRow('sled', 'Sledding pass', pr.sled, 40, 395, 10) + priceRow('xc', 'Cross-country trail pass', pr.xc, 0, 300, 10) + (settings().summer ? priceRow('bike', 'Bike pass (summer)', pr.bike, 95, 895, 10) : '');
  s += `<p class="muted">${NF.format(G.seasonCards || 0)} season passes sold. Pass holders make up ${Math.round(seasonShare() * 100)} % of the skiers and don’t pay at the lift. Season passes are sold from November to February.</p>`;
  for (const b of ['cafe', 'rental', 'shop', 'toprest', 'kennel', 'scooter']) {
    const own = hasBldg(b);
    if (!own && !['cafe', 'rental', 'shop'].includes(b)) continue;
    s += `<div class="sec">${BLDG_NAME_SHORT[b]}${own ? '' : ' <span class="muted">· not built</span>'}</div><div class="goods${own ? '' : ' off'}">`;
    for (const g of GOODS.filter(x => x.bldg === b)) {
      const st = gs[g.id], lock = g.tech && !has(g.tech), sold = Y && Y.sales && Y.sales[g.id] ? Math.round(Y.sales[g.id].n) : 0;
      s += `<div class="good${st.on && !lock ? '' : ' dis'}"><label><input type="checkbox" data-good="${g.id}" ${st.on ? 'checked' : ''} ${lock ? 'disabled' : ''}><span>${esc(g.name)}</span></label>
        <span class="muted gi">${lock ? 'requires Ski school' : `cost ${kr(g.cost)} · sold yesterday ${NF.format(sold)}`}</span>
        <span class="gp"><button class="pm" data-act="gprice" data-id="${g.id}" data-d="-1" aria-label="Lower the price of ${esc(g.name)}">−</button><b class="num${st.price > g.ref * 1.6 ? ' neg' : ''}">${kr(st.price)}</b><button class="pm" data-act="gprice" data-id="${g.id}" data-d="1" aria-label="Raise the price of ${esc(g.name)}">+</button></span></div>`;
    }
    s += '</div>';
  }
  s += `<p class="muted">A lower price brings more buyers. More than 60 % above the usual price makes guests unhappy. Cold weather sells hot chocolate, soup and mittens, and fog sells goggles.</p>`;
  // Regnskap for i går
  if (Y && Y.revCat) {
    s += `<div class="sec">Yesterday’s accounts</div><dl class="kv">`;
    for (const [k, n] of Object.entries(REV_CAT)) if (Y.revCat[k]) s += `<dt>${n}</dt><dd>${kr(Y.revCat[k])}</dd>`;
    s += `<dt>Purchases</dt><dd class="neg">−${kr(Y.costCat && Y.costCat.goods || 0)}</dd><dt>Operations and wages</dt><dd class="neg">−${kr(Y.cost - (Y.costCat && Y.costCat.goods || 0))}</dd><dt>Result</dt><dd class="${Y.res >= 0 ? 'pos' : 'neg'}"><b>${kr(Y.res)}</b></dd></dl>`;
  }
  s += resultChart();
  s += seasonBody();
  s += loanBody();
  s += `<div class="sec">Advertising</div>` + promoBody();
  return s;
}
// Søylediagram over resultatet de siste 14 dagene: blått overskudd, rødt underskudd, fra en felles nullinje
function resultChart() {
  const D = G.days.slice(-14); if (D.length < 2) return '';
  const W = 280, H = 120, pad = 22, max = Math.max(1, ...D.map(d => Math.abs(d.res)));
  const pos = D.some(d => d.res > 0), neg = D.some(d => d.res < 0);
  const top = 8, bot = H - 16, zero = pos && neg ? top + (bot - top) * max / (2 * max) : pos ? bot : top;
  const scale = (pos && neg ? (bot - top) / 2 : bot - top) / max;
  const slot = (W - pad) / 14, bw = Math.min(24, slot - 2);
  let bars = '';
  D.forEach((d, i) => {
    const h = Math.max(1, Math.abs(d.res) * scale), x = pad + i * slot + (slot - bw) / 2, up = d.res >= 0, r = Math.min(4, h, bw / 2);
    const y0 = zero, y1 = up ? zero - h : zero + h;
    const path = up ? `M${x},${y0}V${y1 + r}Q${x},${y1} ${x + r},${y1}H${x + bw - r}Q${x + bw},${y1} ${x + bw},${y1 + r}V${y0}Z`
      : `M${x},${y0}V${y1 - r}Q${x},${y1} ${x + r},${y1}H${x + bw - r}Q${x + bw},${y1} ${x + bw},${y1 - r}V${y0}Z`;
    const dt = new Date(d.date), tip = `${MON[dt.getMonth()]} ${dt.getDate()}: ${kr(d.res)}`;
    bars += `<g class="cb" data-tip="${esc(tip)}"><rect x="${pad + i * slot}" y="0" width="${slot}" height="${H}" fill="transparent"/><path d="${path}" fill="${up ? '#2a78d6' : '#e34948'}"/></g>`;
  });
  const fmtV = v => (v /= FX, '$' + (v >= 1e6 ? NF1.format(v / 1e6) + 'M' : NF.format(Math.round(v / 1000)) + 'k'));
  const axis = `<line x1="${pad}" x2="${W}" y1="${zero}" y2="${zero}" stroke="#B9C6CC" stroke-width="1"/><text x="${pad - 4}" y="${zero + 3}" text-anchor="end">0</text>`
    + (pos ? `<text x="${pad - 4}" y="${top + 3}" text-anchor="end">${fmtV(max)}</text>` : '') + (neg ? `<text x="${pad - 4}" y="${bot + 3}" text-anchor="end">−${fmtV(max)}</text>` : '');
  return `<div class="sec">Result over the last ${D.length} days</div><div class="econ-chart"><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Result per day over the last ${D.length} days. The numbers are in the table under Overview.">${axis}${bars}</svg><div class="chart-tip" hidden></div></div>`;
}
