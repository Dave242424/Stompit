// Fanger ett bilde med Spector (alle WebGL-kallene) og merker hvert kall med hvilket objekt og hvilken runde det hører til:
// bildet, skyggen nær, skyggen fjern eller etterbehandlingen. Skriver en oversikt og hele fangsten.
//   node tests/spector.js [sted] [grafikk]     sted: village, mid, summit, park (standard mid). grafikk: low, mid, high (standard high).
//   → shots/spector/<sted>-<grafikk>.json (fangsten), -kall.json (hvert tegnekall) og -sammendrag.txt
// Fangsten vises i Spector med tests/spector-vis.html?f=<sted>-<grafikk> (fra en server i prosjektmappa).
// Krever en server med test-dev.html (python3 build.py dev), se BASE og PAGE.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:8766', PAGE = process.env.PAGE || 'test-dev.html';
const [where = 'mid', gfxLvl = 'high'] = process.argv.slice(2);
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'shots', 'spector');

// Navnene på toppnivå i spillkoden (let/const/var). Objektene i scenen får navnet til variabelen de ligger i.
const names = new Set();
for (const f of fs.readdirSync(path.join(ROOT, 'game', 'js')).filter(f => f.endsWith('.js'))) {
  for (const line of fs.readFileSync(path.join(ROOT, 'game', 'js', f), 'utf8').split('\n')) {
    const m = line.match(/^(?:let|const|var)\s+(.*)/); if (!m) continue;
    // Bare navnene før = på toppnivå i deklarasjonen: a = 1, b = { ... }, c
    let depth = 0, cur = '', want = true;
    for (const ch of m[1]) {
      if ('([{'.includes(ch)) depth++; else if (')]}'.includes(ch)) depth--;
      if (depth === 0 && ch === '=') { if (want && /^\s*[A-Za-z_$][\w$]*\s*$/.test(cur)) names.add(cur.trim()); want = false; cur = ''; continue; }
      if (depth === 0 && (ch === ',' || ch === ';')) { if (want && /^\s*[A-Za-z_$][\w$]*\s*$/.test(cur)) names.add(cur.trim()); want = true; cur = ''; if (ch === ';') break; continue; }
      if (want) cur += ch;
    }
    if (want && /^\s*[A-Za-z_$][\w$]*\s*$/.test(cur)) names.add(cur.trim());
  }
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.addInitScript(g => { try { localStorage.clear(); localStorage.setItem('stomp-gfx', g); localStorage.setItem('tromso-skitycoon-music', 'off'); } catch (e) { } }, gfxLvl);
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + '/' + PAGE); await p.waitForFunction(() => document.getElementById('loading').hidden, null, { timeout: 300000 });
  await p.evaluate(async where => {
    await startMountain(where); sk.hold = false; const sf = window.skiFrame; window.skiFrame = () => {};
    for (let i = 0; i < 30; i++) sf(1 / 60);
    for (let i = 0; i < 3; i++) renderFrame(); // shaderne kompileres, og alt er lastet opp før fangsten
  }, where);
  await p.addScriptTag({ path: path.join(ROOT, 'node_modules', 'spectorjs', 'dist', 'spector.bundle.js') });

  const res = await p.evaluate(([names]) => {
    // Objekt → navn: variabelen det ligger i, eller et felt i den (G.lifts[3], MTN.built.slopes …), ett nivå ned
    const label = new Map();
    const put = (o, n) => { if (o && o.isObject3D && !label.has(o)) label.set(o, n); };
    for (const n of names) {
      let v; try { v = (0, eval)(n); } catch (e) { continue; }
      if (!v || typeof v !== 'object') continue;
      // To nivåer ned: MTN.built.lifts, G.lifts[3] …
      const dig = (w, nm, lvl) => {
        if (!w || typeof w !== 'object' || w.isMaterial || w.isTexture || w.isBufferGeometry) return;
        if (w.isObject3D) { put(w, nm); return; }
        if (lvl > 2) return;
        if (Array.isArray(w)) { w.slice(0, 60).forEach(x => dig(x, nm + '[]', lvl + 1)); return; }
        for (const k of Object.keys(w).slice(0, 200)) dig(w[k], nm + '.' + k, lvl + 1);
      };
      dig(v, n, 0);
    }
    // Skiløperen går foran (delene hans ligger også i reprisen, RP.nodes)
    const first = new Map([[sk.model, 'skiløperen']]); if (typeof sk2 !== 'undefined' && sk2 && sk2.model) first.set(sk2.model, 'skiløper 2');
    const nameOf = o => {
      for (let q = o; q; q = q.parent) if (first.has(q)) return first.get(q);
      for (let q = o, prev = null; q; prev = q, q = q.parent) {
        const n = label.get(q); if (n) return n;
        // Uten navn: gruppa rett under scenen, og hvilket barn i den
        if (q.parent && q.parent.isScene) { const i = q.parent.children.indexOf(q), c = prev && prev !== o ? prev : null;
          return '(uten navn) ' + q.type + ' #' + i + (q.name ? ' ' + q.name : '') + (c ? ' > ' + c.type + ' #' + q.children.indexOf(c) + (c.name ? ' ' + c.name : '') : ''); }
      }
      return '(utenfor scenen)';
    };
    const passOf = cam => cam === camera ? 'bilde' : (typeof sunLight !== 'undefined' && cam === sunLight.shadow.camera) ? 'skygge nær'
      : (typeof sunLight2 !== 'undefined' && cam === sunLight2.shadow.camera) ? 'skygge fjern' : 'annet (' + (cam && cam.type) + ')';
    const sp = new SPECTOR.Spector();
    const draws = [];
    const orig = renderer.renderBufferDirect;
    renderer.renderBufferDirect = function (cam, scn, geo, mat, obj, grp) {
      const d = { id: draws.length, pass: passOf(cam), what: nameOf(obj), type: obj.type, mat: mat.type + (mat.color ? ' #' + mat.color.getHexString() : '') + (mat.map ? ' kart' : ''),
        verts: geo.index ? geo.index.count : (geo.attributes.position ? geo.attributes.position.count : 0), inst: obj.isInstancedMesh ? obj.count : 1 };
      draws.push(d); sp.setMarker('d' + d.id + ' ' + d.pass + ' · ' + d.what + ' · ' + d.mat);
      return orig.apply(this, arguments);
    };
    // Fjern-skyggen tegnes i dette bildet (det tunge bildet)
    SH_FAR.force = true;
    sp.startCapture(renderer.domElement, 500000, true, false);
    const t0 = performance.now(); renderFrame(); const ms = performance.now() - t0;
    const cap = sp.stopCapture();
    renderer.renderBufferDirect = orig;
    // Kallene etter merke: hvor mange, og hva slags
    const per = new Map();
    const kinds = { draw: /^draw/, program: /^useProgram$/, texture: /^(bindTexture|activeTexture)$/, uniform: /^uniform/, upload: /^(bufferData|bufferSubData|texImage2D|texSubImage2D)$/, buffer: /^(bindBuffer|bindVertexArray|vertexAttribPointer|enableVertexAttribArray|disableVertexAttribArray|vertexAttribDivisor)$/,
      state: /^(enable|disable|depthMask|depthFunc|blendFunc|blendFuncSeparate|blendEquation|cullFace|frontFace|colorMask|polygonOffset|viewport|scissor|clearColor|clearDepth|bindFramebuffer|clear)$/ };
    for (const c of cap.commands) {
      const m = c.marker ? c.marker.split(' ')[0] : '-', e = per.get(m) || { n: 0 }; e.n++;
      for (const [k, re] of Object.entries(kinds)) if (re.test(c.name)) e[k] = (e[k] || 0) + 1;
      per.set(m, e);
    }
    return { ms: Math.round(ms), commands: cap.commands.length, draws: draws.map(d => Object.assign(d, per.get('d' + d.id) || { n: 0 })), before: per.get('-') || { n: 0 }, cap: JSON.stringify(cap) };
  }, [[...names]]);

  // Sammendraget
  const L = [], tag = `${where}-${gfxLvl}`, sum = (A, k) => A.reduce((s, d) => s + (d[k] || 0), 0);
  const real = res.draws.filter(d => d.draw);
  L.push(`Stomp It: ett bilde fanget med Spector (${where}, grafikk ${gfxLvl}, 1280x720, med fjern-skyggen)`);
  L.push(`${res.commands} WebGL-kall, ${real.length} tegnekall, ${sum(res.draws, 'upload') + (res.before.upload || 0)} opplastinger til GPU-en (bufferData, bufferSubData, texImage2D, texSubImage2D)`);
  L.push(`Programbytter: ${sum(res.draws, 'program')}, teksturbindinger: ${sum(res.draws, 'texture')}, uniform-kall: ${sum(res.draws, 'uniform')}, tilstandsendringer: ${sum(res.draws, 'state')}`);
  L.push('');
  const group = (keyf) => { const M = new Map(); for (const d of real) { const k = keyf(d), e = M.get(k) || { draws: 0, n: 0, program: 0, uniform: 0, texture: 0, verts: 0, inst: 0 }; e.draws++; e.n += d.n; e.program += d.program || 0; e.uniform += d.uniform || 0; e.texture += d.texture || 0; e.verts += d.verts * d.inst; e.inst += d.inst; M.set(k, e); } return [...M].sort((a, b) => b[1].draws - a[1].draws); };
  L.push('Tegnekall per runde:');
  for (const [k, e] of group(d => d.pass)) L.push(`  ${k.padEnd(22)} ${String(e.draws).padStart(4)} kall  ${String(e.n).padStart(6)} GL-kall  ${String(e.program).padStart(4)} programbytter  ${(e.verts / 1e6).toFixed(2)} M hjørner (indekser)`);
  L.push('');
  L.push('Tegnekall per objekt (alle runder), de 40 største:');
  L.push(`  ${'objekt'.padEnd(44)} ${'kall'.padStart(5)} ${'bilde'.padStart(6)} ${'skygge'.padStart(7)} ${'GL-kall'.padStart(8)} ${'uniform'.padStart(8)} ${'M hj.'.padStart(6)}`);
  const byObj = new Map();
  for (const d of real) { const e = byObj.get(d.what) || { draws: 0, main: 0, sh: 0, n: 0, uniform: 0, verts: 0 }; e.draws++; if (d.pass === 'bilde') e.main++; if (d.pass.startsWith('skygge')) e.sh++; e.n += d.n; e.uniform += d.uniform || 0; e.verts += d.verts * d.inst; byObj.set(d.what, e); }
  for (const [k, e] of [...byObj].sort((a, b) => b[1].draws - a[1].draws).slice(0, 40))
    L.push(`  ${k.slice(0, 44).padEnd(44)} ${String(e.draws).padStart(5)} ${String(e.main).padStart(6)} ${String(e.sh).padStart(7)} ${String(e.n).padStart(8)} ${String(e.uniform).padStart(8)} ${(e.verts / 1e6).toFixed(2).padStart(6)}`);
  L.push('');
  L.push(`Tid for renderFrame med Spector på: ${res.ms} ms (Spector og SwiftShader gjør det mye tregere enn i spillet, bruk tallene for å sammenligne)`);
  L.push(`Feil på siden: ${errs.length ? errs.join(' | ') : 'ingen'}`);
  fs.writeFileSync(path.join(OUT, tag + '-sammendrag.txt'), L.join('\n') + '\n');
  fs.writeFileSync(path.join(OUT, tag + '-kall.json'), JSON.stringify(res.draws.map(({ id, pass, what, type, mat, verts, inst, n, program, uniform, texture, upload }) => ({ id, pass, what, type, mat, verts, inst, n, program, uniform, texture, upload }))));
  fs.writeFileSync(path.join(OUT, tag + '.json'), res.cap);
  console.log(L.join('\n'));
  await b.close();
})();
