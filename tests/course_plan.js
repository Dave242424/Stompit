// Regn ut en slopestyle-plan og vis seksjoner, hopp (bord, flyturen, unnarenn), fart og avstanden mellom elementene.
// node tests/course_plan.js <planfil.json> [COURSE-navn]
const { chromium } = require('playwright'), fs = require('fs');
const arg = process.argv[2] || '', plan = arg.endsWith('.json') ? JSON.parse(fs.readFileSync(arg, 'utf8')) : null, named = arg && !plan ? arg : 'COURSE';
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 320, height: 200 } });
  await p.goto((process.env.BASE || 'file://' + process.cwd()) + '/' + (process.env.PAGE || 'test.html'));
  await p.waitForFunction(() => typeof crsMake === 'function', null, { timeout: 300000 });
  const r = await p.evaluate(([plan, named]) => {
    const base = window[named] || eval(named), C = plan ? Object.assign({}, base, plan, { D: null }) : base; const D = crsMake(C);
    const secs = D.secs.map(S => ({ k: S.k, z: Math.round(S.z), len: Math.round(S.len), deg: +(Math.atan(S.tan) * 180 / Math.PI).toFixed(1), vEnd: +(D.vAt(S.z + S.len) * 3.6).toFixed(0) }));
    const kicks = D.feats.filter(F => F.vIn).map(F => { const T = PARK_TYPES[F.type], s0 = D.secs.find(S => S.k === 'jump' && F.z >= S.z && F.z < S.z + S.len).tan, q = kickPlan(F.type, F.vIn, s0); return { type: F.type, x: F.x, z: F.z, vIn_kmt: Math.round(F.vIn * 3.6), lip: +q.lk.toFixed(1), bord: +q.gap.toFixed(1), flytur: +q.reach.toFixed(1), hLip: +q.hLip.toFixed(1) }; });
    // Elementene i rekkefølge nedover (første linje), med avstanden fra slutten av forrige til starten av neste
    const ev = []; for (const S of D.secs) { if (S.k === 'rails') { ev.push(['rail', S.z + 9, S.z + 21]); ev.push(['rail', S.z + 33, S.z + 45]); } if (S.k === 'jump') { const k = kicks.find(q => q.z >= S.z && q.z < S.z + S.len); ev.push(['hopp', k.z, null]); } if (S.k === 'land') ev[ev.length - 1][2] = S.z + S.len; }
    const gaps = ev.slice(1).map((e, i) => `${ev[i][0]}→${e[0]} ${Math.round(e[1] - ev[i][2])} m`);
    return { lengde: Math.round(D.zEnd - C.z0), fall: Math.round(D.Y[0] - D.Y[D.Y.length - 1]), secs, kicks, gaps };
  }, [plan, named]);
  console.log('lengde', r.lengde, 'm, fall', r.fall, 'm');
  for (const S of r.secs) console.log('  ', S.k.padEnd(7), 'z', String(S.z).padStart(5), 'len', String(S.len).padStart(4), 'helling', String(S.deg).padStart(5) + '°', 'fart ut', S.vEnd, 'km/t');
  for (const k of r.kicks) console.log('   hopp', JSON.stringify(k));
  console.log('   avstand:', r.gaps.join(' · '));
  await b.close();
})();
