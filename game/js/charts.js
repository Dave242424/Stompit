/* ================= Grafer over hele sesongen og årsrapport ================= */
// Ett tall per dag: gjester, penger i kassa og omdømme. Tre små diagrammer med hver sin akse, aldri to akser i ett.
const hist = () => G.hist || (G.hist = []);
function histPush(T, guests, res) { hist().push({ d: T.day, g: guests, r: Math.round(res), m: Math.round(G.money), rep: Math.round(G.rep * 1000) / 10 }); }
const VCHARTS = {}, VSERIES = '#2a78d6', VSURF = '#F1F5F6';
function niceTicks(lo, hi, n = 3) {
  const span = hi - lo || 1, raw = span / n, mag = 10 ** Math.floor(Math.log10(raw)), f = raw / mag, step = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * mag;
  const out = []; for (let v = Math.floor(lo / step) * step; v <= Math.ceil(hi / step) * step + step * 0.01; v += step) out.push(Math.round(v * 1e6) / 1e6);
  return out;
}
const compact = v => Math.abs(v) >= 1e6 ? NF1.format(v / 1e6) + 'M' : Math.abs(v) >= 1000 ? NF.format(Math.round(v / 1000)) + 'k' : NF.format(Math.round(v));
const dayLabel = d => { const dt = dateOf(d); return `${MON[dt.getMonth()]} ${dt.getDate()}`; };
// Linjediagram med tynn linje, svak flate, hårfine rutelinjer og verdien ved enden
function lineChart(id, title, D, key, fmt, opt = {}) {
  if (D.length < 3) return '';
  const W = 300, H = 112, L = 38, R = 50, T = 10, B = 18, ys = D.map(h => h[key]);
  let lo = Math.min(...ys), hi = Math.max(...ys);
  if (opt.zero) lo = Math.min(0, lo);
  if (opt.max != null) hi = Math.max(hi, opt.max);
  if (hi - lo < 1e-6) hi = lo + 1;
  const ticks = niceTicks(lo, hi); lo = ticks[0]; hi = ticks[ticks.length - 1];
  const n = D.length, x = i => L + (W - L - R) * i / (n - 1), y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
  let s = ticks.map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" class="vg"/><text x="${L - 5}" y="${(y(v) + 3).toFixed(1)}" text-anchor="end">${fmt(v)}</text>`).join('');
  let lastX = -99, prevM = -1;
  D.forEach((h, i) => { const m = dateOf(h.d).getMonth(); if (m !== prevM) { prevM = m; if (x(i) - lastX > 24 && x(i) < W - R - 6) { s += `<text x="${x(i).toFixed(1)}" y="${H - 4}" text-anchor="start">${MON[m]}</text>`; lastX = x(i); } } });
  const pts = D.map((h, i) => `${x(i).toFixed(1)},${y(h[key]).toFixed(1)}`);
  if (opt.area) s += `<path d="M${pts.join('L')}L${x(n - 1).toFixed(1)},${y(lo).toFixed(1)}L${x(0).toFixed(1)},${y(lo).toFixed(1)}Z" fill="${VSERIES}" fill-opacity=".1"/>`;
  s += `<path d="M${pts.join('L')}" fill="none" stroke="${VSERIES}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
  const ex = x(n - 1), ey = y(ys[n - 1]);
  s += `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="4" fill="${VSERIES}" stroke="${VSURF}" stroke-width="2"/><text class="vend" x="${(ex + 7).toFixed(1)}" y="${(ey + 3.5).toFixed(1)}">${fmt(ys[n - 1])}</text>`;
  s += `<line class="vx" x1="0" x2="0" y1="${T}" y2="${H - B}" visibility="hidden"/><circle class="vdot" r="4" fill="${VSERIES}" stroke="${VSURF}" stroke-width="2" visibility="hidden"/>`;
  VCHARTS[id] = { D, key, fmt, W, L, R, n, x, y };
  return `<div class="vchart" data-id="${id}"><div class="vtitle">${esc(title)}</div><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(title)} per day through the season. Latest value ${esc(fmt(ys[n - 1]))}. The monthly numbers are in the table.">${s}</svg><div class="chart-tip vtip" hidden></div></div>`;
}
// Krysshår som finner nærmeste dag, med verdi og dato i tipset
function vchartHover(e) {
  const wrap = e.target.closest && e.target.closest('.vchart'); if (!wrap) return;
  const C = VCHARTS[wrap.dataset.id], svg = wrap.querySelector('svg'), tip = wrap.querySelector('.vtip'); if (!C || !svg) return;
  const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * C.W, i = clamp(Math.round((px - C.L) / (C.W - C.L - C.R) * (C.n - 1)), 0, C.n - 1);
  const h = C.D[i], cx = C.x(i), cy = C.y(h[C.key]), vx = svg.querySelector('.vx'), vd = svg.querySelector('.vdot');
  vx.setAttribute('x1', cx); vx.setAttribute('x2', cx); vx.setAttribute('visibility', 'visible');
  vd.setAttribute('cx', cx); vd.setAttribute('cy', cy); vd.setAttribute('visibility', 'visible');
  tip.textContent = ''; const b = document.createElement('b'); b.textContent = C.fmt(h[C.key]); const sp = document.createElement('span'); sp.textContent = ' ' + dayLabel(h.d); tip.append(b, sp);
  tip.hidden = false; const wb = wrap.getBoundingClientRect();
  tip.style.left = clamp(cx / C.W * r.width + (r.left - wb.left), 50, wb.width - 50) + 'px'; tip.style.top = (cy / 112 * r.height + (r.top - wb.top) - 34) + 'px';
}
function vchartLeave(e) {
  const wrap = e.target.closest && e.target.closest('.vchart'); if (!wrap) return;
  wrap.querySelector('.vtip').hidden = true; for (const c of wrap.querySelectorAll('.vx,.vdot')) c.setAttribute('visibility', 'hidden');
}
// Tabell per måned, så alle tallene er tilgjengelige uten å peke
function monthTable(D) {
  const rows = [];
  for (const h of D) { const m = dateOf(h.d).getMonth(); let R = rows[rows.length - 1]; if (!R || R.m !== m) rows.push(R = { m, g: 0, r: 0, rep: 0 }); R.g += h.g; R.r += h.r; R.rep = h.rep; }
  return `<details class="vtable"><summary>Show the numbers per month</summary><table class="days"><thead><tr><th>Month</th><th>Guests</th><th>Result</th><th>Reputation</th></tr></thead><tbody>${rows.map(R => `<tr><td>${MON[R.m]}</td><td>${NF.format(R.g)}</td><td class="${R.r >= 0 ? 'pos' : 'neg'}">${kr(R.r)}</td><td>${NF.format(Math.round(R.rep))} %</td></tr>`).join('')}</tbody></table></details>`;
}
function seasonCharts(D, prefix = 's') {
  if (D.length < 3) return '<p class="muted">The charts show up after a few days.</p>';
  return `<div class="vgrid">${lineChart(prefix + 'g', 'Guests per day', D, 'g', compact, { area: true, zero: true })}${lineChart(prefix + 'm', 'Cash', D, 'm', v => (v < 0 ? '−' : '') + '$' + compact(Math.abs(v) / FX))}${lineChart(prefix + 'r', 'Reputation', D, 'rep', v => Math.round(v) + ' %', { zero: true, max: 100 })}</div>${monthTable(D)}`;
}
function seasonBody() { return `<div class="sec">The whole season</div>` + seasonCharts(hist()); }
// Årsrapporten: nøkkeltall øverst, så grafene og tabellen
function seasonReport() {
  const D = hist(); if (!D.length) return '';
  const guests = D.reduce((s, h) => s + h.g, 0), res = D.reduce((s, h) => s + h.r, 0), best = D.reduce((b, h) => !b || h.g > b.g ? h : b, null);
  return `<div class="bigstats"><div><b>${compact(guests)}</b><span>guests</span></div><div><b class="${res >= 0 ? 'pos' : 'neg'}">${(res < 0 ? '−' : '') + '$' + compact(Math.abs(res) / FX)}</b><span>result</span></div><div><b>${best ? NF.format(best.g) : '–'}</b><span>best day${best ? ', ' + dayLabel(best.d) : ''}</span></div></div>` + seasonCharts(D, 'r');
}
