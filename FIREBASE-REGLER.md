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

## Vinsthjulet

Vinsthjulet (`hjul/`) använder samma regler. Det har ett eget rum med egen nyckel på 32 tecken och skriver bara under `rooms/<rum>/` (`players`, `cmd`, `hjul`, `clock`). Inget behöver ändras i reglerna.

## Bra att veta

- När TV:n startar version 28 får den automatiskt en ny lång rumsnyckel och en ny admin-QR. Gamla QR-koder och skärmdumpar slutar fungera.
- **Ny rumskod** under Mobiler ger en ny nyckel. Använd den om en QR-kod har spridits utanför festen.
- Gamla spel med korta rumskoder ligger kvar men går inte att läsa. De kan raderas i konsolen under **Data**.
