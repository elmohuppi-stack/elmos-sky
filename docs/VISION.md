# FRONTIER – Beyond the Known (Arbeitstitel)

Stand: 2026-12-06 · Status: Konzept, vor dem ersten Prototyp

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

## Getroffene Entscheidungen

| Thema | Entscheidung | Begründung |
| --- | --- | --- |
| Universum | Ein **kuratiertes Heimatsystem** mit festen Seeds und handplatzierten Orten | Gute Rätsel lassen sich nicht zufällig erzeugen; v1 bekommt ein echtes Ende |
| Planeten | Terrestrisch, Wüste, Eis, Vulkan + ein Mini-Mond | Vier klar unterscheidbare Welten; Auslieferung gestaffelt (siehe Roadmap) |
| Prozedurales Universum | Erst nach v1, als Belohnung für das Ende der Geschichte | Technik ist seed-basiert und dafür vorbereitet |
| Perspektive | Zu Fuß **First Person**, im Schiff Third Person + Cockpit | Keine animierte Spielfigur nötig |
| Grafikstil | **Weich-stilisiert (Toon)**: glatte Formen, gestufte Beleuchtung, Outlines | Solo konsistent umsetzbar, eigenständiger Look |
| Survival | **Gefahren als Tore**: Hitze, Kälte – keine Hunger-/Durst-Anzeigen | Ausrüstung öffnet Regionen, keine Pflichtarbeit |
| Fortschritt | **Wissen + Ressourcen**: Verstehen schaltet Baupläne frei, Ressourcen bauen sie | Der Codex wird zum Forschungssystem |
| Basenbau | **Fertige Funktionsmodule**, als Ganzes platziert | Klarer Nutzen, wenig Aufwand, später erweiterbar |
| Plattform | Desktop-Browser, Referenzgerät MacBook Air M2 | Ziel: stabile 60 FPS |
| Backend | Erst nach v1 (Laravel + PostgreSQL), Spiel bleibt offlinefähig | Kein Server als Voraussetzung zum Spielen |
| Zeitbudget | Bis 5 Stunden pro Woche | Roadmap in sehr kleinen, einzeln abschließbaren Schritten |

## Designregeln

1. **Neugierig machen, nicht beschäftigen.** Kein Questlog, das Schritte vorschreibt. Der Codex zeigt offene Fragen, keine Aufgaben.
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
- Third-Person-Spielfigur
- Fabrikautomatisierung, Hunger/Durst
- Accounts, Server, Community-Atlas
- Gamepad, Mobilgeräte

## Woran wir Erfolg messen

- **Nach dem Tech-Spike:** Macht Starten, Fliegen und Landen nach zehn Minuten noch Spaß? Wenn nein, wird zuerst das Flugmodell überarbeitet, bevor irgendetwas anderes entsteht.
- **Version 1 (Kapitel 1):** Ein Spieler ohne Anleitung repariert sein Schiff, erreicht den Mond und den Wüstenplaneten, löst dort das Rätsel und will wissen, wie es weitergeht.
- **Technisch:** 60 FPS auf dem MacBook Air M2, kein sichtbarer Ladebildschirm zwischen Oberfläche und All.
