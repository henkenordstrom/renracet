# Firebase-regler för Renracet

Spelet lagrar allt under `rooms/<rumsnyckel>`. Rumsnyckeln är 32 slumpade tecken som bara finns i QR-koden på TV:n. Det går inte att gissa sig fram till den. Reglerna nedan gör att:

- ingen kan läsa eller lista roten eller `rooms`, så ingen kan se vilka spel som finns
- bara den som har hela nyckeln från QR-koden kan läsa och skriva i ett spel
- korta nycklar och allt annat i databasen är stängt
- ett namn får vara högst 20 tecken i databasen. Spelet tillåter 10, men en emoji räknas som 2 hos Firebase

```json
{
  "rules": {
    ".read": false,
    ".write": false,
    "rooms": {
      "$room": {
        ".read": "$room.length >= 32",
        ".write": "$room.length >= 32",
        "players": {
          "$p": {
            ".validate": "!newData.exists() || (newData.child('name').isString() && newData.child('name').val().length <= 20)"
          }
        }
      }
    }
  }
}
```

## Så klistrar du in reglerna

1. Öppna console.firebase.google.com och välj projektet.
2. Gå till **Build → Realtime Database → Rules**.
3. Ersätt allt i rutan med texten ovan och tryck **Publish**.

Klistra in reglerna först när TV:n visar Version 37 eller senare. Äldre versioner tillät längre namn. Annars spelar ordningen ingen roll. Spelet använder samma sökväg (`rooms/…`) som förut, så det fungerar både med de gamla och de nya reglerna. Därför slutar inget fungera mellan att koden publiceras och att du klistrar in reglerna.

## Adminmobilen

Admin-QR:n innehåller en egen hemlig nyckel på 32 tecken. Den skickas aldrig till databasen. Den används bara för att signera kommandona från adminmobilen, och TV:n gör bara det som är signerat med rätt nyckel. Den som bara har spelar-QR:n kan alltså inte styra TV:n.

## Adressen är inbyggd i spelet

Adressen till databasen står i `DEFAULT_DB` i `js/tv/state.js`, så den som öppnar TV-sidan slipper klistra in den. TV:n kopplar upp mot den när ingen annan adress har angetts under Mobiler. Den som vill använda en egen databas klistrar in sin adress där som förut.

Adressen är inte hemlig. Den har alltid funnits i varje spelar-QR, och nu syns den även i koden på GitHub. Reglerna ovan bygger inte på att adressen är okänd:

- Det går inte att lista eller läsa något utan en rumsnyckel på 32 slumpade tecken (36^32 möjligheter), så ingen kan hitta eller störa ett pågående spel.
- Admin-kommandon kräver dessutom admin-nyckeln, som aldrig finns i databasen.
- Det som återstår är att någon som läser koden kan skriva skräp under ett eget påhittat rum. Det påverkar inga spel. På gratisplanen (Spark) kostar det heller inget, databasen slutar bara ta emot data om gränsen på 1 GB nås. Gamla rum kan raderas i konsolen under **Data**.
- Gratisplanen tillåter 100 samtidiga anslutningar och 10 GB nedladdat per månad för hela databasen. En fest med 25 mobiler ryms gott, men om många använder länken samma kväll delar de på det.

## Bra att veta

- När TV:n startar version 28 får den automatiskt en ny lång rumsnyckel och en ny admin-QR. Gamla QR-koder och skärmdumpar slutar fungera.
- **Ny rumskod** under Mobiler ger en ny nyckel. Använd den om en QR-kod har spridits utanför festen.
- Gamla spel med korta rumskoder ligger kvar men går inte att läsa. De kan raderas i konsolen under **Data**.
