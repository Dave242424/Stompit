/* ================= Skispor ================= */
// Sporene etter skiene blir liggende i snøen: to smale riller når du carver, et bredt, glatt skrenset felt når du
// sladder, og en dyp renne i pudder. Løypene har spor etter dem som kjørte før deg (flere jo mer nedkjørt det er).
// Hvert spor er et bånd like over snøen. Shaderen gir båndet et tverrsnitt (en renne), så sola lyser på den ene veggen
// og den andre ligger i skygge. Blandingen er «dobbel multiplikasjon»: 0,5 lar snøen være som den er, mindre gjør mørkere
// og mer gjør lysere, så sporet bare former snøen som allerede er der.
const TRK_MAX = 7000, TRK_PRE = 26000;
const TRK = { live: null, pre: null, head: 0, n: 0, last: [null, null, null, null], t: 0, dirty: false, lo: TRK_MAX, hi: -1 };
const TRK_VS = `attribute float aX; attribute vec2 aL; attribute vec2 aK; varying float vX; varying vec2 vL; varying vec2 vK; varying vec3 vP;
void main(){ vX=aX; vL=aL; vK=aK; vec4 wp=modelMatrix*vec4(position,1.0); vP=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`;
const TRK_FS = GLSL_COMMON + `uniform float uFade; uniform float uTrkT;
varying float vX; varying vec2 vL; varying vec2 vK; varying vec3 vP;
void main(){
  // vK.x: dybde (0 = bare et glatt felt, 1 = dyp renne), vK.y: når sporet ble laget (sekunder, negativt = fra før)
  float x=clamp(vX,-1.0,1.0), d=vK.x;
  float age=uTrkT-vK.y, dl=length(vP-uCam);
  // Kordfløyel etter tråkkemaskinen (dybde -1): tette riller på langs, som fanger sola på den ene siden
  if(d<-0.5){
    vec3 Lc=vec3(vL.x,0.0,vL.y);
    float q=x*14.0, aa=clamp(1.0-fwidth(q)*1.2,0.0,1.0), r=sin(q*3.14159)*aa;
    vec3 nc=normalize(vec3(0.0,1.0,0.0)+Lc*r*0.38);
    float sy2=max(uSunDir.y,0.08), lc=max(dot(nc,uSunDir),0.0)/max(dot(vec3(0.0,1.0,0.0),uSunDir),0.08);
    float shc=min(terrShadow(vP),localShadow(vP,vec3(0.0,1.0,0.0)))*cloudShadow(vP);
    lc=mix(1.0,clamp(lc,0.7,1.12),smoothstep(0.02,0.12,sy2)*(1.0-uNight)*shc)*(1.0+0.025*aa);
    float ac=(1.0-smoothstep(0.88,1.0,abs(x)))*(1.0-smoothstep(150.0,420.0,dl))*(1.0-smoothstep(1500.0,2600.0,age))*uFade;
    gl_FragColor=vec4(vec3(mix(0.5,0.5*lc,ac)),1.0); return;
  }
  // Tverrsnittet: veggene heller inn mot midten, kanten er en liten vold av snø som er skjøvet til side
  float wall=x*(1.0-0.35*x*x), rim=smoothstep(0.75,1.0,abs(x));
  vec3 L=vec3(vL.x,0.0,vL.y);
  vec3 n=normalize(vec3(0.0,1.0,0.0)-L*wall*(0.04+0.95*d)+L*sign(x)*rim*0.3*d);
  float sy=max(uSunDir.y,0.08), lf=max(dot(n,uSunDir),0.0)/max(dot(vec3(0.0,1.0,0.0),uSunDir),0.08);
  float shd=min(terrShadow(vP),localShadow(vP,vec3(0.0,1.0,0.0)))*cloudShadow(vP);
  lf=mix(1.0,clamp(lf,0.62,1.14),smoothstep(0.02,0.12,sy)*(1.0-uNight)*shd);
  // Bunnen av sporet er presset og litt mørkere, et skrenset felt er glatt og blankt i sola
  float f=lf*(1.0-0.07*d*(1.0-abs(x)))*(1.0-0.04*(1.0-d));
  // Sporet tones ut i kantene, med avstanden og etter hvert som det blir gammelt
  float a=(1.0-smoothstep(0.8,1.0,abs(x)))*(1.0-smoothstep(60.0,160.0,dl))*(vK.y<0.0?0.42:(1.0-smoothstep(240.0,420.0,age)))*uFade;
  gl_FragColor=vec4(vec3(mix(0.5,0.5*f,a)),1.0);
}`;
function trkGeo(max) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(max * 12), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aX', new THREE.BufferAttribute(new Float32Array(max * 4), 1).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aL', new THREE.BufferAttribute(new Float32Array(max * 8), 2).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(max * 8), 2).setUsage(THREE.DynamicDrawUsage));
  const idx = new Uint32Array(max * 6);
  for (let i = 0; i < max; i++) { const v = i * 4, o = i * 6; idx[o] = v; idx[o + 1] = v + 2; idx[o + 2] = v + 1; idx[o + 3] = v + 1; idx[o + 4] = v + 2; idx[o + 5] = v + 3; }
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.setDrawRange(0, 0);
  return g;
}
let trkMat = null;
function trkMesh(max) {
  if (!trkMat) trkMat = new THREE.ShaderMaterial({
    uniforms: Object.assign({}, U, { uTrkT: { value: 0 }, uFade: { value: 1 } }),
    vertexShader: TRK_VS, fragmentShader: TRK_FS, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, blendEquation: THREE.AddEquation,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6, side: THREE.DoubleSide, extensions: { derivatives: true },
  });
  const m = new THREE.Mesh(trkGeo(max), trkMat); m.frustumCulled = false; m.renderOrder = 3; m.userData.noShadow = true;
  return m;
}
function tracksInit() {
  if (TRK.live) return;
  TRK.live = trkMesh(TRK_MAX); TRK.pre = trkMesh(TRK_PRE); scene.add(TRK.live, TRK.pre);
}
// Én bit av et spor: fra a til b (x, y, z), w = halv bredde, d = dybde, t = tidspunkt
function trkQuad(geo, i, a, b, w, d, t) {
  const P = geo.attributes.position.array, X = geo.attributes.aX.array, Lr = geo.attributes.aL.array, K = geo.attributes.aK.array;
  let dx = b[0] - a[0], dz = b[2] - a[2]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  const lx = -dz, lz = dx, v = i * 4;
  const set = (k, p, s) => { P[(v + k) * 3] = p[0] + lx * w * s; P[(v + k) * 3 + 1] = p[1]; P[(v + k) * 3 + 2] = p[2] + lz * w * s; X[v + k] = s; Lr[(v + k) * 2] = lx; Lr[(v + k) * 2 + 1] = lz; K[(v + k) * 2] = d; K[(v + k) * 2 + 1] = t; };
  set(0, a, -1); set(1, a, 1); set(2, b, -1); set(3, b, 1);
}
function trkUpload(geo, lo, hi) {
  for (const k of ['position', 'aX', 'aL', 'aK']) {
    const A = geo.attributes[k], is = A.itemSize * 4;
    A.updateRange.offset = lo * is; A.updateRange.count = (hi - lo + 1) * is; A.needsUpdate = true;
  }
}
// Høyden på snøflaten der sporet ligger: løypebåndet ligger 0,35 m over terrenget
function trkY(x, z, onPiste) { return (onPiste ? pisteY(x, z) : Math.max(hAt(x, z), hS(x, z))) + 0.05; }
// Legger til en bit i sporet for én «fil» (venstre ski, høyre ski eller hele bredden)
function trkAdd(lane, x, y, z, w, d) {
  const L = TRK.last[lane];
  if (!L) { TRK.last[lane] = [x, y, z]; return; }
  const dl = Math.hypot(x - L[0], z - L[2]);
  if (dl < 0.45) return;
  if (dl > 4) { TRK.last[lane] = [x, y, z]; return; }
  const i = TRK.head; trkQuad(TRK.live.geometry, i, L, [x, y, z], w, d, TRK.t);
  TRK.lo = Math.min(TRK.lo, i); TRK.hi = Math.max(TRK.hi, i);
  TRK.head = (i + 1) % TRK_MAX; TRK.n = Math.min(TRK_MAX, TRK.n + 1); TRK.dirty = true;
  if (TRK.head === 0) { trkUpload(TRK.live.geometry, TRK.lo, TRK.hi); TRK.lo = TRK_MAX; TRK.hi = -1; }
  TRK.last[lane] = [x, y, z];
}
function trkBreak() { TRK.last[0] = TRK.last[1] = TRK.last[2] = null; }
// Hver ramme på ski: hvor skiene er, og hva slags spor de lager
function stepTracks(dt) {
  if (!TRK.live) tracksInit();
  TRK.t += dt; trkMat.uniforms.uTrkT.value = TRK.t;
  const m = sk.model;
  const onSnow = m && sk.ground && !sk.ride && !sk.rail && !sk.wing && sk.crash <= 0 && (sk.gear === 'ski' || sk.gear === 'board' || sk.gear === 'xc') && !(G && G.today && G.today.summer);
  // Mens du faller, lager filledukken sitt eget spor (se ragStep): bare skisporene brytes
  if (sk.rag && sk.crash > 0) { TRK.last[0] = TRK.last[1] = null; }
  else if (!onSnow || sk.vel.length() < 1.2) trkBreak();
  if (onSnow && sk.vel.length() >= 1.2) {
    const vx = sk.vel.x, vz = sk.vel.z, vl = Math.hypot(vx, vz) || 1, lx = vz / vl, lz = -vx / vl;
    const fx = Math.sin(sk.psi), fz = Math.cos(sk.psi), side = Math.abs(fx * lx + fz * lz);
    const pist = !!sk.piste, y = Math.max(m.position.y, trkY(m.position.x, m.position.z, pist) - 0.05) + 0.03;
    const x = m.position.x, z = m.position.z, tech = sk.tech;
    if (sk.powder) { TRK.last[0] = TRK.last[1] = null; trkAdd(2, x, trkY(x, z, false), z, 0.45 + side * 0.5, 1); }
    else if (sk.gear === 'board' || tech === 'skid' || tech === 'hockey' || side > 0.35) {
      // Skrens: skiene står på tvers og skraper et bredt, glatt felt
      TRK.last[0] = TRK.last[1] = null; trkAdd(2, x, y, z, 0.18 + side * 0.75, sk.gear === 'board' ? 0.35 : 0.12);
    } else {
      TRK.last[2] = null;
      const sp = 0.11, dd = tech === 'carve' ? 0.7 : tech === 'plough' ? 0.4 : 0.45, w = tech === 'plough' ? 0.12 : 0.045;
      trkAdd(0, x - lx * sp, y, z - lz * sp, w, dd); trkAdd(1, x + lx * sp, y, z + lz * sp, w, dd);
    }
  }
  // Tråkkemaskinen: et 4,2 m bredt bånd med riller bak fresen
  if (sk.gear === 'groomer' && m && sk.ground && !sk.ride && sk.vel.length() > 0.4 && !(G && G.today && G.today.summer)) {
    const fx = Math.sin(sk.psi), fz = Math.cos(sk.psi), x = m.position.x - fx * 3.4, z = m.position.z - fz * 3.4;
    trkAdd(3, x, trkY(x, z, !!sk.piste), z, 2.1, -1);
  } else TRK.last[3] = null;
  if (TRK.dirty && TRK.hi >= TRK.lo) { trkUpload(TRK.live.geometry, TRK.lo, TRK.hi); TRK.lo = TRK_MAX; TRK.hi = -1; }
  if (TRK.dirty) { TRK.live.geometry.setDrawRange(0, TRK.n * 6); TRK.dirty = false; }
}
// Tømmer sporene (nytt kart)
function tracksReset() {
  if (!TRK.live) return;
  TRK.head = 0; TRK.n = 0; trkBreak(); TRK.last[3] = null; TRK.live.geometry.setDrawRange(0, 0); TRK.pre.geometry.setDrawRange(0, 0);
}
// Spor etter tidligere løpere nedover en ferdig løype: myke svinger, to og to riller. Nypreparert gir få spor.
function preTracks(P, cond) {
  if (!TRK.live) tracksInit();
  const S = P.samples; if (!S || S.length < 4) return;
  const len = S[S.length - 1].d, want = cond === 'groomed' ? 7 : cond === 'packed' || cond === 'moguls' ? 22 : 12;
  const R = mulberry32(Math.round(len * 7) + S.length), geo = TRK.pre.geometry;
  let q = 0;
  for (let r = 0; r < want && q < TRK_PRE - 10; r++) {
    // Hver løper: svinger med egen lengde og bredde, og hvor i løypa de holdt seg
    const lam = 16 + R() * 30, amp = P.width * (0.12 + R() * 0.3), c0 = (R() - 0.5) * P.width * 0.5, ph = R() * TAU, s0 = R() * 60;
    const s1 = Math.min(len, s0 + 250 + R() * len), skid = R() < 0.3;
    let prev = null;
    for (let s = s0; s <= s1 && q < TRK_PRE - 4; s += 1.4) {
      const lat = clamp(c0 + Math.sin(s / lam * TAU + ph) * amp + Math.sin(s * 0.013 + r) * P.width * 0.08, -P.width * 0.44, P.width * 0.44);
      const F = slopeFrame(P, s, lat), y = trkY(F.x, F.z, true);
      if (prev) {
        const dx = F.x - prev[0], dz = F.z - prev[1], dl = Math.hypot(dx, dz) || 1, lx = -dz / dl, lz = dx / dl, o = 0.11;
        if (skid) { trkQuad(geo, q++, [prev[0], prev[2], prev[1]], [F.x, y, F.z], 0.3, 0.06, -1); }
        else {
          trkQuad(geo, q++, [prev[0] + lx * o, prev[2], prev[1] + lz * o], [F.x + lx * o, y, F.z + lz * o], 0.04, 0.45, -1);
          trkQuad(geo, q++, [prev[0] - lx * o, prev[2], prev[1] - lz * o], [F.x - lx * o, y, F.z - lz * o], 0.04, 0.45, -1);
        }
      }
      prev = [F.x, F.z, y];
    }
  }
  trkUpload(geo, 0, Math.max(0, q - 1)); geo.setDrawRange(0, q * 6);
}
