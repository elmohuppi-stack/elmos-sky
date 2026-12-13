# FRONTIER – Beyond the Known (Arbeitstitel)

Ein Singleplayer-Erkundungsspiel im Browser: Du strandest in einem kleinen, handkuratierten Sonnensystem und kommst voran, indem du die Welt verstehst. Worum es geht, steht in [docs/VISION.md](docs/VISION.md).

**Stand (0.1.28):** Phasen 0 bis 4 sind gebaut. Man steht auf dem Planeten Mira an der Absturzstelle, läuft über die Kugel (3., 1. oder 2. Person) und fliegt nahtlos ins All, zum Mond Pip und zu den Planeten Dorn, Esse und Glas (dort Rohfassungen ohne Rätsel). Mira hat Biome, Pflanzen, Tag und Nacht und einen eigenen Toon-Look. Scan-Puls, Analyse und Kamera füllen den Codex mit Funden, Fotos und Erkenntnissen; der Spielstand liegt in IndexedDB. Ton und Musik entstehen im Browser, das Gelände in Web Workern.

**Als Nächstes (neu ausgerichtet am 13.12.2026):** ein vollständiger kleiner Spielabschnitt auf Mira, der Vertical Slice: drei Ressourcen, Schiffsreparatur, reagierende Pflanzen, zwei Tierarten, eine Höhle mit Rätsel und ein erstes Upgrade. Siehe [docs/ROADMAP.md](docs/ROADMAP.md), Phase 5. Danach wird Miras Meer belebt: schwimmen, tauchen, Leben unter Wasser (Phase 5b). Der Tauch-Test steht (schwimmen, tauchen, Unterwasserbild, Fischschwarm); offen ist die Entscheidung, ob Tauchen so trägt (Roadmap, Phase 5b).

Planung: [Vision](docs/VISION.md) · [Game Design](docs/GDD.md) · [Architektur](docs/TECHNICAL_ARCHITECTURE.md) · [Roadmap](docs/ROADMAP.md) · [Offene Fragen](docs/OPEN_QUESTIONS.md)

```bash
npm install
npm run dev
npm test
npm run typecheck
npm run build
npm run messung    # Leistung im Chrome messen (öffnet ein Fenster)
```

Werkzeuge (mit `npm run dev`, nicht im Build): `/werkstatt.html` ist die Planetenwerkstatt (ein Körper aus festen Blicken, Regler für Gelände und Palette, Falschfarben, Messwerte), `/stil.html` das Stil-Mockup mit den Looks nebeneinander, `/pflanzen.html`, `/schiff.html` und `/klang.html` die Mockups für Pflanzen, Schiff und Klang.

Im Browser auf „Klicken zum Starten“ klicken. W und S (oder ↑ ↓) gehen, A und D drehen, Maus umsehen, Shift rennen, Leertaste springen, V Ansicht, Mausrad Kameraabstand, N zweimal Notruf (zurück zur Absturzstelle), F2 Debug-Panel, Esc Pause.

Entdecken: F sendet den Scan-Puls, E gehalten analysiert ein Objekt aus der Nähe, R fotografiert, TAB öffnet den Codex. T wählt ein Ziel, M öffnet die Systemkarte.

Am Schiff: E einsteigen, G (oder Leertaste) starten. W und S stellen den Schub ein: mit wenig Schub schwebt das Schiff und hält die Höhe, mit mehr fliegt es, die Maus lenkt. Leertaste und C steigen und sinken, A und D seitwärts, Q und E rollen im Flug, Shift Boost (im All gehalten: Pulsantrieb zum Ziel), X bremst bis zum Stillstand, G landet (unter 40 m und langsamer als 10 m/s), gelandet steigt E aus. V wechselt ins Cockpit. L ruft die Landeautomatik, H blendet den künstlichen Horizont ein und aus. Wer zu hart aufschlägt, verliert das Schiff; ein neues wartet an der Absturzstelle. Die Pfeiltasten wirken wie W A S D.

Die vollständige Steuerung steht im Startbildschirm und im [GDD](docs/GDD.md), Abschnitt 12. Ton und Musik lassen sich im Startbildschirm (auch in der Pause, Esc) einzeln ein- und ausschalten.

## Spielesammlung

Das Spiel läuft auch in der Spielesammlung unter `games/elmos-sky/`. Dort liegt nur der fertige Build, mit relativen Pfaden. Aktualisieren:

```bash
npm run to-games   # baut und ersetzt ../games/games/elmos-sky/ komplett
```

Danach im Repo `games` committen (in der Nachricht den Commit von hier nennen) und dort deployen.

Three.js (MIT License). Teile des Terrain-Codes stammen aus dem Schwesterprojekt [Oliversum](https://github.com/elmohuppi-stack/oliversum).

## Lizenz

Das Spiel steht unter der GNU General Public License, Version 3 oder neuer (GPL-3.0-or-later). Der Wortlaut steht in [LICENSE](LICENSE).
