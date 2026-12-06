# Stomp It

Et ski- og snowboardspill med tycoon-modus, laget med Three.js (r128) i ren JavaScript, uten rammeverk og uten byggesteg utover å lime filene sammen. Hele spillet blir én HTML-fil.

Hovedmodusen er «Jump straight in»: du kjører fritt på Stomp Mountain. Der finner du Stomp Park med rails og proffhopp, flow-kombo, triks, wingsuit, snowboard og mye mer. I tillegg finnes faste løyper og renn, og en tycoon-modus der du bygger ditt eget skianlegg.

## Kom i gang

```bash
python3 build.py          # bygger stomp-it.html (three.js fra cdnjs, fonter fra Google Fonts)
python3 build.py test     # bygger test.html (three.js lokalt fra vendor/, uten fonter, til testene)
python3 -m http.server 8000
# åpne http://localhost:8000/stomp-it.html
```

Spillet må serveres over http og ikke åpnes som fil, fordi kartene (`maps/`), musikken (`music/`) og bildene (`runs/`) lastes med `fetch`.

`stomp-it.html` i rota er den ferdige versjonen (v82), bygd fra kilden i `game/`.

## Mapper

| Mappe / fil | Innhold |
|---|---|
| `game/js/*.js` | All spillkode, 81 filer. De limes sammen i rekkefølgen i `game/order.txt`, i ett felles globalt skop: funksjoner og `const` på toppnivå er synlige for alle filene. |
| `game/head.html`, `game/body.html`, `game/style.css` | HTML-skallet, HUD-en og all CSS. |
| `data/embedded.html` | Innebygde data for regionene (terreng og skog, base64). |
| `maps/*.json` | Kart for de ekte verdensregionene (lastes ved behov). |
| `music/*.mp3` | Musikken i spillets radio. |
| `runs/*.jpg` | Bilder til løypemenyen og kartet over Stomp Mountain (`runs/mountain-map.jpg`). |
| `vendor/package/build/three.min.js` | Three.js r128, brukes av testsiden. |
| `build.py` | Limer sammen `game/` og `data/` til én HTML-side. |
| `restore.py` | Henter kildekoden tilbake fra en ferdig bygd side, hvis `game/` skulle bli borte. |
| `tests/` | Tester med Playwright (Chromium). |
| `tools/` | Verktøy for kartbildet og løypereglene. |
| `tools/skier/` | Skiløperen i Blender 5 (`blender -b --python …`): `fit_body.py` (en ekte kropp fra MakeHuman med tillegget MPFB 2, tilpasset spillets skjelett → `body.blend`), `build_skier.py` (klærne formet utenpå den kroppen, vektene og korrigerende shape keys → `skiermesh.js`; `-- --preview` gir bilder fra fire kanter), `build_head.py` (hjelm og briller → `skierhead.js`), `materials.py` (PBR-stoff med noder, bakt til `clothbake.js`). |

## De viktigste filene i `game/js`

- `core.js`: hjelpefunksjoner (`clamp`, `lerp`, `smooth`, `DEG`) og regionene.
- `synth.js`: det genererte terrenget, blant annet Stomp Mountain og slopestyle-løypene (`crsMake`, `COURSE`, `SLOPE`, `MTN_PARK`). Stomp Park er bygd som en slopestyle-finale: én railseksjon øverst, tre proffhopp på rad og to railseksjoner nederst, der den siste raden ender over en roll (luft av enden).
- `mountain.js`: Stomp Mountain (løyper, heiser, parken, kartet og startstedene).
- `mtnmap3d.js`: kartet over Stomp Mountain i 3D, med en egen liten renderer som bare tegner når kameraet flyttes. På Low-grafikk brukes det flate kartet.
- `ski.js`: skifysikk, landing og fall, kamera og kroppsstilling. Hvert bilde går gjennom `skiFrame`.
- `physics.js`: svingene, simuleringen og triksene i lufta (`airRot`, `airRotHelp`). Bratthet styrer carvingen: i bratt terreng carver skiene rent, i slake bakker skrenser harde svinger mer, og i høy fart er buen så lang som balansen bærer (radius v² / (g tan kanten)). Standard er uten hjelp (`airRotFree`): kroppen skrur og salter så lenge du holder A/D eller W/S, og når du slipper, åpner den seg og bremser med fast styrke (40 rad/s² i skru, 30 i salto). Der den stopper, lander du, og landingen er ren innenfor 17 grader. Skruen går i ekte fart: rundt 250 grader i sekundet åpen, opp mot 630 når du har holdt i 0,85 s, og ladet pop gir 10 % mer (ingen lading 10 % mindre), så 1080 på proffhoppet krever ladet pop. Tastene leses med tidspunktet de ble trykket og sluppet, så slippet treffer like presist i 18 som i 60 bilder i sekundet. Med hjelp (`airRotHelp`, i innstillingene) fullfører kroppen til nærmeste halve runde når du slipper: rundt 0,8 s hold gir 360, 1 s 540 og 1,25 s 720, holdt nesten hele lufta på proffhoppet 900, og 1080 med ladet pop. Korkene følger skruen: høyst én per 450 grader, og en dobbel krever at du holder salto-tasten minst 0,3 s. Svinger du rett før kanten, blir det ingen skru: satsen settes med Space + A/D. I lufta følger skiene banen og legges etter landingsbakken det siste stykket (`skiBody`, `sk.airPitch`).
- `tricks.js`: lading, pop, press og butter. En ollie løfter kroppen som en ekte: rundt 20 cm for et kort trykk og 50 cm med full lading, og ladet pop fra hoppkanten gir høyst 0,9 m/s ekstra. Hjelpenivået (`trickMode`) er uten hjelp som standard.
- `jumplog.js`: hopploggen. Måler hvert hopp (lufttid, rotasjonsfart, når rotasjonen er ferdig, nedslaget og hakk i bildetakten). Panelet slås på med «Show jump data» i innstillingene, og knappen kopierer loggen. Testene leser `JL.last`.
- `park.js`: parkelementer (hopp, rails, rollers og halfpipe), railfysikk og trikspoeng. Railen bærer deg: følger den bakken, holder du farten, går den brattere ned, får du litt ekstra, og går den opp, mister du litt (en slide og en press bremser litt). A/D vrir deg en kvart runde som låser seg, høyst to per rail, og Shift + W/S med A/D er butter. Space gir et lite hopp der du lander på samme rail igjen (du kan vri deg i hoppet), og bare et pop de siste meterne, der hoppet ikke rekker ned igjen, tar deg av. A/D eller W/S mens du lader med Space gir skru eller salto. Kommer du inn fra siden og vrir deg så halene går over railen først, er det en lipslide, og skrur du av den andre veien av den du vred deg på railen, er det en pretzel. Kink-up box (`kinkbox`) bøyer opp i enden og kaster deg opp i lufta. Du kommer på railen ovenfra. Høyden regnes fra løypesnøen (`railY`, railen og skiløperen tegnes `o.lift` over terrenget), så en ollie når opp på alle railene uten snøkant (opptil 0,62 m). Høyere railer har en snøkant opp. Med hjelp tar skiløperen et lite hopp opp på railen selv, og du trekkes mykt inn fra høyst 0,6 m til siden og 35 grader på skrå. Lander du på railen med salto eller cork, står den i navnet («Backflip on»).
- `jibs.js`: hvordan rails og bokser ser ut, og snøen i parken.
- `lotta.js`: Lotta, hinderet i løypene på fjellet (ramler du på henne, faller du; tett forbi eller over gir flow).
- `flow.js`: flow-komboen (kjede, ganger, hype og Send it) og HUD-en for den.
- `body.js`: kroppen med skjelett, stoffshaderen og korrigeringene (`morphInfluence`).
- `skifx.js`: modellen av skiløperen, stillingene, stavfysikken (`poleDyn`) og stillingene i lufta (`airPose`): atletisk og klar for landingen i rolig luft, kompakt i skruen med armer og staver inntil kroppen, og overkroppen nær loddrett selv når skiene følger banen. Mute legger skiene i kryss (cross mute), og etter store hopp går kroppen dypt ned i landingen.
- `audio.js`, `sfxsynth.js`, `zzfx.js`, `music.js`: lydeffekter, lyder laget som bølgeformer (rail og landing), små lyder fra lydgeneratoren i ZzFX (heisen og utstyret) og musikk.
- `hud.js`, `ui.js`: HUD, menyer og innstillinger.
- `presets.js`: de faste løypene og rennene.

## Regler for prosjektet

- All tekst i spillet er på engelsk. Kommentarene i koden er på norsk.
- Brukergrensesnittet skal være ryddig og stilrent, i samme stil som Cities: Skylines 2, og uten opplæringstekst.
- Ingen merkenavn eller logoer som tilhører andre. Parken bruker spillets eget merke, «STOMP IT».
- Spillet skal gå på svake maskiner, ned mot rundt 18 bilder i sekundet. Pass på antall tegnekall og arbeidet per bilde.
- Test før du publiserer:
  - `bash tests/run.sh` bygger `test.html`, starter en lokal webserver på port 8765 og kjører hele regresjonen.
  - Den skal ende med `ALT GRØNT`.
  - Publiser siden som er bygd fra den samme kilden.

## Tester

Du trenger Node. `npm install` henter Playwright, TypeScript og Spector (versjonene står i `package.json`), og `npx playwright install chromium` henter nettleseren.

```bash
npm run typecheck                    # typesjekk av game/js mot grunnlinjen i tools/tsc-baseline.txt
bash tests/run.sh                    # hele regresjonen (ved ALT GRØNT lagres fingeravtrykket av koden i shots/regress-ok.txt)
JOBS=3 bash tests/run.sh             # flere nettlesere samtidig, bare raskere på en maskin med mange raske kjerner
node tools/fingerprint.js            # fingeravtrykket av koden som testes, se /publiser
node tests/regress.js tricks rails   # bare noen scenarier (mot en server du har startet selv, se BASE og PAGE)
```

Scenariene er:

| Scenario | Hva det sjekker |
|---|---|
| `boot` | Oppstart. |
| `mountain` | Stomp Mountain. |
| `kart3d` | 3D-kartet: nettet, tegningen, klikk, zoom, snu og byttet til det flate kartet. |
| `tricks`, `tricks_mid`, `tricks_real` | Triks på alle tre hjelpenivåene: trikset blir så stort som holdet, og landingen er ren. Med hjelp skal rotasjonen gå i ekte fart (hopploggen) og være ferdig før landingen. Uten hjelp slipper løperen når kroppen vil gli akkurat til målet. |
| `flow` | Flow-komboen (med full hjelp, så railene tas uten railteknikk) og at snøen er lik hver gang. |
| `rails` | Med full hjelp: hopp på railen, pop og triks av railen, 180 på railen med to vridninger og skru av railen mens du lader. |
| `rails_real` | Uten hjelp: ollie opp på railen (uten ollie krasjer du i enden), farten holder seg på en rail som følger bakken og øker på en ned-rail, en slide er litt tregere, høyst to låste vridninger, hopp tilbake på railen (også med 180 og i 18 bilder i sekundet), pop bare de siste meterne, og snøkanten opp på ned-railen og flat-down-railen. |
| `jibtriks` | Lipslide, pretzel, luft av boksen med knekk, og på proffhoppet med skru holdt nesten hele lufta: 900, og 1080 med ladet pop. |
| `carving` | De samme harde svingene i en slak og en bratt bakke: rent carvet i det bratte, mer skrens i det slake. |
| `poles` | Stavfysikken. |
| `skier` | Skiløperen fra Blender: skjelettet følger kroppen i alle stillinger. |
| `lyd` | Lydene. |
| `slopestyle` | Farten mot hvert hopp og rene landinger i alle tre parkene. |
| `presets` | Alle faste løyper, sortert etter region (hver region bygges én gang). |
| `replay` | Repris. |
| `tycoon` | Tycoon-modusen. |

Resten av `tests/` er verktøy for bilder og målinger, for eksempel:
- `polefilm.js`: bildeserier av stavene.
- `railgallery.js`: bilder av railsene.
- `flowshot.js`: bilder av flow-HUD-en.
- `sfxrender.js`: lager lydene som WAV-filer (også ZzFX-lydene), i `shots/sfx`.
- `spector.js`: fanger ett bilde med Spector og viser hvilke objekter og runder (bildet, skyggene, etterbehandlingen) tegnekallene kommer fra. Fangsten kan åpnes i `spector-vis.html?f=<sted>-<grafikk>`.

## Kontroller

| Situasjon | Kontroller |
|---|---|
| På bakken | A/D sving, W hukk, S brems, mellomrom hopp, Q stake, Shift + W/S press |
| I lufta | A/D skru, W/S salto, Q/E grab, Shift + retning velger grab, Shift + E stiltriks |
| På railen | A/D vrir deg en kvart runde (høyst to), mellomrom gir et lite hopp på railen og pop de siste meterne (hold for å lade) |
| Ellers | R start på nytt, E heis, C kamera, G utstyr, H skjul tastene, Esc meny |

## Toppliste

Topplisten på nett bruker `window.claude.use('db')` i `board.js`. Den finnes bare når siden kjøres som en artifact på claude.ai. Andre steder hoppes den over, og resten av spillet virker som vanlig.
