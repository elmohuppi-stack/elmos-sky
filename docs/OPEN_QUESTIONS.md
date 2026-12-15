# Offene Fragen

Stand: 2026-12-15 (Entscheidungen zu 14 bis 40 eingetragen, Wortlaut nach dem Vorschlag der Frage; offen bleiben 12 und 41) (Fragen 23 bis 33 aus der kritischen Prüfung des GDD, 34 bis 41 aus der zweiten Prüfung; davor Antworten zu Lizenz, Ende, Gebäuden und Mycelia, Neuausrichtung, siehe [VISION.md](VISION.md))

Die Dokumente treffen an diesen Stellen eine Annahme. Jede Annahme lässt sich ändern, solange die genannte Phase noch nicht begonnen hat.


## Vor Phase 0 bis Phase 8 zu klären

| # | Frage | Aktuelle Annahme | Fällig vor |
| --- | --- | --- | --- |
| 12 | **Das Ende:** Wenn der Spieler das Relais am Ende einschaltet, was sieht er? Vorschlag: Die Sterne verändern sich, am Himmel leuchtet ein Tor auf, und mehr zeigt das Spiel nicht. Jede der beiden Wahlen am Relais hat einen Preis und einen Gewinn (GDD 1, Plan 1.5); das Ende zeigt den Weg, den man gewählt hat. | So wie im Vorschlag, offenes Ende | Phase 8 |
| 41 | **Weitere Ideen für Three.js und den Browser:** **Musik aus dem Codex** (jede Erkenntnis fügt der Klangfläche eine Stimme hinzu, Web Audio). **Erinnerungen der Kartografen** als Gestalten aus Partikeln (`Points`) am Fundort eines Fragments. **Wetter als Rätsel** (Polarlicht regt die Kristalle auf Glas an, Nebel auf Mira macht Lichtstrahlen sichtbar, Asche auf Esse zeichnet Spuren auf die Anlagen). **Sternenhimmel als Kalender** („Wenn Esse über der Stele steht …“, aus den Bahnen). Am Ende eine **Codex-Karte** aus den eigenen Fotos und Wegen statt „100 %“ | Nein, bis der Plan sie aufruft (erst nach Welle 5, einzeln) | Phase 8 |

## Entschieden

| Frage | Entscheidung | Datum |
| --- | --- | --- |
| 12, 29 | Relais: beide Wahlen haben einen Preis und einen Gewinn; das prozedurale Universum ist nach beiden erreichbar, nicht als Lohn einer Wahl (Plan 1.6, GDD 1) | 2026-12-15 |
| – | Kapitel 1 endet mit der Erkenntnis „Das Gerät auf Glas“; das Resonanzfeld auf Glas gehört nicht zur Abnahme (Plan 1.8, GDD 1, VISION, Roadmap) | 2026-12-15 |
| – | Regel 1 geschärft: Navigation zu Bekanntem ist erlaubt, kein Marker auf Ungefundenes; GDD 3 und 4 angepasst (Plan 1.11, VISION) | 2026-12-15 |
| – | Regel 6 als Architekturregel geführt; Designregel 6 heißt „Dieselbe Welt für alle“ (Plan 1.1, VISION, Architektur) | 2026-12-15 |
| 25–41 | Annahmen der Fragen 28, 33, 40, 41 auf „Nein, bis der Plan sie aufruft“; GDD 16 entfernt, Liste steht nur hier (Plan 1.13) | 2026-12-15 |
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
| 34 (Plan 1.7) | Das Netz erwacht durch einen wieder angeschlossenen Kontakt auf Esse (Erosion), erzählt als Fragment (GDD 1) | 2026-12-15 |
| 25 (Plan 1.9) | Glas: Kälte mit Wärme zum Mitnehmen; Mycelia: leise gehen, Sporen bleiben still; das Tor zu Esse braucht keine Mycelia-Proben (GDD 2, 5) | 2026-12-15 |
| 30 (Plan 1.5) | Zu Fuß braucht man zwölf Tasten, sieben sind Komfort oder Sonderfall; Zusammenlegen erst nach Welle 0 (GDD 12) | 2026-12-15 |
| 40 (Plan 1.4) | Die Wertung der Fotos bleibt ohne neue Arbeit bis Welle 3 (GDD 4) | 2026-12-15 |
| 14 | Ja: die Wendung mit den zurückgezogenen Kartografen ist eigen genug. Nach dem Spieltest (Welle 0) weiter prüfen | 2026-12-15 |
| 17 | Ja, auch Gebäude (Habitat, Lager, Labor) bleiben im Spiel. Lesart: alle sechs Module bleiben (Plan 1.2, 5.7) | 2026-12-15 |
| 19 | Ja: das Echo mit den schwebenden Felsen kommt, als neue Welt in Phase 8 (Plan 6.1) | 2026-12-15 |
| 38 (Plan 5.6) | Lager und Laderaum entfallen: das Inventar hat drei Zähler und eine Fundstückliste, keine Plätze. Abbau bleibt 2 s (Plan 5.8) | 2026-12-15 |
| 22 | Ja: die Tiefe lohnt sich, Tauchen bleibt. Gebaut als Plan 4.8 (0.1.63) | 2026-12-15 |
| 23 | Ja, Vorschlag übernommen: der Codex sammelt Beobachtungen, der Spieler legt zwei Einträge zusammen (Vermutung), die Welt bestätigt. Auf Mira gebaut (3.1 bis 3.3); Ausweitung nach dem Spieltest 3.8 | 2026-12-15 |
| 24 | Ja: Mycelia vor Esse in der Reihenfolge des Spiels. Die Bauphase 8b darf nach Esse kommen, das Relais wird dann zuletzt fertig | 2026-12-15 |
| 25 | Ja: Dorn von Schatten zu Schatten (gebaut), Glas mit Wärme zum Mitnehmen oder Wärmequellen (4.4 gebaut), Esse Ausbrüche an fliehenden Tieren ablesen (Plan 6.7), Mycelia leise gehen (1.9). Glas und Esse ab den Phasen 7 und 8 | 2026-12-15 |
| 26 | Ja, Vorschlag übernommen: gewöhnliche Mineralien bleiben zum Abbauen, Energiekristalle in größerer Menge nur nach Verstehen (Plan 5.11) | 2026-12-15 |
| 27 | Ja, Vorschlag übernommen: im gelandeten Schiff eine Uhrzeit wählen. Schiff gebaut (Plan 4.11, Taste Z). Habitat offen (Plan 6.6) | 2026-12-15 |
| 28 | Ja: das Netz am Himmel als Zwischenfinale von Kapitel 1, jede Anlage zieht eine Lichtlinie zu den anderen Körpern. Lesart: das ist das Gegenteil des Standards „Nein, bis der Plan sie aufruft“, bitte prüfen (Plan 6.2) | 2026-12-15 |
| 29 | Ja: nach beiden Wahlen am Relais erreichbar, die Welt bleibt ohne neue Rätsel erkundbar (Plan 1.6, Umsetzung Phase 8) | 2026-12-15 |
| 30 | Ja, Vorschlag übernommen: Foto mit R macht zugleich die Analyse (3.4 gebaut); M allein als Karte, die Systemkarte als Reiter darin. Zusammenlegen nach Welle 0 (Plan 0.5) | 2026-12-15 |
| 31 | Ja: die Schrift der Kartografen als Lissajous-Figuren, für die Fragmente ab Esse prüfen; bestehende Fragmente bekommen ihre Figur nachträglich. Bisher nur aus dem Code geprüft (3.7), Umsetzung Plan 6.3 | 2026-12-15 |
| 32 | Ja, Vorschlag übernommen: Natur als Spur zum Netz, zuerst um die Höhle auf Mira (3.6 gebaut) | 2026-12-15 |
| 33 | Ja: Fernrohr, Postkarten, Begleiter von Pip und Gesang in der Tiefe, je einzeln nach Welle 5 (Plan 5.10). Zu jedem Tonrätsel gehört ein sichtbares Gegenstück (4.13 gebaut) | 2026-12-15 |
| 34 | Ja, Vorschlag übernommen: das Netz hat den Absturz ausgelöst, Brummel wird mit jedem Fragment eigenwilliger, seine Texte in src/data/brummel.ts bekommen je Fragment eine Stufe (Plan 1.7, 5.9) | 2026-12-15 |
| 35 | Ja: Karte zeigt nur Gesehenes (2.1 gebaut), Scanner und Station zeigen Eigenschaften statt Lage (2.3 gebaut), die Landeplattform wird ein Leitstrahl (Plan 2.2, zurückgestellt, wieder offen) | 2026-12-15 |
| 36 | Ja: Gezeiten auf Mira (4.2 gebaut), Finsternisse durch Pip (4.1 gebaut). Der Mini-Orbit ist als Versuch angenommen, widerspricht aber der Rechnung in 4.3 (gestrichen). Offen: Plan 6.9 | 2026-12-15 |
| 37 | Ja, Vorschlag übernommen: Grundarten wandern über die Körper und sind dort durch das Netz verändert, ab Glas. Robbe und Eisrabe bleiben eigene Arten (Plan 5.2) | 2026-12-15 |
| 38 | Ja, Vorschlag übernommen: Laderaum und Steuerung ersetzen durch Scheinwerfer und Seilwinde (Plan 5.5) | 2026-12-15 |
| 39 | Ja, Vorschlag übernommen: Brummel hilft in drei Stufen, nach 4 Minuten ohne Fortschritt, dann alle 3 Minuten (4.10 gebaut). Die Zusammenfassung nach einem Tag Pause ist offen (Plan 6.5) | 2026-12-15 |
| 40 | Ja: Fotorätsel, ein Foto trägt die Ortsadresse verschlüsselt im Link, ein Freund findet den Ort im eigenen Spiel, ohne Server. Lesart: das ist das Gegenteil des Standards „Nein“, bitte prüfen (Plan 6.4) | 2026-12-15 |

## Bewusst vertagt

- Bojen und Notizen anderer Spieler (braucht das Backend)
- Erstentdecker-Status und Community-Atlas
- Gamepad
- Eigener Ozeanplanet (Miras Meer wird dagegen belebt, Phase 5b)
- Weitere, prozedural erzeugte Sonnensysteme
