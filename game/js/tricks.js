/* ================= Korker, oppvridning og landing i trinn ================= */
// Skråskru: når salto og skru kombineres, roterer kroppen rundt en skrå akse. Skrur du først, blir det cork.
// Tar du salto bakover før skruen, blir det rodeo, og salto forover gir misty. Én cork er én gang ned på skrå og opp igjen,
// og den går litt over halvparten så fort som skruen, så en vanlig cork 720 har én cork på to hele skruer.
const OFFAXIS = {
  cork: { name: 'cork', amp: 1.5, ax: [1, 0, 0.75], sign: -1 },
  rodeo: { name: 'rodeo', amp: 2.35, ax: [1, 0, 0.35], sign: -1 },
  misty: { name: 'misty', amp: 2.0, ax: [1, 0, -0.55], sign: 1 },
  bio: { name: 'bio', amp: 1.9, ax: [1, 0, -0.8], sign: 1 },
};
// Hjelp i triksene: real (ingen hjelp, standard), mid (litt hjelp) eller easy (full hjelp). Uten hjelp skrur og salter du
// så lenge du holder tasten, og kroppen stopper der den stopper når du slipper: du må selv treffe landingen (airRotFree i
// physics.js). Med hjelp fullfører kroppen rotasjonen og treffer landingen for deg (airRotHelp), og landingen har mer
// slingringsmonn. Hjelpen slås på i innstillingene. Ny nøkkel, så alle starter uten hjelp etter omleggingen.
const TRICK_KEY = 'stomp-tricks-v2';
const trickModeOf = m => m === 'easy' || m === 'mid' ? m : 'real';
let trickMode = (() => { try { return trickModeOf(localStorage.getItem(TRICK_KEY)); } catch (e) { return 'real'; } })();
function setTrickMode(m) { trickMode = trickModeOf(m); try { localStorage.setItem(TRICK_KEY, trickMode); } catch (e) { /* valgfritt */ } }
const easyTricks = () => trickMode !== 'real';
// Slingringsmonn i landinger og på rails: 1 med full hjelp, 0,5 med litt, 0 uten
const trickE = () => trickMode === 'real' ? 0 : trickMode === 'mid' ? 0.5 : 1;
// Grep som allerede har et fullt navn og ikke trenger «grab» etter seg
const GRAB_FULL = new Set(['truck', 'critical', 'stale', 'seaman', 'octo', 'iron', 'seatbelt', 'djapan']);
// Hvor fort saltoer, skruer og korker går, valgt i innstillingene
const trickSens = () => (G && G.settings && G.settings.trickSens) || 1;
// Frikjørerne sier cork 7 om en cork 720 og dub 10 om en dobbel cork 1080
function offAxisName(kind, nc, deg) {
  const n = Math.min(nc, 4), num = Math.floor(deg / 100);
  const long = ['', '', 'Double ', 'Triple ', 'Quadruple '][n] + (n > 1 ? kind : kind.charAt(0).toUpperCase() + kind.slice(1)) + ' ' + deg;
  const short = (['', '', 'dub ', 'triple ', 'quad '][n] + (kind === 'cork' && n > 1 ? '' : kind + ' ') + num).trim();
  return deg >= 360 ? `${long} (${short})` : long;
}
// Hvor mye kroppen ligger på skrå nå: 0 rett opp, størst midt i hver cork
const offTilt = () => { const O = OFFAXIS[sk.off]; return O ? O.sign * O.amp * (1 - Math.cos(sk.flip)) / 2 : 0; };
const _oq = new THREE.Quaternion(), _oq2 = new THREE.Quaternion(), _oa = new THREE.Vector3(), _oy = new THREE.Vector3(0, 1, 0);
// Kroppen skrur rundt sin egen lengdeakse mens lengdeaksen legger seg på skrå mot en fast kant
function offAxisPose(g) {
  const O = OFFAXIS[sk.off];
  _oa.set(O.ax[0], O.ax[1], O.ax[2] * (sk.offSd || 1)).normalize();
  _oq.setFromAxisAngle(_oa, offTilt()); _oq2.setFromAxisAngle(_oy, sk.spin);
  g.quaternion.copy(_oq).multiply(_oq2);
}
// I lufta, før rotasjonen blir lagt til: husker om du startet med skru eller salto, og legger kroppen på skrå når begge er i gang
function airTrickMode(fk, st2) {
  if (!sk.firstRot && (fk || st2 || Math.abs(sk.spinV) > 1)) sk.firstRot = fk && !st2 && Math.abs(sk.spinV) < 1 ? 'flip' : 'spin';
  if (!sk.off && fk && (st2 || Math.abs(sk.spinV) > 1.2) && Math.abs(sk.flip) < 1.2) {
    // Frontflip inn i skruen: misty hvis salto kom først, bio hvis skruen kom først
    sk.off = fk < 0 ? (sk.firstRot === 'spin' ? 'bio' : 'misty') : sk.firstRot === 'flip' ? 'rodeo' : 'cork';
    sk.offSd = Math.sign(sk.spinV || st2) || 1;
  }
}

// Linja under farten: spensten mens du lader, skråskruen i lufta, og switch når du kjører baklengs
function trickHUD() {
  if (mode !== 'ski' || sk.ride || sk.crash > 0) return '';
  const sF = sk.setF || 0, sS = sk.setS || 0, set = sk.ground && (Math.abs(sF) > 0.15 || Math.abs(sS) > 0.15);
  const setTxt = set ? `Set: ${[Math.abs(sF) > 0.15 ? (sF > 0 ? 'backflip' : 'frontflip') : '', Math.abs(sS) > 0.15 ? (sS > 0 ? 'spin ←' : 'spin →') : ''].filter(Boolean).join(' + ')}` : '';
  if (sk.loadOn && sk.ground) return `<br>Pop ${'▮'.repeat(Math.round(sk.load * 5))}${'▯'.repeat(5 - Math.round(sk.load * 5))}${set ? ' · ' + setTxt : ''}`;
  if (set) return '<br>' + setTxt;
  if (!sk.ground && sk.off) return `<br>${OFFAXIS[sk.off].name} ${Math.round(Math.abs(sk.spin) / Math.PI) * 180}`;
  if (sk.ground && sk.vel.length() > 2 && sk.vel.x * Math.sin(sk.psi) + sk.vel.z * Math.cos(sk.psi) < -1) return '<br>Switch';
  return '';
}

/* ---------- Spenst og sats ---------- */
// Hold hopp-tasten for å lade spensten, og slipp for å hoppe. Kjører du over hoppkanten mens du lader, popper du ekstra
// høyt fra kanten. Trikseknappene du holder på bakken (setStep) blir rotasjonen du letter med (airStart).
function chargeJump(dt, I, steer, Gr, n) {
  const v = sk.vel;
  if (!Gr.jump || sk.akja) { sk.loadOn = false; sk.load = 0; return; }
  if (sk.jumpReq || I.jump) {
    if (!sk.loadOn) { sk.loadOn = true; sk.load = 0; }
    sk.load = Math.min(1, sk.load + dt / 0.55);
  } else if (sk.loadOn) {
    // En ekte ollie på ski: et kort trykk løfter kroppen rundt 20 cm (2 m/s), full lading rundt 55 cm (3,3 m/s, 0,67 s i
    // lufta). Føttene kommer litt høyere, for knærne trekkes opp (se railPhysics: 25 cm slingringsmonn opp på en rail).
    const k = (2.0 + 1.3 * sk.load) * (Gr.pop || 1) * (flowSend() ? 1.15 : 1), load = sk.load;
    // Hopp rett fra en press: nollie fra tuppen, ollie fra halen
    const pz = sk.press && !sk.press.rail ? sk.press.end : sk.pressGone && (sk.runT || 0) - sk.pressGone.at < 0.3 ? sk.pressGone.end : null;
    if (pz) { sk.popTake = pz === 'nose' ? 'nollie' : 'ollie'; if (sk.press && !sk.press.rail) pressEnd(sk.press); sk.press = null; sk.pressGone = null; }
    v.x += n.x * k; v.y += n.y * k; v.z += n.z * k;
    sk.loadOn = false; sk.load = 0;
    takeoff(); sfx('jump'); airStart(load);
  }
}
// Pop fra hoppkanten: spensten du har ladet, blir ekstra fart oppover. Det er beina som strekkes i satsen, så det gir
// høyst 0,9 m/s ekstra (noen desimeter høyere), ikke et nytt hopp. Gir tilbake hvor mye du hadde ladet.
function popOff() {
  if (!sk.loadOn) return 0;
  const load = sk.load;
  sk.vel.y += 0.9 * load * (gearOf().pop || 1);
  if (load > 0.85) flash('Perfect pop!', 'You held the charge all the way to the lip', 0.8);
  sk.loadOn = false; sk.load = 0;
  return load;
}

/* ---------- Bakketriks: press og butter ---------- */
// Shift + W: nosepress, Shift + S: tailpress. Med A/D samtidig vrir du deg rundt på tuppen eller halen: butter 180, 360 …
// Hopper du fra en press, blir det nollie (fra tuppen) eller ollie (fra halen). På butter-paden teller alt halvannen gang.
function pressStep(dt, on, nose) {
  const S = sk.press;
  // Første gang på en butter-pad: et hint om press og butter
  if (!on && !skiTips.pad && PQ.o && PQ.o.T.kind === 'pad' && sk.ground) { skiTips.pad = true; flash('Butter pad', 'Shift + W or S to press, add A/D to butter', 2.2); }
  if (on) {
    if (!S || S.rail) sk.press = { end: nose ? 'nose' : 'tail', t: 0, rot: 0, psi: sk.psi, pad: false };
    const P = sk.press; P.t += dt; P.rot += angW(sk.psi - P.psi); P.psi = sk.psi;
    if (PQ.o && PQ.o.T.kind === 'pad') P.pad = true;
    sk.tech = Math.abs(P.rot) > 0.5 ? 'butter' : 'press';
  } else if (S) { sk.press = null; if (!S.rail) { pressEnd(S); sk.pressGone = { end: S.end, at: sk.runT || 0 }; } }
}
function pressEnd(S) {
  const halves = Math.round(Math.abs(S.rot) / Math.PI), end = S.end === 'nose' ? 'Nose' : 'Tail';
  if (S.t < 0.35 && !halves) return;
  let name = halves ? `${end} butter ${halves * 180}` : `${end} press`, pts = halves ? 60 + halves * 130 + S.t * 30 : 25 + S.t * 50;
  if (S.pad) { pts *= 1.5; name += ' on the butter pad'; }
  addTrickPoints(Math.round(pts), name + (S.t >= 1 ? ` ${S.t.toFixed(1)} s` : '') + '!', 'butter');
}
