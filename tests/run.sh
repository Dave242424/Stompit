#!/bin/bash
# Bygg testsiden og kjør regresjonen mot en lokal webserver
cd "$(dirname "$0")/.." && python3 build.py test || exit 1
python3 -m http.server 8765 --bind 127.0.0.1 >/dev/null 2>&1 & S=$!; sleep 1
timeout 3000 node tests/regress.js "$@"; R=$?
kill $S; exit $R
