# Kraken.io (2D Mobile Web Game)

Een complete, `GitHub` & `Replit`-klare prototype van **Kraken.io** met:
- Singleplayer (bots), power-ups, orbs, tentakel-collisions
- Shop (skins, inkt, hoeden) + lokale opslag (coins, highscores, settings)
- Dagelijkse uitdagingen
- **Online (prototype)** via WebSocket relay (rooms / FFA)
- Mobile-first UI (virtuele joystick + power-up knoppen)
- Geen externe libraries (client), eenvoudige Node.js server

## Snelstart (lokaal / Replit)
1. **Download / unzip** dit project.
2. Open in Replit of lokaal met Node 18+.
3. Installeer dependencies:
   ```bash
   npm install
   ```
4. Start server:
   ```bash
   npm start
   ```
5. Open in browser: `http://localhost:3000` (mobile viewport aanbevolen).

## Projectstructuur
```
public/            # client (HTML/CSS/JS)
  index.html
  styles.css
  src/
    main.js
    game.js
    ui.js
    input.js
    audio.js
    storage.js
server/
  server.js        # Express + WebSocket relay
package.json
README.md
```

## Besturing
- **Joystick** linksonder (touch/muis) → bewegen
- **Power-ups** rechtsonder:
  - 🌪 Inktwolk (5s onzichtbaar)
  - ⚡ Turbozwem (korte boost)
  - 🧲 Energie-magneet (trekt orbs aan)
  - 🪝 Tentakel-grab (vertraagt dichtstbijzijnde vijand)

## Game regels
- Verzamel orbs → tentakels worden langer, score stijgt.
- Raakt jouw **kop** een vijandelijke tentakel → je sterft en verliest de ronde.
- Raakt een vijand met z’n **kop jouw tentakel** → vijand sterft.
- Eigen tentakels aanraken mag.

## Online (Prototype)
- FFA en Private Room (met room code).
- Server is **relay** (client-simulated). Voor productie:
  - maak de server autoritatief m.b.t. beweging & collisions.
  - anti-cheat & rate limiting.
- Server start op `/` (client files) en WebSocket op `/ws`.

## Opslag
- Coins, highscores, gekochte items en instellingen in `localStorage` (key prefix `kraken_`).

## Thema’s & Events (aanpasbaar)
- In code zijn voorbeeldkleuren en simpele parallax-effecten opgenomen.
- Je kunt eenvoudig tilesets/achtergronden toevoegen in `draw()`.

## Bekende beperkingen (prototype)
- Online is niet fraudebestendig (client-trust).
- Geen server-side physics. Singleplayer physics wel volledig client-side.
- Bots zijn eenvoudig (seek orbs + basic avoidance).

## License
MIT – gebruik en breid uit zoals je wilt.
