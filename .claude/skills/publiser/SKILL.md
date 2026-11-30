---
name: publiser
description: Tester, bygger og publiserer Stomp It (stomp-it.html) som artifact, i fast rekkefølge. Kjøres bare når brukeren skriver /publiser.
disable-model-invocation: true
---

# Publiser Stomp It

Rutinen fra CLAUDE.md, kjørt likt hver gang. Rapporter til brukeren på norsk. Stopp ved første steg som ikke er grønt,
vis utdataene og publiser ikke.

## 1. Utgangspunktet
- Kjør `git status --short` og `git log --oneline -3`, og si hvilke endringer som kommer med.
- Fra nå av endres ingenting i `game/`, `data/` eller `build.py` før publiseringen er ferdig. Må noe endres,
  begynner rutinen på nytt fra steg 2.

## 2. Typesjekk
`npm run typecheck` skal ende med `TYPESJEKK OK`.
Står det `NYE MELDINGER`, gå gjennom hver melding. En ekte feil rettes (og rutinen begynner på nytt). En melding som
ikke er en feil, forklares for brukeren, og grunnlinjen oppdateres med `npm run typecheck -- --update` først når
brukeren har sagt ja.

## 3. Regresjonen
Sammenlign først `node tools/fingerprint.js` med første linje i `shots/regress-ok.txt` (avtrykket fra siste fulle
kjøring med `ALT GRØNT`, skrevet av `tests/run.sh`).
- **Likt:** akkurat denne koden er testet grønt. Hopp over regresjonen, og si til brukeren at den ble hoppet over og
  når den grønne kjøringen var (andre linje i fila).
- **Ulikt, eller fila mangler:** `bash tests/run.sh` skal ende med `ALT GRØNT`. Den tar rundt 11 minutter med laderen i
  (på batteri går prosessoren mye tregere, og går PC-en i hvilemodus, står testen stille), så kjør den i bakgrunnen
  og vent på varselet. Ved `FEILET: n`: vis linjene `[scenario] feil: ...` og stopp.
  En kjøring med bare noen scenarier (`bash tests/run.sh rails`) teller ikke.

## 4. Bygg
`python3 build.py` lager `stomp-it.html` fra den samme kilden som ble testet. Kjør `node tools/fingerprint.js`
rett etterpå: avtrykket skal fortsatt være det samme som i `shots/regress-ok.txt`. Er det ikke det, begynn på nytt fra steg 2.

## 5. Sjekk av den ferdige siden
Denne skal gi `0`:
```bash
grep -ciE "claude-(opus|sonnet|haiku|fable)|opus ?5|sonnet ?5|haiku ?5|fable ?5|@gmail" stomp-it.html
```
Sjekk også at siden er under 16 MB.

## 6. Publiser
Brukeren har gitt et fast ja (30.11.2026): når steg 2–5 er grønne, publiseres det uten å spørre. Er et steg ikke grønt,
stopp, vis utdataene og publiser ikke.

- Finn den publiserte Stomp It med Artifact-verktøyet (`action: "list"`). Les den (`action: "read"`) før du publiserer,
  og publiser til den samme `url`-en, så lenken og topplisten (`window.claude.use('db')` i `board.js`) beholdes.
  Utelat `capabilities` ved ny publisering, så siden beholder dem den har.
- Spillet laster `maps/`, `music/` og `runs/` med `fetch` ved siden av siden. Se på de publiserte filene
  (`scope: "files"`) og send med de som mangler eller er endret, gjennom `files`. Grensene: 15 MB per fil,
  255 filer og 64 MB per publisering.
- Finnes ingen Stomp It-artifact, spør brukeren om lenken før du lager en ny.

## 7. Commit og push
Også dette har brukeren sagt ja til én gang for alle: commit endringene (med `stomp-it.html`) og push til `main` på
GitHub (https://github.com/Dave242424/Stompit). Ingen hemmeligheter, og ingen filer som `.gitignore` utelater.

## 8. Etterpå
Gi brukeren lenken og en kort oppsummering: hva som er nytt, typesjekken, regresjonen (kjørt nå eller hoppet over),
størrelsen, versjonen og commiten.
