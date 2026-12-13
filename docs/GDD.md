# Game Design Document

Stand: 2026-12-10 · gehört zu [VISION.md](VISION.md)

Alle Namen sind Arbeitsnamen. Zahlen sind Startwerte für den Prototyp und werden beim Spielen justiert.

## 1. Ausgangslage und Geschichte

Du bist ein unabhängiger Explorer. Ein unbekanntes Signal stört deinen Anflug, du landest hart auf dem Planeten **Mira**. Antrieb, Pulsantrieb und Schutzsysteme sind ausgefallen.

Das Signal stammt von den **Kartografen**, einer verschwundenen Zivilisation. Auf jedem Himmelskörper liegt ein Fragment ihrer Nachricht. Zusammengesetzt führen die Fragmente zum **Relais**, einer Anlage auf dem Vulkanplaneten. Wer es aktiviert, öffnet das Sprungtor – und damit das Universum jenseits des Heimatsystems.

Das Ende von v1 ist also zugleich die Begründung für das spätere prozedurale Universum.

Erzählt wird ohne Dialoge und NPCs, über drei Quellen:
- **Fundorte:** Ruinen, Wracks, Maschinen der Kartografen
- **Signal-Fragmente:** kurze Audio- und Symbolfolgen
- **Schiffscomputer:** kommentiert Entdeckungen knapp und trocken (nur Text, in v1 keine Sprachausgabe)

## 2. Das Heimatsystem

Eine Sonne, vier Planeten, ein Mond. Die Maße sind bewusst klein: Krümmung ist sichtbar, Flüge dauern Minuten statt Stunden.

| Körper | Typ | Radius | Gefahr (Tor) | Eigene Regel | Hauptrohstoffe |
| --- | --- | --- | --- | --- | --- |
| **Mira** | Terrestrisch | 5 km | keine | Tag/Nacht: manche Wesen und Pflanzen sind nur nachts aktiv | Eisen, Kupfer, Organisches |
| **Pip** | Mini-Mond von Mira | 300 m | Vakuum (Anzug reicht) | Niedrige Schwerkraft, in einer Minute umrundbar | Silizium |
| **Dorn** | Wüste | 4 km | Hitze am Tag | Tageshitze: nur nachts, im Schatten oder mit Hitzeschutz I begehbar; Sandstürme stören den Scanner | Silizium, Kupfer |
| **Glas** | Eis | 4 km | Kälte | Resonanz: Kristalle reagieren auf den Scan-Puls | Kristalle, seltene Gase |
| **Esse** | Vulkan | 3 km | Starke Hitze, Ascheregen | Ausbruchszyklus: alle ~15 Minuten, legt Mineralien frei und sperrt Wege | Seltene Mineralien, Kristalle |

Reihenfolge der Erschließung: Mira → Pip → Dorn → Glas → Esse.

### Entfernungen und Geschwindigkeiten (Startwerte)

| Größe | Wert |
| --- | --- |
| Laufen / Rennen | 4 m/s / 7 m/s |
| Schiff in der Atmosphäre | bis 150 m/s |
| Schiff im All | bis 2 km/s |
| Pulsantrieb | bis 30 km/s |
| Atmosphärenhöhe | Mira: der Himmel verblasst zwischen 0,6 und 3,5 km über Grund zu Schwarz, darüber beginnt das All (bis 0.1.21: 1,2 und 7 km) (Daten des Planeten, `sky.fadeStart` und `sky.top`) |
| Abstand Mira – Pip | 15 km |
| Abstand benachbarter Planeten | 300–800 km |

Ziel: Oberfläche bis All in etwa 30 Sekunden, Planet zu Planet mit Pulsantrieb in etwa einer Minute.

## 3. Der Kreislauf

1. **Ankommen** – ein neuer Ort, eine neue Regel
2. **Beobachten** – scannen, fotografieren, ausprobieren
3. **Verstehen** – der Codex zieht einen Schluss und schaltet einen Bauplan frei
4. **Bauen** – Upgrade oder Modul aus gezielt gesammelten Ressourcen
5. **Weiterkommen** – ein Tor öffnet sich: eine Region, ein Planet, ein Rätsel

Ein Durchlauf soll 20–40 Minuten dauern. Jeder Durchlauf endet mit etwas, das vorher unmöglich war.

## 4. Scanner, Kamera und Codex

### Scanner (F)
- Ein sichtbarer Ring breitet sich aus (Reichweite 60 m, später 150 m).
- Getroffene Objekte werden als „Unbekannt“ markiert, sortiert nach Kategorie: Mineral, Pflanze, Tier, Struktur, Signal.
- **Der Puls verändert die Welt:** nachtaktive Pflanzen leuchten auf, scheue Tiere fliehen, neugierige kommen näher, Resonanzkristalle klingen.

### Analyse (Objekt anvisieren, E halten)
- Aus der Nähe (unter 5 m) wird ein unbekanntes Objekt in zwei Sekunden analysiert und im Codex eingetragen.

### Kamera (R)
- Ein Foto vervollständigt den Codex-Eintrag. Seit 0.1.26 bewertet R den bekannten Fund im Bild nach Entfernung (4 bis 25 m) und Bildmitte (0 bis 2 Punkte). Bei Tieren das Verhalten (fressen, schlafen, fliehen) folgt mit der Tierwelt.
- Ein gutes Foto gibt zusätzliches Wissen; es ist nie Pflicht für den Fortschritt.

### Codex (TAB)
- Einträge: Name (umbenennbar), Fundort als Adresse, Eigenschaften, Foto, Datum.
- **Erkenntnisse:** Der Codex verknüpft Einträge zu Schlüssen. Beispiel: Wärmekristall auf Dorn + Eiskristall auf Glas gescannt → Erkenntnis „Kristalle speichern Temperaturunterschiede“ → Bauplan Energiespeicher.
- **Offene Fragen:** Statt Quests zeigt der Codex, was noch unverstanden ist („Wozu dient die Maschine in der Ruine?“). Keine Marker in der Welt.
- **Jede offene Frage nennt einen Ort** (eine Region, einen sichtbaren Orientierungspunkt, eine Adresse), an dem man weiterkommt. Man weiß immer, wohin, nur nicht wie.

## 5. Fortschritt: Tore und Schlüssel

| Tor | Schlüssel | Woher kommt das Wissen |
| --- | --- | --- |
| Schiff hebt nicht ab | Triebwerk repariert | Wrackteile und Erze auf Mira scannen |
| Mira verlassen (über Pip hinaus) | Pulsantrieb repariert | Silizium von Pip, Signal-Fragment 1 |
| Dorn am Tag | Hitzeschutz I | Hitzeresistente Pflanze auf Dorn verstehen |
| Glas betreten | Heizsystem | Wärmekristalle von Dorn |
| Esse betreten | Hitzeschutz II, Aschefilter | Seltene Gase und Kristalle von Glas |
| Relais aktivieren | Alle vier Signal-Fragmente | Rätsel auf jedem Planeten |

Regeln:
- Jeder Bauplan braucht 2–3 Ressourcenarten und höchstens einige Minuten gezieltes Sammeln.
- Ungeschützt in einer Gefahrenzone läuft ein Schutzbalken ab (ca. 60 Sekunden). Ist er leer, wacht man beim Schiff oder Habitat wieder auf. Nichts geht verloren.

## 6. Ressourcen und Abbau

| Ressource | Vorkommen | Verwendung |
| --- | --- | --- |
| Eisen | Mira | Reparaturen, Module |
| Kupfer | Mira, Dorn | Elektronik |
| Silizium | Pip, Dorn | Sensoren, Scanner-Upgrades |
| Kristalle | Glas, Esse | Energie, Antriebe |
| Seltene Gase | Glas | Schutzsysteme |
| Organische Stoffe | Mira | Filter, Biotechnik |

- Ressourcen sind **einzelne Objekte** in der Welt (Erzbrocken, Kristallgruppen, Pflanzen). Das Terrain selbst wird nicht verformt.
- Abbau mit dem Werkzeug (linke Maustaste halten), das Objekt verschwindet und wird im Spielstand als abgebaut vermerkt.
- Inventar: einfache Stapel, 20 Plätze am Anzug, 40 im Schiff. Keine Gewichte.

## 7. Das Raumschiff

Ein kompaktes VTOL-Expeditionsschiff. Es ist Fahrzeug, Lager, Rücksetzpunkt und Träger des Signal-Empfängers.

**Aussehen (seit 0.1.21):** der **Rochen**, ein flacher Rumpf mit breiten Flügeln, die in den Rumpf übergehen, und einer langen Glaskanzel. Die Farben sind Cremeweiß, oben Türkis und Korallenrot. Zwei schlanke Triebwerke hinter der Flügelkante schwenken zwischen Schweben (nach unten) und Flug (nach hinten). Vorn sitzt ein Gesicht, das schläft, solange niemand im Schiff ist.

### Flugmodell (Arcade)
- Maus bestimmt die Richtung, das Schiff folgt mit leichter Trägheit.
- **Die Schubstufe wählt den Modus** (gebaut in Phase 1): W und S stellen das Wunschtempo ein. Unter 20 m/s schwebt das Schiff, darüber fliegt es. Der Übergang ist fließend, eine eigene Taste dafür gibt es nicht.
- **Schwebemodus** nahe am Boden: hält Höhe automatisch, bleibt waagerecht, treibt langsam in Blickrichtung. Landen mit G auf jeder ausreichend flachen Fläche: Die vier Füße dürfen höchstens 1,2 m Höhenunterschied haben, Wasser ist kein Landeplatz. Landen geht unter 40 m über Grund und langsamer als 10 m/s.
- **Flugmodus** in der Atmosphäre: schnelles Vorwärtsfliegen, die Flugbahn folgt der Nase, Querneigung in Kurven, automatische Stabilisierung zum Horizont.
- **Raummodus** im All: kein Horizont, freies Rollen, X bremst auf Stillstand.
- **Pulsantrieb**: nur im All, Ziel anvisieren und halten; bremst vor dem Planeten automatisch ab. Seit 0.1.22 fliegt er zum Ziel, das mit T oder auf der Systemkarte (M) gewählt ist, ohne Ziel zu dem Körper vor der Nase. Er erreicht auch Esse, Dorn und Glas und hält dort knapp über der Luft; seit 0.1.23 haben alle drei Gelände und man kann auf ihnen landen (Rohfassung: Wüste, Vulkan und Eis mit eigenem Himmel und eigenem Tag, ohne Rätsel, Wetter und Tiere).
- **Ziel und Systemkarte (seit 0.1.22):** T wählt den Körper vor dem Blick, sonst der Reihe nach den nächsten (zuletzt kein Ziel). Das Ziel hat am Bildschirm einen Rahmen mit Name und Entfernung, außerhalb des Bildes einen Pfeil am Rand. Die Anzeige unten nennt Entfernung zur Oberfläche, Annäherung und Ankunftszeit. Im All tragen alle Körper ihren Namen. Höhen zählen vom nächsten Körper, nicht mehr immer von Mira. M öffnet die Systemkarte: die Sonne mit den Bahnen der Planeten, daneben Mira mit Pip, das Schiff als Pfeil, und eine Liste mit Entfernung, Ankunftszeit und ob man landen kann. Ein Klick oder T wählt das Ziel.
- Leichte Berührungen mit Boden, Wasser, Bäumen oder Felsen lassen das Schiff abprallen. **Wer schneller als 20 m/s in eine Fläche hineinfliegt (gemessen quer zum Hang), zerstört das Schiff:** Explosion, ein paar Sekunden später steht ein neues Schiff an der Absturzstelle, der Spieler sitzt darin. Es geht nichts verloren (Designregel 5); sobald es Fracht gibt, bleibt sie erhalten.
- **Landeautomatik (L):** sucht nahe dem Punkt, an dem das Schiff zum Stehen käme, einen trockenen, ebenen Platz ohne Bäume, fliegt dorthin, sinkt über einen Trichter ab und landet. Jede eigene Steuerung (Schub, Steigen, Seitwärts, Bremsen, G, L) übernimmt wieder.
- **Künstlicher Horizont (H):** eine Kugel mit Himmel und Boden um das Schiff, Querneigungsskala, Himmelsrichtungen, Flugbahnmarke und Landeplatz der Automatik; darunter Kurs, Neigung und Steig- oder Sinkrate (nach Oliversums Navball).
- **Notruf (N, zweimal):** Hat man sich festgeflogen oder steht das Schiff unerreichbar, bringt ein Notruf Schiff und Spieler zurück zum Startplatz bzw. zum Habitat. Nichts geht verloren (Designregel 5). Der erste Druck fragt nur nach, erst ein zweiter innerhalb von vier Sekunden ruft. Wer im Schiff saß, sitzt danach im gelandeten Schiff, sonst steht man daneben (gebaut in 0.1.3).

### Signal-Empfänger
- Im Cockpit lässt sich eine Frequenz einstellen. Ein Fragment in Reichweite wird lauter und klarer, je genauer Richtung und Frequenz stimmen.
- So findet man Fragmente durch Peilen statt durch Marker.

### Upgrades
Triebwerk (Reparatur) → Pulsantrieb (Reparatur) → Scanner-Reichweite → Laderaum → Hitzeschild für Esse.

## 8. Funktionsmodule (Basenbau)

Module werden als fertige Gebäude platziert und richten sich an der Oberfläche aus. Voraussetzung: genug flacher Boden.

| Modul | Funktion | Verfügbar ab |
| --- | --- | --- |
| Habitat | Rücksetzpunkt, Schutz vor allen Gefahren | Mira |
| Lager | 60 zusätzliche Inventarplätze | Mira |
| Energieanlage | Versorgt Labor und Scannerstation | Dorn |
| Forschungslabor | Verknüpft Codex-Einträge schneller zu Erkenntnissen, zeigt Hinweise | Dorn |
| Scannerstation | Zeigt Ressourcen im Umkreis von 500 m auf der Karte | Glas |
| Landeplattform | Schnellreise-Ziel für das Schiff | Glas |

Kein Stromnetz mit Leitungen: Eine Energieanlage versorgt alles im Umkreis von 50 m.

## 9. Lebewesen und Pflanzen

- **Bauweise:** Kreaturen entstehen aus wenigen Grundformen mit prozeduraler Bewegung – Schweber, Kriecher, Hüpfer, Läufer mit IK-Beinen, Schwärme. Keine Skelett-Animationen.
- **Verhalten:** einfache Zustände – ruhen, wandern, fressen, fliehen oder neugierig nähern. Tag- oder nachtaktiv.
- **Umfang:** 3–4 Tierarten und 5–6 Pflanzenarten pro Planet, auf Pip und Esse weniger.
- **Mira, Pflanzen (seit 0.1.19, gewählt im Pflanzen-Mockup am 11.12.2026):** Schirmbaum (Savanne, Wiese), Stufenbaum (feuchter Wald), Kugelbusch, Federpalme (Strand), Leuchtkolben (Waldrand, leuchtet nachts und beim Scan-Puls), Grasbüschel. Bewusst keine Kegel- oder Kugelbäume wie in Benweltall.
- **Tiere als Hinweis:** Auf jedem Planeten zeigt ein Tierverhalten etwas Nützliches (z. B. graben Dorn-Kriecher nach Wasseradern, die zu einer Ruine führen).
- Keine feindlichen Tiere in v1.

## 10. Rätsel und besondere Orte

Ein Haupträtsel pro Körper, jedes nutzt die Regel des Planeten. Jedes gibt ein Signal-Fragment.

| Ort | Rätsel | Idee |
| --- | --- | --- |
| Mira | **Das erste Echo** | Einführung des Signal-Empfängers: ein Fragment per Peilung in einem Wrack finden |
| Pip | **Das Observatorium** | Eine Anlage zeigt die Stellung der Planeten; richtig ausgerichtet verrät sie die Frequenz für Dorn |
| Dorn | **Die wandernden Schatten** | Eine Ruine zeigt nur zu einer bestimmten Tageszeit ein Symbol durch Schattenwurf |
| Glas | **Das Resonanzfeld** | Kristalle in der richtigen Reihenfolge mit dem Scan-Puls anregen, um eine Maschine zu starten |
| Esse | **Das Relais** | Der Weg ist nur zwischen zwei Ausbrüchen offen; alle Fragmente werden eingesetzt |

Weitere Orte (je 2–3 pro Planet, ohne Rätselpflicht): Wracks, Kartografen-Stelen mit Symbolen, auffällige Felsformationen, Kristallhöhlen.

**Höhlen und Innenräume** sind handgebaute Räume mit einem Eingang im Gelände, kein Teil des verformbaren Terrains.

## 11. Ton

- Jeder Planet hat eine eigene Klangfläche (Wind, Tiere, Grundton), die sich mit Tageszeit und Wetter ändert.
  - Auf Mira (seit 0.1.20) gibt es Wind in Böen, Blätter im Wald und Brandung an der Küste. Am Tag singen Vögel, in der Savanne Zikaden, nachts Grillen. Das Leben hört man nur nahe am Boden, im Schiff klingt alles gedämpft.
- Schritte klingen nach dem Boden: Gras, Sand, Fels, Schnee. Ohne Luft (Pip) hört man nur das Klopfen durch den Anzug.
- Das Triebwerk summt elektrisch, mit einem Puls, der mit dem Schub schneller wird.
- Scanner, Signal-Fragmente und Resonanzkristalle sind tonal aufeinander abgestimmt – Ton ist Teil der Rätsel.
- Im All wird es fast still; nur Schiff und Signal sind zu hören.
- Musik sparsam: kurze Motive bei Erkenntnissen und beim ersten Anflug auf einen Planeten.

## 12. Steuerung

### Zu Fuß (1., 2. oder 3. Person)

| Taste | Funktion |
| --- | --- |
| W / S oder ↑ / ↓ | Vor und zurück |
| A / D oder ← / → | Drehen (links, rechts); seit 0.1.28, vorher seitwärts |
| Maus | Umsehen |
| Leertaste | Springen (auf Pip: Schweben mit Jetpack; die Füße greifen dort mit einem Mindestgriff, sonst wird Gehen bei wenig Schwerkraft zäh) |
| V | Ansicht: 3. Person (Start), 1. Person, 2. Person |
| Mausrad | Abstand der Kamera in der 3. und 2. Person |
| Shift | Rennen |
| E | Interagieren, Analyse (halten), ins Schiff einsteigen |
| F | Scan-Puls |
| R | Kamera |
| Linke Maustaste | Werkzeug (Abbau) |
| B | Modul platzieren |
| TAB | Codex und Inventar |
| M | Karte (seit 0.1.22 die Systemkarte; Klick oder T wählt das Ziel) |
| T | Ziel wählen (seit 0.1.22) |
| N, zweimal | Notruf: Schiff und Spieler zurück zum Startplatz |
| ESC | Pause |

### Im Schiff

| Taste | Funktion |
| --- | --- |
| W / S oder ↑ / ↓ | Schub erhöhen / verringern (wenig Schub: schweben, mehr: fliegen) |
| Maus | Flugrichtung |
| A / D oder ← / → | Seitwärts |
| Q / E | Rollen (nur im Flug) |
| Leertaste / C | Steigen / Sinken; Leertaste gelandet: starten |
| Shift | Boost; im All halten: Pulsantrieb zum Ziel |
| X | Stabilisieren, Stillstand (halten) |
| G | Landen / Starten |
| L | Landeautomatik an / aus |
| H | Künstlicher Horizont an / aus |
| N, zweimal | Notruf: Schiff und Spieler zurück zum Startplatz |
| E | Aussteigen (nur gelandet) |
| V | Cockpit / Third Person |
| Mausrad | Abstand der Kamera |
| F | Scan-Puls |
| T | Ziel wählen (seit 0.1.22) |
| M | Systemkarte |
| Signal-Empfänger | Taste noch offen: T ist seit 0.1.22 das Ziel |

Ton und Musik sind im Startbildschirm (auch in der Pause) einzeln an- und ausschaltbar; die Wahl wird im Browser gespeichert.

Sinken liegt auf C statt Ctrl, weil Ctrl-Kombinationen im Browser Tastenkürzel auslösen können. Tasten sind später frei belegbar.

## 13. Speichern

- Automatisch bei Landung, beim Betreten von Schiff oder Habitat und alle zwei Minuten.
- Gespeichert wird nur, was vom Seed abweicht: Position, Inventar, Codex, Baupläne, abgebaute Objekte, Module, gelöste Rätsel.
- Ein Spielstand pro Browser in v1, Export und Import als Datei.

## 14. Ortsadressen

Jeder Ort hat eine Adresse, die als Link teilbar ist – auch ohne Server:

```
#/v3/mira/12.345/-45.678
```

An die Adresse des Spiels angehängt (Pfad egal). `v3` ist die Generator-Version, danach Körper, Breite, Länge (seit 0.1.26; die Beispiele im GDD benutzten `v1`). Der Link zeigt den Ort im Betrachter-Modus (freie Kamera), ohne den eigenen Spielstand zu verändern.
