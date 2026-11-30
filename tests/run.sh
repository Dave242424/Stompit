#!/bin/bash
# Bygg testsiden og kjør regresjonen mot en lokal webserver
# Etter en full kjøring (ingen scenarier valgt) med ALT GRØNT lagres fingeravtrykket av koden i shots/regress-ok.txt,
# så /publiser kan se at akkurat denne koden er testet. Avtrykket tas før og etter, og lagres bare hvis det er likt.
cd "$(dirname "$0")/.." || exit 1
FP0=$(node tools/fingerprint.js) || exit 1
python3 build.py test || exit 1
python3 -m http.server 8765 --bind 127.0.0.1 >/dev/null 2>&1 & S=$!; sleep 1
timeout 3000 node tests/regress.js "$@"; R=$?
kill $S
if [ $R -eq 0 ] && [ $# -eq 0 ]; then
  FP1=$(node tools/fingerprint.js)
  if [ "$FP0" = "$FP1" ]; then
    mkdir -p shots && printf '%s\n%s\n' "$FP0" "$(date '+%Y-%m-%d %H:%M')" > shots/regress-ok.txt
    echo "Fingeravtrykket er lagret i shots/regress-ok.txt"
  else
    echo "Koden ble endret mens regresjonen gikk: fingeravtrykket er ikke lagret"
  fi
fi
exit $R
