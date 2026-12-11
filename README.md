# Renracet

Julfestens renlopp för storbilds-tv, där vi korar kontorets **renskötare**.

1. **Kvalet:** alla kör samtidigt. Placeringen seedar alla till heaten (ormseedning), så att de bästa hamnar i olika heat.
2. **Heaten** (antal ställs in, standard 5): 1:an och 2:an går till A-finalen, 3:an och 4:an till B-finalen, resten till C-finalen.
3. **Finalerna** körs i ordningen C, B, A. Vinnarna i C- och B-finalen får pris, och 1:an, 2:an och 3:an i A-finalen får pris. A-finalens vinnare blir kontorets renskötare.

Det finns också läget **Ett enda lopp**, där 1–30 renar kör ett lopp utan kval och heat.

Varje deltagare anmäler sig och styr sin egen ren från mobilen: skanna QR-koden på tv:n, skriv ditt namn och tryck så snabbt du kan när loppet startar. Med mobilstyrning tävlar bara de som har anmält sig. Antal heat ställer du in under Inställningar.

- `index.html` – tv-sidan (öppna den på datorn som är kopplad till tv:n). Allt ställs in under **Inställningar**: kval, heat och finaler eller ett enda lopp, antal heat, minsta och högsta antal tryck (slumpas för varje lopp), priser och Firebase.
- `phone.html` – mobilsidan som QR-koden leder till
- `net.js` – liten klient för Firebase Realtime Database (REST, ingen SDK)
- `css/`, `js/tv/`, `js/phone/` – koden uppdelad per ansvar, se `CLAUDE.md` för en karta
- `tests/run.sh` – flödestester med en låtsas-Firebase (kräver Node, Python och Playwright)
- `vendor/qrcode.js` – [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) av Kazuhiko Arase, MIT-licens

## Vinsthjulet

Lotteriets vinsthjul finns på `hjul/` (till exempel `https://henkenordstrom.github.io/renracet/hjul/`). Det använder samma Firebase som renloppet.

1. Öppna **Inställningar → Mobiler** och koppla upp mot databasen (adressen hämtas från Renracet om den redan är inlagd i samma webbläsare).
2. QR-koden visas i rutan **Var med från mobilen**. Den som skannar skriver sitt namn och hamnar direkt i hjulet. **Visa stort** visar koden över hela skärmen. **Stäng anmälan** när alla är med.
3. **Visa admin-QR** och skanna den med din egen mobil. Där väljer du hur hårt hjulet ska snurra (5–100 %, ungefär 6–40 sekunder) och trycker **Snurra**. Med **Slumpläge** på får hjulet en slumpad fart och tid, och du trycker bara på **Starta snurren**.
4. **Gubbe-läget** (Inställningar → Snurrsätt → Gubbe): den som står på tur får en kraftmätare och en håll-in-knapp på sin egen mobil. Före första snurren får alla dra. Admin kan alltid dra åt någon från adminmobilen.
5. Nödläge: namn kan alltid skrivas in för hand under **Deltagare**.

## Så sätter du upp Firebase (en gång, ca 5 minuter)

1. Gå till <https://console.firebase.google.com> och logga in med ett Google-konto.
2. **Skapa ett projekt**, till exempel `renracet`. Google Analytics behövs inte.
3. Välj **Build → Realtime Database → Create database**. Välj platsen **Belgium (europe-west1)** och sedan **Start in locked mode**.
4. Öppna fliken **Rules**, ersätt allt med det här och klicka **Publish**:

   ```json
   {
     "rules": {
       "rooms": { ".read": true, ".write": true }
     }
   }
   ```

5. Kopiera databasens adress högst upp på fliken **Data**, till exempel
   `https://renracet-1234-default-rtdb.europe-west1.firebasedatabase.app`.
6. Öppna Renracet, klistra in adressen under **Mobilstyrning** och klicka **Koppla upp**.

Databasen innehåller bara deltagarnas namn och antal tryck. Den som har adressen kan läsa och skriva under `rooms`, så ta gärna bort datan eller stäng reglerna efter festen.

## På festen

1. Öppna **Inställningar**: välj upplägg, antal tryck till mål och priser, och koppla upp mot Firebase.
2. Klicka **Storbildsläge**. Mellanslag startar loppet och går vidare till nästa.
3. Alla skannar QR-koden och skriver sitt namn. Klicka **Stäng anmälan** när alla är med och starta kvalet. Mobilen visar själv när det är dags att springa.
