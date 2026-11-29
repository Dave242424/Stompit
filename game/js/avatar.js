/* ================= Din egen skiløper ================= */
const AVATAR_KEY = 'tromso-skitycoon-avatar';
const AV_PAL = {
  jacket: { label: 'Jacket', cols: ['#1E8C8A', '#A8237E', '#D12A2F', '#1E5BD0', '#1F6E5A', '#F0B94C', '#13212B', '#F2F4F6', '#7A3FB0', '#F07A2A', '#2FA3C9', '#C9B48A'] },
  band: { label: 'Accent', cols: ['#13212B', '#F2F4F6', '#F0B94C', '#D12A2F', '#A8237E', '#1E5BD0', '#5BE3A0', '#F07A2A'] },
  pants: { label: 'Pants', cols: ['#22324A', '#1B2530', '#2B3238', '#3A4A5A', '#5A3A2A', '#7A8A5A', '#C9B48A', '#F2F4F6', '#A8237E', '#1E5BD0'] },
  helmet: { label: 'Helmet', cols: ['#1A1F24', '#F2F4F6', '#D12A2F', '#F0B94C', '#1E5BD0', '#1F6E5A', '#A8237E', '#C0C6CC'] },
  goggles: { label: 'Goggles', cols: ['#F0B94C', '#5BE3A0', '#2F86C9', '#D12A2F', '#B07AE0', '#E8E8E8'] },
  gloves: { label: 'Gloves', cols: ['#15181B', '#D12A2F', '#F2F4F6', '#F0B94C', '#1E5BD0'] },
  skis: { label: 'Skis', cols: ['#F2F4F6', '#F0B94C', '#D12A2F', '#1E5BD0', '#13212B', '#1F6E5A', '#A8237E'] },
  skin: { label: 'Skin', cols: ['#F3D7C0', '#E5B994', '#C68C62', '#A06A44', '#7A4A2C', '#52321E'] },
  board: { label: 'Snowboard', cols: ['#1E9AA8', '#D12A2F', '#13212B', '#F0B94C', '#7A3FB0', '#F2F4F6'] },
};
const AV_DEFAULT = { v: 2, name: '', style: 'pro', pattern: 'yoke', jacket: '#1E8C8A', band: '#13212B', pants: '#22324A', helmet: '#1A1F24', goggles: '#F0B94C', gloves: '#15181B', skis: '#F2F4F6', skin: '#C68C62', board: '#1E9AA8' };
let avatar = (() => { try { return Object.assign({}, AV_DEFAULT, JSON.parse(localStorage.getItem(AVATAR_KEY) || '{}')); } catch (e) { return Object.assign({}, AV_DEFAULT); } })();
// Den nye kroppen (Pro shell) byttes inn én gang for lagrede skiløpere fra før. Du kan velge den gamle stilen igjen i editoren.
if (!(avatar.v >= 2)) { avatar.v = 2; avatar.style = 'pro'; try { if (localStorage.getItem(AVATAR_KEY)) localStorage.setItem(AVATAR_KEY, JSON.stringify(avatar)); } catch (e) { /* valgfritt */ } }
const avatarName = () => (avatar.name || '').trim() || 'You';
function saveAvatar() { try { localStorage.setItem(AVATAR_KEY, JSON.stringify(avatar)); } catch (e) { /* valgfritt */ } }
// Setter fargene på 3D-modellen
function applyAvatar() {
  const M = SKP.mats; if (!M) return;
  M.jacket.color.set(avatar.jacket); M.pants.color.set(avatar.pants); M.helm.color.set(avatar.helmet);
  M.goggle.color.set(avatar.goggles); M.goggle.emissive.set(avatar.goggles).multiplyScalar(0.35);
  M.glove.color.set(avatar.gloves); M.skiTop.color.set(avatar.skis);
  if (M.band) M.band.color.set(avatar.band); if (M.skin) M.skin.color.set(avatar.skin);
  if (SKP.board) SKP.board.children[1].material.color.set(avatar.board);
  if (SKP.wingMesh) SKP.wingMesh.material.color.set(avatar.jacket);
  if (SKP.skin) bodyStyle(SKP.skin, avatar.style, avatar.pattern);
}
// Liten tegning av skiløperen forfra, som oppdateres mens du velger. Viser snittet og mønsteret.
let _avId = 0;
const AV_CUT = {
  pro: { hem: 112, w0: 2, w1: -1, hood: true, flaps: true },
  baggy: { hem: 116, w0: 4, w1: 0, hood: true },
  slim: { hem: 104, w0: 1, w1: -2, hood: false },
  puffer: { hem: 108, w0: 6, w1: 3, hood: true, quilt: true },
  anorak: { hem: 128, w0: 6, w1: 1, hood: true, pouch: true },
};
function avPattern(id, acc) {
  const f = `fill="${acc}"`;
  if (id === 'yoke') return `<path d="M10 40 L110 40 L110 70 ${[100, 90, 80, 70, 60, 50, 40, 30, 20, 10].map((x, i) => `L${x} ${i % 2 ? 70 : 64}`).join(' ')} Z" ${f}/>`;
  if (id === 'split') return `<rect x="10" y="98" width="100" height="40" ${f}/><rect x="10" y="88" width="30" height="30" ${f}/><rect x="80" y="88" width="30" height="30" ${f}/>`;
  if (id === 'chevron') return [0, 13].map(o => `<path d="M10 ${86 + o} L60 ${100 + o} L110 ${86 + o} L110 ${93 + o} L60 ${107 + o} L10 ${93 + o} Z" ${f}/>`).join('');
  if (id === 'check') { let q = ''; for (let y = 52; y < 130; y += 14) q += `<rect x="10" y="${y}" width="100" height="6" ${f} opacity=".55"/>`; for (let x = 18; x < 110; x += 14) q += `<rect x="${x}" y="40" width="6" height="96" ${f} opacity=".55"/>`; return q; }
  if (id === 'camo') return [[46, 66, 9, 6], [70, 84, 8, 5], [52, 102, 10, 6], [76, 110, 7, 5], [30, 90, 6, 8], [88, 70, 6, 7], [62, 76, 5, 4]].map(([x, y, rx, ry], i) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${f}${i % 2 ? ' opacity=".55"' : ''}/>`).join('');
  if (id === 'aurora') return `<path d="M10 66 Q35 56 60 68 T110 64 L110 72 Q85 80 60 74 T10 76 Z" ${f}/><path d="M10 86 Q35 80 60 90 T110 86 L110 90 Q85 96 60 93 T10 91 Z" ${f} opacity=".7"/>`;
  return '';
}
function avatarSVG(a, mini) {
  const C = AV_CUT[a.style] || AV_CUT.baggy, id = 'av' + (++_avId), w0 = C.w0, w1 = C.w1, hem = C.hem;
  const torso = `M${40 - w1} 58 Q60 50 ${80 + w1} 58 L${84 + w0} ${hem} Q60 ${hem + 6} ${36 - w0} ${hem} Z`;
  const arms = `M${40 - w1} 62 L22 104 L30 108 L46 76 Z M${80 + w1} 62 L98 104 L90 108 L74 76 Z`;
  const pat = avPattern(a.pattern, a.band);
  const jacket = `<path d="${torso}" fill="${a.jacket}"/><path d="${arms}" fill="${a.jacket}"/>`
    + (pat ? `<clipPath id="${id}"><path d="${torso} ${arms}"/></clipPath><g clip-path="url(#${id})">${pat}</g>` : '')
    + `<path d="M${38 - w1} 74 L${82 + w1} 74 L${83 + w1} 90 L${37 - w1} 90 Z" fill="${a.band}"/>`
    + (C.quilt ? [68, 98, 106].map(y => `<path d="M${37 - w0} ${y} L${83 + w0} ${y}" stroke="rgba(0,0,0,.22)" stroke-width="1.2"/>`).join('') : '')
    + (C.pouch ? `<rect x="48" y="100" width="24" height="14" rx="3" fill="rgba(0,0,0,.16)"/>` : '')
    + (C.flaps ? `<rect x="40" y="100" width="13" height="4" rx="1" fill="rgba(0,0,0,.16)"/><rect x="67" y="100" width="13" height="4" rx="1" fill="rgba(0,0,0,.16)"/><path d="M64 66 L74 61" stroke="rgba(0,0,0,.3)" stroke-width="1.2"/>` : '')
    + `<path d="M60 54 L60 ${hem + 4}" stroke="rgba(0,0,0,.3)" stroke-width="1.2"/>`;
  if (mini) return `<svg viewBox="20 44 80 ${hem - 34}" width="34" height="38" aria-hidden="true">${jacket}</svg>`;
  return `<svg viewBox="0 0 120 190" width="120" height="190" role="img" aria-label="Your skier">
    <rect x="8" y="176" width="46" height="6" rx="3" fill="${a.skis}" transform="rotate(-4 31 179)"/><rect x="66" y="176" width="46" height="6" rx="3" fill="${a.skis}" transform="rotate(4 89 179)"/>
    <path d="M${44 - w0 / 2} 112 L${40 - w0 / 2} 172 L54 172 L60 128 L66 172 L${80 + w0 / 2} 172 L${76 + w0 / 2} 112 Z" fill="${a.pants}"/>
    <rect x="38" y="166" width="17" height="10" rx="3" fill="#22282E"/><rect x="65" y="166" width="17" height="10" rx="3" fill="#22282E"/>
    ${C.hood ? `<path d="M46 56 Q60 46 74 56 L72 60 Q60 54 48 60 Z" fill="${a.jacket}" stroke="rgba(0,0,0,.25)" stroke-width="1"/>` : ''}
    ${jacket}
    <circle cx="26" cy="108" r="6" fill="${a.gloves}"/><circle cx="94" cy="108" r="6" fill="${a.gloves}"/>
    <line x1="26" y1="108" x2="18" y2="176" stroke="#9AA3AA" stroke-width="2"/><line x1="94" y1="108" x2="102" y2="176" stroke="#9AA3AA" stroke-width="2"/>
    <rect x="54" y="48" width="12" height="10" fill="${a.skin}"/><ellipse cx="60" cy="40" rx="15" ry="16" fill="${a.skin}"/>
    <path d="M41 37 A19 19 0 0 1 79 37 Z" fill="${a.helmet}" stroke="#13212B" stroke-width="1.5"/>
    <rect x="44" y="32" width="32" height="11" rx="5" fill="${a.goggles}" stroke="#13212B" stroke-width="1.5"/>
  </svg>`;
}
function showAvatar() {
  const draft = Object.assign({}, avatar);
  const styleRows = () => `<div class="avrow"><span>Style</span><div class="avchips" role="radiogroup" aria-label="Style">${Object.entries(OUTFITS).map(([k, O]) => `<button class="avchip${draft.style === k ? ' on' : ''}" data-style="${k}" role="radio" aria-checked="${draft.style === k}" title="${esc(O.desc || '')}">${avatarSVG(Object.assign({}, draft, { style: k }), true)}<span>${esc(O.name)}</span></button>`).join('')}</div></div>`
    + `<div class="avrow"><span>Pattern</span><div class="avchips pat" role="radiogroup" aria-label="Pattern">${Object.entries(PATTERNS).map(([k, P]) => `<button class="avchip${draft.pattern === k ? ' on' : ''}" data-pattern="${k}" role="radio" aria-checked="${draft.pattern === k}">${avatarSVG(Object.assign({}, draft, { pattern: k }), true)}<span>${esc(P.name)}</span></button>`).join('')}</div></div>`;
  const rows = () => styleRows() + Object.entries(AV_PAL).map(([k, P]) => `<div class="avrow"><span>${P.label}</span><div class="swatches" role="radiogroup" aria-label="${P.label}">${P.cols.map(c => `<button class="sw${draft[k] === c ? ' on' : ''}" data-k="${k}" data-c="${c}" style="background:${c}" role="radio" aria-checked="${draft[k] === c}" aria-label="${P.label} ${c}"></button>`).join('')}</div></div>`).join('');
  const html = `<div class="card" role="dialog" aria-modal="true" aria-label="Your skier"><div class="hero"><div class="eyebrow">Your skier</div><h1>Make your own</h1></div>
    <div class="body"><div class="avatar"><div class="avprev" id="avprev">${avatarSVG(draft)}</div><div class="avopts">
      <label class="avname"><span>Name in the results</span><input type="text" id="av-name" maxlength="18" value="${esc(draft.name)}" placeholder="You"></label>
      <div id="avrows">${rows()}</div></div></div>
      <div class="btnrow"><button class="btn pri" data-m="save" data-primary>Save</button><button class="btn" data-m="cancel">Cancel</button></div></div></div>`;
  showModal(html, m => {
    if (m !== 'save') return;
    draft.name = ($('av-name').value || '').slice(0, 18);
    avatar = draft; saveAvatar(); applyAvatar();
    toast(`Your skier is saved${avatar.name ? ': ' + avatar.name : ''}.`, 'good');
  });
  const host = $('modal');
  host.querySelector('#avrows').addEventListener('click', e => {
    const b = e.target.closest('.sw,.avchip'); if (!b) return;
    if (b.dataset.style) draft.style = b.dataset.style; else if (b.dataset.pattern) draft.pattern = b.dataset.pattern; else draft[b.dataset.k] = b.dataset.c;
    host.querySelector('#avrows').innerHTML = rows();
    host.querySelector('#avprev').innerHTML = avatarSVG(draft);
  });
}
