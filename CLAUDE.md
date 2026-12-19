# Renracet – karta för den som ändrar koden

Julfestens renlopp: `index.html` är TV-sidan, `phone.html` är mobilsidan. Statisk sida på GitHub Pages, ingen byggprocess. Mobilerna och TV:n pratar via Firebase Realtime Database (REST, se `net.js`).

**Läs bara filen som ändringen gäller.** Varje fil börjar med en rad som säger vad den gör.

## TV:n (`index.html` + `css/tv.css` + `js/tv/`)
Filerna laddas i den här ordningen och delar globala variabler (`S`, `race`, `net`, `$` …). En fil får vid laddning bara använda det som definierats i en tidigare fil. Timers, observers och lyssnare som kan anropa kod i senare filer startas sist, i `controls.js`, eftersom webbläsaren kan köra dem mellan två filer.

| Fil | Ansvar |
|---|---|
| `js/tv/state.js` | `S` (inställningar, sparas i localStorage), kval → heat → finaler, seedning, `current()`, `field()` |
| `js/tv/race.js` | Canvas-banan, renarna, anmälda på banan, nedräkning, `run()` / `step()` / `finish()`, `stopRace()`, `redo()`. Effekter: hovspår, `leadMark()` (stjärna + "+N steg"), `reveal()` och `banner()`. `lowfx()` = inställningen Färre effekter, `TS()` = textstorlek. `window.renFps` mäter bildfrekvensen |
| `js/tv/beat.js` | Tryck i takt: trummor och blinkande ram på TV:n, synkat med `net.now()` |
| `js/tv/celebrate.js` | `audio()`, fanfar och konfetti efter loppet |
| `js/tv/music.js` | Bakgrundsmusik (mp3 i IndexedDB), tonas ner under lopp och fanfar |
| `js/tv/phones.js` | QR-kod, uppkoppling (`connect()`), spelare och tryck från mobilerna |
| `js/tv/admin.js` | Admin-QR och signerade kommandon från admin-mobilen (`onCmd`) |
| `js/tv/push.js` | Polling av tryck/spelare och `pushState()` – läget som mobilerna läser |
| `js/tv/results.js` | Resultatrutan (`showRes`, `hideRes`) |
| `js/tv/final.js` | Slutresultatet med pall, statistik och tabell (`showFinal`) |
| `js/tv/render.js` | Programmet, prispallen och texterna (`render()`) |
| `js/tv/controls.js` | Knappar, inställningsflikarna, styrning per del (`CTRL(k)`), tangentbord, uppstart |

## Mobilen (`phone.html` + `css/phone.css` + `js/phone/`)
| Fil | Ansvar |
|---|---|
| `js/phone/core.js` | Rum, vem jag är (`me`), skickar tryck och hjärtslag |
| `js/phone/screen.js` | Helskärm, tänd skärm, varning innan man lämnar |
| `js/phone/admin.js` | Adminpanelen och signerade kommandon till TV:n |
| `js/phone/view.js` | Vad som visas: väntan, knappen, placering, steg kvar (`view()`, `prog()`) |
| `js/phone/beat.js` | Styrsättet Tryck i takt. Mobilerna spelar inga ljud, takten hörs bara från TV:n |
| `js/phone/zone.js` | Styrsättet Träffa gröna zonen |
| `js/phone/draw.js` | Styrsättet Rita mönster (mönsterlista `PATTERNS`, likhet i `likeness`) |
| `js/phone/quiz.js` | Frågestyrsätten Räkna rätt, Färgfällan och Ordpusslet (generatorer i `QUIZ`, ordlista i `WORDS`) |
| `js/phone/flick.js` | Styrsättet Flick (skeeball): svep bollen mot ringarna (6/4/2 steg) och hörnhålen (8). Kopieras även in i `tools/styrtest.html` |
| `js/phone/main.js` | Namnformuläret, tar emot läget från TV:n (live + polling) |

## Data i Firebase (`rooms/<RUM>/`)
- `state` – skrivs av TV:n: `stage, label, status (reg|lobby|countdown|running|done|finished), runners, run, ctrl, need, live, fin, beatAt, keys, v`
- `players/<nyckel>` – skrivs av mobilerna: `{name, j, t}` var 4:e sekund
- `taps/<stage>-<run>/<id>` – mobilens antal steg i loppet
- `cmd` – admin-kommando `{c, n, at, h}` (HMAC med admin-koden)
- `clock/<id>` – används för att räkna ut skillnaden mot serverns klocka

## Så gör du en ändring
1. Ändra i rätt fil.
2. Kör `tests/run.sh` (eller `tests/run.sh <del av testnamn>`). Alla ska bli `OK`. `hela-kvallen` kör en hel kväll med 25 mobiler (3 riktiga sidor + 22 simulerade) och kontrollerar bildfrekvensen.
3. Kör `tools/bump.sh` så att versionen höjs i både `index.html` och `phone.html`. Annars kan TV:n och mobilerna köra gamla filer från cachen, och mobilerna laddar om sig själva när TV:ns version skiljer sig.
4. Committa och pusha till `main`. GitHub Pages uppdateras inom några minuter.

## Lägga till ett styrsätt
Lägg namnet i `CTRLS` i `js/tv/controls.js`, en fil i `js/phone/` som ökar `count` och anropar `prog()`, en gren i `view()` i `js/phone/view.js` och filen i listan i `phone.html`. Lägg till ett test i `tests/`.

## Slump och nödläge
Styrsättet `auto` (Slump) låter renarna springa själva med samma slumpmodell som renar utan mobil i `step()`. `S.autoAll` (kryssrutan Nödläge under Styrning) gör att `CTRL()` ger `auto` för alla lopp. Mobilen visar då bara placeringen (`state.ctrl === 'auto'` i `js/phone/view.js`). Uppvärmning går inte att starta i Slump.
I nödläget visar fliken Deltagare en lista (`#ppl-emg`, `emgAdd` i `js/tv/controls.js`). Under anmälan sparas handinlagda namn i `S.extra` och borttagna mobiler i `S.hide`. `doDraw` lägger in `S.extra` med tom nyckel, så de renarna springer själva. Efter stängd anmälan läggs nya renar direkt i `S.pool`, men bara innan första loppet. Borttagna renar hamnar i `S.gone`, och `pool()`/`field()` hoppar över dem (`notGone` i `js/tv/state.js`). Allt sparas lokalt, och `pushState` skickar om `meta` tills det går fram.

## Styrning per lopp
`CTRL(k)` i `js/tv/controls.js`: Nödläge ger `auto`. Annars gäller ett eget val för just det loppet, `S.ctrlK[k]`, som sätts med `#ctrl-now` bredvid startknappen. Därefter gäller gruppens val, `gCtrl(cgrp(k))`. Valet `rand` (Hemlig) lottas bland `randPool()` (ikryssade i `S.randSet`, annars alla `RANDS`) i `run()` och sparas i `race.pick`. Fram till dess visas det som `rand`, både på TV:n och mobilerna. `reveal()` i `race.js` visar vad som lottades. `S.ctrlK` nollas i `drawHeats`.

## Säkerhet
All data ligger under `rooms/<S.room>`. `S.room` är 32 tecken A–Z0–9 (`newRoom()` i `js/tv/phones.js`). TV:n visar bara de 4 första tecknen. Admin-nyckeln `S.adm` är också 32 tecken och används bara som HMAC-nyckel, den skickas aldrig till databasen. Reglerna finns i `FIREBASE-REGLER.md`. `tests/mock-firebase.js` följer samma regler och svarar 401 på allt annat. Lägg därför aldrig data utanför `rooms/<nyckel>/`.

## Ljud, effekter och programmet
- `finBell(place)` i `celebrate.js` ringer en bjällra på TV:n för varje ren i mål. Den anropas från `step()` via `race.rung`.
- Fanfar och konfetti kommer bara vid målgång (`celebrate`), aldrig när slutresultatet öppnas.
- Spelets effekter följer bara `S.lowfx`, inte datorns inställning för minskad rörelse.
- `showProg()` i `results.js` visar hela programmet i overlayen. Det fungerar efter kvalet och mellan alla lopp. Admin-kommandot heter `prog`, och `st.canProg`/`st.progOpen` skickas till mobilerna.
- Musiken går genom `musGraph()` i `music.js`: förstärkning `MUS_BOOST` (2,2) och en limiter. Fanfar, takt och bjällror påverkas inte.
- Statusraderna visas bara för den som styr: `#diag` ligger under Inställningar → Mobiler på TV:n, och `#dg` på mobilen visas bara för admin.

## Datamängd
- Mobilerna lyssnar bara på `state` och på sin egen placering `pl/<id>`, som är `{ v: plats*2 + (i mål ? 1 : 0), r: run % 1e6 }`. `pushPlaces()` i `push.js` skickar bara det som ändrats, högst 2 gånger per sekund.
- `state` skickas bara när läget ändras, och inte under loppet.
- TV:n lyssnar på `players`, `taps` och `cmd` var för sig, aldrig på sina egna skrivningar.
- Att fråga direkt med GET är bara en reserv för när liveanslutningen är tyst. Mobilerna skickar sina steg 8 gånger per sekund.
- `tests/mock-firebase.js` räknar byte. `hela-kvallen` skriver ut datamängden för TV:n och per mobil och sparar `data.json`.
- Namn rensas med `cleanName()` (finns i både `js/tv/state.js` och `js/phone/core.js`): högst 10 tecken, inga kontrolltecken eller < >. Firebase-regeln tillåter högst 20 tecken under `players`.
- Förslag på antal heat: `hcSuggest(n)` och `finalsFor(n, h)` i `state.js`, rutan `#hc-tip` i `render.js`. Rutan visas efter anmälan och före kvalet. "Behåll" sparas i `S.hcKeep`.
- Lotta: `lotta()` i `race.js` kör spelautomaten och sparar valet i `S.drawn[k]`. `drawnFor(k)` gör att `CTRL(k)` visar det lottade direkt, och `run()` använder det utan att lotta om. Admin-kommandot heter `lotta`, och `st.canLotta` skickas till mobilerna.
- Hemlig upprepar aldrig styrningen från loppet innan: `randDraw()` hoppar över `S.lastCtrl`, som sätts i `run()`.

## Vinsthjulet (`hjul/`)
Vinsthjulet (lotteriet) ligger i `hjul/` och använder samma Firebase och `net.js` som renloppet.
| Fil | Ansvar |
|---|---|
| `hjul/index.html` | Hela hjulet i en fil (från Claude-artefakten "Vinsthjulet"). Längst ner finns `window.VH`: `info()`, `join(namn)`, `spin(kraft 0–1 eller null)`, `setRnd()`. Sparas i localStorage (`vinsthjulet.v2`) |
| `hjul/mobil-tv.js` | Storbildens del: fliken Mobiler i Inställningar, QR-kortet `#sec-join`, stora QR:n, namn från mobilerna (`takePlayers`) och adminkommandon (`onCmd`). Sparas i `vinsthjulet.mobil` (`db, room, adm, reg, seen`). Tar Firebase-adressen från Renracet om den finns |
| `hjul/mobil.html` | Mobilsidan: namnformulär för spelarna och adminpanelen (`#a=<admin-kod>` i QR:n) |

Data under `rooms/<rum>/`: `players/<id> = {name, t}` från mobilerna, `cmd` från adminmobilen (`spin`, `spin:<0–100>`, `rnd:0/1`, `reg:0/1`, `qr`, HMAC som i renloppet) och `hjul` från storbilden (`names, turn, left, total, spin, rnd, game, mode, win, reg, full, ack, pack`). Kraften ger snurrtid 6–40 s som Gubbe-läget. I slumpläge (`S.rnd`) ignoreras kraften och admin startar bara snurren. I Gubbe-läget (`S.mode === 'puller'`) får den som står på tur (`turn` i `hjul`, från `nextSpinner()`) en kraftmätare på mobilen och skriver `pull = {id, p, n, at}`. `onPull` i `mobil-tv.js` godtar bara en mobil som gått med (`M.seen[id]`) och vars namn är `turn` (före första snurren får alla dra), och kvitterar med `pack`. Admin kan alltid dra (testet `vinsthjul-gubbe`). Namn för hand under Deltagare fungerar alltid (nödläge). Testet heter `vinsthjul`.

Regler: när sista enheten är vunnen ger `needLock()` en extra inlåsningssnurr (bara i Lyckohjulet, när dödskalle eller bomber är på). `lockSpin` i `spin()`/`finish()`: hamnar den på vinnaren själv blir det dödskalle via `isBackWin()`, en bomb smäller som vanligt, och någon annan låser in enheten (`finishLock()`, `session.locked = ts` för sista dragningen) och öppnar slutstatistiken (`scheduleFinale()`). `lock` skickas till mobilerna. Bomben nollställer `session.draws` men lägger dem i `session.wiped`, som följer med till arkivet. `visibleWiped()` räknas in i statistiken ("lottad N gånger", dödskallar) och i Dragningar ("tog bomben"), men inte i vinsterna. Ångra bomben tar bort dem ur `wiped` igen. Testet heter `vinsthjul-regler`.
