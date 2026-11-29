/* ================= Byggemaler ================= */
// En mal er en gruppe bygg med plass og retning i forhold til hverandre. Du plasserer hele gruppa med ett klikk
// (T dreier den), og hvert bygg får terrengforming og vei inn som om du bygde det selv. Bygg som ikke får plass,
// hoppes over. Egne maler lagrer du fra et bygg: alt innenfor 110 m blir med, også pynten.
const TPL_KEY = 'stomp-templates';
const TPL_BUILTIN = [
  { id: 'base', name: 'Base area', desc: 'Parking with a ski rental, a café and a sports shop by the slope', parts: [['parking', 0, 0, 0], ['rental', -31, -50, 0], ['cafe', 0, -57, 0], ['shop', 31, -50, 0]] },
  { id: 'village', name: 'Village street', desc: 'Chalets and Nordic cabins on both sides, with a bakery and a grocery store', parts: [['chalet', -34, -13, 0], ['nordic', -16, -13, 0], ['bakery', 1, -13, 0], ['grocery', 19, -13, 0], ['chalet', 38, -13, 0], ['nordic', -26, 13, Math.PI], ['chalet', -8, 13, Math.PI], ['nordic', 10, 13, Math.PI], ['chalet', 28, 13, Math.PI]] },
  { id: 'apres', name: 'Après corner', desc: 'An après bar between a café and a bakery', parts: [['apres', 0, 0, 0], ['cafe', -35, 4, 0], ['bakery', 24, 4, 0]] },
  { id: 'hamlet', name: 'Cabin hamlet', desc: 'Nordic and modern cabins in a loose cluster', parts: [['nordic', -19, 0, 0.3], ['modern', 0, -5, 0], ['nordic', 19, 0, -0.3], ['modern', -10, 19, Math.PI], ['nordic', 11, 20, Math.PI + 0.2]] },
  { id: 'square', name: 'Village square', desc: 'A village hall with a mountain inn and a craft shop, and townhouses across the square', parts: [['hall', 0, -14, 0], ['inn', -26, -10, 0], ['craft', 22, -8, 0], ['townhouse', 0, 22, Math.PI]] },
  { id: 'logtun', name: 'Log cabin yard', desc: 'Four log cabins around a sauna with hot tubs', parts: [['sauna', 0, 0, 0], ['log', -17, -6, 0.2], ['log', 16, -7, -0.25], ['log', -10, 16, Math.PI - 0.2], ['log', 11, 17, Math.PI + 0.25]] },
];
function userTemplates() { try { return JSON.parse(localStorage.getItem(TPL_KEY) || '[]') || []; } catch (e) { return []; } }
function saveUserTemplates(L) { try { localStorage.setItem(TPL_KEY, JSON.stringify(L.slice(-20))); } catch (e) { /* valgfritt */ } }
const allTemplates = () => [...TPL_BUILTIN, ...userTemplates()];
const tplById = id => allTemplates().find(T => T.id === id);
// Hver del med plass, retning og om den får plass, for en mal plassert i (x, z) dreid rot
function tplLayout(T, x, z, rot) {
  return T.parts.map(([type, lx, lz, dr, decor]) => {
    const [px, pz] = toWorld(x, z, rot, lx, lz), r = rot + (dr || 0), fit = padFit(type, px, pz, r), errs = bldgErrors(type, px, pz, fit);
    return { type, x: px, z: pz, rot: r, fit, errs, decor, cost: BLDG_TYPES[type].cost + fit.cost };
  });
}
function tplPreview(p) {
  const T = tplById(tool.sub); if (!T) { tool.preview = null; return; }
  const L = tplLayout(T, p.x, p.z, tool.bRot || 0);
  for (const q of L) {
    const [w, d] = bsize(q.type), hgt = isHouse(q.type) || VSERV.has(q.type) ? 7 : 5;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, d), q.errs.length ? MAT.bad : MAT.over);
    m.position.set(q.x, q.fit.base + hgt / 2, q.z); m.rotation.y = q.rot; m.renderOrder = 20; previewGroup.add(m);
  }
  tool.preview = { L, ok: L.filter(q => !q.errs.length).length, cost: L.filter(q => !q.errs.length).reduce((s, q) => s + q.cost, 0) };
}
function tplClick(p) {
  const T = tplById(tool.sub); if (!T) return;
  const L = tplLayout(T, p.x, p.z, tool.bRot || 0), ok = L.filter(q => !q.errs.length);
  if (!ok.length) { toast('Nothing fits here. Try a flatter spot, or turn the template with T.', 'bad'); return; }
  const need = ok.reduce((s, q) => s + q.cost, 0);
  if (need > G.money) { toast(`You can’t afford it: the template costs about ${kr(need)}.`, 'bad'); return; }
  const m0 = G.money, items = []; let skipped = L.length - ok.length, roads = 0;
  for (const q of ok) {
    // Det forrige bygget kan ha tatt plassen: sjekk på nytt
    const fit = padFit(q.type, q.x, q.z, q.rot); if (bldgErrors(q.type, q.x, q.z, fit).length) { skipped++; continue; }
    let B, R = null;
    if (LOT_CAR.has(q.type)) { const acc = lotAccessPlan(q.type, q.x, q.z, q.rot); ({ B, R } = placeLot(q.type, q.x, q.z, q.rot, acc)); }
    else B = addBldg(q.type, q.x, q.z, { rot: q.rot });
    if (q.decor && B) { B.decor = Object.assign({}, q.decor); removeMesh(B); buildBldgMesh(B); }
    items.push(['bldg', B]); if (R) { items.push(['road', R]); roads++; }
  }
  pushUndo(items, m0 - G.money, T.name);
  if (roads) paintRoads();
  updateMaskTex(); afterBuild(); tool.hoverKey = null;
  toast(`${T.name}: ${items.filter(i => i[0] === 'bldg').length} buildings for ${kr(m0 - G.money)}${roads ? `, with ${roads} access ${roads === 1 ? 'road' : 'roads'}` : ''}${skipped ? `. ${skipped} didn’t fit and were skipped` : ''}.`, 'good');
  roadNet(); const nc = items.filter(i => i[0] === 'bldg' && i[1] && LOT_CAR.has(i[1].type) && !i[1].conn).length;
  if (nc) toast(`${nc} of the houses have no road yet, so no guests can stay there. Select one and plan an access road.`, 'bad');
}
// Lagre bygg rundt B som en egen mal, sett fra B
function tplSaveFrom(B) {
  const c = Math.cos(B.rot || 0), s = Math.sin(B.rot || 0), parts = [];
  for (const o of G.bldgs) {
    if (o.type === 'station' || o.type === 'kids' || dist2d(o.x, o.z, B.x, B.z) > 110) continue;
    const dx = o.x - B.x, dz = o.z - B.z;
    parts.push([o.type, Math.round((c * dx - s * dz) * 10) / 10, Math.round((s * dx + c * dz) * 10) / 10, (o.rot || 0) - (B.rot || 0), o.decor ? Object.assign({}, o.decor) : undefined]);
  }
  const L = userTemplates(), n = L.length + 1;
  const T = { id: 'u' + Date.now(), name: `My template ${n}`, desc: parts.map(q => BLDG_TYPES[q[0]].name).filter((v, i, a) => a.indexOf(v) === i).slice(0, 4).join(', '), parts, mine: true };
  L.push(T); saveUserTemplates(L);
  toast(`Saved “${T.name}” with ${parts.length} ${parts.length === 1 ? 'building' : 'buildings'}. Find it under Village → Templates.`, 'good');
  return T;
}
function tplDelete(id) { saveUserTemplates(userTemplates().filter(T => T.id !== id)); }
function tplRename(id, name) { const L = userTemplates(), T = L.find(x => x.id === id); if (T && name) { T.name = name.slice(0, 32); saveUserTemplates(L); } }
function tplToolHTML() {
  const cur = tplById(tool.sub), v = tool.preview;
  let s = head('Templates') + '<div class="pb">';
  s += `<p class="step">${cur ? 'Click in the terrain to place the whole group. Press <span class="kbd">T</span> to turn it.' : 'Pick a template, then click in the terrain.'}</p>`;
  s += '<div class="tpls">';
  for (const T of allTemplates()) {
    const cost = T.parts.reduce((a, q) => a + BLDG_TYPES[q[0]].cost, 0);
    s += `<div class="tpl${cur && cur.id === T.id ? ' on' : ''}"><button class="tpl-main" data-act="tplpick" data-id="${T.id}"><b>${esc(T.name)}</b><span>${esc(T.desc || '')}</span><em>${T.parts.length} buildings · from ${krShort(cost)}</em></button>${T.mine ? `<button class="x" data-act="tpldel" data-id="${T.id}" title="Delete this template" aria-label="Delete ${esc(T.name)}">×</button>` : ''}</div>`;
  }
  s += '</div>';
  if (cur && v && v.L) s += `<dl class="kv"><dt>Fits here</dt><dd>${v.ok} of ${v.L.length}</dd><dt>Price with groundwork</dt><dd><b>${kr(v.cost)}</b></dd></dl>`;
  s += `<p class="muted hint">Save your own: select a building and press “Save as template”. Everything within 110 m comes along, decorations too.</p>`;
  return s + `<div class="btnrow"><button class="btn" data-act="tplrot">Turn 45°</button><button class="btn" data-act="cancel">Done</button></div></div>`;
}
