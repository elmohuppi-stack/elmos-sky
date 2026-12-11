# Offene Fragen

Stand: 2026-12-11

Die Dokumente treffen an diesen Stellen eine Annahme. Jede Annahme lässt sich ändern, solange die genannte Phase noch nicht begonnen hat.

## Vor Phase 0 zu klären

| # | Frage | Aktuelle Annahme |
| --- | --- | --- |
| 1 | Ist die gestaffelte Veröffentlichung in Ordnung (v1.0 = Mira, Pip, Dorn; Glas und Esse später)? | Ja – auch mit dem schnelleren Tempo bestimmt ab Phase 3 der Inhalt die Dauer |
| 2 | Bleibt „FRONTIER“ der Name? | Nur Arbeitstitel; „Frontier“ ist als Studioname (Frontier Developments) bekannt |
| 3 | Sprache des Spiels: Deutsch, Englisch oder beides? | Texte von Anfang an in Sprachdateien, zuerst Deutsch |
| 4 | Soll das Projekt öffentlich (Open Source, itch.io) oder zunächst privat entstehen? | **Das Repository ist bereits öffentlich** (Stand 7. Dezember 2026). Flug-Demo in der Spielesammlung wie Oliversum und Benweltall. Offen: Lizenz festlegen |

## Vor der jeweiligen Phase zu klären

| # | Frage | Aktuelle Annahme | Fällig vor |
| --- | --- | --- | --- |
| 6 | Woher kommen 3D-Modelle (Module, Ruinen)? | Aus Grundformen im Code erzeugt, wie Schiff, Figur und Pflanzen | Phase 5 |
| 8 | Wie fremd sollen die Kartografen wirken – Symbole, eigene Schrift, Stimme? | Nur Symbole und Töne, keine lesbare Schrift | Phase 5 |
| 9 | Soll der Schiffscomputer eine Persönlichkeit und einen Namen haben? | Ja, knapp und trocken, nur Text | Phase 5 |
| 10 | Wie lang ist ein Tag auf Mira in Echtzeit? | 20 Minuten | Phase 3 |
| 11 | Soll es einen Kreativ- oder Fotomodus ohne Gefahren geben? | Nein in v1; der Betrachter-Modus über Links deckt einen Teil ab | Phase 6 |
| 12 | Wie konkret ist das Ende – was sieht man hinter dem Sprungtor? | Offenes Ende mit Ausblick, bis die prozeduralen Systeme existieren | Phase 8 |
| 14 | **Eigenständigkeit gegenüber Outer Wilds:** Verschwundene Zivilisation mit Nachricht aus Fragmenten, Signal-Empfänger mit Frequenzen und ein Logbuch mit offenen Fragen liegen nah an Outer Wilds. Was ist die eigene Wendung? | Als Genre in Ordnung. Für Kartografen und Signal-Empfänger eine Wendung suchen, die nur FRONTIER hat, etwa: Die Kartografen haben das System vermessen, nicht besiedelt, und ihre Fragmente sind Messdaten, die man mit eigenen Scans vergleicht | Phase 5 |

## Entschieden

| Frage | Entscheidung | Datum |
| --- | --- | --- |
| Woher kommt das Schiffsmodell? (Teil von Frage 6) | **Aus Grundformen im Code**, kein Blender-Modell. Gewählt im Schiffs-Mockup (`schiff.html`): der Rochen, im Spiel seit 0.1.21 | 2026-12-11 |
| Woher kommen Klänge und Musik? (früher Frage 7) | **Alles im Browser erzeugt** (Web Audio), ohne Dateien und ohne Aufnahmen: Klangfläche, Schritte, Triebwerk und Musik. Gewählt im Klang-Mockup (`klang.html`), im Spiel seit 0.1.20 | 2026-12-11 |
| Wie unterscheidet sich der Toon-Look von Benweltall? (früher Frage 15) | **Look D · Kräftig mit Ferne** aus dem Stil-Mockup (`stil.html`, Bilder in `docs/stil/`): kräftige Farben, drei Lichtstufen mit leicht weichen Kanten, etwas Randlicht, keine Umrisse, und die Ferne verblasst ins Himmelsblau. Im Spiel seit 0.1.13 | 2026-12-11 |
| Wie groß ist Mira? (früher Frage 13) | **5 km Radius** als Vorgabe; im Startbildschirm auf 2,5, 10 oder 20 km umschaltbar. Nach dem Spieltest von Phase 1 entschieden: Fliegen und Laufen passen in dieser Größe | 2026-12-10 |
| Code aus Oliversum übernehmen oder neu schreiben? | Teile kopieren und vereinfachen (siehe [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md), Abschnitt 11), kein gemeinsames Paket | 2026-12-07 |
| WebGL oder WebGPU? (früher Frage 5) | **WebGL bis mindestens v1.0**, mit `WebGLRenderer` und Shadern in GLSL. Geomorphing, Himmel und Atmosphärenrand lassen sich so fast unverändert aus Oliversum übernehmen; mit `WebGPURenderer` und TSL müsste jedes dieser Teile neu geschrieben werden. Neu prüfen erst, wenn eine Messung zeigt, dass WebGL nicht reicht | 2026-12-08 |
| Treibstoff und Bahnmechanik wie in Oliversum? | Nein. Sie dienen dem Können beim Fliegen, nicht dem Verstehen, und widersprächen der Regel „kein Grind“ | 2026-12-07 |

## Bewusst vertagt

- Bojen und Notizen anderer Spieler (braucht das Backend)
- Erstentdecker-Status und Community-Atlas
- Gamepad
- Ozeanplanet
- Weitere, prozedural erzeugte Sonnensysteme
