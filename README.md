# Renracet

Julfestens renlopp för storbilds-tv. Ett valfritt antal heat, heatvinnarna möts i A-finalen (1:a, 2:a och 3:e pris) och de som kom sist i sina heat kör en tröstfinal.

Varje deltagare anmäler sig och styr sin egen ren från mobilen: skanna QR-koden på tv:n, skriv ditt namn och tryck så snabbt du kan när loppet startar. Med mobilstyrning tävlar bara de som har anmält sig. Antal heat och renar per heat ställer du in under Upplägg.

- `index.html` – tv-sidan (öppna den på datorn som är kopplad till tv:n). Allt ställs in under **Inställningar**: heat och finaler eller ett enda lopp (1–12 renar), antal heat, renar per heat, tryck till mål, priser och Firebase.
- `phone.html` – mobilsidan som QR-koden leder till
- `net.js` – liten klient för Firebase Realtime Database (REST, ingen SDK)
- `vendor/qrcode.js` – [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) av Kazuhiko Arase, MIT-licens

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
3. Alla skannar QR-koden och skriver sitt namn. Ställ in antal heat och renar per heat, och klicka **Lotta heat** när alla är med. Mobilen visar själv när det är dags att springa.
