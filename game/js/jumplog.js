/* ---------- Hopploggen ---------- */
// Måler hvert hopp: lufttid, rotasjon (hvor fort og når den er ferdig), hvor hardt du lander og hakk i bildetakten.
// Tallene samles alltid (det koster nesten ingenting), og testene leser dem. Panelet slås på i innstillingene
// (Show jump data), og knappen kopierer loggen som tekst, så den kan limes inn og sammenlignes med ekte hopp.
const JL_KEY = 'stomp-jumplog', JL_MAX = 30;
const JL = { on: (() => { try { return localStorage.getItem(JL_KEY) === 'on'; } catch (e) { return false; } })(), cur: null, list: [], raw: 0, n: 0, liveT: 0, last: null };
const R2D = 180 / Math.PI;
function jlSet(on) {
  JL.on = !!on; try { localStorage.setItem(JL_KEY, on ? 'on' : 'off'); } catch (e) { /* valgfritt */ }
  const el = $('jlog'); if (el) el.hidden = !JL.on;
  if (JL.on) jlShow();
}
// Et nytt hopp: fra bakken, fra en hoppkant eller fra en rail
function jlStart(kind) {
  JL.cur = { kind, v0: sk.vel.length(), s: [], maxMs: 0, slow: 0 };
}
// Hvert bilde i lufta: rotasjonen så langt, og hvor lenge bildet tok (JL.raw settes av hovedløkka, før grensa på 0,1 s)
function jlFrame() {
  const C = JL.cur;
  if (!C || sk.ground || sk.rail) return;
  const ms = (JL.raw || 0) * 1000;
  if (ms > C.maxMs) C.maxMs = ms;
  if (ms > 100) C.slow++;
  if (C.s.length < 400) C.s.push(sk.air, sk.spin * R2D, sk.flip * R2D);
  if (JL.on && sk.air - JL.liveT > 0.1) { JL.liveT = sk.air; jlLive(); }
}
// Nedslaget (på snøen eller en rail): oppsummeringen regnes ut før landingen nullstiller rotasjonen
function jlTouch(vn, kind) {
  const C = JL.cur; JL.cur = null; JL.liveT = 0;
  if (!C || sk.air < 0.15) return;
  const air = sk.air, sF = sk.spin * R2D, fF = sk.flip * R2D, S = C.s;
  S.push(air, sF, fF);
  const rot = Math.abs(sF) > 20 || Math.abs(fF) > 20;
  // Når rotasjonen startet (over 3 grader) og når den var ferdig (siste gang den var mer enn 3 grader fra slutten)
  let t0 = null, t1 = null, peak = 0;
  for (let i = 0; i < S.length; i += 3) {
    if (t0 === null && (Math.abs(S[i + 1]) > 3 || Math.abs(S[i + 2]) > 3)) t0 = S[i];
    if (Math.abs(S[i + 1] - sF) > 3 || Math.abs(S[i + 2] - fF) > 3) t1 = i + 3 < S.length ? S[i + 3] : S[i];
    if (i >= 3) { const d = S[i] - S[i - 3]; if (d > 1e-4) peak = Math.max(peak, Math.hypot(S[i + 1] - S[i - 2], S[i + 2] - S[i - 1]) / d); }
  }
  const tot = Math.max(Math.abs(sF), Math.abs(fF));
  const e = {
    n: ++JL.n, kind: kind || C.kind, mode: trickMode, air: +air.toFixed(2), spin: Math.round(sF), flip: Math.round(fF),
    off: sk.off || null, grab: sk.grab ? sk.grab.id : null,
    avg: rot && t0 !== null && t1 > t0 ? Math.round(tot / (t1 - t0)) : null, peak: rot ? Math.round(peak) : null,
    done: rot && t1 !== null ? +(air - t1).toFixed(2) : null, start: rot && t0 !== null ? +t0.toFixed(2) : null,
    vIn: +(C.v0 * 3.6).toFixed(0), vn: +(-Math.min(0, vn)).toFixed(1), q: '?', maxMs: Math.round(C.maxMs), slow: C.slow,
  };
  JL.list.push(e); if (JL.list.length > JL_MAX) JL.list.shift();
  JL.last = e;
  if (JL.on) jlShow();
}
// Hvordan landingen gikk: clean, sketchy, save (må reddes), saved eller fall
function jlQ(q) {
  const e = JL.last;
  if (!e || (e.q !== '?' && e.q !== 'save')) return;
  e.q = q; if (JL.on) jlShow();
}
function jlLive() {
  const el = $('jl-live'); if (!el) return;
  el.textContent = `In the air ${sk.air.toFixed(1)} s · spin ${Math.round(Math.abs(sk.spin) * R2D)}° · flip ${Math.round(Math.abs(sk.flip) * R2D)}°`;
}
function jlShow() {
  const el = $('jlog'); if (!el) return;
  const e = JL.last, Q = { clean: 'Clean', sketchy: 'Sketchy', save: 'Save it', saved: 'Saved', fall: 'Fall', '?': '–' };
  const rows = e ? [
    `<b>Jump ${e.n}</b> · ${e.air.toFixed(2)} s in the air · ${e.vIn} km/h at take-off`,
    e.avg !== null ? `Rotation ${Math.max(Math.abs(e.spin), Math.abs(e.flip))}° · avg ${e.avg}°/s · peak ${e.peak}°/s` : `Spin ${Math.abs(e.spin)}° · flip ${Math.abs(e.flip)}°`,
    e.done !== null ? `Done ${e.done.toFixed(2)} s before landing` : '',
    `Landing ${e.vn.toFixed(1)} m/s into the snow · ${Q[e.q] || e.q}`,
    `Slowest frame ${e.maxMs} ms${e.slow ? ` · ${e.slow} over 100 ms` : ''}`,
  ].filter(Boolean).map(r => `<span>${r}</span>`).join('') : '<span>No jumps yet</span>';
  el.innerHTML = `<span id="jl-live"></span>${rows}<button type="button" id="jl-copy">Copy log (${JL.list.length})</button>`;
  $('jl-copy').onclick = jlCopy;
}
// Loggen som tekst: én linje per hopp
function jlCopy() {
  const txt = JL.list.map(e => JSON.stringify(e)).join('\n'), b = $('jl-copy');
  const ok = () => { if (b) b.textContent = 'Copied'; };
  try { navigator.clipboard.writeText(txt).then(ok, () => jlCopyOld(txt, ok)); } catch (e) { jlCopyOld(txt, ok); }
}
function jlCopyOld(txt, ok) {
  const t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select();
  try { if (document.execCommand('copy')) ok(); } catch (e) { /* valgfritt */ }
  t.remove();
}
