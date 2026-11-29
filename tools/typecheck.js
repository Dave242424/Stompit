// Typesjekk av spillkoden (game/js) med TypeScript, mot en grunnlinje.
// Meldingene som er gjennomgått og ikke er feil, står i tools/tsc-baseline.txt (fil, kode og tekst, uten linjenummer,
// så de tåler at koden flytter seg). Kommer det en melding som ikke står der, stopper sjekken med kode 1.
//   npm run typecheck              sjekk
//   npm run typecheck -- --update  skriv grunnlinjen på nytt (bare etter at de nye meldingene er gjennomgått)
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), BASE = path.join(__dirname, 'tsc-baseline.txt');
const TSC = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');

let out = '';
try { out = execFileSync(process.execPath, [TSC, '-p', ROOT, '--pretty', 'false'], { cwd: ROOT, encoding: 'utf8' }); }
catch (e) { if (e.stdout == null) throw e; out = e.stdout; } // tsc gir kode 2 når det finnes meldinger

// Én melding per linje: fil(linje,kolonne): error TSnnnn: tekst. Tekst som fortsetter på neste linje hører til meldingen før.
const msgs = [];
for (const line of out.split(/\r?\n/)) {
  const m = line.match(/^(.+?)\((\d+),(\d+)\): error (TS\d+): (.*)$/);
  if (m) msgs.push({ file: m[1].replace(/\\/g, '/'), at: `${m[2]},${m[3]}`, code: m[4], text: m[5] });
  else if (line.trim() && msgs.length) msgs[msgs.length - 1].text += ' ' + line.trim();
}
const key = m => `${m.file}: ${m.code}: ${m.text}`;

if (process.argv.includes('--update')) {
  fs.writeFileSync(BASE, msgs.map(key).sort().join('\n') + '\n');
  console.log(`Grunnlinjen er skrevet: ${msgs.length} meldinger.`);
  process.exit(0);
}

const left = new Map();
for (const k of fs.readFileSync(BASE, 'utf8').split(/\r?\n/).filter(Boolean)) left.set(k, (left.get(k) || 0) + 1);
const fresh = [];
for (const m of msgs) { const k = key(m), n = left.get(k) || 0; if (n) left.set(k, n - 1); else fresh.push(m); }
const gone = [...left.values()].reduce((s, n) => s + n, 0);

if (fresh.length) {
  console.log(`NYE MELDINGER: ${fresh.length}`);
  for (const m of fresh) console.log(`  ${m.file}(${m.at}): ${m.code}: ${m.text}`);
  process.exit(1);
}
console.log(`TYPESJEKK OK: ${msgs.length} kjente meldinger, ingen nye` + (gone ? ` (${gone} fra grunnlinjen er borte, kjør --update)` : ''));
