/* ================= Logoen: STOMP IT ================= */
// Egne blokkbokstaver tegnet på et rutenett (høyde 100), skråstilt som i fart.
// O-en er et fjell med snø, M-en får nedslagsstreker, IT ligger i et merke, og to skispor med snøsprut går under.
const LOGO_GLYPHS = {
  S: [60, 'M10 0H60V22H22V39H50L60 49V90L50 100H0V78H38V61H10L0 51V10Z'],
  T: [60, 'M0 0H60V22H41V100H19V22H0Z'],
  O: [74, 'M12 0H62L74 12V88L62 100H12L0 88V12ZM22 22V78H52V22Z'],
  M: [82, 'M0 100V10L10 0H30L41 15L52 0H72L82 10V100H60V36L47 54H35L22 36V100Z'],
  P: [62, 'M0 0H52L62 10V54L52 64H22V100H0ZM22 22V42H40V22Z'],
  I: [22, 'M0 0H22V100H0Z'],
};
function logoWord(word, x0, gap) {
  let x = x0; const parts = [];
  for (const ch of word) { const [w, d] = LOGO_GLYPHS[ch]; parts.push(`<path transform="translate(${x} 0)" d="${d}"/>`); x += w + gap; }
  return { svg: parts.join(''), w: x - gap - x0 };
}
// tone: 'dark' (lys skrift på mørk bunn) eller 'light' (mørk skrift på lys bunn)
function stompLogo({ height = 120, tone = 'dark', title = 'Stomp It' } = {}) {
  const C = tone === 'dark'
    ? { face: '#F4F6F8', edge: '#5BE3A0', line: '#0B141B', badge: '#A8237E', badgeTxt: '#F4F6F8', snow: '#F4F6F8', rock: '#13212B', track: '#5BE3A0', spray: '#F4F6F8' }
    : { face: '#13212B', edge: '#5BE3A0', line: '#13212B', badge: '#A8237E', badgeTxt: '#F4F6F8', snow: '#F4F6F8', rock: '#13212B', track: '#13212B', spray: '#7FA6BF' };
  const st = logoWord('STOMP', 0, 8), it = logoWord('IT', 0, 8);
  const sk = 'skewX(-12)';
  // Tredimensjonal kant: samme bokstaver forskjøvet ned og til høyre, med strek rundt
  const word = (fill, dx, dy, stroke) => `<g transform="translate(${dx} ${dy}) ${sk}" fill="${fill}" fill-rule="evenodd"${stroke ? ` stroke="${stroke}" stroke-width="5" stroke-linejoin="round"` : ''}>${st.svg}</g>`;
  // Fjellet i O-en (O starter på x = 136): tinde med snø, inni hullet i bokstaven
  const ox = 136;
  const id = 'lg' + (stompLogo.n = (stompLogo.n || 0) + 1);
  const mountain = `<g transform="${sk}"><defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A8237E"/><stop offset="0.6" stop-color="#F07A2A"/><stop offset="1" stop-color="#F0B94C"/></linearGradient>
    <clipPath id="${id}c"><rect x="${ox + 22}" y="22" width="30" height="56"/></clipPath></defs>
    <g clip-path="url(#${id}c)"><rect x="${ox + 22}" y="22" width="30" height="56" fill="url(#${id}s)"/>
    <circle cx="${ox + 44}" cy="40" r="5" fill="#FFE7A8"/>
    <path d="M${ox + 14} 80L${ox + 31} 38L${ox + 39} 53L${ox + 46} 44L${ox + 60} 80Z" fill="${C.rock}"/>
    <path d="M${ox + 31} 38L${ox + 36.5} 51.5L${ox + 33.5} 49L${ox + 30.5} 54L${ox + 27.5} 47.5Z" fill="${C.snow}"/>
    <path d="M${ox + 46} 44L${ox + 50} 54L${ox + 47} 52L${ox + 44} 50Z" fill="${C.snow}"/></g></g>`;
  // Nedslagsstreker over M-en
  const mx = 214 + 41 - 12;
  const impact = [[-34, -26, -22, -12], [0, -34, 0, -16], [34, -26, 22, -12], [-52, -6, -38, -2], [52, -6, 38, -2]]
    .map(([a, b, c, d]) => `<path d="M${mx + a} ${b}L${mx + c} ${d}" stroke="${C.edge}" stroke-width="6" stroke-linecap="round"/>`).join('');
  // IT i et skrått merke etter ordet
  const bx = st.w + 26, badge = `<g transform="translate(${bx} -10) rotate(-6) ${sk}">
    <rect x="-10" y="-8" width="${it.w + 20}" height="96" rx="6" fill="${C.badge}" stroke="${C.line}" stroke-width="5"/>
    <g transform="translate(0 5) scale(0.8 0.8)" fill="${C.badgeTxt}">${it.svg}</g></g>`;
  // To skispor som buer opp i tuppene, med snøsprut der skiene treffer
  const ty = 128, tw = st.w + it.w + 40;
  const tracks = [0, 12].map(o => `<path d="M${-6 + o * 0.4} ${ty + o}C${tw * 0.35} ${ty + o + 6} ${tw * 0.7} ${ty + o + 4} ${tw - 30 + o * 0.4} ${ty + o - 2}Q${tw - 8} ${ty + o - 4} ${tw - 2} ${ty + o - 18}" fill="none" stroke="${C.track}" stroke-width="6" stroke-linecap="round"/>`).join('');
  const spray = [[-18, 116, 7], [-30, 104, 5], [-12, 98, 4], [-40, 124, 4], [-26, 132, 6], [-46, 110, 3], [-8, 140, 3]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.spray}"/>`).join('');
  const W = bx + it.w + 40, vb = `-60 -46 ${W + 70} 200`;
  const width = Math.round(height * (W + 70) / 200);
  return `<svg class="stomp-logo" xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${width}" height="${height}" role="img" aria-label="${title}"><title>${title}</title>
    ${tracks}${spray}${impact}
    ${word(C.line, 9, 9, C.line)}${word(C.edge, 7, 7)}${word(C.face, 0, 0, C.line)}${word(C.face, 0, 0)}
    ${mountain}${badge}</svg>`;
}
