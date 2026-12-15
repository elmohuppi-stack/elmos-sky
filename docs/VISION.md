# FRONTIER – Beyond the Known (Arbeitstitel)

Stand: 2026-12-13 · Status: Phasen 0 bis 4 gebaut (0.1.28), Dorn, Esse und Glas als Rohfassungen begehbar. **Neu ausgerichtet am 13.12.2026:** Als Nächstes kommt ein vollständiger kleiner Spielabschnitt auf Mira (Vertical Slice), keine weiteren Planeten (siehe unten und [ROADMAP.md](ROADMAP.md), Phase 5).

Dieses Dokument ist die Leitplanke. Wenn eine Idee hier nicht hineinpasst, gehört sie nicht in Version 1.
Details stehen in [GDD.md](GDD.md), [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) und [ROADMAP.md](ROADMAP.md).

## Das Spiel in einem Satz

Ein Singleplayer-Erkundungsspiel im Browser: Du strandest in einem kleinen, handkuratierten Sonnensystem, fliegst nahtlos zwischen fünf Planeten und einem Mini-Mond und kommst voran, indem du die Welt **verstehst** – nicht, indem du sie abgrast.

## Die drei Pfeiler

| Pfeiler | Bedeutung | Konkret im Spiel |
| --- | --- | --- |
| **EXPLORE** | Fliegen und Laufen fühlen sich gut an | Nahtloser Flug Oberfläche ↔ All, kleine Planeten mit sichtbarer Krümmung |
| **UNDERSTAND** | Erkenntnis ist der Fortschritt | Scannen und Fotografieren füllt den Codex, der Codex schaltet Baupläne frei, Rätsel ohne Questmarker |
| **CREATE** | Wissen wird zu Werkzeug | Schiff reparieren, Upgrades bauen, Funktionsmodule aufstellen |

**UNDERSTAND ist unser Alleinstellungsmerkmal.** Im Zweifel bekommt dieser Pfeiler die Entwicklungszeit.

## Abgrenzung zu den Schwesterprojekten

Es gibt zwei weitere Weltraumspiele im Browser mit fast denselben Himmelskörpern (Heimatplanet, Mond, Wüste, Eis, Vulkan). FRONTIER muss sich klar von beiden unterscheiden:

| Spiel | Kern | Fliegen | Fortschritt | Look |
| --- | --- | --- | --- | --- |
| [Benweltall](https://github.com/elmohuppi-stack/benweltall) | Kinderbuch-Weltall, keine Zahlen, kein Scheitern | Spielzeugrakete, Autopilot | Flaggen setzen, sammeln | verspielt, warm, Kinderbuch |
| [Oliversum](https://github.com/elmohuppi-stack/oliversum) | „Kleines KSP“: Können beim Fliegen | Bahnmechanik mit Einflusssphären, Treibstoff, Navball | Können, Schiffsmodule | halbrealistisch, technisches HUD |
| **FRONTIER** | **Verstehen und Bauen** | arcadehaft, ohne Treibstoff und Bahnmechanik | Wissen schaltet Baupläne frei | weich-stilisiert, eigenständig |

Daraus folgt:
- Was nur dem Fliegen als Können dient (Treibstoff, Bahnen, Manöver), gehört zu Oliversum, nicht hierher.
- Der Toon-Look darf nicht wie Benweltall aussehen. Das Stil-Mockup zu Beginn von Phase 3 hat dafür Look D ergeben (siehe [ROADMAP.md](ROADMAP.md)).
- Technik darf aus Oliversum übernommen werden, Spielideen nur, wenn sie zu den drei Pfeilern passen.

## Neuausrichtung vom 13. Dezember 2026

Ein Gegenkonzept („Little Worlds“: sechs kleine Welten, Rapier, Blender-Modelle, Neustart des Projekts) wurde mit dem Stand von FRONTIER verglichen. Die Richtung stimmt zu etwa drei Vierteln mit dieser Vision überein; ein Neustart würde nur Gebautes wegwerfen. Übernommen wurden:

1. **Vertical Slice zuerst:** Bevor weitere Planeten Inhalt bekommen, entsteht auf Mira ein vollständiger kleiner Spielabschnitt mit Entdecken, Rätsel, Belohnung und Flug. Dorn, Esse und Glas bleiben bis dahin Rohfassungen.
2. **Drei Ressourcen** statt sechs Rohstoffen: Mineralien, Bioproben, Energiekristalle. Upgrades werden an der Forschungsstation im Schiff direkt bezahlt, ohne Herstellungsmenü.
3. **Tiere mit beobachtbarem Verhalten** (kleine Zustandsmaschinen) und **Pflanzen, die reagieren** (auf Licht, Dunkelheit, Berührung, Scan-Puls).
4. **Ein Ende mit Wahl:** Die Kartografen sind nicht untergegangen, sie haben sich zurückgezogen, weil ihre Technik die Natur der Planeten verändert hat. Am Relais entscheidet der Spieler, ob er ihr Netz wieder einschaltet.
5. **Jetpack-Schub und Rutschen** machen das Laufen lebendiger.
6. **Ein Schiffscomputer mit Persönlichkeit** (knapp, trocken, leicht eigenwillig).
7. **Qualitätsfragen als Abnahme** jeder Phase (siehe [ROADMAP.md](ROADMAP.md)).

Bewusst nicht übernommen: Rapier, Modelle aus Blender, Miniplaneten von 30 bis 80 Einheiten, sechs Welten mit eigenem Ozeanplaneten, eine neue Projektstruktur.

**Zusätzlich beschlossen am 13.12.2026: Miras Meer wird belebt.** Man kann schwimmen und tauchen. Am Meeresgrund wachsen Pflanzen, es gibt Fischschwärme und Meerestiere, und ein Fundort der Kartografen liegt in der Tiefe. Vorbild ist das Entdeckungsgefühl unter Wasser, nicht das Überleben: Die Tiefe ist ein Tor wie die Hitze auf Dorn, mit Atemluft als Schutzbalken, ohne Hunger und ohne bedrohliche Riesentiere. Das Meer ist eine eigene Phase nach dem Vertical Slice (Roadmap, Phase 5b). Ein eigener Ozeanplanet bleibt vertagt. Die Begründungen stehen in [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) unter „Entschieden“.

## Getroffene Entscheidungen

| Thema | Entscheidung | Begründung |
| --- | --- | --- |
| Universum | Ein **kuratiertes Heimatsystem** mit festen Seeds und handplatzierten Orten | Gute Rätsel lassen sich nicht zufällig erzeugen; v1 bekommt ein echtes Ende |
| Planeten | Terrestrisch, Wüste, Eis, Vulkan, Pilz + ein Mini-Mond | Fünf klar unterscheidbare Welten (Pilzplanet Mycelia seit 13.12.2026); Auslieferung gestaffelt (siehe Roadmap) |
| Prozedurales Universum | Erst nach v1, als Belohnung für das Ende der Geschichte | Technik ist seed-basiert und dafür vorbereitet |
| Perspektive | Zu Fuß **1., 3. und 2. Person** (Taste V), im Schiff Third Person + Cockpit | Geändert am 7.12.2026: Die Spielfigur aus Grundformen mit prozeduraler Laufbewegung ist billig (Benweltall zeigt es) und macht Größe und Gelände lesbar |
| Grafikstil | **Weich-stilisiert (Toon)**: glatte Formen, gestufte Beleuchtung, kräftige Farben, die Ferne verblasst ins Himmelsblau (Look D aus dem Stil-Mockup, 11.12.2026); keine Umrisse | Solo konsistent umsetzbar, eigenständiger Look |
| Survival | **Gefahren als Tore**: Hitze, Kälte – keine Hunger-/Durst-Anzeigen | Ausrüstung öffnet Regionen, keine Pflichtarbeit |
| Fortschritt | **Wissen + Ressourcen**: Verstehen schaltet Baupläne frei, drei Ressourcen bezahlen sie (seit 13.12.2026) | Der Codex wird zum Forschungssystem; drei Ressourcen halten das Sammeln klein |
| Basenbau | **Fertige Funktionsmodule**, als Ganzes platziert, erst nach dem Vertical Slice (Umfang offen, siehe [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md)) | Klarer Nutzen, wenig Aufwand, später erweiterbar |
| Physik und Modelle | **Keine Physik-Engine, keine Modelldateien:** eigene Kollision gegen die Höhenfunktion, alle Modelle aus Grundformen im Code (bestätigt 13.12.2026) | Funktioniert seit Phase 0; eine Asset-Pipeline sprengt das Zeitbudget |
| Nächster Schritt | **Vertical Slice auf Mira** vor weiteren Planeten (13.12.2026) | Ein Sonnensystem ist noch kein Spiel |
| Meer | **Miras Meer wird belebt:** Schwimmen, Tauchen, Leben unter Wasser, Tiefe als Tor (13.12.2026); kein eigener Ozeanplanet, kein U-Boot in v1 | Mira hat Meer und Meeresgrund schon; das Entdecken unter Wasser passt zu EXPLORE und UNDERSTAND |
| Plattform | Desktop-Browser, Referenzgerät MacBook Air M2 | Ziel: stabile 60 FPS |
| Rendering | WebGL bis mindestens v1.0 (entschieden 8.12.2026) | Shader aus Oliversum lassen sich so übernehmen; WebGPU erst, wenn eine Messung es verlangt |
| Backend | Erst nach v1 (Laravel + PostgreSQL), Spiel bleibt offlinefähig | Kein Server als Voraussetzung zum Spielen |
| Zeitbudget | Bis 5 Stunden pro Woche | Roadmap in sehr kleinen, einzeln abschließbaren Schritten |
| Codebasis | **Startpunkt aus Oliversum kopiert und vereinfacht** (Terrain, Rauschen, Messmethode, später Spielstand und Tastenbelegung), kein gemeinsames Paket | Oliversum hat die Grundlagen schon gebaut und gemessen; ein gemeinsames Paket lohnt sich erst, wenn beide Spiele lange nebeneinander wachsen |

## Designregeln

1. **Neugierig machen, nicht beschäftigen.** Kein Questlog, das Schritte vorschreibt. Der Codex zeigt offene Fragen, keine Aufgaben. **Jede offene Frage zeigt auf einen Ort**, damit man immer weiß, wohin, nur nicht wie. Eine Frage ohne Ort ist eine Sackgasse (Lehre aus Oliversum, `stufen/erkundung.md`). Navigation zu Bekanntem ist erlaubt (Ziele, Heimweg, eigene Wegpunkte). Kein Marker zeigt auf etwas, das der Spieler noch nicht gefunden oder verstanden hat (Plan 1.11).
2. **Wenig, aber besonders.** Lieber ein gutes Rätsel pro Planet als zehn Sammelaufgaben.
3. **Jeder Planet hat eine eigene Regel**, die man verstehen muss (Tageshitze, Resonanz, Ausbruchszyklus).
4. **Kein Grind.** Kein Bauplan braucht mehr Material, als man in wenigen Minuten gezielt sammelt.
5. **Der Spieler verliert nie Fortschritt.** Scheitern setzt ihn zum Schiff oder Habitat zurück, mehr nicht.
6. **Dieselbe Welt für alle.** Dieselbe Adresse zeigt jedem Spieler denselben Ort. Was sich mit der Zeit ändert (Tag, Gezeiten, Ausbrüche), folgt aus Uhr und Bahn, nie aus Zufall.
7. **Die Welt reagiert.** Tiere und Pflanzen haben beobachtbares Verhalten und antworten auf den Spieler, das Schiff und den Scan-Puls. Sie sind Hinweise, keine Kulisse.
8. **Rätsel sind fair.** Keine Zahlenkombinationen, kein Pixelsuchen, kein Durchprobieren; Rückmeldung durch Bild und Ton, bei Bedarf ein knapper Hinweis vom Schiffscomputer.

## Ausdrücklich nicht in Version 1

- Echtzeit-Multiplayer, Kämpfe, Waffen
- NPC-Zivilisationen, Handel, Wirtschaft
- Prozedural erzeugte weitere Sonnensysteme
- Eigener Ozeanplanet, Schiff als U-Boot (das Meer auf Mira dagegen gehört dazu, siehe oben)
- Verformbares Terrain (Voxel), frei geformte Höhlen
- Freies Bauen mit Einzelteilen (Wände, Dächer)
- Fabrikautomatisierung, Hunger/Durst
- Accounts, Server, Community-Atlas
- Gamepad, Mobilgeräte

## Woran wir Erfolg messen

- **Nach dem Tech-Spike:** Macht Starten, Fliegen und Landen nach zehn Minuten noch Spaß? Wenn nein, wird zuerst das Flugmodell überarbeitet, bevor irgendetwas anderes entsteht.
- **Nach dem Verstehens-Test (Phase 1b):** Macht es Spaß, etwas zu scannen und daraus einen Schluss zu ziehen? Das ist das größte Risiko des Spiels und wird deshalb früh und klein geprüft.
- **Nach dem Vertical Slice (Phase 5):** Ein Spieler ohne Anleitung entdeckt auf Mira etwas, löst ein kleines Rätsel, schaltet ein Upgrade frei und fliegt los, und es macht Spaß.
- **Version 1 (Kapitel 1):** Ein Spieler ohne Anleitung repariert sein Schiff, erreicht den Mond und den Wüstenplaneten, löst dort das Rätsel und will wissen, wie es weitergeht. Das Ende ist der Ausblick „Das Gerät auf Glas“; Glas selbst gehört nicht zu Kapitel 1.
- **Technisch:** 60 FPS auf dem MacBook Air M2, kein sichtbarer Ladebildschirm zwischen Oberfläche und All.
