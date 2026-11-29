/* ================= Lys og skygger ================= */
// Tre lag med skygge:
//  1) Fjellskygger: skjermkortet følger en stråle mot sola fra hvert punkt i høydekartet, med myk kant (tTerrSh).
//     Et fast lag med himmelskygge (tTerrAO) gjør trange daler og søkk litt mørkere.
//  2) To skyggekart fra sola som følger kameraet: et skarpt nær deg og et grovere lenger ut (kaskader).
//     Løperen, trær, hus, heiser og parken kaster skygge. Terrenget får fjellskyggene fra lag 1 i stedet.
//  3) Etterbehandling: bildet tegnes i høyt dynamisk område, får myk avrunding av det lyseste,
//     glød rundt sola, lys og glitter, fargejustering og vignett.
// Alt kan skrus ned i innstillingene (lav, middels, høy, ultra).

const GFX_KEY = 'stomp-gfx';
const GFX = {
  low: { label: 'Low', shadow: 0, post: false, bloom: false, msaa: 0, pr: 1, terr: false },
  medium: { label: 'Medium', shadow: 1024, post: true, bloom: false, msaa: 0, pr: 1.25 },
  // High: ekte kantutjevning (4× MSAA) som før. Den holder tynne kanter, hus og heiskabler rolige. Medium bruker
  // den raske FXAA. Er maskinen for treg til High, går Auto ned til Medium (se under).
  high: { label: 'High', shadow: 2048, post: true, bloom: true, msaa: 4, pr: 1.5, ao: true },
  ultra: { label: 'Ultra', shadow: 4096, post: true, bloom: true, msaa: 4, pr: 2, ao: true },
};
let gfxLevel = (() => {
  // Med Auto starter spillet på nivået Auto fant sist, så det ikke må lete (og hakke) hver gang
  try { if (localStorage.getItem('stomp-gfx-auto') === 'on') { const a = localStorage.getItem('stomp-gfx-autolvl'); if (GFX[a]) return a; } } catch (e) { /* valgfritt */ }
  try { const v = localStorage.getItem(GFX_KEY); if (GFX[v]) return v; } catch (e) { /* valgfritt */ }
  // Uten skjermkort (programvaretegning) starter vi på lavt nivå
  try {
    const gl = document.createElement('canvas').getContext('webgl'), ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    if (/swiftshader|llvmpipe|software|basic render/i.test(name)) return 'low';
  } catch (e) { /* valgfritt */ }
  try { if (window.matchMedia && matchMedia('(pointer: coarse)').matches) return 'medium'; } catch (e) { /* valgfritt */ }
  return 'high';
})();
const gfx = () => GFX[gfxLevel];
/* ---------- Auto-grafikk: et nivå som passer maskinen, og et rolig bilde ---------- */
// Auto ser på hvor lang tid bildene tar, men endrer ingenting før det har gått tregt (under rundt 40 bilder i
// sekundet) i flere sekunder i strekk, og det er skjermkortet som bremser. Da går den ett nivå ned (Ultra → High →
// Medium), og først på Medium tegnes 3D-bildet litt mindre (85 %, så 75 %). Hver endring gir et lite hakk, så det
// skjer sjelden: etter en endring venter Auto, et nivå som var for tungt prøves ikke igjen i samme økt, og nivået
// huskes til neste gang. Full oppløsning er normalen, så bildet holder seg skarpt.
const GFX_AUTO_KEY = 'stomp-gfx-auto', GFX_AUTO_LVL = 'stomp-gfx-autolvl', GFX_ORDER = ['low', 'medium', 'high', 'ultra'];
const SOFT_GL = (() => { try { const gl = document.createElement('canvas').getContext('webgl'), ext = gl && gl.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|software|basic render/i.test(ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''); } catch (e) { return false; } })();
// Auto er av som standard: nivået du velger (High om du ikke har valgt noe) står fast og endres aldri av seg selv
let gfxAuto = (() => { if (SOFT_GL) return false; try { return localStorage.getItem(GFX_AUTO_KEY) === 'on'; } catch (e) { return false; } })();
const DRS = { s: 1, min: 0.75, ms: [], js: [], next: 0, bad: 0, good: 0, hold: 0, tooSlow: {} };
const drsScale = () => gfxAuto ? DRS.s : 1;
const basePR = () => Math.min(window.devicePixelRatio || 1, gfx().pr);
const useRS = () => !!POST && !(typeof splitOn === 'function' && splitOn());
function drsApply() {
  if (useRS()) { renderer.setPixelRatio(basePR()); POST.scale = drsScale(); POST.w = 0; }
  else renderer.setPixelRatio(basePR() * drsScale());
  resize();
}
function setGfxAuto(on) {
  gfxAuto = !!on; try { localStorage.setItem(GFX_AUTO_KEY, on ? 'on' : 'off'); } catch (e) { /* valgfritt */ }
  DRS.s = 1; DRS.ms.length = DRS.js.length = 0; DRS.bad = DRS.good = 0; DRS.tooSlow = {}; drsApply();
}
function autoLevel(lvl, nowS) {
  const up = GFX_ORDER.indexOf(lvl) > GFX_ORDER.indexOf(gfxLevel);
  if (!up) DRS.tooSlow[gfxLevel] = true;
  gfxLevel = lvl; DRS.s = 1; applyGfx(false);
  try { localStorage.setItem(GFX_AUTO_LVL, lvl); } catch (e) { /* valgfritt */ }
  if (typeof toast === 'function') toast(up ? `Graphics set to ${GFX[lvl].label}: your machine has room for more (Auto)` : `Graphics set to ${GFX[lvl].label} for a smoother picture (Auto)`);
  DRS.hold = nowS + 8;
}
// Kalles hver ramme med tida siden forrige bilde og JavaScript-tida i bildet (ms)
function drsTick(ms, js, nowS) {
  if (!gfxAuto || !(ms > 0) || ms > 400) return;
  DRS.ms.push(ms); DRS.js.push(js); if (DRS.ms.length > 120) { DRS.ms.shift(); DRS.js.shift(); }
  if (nowS < DRS.next) return;
  DRS.next = nowS + 1;
  if (nowS < DRS.hold || DRS.ms.length < 50 || (typeof mode !== 'undefined' && !$('loading').hidden)) return;
  // De 10 % tregeste bildene (søppeltømming, lasting) teller ikke: det er jevn treghet vi ser etter
  const so = DRS.ms.slice().sort((a, b) => a - b), tr = so.slice(0, Math.max(1, Math.floor(so.length * 0.9)));
  const avg = tr.reduce((a, b) => a + b, 0) / tr.length, jsA = DRS.js.reduce((a, b) => a + b, 0) / DRS.js.length;
  const cpu = jsA > avg * 0.7, i = GFX_ORDER.indexOf(gfxLevel);
  if (avg > 25 && !cpu) { DRS.bad++; DRS.good = 0; }
  else if (avg < 12.5) { DRS.good++; DRS.bad = 0; }
  else { DRS.bad = Math.max(0, DRS.bad - 1); DRS.good = 0; }
  if (DRS.bad >= 6) {
    DRS.bad = 0; DRS.ms.length = DRS.js.length = 0;
    if (i >= 2) { autoLevel(GFX_ORDER[i - 1], nowS); return; }
    if (DRS.s > 0.99) DRS.s = 0.85; else if (DRS.s > DRS.min + 0.01) DRS.s = DRS.min;
    else if (i === 1 && avg > 32) { autoLevel('low', nowS); return; }
    else return;
    drsApply(); DRS.hold = nowS + 6;
  } else if (DRS.good >= 25) {
    DRS.good = 0; DRS.ms.length = DRS.js.length = 0;
    if (DRS.s < 0.99) { DRS.s = DRS.s < 0.8 ? 0.85 : 1; drsApply(); DRS.hold = nowS + 6; return; }
    const nx = GFX_ORDER[i + 1];
    if (i >= 1 && i < 2 && !DRS.tooSlow[nx]) autoLevel(nx, nowS);
  }
}

// GLSL som legges inn i GLSL_COMMON: skyggeoppslag for våre egne shadere
const GLSL_SHADOW = `
#include <packing>
uniform sampler2D tTerrSh; uniform sampler2D tTerrAO; uniform float uShOn;
uniform sampler2D tSunSh0; uniform sampler2D tSunSh1; uniform mat4 uSunShM0; uniform mat4 uSunShM1; uniform vec4 uShP0; uniform vec4 uShP1;
float gSV=1.0;
float shTap(sampler2D m, vec2 uv, float z){ return step(z, unpackRGBAToDepth(texture2D(m, uv))); }
// Myk skyggekant (PCF). Utenfor kartet er det ingen skygge, så neste kaskade tar over.
float shMap(sampler2D m, mat4 M, vec4 P, vec3 p, vec3 n, out float edge){
  vec4 sc=M*vec4(p+n*P.w,1.0); vec3 c=sc.xyz/sc.w; c.z+=P.z;
  vec2 e=abs(c.xy-0.5)*2.0; edge=max(e.x,e.y);
  if(edge>1.0||c.z>1.0) return 1.0;
  // 4 x 4 punkter, vektet etter hvor i ruten vi står: kanten blir en jevn overgang i stedet for trappetrinn,
  // også når sola står lavt og rutene i skyggekartet strekkes ut langs bakken
  vec2 st=c.xy/P.x-0.5, b=floor(st), f=st-b; float s=0.0;
  for(int j=-1;j<=2;j++){ float wy=j==-1?1.0-f.y:(j==2?f.y:1.0);
    for(int i=-1;i<=2;i++){ float wx=i==-1?1.0-f.x:(i==2?f.x:1.0);
      s+=wx*wy*shTap(m,(b+vec2(float(i),float(j))+0.5)*P.x,c.z); } }
  return s/9.0;
}
float localShadow(vec3 p, vec3 n){
  if(uShOn<0.5) return 1.0;
  float e0, e1;
  float s0=shMap(tSunSh0,uSunShM0,uShP0,p,n,e0);
  float w=smoothstep(0.78,0.97,e0);
  if(w<0.001) return s0;
  float s1=shMap(tSunSh1,uSunShM1,uShP1,p,n,e1);
  s1=mix(s1,1.0,smoothstep(0.8,1.0,e1));
  return mix(s0,s1,w);
}
float terrShadow(vec3 p){ return texture2D(tTerrSh,(p.xz+4500.0)/9000.0).r; }
float terrAO(vec3 p){ return texture2D(tTerrAO,(p.xz+4500.0)/9000.0).r; }
`;

/* ---------- Three.js-materialene (Lambert): samme fjellskygge, himmelskygge og kaskader ---------- */
const LIT_MASK = `
uniform sampler2D tTerrSh; uniform sampler2D tTerrAO; varying vec3 vWPs;
float getShadowMask() {
  float shadow = 1.0;
  #ifdef USE_SHADOWMAP
  #if NUM_DIR_LIGHT_SHADOWS == 2
  if ( receiveShadow ) {
    vec3 p0 = vDirectionalShadowCoord[ 0 ].xyz / vDirectionalShadowCoord[ 0 ].w;
    vec2 e0 = abs( p0.xy - 0.5 ) * 2.0;
    float w = smoothstep( 0.78, 0.97, max( e0.x, e0.y ) );
    float s0 = w < 0.999 ? getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] ) : 1.0;
    float s1 = 1.0;
    if ( w > 0.001 ) {
      vec3 p1 = vDirectionalShadowCoord[ 1 ].xyz / vDirectionalShadowCoord[ 1 ].w;
      vec2 e1 = abs( p1.xy - 0.5 ) * 2.0;
      s1 = mix( getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] ), 1.0, smoothstep( 0.8, 1.0, max( e1.x, e1.y ) ) );
    }
    shadow = mix( s0, s1, w );
  }
  #endif
  #endif
  return shadow * texture2D( tTerrSh, ( vWPs.xz + 4500.0 ) / 9000.0 ).r;
}`;
function litHook(sh) {
  sh.uniforms.tTerrSh = U.tTerrSh; sh.uniforms.tTerrAO = U.tTerrAO; sh.uniforms.tLight = U.tLight; sh.uniforms.uNightL = U.uNight;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPs;')
    .replace('#include <project_vertex>', `#include <project_vertex>
    { vec4 qWP = vec4( transformed, 1.0 );
    #ifdef USE_INSTANCING
    qWP = instanceMatrix * qWP;
    #endif
    vWPs = ( modelMatrix * qWP ).xyz; }`);
  if (sh.fragmentShader.includes('#include <shadowmask_pars_fragment>')) {
    sh.fragmentShader = sh.fragmentShader.replace('#include <shadowmask_pars_fragment>', LIT_MASK)
      // Himmelskyggen demper lyset fra himmelen i trange daler
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= 0.55 + 0.45 * texture2D( tTerrAO, ( vWPs.xz + 4500.0 ) / 9000.0 ).r;');
  }
  // Om kvelden lyser gatelys, flomlys og vinduene i nærheten også opp vegger, trær og folk, ikke bare snøen
  if (sh.fragmentShader.includes('#include <output_fragment>') && sh.fragmentShader.includes('outgoingLight') && sh.fragmentShader.includes('vWPs'))
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tLight; uniform float uNightL;')
      .replace('#include <output_fragment>', `{ vec2 flq = texture2D( tLight, ( vWPs.xz + 4500.0 ) / 9000.0 ).rg;
        outgoingLight += diffuseColor.rgb * ( vec3( 0.9, 0.88, 0.82 ) * flq.x * 0.42 + vec3( 1.0, 0.64, 0.32 ) * flq.y * 0.5 ) * uNightL; }
      #include <output_fragment>`);
}
THREE.Material.prototype.onBeforeCompile = function (sh) { if (this.isMeshLambertMaterial) litHook(sh); };

/* ---------- Fjellskygger og himmelskygge fra høydekartet ---------- */
let LT = null;
const FS_QUAD_VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }`;
// Høyden ligger pakket i to byte (desimeter over -200 m), og leses uten filtrering
const GLSL_HEIGHT = `
uniform sampler2D tH; uniform float uN; uniform sampler2D tHF; uniform float uNF; uniform float uHasF;
float H(vec2 xz){ vec2 uv=(xz+4500.0)/9000.0; vec4 t=texture2D(tH,clamp(uv,0.0,1.0)); return (t.r*255.0*256.0+t.g*255.0)*0.1-200.0; }
float Hs(vec2 xz){ vec2 g=(xz+4500.0)/9000.0*(uN-1.0); vec2 f=fract(g), i=floor(g); float c=9000.0/(uN-1.0);
  vec2 b=i*c-4500.0; return mix(mix(H(b),H(b+vec2(c,0.0)),f.x),mix(H(b+vec2(0.0,c)),H(b+vec2(c,c)),f.x),f.y); }
// Fjellene rundt (64 x 64 km, i meter + 1000), samme oppslag uten filtrering
float HF(vec2 xz){ vec2 uv=(xz+32000.0)/64000.0; vec4 t=texture2D(tHF,clamp(uv,0.0,1.0)); return t.r*255.0*256.0+t.g*255.0-1000.0; }
float HFs(vec2 xz){ vec2 g=clamp((xz+32000.0)/64000.0,0.0,1.0)*(uNF-1.0); vec2 f=fract(g), i=floor(g); float c=64000.0/(uNF-1.0);
  vec2 b=i*c-32000.0; return mix(mix(HF(b),HF(b+vec2(c,0.0)),f.x),mix(HF(b+vec2(0.0,c)),HF(b+vec2(c,c)),f.x),f.y); }
float Hall(vec2 xz){ return (abs(xz.x)<4500.0&&abs(xz.y)<4500.0)||uHasF<0.5 ? Hs(xz) : HFs(xz); }
`;
const TERR_SH_FS = GLSL_HEIGHT + `
varying vec2 vUv; uniform vec3 uDir; uniform float uExt;
void main(){
  vec2 p=(vUv*2.0-1.0)*uExt, lim=vec2(uHasF>0.5?32000.0:4500.0);
  float h0=Hall(p)+1.5;
  vec2 d=normalize(uDir.xz+vec2(1e-5)); float tn=uDir.y/max(length(uDir.xz),1e-4);
  float v=1.0;
  for(int i=1;i<=80;i++){
    float t=6.0*pow(float(i),1.8)*(uExt>5000.0?4.0:1.0);
    vec2 q=p+d*t;
    if(abs(q.x)>lim.x||abs(q.y)>lim.y) break;
    float rise=(h0+t*tn-Hall(q))/t;
    v=min(v,smoothstep(-0.03,0.03,rise));
    if(v<0.002) break;
  }
  gl_FragColor=vec4(v,v,v,1.0);
}`;
// Himmelskygge: hvor mye av himmelen du ser fra hvert punkt (åtte retninger, horisontvinkel ut til 600 m)
const TERR_AO_FS = GLSL_HEIGHT + `
varying vec2 vUv;
void main(){
  vec2 p=vUv*9000.0-4500.0; float h0=Hs(p)+1.0, occ=0.0;
  for(int a=0;a<8;a++){
    float an=float(a)*0.785398+0.39; vec2 d=vec2(cos(an),sin(an)); float m=0.0;
    for(int i=1;i<=8;i++){ float t=12.0*pow(float(i),1.85); vec2 q=p+d*t; m=max(m,(H(q)-h0)/t); }
    occ+=sin(atan(max(m,0.0)));
  }
  float ao=1.0-occ/8.0;
  gl_FragColor=vec4(vec3(clamp(ao*ao*1.1,0.0,1.0)),1.0);
}`;
function initLighting() {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  const scn = new THREE.Scene(); scn.add(quad); quad.frustumCulled = false;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const rtOpts = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false };
  const sh = new THREE.WebGLRenderTarget(512, 512, rtOpts), ao = new THREE.WebGLRenderTarget(512, 512, rtOpts), shF = new THREE.WebGLRenderTarget(512, 512, rtOpts);
  // Hvit tekstur brukes når fjellskyggene er slått av
  const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat); white.needsUpdate = true;
  const hu = { tH: { value: null }, uN: { value: N }, tHF: { value: null }, uNF: { value: 2 }, uHasF: { value: 0 } };
  const shMat = new THREE.ShaderMaterial({ uniforms: Object.assign({ uDir: { value: new THREE.Vector3(0, 1, 0) }, uExt: { value: 4500 } }, hu), vertexShader: FS_QUAD_VS, fragmentShader: TERR_SH_FS, depthTest: false, depthWrite: false });
  const aoMat = new THREE.ShaderMaterial({ uniforms: hu, vertexShader: FS_QUAD_VS, fragmentShader: TERR_AO_FS, depthTest: false, depthWrite: false });
  U.tTerrSh.value = sh.texture; U.tTerrAO.value = ao.texture;
  LT = { quad, scn, cam, sh, ao, shF, hu, shMat, aoMat, white, hTex: null, fTex: null, dir: new THREE.Vector3(), dirty: true, aoDirty: true, shT: 0, edits: 0 };
  // Sola og en usynlig hjelpesol som bare kaster den grove skyggekaskaden
  sunLight2 = new THREE.DirectionalLight(0xffffff, 0); scene.add(sunLight2, sunLight2.target);
  for (const L of [sunLight, sunLight2]) { L.shadow.autoUpdate = false; }
  sunLight.shadow.bias = -0.0004; sunLight.shadow.normalBias = 0.04; sunLight.shadow.radius = 1.5;
  sunLight2.shadow.bias = -0.0008; sunLight2.shadow.normalBias = 0.5; sunLight2.shadow.radius = 1;
  renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  applyGfx(true);
}
let sunLight2 = null;
// Kalles når terrenget er bygd på nytt eller endret (nytt kart, tomter, hoppbakker)
function terrainLightDirty() { if (!LT) return; LT.edits++; LT.hDirty = true; LT.dirty = true; LT.aoDirty = true; }
function packHeights() {
  const px = new Uint8Array(N * N * 4);
  for (let k = 0; k < N * N; k++) { const v = Math.round(clamp((HM[k] + 200) * 10, 0, 65535)); px[k * 4] = v >> 8; px[k * 4 + 1] = v & 255; px[k * 4 + 3] = 255; }
  if (LT.hTex) LT.hTex.dispose();
  const t = new THREE.DataTexture(px, N, N, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.NearestFilter; t.flipY = false; t.needsUpdate = true;
  LT.hTex = t; LT.hu.tH.value = t; LT.hu.uN.value = N;
  // Fjellene rundt, i meter + 1000
  if (LT.fTex) { LT.fTex.dispose(); LT.fTex = null; }
  if (FAR && META.far) {
    const nf = META.far.n, fp = new Uint8Array(nf * nf * 4);
    for (let k = 0; k < nf * nf; k++) { const v = clamp(FAR[k] + 1000, 0, 65535); fp[k * 4] = v >> 8; fp[k * 4 + 1] = v & 255; fp[k * 4 + 3] = 255; }
    const f = new THREE.DataTexture(fp, nf, nf, THREE.RGBAFormat); f.magFilter = f.minFilter = THREE.NearestFilter; f.flipY = false; f.needsUpdate = true;
    LT.fTex = f; LT.hu.tHF.value = f; LT.hu.uNF.value = nf; LT.hu.uHasF.value = 1;
  } else { LT.hu.tHF.value = LT.white; LT.hu.uHasF.value = 0; }
}
function runQuad(mat, rt) {
  LT.quad.material = mat;
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(rt); renderer.render(LT.scn, LT.cam); renderer.setRenderTarget(prev);
}
// Fjellskyggene regnes på nytt når sola har flyttet seg litt, men ikke oftere enn hvert sekund
function updateTerrainShadow(now) {
  if (!LT || !HM) return;
  if (gfx().terr === false) { U.tTerrSh.value = U.tTerrAO.value = U.tTerrShF.value = LT.white; return; }
  U.tTerrSh.value = LT.sh.texture; U.tTerrAO.value = LT.ao.texture; U.tTerrShF.value = LT.fTex ? LT.shF.texture : LT.white;
  if (LT.hDirty || !LT.hTex) { packHeights(); LT.hDirty = false; }
  if (LT.aoDirty) { runQuad(LT.aoMat, LT.ao); LT.aoDirty = false; }
  const d = U.uSunDir.value, moved = 1 - LT.dir.dot(d);
  if (LT.dirty || (moved > 4e-6 && now - LT.shT > 2.0) || (moved > 2e-3 && now - LT.shT > 0.5)) {
    LT.shMat.uniforms.uDir.value.copy(d); LT.shMat.uniforms.uExt.value = 4500; runQuad(LT.shMat, LT.sh);
    if (LT.fTex) { LT.shMat.uniforms.uExt.value = 32000; runQuad(LT.shMat, LT.shF); }
    LT.dir.copy(d); LT.dirty = false; LT.shT = now;
  }
}

/* ---------- Skyggekart som følger kameraet ---------- */
const _shX = new THREE.Vector3(), _shY = new THREE.Vector3(), _shZ = new THREE.Vector3(), _shCC = new THREE.Vector3(), _shUp = new THREE.Vector3(0, 1, 0);
// Plasserer en skyggekaskade rundt et punkt, låst til rutenettet i skyggekartet så kantene ikke flimrer når kameraet flytter seg
function fitCascade(L, center, half, depth, size) {
  const d = U.uSunDir.value;
  _shZ.copy(d).normalize(); _shX.crossVectors(_shUp, _shZ).normalize(); _shY.crossVectors(_shZ, _shX);
  const tex = 2 * half / size;
  const a = center.dot(_shX), b = center.dot(_shY);
  _shCC.copy(center).addScaledVector(_shX, Math.round(a / tex) * tex - a).addScaledVector(_shY, Math.round(b / tex) * tex - b);
  L.target.position.copy(_shCC); L.position.copy(_shCC).addScaledVector(_shZ, depth * 0.5);
  const c = L.shadow.camera;
  if (c.right !== half || c.far !== depth) { c.left = -half; c.right = half; c.top = half; c.bottom = -half; c.near = 1; c.far = depth; c.updateProjectionMatrix(); }
  L.target.updateMatrixWorld(); L.updateMatrixWorld();
}
const _shC = new THREE.Vector3(), _shD = new THREE.Vector3();
let shFrame = 0, shSweepT = 0;
// Hvor den grove kaskaden sist ble tegnet (midtpunkt, størrelse, tid og solretning). force: tegn neste ramme uansett.
const SH_FAR = { x: 1e9, z: 1e9, half: 0, t: -1e9, sx: 0, sy: 1, sz: 0, force: true };
function updateShadowMaps(now) {
  const g = gfx();
  if (!g.shadow) { U.uShOn.value = 0; return; }
  U.uShOn.value = 1;
  // Midtpunktet: rundt løperen på ski, ellers rundt punktet kameraet ser på
  camera.getWorldDirection(_shD);
  let half0, half1, depth0, depth1;
  if (mode === 'ski' && sk.model) {
    _shC.copy(sk.model.position).addScaledVector(_shD.setY(0).normalize(), 18);
    half0 = 42; half1 = 380; depth0 = 500; depth1 = 2600;
  } else {
    const dist = camCtl ? camCtl.dist : 800;
    _shC.set(camCtl ? camCtl.tx : 0, 0, camCtl ? camCtl.tz : 0); _shC.y = hAt(_shC.x, _shC.z);
    half0 = clamp(dist * 0.32, 60, 900); half1 = clamp(dist * 1.4, 400, 4500); depth0 = Math.max(1200, half0 * 4); depth1 = Math.max(4000, half1 * 3);
  }
  fitCascade(sunLight, _shC, half0, depth0, g.shadow);
  // Den grove kaskaden dekker flere hundre meter med trær og koster like mye som resten av skyggene til sammen.
  // Tegnes den hver tredje ramme, blir hver tredje ramme tung, og bildet hakker på maskiner der skjermkortet er flaskehalsen.
  // Nå tegnes den bare når midtpunktet har flyttet seg et stykke, størrelsen er endret eller sola har flyttet seg.
  const sd = U.uSunDir.value, fc = SH_FAR;
  const moved = Math.hypot(_shC.x - fc.x, _shC.z - fc.z), sunMoved = 1 - (sd.x * fc.sx + sd.y * fc.sy + sd.z * fc.sz) / (sd.length() || 1);
  const nextNow = fc.next === 2; if (fc.next === true) fc.next = 2; else if (fc.next === 2) fc.next = false;
  const farDue = fc.force || nextNow || fc.half !== half1 || moved > half1 * 0.18 || sunMoved > 2e-5 || now - fc.t > (mode === 'ski' ? 6 : 2.5);
  if (farDue) {
    fitCascade(sunLight2, _shC, half1, depth1, g.shadow);
    fc.x = _shC.x; fc.z = _shC.z; fc.half = half1; fc.t = now; fc.force = false; const l = sd.length() || 1; fc.sx = sd.x / l; fc.sy = sd.y / l; fc.sz = sd.z / l;
  }
  U.uShP0.value.set(1 / g.shadow, 1.5, -0.0004, half0 * 0.0012);
  U.uShP1.value.set(1 / g.shadow, 1, -0.0008, half1 * 0.0014);
  sunLight.shadow.normalBias = half0 * 0.001; sunLight2.shadow.normalBias = half1 * 0.0012;
  // Nær kaskade hver ramme, den grove hver tredje
  sunLight.shadow.needsUpdate = true;
  sunLight2.shadow.needsUpdate = farDue; shFrame++;
  renderer.shadowMap.needsUpdate = true;
  // Nye ting i scenen kaster og tar imot skygge
  if (now - shSweepT > 0.5) { shSweepT = now; shadowSweep(); }
}
function shadowSweep() {
  scene.traverse(o => {
    if (!o.isMesh || o.userData.shSet) return;
    o.userData.shSet = 1;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    const skip = !m || o === terrainMesh || o.userData.terrain || o === waterMesh || o === skyMesh || o === shadowMesh || o === trackMesh
      || (m.transparent && !m.alphaTest) || m.depthTest === false || m.isMeshBasicMaterial || o.userData.noShadow || isInPreview(o);
    o.castShadow = !skip; o.receiveShadow = !skip && !!m.isMeshLambertMaterial;
  });
}
function isInPreview(o) { for (let p = o.parent; p; p = p.parent) if (p === previewGroup) return true; return false; }

/* ---------- Etterbehandling ---------- */
let POST = null;
const GLSL_SAFE = `
// Fjerner NaN og uendelig (fra deling på null i en shader), og kapper altfor store verdier
vec3 safe3(vec3 c){
#if __VERSION__ >= 300
  if(any(isnan(c))||any(isinf(c))) return vec3(0.0);
#else
  if(!(c.r>=0.0||c.r<0.0)||!(c.g>=0.0||c.g<0.0)||!(c.b>=0.0||c.b<0.0)) return vec3(0.0);
#endif
  return clamp(c,0.0,48.0);
}
`;
const POST_COPY_FS = `varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTex; uniform float uThr; uniform float uKnee;
${GLSL_SAFE}
void main(){
  // Fire punkter samples ned til halv størrelse, og bare det som er lysere enn terskelen slipper gjennom
  vec3 c=(safe3(texture2D(tSrc,vUv+uTex*vec2(-0.5,-0.5)).rgb)+safe3(texture2D(tSrc,vUv+uTex*vec2(0.5,-0.5)).rgb)+safe3(texture2D(tSrc,vUv+uTex*vec2(-0.5,0.5)).rgb)+safe3(texture2D(tSrc,vUv+uTex*vec2(0.5,0.5)).rgb))*0.25;
  float br=max(c.r,max(c.g,c.b)); float soft=clamp(br-uThr+uKnee,0.0,2.0*uKnee); soft=soft*soft/(4.0*uKnee+1e-4);
  float w=max(soft,br-uThr)/max(br,1e-4);
  gl_FragColor=vec4(c*w,1.0);
}`;
const POST_BLUR_FS = `varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uDirT;
void main(){
  vec3 c=texture2D(tSrc,vUv).rgb*0.227;
  c+=(texture2D(tSrc,vUv+uDirT*1.385).rgb+texture2D(tSrc,vUv-uDirT*1.385).rgb)*0.316;
  c+=(texture2D(tSrc,vUv+uDirT*3.231).rgb+texture2D(tSrc,vUv-uDirT*3.231).rgb)*0.07;
  gl_FragColor=vec4(c,1.0);
}`;
// Kontaktskygge (SSAO): der to flater møtes, når mindre himmellys inn. Regnes i halv oppløsning fra dybdebufferen.
// Hvert punkt ser seg rundt i en liten kule (uR meter) og teller hvor mye som stikker opp over flaten det står på.
const POST_AO_FS = `varying vec2 vUv; uniform sampler2D tDepth; uniform vec2 uTex; uniform float uNear; uniform float uFar; uniform vec2 uPS; uniform float uR;
float lz(vec2 uv){ float d=texture2D(tDepth,uv).x; float z=d*2.0-1.0; return 2.0*uNear*uFar/(uFar+uNear-z*(uFar-uNear)); }
vec3 vp(vec2 uv){ float z=lz(uv); return vec3((uv*2.0-1.0)/uPS*z,-z); }
float hash12(vec2 p){ vec3 p3=fract(vec3(p.xyx)*0.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
void main(){
  float d0=texture2D(tDepth,vUv).x;
  if(d0>0.99999){ gl_FragColor=vec4(1.0); return; }
  vec3 P=vp(vUv);
  // Normalen fra naboene: den minste forskjellen på hver led, så kanter ikke gir feil normal
  vec2 ex=vec2(uTex.x,0.0), ey=vec2(0.0,uTex.y);
  vec3 pr=vp(vUv+ex)-P, pl=P-vp(vUv-ex), pu=vp(vUv+ey)-P, pd=P-vp(vUv-ey);
  vec3 dx=abs(pr.z)<abs(pl.z)?pr:pl, dy=abs(pu.z)<abs(pd.z)?pu:pd;
  vec3 N=normalize(cross(dx,dy)); if(dot(N,-P)<0.0) N=-N;
  float z=-P.z, rs=min(uR*uPS.y/z*0.5,0.06);
  // Langt unna blir kula mindre enn noen piksler: tones ut i stedet for å slå seg av brått (det ga en skarp kant)
  float fadeR=smoothstep(uTex.y*1.5,uTex.y*5.0,rs);
  if(fadeR<=0.0){ gl_FragColor=vec4(1.0); return; }
  float a0=hash12(gl_FragCoord.xy)*6.2832, occ=0.0;
  for(int i=0;i<10;i++){
    float t=(float(i)+0.5)/10.0, a=a0+float(i)*2.3999;
    vec2 uv=vUv+vec2(cos(a),sin(a))*rs*sqrt(t)*vec2(uPS.y/uPS.x,1.0);
    vec3 v=vp(uv)-P; float l=length(v);
    occ+=max(0.0,dot(v/max(l,1e-4),N)-0.42)*(1.0-smoothstep(uR*0.6,uR*1.6,l));
  }
  gl_FragColor=vec4(vec3(clamp(1.0-occ/10.0*2.6*fadeR,0.0,1.0)),1.0);
}`;
// Glatter ut støyen i kontaktskyggen uten å smøre den over kanter i dybden
const POST_AOB_FS = `varying vec2 vUv; uniform sampler2D tAO; uniform sampler2D tDepth; uniform vec2 uTex; uniform float uNear; uniform float uFar;
float lz(vec2 uv){ float d=texture2D(tDepth,uv).x; float z=d*2.0-1.0; return 2.0*uNear*uFar/(uFar+uNear-z*(uFar-uNear)); }
void main(){
  float z0=lz(vUv), s=0.0, w=0.0;
  for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++){
    vec2 uv=vUv+vec2(float(i),float(j))*uTex; float k=1.0/(1.0+abs(lz(uv)-z0)/(z0*0.02));
    s+=texture2D(tAO,uv).r*k; w+=k;
  }
  gl_FragColor=vec4(vec3(s/w),1.0);
}`;
// Automatisk eksponering, som øyet: snittlysheten i bildet (vektet mot midten) i log-skala, i én piksel.
// Lagres som (log2 + 10) / 14, så det også virker uten flyttallsteksturer.
const POST_LUM_FS = `varying vec2 vUv; uniform sampler2D tSrc;
float lu(vec3 c){ return dot(c,vec3(0.2126,0.7152,0.0722)); }
void main(){
  float s=0.0, w=0.0;
  for(int i=0;i<8;i++) for(int j=0;j<8;j++){
    vec2 uv=(vec2(float(i),float(j))+0.5)/8.0; float k=1.0-0.6*smoothstep(0.1,0.7,length(uv-0.5));
    vec3 c=texture2D(tSrc,uv).rgb; s+=log2(clamp(lu(c),1e-3,64.0))*k; w+=k;
  }
  gl_FragColor=vec4(vec3(clamp((s/w+10.0)/14.0,0.0,1.0)),1.0);
}`;
// Øyet venner seg gradvis: blander forrige verdi med den nye
const POST_ADAPT_FS = `varying vec2 vUv; uniform sampler2D tPrev; uniform sampler2D tCur; uniform float uK;
void main(){ float p=texture2D(tPrev,vec2(0.5)).r, c=texture2D(tCur,vec2(0.5)).r; gl_FragColor=vec4(vec3(mix(p,c,uK)),1.0); }`;
// Lysstråler fra sola (i bildet): fra hver piksel mot sola, og tell hvor mye lys himmel det er på veien.
// Der trær, fjell og skyer står i veien, blir det mørke striper, og lyset faller i stråler mellom dem.
const POST_SHAFT_FS = `varying vec2 vUv; uniform sampler2D tDepth; uniform sampler2D tSrc; uniform vec2 uSunUV; uniform float uAsp;
float lu(vec3 c){ return dot(c,vec3(0.2126,0.7152,0.0722)); }
void main(){
  vec2 d=(uSunUV-vUv); float dist=length(d*vec2(uAsp,1.0));
  vec2 st=d/28.0; float acc=0.0, dec=1.0;
  float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  vec2 uv=vUv+st*j;
  for(int i=0;i<28;i++){
    // Bare den lyseste himmelen rett rundt sola sender stråler: det gir striper der noe står i veien, ikke et slør
    float sky=step(0.99999,texture2D(tDepth,uv).x), near=1.0-smoothstep(0.02,0.22,length((uv-uSunUV)*vec2(uAsp,1.0)));
    acc+=sky*near*clamp(lu(texture2D(tSrc,uv).rgb)-1.0,0.0,4.0)*dec; dec*=0.965; uv+=st;
  }
  gl_FragColor=vec4(vec3(acc/28.0*(1.0-smoothstep(0.0,0.9,dist))),1.0);
}`;
const POST_FINAL_FS = `varying vec2 vUv; uniform sampler2D tScene; uniform sampler2D tB0; uniform sampler2D tB1; uniform sampler2D tB2;
uniform float uBloom; uniform float uFxaa; uniform float uSharp; uniform vec2 uTex; uniform float uNightP; uniform float uExp; uniform float uSpd; uniform sampler2D tAO; uniform float uAO;
uniform float uStyle; uniform sampler2D tDepthS; uniform float uHasD; uniform float uNearS; uniform float uFarS; uniform float uTimeS;
uniform vec3 uLift; uniform vec3 uGamma; uniform vec3 uGain; uniform float uSat; uniform float uCon;
uniform sampler2D tAE; uniform float uHasAE; uniform sampler2D tShaft; uniform float uShaft; uniform vec3 uShaftCol; uniform vec2 uSunUV; uniform float uSunVis; uniform float uFlare;
float gAE=1.0;
${GLSL_SAFE}
// Myk skulder: alt under 0,72 står urørt, det lyseste rulles av mot hvitt i stedet for å klippes
// Tonekurven: alt under 0,72 står urørt, det lyseste rulles mykt av mot hvitt (så snøen er hvit, men beholder formen)
vec3 tm(vec3 x){ x=safe3(x)*uExp*gAE; vec3 a=vec3(0.72), t=max(x-a,0.0); vec3 o=a+(1.0-a)*(1.0-exp(-t/(1.0-a))); return mix(x,o,step(a,x)); }
float lu(vec3 c){ return dot(c,vec3(0.299,0.587,0.114)); }
vec3 sceneTM(vec2 uv){ vec3 c=texture2D(tScene,uv).rgb; if(uAO>0.0) c*=mix(1.0,texture2D(tAO,uv).r,uAO); return tm(c); }
float hash12(vec2 p){ vec3 p3=fract(vec3(p.xyx)*0.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float ldS(vec2 uv){ float d=texture2D(tDepthS,uv).x; float z=d*2.0-1.0; return 2.0*uNearS*uFarS/(uFarS+uNearS-z*(uFarS-uNearS)); }
// Tusjstrek: der dybden hopper (kanten av en ting mot bakgrunnen), og der lysheten skifter brått
float inkEdge(vec2 uv, float w){
  vec2 o=uTex*w; float e=0.0;
  if(uHasD>0.5){
    float d0=ldS(uv), d1=ldS(uv+vec2(o.x,0.0)), d2=ldS(uv-vec2(o.x,0.0)), d3=ldS(uv+vec2(0.0,o.y)), d4=ldS(uv-vec2(0.0,o.y));
    float dd=(abs(d1-d0)+abs(d2-d0)+abs(d3-d0)+abs(d4-d0))/max(d0,1.0);
    e=max(e,smoothstep(0.035,0.09,dd)*(1.0-smoothstep(600.0,3000.0,d0)));
  }
  float l0=lu(sceneTM(uv)), l1=lu(sceneTM(uv+vec2(o.x,0.0))), l2=lu(sceneTM(uv+vec2(0.0,o.y)));
  e=max(e,smoothstep(0.12,0.3,abs(l1-l0)+abs(l2-l0))*0.6);
  return e;
}
vec3 styleGrade(vec3 c){
  float l=lu(c); vec2 v=vUv-0.5; float vg=length(v*vec2(1.25,1.0)), gr=hash12(gl_FragCoord.xy+fract(uTimeS)*97.0)-0.5;
  if(uStyle<1.5){
    // FILM: som en skifilm tatt på kamera. Fargefrynser i kantene, glød rundt det lyse (halasjon), myk S-kurve,
    // løftede svarttoner, kjølig blågrønt i skyggene og varmt i lyset, korn og tydelig vignett.
    vec2 ca=v*0.004*smoothstep(0.2,0.8,vg); c.r=sceneTM(vUv+ca).r; c.b=sceneTM(vUv-ca).b;
    if(uBloom>0.0){ vec3 b=safe3(texture2D(tB1,vUv).rgb)*0.7+safe3(texture2D(tB2,vUv).rgb)*0.9; c+=b*vec3(0.28,0.1,0.03)*uBloom; }
    l=lu(c); c=mix(vec3(l),c,0.92);
    c=c*c*(3.0-2.0*c)*0.35+c*0.65;
    c=mix(c,c*vec3(0.86,0.98,1.04)+vec3(0.0,0.02,0.035),1.0-smoothstep(0.0,0.45,l));
    c=mix(c,c*vec3(1.06,1.0,0.88),smoothstep(0.5,1.0,l));
    c=c*0.9+vec3(0.045,0.04,0.035);
    c*=1.0-0.38*smoothstep(0.3,0.95,vg);
    c+=gr*0.07*(1.0-l*0.5);
    return c;
  }
  if(uStyle<2.5){
    // ILLUSTRERT: lyset i noen få trinn (som malte flater), mettede farger, tusjstreker rundt formene og papir
    float band=floor(l*4.0+0.5)/4.0; c*=mix(1.0,clamp(band/max(l,0.03),0.6,1.6),0.7);
    l=lu(c); c=mix(vec3(l),c,1.32);
    c=mix(c,c*vec3(0.88,0.95,1.08),1.0-smoothstep(0.2,0.6,l));
    float e=inkEdge(vUv,1.3); c=mix(c,vec3(0.07,0.09,0.14),e*0.85);
    float pap=hash12(floor(gl_FragCoord.xy*0.5))*0.5+hash12(floor(gl_FragCoord.xy*0.125))*0.5;
    c*=0.95+0.06*pap; c=mix(c,vec3(0.98,0.96,0.9),0.04);
    c*=1.0-0.12*smoothstep(0.4,0.95,vg);
    return c;
  }
  // RETROPLAKAT: som gamle reiseplakater for skisteder. Lysheten legges i fem fargetrinn fra dyp blå til krem,
  // sterke farger (jakker, flagg, nett) beholder fargen sin i flate felt, rastermønster i skyggene, grove kanter og korn.
  float sat=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
  float q=floor(clamp(l,0.0,0.999)*5.0);
  vec3 P0=vec3(0.11,0.15,0.27), P1=vec3(0.22,0.33,0.52), P2=vec3(0.45,0.6,0.76), P3=vec3(0.84,0.86,0.86), P4=vec3(0.98,0.94,0.84);
  vec3 pal=q<0.5?P0:q<1.5?P1:q<2.5?P2:q<3.5?P3:P4;
  vec3 post=floor(c*3.0+0.5)/3.0;
  c=mix(pal,mix(post,pal,0.25),smoothstep(0.16,0.32,sat));
  // Himmelen: varm solnedgangsstripe nær horisonten
  // Raster: prikker i 45 grader, større jo mørkere
  vec2 hp=gl_FragCoord.xy*mat2(0.7071,-0.7071,0.7071,0.7071)/5.0, hc=fract(hp)-0.5; float dot0=length(hc);
  float dark=1.0-smoothstep(0.15,0.55,l), dr=0.62*sqrt(dark);
  c=mix(c,c*0.62,(1.0-smoothstep(dr-0.08,dr,dot0))*step(0.05,dark));
  float e=inkEdge(vUv,1.8); c=mix(c,P0*0.7,e*0.75);
  c*=0.94+0.08*(hash12(floor(gl_FragCoord.xy*0.5))*0.6+0.4); c+=gr*0.035;
  return c;
}
void main(){
  // Eksponeringen fra øyet: lyst bilde blir litt mørkere, mørkt litt lysere (bare delvis, så snøen forblir lys)
  if(uHasAE>0.5){ float L=exp2(texture2D(tAE,vec2(0.5)).r*14.0-10.0); gAE=clamp(pow(0.55/max(L,1e-3),0.35),0.92,1.45); }
  vec3 c;
  if(uFxaa>0.5){
    // Enkel FXAA: glatter ut trappetrinn langs kontrastkanter
    vec3 cM=sceneTM(vUv); float lM=lu(cM);
    float lN=lu(sceneTM(vUv+vec2(0.0,uTex.y))), lS=lu(sceneTM(vUv-vec2(0.0,uTex.y))), lE=lu(sceneTM(vUv+vec2(uTex.x,0.0))), lW=lu(sceneTM(vUv-vec2(uTex.x,0.0)));
    float mn=min(lM,min(min(lN,lS),min(lE,lW))), mx=max(lM,max(max(lN,lS),max(lE,lW)));
    if(mx-mn<max(0.04,mx*0.12)) c=cM;
    else {
      vec2 dir=vec2(-((lN+lN)-(lS+lS)),(lE+lE)-(lW+lW));
      float rd=1.0/(min(abs(dir.x),abs(dir.y))+max((lN+lS+lE+lW)*0.03125,0.0078));
      dir=clamp(dir*rd,-8.0,8.0)*uTex;
      vec3 a=0.5*(sceneTM(vUv+dir*(1.0/3.0-0.5))+sceneTM(vUv+dir*(2.0/3.0-0.5)));
      vec3 b=a*0.5+0.25*(sceneTM(vUv-dir*0.5)+sceneTM(vUv+dir*0.5));
      float lb=lu(b); c=(lb<mn||lb>mx)?a:b;
    }
  } else c=sceneTM(vUv);
  // Skarphetsfilter når scenen er tegnet i lavere oppløsning enn skjermen: forsterker detaljene mot naboene, men
  // holdes innenfor det lyseste og mørkeste rundt, så det aldri gir lyse eller mørke ringer rundt kanter
  if(uSharp>0.0){
    vec3 n0=sceneTM(vUv+vec2(0.0,uTex.y)), n1=sceneTM(vUv-vec2(0.0,uTex.y)), n2=sceneTM(vUv+vec2(uTex.x,0.0)), n3=sceneTM(vUv-vec2(uTex.x,0.0));
    vec3 mn3=min(min(n0,n1),min(n2,n3)), mx3=max(max(n0,n1),max(n2,n3));
    c=clamp(c+(c-(n0+n1+n2+n3)*0.25)*uSharp,min(mn3,c),max(mx3,c));
  }
  // Fart: bildet trekkes utover mot kantene, midten (der du ser) holdes skarp
  if(uSpd>0.01){
    vec2 d=vUv-0.5; float k=uSpd*smoothstep(0.16,0.72,length(d*vec2(1.3,1.0)));
    if(k>0.004){ float jt=hash12(gl_FragCoord.xy); vec3 acc=c; for(int i=1;i<9;i++) acc+=sceneTM(vUv-d*k*0.026*(float(i)-jt)); c=mix(c,acc/9.0,min(1.0,k*2.2)); }
  }
  if(uBloom>0.0){
    vec3 b=safe3(texture2D(tB0,vUv).rgb)*0.45+safe3(texture2D(tB1,vUv).rgb)*0.7+safe3(texture2D(tB2,vUv).rgb)*0.95;
    c+=tm(b*uBloom)*(1.0-c*0.5);
  }
  // Stilene (prototyp): 1 film, 2 illustrert, 3 retroplakat
  if(uStyle>0.5){ c=styleGrade(c); gl_FragColor=vec4(clamp(c,0.0,1.0),1.0); return; }
  // Lysstråler fra sola og en svak refleks i objektivet når du ser mot den
  if(uShaft>0.001){ vec3 sh=texture2D(tShaft,vUv).rgb; c+=sh*uShaftCol*uShaft*(1.0-c*0.6); }
  if(uFlare>0.001){
    vec2 cen=vec2(0.5), dv=cen-uSunUV, asp=vec2(uTex.y/uTex.x,1.0);
    float fl=0.0; vec3 fc=vec3(0.0);
    for(int k=0;k<4;k++){ float t=0.55+float(k)*0.42, r=0.03+0.025*float(k); vec2 gp=uSunUV+dv*t; float g=1.0-smoothstep(r*0.6,r,length((vUv-gp)*asp)); fc+=g*mix(vec3(1.0,0.75,0.45),vec3(0.45,0.75,1.0),float(k)/3.0)*(0.022-0.004*float(k)); }
    vec2 q=(vUv-uSunUV)*asp; float streak=exp(-abs(q.y)*320.0)*exp(-abs(q.x)*3.2)*0.07;
    c+=(fc+vec3(1.0,0.86,0.7)*streak)*uFlare;
  }
  // Graderingen fra fargemanuset: lift (skygger), gamma (mellomtoner), gain (lys), metning og kontrast
  c=c*uGain+uLift*(1.0-c);
  c=pow(max(c,vec3(0.0)),1.0/uGamma);
  float l=lu(c);
  c=mix(vec3(l),c,uSat);
  c=(c-0.45)*uCon+0.45;
  // Vignett og litt støy mot striper i himmelen
  vec2 v=vUv-0.5; c*=1.0-0.2*smoothstep(0.35,0.95,length(v*vec2(1.25,1.0)));
  c+=(hash12(gl_FragCoord.xy)-0.5)/255.0;
  gl_FragColor=vec4(clamp(c,0.0,1.0),1.0);
}`;
function initPost() {
  const g = gfx();
  if (!g.post) { POST = null; return; }
  const gl2 = renderer.capabilities.isWebGL2, fl = gl2 && !!renderer.extensions.has('EXT_color_buffer_float');
  const type = fl ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type, stencilBuffer: false };
  const msaa = g.msaa && gl2;
  // Med stencil får dybden 24 bit i stedet for 16, ellers flimrer havet og terrenget langt unna
  const ro = Object.assign({}, o, { depthBuffer: true, stencilBuffer: true });
  const rt = msaa ? new THREE.WebGLMultisampleRenderTarget(4, 4, ro) : new THREE.WebGLRenderTarget(4, 4, ro);
  if (msaa) rt.samples = g.msaa;
  // Kontaktskyggen trenger dybden som tekstur (bare WebGL2: der kopieres dybden med når MSAA løses opp)
  const ao = !!g.ao && gl2;
  if (ao) { rt.depthTexture = new THREE.DepthTexture(4, 4); rt.depthTexture.format = THREE.DepthStencilFormat; rt.depthTexture.type = THREE.UnsignedInt248Type; }
  const mk = () => new THREE.WebGLRenderTarget(4, 4, Object.assign({ depthBuffer: false }, o));
  const M = (fs, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: FS_QUAD_VS, fragmentShader: fs, depthTest: false, depthWrite: false });
  POST = { rt, fl, msaa, b: [mk(), mk(), mk()], t: [mk(), mk(), mk()], w: 0, h: 0,
    copy: M(POST_COPY_FS, { tSrc: { value: null }, uTex: { value: new THREE.Vector2() }, uThr: { value: 2 }, uKnee: { value: 0.5 } }),
    blur: M(POST_BLUR_FS, { tSrc: { value: null }, uDirT: { value: new THREE.Vector2() } }),
    fin: M(POST_FINAL_FS, { tScene: { value: rt.texture }, tB0: { value: null }, tB1: { value: null }, tB2: { value: null }, uBloom: { value: 0 }, uFxaa: { value: msaa ? 0 : 1 }, uSharp: { value: 0 }, uTex: { value: new THREE.Vector2() }, uNightP: U.uNight, uExp: { value: 1 }, uSpd: { value: 0 }, tAO: { value: null }, uAO: { value: 0 }, uStyle: { value: 0 }, tDepthS: { value: ao ? rt.depthTexture : null }, uHasD: { value: ao ? 1 : 0 }, uNearS: { value: 1 }, uFarS: { value: 1000 }, uTimeS: { value: 0 }, uLift: { value: new THREE.Vector3() }, uGamma: { value: new THREE.Vector3(1, 1, 1) }, uGain: { value: new THREE.Vector3(1, 1, 1) }, uSat: { value: 1.08 }, uCon: { value: 1.05 }, tAE: { value: null }, uHasAE: { value: 0 }, tShaft: { value: null }, uShaft: { value: 0 }, uShaftCol: { value: new THREE.Color(1, 0.9, 0.75) }, uSunUV: { value: new THREE.Vector2(0.5, 0.5) }, uSunVis: { value: 0 }, uFlare: { value: 0 } }),
  };
  {
    // Eksponeringen: én piksel for målingen, og to som veksler (forrige og ny)
    const one = () => new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RGBAFormat, type, depthBuffer: false, stencilBuffer: false });
    POST.ae = [one(), one(), one()]; POST.aeI = 0;
    POST.lumM = M(POST_LUM_FS, { tSrc: { value: rt.texture } });
    POST.adM = M(POST_ADAPT_FS, { tPrev: { value: null }, tCur: { value: POST.ae[0].texture }, uK: { value: 1 } });
  }
  if (ao) {
    const ou = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: THREE.UnsignedByteType, depthBuffer: false, stencilBuffer: false };
    const cam = { uNear: { value: 1 }, uFar: { value: 1000 } };
    POST.ao = [new THREE.WebGLRenderTarget(4, 4, ou), new THREE.WebGLRenderTarget(4, 4, ou)];
    POST.aoM = M(POST_AO_FS, Object.assign({ tDepth: { value: rt.depthTexture }, uTex: { value: new THREE.Vector2() }, uPS: { value: new THREE.Vector2(1, 1) }, uR: { value: 1.4 } }, cam));
    POST.aoB = M(POST_AOB_FS, Object.assign({ tDepth: { value: rt.depthTexture }, tAO: { value: POST.ao[0].texture }, uTex: { value: new THREE.Vector2() } }, cam));
    POST.fin.uniforms.tAO.value = POST.ao[1].texture;
    // Lysstrålene: en firedels oppløsning holder, de er myke uansett
    POST.sh = new THREE.WebGLRenderTarget(4, 4, ou);
    POST.shM = M(POST_SHAFT_FS, { tDepth: { value: rt.depthTexture }, tSrc: { value: rt.texture }, uSunUV: { value: new THREE.Vector2() }, uAsp: { value: 1 } });
    POST.fin.uniforms.tShaft.value = POST.sh.texture;
  }
}
function postSize() {
  const sc = POST.scale && useRS() ? POST.scale : 1;
  const w = Math.max(16, Math.round(renderer.domElement.width * sc)), h = Math.max(16, Math.round(renderer.domElement.height * sc));
  if (w === POST.w && h === POST.h) return;
  POST.w = w; POST.h = h; POST.rt.setSize(w, h);
  for (let i = 0; i < 3; i++) { const s = 2 << i; POST.b[i].setSize(Math.max(1, w / s | 0), Math.max(1, h / s | 0)); POST.t[i].setSize(Math.max(1, w / s | 0), Math.max(1, h / s | 0)); }
  if (POST.sh) { POST.sh.setSize(Math.max(1, w / 4 | 0), Math.max(1, h / 4 | 0)); POST.shM.uniforms.uAsp.value = w / Math.max(1, h); }
  if (POST.ao) { const aw = Math.max(1, w / 2 | 0), ah = Math.max(1, h / 2 | 0); POST.ao[0].setSize(aw, ah); POST.ao[1].setSize(aw, ah); POST.aoM.uniforms.uTex.value.set(1 / w, 1 / h); POST.aoB.uniforms.uTex.value.set(1 / aw, 1 / ah); }
  POST.fin.uniforms.uTex.value.set(1 / w, 1 / h);
}
function postBloom() {
  const P = POST, cp = P.copy.uniforms, bl = P.blur.uniforms;
  // Terskelen senkes om natta, så lyskastere og vinduer gløder
  cp.uThr.value = P.fl ? lerp(1.7, 0.85, U.uNight.value) : lerp(0.92, 0.8, U.uNight.value); cp.uKnee.value = P.fl ? 0.5 : 0.08;
  let src = P.rt.texture, sw = P.w, sh = P.h;
  for (let i = 0; i < 3; i++) {
    cp.tSrc.value = src; cp.uTex.value.set(1 / sw, 1 / sh);
    if (i > 0) { cp.uThr.value = 0; cp.uKnee.value = 0.0001; }
    runQuad(P.copy, P.t[i]);
    const tw = P.t[i].width, th = P.t[i].height;
    bl.tSrc.value = P.t[i].texture; bl.uDirT.value.set(1 / tw, 0); runQuad(P.blur, P.b[i]);
    bl.tSrc.value = P.b[i].texture; bl.uDirT.value.set(0, 1 / th); runQuad(P.blur, P.t[i]);
    bl.tSrc.value = P.t[i].texture; bl.uDirT.value.set(2 / tw, 0); runQuad(P.blur, P.b[i]);
    bl.tSrc.value = P.b[i].texture; bl.uDirT.value.set(0, 2 / th); runQuad(P.blur, P.t[i]);
    src = P.t[i].texture; sw = tw; sh = th;
  }
  const f = P.fin.uniforms; f.tB0.value = P.t[0].texture; f.tB1.value = P.t[1].texture; f.tB2.value = P.t[2].texture;
}
// Tegner én ramme: skygger, scenen (eventuelt i to halvdeler) og etterbehandling
// Hvor mye fartsfølelse (0–1): settes av kameraet på ski
let SPEEDFX = 0;
const _sunP = new THREE.Vector3(), _sunD = new THREE.Vector3();
// Stil for hele bildet (prototyp): 0 dagens, 1 film, 2 illustrert, 3 retroplakat
let ART_STYLE = 0;
function renderFrame() {
  const now = performance.now() / 1000;
  terrainLOD();
  updateTerrainShadow(now);
  updateShadowMaps(now); bindShadowTex();
  if (!POST) { renderViews(null); return; }
  postSize();
  renderViews(POST.rt);
  const g = gfx();
  if (g.bloom) postBloom();
  // Kontaktskygge: ikke med delt skjerm (to kameraer) og ikke i oversikten høyt over anlegget
  const aoOn = !!POST.ao && !splitOn() && (mode !== 'build' || (typeof WALK !== 'undefined' && (WALK.on || PHOTO.on)));
  POST.fin.uniforms.uAO.value = aoOn ? 0.62 : 0;
  if (aoOn) {
    const a = POST.aoM.uniforms; a.uNear.value = camera.near; a.uFar.value = camera.far;
    a.uPS.value.set(camera.projectionMatrix.elements[0], camera.projectionMatrix.elements[5]);
    runQuad(POST.aoM, POST.ao[0]); runQuad(POST.aoB, POST.ao[1]);
  }
  const f = POST.fin.uniforms, T = typeof TC !== 'undefined' ? TC : null;
  f.uBloom.value = g.bloom ? (POST.fl ? 0.6 : 0.35) * (T ? T.bloom : 1) : 0;
  // Fargemanuset (timecycle.js): eksponering og gradering for tida på døgnet og været
  f.uExp.value = T ? T.exp : lerp(0.95, 1.12, U.uNight.value);
  if (T) { f.uLift.value.copy(T.lift); f.uGamma.value.copy(T.gamma); f.uGain.value.copy(T.gain); f.uSat.value = T.sat * 1.06; f.uCon.value = T.con; }
  // Øyet: mål lysheten og la eksponeringen gli mot den (raskere når det blir lysere, som når du går ut av en tunnel)
  if (POST.ae) {
    const A = POST.ae, i = POST.aeI, j = 1 - i; runQuad(POST.lumM, A[2]);
    POST.adM.uniforms.tPrev.value = A[i].texture; POST.adM.uniforms.tCur.value = A[2].texture;
    const dt = Math.min(0.1, Math.max(0.001, now - (POST.aeT || now))); POST.aeT = now;
    POST.adM.uniforms.uK.value = POST.aeFirst ? 1 - Math.exp(-dt * 1.6) : 1; POST.aeFirst = true;
    runQuad(POST.adM, A[j]); POST.aeI = j; f.tAE.value = A[j].texture; f.uHasAE.value = 1;
  }
  // Sola i bildet: lysstråler og objektivrefleks når den er foran deg (og ikke bak skyene om natta)
  _sunP.copy(camera.position).addScaledVector(U.uSunDir.value, 5000).project(camera);
  const front = camera.getWorldDirection(_sunD).dot(U.uSunDir.value), up = U.uSunDir.value.y;
  const vis = front > 0 ? smooth(1.6, 1.05, Math.max(Math.abs(_sunP.x), Math.abs(_sunP.y))) * smooth(-0.02, 0.06, up) * (1 - U.uNight.value) : 0;
  f.uSunUV.value.set(_sunP.x * 0.5 + 0.5, _sunP.y * 0.5 + 0.5); f.uSunVis.value = vis;
  f.uShaftCol.value.copy(U.uSunCol.value).multiplyScalar(0.7);
  if (POST.sh && vis > 0.01 && (!T || T.shaft > 0.02) && !splitOn()) {
    POST.shM.uniforms.uSunUV.value.copy(f.uSunUV.value); runQuad(POST.shM, POST.sh);
    f.uShaft.value = vis * (T ? T.shaft : 0.5) * 0.55;
  } else f.uShaft.value = 0;
  f.uFlare.value = g.bloom && vis > 0.01 && Math.abs(_sunP.x) < 1 && Math.abs(_sunP.y) < 1 ? vis * (T ? clamp(T.shaft * 1.3, 0.2, 1) : 0.6) * (1 - (U.uCloud.value > 0.85 ? 0.8 : 0)) : 0;
  // Bevegelsesuskarphet i stor fart på ski, bare på High og Ultra
  // Litt skarphet bare når 3D-bildet er tegnet mye mindre enn skjermen: et sterkt filter får fine detaljer til å krype
  POST.fin.uniforms.uSharp.value = POST.scale < 0.8 ? 0.3 : 0;
  POST.fin.uniforms.uSpd.value = g.bloom && mode === 'ski' && !(typeof RP !== 'undefined' && RP.on) ? (SPEEDFX || 0) : 0;
  { const f = POST.fin.uniforms; f.uStyle.value = typeof ART_STYLE !== 'undefined' ? ART_STYLE : 0; f.uNearS.value = camera.near; f.uFarS.value = camera.far; f.uTimeS.value = now; }
  LT.quad.material = POST.fin;
  renderer.setRenderTarget(null); renderer.render(LT.scn, LT.cam);
}
// Bytter grafikknivå: skygger, pikseltetthet og etterbehandling
function applyGfx(first) {
  const g = gfx(); SH_FAR.force = true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, g.pr) * (g.post ? 1 : drsScale())); resize();
  const on = g.shadow > 0;
  const changed = renderer.shadowMap.enabled !== on;
  renderer.shadowMap.enabled = on;
  for (const L of [sunLight, sunLight2]) {
    L.castShadow = on;
    if (on && L.shadow.mapSize.x !== g.shadow) { L.shadow.mapSize.set(g.shadow, g.shadow); if (L.shadow.map) { L.shadow.map.dispose(); L.shadow.map = null; } }
  }
  if (POST) { if (POST.rt.depthTexture) POST.rt.depthTexture.dispose(); POST.rt.dispose(); POST.b.concat(POST.t, POST.ao || [], POST.ae || [], POST.sh ? [POST.sh] : []).forEach(r => r.dispose()); }
  initPost();
  if (typeof TREE_TEX !== 'undefined' && TREE_TEX.soft) TREE_TEX.soft.value = POST && POST.msaa ? 0 : 1;
  if (POST) { POST.scale = useRS() ? drsScale() : 1; if (!useRS() && drsScale() < 1) { renderer.setPixelRatio(basePR() * drsScale()); resize(); } }
  if (changed && !first) scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; }); });
  U.uShOn.value = on ? 1 : 0;
}
function setGfx(level) {
  // Auto: dynamisk oppløsning og nivå etter maskinen. Et nivå valgt for hånd slår Auto av.
  if (level === 'auto') { if (!gfxAuto) setGfxAuto(true); return; }
  if (gfxAuto) setGfxAuto(false);
  if (!GFX[level] || level === gfxLevel) return;
  gfxLevel = level;
  try { localStorage.setItem(GFX_KEY, level); } catch (e) { /* valgfritt */ }
  applyGfx(false);
}
// Kobler skyggekartene til våre egne shadere når de finnes (de lages første gang skyggene tegnes)
function bindShadowTex() {
  U.tSunSh0.value = sunLight.shadow.map ? sunLight.shadow.map.texture : null;
  U.tSunSh1.value = sunLight2 && sunLight2.shadow.map ? sunLight2.shadow.map.texture : null;
  U.uSunShM0.value = sunLight.shadow.matrix; U.uSunShM1.value = sunLight2 ? sunLight2.shadow.matrix : U.uSunShM1.value;
  if (!U.tSunSh0.value || !U.tSunSh1.value) U.uShOn.value = 0;
}
