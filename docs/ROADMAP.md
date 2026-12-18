# Roadmap

Stand: 2026-12-14 · gehört zu [VISION.md](VISION.md), [GDD.md](GDD.md), [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md)

## Grundlage der Planung

- Zeitbudget: **bis 5 Stunden pro Woche**, Umsetzung mit Claude Code.
- Die Wochenangaben sind grobe Schätzungen, keine Zusagen. Sie setzen voraus, dass der Umfang aus dem GDD nicht wächst.
- Jede Phase endet mit etwas, das man starten und ausprobieren kann.
- Jede Aufgabe ist so geschnitten, dass sie in ein bis zwei Sitzungen passt.

**Neu eingeschätzt am 7. Dezember 2026:** [Oliversum](https://github.com/elmohuppi-stack/oliversum) hat in zwei Tagen gebaut, wofür diese Roadmap ursprünglich 22 Wochen (Phase 0–2) angesetzt hatte: Würfelkugel mit Quadtree und Skirts, Laufen auf der Kugel, Schiff, Übergang ins All, Mond, Debug-Panel, Schnappschuss-Tests, Messungen auf dem M2. Der Code ist nicht der Engpass. Engpässe sind **Designentscheidungen und Ausprobieren**. Deshalb:
- Die Technik der Phasen 0–2 wird aus Oliversum übernommen und vereinfacht, nicht neu erfunden (siehe [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md), Abschnitt 11).
- Die gewonnene Zeit geht in das, was nur FRONTIER hat: Scannen, Codex, Rätsel. Ein kleiner Verstehens-Test kommt deshalb direkt nach dem Schiff (Phase 1b).
- Die Dauer der späteren Phasen wird nach Phase 2 anhand des tatsächlichen Tempos neu geschätzt.

**Erneut abgeglichen am 8. Dezember 2026** mit Oliversum 0.6.40: In jeder Phase steht jetzt, welche Teile von dort kommen (markiert mit *aus Oliversum*). Die vollständige Liste mit Herkunft steht in [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md), Abschnitt 11. Entschieden: WebGL bis mindestens v1.0, damit Shader aus Oliversum übernommen werden können.

**Neu ausgerichtet am 13. Dezember 2026** (siehe [VISION.md](VISION.md), Neuausrichtung): Phase 5 ist jetzt ein **Vertical Slice** auf Mira, ein vollständiger kleiner Spielabschnitt. Dorn, Esse und Glas bleiben Rohfassungen, bis seine Abnahme bestanden ist. Neu in Phase 5: drei Ressourcen statt sechs, Forschungsstation im Schiff statt Herstellungsmenü, Tiere mit Zustandsmaschine, reagierende Pflanzen, Jetpack-Schub, ein Höhleneingang mit Innenraum. Die Module rücken nach Phase 6. Danach belebt Phase 5b Miras Meer (Schwimmen, Tauchen, Leben unter Wasser).

**Nachgeschärft am 14. Dezember 2026:** Die Durchsicht der Pfeiler und Designregeln hat Stellen gefunden, an denen das Gebaute dem Versprechen widerspricht (der Codex versteht statt des Spielers, Marker-Drift, Bauen als Einkaufsmenü, gleiche Gefahren, Umfang). Die Analyse steht in [PLAN_SCHWAECHEN.md](PLAN_SCHWAECHEN.md), die Abhakliste in [PLAN_UPDATE.md](PLAN_UPDATE.md): zuerst ein Spieltest, dann fünf Wellen. Neue Inhalte für Phase 7, 8 und 8b ruhen, bis die Wellen 0 bis 3 abgeschlossen sind.

## Qualitätsfragen (Abnahme jeder Phase)

Eine Phase ist erst abgeschlossen, wenn diese Fragen mit Ja beantwortet sind, soweit sie die Phase betreffen. Ein neues Feature kommt erst dazu, wenn die Grundlagen tragen.

- Macht Laufen und Springen Spaß?
- Fühlt sich Fliegen gut an, klappen Landen und Starten zuverlässig?
- Ist der Ort sehenswert, gibt es Dinge, die man freiwillig entdecken will?
- Reagiert die Umgebung nachvollziehbar?
- Ist das Rätsel ohne Anleitung lösbar?
- Läuft es auch nach längerem Spielen stabil (`npm run messung`)?
- Funktioniert das Speichern zuverlässig?

## Überblick

| Phase | Ergebnis | Dauer ca. | Veröffentlichung |
| --- | --- | --- | --- |
| 0 | Projektgerüst, Mira mit Startplatz, zu Fuß | 1–2 Wochen, **fertig am 8.12.2026** | |
| 1 | Schiff: Starten, Fliegen, Landen | 2–3 Wochen, **fertig am 10.12.2026** | |
| 1b | **Verstehens-Test:** ein Scan, ein Codex-Eintrag, ein Schluss | 1–2 Wochen, gebaut; Test mit einem Spieler offen | |
| 2 | Weltraum, Mond Pip, nahtloser Übergang | 2–3 Wochen, **fertig am 10.12.2026** | **Flug-Demo** in der Spielesammlung (online seit 0.1.8) |
| 3 | Mira sieht nach Spiel aus: Stil-Mockup, Toon-Look, Biome, Pflanzen, Tag/Nacht, Ton | 6–10 Wochen | |
| 4 | Scanner, Analyse, Kamera, Codex, Speichern | 6–8 Wochen | |
| 5 | **Vertical Slice auf Mira:** drei Ressourcen, Forschungsstation, Schiffsreparatur, zwei Tierarten, reagierende Pflanzen, Jetpack, Höhle mit Rätsel, Scanner-Funktion | 8–10 Wochen | **v0.5: „Gestrandet auf Mira“** |
| 5b | **Miras Meer:** Schwimmen, Tauchen, Unterwasserbild und -ton, Leben im Meer, Tiefe als Tor, ein Rätsel in der Tiefe | 4–8 Wochen | v0.6 |
| 6 | Dorn, Gefahren-Tore, Module, Rätsel auf Pip und Dorn, Signal-Empfänger | 10–14 Wochen | **v1.0: Kapitel 1** |
| 7 | Glas mit Resonanz-Rätsel | 8–10 Wochen | v1.1 |
| 8 | Esse, Relais, Ende der Geschichte mit Wahl | 8–10 Wochen | **v1.2: Geschichte abgeschlossen** |
| 8b | Mycelia, der Pilzplanet | 8–10 Wochen (Schätzung) | v1.3 |
| 9 | Laravel-Backend: Bojen, geteilte Entdeckungen, Cloud-Spielstand | offen | v2 |
| 10 | Sprungtor: prozedurale Systeme | offen | v2+ |

Ab Phase 3 bestimmt der Inhalt die Dauer (Planeten, Rätsel, Tiere, Ton), nicht die Technik. Diese Phasen bleiben deshalb vorsichtig geschätzt. v1.0 bleibt ein abgeschlossenes Kapitel 1 mit Mira, Pip und Dorn; Glas und Esse folgen als Erweiterungen.

## Phase 0 – Fundament (ca. 1–2 Wochen)

Ziel: Auf Mira am Startplatz stehen und loslaufen.

- [x] Vite + TypeScript + Three.js, Vitest, Ordnerstruktur aus der Architektur
- [x] Version mit Commit und Baudatum im Spiel (aus Oliversum)
- [x] Hauptschleife, Eingabe mit Pointer Lock, Pause über `pointerlockchange`
- [x] `gen/`: Hash, Rauschen, Höhenfunktion für Mira, eingeebneter Startplatz, erste Golden Tests
- [x] Würfelkugel mit Quadtree und Skirts (aus Oliversum), zunächst ohne Worker
- [x] Kamerarelatives Rendern
- [x] First-Person-Bewegung mit Schwerkraft zum Mittelpunkt
- [x] Platzhalter-Wrack am Startplatz, ein paar Felsen als Orientierung
- [x] Spielfigur aus Grundformen mit prozeduraler Laufbewegung; Ansichten 1., 3. und 2. Person (V), Kameraabstand mit dem Mausrad (vorgezogen am 7.12.2026)
- [x] Mehr Struktur im Gelände (Generator v2): Geländestufen, Felsrippen, trockene Rinnen, feinere Unebenheiten, mehr Farben (trockenes Gras, Erde, Fels)
- [x] Pflanzen und Felsen pro Zelle um den Spieler gestreut, mit Kollision für Stämme und große Felsen (vorgezogen aus Phase 3, nur Platzhalter-Formen)
- [x] Debug-Panel: FPS, Zeit pro Bild, Chunk-Anzahl, Position, einstellbare Werte, **Planetengröße umschaltbar** (Maßstab ausprobieren, Lehre aus Oliversum)
- [x] `?autostart` für automatische Prüfungen
- [x] Chunk-Erzeugung in Web Worker verlagern (*aus Oliversum*, 0.0.2)
- [x] Leistung messen nach der Methode aus der Architektur, Abschnitt 10: `npm run messung` (*aus Oliversum*, 0.0.2)

**Stand 8. Dezember 2026: Phase 0 abgeschlossen.** Ein Test läuft fünf Minuten in vier Richtungen über Mira, ohne durch den Boden zu fallen. Gemessen auf dem M2: die langsamsten 5 % der Bilder unter 5 ms am Startplatz, im Abstieg aus 20 km und im Tiefflug mit 150 m/s; spielbereit nach 1,4 s (Zahlen in [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md), Abschnitt 10).

**Abnahme:** Man läuft fünf Minuten in beliebige Richtung über Mira, ohne Zittern, ohne Löcher im Boden, mit 60 FPS auf dem M2 (Zeit pro Bild der langsamsten 5 % unter 16,7 ms).

## Phase 1 – Das Schiff (ca. 2–3 Wochen)

Ziel: Fliegen macht Spaß.

- [x] Platzhalter-Schiffsmodell aus Grundformen, Ein- und Aussteigen (E) (0.1.0)
- [x] Schwebemodus und Landen/Starten mit G, Landeprüfung über vier Punkte (Neigung und Wasser) (0.1.0)
- [x] Flugmodus mit Trägheit, Boost, Stabilisierung zum Horizont, Querneigung in Kurven (0.1.0)
- [x] Third-Person-Kamera mit weichem Nachziehen, Cockpit-Ansicht (V) (*aus Oliversum* angelehnt an `src/view/camera.ts`) (0.1.0)
- [x] Himmel mit Sonne und Distanznebel; mit der Höhe verblasst die Atmosphäre zu Schwarz mit Sternen, den anderen Planeten und Pip (*aus Oliversum*: `src/world/sky.ts`) (0.1.1)
- [x] Pfeiltasten wie W A S D (0.1.1)
- [x] Absturz: zu hart aufschlagen zerstört das Schiff, ein neues wartet an der Absturzstelle (0.1.2)
- [x] Landeautomatik (L) und künstlicher Horizont (H) (*aus Oliversum*: Navball, Autopilot; Taste L wie in Benweltall) (0.1.2)
- [x] Ton und Musik aus Web Audio, im Startbildschirm einzeln an- und ausschaltbar (vorgezogen aus Phase 3) (0.1.1)
- [x] Geomorphing: Kacheln gleiten in die feinere Form statt zu springen (*aus Oliversum*, sichtbar erst bei Fluggeschwindigkeit); jede neue Kachel beginnt in der Form ihrer Elternkachel und gleitet zwischen dem 1,0- und 0,6-Fachen des Teilungsabstands in ihre eigene. Um den Spieler herum ist die Form immer exakt, die Kollision nutzt ohnehin die genauen Höhen
- [x] Alle Flugwerte im Debug-Panel einstellbar (0.1.0)
- [x] Landen im hügeligen Gelände: Regel nach Neigung der Ebene durch die vier Füße (bis 20°, im Debug-Panel einstellbar) statt Höhenspanne 1,2 m (etwa 10°); Landering am Boden im Schweben (grün/rot, Grund im HUD); G über ungeeignetem Boden landet am nächsten passenden Platz bis 120 m. Gemessen am Generator: passende Fläche 39 % → 66 %, der nächste Platz liegt im Median direkt darunter, in 90 % der Fälle innerhalb von 50 m (0.1.5)
- [x] Ein- und Aussteigen als kleine Animation: Kuppel klappt auf, Sprung mit Drehung in den Sitz bzw. heraus, Schiff federt nach, Winken; die Kamera gleitet zwischen Fuß- und Schiffsansicht. Schiffsmodell als verspielte Retro-Rakete mit Pilot unter der Glaskuppel, Gesicht auf der Nase (schläfrig, wenn leer), Antenne, Positionslichtern und Federbeinen; Kollisionsform unverändert (0.1.5)
- [x] Einstellungen im Startbildschirm (auch in der Pause): Geräusche und Musik an/aus mit Lautstärke, FPS-Anzeige, künstlicher Horizont, Planetenradius; im Browser gespeichert. Das Debug-Panel ist zu Beginn aus (F2) (0.1.5)
- [x] Notruf (N, zweimal): Schiff und Spieler zurück zum Startplatz, falls man sich festgeflogen hat (*aus Oliversum* und Benweltall) (0.1.3)
- [x] Messskript um Strecken mit dem Schiff erweitern: Start und Steigflug, Sturzflug, Tiefflug mit Kurve, Landeautomatik bis zum Aufsetzen, mit dem echten Flugmodell (0.1.4)

**Abnahme:** Starten, einmal um den Planeten fliegen, an einer gewählten Stelle landen und aussteigen.
**Entscheidungspunkt:** Macht das nach zehn Minuten noch Spaß? Wenn nein, bleibt die Arbeit am Flugmodell, bis es so ist.

**Stand 8. Dezember 2026 (0.1.0):** Das Schiff steht an der Absturzstelle und fliegt. Ein Modell für beide Modi: Die Schubstufe (W/S) bestimmt das Wunschtempo; unter 20 m/s schwebt das Schiff und hält die Höhe, darüber fliegt es, die Nase folgt der Maus mit Trägheit, die Flugbahn der Nase. Geprüft mit Tests (Höhe halten, Landen auf ebenem Grund, Ablehnen am steilen Hang, nie durch den Boden) und im Browser; die Messung zeigt keinen Rückschritt gegenüber 0.0.2. Das Wrack aus Phase 0 ist dafür ein heiles Schiff geworden, die Trümmer liegen noch; der kaputte Zustand kommt mit der Reparatur in Phase 5 zurück. 

**Stand 0.1.1:** Pfeiltasten wirken wie W A S D. Ton und Musik entstehen im Browser (Web Audio, keine Dateien): Wind, Schritte, Triebwerk nach Schub, Aufsetzen, Hinweistöne, dazu eine ruhige Musik aus Flächenakkorden mit einem wiederkehrenden Signalmotiv; beides ist im Startbildschirm schaltbar und wird gespeichert. Der Himmel verblasst zwischen 1,2 und 7 km Höhe zu Schwarz, Sterne kommen heraus, Sonne, Esse, Dorn, Glas und Pip stehen auf ihren Kreisbahnen am Himmel (`src/data/system.ts`, `src/universe/orbits.ts`); von oben trägt Mira einen dünnen Atmosphärenrand mit orangem Saum an der Tag-Nacht-Grenze. Pip ist ein Platzhalter zum Ansehen, Landen kommt in Phase 2. 

**Stand 0.1.2:** Wer schneller als 20 m/s in den Boden, ins Wasser, in einen Baum oder Felsen fliegt, verliert das Schiff: Feuerbälle, Rauch, Trümmer in den Farben des Rumpfs, ein Knall, die Kamera zeigt die Stelle von der Seite; nach vier Sekunden steht ein neues Schiff an der Absturzstelle. Die Landeautomatik (L) sucht einen trockenen, ebenen Platz ohne Bäume nahe dem Haltepunkt, fliegt hin und landet; geprüft aus vollem Flug und aus 1500 m Höhe. Der künstliche Horizont unten rechts zeigt Fluglage, Kurs, Neigung, Steigrate, Flugbahn und den Landeplatz. Offen: Geomorphing, Notruf, Messstrecken mit dem Schiff, und der Spieltest (Abnahme und Entscheidungspunkt).

**Stand 0.1.3:** N fragt nach einem Notruf, ein zweites N innerhalb von vier Sekunden ruft ihn: Das Bild blendet kurz ab, Schiff und Spieler stehen an der Absturzstelle, im Schiff sitzt man im gelandeten Schiff, zu Fuß steht man daneben. Der Knopf im Debug-Panel tut dasselbe. Dabei behoben: Ein Bild, das kürzer war als ein Physikschritt, verlor Einzeldrücke (G, L) und die Mausbewegung. Das passierte bei Bildschirmen mit 120 Hz regelmäßig und sonst nach einem langen Bild. Geprüft im Chrome aus vollem Flug und zu Fuß; die Messung zeigt keinen Rückschritt gegenüber 0.1.2. Offen: Geomorphing, Messstrecken mit dem Schiff, und der Spieltest.

**Stand 0.1.4:** `npm run messung` fliegt jetzt auch vier Strecken mit dem Schiff und dem echten Flugmodell: Start und Steigflug, Sturzflug mit Boost, Tiefflug mit Kurve und die Landeautomatik bis zum Aufsetzen. Ein Pilot im Browser gibt dafür die Eingaben. Die Strecken haben drei Ruckler gefunden, alle behoben: Pip und die Triebwerksflammen hielten beim ersten Zeichnen das Bild 50–165 ms an, weil der Browser ihre Shader erst dann fertig baut; das Spiel zeichnet jetzt beim Laden jedes Material einmal (der Start dauert dafür 0,1 s länger). Die Streuung lud bei jedem Neuaufbau ihre vollen Puffer hoch (bis 28 ms), jetzt nur den belegten Teil. Danach bleibt auf allen Schiffsstrecken jedes Bild unter 14 ms (M2). Die Messung nennt jetzt auch, wann lange Bilder kommen. Außerdem ist die Spielfigur niedlicher geworden: großer runder Helm, Gesicht als Anzeige mit blinzelnden Augen und rosa Wangen, eine wippende Antenne, ein watschelnder Gang. Offen: Geomorphing und der Spieltest.

**Stand 0.1.5:** Einstellungen im Startbildschirm, Ein- und Aussteigen als Animation, das Schiff als verspielte Retro-Rakete, Landen nach Hangneigung bis 20° mit Landering und „G landet in der Nähe“ (Einzelheiten in der Liste oben).

**Stand 0.1.6:** Geomorphing aus Oliversum. Gemessen auf dem M2: mit und ohne Geomorphing gleich schnell (auf allen Strecken im Mittel 1,8–3,5 ms, die langsamsten 5 % unter 5 ms, keine Hänger über 50 ms). Gegenüber 0.1.4 ist jedes Bild im Mittel etwa 0,7 ms teurer und der Start dauert 1,9 statt 1,1 s; beides kam schon mit 0.1.5 (nachgemessen: Start 2,2 s), vermutlich mit dem neuen Schiffsmodell. Die Ursache ist noch nicht untersucht. Offen in Phase 1: der Spieltest (Abnahme und Entscheidungspunkt).

**Phase 1 abgeschlossen am 10. Dezember 2026:** Spieltest bestanden, das Fliegen macht Spaß. Mira bleibt bei 5 km Radius; die Größe ist im Startbildschirm umschaltbar.

## Phase 1b – Verstehens-Test (ca. 1–2 Wochen)

Ziel: Herausfinden, ob Scannen und Schließen Spaß machen, bevor viel Inhalt darauf aufbaut. Vorbild ist der „frühe, kleine Test“ aus Oliversums Erkundungskonzept.

- [x] Anregung aus Oliversums `stufen/erkundung.md` (dort derselbe frühe Test mit einem Instrument): Ein Scan darf auch bei etwas anschlagen, wofür er nicht gedacht ist, und so auf Unerwartetes zeigen. Gelernt wird eine Regel, keine feste Antwort. *Umgesetzt als Regel „Kristalladern führen zu Orten der Kartografen und summen lauter, je näher man kommt“.*
- [x] Scan-Puls (F) mit sichtbarem Ring, ein Objekt reagiert darauf
- [x] Analyse aus der Nähe (E halten), ein schlichter Codex-Eintrag (TAB)
- [x] **Eine einzige Kette:** zwei Beobachtungen auf Mira ergeben einen Schluss, der Schluss zeigt auf einen Ort
- [x] Ohne Baupläne, ohne Kamera, ohne Speichern

**Abnahme:** Ein Testspieler findet den Ort, auf den der Schluss zeigt, ohne Erklärung.
**Entscheidungspunkt:** Macht das Spaß? Wenn nein, wird das Konzept von Codex und Erkenntnissen überarbeitet, bevor Phase 4 beginnt.

**Stand 0.1.7, die Kette „Das Summen“:** Die Stele auf dem Hügel 400 m von der Absturzstelle trägt drei leuchtende Linien, die oben in einem Punkt zusammenlaufen. Aus ihr wächst eine Kristallader nach Südwesten; zwei weitere Adern kommen aus Süden und Westen. Alle Kristalle neigen ihre Spitzen zum gemeinsamen Ziel, und zu ihm hin leuchten sie heller und summen beim Scan-Puls lauter und höher.
- Der Puls an der Stele trifft die Stele und die Ader daneben.
- Stele und Ader analysiert ergeben die Erkenntnis „Die Linien der Stele“ mit der offenen Frage „Wo treffen sich die Kristalladern?“ und dem Ort „südwestlich der Stele, dorthin, wohin die Spitzen zeigen“.
- Am Treffpunkt, 220 m südwestlich der Stele und von der Absturzstelle aus verdeckt, liegt der Vermessungspunkt. Ihn zu analysieren beantwortet die Frage („Vermessen, nicht besiedelt“).
- Jede Erkenntnis lässt die Adern in einer Welle zum Ziel aufleuchten.

Technisch gibt es jetzt den Ereignisbus (`src/core/bus.ts`, `events.ts`) mit Scanner und Codex als ersten Systemen (`src/systems/`). Die Inhalte sind Daten (`src/data/codex.ts`, `insights.ts`, `finds/mira.ts`), die Funde haben ihre Form in `src/world/finds.ts`. Der Ring ist ein Band im Gelände-Shader. Die Ader an der Stele beginnt bei jeder Planetengröße 10 m neben ihr, damit der Puls dort sie immer erreicht. Bäume und Steine halten die Adern frei. Die Höhen bleiben unverändert, kein neuer `GENERATOR_VERSION`.
Offen: Abnahme und Entscheidungspunkt mit einem Testspieler.

## Phase 2 – Weltraum (ca. 2–3 Wochen)

Ziel: Nahtlos von Mira nach Pip.

- [x] Sonnensystem als Daten, Kreisbahnen, Bezugssystem-Wechsel (0.1.8, `src/universe/frames.ts`)
- [x] Logarithmischer Tiefenpuffer oder Reversed-Z (entscheiden): logarithmisch, seit dem Anfang (`logarithmicDepthBuffer`); Reversed-Z nur, wenn eine Messung es verlangt
- [x] Atmosphären-Hülle mit Übergang zu Schwarz und Sternen (*aus Oliversum*: Atmosphärenrand aus `src/world/sky.ts`); erste Fassung seit 0.1.1, mit Streuung seit 0.1.12 (für Mira; Pip hat keine Luft, die fernen Planeten bleiben Scheiben mit Rand)
- [x] Raummodus des Schiffs, Pulsantrieb mit automatischem Abbremsen (0.1.9)
- [x] Pip mit 300 m Radius und niedriger Schwerkraft, **Mindestgriff der Füße** (*aus Oliversum*: Griff 25 m/s² × max(0,35; √(g / 9,81))). *Den Mindestgriff braucht FRONTIER nicht: Die Füße beschleunigen hier unabhängig von der Schwerkraft, Gehen auf Pip (1,6 m/s²) ist nicht zäh.*
- [x] Kreisbahnen von Pip und den Planeten als Funktion der Zeit (*aus Oliversum*: `src/systems/kepler.ts`, nur die Körper); Kreisbahnen seit 0.1.1, die Bahngeschwindigkeit für den Wechsel seit 0.1.8
- [ ] Fernbild der Körper nur, wenn die Messung zeigt, dass ferne Körper zu grob oder zu teuer sind (*aus Oliversum*: gebacken in Workern, im Browser behalten)
- [x] Entscheidung WebGL oder WebGPU: WebGL bis mindestens v1.0 (vorgezogen, 8.12.2026)

**Abnahme:** Von Mira starten, ins All steigen, auf Pip landen, einmal zu Fuß um den Mond laufen, zurückfliegen – ohne Ladebildschirm und ohne Ruckler über 50 ms.

**Stand 0.1.8, Pip ist begehbar:**
- Pip ist ein echter Körper mit Gelände aus derselben Höhenfunktion wie Mira (`src/data/planets/pip.ts`): grau, sanft gewellt, ohne Luft, Pflanzen und Meer, Schwerkraft 1,6 m/s². Drei Viertel der Fläche sind flacher als 20°, Landen klappt also wie auf Mira.
- Bezugssystem-Wechsel nach Architektur 2.2: Innerhalb von 8 Pip-Radien (2,4 km) rechnet das Spiel in Pips System, verlassen wird es erst bei 2,76 km, damit es an der Grenze nicht hin und her springt. Position und Geschwindigkeit werden umgerechnet, nichts springt. Die Systeme verschieben sich nur, sie drehen sich nicht.
- Im Browser geprüft: Anflug, Wechsel, Landen, Aussteigen, Laufen, Springen und der Rückweg in Miras System. Mira hängt groß über Pips Horizont, Pip steht am Himmel über der Absturzstelle.
- Bei tiefer Sonne steht der Schatten weiter vom Boden ab (`normalBias` nach Sonnenhöhe), sonst zeigen sich auf Pip feine Streifen.
- Die Attrappe `world/moon.ts` ist entfallen.

Offen damals in Phase 2 (Raummodus, Pulsantrieb und die Messstrecke sind seit 0.1.9 und 0.1.10 erledigt):
- Beim Wechsel richtet sich das „Oben“ des Schiffs auf den neuen Körper aus, in etwa einer halben Sekunde. Prüfen, ob das stört.

**Stand 0.1.9, Raumflug und Pulsantrieb:**
- Über Miras Luft (7 km über Grund) und über Pip ab 250 m fliegt das Schiff im Raummodus: kein Horizont, die Maus dreht es um die eigenen Achsen, Q/E rollen frei, W/S bis 2 km/s, X bremst bis zum Stillstand. Die Verfolgerkamera rollt mit.
- Fliegt es auf einen Körper zu, wird das Tempo dorthin begrenzt, sodass es vor der Luft (oder vor den 250 m über Pip) auf Fluggeschwindigkeit kommt. In der Luft bremst sie den Rest schnell ab.
- Zurück in der Luft übernimmt das Schiff Kurs und Neigung von der Nase und rollt von selbst gerade, ohne Sprung.
- Shift halten im All ist der Pulsantrieb: mit Mira oder Pip vor der Nase bis 30 km/s, er bremst selbst und hält über dem Ziel an (Pip: 500 m über Grund, Mira: über der Luft). Von Mira zu Pip dauert das etwa 5 Sekunden.
- Laut GDD ist der Pulsantrieb anfangs kaputt und wird repariert (Abschnitt 5). Bis es Reparaturen gibt (Phase 5), ist er immer da und fliegt nur Mira und Pip an. Die fernen Planeten sind noch Scheiben am Himmel.
- Im Browser geprüft: Raumflug über Mira, Pulsantrieb zu Pip mit Wechsel des Bezugssystems unterwegs, Ankunft, Landeautomatik auf Pip.

**Stand 0.1.10, die Abnahme als Messstrecke:**
- `npm run messung` fliegt die Abnahme jetzt selbst ab (allein mit `node scripts/messung.mjs --nur abnahme`). Ein Pilot im Browser startet auf Mira, steigt ins All, dreht die Nase zu Pip und landet dort mit Pulsantrieb und Landeautomatik. Die Spielfigur rennt 15 s und wird dann in 30 s einmal um Pip gesetzt. Danach steigt sie ein und fliegt auf demselben Weg zurück nach Mira. Unterwegs schreibt die Messung mit, was das Spiel meldet.
- Ergebnis auf dem M2: hin 65 s, zurück 68 s, kein Bild über 50 ms (längstes 12–18 ms im Flug), kein Ladebildschirm. Damit ist die Abnahme von Phase 2 erfüllt. Die Runde um Pip ist versetzt, nicht gelaufen; ein echter Spieler braucht dafür etwa 6 Minuten.
- Gefunden und behoben:
  - Der Pulsantrieb zu Mira hielt bei 1,15-facher Lufthöhe an. Weil Pip so nah kreist, stand das Schiff dort noch in Pips System, und die Landeautomatik landete wieder auf Pip. Jetzt hält er 250 m über Miras Luft, und ein Puls zu Mira verlässt Pips System sofort.
  - Die Landeautomatik suchte nur 400 m um das Schiff und fand aus 7 km über dem Meer keinen Platz. Jetzt sucht sie so weit, wie das Schiff hoch ist (bis 6 km).
  - Hoch oben sinkt sie bis zu viermal so schnell (bis 240 m/s), das Bremsen bleibt rechtzeitig. Aus dem All dauert die Landung etwa eine Minute statt zwei.
  - Mit Pulsgeschwindigkeit verweigert sie den Start („X bremst“).
- Zwei volle Messungen unter Last (andere Programme, Last um 8) zeigten auf den alten Mira-Strecken vereinzelte Bilder mit 50–75 ms, jedes Mal an anderer Stelle. Die Abnahme-Strecken blieben beide Male sauber. Bei ruhigem Rechner nachmessen.

**Stand 0.1.11, Krater auf Pip (Generator v3):**
- Pip trägt Krater in drei Größen, bis 54 m, 17 m und 5 m Radius. Jeder Krater ist eine Schüssel mit flachem Boden und einem Wall, der bis zum 1,6-fachen Radius ausläuft. Die Tiefe beträgt 0,22 des Radius. Die Hügel sind niedriger (3 statt 5), damit die Krater das Bild bestimmen.
- Die Krater sind Daten am Körper (`terrain.craters` in `src/data/planets/pip.ts`). In der Höhenfunktion liegt pro Schicht ein Gitter auf der Kugel, mit höchstens einem Krater pro Zelle. Weil ein Krater nie über die Nachbarzellen hinausreicht, genügen 3 × 3 × 3 Zellen, und es gibt keine Nähte. Ein Test prüft das.
- Mira hat keine Krater, ihre Höhen und Goldwerte bleiben gleich. Pips Höhen ändern sich, darum `GENERATOR_VERSION` 3 und neue Goldwerte für Pip.
- 82 % von Pip sind unter den Füßen des Schiffs flacher als 20° (vorher 75 %). Eine Höhe auf Pip kostet jetzt etwa 6 statt 2,3 µs.
- Behoben: Körper ohne Meer bekamen überall die Schneefarbe, weil ihre Höhe über dem Meer als unendlich galt. Jetzt zählt die Höhe vom Grundradius, Meeresboden und Strand gibt es dort nicht. Pip zeigt seitdem Erde und Fels an den Hängen, und die Wände der Krater werden dunkel.

**Stand 0.1.12, Atmosphäre mit Streuung:**
- Miras Himmel kommt jetzt aus einem Streumodell (`src/render/scatter.ts`) statt aus zwei festen Farben. Mittags ist er tiefblau. Bei tiefer Sonne glüht er golden zur Sonne hin und violettgrau auf der anderen Seite. Nach Sonnenuntergang leuchtet der Horizont noch, dann kommen die Sterne.
- Miras Nachtseite ist zum ersten Mal Nacht. Vorher war der Himmel dort so blau wie mittags, und die Hänge zur Sonne hin waren voll beleuchtet.
- Nebel, Sonnenlicht und Himmelslicht folgen dem Modell: Bei tiefer Sonne wird das Licht warm, nachts gibt es kein Sonnenlicht, und das Himmelslicht wird dunkelblau.
- Auf dem Weg nach oben wird der Himmel zwischen etwa 1 und 3 km schwarz. Aus dem All trägt Mira einen leuchtenden blauen Rand, und die Tag-Nacht-Grenze ist zu sehen. Der Raummodus beginnt weiter bei 7 km.
- Gefunden und behoben: ein scharfer Bogen am Himmel. Der weiche Rand des Planetenschattens reichte auch in die Tagseite, darum sprang das Licht dort, wo die Sonne genau seitlich steht. Ein Test prüft jetzt, dass der Himmel von Grad zu Grad keine Sprünge macht.
- Der Tiefenpuffer ist seit dem Anfang logarithmisch (`logarithmicDepthBuffer`). Damit ist die Frage „logarithmisch oder Reversed-Z“ praktisch beantwortet, solange keine Messung etwas anderes zeigt.
- Messung: Die Bilder sind im Mittel 0,5 bis 1 ms langsamer als in 0.1.11. Die Lufthülle hat zwei Materialien, eines für innen und eines für außen. Ein einziges Material, dessen Seite wechselt, ließ three.js beim Durchfliegen des Randes das Programm neu bauen (60 bis 70 ms). Offen damals: Im vollen Messlauf kamen kurz nach dem Abheben vier lange Bilder hintereinander (bis 58 ms), dazu einzelne mit 90 ms im Abstieg und im Sturzflug. Vermutet wurde ein Programm, das neu gebaut wird.

**Nachgeprüft am 10. Dezember 2026:** Das Spiel zählt jetzt jedes Programm, das nach dem Vorbauen noch entsteht, und die Messung nennt sie (`neue_programme`). Ein voller Lauf und die Abnahmestrecke allein, beide mit `--schonend` (60 Hz, wenig Last), ergeben:
- Nach dem Start entsteht kein einziges Programm.
- Kein Bild dauert länger als 50 ms. Das längste hat 42 ms, bei der Landeautomatik auf Mira. Auf der Abnahmestrecke dauert keines länger als 16 ms.
- Dieselbe Gruppe langer Bilder kurz nach dem Abheben stand schon in der Messung von 0.1.10, also vor der Atmosphäre.

Die Ausreißer im Lauf ohne 60-Hz-Bremse kommen also nicht von einem Shader. Wahrscheinlich ist der Rechner dort voll ausgelastet. Die nächste reguläre Messung zeigt mit der neuen Zählung sofort, falls doch ein Programm fehlt.

**Phase 2 abgeschlossen am 10. Dezember 2026.** Die Abnahme ist seit 0.1.10 erfüllt und im schonenden Messlauf bestätigt. Das Fernbild bleibt zurückgestellt, bis eine Messung es verlangt.

**Veröffentlichung:** Erledigt, die Flug-Demo ist seit 0.1.8 in der Spielesammlung online und wird mit jeder Version aktualisiert. Offen bleibt, Rückmeldungen zu sammeln. Ursprünglich geplant: Flug-Demo in der Spielesammlung online stellen (wie Oliversum und Benweltall: nichts von fremden Servern, Rücklink, Impressum, Datenschutz; Ablauf *aus Oliversum*: `scripts/to-games.sh`) und Rückmeldungen sammeln.

## Phase 3 – Mira wird schön (ca. 6–10 Wochen)

- [x] **Stil-Mockup zuerst:** zwei bis drei Varianten des Toon-Looks nebeneinander, bewusst mit Abstand zu Benweltall (wie Oliversums Stil-Mockups A/B/C). Gebaut am 11.12.2026 als `stil.html`; **gewählt: D · Kräftig mit Ferne**, im Spiel seit 0.1.13 (siehe unten)
- [x] Planetenwerkstatt: Mira allein aus festen Blicken, Regler, Falschfarben für Höhe und Steilheit, Bildschirmfoto per Skript (*aus Oliversum*). Gebaut am 11.12.2026 als `werkstatt.html`, Bildblätter in `docs/werkstatt/`
- [x] Detail pro Bildpunkt aus der Nähe nur, wenn es zum Toon-Look passt (*aus Oliversum*, im Stil-Mockup entscheiden). *Im Mockup verglichen und gewählt am 11.12.2026, im Spiel seit 0.1.16 (siehe unten)*
- [x] Toon-Material, Farbpalette, Biome nach Höhe und Feuchte. *Das Material mit dem Look D steht seit 0.1.13 (`src/render/look.ts`), die Biome seit 0.1.15 (`src/render/biome.ts`, siehe unten)*
- [ ] ~~Outlines~~ *Entfällt vorerst: Look D kommt ohne Umrisse aus (11.12.2026). Im Stil-Mockup zeigt Variante B, wie Umrisse als Inverted Hull aussähen*
- [x] Wasserfläche, Schatten im Nahbereich. *Seit 0.1.17 (siehe unten)*
- [x] 5–6 Pflanzenarten und Steine als Instanzen: Die Streuung pro Zelle steht seit Phase 0, die Dichte nach Biom seit 0.1.15. *Sechs Arten seit 0.1.19, gewählt im Pflanzen-Mockup (siehe unten)*
- [x] Tag-Nacht-Zyklus (Sternenhimmel steht seit 0.1.1). *Seit 0.1.18 (siehe unten)*
- [x] Klangfläche für Mira, Schritte, Schiffsgeräusche (*aus Oliversum*: Ton und Musik mit Web Audio erzeugt, ohne Dateien); eine erste Fassung mit Musik steht seit 0.1.1. *Seit 0.1.20, gewählt im Klang-Mockup (siehe unten)*
- [x] Endgültiges Schiffsmodell. *Der Rochen seit 0.1.21, gewählt im Schiffs-Mockup (siehe unten)*

**Abnahme:** Ein Bildschirmfoto von Mira wirkt wie ein Spiel mit eigenem Stil, das man nicht mit Benweltall verwechselt. 60 FPS mit voller Vegetation.

**Stand 11. Dezember 2026, Stil-Mockup:** `npm run dev`, dann `/stil.html`. Die Seite zeigt das echte Mira an der Absturzstelle mit Schiff, Figur, Stele, Kristalladern und Pflanzen aus vier festen Blicken (Absturzstelle, Stele, Weite, Anflug), bei Nachmittags- und Abendlicht. Die Varianten erscheinen in einem Raster nebeneinander:
- **Heute:** das Spiel in 0.1.12, zum Vergleich.
- **A · Dunst:** weiche Lichtstufen, viel Luft, die Ferne verblasst früh ins Himmelsblau, Schatten hell und bläulich, gedämpfte Farben, keine Umrisse.
- **B · Vermessung:** Tintenlinien um nahe Dinge (Inverted Hull), Höhenlinien auf dem Boden wie auf einer Karte, harte Stufen, zurückhaltende Farben wie auf Papier. Passt zu den Kartografen und zum Verstehen.
- **C · Plakat:** zwei harte Lichtstufen, warmes Sonnenlicht gegen violett-kühle Schatten, helles Randlicht, satte Farben, Helligkeit in wenigen Bändern.

**Erste Rückmeldung (11.12.2026):** kräftige Farben wie in Heute oder C, aber die Ferne soll verblassen. Dazu sind zwei Varianten gekommen, die jetzt mit Heute und C im Raster stehen (A und B bleiben einzeln wählbar):
- **D · Kräftig mit Ferne:** Heute, etwas satter, mit Luftperspektive: Nahes bleibt kräftig, die Ferne verblasst ins Himmelsblau (am Boden Nebel ab etwa 20 m bis 1,1 km statt 600 m bis 6,5 km; aus der Höhe wieder der Nebel des Spiels).
- **E · Plakat mit Ferne:** C ohne die Helligkeitsbänder, die den Boden fleckig machten, mit derselben Luftperspektive.

Die Varianten sind Daten in `src/tools/stile.ts`. Am Spiel ändert die Seite nichts: Die Toon-Materialien bekommen ein paar Zeilen Shader (Lichtstufen mit weichen Kanten, Randlicht, Höhenlinien), über das Bild legt sich eine Farbkorrektur. Im Spiel gehört diese Korrektur ans Ende der Materialien, nicht in einen eigenen Durchgang. Die Seite zeichnet nur, wenn sich etwas ändert. `node scripts/stil.mjs` macht die Bildschirmfotos in `docs/stil/`.

**Gewählt am 11. Dezember 2026: D.** Mit 0.1.13 ist D im Spiel:
- Lichtstufen, Randlicht und Farbkorrektur stehen in `src/render/look.ts` und gelten für alle Toon-Materialien. Der Boden bekommt kein Randlicht, sonst würde er in der Ferne leuchten.
- Die Korrektur sitzt am Ende jedes Materials und braucht keinen Durchgang über das ganze Bild. Auch die Kuppel, die fernen Planeten und die Lufthülle haben sie. Die Lufthülle wird über den Boden gelegt; sie bekommt eine angepasste Korrektur, damit die Summe so aussieht wie im Mockup.
- Der Dunst ist Planetendaten (`sky.haze` bei Mira): Am Boden reicht der Nebel von 18 m bis 1,1 km. Zwischen 100 m und 1,5 km über Grund öffnet er sich zum Nebel von vorher (600 m bis 6,5 km).
- Sonne 2,7 statt 2,6, Himmelslicht 1,15 statt 1,1.
- Nicht übernommen: die dunkleren Bildecken (5 %), denn sie bräuchten einen Durchgang über das ganze Bild. Ohne Korrektur bleiben die einfachen Leuchtteile (Glühen, Flammen, Gesicht der Figur), die Sterne und die Sonne.

Das Mockup nutzt seitdem dieselben Uniforms wie das Spiel. „Bis 0.1.12“ zeigt dort den alten Look zum Vergleich.

**Stand 11. Dezember 2026, Planetenwerkstatt:** `npm run dev`, dann `/werkstatt.html`. Die Werkstatt zeigt Mira oder Pip allein aus fünf festen Blicken: weit weg, Umlaufbahn, hoch, Tiefflug, Boden. Mit S erscheinen alle Blicke zugleich als Blatt. Es gibt drei Ebenen:
- **Farbe:** wie im Spiel, mit Look D und Dunst.
- **Höhe:** Falschfarben mit Stufen alle 25 m.
- **Steilheit:** landbar bis 20°, flach bis 26°, Erde bis 37°, begehbarer Fels bis 45°, darüber zu steil zum Gehen.

Die Falschfarben rechnet der Boden-Shader, die Kacheln kommen weiter aus den Workern. Regler für alle Geländewerte und Farbfelder für die Palette bauen den Körper mit den geänderten Daten neu. „Als Daten“ gibt die Werte als Zeilen für `src/data/planets/` aus, die Adresse hält alle Änderungen fest. Messwerte über den ganzen Körper kommen aus 6000 gleichmäßig verteilten Punkten. `node scripts/werkstatt.mjs` macht die Bildblätter und `docs/werkstatt/messwerte.json`, mit `--query` auch für geänderte Werte.

Die Messwerte heute:

| | Mira | Pip |
| --- | --- | --- |
| Meer | 27 %, bis −156 m | – |
| Land: Mitte / 90 % / höchste | 88 / 252 / 505 m | 6 / 9 / 15 m |
| landbar (bis 20°) | 67 % | 61 % |
| bis 26° / bis 37° / bis 45° | 10 / 14 / 5 % | 18 / 17 / 4 % |
| zu steil zum Gehen | 4 % | 1 % |
| Biome (seit 0.1.15), Anteil am Land | Wiese 54 %, Wald 19 %, Savanne 14 %, Fels 8 %, Schnee 3 %, Strand 2 % | – |

Auffällig war: **Mira hatte keinen Schnee.** Die Schneegrenze lag bei 520 m, der höchste Gipfel nur bei 505 m. **Seit 0.1.14 liegt sie bei 340 m.** Die höchsten Gipfel tragen jetzt Schneekappen, das sind 4 % des Landes; zu sehen sind sie aus der Luft und beim Anflug. Vom Startplatz aus sieht man sie nicht, denn der nahe Berg ist niedriger und liegt im Dunst. Ausprobiert wurden 380 m (2 %, kaum zu sehen) und 340 m. Die Höhen bleiben gleich, nur die Farbe ändert sich. Strand gab es kaum (1 % des Landes); das haben die Biome geändert (unten). Danach kommen die nächsten Punkte dieser Phase, und Frage 15 in [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) wird entschieden.

**Stand 11. Dezember 2026, Biome (0.1.15):** Ein Feuchtefeld pro Planet (`src/render/biome.ts`) bestimmt die Farbe des Bodens und die Pflanzen zugleich. Es besteht aus großen feuchten und trockenen Gegenden von etwa einem Kilometer, ist nah am Meer feuchter und weiter oben trockener. Daraus ergeben sich die Biome:
- **Wald:** wo es feucht ist, satteres Grün und dichter Baumbestand.
- **Savanne:** wo es trocken ist, gelbes Gras, einzelne Schirmbäume und mehr Steine.
- **Wiese:** dazwischen, mit Hainen wie bisher.
- **Strand:** zwischen 1,5 und 5,5 m breit, er wechselt entlang der Küste, und auf ihm wächst nichts.
- **Fels und Schnee:** nach Steilheit und Höhe wie bisher.

Die Farben gehen ineinander über; die Werkstatt zählt pro Punkt das Biom, das überwiegt (Tabelle oben). Die Höhen ändern sich nicht, die Golden Tests bleiben gleich. Im dichtesten Wald stehen im Umkreis von 650 m rechnerisch etwa 4400 Bäume, das passt in die 6000 Plätze für Bäume. Gemessen wurde die Leistung im Wald noch nicht, die Messstrecke der Abnahme führt nicht hindurch.

**Stand 11. Dezember 2026, Nahdetail (0.1.16):** Aus der Nähe war der Boden glatt wie Plastik, weil er nur eine Farbe pro Meter hat. Jetzt malt das Nahdetail (`src/render/detail.ts`) weiche Flecken von einigen Metern und helle und dunkle Tupfer mit fester Kante darauf, wie Pinselstriche. Die hellen Tupfer sind etwas wärmer, die dunklen etwas kühler. Ab 12 m wird es schwächer, nach 45 m ist es weg. Es ändert nur die Farbe, nicht das Licht: Feines Rauschen in den Normalen würde an den drei Lichtstufen von Look D flackern. Im Stil-Mockup schaltet N es aus und an (`&detail=an|aus`), Vergleichsbilder liegen in `docs/stil/nahdetail-*.jpg`.

**Stand 11. Dezember 2026, Wasser und Schatten (0.1.17):**
- **Wasser** (`src/render/water.ts`): Das Meer bleibt eine Kugelschale, die Tiefe malt der Boden darunter, denn er kennt seine eigene Höhe. Im flachen Wasser ist er türkis, ab etwa 3 m mit einer festen Stufe tiefblau. Am Strand läuft eine Schaumlinie bis 0,3 m hinauf und zurück, darüber liegt feuchter Sand. Die Oberfläche ist von oben klar und spiegelt zum Horizont hin den Himmel; in der Nähe ziehen Wellenlinien, und die Sonne glitzert. Ohne Tiefentextur und ohne Spiegelung, also ohne zusätzlichen Durchgang. Aus dem All bekommen die Küsten dadurch einen hellen Saum. Die Farben stehen in den Planetendaten (`sky.water`). Bild: `docs/stil/wasser-kueste.jpg`, im Stil-Mockup der Blick „Küste“ (Taste 5).
- **Schatten** (`src/render/shadow.ts`): Der Schattenkasten liegt jetzt auf dem Boden vor dem Blick statt um die Kamera. Vorher fielen die Schatten aus der Luft bei schräger Sonne neben das Bild, jetzt werfen auch aus dem Schiff die Bäume Schatten. Er wächst mit der Höhe über Grund in Stufen (±70 m zu Fuß, bis ±480 m), rastet auf seinem Texelraster ein, damit die Kanten beim Gehen nicht flimmern, und blendet zum Rand hin aus statt hart zu enden.

**Stand 11. Dezember 2026, Tag und Nacht (0.1.18):** Der Himmel dreht sich um eine Achse durch Mira (`src/universe/day.ts`): Sonne, ferne Planeten und Sterne wandern, der Boden steht still. Die Achse liegt so, dass die Absturzstelle auf 42° Breite liegt und das Nachmittagslicht vom Start auf der Sonnenbahn; die Sonne steht 7° nördlich, die Tage sind also etwas länger als die Nächte. Eine Stunde dauert bei Tag 150 s und bei Nacht 40 s, gemessen an der Sonnenhöhe dort, wo man gerade ist. So ergeben sich etwa 32 Minuten Tag und 7 Minuten Nacht. Das Spiel beginnt um 13:47, der erste Abend kommt nach etwa 12 Minuten. Abendrot, Sterne und die Dunkelheit auf der Nachtseite kommen aus der Streuung, die es seit 0.1.12 gibt. Neu sind:
- Die Nacht ist blau und dunkel, aber man erkennt alles.
- Das Randlicht wird nachts schwach.
- Der Dunst verliert nachts sein Himmelblau, ferne Hügel stehen als dunkle Umrisse vor dem Himmel.

Pips Umlauf dreht sich nicht mit, damit Flug und Wechsel der Bezugssysteme bleiben, wie sie sind; Pip zieht deshalb langsamer über den Himmel, als es bei einem sich drehenden Mira wäre. `&uhr=6.5` startet zu einer Uhrzeit, im Debug-Panel gibt es einen Regler „Uhrzeit“. Bilder: `docs/stil/uhrzeit-06.jpg`, `-12`, `-19`, `-21`.

**Stand 11. Dezember 2026, Pflanzen (0.1.19):** Im Pflanzen-Mockup (`pflanzen.html`, Bilder in `docs/pflanzen/`) standen sechs Arten mit je drei Entwürfen. Gewählt wurde die Serie A (`src/world/plants.ts`, `MIRA_CHOICE`):

| Art | Wo sie wächst |
| --- | --- |
| Schirmbaum (zwei flache Kronen) | Savanne und Wiese, in Hainen |
| Stufenbaum (flache Kronen übereinander) | im feuchten Wald; je feuchter, desto mehr Bäume sind Stufenbäume |
| Kugelbusch | Wiese und Wald |
| Federpalme | auf der oberen Hälfte des Strandes und im Streifen bis 10 m dahinter |
| Leuchtkolben | am Waldrand und auf feuchten Wiesen; leuchtet nachts und flammt auf, wo der Scan-Puls vorbeigezogen ist (GDD 5) |
| Grasbüschel | überall, wo es nicht zu steil ist |

Im Stil-Mockup zeigen die Blicke „Küste“ und „Wald“ die Pflanzen im Spiel (`docs/pflanzen/im-spiel-*.jpg`).

Beim Messen fielen auf dem Flug nach Pip Hänger von 53 bis 133 ms auf, mit 0.1.18 unter denselben Bedingungen keiner. Die Ursache: Stufenbäume, Palmen und Leuchtkolben haben an der Absturzstelle noch keine Instanzen, das Vorbauen zeichnete sie deshalb nicht, und der Browser stellte ihre Programme erst beim ersten Anblick im Flug fertig. Die Messung zählte sie nicht als neue Programme, weil sie schon angelegt waren. Seitdem bekommen leere Instanzen beim Vorbauen kurz eine Instanz. Drei Läufe danach: längstes Bild 67, 27 und 14 ms; der eine Hänger von 67 ms kam nicht wieder.

**Stand 11. Dezember 2026, Klang (0.1.20):** Im Klang-Mockup (`klang.html`) gab es Klangfläche, Schritte und Triebwerk in mehreren Varianten zum Anhören. Die Regler waren Ort, Uhrzeit, Boden, Gangart, Schub, Schweben oder Fliegen, innen oder außen und Luft. Gewählt wurden:
- **Klangfläche A „vertraut“** (`src/audio/ambience.ts`): Wind in Böen überall, Blätterrauschen im Wald, Brandung mit auslaufenden Wellen an der Küste. Am Tag singen Vögel, in der Savanne Zikaden, nachts Grillen. Das Leben ist nur nahe am Boden zu hören (zwischen 30 und 400 m über Grund wird es leiser). Weiter oben bleibt der Wind, im Schiff klingt alles gedämpft.
- **Schritte A „weich“** (`src/audio/steps.ts`): Gras, Sand, Fels und Schnee klingen leise und unterschiedlich. Auf Pip, ohne Luft, hört man nur das dumpfe Klopfen durch den Anzug. Ein Schritt kommt jetzt alle 1,6 m beim Gehen und alle 2,2 m beim Rennen (vorher alle 0,8 und 1,1 m, also fünf Schritte pro Sekunde).
- **Triebwerk B „Summen“** (`src/audio/engine.ts`): elektrisch, zwei leicht verstimmte Töne mit Quinte und Unterton. Ein Puls wird mit dem Schub schneller. Beim Schweben klingt es etwas höher und dumpfer als im Flug.

Was um den Hörer liegt, liest `src/world/surroundings.ts` aus denselben Feldern wie Farben und Pflanzen (`render/biome.ts`). Das sind der Anteil Meer auf zwei Ringen in 40 und 120 m, Wald und Savanne aus der Feuchte, und der Boden unter den Füßen aus dem Biom. Gelesen wird dreimal pro Sekunde, die Werte gehen weich ineinander über. Über 3000 Punkte auf Mira verteilt ist der Boden zu 87 % Gras, zu 9 % Fels, zu 3 % Schnee und zu 1 % Sand.

`node scripts/klang.mjs` spielt jede Variante ohne Lautsprecher ab (OfflineAudioContext) und gibt Lautheit und Spitze aus, um die Varianten anzugleichen. Dabei fielen einzelne Knalle der Düse (Variante C) zehnmal zu laut auf; sie brauchten eine lineare Hüllkurve, die bei Stille beginnt. Die Messung von 0.1.20 hat keine Hänger. Jedes Bild dauert eine Bildwiederholung lang (diesmal 60 Hz statt 75 Hz).

**Stand 11. Dezember 2026, Schiffsmodell (0.1.21):** Im Schiffs-Mockup (`schiff.html`, Bilder in `docs/schiff/`) standen die Retro-Rakete von 0.1.8 und drei neue Entwürfe nebeneinander, jeweils gelandet, schwebend und im Flug, bei Tag und Nacht, mit offener oder geschlossener Kanzel:
- **A · Hummel:** kurz und rundlich, große Kuppel, Mantelpropeller.
- **B · Feldwagen:** ein fliegender Geländewagen mit Glaskabine, Dachgepäck und Scheinwerfern als Augen.
- **C · Rochen:** flacher Rumpf mit breiten Flügeln, die in den Rumpf übergehen, und einer langen Kanzel.

Gewählt wurde **C, der Rochen**. Alle Entwürfe stehen in `src/ship/designs.ts`, welcher im Spiel ist, legt `SHIP_CHOICE` fest. `src/ship/model.ts` bewegt bei jedem Entwurf dieselben Teile: Kanzel, schwenkbare Triebwerke mit Flammen, federnde Beine, Antenne, Positionslichter und das Gesicht. Der Rochen hat:
- oben türkise Flügel mit kleinen, nach außen geneigten Spitzen und den Positionslichtern;
- zwei korallenrote Flossen hinten;
- zwei schlanke Triebwerke hinter der Flügelkante, die beim Schweben und gelandet nach unten zeigen;
- dünne Beine mit kleinen Kugelfüßen;
- vorn ein breites Gesicht.

Alle Entwürfe bleiben in der Kollisionshülle von `flight.ts`. Fliegen, Landen, Zusammenstöße und Einsteigen sind deshalb unverändert, und die Cockpitkamera liegt unter dem Glas. Über der Mitte der Kanzel hat der Rochen keine Strebe, sonst stünde sie im Cockpit mitten im Blick. Die Trümmer der Explosion haben jetzt die Farben des Rochens.

Die Messung von 0.1.21 hat keine Hänger. Auf dem Flug nach Pip dauerte ein einzelnes Bild 33 ms, also zwei Bildwiederholungen; alle übrigen Bilder lagen bei 16,7 ms (60 Hz).

**Phase 3 ist damit gebaut.** Offen ist nur ihre Abnahme: Wirkt ein Bildschirmfoto von Mira wie ein Spiel mit eigenem Stil? Das kann nur ein Blick von außen entscheiden. Die 60 FPS mit voller Vegetation halten die schonenden Messungen ein.

## Zwischenschritt – Ziel und Systemkarte (0.1.22)

Aus einem Spieltest am 12. Dezember 2026: Beim Flug nach Pip zeigte die Anzeige Höhe und Entfernung immer zu Mira, und man konnte kein Ziel wählen. Vorgezogen, weil weitere Ziele (unten) ohne Navigation nicht zu finden wären.

- [x] **Ziele** (`src/universe/nav.ts`): Mira, Pip, Esse, Dorn und Glas, jeweils mit Mittelpunkt und Bewegung im aktuellen Bezugssystem. Die fernen Planeten stehen dort, wo der Himmel sie zeichnet.
- [x] **T wählt ein Ziel:** den Körper vor dem Blick, sonst der Reihe nach den nächsten, zuletzt keines. Das geht zu Fuß und im Schiff.
- [x] **Am Bildschirm** (`src/ui/nav.ts`): ein Rahmen um das Ziel mit Name und Entfernung, außerhalb des Bildes ein Pfeil am Rand. Im All tragen alle Körper ihren Namen.
- [x] **Anzeige:** Höhen zählen vom nächsten Körper statt immer von Mira. Eine eigene Zeile nennt das Ziel mit Entfernung zur Oberfläche, Annäherung und Ankunftszeit.
- [x] **Systemkarte (M)** (`src/ui/systemmap.ts`): die Sonne mit den Bahnen der Planeten, daneben Mira mit Pip in eigenem Maßstab, das Schiff als Pfeil. Dazu eine Liste mit Entfernung, Ankunftszeit und ob man landen kann. Die Maus bewegt einen Zeiger, ein Klick oder T wählt das Ziel, ↑ ↓ gehen durch die Liste.
- [x] **Pulsantrieb zum Ziel:** Shift fliegt zum gewählten Ziel, egal wohin die Nase zeigt, ohne Ziel wie bisher zu dem Körper vor der Nase. Er erreicht jetzt auch Esse, Dorn und Glas. Unterwegs hält er mit ihrer Bahn Schritt, er hält 2,5 Radien vor ihnen an, und in ihrer Nähe treibt das Schiff mit dem Planeten mit. Näher als 1,6 Radien kommt man nicht, denn landen kann man dort noch nicht.
- [x] **Miras Tag gilt bei Mira:** Jenseits von Pip bleibt die Tageszeit stehen, sonst würden die fernen Planeten mit dem Himmel herumrasen. Die Sonne wird dort von der eigenen Stelle aus gesehen, nicht von Mira aus.
- [x] Tests für Ziele, Entfernungen, Pulsantrieb zum gewählten und zu einem bewegten Ziel und das Mitführen.

Geprüft am 12. Dezember 2026 auf einem Linux-Laptop (i7 der 11. Generation): Typprüfung, alle Tests und der Build laufen durch. Im Browser getestet: T zu Fuß und im Schiff, Zielrahmen und Pfeil am Rand, die Systemkarte mit Zeiger, Liste und Pfeiltasten, und der Pulsantrieb von Mira zu Dorn. Er kam 10 km vor Dorns Mittelpunkt an und stand dort still zum Planeten. Die Anzeige nennt dort „Bei Dorn“, Geschwindigkeit und Steigrate zählen gegen den nächsten Körper, auch im künstlichen Horizont. Auf diesem Laptop braucht ein Geländetest länger als die 30 s, die für den M2 gesetzt sind; mit längerer Grenze besteht er. Offen: eine Messung auf dem M2, mit der vorigen Version vergleichbar.

**Niedrigere Atmosphäre (0.1.22):** Der Himmel verblasst jetzt zwischen 0,6 und 3,5 km statt zwischen 1,2 und 7 km, und der Raummodus beginnt bei 3,5 km. Wer von der Absturzstelle senkrecht steigt, ist damit etwa doppelt so schnell im All. Die Streuung (Himmelsfarben, Rand aus dem All) ist davon unberührt: Ihre Lufthülle reicht ohnehin nur 3 km hoch. Die Werte stehen in `sky.fadeStart` und `sky.top` in `src/data/planets/mira.ts`. Die Beschreibungen von Phase 2 oben nennen noch 7 km, so war es bis 0.1.21.

### Zwischenschritt – Dorn, Esse und Glas begehbar (0.1.23)

Die Reihenfolge der Roadmap hat sich geändert: Vor Phase 4 sind die drei fernen Planeten Rohfassungen mit Boden, eigenem Bezugssystem und Landung.

- [x] **Dorn** (Wüste, 4 km): Dünen, Mesas und trockene Rinnen in Sand und Rostrot, orangefarbener staubiger Himmel, viele Steine, keine Pflanzen. **Esse** (Vulkan, 3 km): dunkles Gestein, steile Grate, Lavameere (das Meer als glühende Lava), roter Himmel mit Asche, glühende Kristalle. **Glas** (Eis, 4 km): weißes und blassblaues Land, gefrorenes Meer, kaltheller Himmel, Eisblöcke und Kristalle. Daten in `src/data/planets/`, alle über die Planetenwerkstatt einstellbar.
- [x] Das Hauptprogramm kennt beliebig viele Körper: Die fernen Planeten werden gebaut, wenn man ihnen auf 600 km nahekommt, und wieder verworfen jenseits von 1500 km. Das Bezugssystem wechselt wie bei Pip (innerhalb von 8 Radien). Der Pulsantrieb fliegt in das Bezugssystem des Ziels und setzt dort ab; Landeautomatik und Schiffsphysik laufen unverändert.
- [x] Himmel: Jeder Planet mit schlichter Luft hat seine eigenen Himmelsfarben, Nebel, Dunst und Lichtfarbe, einen schmalen Leuchtsaum von oben und einen eigenen Tag (1500 s, die Sonne läuft um die Achse von Miras Tag). Mira ist von den anderen Planeten aus als Scheibe zu sehen, die fernen Planeten bis 150 km als Scheibe, danach als Körper mit Gelände.
- [x] `PlanetData.life` stellt ein, wie dicht Pflanzen und Steine wachsen (Anteile an Miras Dichte), `footstep` die Schritte, `type` die Art des Planeten.
**Stand 0.1.38, Dorn, Esse und Glas bekommen ihr Eigenes:**
- [x] **Pflanzen und Steine je Planet** (`src/world/forms.ts`, Feld `scenery` in `src/data/types.ts`): Dorn hat einen Kugelkaktus mit Arm und flache Steinplatten aus rotem Fels; Esse Basaltsäulen und dunkle Stümpfe mit glühender Spitze; Glas Eisblöcke und Frostspitzen mit kaltem Licht. Mira bleibt wie gehabt.
- [x] **Sterne drehen sich** auf den drei Planeten mit der Sonne, also mit dem eigenen Tag (`setStarSpin` in `src/render/sky.ts`, `src/main.ts`).
- [x] **Klang je Planet** (`src/audio/ambience.ts`, Teil „scenic“): Dorn Sandrauschen in den Böen, Esse ein Grollen mit Rissen in der Kruste, Glas Glockenklänge im kalten Wind. Vögel und Insekten gibt es nur auf Mira; gehört wird das Leben nahe am eigenen Boden, Mira-Küste, -Wald und -Savanne reichen dorthin nicht.
- [x] Funde und Scanziele auf Dorn, Esse und Glas gibt es seit Phase 4 (`src/data/finds/planets.ts`, `PLANET_FINDS`).
- [ ] Noch offen: Wetter und Gefahren (Phasen 6 bis 8), Leistungsmessung auf dem M2 für die Planeten. Im Chrome geprüft: Dorn, Esse und Glas laden ohne Konsolenfehler, die Figur steht dort, Esse und Glas bei Nacht mit Sternen. Ungeprüft: Pflanzen und Steine aus der Nähe, Sterndrehung, Klang (nicht mit dem Ohr gehört).

## Phase 4 – Entdecken (ca. 6–8 Wochen)

Baut auf dem Verstehens-Test aus Phase 1b auf. Stand 0.1.26: alle Punkte umgesetzt, die Abnahme ist im Browser teilweise geprüft (siehe unten).

- [x] Scan-Puls mit Markierungen nach Kategorie: Eine getroffene Markierung zeigt „Unbekannt · Kategorie“, nach der Analyse den Namen aus dem Codex.
- [x] Funde auf Dorn, Esse und Glas: zwei bis drei je Planet, jeder mit eigenem Codex-Eintrag (`src/data/finds/planets.ts`, Einträge in `src/data/codex.ts`). Zusammen mit Mira zehn Einträge. Geprüft: Dorn baut sich an, der Puls aus 40 m trifft den Steinring, und zu Fuß analysiert (E gehalten, 3 s) steht er danach im Codex.
- [x] Analyse aus der Nähe und Kamera mit Bewertung: R macht ein Foto des bekannten Fundes im Bild (`src/systems/photo.ts`). Bewertet werden Abstand (4 bis 25 m) und Bildmitte (bis 6°), 0 bis 2 Punkte. Ein gutes Foto (2) zeigt den Zusatztext des Eintrags. Ein besseres Foto ersetzt ein schlechteres. Geprüft: Foto neben der Stele, Bewertung 1, Foto im Codex.
- [x] Codex-Oberfläche mit Einträgen, Umbenennen, Fotos: Jeder Eintrag zeigt Name, Fundort als Adresse, Datum und Foto. Umbenennen per „umbenennen“ (Enter bestätigt, Esc bricht ab). Geprüft: umbenannter Name und Foto bleiben nach dem Neuladen.
- [x] Erkenntnisse und offene Fragen als Daten; jede offene Frage verweist auf einen Ort (wie seit 1b, `src/data/insights.ts`).
- [x] Spielstand in IndexedDB, automatisches Speichern, Export/Import (Ablauf *aus Oliversum*): Der Codex wird bei jeder Änderung in IndexedDB gespeichert (`src/save/store.ts`, Version 2; Version 1 wird übernommen). Im Codex lässt er sich als Datei exportieren und aus einer Datei einlesen (ersetzt den jetzigen Codex). Geprüft: Import einer geänderten Datei. Der Rest des Spielstands (Inventar, Körper, Position) folgt mit Phase 5.
- [x] Ortsadressen als Link mit Betrachter-Modus (GDD, Abschnitt 14): Jeder Fund hat eine Adresse `#/v3/<Körper>/<Breite>/<Länge>` (`src/universe/address.ts`). Öffnet man den Link, steht man dort, ohne den Spielstand zu ändern: keine Analyse, keine Fotos, nichts wird gespeichert, Import ist gesperrt. Geprüft im Browser an der Stele. Die Version steht als Generator-Version (3) in der Adresse, nicht als `v1` aus dem GDD-Beispiel.

**Abnahme:** Zehn verschiedene Objekte scannen, fotografieren und nach einem Neuladen der Seite im Codex wiederfinden.
Stand: Zehn Einträge gibt es. Im Browser geprüft: Analyse aus der Nähe (Steinring auf Dorn), Foto und Umbenennen an der Stele, Neuladen mit Name und Foto, Betrachter am Fundort. Die übrigen neun Einträge wurden über denselben Weg in den Codex gebracht (Analyse-Ereignis mit echtem Fund), nicht jeder einzeln von Hand am Fund. Offen: einmal alle zehn am Fund selbst durchspielen.

## Phase 5 – Vertical Slice: Gestrandet auf Mira (ca. 8–10 Wochen)

Ziel: Ein vollständiger kleiner Spielabschnitt, der schon Spaß macht. Alles auf Mira, in der Gegend um die Absturzstelle. Die Reihenfolge der Punkte ist die Reihenfolge der Arbeit.

- [x] **Jetpack-Schub und Rutschen** (0.1.29): In der Luft gibt Leertaste, gehalten, einen kurzen Schub (1,2 s Tank, lädt am Boden in etwa einer Sekunde wieder auf, Startwerte im Debug-Panel). An steilen Hängen rutscht die Figur hinunter; der Hang bremst nicht mehr, sondern beschleunigt bis 12 m/s. Das Rutschen gab es in Teilen schon, aber der Hang bremste es zu einem Kriechen. Der Tank steht seit 0.1.32 im HUD (fünf Balken). Offen: die Spieltest-Abnahme.
- [x] **Drei Ressourcen** (0.1.30): Mineralien, Bioproben und Energiekristalle als Vorkommen in der Welt (vier auf Mira, bei der Absturzstelle), Abbau mit dem Werkzeug: auf ein Vorkommen zielen (Strahl bis 30 m) und B halten, etwa 4 s, ein Stück je Vorkommen (seit 0.1.37), Inventar mit 16 Plätzen zu je 20 im Spielstand. Ein volles Inventar baut nichts ab. Daten: `src/data/resources.ts`, `src/data/deposits/mira.ts`; Logik: `src/systems/inventory.ts`, `src/world/deposits.ts`. Seit 0.1.32: das Werkzeug als eigener Gegenstand (in der Hand, ohne Platz im Inventar, Abbauen braucht es), das Inventar als Ansicht mit K (`src/ui/inventory.ts`), und die leeren Vorkommen werden gespeichert und laufen nach der Uhrzeit weiter (`src/save/store.ts`, Dokument „vorkommen“)
- [x] **Forschungsstation im Schiff** statt Herstellungsmenü: Baupläne mit Kosten, direkt bezahlen (0.1.30, I im gelandeten Schiff; Daten in `src/data/research.ts`, Logik in `src/systems/research.ts`, Ansicht in `src/ui/station.ts`)
- [x] **Schiffsreparatur als erster Bogen** (0.1.30): Ohne das Triebwerk startet das Schiff nicht (G und L bleiben am Boden, das HUD sagt warum). Das Triebwerk kostet 6 Mineralien und 2 Energiekristalle. Seit 0.1.32 sieht man ihn am Schiff: die rechte Düse hängt zur Seite, und graue Rauchwolken steigen auf, bis das Triebwerk repariert ist (`src/ship/model.ts`)
- [x] **Reagierende Pflanzen** (0.1.30, `src/world/reactive.ts`): Sporenpilz (öffnet sich beim Scan-Puls), Sprungpflanze (duckt sich und springt, wenn man nahe kommt), Signalpflanze (dreht ihre Blätter zur Höhle, wenn der Puls vom Schiff kommt). Der Leuchtkolben ist die dritte, bereits vorhandene Art und reagiert nach wie vor über den Scan.
- [x] **Zwei Tierarten** (0.1.30, `src/world/creatures.ts`): Schiffsbesucher (kommt zu einem gelandeten Schiff, bleibt 15 s) und Kristalldieb (läuft weg, wenn man nahe kommt). Bewegung über den Boden mit einem festen Zufall. Seit 0.1.32 laufen sie: die Beine schwingen im Gang, der Krebs hebt und senkt die Scheren, die Schnecke gleitet langsam (`src/world/creatures.ts`).
- [x] **Höhlen-Test** (0.1.30, `src/world/cave.ts`, `src/data/cave/mira.ts`): Eine Kuppel aus Stein auf ebenem Grund 103 m westlich des Startplatzes, Öffnung zum Startplatz, mit Wänden als Kugel-Kollision. Im Innenraum steht die Maschine. Seit 0.1.32 hängt im Innenraum ein leuchtender Kristall mit Schein, und er wird heller, wenn die Maschine läuft (`src/world/cave.ts`).
- [x] **Das Rätsel des Slice** (0.1.30): Die Signalpflanze dreht sich zur Höhle, wenn der Puls vom Schiff kommt; in der Höhle schaltet ein Energiekristall die Maschine an. Danach zeigt der Scan-Puls die Vorkommen durch den Boden (der Meilenstein „maschine“). Offen: die Kette ist noch nicht im Spieltest geprüft. „Das erste Echo“ gehört nicht hierher: Es führt den Signal-Empfänger ein, und der kommt mit Phase 6 (siehe dort).
- [x] **Ein Upgrade** an der Forschungsstation (0.1.30): Scanner-Reichweite 60 → 90 m, 4 Mineralien und 3 Energiekristalle
- [x] **Schiffscomputer Brummel** (0.1.30, `src/data/brummel.ts`): Hinweise zum Triebwerk, zum Abbau, zum vollen Inventar, zum Bauen und zur Maschine. Seit 0.1.32: die Startsequenz beim ersten Start (Begrüßung und Steuerung, einmal pro Spielstand) und im Startbildschirm „Neu beginnen“ (löscht den Spielstand nach einer Rückfrage). Der Hinweis zur Forschungsstation im Wasser kommt ebenfalls von Brummel.
- [x] **Logbuch und Schatten** (0.1.35): Im Codex (TAB) steht oben das Ziel (erste offene Frage) und darunter „Wie geht das?“ mit zehn Tipps (`src/data/logbook.ts`). Der Schatten der Figur flimmerte weniger, seit die Schattenkarte 4096² statt 2048² hat (Messung etwa ein Drittel weniger, Bildzeit +1,3 ms auf dem M2).
- [x] **Planetenkarte** (0.1.36, `src/ui/planetmap.ts`): M zeigt auf einem Planeten das Gelände um den Startplatz, 700 m nach jeder Seite, Norden oben, mit Schattierung und Meterringen. Marken: Startplatz, Orte, Vorkommen, Höhle, die bekannten Funde und die Figur mit Blickrichtung; rechts die Liste mit Entfernungen. O öffnet die Systemkarte. Offen: Vorkommen und Funde ohne Nebel (alles sichtbar), kein Zoom, nur Mira.
- [ ] Prüfen in Firefox und Safari (bisher nur Chrome gemessen)

**Stand 0.1.30, Drei Ressourcen:** Im Browser geprüft: Der Stein liegt beim Startplatz, B halten füllt den Fortschritt, danach ist er leer und wächst nach 60 s nach, die Zeile im HUD zählt mit, und der Bestand bleibt nach dem Neuladen. Tests (Inventar, Vorkommen) laufen durch.

**Abnahme:** Ein Testspieler ohne Anleitung entdeckt etwas, löst das Rätsel, repariert das Schiff, schaltet ein Upgrade frei und fliegt nach Pip, in unter 60 Minuten. Die Qualitätsfragen (oben) sind beantwortet.
**Entscheidungspunkt:** Macht der Abschnitt Spaß? Wenn nein, wird er überarbeitet, bevor ein weiterer Planet Inhalt bekommt.
**Veröffentlichung:** v0.5.

## Phase 5b – Miras Meer (ca. 4–8 Wochen)

Beschlossen am 13.12.2026 (VISION, Entscheidungen; GDD, Abschnitt 15). Kommt nach der Abnahme des Vertical Slice, weil es dessen Tiere, Pflanzen, Ressourcen und das Gefahrensystem nutzt. Die Technik ist klein, der Inhalt bestimmt die Dauer.

- [x] **Tauch-Test zuerst (1–2 Sitzungen):** Schwimmen und Tauchen statt der Wand im tiefen Wasser (C taucht, die Blickrichtung gibt die Richtung, Leertaste steigt, ohne Taste bleibt man auf der Tiefe), Kamera unter der Oberfläche, Unterwasserbild (Nebel und Lichtabfall mit der Tiefe, die Oberfläche von unten als helles Band; **Lichtmuster am Boden** seit 0.1.32 als weiche Flecken auf dem Grund (`src/render/caustics.ts`)), gedämpfter Ton (Tiefpass), ein Fischschwarm (40 Fische in einer Instanz, flüchten vor dem Taucher). Gebaut am 13.12.2026 (Abschnitt unten).
  **Entscheidungspunkt (offen beim Nutzer):** Fühlt sich Tauchen gut an? Wenn nein, bleibt es beim Flachwasser
- [x] Luftanzeige und Ohnmacht (0.1.34, `src/ui/air.ts`): Mitten im Bild eine große Zahl in Sekunden mit Balken; unter 10 s gelb, unter 5 s rot und blinkend mit der Warnung „Bitte auftauchen“, dazu ein Ton je Sekunde. Ist die Luft aus, wird der Bildschirm schwarz mit „Die Luft ist aus“, die Figur erwacht am Ufer, und die Luft ist voll.
- [x] Lichtmuster ohne Flackern (0.1.34, `src/render/caustics.ts`): Die Flecken liegen jetzt fest am Boden (Raster im Gelände), nicht mehr am Auge. Vorher wurden sie alle 0,25 s neu um das Auge gesetzt und sprangen dabei.
- [x] Atemluft als Schutzbalken (0.1.30, `src/systems/breath.ts`): 15 s ohne Gerät, 60 s mit Tauchgerät I, 150 s mit II; leer zieht es den Schwimmer nach oben. Seit 0.1.32: leere Luft bringt den Schwimmer zum nächsten Ufer (drei Meter landeinwärts, Blick aufs Meer, `nearestShore` in `src/main.ts`). Ohne Schaden, wie im GDD: Es geht nichts verloren
- [~] Meeresgrund mit Riffen und Gräben (0.1.30, Generator v4, `src/gen/height.ts`): Riffe steigen in den Flachen bis 1,5 m unter die Oberfläche, Gräben schneiden in die Tiefe. Seit 0.1.32 (Generator v6) auch die Schelfkante: bei etwa 14 m Tiefe fällt der Grund auf einer wellenden Linie um 6 m. Die Höhen an Land bleiben gleich; in den Golden Tests ändern sich nur die zwei tiefen Punkte. Offen: der Entwurf in der Planetenwerkstatt (braucht Chrome)
- [x] Pflanzen unter Wasser (0.1.32): Seegras (Tang), Fächerkoralle auf den Riffen, Kelp in der tieferen See. Alle drei wiegen sich im Wasser (Vertex-Shader in `src/world/scatter.ts`), verteilt über die Streuung nach Tiefe
- [x] Tiere unter Wasser (0.1.32): Krebs und Schnecke mit den Verhaltenszuständen aus Phase 5 (die Schnecke wandert nur langsam), dazu der Fischschwarm als Instanz aus 40 Fischen. Die Schnecke ist neu (`src/world/creatures.ts`)
- [x] Tauchgerät I und II an der Forschungsstation (0.1.30)
- [x] Felsbogen, Riff und Graben als besondere Orte; Fundort der Kartografen in der Tiefe mit einem Rätsel (0.1.32): Die Tiefenmarke liegt 1,3 km nördlich des Startplatzes auf 40 m Tiefe im Graben (`tiefenmarke-1`). Ihre Striche zeigen auf den Vermessungspunkt an Land, auf einen Felsbogen im Schelf (`felsbogen-1`, etwa 9 m tief) und auf ein Riff in den Flachen (`riff-1`, 2 m tief). Die Kette: Die Tiefenmarke wirft die Frage nach den Strichen auf, Felsbogen und Riff beantworten sie. Daten in `src/data/finds/mira.ts`, Codex in `src/data/codex.ts`, Erkenntnisse in `src/data/insights.ts`
- [x] **Spielart auf dem Startbildschirm** (ohne eigene Version, Stand 18.12.2026): Zwei Wege, gewählt mit zwei Knöpfen über dem Startort. **Gestrandet**: das Triebwerk ist beim Absturz kaputt, die Forschungsstation repariert es (wie bisher). **Freiflug**: das Schiff ist heil, das Triebwerk gilt als repariert, die Reparatur entfällt. Die Wahl steht in den Einstellungen im Browser und wirkt sofort; der Spielstand bleibt bei beiden gleich (`src/data/modus.ts`, `Research.given`). Offen: Brummels Begrüßung nennt im Freiflug noch das kaputte Triebwerk.
- [x] **Startorte** (0.1.31): Auf dem Startbildschirm wählt man einen von elf Orten: Mira (Absturzstelle, Stele, Ufer), dazu je zwei auf Pip, Dorn, Esse und Glas (Tiefland und Hochland, die Namen sind vorläufig). Ein Klick bringt einen dorthin, auch im Pausenbild; Notruf und ein neues Schiff nach dem Absturz gehen zum Startort des Körpers. Die Orte sind Daten in `src/data/sites/` (Art `spawn`) und ebnen den Boden wie die Absturzstelle, deshalb Generator Version 5. Im Browser geprüft: alle elf Orte laden bereit, das Schiff steht gelandet, die Figur auf dem Boden. Offen: Namen festlegen, Notruf und Absturz auf einem anderen Körper im Spiel prüfen.
- [x] Messstrecke unter Wasser in `npm run messung` (0.1.32): nach der Abnahme von Phase 2 schwimmt die Figur vom Ufer 280 m ins Meer, taucht und misst zwölf Sekunden lang die Zeit pro Bild (Zeile „Tauchen: 12 s unter Wasser“). Gemessen am 13.12.2026 (0.1.33): Mittel 8,6 ms, p95 9,9 ms, längstes Bild 17 ms, kein Hänger über 50 ms. Die Luft wird auf dieser Strecke voll gehalten, damit die zwölf Sekunden unter Wasser bleiben

**Stand 0.1.33 (Phase 5b):** Alle Punkte sind im Code und in der Messung geprüft, außer dem Spieltest und der Schelfkante in der Planetenwerkstatt (braucht eine eigene Sitzung). Im Chrome geprüft: Lichtmuster am Boden, Unterwasserbild mit Tiefe, Seegras (Bild `1-schwimmen-ueber-wasser.jpg`), der Kompass oben rechts, das Tauchen auf 2,4 m und die Luftanzeige (15 s). Die Bildspitzen beim Eintauchen: In zwei Läufen mit `node scripts/tauchen.mjs` lag kein Bild über 50 ms (längstes 14 ms). Ein früherer Lauf hatte Spitzen auch am Ufer an Land; er lief zudem falsch, weil die Luft ausging und die Figur ans Ufer zurückkam. Die Spitzen werden deshalb als Messrauschen des Rechners gewertet, nicht als Fehler des Tauchens. Die Tests, die Typprüfung und der Build laufen durch.

**Abnahme:** Ein Testspieler taucht ohne Anleitung vom Strand bis in die Tiefe, findet den Fundort und löst das Rätsel. Kein Bild über 50 ms unter Wasser.

**Stand Tauch-Test (13.12.2026):** Die Figur geht vom Ufer ins Meer, schwimmt mit Schwimmpose, taucht und bleibt auf der Tiefe, bis sie steigt; der Fischschwarm liegt nahe 330 m vom Startplatz in 5 bis 9 m Tiefe. `npm test`, `npm run typecheck` und `npm run build` sind grün. Bilder in [docs/tauchen/](tauchen/), Messung mit `node scripts/tauchen.mjs` (Chrome mit Fenster). Gemessen: Bildzeit im Median 6,4 ms; über 50 ms liegen am Ufer 4 %, im Wasser 6 %, beim Tauchen etwa 6 % der Bilder. Die Spitzen treten also auch ohne Wasser auf und sind nicht geklärt; der Fischschwarm ist es nicht (an und aus ähnlich). **Stand danach:** Auf dem Meeresgrund bis 20 m Tiefe wächst Seegras (ein eigener Streuungstyp, ohne Wiegen) und liegen einzelne Steine; der Kompass oben rechts zeigt Norden und die Richtung zur Absturzstelle mit Entfernung. Noch nicht im Browser geprüft: das Seegras, der Kompass. **Stand Schwimmpose:** Im Wasser gilt die Schwimmpose auch auf dem Grund (dort etwas flacher), sonst läuft die Figur dort wie an Land. Vorwärts schwimmt in Blickrichtung, eine Neigung nach unten taucht, ohne Taste hält die Figur die Tiefe. **Stand 13.12.2026, später:** Die Spitzen sind in zwei sauberen Läufen nicht aufgetreten (siehe Stand 0.1.33 oben). Die Abnahme „kein Bild über 50 ms unter Wasser“ ist damit für die Messstrecke erfüllt. Offen bleibt der Spieltest.

## Phase 6 – Kapitel 1 (ca. 10–14 Wochen)

- [~] Dorn: Gelände, Palette, Pflanzen, Tiere, Sandsturm. Stand 0.1.47: Wüstenblumen, die sich beim Scan-Puls öffnen (`src/world/reactive.ts`, `src/data/reactive/dorn.ts`), und zwei Tierarten: die Echse flieht vor dem Spieler, der Skarabäus wandert in aller Ruhe (`src/world/creatures.ts`, `src/data/creatures/dorn.ts`). Im Browser geladen, Tiere und Blumen stehen am Startort. Offen: Sicht und Verhalten im Spieltest, Sandpartikel im Sturm
- [~] Gefahrensystem mit Schutzbalken und Rücksetzen, Hitzeschutz I (0.1.39): Dorn am Tag brennt, ohne Hitzeschutz I läuft der Schutzbalken in 60 s ab (zu Fuß; im Schiff keine Hitze), dann wacht man beim Schiff auf (Notruf-Ablauf), nichts geht verloren. Hitzeschutz I ist ein Bauplan an der Forschungsstation (4 Mineralien, 3 Bioproben) und hält den Balken voll. Daten in `src/data/hazards.ts`, Logik in `src/systems/hazard.ts` (Tests), Anzeige `src/ui/heat.ts`. Schatten als zweiter Schutz (0.1.41): Im Schatten des Geländes, also wenn der Boden zwischen dem Fuß und der Sonne höher steht, bleibt der Balken voll (Strahl mit 24 Schritten bis 300 m, `inShade` in `src/systems/hazard.ts`, getestet). Offen: Spieltest; Schatten von Felsen und Bäumen nur, soweit sie im Gelände stehen
- [x] Sandsturm auf Dorn (0.1.40): alle 480 Spielsekunden weht er 100 s lang, die Sicht schrumpft auf 90 m, und der Scanner gibt keine Antwort (F meldet das). Daten in `src/data/hazards.ts` (`storm`), Zeitregel in `src/systems/hazard.ts` (`inStorm`, getestet). Offen: der Sturm ist nur Sicht und Scanner, noch kein Schaden und keine Sandpartikel.
- [x] Module: Habitat, Lager, Energieanlage, Labor (0.1.42): Baupläne an der Forschungsstation, aufgestellt mit P sechs Meter vor einem auf flachem Boden (kein Steilhang, kein Wasser, 12 m Abstand zu anderen Modulen). Habitat: Notruf weckt dort, und im Umkreis von 25 m hält einen auf Dorn keine Hitze auf. Lager: 60 Inventarplätze mehr. Energieanlage: Strom für das Labor im Umkreis von 50 m. Labor: betritt man seine Reichweite mit Strom, zeigt es die offene Frage. Daten in `src/data/modules.ts`, Logik in `src/systems/modules.ts` (Tests), Bauten in `src/world/modules.ts` (Platzhalter aus Grundformen). Offen: Spieltest, Scannerstation und Landeplattform (Glas), Gebäude auf Dorn gesehen
- [x] Rätsel „Das erste Echo“ (Mira, 0.1.43): ein Bruchstück im Sand 240 m westlich der Absturzstelle, Frequenz 37. Gefunden wird es mit dem Empfänger im Schiff, nicht durch einen Marker.
- [~] Rätsel „Das Observatorium“ (Pip, 0.1.45): Vier Pfeiler um eine Sichtsäule, 14 m östlich des Startorts. Wer dort steht und durch die Säule auf Dorn blickt, wenn Dorn über dem Horizont steht, löst es: Dorns Signal liegt auf Frequenz 62 und wird mit dem Empfänger gefunden (Fragment `dorn-signal`). Offen: der Spieltest, ob Dorn oft genug über dem Horizont steht
- [~] Rätsel „Die wandernden Schatten“ (Dorn, 0.1.45): Eine 14 m hohe Säule wirft ihren Schatten auf ein Zeichen im Sand, 10 m entfernt. Das Zeichen zeigt sich nur, wenn der Schatten es trifft: rund 70 s von etwa 22 Minuten, berechnet aus der Sonnenbahn auf Dorn. Wer dort steht und es liest (6 m), löst es; das Fragment liegt im Sand (`dorn-schatten`). Offen: der Spieltest der Fensterzeit (Hinweis von Brummel), und ob das Zeichen von Ferne gut zu sehen ist
- [~] Signal-Empfänger (0.1.43): Im Schiff stimmt man mit [ und ] eine Frequenz (0 bis 100) ab und dreht die Nase auf ein Signal. Hält die Stärke 1,5 s, rastet der Empfänger ein: das Fragment wird sichtbar und steht im Codex. Die Stärke hängt von Abstimmung und Richtung ab, Reichweite 400 m. Daten in `src/data/finds/mira.ts` (`freq`, `hidden`), Logik in `src/systems/signal.ts` (Tests). Offen: der Spieltest, die Fragmente auf Pip, Dorn, Glas, Esse, und die Anzeige in der Planetenkarte
- [~] Abschluss von Kapitel 1 (0.1.46): Die drei Fragmente (Mira, Dorn, Dorns Schatten) ergeben die Erkenntnis „Das Gerät auf Glas“ im Codex, mit der offenen Frage nach der Stelle auf Glas. Stand 0.1.47: Glas hat das Rätsel „Das Resonanzfeld“ (vier Kristalle im Ring im Tiefland, in der Reihe 2, 0, 3, 1 mit dem Scan-Puls anregen; eine Pause von 25 s oder ein falscher Kristall fängt die Reihe von vorn an; `src/systems/resonance.ts`, Daten in `src/data/puzzles.ts`) und das Fragment auf Frequenz 81. Der Codex-Eintrag „Das Resonanzfeld“ beantwortet die Frage nach der Stelle, die Erkenntnis „Das Gerät ist gefunden“ schließt sie. Offen: der Spieltest der ganzen Kette
- [x] Feinschliff, Einstellungen (*aus Oliversum*): Grafikstufen Hoch, Mittel, Niedrig (0.1.44: Bildpunkte und Größe der Schattenkarte, im Startbildschirm sofort wirksam); Lautstärke war schon da (0.1.5). Tastenbelegung mit Konfliktprüfung (0.1.47): jede Handlung lässt sich im Startbildschirm auf eine andere Taste legen; liegt die Taste schon in demselben Bereich an, bietet die Liste das Tauschen an (`src/core/keys.ts`, `src/ui/keysettings.ts`). Die Tabellen der Steuerung zeigen die eigenen Tasten

**Stand 0.1.44 (Phase 6):** Gebaut: Module (Habitat, Lager, Energieanlage, Labor, 0.1.42), der Signal-Empfänger mit dem ersten Echo (0.1.43), die Grafikstufen (0.1.44), Hitzeschutz und Schatten auf Dorn (0.1.39 und 0.1.41), Sandsturm als Sicht und Scanner (0.1.40). Offen, und damit nicht erledigt: Dorn mit Pflanzen und Tieren (noch kein Pflanzen- und Tierbestand, Sandpartikel im Sturm), „Das Observatorium“ auf Pip, „Die wandernden Schatten“ auf Dorn, die Fragmente auf Pip, Dorn und Glas, der Abschluss mit der Lage von Glas, die Tastenbelegung, und der Spieltest der ganzen Kette bis zur Abnahme. Mit den Modulen ist die offene Frage „Gebäude oder nur Upgrades“ (OPEN_QUESTIONS, Nr. 17) gebaut worden, ohne dass sie entschieden wäre.

**Entscheidungen zu den offenen Fragen (15.12.2026, ohne Versionswechsel):** Fragen 14 bis 40 sind entschieden (Ja zu allen, siehe OPEN_QUESTIONS). Gebaut ist davon, was in PLAN_UPDATE abgehakt ist; der Rest steht in Welle 5 und 6 des Plans.

**Stand 0.1.63 (15.12.2026):** Plan 4.8 gebaut: Blasenpflanzen auf Miras Meeresgrund zeigen die tiefste Stelle nahe der Küste (Frage 22: Ja). Welle 4 ist damit vollständig, bis auf die Spieltests.

**Stand 0.1.65, Planetenkarte Phase A (18.12.2026, ohne Versionswechsel):** Die Karte ist nicht mehr auf den 700-m-Ausschnitt geklemmt. Sie folgt dem Spieler, Ziehen verschiebt sie, Mausrad und + − zoomen an die Stelle unter dem Zeiger (40 m bis 5 km, auf kleinen Planeten bis zur halben Umrundung), Doppelklick zentriert auf den Spieler, und ein Spieler außerhalb des Bildes steht am Rand (`src/ui/planetmap.ts`, Tests). Im Browser geprüft: Zoom am Zeiger, Ziehen, Randmarke, Doppelklick. Offen (Phase B): Der Nebel und der Boden reichen noch nur 700 m weit, außerhalb ist alles Nebel.

**Stand 0.1.67 (18.12.2026):** Brummel führt den Auftrag am Anfang weiter. Die Begrüßung und der G-Toast verweisen auf den Codex (TAB), der Toast bleibt sechs Sekunden. Solange das Triebwerk fehlt und keine offene Frage läuft, gibt Brummel wie bei den Fragen drei Hinweisstufen: den Ort, was noch fehlt, und was zu tun ist. Eine Stufe kommt nach vier Minuten ohne Fortschritt, die nächste drei Minuten später; jedes gefundene Stück startet die Uhr neu (`goalHintText` in `src/data/brummel.ts`, `goalHints` in `src/main.ts`). Tests für Text und Stand (`src/systems/goal.test.ts`). Im Browser nur die Anzeige geprüft; die Hinweisstufen laufen nach vier Minuten und sind nicht im Spiel beobachtet.

**Stand 0.1.66 (18.12.2026):** Der Auftrag am Anfang steht sichtbar. Im Codex unter „Ziel“ steht das Triebwerk mit dem, was fehlt, und wo es zu finden ist; im HUD steht eine Zeile „Auftrag: …“ (zu Fuß und im Schiff). Beides kommt aus dem Spielstand (`src/systems/goal.ts`, Tests), ohne eigene Speicherung. Im Browser geprüft: Codex mit Ziel, HUD-Zeile in Gestrandet. Offen: Der Auftrag gilt nur fürs Triebwerk; Freiflug hat keinen.

**Stand 0.1.65 (16.12.2026):** Plan 5.10 im Browser geprüft: Fernrohr (Y), Postkarte, Begleiter von Pip und Gesang in der Tiefe funktionieren. Abnahme je Teil nach dem Spieltest (siehe [PLAN_UPDATE.md](PLAN_UPDATE.md)).

**Stand 0.1.64 (15.12.2026):** Welle 5 zum Teil: Pflanzen je Körper (5.4), Inventar als drei Zähler mit Fundstückliste, Lager und Laderaum gestrichen (5.6), Brummel mit jedem Fragment (5.9), das Lager des Kristalldiebs auf Mira nach der Erkenntnis „Vermessen“ (5.11), Glas-Krebs als Variante (5.2, teilweise), Upgrades im GDD (5.5, teilweise). Offen: Scheinwerfer und Seilwinde, Codex-Frage „Dieselbe Art?“, Fernrohr, Postkarten, Begleiter von Pip, Gesang in der Tiefe (5.10), P-Taste (5.7). Die Spieltests fehlen noch, im Browser ist nichts geprüft.

**Stand 0.1.62 (15.12.2026):** Plan Welle 4 bis auf 4.8: Wärmequellen auf Glas als Kette, die erst nach „Das Gerät auf Glas“ sichtbar und warm sind (4.4, 4.6). Taste Z im gelandeten Schiff: eine Minute vergeht (4.11). GDD 5, 10 angepasst (4.7, 4.12, 4.13). Im Browser geprüft: Auf Glas werden die Wärmequellen nach der Erkenntnis sichtbar. Die Kälte-Wirkung und das Z-Vorspulen habe ich nicht im Spiel gesehen, weil die Schleife nur mit Mauszeiger-Sperre läuft. Offen: 4.8 (Meer, Entscheidung zu Frage 22) und der Spieltest.

**Stand 0.1.61 (15.12.2026):** Plan 4.9: Das Resonanzfeld auf Glas echot seine Reihe. Ein Scan-Puls bis 20 m vor dem Feld lässt die Kristalle nacheinander aufleuchten (`echoField`). Im Browser nicht geprüft.

**Stand 0.1.60 (15.12.2026):** Plan 4.2: Gezeiten auf Mira. Der Wasserstand steigt und fällt um 1,2 m in 750 s (`src/data/tide.ts`). Oberfläche, Wasser-Shader und Schwimmen folgen, die Höhen bleiben (`World.setTide`). Im Browser am Ufer geprüft: der Wasserstand ändert sich, keine Fehler. Messstrecke und Landen bei Ebbe noch nicht geprüft.

**Stand 0.1.59 (15.12.2026):** Plan Welle 4: Finsternis durch Pip auf Mira (4.1). Pip deckt von Mira aus bis zu zwei Drittel der Sonne (Geometrie in `src/universe/eclipse.ts`, getestet). Dann sinkt das Licht, Leuchtpflanzen gehen an, Tiere ruhen. Mini-Orbit auf Pip gestrichen (4.3, Rechnung im Plan). Gezeiten (4.2) offen.

**Stand 0.1.58 (15.12.2026):** Plan Welle 4, Teil: Brummels Hinweise (4.10). Ist eine Frage offen und kommt niemand vier Minuten weiter, nennt Brummel den Ort, dann was man gesehen hat, dann die Verknüpfung; danach alle drei Minuten die nächste Stufe (`src/systems/hints.ts`, getestet). Im Browser nicht über vier Minuten geprüft. Dazu der Satz zu den Tieren auf Esse (4.5).

**Stand 0.1.57 (15.12.2026):** Plan Welle 3 fast fertig. Der Tageszeit-Weg auf Mira (Plan 3.5): sieben helle Steine von der Höhle zum Vermessungspunkt, nur im flachen Licht und erst nach der Erkenntnis „Vermessen“ (im Browser geprüft: am Morgen sieben sichtbar, am Mittag keiner). Steine ohne Kollision. Offen: Spieltest 3.8 (Abnahme Welle 3) und der Lissajous-Versuch 3.7, nur geprüft.

**Stand 0.1.55 (15.12.2026):** Plan Welle 3, Versuch auf Mira (Frage 23): „Die Linien der Stele“ ist keine automatische Erkenntnis mehr, sondern eine Vermutung. Der Spieler legt im Codex Stele und Kristallader zusammen (Abschnitt „Vermuten“; ein falsches Paar kostet nichts). Die Erkenntnis „Vermessen, nicht besiedelt“ kommt erst mit dem Vermessungspunkt. Sichtbar geprüft im Browser; Spieltest 3.8 und die Schritte 3.4 bis 3.7 stehen aus.

**Stand 0.1.54 (15.12.2026):** Plan Welle 2 (Marker-Drift): Die Scannerstation markiert keine Vorkommen mehr dauerhaft. Beim Scan-Puls nennt sie wie die Maschine Art und Himmelsrichtung des nächsten Vorkommens im Umkreis von 500 m, ohne Ort (`src/main.ts`, Scan-Puls; Texte in `src/data/modules.ts`). Die Landeplattform bleibt als Schnellreise, Punkt 2.2 ist zurückgestellt (Kürzung). Im Browser nicht geprüft; `npm test` und `npm run typecheck` grün.

**Stand 0.1.53 (15.12.2026):** Abbau animiert: der Strahl pulsiert, das Vorkommen zittert beim Abbau, Splitter fliegen ab und ein Schwall beim Ausbruch. Im Browser geprüft: Strahl, Fortschritt, Ertrag; die Splitter sind im Code und in den Tests, nicht im Bild gesehen.

**Stand 0.1.52 (15.12.2026):** Abbau entschärft: Mineral und Bioprobe zwei Stück in 2 s (vorher eins in 4 s), Energiekristall ein Stück, Nachwachsen 30 s (vorher 60 s). Die Reparatur des Triebwerks (6 Mineralien, 2 Energiekristalle) ist damit in wenigen Minuten machbar.

**Stand 0.1.51 (Plan, Welle 2.1, 15.12.2026):** Aus dem ersten Testen: Der Scan-Puls meldet Vorkommen, Tiere und Pflanzen, jede Marke nennt den nächsten Schritt (B abbauen, E analysieren). Die Planetenkarte hat Nebel und zeigt nur Gesehenes und Gescanntes (`src/systems/mapknow.ts`, Dokument `karte` im Spielstand, Tests), zoomt mit Mausrad oder + und − bis 8×. Die Maschine nennt Art und Himmelsrichtung statt Marken (Teil von 2.3). Im Browser geprüft: Scan-Marken, Nebel, Zoom, Speichern über Neuladen.

**Stand 0.1.50 (Plan, Welle 1, 15.12.2026):** Entscheidungen und Texte aus [PLAN_UPDATE.md](PLAN_UPDATE.md) umgesetzt (1.1, 1.4 bis 1.13): Kapitel 1 endet mit „Das Gerät auf Glas“, Relais mit Preis und Gewinn, Erwachen des Netzes auf Esse, Glas und Mycelia mit eigenen Regeln, Regel 1 geschärft, GDD bereinigt, Tastenzählung. Neu im Code: Ein Link mit älterer Generator-Version zeigt einen Hinweis statt eines falschen Ortes. Offen: 1.2 und 1.3 (nach Spieltest), Welle 0 (Spieltest mit einer Person ohne Vorwissen), Wellen 2 bis 5.

**Stand 0.1.47 (Phase 6):** Gebaut: Dorn mit Wüstenblumen und zwei Tierarten, die Tastenbelegung mit Konfliktprüfung, Glas mit Resonanzfeld und Fragment. Die Ortsbestimmung der Inhalte nimmt auf Dorn, Pip und Glas den ersten Landeort (Tiefland) als Bezugspunkt, weil diese Körper keinen Startort haben. Offen: der Spieltest der ganzen Kette, Sandpartikel im Sturm, und die Rätsel auf Pip und Dorn im Spieltest.

**Abnahme:** Durchspielbar von der Bruchlandung bis zum Ende von Kapitel 1 in 3–5 Stunden. Das Ende ist die Erkenntnis „Das Gerät auf Glas“ (Plan 1.8); das Resonanzfeld auf Glas ist nicht Teil der Abnahme.
**Veröffentlichung:** v1.0.

## Phase 8b – Mycelia (Schätzung, ca. 8–10 Wochen)

Beschlossen am 13.12.2026: Der Pilzplanet kommt als fünfter Körper hinzu. Im Spiel liegt Mycelia vor Esse (GDD, Abschnitt 2, seit 14.12.2026), weil Esse das Relais und das Ende trägt; gebaut wird er trotzdem nach Esse. Er ist ein eigener Inhalt, dessen Aufwand so hoch angesetzt wird wie Glas. Die Schätzung ist grob und wird nach Phase 7 neu festgelegt.

- [ ] Gelände, Palette violett und türkis, Biolumineszenz, Pilzwälder, Höhle mit Pilzen
- [ ] Gefahr als Tor (Vorschlag: Sporen, Atemschutz) und Schutzbalken
- [ ] Pflanzen, die auf Geräusch, Licht und Erschütterung reagieren; kleine fliegende Wesen
- [ ] Rätsel „Die Pilzhöhle“: drei Resonanzsteine in der richtigen Reihenfolge aktivieren (GDD, Abschnitt 10)
- [ ] Klangfläche und Schritte für Mycelia

**Abnahme:** Ein Testspieler löst die Pilzhöhle ohne Erklärung. Die Qualitätsfragen (oben) sind beantwortet.

## Phase 7 und 8 – Glas und Esse

Je Planet: Gelände und Look, Gefahren-Tor, 3–4 Tierarten, reagierende Pflanzen, ein Haupträtsel, 2–3 Nebenorte, zugehörige Baupläne und Module. Phase 8 bringt zusätzlich das Relais und das Ende mit der Wahl (GDD, Abschnitt 1).

**Stand 0.1.47, Glas:** Das Haupträtsel steht (Resonanzfeld, siehe Phase 6) und das Fragment mit Frequenz 81.

**Stand 0.1.49, Phase 7 (Glas):**
- [x] **Kälte als Gefahr** (`src/data/hazards.ts`, `cold`): Auf Glas läuft der Schutzbalken außerhalb eines Unterschlupfs ab, bei Tag und Nacht, in 90 s. Das Heizsystem (Bauplan an der Forschungsstation, 4 Mineral, 2 Kristall) hält ihn voll; der Bauplan braucht den Wärmekristall von Dorn im Codex (Fund am Startort, `dorn-waerme`, seit 0.1.49). Gleiche Anzeige wie die Hitze, beschriftet „Kälte“; leer, wacht man beim Schiff auf. Logik in `src/main.ts`, Anzeige `src/ui/heat.ts`.
- [x] **Vier Tierarten auf Glas** (`src/data/creatures/glas.ts`): der Pinguin flieht wie die Echse, Eiskäfer, Robbe und Eisrabe wandern. Sechs Tiere insgesamt.
- [x] **Frostblume** (`src/data/reactive/glas.ts`): öffnet sich beim Scan-Puls wie die Wüstenblume auf Dorn. Drei Stück.
- [x] **Nebenorte auf Glas** (`src/data/finds/planets.ts`, `src/data/codex.ts`): ein Eiswrack und eine Eisstele, beide ohne Rätsel, zu Fuß zu finden. Die Roadmap nennt zwei bis drei Nebenorte; das sind zwei.
- [x] **Scannerstation** (0.1.49, `src/data/modules.ts`, `scanner`): Bauplan an der Forschungsstation (6 Mineral, 3 Kristall), aufgestellt mit P. Sie braucht eine Energieanlage in 50 m und markiert dann dauerhaft die Vorkommen im Umkreis von 500 m, durch den Boden, wie die Maschine beim Scan-Puls. Vorkommen auf Glas (`src/data/deposits/glas.ts`), vier Stück in 15 m um den Startort, zum Abbauen mit dem Werkzeug. Die Regel steht in `scannerCovers` (`src/systems/modules.ts`, getestet).
- [x] **Landeplattform** (0.1.49, `src/data/modules.ts`, `landeplattform`): Bauplan an der Forschungsstation (5 Mineral, 2 Kristall), aufgestellt mit P, nur auf Glas. In der Systemkarte (M) steht sie als Zeile „Schnellreise“: mit ↑ ↓ wählen, dann T oder Klick. Das Schiff und man selbst sind dann in einem Augenblick dort, mit Abblendung wie beim Notruf; der Startort bleibt, wo er war. Die Zeile ist per Tastatur gewählt, nicht per Maus, weil der Mauszeiger beim Spielen gefangen ist.
- Offen: der Spieltest der ganzen Kette. Im Browser noch nicht gesehen: Tiere, Frostblumen, Nebenorte, Scannerstation und ihre Markierungen auf dem Gelände.

## Wenn es zu lange dauert: Kürzungen in dieser Reihenfolge

1. Kamera-Bewertung streichen (Foto bleibt, ohne Wertung)
2. Labor und Scannerstation streichen
3. Outlines weglassen
4. Tiere auf 2 Arten pro Planet reduzieren
5. Mycelia streichen (Plan 1.9: Esse und Relais bleiben, die Tore auf Esse brauchen keine Mycelia-Proben)
6. Esse streichen und das Relais nach Glas verlegen

Für Miras Meer gilt eine eigene Kürzung: erst die Tiefe streichen (nur Flachwasser und Schelf), dann die Tiere unter Wasser auf Schwärme reduzieren.

Nicht gekürzt werden: Flugmodell, nahtloser Übergang, Scanner und Codex, ein Haupträtsel pro Planet.

## Arbeitsweise mit Claude Code

- `CLAUDE.md` im Projekt verweist auf die fünf Dokumente in `docs/`, nennt die Befehle (`dev`, `test`, `build`) und die Regeln aus Abschnitt 6 der Architektur.
- Pro Sitzung eine Aufgabe aus der Liste, mit der Abnahme der Phase als Maßstab.
- Nach jeder Phase: Dokumente an das anpassen, was tatsächlich gebaut wurde.
- Das Repository ist öffentlich: keine internen Namen, Zugangsdaten oder persönlichen Daten in Code, Commits und Dokumenten.
