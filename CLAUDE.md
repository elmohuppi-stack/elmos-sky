# FRONTIER – Hinweise für Claude Code

Singleplayer-Erkundungsspiel im Browser (Arbeitstitel). Die Planung steht in `docs/`:
[VISION](docs/VISION.md) · [GDD](docs/GDD.md) · [TECHNICAL_ARCHITECTURE](docs/TECHNICAL_ARCHITECTURE.md) · [ROADMAP](docs/ROADMAP.md) · [OPEN_QUESTIONS](docs/OPEN_QUESTIONS.md).
Pro Sitzung eine Aufgabe aus der Roadmap; nach jeder Phase die Dokumente an das Gebaute anpassen.

## Befehle

```bash
npm run dev        # Entwicklungsserver
npm test           # Vitest: Golden Tests, Laufen, Terrain
npm run typecheck  # tsc --noEmit
npm run build      # Typprüfung und Build nach dist/
```

`?autostart` an der Adresse überspringt den Startbildschirm, `&autowalk` läuft geradeaus, `&view=first|second` wählt die Ansicht (für automatische Prüfungen und Bildschirmfotos mit Headless Chrome).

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
