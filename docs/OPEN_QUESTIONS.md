# Offene Fragen

Stand: 2026-12-14 (Fragen 23 bis 33 aus der kritischen Prüfung des GDD; davor Antworten zu Lizenz, Ende, Gebäuden und Mycelia, Neuausrichtung, siehe [VISION.md](VISION.md))

Die Dokumente treffen an diesen Stellen eine Annahme. Jede Annahme lässt sich ändern, solange die genannte Phase noch nicht begonnen hat.


## Vor Phase 0 bis Phase 8 zu klären

| # | Frage | Aktuelle Annahme | Fällig vor |
| --- | --- | --- | --- |
| 12 | **Das Ende:** Wenn der Spieler das Relais am Ende einschaltet, was sieht er? Vorschlag: Die Sterne verändern sich, am Himmel leuchtet ein Tor auf, und mehr zeigt das Spiel nicht. | So wie im Vorschlag, offenes Ende | Phase 8 |
| 14 | **Eigenständigkeit gegenüber Outer Wilds:** Ist die Wendung mit den zurückgezogenen Kartografen eigen genug, oder erinnert sie zu sehr an Outer Wilds? | Ja, vorerst. Nach dem Vertical Slice mit einem Testspieler prüfen | Phase 5 |
| 17 | **Gebäude (Basenbau):** Sollen Gebäude wie Habitat, Lager und Labor aufgestellt werden, oder reichen Upgrades am Schiff? Empfehlung: nur Upgrades in v1, Gebäude später. | Gebaut sind alle sechs Module (0.1.42, 0.1.49), ohne dass die Frage entschieden war. Sie bleiben, bis der Spieltest von Kapitel 1 zeigt, ob sie gebraucht werden | Abnahme Phase 6 |
| 19 | **Echo:** Die geheimnisvolle Welt mit schwebenden Felsen (Mycelia ist entschieden). Ja oder nein? | Nein in v1 | Phase 8 |
| 22 | **Lohnt sich die Tiefe?** Bleibt es beim Flachwasser, wenn sich Tauchen nicht gut anfühlt? | Entscheidet der Tauch-Test zu Beginn von Phase 5b | Phase 5b |
| 23 | **Wer versteht: der Codex oder der Spieler?** Bisher zieht der Codex jeden Schluss selbst, sobald die nötigen Einträge da sind. Vorschlag: Der Codex sammelt nur Beobachtungen. Der Spieler legt zwei Einträge zusammen und stellt eine Vermutung auf („Wärmekristalle wachsen nur im Schatten“); bestätigt wird sie in der Welt, etwa durch einen Fund am vorhergesagten Ort. Ein falsches Paar kostet nichts, Brummel kommentiert es. Bestehende Erkenntnisse (`src/data/insights.ts`) bleiben Daten, bekommen aber eine Bestätigung statt eines Automatismus | Erkenntnisse bleiben automatisch; vor weiteren Ketten mit einem Testspieler einen Versuch auf Mira machen (Stele und Adern) | Phase 7 |
| 24 | **Mycelia vor Esse?** Esse trägt das Relais und das Ende; Mycelia stand dahinter. Das GDD setzt Mycelia seit 14.12.2026 vor Esse. Die Bauphase 8b darf trotzdem nach Esse kommen, das Relais wird dann zuletzt fertig | Mycelia vor Esse in der Reihenfolge des Spiels | Phase 8 |
| 25 | **Jede Gefahr anders spielen?** Hitze, Kälte, Atemluft, Sporen und Asche sind derselbe Balken. Vorschlag: Dorn = von Schatten zu Schatten (gebaut), Glas = Wärme mitnehmen (ein Wärmekristall als tragbare Quelle, der langsam abkühlt) oder Wärmequellen folgen, Esse = Ausbrüche an Tieren ablesen, die vorher fliehen, Mycelia = leise gehen, damit die Sporenpilze nicht stäuben | Ja für Glas und Esse, sobald Phase 7 und 8 beginnen | Phase 7 |
| 26 | **Seltene Ressourcen durch Verstehen?** Wissen und Material sperren doppelt. Vorschlag: Gewöhnliche Mineralien bleiben zum Abbauen; Energiekristalle in größerer Menge gibt es nur, wenn man etwas verstanden hat (Lager des Kristalldiebs, Kristalle, die nur nach einem Ausbruch freiliegen) | Abbau bleibt, Spieltest prüft, ob er sich nach Arbeit anfühlt | Abnahme Phase 6 |
| 27 | **Zeit vorspulen?** Tag von 20 Minuten, Schattenfenster von 70 s, Ausbrüche alle 15 Minuten. Vorschlag: Im gelandeten Schiff oder im Habitat eine Uhrzeit wählen, das Bild blendet ab, Himmel und Vorkommen springen weiter | Ja, im Schiff und im Habitat | Phase 6 (Schatten auf Dorn) |
| 28 | **Das Netz am Himmel als Zwischenfinale von Kapitel 1?** Jede eingeschaltete Anlage der Kartografen zieht eine schwache Lichtlinie zu den anderen Körpern, sichtbar im All und nachts vom Boden. Nach dem Resonanzfeld auf Glas leuchtet die erste Linie zum noch unbekannten Esse. Das gibt v1.0 einen Abschluss und macht die Wahl am Relais sichtbar: Man sieht, was man wieder einschaltet. Technik: Linien als Shader im Himmel, ohne neue Körper | Ja, als Abschluss von Kapitel 1 | Abnahme Phase 6 |
| 29 | **Nach dem Ende weiterspielen?** Die Wahl am Relais ändert globale Werte der Welt (Farbsättigung, Pflanzendichte, neue Arten nahe den Anlagen, Himmel, Klangfläche), und man kann weiter erkunden. Billig, weil alles aus Seed und Daten entsteht | Ja, ohne neue Rätsel | Phase 8 |
| 30 | **Weniger Tasten?** Über zwanzig Tasten; E hat drei Aufgaben. Vorschläge: Foto mit R macht zugleich die Analyse, wenn man nahe genug ist; M allein reicht als Karte, die Systemkarte als Reiter darin | Belegung bleibt, Spieltest zählt, welche Tasten ein Testspieler vergisst | Abnahme Phase 6 |
| 31 | **Die Schrift der Kartografen als Lissajous-Figuren?** Jedes Signal ist ein Ton aus zwei Frequenzen; der Empfänger zeichnet ihn als Figur (Web Audio, `AnalyserNode`, Linie in Three.js). Dieselben Figuren stehen auf Stelen und Maschinen. Ton und Zeichen sind dann dasselbe, ohne lesbare Schrift. Erweiterung: ein Wörterbuch im Codex, in dem der Spieler den Figuren selbst eine Bedeutung gibt, die die Welt bestätigt (wie Frage 23). Antwortet zugleich auf Frage 14: das hebt das Spiel deutlich von Outer Wilds ab | Ja, für die Fragmente ab Esse prüfen; die bestehenden Fragmente bekommen ihre Figur nachträglich | Phase 7 |
| 32 | **Natur als Spur zum Netz?** Je näher eine Anlage der Kartografen, desto stärker verändert sind Pflanzen und Tiere (Farbe, Form, Leuchten; ein Wert nach Abstand in Streuung und Shader). Der Spieler kann Anlagen über die Ökologie finden, und die Wendung (Abschnitt 1 des GDD) erzählt sich ohne Worte | Ja, zuerst um die Höhle auf Mira | Phase 7 |
| 33 | **Kleine Ideen:** Ein **Fernrohr** im Schiff zeigt andere Körper vorab (Ausbrüche auf Esse, Polarlicht auf Glas), Neugier ohne Marker. **Postkarten**: das Foto mit R als Bild zum Speichern (`canvas.toBlob`) mit der Ortsadresse als Link. Ein **Begleiter** von Pip, der dem Schiff folgt und auf Verborgenes reagiert. Ein **Gesang in der Tiefe**: das große Meerestier singt die Frequenz eines Hinweises. Dazu Barrierefreiheit: Zu jedem Tonrätsel gehört ein sichtbares Gegenstück | Einzeln entscheiden; Postkarten und Barrierefreiheit zuerst, weil billig | Phase 7 |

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
