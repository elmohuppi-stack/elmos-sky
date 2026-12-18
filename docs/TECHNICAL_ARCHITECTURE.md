# Technische Architektur

Stand: 2026-12-13 · gehört zu [VISION.md](VISION.md) und [GDD.md](GDD.md)

Punkte mit **[Spike]** sind Annahmen, die der Tech-Spike (Phase 0–2 der [Roadmap](ROADMAP.md)) bestätigen oder widerlegen muss.

## 1. Stack

| Bereich | Wahl | Anmerkung |
| --- | --- | --- |
| Sprache | TypeScript (strict) | |
| Build | Vite | |
| Rendering | Three.js 0.187 aus npm, `WebGLRenderer` (WebGL2) | Eingebaute Materialien (`MeshToonMaterial`); eigene Shader in GLSL. **Entschieden am 8.12.2026: WebGL bis mindestens v1.0**, damit Shader aus Oliversum übernommen werden können (siehe [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md), Entschieden) |
| Physik | Keine Engine; eigene Kollision gegen die Höhenfunktion | Kein Rapier (bestätigt 13.12.2026): Innenräume bekommen eigene einfache Kollisionsformen |
| Modelle | Aus Grundformen im Code, keine Modelldateien | Schiff, Figur, Pflanzen; Tiere, Maschinen und Höhleneingänge ebenso |
| Ton | Web Audio API direkt | Kein Framework |
| UI | HTML/CSS über dem Canvas, ohne Framework | Codex, Karten und Inventar sind Reiter eines DOM-Menüs (`ui/menu.ts`) |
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
- **Umgesetzt seit 0.1.23:** Jeder Körper mit Gelände hat sein Bezugssystem (Mira, Pip, Dorn, Esse, Glas; Register `PLANETS` in `src/data/planets/index.ts`). Die fernen Planeten bauen sich bei weniger als 600 km Abstand (`manageFar` in `main.ts`) und fallen jenseits von 1500 km weg; ihre Lage im Bezugssystem von Mira kommt aus `Sky.farState`. Beim Pulsflug zählt nur das Bezugssystem des Ziels. Ein Planet mit schlichter Luft (ohne `sky.air`) setzt über `Sky.setLocal` seine Himmelsfarben, seine Aufwärtsrichtung und seine Sterne, bekommt Nebel, Licht und einen Leuchtsaum (`PlainRim`) aus seinen Daten und einen eigenen Tag (die Sonne von dort läuft in 1500 s um die Achse von Miras Tag).
- **Umgesetzt seit 0.1.18** (`src/universe/day.ts`): Der Himmel (Sonne, ferne Planeten, Sterne) dreht sich um eine Achse durch Mira, `Sky.setSpin` nimmt die Drehung. Vereinfacht: Das System ist für die Physik nicht drehend (keine Coriolis- und Fliehkräfte), und Pips Umlauf dreht sich nicht mit, damit Flug und Wechsel der Bezugssysteme unverändert bleiben. Die Uhr ist die Sonnenzeit der Absturzstelle; eine Stunde dauert bei Tag 150 s und bei Nacht 40 s (`HOME_SYSTEM.day`).
- Außerhalb gilt das System der Sonne. Beim Wechsel werden Position und Geschwindigkeit umgerechnet; der Wechsel passiert in großer Höhe, wo er nicht auffällt.
- **Umgesetzt seit 0.1.8** für Mira und Pip (`src/universe/frames.ts`, `main.ts`):
  - Ein Mond wird innerhalb von 8 Radien betreten und ab dem 1,15-Fachen wieder verlassen. Bis zum Pulsantrieb gilt außerhalb Miras System, nicht das der Sonne.
  - Schiff, Figur, Kamera und Funde sind relativ zum Mittelpunkt des Körpers im aktuellen System. Die Gruppe des anderen Körpers wird jedes Bild an seinen Mittelpunkt gesetzt.
  - Die Systeme verschieben sich nur. Pips Drehung und die Scheinkräfte seiner Bahn (0,26 m/s²) fallen weg.
  - Luft, Himmel und Atmosphärenrand rechnen immer mit der Kamera in Miras System.
- Umlaufbahnen sind feste Kreisbahnen als Funktion der Spielzeit, keine Simulation.

### 2.3 Planetenoberfläche: Würfelkugel mit Quadtree

- Jeder Planet ist ein Würfel, dessen sechs Seiten auf eine Kugel projiziert werden. Jede Seite ist ein Quadtree.
- Ein Knoten wird geteilt, wenn die Kamera näher ist als ein Vielfaches seiner Größe. Jeder Chunk hat 33 × 33 Punkte.
- Nahtstellen zwischen Detailstufen werden durch **Skirts** verdeckt (nach unten gezogene Ränder). Einfacher als echtes Stitching.
- Bei 5 km Radius genügen etwa 8 Stufen für ca. 0,5 m Punktabstand am Boden.
- Chunks entstehen in **Web Workers** und werden als übertragbare Puffer an den Hauptthread gereicht. Ziel: nie mehr als 2 ms Chunk-Arbeit pro Frame im Hauptthread. **Umgesetzt seit 0.0.2** nach Oliversum: `terrain/chunkData.ts` berechnet eine Kachel als reine Funktion, `terrain/terrain.worker.ts` baut Höhe und Farbe aus den Planetendaten selbst (Funktionen lassen sich nicht an einen Worker schicken), `terrain/pool.ts` verteilt auf zwei bis vier Worker, die nächste Kachel zuerst, nicht mehr gebrauchte fallen weg. Der Hauptthread macht aus fertigen Daten nur noch Meshes, höchstens 2 ms pro Bild. `?terrain=main` baut zum Vergleich wie früher im Hauptthread.
- Der Planet aus dem All ist dieselbe Struktur in grober Stufe – kein separates Fernmodell, kein Umschalten.

### 2.4 Determinismus

- Die Höhe ist eine **reine Funktion**: `height(richtung, planetParams) → Meter`. Dieselbe Funktion läuft im Worker (Geometrie) und im Hauptthread (Kollision, Platzierung).
- Eigene Rausch- und Hash-Funktionen auf Ganzzahlbasis. Kein `Math.random`, und in der Höhenfunktion kein `Math.sin`, `Math.cos`, `Math.tan`, `Math.pow`, `Math.exp` oder `Math.acos`, weil deren letzte Stelle zwischen Browsern abweichen kann. Erlaubt sind `+ − × ÷`, `Math.sqrt`, `Math.floor`, `Math.abs`, `Math.imul`: Sie sind nach IEEE 754 exakt festgelegt. Abstände auf der Kugel rechnen deshalb mit der Sehne statt mit dem Winkel.
- Die Projektion Würfel → Kugel im Mesh darf `Math.tan` nutzen: Sie verschiebt nur Eckpunkte, nicht die Höhe an einer Adresse.
- `GENERATOR_VERSION` steht in jeder Adresse und jedem Spielstand. Änderungen an der Generierung, die Orte verschieben, erhöhen die Version.
- **Golden Tests:** Für jeden Planeten sind Höhen an festen Punkten als Testdaten hinterlegt. Ändert sich ein Wert unbeabsichtigt, schlägt der Test fehl.
- **Krater** (seit 0.1.11, Generator v3, nur wo ein Körper `terrain.craters` hat): ein Gitter von Zellen pro Größe auf der Einheitskugel. Ein Hash der Zelle (`hash3` in `gen/noise.ts`) entscheidet, ob sie einen Krater hat, wo er liegt und wie groß er ist. Der Mittelpunkt wird auf die Kugel gezogen; Zellen, deren Punkt weiter als ¼ Zelle von ihr liegt, bleiben leer. Ein Krater reicht höchstens 0,72 Zellen weit. Deshalb genügen die 3 × 3 × 3 Nachbarzellen, und nichts wird an Zellgrenzen abgeschnitten.

## 3. Kuratierung statt reinem Zufall

Das Heimatsystem ist „Seed + Handarbeit“:

- `planets/*.ts` beschreibt jeden Körper als Daten: Seed, Radius, Farbpalette, Rauschparameter, Biomregeln, Atmosphäre.
- `sites/*.ts` listet handplatzierte Orte mit fester Breite/Länge: Rätselorte, Wracks, Höhleneingänge, Startposition.
- Um handplatzierte Orte wird das Gelände lokal eingeebnet (weiche Maske in der Höhenfunktion), damit Gebäude sauber stehen.
- Verteilte Dinge (Pflanzen, Erze, Tiere) werden pro Chunk aus dem Seed gestreut, mit Regeln nach Biom, Höhe und Hangneigung.

## 4. Kollision und Bewegung

- **Zu Fuß:** Kapsel gegen die Höhenfunktion (Höhe und Neigung direkt berechnet), Schwerkraft zeigt zum Planetenmittelpunkt, „oben“ ist die Richtung vom Mittelpunkt weg. Hindernisse sind einfache Kugeln und Quader.
- **Kamera zu Fuß:** 1. Person am Auge; 3. und 2. Person hinter bzw. vor der Figur, nie unter Boden oder Meer. Die Spielfigur ist aus Grundformen gebaut, ohne Skelett (`src/player/avatar.ts`, `src/player/views.ts`). Seit 0.1.4 niedlich: großer runder Helm, kurzer runder Körper, Fäustlinge und runde Stiefel; das Gesicht ist eine Anzeige auf dem dunklen Visier (zwei leuchtende Augen, die blinzeln, rosa Wangen), eine Antenne mit Licht wippt als Feder jeder Bewegung nach, der Gang watschelt. So bleibt sie anders als Benweltalls Kind mit echten Augen und Glashelm.
- **Schiff** (`src/ship/flight.ts`, seit 0.1.0): ein Arcade-Modell im Planetensystem wie das Laufen, rein und ohne Szene. Die Werte sind Daten (`src/data/ships/expedition.ts`) und im Debug-Panel einstellbar. Die Triebwerke tragen die Schwerkraft, es gibt weder Treibstoff noch Bahnmechanik. Gegen den Boden werden acht Rumpfpunkte geprüft (vier Füße, Nase, Heck, Flügelspitzen); der tiefste wird herausgeschoben, das Schiff prallt an der Hangnormalen ab (aus den Höhen 2 m daneben). Ist die Geschwindigkeit in die Fläche größer als `crashSpeed` (20 m/s), wird es zerstört (`mode: 'wrecked'`, seit 0.1.2); `src/ship/explosion.ts` zeigt Feuer, Rauch und Trümmer, `main.ts` stellt nach vier Sekunden ein neues Schiff an die Absturzstelle. Die Landeautomatik (`findLandingSpot`, `flyAuto`) prüft Kandidaten ringweise um den Haltepunkt: trocken, Höhenunterschied auf einem Ring durch die Füße unter 85 % der Landegrenze, kein Baum oder Fels in der Nähe; up close noch einmal, weil die Hindernisse erst dann geladen sind. Sie fliegt mit höchstens 70 m/s über Grund, hält 25 m über dem höchsten Boden der nächsten fünf Sekunden und sinkt in einem Trichter zum Platz. Gegen Bäume und Felsen ist der Rumpf eine Kugel. Landeprüfung über die vier Füße: Höhenunterschied und Wasser; gelandet steht das Schiff auf der Ebene durch die vier Bodenpunkte. Für das Laufen ist der Rumpf eine Reihe von Kugeln (`Body.setMoving`).
- **Schiffsmodell** (`src/ship/model.ts`, `designs.ts`, seit 0.1.21): Die Entwürfe aus dem Schiffs-Mockup (`schiff.html`) sind Funktionen, die aus Grundformen ein Schiff bauen und die beweglichen Teile zurückgeben: Kanzel mit Scharnier, schwenkbare Triebwerke mit Flammen, Beine, Antenne, Positionslichter und Augen. `ShipModel` bewegt diese Teile für jeden Entwurf gleich. `SHIP_CHOICE` wählt den Entwurf im Spiel, seit 0.1.21 den Rochen. Jeder Entwurf hält sich an die Hülle von `flight.ts`.
- **Kamera im Schiff** (`src/ship/camera.ts`): Verfolgerkamera mit weichem Nachziehen (der Versatz zum Schiff wird geglättet, nicht die Position, damit sie bei 150 m/s nicht zurückfällt) oder Cockpit.
- **Innenräume und Höhlen** (Test im Vertical Slice, Roadmap Phase 5): Das Gelände ist ein Höhenfeld und kann keine Überhänge. Ein Höhleneingang ist deshalb ein eigenes Modell an einem Ort aus `sites/`, das ein Stück Hang abdeckt; dahinter liegt ein handgebauter Raum mit eigenen einfachen Kollisionsformen (Boden, Wände als Quader und Kugeln). Im Raum zählt die Höhenfunktion nicht, die Schwerkraft zeigt weiter zum Mittelpunkt.
- **Tiere:** Zustandsmaschinen aus Daten (`src/data/creatures/`), ein System `systems/creatures.ts` reagiert über den Ereignisbus auf Scan-Puls, Landung, Nähe und Tageszeit. Bewegung prozedural, ohne Skelett; weit entfernte Tiere werden seltener gerechnet.

## 5. Darstellung

- **Toon-Look** (Look D aus dem Stil-Mockup, `src/render/look.ts`, seit 0.1.13): `MeshToonMaterial` mit eigenem Shader-Einschub. Drei Lichtstufen mit leicht weichen Kanten, etwas Randlicht (nicht auf dem Boden), dazu eine Farbkorrektur aus Sättigung, Kontrast und Verstärkung am Ende jedes Materials, ohne Durchgang über das ganze Bild. Die Uniforms teilen sich alle Materialien. Kuppel, ferne Planeten und Lufthülle tragen dieselbe Korrektur; die Lufthülle, die über den Boden addiert wird, bekommt eine passende Form (`lookOver`), damit die Summe korrigiert ist wie ein ganzes Bild. Farben kommen aus einer Palette pro Planet, nicht aus Texturen. Am Boden verblasst die Ferne im Dunst des Planeten (`sky.haze`), der sich mit der Höhe über Grund zum gewöhnlichen Nebel öffnet.
- **Biome** (`src/render/biome.ts`, seit 0.1.15): Ein Feuchtefeld aus Rauschen, Höhe und Nähe zum Meer, das die Bodenfarbe (`palette.ts`, auch in den Geländeworkern) und die Streuung der Pflanzen (`world/scatter.ts`) gemeinsam lesen. Feucht heißt Wald, trocken heißt Savanne; dazu kommt ein Strand mit wechselnder Breite. Es dient nur der Darstellung, muss also nicht über Browser hinweg bitgenau sein, und ändert keine Höhe.
- **Wasser** (`src/render/water.ts`, seit 0.1.17): Das Meer ist eine Kugelschale; die Farbe der Tiefe, den Schaum am Strand und den feuchten Sand rechnet der Boden-Shader aus seiner eigenen Höhe über dem Meer. Die Oberfläche ist je nach Blickwinkel klar bis spiegelnd (Fresnel), mit Wellenlinien und Glitzern aus Rauschen. Keine Tiefentextur, kein zusätzlicher Durchgang. Den Mittelpunkt des Planeten relativ zum Auge setzt `Body.placeWater()` in jedem Bild.
- **Nahdetail** (`src/render/detail.ts`, seit 0.1.16): Im Boden-Shader liegen bis 45 m Flecken und Tupfer aus Wertrauschen über der Grundfarbe, die Normalen bleiben unverändert. Das Rauschen braucht eine feste Lage auf dem Planeten, der Shader kennt aber nur Lagen relativ zum Auge. Deshalb rechnet die CPU das Auge modulo 1024 m in doppelter Genauigkeit (`setDetailOrigin`) und der Shader addiert es. So bleiben die Zahlen klein, und weil sich das Rauschen alle 1024 m wiederholt, sieht man den Sprung des Ursprungs nicht.
- **Outlines:** *Mit Look D vorerst nicht vorgesehen (11.12.2026); falls doch:* zuerst als Inverted Hull für nahe Objekte (Objekt ein zweites Mal leicht vergrößert, dunkel, mit umgedrehten Flächen), ohne zusätzlichen Durchgang. Die GPU des M2 rendert in Kacheln; jeder Vollbild-Durchgang, der Tiefe und Normalen liest, kostet dort viel Speicherbandbreite. Nachbearbeitung aus Tiefen- und Normalenkanten nur, wenn der Look sie braucht. **[Spike]** Kosten auf dem M2 messen; Rückfallebene ist ein Verzicht auf Outlines für das Terrain.
- **Atmosphäre** (`src/render/scatter.ts`, seit 0.1.12): eine Hüllkugel bis an das Ende der Luft mit Einfachstreuung nach Rayleigh (blau, rote Abende) und Mie (Schein um die Sonne). Das Modell hat außerdem Ozon und einen geschätzten Anteil mehrfach gestreuten Lichts, damit der Himmel abseits einer tiefen Sonne blau bleibt. Der Schatten des Planeten ergibt die Nachtseite.
  - Längs des Blickstrahls liegen 8 Stützpunkte. Der Weg zur Sonne wird nicht abgelaufen, sondern mit der Chapman-Funktion geschätzt (Näherung nach Schüler).
  - Die Hülle legt sich mit ONE + SRC_ALPHA über das Bild: Sie addiert das gestreute Licht und dämpft, was dahinter liegt. Von innen zeigt sie ihre Rückseiten, von außen ihre Vorderseiten.
  - Dasselbe Modell läuft in TypeScript auf der CPU. Daraus kommen in jedem Bild die Farbe des Dunstes zum Horizont in Blickrichtung, die Farbe des Sonnenlichts (warm bei tiefer Sonne, nachts keins), das Himmelslicht (nachts dunkelblau) und ab wann die Sterne zu sehen sind.
  - Die Werte stehen als Daten am Planeten (`sky.air`). Zwei davon sind Stilmittel für den kleinen Planeten: Tiefes Sonnenlicht durchquert die Luft wie über einem zwölfmal größeren Planeten, damit die Abende golden werden. Und über dem Boden zeigt sich von außen nur ein Teil des Dunstes, weil der Toon-Boden dunkler ist als echter sonnenbeschienener Boden.
  - Körper ohne Luftdaten behalten die alte Kuppel und den dünnen Rand.
- **Himmel** (`src/render/sky.ts`, seit 0.1.1): Kuppel um die Kamera (Horizont zu Zenit, Sonnenschein), Sterne als Punkte mit fester Saat, die Sonne als additive Leuchtscheibe, die anderen Planeten als beleuchtete Scheiben auf einer Kugel von 60 km Radius. Die Lage kommt aus `src/universe/orbits.ts` (Kreisbahnen als Funktion der Spielzeit, Mira steht im Ursprung). Ein Wert `atm` (1 am Boden, 0 über `sky.top`) blendet Kuppel, Nebel und Umgebungslicht aus und Sterne und den Atmosphärenrand ein. Sterne und Sonne sind additiv und werden mit den undurchsichtigen Dingen gezeichnet, damit das Gelände sie verdeckt. Pip ist seit 0.1.8 ein echter Körper mit Gelände, Landen und Laufen (`src/data/planets/pip.ts`, Abschnitt 2.2).
- **Künstlicher Horizont** (`src/ui/horizon.ts`, seit 0.1.2): eine Kugel pro Bildpunkt in einer 2D-Canvas (112 × 112, etwa 0,3 ms), ohne zweiten WebGL-Kontext; Marken und Skalen darüber mit Canvas-Pfaden. Prinzip aus Oliversums `src/ui/navball.ts`.
- **Startorte** (seit 0.1.31, `src/data/sites/`, `goTo` in `src/main.ts`): Elf Orte mit Art `start` (Absturzstelle, Ankerpunkt der Körper) oder `spawn` (Stele, Ufer auf Mira, Tiefland und Hochland auf Pip, Dorn, Esse und Glas). Der Startbildschirm listet sie; ein Klick setzt den Körper als Bezugssystem, Schiff und Figur stehen dort. Ferne Körper werden dafür gebaut. Das Gelände ebnet jeder Ort wie die Absturzstelle, deshalb Generator Version 5. Ein neues Schiff nach einem Absturz steht am ersten Startort des Körpers, auf dem man ist (`homeSpot`).
- **Notruf** (`rescue` in `src/main.ts`, seit 0.1.3): blendet 0,35 s ab, stellt Schiff und Spieler an den zuletzt gewählten Startort (seit 0.1.31; vorher die Absturzstelle), wartet mit `ready = false`, bis der Boden dort steht, und blendet wieder auf. Ein laufender Absturz endet damit.
- **Eingabe und feste Schritte** (seit 0.1.3): Die Physik rechnet in festen Schritten von 1/120 s. Ein Bild, das kürzer ist als ein Schritt (Bildschirme mit 120 Hz, ein kurzes Bild nach einem langen), rechnet keinen Schritt. Einzeldrücke (G, L) und die Mausbewegung warten deshalb in `pend`, bis ein Schritt sie verbraucht; vorher gingen sie in solchen Bildern verloren.
- **Ton** (`src/audio/`, seit 0.1.1): alles mit Web Audio erzeugt, ohne Dateien. `sound.ts` verteilt auf die Teile und spielt Fahrtwind, Aufsetzen und Hinweistöne. `ambience.ts` ist die Klangfläche: Betten aus gefiltertem Rauschen für Wind, Blätter, Brandung und Zikaden, dazu Rufe, die auf der Uhr des AudioContext etwas im Voraus geplant werden. `steps.ts` macht Schritte nach dem Boden, `engine.ts` das Triebwerk und `music.ts` die Musik (Flächenakkorde, Glocken, Signalmotiv, Hall). Die Stile sind die aus dem Klang-Mockup (`klang.html`); welcher gilt, steht in `STYLE` in `sound.ts`. Was um den Hörer liegt (Meer, Wald, Savanne, der Boden unter den Füßen), liest `src/world/surroundings.ts` aus `render/biome.ts`. Der AudioContext entsteht beim ersten Klick; Ton und Musik sind einzeln schaltbar (`src/settings.ts`, im `localStorage`).
- **Vegetation und Steine:** Gestreut in Zellen der Würfelkugel (64 × 64 pro Seite, auf Mira etwa 150 m), jede Zelle aus eigenem Seed, damit ein Ort immer gleich aussieht. Zellen im Umkreis von etwa 650 m werden gehalten, neue entstehen mit Zeitbudget pro Frame. Pro Art ein `InstancedMesh` mit Matrizen relativ zu einem Anker nahe dem Spieler (float32 bleibt genau); Reichweite je Art: Bäume 650 m, Palmen 500 m, Felsen 450 m, Büsche 350 m, Leuchtkolben 220 m, Gras 110 m. Die Formen der sechs Pflanzenarten stehen in `src/world/plants.ts` (seit 0.1.19); die leuchtenden Teile sind ein eigenes `InstancedMesh` ohne Licht mit denselben Matrizen, das nachts heller wird und innerhalb des Scan-Rings aufleuchtet. Stämme und große Felsen im Umkreis von 120 m sind Kugel-Hindernisse für die Bewegung (`src/world/scatter.ts`).
- **Schatten** (`src/render/shadow.ts`, seit 0.1.17): eine Schattenkarte (2048²) nur im Nahbereich. Ihr Kasten liegt auf dem Boden vor dem Blick, wächst mit der Höhe über Grund in Stufen von 25 % (±70 bis ±480 m), rastet im Bezugssystem des Planeten auf seinem Texelraster ein und blendet über die äußeren 12 % aus (ein Einschub in `shadowmap_pars_fragment` von three.js).
- **Wasser auf Mira:** Kugelschale mit Toon-Shader, seit Phase 5b doppelseitig: von oben nur die Außenseite, unter Wasser nur die Innenseite (`discard` über das Uniform `uUnder`, kein zweites Material und kein neues Programm). Die Figur schwimmt unter `seaLevel` (`src/player/walker.ts`, `swimVelocity`): keine Schwerkraft und kein Auftrieb (ohne Taste bleibt die Figur auf ihrer Tiefe), Blickrichtung mit der Neigung nach oben oder unten, Leertaste steigt, C taucht. Auf dem Grund geht sie im Wasser langsamer (2,6 m/s).
- **Unter Wasser (Phase 5b, Tauch-Test):** Liegt das Auge unter `seaLevel`, wird die Himmelskugel ausgeblendet, der Nebel nimmt die Farbe der Tiefe und wird mit der Tiefe kürzer, Sonne und Himmelslicht fallen mit `exp(−Tiefe/9 m)` ab und werden bläulich (`src/main.ts`, Abschnitt nach dem Licht). Der Ton läuft durch einen Tiefpass (`src/audio/sound.ts`, 20 kHz bis 800 Hz, `SoundFrame.submerged`). Der Fischschwarm (`src/world/fish.ts`) ist eine Instanz aus 40 Fischen, auf einem Punkt in 5 bis 9 m Tiefe nahe dem Startplatz gesucht. Lichtmuster am Boden seit 0.1.32 als additive Flecken auf dem Grund (`src/render/caustics.ts`). **Noch offen:** das vorab gebaute Material nach Abschnitt 10 ist nicht eingerichtet, die Spitzen beim Eintauchen sind noch nicht geklärt (`docs/tauchen/`).
- **Pflanzen und Tiere unter Wasser** kommen aus derselben Streuung nach Tiefe statt Feuchte (Phase 5b, nach dem Tauch-Test).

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
  core/        Hauptschleife, Spielzeit, Ereignisbus, Eingabe, Tastenbelegung (`keys.ts`)
  universe/    Körper, Bahnen, Bezugssysteme
  gen/         Rauschen, Hash, Höhenfunktion (rein, ohne Three.js)
  terrain/     Quadtree, Chunk-Verwaltung, Worker
  render/      Materialien, Palette, Biome, Atmosphäre
  player/      Bewegung zu Fuß, Kamera, Werkzeug
  ship/        Flugmodell, Landung, Signal-Empfänger
  world/       Streuung von Pflanzen, Erzen, Orten; Kreaturen
  systems/     Scanner, Codex, Inventar, Baupläne, Gefahren, Module, Rätsel
  audio/       Klangflächen, Effekte
  save/        Spielstand, Versionierung
  ui/          HUD, Codex, Inventar, Karte, Menü
  data/        planets/, sites/, items, Baupläne, Erkenntnisse
```

Regeln:
- `gen/` kennt weder Three.js noch den DOM. Es läuft im Worker und im Test identisch.
- Systeme reden über den Ereignisbus miteinander („Objekt analysiert“, „Erkenntnis gewonnen“), nicht direkt. Laufen und Schiff sind Bewegungsmodelle, keine Systeme in diesem Sinn: `main.ts` schaltet zwischen ihnen um. Der Bus steht seit Phase 1b (`src/core/bus.ts`, die Ereignisse in `src/core/events.ts`): Scanner und Codex reden über ihn, `main.ts` hängt Töne, Meldungen und Markierungen daran.
- Spielinhalte (Gegenstände, Baupläne, Erkenntnisse, Orte) sind Daten in `data/`, kein Code.
- Deterministisch: Gleiche Adresse und gleiches Gelände ergeben denselben Ort für alle. Zeitabhängiges (Tag, Gezeiten, Ausbrüche, Finsternisse) folgt aus der Spielzeit und den Bahnen, nie aus Zufall zur Laufzeit. Der feste Zufall der Streuung (Seed) zählt nicht als Zufall in diesem Sinn.

## 7. Spielstand

- IndexedDB, ein Dokument pro Spielstand, mit `saveVersion` und `GENERATOR_VERSION`.
- Seit 0.1.26 (`src/save/store.ts`): Der Codex liegt als Dokument `codex` mit `saveVersion` 2 (Einträge mit Name, Fundort-Adresse, Datum, Foto und Bewertung). Version 1 (nur die Ids) wird beim Laden übernommen.
- Inhalt: Spieler- und Schiffsposition (Körper + lokale Koordinaten), Inventar, Codex, Baupläne, Rätselzustände, platzierte Module, Liste abgebauter Objekt-IDs.
- Objekt-IDs sind deterministisch: Körper + Chunk-Adresse + laufende Nummer aus der Streuung.
- Migrationen pro `saveVersion`, mit Tests gegen alte Beispielstände.

## 8. Browser-Besonderheiten

- **Pointer Lock:** ESC beendet ihn immer und lässt sich nicht abfangen. Das Pausenmenü öffnet sich deshalb beim Ereignis `pointerlockchange`. Das Menü (`ui/menu.ts`) gibt die Maus frei, solange es offen ist (`exitPointerLock`), damit der Systemzeiger erscheint und Klicks und Mausrad die Seiten erreichen. Beim Schließen mit der Maus (Klick auf Weiter) fängt das Spiel die Maus wieder; lehnt der Browser das ab, pausiert das Spiel mit dem Startbildschirm. Schließt Esc das Menü, fragt das Spiel nicht nach dem Mausfang (`resumeGame` in `main.ts`): es läuft ohne Lock weiter, und erst ein Klick aufs Spiel holt ihn zurück.
- **TAB** und andere Tasten mit Standardverhalten werden im Spiel unterdrückt; Cmd-Kombinationen werden nie belegt.
- **Ton** startet erst nach der ersten Nutzereingabe (Startbildschirm mit dem Knopf „Start“).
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

**Messskript** (seit 0.0.2, nach Oliversums `scripts/messung.mjs`): `npm run messung` baut das Spiel, startet es in Chrome mit Fenster und ohne 60-Hz-Bremse (über `playwright-core`) und misst die Zeit bis spielbereit, 10 s Stehen am Startplatz, einen Abstieg aus 20 km auf 200 m über Grund und einen Tiefflug in 120 m Höhe mit 150 m/s; dabei wird die Figur auf einer festen Bahn versetzt. Seit 0.1.4 folgen vier Strecken mit dem Schiff und dem echten Flugmodell: Start und Steigflug (25 s), Sturzflug mit Boost auf 150 m über Grund (25 s), Tiefflug mit 150 m/s in 120 m Höhe mit einer Kurve (20 s) und die Landeautomatik bis zum Aufsetzen. Ein Pilot im Browser (`window.frontier.drive`) setzt dafür vor jedem Physikschritt die Eingaben, wie Tastatur und Maus es täten; die Folgekamera bleibt dabei. Zu jeder Strecke stehen Dauer, Zustand, Höhe und Tempo am Ende im Ergebnis, damit ein Absturz oder eine misslungene Landung auffällt, und `lange_bilder` nennt, wann Bilder über 30 ms kamen. Das Ergebnis landet in `messungen/<version>.json` und wird mit der vorigen Version verglichen. `--query "&terrain=main"` misst eine Variante unter eigenem Namen. Das Spiel meldet über `window.frontier.ready`, wann der Boden um den Spieler steht.

Seit 0.1.12 zählt das Spiel die Shader-Programme, die es nach dem Vorbauen (`warmUp`) noch bauen muss (`window.frontier.newPrograms`, dazu eine Warnung in der Konsole mit Körper, Höhe und Programmschlüssel). Die Messung sammelt sie unter `neue_programme` und nennt sie am Ende. Die Liste soll leer bleiben: Jeder Eintrag ist ein Material, das `warmUp` übersehen hat, und kann ein Bild 50 ms und länger aufhalten. `--schonend` lässt Chrome seine 60-Hz-Bremse. Das macht viel weniger Last, der Lüfter bleibt ruhig. Ein solcher Lauf findet Hänger und neue Programme, taugt aber nicht für die Zeit pro Bild. Er bekommt einen eigenen Dateinamen und wird nur mit seinesgleichen verglichen.

**Erste Messung (0.0.2, M2, 8.12.2026):**

| | Worker | Hauptthread |
| --- | --- | --- |
| Start bis spielbereit | 1,42 s | 1,51 s |
| Startplatz: Mittel / 5 % / längstes | 3,1 / 4,2 / 9 ms | 3,0 / 4,2 / 11 ms |
| Abstieg | 2,0 / 3,9 / 54 ms | 2,0 / 4,1 / 53 ms |
| Tiefflug 150 m/s | 2,7 / 4,6 / 8 ms | 2,7 / 6,6 / 13 ms |

Auf Mira mit 5 km Radius hält schon der Hauptthread das Budget; die Worker glätten vor allem die langsamsten Bilder im Tiefflug. Gebraucht werden sie mit schnellerem Schiff, Pip und weiteren Körpern. Der eine Hänger um 54 ms im Abstieg kommt in beiden Varianten vor, liegt also nicht am Gelände. Geklärt in 0.1.4: Es war das erste Zeichnen von Pip (siehe unten, Shader vorbauen).

**Gefunden mit den Schiffsstrecken (0.1.4):**

- **Shader vorbauen** (`warmUp` in `src/main.ts`): Ein Programm wird im Browser erst beim ersten Zeichnen fertig gelinkt, und Three.js wartet dann darauf. Pip kam so im Abstieg zum ersten Mal ins Bild und hielt ein Bild 145–165 ms an, die Triebwerksflammen beim ersten Abheben gut 50 ms. Weder `compile` noch `compileAsync` allein helfen. Deshalb zeichnet das Spiel nach dem Laden einmal je Material ein Objekt, sichtbar und ohne Wegschneiden, alles andere verborgen; das Bild wird nie gezeigt. Das kostet beim Start etwa 0,1 s.
- **Streuung hochladen** (`src/world/scatter.ts`): Beim Neuaufbau (alle 40 m Bewegung) gingen die vollen Puffer für 23 000 Dinge (1,5 MB) zur Grafikkarte, einmal mit 28 ms in `bufferSubData`. Jetzt nur der belegte Teil (`addUpdateRange`).
- **Eingaben in Bildern ohne Physikschritt** (seit 0.1.3, siehe Abschnitt 5): Die Messung läuft ohne 60-Hz-Bremse mit über 500 Bildern pro Sekunde; der Pilot setzt die Eingaben deshalb je Physikschritt, nicht je Bild.
- Offen, nur im künstlichen Abstieg der Figur (Sturz mit bis zu 2000 m/s): ein Bild mit 55 ms beim Sprung von der Absturzstelle in 20 km Höhe, gelegentlich Bilder bis 77 ms um 4–5 km Höhe (in drei Profil-Läufen nicht aufgetreten, Ursache noch nicht geklärt) und 35–40 ms am Ende, wenn viele feine Kacheln, die Streuung und die Grafikkarte zusammenkommen. Mit dem Schiff kommt dieses Tempo nicht vor.

**Messung 0.1.4 (M2, 10.12.2026), Mittel / 5 % / längstes Bild:** Start bis spielbereit 1,09 s (0.1.3: 1,01 s, der Unterschied ist das Vorbauen der Shader). Schiff: Start und Steigflug 2,0 / 3,1 / 13 ms, Sturzflug 2,0 / 2,8 / 8 ms, Tiefflug mit Kurve 2,3 / 3,2 / 13 ms, Landeautomatik 2,5 / 3,7 / 10 ms (gelandet nach 22,6 s). Vor den Korrekturen lagen die längsten Bilder bei 54 ms (Abheben) und 72 ms (Landeautomatik).

**Prüfen ohne Hand:** `?autostart` an der Adresse überspringt den Startbildschirm, für Bildschirmfotos und Messungen mit Chrome ohne Fenster.

## 11. Übernahme aus Oliversum

[Oliversum](https://github.com/elmohuppi-stack/oliversum) ist ein Schwesterprojekt mit demselben Stack. Teile werden **kopiert und vereinfacht**, nicht als gemeinsames Paket geteilt.

Stand der Übersicht: Oliversum 0.6.40 vom 8. Dezember 2026. Die Spalte „Phase“ sagt, wann ein Teil übernommen wird.

| Teil | Herkunft in Oliversum | Phase | Stand und Änderungen |
| --- | --- | --- | --- |
| Würfelkugel mit Quadtree, 32 × 32 Zellen, Skirts, Zeitbudget pro Frame | `src/world/terrain.ts` | 0 | übernommen: `src/terrain/terrain.ts`, Höhenfunktion aus `gen/`, Toon-Material |
| Seed-Zufall (mulberry32), Simplex-Rauschen, fBm, Grate | `src/world/noise.ts` | 0 | übernommen: `src/gen/noise.ts`, ohne `Math.pow`, `Math.cos`, `Math.acos` |
| Version mit Commit und Baudatum | `vite.config.ts` | 0 | übernommen |
| Gelände in Web Workern, nächste Kachel zuerst | `src/world/chunkData.ts`, `terrain.worker.ts`, `terrainPool.ts` | 0 | übernommen in 0.0.2: ein Körper je Quelle, Worker baut Höhe und Farbe aus den Daten |
| Messskript mit Vergleich zur vorigen Version | `scripts/messung.mjs` | 0 | übernommen in 0.0.2: eigene Messstrecken (Startplatz, Abstieg, Tiefflug) |
| Geomorphing: Kacheln gleiten in die Form der feineren Stufe statt zu springen | `src/world/terrain.ts` (seit 0.6.10) | 1 | übernommen: `chunkData.ts` (Form, Normale und Farbe der Elternkachel je Ecke), Shader-Einschub ins Toon-Material in `terrain.ts`; ohne Fernkarten und Detail pro Bildpunkt; im Debug-Panel und mit `&morph=off` abschaltbar |
| Folgekamera mit Nachziehen, festgebunden und frei | `src/view/camera.ts` | 1 | nur Folgekamera und Cockpit, ohne Navball-Bezug |
| Himmel mit Sonne und Sternen, Atmosphärenrand aus dem All | `src/world/sky.ts` | 1 (Himmel), 2 (Rand) | Farben aus der Palette des Planeten, Toon-Look |
| Notruf: Schiff und Spieler zurück zum Startplatz | `src/main.ts` | 1 | übernommen in 0.1.3: N zweimal statt Knopf, ohne Mannschaft, Menü und Weltraumcenter, nur zurück zum Startplatz (später auch zum Habitat) |
| Griff der Füße bei wenig Schwerkraft: 25 m/s² × max(0,35; √(g / 9,81)) | `src/astro/astronaut.ts` (seit 0.6.14) | 2 | für Pip; Stolpern ab 7 m/s nur, wenn es sich gut anfühlt |
| Kreisbahnen der Körper als Funktion der Zeit | `src/systems/kepler.ts` | 2 | nur die Bahnen der Körper, **keine** Bahnmechanik für das Schiff; umgesetzt als Kreise in `src/universe/orbits.ts`, mit Bahngeschwindigkeit für den Wechsel |
| Veröffentlichen in der Spielesammlung | `scripts/to-games.sh` | 2 | Rücklink, Impressum, Datenschutz, relative Pfade (`base: './'` ist schon gesetzt) |
| Fernbild der Körper in Workern backen, im Browser behalten | `src/world/bake.ts`, `bakePool.ts`, `farCache.worker.ts` | 2, nur bei Bedarf | erst wenn die Messung zeigt, dass ferne Körper zu grob oder zu teuer sind |
| Planetenwerkstatt: ein Körper aus festen Blicken, Regler, Falschfarben, Bildschirmfoto per Skript | `werkstatt.html`, `src/tools/werkstatt.ts`, `scripts/werkstatt.mjs` | 3 | übernommen (11.12.2026), vereinfacht: ohne Fernbild und Entfernungsleiter; Falschfarben im Boden-Shader statt gebacken, Messwerte über 6000 Punkte; für Palette und Biome |
| Ton und Musik im Browser erzeugt (Web Audio), ohne Dateien | `src/audio/sound.ts`, `music.ts` | 3 | als Grundlage für Klangflächen; beantwortet Frage 7 |
| Detail pro Bildpunkt aus der Nähe (Körnung, kleine Unebenheiten) | `src/world/terrain.ts` (seit 0.6.13) | 3 | übernommen (11.12.2026) als Nahdetail in `src/render/detail.ts`, angepasst an den Toon-Look: nur die Farbe (Flecken und Tupfer mit fester Kante), keine Unebenheiten in den Normalen |
| Spielstand mit Versionsnummer, Autosave, Export/Import | `src/save.ts` | 4 | IndexedDB statt localStorage; nur Abweichungen vom Seed speichern |
| Tastenbelegung mit Konfliktprüfung je Lage | `src/input/bindings.ts` | 6 | übernommen (0.1.47) als `src/core/keys.ts`: Bereiche statt Lagen (zu Fuß, im Schiff, im Flug, Karten), Tausch bei Doppelbelegung, Escape, F2 und Browser-Tasten bleiben frei; Maustasten und Pfeiltasten sind fest |
| Grafikstufen Hoch, Mittel, Niedrig (Pixeldichte, Schatten, Geländedetail) | `src/settings.ts`, `src/main.ts` (seit 0.6.37) | 6 | ohne Touch-Vorauswahl |

**Bewusst nicht übernommen:** Einflusssphären und Kepler-Vorhersage für das Schiff, Navball, Manöverknoten, Treibstoff, Starrkörper-Physik für Schiff und Astronaut, Multiversum-Generator, Weltraumcenter, Mannschaft und mehrere Flugkörper, Ringe und Asteroidengürtel, Touch-Steuerung (Mobilgeräte sind laut VISION nicht in v1). Auch die Drehung der Körper mit Scheinkräften (`src/physics/spin.ts`) entfällt: Im mitdrehenden System aus Abschnitt 2.2 steht der Boden still. Sie dienen Oliversums Kern (Können beim Fliegen), nicht FRONTIERs (Verstehen). Code aus Benweltall wird nicht übernommen (eine Datei, Three.js r128); von dort stammt nur die Bestätigung, dass das mitdrehende Bezugssystem aus Abschnitt 2.2 sich gut anfühlt.

**Lehren aus Oliversum:**
- Spielstände dürfen keine Kopie der kuratierten Daten enthalten, nur Abweichungen. Oliversum hatte eine veraltete Kopie seines Standard-Systems im Browser, in der der neue Mond fehlte.
- Bei wenig Schwerkraft greifen die Füße schlecht, Gehen wird zäh. Für Pip einen Mindestgriff vorsehen.
- `Strg` als Taste vermeiden: Unter Windows schließt Strg+W den Tab. FRONTIER nutzt dafür C.
- Pole, Gelände und Orte von Anfang an im Körpersystem auf die Drehachse legen. Oliversum hat die Drehung nachträglich eingebaut und musste dafür Gelände, Basis und Spielstände umstellen.
- Oliversum zieht wahrscheinlich nach Godot um, sobald es Module bekommt; die Browserversion wird danach kaum noch verbessert. Übernommen wird deshalb vom Stand 0.6.40 an, ohne auf spätere Verbesserungen zu warten.

## 12. Bekannte Risiken

| Risiko | Gegenmaßnahme |
| --- | --- |
| Ruckler beim Nachladen von Chunks | Worker (seit 0.0.2), Budget pro Frame, Vorladen in Flugrichtung; mit `npm run messung` prüfen |
| Sichtbare Detailsprünge im Gelände | Skirts, Geomorphing aus Oliversum (übernommen in Phase 1) |
| Outlines zu teuer oder flimmernd | Nur Nahbereich, sonst weglassen |
| Flugmodell fühlt sich schwammig an | Früh testen, Werte zur Laufzeit über ein Debug-Panel einstellbar |
| Generator ändert sich und verschiebt handplatzierte Orte | Golden Tests, Orte über Breite/Länge statt Höhe definieren |
| Inhalt wird zu viel für 5 Stunden pro Woche | Gestaffelte Veröffentlichung, harte Obergrenzen je Planet im GDD; Vertical Slice auf Mira vor weiterem Inhalt |
| Höhlen passen nicht ins Höhenfeld | Eingang als Modell, Innenraum als eigener Raum; im Vertical Slice zuerst klein testen |
| Neuer Meeresgrund verschiebt Höhen | Nur unter dem Meeresspiegel ändern, Golden Tests für Land unverändert lassen; `GENERATOR_VERSION` erhöhen, Ortsadressen `v3` weiter mit der alten Version auflösen |
| Unterwasser wird zu teuer oder ruckelt beim Eintauchen | Kurze Sicht spart Gelände; Materialien vorbauen; eigene Messstrecke |
