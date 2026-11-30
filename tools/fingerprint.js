// Fingeravtrykk (SHA-256) av alt som går inn i den bygde siden og regresjonen: spillkoden, dataene, kartene, musikken,
// bildene, three.js, build.py og testene selv. Én byte endret hvor som helst, også et linjeskift, gir et nytt avtrykk.
//   node tools/fingerprint.js   skriver avtrykket
// tests/run.sh lagrer det i shots/regress-ok.txt etter en full kjøring med ALT GRØNT, og /publiser sammenligner med det.
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const PARTS = ['game', 'data', 'maps', 'music', 'runs', 'vendor', 'build.py', 'tests/regress.js', 'tests/run.sh'];
const files = [];
const walk = rel => {
  const abs = path.join(ROOT, rel), st = fs.statSync(abs, { throwIfNoEntry: false });
  if (!st) return;
  if (st.isDirectory()) for (const f of fs.readdirSync(abs).sort()) walk(rel + '/' + f);
  else files.push(rel);
};
PARTS.forEach(walk);
const h = crypto.createHash('sha256');
for (const f of files.sort()) {
  const d = fs.readFileSync(path.join(ROOT, f));
  h.update(f + '\0' + d.length + '\0'); h.update(d);
}
console.log(h.digest('hex'));
