# Technische Architektur

Stand: 2026-12-07 · gehört zu [VISION.md](VISION.md) und [GDD.md](GDD.md)

Punkte mit **[Spike]** sind Annahmen, die der Tech-Spike (Phase 0–2 der [Roadmap](ROADMAP.md)) bestätigen oder widerlegen muss.

## 1. Stack

| Bereich | Wahl | Anmerkung |
| --- | --- | --- |
| Sprache | TypeScript (strict) | |
| Build | Vite | |
| Rendering | Three.js 0.187 aus npm, `WebGLRenderer` (WebGL2) | Start mit den eingebauten Materialien (`MeshToonMaterial`), noch ohne eigene Shader. **[Spike]** `WebGPURenderer` + TSL: TSL-Shader laufen auf WebGPU und WebGL2, damit entfällt die eigene Schicht um die Shader (Empfehlung, siehe [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) Nr. 5) |
| Physik | Keine Engine; eigene Kollision gegen die Höhenfunktion | Rapier (WASM) nur, falls Innenräume es später brauchen |
| Ton | Web Audio API direkt | Kein Framework |
| UI | HTML/CSS über dem Canvas, ohne Framework | Codex und Inventar sind normale DOM-Elemente |
| Speicher | IndexedDB | Nicht localStorage (Größenlimit, synchron) |
| Tests | Vitest | Vor allem für Generator und Spielstand |
| Backend (nach v1) | Laravel, PostgreSQL, REST | Spiel bleibt ohne Server lauffähig |

## 2. Die vier harten Probleme

### 2.1 Zahlengenauigkeit: kamerarelatives Rendern

- Die Simulation rechnet in JavaScript-Zahlen (64 Bit). Das reicht für das ganze System auf Millimeter genau.
- Die GPU rechnet mit 32 Bit. Deshalb wird vor jedem Frame die Kameraposition von allen Objektpositionen abgezogen; die Kamera steht für die GPU immer im Ursprung.
- Chunk-Geometrie wird relativ zum Chunk-Mittelpunkt gespeichert, nie relativ zum Planetenmittelpunkt.
- Logarithmischer Tiefenpuffer, damit 0,1 m bis 1.000 km gleichzeitig darstellbar sind (so auch in Oliversum). **[Spike]** Reversed-Z prüfen: Der logarithmische Puffer schreibt die Tiefe im Fragment-Shader und schaltet damit den Early-Z-Test ab, was bei dichter Vegetation teuer wird. Alternativ zwei Render-Durchgänge (fern, nah).

### 2.2 Bezugssysteme

- Im Einflussbereich eines Körpers rechnet das Spiel im **mitdrehenden System dieses Körpers**: Der Boden steht still, Sonne und andere Planeten wandern am Himmel. So entstehen Tag und Nacht ohne Sonderfälle für Laufen und Landen.
- Außerhalb gilt das System der Sonne. Beim Wechsel werden Position und Geschwindigkeit umgerechnet; der Wechsel passiert in großer Höhe, wo er nicht auffällt.
- Umlaufbahnen sind feste Kreisbahnen als Funktion der Spielzeit, keine Simulation.

### 2.3 Planetenoberfläche: Würfelkugel mit Quadtree

- Jeder Planet ist ein Würfel, dessen sechs Seiten auf eine Kugel projiziert werden. Jede Seite ist ein Quadtree.
- Ein Knoten wird geteilt, wenn die Kamera näher ist als ein Vielfaches seiner Größe. Jeder Chunk hat 33 × 33 Punkte.
- Nahtstellen zwischen Detailstufen werden durch **Skirts** verdeckt (nach unten gezogene Ränder). Einfacher als echtes Stitching.
- Bei 5 km Radius genügen etwa 8 Stufen für ca. 0,5 m Punktabstand am Boden.
- Chunks entstehen in **Web Workers** und werden als übertragbare Puffer an den Hauptthread gereicht. Ziel: nie mehr als 2 ms Chunk-Arbeit pro Frame im Hauptthread.
- Der Planet aus dem All ist dieselbe Struktur in grober Stufe – kein separates Fernmodell, kein Umschalten.

### 2.4 Determinismus

- Die Höhe ist eine **reine Funktion**: `height(richtung, planetParams) → Meter`. Dieselbe Funktion läuft im Worker (Geometrie) und im Hauptthread (Kollision, Platzierung).
- Eigene Rausch- und Hash-Funktionen auf Ganzzahlbasis. Kein `Math.random`, und in der Höhenfunktion kein `Math.sin`, `Math.cos`, `Math.tan`, `Math.pow`, `Math.exp` oder `Math.acos`, weil deren letzte Stelle zwischen Browsern abweichen kann. Erlaubt sind `+ − × ÷`, `Math.sqrt`, `Math.floor`, `Math.abs`, `Math.imul`: Sie sind nach IEEE 754 exakt festgelegt. Abstände auf der Kugel rechnen deshalb mit der Sehne statt mit dem Winkel.
- Die Projektion Würfel → Kugel im Mesh darf `Math.tan` nutzen: Sie verschiebt nur Eckpunkte, nicht die Höhe an einer Adresse.
- `GENERATOR_VERSION` steht in jeder Adresse und jedem Spielstand. Änderungen an der Generierung, die Orte verschieben, erhöhen die Version.
- **Golden Tests:** Für jeden Planeten sind Höhen an festen Punkten als Testdaten hinterlegt. Ändert sich ein Wert unbeabsichtigt, schlägt der Test fehl.

## 3. Kuratierung statt reinem Zufall

Das Heimatsystem ist „Seed + Handarbeit“:

- `planets/*.ts` beschreibt jeden Körper als Daten: Seed, Radius, Farbpalette, Rauschparameter, Biomregeln, Atmosphäre.
- `sites/*.ts` listet handplatzierte Orte mit fester Breite/Länge: Rätselorte, Wracks, Höhleneingänge, Startposition.
- Um handplatzierte Orte wird das Gelände lokal eingeebnet (weiche Maske in der Höhenfunktion), damit Gebäude sauber stehen.
- Verteilte Dinge (Pflanzen, Erze, Tiere) werden pro Chunk aus dem Seed gestreut, mit Regeln nach Biom, Höhe und Hangneigung.

## 4. Kollision und Bewegung

- **Zu Fuß:** Kapsel gegen die Höhenfunktion (Höhe und Neigung direkt berechnet), Schwerkraft zeigt zum Planetenmittelpunkt, „oben“ ist die Richtung vom Mittelpunkt weg. Hindernisse sind einfache Kugeln und Quader.
- **Kamera zu Fuß:** 1. Person am Auge; 3. und 2. Person hinter bzw. vor der Figur, nie unter Boden oder Meer. Die Spielfigur ist aus Grundformen gebaut, ohne Skelett (`src/player/avatar.ts`, `src/player/views.ts`).
- **Schiff:** Höhe über Grund aus der Höhenfunktion; Landeprüfung über vier Messpunkte (Fahrwerk) auf Neigung.
- **Innenräume:** handgebaute Räume mit eigenen einfachen Kollisionsformen.

## 5. Darstellung

- **Toon-Look:** gestufte Beleuchtung über ein eigenes Material (2–3 Helligkeitsstufen plus Randlicht). Farben kommen aus einer Palette pro Planet, nicht aus Texturen.
- **Outlines:** zuerst als Inverted Hull für nahe Objekte (Objekt ein zweites Mal leicht vergrößert, dunkel, mit umgedrehten Flächen), ohne zusätzlichen Durchgang. Die GPU des M2 rendert in Kacheln; jeder Vollbild-Durchgang, der Tiefe und Normalen liest, kostet dort viel Speicherbandbreite. Nachbearbeitung aus Tiefen- und Normalenkanten nur, wenn der Look sie braucht. **[Spike]** Kosten auf dem M2 messen; Rückfallebene ist ein Verzicht auf Outlines für das Terrain.
- **Atmosphäre:** eine Hüllkugel mit vereinfachter Streuung plus Distanznebel in Horizontfarbe. Farbe und Dichte pro Planet.
- **Vegetation und Steine:** Gestreut in Zellen der Würfelkugel (64 × 64 pro Seite, auf Mira etwa 150 m), jede Zelle aus eigenem Seed, damit ein Ort immer gleich aussieht. Zellen im Umkreis von etwa 650 m werden gehalten, neue entstehen mit Zeitbudget pro Frame. Pro Art ein `InstancedMesh` mit Matrizen relativ zu einem Anker nahe dem Spieler (float32 bleibt genau); Reichweite je Art: Bäume 650 m, Felsen 450 m, Büsche 350 m, Gras 110 m. Stämme und große Felsen im Umkreis von 120 m sind Kugel-Hindernisse für die Bewegung (`src/world/scatter.ts`).
- **Schatten:** eine Schattenkaskade nur im Nahbereich (ca. 150 m).
- **Wasser auf Mira:** flache Kugelschale mit Toon-Shader, kein Schwimmen, kein Unterwasser (seichte Ufer, tiefe Bereiche sind gesperrt).

### Leistungsbudget (MacBook Air M2, 60 FPS)

| Größe | Grenze |
| --- | --- |
| Zeichenaufrufe pro Frame | unter 300 |
| Dreiecke pro Frame | unter 1,5 Mio. |
| Auflösung | Gerätepixel-Verhältnis auf 1,5 begrenzt |
| Hauptthread pro Frame | unter 8 ms Spiellogik |
| JS-Speicher | unter 1 GB |
| Erster Start | spielbar in unter 5 Sekunden, Download unter 15 MB |

## 6. Module

```
src/
  core/        Hauptschleife, Spielzeit, Ereignisbus, Eingabe
  universe/    Körper, Bahnen, Bezugssysteme
  gen/         Rauschen, Hash, Höhenfunktion, Biome (rein, ohne Three.js)
  terrain/     Quadtree, Chunk-Verwaltung, Worker
  render/      Materialien, Atmosphäre, Nachbearbeitung
  player/      Bewegung zu Fuß, Kamera, Werkzeug
  ship/        Flugmodell, Landung, Signal-Empfänger
  world/       Streuung von Pflanzen, Erzen, Orten; Kreaturen
  systems/     Scanner, Codex, Inventar, Baupläne, Gefahren, Module, Rätsel
  audio/       Klangflächen, Effekte
  save/        Spielstand, Versionierung, Export/Import
  ui/          HUD, Codex, Inventar, Karte, Menü
  data/        planets/, sites/, items, Baupläne, Erkenntnisse
```

Regeln:
- `gen/` kennt weder Three.js noch den DOM. Es läuft im Worker und im Test identisch.
- Systeme reden über den Ereignisbus miteinander („Objekt analysiert“, „Erkenntnis gewonnen“), nicht direkt.
- Spielinhalte (Gegenstände, Baupläne, Erkenntnisse, Orte) sind Daten in `data/`, kein Code.

## 7. Spielstand

- IndexedDB, ein Dokument pro Spielstand, mit `saveVersion` und `GENERATOR_VERSION`.
- Inhalt: Spieler- und Schiffsposition (Körper + lokale Koordinaten), Inventar, Codex, Baupläne, Rätselzustände, platzierte Module, Liste abgebauter Objekt-IDs.
- Objekt-IDs sind deterministisch: Körper + Chunk-Adresse + laufende Nummer aus der Streuung.
- Migrationen pro `saveVersion`, mit Tests gegen alte Beispielstände.

## 8. Browser-Besonderheiten

- **Pointer Lock:** ESC beendet ihn immer und lässt sich nicht abfangen. Das Pausenmenü öffnet sich deshalb beim Ereignis `pointerlockchange`.
- **TAB** und andere Tasten mit Standardverhalten werden im Spiel unterdrückt; Cmd-Kombinationen werden nie belegt.
- **Ton** startet erst nach der ersten Nutzereingabe (Startbildschirm mit „Klicken zum Starten“).
- **Tab im Hintergrund:** Die Schleife pausiert; Zeitsprünge werden auf 100 ms begrenzt.
- **Shader-Kompilierung** verursacht Ruckler: alle Materialien beim Start vorab kompilieren.
- Unterstützt werden aktuelle Versionen von Chrome und Safari auf macOS; Firefox nach Möglichkeit.

## 9. Backend (nach v1, nur Skizze)

- Der Client erzeugt weiterhin alles selbst. Der Server speichert nur Spieleraktivität.
- Tabellen: `users`, `discoveries` (Adresse, Name, Foto), `beacons` (Notizen an Orten), `bases`, `cloud_saves`.
- Endpunkte grob: `GET /beacons?body=…&area=…`, `POST /discoveries`, `PUT /saves/{id}`.
- Synchronisierung ist optional und läuft im Hintergrund; der lokale Spielstand bleibt maßgeblich.

## 10. Leistung messen

Methode aus Oliversum (`plan.md`, Abschnitt 11):

- Chrome mit echter Grafikkarte und ohne 60-Hz-Bremse starten (`--disable-gpu-vsync --disable-frame-rate-limit`), sonst zeigt jede Szene nur 60 FPS.
- Maßstab ist die **Zeit pro Bild**: typisch und die langsamsten 5 %. Budget für 60 FPS: 16,7 ms.
- Das MacBook Air hat keinen Lüfter und drosselt; Werte von verschiedenen Tageszeiten sind nicht vergleichbar. Vergleiche deshalb immer **im Wechsel** mit dem alten Stand (alter Commit in einem Worktree, abwechselnd gemessen).
- Feste Messpunkte: Startplatz, 200 m über Grund, Tiefflug, 20 km Höhe.

**Anhaltspunkt aus Oliversum** (gleiches Terrain-Verfahren, M2, Chrome): Bei 2,6 km Planetenradius kostet der Boden 4,7 ms typisch und 8,8 ms bei den langsamsten 5 %. Bei 26 km Radius sind es 8,6 ms und 18–28 ms, also leichtes Ruckeln. Mira mit 5 km liegt dazwischen; die Chunk-Erzeugung im Worker gehört deshalb in Phase 0.

**Prüfen ohne Hand:** `?autostart` an der Adresse überspringt den Startbildschirm. Damit lassen sich Bildschirmfotos und Messungen mit Headless Chrome (Puppeteer) automatisieren.

## 11. Übernahme aus Oliversum

[Oliversum](https://github.com/elmohuppi-stack/oliversum) ist ein Schwesterprojekt mit demselben Stack. Teile werden **kopiert und vereinfacht**, nicht als gemeinsames Paket geteilt.

| Teil | Herkunft in Oliversum | Stand in FRONTIER | Änderungen |
| --- | --- | --- | --- |
| Würfelkugel mit Quadtree, 32 × 32 Zellen, Skirts, Zeitbudget pro Frame | `src/world/terrain.ts` | `src/terrain/terrain.ts`, Phase 0 | Höhenfunktion aus `gen/`, Toon-Material, Worker folgt |
| Seed-Zufall (mulberry32), Simplex-Rauschen, fBm, Grate | `src/world/noise.ts` | `src/gen/noise.ts`, Phase 0 | ohne `Math.pow`, `Math.cos`, `Math.acos` |
| Version mit Commit und Baudatum | `vite.config.ts` | Phase 0 | – |
| Messmethode, `?autostart` | `plan.md` Abschnitt 11, `src/main.ts` | Phase 0 | – |
| Spielstand mit Versionsnummer, Autosave, Export/Import | `src/save.ts` | Phase 4 | IndexedDB statt localStorage; nur Abweichungen vom Seed speichern |
| Tastenbelegung mit Konfliktprüfung je Lage | `src/input/bindings.ts` | Phase 6 | – |
| Kreisbahnen der Körper als Funktion der Zeit | `src/systems/kepler.ts` | Phase 2 | nur die Bahnen der Körper, **keine** Bahnmechanik für das Schiff |

**Bewusst nicht übernommen:** Einflusssphären und Kepler-Vorhersage für das Schiff, Navball, Manöverknoten, Treibstoff, Starrkörper-Physik für Schiff und Astronaut, Multiversum-Generator. Sie dienen Oliversums Kern (Können beim Fliegen), nicht FRONTIERs (Verstehen). Code aus Benweltall wird nicht übernommen (eine Datei, Three.js r128); von dort stammt nur die Bestätigung, dass das mitdrehende Bezugssystem aus Abschnitt 2.2 sich gut anfühlt.

**Lehren aus Oliversum:**
- Spielstände dürfen keine Kopie der kuratierten Daten enthalten, nur Abweichungen. Oliversum hatte eine veraltete Kopie seines Standard-Systems im Browser, in der der neue Mond fehlte.
- Bei wenig Schwerkraft greifen die Füße schlecht, Gehen wird zäh. Für Pip einen Mindestgriff vorsehen.
- `Strg` als Taste vermeiden: Unter Windows schließt Strg+W den Tab. FRONTIER nutzt dafür C.

## 12. Bekannte Risiken

| Risiko | Gegenmaßnahme |
| --- | --- |
| Ruckler beim Nachladen von Chunks | Worker, Budget pro Frame, Vorladen in Flugrichtung |
| Sichtbare Detailsprünge im Gelände | Skirts, weiches Überblenden der Höhen zwischen Stufen **[Spike]** |
| Outlines zu teuer oder flimmernd | Nur Nahbereich, sonst weglassen |
| Flugmodell fühlt sich schwammig an | Früh testen, Werte zur Laufzeit über ein Debug-Panel einstellbar |
| Generator ändert sich und verschiebt handplatzierte Orte | Golden Tests, Orte über Breite/Länge statt Höhe definieren |
| Inhalt wird zu viel für 5 Stunden pro Woche | Gestaffelte Veröffentlichung, harte Obergrenzen je Planet im GDD |
