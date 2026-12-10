# FRONTIER – Beyond the Known (Arbeitstitel)

Stand: 2026-12-10 · Status: Phase 1, das Schiff fliegt bis ins All, mit Sternenhimmel, Ton und Musik, Landeautomatik, künstlichem Horizont, Absturz (0.1.2), Notruf (0.1.3), Messstrecken mit dem Schiff (0.1.4), Einstellungen, animiertem Ein- und Aussteigen und leichterem Landen (0.1.5) sowie Geomorphing; offen ist der Spieltest

Dieses Dokument ist die Leitplanke. Wenn eine Idee hier nicht hineinpasst, gehört sie nicht in Version 1.
Details stehen in [GDD.md](GDD.md), [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) und [ROADMAP.md](ROADMAP.md).

## Das Spiel in einem Satz

Ein Singleplayer-Erkundungsspiel im Browser: Du strandest in einem kleinen, handkuratierten Sonnensystem, fliegst nahtlos zwischen vier Planeten und einem Mini-Mond und kommst voran, indem du die Welt **verstehst** – nicht, indem du sie abgrast.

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
- Der Toon-Look darf nicht wie Benweltall aussehen. Vor Phase 3 entsteht deshalb ein Stil-Mockup (siehe [ROADMAP.md](ROADMAP.md)).
- Technik darf aus Oliversum übernommen werden, Spielideen nur, wenn sie zu den drei Pfeilern passen.

## Getroffene Entscheidungen

| Thema | Entscheidung | Begründung |
| --- | --- | --- |
| Universum | Ein **kuratiertes Heimatsystem** mit festen Seeds und handplatzierten Orten | Gute Rätsel lassen sich nicht zufällig erzeugen; v1 bekommt ein echtes Ende |
| Planeten | Terrestrisch, Wüste, Eis, Vulkan + ein Mini-Mond | Vier klar unterscheidbare Welten; Auslieferung gestaffelt (siehe Roadmap) |
| Prozedurales Universum | Erst nach v1, als Belohnung für das Ende der Geschichte | Technik ist seed-basiert und dafür vorbereitet |
| Perspektive | Zu Fuß **1., 3. und 2. Person** (Taste V), im Schiff Third Person + Cockpit | Geändert am 7.12.2026: Die Spielfigur aus Grundformen mit prozeduraler Laufbewegung ist billig (Benweltall zeigt es) und macht Größe und Gelände lesbar |
| Grafikstil | **Weich-stilisiert (Toon)**: glatte Formen, gestufte Beleuchtung, Outlines | Solo konsistent umsetzbar, eigenständiger Look |
| Survival | **Gefahren als Tore**: Hitze, Kälte – keine Hunger-/Durst-Anzeigen | Ausrüstung öffnet Regionen, keine Pflichtarbeit |
| Fortschritt | **Wissen + Ressourcen**: Verstehen schaltet Baupläne frei, Ressourcen bauen sie | Der Codex wird zum Forschungssystem |
| Basenbau | **Fertige Funktionsmodule**, als Ganzes platziert | Klarer Nutzen, wenig Aufwand, später erweiterbar |
| Plattform | Desktop-Browser, Referenzgerät MacBook Air M2 | Ziel: stabile 60 FPS |
| Rendering | WebGL bis mindestens v1.0 (entschieden 8.12.2026) | Shader aus Oliversum lassen sich so übernehmen; WebGPU erst, wenn eine Messung es verlangt |
| Backend | Erst nach v1 (Laravel + PostgreSQL), Spiel bleibt offlinefähig | Kein Server als Voraussetzung zum Spielen |
| Zeitbudget | Bis 5 Stunden pro Woche | Roadmap in sehr kleinen, einzeln abschließbaren Schritten |
| Codebasis | **Startpunkt aus Oliversum kopiert und vereinfacht** (Terrain, Rauschen, Messmethode, später Spielstand und Tastenbelegung), kein gemeinsames Paket | Oliversum hat die Grundlagen schon gebaut und gemessen; ein gemeinsames Paket lohnt sich erst, wenn beide Spiele lange nebeneinander wachsen |

## Designregeln

1. **Neugierig machen, nicht beschäftigen.** Kein Questlog, das Schritte vorschreibt. Der Codex zeigt offene Fragen, keine Aufgaben. **Jede offene Frage zeigt auf einen Ort**, damit man immer weiß, wohin, nur nicht wie. Eine Frage ohne Ort ist eine Sackgasse (Lehre aus Oliversum, `stufen/erkundung.md`).
2. **Wenig, aber besonders.** Lieber ein gutes Rätsel pro Planet als zehn Sammelaufgaben.
3. **Jeder Planet hat eine eigene Regel**, die man verstehen muss (Tageshitze, Resonanz, Ausbruchszyklus).
4. **Kein Grind.** Kein Bauplan braucht mehr Material, als man in wenigen Minuten gezielt sammelt.
5. **Der Spieler verliert nie Fortschritt.** Scheitern setzt ihn zum Schiff oder Habitat zurück, mehr nicht.
6. **Alles ist deterministisch.** Dieselbe Adresse zeigt jedem Spieler denselben Ort.

## Ausdrücklich nicht in Version 1

- Echtzeit-Multiplayer, Kämpfe, Waffen
- NPC-Zivilisationen, Handel, Wirtschaft
- Prozedural erzeugte weitere Sonnensysteme
- Ozeanplanet und Unterwasserwelt
- Verformbares Terrain (Voxel), frei geformte Höhlen
- Freies Bauen mit Einzelteilen (Wände, Dächer)
- Fabrikautomatisierung, Hunger/Durst
- Accounts, Server, Community-Atlas
- Gamepad, Mobilgeräte

## Woran wir Erfolg messen

- **Nach dem Tech-Spike:** Macht Starten, Fliegen und Landen nach zehn Minuten noch Spaß? Wenn nein, wird zuerst das Flugmodell überarbeitet, bevor irgendetwas anderes entsteht.
- **Nach dem Verstehens-Test (Phase 1b):** Macht es Spaß, etwas zu scannen und daraus einen Schluss zu ziehen? Das ist das größte Risiko des Spiels und wird deshalb früh und klein geprüft.
- **Version 1 (Kapitel 1):** Ein Spieler ohne Anleitung repariert sein Schiff, erreicht den Mond und den Wüstenplaneten, löst dort das Rätsel und will wissen, wie es weitergeht.
- **Technisch:** 60 FPS auf dem MacBook Air M2, kein sichtbarer Ladebildschirm zwischen Oberfläche und All.
