# 🎨 Kream Art Studio

Een verslavende **idle / clicker game**, gebouwd met React + Vite. Klik op het
canvas om inspiratie te verdienen, koop producenten die automatisch inspiratie
maken, ontgrendel upgrades en jaag op prestaties.

## Waarom dit "verslavend" is

De game gebruikt bewust de klassieke idle-game hooks:

- **Snelle feedbackloop** — elke klik geeft direct een zwevende `+N`.
- **Exponentiële progressie** — producenten worden duurder maar produceren meer.
- **Upgrades** met x2 / x3 multipliers die alles versnellen.
- **Prestaties** als kleine mijlpaal-beloningen (dopamine hits).
- **Offline-progressie** — je atelier blijft doorwerken; bij terugkomst krijg
  je een "Welkom terug"-bonus (tot 8 uur).
- **Automatisch opslaan** in `localStorage`, dus je voortgang blijft bestaan.

## Spelen (lokaal)

```bash
npm install
npm run dev
```

Open daarna de URL die Vite toont (standaard http://localhost:5173).

## Bouwen voor productie

```bash
npm run build      # output in dist/
npm run preview    # bekijk de productie-build lokaal
```

## Structuur

| Bestand              | Inhoud                                                        |
| -------------------- | ------------------------------------------------------------ |
| `src/gameData.js`    | Game-balans: producenten, upgrades, prestaties, formules.    |
| `src/App.jsx`        | Game-loop, opslaan/laden, offline-progressie, volledige UI.  |
| `src/index.css`      | Styling / kunst-thema.                                       |

Alle balans-waarden (prijzen, productie, multipliers) staan in `gameData.js` en
zijn makkelijk aan te passen.
