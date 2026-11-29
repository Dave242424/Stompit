/* ================= 3D-scene ================= */
let renderer, scene, camera, canvas;
let terrainMesh, skyMesh, waterMesh, hemi, sunLight, maskTex, maskData, lightCanvas, lightCtx, lightTex;
let carrierMesh, agentPts, agentBody, agentHead, treeMeshes, snowPts, previewGroup, coverTex, roadsCanvas, roadsTex;
const MAXCARRIER = 6000, MAXAGENT = 1400, MAXTREE = 18000, MAXFIG = 600, MAXROCK = 7000;

const U = {
  // Ringen med fulle trær (se updateTrees) og hvor mye mørkere skogbunnen blir utenfor den
  // Byhusenes stil (0 norsk, 1 alpint, 2 laft, 3 moderne japansk) og julelys i julen
  uHouseStyle: { value: 0 }, uXmas: { value: 0 },
  uNearC: { value: new THREE.Vector2(1e9, 1e9) }, uNearC2: { value: new THREE.Vector2(1e9, 1e9) }, uNearR: { value: 0 }, uCanopyK: { value: 0.5 }, uCanopyAll: { value: 0 },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() },
  uSkyCol: { value: new THREE.Color() }, uGndCol: { value: new THREE.Color() }, uFogCol: { value: new THREE.Color() },
  uCam: { value: new THREE.Vector3() }, uFogDen: { value: 0.0001 }, uNight: { value: 0 }, uMap: { value: 0 }, uAvalShow: { value: 0 }, uFresh: { value: 0.4 }, uWet: { value: 0 }, uCrust: { value: 0 }, uWindPack: { value: 0 }, uSummer: { value: 0 }, uFall: { value: 0 },
  uTime: { value: 0 }, uSnowLine: { value: 0 }, tMask: { value: null }, tLight: { value: null }, tCover: { value: null }, tRoads: { value: null },
  uBuild: { value: 1 }, tShore: { value: null },
  // Infokartene (info.js): et fargelag over kartet og hvor sterkt det vises
  tInfo: { value: null }, uInfo: { value: 0 },
  // Skyene: dekke (0–1), høyden på skylaget, forskyvning med vinden, skyskygger på bakken, og dalbunnen (for disen)
  uCloud: { value: 0.4 }, uCloudH: { value: 3000 }, uCloudOff: { value: new THREE.Vector2() }, uCloudSh: { value: 0 }, uValley: { value: 0 },
  // Alpenglød: rosa lys på de høye toppene rundt solnedgang
  uAlpen: { value: new THREE.Color(0, 0, 0) }, uAurL: { value: 0 },
  // Dis i lufta fra fargemanuset (timecycle.js)
  uHaze: { value: 1 },
  // Skygger (se lighting.js)
  tTerrSh: { value: null }, tTerrAO: { value: null }, tTerrShF: { value: null }, uShOn: { value: 0 },
  tSunSh0: { value: null }, tSunSh1: { value: null }, uSunShM0: { value: new THREE.Matrix4() }, uSunShM1: { value: new THREE.Matrix4() },
  uShP0: { value: new THREE.Vector4(1 / 2048, 1.5, -0.0004, 0.04) }, uShP1: { value: new THREE.Vector4(1 / 2048, 1, -0.0008, 0.5) },
};
const SKYU = { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() },
  uAurora: { value: 0 }, uStars: { value: 0 }, uFakeM: { value: 1 } };

const GLSL_COMMON = `
uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uSkyCol; uniform vec3 uGndCol; uniform vec3 uFogCol; uniform vec3 uCam;
uniform float uFogDen; uniform float uNight; uniform float uMap; uniform float uTime; uniform float uSnowLine; uniform float uAvalShow; uniform float uFresh; uniform float uWet; uniform float uCrust; uniform float uWindPack; uniform float uSummer; uniform float uFall;
uniform sampler2D tMask; uniform sampler2D tLight; uniform sampler2D tCover; uniform sampler2D tRoads; uniform float uBuild; uniform sampler2D tShore; uniform sampler2D tTerrShF;
uniform sampler2D tInfo; uniform float uInfo;
${GLSL_SHADOW}
float hash(vec2 p){ vec3 p3=fract(vec3(p.xyx)*0.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),u.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),u.x),u.y); }
float fbm(vec2 p){ float s=0.0, a=0.5; for(int k=0;k<3;k++){ s+=a*vnoise(p); p=p*2.03+vec2(1.7,9.2); a*=0.5; } return s+0.0625; }
float fbm2(vec2 p){ return 0.62*vnoise(p)+0.38*vnoise(p*2.03+vec2(1.7,9.2)); }
float gSnow=0.0;
// Skylaget ligger i en fast høyde over kartet. Samme mønster gir skyene på himmelen og skyggene de kaster på bakken.
uniform float uCloud; uniform float uCloudH; uniform vec2 uCloudOff; uniform float uCloudSh; uniform float uValley; uniform vec3 uAlpen; uniform float uAurL; uniform float uHaze;
// Alpenglød: høye, snødekte flater som vender mot sola lyser rosa når sola står lavt eller nettopp har gått ned
vec3 alpen(vec3 n, vec3 p){ if(uAlpen.r<0.002) return vec3(0.0); vec2 sd=normalize(uSunDir.xz+vec2(1e-4)); return uAlpen*smoothstep(uValley+250.0,uValley+1500.0,p.y)*(0.35+0.65*max(dot(n.xz,sd),0.0)); }
float cloudN(vec2 p, int oct){ float s=0.0,a=0.5,t=0.0; for(int k=0;k<5;k++){ if(k>=oct) break; s+=a*vnoise(p); t+=a; p=p*2.03+vec2(3.1,7.7); a*=0.5; } return s/t; }
float cloudCov(float n){ float th=0.78-uCloud*0.5; return smoothstep(th,th+0.16,n); }
float cloudShadow(vec3 p){
  if(uCloudSh<0.5||uCloud<0.01||uSunDir.y<0.03) return 1.0;
  vec2 xz=p.xz+uSunDir.xz*(uCloudH-p.y)/uSunDir.y;
  return 1.0-0.6*cloudCov(cloudN((xz+uCloudOff)*0.00034,3));
}
// Hvor mye sollys snøen kaster tilbake: mye også på flater som bare så vidt vender mot sola
float snowSun(float nd){ return 0.3+0.7*sqrt(max(nd,0.0)); }
// Snøkrystaller som blinker i sola: hvert krystall er et lite punkt et tilfeldig sted i ruten sin. g = posisjon i ruter,
// thr = hvor mange ruter som har et krystall, r = størrelsen på punktet (andel av ruten)
float glint(vec2 g, vec3 vd, float thr, float r){
  vec2 c=floor(g); float hs=hash(c);
  vec2 o=vec2(hash(c+0.37),hash(c+5.11))*0.6+0.2;
  vec3 gn=normalize(vec3(hash(c+1.7)-0.5,0.55,hash(c+3.1)-0.5));
  return pow(max(dot(reflect(-uSunDir,gn),vd),0.0),70.0)*step(thr,hs)*(1.0-smoothstep(r*0.5,r,length(fract(g)-o)));
}
vec3 shade(vec3 col, vec3 n, vec3 p){
  gSV=min(terrShadow(p),localShadow(p,n))*cloudShadow(p);
  float nd=dot(n,uSunDir), d=max(nd,0.0)*gSV, ao=terrAO(p);
  vec3 sky=mix(uGndCol,uSkyCol,n.y*0.5+0.5);
  // Snø sprer lyset i alle retninger: solsiden er varm og nesten hvit også når sola står lavt, mens skyggen bare får det blå
  // himmellyset, og fordypningene mindre av det. Da synes formen i terrenget, og bildet blir ikke blått over det hele.
  float lit=smoothstep(0.0,0.07,nd)*gSV, dS=lit*snowSun(nd);
  vec3 ambS=sky*vec3(0.94,0.97,1.0)*(0.4+0.6*ao*ao)*0.92;
  // Snøen rundt som ligger i sola kaster lys inn i skyggene: det gjør dem lysere og mindre blå
  ambS=mix(ambS,mix(ambS,vec3(dot(ambS,vec3(0.3333))),0.5)*0.6,lit);
  ambS+=vec3(dot(uSunCol,vec3(0.3333))*0.13*(0.5+0.5*ao)*(1.0-0.75*lit));
  vec3 amb=mix(sky*(0.55+0.45*ao),ambS,gSnow);
  // Snøen er hvit, så lavt, oransje sollys blir bare en varm tone og ikke sandfarget
  vec3 sunS=mix(uSunCol,vec3(dot(uSunCol,vec3(0.3333))),0.48*gSnow);
  vec3 c=col*(amb+sunS*mix(d,dS*0.86,gSnow));
  vec2 fl=texture2D(tLight,(p.xz+4500.0)/9000.0).rg;
  c+=col*alpen(n,p)*gSnow;
  // Nordlyset kaster et svakt, grønt skjær på snøen
  c+=col*vec3(0.02,0.09,0.05)*uAurL*gSnow*(0.5+0.5*n.y);
  return c+col*(vec3(0.95,0.9,0.8)*fl.x*0.72+vec3(1.0,0.72,0.46)*fl.y*0.45)*uNight;
}
vec3 fogit(vec3 c, vec3 p){ vec3 v=p-uCam; float dl=length(v);
  // Luftperspektiv: tettere luft lavt nede, tynnere høyt oppe (snittet langs siktlinja)
  float hAv=0.5*(p.y+uCam.y)-uValley, hk=0.3+0.7*exp(-max(hAv,0.0)/2200.0);
  float dd=dl*uFogDen*(1.0-0.85*uMap)*hk*max(uHaze,0.0);
  float mu=dot(v/max(dl,1e-3),uSunDir), sc=(pow(max(mu,0.0),6.0)+0.12*pow(max(mu,0.0),48.0))*(1.0-uMap);
  vec3 fc=uFogCol+uSunCol*sc*0.32;
  // Lufta sprer blått mer enn rødt: langt unna blir alt blåere og lysere før det forsvinner i disen
  vec3 ext=exp(-dd*dd*vec3(0.82,0.95,1.14));
  // Dis som ligger i dalene: tettest nede ved dalbunnen og langt unna, så fjellene står bak hverandre i lag
  float hz=exp(-max(p.y-uValley,0.0)/420.0)*(1.0-uMap), hf=(1.0-exp(-dl*0.000045*hz))*0.55;
  c=mix(c,fc*0.98+vec3(0.02,0.025,0.03),hf);
  return c*ext+fc*(1.0-ext); }
// Infokart: resten blir gråere, og fargelaget legges over med litt skygge fra terrengformen
vec3 infoMix(vec3 c, vec3 n, vec3 p){
  if(uInfo<0.001) return c;
  vec4 iv=texture2D(tInfo,(p.xz+4500.0)/9000.0);
  float gry=dot(c,vec3(0.3,0.55,0.15));
  c=mix(c,vec3(gry)*0.8+0.06,uInfo*0.7);
  float rel=0.7+0.3*max(dot(n,normalize(vec3(-0.5,0.8,-0.4))),0.0);
  return mix(c,iv.rgb*rel,iv.a*uInfo);
}
`;
const VS_WORLD = `varying vec3 vPos; varying vec3 vNrm; varying vec2 vUv;
void main(){ vec4 wp=modelMatrix*vec4(position,1.0); vPos=wp.xyz; vNrm=normal; vUv=uv; gl_Position=projectionMatrix*viewMatrix*wp; }`;

const GLSL_MICRO = `
// Mikrostruktur i snøen nær deg: korn og små ujevnheter i to størrelser (ca. 15 og 4 cm). Hver størrelse tones ut
// før den blir mindre enn et par piksler, så det ikke blir flimmer på avstand.
vec3 snowMicro(vec3 p){
  vec2 q1=p.xz*6.5, q2=p.xz*23.0; float w1=max(fwidth(q1.x),fwidth(q1.y)), w2=max(fwidth(q2.x),fwidth(q2.y));
  float f1=1.0-smoothstep(0.25,0.8,w1), f2=1.0-smoothstep(0.25,0.8,w2);
  float a=vnoise(q1), ax=vnoise(q1+vec2(0.15,0.0)), az=vnoise(q1+vec2(0.0,0.15));
  float b=vnoise(q2+7.3), bx=vnoise(q2+vec2(7.45,7.3)), bz=vnoise(q2+vec2(7.3,7.45));
  return vec3(a-ax,0.0,a-az)*1.1*f1+vec3(b-bx,0.0,b-bz)*0.8*f2;
}
`;
const TERRAIN_FS = GLSL_COMMON + GLSL_MICRO + `
varying vec3 vPos; varying vec3 vNrm; varying vec2 vUv;
uniform vec2 uNearC; uniform vec2 uNearC2; uniform float uNearR; uniform float uCanopyK; uniform float uCanopyAll;
void main(){
  vec3 n=normalize(vNrm); float h=vPos.y;
  vec2 wuv=(vPos.xz+4500.0)/9000.0;
  vec4 cv=texture2D(tCover,wuv);
  vec2 rd=texture2D(tRoads,wuv).rg;
  float cleared=texture2D(tMask,vUv).b;
  float forest=cv.r*(1.0-cleared), urban=cv.g, lake=cv.b*smoothstep(1.2,2.5,h), sparse=cv.a, steep=1.0-n.y;
  float big=fbm(vPos.xz*0.004);
  float snowAlt=smoothstep(uSnowLine-25.0,uSnowLine+25.0,h+(big-0.5)*120.0);
  // Berg: stup og bratte flater er bart fjell. Om vinteren dekker snøen nesten alt som ikke er bratt.
  // Høyt til fjells blåser snøen av de bratte sidene, så berget kommer fram tidligere der
  float alpH=smoothstep(uSnowLine+500.0,uSnowLine+1600.0,h);
  float rock=smoothstep(0.36-0.1*alpH,0.52-0.1*alpH,steep+(fbm2(vPos.xz*0.02)-0.5)*0.16+(vnoise(vPos.xz*0.035)-0.5)*0.12*alpH);
  rock=max(rock,sparse*smoothstep(0.17,0.34,steep)*smoothstep(0.5,0.7,fbm2(vPos.xz*0.03+7.0))*0.85*(1.0-0.82*snowAlt));
  vec3 snow=mix(vec3(0.77,0.81,0.87),vec3(0.89,0.905,0.93),fbm2(vPos.xz*0.03));
  // Snø i stor skala: vindpakkede felt og eldre, gråere snø i flekker, lysere der vinden har lagt opp nysnø
  float mac=fbm(vPos.xz*0.0016+3.0), mac2=vnoise(vPos.xz*0.011+1.3), mac3=vnoise(vPos.xz*0.045+7.7);
  snow*=0.91+0.11*mac+0.015*mac3;
  snow=mix(snow,snow*vec3(0.89,0.93,0.98),smoothstep(0.6,0.85,mac2)*0.6*(1.0-uFresh));
  float near=1.0-smoothstep(60.0,400.0,length(vPos-uCam));
  // Mønstre som er mindre enn noen piksler tones ut, ellers blir de bølgende striper på avstand
  vec2 wd=vec2(0.8,0.6); float phL=dot(vPos.xz,wd)*1.3, ripF=1.0-smoothstep(0.35,1.1,fwidth(phL));
  vec2 gq=vPos.xz*24.0; float gqw=max(fwidth(gq.x),fwidth(gq.y));
  if(near>0.0){
    snow*=1.0-near*(0.07*vnoise(vPos.xz*0.9)+0.04*vnoise(vPos.xz*4.1))*(1.0-0.6*uFresh);
    vec2 q=vPos.xz*0.8; float b0=vnoise(q), bx=vnoise(q+vec2(0.12,0.0)), bz=vnoise(q+vec2(0.0,0.12));
    n=normalize(n+near*vec3(b0-bx,0.0,b0-bz)*(0.55*(1.0-0.55*uFresh)+0.25*uWet));
    n=normalize(n+snowMicro(vPos)*0.7*(1.0-0.4*uFresh)*(1.0-smoothstep(8.0,32.0,length(vPos-uCam))));
    // Vindriller (skavler) på åpen snø over tregrensa
    float alp=(1.0-forest)*(1.0-urban)*(1.0-rock)*smoothstep(220.0,420.0,h)*near;
    if(alp>0.01){
      float ph=phL+vnoise(vPos.xz*0.07)*7.0+vnoise(vPos.xz*0.3)*1.5;
      // Skavlene ligger i felt der vinden har tatt, ikke over hele fjellet
      alp*=ripF*smoothstep(0.4,0.68,vnoise(vPos.xz*0.011+21.0));
      n=normalize(n+vec3(wd.x,0.0,wd.y)*cos(ph)*(0.08+0.17*uWindPack)*alp);
      snow*=1.0-(0.02+0.03*uWindPack)*(0.5+0.5*sin(ph))*alp;
    }
  }
  // Nysnø er kritthvit, våt snø gråere og mattere
  snow=mix(snow,vec3(0.90,0.92,0.95),uFresh*0.45);
  snow=mix(snow,snow*vec3(0.87,0.87,0.85),uWet*0.85);
  vec3 ground=mix(vec3(0.33,0.30,0.22),vec3(0.40,0.43,0.27),big);
  ground=mix(ground,vec3(0.47,0.45,0.40),sparse*0.6);
  // Sommer: lyng, gress og grått berg. Høst: rødbrun lyng og gule bjørker.
  float fine=vnoise(vPos.xz*0.06);
  vec3 gs=mix(vec3(0.22,0.34,0.13),vec3(0.36,0.46,0.20),big*0.7+fine*0.3); gs=mix(gs,vec3(0.47,0.47,0.40),sparse*0.65);
  vec3 gf=mix(vec3(0.34,0.17,0.1),vec3(0.46,0.32,0.17),big*0.6+fine*0.4); gf=mix(gf,gs,0.3*fine); gf=mix(gf,vec3(0.5,0.47,0.4),sparse*0.6);
  ground=mix(mix(ground,gs,uSummer),gf,uFall);
  vec3 col=mix(ground,snow,snowAlt);
  float tt=vnoise(vPos.xz*0.42);
  vec3 fc=mix(vec3(0.34,0.30,0.31),vec3(0.66,0.68,0.72),0.6*snowAlt+0.25*tt);
  vec3 leaf=mix(mix(vec3(0.13,0.25,0.09),vec3(0.2,0.33,0.12),tt),mix(vec3(0.72,0.5,0.12),vec3(0.82,0.62,0.18),tt),uFall);
  float leafy=max(uSummer,uFall)*(1.0-snowAlt);
  fc=mix(fc,leaf,leafy);
  col=mix(col,fc,forest*mix(0.16+0.24*smoothstep(0.3,0.85,tt),0.7+0.2*tt,leafy));
  // Utenfor ringen med fulle trær står det bare ett tre per rute. Der får skogbunnen fargen av tett skog sett på
  // avstand (trær og skyggene mellom dem), så skogen er like mørk innenfor og utenfor ringen.
  { float dn=min(distance(vPos.xz,uNearC),distance(vPos.xz,uNearC2)), farF=max(smoothstep(uNearR*0.8,uNearR,dn),uCanopyAll);
    vec3 can=mix(mix(vec3(0.27,0.32,0.40),vec3(0.40,0.45,0.52),0.5*tt),mix(vec3(0.10,0.17,0.08),vec3(0.6,0.42,0.12),uFall),leafy);
    col=mix(col,can,forest*farF*uCanopyK); }
  col=mix(col,mix(vec3(0.10,0.20,0.27),vec3(0.76,0.82,0.88),snowAlt),lake);
  col=mix(col,col*0.86+vec3(0.06),urban*mix(0.6,0.3,snowAlt));
  // Lagdelt berg: bånd langs høyden som bukter seg, sprekker på skrå, og snø som legger seg på hyllene
  vec2 sp3=vec2(vPos.x*0.71+vPos.z*0.71,vPos.y);
  float strata=0.5+0.5*sin(vPos.y*(0.36+0.32*fbm2(vPos.xz*0.004))+fbm2(vPos.xz*0.012)*9.0+vnoise(sp3*vec2(0.05,0.3))*2.6);
  // Lagene dempes med avstanden, ellers blir de et stripemønster langt unna
  float sf=1.0-smoothstep(250.0,1400.0,length(vPos-uCam));
  // Litt tilfeldighet i lagene, så de ikke blir jevne striper
  strata=mix(strata,vnoise(sp3*vec2(0.04,0.2)+5.0),0.45);
  strata=mix(0.55,strata,sf);
  float crack=smoothstep(0.64,0.82,vnoise(vec2((vPos.x-vPos.z)*0.21,vPos.y*0.045)))*sf;
  vec3 rc=mix(vec3(0.165,0.16,0.158),vec3(0.40,0.38,0.355),fbm2(sp3*vec2(0.06,0.12)+3.0));
  // Berget varierer: noen partier er rustbrune (jern), andre kalde og grå
  rc=mix(rc,rc*vec3(1.16,0.98,0.82),smoothstep(0.5,0.78,fbm2(sp3*vec2(0.018,0.03)+21.0)));
  rc*=(0.86+0.22*strata)*(1.0-0.32*crack);
  float ledge=smoothstep(0.5,0.85,strata*0.45+vnoise(sp3*vec2(0.09,0.45))*0.55+(1.0-smoothstep(0.4,0.6,steep))*0.55-0.25);
  // Noen stup har snø på hyllene, andre er nesten bare
  ledge*=smoothstep(0.25,0.6,fbm2(vPos.xz*0.008+11.0));
  ledge=mix(0.3*smoothstep(0.25,0.6,fbm2(vPos.xz*0.008+11.0)),ledge,sf);
  rc=mix(rc,snow*0.93,snowAlt*ledge*0.75);
  col=mix(col,rc,rock);
  vec3 asphalt=mix(vec3(0.27,0.28,0.30),vec3(0.66,0.68,0.71),snowAlt*0.55+0.15*vnoise(vPos.xz*0.7));
  col=mix(col,asphalt,clamp(rd.r*1.3,0.0,0.92));
  col=mix(col,col*0.84,clamp(rd.g*1.4,0.0,0.75));
  col=mix(col,vec3(0.86,0.89,0.93),cleared*snowAlt*0.5);
  float sn=snowAlt*(1.0-rock)*(1.0-forest*0.6)*(1.0-urban)*(1.0-lake*0.5);
  gSnow=snowAlt*(1.0-rock)*(1.0-urban);
  vec3 c=shade(col,n,vPos);
  vec3 vd=normalize(uCam-vPos);
  // Glans og lys kant når snøen sees på skrå
  float nh=max(dot(n,normalize(uSunDir+vd+vec3(0.0,1e-3,0.0))),0.0);
  c+=uSunCol*pow(nh,mix(22.0,80.0,uCrust))*(0.13+0.4*uCrust)*sn*gSV;
  c+=uSunCol*pow(nh,7.0)*0.12*uWet*sn*gSV;
  // Vindpakket snø og skare er blankere enn løs nysnø
  float sheen=(smoothstep(0.55,0.85,mac2)*(1.0-uFresh)*0.7+uCrust*0.6+uWindPack*0.4)*near;
  c+=uSunCol*pow(nh,36.0)*0.14*sheen*sn*gSV;
  c+=c*pow(1.0-max(dot(n,vd),0.0),3.0)*0.16*sn;
  // Glitter: små iskrystaller som blinker når kameraet beveger seg
  if(near>0.0){
    float gth=0.8-0.12*uFresh-0.12*uCrust+0.3*uWet;
    float gl=(glint(gq,vd,gth,0.2)*(1.0-smoothstep(0.2,0.6,gqw))+glint(gq*0.3,vd,gth+0.06,0.13)*(1.0-smoothstep(0.08,0.24,gqw))*0.8)*(1.0-0.8*uWet);
    vec2 fl=texture2D(tLight,(vPos.xz+4500.0)/9000.0).rg;
    c+=(uSunCol*3.0*gSV+vec3(1.0,0.95,0.85)*fl.x*uNight*0.9)*gl*sn*near;
  }
  if(uMap>0.001){
    float open=1.0-smoothstep(0.15,0.55,cv.r);
    vec3 mc=mix(vec3(1.0),mix(vec3(1.0,0.80,0.38),vec3(1.0,0.91,0.66),cv.a),open);
    mc=mix(mc,vec3(0.70,0.74,0.52),urban*0.85);
    mc=mix(mc,vec3(0.64,0.64,0.64),rock*0.55);
    mc=mix(mc,vec3(0.42,0.76,0.94),lake);
    float f=h/10.0, w=max(fwidth(f),1e-5);
    float line=1.0-smoothstep(w*0.5,w*1.5,abs(fract(f+0.5)-0.5));
    float f5=h/50.0, w5=max(fwidth(f5),1e-5);
    float idx=1.0-smoothstep(w5*0.8,w5*2.2,abs(fract(f5+0.5)-0.5));
    mc=mix(mc,vec3(0.80,0.40,0.10),clamp(line*0.75*(1.0-smoothstep(0.15,0.35,w))+idx,0.0,1.0)*(1.0-lake));
    mc=mix(mc,vec3(0.22,0.16,0.10),clamp(rd.r*1.6,0.0,1.0));
    mc=mix(mc,vec3(0.12),clamp(rd.g*1.6,0.0,0.85));
    mc*=0.84+0.16*(0.5+0.5*dot(n,normalize(vec3(-0.5,0.8,-0.4))));
    c=mix(c,mc,uMap);
  }
  // Skredterreng: skravert rødt der skred løsner, lyst rødt der de går
  float aShow=max(uAvalShow,uMap*0.8);
  if(aShow>0.001){
    float av=texture2D(tMask,vUv).a;
    float aRel=1.0-smoothstep(0.15,0.35,av), aRun=(1.0-smoothstep(0.6,0.85,av))*(1.0-aRel);
    float hatch=step(0.55,fract((vPos.x+vPos.z)*0.035));
    c=mix(c,mix(c,vec3(0.86,0.14,0.12),0.3+0.45*hatch),aRel*aShow);
    c=mix(c,vec3(0.98,0.62,0.45),aRun*aShow*0.32);
  }
  c=infoMix(c,n,vPos);
  gl_FragColor=vec4(fogit(c,vPos),1.0);
}`;

// Små ting på taket (piper, ventilasjonshus) er mindre enn en piksel langt unna og blir til svarte prikker som blinker.
// De krymper derfor inn mot midten sin før de blir så små, og er borte når de ikke lenger kan sees som noe annet.
const BLDG_VS = `attribute vec3 aCol; attribute vec3 aInfo; attribute vec4 aSeg; varying vec3 vPos; varying vec3 vNrm; varying vec3 vCol; varying vec3 vInfo; varying vec4 vSeg;
void main(){
  vec3 p=position; vec4 sg=aSeg;
  if(aSeg.w<-0.01){ float sz=-aSeg.w, d=length(cameraPosition-position); p.xz=mix(p.xz,aSeg.xy,smoothstep(sz*420.0,sz*850.0,d)); sg=vec4(0.0,0.0,aSeg.z,9.0); }
  vPos=p; vNrm=normal; vCol=aCol; vInfo=aInfo; vSeg=sg; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0); }`;
// aInfo: (meter langs omkretsen, høyde over grunnmur, 0 for tak eller 1 + vegghøyden). aSeg: (meter langs veggflaten, veggflatens lengde, type + 10 om flaten har inngangsdør, toppen av veggen)
const BLDG_FS = GLSL_COMMON + `
varying vec3 vPos; varying vec3 vNrm; varying vec3 vCol; varying vec3 vInfo; varying vec4 vSeg;
uniform float uHouseStyle; uniform float uXmas;
// Utjevnede mønstre: hvor stor del av pikselen som ligger i vinduet (eller bordet, hjørnet ...). Langt unna, når et
// vindu er mindre enn en piksel, blir det en jevn blanding i stedet for prikker som blinker når kameraet flytter seg.
float pInt(float x,float lo,float hi){ return floor(x)*(hi-lo)+clamp(fract(x)-lo,0.0,hi-lo); }
float fpulse(float x,float lo,float hi,float w){ w=max(w,1e-4); return clamp((pInt(x+0.5*w,lo,hi)-pInt(x-0.5*w,lo,hi))/w,0.0,1.0); }
float aStep(float a,float x,float w){ return clamp((x-a)/max(w,1e-4)+0.5,0.0,1.0); }
float band(float a,float b,float x,float w){ return aStep(a,x,w)*(1.0-aStep(b,x,w)); }
void main(){
  vec3 n=normalize(vNrm);
  float snowAlt=smoothstep(uSnowLine-25.0,uSnowLine+25.0,vPos.y+(fbm2(vPos.xz*0.004)-0.5)*120.0);
  vec3 col=vCol; float lit=0.0; vec3 xl=vec3(0.0);
  float dist=length(uCam-vPos), near=1.0-smoothstep(120.0,900.0,dist), close=1.0-smoothstep(40.0,300.0,dist);
  if(vInfo.z<0.5){
    // Takfarge etter fargen på veggene: svart, mørkegrått eller teglrødt. Snø legger seg på slake tak, og undersiden av takutstikket er mørk.
    float rk=fract(vCol.r*13.7+vCol.g*5.3+vCol.b*7.1);
    vec3 roof=rk<0.45?vec3(0.13,0.14,0.15):rk<0.75?vec3(0.27,0.28,0.29):vec3(0.42,0.17,0.12);
    // Alpint: trespon og skifer. Laft: grønne, røde og grå blikktak. Japan: mørke, slake tak.
    if(uHouseStyle>0.5&&uHouseStyle<1.5) roof=rk<0.5?vec3(0.25,0.17,0.11):rk<0.8?vec3(0.32,0.33,0.35):vec3(0.30,0.21,0.14);
    else if(uHouseStyle>1.5&&uHouseStyle<2.5) roof=rk<0.4?vec3(0.20,0.30,0.22):rk<0.7?vec3(0.42,0.14,0.11):vec3(0.24,0.25,0.27);
    else if(uHouseStyle>2.5) roof=rk<0.6?vec3(0.17,0.18,0.2):vec3(0.30,0.34,0.38);
    // Struktur i taket bare der den er større enn pikslene
    vec2 rq=vPos.xz*1.7; float rf=1.0-smoothstep(0.25,0.7,max(fwidth(rq.x),fwidth(rq.y)));
    roof*=0.9+0.2*vnoise(rq)*near*rf+0.1*(1.0-rf*near);
    if(vSeg.z>0.5) roof=vec3(0.2,0.21,0.22)*(0.85+0.3*mix(0.5,vnoise(vPos.xz*0.9),rf));
    col=gl_FrontFacing?mix(roof,vec3(0.92,0.94,0.97),snowAlt*smoothstep(0.42,0.66,abs(n.y))*(0.85+0.15*vnoise(vPos.xz*0.8))):roof*0.45;
  } else {
    float wh=vInfo.z-1.0, h=vInfo.y, ul=vSeg.x, sl=vSeg.y, door=step(9.5,vSeg.z), kind=vSeg.z-10.0*door, top=vSeg.w;
    float fh=fwidth(h), fu=fwidth(ul); xl=vec3(0.0);
    float sty=uHouseStyle, alp=step(0.5,sty)*step(sty,1.5), logS=step(1.5,sty)*step(sty,2.5), jap=step(2.5,sty), nor=step(sty,0.5);
    if(kind>6.5&&kind<7.5){
      // Balkong på alpehytta: mørke sprosser med glipper, håndlist, blomster om sommeren og snø på lista om vinteren
      vec3 bw=vec3(0.30,0.19,0.11);
      col=mix(vec3(0.05,0.04,0.03),bw,fpulse(ul/0.19,0.0,0.6,fu/0.19));
      col=mix(col,bw*0.75,aStep(0.86,h,fh));
      float fl=aStep(0.97,h,fh), fi=floor(ul/0.13);
      vec3 fc=fract(fi*0.37)<0.5?vec3(0.78,0.12,0.18):fract(fi*0.37)<0.8?vec3(0.9,0.36,0.6):vec3(0.95,0.93,0.9);
      col=mix(col,mix(vec3(0.92,0.94,0.97),mix(vec3(0.2,0.36,0.14),fc,fpulse(ul/0.13,0.15,0.75,fu/0.13)),uSummer),fl);
      vec3 c=shade(col,n,vPos);
      if(uXmas>0.5){ float bulb=fpulse(ul/0.4,0.0,0.3,fu/0.4)*band(0.88,0.97,h,fh); c+=bulb*(0.4+1.6*uNight)*mix(vec3(1.0,0.75,0.4),vec3(1.0,0.25,0.2),step(0.5,fract(floor(ul/0.4)*0.5))); }
      gl_FragColor=vec4(fogit(c,vPos),1.0); return;
    }
    float wood=step(kind,1.5), big=step(1.5,kind)*step(kind,2.5), brick=big*step(vCol.g*1.35,vCol.r);
    // Kledning: liggende bord på trehus, teglrader på murgårder og plateskjøter på betong. Tones ut når bordene blir
    // tynnere enn pikslene, og erstattes av den samme mørkningen i snitt.
    if(wood>0.5&&alp>0.5){
      // Alpehytte: hvit mur i første etasje, tømmer over
      float k=1.0-smoothstep(0.25,0.6,fh*3.3), lb=fract(h*3.3);
      vec3 logc=mix(vec3(0.33,0.2,0.11),vec3(0.5,0.32,0.17),fract(vCol.r*7.3+vCol.b*3.1));
      vec3 lg=logc*(0.8+0.2*mix(0.55,smoothstep(0.0,0.35,lb)*(1.0-smoothstep(0.8,1.0,lb)),k));
      col=mix(lg,vec3(0.93,0.91,0.86)*(0.96+0.04*vnoise(vPos.xz*2.0+h*3.0)),1.0-aStep(2.85,h,fh));
    }
    else if(wood>0.5&&logS>0.5){
      // Laft: runde stokker med lyse fuger
      float k=1.0-smoothstep(0.25,0.6,fh*3.0), lb=fract(h*3.0);
      vec3 logc=mix(vec3(0.42,0.28,0.17),vec3(0.47,0.43,0.39),step(0.6,fract(vCol.g*9.1)));
      col=logc*(0.78+0.22*mix(0.6,sin(lb*3.14159),k))+vec3(0.12)*k*near*(1.0-smoothstep(0.0,0.07,lb));
    }
    else if(wood>0.5&&jap>0.5){
      // Moderne: stående lekter, mørke eller lyse
      col=mix(vec3(0.17,0.18,0.19),vec3(0.8,0.79,0.76),step(0.55,fract(vCol.r*5.7)));
      col*=1.0-0.14*near*fpulse(ul/0.14,0.0,0.18,fu/0.14);
    }
    else if(wood>0.5){ float k=1.0-smoothstep(0.25,0.6,fh*5.0); col*=1.0-0.1*near*mix(0.3,smoothstep(0.72,0.95,fract(h*5.0)),k); }
    else if(brick>0.5){ float k=1.0-smoothstep(0.25,0.6,fh*3.4); col*=1.0-0.14*close*mix(0.25,smoothstep(0.78,0.95,fract(h*3.4)),k); }
    else col*=1.0-0.07*near*(fpulse(h/3.0,0.975,1.0,fh/3.0)+fpulse(ul/3.0,0.985,1.0,fu/3.0));
    // Sokkel nederst og hvite hjørnebord på trehus
    col=mix(col,vec3(0.36,0.37,0.38),1.0-smoothstep(0.35,0.5,h));
    float corner=wood*nor*step(0.5,sl)*clamp(1.0-aStep(0.18,ul,fu)+aStep(sl-0.18,ul,fu),0.0,1.0);
    col=mix(col,vec3(0.93,0.93,0.9),corner*0.9*aStep(0.5,h,fh));
    // Beslag på toppen av brystningen rundt flate tak
    col=mix(col,vec3(0.22,0.23,0.24),aStep(top-0.16,h,fh)*step(wh+0.3,top));
    // Vinduene: så mange som får plass, midt på hver veggflate. Store næringsbygg har butikkvinduer i første etasje.
    float nw=floor(sl/2.7), sp=sl/max(nw,1.0);
    vec2 g=vec2(ul/sp,(h-0.8)/3.0), f=fract(g), id=floor(g), fw=vec2(fu/sp,fh/3.0);
    // far: 0 når et vindu er flere piksler stort, 1 når det er mindre enn rundt to. Da brukes snittverdier.
    float fwm=max(fw.x,fw.y), far=smoothstep(0.22,0.55,fwm);
    float ground=1.0-aStep(1.0,g.y,fw.y), shop=big*step(9.0,wh)*ground;
    float inside=aStep(0.0,g.y,fw.y)*aStep(h,wh-0.9,fh)*step(0.5,nw)*(1.0-corner)*(1.0-step(0.5,kind)*step(kind,1.5)*(1.0-step(4.5,wh)));
    vec2 lo=mix(vec2(0.29,0.31),vec2(0.07,0.1),shop), hi=mix(vec2(0.71,0.77),vec2(0.93,0.88),shop);
    // Japanske og moderne hus har store vinduer
    lo=mix(lo,vec2(0.13,0.18),jap*wood); hi=mix(hi,vec2(0.87,0.86),jap*wood);
    float mid=step(abs(id.x-floor(nw*0.5)),0.1)*door, dcell=mid*ground*(1.0-far);
    float frame=fpulse(g.x,lo.x-0.05,hi.x+0.05,fw.x)*fpulse(g.y,lo.y-0.05,hi.y+0.05,fw.y)*inside*(1.0-dcell);
    float win=fpulse(g.x,lo.x,hi.x,fw.x)*fpulse(g.y,lo.y,hi.y,fw.y)*inside*(1.0-dcell);
    // Inngangsdør midt på langveggen til småhus, garasjeport på uthus
    float gar=step(0.5,kind)*step(kind,1.5);
    vec2 dl=mix(vec2(0.33,0.45),vec2(0.12,0.4),gar), dh=mix(vec2(0.67,2.5),vec2(0.88,2.4),gar);
    float dfr=mid*band(dl.x-0.04,dh.x+0.04,f.x,fw.x)*band(dl.y-0.08,dh.y+0.1,h,fh)*step(0.5,nw)*(1.0-far);
    float dr=mid*band(dl.x,dh.x,f.x,fw.x)*band(dl.y,dh.y,h,fh)*step(0.5,nw)*(1.0-far);
    vec3 dcol=gar>0.5?vec3(0.82,0.82,0.8)*(1.0-0.12*close*step(0.85,fract(h*2.2))):mix(vec3(0.24,0.17,0.12),vec3(0.5,0.13,0.1),step(0.5,fract(vCol.r*7.0+vCol.b*3.0)));
    col=mix(col,vec3(0.94,0.94,0.92),dfr*0.9);
    col=mix(col,dcol,dr);
    // Vinduene speiler himmelen. Sprossene deler dem i fire, og noen har gardiner. Langt unna: snittet av rutene.
    float spr=near*(1.0-shop)*(1.0-smoothstep(0.012,0.03,fwm))*(band(0.488,0.512,f.x,fw.x)+band(0.528,0.552,f.y,fw.y));
    float gv=mix(fract(id.x*0.37+id.y*0.61),0.5,far);
    vec3 glass=mix(vec3(0.1,0.13,0.17),uSkyCol*0.55+vec3(0.04,0.05,0.06),0.35+0.4*gv);
    col=mix(col,mix(vec3(0.94,0.94,0.92),vec3(0.16,0.17,0.18),shop),max(frame-win,0.0)*0.9*near);
    // Alpehytter: skodder på sidene av vinduene og blomsterkasser under (granbar og snø om vinteren)
    if(alp*wood>0.5){
      float shm=(band(lo.x-0.21,lo.x-0.03,f.x,fw.x)+band(hi.x+0.03,hi.x+0.21,f.x,fw.x))*band(lo.y,hi.y,f.y,fw.y)*inside*(1.0-far);
      vec3 shc=fract(vCol.g*11.3)<0.4?vec3(0.17,0.33,0.2):fract(vCol.g*11.3)<0.75?vec3(0.48,0.13,0.11):vec3(0.36,0.24,0.14);
      col=mix(col,shc*(0.85+0.15*fpulse(g.y*9.0,0.0,0.7,fw.y*9.0)),shm);
      float fb=band(lo.y-0.12,lo.y-0.02,f.y,fw.y)*band(lo.x-0.05,hi.x+0.05,f.x,fw.x)*inside;
      float ft=band(lo.y-0.03,lo.y+0.05,f.y,fw.y)*band(lo.x-0.03,hi.x+0.03,f.x,fw.x)*inside;
      float fi2=floor(f.x*14.0+id.x*3.0);
      vec3 flc=mix(vec3(0.2,0.35,0.15),fract(fi2*0.41)<0.5?vec3(0.8,0.12,0.18):vec3(0.92,0.4,0.62),fpulse(f.x*14.0,0.2,0.8,fw.x*14.0)*(1.0-far));
      col=mix(col,vec3(0.28,0.18,0.1),fb);
      col=mix(col,mix(mix(vec3(0.18,0.27,0.17),vec3(0.92,0.94,0.97),0.6),flc,uSummer),ft*(1.0-win*0.0));
    }
    col=mix(col,glass,win);
    col=mix(col,vec3(0.94,0.94,0.92),win*clamp(spr,0.0,1.0)*0.9);
    // Lys i vinduene om kvelden: hvert vindu for seg nær deg, en jevn glød langt unna (ikke blinkende enkeltpunkter)
    float thr=0.45-shop*0.4, one=step(thr,hash(id+vec2(floor(vInfo.x/200.0)*17.0,3.0)));
    lit=win*mix(one,1.0-thr,far);
    // Julen: lyslenker under takskjegget og adventsstjerner i noen av vinduene
    if(uXmas>0.5&&wood>0.5){
      float bulb=fpulse(ul/0.42,0.0,0.3,fu/0.42)*band(wh-0.32,wh-0.16,h,fh), bi=floor(ul/0.42);
      vec3 bc=fract(bi*0.31)<0.25?vec3(1.0,0.2,0.18):fract(bi*0.31)<0.5?vec3(0.25,0.9,0.35):fract(bi*0.31)<0.75?vec3(1.0,0.8,0.25):vec3(0.35,0.55,1.0);
      xl=bulb*bc*mix(1.0,0.55,far)*(nor>0.5||alp>0.5?1.0:0.5);
      vec2 wc=(f-vec2((lo.x+hi.x)*0.5,(lo.y+hi.y)*0.52))/vec2(hi.x-lo.x,(hi.y-lo.y)*0.62);
      float rr=length(wc), an=atan(wc.y,wc.x), star=1.0-smoothstep(0.0,max(0.03,fwm*4.0),rr-(0.12+0.07*cos(an*6.0)));
      float hasStar=step(0.62,hash(id+vec2(5.0,floor(vInfo.x/200.0))))*win*(1.0-far)*nor;
      xl+=vec3(1.0,0.85,0.55)*star*hasStar*1.4;
    }
  }
  vec3 c=shade(col,n,vPos)+vec3(1.0,0.76,0.42)*lit*uNight*1.15+xl*(0.45+1.5*uNight);
  c=mix(c,vec3(0.07),uMap*0.95);
  gl_FragColor=vec4(fogit(c,vPos),1.0);
}`;

const PISTE_FS = GLSL_COMMON + GLSL_MICRO + `
varying vec3 vPos; varying vec3 vNrm; varying vec2 vUv;
uniform vec3 uColor; uniform float uSel; uniform float uOpen; uniform float uPreview; uniform float uWidth; uniform float uMogul;
uniform float uWear; uniform float uIce; uniform float uSlush; uniform float uFreshP; uniform float uDirt; uniform float uXC;
void main(){
  vec3 n=normalize(vNrm);
  float dist=length(vPos-uCam), near=1.0-smoothstep(40.0,380.0,dist), far=smoothstep(250.0,1800.0,dist);
  float e=abs(vUv.x-0.5), ac=vUv.x*uWidth, al=vUv.y*uWidth;
  // Preppemaskinens spor (ca. 4,6 m brede) og kordfløyel langs løypa
  float lane=hash(vec2(floor(ac/4.6),floor(al/60.0)));
  // Ekte kordfløyel er riller på noen centimeter. De synes bare nær deg, og tones ut før de blir mindre enn et par piksler,
  // ellers blir de brede striper og bølgemønstre på avstand. Lenger ut er det bare et svakt skjær mellom preppesporene.
  float pc=ac*110.0, cF=(1.0-smoothstep(0.5,1.5,fwidth(pc)))*(1.0-smoothstep(4.0,45.0,dist));
  float pm=ac*26.0, mF=(1.0-smoothstep(0.4,1.2,fwidth(pm)))*(1.0-smoothstep(20.0,150.0,dist));
  float groom=(1.0-uWear)*(1.0-uFreshP)*(1.0-uBuild);
  vec3 snow=vec3(0.89,0.905,0.93)*(0.965+0.035*lane);
  snow*=1.0+groom*(sin(pc)*0.05*cF+sin(pm)*0.008*mF);
  snow*=1.0-0.06*near*groom*smoothstep(0.955,0.99,fract(ac/4.6))*(1.0-smoothstep(0.012,0.035,fwidth(ac/4.6)));
  vec2 gq=vPos.xz*24.0; float gqw=max(fwidth(gq.x),fwidth(gq.y));
  // Korn i den preppede snøen nær deg (mindre der det er nysnø, som er jevnere)
  n=normalize(n+snowMicro(vPos)*(0.45+0.35*uWear)*(1.0-0.5*uFreshP)*(1.0-smoothstep(6.0,28.0,dist)));
  // Oppkjørt: skispor og skrapemerker på langs
  if(near>0.0&&uWear>0.05){
    float tr=vnoise(vec2(ac*2.6,al*0.04))*vnoise(vec2(ac*5.3+3.0,al*0.09));
    snow*=1.0-uWear*0.07*smoothstep(0.12,0.4,tr)*near;
    n=normalize(n+vec3(vnoise(vec2(ac*1.7,al*0.3))-0.5,0.0,0.0)*uWear*0.2*near);
  }
  if(uMogul>0.01 && near>0.0){
    float m1=sin(ac*0.95+sin(al*0.1)*2.0)*sin(al*0.8), m2=cos(ac*0.95+sin(al*0.1)*2.0)*cos(al*0.8);
    n=normalize(n+vec3(m1,0.0,m2)*0.32*near*uMogul);
    snow*=1.0-0.03*uMogul+0.03*m1*uMogul;
  }
  // Nysnø i løypa, våt slaps og blank is
  snow=mix(snow,vec3(0.90,0.92,0.95),uFreshP*0.6);
  if(uSlush>0.0){ float cl=vnoise(vec2(ac,al)*0.9); snow=mix(snow,vec3(0.80,0.80,0.76)*(0.92+0.1*cl),uSlush*0.8); n=normalize(n+vec3(cl-0.5,0.0,vnoise(vec2(ac,al)*1.3)-0.5)*0.3*uSlush*near); }
  // Langrennsløype: to klassiske spor til venstre og skøytebane ved siden av
  if(uXC>0.5&&near>0.0){
    float tr=(1.0-smoothstep(0.0,0.07,abs(ac-0.95)))+(1.0-smoothstep(0.0,0.07,abs(ac-1.2)))+(1.0-smoothstep(0.0,0.07,abs(ac-3.75)))+(1.0-smoothstep(0.0,0.07,abs(ac-4.0)));
    snow=mix(snow,snow*0.8,clamp(tr,0.0,1.0)*near);
    float hb=step(0.5,fract((al*0.7+abs(ac-2.45)*0.9)))*step(abs(ac-2.45),0.9);
    snow*=1.0-0.025*hb*near*(1.0-uWear);
  }
  // Grussti for sykkel: brun jord med steiner og røtter
  if(uDirt>0.5){ float dn=vnoise(vec2(ac,al)*0.8), st=step(0.8,vnoise(vec2(ac,al)*2.3)); snow=mix(mix(vec3(0.36,0.27,0.18),vec3(0.5,0.4,0.27),dn),vec3(0.55,0.55,0.52),st*0.7); n=normalize(n+vec3(dn-0.5,0.0,vnoise(vec2(al,ac)*0.9)-0.5)*0.3*near); }
  float icep=uIce*smoothstep(0.5,0.72,vnoise(vec2(ac*0.18,al*0.05))+uIce*0.22);
  snow=mix(snow,vec3(0.72,0.79,0.86),icep*0.8);
  vec3 col=mix(snow,uColor,max(far*0.68,uBuild*0.3));
  // Kanten: en farget stripe som synes på avstand og i byggemodus, og en preppekant med litt skygge nær deg
  col=mix(col,uColor,smoothstep(mix(0.43,0.4,uBuild),mix(0.465,0.44,uBuild),e)*(0.45+0.55*max(far,uBuild)));
  col*=1.0-0.13*near*smoothstep(0.405,0.425,e)*(1.0-smoothstep(0.425,0.445,e));
  gSnow=(1.0-uDirt)*(1.0-uBuild*0.5);
  vec3 c=shade(col,n,vPos);
  vec3 vd=normalize(uCam-vPos), hv=normalize(uSunDir+vd+vec3(0.0,1e-3,0.0));
  // Glans: noen felt er vindpolerte og blanke, andre (nysnø) matte
  float shine=mix(0.45,1.7,smoothstep(0.45,0.8,vnoise(vPos.xz*0.06+3.1)))*(1.0-0.6*uFreshP);
  c+=uSunCol*pow(max(dot(n,hv),0.0),mix(48.0,150.0,icep))*(0.22*shine+icep*1.3+uSlush*0.15)*near*gSV;
  c+=uSkyCol*icep*0.16*near;
  // Glitter i preppet snø (ikke på is, slaps eller grus)
  if(near>0.0){ float gl=glint(gq,vd,0.84,0.2)*(1.0-smoothstep(0.2,0.6,gqw))+glint(gq*0.3,vd,0.88,0.13)*(1.0-smoothstep(0.08,0.24,gqw))*0.8;
    c+=uSunCol*2.6*gSV*gl*near*gSnow*(1.0-icep)*(1.0-uSlush)*(1.0-uBuild); }
  vec3 over=vec3(0.66,0.14,0.49);
  vec3 mc=mix(vec3(1.0),uColor,0.6+0.4*smoothstep(0.4,0.47,e));
  c=mix(c,mc,uMap);
  c=mix(c,vec3(dot(c,vec3(0.33))),(1.0-uOpen)*0.55);
  c=mix(c,over,uPreview*0.6);
  c=mix(c,over,uSel*(0.35+0.15*sin(uTime*5.0)));
  if(uPreview<0.5) c=infoMix(c,n,vPos);
  float a=1.0-smoothstep(mix(0.34,0.44,far),0.5,e);
  gl_FragColor=vec4(fogit(c,vPos),a);
}`;

const WATER_FS = GLSL_COMMON + `
varying vec3 vPos; varying vec3 vNrm; varying vec2 vUv;
void main(){
  vec3 v=normalize(uCam-vPos);
  float dist=length(uCam-vPos), fade=1.0-smoothstep(250.0,2600.0,dist);
  // Bølger i tre størrelser. De små dempes på avstand, ellers glitrer og blinker havet.
  vec2 q=vPos.xz;
  // Bølgerekker i vindretningen, brutt opp av støy, pluss krusninger nær kameraet
  vec2 d1=vec2(0.8,0.6), d2=vec2(-0.45,0.89), d3=vec2(0.97,-0.24);
  float p1=dot(q,d1)*0.21+uTime*1.05+vnoise(q*0.018)*5.0, p2=dot(q,d2)*0.34+uTime*1.4+vnoise(q*0.04+3.0)*4.0, p3=dot(q,d3)*0.9+uTime*2.3+vnoise(q*0.11)*3.0;
  vec2 sl=d1*cos(p1)*0.045+d2*cos(p2)*0.035*fade+d3*cos(p3)*0.022*fade*fade;
  sl+=(vec2(vnoise(q*0.05+uTime*0.03),vnoise(q*0.05-uTime*0.02+7.0))-0.5)*0.05;
  vec3 nn=normalize(vec3(sl.x,1.0,sl.y));
  float fres=0.04+0.96*pow(1.0-max(dot(v,nn),0.0),5.0);
  // Avstand til land: grunt, grønnere vann og skum langs fjæra
  vec2 wuv=(vPos.xz+4500.0)/9000.0; float inMapW=step(0.0,wuv.x)*step(wuv.x,1.0)*step(0.0,wuv.y)*step(wuv.y,1.0);
  float sd=mix(400.0,texture2D(tShore,wuv).r*255.0/8.0*14.08,inMapW);
  vec3 deep=vec3(0.015,0.06,0.085)+uSkyCol*0.10, shallow=vec3(0.05,0.17,0.18)+uSkyCol*0.12;
  vec3 c=mix(deep,shallow,(1.0-smoothstep(6.0,110.0,sd))*0.75);
  vec3 rf=reflect(-v,nn), sky=mix(uFogCol,uSkyCol*1.05,smoothstep(0.0,0.35,rf.y));
  c=mix(c,sky*0.95,fres*0.85);
  c+=uSunCol*pow(max(dot(rf,uSunDir),0.0),mix(60.0,220.0,fade))*mix(0.6,1.6,fade)*terrShadow(vPos);
  float foam=(1.0-smoothstep(1.0,16.0,sd+(vnoise(q*0.25+uTime*0.15)-0.5)*14.0))*(0.55+0.45*sin(uTime*1.3+sd*0.6))*inMapW;
  c=mix(c,vec3(0.88,0.92,0.95)*(0.6+0.4*uSunCol.r),foam*0.75);
  c+=vec3(1.0,0.7,0.4)*uNight*0.06*step(0.97,hash(floor(vPos.xz/6.0+vec2(0.0,uTime*0.2))))*(1.0-smoothstep(0.0,1500.0,abs(vPos.x+3500.0)));
  c=mix(c,vec3(0.56,0.80,0.93),uMap);
  gl_FragColor=vec4(fogit(c,vPos),1.0);
}`;

const SKY_VS = `varying vec3 vDir; void main(){ vDir=position; vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position=p.xyww; }`;
const SKY_FS = GLSL_COMMON + `
uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uGlow; uniform float uAurora; uniform float uStars; uniform float uFakeM;
varying vec3 vDir;
void main(){
  vec3 d=normalize(vDir); float el=d.y;
  vec3 sd2=normalize(vec3(uSunDir.x,0.0,uSunDir.z)+vec3(1e-4));
  float al=max(dot(normalize(vec3(d.x,0.0,d.z)+vec3(1e-4)),sd2),0.0);
  vec3 c=mix(uHor,uTop,pow(clamp(el,0.0,1.0),0.55));
  c+=uGlow*pow(al,5.0)*exp(-max(el,0.0)*6.0)*0.9;
  float sdot=max(dot(d,uSunDir),0.0), occ=0.0;
  // Skyene: store, tunge skyer som lyses opp fra sola, mørke undersider og en lys kant mot sola
  if(uCloud>0.01&&el>-0.01){
    float t=(uCloudH-uCam.y)/max(el,0.022); vec2 xz=uCam.xz+d.xz*t;
    float dn=cloudN((xz+uCloudOff)*0.00034,5), cov=cloudCov(dn);
    vec2 so=normalize(uSunDir.xz+vec2(1e-4))*360.0;
    float dl=cloudN((xz+so+uCloudOff)*0.00034,4);
    float lit=clamp(0.55+(dn-dl)*5.0,0.0,1.0)*smoothstep(-0.06,0.05,uSunDir.y);
    vec3 shC=mix(uFogCol*0.5,uSkyCol*0.42,0.4)*(0.8+0.35*dn), liC=uSunCol*1.0+uSkyCol*0.3;
    vec3 cc=mix(shC,liC,lit*(0.35+0.65*smoothstep(0.2,0.8,cov)));
    cc+=uSunCol*pow(sdot,7.0)*(1.0-cov)*0.9;
    cov*=smoothstep(-0.01,0.08,el)*(1.0-smoothstep(28000.0,70000.0,t)*0.85);
    c=mix(c,cc,cov); occ=cov;
  }
  c+=uSunCol*(pow(sdot,1800.0)*6.0*(1.0-occ)+pow(sdot,30.0)*0.2*(1.0-0.6*occ))*step(-0.03,uSunDir.y);
  // Solstråler: når sola står i kanten av en sky, stråler lyset ut gjennom hullene
  if(uCloud>0.01&&uSunDir.y>0.0){
    float ts=(uCloudH-uCam.y)/max(uSunDir.y,0.05); float oc=cloudCov(cloudN((uCam.xz+uSunDir.xz*ts+uCloudOff)*0.00034,4));
    vec3 r1=normalize(cross(uSunDir,vec3(0.0,1.0,0.0))+vec3(1e-4)), r2=cross(r1,uSunDir);
    float ang=atan(dot(d,r2),dot(d,r1)), ray=smoothstep(0.42,0.78,vnoise(vec2(ang*7.0,uTime*0.02)));
    c+=uSunCol*ray*pow(sdot,5.0)*0.35*oc*(1.0-oc*0.6)*(1.0-occ*0.7);
  }
  if(uStars>0.01){
    vec2 sp=vec2(atan(d.z,d.x)*110.0,asin(clamp(el,-1.0,1.0))*110.0);
    float hs=hash(floor(sp)); vec2 f=fract(sp)-0.5;
    c+=vec3(step(0.982,hs)*(1.0-smoothstep(0.0,0.28,length(f)))*(0.6+0.4*sin(uTime*1.7+hs*60.0)))*uStars*smoothstep(0.02,0.2,el);
  }
  if(uAurora>0.01 && el>0.0){
    // Nordlys som gardiner: en skarp, lysegrønn nederkant som bølger seg over himmelen, loddrette stråler som
    // tones ut oppover, og rosa og lilla i toppen. Gardinene flytter og flimrer sakte.
    float az=atan(d.z,d.x); vec3 ac=vec3(0.0);
    for(int k=0;k<3;k++){
      float fk=float(k);
      float e0=0.1+0.07*fk+0.07*sin(az*2.0+fk*1.7+uTime*0.025)+0.03*sin(az*5.3-uTime*0.04+fk*3.1);
      float span=smoothstep(0.15,0.75,0.5+0.5*sin(az*1.3+fk*2.4+0.6+uTime*0.01));
      float rays=0.35+0.65*vnoise(vec2(az*70.0+fk*7.0,uTime*0.35))*(0.55+0.45*vnoise(vec2(az*14.0,uTime*0.12+fk)));
      float hh=el-e0, lower=smoothstep(-0.014,0.003,hh), up=exp(-max(hh,0.0)/(0.06+0.05*vnoise(vec2(az*3.0,fk*5.0+uTime*0.02))));
      ac+=lower*up*rays*span*mix(vec3(0.12,1.0,0.45),vec3(0.8,0.22,0.78),smoothstep(0.03,0.2,hh))*(1.0-0.25*fk);
    }
    c+=ac*uAurora*0.7*smoothstep(0.0,0.06,el);
  }
  vec2 cs=vec2(atan(d.z,d.x));
  vec2 q=vec2(cos(cs.x),sin(cs.x));
  float mh=0.010+0.03*vnoise(q*4.0+2.0)+0.022*vnoise(q*11.0+7.0)+0.02*smoothstep(0.2,0.9,q.x);
  if(el<mh&&uFakeM>0.5){ float cap=smoothstep(mh-0.015,mh,el); c=mix(c,mix(uFogCol*0.72,uFogCol*1.08+0.02,cap*0.7),0.92); }
  if(el<0.0) c=uFogCol;
  gl_FragColor=vec4(c,1.0);
}`;

const SKY_KEYS = [
  [-18, [0.006, 0.012, 0.035], [0.02, 0.035, 0.07], [0, 0, 0]],
  [-12, [0.012, 0.025, 0.07], [0.05, 0.08, 0.16], [0.04, 0.05, 0.12]],
  [-7, [0.05, 0.10, 0.24], [0.22, 0.26, 0.42], [0.45, 0.30, 0.40]],
  [-3, [0.12, 0.22, 0.46], [0.55, 0.50, 0.60], [0.95, 0.50, 0.35]],
  [1, [0.20, 0.36, 0.66], [0.80, 0.70, 0.66], [1.0, 0.55, 0.30]],
  [6, [0.24, 0.44, 0.78], [0.78, 0.80, 0.84], [0.9, 0.65, 0.4]],
  [20, [0.22, 0.46, 0.85], [0.72, 0.83, 0.94], [0.6, 0.55, 0.4]],
];
function skyAt(el) {
  let a = SKY_KEYS[0], b = SKY_KEYS[SKY_KEYS.length - 1];
  if (el <= a[0]) b = a; else if (el >= b[0]) a = b;
  else for (let i = 0; i < SKY_KEYS.length - 1; i++) if (el >= SKY_KEYS[i][0] && el < SKY_KEYS[i + 1][0]) { a = SKY_KEYS[i]; b = SKY_KEYS[i + 1]; break; }
  const t = a === b ? 0 : (el - a[0]) / (b[0] - a[0]);
  const mix3 = (p, q) => p.map((v, i) => lerp(v, q[i], t));
  return { top: mix3(a[1], b[1]), hor: mix3(a[2], b[2]), glow: mix3(a[3], b[3]) };
}

const MAT = {};
function initRenderer() {
  canvas = document.getElementById('c');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.autoClear = true;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(50, 1, 2, 150000);
  hemi = new THREE.HemisphereLight(0xffffff, 0x404040, 0.6); scene.add(hemi);
  sunLight = new THREE.DirectionalLight(0xffffff, 1); scene.add(sunLight, sunLight.target);
  scene.fog = new THREE.FogExp2(0x000000, 0.0001);
  MAT.roof = new THREE.MeshLambertMaterial({ color: 0xEEF3F6 });
  MAT.wood = new THREE.MeshLambertMaterial({ color: 0x6B4A33 });
  MAT.metal = new THREE.MeshLambertMaterial({ color: 0x59636B });
  MAT.dark = new THREE.MeshLambertMaterial({ color: 0x2A3238 });
  MAT.glass = new THREE.MeshLambertMaterial({ color: 0x9FC4D8, emissive: 0x33240F });
  MAT.white = new THREE.MeshLambertMaterial({ color: 0xF4F6F8 });
  MAT.cable = new THREE.LineBasicMaterial({ color: 0x1B2228 });
  MAT.over = new THREE.MeshBasicMaterial({ color: 0xA8237E, transparent: true, opacity: 0.85, depthTest: false });
  MAT.overLine = new THREE.LineBasicMaterial({ color: 0xC2459A, depthTest: false, transparent: true });
  MAT.bad = new THREE.MeshBasicMaterial({ color: 0xD12A2F, transparent: true, opacity: 0.85, depthTest: false });
  previewGroup = new THREE.Group(); previewGroup.renderOrder = 10; scene.add(previewGroup);
  resize(); window.addEventListener('resize', resize);
}
function resize() {
  const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}

let regionGroup = null, shoreTex = null;
// Avstand fra hver havrute til nærmeste land, i ruter (inntil 31), lagret ×8 i en tekstur for havshaderen
function shoreTexture() {
  if (shoreTex) shoreTex.dispose();
  const d = new Uint8Array(N * N).fill(255), q = [];
  for (let k = 0; k < N * N; k++) if (HM[k] >= 0.6) { d[k] = 0; q.push(k); }
  for (let h = 0; h < q.length; h++) {
    const k = q[h], i = Math.floor(k / N), j = k % N, nd = d[k] + 8;
    if (nd > 248) continue;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue; const m = ii * N + jj; if (d[m] > nd) { d[m] = nd; q.push(m); } }
  }
  const px = new Uint8Array(N * N * 4); for (let k = 0; k < N * N; k++) px[k * 4] = d[k];
  shoreTex = new THREE.DataTexture(px, N, N, THREE.RGBAFormat); shoreTex.magFilter = shoreTex.minFilter = THREE.LinearFilter; shoreTex.needsUpdate = true;
  return shoreTex;
}
const seabed = h => h < 0.6 ? h - clamp(2 + (0.6 - h) * 12, 0, 30) : h;
// Alt som hører til ett kart (terreng, teksturer, hus, bruer) ligger i regionGroup og bygges på nytt ved kartbytte
function buildTerrain() {
  if (regionGroup) {
    scene.remove(regionGroup);
    regionGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map) o.material.map.dispose(); });
    for (const t of [maskTex, coverTex, roadsTex, lightTex]) if (t) t.dispose();
  }
  regionGroup = new THREE.Group(); scene.add(regionGroup);
  // Skylaget litt over de høyeste toppene, og dalbunnen (det laveste tiendedelen av kartet) for disen
  { const hs = []; for (let k = 0; k < N * N; k += 37) hs.push(HM[k]); hs.sort((a, b) => a - b); U.uValley.value = Math.max(0, hs[Math.floor(hs.length * 0.1)]); U.uCloudH.value = hs[hs.length - 1] + 900; }
  const pos = new Float32Array(N * N * 3), nrm = new Float32Array(N * N * 3), uv = new Float32Array(N * N * 2);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const k = i * N + j;
    // Havbunnen senkes i tegningen, så havflaten ikke kjemper med den på avstand og blinker
    pos[k * 3] = j * CELL - HALF; pos[k * 3 + 1] = seabed(HM[k]); pos[k * 3 + 2] = i * CELL - HALF;
    const hl = HM[i * N + Math.max(j - 1, 0)], hr = HM[i * N + Math.min(j + 1, N - 1)];
    const hu = HM[Math.max(i - 1, 0) * N + j], hd = HM[Math.min(i + 1, N - 1) * N + j];
    const gx = (hr - hl) / (2 * CELL), gz = (hd - hu) / (2 * CELL), l = Math.hypot(gx, 1, gz);
    nrm[k * 3] = -gx / l; nrm[k * 3 + 1] = 1 / l; nrm[k * 3 + 2] = -gz / l;
    uv[k * 2] = (j + 0.5) / N; uv[k * 2 + 1] = (i + 0.5) / N;
  }
  const idx = new Uint32Array((N - 1) * (N - 1) * 6); let p = 0;
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < N - 1; j++) {
    const a = i * N + j, b = a + 1, c = a + N, d = c + 1;
    idx[p++] = a; idx[p++] = c; idx[p++] = b; idx[p++] = b; idx[p++] = c; idx[p++] = d;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeBoundingSphere();

  maskData = new Uint8Array(N * N * 4);
  for (let k = 0; k < N * N; k++) { maskData[k * 4] = FOREST[k]; maskData[k * 4 + 1] = URBAN[k]; maskData[k * 4 + 2] = CLEAR[k]; maskData[k * 4 + 3] = AVAL ? [255, 128, 0][AVAL[k]] : 255; }
  maskTex = new THREE.DataTexture(maskData, N, N, THREE.RGBAFormat);
  maskTex.magFilter = maskTex.minFilter = THREE.LinearFilter; maskTex.needsUpdate = true;
  U.tMask.value = maskTex;

  const cd = new Uint8Array(CR * CR * 4);
  for (let k = 0; k < CR * CR; k++) {
    const c = COVER[k];
    const fk = Math.floor(k / CR / 2) * N + Math.floor((k % CR) / 2);
    cd[k * 4] = Math.max(Math.min(255, FOREST[fk] * 1.15), c === 2 ? 70 : 0); cd[k * 4 + 1] = c === 4 ? 255 : 0; cd[k * 4 + 2] = c === 7 ? 255 : 0; cd[k * 4 + 3] = Math.max(Math.min(255, ROCK[fk] * 1.6), c === 5 || c === 8 ? 200 : c === 6 ? 120 : 0);
  }
  coverTex = new THREE.DataTexture(cd, CR, CR, THREE.RGBAFormat);
  coverTex.magFilter = coverTex.minFilter = THREE.LinearFilter; coverTex.needsUpdate = true;
  U.tCover.value = coverTex;
  U.tShore.value = shoreTexture();
  roadsCanvas = document.createElement('canvas'); roadsCanvas.width = roadsCanvas.height = 2048;
  const rc = roadsCanvas.getContext('2d'), rk = 2048 / S;
  rc.fillStyle = '#000'; rc.fillRect(0, 0, 2048, 2048); rc.lineCap = 'round'; rc.lineJoin = 'round'; rc.globalCompositeOperation = 'lighter';
  for (const R of ROADS) {
    if (R.bridge) continue;
    rc.strokeStyle = R.cls === 4 ? 'rgb(0,255,0)' : 'rgb(255,0,0)';
    rc.lineWidth = Math.max(0.7, [0, 11, 7, 4.5, 2.4][R.cls] * rk);
    rc.beginPath();
    for (let i = 0; i < R.n; i++) { const X = (R.pts[i * 2] + HALF) * rk, Z = (R.pts[i * 2 + 1] + HALF) * rk; i ? rc.lineTo(X, Z) : rc.moveTo(X, Z); }
    rc.stroke();
  }
  // En kopi av veiene på kartet, så veiene du bygger kan males oppå på nytt
  roadsBaseCv = document.createElement('canvas'); roadsBaseCv.width = roadsBaseCv.height = 2048; roadsBaseCv.getContext('2d').drawImage(roadsCanvas, 0, 0);
  roadsTex = new THREE.CanvasTexture(roadsCanvas); roadsTex.flipY = false; U.tRoads.value = roadsTex;

  lightCanvas = document.createElement('canvas'); lightCanvas.width = lightCanvas.height = 1024;
  lightCtx = lightCanvas.getContext('2d');
  lightTex = new THREE.CanvasTexture(lightCanvas); lightTex.flipY = false;
  U.tLight.value = lightTex;

  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS_WORLD, fragmentShader: TERRAIN_FS, extensions: { derivatives: true } });
  // terrainMesh holder punktene (terrengforming skriver i dem), men tegnes i biter med eget detaljnivå (se under)
  terrainMesh = new THREE.Mesh(geo, mat);
  buildTerrainChunks(geo, mat);

  // Skjørt rundt kanten så kartet ikke ser hult ut
  const sk = [], skI = []; let v = 0;
  const edge = (pts) => {
    for (let n = 0; n < pts.length; n++) { const [x, z] = pts[n], y = hAt(x, z); sk.push(x, y, z, x, FAR ? y - 150 : -120, z); }
    for (let n = 0; n < pts.length - 1; n++) { const a = v + n * 2; skI.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    v += pts.length * 2;
  };
  const line = (fx) => { const o = []; for (let n = 0; n < N; n++) o.push(fx(n * CELL - HALF)); return o; };
  edge(line(t => [t, -HALF + 0.01])); edge(line(t => [HALF - 0.01, t])); edge(line(t => [-t, HALF - 0.01])); edge(line(t => [-HALF + 0.01, -t]));
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sk, 3)); sg.setIndex(skI);
  if (FAR) { const nn = new Float32Array(sk.length); for (let i = 0; i < nn.length; i += 3) nn[i + 1] = 0.05; sg.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); }
  if (!FAR) { const skirt = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0x1C2833, side: THREE.DoubleSide })); skirt.userData.noShadow = true; regionGroup.add(skirt); }
  buildFar();
  buildLandmarkModels(); buildBuildings(); buildBridges();
  terrainLightDirty(); if (typeof tracksReset === 'function') tracksReset();
}
/* ---------- Fjellene rundt kartet ---------- */
// Grove høyder for 64 x 64 km. Ringen utenfor spillområdet tegnes, og kanten skjøtes mot terrenget. Du kan ikke kjøre der.
const FAR_FS = GLSL_COMMON + `
varying vec3 vPos; varying vec3 vNrm; varying vec2 vUv; uniform float uTreeLine;
void main(){
  vec3 n=normalize(vNrm);
  // Fjellringen er grov (250 m mellom punktene). Rygger og renner legges på i lyset med «ryggstøy» (skarpe egger, myke
  // renner), sterkest i bratt fjell og nær deg. Snøen samler seg i rennene og på hyllene, og blåser av eggene.
  float dist=length(vPos-uCam), stp0=1.0-n.y, det=(0.45+1.6*smoothstep(0.06,0.4,stp0))*(1.0-smoothstep(12000.0,34000.0,dist));
  vec2 q1=vPos.xz*0.0024, q2=vPos.xz*0.0085, q3=vPos.xz*0.026; float e1=0.08;
  #define RDG(q) (1.0-abs(vnoise(q)*2.0-1.0))
  float a1=RDG(q1)*0.65+RDG(q1*2.1+3.3)*0.35, a1x=RDG(q1+vec2(e1,0.0))*0.65+RDG((q1+vec2(e1,0.0))*2.1+3.3)*0.35, a1z=RDG(q1+vec2(0.0,e1))*0.65+RDG((q1+vec2(0.0,e1))*2.1+3.3)*0.35;
  float a2=RDG(q2), a2x=RDG(q2+vec2(e1,0.0)), a2z=RDG(q2+vec2(0.0,e1));
  float a3=vnoise(q3), a3x=vnoise(q3+vec2(e1,0.0)), a3z=vnoise(q3+vec2(0.0,e1));
  vec3 bump=vec3(a1x-a1,0.0,a1z-a1)*-2.6+vec3(a2x-a2,0.0,a2z-a2)*-1.3+vec3(a3x-a3,0.0,a3z-a3)*-0.5*(1.0-smoothstep(3000.0,9000.0,dist));
  n=normalize(n+bump*det);
  float gully=(1.0-smoothstep(0.35,0.75,a1))*0.8+(1.0-smoothstep(0.4,0.8,a2))*0.3;
  float h=vPos.y, steep=1.0-n.y, big=fbm(vPos.xz*0.0012);
  float snowAlt=smoothstep(uSnowLine-60.0,uSnowLine+60.0,h+(big-0.5)*200.0);
  // Snøen er nøytral hvit: det blå kommer fra himmellyset, ikke fra fargen
  vec3 snow=mix(vec3(0.84,0.85,0.865),vec3(0.91,0.915,0.925),fbm2(vPos.xz*0.003));
  snow*=0.93+0.09*fbm(vPos.xz*0.0007+5.0);
  vec3 ground=mix(vec3(0.33,0.30,0.22),vec3(0.40,0.43,0.27),big);
  ground=mix(mix(ground,vec3(0.28,0.4,0.18),uSummer),vec3(0.45,0.3,0.17),uFall);
  vec3 col=mix(ground,snow,snowAlt);
  // Skog under tregrensa: jevnt mørkere, med litt variasjon
  float forest=(1.0-smoothstep(uTreeLine-150.0,uTreeLine+40.0,h))*(1.0-smoothstep(0.3,0.55,steep))*(0.55+0.35*fbm2(vPos.xz*0.0015+3.0))*step(2.0,h);
  vec3 fc=mix(vec3(0.24,0.27,0.24),vec3(0.62,0.65,0.68),0.5*snowAlt); fc=mix(fc,vec3(0.13,0.23,0.1),max(uSummer,uFall)*(1.0-snowAlt));
  col=mix(col,fc,forest);
  // Bart berg der det er for bratt for snø: de grove høydene jevner ut brattheten, så grensen er lavere enn i kartet,
  // høye rygger får mer berg, og rennene holder på snøen
  float rock=smoothstep(0.22,0.42,steep+(fbm2(vPos.xz*0.005)-0.5)*0.2+smoothstep(uSnowLine+600.0,uSnowLine+2200.0,h)*0.1-gully*0.2*snowAlt);
  // Berget: grått til rustbrunt, i lag, med snø på hyllene (striper på tvers av fjellsida)
  float strF=0.5+0.5*sin(h*0.05+fbm2(vPos.xz*0.002)*6.0);
  vec3 rc=mix(vec3(0.19,0.18,0.17),vec3(0.42,0.40,0.37),fbm2(vPos.xz*0.01))*(0.82+0.3*strF);
  rc=mix(rc,rc*vec3(1.15,0.98,0.84),smoothstep(0.5,0.8,fbm2(vPos.xz*0.0016+21.0)));
  float ledge=smoothstep(0.55,0.8,strF*0.55+vnoise(vPos.xz*vec2(0.012,0.004)+vec2(h*0.01,0.0))*0.45)*smoothstep(0.3,0.65,fbm2(vPos.xz*0.0011+11.0));
  rc=mix(rc,snow*0.94,snowAlt*max(ledge*0.85,0.25*smoothstep(0.3,0.7,fbm2(vPos.xz*0.02+9.0))));
  col=mix(col,rc,rock);
  float nd=dot(n,uSunDir), d=max(nd,0.0), shF=texture2D(tTerrShF,(vPos.xz+32000.0)/64000.0).r;
  float fs=snowAlt*(1.0-rock*(1.0-ledge*0.6)), lit=smoothstep(0.0,0.07,nd)*shF;
  // Samme lys som i kartet: varm, nesten hvit snø i sola. Skyggesidene får himmellyset, men lufta imellom gjør dem
  // gråblå og lysere med avstanden i stedet for mettet blå.
  vec3 ambF=mix(uGndCol,uSkyCol,n.y*0.5+0.5)*mix(vec3(0.9),vec3(0.8,0.82,0.85),fs);
  ambF=mix(ambF,vec3(dot(ambF,vec3(0.3333))),0.3*fs);
  ambF=mix(ambF,mix(ambF,mix(ambF,vec3(dot(ambF,vec3(0.3333))),0.5)*0.6,lit),fs);
  vec3 sunF=mix(uSunCol,vec3(dot(uSunCol,vec3(0.3333))),0.48*fs);
  vec3 c=col*(ambF+sunF*mix(d,lit*snowSun(nd)*0.86,fs)*shF+alpen(n,vPos)*fs);
  c=mix(c,vec3(0.10,0.12,0.14),uMap*0.7);
  // Litt tynnere tåke enn ellers, så fjellene i horisonten synes
  vec3 v=vPos-uCam; float dl=length(v), hAv=0.5*(vPos.y+uCam.y)-uValley, hk=0.3+0.7*exp(-max(hAv,0.0)/2200.0);
  float dd=dl*uFogDen*0.55*(1.0-0.85*uMap)*hk*max(uHaze,0.0), mu=dot(v/max(dl,1e-3),uSunDir);
  float sc=(pow(max(mu,0.0),6.0)+0.12*pow(max(mu,0.0),48.0))*(1.0-uMap);
  // Luftperspektiv: fjellene langt unna blir blåere og lysere, lag på lag, før de forsvinner i disen
  vec3 ext=exp(-dd*dd*vec3(0.82,0.95,1.14));
  gl_FragColor=vec4(c*ext+(uFogCol+uSunCol*sc*0.32)*(1.0-ext),1.0);
}`;
let farMat = null, treeLine = 300;
function farMaterial() {
  if (!farMat) farMat = new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, { uTreeLine: { value: 300 } }), vertexShader: VS_WORLD, fragmentShader: FAR_FS, side: THREE.DoubleSide });
  return farMat;
}
// Tregrensa anslås fra kartet: høyden der det fortsatt er skog i de høyeste 5 prosentene
function estimateTreeLine() {
  const hs = []; for (let k = 0; k < N * N; k += 3) if (FOREST[k] > 110 && HM[k] > 2) hs.push(HM[k]);
  if (hs.length < 50) return 300;
  hs.sort((a, b) => a - b); return hs[Math.floor(hs.length * 0.95)];
}
function buildFar() {
  SKYU.uFakeM.value = 1;
  if (!FAR) return;
  // Overgangen slutter nøyaktig på en linje i fjellringens rutenett, så det ikke blir en sprekk mellom dem
  const n = META.far.n, s = META.far.s, step = s / (n - 1), half = s / 2, OUT = Math.ceil((HALF + 2000 + half) / step) * step - half;
  // Høyden i fjellringen: ved havflaten senkes den, så vannet dekker uten firkanter
  const fv = (i, j) => { const y = FAR[clamp(i, 0, n - 1) * n + clamp(j, 0, n - 1)]; return y < 1.5 ? -25 : y; };
  const fh = (x, z) => { const gj = (x + half) / step, gi = (z + half) / step, j = Math.floor(gj), i = Math.floor(gi), tx = gj - j, tz = gi - i;
    return lerp(lerp(fv(i, j), fv(i, j + 1), tx), lerp(fv(i + 1, j), fv(i + 1, j + 1), tx), tz); };
  const mk = (pos, idx) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    // Det er en høydeflate, så normalene skal alltid peke opp uansett hvilken vei trekantene går
    const nr = g.attributes.normal.array; for (let i = 0; i < nr.length; i += 3) if (nr[i + 1] < 0) { nr[i] = -nr[i]; nr[i + 1] = -nr[i + 1]; nr[i + 2] = -nr[i + 2]; }
    const m = new THREE.Mesh(g, farMaterial()); m.userData.noShadow = true; m.frustumCulled = false; regionGroup.add(m); return m;
  };
  // Fjellringen: rutenett med hull for kartet og en 500 m bred overgang rundt det
  const pos = [], idx = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) pos.push(j * step - half, fv(i, j), i * step - half);
  const isIn = (i, j) => Math.abs(j * step - half) < OUT - 0.5 && Math.abs(i * step - half) < OUT - 0.5;
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < n - 1; j++) {
    if (isIn(i, j) || isIn(i, j + 1) || isIn(i + 1, j) || isIn(i + 1, j + 1)) continue;
    const a = i * n + j, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, b, b, c, d);
  }
  mk(pos, idx);
  // Overgangen (2,2 km): innerst følger den kartkanten punkt for punkt, ytterst treffer den fjellringen nøyaktig.
  // Imellom følger den formen på fjellene rundt, og forskjellen mot kartkanten tones ut, så det aldri blir en vegg.
  const sp = [], si = [], ROWS = 14, STEP = 2;
  for (let side = 0; side < 4; side++) {
    // Kolonnene går helt ut i hjørnene, så sidene møtes uten sprekk
    const v0 = sp.length / 3, ks = []; for (let k = 0; k < N - 1; k += STEP) ks.push(k); ks.push(N - 1);
    const cols = ks.length;
    for (let c = 0; c < cols; c++) {
      const k = ks[c], t = k * CELL - HALF, o = lerp(-OUT, OUT, k / (N - 1));
      let ix, iz, ox, oz, hk;
      if (side === 0) { ix = t; iz = -HALF; ox = o; oz = -OUT; hk = HM[k]; }
      else if (side === 1) { ix = HALF; iz = t; ox = OUT; oz = o; hk = HM[k * N + N - 1]; }
      else if (side === 2) { ix = t; iz = HALF; ox = o; oz = OUT; hk = HM[(N - 1) * N + k]; }
      else { ix = -HALF; iz = t; ox = -OUT; oz = o; hk = HM[k * N]; }
      const e0 = seabed(hk) - fh(ix, iz);
      for (let r = 0; r <= ROWS; r++) {
        const f = r / ROWS, x = lerp(ix, ox, f), z = lerp(iz, oz, f), w = 1 - smooth(0, 1, Math.pow(f, 0.8));
        sp.push(x, r === ROWS ? fh(ox, oz) : fh(x, z) + e0 * w, z);
      }
    }
    for (let c = 0; c < cols - 1; c++) for (let r = 0; r < ROWS; r++) { const a = v0 + c * (ROWS + 1) + r, b = a + ROWS + 1; si.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  // Retningen på trekantene varierer med siden, så de tegnes fra begge sider
  const strip = mk(sp, si); strip.material = farMaterial();
  treeLine = estimateTreeLine(); farMaterial().uniforms.uTreeLine.value = treeLine;
  SKYU.uFakeM.value = 0;
}
// Fast scene: hav, himmel og instanserte objekter som deles av alle kart
function initScene() {

  const wg = new THREE.PlaneGeometry(200000, 200000); wg.rotateX(-Math.PI / 2);
  waterMesh = new THREE.Mesh(wg, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS_WORLD, fragmentShader: WATER_FS }));
  waterMesh.position.y = 0.7; scene.add(waterMesh);

  skyMesh = new THREE.Mesh(new THREE.SphereGeometry(60000, 48, 24),
    new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, SKYU), vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false }));
  skyMesh.renderOrder = -1; skyMesh.frustumCulled = false; scene.add(skyMesh);

  // Instansierte objekter
  initCarriers();

  const ag = new THREE.BufferGeometry();
  ag.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXAGENT * 3), 3).setUsage(THREE.DynamicDrawUsage));
  ag.setAttribute('acol', new THREE.BufferAttribute(new Float32Array(MAXAGENT * 3), 3).setUsage(THREE.DynamicDrawUsage));
  ag.setDrawRange(0, 0);
  agentPts = new THREE.Points(ag, new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 2600 } },
    vertexShader: `attribute vec3 acol; varying vec3 vC; uniform float uScale;
      void main(){ vC=acol; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(uScale/(-mv.z),3.4,9.0); }`,
    fragmentShader: `varying vec3 vC; void main(){ vec2 c=gl_PointCoord-0.5; float r=dot(c,c); if(r>0.25) discard; gl_FragColor=vec4(mix(vC,vec3(0.05),smoothstep(0.12,0.24,r)),1.0); }`,
    depthTest: true,
  }));
  agentPts.frustumCulled = false; scene.add(agentPts);

  const [fg1, fg2] = makeFigureGeos();
  agentBody = new THREE.InstancedMesh(fg1, new THREE.MeshLambertMaterial({ vertexColors: true }), MAXFIG);
  agentHead = new THREE.InstancedMesh(fg2, new THREE.MeshLambertMaterial({ vertexColors: true }), MAXFIG);
  for (const m of [agentBody, agentHead]) { m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
  agentBody.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXFIG * 3).fill(1), 3);

  rockMat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: ROCK_VS, fragmentShader: ROCK_FS });
  const ttex = new THREE.CanvasTexture(treeTexture());
  ttex.anisotropy = 4; TREE_TEX.winter = ttex;
  const tmat = new THREE.MeshLambertMaterial({ map: ttex, alphaTest: 0.32, side: THREE.DoubleSide, vertexColors: true });
  TREE_TEX.mat = tmat;
  tmat.alphaToCoverage = true;
  // Svak vind i tretoppene
  const treeWind = sh => {
    sh.uniforms.uTime = U.uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      float ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;
      transformed.x += sin(uTime * 1.4 + ph) * 0.035 * transformed.y * transformed.y;
      transformed.z += cos(uTime * 1.1 + ph) * 0.025 * transformed.y * transformed.y;
      #endif`);
  };
  // Uten ekte kantutjevning (Medium og Low) blir et tre på et par piksler en hard, svart prikk som blinker. Da tones
  // trær som er mindre enn et par piksler mot en lysere snittfarge, slik kantutjevningen selv ville blandet dem.
  TREE_TEX.soft = { value: 1 };
  tmat.extensions = { derivatives: true };
  const treeSoft = sh => {
    sh.uniforms.uTreeSoft = TREE_TEX.soft;
    sh.vertexShader = 'varying vec3 vTWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      vTWP = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
      #else
      vTWP = (modelMatrix * vec4(transformed, 1.0)).xyz;
      #endif`);
    sh.fragmentShader = 'varying vec3 vTWP; uniform float uTreeSoft;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
      { vec3 fw = fwidth(vTWP); float fp = max(max(fw.x, fw.y), fw.z); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.66, 0.7, 0.71), smoothstep(0.7, 2.4, fp) * 0.55 * uTreeSoft); }`);
  };
  // Krona av fine kvister blir gjennomsiktig når teksturen skaleres ned langt unna. Gjennomsiktigheten forsterkes
  // derfor etter hvor mye teksturen er skalert ned, så krona står like tett som før, bare finere nær deg.
  const treeLod = (uvExpr) => `{ vec2 tsz = (${uvExpr}) * vec2(2048.0, 768.0); vec2 ddx = dFdx(tsz), ddy = dFdy(tsz);
      float lod = max(0.0, 0.5 * log2(max(dot(ddx, ddx), dot(ddy, ddy)))); diffuseColor.a = clamp(diffuseColor.a * (1.0 + lod * 0.38), 0.0, 1.0); }`;
  tmat.onBeforeCompile = sh => { litHook(sh); treeWind(sh); treeSoft(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + treeLod('vUv')); };
  tmat.customProgramCacheKey = () => 'treecard2';
  // Trærne langt unna (se buildFarTrees): samme bilde og lys, uten vind og skygge. Hver kopi er ett tre som står med
  // foten på bakken. Der de nære trærne står, krymper de bort, så det ikke blir doble trær.
  TREE_TEX.nearC = U.uNearC; TREE_TEX.nearC2 = U.uNearC2; TREE_TEX.nearR = U.uNearR;
  const fmat = new THREE.MeshLambertMaterial({ map: ttex, alphaTest: 0.32, side: THREE.DoubleSide, vertexColors: true });
  fmat.alphaToCoverage = true; fmat.extensions = { derivatives: true };
  fmat.onBeforeCompile = sh => {
    litHook(sh); treeSoft(sh);
    sh.uniforms.uNearC = TREE_TEX.nearC; sh.uniforms.uNearC2 = TREE_TEX.nearC2; sh.uniforms.uNearR = TREE_TEX.nearR;
    sh.vertexShader = 'uniform vec2 uNearC; uniform vec2 uNearC2; uniform float uNearR; attribute vec4 aTree; varying vec4 vTree;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { vec2 ic = instanceMatrix[3].xz; float dn = min(distance(ic, uNearC), distance(ic, uNearC2)); transformed *= smoothstep(uNearR * 0.9, uNearR, dn); }
      #endif`)
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvTree = aTree;');
    sh.fragmentShader = 'varying vec4 vTree;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#ifdef USE_MAP
      { vec2 tuv = vec2(vTree.x + clamp(vUv.x, 0.0, 1.0) * 0.125, vUv.y); vec4 texelColor = texture2D(map, tuv);
        texelColor = mapTexelToLinear(texelColor); diffuseColor *= texelColor; ${treeLod('tuv')} }
      #endif`);
  };
  fmat.customProgramCacheKey = () => 'fartree2';
  TREE_TEX.far = fmat;
  TREE_TEX.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: ttex, alphaTest: 0.32, side: THREE.DoubleSide });
  TREE_TEX.depth.onBeforeCompile = treeWind;
  rockMeshes = [0, 1, 2].map(v => {
    const m = new THREE.InstancedMesh(rockGeo(v), rockMat, MAXROCK);
    m.count = 0; m.frustumCulled = false; scene.add(m);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXROCK * 3).fill(1), 3);
    return m;
  });
  const VW = 1 / TREE_VARIANTS;
  // Bredden på hvert treslag i forhold til høyden: bjørk, bjørk, fjellbjørk, gran, smal gran, furu, snøtre, lerk
  treeMeshes = [0.62, 0.72, 0.8, 0.5, 0.32, 0.6, 0.44, 0.5].map((asp, k) => crossGeo(k * VW, (k + 1) * VW, asp, TREE_TOPS[k])).map(g => {
    const m = new THREE.InstancedMesh(g, tmat, MAXTREE);
    m.count = 0; m.frustumCulled = false; scene.add(m); m.customDepthMaterial = TREE_TEX.depth;
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXTREE * 3).fill(1), 3);
    return m;
  });
  // Gran i 3D nær deg: kvister med nåler (tekstur), og snø på greinene om vinteren
  TREE_TEX.snowU = { value: 1 };
  const fr = k => { const t = new THREE.CanvasTexture(frondTexture(k)); t.anisotropy = 8; return t; };
  TREE_TEX.frondW = fr(true); TREE_TEX.frondG = fr(false);
  const smat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: TREE_TEX.frondW, alphaTest: 0.5 });
  smat.alphaToCoverage = true; smat.extensions = { derivatives: true };
  smat.onBeforeCompile = sh => {
    litHook(sh); treeWind(sh); sh.uniforms.uTreeSnow = TREE_TEX.snowU;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSnow; uniform float uTreeSnow;')
      .replace('#include <color_vertex>', '#include <color_vertex>\n  vColor.xyz = mix( vColor.xyz, vec3( 0.86, 0.9, 0.95 ), clamp( aSnow * uTreeSnow, 0.0, 1.0 ) );');
    // Kvistene: kantene holdes skarpe og tette også langt unna (der teksturen er nedskalert), og snøen synes
    // bare ovenfra. Fra undersida ser du mørke nåler.
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
      vec4 texelColor = texture2D( map, vUv );
      if ( vUv.y > 0.19 ) {
        vec2 tsz = vUv * vec2( 512.0, 160.0 ); vec2 ddx = dFdx( tsz ), ddy = dFdy( tsz );
        float lod = max( 0.0, 0.5 * log2( max( dot( ddx, ddx ), dot( ddy, ddy ) ) ) );
        texelColor.a = clamp( texelColor.a * ( 1.0 + lod * 0.32 ), 0.0, 1.0 );
        texelColor.a = clamp( ( texelColor.a - 0.5 ) / max( fwidth( texelColor.a ), 0.0001 ) + 0.5, 0.0, 1.0 );
        if ( !gl_FrontFacing ) { float sn = smoothstep( 0.35, 0.7, dot( texelColor.rgb, vec3( 0.333 ) ) ); texelColor.rgb = mix( texelColor.rgb, vec3( 0.07, 0.11, 0.07 ), sn * 0.85 ); }
      }
      diffuseColor *= texelColor;`);
  };
  smat.customProgramCacheKey = () => 'spruce3d2';
  TREE_TEX.smat = smat;
  // Skyggen følger kvistene, ikke flatene rundt dem
  TREE_TEX.sdepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: TREE_TEX.frondG, alphaTest: 0.5, side: THREE.DoubleSide });
  TREE_TEX.sdepth.onBeforeCompile = treeWind;
  // Fire bartrær i 3D: gran, smal fjellgran, furu og snøtre
  // Først de fulle (nærmest), så de enklere for trærne lenger unna (treeMeshes 12–15)
  for (const lite of [false, true]) for (const g of [spruceGeo({ lite }), spruceGeo({ rw: 0.55, T: 13, nb: 7, seed: 91, lite }), pineGeo({ lite }), spruceGeo({ rw: 0.75, T: 9, ghost: true, seed: 57, lite })]) {
    const sm = new THREE.InstancedMesh(g, smat, TREE3D_MAX);
    sm.count = 0; sm.frustumCulled = false; scene.add(sm); sm.customDepthMaterial = TREE_TEX.sdepth;
    sm.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(TREE3D_MAX * 3).fill(1), 3);
    treeMeshes.push(sm);
  }

  const sp = new Float32Array(3500 * 3);
  for (let i = 0; i < sp.length; i++) sp[i] = (Math.random() - 0.5) * 120;
  const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const fs = new Float32Array(sp.length / 3); for (let i = 0; i < fs.length; i++) fs[i] = 0.04 + Math.random() * Math.random() * 0.16;
  sgeo.setAttribute('aS', new THREE.BufferAttribute(fs, 1));
  snowPts = new THREE.Points(sgeo, new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 600 }, uCol: { value: new THREE.Color(1, 1, 1) }, uRain: { value: 0 }, uNearCut: { value: 0 } },
    // I byggemodus svever kameraet over landsbyen: fnugg helt inntil linsen ville blitt store, uskarpe kuler, så de
    // nærmeste skjules og resten holdes små. På ski er snøfallet som før.
    vertexShader: `attribute float aS; varying float vA; uniform float uScale; uniform float uRain; uniform float uNearCut;
      void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; float d=-mv.z;
        vA=smoothstep(0.4+uNearCut*7.0,2.5+uNearCut*11.0,d)*(1.0-smoothstep(45.0,75.0,d)); gl_PointSize=clamp(aS*uScale*(1.0+uRain*2.5)/max(d,0.3),1.0,mix(48.0,9.0,uNearCut)); }`,
    fragmentShader: `varying float vA; uniform vec3 uCol; uniform float uRain; void main(){ vec2 c=gl_PointCoord-0.5; float r=length(c);
      if(uRain>0.5){ if(abs(c.x)>0.05||r>0.5) discard; gl_FragColor=vec4(uCol,vA*0.45*(1.0-abs(c.y)*1.8)); return; }
      if(r>0.5) discard; gl_FragColor=vec4(uCol,vA*0.9*(1.0-smoothstep(0.15,0.5,r))); }`,
    transparent: true, depthWrite: false,
  }));
  snowPts.frustumCulled = false; snowPts.visible = false; scene.add(snowPts);

}
function updateMaskTex() {
  for (let k = 0; k < N * N; k++) maskData[k * 4 + 2] = CLEAR[k];
  maskTex.needsUpdate = true;
}

/* ---------- Lys og himmel ---------- */
function updateSky(sun, weather, aurora) {
  const el = sun.el;
  const sk = skyAt(el);
  const grey = W_GREY[weather] || 0;
  const desat = (c) => { const l = (c[0] + c[1] + c[2]) / 3; return c.map(v => lerp(v, l * 1.05, grey)); };
  const top = desat(sk.top), hor = desat(sk.hor), glow = sk.glow.map(v => v * (1 - grey));
  SKYU.uTop.value.setRGB(...top); SKYU.uHor.value.setRGB(...hor); SKYU.uGlow.value.setRGB(...glow);
  const dark = smooth(-4, -12, el);
  SKYU.uStars.value = dark * (1 - grey);
  SKYU.uAurora.value = aurora * smooth(-8, -13, el) * (1 - grey * 0.8);
  U.uAurL.value = SKYU.uAurora.value;
  U.uNight.value = smooth(-1, -8, el);
  if (typeof tcUpdate === 'function') tcUpdate(el, weather);
  // Alpenglød: sterkest like etter at sola har gått ned (fra +4° til −5°), borte i grått vær
  { const a = Math.exp(-(((el + 0.8) / 2.6) ** 2)) * (1 - grey) * 0.8; U.uAlpen.value.setRGB(1.0 * a, 0.5 * a, 0.46 * a); }
  const sunI = smooth(-1.5, 5, el) * (1 - grey * 0.65);
  const warm = smooth(2, 18, el);
  if (el > -2) {
    U.uSunDir.value.set(sun.x, Math.max(sun.y, 0.03), sun.z).normalize();
    U.uSunCol.value.setRGB(lerp(1.0, 1.0, warm) * 1.2 * sunI, lerp(0.6, 0.95, warm) * 1.2 * sunI, lerp(0.38, 0.88, warm) * 1.2 * sunI);
  } else {
    U.uSunDir.value.set(0.35, 0.6, 0.55).normalize();
    const mI = 0.22 * dark * (1 - grey * 0.6);
    U.uSunCol.value.setRGB(0.55 * mI, 0.65 * mI, 0.9 * mI);
  }
  // Skyene: dramatiske haugskyer på fine dager, tett skydekke når det snør
  const CL = { clear: 0.52, cold: 0.38, cloudy: 0.8, fog: 0.72, snow: 0.96, wind: 0.64, storm: 1.0, rain: 0.93 };
  U.uCloud.value = lerp(U.uCloud.value, CL[weather] ?? 0.45, 0.05);
  U.uCloudSh.value = gfx().bloom ? 1 : 0;
  const raw = [0, 1, 2].map(i => (top[i] * 0.9 + hor[i] * 0.6) * 0.85 + [0.05, 0.065, 0.1][i]);
  const lum = (raw[0] + raw[1] + raw[2]) / 3;
  // Himmellyset beholder mer av fargen, så skyggene på snøen blir blå og ikke grå
  U.uSkyCol.value.setRGB(...raw.map(v => lerp(lum, v, 0.62)));
  U.uGndCol.value.setRGB(hor[0] * 0.5 + 0.04, hor[1] * 0.5 + 0.05, hor[2] * 0.5 + 0.08);
  U.uFogCol.value.setRGB(...hor);
  // Tåka er tett når du står på ski, men tynnere i oversikten så du ser anlegget
  const fd = W_FOG[weather] || 6e-5;
  U.uFogDen.value = lerp(U.uFogDen.value || fd, mode === 'ski' ? fd : Math.min(fd, 1.8e-4), 0.2);
  // Om natta litt mer av det blå himmellyset på bygg og folk, så de ikke blir helt svarte mot den lyse snøen
  hemi.color.copy(U.uSkyCol.value); hemi.groundColor.copy(U.uGndCol.value); hemi.intensity = 1.0 + 0.7 * U.uNight.value;
  sunLight.color.copy(U.uSunCol.value); sunLight.intensity = 1.0;
  sunLight.position.copy(U.uSunDir.value).multiplyScalar(1000); sunLight.target.position.set(0, 0, 0);
  scene.fog.color.copy(U.uFogCol.value); scene.fog.density = U.uFogDen.value;
}

/* ---------- Flomlys ---------- */
function drawLights() {
  const c = lightCtx, k = 1024 / S;
  c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 1024);
  c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
  // Gatelys langs kjøreveiene (grønn kanal)
  for (const R of ROADS) {
    if (R.cls === 4) continue;
    c.strokeStyle = `rgba(0,255,0,${[0, 0.55, 0.45, 0.28][R.cls]})`; c.lineWidth = [0, 3.2, 2.4, 1.6][R.cls];
    c.beginPath();
    for (let i = 0; i < R.n; i++) { const X = (R.pts[i * 2] + HALF) * k, Z = (R.pts[i * 2 + 1] + HALF) * k; i ? c.lineTo(X, Z) : c.moveTo(X, Z); }
    c.stroke();
  }
  drawRoadLights(c, k);
  // Flomlys i løypene (rød kanal)
  for (const P of [...G.slopes, ...XCS()]) {
    if (!P.lit) continue;
    for (const [wm, a] of [[3.2, 0.14], [2.0, 0.3], [1.15, 0.75]]) {
      c.strokeStyle = `rgba(255,0,0,${a})`; c.lineWidth = Math.max(1.5, P.width * wm * k);
      c.beginPath();
      P.samples.forEach((s, i) => { const X = (s.x + HALF) * k, Z = (s.z + HALF) * k; i ? c.lineTo(X, Z) : c.moveTo(X, Z); });
      c.stroke();
    }
  }
  const glow = (x, z, r, a) => {
    const X = (x + HALF) * k, Z = (z + HALF) * k, g = c.createRadialGradient(X, Z, 0, X, Z, r * k);
    g.addColorStop(0, `rgba(255,0,0,${a})`); g.addColorStop(1, 'rgba(255,0,0,0)');
    c.fillStyle = g; c.fillRect(X - r * k, Z - r * k, 2 * r * k, 2 * r * k);
  };
  for (const L of G.lifts) { glow(L.a.x, L.a.z, 60, 0.7); glow(L.b.x, L.b.z, 60, 0.7); }
  // Byggene: et varmt skjær fra vinduer og lykter rundt huset (grønn kanal), ikke flomlys over hele området.
  // Store anlegg (hotell, parkering, stasjoner) har lyskastere og får litt mer.
  const warm = (x, z, r, a) => { const X = (x + HALF) * k, Z = (z + HALF) * k, g = c.createRadialGradient(X, Z, 0, X, Z, r * k); g.addColorStop(0, `rgba(0,255,0,${a})`); g.addColorStop(1, 'rgba(0,255,0,0)'); c.fillStyle = g; c.fillRect(X - r * k, Z - r * k, 2 * r * k, 2 * r * k); };
  for (const B of G.bldgs) {
    const vil = typeof VILLAGE_KIT !== 'undefined' && VILLAGE_KIT[B.type], big = ['hotel', 'parking', 'station', 'toprest', 'range', 'kids'].includes(B.type);
    if (vil) warm(B.x, B.z, 20, 0.2); else if (big) { glow(B.x, B.z, 50, 0.5); warm(B.x, B.z, 28, 0.22); } else warm(B.x, B.z, 26, 0.26);
  }
  c.globalCompositeOperation = 'source-over';
  lightTex.needsUpdate = true;
}

/* ---------- Trær: kryssede plan med tegnet vinterbjørk og snødekt gran ---------- */
// Teksturatlas med fire trær: høy bjørk, bjørk med flere stammer, krokete fjellbjørk og snødekt gran
const TREE_VARIANTS = 8, TREE3D_MAX = 2500, TREE3D_OF = [-1, -1, -1, 0, 1, 2, 3, -1];
const TREE_TEX = { cur: 'winter' };
// Bytter trærne mellom vinter, bart, sommer og høst
function setTreeSeason(kind) {
  if (TREE_TEX.cur === kind || !TREE_TEX.mat) return;
  if (!TREE_TEX[kind]) { const t = new THREE.CanvasTexture(treeTexture(kind)); t.anisotropy = 4; TREE_TEX[kind] = t; }
  TREE_TEX.mat.map = TREE_TEX[kind]; TREE_TEX.mat.needsUpdate = true; TREE_TEX.cur = kind;
  if (TREE_TEX.far) { TREE_TEX.far.map = TREE_TEX[kind]; TREE_TEX.far.needsUpdate = true; }
  if (TREE_TEX.depth) { TREE_TEX.depth.map = TREE_TEX[kind]; TREE_TEX.depth.needsUpdate = true; }
  if (TREE_TEX.snowU) TREE_TEX.snowU.value = kind === 'winter' ? 1 : 0;
  if (TREE_TEX.smat) { TREE_TEX.smat.map = kind === 'winter' ? TREE_TEX.frondW : TREE_TEX.frondG; TREE_TEX.smat.needsUpdate = true; }
}
// kind: winter (snø på greinene), bare (uten snø og løv), summer (grønt løv), fall (høstfarger)
// Kronene sett ovenfra, én for hvert treslag, i den nederste raden av atlaset. Lyset kommer fra øvre venstre hjørne.
function treeTops(c, W, H, kind) {
  const snowy = kind === 'winter', leafy = kind === 'summer' || kind === 'fall', T = TREE_TOPH, cy = H + T / 2, RR = T * 0.47;
  const LEAF = kind === 'fall' ? [[214, 160, 40], [232, 192, 64], [204, 116, 32], [176, 142, 44], [190, 84, 30]] : [[66, 112, 44], [86, 134, 52], [52, 92, 38], [104, 146, 62], [74, 120, 46]];
  const lit = (dx, dz) => 0.78 + 0.32 * clamp((-dx * 0.6 - dz * 0.8) / (Math.hypot(dx, dz) + 1e-3), -1, 1);
  const blob = (x, y, rx, ry, rgb, a, rot = 0) => { c.fillStyle = `rgba(${rgb[0] | 0},${rgb[1] | 0},${rgb[2] | 0},${a.toFixed(2)})`; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
  // Bjørk: om vinteren et nett av kvister som stråler ut fra stammen, med lilla-brun dis og snø på oversida;
  // om sommeren og høsten tette klaser av løv, lyse på solsida og mørke i skyggen
  const birchTop = (k, seed, spread) => {
    const R = mulberry32(seed + 400), cx = W * k + W / 2, rr = RR * Math.min(1, spread);
    if (leafy) {
      for (let i = 0; i < 1100; i++) {
        const a = R() * TAU, r = Math.sqrt(R()) * rr, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, col = LEAF[Math.floor(R() * LEAF.length)], l = lit(x - cx, y - cy) * (1 - 0.25 * r / rr);
        blob(x, y, 2.5 + R() * 4.5, 2 + R() * 3.5, col.map(v => v * l), 0.92, R() * 3);
      }
      for (let i = 0; i < 40; i++) { const a = R() * TAU, r = (0.3 + R() * 0.7) * rr; blob(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3 + R() * 5, 3 + R() * 4, [30, 44, 24], 0.35); }
      return;
    }
    { const hz = c.createRadialGradient(cx, cy, 0, cx, cy, rr); hz.addColorStop(0, 'rgba(104,84,86,0.07)'); hz.addColorStop(1, 'rgba(104,84,86,0)'); c.fillStyle = hz; c.beginPath(); c.arc(cx, cy, rr, 0, TAU); c.fill(); }
    for (let i = 0; i < 900; i++) {
      const a = R() * TAU, r = Math.pow(R(), 0.65) * rr, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, ang = a + (R() - 0.5) * 1.6, l = 3 + R() * 6;
      c.strokeStyle = `rgba(${96 + R() * 22 | 0},${76 + R() * 14 | 0},${78 + R() * 12 | 0},${((0.55 + R() * 0.35) * (1 - r / rr * 0.3)).toFixed(2)})`; c.lineWidth = 0.8 + R() * 0.6;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l); c.stroke();
    }
    const twig = (x, y, ang, len, w, d) => {
      const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
      c.strokeStyle = `rgba(${88 + d * 6},${70 + d * 4},${72 + d * 4},0.95)`; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + x2) / 2 + (R() - 0.5) * len * 0.3, (y + y2) / 2 + (R() - 0.5) * len * 0.3, x2, y2); c.stroke();
      if (snowy && R() < 0.55) { c.strokeStyle = 'rgba(246,249,252,0.95)'; c.lineWidth = w * 1.1; c.beginPath(); c.moveTo(lerp(x, x2, 0.2), lerp(y, y2, 0.2)); c.lineTo(lerp(x, x2, 0.75), lerp(y, y2, 0.75)); c.stroke(); }
      if (d <= 0 || w < 0.7) return;
      for (let q = 0; q < 2; q++) twig(x2, y2, ang + (q ? 1 : -1) * (0.35 + R() * 0.35), len * (0.55 + R() * 0.2), w * 0.62, d - 1);
    };
    const n = 9 + Math.floor(R() * 4);
    for (let q = 0; q < n; q++) twig(cx, cy, q / n * TAU + R() * 0.4, rr * (0.32 + R() * 0.1), 3.2, 4);
    blob(cx, cy, 5, 5, [228, 226, 218], 0.95);
    if (snowy) for (let i = 0; i < 160; i++) { const a = R() * TAU, r = Math.pow(R(), 0.8) * rr * 0.9; blob(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1 + R() * 2, 0.8 + R() * 1.2, [244, 247, 251], 0.85, a); }
  };
  // Gran sett ovenfra: kvister i en stjerne rundt toppen, lag på lag, med tung snø på hver kvist om vinteren
  const spruceTop = (k, seed, wf, ghost) => {
    const R = mulberry32(seed + 500), cx = W * k + W / 2, rr = RR * Math.min(1, 0.55 + wf * 0.45);
    for (const ring of [1, 0.72, 0.45]) {
      const n = Math.round(10 + ring * 4), r0 = rr * ring;
      for (let q = 0; q < n; q++) {
        const a = q / n * TAU + ring * 1.7 + R() * 0.25, ca = Math.cos(a), sa = Math.sin(a), wd = r0 * (0.22 + R() * 0.08);
        const l = lit(ca, sa) * (0.75 + 0.35 * (1 - ring));
        c.fillStyle = `rgb(${(30 + R() * 14) * l | 0},${(54 + R() * 16) * l | 0},${(34 + R() * 10) * l | 0})`;
        c.beginPath(); c.moveTo(cx - sa * wd * 0.3, cy + ca * wd * 0.3);
        c.quadraticCurveTo(cx + ca * r0 * 0.55 - sa * wd, cy + sa * r0 * 0.55 + ca * wd, cx + ca * r0, cy + sa * r0);
        c.quadraticCurveTo(cx + ca * r0 * 0.55 + sa * wd, cy + sa * r0 * 0.55 - ca * wd, cx + sa * wd * 0.3, cy - ca * wd * 0.3); c.fill();
        // Nålene i kanten
        for (let t = 0.3; t < 1; t += 0.12) for (const sd of [-1, 1]) { const px = cx + ca * r0 * t, py = cy + sa * r0 * t; c.strokeStyle = `rgba(${36 * l | 0},${64 * l | 0},${38 * l | 0},0.9)`; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px, py); c.lineTo(px - sa * sd * wd * (1.1 - t * 0.6) + ca * 5, py + ca * sd * wd * (1.1 - t * 0.6) + sa * 5); c.stroke(); }
        if (snowy) { const sw = ghost ? 1.2 : 0.75; blob(cx + ca * r0 * 0.55, cy + sa * r0 * 0.55, r0 * 0.3 * sw, wd * 0.6 * sw, [244 * Math.min(1.05, l + 0.15), 247 * Math.min(1.04, l + 0.15), 252], 0.95, a); blob(cx + ca * r0 * 0.82, cy + sa * r0 * 0.82, r0 * 0.12 * sw, wd * 0.35 * sw, [238, 243, 250], 0.9, a); }
      }
    }
    if (ghost && snowy) for (let i = 0; i < 40; i++) { const a = R() * TAU, r = Math.pow(R(), 0.7) * rr * 0.9; blob(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 8 + R() * 10, 6 + R() * 7, [240 + R() * 12, 244 + R() * 8, 252], 0.95); }
    blob(cx, cy, 6, 6, snowy ? [236, 240, 246] : [34, 56, 34], 1);
  };
  // Furu: noen flate, klumpete puter av bar rundt stammen, snø oppå
  const pineTop = (k, seed) => {
    const R = mulberry32(seed + 600), cx = W * k + W / 2;
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + R(), r = (i === 0 ? 0 : 0.25 + R() * 0.55) * RR, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, rx = 22 + R() * 22, ry = rx * (0.7 + R() * 0.3), l = lit(x - cx, y - cy);
      blob(x, y, rx, ry, [(34 + R() * 12) * l, (58 + R() * 14) * l, (30 + R() * 8) * l], 0.97, R() * 3);
      for (let q = 0; q < 22; q++) { const b = R() * TAU; c.strokeStyle = `rgba(${48 * l | 0},${80 * l | 0},${40 * l | 0},0.9)`; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + Math.cos(b) * rx * 0.75, y + Math.sin(b) * ry * 0.75); c.lineTo(x + Math.cos(b) * (rx + 6), y + Math.sin(b) * (ry + 6)); c.stroke(); }
      if (snowy) blob(x - rx * 0.12, y - ry * 0.15, rx * 0.72, ry * 0.62, [244, 247, 252], 0.95, R() * 3);
    }
  };
  // Lerk: tynne greiner som stråler ut, lysegrønn om sommeren, gull om høsten og grå med litt snø om vinteren
  const larchTop = (k, seed) => {
    const R = mulberry32(seed + 700), cx = W * k + W / 2, rr = RR * 0.9;
    for (let q = 0; q < 26; q++) {
      const a = q / 26 * TAU + R() * 0.2, L = rr * (0.55 + R() * 0.45), ex = cx + Math.cos(a) * L, ey = cy + Math.sin(a) * L;
      c.strokeStyle = 'rgba(98,78,64,0.95)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(ex, ey); c.stroke();
      if (leafy) for (let m = 0; m < 9; m++) { const f = 0.2 + R() * 0.8; blob(lerp(cx, ex, f) + (R() - 0.5) * 8, lerp(cy, ey, f) + (R() - 0.5) * 8, 5 + R() * 4, 3.5 + R() * 3, kind === 'fall' ? [214 + R() * 30, 150 + R() * 40, 40 + R() * 20] : [110 + R() * 30, 160 + R() * 30, 70 + R() * 20], 0.9); }
      else if (snowy && R() < 0.6) { c.strokeStyle = 'rgba(244,247,251,0.9)'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(lerp(cx, ex, 0.25), lerp(cy, ey, 0.25)); c.lineTo(lerp(cx, ex, 0.8), lerp(cy, ey, 0.8)); c.stroke(); }
    }
  };
  birchTop(0, 11, 1.0); birchTop(1, 23, 1.1); birchTop(2, 37, 1.25);
  spruceTop(3, 5, 1, false); spruceTop(4, 15, 0.52, false); pineTop(5, 55); spruceTop(6, 25, 0.75, true); larchTop(7, 71);
}
// Atlaset: hvert treslag er 256 px bredt. Øverst (512 px) står treet sett fra siden, nederst (256 px) krona sett
// rett ovenfra. Toppbildet ligger på vannrette kort i treet, så skogen er rund og fyldig sett fra lufta.
const TREE_TOPH = 256, TREE_TOPV = TREE_TOPH / (512 + TREE_TOPH);
function treeTexture(kind = 'winter') {
  const W = 256, H = 512, cv = document.createElement('canvas'); cv.width = W * TREE_VARIANTS; cv.height = H + TREE_TOPH;
  const c = cv.getContext('2d'), snowy = kind === 'winter', leafy = kind === 'summer' || kind === 'fall';
  c.lineCap = 'round';
  const LEAF = kind === 'fall' ? [[214, 160, 40], [232, 192, 64], [204, 116, 32], [176, 142, 44], [190, 84, 30]] : [[66, 112, 44], [86, 134, 52], [52, 92, 38], [104, 146, 62], [74, 120, 46]];
  const birch = (ox, seed, stems, height, spread, crooked) => {
    const R = mulberry32(seed);
    // Krona: tusenvis av fine kvister ser på avstand ut som en lilla-brun dis. Den tegnes som klaser, tettest inne i krona,
    // så treet er fyldig også når de enkelte kvistene blir for tynne til å synes.
    if (!leafy) {
      // En svak dis i kvistfargen under alt (for svak til å synes nært), så krona får riktig farge når teksturen
      // skaleres ned på avstand i stedet for å bli mørk. Over den: tusenvis av korte, tynne kvister og små knopper.
      const cx = ox + W / 2, cy = H * (1 - height * 0.6), rx = W * 0.45 * spread, ry = H * height * 0.4;
      c.save(); c.translate(cx, cy); c.scale(1, ry / rx); const hz = c.createRadialGradient(0, 0, 0, 0, 0, rx); hz.addColorStop(0, 'rgba(104,84,86,0.07)'); hz.addColorStop(0.75, 'rgba(104,84,86,0.04)'); hz.addColorStop(1, 'rgba(104,84,86,0)'); c.fillStyle = hz; c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore();
      for (let i = 0; i < 1300; i++) {
        const a = R() * Math.PI * 2, rr = Math.pow(R(), 0.7), x = cx + Math.cos(a) * rx * rr, y = cy + Math.sin(a) * ry * rr * (Math.sin(a) > 0 ? 0.8 : 1);
        const al = (0.55 + R() * 0.35) * (1 - rr * 0.35), ang = -Math.PI / 2 + (R() - 0.5) * 2.4, l = 3 + R() * 7;
        c.strokeStyle = `rgba(${96 + R() * 22 | 0},${76 + R() * 14 | 0},${78 + R() * 12 | 0},${al.toFixed(2)})`; c.lineWidth = 0.8 + R() * 0.6;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l); c.stroke();
        if (R() < 0.5) { c.fillStyle = `rgba(${84 + R() * 20 | 0},${62 + R() * 12 | 0},${66 + R() * 10 | 0},${al.toFixed(2)})`; c.fillRect(x + Math.cos(ang) * l - 0.8, y + Math.sin(ang) * l - 0.8, 1.6, 1.6); }
        if (snowy && R() < 0.22) { c.strokeStyle = `rgba(242,246,250,${(0.6 + R() * 0.35).toFixed(2)})`; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, y - 0.8); c.lineTo(x + Math.cos(ang) * l * 0.6, y + Math.sin(ang) * l * 0.6 - 0.8); c.stroke(); }
      }
    }
    const twig = (x, y, ang, len, w, d) => {
      const x2 = x + Math.sin(ang) * len, y2 = y - Math.cos(ang) * len;
      c.strokeStyle = d >= 4 ? 'rgba(228,226,218,0.98)' : `rgba(${88 + d * 6},${70 + d * 4},${72 + d * 4},0.95)`;
      c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + x2) / 2 + (R() - 0.5) * len * 0.35, (y + y2) / 2, x2, y2); c.stroke();
      if (snowy && d >= 1 && R() < 0.62) { c.strokeStyle = 'rgba(246,249,252,0.96)'; c.lineWidth = w * 0.85; c.beginPath(); c.moveTo(x, y - w * 0.6); c.lineTo((x + x2) / 2, (y + y2) / 2 - w * 0.6); c.stroke(); }
      if (d <= 0 || w < 0.8) return;
      const k = R() < 0.55 ? 2 : 3;
      for (let i = 0; i < k; i++) twig(x2, y2, ang + (i - (k - 1) / 2) * 0.55 * spread + (R() - 0.5) * 0.5, len * (0.6 + R() * 0.22), w * 0.64, d - 1);
    };
    for (let s = 0; s < stems; s++) {
      const off = stems === 1 ? 0 : (s - (stems - 1) / 2) * 16;
      let x = ox + W / 2 + off + (R() - 0.5) * 6, y = H - 4, w = (stems === 1 ? 13 : 10) - s * 1.5;
      let lean = (stems === 1 ? 0 : (s - (stems - 1) / 2) * 0.16) + (R() - 0.5) * 0.08;
      const segs = Math.round(9 * height), seg = 44;
      for (let i = 0; i < segs; i++) {
        lean += (R() - 0.5) * crooked;
        const nx = x + Math.sin(lean) * seg, ny = y - Math.cos(lean) * seg;
        c.strokeStyle = 'rgb(234,232,224)'; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke();
        c.strokeStyle = 'rgba(150,140,130,0.35)'; c.lineWidth = w * 0.35; c.beginPath(); c.moveTo(x + w * 0.3, y); c.lineTo(nx + w * 0.3, ny); c.stroke();
        for (let m = 0; m < 3; m++) { c.fillStyle = 'rgba(28,26,28,0.9)'; c.fillRect(lerp(x, nx, R()) - w / 2, lerp(y, ny, R()), w * (0.4 + R() * 0.6), 2.2); }
        if (i > 1) twig(nx, ny, lean + (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.6) * spread, 34 + R() * 22, Math.max(1.6, w * 0.45), 5);
        x = nx; y = ny; w = Math.max(2, w * 0.86);
      }
      twig(x, y, lean, 30, 2.5, 5);
    }
    // Løv: klaser av blader over hele krona
    if (leafy) {
      const cx = ox + W / 2, cy = H * (1 - height * 0.6), rx = W * 0.42 * spread, ry = H * height * 0.36;
      for (let i = 0; i < 950; i++) {
        const a = R() * Math.PI * 2, r = Math.sqrt(R()), x = cx + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r;
        const col = LEAF[Math.floor(R() * LEAF.length)], sh = (0.75 + 0.35 * (1 - (y - cy + ry) / (2 * ry))) * (0.9 + 0.2 * clamp((cx - x) / rx, -1, 1));
        c.fillStyle = `rgba(${Math.round(col[0] * sh)},${Math.round(col[1] * sh)},${Math.round(col[2] * sh)},0.93)`;
        c.beginPath(); c.ellipse(x, y, 2.5 + R() * 4, 2 + R() * 3, R() * 3, 0, Math.PI * 2); c.fill();
      }
    }
  };
  birch(0, 11, 1, 1.0, 1.0, 0.12);
  birch(W, 23, 3, 0.9, 1.1, 0.18);
  birch(W * 2, 37, 2, 0.62, 1.3, 0.42);
  // Gran og smal fjellgran: lag på lag med greiner og tung snø på oversida. wf = hvor bred, st = avstand mellom lagene.
  const conifer = (ox, seed, wf, st, ghost) => {
    const R = mulberry32(seed), top = 14;
    c.fillStyle = 'rgb(56,40,30)'; c.fillRect(ox + W / 2 - 5, H * 0.62, 10, H * 0.38);
    for (let y = top; y < H - 34; y += st) {
      const t = (y - top) / (H - 34 - top), hw = 6 + t * W * 0.43 * wf * (0.85 + R() * 0.3);
      for (const side of [-1, 1]) {
        c.fillStyle = `rgb(${Math.round(30 + R() * 16)},${Math.round(52 + R() * 16)},${Math.round(34 + R() * 10)})`;
        c.beginPath(); c.moveTo(ox + W / 2, y - 4);
        c.quadraticCurveTo(ox + W / 2 + side * hw * 0.6, y + 2, ox + W / 2 + side * hw, y + 15 + t * 9);
        c.lineTo(ox + W / 2 + side * hw * 0.7, y + 22 + t * 6); c.lineTo(ox + W / 2, y + 17); c.fill();
        const sw = 6 + R() * 4;
        c.strokeStyle = snowy ? 'rgba(244,247,251,0.98)' : 'rgba(36,60,38,0.95)'; c.lineWidth = snowy ? sw : sw * 0.6;
        c.beginPath(); c.moveTo(ox + W / 2, y - 3); c.quadraticCurveTo(ox + W / 2 + side * hw * 0.6, y + 1, ox + W / 2 + side * hw * 0.95, y + 13 + t * 8); c.stroke();
        c.strokeStyle = snowy ? 'rgba(226,233,242,0.75)' : 'rgba(58,82,50,0.7)'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(ox + W / 2 + side * 6, y + 7); c.quadraticCurveTo(ox + W / 2 + side * hw * 0.5, y + 10, ox + W / 2 + side * hw * 0.8, y + 18 + t * 6); c.stroke();
        if (snowy && R() < 0.45) { c.fillStyle = 'rgba(245,248,252,0.95)'; c.beginPath(); c.ellipse(ox + W / 2 + side * hw * (0.3 + R() * 0.5), y + 4 + t * 5, 7 + R() * 6, 4, 0, 0, Math.PI * 2); c.fill(); }
      }
    }
    // Snøtre: rimet og snøen har bygd seg opp til store, hvite klumper rundt hele treet, med mørke glipper imellom
    if (ghost && snowy) {
      for (let i = 0; i < 70; i++) {
        const t = Math.pow(R(), 0.8), y = top + 10 + t * (H - 60), hw = (8 + t * W * 0.4 * wf) * (0.4 + R() * 0.6), x = ox + W / 2 + (R() * 2 - 1) * hw;
        const rx = 10 + t * 22 * R() + 6, ry = rx * (0.7 + R() * 0.4);
        c.fillStyle = 'rgba(196,208,224,0.95)'; c.beginPath(); c.ellipse(x + 2, y + 3, rx, ry, 0, 0, TAU); c.fill();
        c.fillStyle = `rgba(${242 + R() * 12 | 0},${245 + R() * 10 | 0},252,0.98)`; c.beginPath(); c.ellipse(x, y, rx * 0.92, ry * 0.9, 0, 0, TAU); c.fill();
      }
    }
  };
  conifer(W * 3, 5, 1, 14, false);
  conifer(W * 4, 15, 0.52, 11, false);
  conifer(W * 6, 25, 0.75, 13, true);
  // Furu: lang, rett stamme som er oransjebrun øverst, og en flat, klumpete krone med snø på
  {
    const ox = W * 5, R = mulberry32(55), cx = ox + W / 2;
    const tr = c.createLinearGradient(0, H * 0.25, 0, H); tr.addColorStop(0, 'rgb(176,98,52)'); tr.addColorStop(0.5, 'rgb(128,78,48)'); tr.addColorStop(1, 'rgb(70,52,40)');
    c.fillStyle = tr; c.beginPath(); c.moveTo(cx - 9, H); c.lineTo(cx - 4, H * 0.18); c.lineTo(cx + 4, H * 0.18); c.lineTo(cx + 9, H); c.fill();
    for (let i = 0; i < 6; i++) { const y = H * (0.22 + i * 0.07), sd = i % 2 ? 1 : -1; c.strokeStyle = 'rgb(110,70,44)'; c.lineWidth = 5 - i * 0.5; c.beginPath(); c.moveTo(cx, y + 30); c.quadraticCurveTo(cx + sd * 40, y + 10, cx + sd * (60 + R() * 30), y - 6); c.stroke(); }
    for (let i = 0; i < 16; i++) {
      const a = R(), x = cx + (R() * 2 - 1) * W * 0.4 * (0.5 + 0.5 * a), y = H * (0.08 + R() * 0.3), rx = 26 + R() * 26, ry = 14 + R() * 12;
      c.fillStyle = `rgb(${34 + R() * 14 | 0},${56 + R() * 16 | 0},${30 + R() * 10 | 0})`; c.beginPath(); c.ellipse(x, y, rx, ry, (R() - 0.5) * 0.4, 0, TAU); c.fill();
      for (let k = 0; k < 18; k++) { const q = R() * TAU; c.strokeStyle = 'rgba(48,78,40,0.9)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + Math.cos(q) * rx * 0.7, y + Math.sin(q) * ry * 0.7); c.lineTo(x + Math.cos(q) * (rx + 6), y + Math.sin(q) * (ry + 5)); c.stroke(); }
      if (snowy) { c.fillStyle = 'rgba(244,247,252,0.97)'; c.beginPath(); c.ellipse(x, y - ry * 0.45, rx * 0.85, ry * 0.45, 0, 0, TAU); c.fill(); }
    }
  }
  // Lerk: kjegleformet med tynne, vannrette greiner. Om vinteren naken og grå, om høsten gull, om sommeren lysegrønn.
  {
    const ox = W * 7, R = mulberry32(71), cx = ox + W / 2;
    c.strokeStyle = 'rgb(84,62,48)'; c.lineWidth = 9; c.beginPath(); c.moveTo(cx, H); c.lineTo(cx, 10); c.stroke();
    for (let y = 26; y < H - 40; y += 9) {
      const t = (y - 20) / (H - 60), len = 8 + t * W * 0.42 * (0.8 + R() * 0.4);
      for (const sd of [-1, 1]) {
        const ex = cx + sd * len, ey = y + 6 + t * 10 + (R() - 0.3) * 8;
        c.strokeStyle = `rgba(${96 + R() * 20 | 0},${78 + R() * 14 | 0},${66 + R() * 12 | 0},0.95)`; c.lineWidth = 2.6 - t; c.beginPath(); c.moveTo(cx, y); c.quadraticCurveTo(cx + sd * len * 0.5, y - 4, ex, ey); c.stroke();
        if (kind === 'summer' || kind === 'fall') {
          for (let k = 0; k < 10; k++) { const f = R(), x = lerp(cx, ex, f), yy = lerp(y, ey, f) + (R() - 0.5) * 10;
            c.fillStyle = kind === 'fall' ? `rgba(${214 + R() * 30 | 0},${150 + R() * 40 | 0},${40 + R() * 20 | 0},0.9)` : `rgba(${110 + R() * 30 | 0},${160 + R() * 30 | 0},${70 + R() * 20 | 0},0.9)`;
            c.beginPath(); c.ellipse(x, yy, 6 + R() * 5, 4 + R() * 3, 0, 0, TAU); c.fill(); }
        } else {
          // Kvister med små knopper, og litt snø på oversida om vinteren
          for (let k = 0; k < 6; k++) { const f = 0.2 + R() * 0.8, x = lerp(cx, ex, f), yy = lerp(y, ey, f); c.strokeStyle = 'rgba(110,88,72,0.8)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + sd * 8, yy + 6 + R() * 6); c.stroke(); }
          if (snowy && R() < 0.6) { c.strokeStyle = 'rgba(244,247,251,0.9)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(cx + sd * len * 0.2, y - 1.5); c.quadraticCurveTo(cx + sd * len * 0.5, y - 5, cx + sd * len * 0.8, ey - 3); c.stroke(); }
        }
      }
    }
  }
  treeTops(c, W, H, kind);
  return cv;
}
// Én granskvist sett ovenfra: midtribbe, sideskudd og tette barnåler, med snøklumper oppå om vinteren.
// Øverst i teksturen (128 px) er kvisten, nederst en hvit, tett stripe som kjernen og stammen bruker.
function frondTexture(snowy) {
  const W = 512, H = 160, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), R = mulberry32(snowy ? 91 : 93), mid = 64;
  c.fillStyle = '#fff'; c.fillRect(0, 128, W, 32);
  c.lineCap = 'round';
  const needle = (x, y, ang, len, shade) => {
    const g = 0.75 + R() * 0.5;
    c.strokeStyle = `rgb(${(28 + 24 * shade) * g | 0},${(52 + 40 * shade) * g | 0},${(24 + 14 * shade) * g | 0})`;
    c.lineWidth = 1.6 + R() * 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); c.stroke();
  };
  // Nålene langs en kvist: på begge sider, pekende litt framover
  const twig = (x0, y0, ang, len, shade) => {
    c.strokeStyle = 'rgb(70,52,36)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len); c.stroke();
    for (let t = 0; t < len; t += 2.6) {
      const x = x0 + Math.cos(ang) * t, y = y0 + Math.sin(ang) * t, nl = (7 + R() * 5) * (1 - t / len * 0.45);
      for (const sd of [-1, 1]) needle(x, y, ang + sd * (0.75 + R() * 0.5), nl, shade * (0.7 + 0.5 * t / len));
    }
  };
  // Sideskuddene, lengst ved roten og kortere mot spissen
  for (let x = 14; x < 486; x += 15 + R() * 6) {
    const f = x / 500, len = (54 * (1 - f * 0.75) + 8) * (0.85 + R() * 0.3);
    for (const sd of [-1, 1]) twig(x, mid + sd * 2, sd * (0.62 + R() * 0.35), len, 0.55 + R() * 0.45);
  }
  twig(4, mid, 0, 500, 0.8);
  if (snowy) {
    // Snøen ligger i klumper langs midten og ut på sideskuddene, med blålig skygge under hver klump
    for (let i = 0; i < 150; i++) {
      const x = 10 + R() * 480, f = x / 500, spread = (46 * (1 - f * 0.7) + 6) * Math.pow(R(), 1.6), y = mid + (R() < 0.5 ? -1 : 1) * spread;
      const rx = 7 + R() * 11 * (1 - f * 0.5), ry = rx * (0.45 + R() * 0.25);
      c.fillStyle = 'rgba(176,190,210,0.9)'; c.beginPath(); c.ellipse(x + 1, y + ry * 0.35, rx, ry, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = `rgba(${240 + R() * 12 | 0},${244 + R() * 10 | 0},250,0.97)`; c.beginPath(); c.ellipse(x, y - ry * 0.15, rx * 0.92, ry * 0.85, 0, 0, Math.PI * 2); c.fill();
    }
  }
  return cv;
}
// Gran i 3D (nær deg): en mørk kjerne med ekte kvister rundt. Hver kvist er to skrå flater (som et tak) med
// teksturen over, så greina har nåler i kanten og snø oppå. Høyde 1. aSnow sier hvor mye snø kjernen har.
function spruceGeo(o = {}) {
  // o.rw: bredde, o.T: antall lag, o.nb: kvister per lag nederst, o.ghost: snøtre (stor, hvit kjerne og få kvister), o.seed
  // o.lite: enklere utgave for trær lenger unna (færre lag og kvister, samme form)
  const RW = o.rw || 1, lite = !!o.lite, NB = Math.round((o.nb || 9) * (lite ? 0.62 : 1)), ghost = !!o.ghost;
  const P = [], Nn = [], C = [], S = [], UV = [], R = mulberry32(o.seed || 77), up = [0, 1, 0];
  const add = (p, n, c, sn, uv) => { P.push(p[0], p[1], p[2]); Nn.push(n[0], n[1], n[2]); C.push(c[0], c[1], c[2]); S.push(sn); UV.push(uv[0], uv[1]); };
  const nrm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // Trekant med forsiden opp (eller utover): byttes om den vender feil vei
  const tri = (A, B, Cc, outw) => {
    const fn = cross(sub(B.p, A.p), sub(Cc.p, A.p));
    const ok = fn[0] * outw[0] + fn[1] * outw[1] + fn[2] * outw[2] >= 0;
    for (const v of ok ? [A, B, Cc] : [A, Cc, B]) add(v.p, v.n, v.c, v.s, v.uv);
  };
  const CORE = [0.5, 0.1], bark = [0.24, 0.17, 0.12], dark = l => [0.085 * l, 0.16 * l, 0.075 * l];
  // Stammen
  const TS = lite ? 4 : 6;
  for (let k = 0; k < TS; k++) { const a0 = k / TS * TAU, a1 = (k + 1) / TS * TAU, r = 0.022;
    const v = (a, y) => ({ p: [Math.cos(a) * r, y, Math.sin(a) * r], n: [Math.cos(a), 0, Math.sin(a)], c: bark, s: 0, uv: CORE });
    const o = [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)];
    tri(v(a0, 0), v(a1, 0), v(a1, 0.5), o); tri(v(a0, 0), v(a1, 0.5), v(a0, 0.5), o); }
  const T = Math.round((o.T || 10) * (lite ? 0.6 : 1));
  for (let k = 0; k < T; k++) {
    const t = k / (T - 1), yb = 0.1 + t * 0.84, r = (0.25 * Math.pow(1 - t * 0.92, 1.05) + 0.02) * RW * (0.88 + R() * 0.24), rot = k * 1.37 + R();
    // Kjernen: en mørk kjegle innenfor kvistene, så treet er tett og ikke gjennomsiktig. Snøtreet har en stor, hvit kjerne.
    const sn = ghost ? 1 : 0.7 + R() * 0.3, cr = r * (ghost ? 0.95 : 0.6), ct = Math.min(1.02, yb + (ghost ? 0.17 : 0.2)), segs = (ghost ? 10 : 8) - (lite ? 3 : 0);
    const apex = { p: [0, ct, 0], n: [0, 1, 0], c: dark(1.1), s: sn * 0.9, uv: CORE };
    for (let i = 0; i < segs; i++) {
      const a0 = i / segs * TAU + rot, a1 = (i + 1) / segs * TAU + rot;
      const rv = a => { const w = ghost ? 0.8 + R() * 0.4 : 1; return { p: [Math.cos(a) * cr * w, yb - (ghost ? 0.02 : 0), Math.sin(a) * cr * w], n: nrm([Math.cos(a), 0.55, Math.sin(a)]), c: dark(0.8), s: sn * (ghost ? 0.85 : 0.35), uv: CORE }; };
      tri(apex, rv(a0), rv(a1), [Math.cos((a0 + a1) / 2), 0.5, Math.sin((a0 + a1) / 2)]);
    }
    // Kvistene: færre og kortere mot toppen. De nederste henger, de øverste peker litt opp.
    const nb = Math.max(ghost ? 2 : 4, Math.round((ghost ? 4 : NB) - t * (ghost ? 2 : NB * 0.55)));
    for (let i = 0; i < nb; i++) {
      const a = (i + (R() - 0.5) * 0.5) / nb * TAU + rot, ca = Math.cos(a), sa = Math.sin(a);
      const L = r * (1.05 + R() * 0.3) * (lite ? 1.12 : 1), droop = 0.42 - t * 0.6 + (R() - 0.5) * 0.15;
      const d = nrm([ca, -droop, sa]), tg = [-sa, 0, ca], th = 0.5 + R() * 0.15, hw = L * 0.36;
      const b = [ca * 0.02, yb + 0.03 + (R() - 0.5) * 0.03, sa * 0.02], tip = [b[0] + d[0] * L, b[1] + d[1] * L, b[2] + d[2] * L];
      const n = nrm([ca * 0.6, 0.85, sa * 0.6]), wc = [1, 1, 1];
      for (const sd of [1, -1]) {
        // Taket: fra midtribba skrår flaten ut til siden og nedover
        const E = nrm([tg[0] * sd * Math.cos(th), -Math.sin(th), tg[2] * sd * Math.cos(th)]);
        const ve = sd > 0 ? 1.0 : 0.2;
        const m0 = { p: b, n, c: wc, s: 0, uv: [0, 0.6] }, m1 = { p: tip, n, c: wc, s: 0, uv: [1, 0.6] };
        const e0 = { p: [b[0] + E[0] * hw * 0.7, b[1] + E[1] * hw * 0.7, b[2] + E[2] * hw * 0.7], n, c: wc, s: 0, uv: [0, ve] };
        const e1 = { p: [tip[0] + E[0] * hw, tip[1] + E[1] * hw, tip[2] + E[2] * hw], n, c: wc, s: 0, uv: [1, ve] };
        tri(m0, m1, e1, up); tri(m0, e1, e0, up);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aSnow', new THREE.Float32BufferAttribute(S, 1));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  return g;
}
// Furu i 3D: lang, rett stamme (oransjebrun øverst), noen tykke greiner, og en flat, klumpete krone av kvister
function pineGeo(o = {}) {
  const lite = !!o.lite;
  const P = [], Nn = [], C = [], S = [], UV = [], R = mulberry32(131);
  const add = (p, n, c, sn, uv) => { P.push(p[0], p[1], p[2]); Nn.push(n[0], n[1], n[2]); C.push(c[0], c[1], c[2]); S.push(sn); UV.push(uv[0], uv[1]); };
  const nrm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const tri = (A, B, Cc, outw) => { const fn = cross(sub(B.p, A.p), sub(Cc.p, A.p)), ok = fn[0] * outw[0] + fn[1] * outw[1] + fn[2] * outw[2] >= 0; for (const v of ok ? [A, B, Cc] : [A, Cc, B]) add(v.p, v.n, v.c, v.s, v.uv); };
  const CORE = [0.5, 0.1], dark = l => [0.1 * l, 0.16 * l, 0.07 * l];
  // Stamme og greiner som skrå sylindre med seks sider
  const limb = (a, b, r0, r1, c0, c1) => {
    const d = nrm(sub(b, a)), u = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], e1 = nrm(cross(d, u)), e2 = cross(d, e1);
    for (let k = 0; k < 6; k++) {
      const q0 = k / 6 * TAU, q1 = (k + 1) / 6 * TAU, rr = (q, r) => [Math.cos(q) * e1[0] * r + Math.sin(q) * e2[0] * r, Math.cos(q) * e1[1] * r + Math.sin(q) * e2[1] * r, Math.cos(q) * e1[2] * r + Math.sin(q) * e2[2] * r];
      const v = (q, base, r, c) => { const o = rr(q, r); return { p: [base[0] + o[0], base[1] + o[1], base[2] + o[2]], n: nrm(o), c, s: 0, uv: CORE }; };
      const o = rr((q0 + q1) / 2, 1);
      tri(v(q0, a, r0, c0), v(q1, a, r0, c0), v(q1, b, r1, c1), o); tri(v(q0, a, r0, c0), v(q1, b, r1, c1), v(q0, b, r0 * 0 + r1, c1), o);
    }
  };
  limb([0, 0, 0], [0, 0.45, 0], 0.03, 0.024, [0.3, 0.22, 0.17], [0.55, 0.3, 0.16]);
  limb([0, 0.45, 0], [0.01, 0.96, 0], 0.024, 0.01, [0.55, 0.3, 0.16], [0.62, 0.34, 0.18]);
  // Kroneklumpene: hver klump er en flat, mørk kjerne med kvister rundt, og snø oppå
  const NCL = lite ? 6 : 9;
  for (let i = 0; i < NCL; i++) {
    const t = i / (NCL - 1), a = i * 2.4 + R() * 0.6, rr = (0.06 + 0.15 * Math.sin(t * Math.PI) + R() * 0.04) * (i === NCL - 1 ? 0 : 1);
    const cy = 0.6 + t * 0.34 + (R() - 0.5) * 0.04, cx = Math.cos(a) * rr, cz = Math.sin(a) * rr, cs = 0.075 + R() * 0.035;
    if (rr > 0.02) limb([0, cy - 0.06, 0], [cx * 0.9, cy - 0.01, cz * 0.9], 0.009, 0.005, [0.5, 0.3, 0.18], [0.45, 0.3, 0.2]);
    // Kjernen: en flat, åttekantet pute
    const top = { p: [cx, cy + cs * 0.55, cz], n: [0, 1, 0], c: dark(1.05), s: 0.85, uv: CORE }, bot = { p: [cx, cy - cs * 0.3, cz], n: [0, -1, 0], c: dark(0.6), s: 0, uv: CORE };
    const OS = lite ? 5 : 8;
    for (let k = 0; k < OS; k++) {
      const q0 = k / OS * TAU, q1 = (k + 1) / OS * TAU;
      const rim = q => ({ p: [cx + Math.cos(q) * cs * 1.5, cy, cz + Math.sin(q) * cs * 1.5], n: nrm([Math.cos(q), 0.4, Math.sin(q)]), c: dark(0.85), s: 0.3, uv: CORE });
      tri(top, rim(q0), rim(q1), [0, 1, 0]); tri(bot, rim(q1), rim(q0), [0, -1, 0]);
    }
    // Kvister ut fra klumpen, som tak, litt gulere grønt enn grana
    const nk = lite ? 4 : 7, wc = [1.05, 1.03, 0.93];
    for (let k = 0; k < nk; k++) {
      const q = k / nk * TAU + R(), ca = Math.cos(q), sa = Math.sin(q), L = cs * (2.0 + R() * 0.6), d = nrm([ca, 0.05 - R() * 0.25, sa]), tg = [-sa, 0, ca], hw = L * 0.42, th = 0.45;
      const b = [cx + ca * cs * 0.4, cy + 0.01, cz + sa * cs * 0.4], tip = [b[0] + d[0] * L, b[1] + d[1] * L, b[2] + d[2] * L], n = nrm([ca * 0.5, 0.85, sa * 0.5]);
      for (const sd of [1, -1]) {
        const E = nrm([tg[0] * sd * Math.cos(th), -Math.sin(th), tg[2] * sd * Math.cos(th)]), ve = sd > 0 ? 1.0 : 0.2;
        const m0 = { p: b, n, c: wc, s: 0, uv: [0.15, 0.6] }, m1 = { p: tip, n, c: wc, s: 0, uv: [1, 0.6] };
        const e0 = { p: [b[0] + E[0] * hw * 0.7, b[1] + E[1] * hw * 0.7, b[2] + E[2] * hw * 0.7], n, c: wc, s: 0, uv: [0.15, ve] };
        const e1 = { p: [tip[0] + E[0] * hw, tip[1] + E[1] * hw, tip[2] + E[2] * hw], n, c: wc, s: 0, uv: [1, ve] };
        tri(m0, m1, e1, [0, 1, 0]); tri(m0, e1, e0, [0, 1, 0]);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aSnow', new THREE.Float32BufferAttribute(S, 1));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  return g;
}
// Tre kryssede plan; normalene peker utover og opp så lyset gir et rundt tre, og bunnen er litt mørkere
// tops: vannrette kort med krona sett ovenfra, [høyde, radius som andel av halve bredden]
function crossGeo(u0, u1, aspect, tops = []) {
  const p = [], uv = [], nr = [], col = [], idx = [];
  for (let q = 0; q < 3; q++) {
    const b = q * 4, a = q * Math.PI / 3, ax = Math.cos(a), az = Math.sin(a), w = aspect / 2;
    for (const [s, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
      p.push(ax * s * w, y, az * s * w); uv.push(s < 0 ? u0 : u1, TREE_TOPV + y * (1 - TREE_TOPV));
      const l = Math.hypot(ax * s * 0.8, 0.7, az * s * 0.8); nr.push(ax * s * 0.8 / l, 0.7 / l, az * s * 0.8 / l);
      const ao = y ? 1 : 0.72; col.push(ao, ao, ao);
    }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  topCards(p, uv, nr, col, idx, u0, u1, aspect / 2, tops);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}
// Vannrette kort med krona sett ovenfra. Det nederste er litt mørkere (skyggen fra kortene over).
function topCards(p, uv, nr, col, idx, u0, u1, hw, tops) {
  tops.forEach(([y, f], k) => {
    const b = p.length / 3, r = hw * f, ao = 0.86 + 0.12 * (k / Math.max(1, tops.length - 1));
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(sx * r, y, sz * r); uv.push(sx < 0 ? u0 : u1, sz < 0 ? TREE_TOPV : 0); nr.push(0, 1, 0); col.push(ao, ao, ao); }
    idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
  });
}
// Kortene ovenfra for hvert treslag: bjørkene har krona høyt, granene har lag på lag nedover
const TREE_TOPS = [[[0.62, 0.8], [0.8, 0.5]], [[0.6, 0.85], [0.78, 0.55]], [[0.5, 0.85], [0.7, 0.5]], [[0.26, 0.85], [0.5, 0.55], [0.72, 0.3]], [[0.26, 0.8], [0.55, 0.5]], [[0.8, 0.85]], [[0.3, 0.8], [0.6, 0.5]], [[0.3, 0.8], [0.6, 0.5]]];

/* ---------- Ekte bygninger ---------- */
const HOUSE_COL = [[0.55, 0.14, 0.11], [0.9, 0.9, 0.87], [0.86, 0.7, 0.32], [0.55, 0.63, 0.7], [0.32, 0.38, 0.33], [0.82, 0.78, 0.68], [0.68, 0.24, 0.16]];
const BIG_COL = [[0.72, 0.72, 0.7], [0.86, 0.85, 0.82], [0.58, 0.36, 0.28], [0.5, 0.53, 0.56], [0.8, 0.76, 0.66]];
// Stilen på byhusene etter stedet
const HOUSE_STYLE = { chamonix: 1, zermatt: 1, stanton: 1, alpinepeak: 1, whistler: 2, jackson: 2, niseko: 3 };
let HOUSE_ST = 0;
const houseStyle = () => HOUSE_STYLE[REGION.id] != null ? HOUSE_STYLE[REGION.id] : REGION.gen && Math.abs(REGION.gen.lat) < 50 && REGION.gen.shape === 'alpine' ? 1 : 0;
function buildBuildings() {
  HOUSE_ST = houseStyle(); U.uHouseStyle.value = HOUSE_ST;
  const P = [], Nn = [], C = [], I = [], S = [], idx = [];
  let v = 0;
  const vert = (x, y, z, nx, ny, nz, col, u, h, t, sg = null) => { P.push(x, y, z); Nn.push(nx, ny, nz); C.push(col[0], col[1], col[2]); I.push(u, h, t); if (sg) S.push(sg[0], sg[1], sg[2], sg[3]); else S.push(0, 0, 0, 0); return v++; };
  // Firkantet flate med forsiden opp: snur rekkefølgen så undersiden av takutstikket kan tegnes mørk
  const plane = (pa, pb, pc, pd, ya, yb, yc, yd, col, flat = 0, sg0 = null) => {
    const ux = pb[0] - pa[0], uy = yb - ya, uz = pb[1] - pa[1], wx = pd[0] - pa[0], wy = yd - ya, wz = pd[1] - pa[1];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz) || 1, flip = ny < 0;
    if (flip) { nx = -nx; ny = -ny; nz = -nz; }
    const sg = sg0 || [0, 0, flat, 0];
    const i0 = vert(pa[0], ya, pa[1], nx / l, ny / l, nz / l, col, 0, 0, 0, sg), i1 = vert(pb[0], yb, pb[1], nx / l, ny / l, nz / l, col, 0, 0, 0, sg);
    const i2 = vert(pc[0], yc, pc[1], nx / l, ny / l, nz / l, col, 0, 0, 0, sg), i3 = vert(pd[0], yd, pd[1], nx / l, ny / l, nz / l, col, 0, 0, 0, sg);
    if (flip) idx.push(i0, i2, i1, i0, i3, i2); else idx.push(i0, i1, i2, i0, i2, i3);
  };
  // Liten boks med vegger og tak, til piper og ventilasjonshus på taket
  const cube = (cx, cz, w, d, y0, y1, ang, col) => {
    const c = Math.cos(ang), s = Math.sin(ang), pt = (a, b) => [cx + a * c - b * s, cz + a * s + b * c];
    const q = [pt(-w / 2, -d / 2), pt(w / 2, -d / 2), pt(w / 2, d / 2), pt(-w / 2, d / 2)];
    for (let i = 0; i < 4; i++) {
      // Pipene og ventilasjonshusene merkes med midtpunktet og (negativt) størrelsen, så de kan krympe bort langt unna
      const a = q[i], b = q[(i + 1) % 4], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l, sg = [cx, cz, 3, -Math.max(w, d)];
      const a0 = vert(a[0], y0, a[1], nx, 0, nz, col, 0, 1, 1, sg), a1 = vert(b[0], y0, b[1], nx, 0, nz, col, l, 1, 1, sg), b1 = vert(b[0], y1, b[1], nx, 0, nz, col, l, 2, 1, sg), b0 = vert(a[0], y1, a[1], nx, 0, nz, col, 0, 2, 1, sg);
      idx.push(a0, b1, a1, a0, b0, b1);
    }
    plane(q[0], q[1], q[2], q[3], y1, y1, y1, y1, col, 1, [cx, cz, 1, -Math.max(w, d)]);
  };
  for (const B of BLDGS) {
    const p = B.pts, n = B.n;
    let base = 1e9, hi = -1e9, area = 0;
    for (let i = 0; i < n; i++) {
      const h = hAt(p[i * 2], p[i * 2 + 1]); base = Math.min(base, h); hi = Math.max(hi, h);
      const j = (i + 1) % n; area += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1];
    }
    if (hi < 0.8) continue;
    base -= 0.4;
    const top = Math.max(base + B.h, hi + B.h * 0.55), wh = top - base, sg = area > 0 ? 1 : -1, gable = n === 4 && B.kind <= 1;
    const r = hash2(B.id, 7), pal = B.kind === 0 || B.kind === 1 ? HOUSE_COL : BIG_COL;
    let col = pal[Math.floor(r * pal.length)];
    if (B.kind === 3) col = [0.93, 0.93, 0.9]; else if (B.kind === 4) col = [[0.45, 0.5, 0.55], [0.62, 0.6, 0.55], [0.3, 0.42, 0.52]][Math.floor(r * 3)];
    // Flate tak får en brystning rundt kanten, og inngangsdøra sitter på den lengste veggen
    const para = gable || B.kind === 3 ? 0 : B.kind >= 2 ? 0.7 : 0.35, wtop = wh + para;
    let longest = 0, li = -1;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = Math.hypot(p[j * 2] - p[i * 2], p[j * 2 + 1] - p[i * 2 + 1]); if (l > longest) { longest = l; li = i; } }
    let u = hash2(B.id, 3) * 5000;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = p[i * 2], az = p[i * 2 + 1], bx = p[j * 2], bz = p[j * 2 + 1];
      const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz) || 1, nx = sg * dz / len, nz = -sg * dx / len;
      const k = B.kind + (i === li && B.kind <= 1 ? 10 : 0), s0 = [0, len, k, wtop], s1 = [len, len, k, wtop];
      const a0 = vert(ax, base, az, nx, 0, nz, col, u, 0, 1 + wh, s0), a1 = vert(bx, base, bz, nx, 0, nz, col, u + len, 0, 1 + wh, s1);
      const b1 = vert(bx, top + para, bz, nx, 0, nz, col, u + len, wtop, 1 + wh, s1), b0 = vert(ax, top + para, az, nx, 0, nz, col, u, wtop, 1 + wh, s0);
      idx.push(a0, a1, b1, a0, b1, b0); u += len;
    }
    if (gable) {
      // Saltak på små firkantede hus, med takutstikk over veggene og gavlene
      const q = i => [p[(i % 4) * 2], p[(i % 4) * 2 + 1]];
      const l0 = Math.hypot(q(1)[0] - q(0)[0], q(1)[1] - q(0)[1]), l1 = Math.hypot(q(2)[0] - q(1)[0], q(2)[1] - q(1)[1]);
      const o = l0 >= l1 ? 0 : 1, short = Math.min(l0, l1), HS = HOUSE_ST;
      // Takformen følger stilen: slakt med store utstikk i Alpene, bratt i Nord-Amerika, lavt i Japan
      const rh = HS === 1 ? Math.min(3.0, short * (B.kind === 0 ? 0.25 : 0.17)) : HS === 2 ? Math.min(4.4, short * (B.kind === 0 ? 0.46 : 0.26)) : HS === 3 ? Math.min(2.2, short * 0.16) : Math.min(3.8, short * (B.kind === 0 ? 0.38 : 0.22));
      const A = q(o), Bq = q(o + 1), Cq = q(o + 2), D = q(o + 3);
      const m1 = [(Bq[0] + Cq[0]) / 2, (Bq[1] + Cq[1]) / 2], m2 = [(D[0] + A[0]) / 2, (D[1] + A[1]) / 2];
      const dir = (a, b) => { const x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
      const sh = (P0, d1, s1, d2, s2) => [P0[0] + d1[0] * s1 + d2[0] * s2, P0[1] + d1[1] * s1 + d2[1] * s2];
      const e = dir(A, Bq), o1 = dir(m2, A), o2 = dir(m1, Cq), ov = HS === 1 ? Math.min(1.25, short * 0.16) : HS === 3 ? Math.min(0.9, short * 0.12) : Math.min(0.5, short * 0.08), ge = HS === 1 ? Math.min(1.1, short * 0.14) : HS === 3 ? Math.min(0.6, short * 0.08) : Math.min(0.35, short * 0.05), drop = ov * rh / (short / 2);
      const M1 = sh(m1, e, ge, e, 0), M2 = sh(m2, e, -ge, e, 0);
      plane(sh(A, e, -ge, o1, ov), sh(Bq, e, ge, o1, ov), M1, M2, top - drop, top - drop, top + rh, top + rh, col);
      plane(sh(Cq, e, ge, o2, ov), sh(D, e, -ge, o2, ov), M2, M1, top - drop, top - drop, top + rh, top + rh, col);
      for (const [e0, e1, m] of [[Bq, Cq, m1], [D, A, m2]]) {
        const dx = e1[0] - e0[0], dz = e1[1] - e0[1], l = Math.hypot(dx, dz) || 1, sgn = [0, 0, B.kind, 0];
        const t0 = vert(e0[0], top, e0[1], sg * dz / l, 0, -sg * dx / l, col, 0, wh, 1 + wh, sgn), t1 = vert(e1[0], top, e1[1], sg * dz / l, 0, -sg * dx / l, col, 0, wh, 1 + wh, sgn);
        const t2 = vert(m[0], top + rh, m[1], sg * dz / l, 0, -sg * dx / l, col, 0, wh + rh, 1 + wh, sgn);
        idx.push(t0, t1, t2);
      }
      // Alpehytter med to etasjer: balkong langs gavlen i andre etasje (golv med snø, rekkverk med sprosser og blomster)
      if (HS === 1 && B.kind === 0 && wh > 4.6) {
        const y0 = base + 2.95, d = 1.15, a = sh(Bq, o1, -0.25, e, 0.04), b = sh(Cq, o2, -0.25, e, 0.04), a2 = sh(a, e, d, e, 0), b2 = sh(b, e, d, e, 0);
        plane(a, b, b2, a2, y0, y0, y0, y0, [0.3, 0.2, 0.12], 1);
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]), sgB = [0, L, 7, 1.1];
        for (const [p0, p1, len] of [[a2, b2, L], [a, a2, d], [b2, b, d]]) {
          const dx = p1[0] - p0[0], dz = p1[1] - p0[1], ll = Math.hypot(dx, dz) || 1, nx = dz / ll, nz = -dx / ll;
          const r0 = vert(p0[0], y0, p0[1], nx, 0, nz, col, 0, 0, 2.1, [0, len, 7, 1.1]), r1 = vert(p1[0], y0, p1[1], nx, 0, nz, col, 0, 0, 2.1, [len, len, 7, 1.1]);
          const r2 = vert(p1[0], y0 + 1.1, p1[1], nx, 0, nz, col, 0, 1.1, 2.1, [len, len, 7, 1.1]), r3 = vert(p0[0], y0 + 1.1, p0[1], nx, 0, nz, col, 0, 1.1, 2.1, [0, len, 7, 1.1]);
          idx.push(r0, r1, r2, r0, r2, r3);
        }
        void sgB;
      }
      // Pipe på de fleste bolighus
      if (B.kind === 0 && hash2(B.id, 11) < 0.7) {
        const f = hash2(B.id, 13) * 0.5 - 0.25, cx = lerp(m2[0], m1[0], 0.5 + f) + o1[0] * short * 0.12, cz = lerp(m2[1], m1[1], 0.5 + f) + o1[1] * short * 0.12;
        cube(cx, cz, 0.6, 0.6, top + rh * 0.5, top + rh + 0.8, Math.atan2(e[1], e[0]), [0.42, 0.22, 0.17]);
      }
    } else {
      const contour = []; for (let i = 0; i < n; i++) contour.push(new THREE.Vector2(p[i * 2], p[i * 2 + 1]));
      const tris = THREE.ShapeUtils.triangulateShape(contour, []);
      const b0 = v; for (let i = 0; i < n; i++) vert(p[i * 2], top, p[i * 2 + 1], 0, 1, 0, col, 0, 0, 0, [0, 0, para > 0 ? 1 : 0, 0]);
      // Taket skal vende opp, så undersiden ikke tegnes mørk ovenfra
      for (const t of tris) {
        const ax = p[t[0] * 2], az = p[t[0] * 2 + 1], cy = (p[t[1] * 2 + 1] - az) * (p[t[2] * 2] - ax) - (p[t[1] * 2] - ax) * (p[t[2] * 2 + 1] - az);
        if (cy >= 0) idx.push(b0 + t[0], b0 + t[1], b0 + t[2]); else idx.push(b0 + t[0], b0 + t[2], b0 + t[1]);
      }
      // Ventilasjonshus og trapperom på store flate tak
      if (B.kind >= 2 && B.kind !== 3 && Math.abs(area) / 2 > 260) {
        let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += p[i * 2]; cz += p[i * 2 + 1]; } cx /= n; cz /= n;
        const ang = Math.atan2(p[3] - p[1], p[2] - p[0]), sz = Math.min(5, Math.sqrt(Math.abs(area) / 2) * 0.18);
        if (inPoly(B, cx, cz)) cube(cx, cz, sz, sz * 0.7, top, top + 2.4, ang, [0.55, 0.56, 0.57]);
        const ox = cx + Math.cos(ang) * sz * 1.4, oz = cz + Math.sin(ang) * sz * 1.4;
        if (inPoly(B, ox, oz) && hash2(B.id, 17) < 0.7) cube(ox, oz, 1.6, 1.2, top, top + 1.1, ang, [0.62, 0.63, 0.64]);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
  g.setAttribute('aCol', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aInfo', new THREE.Float32BufferAttribute(I, 3)); g.setAttribute('aSeg', new THREE.Float32BufferAttribute(S, 4));
  g.setIndex(v > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  regionGroup.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: BLDG_VS, fragmentShader: BLDG_FS, side: THREE.DoubleSide, extensions: { derivatives: true } })));
}
// Bruer som eget dekke, med Tromsøbrua som høy bue over sundet
function buildBridges() {
  const P = [], idx = []; let v = 0, longest = null;
  const mat = new THREE.MeshLambertMaterial({ color: 0xB9BEC2 });
  const pillars = [];
  for (const R of ROADS) {
    if (!R.bridge) continue;
    const pts = []; let L = 0;
    for (let i = 0; i < R.n; i++) { const x = R.pts[i * 2], z = R.pts[i * 2 + 1]; if (i) L += dist2d(x, z, pts[i - 1].x, pts[i - 1].z); pts.push({ x, z, d: L }); }
    if (L < 4) continue;
    const h0 = Math.max(hAt(pts[0].x, pts[0].z), 0.7), h1 = Math.max(hAt(pts[pts.length - 1].x, pts[pts.length - 1].z), 0.7), H = L > 300 ? 38 : 1.2;
    const w = [0, 13, 8, 5, 3][R.cls] / 2;
    // tett sampling langs brua
    const sm = [];
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], k = Math.max(1, Math.ceil((b.d - a.d) / 15)); for (let s = 0; s < k; s++) { const t = s / k; sm.push({ x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), d: lerp(a.d, b.d, t) }); } }
    sm.push(pts[pts.length - 1]);
    sm.forEach((s, k) => {
      const q0 = sm[Math.max(k - 1, 0)], q1 = sm[Math.min(k + 1, sm.length - 1)];
      let tx = q1.x - q0.x, tz = q1.z - q0.z; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      const t = s.d / L, y = Math.max(lerp(h0, h1, t) + H * Math.sin(Math.PI * t), hAt(s.x, s.z)) + 0.8;
      P.push(s.x - tz * w, y, s.z + tx * w, s.x + tz * w, y, s.z - tx * w);
      if (k) { const a = v + (k - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      if (H > 2 && k % 5 === 2 && hAt(s.x, s.z) < 1) pillars.push([s.x, s.z, y]);
    });
    v += sm.length * 2;
    if (!longest || L > longest.L) longest = { L, x: sm[Math.floor(sm.length / 2)].x, z: sm[Math.floor(sm.length / 2)].z };
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.material.side = THREE.DoubleSide; regionGroup.add(m);
  for (const [x, z, y] of pillars) regionGroup.add(box(2.6, y + 6, 4, mat, x, (y - 6) / 2, z));
  if (REGION.id === 'tromsdalen' && longest && longest.L > 400) LANDMARKS.push({ name: 'Tromsø Bridge', x: longest.x, z: longest.z, kind: 'place' });
}

/* ---------- Bygg-modeller ---------- */
function box(w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }
function roofPrism(w, h, d, mat) {
  const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, h); sh.lineTo(-w / 2, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2);
  return new THREE.Mesh(g, mat);
}
function buildLandmarkModels() {
  if (!META.cathedral) return;
  const c = META.cathedral, g = new THREE.Group(), y = hAt(c.x, c.z);
  for (let i = 0; i < 6; i++) { const r = roofPrism(22 - i * 2.4, 34 - i * 4.2, 6, MAT.white); r.position.z = -15 + i * 6; g.add(r); }
  g.position.set(c.x, y - 0.5, c.z); g.rotation.y = (c.rot || 0.6) + Math.PI / 2; regionGroup.add(g);
}
function buildBldgMesh(B) {
  const g = new THREE.Group(), y = B.base != null ? B.base : hAt(B.x, B.z);
  if (!MAT.found) { MAT.found = new THREE.MeshLambertMaterial({ color: 0x8C9196 }); MAT.gravel = new THREE.MeshLambertMaterial({ color: 0x6F757A }); }
  const [fw, fd] = BLDG_SIZE[B.type] || [12, 10];
  // Grunnmur som går godt ned i bakken, så bygget aldri svever
  // Barneområdet ligger på snø, ikke på grunnmur
  if (B.type === 'kids' && !MAT.snowpad) MAT.snowpad = new THREE.MeshLambertMaterial({ color: 0xEEF3F8 });
  const KIT = Object.assign({ cafe: kitCafe, rental: kitRental, shop: kitShop, hotel: kitHotel, toprest: kitTopRest, kennel: kitKennel, scooter: kitScooter, busstop: kitBusStop, station: kitStation }, VILLAGE_KIT);
  if (KIT[B.type] || B.type === 'range') g.add(kitPad(fw + 0.8, fd + 0.8, GL));
  else if (B.type !== 'parking' && B.type !== 'cabins') g.add(box(fw + 0.8, 6, fd + 0.8, B.type === 'kids' ? MAT.snowpad : MAT.found, 0, 0.95 - 3, 0));
  if (KIT[B.type]) KIT[B.type](g, B);
  else if (B.type === 'parking') {
    g.add(box(65, 4, 41, MAT.gravel, 0, 0.75 - 2, 0));
    const p = new THREE.Mesh(new THREE.PlaneGeometry(64, 40), new THREE.MeshLambertMaterial({ color: 0x5E666C }));
    p.rotation.x = -Math.PI / 2; p.position.y = 0.78; g.add(p);
    g.add(parkingCars(B)); kitParkingLamps(g);
  } else if (B.type === 'range') {
    kitRangeHouse(g); buildRangeExtras(B, g);
  } else if (B.type === 'kids') kidsMesh(B, g);
  else if (B.type === 'cabins') kitCabins(g, B);
  g.position.set(B.x, y - 0.6, B.z); g.rotation.y = B.rot || 0;
  scene.add(g); B.mesh = g;
}
function removeMesh(o, key = 'mesh') {
  const m = o[key]; if (!m) return;
  scene.remove(m);
  m.traverse(c => { if (c.geometry) c.geometry.dispose(); });
  o[key] = null;
}

/* ---------- Løypebånd ---------- */
// Snøflaten i løypa: den glatte flaten som fysikken bruker (aldri under terrengtrekantene), pluss løftet
function pisteY(x, z, lift = 0.35) { return (typeof hT === 'function' ? Math.max(hT(x, z), hAt(x, z)) : hAt(x, z)) + lift; }
// Glatt normal fra den samme flaten, så lyset ikke knekker langs trekantkantene
function pisteN(x, z) {
  if (typeof hT !== 'function') return normalAt(x, z);
  const e = 2, gx = (hT(x + e, z) - hT(x - e, z)) / (2 * e), gz = (hT(x, z + e) - hT(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz);
  return { x: -gx / l, y: 1 / l, z: -gz / l };
}
function ribbonGeometry(samples, width, lift = 0.35) {
  // Punkter på tvers omtrent hver 4. meter, så båndet følger formen uten en skarp knekk på midten
  const nS = samples.length, A = clamp(Math.round(width / 4) + 1, 5, 15);
  const pos = new Float32Array(nS * A * 3), nrm = new Float32Array(nS * A * 3), uv = new Float32Array(nS * A * 2), idx = [];
  for (let k = 0; k < nS; k++) {
    const p = samples[k], q0 = samples[Math.max(k - 1, 0)], q1 = samples[Math.min(k + 1, nS - 1)];
    let tx = q1.x - q0.x, tz = q1.z - q0.z; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    for (let a = 0; a < A; a++) {
      const u = a / (A - 1), off = (u - 0.5) * width, x = p.x - tz * off, z = p.z + tx * off, n = pisteN(x, z), o = (k * A + a);
      pos[o * 3] = x; pos[o * 3 + 1] = pisteY(x, z, lift); pos[o * 3 + 2] = z;
      nrm[o * 3] = n.x; nrm[o * 3 + 1] = n.y; nrm[o * 3 + 2] = n.z;
      uv[o * 2] = u; uv[o * 2 + 1] = p.d / width;
    }
  }
  for (let k = 0; k < nS - 1; k++) for (let a = 0; a < A - 1; a++) {
    const i0 = k * A + a, i1 = i0 + 1, i2 = i0 + A, i3 = i2 + 1;
    idx.push(i0, i1, i2, i1, i3, i2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
function pisteMaterial(hex, preview, width = 30, mogul = false) {
  return new THREE.ShaderMaterial({
    uniforms: Object.assign({}, U, { uColor: { value: new THREE.Color(hex) }, uSel: { value: 0 }, uOpen: { value: 1 }, uPreview: { value: preview ? 1 : 0 }, uWidth: { value: width }, uMogul: { value: mogul ? 1 : 0 },
      uWear: { value: 0 }, uIce: { value: 0 }, uSlush: { value: 0 }, uFreshP: { value: 0 }, uDirt: { value: 0 }, uXC: { value: 0 } }),
    vertexShader: VS_WORLD, fragmentShader: PISTE_FS, transparent: true, depthWrite: !preview,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, extensions: { derivatives: true },
  });
}
// Løypestikker langs begge kanter, i vanskelighetsgradens farge med refleks på toppen. Følger løypa og skjules med den om sommeren.
// Stikkene langs kanten, en hver 22. meter på hver side. De ligger i biter på rundt 250 m: da hoppes det over
// bitene som er utenfor bildet (også i skyggene), og på ski de som er så langt unna at stikkene er under en piksel.
const MARK_FAR = 520;
function pisteMarkers(P) {
  const g = new THREE.Group(), col = new THREE.Color(P.sled ? SLED.hex : DIFF[P.diff].hex), c = [col.r, col.g, col.b], refl = [0.95, 0.96, 0.98], S = P.samples;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  let parts = [], sx = 0, sz = 0, sn = 0, next = S.length > 2 ? S[2].d : 0, cut = next + 250;
  const flush = () => { if (!parts.length) return; const m = new THREE.Mesh(mergeParts(parts), mat); m.userData.markC = [sx / sn, sz / sn]; g.add(m); parts = []; sx = sz = sn = 0; };
  for (let k = 2; k < S.length - 2; k++) {
    if (S[k].d < next) continue;
    next = S[k].d + 22;
    const p = S[k], q0 = S[k - 1], q1 = S[k + 1], tl = Math.hypot(q1.x - q0.x, q1.z - q0.z) || 1, tx = (q1.x - q0.x) / tl, tz = (q1.z - q0.z) / tl;
    for (const s of [-1, 1]) {
      const off = s * (P.width / 2 + 0.6), x = p.x - tz * off, z = p.z + tx * off, y = hAt(x, z);
      parts.push([new THREE.CylinderGeometry(0.045, 0.05, 1.7, 6), mtx(x, y + 0.85, z), c]);
      parts.push([new THREE.CylinderGeometry(0.052, 0.052, 0.22, 6), mtx(x, y + 1.55, z), refl]);
    }
    sx += p.x; sz += p.z; sn++;
    if (S[k].d > cut) { flush(); cut = S[k].d + 250; }
  }
  flush();
  return g;
}
// Hver ramme på ski: bare stikkene i nærheten, bygg innenfor 1,3 km og parkelementer innenfor 750 m tegnes. Et hus har
// mange deler (vegger, tak, vinduer, pynt), så en landsby langt nede i dalen kostet hundrevis av tegnekall i hvert bilde
// selv om husene bare var noen få piksler. I byggemodus (og med delt skjerm) står alt.
const BLDG_FAR = 1300, PARK_FAR = 750;
function markersFar() {
  if (!G || !G.slopes) return;
  const all = mode !== 'ski' || (typeof splitOn === 'function' && splitOn()), cp = camera.position, lim = MARK_FAR * MARK_FAR;
  for (const P of G.slopes) {
    const R = P.ribbon; if (!R) continue;
    for (const grp of R.children) for (const m of grp.children) { const q = m.userData.markC; if (q) m.visible = all || (q[0] - cp.x) ** 2 + (q[1] - cp.z) ** 2 < lim; }
  }
  const bl = BLDG_FAR * BLDG_FAR, pl = PARK_FAR * PARK_FAR;
  if (G.bldgs) for (const B of G.bldgs) if (B.mesh) B.mesh.visible = all || (B.x - cp.x) ** 2 + (B.z - cp.z) ** 2 < bl;
  if (G.park) for (const o of G.park) if (o.mesh) { const x = o.cx != null ? o.cx : o.x, z = o.cz != null ? o.cz : o.z; o.mesh.visible = all || (x - cp.x) ** 2 + (z - cp.z) ** 2 < pl; }
}
// Blå sikkerhetsnett langs kanten der det er farlig å havne utenfor: i yttersvingen, over bratte kanter, mot tett skog og steiner
// Sikkerhetsnett: mykt, finmasket nett som henger mellom stolper, med en sydd kant oppe og nede. Rennløypene har røde nett,
// de vanlige løypene blå. På avstand blir maskene en gjennomsiktig farge, som ekte nett.
let netMat = null, netPostMat = null, netBanMat = null;
function netTex(r, g, b) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const c = cv.getContext('2d');
  c.strokeStyle = `rgba(${r},${g},${b},0.92)`; c.lineWidth = 1.7;
  for (let i = -128; i <= 256; i += 9) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 128, 128); c.stroke(); c.beginPath(); c.moveTo(i, 128); c.lineTo(i + 128, 0); c.stroke(); }
  // Kanten oppe (tau og bånd) og nede
  c.fillStyle = `rgb(${r * 0.55 | 0},${g * 0.55 | 0},${b * 0.55 | 0})`; c.fillRect(0, 0, 128, 7); c.fillRect(0, 123, 128, 5);
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(0, 2, 128, 1);
  const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
function netMaterial(red) {
  if (!netMat) {
    const m = t => new THREE.MeshLambertMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, alphaTest: 0.02 });
    netMat = { red: m(netTex(212, 38, 34)), blue: m(netTex(30, 92, 210)) };
    netPostMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  }
  return red ? netMat.red : netMat.blue;
}
// Bannere på nettene: egne design (ingen ekte merker): spillets navn, artisten, og fjellet
function netBannerMaterial() {
  if (netBanMat) return netBanMat;
  const W = 512, H = 128, cv = document.createElement('canvas'); cv.width = W; cv.height = H * 4;
  const c = cv.getContext('2d');
  const D = [
    { bg: '#13212B', fg: '#FFFFFF', ac: '#E5484D', txt: 'STOMP IT', sub: 'SLOPESTYLE · ALPINE · BIG AIR' },
    { bg: '#E5484D', fg: '#FFFFFF', ac: '#13212B', txt: 'PIVAN', sub: 'ON THE RADIO · NOW PLAYING' },
    { bg: '#F4F1EA', fg: '#13212B', ac: '#2F86C9', txt: 'SKI SAFE', sub: 'STAY IN CONTROL · LOOK UPHILL' },
    { bg: '#2F86C9', fg: '#FFFFFF', ac: '#F4C430', txt: 'MOUNTAIN CUP', sub: 'RACE SERIES' },
  ];
  D.forEach((d, i) => {
    const y = i * H; c.fillStyle = d.bg; c.fillRect(0, y, W, H);
    c.fillStyle = d.ac; c.fillRect(0, y + H - 14, W, 14); c.beginPath(); c.moveTo(0, y); c.lineTo(46, y); c.lineTo(0, y + 46); c.fill();
    c.fillStyle = d.fg; c.font = '900 64px Arial Black, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(d.txt, W / 2, y + H * 0.4, W - 60);
    c.font = '700 17px Arial, sans-serif'; c.globalAlpha = 0.85; c.fillText(d.sub, W / 2, y + H * 0.76, W - 60); c.globalAlpha = 1;
    // Øyer til strikkene i hjørnene
    c.fillStyle = 'rgba(200,200,200,0.9)'; for (const [ex, ey] of [[10, 10], [W - 10, 10], [10, H - 24], [W - 10, H - 24]]) { c.beginPath(); c.arc(ex, y + ey, 4, 0, TAU); c.fill(); }
  });
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 8;
  netBanMat = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide });
  return netBanMat;
}
function pisteNets(P) {
  const S = P.samples, n = S.length; if (n < 8) return null;
  const off = P.width / 2 + 1.7, mark = [new Uint8Array(n), new Uint8Array(n)];
  const head = k => { const a = S[Math.max(0, k - 3)], b = S[Math.min(n - 1, k + 3)]; return Math.atan2(b.x - a.x, b.z - a.z); };
  for (let k = 2; k < n - 2; k++) {
    const q0 = S[k - 1], q1 = S[k + 1], tl = Math.hypot(q1.x - q0.x, q1.z - q0.z) || 1, tx = (q1.x - q0.x) / tl, tz = (q1.z - q0.z) / tl;
    let dh = head(Math.min(n - 1, k + 4)) - head(Math.max(0, k - 4)); while (dh > Math.PI) dh -= TAU; while (dh < -Math.PI) dh += TAU;
    for (let si = 0; si < 2; si++) {
      const s = si ? 1 : -1, ex = S[k].x - tz * s * off, ez = S[k].z + tx * s * off, fx = ex - tz * s * 6, fz = ez + tx * s * 6;
      if (!inMap(fx, fz, 5)) continue;
      const [ci, cj] = cellOf(fx, fz), drop = hAt(ex, ez) - hAt(fx, fz);
      // Svinger mot venstre (dh > 0) har yttersiden til høyre (s = -1)
      const outside = Math.abs(dh) > 0.32 && Math.sign(dh) === -s;
      if (outside || drop > 3.2 || FOREST[ci * N + cj] > 150 || ROCK[ci * N + cj] > 110) mark[si][k] = 1;
    }
  }
  // Rennløypene (de ferdige løypene) har røde nett, anlegget ditt blå
  const P3 = [], UV = [], idx = [], posts = [], banners = [], red = typeof PLAY !== 'undefined' && !!PLAY, NH = red ? 1.8 : 1.5;
  let nPost = 0;
  for (let si = 0; si < 2; si++) {
    const s = si ? 1 : -1, m = mark[si];
    // Fyll små hull og dropp korte biter, så nettene står i sammenhengende lengder
    for (let k = 1; k < n - 1; k++) if (!m[k] && m[k - 1] && (m[k + 1] || m[k + 2])) m[k] = 1;
    let k = 0;
    while (k < n) {
      if (!m[k]) { k++; continue; }
      let e = k; while (e < n && m[e]) e++;
      if (S[e - 1].d - S[k].d >= 18) {
        const a = Math.max(1, k - 1), b = Math.min(n - 2, e);
        let u = 0, prev = null, lastPost = -1e9;
        for (let j = a; j <= b; j++) {
          const q0 = S[j - 1], q1 = S[j + 1], tl = Math.hypot(q1.x - q0.x, q1.z - q0.z) || 1, tx = (q1.x - q0.x) / tl, tz = (q1.z - q0.z) / tl;
          const x = S[j].x - tz * s * off, z = S[j].z + tx * s * off, y = hAt(x, z);
          if (prev) u += Math.hypot(x - prev.x, z - prev.z);
          const v0 = P3.length / 3;
          // Nettet henger litt ned mellom stolpene, og står litt på skrå ut mot løypa nederst
          const f = clamp((u - lastPost) / 4, 0, 1), sag = 4 * f * (1 - f) * 0.1, lean = 0.12;
          P3.push(x + tz * s * lean, y + 0.08, z - tx * s * lean, x, y + NH - sag, z); UV.push(u / 1.3, 0, u / 1.3, 1);
          if (prev) idx.push(v0 - 2, v0, v0 - 1, v0 - 1, v0, v0 + 1);
          if (u - lastPost > 4) {
            lastPost = u; posts.push([new THREE.CylinderGeometry(0.03, 0.035, NH + 0.15, 6), mtx(x, y + (NH + 0.15) / 2, z), [0.1, 0.11, 0.13]]);
            posts.push([new THREE.CylinderGeometry(0.075, 0.075, 0.9, 8), mtx(x, y + 0.6, z), red ? [0.8, 0.12, 0.1] : [0.12, 0.3, 0.7]]);
            // Et banner på hver sjette stolpe, hengt foran nettet mot løypa
            if (++nPost % 6 === 3 && b - j > 6) {
              const B0 = [x + tz * s * 0.05, z - tx * s * 0.05];
              banners.push({ x0: B0[0], z0: B0[1], tx, tz, s, k: (nPost >> 1) % 4 });
            }
          }
          prev = { x, z };
        }
      }
      k = e;
    }
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(idx); g.computeVertexNormals();
  // Nettet er nesten gjennomsiktig og kaster ikke skygge (en full skygge ble en skarp strek langs løypa). Stolpene gjør det.
  const net = new THREE.Mesh(g, netMaterial(red)); net.renderOrder = 2; net.userData.noShadow = true;
  if (posts.length) net.add(new THREE.Mesh(mergeParts(posts), netPostMat));
  // Bannerne: 4 m brede og 0,9 m høye, festet til stolpene
  if (banners.length) {
    const bp = [], bu = [], bi = [];
    for (const B of banners) {
      const v0 = bp.length / 3, w = 4, x1 = B.x0 + B.tx * w, z1 = B.z0 + B.tz * w, y0 = hAt(B.x0, B.z0), y1 = hAt(x1, z1), v = B.k / 4;
      bp.push(B.x0, y0 + 0.3, B.z0, x1, y1 + 0.3, z1, x1, y1 + 1.2, z1, B.x0, y0 + 1.2, B.z0);
      const flip = B.s > 0; bu.push(flip ? 1 : 0, 1 - v - 0.25, flip ? 0 : 1, 1 - v - 0.25, flip ? 0 : 1, 1 - v, flip ? 1 : 0, 1 - v);
      bi.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3);
    }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setIndex(bi); bg.computeVertexNormals();
    net.add(new THREE.Mesh(bg, netBannerMaterial()));
  }
  return net;
}
function buildSlopeMesh(P) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(ribbonGeometry(P.samples, P.width), pisteMaterial(P.bike ? BIKE.hex : P.sled ? SLED.hex : DIFF[P.diff].hex, false, P.width, P.diff === 3 && !P.sled && !P.bike));
  if (P.bike) m.material.uniforms.uDirt.value = 1;
  if (!P.bike) m.add(pisteMarkers(P));
  const nt = !P.bike && !P.sled ? pisteNets(P) : null; if (nt) g.add(nt);
  m.renderOrder = 1; g.add(m, pisteSign(P));
  scene.add(g); P.mesh = g; P.ribbon = m;
}

// Parkerte biler: karosseri, kupé med ruter, hjul og lys. Merket plasser, og noen står tomme.
const CAR_COLS = [[0.92, 0.93, 0.94], [0.08, 0.09, 0.1], [0.55, 0.57, 0.6], [0.72, 0.74, 0.76], [0.12, 0.2, 0.38], [0.55, 0.1, 0.09], [0.2, 0.3, 0.22], [0.36, 0.38, 0.4]];
function parkingCars(B) {
  const parts = [], glass = [0.12, 0.16, 0.2], tyre = [0.07, 0.07, 0.08], line = [0.9, 0.9, 0.86], head = [0.95, 0.93, 0.8], tail = [0.7, 0.08, 0.06], y0 = 0.79;
  for (let row = 0; row < 3; row++) for (let i = 0; i < 11; i++) {
    const x = -28 + i * 5.6, z = [-13, 0, 13][row], r = hash2(B.id * 7 + row, i), facing = row === 1 ? (i % 2 ? 1 : -1) : row ? -1 : 1;
    parts.push([new THREE.BoxGeometry(0.12, 0.02, 5.2), mtx(x - 2.8, y0 + 0.01, z), line]);
    if (r < 0.22) continue;
    const c = CAR_COLS[Math.floor(hash2(i * 3 + row, B.id) * CAR_COLS.length)], suv = hash2(i, row * 11 + B.id) < 0.35, L = suv ? 4.7 : 4.4, H = suv ? 0.85 : 0.7;
    parts.push([new THREE.BoxGeometry(1.8, H, L), mtx(x, y0 + 0.3 + H / 2, z), c]);
    parts.push([new THREE.BoxGeometry(1.6, 0.62, L * 0.55), mtx(x, y0 + 0.3 + H + 0.3, z - facing * 0.25), c]);
    parts.push([new THREE.BoxGeometry(1.64, 0.46, L * 0.5), mtx(x, y0 + 0.3 + H + 0.28, z - facing * 0.25), glass]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push([new THREE.CylinderGeometry(0.33, 0.33, 0.24, 10), mtx(x + sx * 0.82, y0 + 0.33, z + sz * L * 0.33, 0, 0, Math.PI / 2), tyre]);
    for (const sx of [-1, 1]) { parts.push([new THREE.BoxGeometry(0.34, 0.12, 0.04), mtx(x + sx * 0.6, y0 + 0.62, z + facing * L / 2), head]); parts.push([new THREE.BoxGeometry(0.34, 0.12, 0.04), mtx(x + sx * 0.6, y0 + 0.65, z - facing * L / 2), tail]); }
  }
  return new THREE.Mesh(mergeParts(parts), new THREE.MeshLambertMaterial({ vertexColors: true }));
}

/* ---------- Trær nær kamera/skiløper ---------- */
let treeFocus = { x: 1e9, z: 1e9, r: 0 };
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
const _tbuf = new Float32Array(32), _tcol = new THREE.Color(), _rbuf = new Float32Array(32);
// b: et punkt til (spiller 2 på delt skjerm) som også får trær rundt seg. Steinene følger med, innenfor en mindre radius.
/* ---------- Terrenget i biter, med detaljnivå etter avstand ---------- */
// Kartet deles i 8 × 8 biter som deler de samme punktene (samme minne på skjermkortet). Hver bit har tre utgaver av
// trekantene: full oppløsning, annethvert punkt og hvert fjerde. Nær kameraet brukes full, lenger unna de grovere.
// Kantene på hver bit har alltid full oppløsning og sys sammen med det grovere nettet innenfor, så nabobitene
// passer nøyaktig sammen uansett nivå (ingen sprekker). Bitene utenfor synsfeltet tegnes ikke.
const TCH = { list: [], C: 80, D: [1000, 2400] };
function chunkIndex(i0, i1, j0, j1, s) {
  const out = [], V = (p) => p[0] * N + p[1];
  // Samme vei rundt som resten av terrenget, så forsiden vender opp
  const tri = (a, b, c) => { const cr = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]); if (!cr) return; if (cr < 0) out.push(V(a), V(b), V(c)); else out.push(V(a), V(c), V(b)); };
  if (s === 1 || i1 - i0 < 3 * s || j1 - j0 < 3 * s) {
    for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) { tri([i, j], [i + 1, j], [i, j + 1]); tri([i, j + 1], [i + 1, j], [i + 1, j + 1]); }
    return new Uint32Array(out);
  }
  const lines = (a, b) => { const L = []; for (let v = a + s; v <= b - s; v += s) L.push(v); if (L[L.length - 1] !== b - s) L.push(b - s); return L; };
  const R = lines(i0, i1), Cc = lines(j0, j1);
  for (let a = 0; a < R.length - 1; a++) for (let c = 0; c < Cc.length - 1; c++) { tri([R[a], Cc[c]], [R[a + 1], Cc[c]], [R[a], Cc[c + 1]]); tri([R[a], Cc[c + 1]], [R[a + 1], Cc[c]], [R[a + 1], Cc[c + 1]]); }
  // Kantene: den fine ytterkanten og den grove innerkanten flettes sammen som en glidelås
  const zip = (O, I, t) => { let i = 0, k = 0; while (i < O.length - 1 || k < I.length - 1) { if (k === I.length - 1 || (i < O.length - 1 && t(O[i + 1]) <= t(I[k + 1]))) { tri(O[i], O[i + 1], I[k]); i++; } else { tri(O[i], I[k + 1], I[k]); k++; } } };
  const row = (i, a, b) => { const L = []; for (let j = a; j <= b; j++) L.push([i, j]); return L; }, col = (j, a, b) => { const L = []; for (let i = a; i <= b; i++) L.push([i, j]); return L; };
  zip(row(i0, j0, j1), Cc.map(j => [R[0], j]), p => p[1]);
  zip(row(i1, j0, j1), Cc.map(j => [R[R.length - 1], j]), p => p[1]);
  zip(col(j0, i0, i1), R.map(i => [i, Cc[0]]), p => p[0]);
  zip(col(j1, i0, i1), R.map(i => [i, Cc[Cc.length - 1]]), p => p[0]);
  return new Uint32Array(out);
}
function buildTerrainChunks(geo, mat) {
  TCH.list = [];
  const C = TCH.C, cells = N - 1;
  for (let ci = 0; ci < cells; ci += C) for (let cj = 0; cj < cells; cj += C) {
    const i0 = ci, i1 = Math.min(cells, ci + C), j0 = cj, j1 = Math.min(cells, cj + C);
    const lv = [1, 2, 4].map(s => new THREE.BufferAttribute(chunkIndex(i0, i1, j0, j1, s), 1));
    const g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, geo.attributes[k]);
    g.setIndex(lv[0]);
    const m = new THREE.Mesh(g, mat); m.userData.noShadow = true; m.userData.terrain = true; regionGroup.add(m);
    const ch = { m, g, lv, i0, i1, j0, j1, lod: 0 }; chunkBounds(ch); TCH.list.push(ch);
  }
}
// Rammen rundt biten (for synsfeltet og avstanden): fra laveste til høyeste punkt
function chunkBounds(ch) {
  const pos = terrainMesh.geometry.attributes.position.array; let lo = 1e9, hi = -1e9;
  for (let i = ch.i0; i <= ch.i1; i++) for (let j = ch.j0; j <= ch.j1; j++) { const y = pos[(i * N + j) * 3 + 1]; if (y < lo) lo = y; if (y > hi) hi = y; }
  ch.x0 = ch.j0 * CELL - HALF; ch.x1 = ch.j1 * CELL - HALF; ch.z0 = ch.i0 * CELL - HALF; ch.z1 = ch.i1 * CELL - HALF; ch.y0 = lo; ch.y1 = hi;
  const c = new THREE.Vector3((ch.x0 + ch.x1) / 2, (lo + hi) / 2, (ch.z0 + ch.z1) / 2);
  ch.g.boundingSphere = new THREE.Sphere(c, Math.hypot(ch.x1 - ch.x0, ch.z1 - ch.z0, hi - lo) / 2 + 30);
  ch.g.boundingBox = new THREE.Box3(new THREE.Vector3(ch.x0, lo, ch.z0), new THREE.Vector3(ch.x1, hi, ch.z1));
}
// Etter terrengforming: nye rammer for bitene som ble endret
function terrainChunkBounds(i0, i1, j0, j1) { for (const ch of TCH.list) if (ch.i1 >= i0 && ch.i0 <= i1 && ch.j1 >= j0 && ch.j0 <= j1) chunkBounds(ch); }
// Hver ramme: detaljnivået etter avstanden fra kameraet til nærmeste punkt i biten (litt slingring, så det ikke blinker)
function terrainLOD() {
  if (!TCH.list.length) return;
  const k = gfxLevel === 'ultra' ? 1.5 : gfxLevel === 'low' ? 0.7 : 1, D0 = TCH.D[0] * k, D1 = TCH.D[1] * k;
  const cams = [camera.position]; if (typeof splitOn === 'function' && splitOn() && typeof camera2 !== 'undefined' && camera2) cams.push(camera2.position);
  for (const ch of TCH.list) {
    let d = 1e9;
    for (const p of cams) { const dx = Math.max(ch.x0 - p.x, 0, p.x - ch.x1), dy = Math.max(ch.y0 - p.y, 0, p.y - ch.y1), dz = Math.max(ch.z0 - p.z, 0, p.z - ch.z1); d = Math.min(d, Math.hypot(dx, dy, dz)); }
    const h = 80, l = ch.lod;
    let w = l;
    if (l === 0 && d > D0 + h) w = d > D1 + h ? 2 : 1;
    else if (l === 1) w = d < D0 - h ? 0 : d > D1 + h ? 2 : 1;
    else if (l === 2 && d < D1 - h) w = d < D0 - h ? 0 : 1;
    if (w !== l) { ch.lod = w; ch.g.setIndex(ch.lv[w]); }
  }
}
/* ---------- Trær helt ut i horisonten ---------- */
// Utenfor ringen med fulle trær rundt deg står det største treet i hver rute med skog, over hele kartet. De nære
// trærne tynnes ut mot kanten av ringen til det samme, så det går jevnt over. Kartet er delt i biter på 80 × 80 ruter
// (1,1 km). Lenger unna enn rundt 1,8 km står ett tre per 2 × 2 ruter. Bitene utenfor synsfeltet tegnes ikke.
// Når du rydder skog (løyper, veier og bygg), bygges bare bitene som er endret på nytt.
const FAR_TREES = { chunks: [], dirty: true, t: -1e9, lvl: null, geo: null, fr: new THREE.Frustum(), pm: new THREE.Matrix4(), wk: 1.0 };
const FT_CH = 80, FT_ASP = [0.62, 0.72, 0.8, 0.5, 0.32, 0.6, 0.44, 0.5];
// Tre bilder i stjerne med uv fra 0 til 1 (kolonnen i treteksturen legges til i skyggeleggeren)
function farTreeGeo() {
  if (FAR_TREES.geo) return FAR_TREES.geo;
  const p = [], uv = [], nr = [], col = [], idx = [];
  for (let q = 0; q < 3; q++) {
    const bI = q * 4, ax = Math.cos(q * Math.PI / 3), az = Math.sin(q * Math.PI / 3);
    for (const [sx, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
      p.push(ax * sx * 0.5, y, az * sx * 0.5); uv.push(sx < 0 ? 0 : 1, TREE_TOPV + y * (1 - TREE_TOPV));
      const l = Math.hypot(ax * sx * 0.8, 0.7, az * sx * 0.8); nr.push(ax * sx * 0.8 / l, 0.7 / l, az * sx * 0.8 / l);
      const ao = y ? 1 : 0.72; col.push(ao, ao, ao);
    }
    idx.push(bI, bI + 1, bI + 2, bI, bI + 2, bI + 3);
  }
  // Ett kort ovenfra midt i krona: sett fra lufta blir skogen runde kroner, ikke stjerner
  topCards(p, uv, nr, col, idx, 0, 1, 0.5, [[0.5, 0.78]]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return (FAR_TREES.geo = g);
}
// Et tre for ruta (i, j) uten de dyre sjekkene: treslag og høyde etter de samme reglene som cellTrees
function farCellTree(i, j) {
  const k = i * N + j, h = HM[k], th = TREEH ? TREEH[k] / 2 : 0, cs = coniferShare(), r = hash2(i + 31, j * 3), r2 = hash2(i * 5, j * 9), hi = clamp((h - 120) / 260, 0, 1);
  const r3 = hash2(i * 13, j * 7 + 3), con = cs < 0.1 ? h < 160 && r2 < 0.08 && (!th || th > 9) : r3 < cs * (th ? (th > 5 ? 1.1 : 0.45) : 1);
  const low = th ? th < 7 : hi > 0.75;
  const sp = con ? coniferKind(hash2(i * 17, j * 19 + 5), low) : (th ? th < 4.5 && r2 < 0.8 : r2 < 0.25 + hi * 0.55) ? 2 : r2 < 0.6 ? 1 : 0;
  const s = th ? clamp(th * (0.6 + 0.8 * r) / TREE_H[sp], 0.3, 1.9) : sp >= 3 ? 0.6 + 0.9 * r * r + 0.15 : (0.7 + 0.6 * r) * lerp(1, 0.75, hi);
  return [(j - 0.5 + hash2(i * 7, j * 13 + 1)) * CELL - HALF, (i - 0.5 + hash2(i * 11 + 3, j * 17)) * CELL - HALF, sp, s];
}
function farTreeMesh(i0, i1, j0, j1, step, clump) {
  const L = [];
  for (let i = i0; i < i1; i += step) for (let j = j0; j < j1; j += step) {
    let best = -1, bf = 0, sum = 0;
    for (let a = 0; a < step; a++) for (let b = 0; b < step; b++) { const ii = i + a, jj = j + b; if (ii < 1 || jj < 1 || ii > N - 2 || jj > N - 2) continue; const k = ii * N + jj; if (CLEAR[k]) continue; const f = FOREST[k]; sum += f; if (f > bf) { bf = f; best = k; } }
    const dens = sum / (step * step) / 255; if (best < 0 || dens < 0.06) continue;
    const bi = Math.floor(best / N), bj = best % N, T = farCellTree(bi, bj);
    // Ikke midt i et hus i byen
    if (bldgAt(T[0], T[1], 3)) continue;
    L.push(bi, bj, dens, T);
  }
  const n = L.length / 4; if (!n) return null;
  const g = new THREE.BufferGeometry(), base = farTreeGeo();
  for (const k of ['position', 'uv', 'normal', 'color']) g.setAttribute(k, base.attributes[k]); g.setIndex(base.index);
  const at = new Float32Array(n * 4); g.setAttribute('aTree', new THREE.InstancedBufferAttribute(at, 4));
  const m = new THREE.InstancedMesh(g, TREE_TEX.far, n);
  m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  for (let q = 0; q < n; q++) {
    const i = L[q * 4], j = L[q * 4 + 1], dens = L[q * 4 + 2], [x, z, sp, s] = L[q * 4 + 3];
    const nc = 1, hgt = TREE_H[sp] * s * clump, w = FT_ASP[sp] * hgt * (0.82 + 0.36 * hash2(i * 3, j * 7 + 11));
    _v.set(x, hAt(x, z) - 0.2, z); _s.set(w, hgt, w); _q.setFromEuler(_e.set(0, hash2(i, j) * 6.28, 0));
    m.setMatrixAt(q, _m4.compose(_v, _q, _s));
    const l = 0.8 + 0.28 * hash2(i, j), cw = (hash2(j, i) - 0.5) * 0.14; m.setColorAt(q, _tcol.setRGB(l * (1 + cw), l, l * (1 - cw * 1.2)));
    at[q * 4] = sp / 8; at[q * 4 + 2] = nc; at[q * 4 + 3] = hash2(j * 3, i * 5) * 50;
  }
  m.frustumCulled = false; m.userData.noShadow = true; m.userData.shSet = 1; m.castShadow = false; m.receiveShadow = false; m.visible = false;
  scene.add(m);
  return m;
}
// Sjekksum av det ryddede i en bit: bare bitene som er endret, bygges på nytt
function farChunkSum(i0, i1, j0, j1) { let s = 0; for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) if (CLEAR[i * N + j]) s = (s * 31 + i * N + j) % 2147483647; return s; }
function buildFarTrees() {
  FAR_TREES.dirty = false;
  if (!TREE_TEX.far || typeof FOREST === 'undefined' || !FOREST || !CLEAR) return;
  const lv = gfxLevel, [dS, dC, sS, sC] = lv === 'low' ? [2, 1.1, 4, 1.25] : [1, 1, 2, 1.12], fresh = FAR_TREES.lvl !== lv || FAR_TREES.map !== REGION.id;
  if (fresh) { for (const c of FAR_TREES.chunks) for (const m of [c.dense, c.sparse]) if (m) { scene.remove(m); m.geometry.dispose(); m.dispose(); } FAR_TREES.chunks = []; }
  FAR_TREES.lvl = lv; FAR_TREES.map = REGION.id;
  let k = 0;
  for (let i0 = 0; i0 < N - 1; i0 += FT_CH) for (let j0 = 0; j0 < N - 1; j0 += FT_CH) {
    const i1 = Math.min(N - 1, i0 + FT_CH), j1 = Math.min(N - 1, j0 + FT_CH), sum = farChunkSum(i0, i1, j0, j1);
    let c = FAR_TREES.chunks[k];
    if (!c || c.sum !== sum) {
      if (c) for (const m of [c.dense, c.sparse]) if (m) { scene.remove(m); m.geometry.dispose(); m.dispose(); }
      const x = ((j0 + j1) / 2) * CELL - HALF, z = ((i0 + i1) / 2) * CELL - HALF;
      c = FAR_TREES.chunks[k] = { sum, x, z, y: hAt(x, z), lod: -1, dense: farTreeMesh(i0, i1, j0, j1, dS, dC), sparse: farTreeMesh(i0, i1, j0, j1, sS, sC) };
    }
    k++;
  }
}
// Hver ramme: tett eller grov utgave etter avstanden, og bare bitene i synsfeltet
function farTreesTick() {
  if ((FAR_TREES.dirty || FAR_TREES.lvl !== gfxLevel || FAR_TREES.map !== REGION.id) && performance.now() - FAR_TREES.t > 1200) { FAR_TREES.t = performance.now(); buildFarTrees(); }
  if (!FAR_TREES.chunks.length) return;
  const F = FAR_TREES.fr, cam = camera, two = typeof splitOn === 'function' && splitOn();
  cam.updateMatrixWorld(); FAR_TREES.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); F.setFromProjectionMatrix(FAR_TREES.pm);
  const near = gfxLevel === 'ultra' ? 2600 : gfxLevel === 'low' ? 1200 : 1800, half = FT_CH * CELL * 0.72;
  for (const c of FAR_TREES.chunks) {
    _v.set(c.x, c.y, c.z);
    const d = Math.max(0, _v.distanceTo(cam.position) - half), inV = two || F.intersectsSphere(_sph.set(_v, half + 60));
    if (c.lod === 0 && d > near + 150) c.lod = 1; else if (c.lod !== 0 && d < near - 150) c.lod = 0; else if (c.lod < 0) c.lod = d < near ? 0 : 1;
    if (c.dense) c.dense.visible = inV && c.lod === 0;
    if (c.sparse) c.sparse.visible = inV && c.lod === 1;
  }
}
const _sph = new THREE.Sphere();
function updateTrees(x, z, r, force, b) {
  farTreesTick();
  const bx = b ? b.x : 1e9, bz = b ? b.z : 1e9, far = b && dist2d(x, z, bx, bz) > r * 0.3;
  // Snødybden bestemmer hvor mye av steinene som stikker opp
  const T = G && G.today, dep = T ? (T.summer ? -1 : Math.round(snowSt().depth / 10) * 1000 + Math.round(T.snowline / 40)) : 0;
  if (!force && dep === treeFocus.dep && dist2d(x, z, treeFocus.x, treeFocus.z) < r * 0.15 && r === treeFocus.r && (!far ? !treeFocus.b : treeFocus.b && dist2d(bx, bz, treeFocus.bx, treeFocus.bz) < r * 0.15)) return;
  treeFocus = { x, z, r, b: !!far, bx, bz, dep };
  // Nye trær trenger nye skygger langt ute. Den grove skyggen tegnes i rammen etter, så ikke begge deler havner i samme ramme.
  if (typeof SH_FAR !== 'undefined') SH_FAR.next = true;
  if (TREE_TEX.nearC) { TREE_TEX.nearC.value.set(x, z); TREE_TEX.nearC2.value.set(far ? bx : 1e9, far ? bz : 1e9); TREE_TEX.nearR.value = r > 0 ? r : 0; }
  // Langt ute i byggemodus er hvert tre bare et par piksler: da står ett tre per rute overalt (som de fjerne trærne),
  // og skogbunnen blir mørkere i stedet. Da ser skogen lik ut over hele kartet. På ski og nært er skogen full.
  const thin = mode === 'build' ? smooth(600, 1100, camCtl.dist) : 0; U.uCanopyAll.value = thin;
  // Skyggene følger med: når hvert tre bare er noen få piksler, tar den mørke skogbunnen over for skyggene
  { const sh = thin < 0.5; if (treeMeshes.length) for (const m of treeMeshes) if (m.userData.shSet && m.castShadow !== sh) m.castShadow = sh; }
  const cnt = treeMeshes.map(() => 0), rc = [0, 0, 0], rr = Math.min(r, 650), near3 = gfxLevel === 'low' ? 0 : gfxLevel === 'medium' ? 120 : 175;
  // Innenfor nearF: fulle 3D-trær. Ut til near3: enklere 3D-trær. Utenfor: kryssede bilder.
  const nearF = gfxLevel === 'ultra' ? 130 : gfxLevel === 'medium' ? 55 : 75;
  for (const [ox, oz, skip] of r > 0 ? (far ? [[x, z, false], [bx, bz, true]] : [[x, z, false]]) : []) {
    const [ci, cj] = cellOf(ox, oz), cr = Math.ceil(r / CELL), [ai, aj] = cellOf(x, z);
    for (let i = Math.max(1, ci - cr); i <= Math.min(N - 2, ci + cr); i++)
      for (let j = Math.max(1, cj - cr); j <= Math.min(N - 2, cj + cr); j++) {
        const dx = (j - cj) * CELL, dz = (i - ci) * CELL; if (dx * dx + dz * dz > r * r) continue;
        if (skip && ((j - aj) * CELL) ** 2 + ((i - ai) * CELL) ** 2 <= r * r) continue;
        const c = cellTrees(i, j, _tbuf);
        // Mot kanten av ringen står bare det største treet i hver rute igjen, som de fjerne trærne utenfor
        let big = 0; for (let q = 1; q < c; q++) if (_tbuf[q * 4 + 2] > _tbuf[big * 4 + 2]) big = q;
        const keep = (1 - smooth(0.78, 0.98, Math.sqrt(dx * dx + dz * dz) / r)) * (1 - thin);
        for (let t = 0; t < c; t++) {
          if (t !== big && keep < 1 && hash2(i * 7 + t, j * 3 + 1) > keep) continue;
          const tx = _tbuf[t * 4], tz = _tbuf[t * 4 + 1], s = _tbuf[t * 4 + 2], sp0 = _tbuf[t * 4 + 3];
          // Bartrær nær deg tegnes i 3D (gran, smal gran, furu, snøtre), resten som kryssede bilder
          const k3 = TREE3D_OF[sp0], d2 = (tx - ox) ** 2 + (tz - oz) ** 2;
          const sp = k3 >= 0 && d2 < near3 * near3 ? (d2 < nearF * nearF && cnt[8 + k3] < TREE3D_MAX ? 8 + k3 : cnt[12 + k3] < TREE3D_MAX ? 12 + k3 : sp0) : sp0;
          if (cnt[sp] >= MAXTREE) continue;
          // Hvert tre er litt forskjellig: høyde, bredde, helning og farge
          const hgt = TREE_H[sp0] * s, wv = 0.82 + 0.36 * hash2(i * 3 + t, j * 7 + 11), hv = hash2(j * 5 + t, i * 9 + 3);
          _v.set(tx, hAt(tx, tz) - 0.2, tz); _s.set(hgt * wv, hgt, hgt * wv); _q.setFromEuler(_e.set((hv - 0.5) * 0.08, hash2(i, j + t) * 6.28, (hash2(j, i + t) - 0.5) * 0.12));
          const m = treeMeshes[sp], n = cnt[sp]++;
          m.setMatrixAt(n, _m4.compose(_v, _q, _s));
          const l = 0.8 + 0.28 * hash2(i + t, j), w = (hv - 0.5) * 0.14; m.setColorAt(n, _tcol.setRGB(l * (1 + w), l, l * (1 - w * 1.2)));
        }
        if (dx * dx + dz * dz > rr * rr) continue;
        const c2 = cellRocks(i, j, _rbuf);
        for (let t = 0; t < c2; t++) {
          const v = Math.floor(hash2(i * 3 + t, j * 7) * 3), m = rockMeshes[v]; if (rc[v] >= MAXROCK) continue;
          const sx = _rbuf[t * 4], sz = _rbuf[t * 4 + 1], R = _rbuf[t * 4 + 2], top = _rbuf[t * 4 + 3], a = hash2(j + t, i * 3);
          _v.set(sx, hAt(sx, sz) + top - 0.62 * R, sz); _s.set(R, R, R); _q.setFromEuler(_e.set((a - 0.5) * 0.3, a * 6.28, (hash2(i, j * 5 + t) - 0.5) * 0.3));
          const n = rc[v]++; m.setMatrixAt(n, _m4.compose(_v, _q, _s));
          // Gråstein med litt varme eller kalde toner
          const l = 0.85 + 0.3 * hash2(i * 7 + t, j), w = (hash2(j * 11, i + t) - 0.5) * 0.12; m.setColorAt(n, _tcol.setRGB(l * (1 + w), l, l * (1 - w)));
        }
      }
  }
  // Tomme lag tegnes ikke (et lag uten kopier koster ellers et tegnekall i bildet og i hver skygge)
  treeMeshes.forEach((m, k) => { m.count = cnt[k]; m.visible = cnt[k] > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
  rockMeshes.forEach((m, k) => { m.count = rc[k]; m.visible = rc[k] > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; });
}
// Steinblokk: ujevn, flatklemt ikosaeder med skarpe flater. Samme punkt får samme forskyvning, så flatene henger sammen.
function rockGeo(v) {
  // Runde blokker slipt av isen: myk, bølgete overflate (ingen spisse kanter), flat underside som står i snøen.
  // Tre varianter: en rund kampestein, en avlang og en flat helle.
  const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, sd = v * 1.7 + 0.4;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const d = 0.86 + 0.13 * Math.sin(x * 2.3 + sd) * Math.cos(z * 1.9 - sd * 0.7) + 0.08 * Math.sin(y * 3.1 + x * 1.4 + sd * 2.1) + 0.04 * Math.sin((x + z) * 5.3 + sd);
    p.setXYZ(i, x * d * (v === 2 ? 1.35 : v === 1 ? 1.15 : 1), Math.max(y * d * (v === 2 ? 0.48 : 0.7), -0.3), z * d * (v === 1 ? 0.8 : 1));
  }
  g.computeVertexNormals();
  // Myke normaler: hjørner som deles av flere trekanter får snittet av normalene, så steinen ser rund ut og ikke kantete
  const nr = g.attributes.normal, acc = new Map(), key = i => Math.round(p.getX(i) * 1e4) + ',' + Math.round(p.getY(i) * 1e4) + ',' + Math.round(p.getZ(i) * 1e4);
  for (let i = 0; i < p.count; i++) { const k = key(i), a = acc.get(k) || [0, 0, 0]; a[0] += nr.getX(i); a[1] += nr.getY(i); a[2] += nr.getZ(i); acc.set(k, a); }
  for (let i = 0; i < p.count; i++) { const a = acc.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1; nr.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); }
  return g;
}
let rockMat = null, rockMeshes = [];
const ROCK_VS = `varying vec3 vPos; varying vec3 vNrm; varying vec3 vCol;
void main(){
  mat4 m=modelMatrix*instanceMatrix; vec4 wp=m*vec4(position,1.0); vPos=wp.xyz; vNrm=normalize(mat3(m)*normal); vCol=vec3(1.0);
  #ifdef USE_INSTANCING_COLOR
  vCol=instanceColor;
  #endif
  gl_Position=projectionMatrix*viewMatrix*wp;
}`;
// Grå gabbro og granitt med lavflekker. Over snøgrensa ligger det snø på toppen.
const ROCK_FS = GLSL_COMMON + `
varying vec3 vPos; varying vec3 vNrm; varying vec3 vCol;
void main(){
  vec3 n=normalize(vNrm);
  float g=vnoise(vPos.xz*1.9+vPos.y*0.7), sp=vnoise(vPos.xz*6.0+vPos.y*3.1);
  vec3 col=vCol*mix(vec3(0.27,0.27,0.29),vec3(0.47,0.46,0.43),g);
  col*=0.92+0.16*vnoise(vec2(vPos.x+vPos.z,vPos.y)*4.0);
  col=mix(col,mix(vec3(0.56,0.57,0.40),vec3(0.62,0.45,0.22),sp),smoothstep(0.62,0.78,vnoise(vPos.xz*2.7-vPos.y))*0.35);
  // Mørkere under og i sidene som vender ned, så steinen står i snøen i stedet for å sveve
  col*=0.55+0.45*smoothstep(-0.7,0.35,n.y);
  float snowAlt=smoothstep(uSnowLine-25.0,uSnowLine+25.0,vPos.y+(fbm(vPos.xz*0.004)-0.5)*120.0);
  float cap=smoothstep(0.5,0.82,n.y+(vnoise(vPos.xz*2.2)-0.5)*0.35)*snowAlt;
  col=mix(col,mix(vec3(0.84,0.89,0.95),vec3(0.97,0.98,1.0),uFresh),cap);
  vec3 c=shade(col,n,vPos);
  gl_FragColor=vec4(fogit(c,vPos),1.0);
}`;

/* ---------- Etiketter ---------- */
const labelPool = [];
let labelItems = [];
function setLabels(items) {
  labelItems = items;
  const host = document.getElementById('labels');
  while (labelPool.length < items.length) { const d = document.createElement('div'); host.appendChild(d); labelPool.push(d); }
  labelPool.forEach((d, i) => {
    const it = items[i];
    if (!it) { d.style.display = 'none'; return; }
    d.className = 'lbl ' + it.kind; d.textContent = it.text; d.style.background = it.bg || ''; it._w = 0;
  });
}
const _pv = new THREE.Vector3();
// Navnene rydder seg selv: de viktigste vinner (dine heiser og løyper, så topper, steder, vann og til slutt mindre
// steder), og et navn som ville ligget oppå et annet, tones bort. Et navn som allerede vises, får litt forrang, så de
// ikke blinker av og på når du flytter kameraet.
const LBL_PRIO = { lift: 10, slope: 10, place: 6.5, peak: 6, water: 5, poi: 3 };
function updateLabels() {
  const w = canvas.clientWidth, h = canvas.clientHeight, cand = [];
  labelItems.forEach((it, i) => {
    const d = labelPool[i];
    _pv.set(it.x, it.y, it.z);
    const dist = _pv.distanceTo(camera.position);
    _pv.project(camera);
    if (_pv.z > 1 || _pv.z < -1 || dist > (it.max || 16000) || dist < (it.min || 0) || Math.abs(_pv.x) > 1.1 || Math.abs(_pv.y) > 1.1) { if (d.style.display !== 'none') d.style.display = 'none'; it._on = false; return; }
    if (d.style.display === 'none') d.style.display = '';
    const X = (_pv.x * 0.5 + 0.5) * w, Y = (-_pv.y * 0.5 + 0.5) * h;
    d.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-120%)`;
    // Bredden måles én gang (det koster en omberegning av siden), høyden er nesten lik for alle
    if (!it._w) { it._w = d.offsetWidth || it.text.length * 8; it._h = d.offsetHeight || 16; }
    const pr = (LBL_PRIO[it.kind] || 4) + (it.kind === 'peak' ? clamp(it.y / 2500, 0, 0.9) : 0) + (it._on ? 0.6 : 0) - dist / 25000;
    cand.push({ it, d, pr, x0: X - it._w / 2 - 3, x1: X + it._w / 2 + 3, y0: Y - it._h * 1.2 - 2, y1: Y - it._h * 0.2 + 2 });
  });
  cand.sort((a, b) => b.pr - a.pr);
  const placed = [];
  for (const c of cand) {
    const hit = placed.some(p => c.x0 < p.x1 && c.x1 > p.x0 && c.y0 < p.y1 && c.y1 > p.y0);
    c.it._on = !hit; if (!hit) placed.push(c);
    const op = hit ? '0' : '';
    if (c.d.style.opacity !== op) c.d.style.opacity = op;
  }
}
