# Roadmap

Stand: 2026-12-06 · gehört zu [VISION.md](VISION.md), [GDD.md](GDD.md), [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md)

## Grundlage der Planung

- Zeitbudget: **bis 5 Stunden pro Woche**, Umsetzung mit Claude Code.
- Die Wochenangaben sind grobe Schätzungen, keine Zusagen. Sie setzen voraus, dass der Umfang aus dem GDD nicht wächst.
- Jede Phase endet mit etwas, das man starten und ausprobieren kann.
- Jede Aufgabe ist so geschnitten, dass sie in ein bis zwei Sitzungen passt.

## Überblick

| Phase | Ergebnis | Dauer ca. | Veröffentlichung |
| --- | --- | --- | --- |
| 0 | Projektgerüst, grauer Kugelplanet, zu Fuß | 6 Wochen | |
| 1 | Schiff: Starten, Fliegen, Landen | 8 Wochen | |
| 2 | Weltraum, Mond Pip, nahtloser Übergang | 8 Wochen | **Flug-Demo** (nach ca. 5 Monaten) |
| 3 | Mira sieht nach Spiel aus: Toon-Look, Biome, Pflanzen, Tag/Nacht, Ton | 10 Wochen | |
| 4 | Scanner, Analyse, Kamera, Codex, Speichern | 8 Wochen | |
| 5 | Ressourcen, Inventar, Baupläne, Schiffsreparatur, erste Tiere | 10 Wochen | **v0.5: „Gestrandet auf Mira“** (nach ca. 12 Monaten) |
| 6 | Dorn, Gefahren-Tore, Module, Rätsel auf Mira/Pip/Dorn, Signal-Empfänger | 14 Wochen | **v1.0: Kapitel 1** (nach ca. 15–16 Monaten) |
| 7 | Glas mit Resonanz-Rätsel | 10 Wochen | v1.1 |
| 8 | Esse, Relais, Ende der Geschichte | 10 Wochen | **v1.2: Geschichte abgeschlossen** (nach ca. 20–24 Monaten) |
| 9 | Laravel-Backend: Bojen, geteilte Entdeckungen, Cloud-Spielstand | offen | v2 |
| 10 | Sprungtor: prozedurale Systeme | offen | v2+ |

**Wichtig:** Vier Planeten bei 5 Stunden pro Woche bedeuten rund zwei Jahre bis zum Ende der Geschichte. Deshalb ist v1.0 als abgeschlossenes Kapitel 1 mit Mira, Pip und Dorn geplant. Glas und Esse folgen als Erweiterungen.

## Phase 0 – Fundament (ca. 6 Wochen)

Ziel: Auf einer grauen Kugel herumlaufen.

- [ ] Vite + TypeScript + Three.js, Vitest, Ordnerstruktur aus der Architektur
- [ ] Hauptschleife, Eingabe mit Pointer Lock, Pause über `pointerlockchange`
- [ ] `gen/`: Hash, Rauschen, Höhenfunktion für einen Testplaneten, erste Golden Tests
- [ ] Würfelkugel mit Quadtree und Skirts, zunächst ohne Worker
- [ ] Chunk-Erzeugung in Web Worker verlagern
- [ ] Kamerarelatives Rendern
- [ ] First-Person-Bewegung mit Schwerkraft zum Mittelpunkt
- [ ] Debug-Panel: FPS, Chunk-Anzahl, Position, einstellbare Werte

**Abnahme:** Man läuft fünf Minuten in beliebige Richtung über einen Planeten mit 5 km Radius, ohne Zittern, ohne Löcher im Boden, mit 60 FPS auf dem M2.

## Phase 1 – Das Schiff (ca. 8 Wochen)

Ziel: Fliegen macht Spaß.

- [ ] Platzhalter-Schiffsmodell aus Grundformen, Ein- und Aussteigen
- [ ] Schwebemodus und Landen/Starten mit G, Landeprüfung über vier Punkte
- [ ] Flugmodus mit Trägheit, Boost, Stabilisierung
- [ ] Third-Person-Kamera mit weichem Nachziehen, Cockpit-Ansicht
- [ ] Einfacher Himmel mit Sonne, Distanznebel
- [ ] Alle Flugwerte im Debug-Panel einstellbar

**Abnahme:** Starten, einmal um den Planeten fliegen, an einer gewählten Stelle landen und aussteigen.
**Entscheidungspunkt:** Macht das nach zehn Minuten noch Spaß? Wenn nein, bleibt die Arbeit am Flugmodell, bis es so ist.

## Phase 2 – Weltraum (ca. 8 Wochen)

Ziel: Nahtlos von Mira nach Pip.

- [ ] Sonnensystem als Daten, Kreisbahnen, Bezugssystem-Wechsel
- [ ] Logarithmischer Tiefenpuffer oder zwei Durchgänge (entscheiden)
- [ ] Atmosphären-Hülle mit Übergang zu Schwarz und Sternen
- [ ] Raummodus des Schiffs, Pulsantrieb mit automatischem Abbremsen
- [ ] Pip mit 300 m Radius und niedriger Schwerkraft
- [ ] Entscheidung WebGL oder WebGPU festhalten

**Abnahme:** Von Mira starten, ins All steigen, auf Pip landen, einmal zu Fuß um den Mond laufen, zurückfliegen – ohne Ladebildschirm und ohne Ruckler über 50 ms.
**Veröffentlichung:** Flug-Demo online stellen und Rückmeldungen sammeln.

## Phase 3 – Mira wird schön (ca. 10 Wochen)

- [ ] Toon-Material, Farbpalette, Biome nach Höhe und Feuchte
- [ ] Outlines als Nachbearbeitung (Kosten messen)
- [ ] Wasserfläche, Schatten im Nahbereich
- [ ] 5–6 Pflanzenarten und Steine als Instanzen, pro Chunk gestreut
- [ ] Tag-Nacht-Zyklus, Sternenhimmel
- [ ] Klangfläche für Mira, Schritte, Schiffsgeräusche
- [ ] Endgültiges Schiffsmodell

**Abnahme:** Ein Bildschirmfoto von Mira wirkt wie ein Spiel mit eigenem Stil. 60 FPS mit voller Vegetation.

## Phase 4 – Entdecken (ca. 8 Wochen)

- [ ] Scan-Puls mit sichtbarem Ring und Markierungen
- [ ] Analyse aus der Nähe, Kamera mit Bewertung
- [ ] Codex-Oberfläche mit Einträgen, Umbenennen, Fotos
- [ ] Erkenntnisse und offene Fragen als Daten
- [ ] Spielstand in IndexedDB, automatisches Speichern, Export/Import
- [ ] Ortsadressen als Link mit Betrachter-Modus

**Abnahme:** Zehn verschiedene Objekte scannen, fotografieren und nach einem Neuladen der Seite im Codex wiederfinden.

## Phase 5 – Gestrandet auf Mira (ca. 10 Wochen)

- [ ] Ressourcen-Objekte, Abbauwerkzeug, Inventar
- [ ] Baupläne und Herstellung
- [ ] Schiffsreparatur als erster Spielbogen: Schiff startet anfangs nicht
- [ ] 3–4 Tierarten mit prozeduraler Bewegung und einfachem Verhalten
- [ ] Schiffscomputer-Texte, Startsequenz, Hauptmenü
- [ ] Rätsel „Das erste Echo“ mit vereinfachtem Signal-Empfänger

**Abnahme:** Ein Testspieler ohne Anleitung repariert das Schiff und erreicht Pip in unter 60 Minuten.
**Veröffentlichung:** v0.5.

## Phase 6 – Kapitel 1 (ca. 14 Wochen)

- [ ] Dorn: Gelände, Palette, Pflanzen, Tiere, Sandsturm
- [ ] Gefahrensystem mit Schutzbalken und Rücksetzen, Hitzeschutz I
- [ ] Module: Habitat, Lager, Energieanlage, Labor
- [ ] Rätsel „Das Observatorium“ (Pip) und „Die wandernden Schatten“ (Dorn)
- [ ] Signal-Empfänger vollständig
- [ ] Abschluss von Kapitel 1: Die Fragmente verraten die Lage von Glas
- [ ] Feinschliff, Einstellungen (Tastenbelegung, Lautstärke, Grafik)

**Abnahme:** Durchspielbar von der Bruchlandung bis zum Ende von Kapitel 1 in 3–5 Stunden.
**Veröffentlichung:** v1.0.

## Phase 7 und 8 – Glas und Esse

Je Planet: Gelände und Look, Gefahren-Tor, 3–4 Tierarten, ein Haupträtsel, 2–3 Nebenorte, zugehörige Baupläne und Module. Phase 8 bringt zusätzlich das Relais und das Ende.

## Wenn es zu lange dauert: Kürzungen in dieser Reihenfolge

1. Kamera-Bewertung streichen (Foto bleibt, ohne Wertung)
2. Labor und Scannerstation streichen
3. Outlines weglassen
4. Tiere auf 2 Arten pro Planet reduzieren
5. Esse streichen und das Relais nach Glas verlegen

Nicht gekürzt werden: Flugmodell, nahtloser Übergang, Scanner und Codex, ein Haupträtsel pro Planet.

## Arbeitsweise mit Claude Code

- Vor Phase 0 eine `CLAUDE.md` anlegen: Verweis auf diese vier Dokumente, Befehle (`dev`, `test`, `build`), die Regeln aus Abschnitt 6 der Architektur.
- Pro Sitzung eine Aufgabe aus der Liste, mit der Abnahme der Phase als Maßstab.
- Nach jeder Phase: Dokumente an das anpassen, was tatsächlich gebaut wurde.
