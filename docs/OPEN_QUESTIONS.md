# Offene Fragen

Stand: 2026-12-13 (Antworten zu Lizenz, Ende, Gebäuden und Mycelia; Neuausrichtung, siehe [VISION.md](VISION.md))

Die Dokumente treffen an diesen Stellen eine Annahme. Jede Annahme lässt sich ändern, solange die genannte Phase noch nicht begonnen hat.


## Vor Phase 0 bis Phase 8 zu klären

| # | Frage | Aktuelle Annahme | Fällig vor |
| --- | --- | --- | --- |
| 12 | **Das Ende:** Wenn der Spieler das Relais am Ende einschaltet, was sieht er? Vorschlag: Die Sterne verändern sich, am Himmel leuchtet ein Tor auf, und mehr zeigt das Spiel nicht. | So wie im Vorschlag, offenes Ende | Phase 8 |
| 14 | **Eigenständigkeit gegenüber Outer Wilds:** Ist die Wendung mit den zurückgezogenen Kartografen eigen genug, oder erinnert sie zu sehr an Outer Wilds? | Ja, vorerst. Nach dem Vertical Slice mit einem Testspieler prüfen | Phase 5 |
| 17 | **Gebäude (Basenbau):** Sollen Gebäude wie Habitat, Lager und Labor aufgestellt werden, oder reichen Upgrades am Schiff? Empfehlung: nur Upgrades in v1, Gebäude später. | Nur Upgrades am Schiff | Phase 6 |
| 19 | **Echo:** Die geheimnisvolle Welt mit schwebenden Felsen (Mycelia ist entschieden). Ja oder nein? | Nein in v1 | Phase 8 |
| 22 | **Lohnt sich die Tiefe?** Bleibt es beim Flachwasser, wenn sich Tauchen nicht gut anfühlt? | Entscheidet der Tauch-Test zu Beginn von Phase 5b | Phase 5b |

## Entschieden

| Frage | Entscheidung | Datum |
| --- | --- | --- |
| Lizenz? (früher Frage 4) | **GNU GPL-3.0-or-later** (Datei `LICENSE`, Feld `license` in `package.json`, Abschnitt in der README). Three.js (MIT) ist kompatibel. Code aus Oliversum: Oliversum hat noch keine Lizenz. Der Code aus Oliversum im Spiel steht damit unter GPL; ob Oliversum selbst eine bekommt, ist eine eigene Entscheidung | 2026-12-13 |
| Gestaffelte Veröffentlichung (v1.0 = Mira, Pip, Dorn; Glas und Esse später)? | **Ja** | 2026-12-13 |
| Name des Spiels? (früher Frage 2) | **FRONTIER** bleibt Arbeitstitel. „Little Worlds“ verworfen | 2026-12-13 |
| Kartografen: nur Zeichen und Töne ohne lesbare Schrift? (früher Frage 8) | **Ja** | 2026-12-13 |
| Dauer eines Tages auf Mira? (früher Frage 10) | **20 Minuten** | 2026-12-13 |
| Kreativ- oder Fotomodus ohne Gefahren in v1? (früher Frage 11) | **Nein** | 2026-12-13 |
| Schiff kann später tauchen? (früher Frage 21) | **Ja**, als Upgrade, nach dem Tauch-Test (Phase 5b) | 2026-12-13 |
| Tasten? (früher Frage 20) | **Unsere Belegung bleibt** als Standard (F Puls, E Analyse und Einsteigen). Seit 0.1.47 lässt sich jede Taste im Startbildschirm ändern, mit Konfliktprüfung | 2026-12-13 |
| Woher kommen 3D-Modelle? (früher Frage 6) | **Aus Grundformen im Code**, keine Modelldateien. Empfehlung von Claude, zugestimmt | 2026-12-13 |
| Sechs Welten mit Ozean? | **Nein**: kein eigener Ozeanplanet. Zusätzlich kommt **Mycelia** (Pilzplanet) dazu, siehe unten | 2026-12-13 |
| Pilzplanet Mycelia? (früher Frage 19) | **Ja**, als fünfter Körper nach Esse (Phase 8b). Das erweitert den Umfang, siehe Roadmap | 2026-12-13 |
| Sprache des Spiels? | **Nur Deutsch.** Keine englische Fassung geplant | 2026-12-13 |
| Schiffscomputer: Persönlichkeit und Name? | **Ja, mit Humor und Charme:** knapp, trocken und eigenwillig, gibt dezente Hinweise, nie Aufgaben. Name **Brummel** (im Spiel änderbar) | 2026-12-13 |
| Höhlen? | **Ja.** Eingang als eigenes Modell im Gelände, dahinter ein kleiner handgebauter Innenraum mit eigener Kollision, kein verformbares Terrain. Im Vertical Slice klein ausprobiert | 2026-12-13 |
| Humor und Charme des Spiels? | **Ja.** Humor in Verhalten der Tiere, Pflanzen und im Schiffscomputer, nicht im Look; die Abgrenzung zu Benweltall bleibt | 2026-12-13 |
| Neustart nach dem Konzept „Little Worlds“? | **Nein.** Etwa drei Viertel des Konzepts gibt es schon, vieles gebaut. Übernommen: Vertical Slice zuerst, drei Ressourcen, Forschungsstation statt Herstellungsmenü, Tierverhalten, reagierende Pflanzen, Ende mit Wahl, Jetpack-Schub, Qualitätsfragen (siehe [VISION.md](VISION.md)) | 2026-12-13 |
| Rapier als Physik-Engine? | **Nein.** Laufen und Fliegen mit Schwerkraft zum Mittelpunkt funktionieren seit Phase 0 ohne Engine; Rapier kennt nur eine feste Schwerkraft und brächte Umbau ohne Gewinn | 2026-12-13 |
| Modelle aus Blender (glTF)? | **Nein**, alles bleibt aus Grundformen im Code (Teil von Frage 6). Eine Asset-Pipeline sprengt das Zeitbudget | 2026-12-13 |
| Miniplaneten (30 bis 80 Einheiten) statt Planeten mit Kilometern Radius? | **Nein.** Die Maße im Konzept widersprachen sich selbst, und das Fliegen, das im Spieltest von Phase 1 Spaß machte, verlöre seinen Raum. Mira bleibt bei 5 km | 2026-12-13 |
| Unterwasserwelt? | **Ja, auf Mira:** Miras Meer wird belebt, mit Schwimmen, Tauchen, Leben unter Wasser und Tiefe als Tor (Atemluft als Schutzbalken, Tauchgerät I und II). Kein Hunger, keine bedrohlichen Tiere, kein U-Boot in v1. Eigene Phase 5b nach dem Vertical Slice, beginnend mit einem Tauch-Test (GDD, Abschnitt 15) | 2026-12-13 |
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
- Eigener Ozeanplanet (Miras Meer wird dagegen belebt, Phase 5b)
- Weitere, prozedural erzeugte Sonnensysteme
