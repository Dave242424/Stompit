# Stomp It: regler for Claude

Ski- og snowboardspill med tycoon-modus i Three.js r128, bygd til én HTML-fil. Se README.md for mapper, filer og tester.

## Faste regler
- Rapporter alltid til brukeren på norsk. All tekst i spillet er på engelsk. Kommentarer i koden er på norsk.
- Vær nøye. Ingen feil.
- Fokus er modusen «Jump straight in» (Stomp Mountain).
- UI i samme stil som Cities: Skylines 2, ryddig og uten opplæringstekst.
- Ingen merkenavn eller logoer som tilhører andre. Parken bruker spillets eget merke, «STOMP IT».
- Brukerens maskin er treg (rundt 18 bilder i sekundet). Pass på antall tegnekall og arbeidet per bilde.
- Ingen modellnavn eller e-postadresser i koden eller i den ferdige siden.

## Før publisering
Hele rutinen ligger i skillen `/publiser` (`.claude/skills/publiser/SKILL.md`).
1. `npm run typecheck` skal ende med `TYPESJEKK OK` (ingen nye meldinger mot `tools/tsc-baseline.txt`).
2. `bash tests/run.sh` skal ende med `ALT GRØNT` (alle scenarier). Den kan hoppes over når `node tools/fingerprint.js` er lik første linje i `shots/regress-ok.txt`: da er akkurat denne koden allerede testet grønt i en full kjøring.
3. Bygg den ferdige siden fra den samme kilden med `python3 build.py`. Ikke endre noe mellom testen og byggingen.
4. Sjekk at dette gir 0 treff i `stomp-it.html`:
   `grep -ciE "claude-(opus|sonnet|haiku|fable)|opus ?5|sonnet ?5|haiku ?5|fable ?5|@gmail" stomp-it.html`
5. Publiser `stomp-it.html`.
6. Commit og push til `main` på GitHub.

Brukeren har gitt et fast ja: når en endring i spillet er ferdig og steg 1–4 er grønne, publiseres den og pushes uten å
spørre først. Stopp ved første steg som ikke er grønt.

## Bygging
- `python3 build.py` lager `stomp-it.html`. `python3 build.py test` lager `test.html` (three.js lokalt, til testene). `python3 build.py dev` lager `test-dev.html`.
- Filene i `game/js/` limes sammen i rekkefølgen i `game/order.txt`. En ny fil må føres inn der.
- Skiløperen bygges i Blender med bpy: `tools/skier/build_skier.py` (kroppen og shape keys), `build_head.py` (hjelm og briller) og `materials.py` (stoffet). Utdataene er `game/js/skiermesh.js`, `skierhead.js` og `clothbake.js`.
