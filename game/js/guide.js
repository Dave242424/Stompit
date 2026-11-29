/* ================= Startguiden ================= */
// En rolig guide de første minuttene i et nytt anlegg: se deg rundt, bygg en heis, tegn en løype, sett opp et sted å
// spise og slipp inn gjestene. Hvert steg viser hvor du skal klikke (knappen lyser), og går videre av seg selv når du
// har gjort det. Guiden vises én gang. Du kan lukke den når som helst, og åpne den igjen fra menyen (?-knappen).
const GUIDE_KEY = 'stomp-guide';
const GUIDE = { on: false, i: 0, base: null, doneT: 0, el: null, hint: null, cam: null };
const guideSeen = () => { try { return !!localStorage.getItem(GUIDE_KEY); } catch (e) { return true; } };
const FOOD_T = ['cafe', 'bakery', 'inn', 'toprest', 'rental', 'grocery'];
const GUIDE_STEPS = [
  { title: 'Welcome to your resort', text: 'This short guide shows the basics in a few minutes: a lift, a piste and a place to eat. Close it any time with ×.', next: 'Show me' },
  { title: 'Look around', text: 'Drag to move the map. Right-click and drag to rotate, and scroll to zoom in. Find a slope you like for your first lift.', done: () => GUIDE.cam && (Math.abs(camCtl.tx - GUIDE.cam.x) + Math.abs(camCtl.tz - GUIDE.cam.z) > 60 || Math.abs(camCtl.dist - GUIDE.cam.d) > GUIDE.cam.d * 0.25 || Math.abs(camCtl.yaw - GUIDE.cam.y) > 0.3) },
  { title: 'Build a lift', text: 'Open <b>Lifts</b> in the bar at the bottom and pick a lift. Click at the bottom of the slope, then at the top, and press <b>✓</b> to build it.', hint: '#tools [data-cat="lifts"]', done: b => G.lifts.length > b.lifts },
  { title: 'Draw a piste', text: 'Open <b>Pistes</b>. Start at the top of your new lift and click your way down to the bottom station. The steepness decides the color, from green to black.', hint: '#tools [data-cat="pistes"]', done: b => G.slopes.length > b.slopes },
  { title: 'Somewhere to eat', text: 'Hungry guests go home early. Open <b>Buildings</b> and put a café near the bottom of the lift. A ski rental next to it earns money too.', hint: '#tools [data-cat="bldg"]', done: b => G.bldgs.filter(B => FOOD_T.includes(B.type)).length > b.food },
  { title: 'Let the guests in', text: 'Speed up time with <b>4×</b> at the top and watch the guests arrive. Click a guest, a lift or a piste to see how it’s going.', hint: '#topbar [data-speed="2"]', done: () => speedIdx >= 2 },
  { title: 'You’re all set', text: 'The goals on the left show what to try next: more pistes, a village, a terrain park, events. You can open this guide again from the menu under <b>?</b>.', next: 'Done' },
];
function guideBase() { return { lifts: G.lifts.length, slopes: G.slopes.length, food: G.bldgs.filter(B => FOOD_T.includes(B.type)).length }; }
function guideStart(again) {
  if (!G || PLAY) return;
  GUIDE.on = true; GUIDE.i = again ? 1 : 0; GUIDE.base = guideBase(); GUIDE.doneT = 0; GUIDE.cam = { x: camCtl.tx, z: camCtl.tz, d: camCtl.dist, y: camCtl.yaw };
  try { localStorage.setItem(GUIDE_KEY, 'shown'); } catch (e) { /* valgfritt */ }
  guideRender();
}
function guideEnd(finished) {
  GUIDE.on = false; guideHint(null);
  try { localStorage.setItem(GUIDE_KEY, finished ? 'done' : 'closed'); } catch (e) { /* valgfritt */ }
  if (GUIDE.el) GUIDE.el.hidden = true;
  const gc = document.getElementById('goalcard'); if (gc) gc.classList.remove('gc-quiet');
  if (!finished) toast('Guide closed. You can open it again from the menu under ?.');
}
function guideGo(i) {
  GUIDE.i = clamp(i, 0, GUIDE_STEPS.length - 1); GUIDE.base = guideBase(); GUIDE.doneT = 0;
  GUIDE.cam = { x: camCtl.tx, z: camCtl.tz, d: camCtl.dist, y: camCtl.yaw };
  guideRender();
}
// Lyser opp knappen steget handler om
function guideHint(sel) {
  if (GUIDE.hint) GUIDE.hint.classList.remove('coach');
  GUIDE.hint = sel ? document.querySelector(sel) : null;
  if (GUIDE.hint) GUIDE.hint.classList.add('coach');
}
function guideRender() {
  let el = GUIDE.el;
  if (!el) {
    el = GUIDE.el = document.createElement('section'); el.id = 'guidecard'; el.className = 'guidecard'; el.setAttribute('aria-live', 'polite'); el.setAttribute('aria-label', 'Starter guide');
    const col = document.getElementById('leftcol'); if (col) col.insertBefore(el, col.firstChild); else document.body.appendChild(el);
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-g]'); if (!b) return;
      const a = b.dataset.g;
      if (a === 'close') guideEnd(false);
      else if (a === 'next') { if (GUIDE.i >= GUIDE_STEPS.length - 1) guideEnd(true); else guideGo(GUIDE.i + 1); }
      else if (a === 'back') guideGo(GUIDE.i - 1);
    });
  }
  const S = GUIDE_STEPS[GUIDE.i], n = GUIDE_STEPS.length, ok = GUIDE.doneT > 0, auto = !!S.done;
  el.hidden = false;
  el.innerHTML = `<div class="gc-top"><span class="gc-step">${GUIDE.i ? `Step ${GUIDE.i} of ${n - 2}` : 'Starter guide'}</span><button class="gc-x" data-g="close" title="Close the guide" aria-label="Close the guide">×</button></div>
    <h4>${ok ? '<span class="gc-ok" aria-hidden="true">✓</span>' : ''}${S.title}</h4><p>${S.text}</p>
    <div class="gc-prog" aria-hidden="true"><i style="width:${Math.round(GUIDE.i / (n - 1) * 100)}%"></i></div>
    <div class="btnrow">${GUIDE.i > 1 && GUIDE.i < n - 1 ? '<button class="btn" data-g="back">Back</button>' : ''}${auto ? `<button class="btn${ok ? ' pri' : ''}" data-g="next">${ok ? 'Next' : 'Skip this step'}</button>` : `<button class="btn pri" data-g="next">${S.next || 'Next'}</button>`}</div>`;
  el.classList.toggle('done', ok);
  guideHint(ok ? null : S.hint || null);
  const gc = document.getElementById('goalcard'); if (gc) gc.classList.add('gc-quiet');
}
// Hver 0,4 s: start guiden i et nytt anlegg, og se om steget er gjort
function guideTick() {
  if (!G || typeof mode === 'undefined') return;
  const ready = mode === 'build' && !PLAY && document.getElementById('modal').hidden && document.getElementById('loading').hidden;
  if (!GUIDE.on) {
    // Ikke i automatiske tester (de styrer spillet selv), og bare i et nytt anlegg
    if (ready && !guideSeen() && !navigator.webdriver && (!G.days || G.days.length < 2)) guideStart(false);
    return;
  }
  if (GUIDE.el) GUIDE.el.hidden = mode !== 'build';
  if (!ready) return;
  const S = GUIDE_STEPS[GUIDE.i];
  if (S.done && !GUIDE.doneT && S.done(GUIDE.base)) { GUIDE.doneT = performance.now(); sfx('goal'); guideRender(); }
  // Gjort: gå videre av seg selv etter et lite øyeblikk
  if (GUIDE.doneT && performance.now() - GUIDE.doneT > 1800) guideGo(GUIDE.i + 1);
}
setInterval(guideTick, 400);

