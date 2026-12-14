# FRONTIER – Hinweise für Claude Code

Singleplayer-Erkundungsspiel im Browser (Arbeitstitel). Die Planung steht in `docs/`:
[VISION](docs/VISION.md) · [GDD](docs/GDD.md) · [TECHNICAL_ARCHITECTURE](docs/TECHNICAL_ARCHITECTURE.md) · [ROADMAP](docs/ROADMAP.md) · [OPEN_QUESTIONS](docs/OPEN_QUESTIONS.md) · [PLAN_UPDATE](docs/PLAN_UPDATE.md) (Abhakliste; vor neuen Inhalten zuerst diese Wellen, Analyse dazu in [PLAN_SCHWAECHEN](docs/PLAN_SCHWAECHEN.md)).
Pro Sitzung eine Aufgabe aus der Roadmap; nach jeder Phase die Dokumente an das Gebaute anpassen.

## Befehle

```bash
npm run dev        # Entwicklungsserver
npm test           # Vitest: Golden Tests, Laufen, Terrain
npm run typecheck  # tsc --noEmit
npm run build      # Typprüfung und Build nach dist/
npm run messung    # Leistung im Chrome messen, Ergebnis in messungen/<version>.json, Vergleich mit der vorigen Version
                   # (mit der Abnahme von Phase 2: Mira → Pip → Mira; nur sie: node scripts/messung.mjs --nur abnahme)
                   # --schonend: mit 60-Hz-Bremse, wenig Last; findet Hänger und nachgebaute Programme (neue_programme)
npm run to-games   # Build in die Spielesammlung kopieren (../games/games/elmos-sky), danach dort committen und deployen
node scripts/stil.mjs  # Bildschirmfotos aus dem Stil-Mockup (stil.html) nach docs/stil/, kurzer Lauf ohne Fenster
node scripts/pflanzen.mjs  # Bildschirmfotos aus dem Pflanzen-Mockup (pflanzen.html) nach docs/pflanzen/
node scripts/schiff.mjs    # Bildschirmfotos aus dem Schiffs-Mockup (schiff.html) nach docs/schiff/
node scripts/klang.mjs     # Klang-Mockup (klang.html) ohne Lautsprecher abspielen: Lautheit jeder Variante, Bildschirmfoto nach docs/klang/
node scripts/werkstatt.mjs  # Bildblätter und Messwerte aus der Planetenwerkstatt (werkstatt.html) nach docs/werkstatt/
```

`?autostart` an der Adresse überspringt den Startbildschirm, `&autowalk` läuft geradeaus, `&view=first|second` wählt die Ansicht, `&ship` startet im Schiff, `&ufer` stellt die Figur an die Küste mit Blick aufs Meer (zum Testen des Wassers; das Schiff bleibt an der Absturzstelle), `&uhr=6.5` startet zu einer Uhrzeit (Sonnenzeit der Absturzstelle), `&terrain=main` baut das Gelände im Hauptthread statt in Workern (für automatische Prüfungen, Bildschirmfotos und Vergleiche). `&morph=off` schaltet das Geomorphing aus (zum Vergleichen). `window.frontier.ready` meldet, wann der Boden steht; `window.frontier.drive` setzt vor jedem Physikschritt die Eingaben des Schiffs (Pilot für die Messstrecken). `window.frontier.codex`, `.scanner`, `.bus` und `.finds` geben automatischen Prüfungen Zugriff auf Scanner und Codex; `.mira`, `.pip`, `.centre(id)` und `.sun` auf die Körper und das Bezugssystem (`.body` ist der Körper, in dessen System gerechnet wird); `.bodies()` auf die gebauten Körper (Dorn, Esse und Glas entstehen erst bei 600 km Abstand), `.nav()` auf alle Ziele, `.target` auf das gewählte Ziel (lesen und setzen, z. B. `'dorn'`) und `.sysMap` auf die Systemkarte.

`/werkstatt.html` ist die Planetenwerkstatt (Mira, Pip, Dorn, Esse oder Glas, Regler, Falschfarben, Messwerte; `?body=pip&view=hoch&layer=slope&sheet&p.peaks=300&c.grass=7fcf53`). `/stil.html` ist das Stil-Mockup aus Phase 3 (Varianten in `src/tools/stile.ts`); es gehört nicht zum Build, ebenso `/pflanzen.html`, das Pflanzen-Mockup (sechs Arten in je drei Entwürfen, `?licht=tag|nacht`), `/schiff.html`, das Schiffs-Mockup (Entwürfe in `src/ship/designs.ts`, gelandet, schwebend und im Flug; `?licht=nacht&kanzel=auf&drehen=an`), und `/klang.html`, das Klang-Mockup (Klangfläche, Schritte, Triebwerk in Varianten zum Anhören; `?amb=A|B&ort=wald&uhr=22&schritt=A&boden=rock&schiff=B`). `?view=absturz|stele|weite|anflug|kueste|wald&stil=alle|heute|A|B|C&licht=tag|abend&detail=an|aus` wählt Blick, Stil, Licht und Nahdetail.

Vor jeder Messung, die verglichen werden soll, die Version in `package.json` erhöhen. Übernahmen aus Oliversum stehen in der Architektur, Abschnitt 11.

## Regeln (Architektur, Abschnitt 6)

- `src/gen/` kennt weder Three.js noch den DOM. In der Höhenfunktion nur `+ − × ÷`, `Math.sqrt`, `Math.floor`, `Math.abs`, `Math.imul`, `Math.min`, `Math.max`; kein `sin`, `cos`, `tan`, `pow`, `exp`, `acos`, `hypot`, kein `Math.random`.
- Ändert sich eine Höhe, schlagen die Golden Tests fehl. Das ist nur zusammen mit einem höheren `GENERATOR_VERSION` erlaubt.
- Orte sind Einheitsvektoren in `src/data/sites/`, nicht Breite und Länge.
- Spielinhalte sind Daten in `src/data/`, kein Code.
- Systeme reden über einen Ereignisbus, nicht direkt (sobald es mehr als ein System gibt).
- Kamerarelatives Rendern: Die Kamera steht im Ursprung, die Welt wird um minus die Augenposition verschoben. Geometrie relativ zu einem nahen Mittelpunkt speichern, nie relativ zum Planetenmittelpunkt.
- Nichts von fremden Servern laden (Schriften, Bibliotheken).

## Repository

Öffentlich auf GitHub: keine internen Namen, Zugangsdaten oder persönlichen Daten in Code, Commits und Dokumenten. Deutsche Texte ohne Genderformen.
