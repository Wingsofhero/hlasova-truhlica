# Hlasová truhlica

Jednoduchý MVP prototyp mobilnej aplikácie:

- jedna používateľská obrazovka s truhlicou,
- červené nahrávacie tlačidlo,
- nahrávanie hlasu cez mikrofón,
- pokus o slovenský prepis reči cez Web Speech API,
- odoslanie hlasu a textu na jednoduchý Node backend,
- admin prehľad na `/admin.html`.

## Spustenie

```bash
npm start
```

Potom otvor:

- aplikácia: `http://localhost:4173`
- admin: `http://localhost:4173/admin.html`

## Poznámky pre Google Play

Toto je webový MVP základ. Na reálne vydanie v Google Play treba doplniť:

- produkčný backend s databázou a prihlasovaním admina,
- spoľahlivý prepis reči cez serverovú službu,
- privacy policy s reálnym prevádzkovateľom,
- Android obal, napríklad Capacitor alebo Expo/React Native,
- ikonu aplikácie, screenshoty a popis v Google Play Console.
