# FRONTIER – Beyond the Known (Arbeitstitel)

Ein Singleplayer-Erkundungsspiel im Browser: Du strandest in einem kleinen, handkuratierten Sonnensystem und kommst voran, indem du die Welt verstehst. Worum es geht, steht in [docs/VISION.md](docs/VISION.md).

**Stand:** Phase 1. Man steht auf dem Planeten Mira an der Absturzstelle, läuft über die Kugel (3., 1. oder 2. Person) und fliegt mit dem Schiff: einsteigen, starten, schweben, fliegen, landen. Wer hoch genug steigt, sieht die Atmosphäre verblassen, Sterne, die anderen Planeten und den Mond Pip. Ton und Musik entstehen im Browser. Das Gelände entsteht in Web Workern.

```bash
npm install
npm run dev
npm test
npm run messung    # Leistung im Chrome messen (öffnet ein Fenster)
```

Werkzeuge für Phase 3 (mit `npm run dev`): `/werkstatt.html` ist die Planetenwerkstatt (ein Körper aus festen Blicken, Regler für Gelände und Palette, Falschfarben, Messwerte), `/stil.html` das Stil-Mockup mit den Looks nebeneinander.

Im Browser auf „Klicken zum Starten“ klicken. W A S D oder Pfeiltasten gehen, Maus umsehen, Shift rennen, Leertaste springen, V Ansicht, Mausrad Kameraabstand, N zweimal Notruf (zurück zur Absturzstelle), F2 Debug-Panel, Esc Pause.

Am Schiff: E einsteigen, G (oder Leertaste) starten. W und S stellen den Schub ein: mit wenig Schub schwebt das Schiff und hält die Höhe, mit mehr fliegt es, die Maus lenkt. Leertaste und C steigen und sinken, A und D seitwärts, Q und E rollen im Flug, Shift Boost, X bremst bis zum Stillstand, G landet (unter 40 m und langsamer als 10 m/s), gelandet steigt E aus. V wechselt ins Cockpit. L ruft die Landeautomatik, H blendet den künstlichen Horizont ein und aus. Wer zu hart aufschlägt, verliert das Schiff; ein neues wartet an der Absturzstelle. Die Pfeiltasten wirken wie W A S D.

Ton und Musik lassen sich im Startbildschirm (auch in der Pause, Esc) einzeln ein- und ausschalten.

## Spielesammlung

Das Spiel läuft auch in der Spielesammlung unter `games/elmos-sky/`. Dort liegt nur der fertige Build, mit relativen Pfaden. Aktualisieren:

```bash
npm run to-games   # baut und ersetzt ../games/games/elmos-sky/ komplett
```

Danach im Repo `games` committen (in der Nachricht den Commit von hier nennen) und dort deployen.

Three.js (MIT License). Teile des Terrain-Codes stammen aus dem Schwesterprojekt [Oliversum](https://github.com/elmohuppi-stack/oliversum).
