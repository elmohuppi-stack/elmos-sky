# Game Design Document

Stand: 2026-12-15 · gehört zu [VISION.md](VISION.md) · Verlauf der Versionen in [ROADMAP.md](ROADMAP.md) · Begründung der Schwächen in [PLAN_SCHWAECHEN.md](PLAN_SCHWAECHEN.md) · offene Fragen in [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md)

Alle Namen sind Arbeitsnamen. Zahlen sind Startwerte für den Prototyp und werden beim Spielen justiert.

## 1. Ausgangslage und Geschichte

Du bist ein unabhängiger Explorer. Ein unbekanntes Signal stört deinen Anflug, du landest hart auf dem Planeten **Mira**. Antrieb, Pulsantrieb und Schutzsysteme sind ausgefallen.

Das Signal stammt von den **Kartografen**, einer verschwundenen Zivilisation. Fragmente ihrer Nachricht liegen verteilt im System, eines je Haupträtsel (Abschnitt 10). Zusammengesetzt führen die Fragmente zum **Relais**, einer Anlage auf dem Vulkanplaneten Esse, dem letzten Körper der Reihe. Die Wahl am Relais entscheidet über das Sprungtor, das den Weg ins Universum jenseits des Heimatsystems öffnet.

Das Ende von v1 ist zugleich die Begründung für das spätere prozedurale Universum. Es ist nach beiden Wahlen erreichbar, nicht als Lohn für eine davon (Frage 29).

**Die Wendung:** Die Kartografen sind nicht untergegangen. Ihr Netz aus Anlagen auf allen Körpern hat eine Energie genutzt, die in allen Planeten steckt, und dabei deren Natur verändert. Als sie das verstanden, haben sie das Netz abgeschaltet und sich zurückgezogen. Die Fragmente erzählen das nach und nach, die Pflanzen und Tiere nahe den Anlagen zeigen es. **Warum das Netz gerade jetzt erwacht (Plan 1.7):** Auf Esse hat Erosion einen Kabelschacht freigelegt, der seit den Kartografen unter Asche lag. Ein Kontakt darin hat wieder Strom bekommen, und das Netz läuft seither an. Das erzählt ein Fragment, nicht Brummel. Am Relais hat der Spieler die Wahl:
- **Das Netz wieder einschalten:** Das Sprungtor öffnet sich, das Heimatsystem verändert sich sichtbar. *Preis:* Die Natur verändert sich weiter, Pflanzen und Tiere nahe den Anlagen wachsen weiter. *Gewinn:* Brummel läuft mit den Teilen des Netzes weiter und wird gerettet; er behält seine Eigenheiten.
- **Es ruhen lassen:** Das Tor bleibt zu, die Natur heilt. *Preis:* Brummel verliert seine Eigenheiten, die Teile des Netzes werden stumm. *Gewinn:* Die Planeten kehren zu ihrer Ruhe zurück, ohne weiteren Eingriff.

Das Finale braucht keine lange Zwischensequenz: eine sichtbare Veränderung des Systems, ein Lichteffekt und eine eigene Musik genügen. Nach der Wahl spielt man weiter, und die Welt zeigt die Folgen (Frage 29).

**Warum spielt man weiter? (Vorschlag, Frage 34):** Nach der Reparatur des Pulsantriebs ist der Spieler frei, und die Geschichte sagt nicht, warum ihn das Signal etwas angeht. Vorschlag ohne Zeitdruck: Das Netz erwacht gerade, und sein Signal hat den Absturz ausgelöst. Brummel läuft seither mit Teilen, die auf das Netz reagieren; je mehr Fragmente man findet, desto eigenwilliger wird er (er summt die Frequenzen mit, er erkennt Zeichen, bevor der Spieler sie versteht). Der Schiffscomputer wird so zum Zeugen der Geschichte, und die Wahl am Relais hat auch für ihn Folgen.

**Spielarten (gebaut, Startbildschirm):** **Gestrandet** ist der Weg mit der Geschichte: Das Triebwerk ist beim Absturz kaputt und die Forschungsstation repariert es. **Freiflug** startet mit heilem Schiff, das Triebwerk ist schon repariert. Beide teilen sich denselben Spielstand und die Welt; die Wahl steht auf dem Startbildschirm und lässt sich jederzeit ändern.

**Kapitel 1 (v1.0) endet vor dem Relais.** Die Veröffentlichung ist gestaffelt: v1.0 umfasst Mira, Pip und Dorn. Entschieden (Plan 1.8): Glas gehört nicht zur Abnahme von Kapitel 1. Die Erkenntnis „Das Gerät auf Glas“, aus den drei Fragmenten von Mira und Dorn, ist der Ausblick; das Resonanzfeld auf Glas ist Erweiterung (Roadmap Phase 6). Die Wendung und die Wahl kommen erst mit Esse. Kapitel 1 braucht deshalb ein eigenes Abschlussmoment. Gebaut ist die Erkenntnis „Das Gerät auf Glas“ (Roadmap, Phase 6), die aus den drei ersten Fragmenten entsteht; sie ist der Abschluss von Kapitel 1 (Plan 1.8). Der Lichtmoment am Himmel (Frage 28) gehört nicht mehr zu Kapitel 1, sondern zum Relais.

Erzählt wird ohne Dialoge und NPCs, über drei Quellen:
- **Fundorte:** Ruinen, Wracks, Maschinen der Kartografen
- **Signal-Fragmente:** kurze Audio- und Symbolfolgen
- **Schiffscomputer Brummel:** kommentiert Entdeckungen knapp, trocken und mit Humor (nur Text, in v1 keine Sprachausgabe). Er gibt bei Bedarf einen dezenten Hinweis, nie eine Aufgabe. Name ist ein Vorschlag, im Spiel änderbar

## 2. Das Heimatsystem

Eine Sonne, fünf Planeten (Mira, Dorn, Glas, Mycelia, Esse) und ein Mini-Mond (Pip). Die Planeten ziehen ihre Bahnen um die Sonne, Pip um Mira (`src/universe/orbits.ts`); das Observatorium auf Pip nutzt das. Die Maße sind bewusst klein: Krümmung ist sichtbar, Flüge dauern Minuten statt Stunden.

| Körper | Typ | Radius | Gefahr (Tor) | Eigene Regel | Hauptressourcen |
| --- | --- | --- | --- | --- | --- |
| **Mira** | Terrestrisch | 5 km | keine | Tag/Nacht: manche Wesen und Pflanzen sind nur nachts aktiv. Gebaut: Finsternis durch Pip (Plan 4.1): Pip deckt bis zu zwei Drittel der Sonne, das Licht sinkt, die Leuchtpflanzen gehen an, Tiere ruhen. Gezeiten: der Wasserstand steigt und fällt, Ufer und Schwimmen folgen (Plan 4.2) | Mineralien, Bioproben, wenige Energiekristalle |
| **Pip** | Mini-Mond von Mira | 300 m | Vakuum (Anzug reicht) | Niedrige Schwerkraft. Mini-Orbit gestrichen (Plan 4.3): ein Sprung mit Jetpack trägt nur etwa 150 bis 200 m, der Umfang ist 1885 m | Energiekristalle, Mineralien |
| **Dorn** | Wüste | 4 km | Hitze am Tag | Tageshitze: nur nachts, im Schatten oder mit Hitzeschutz I begehbar; Sandstürme stören den Scanner | Mineralien, Bioproben |
| **Glas** | Eis | 4 km | Kälte | Kälte mit Wärme zum Mitnehmen (Wärmekristall oder Kette von Wärmequellen); Resonanz ist ein Rätsel, kein Planetengesetz | Energiekristalle, Bioproben |
| **Esse** | Vulkan | 3 km | Starke Hitze, Ascheregen | Ausbruchszyklus: alle ~15 Minuten, legt Mineralien frei und sperrt Wege. Eigene Regel (Plan 4.5): Tiere fliehen vor einem Ausbruch. | Mineralien, Energiekristalle |
| **Mycelia** | Pilzplanet | 3 km (Vorschlag) | Sporen (Vorschlag: Atemschutz als Tor) | Eigene Regel (Vorschlag): Sporenpilze stäuben bei Lärm und Erschütterung; wer leise geht, bleibt unbehelligt. Die Pilzhöhle öffnet sich durch Resonanz | Bioproben, Energiekristalle |

**Schwachstelle (zweite Prüfung):** Designregel 3 verlangt eine eigene Regel je Körper. Dorn, Glas und Esse haben eine; Mira hat nur Tag und Nacht, Pip nur die niedrige Schwerkraft. Die Bahnen gibt es schon, daraus folgen zwei Regeln fast ohne neuen Inhalt:
- **Gezeiten auf Mira:** Der Meeresspiegel hebt und senkt sich mit Pips Stellung, deterministisch aus der Bahn. Bei Ebbe liegen Watt, Höhleneingänge und Wege zu Inseln frei. Die Höhenfunktion bleibt unberührt; der Wasserspiegel wird eine Funktion der Zeit, gegen die Schwimmen, Ufer und Landen prüfen.
- **Finsternisse:** Steht Pip vor der Sonne, wird es auf Mira mitten am Tag dunkel. Leuchtpflanzen gehen an, Tiere schlafen ein. Selten, aber vorhersagbar: ein Rätsel für UNDERSTAND („Wann wird es wieder dunkel?“).

Reihenfolge der Erschließung: Mira → Pip → Dorn → Glas → Mycelia → Esse. Mycelia (fünfter Körper, Phase 8b in der Roadmap) ist entschieden; Radius, Gefahr und Rätsel sind Vorschläge. **Mycelia steht vor Esse:** Esse trägt das Relais und damit das Ende, ein Körper danach läge hinter dem Finale. Die Bauphase 8b kann trotzdem nach Esse kommen; dann wird Esse zunächst ohne die Wahl am Relais gebaut (Frage 24).

### Entfernungen und Geschwindigkeiten (Startwerte)

| Größe | Wert |
| --- | --- |
| Laufen / Rennen | 4 m/s / 7 m/s |
| Schiff in der Atmosphäre | bis 150 m/s |
| Schiff im All | bis 2 km/s |
| Pulsantrieb | bis 30 km/s |
| Atmosphärenhöhe | Mira: der Himmel verblasst zwischen 0,6 und 3,5 km über Grund zu Schwarz, darüber beginnt das All (Daten des Planeten, `sky.fadeStart` und `sky.top`) |
| Abstand Mira – Pip | 15 km |
| Abstand benachbarter Planeten | 300–800 km |

Ziel: Oberfläche bis All in etwa 30 Sekunden, Planet zu Planet mit Pulsantrieb in etwa einer Minute.

## 3. Der Kreislauf

1. **Ankommen** – ein neuer Ort, eine neue Regel
2. **Beobachten** – scannen, fotografieren, ausprobieren
3. **Verstehen** – der Spieler zieht einen Schluss, der Codex hält ihn fest und schaltet einen Bauplan frei
4. **Bauen** – Upgrade oder Modul aus gezielt gesammelten Ressourcen
5. **Weiterkommen** – ein Tor öffnet sich: eine Region, ein Planet, ein Rätsel

Ein Durchlauf soll 20–40 Minuten dauern. Jeder Durchlauf endet mit etwas, das vorher unmöglich war. Kapitel 1 hat etwa acht Durchläufe (Triebwerk, Höhle und Scanner, Pulsantrieb und Pip, erstes Echo, Tauchgerät I und II, Hitzeschutz auf Dorn, Schatten, Heizsystem und Resonanzfeld auf Glas); das passt zu den 3 bis 5 Stunden der Roadmap.

## 4. Scanner, Kamera und Codex

### Scanner (F)
- Ein sichtbarer Ring breitet sich aus (Reichweite 60 m, später 150 m).
- Getroffene Objekte werden als „Unbekannt“ markiert, sortiert nach Kategorie: Mineral, Pflanze, Tier, Struktur, Signal.
- Gebaut: Der Ring meldet auch Vorkommen, Tiere und Pflanzen mit Namen. Jede Marke nennt den nächsten Schritt: „Mineral · B abbauen“, „Unbekannt · Struktur · E analysieren“. So greifen Scan, Analyse und Abbau ineinander. Ein gescanntes Vorkommen steht danach auf der Planetenkarte.
- **Der Puls verändert die Welt:** nachtaktive Pflanzen leuchten auf, scheue Tiere fliehen, neugierige kommen näher, Resonanzkristalle klingen.
- **Scanner-Funktionen** werden im Spiel dazugewonnen, nicht nur Reichweite. Die erste neue Funktion gibt es im Vertical Slice (Roadmap, Phase 5).
- **Regel (Vorschlag, Frage 35):** Eine neue Funktion zeigt eine neue Art, die Welt zu lesen (Wärme sehen, Schwingungen hören, Spuren von Tieren), nie die Lage von Dingen. Gebaut: Nach der Maschine in der Höhle hört der Puls ein Vorkommen jenseits seiner Reichweite und nennt Art und Himmelsrichtung, keinen Ort (Plan 2.3).

### Analyse (Objekt anvisieren, E halten)
- Aus der Nähe (unter 5 m) wird ein unbekanntes Objekt in zwei Sekunden analysiert und im Codex eingetragen.

### Kamera (R)
- Ein Foto vervollständigt den Codex-Eintrag. R bewertet den bekannten Fund im Bild nach Entfernung (4 bis 25 m) und Bildmitte (0 bis 2 Punkte). Bei Tieren das Verhalten (fressen, schlafen, fliehen) folgt mit der Tierwelt.
- Ein gutes Foto gibt zusätzliches Wissen; es ist nie Pflicht für den Fortschritt.
- **Schwachstelle:** Was das „zusätzliche Wissen“ ist, steht nirgends; die Wertung von 0 bis 2 Punkten hat keine Folge. Entweder bekommt sie einen Zweck (etwa Fotorätsel unter Freunden, Frage 40), oder sie fällt weg (sie ist laut Roadmap die erste Kürzung). **Entscheidung offen bis Welle 3 des Plans:** Die Wertung bleibt, bekommt aber keine neue Arbeit. Ein Foto soll künftig Teil der Nahaufnahme mit R werden (Welle 3, Schritt 4).

### Codex (TAB)
Codex, Planetenkarte, Systemkarte, Inventar und Hilfe sind die Reiter eines Menüs (`src/ui/menu.ts`): TAB, M, O und K öffnen den Reiter, die gleiche Taste schließt ihn, eine andere wechselt. ← → (oder A D) und 1 bis 5 wechseln den Reiter, eine Maus klickt die Reiter an. Im Menü gibt das Spiel die Maus frei, der Zeiger ist der des Systems. Die Hilfe hat je einen Unterreiter für Finden, Sammeln, Unterwegs, Schiff, Codex und einen für alle Tasten. Esc schaltet das Menü um: Es schließt auf jedem Reiter, auch auf Spiel; das Spiel läuft dann ohne Mausfang weiter, ein Klick nimmt die Maus wieder. Esc danach öffnet die Pause.
- Einträge: Name (umbenennbar), Fundort als Adresse, Eigenschaften, Foto, Datum.
- **Erkenntnisse:** Der Codex verknüpft Einträge zu Schlüssen. Beispiel (Vorschlag, Plan 1.11): Auf Dorn öffnen sich die Blüten, wenn die Sonne sie wärmt. Der Spieler vermutet daraus: Pflanzen öffnen sich vor Wärme. Ein Fund an einer warmen Stelle auf einem anderen Körper prüft die Vermutung; bestätigt sie, schaltet der Codex den Bauplan frei.
  **Versuch (Plan 3.1 und 3.3, gebaut in 0.1.55):** Auf Mira ist die Kette „Die Linien der Stele“ eine Vermutung. Der Codex zieht sie nicht mehr selbst; der Spieler legt im Codex die Stele und die Kristallader zusammen (Abschnitt „Vermuten“). Ein falsches Paar kostet nichts. Die Vermutung stellt die Frage nach dem Ort; der Vermessungspunkt dort bestätigt sie und macht „Vermessen, nicht besiedelt“ zur Erkenntnis. Die anderen Ketten bleiben automatisch, bis der Spieltest den Versuch geprüft hat (Frage 23).
- **Offene Fragen:** Statt Quests zeigt der Codex, was noch unverstanden ist („Wozu dient die Maschine in der Ruine?“). Keine Marker in der Welt.

### Karten und Marker (zweite Prüfung, Frage 35)
Designregel 1 schließt Marker aus. Gebaut sind inzwischen mehrere Dinge, die sie zusammen aushebeln: die Maschine (Vorkommen durch den Boden), die Scannerstation (alles im Umkreis von 500 m), die Planetenkarte (alle Vorkommen und Funde, ohne Nebel) und die Landeplattform (Schnellreise, schaltet das Fliegen ab). Vorschlag:
- Gebaut (Plan 2.1): Die Planetenkarte zeigt nur, was man selbst gesehen oder gescannt hat. Nebel liegt über dem Gelände, das man nicht gesehen hat (zu Fuß rund 60 m um einen, aus dem Schiff mehr, je höher es fliegt; der Scan-Puls lichtet seine Reichweite). Vorkommen erscheinen erst, wenn der Puls sie gefunden oder man sie abgebaut hat, Orte und die Höhle, wenn man sie gesehen hat, Funde, wenn sie im Codex stehen. Die Ansicht folgt dem Spieler; Ziehen verschiebt sie, Mausrad und + und − zoomen an die Stelle unter dem Zeiger (40 m bis 5 km), ein Doppelklick zentriert auf den Spieler, und ein Spieler außerhalb des Bildes steht am Rand. Der Nebel reicht noch nur 700 m weit; außerhalb liegt nur Nebel. Der Spielstand merkt sich das je Körper.
- Gebaut (Plan 2.3): Scanner-Upgrades und Scannerstation zeigen eine Eigenschaft der Welt, nicht die Lage der Dinge. Die Station nennt beim Scan-Puls Art und Himmelsrichtung des nächsten Vorkommens im Umkreis von 500 m, keinen Ort und keine dauerhafte Markierung; die Maschine macht dasselbe über 400 m.
- Die Landeplattform wird ein Landepunkt mit Leitstrahl für Pulsantrieb und Landeautomatik, keine Schnellreise.
- **Jede offene Frage nennt einen Ort** (eine Region, einen sichtbaren Orientierungspunkt, eine Adresse), an dem man weiterkommt. Man weiß immer, wohin, nur nicht wie.

## 5. Fortschritt: Tore und Schlüssel

Plan 4.7: die letzte Spalte nennt, was man beobachtet, nicht Material. Material steht in Abschnitt 6.

| Tor | Schlüssel | Woher kommt das Wissen (Beobachtung) |
| --- | --- | --- |
| Schiff hebt nicht ab | Triebwerk repariert | Die Wrackteile auf Mira beobachten |
| Mira verlassen (über Pip hinaus) | Pulsantrieb repariert | Wie Pip Energie speichert, und das Signal-Fragment 1 |
| Tiefes Meer auf Mira | Tauchgerät I und II | Leuchtpflanzen und Tiere im Flachwasser beobachten (Abschnitt 15) |
| Dorn am Tag | Hitzeschutz I | Die hitzeresistente Pflanze auf Dorn beobachten |
| Glas betreten | Heizsystem oder Wärmequellen | Die Wärme des Kristalls von Dorn beobachten; auf Glas die warmen Stellen, sobald das Gerät verstanden ist (Plan 4.4, 4.6) |
| Mycelia betreten | Atemschutz (Vorschlag) | Sporenpilze auf Mira und Glas beobachten |
| Esse betreten | Hitzeschutz II, Aschefilter | Die Kristalle und Pflanzen von Glas beobachten (Mycelia-Proben nicht nötig, Plan 1.9) |
| Relais aktivieren | Alle fünf Signal-Fragmente (Abschnitt 10) | Die Fragmente vor Esse beobachten; danach die Wahl (Abschnitt 1) |

Regeln:
- Jeder Bauplan braucht ein bis drei der drei Ressourcen und höchstens einige Minuten gezieltes Sammeln.
- Ungeschützt in einer Gefahrenzone läuft ein Schutzbalken ab (ca. 60 Sekunden). Ist er leer, wacht man beim Schiff oder Habitat wieder auf. Nichts geht verloren.
- **Schwachstelle:** Hitze, Kälte, Atemluft, Sporen und Asche nutzen alle denselben Balken, gegen den ein Gerät hilft. Ab dem dritten Tor ist das vorhersehbar. Jede Gefahr sollte auch anders gespielt werden: Auf Dorn über Schatten wandern, auf Glas Wärme mitnehmen oder einer Kette von Wärmequellen folgen, auf Esse den Ausbruch an fliehenden Tieren ablesen (Frage 25).

## 6. Ressourcen und Abbau

Es gibt nur **drei Ressourcen**. Jeder Planet hat seine eigenen Fundorte, und sie sehen dort anders aus, aber es bleiben dieselben drei Arten.

| Ressource | Vorkommen | Verwendung |
| --- | --- | --- |
| Mineralien | Erzbrocken, Mineraladern, Wrackteile (alle Körper) | Reparaturen, Schiffstechnik, Module |
| Bioproben | Pflanzen, Spuren von Tieren (Mira, Dorn, Glas) | Scanner, Schutz, Forschung |
| Energiekristalle | Kristallgruppen, alte Maschinen (Pip, Glas, Esse; wenige auf Mira) | Antriebe, Maschinen der Kartografen, Rätsel |

Beispiele für Kosten (Startwerte): Triebwerk reparieren 3 Mineralien, Scanner-Reichweite 2 Bioproben, eine alte Maschine anschalten 1 Energiekristall.

- Ressourcen sind **einzelne Objekte** in der Welt (Erzbrocken, Kristallgruppen, Pflanzen). Das Terrain selbst wird nicht verformt.
- Abbau mit dem Werkzeug (auf das Vorkommen zielen, B halten, etwa 2 s; der Strahl pulsiert, das Vorkommen zittert, Splitter fliegen ab), zwei Stück je Mineral- und Bioprobenvorkommen, ein Energiekristall je Kristallvorkommen; es wächst nach 30 s nach. Das leere Vorkommen wird im Spielstand vermerkt und wächst nach der Uhrzeit wieder nach.
- **Schwachstelle:** Wissen und Material sperren denselben Bauplan zweimal, und Abbauen durch Halten einer Taste fühlt sich nach Survival an. Vorschlag: Seltene Stücke findet man durch Verstehen statt durch Abbau, etwa im Lager des Kristalldiebs, an den Wasseradern der Dorn-Kriecher oder nach einem Ausbruch auf Esse (Frage 26). Gebaut ist das Lager auf Mira: drei Kristallvorkommen, die erst nach der Erkenntnis „Vermessen, nicht besiedelt“ auftauchen und abbaubar werden (Plan 5.11).
- Bioproben werden genommen, nicht abgebaut: Die Pflanze bleibt stehen, ein Tier wird nicht verletzt.
- Inventar (K): drei Zähler, je einer für Mineralien, Bioproben und Energiekristalle, dazu die Liste der Fundstücke aus dem Codex. Keine Plätze, keine Stapel, keine Gewichte, kein Verderben. Das Lager und der Laderaum sind gestrichen (Plan 5.6).
- **Kein Herstellungsmenü:** Die Forschungsstation im Schiff (I, im gelandeten Schiff) zeigt die freigeschalteten Baupläne mit ihren Kosten. Was man dabeihat, wird dort direkt eingesetzt.

## 7. Das Raumschiff

Ein kompaktes VTOL-Expeditionsschiff. Es ist Fahrzeug, Rücksetzpunkt und Träger des Signal-Empfängers.

**Aussehen:** der **Rochen**, ein flacher Rumpf mit breiten Flügeln, die in den Rumpf übergehen, und einer langen Glaskanzel. Die Farben sind Cremeweiß, oben Türkis und Korallenrot. Zwei schlanke Triebwerke hinter der Flügelkante schwenken zwischen Schweben (nach unten) und Flug (nach hinten). Vorn sitzt ein Gesicht, das schläft, solange niemand im Schiff ist.

### Flugmodell (Arcade)
- Maus bestimmt die Richtung, das Schiff folgt mit leichter Trägheit.
- **Die Schubstufe wählt den Modus** (gebaut in Phase 1): W und S stellen das Wunschtempo ein. Unter 20 m/s schwebt das Schiff, darüber fliegt es. Der Übergang ist fließend, eine eigene Taste dafür gibt es nicht.
- **Schwebemodus** nahe am Boden: hält Höhe automatisch, bleibt waagerecht, treibt langsam in Blickrichtung. Landen mit G auf jeder ausreichend flachen Fläche: Die vier Füße dürfen höchstens 1,2 m Höhenunterschied haben, Wasser ist kein Landeplatz. Landen geht unter 40 m über Grund und langsamer als 10 m/s.
- **Flugmodus** in der Atmosphäre: schnelles Vorwärtsfliegen, die Flugbahn folgt der Nase, Querneigung in Kurven, automatische Stabilisierung zum Horizont.
- **Raummodus** im All: kein Horizont, freies Rollen, X bremst auf Stillstand.
- **Pulsantrieb**: nur im All, Ziel anvisieren und halten; bremst vor dem Planeten automatisch ab. Er fliegt zum Ziel, das mit T oder auf der Systemkarte (M) gewählt ist, ohne Ziel zu dem Körper vor der Nase. Er erreicht auch Esse, Dorn und Glas und hält dort knapp über der Luft; alle drei haben Gelände, und man kann auf ihnen landen (Rohfassung: Wüste, Vulkan und Eis mit eigenem Himmel und eigenem Tag, ohne Rätsel, Wetter und Tiere).
- **Ziel und Systemkarte:** T wählt den Körper vor dem Blick, sonst der Reihe nach den nächsten (zuletzt kein Ziel). Das Ziel hat am Bildschirm einen Rahmen mit Name und Entfernung, außerhalb des Bildes einen Pfeil am Rand. Die Anzeige unten nennt Entfernung zur Oberfläche, Annäherung und Ankunftszeit. Im All tragen alle Körper ihren Namen. Höhen zählen vom nächsten Körper, nicht mehr immer von Mira. M öffnet die Systemkarte: die Sonne mit den Bahnen der Planeten, daneben Mira mit Pip, das Schiff als Pfeil, und eine Liste mit Entfernung, Ankunftszeit und ob man landen kann. Ein Klick oder T wählt das Ziel.
- Leichte Berührungen mit Boden, Wasser, Bäumen oder Felsen lassen das Schiff abprallen. **Wer schneller als 20 m/s in eine Fläche hineinfliegt (gemessen quer zum Hang), zerstört das Schiff:** Explosion, ein paar Sekunden später steht ein neues Schiff an der Absturzstelle, der Spieler sitzt darin. Es geht nichts verloren (Designregel 5); sobald es Fracht gibt, bleibt sie erhalten.
- **Landeautomatik (L):** sucht nahe dem Punkt, an dem das Schiff zum Stehen käme, einen trockenen, ebenen Platz ohne Bäume, fliegt dorthin, sinkt über einen Trichter ab und landet. Jede eigene Steuerung (Schub, Steigen, Seitwärts, Bremsen, G, L) übernimmt wieder.
- **Künstlicher Horizont (H):** eine Kugel mit Himmel und Boden um das Schiff, Querneigungsskala, Himmelsrichtungen, Flugbahnmarke und Landeplatz der Automatik; darunter Kurs, Neigung und Steig- oder Sinkrate (nach Oliversums Navball).
- **Notruf (N, zweimal):** Hat man sich festgeflogen oder steht das Schiff unerreichbar, bringt ein Notruf Schiff und Spieler zurück zum Startplatz bzw. zum Habitat. Nichts geht verloren (Designregel 5). Der erste Druck fragt nur nach, erst ein zweiter innerhalb von vier Sekunden ruft. Wer im Schiff saß, sitzt danach im gelandeten Schiff, sonst steht man daneben.

### Signal-Empfänger
- Im Cockpit lässt sich eine Frequenz einstellen. Ein Fragment in Reichweite wird lauter und klarer, je genauer Richtung und Frequenz stimmen.
- So findet man Fragmente durch Peilen statt durch Marker.

### Upgrades
Erst die Reparaturen: Triebwerk → Pulsantrieb. Danach vier Arten mit je zwei bis drei Stufen, keine längeren Reihen:

| Upgrade | Wirkung |
| --- | --- |
| Triebwerk | Mehr Schub und Tempo |
| Scanner | Größere Reichweite, neue Funktionen |
| Scheinwerfer (Vorschlag, nicht gebaut) | Leuchtet Höhlen und Tiefe aus, damit man dort sieht, wohin man geht |
| Seilwinde (Vorschlag, nicht gebaut) | Hebt Wrackteile und öffnet Orte, die man zu Fuß nicht erreicht |

**Gestrichen:** Der *Laderaum* lohnt kaum (keine Gewichte, und das Lager brachte Plätze), und die *Steuerung* belohnt Fliegen als Können, das Gebiet von Oliversum. Beide sind nie gebaut worden und entfallen (Frage 38, Plan 5.5). Stattdessen ersetzen Upgrades sie, die neue Orte öffnen, etwa der Scheinwerfer für Höhlen und Tiefe und die Seilwinde zum Heben von Wrackteilen, später das tauchende Schiff (Frage 38). Ein Bauplan ist erst gut, wenn er einen Ort öffnet.

Dazu die Schutzsysteme als Schlüssel zu den Toren (Abschnitt 5). Die Forschungsstation an Bord (Abschnitt 6) ist der Ort für alle Upgrades.

## 8. Funktionsmodule (Basenbau)

Module werden als fertige Gebäude platziert (P, sechs Meter vor der Figur) und richten sich an der Oberfläche aus. Voraussetzung: genug flacher Boden.

**Stand:** Die Module bleiben: Gebäude gehören zu v1 (Entscheidung zu Frage 17). Das Lager ist gestrichen (Plan 5.6): Die Inventarzähler brauchen keinen Platz, daher gibt es fünf Module. Ob Labor und Scannerstation gebraucht werden, zeigt der Spieltest von Kapitel 1. Laut Roadmap gehören sie zu den ersten Kürzungen.

| Modul | Funktion | Verfügbar ab |
| --- | --- | --- |
| Habitat | Rücksetzpunkt, Schutz vor allen Gefahren | Mira |
| Energieanlage | Versorgt Labor und Scannerstation | Dorn |
| Forschungslabor | Verknüpft Codex-Einträge schneller zu Erkenntnissen, zeigt Hinweise | Dorn |
| Scannerstation | Nennt beim Scan-Puls Art und Himmelsrichtung eines Vorkommens im Umkreis von 500 m, ohne Ort (braucht Energieanlage in der Nähe) | Glas |
| Landeplattform | Schnellreise-Ziel für das Schiff (Systemkarte, M) | Glas |

Kein Stromnetz mit Leitungen: Eine Energieanlage versorgt alles im Umkreis von 50 m.

## 9. Lebewesen und Pflanzen

- **Bauweise:** Kreaturen entstehen aus wenigen Grundformen mit prozeduraler Bewegung – Schweber, Kriecher, Hüpfer, Läufer mit IK-Beinen, Schwärme. Keine Skelett-Animationen.
- **Verhalten:** Jede Art ist eine kleine Zustandsmaschine aus Daten, mit nur den Zuständen, die sie braucht: ruhen, wandern, fressen, Spieler bemerkt, neugierig, folgen, fliehen, zurückkehren, schlafen. Auslöser sind Nähe des Spielers, das Schiff, der Scan-Puls, Licht, Tageszeit und Erschütterung (Landung, Sprung). Tag- oder nachtaktiv.
- **Ideen für Arten** (Auswahl je Planet): ein kugeliges Wesen, das Hänge hinunterrollt; ein Schweber, der Lichtquellen folgt; ein großes Tier, das schläft und nur bei Erschütterung aufwacht; ein neugieriges Wesen, das das gelandete Schiff untersucht; ein kleiner **Kristalldieb**, der Energiekristalle stiehlt und an einem festen Ort versteckt. Wer ihm folgt, findet sein Lager.
- **Pflanzen, die reagieren:** Leuchtpflanzen gehen bei Dunkelheit oder beim Scan-Puls an, Sporenpilze stäuben bei Berührung, Ranken ziehen sich bei Annäherung zurück, Blüten öffnen sich bei Wärme oder einer Tageszeit, federnde Pflanzen dienen als Sprungfläche. Ein paar Animationen und Zustandswechsel genügen, keine Simulation.
- **Umfang:** 3–4 Tierarten und 5–6 Pflanzenarten pro Planet, auf Pip und Esse weniger.
- **Schwachstelle:** Über alle Körper und das Meer sind das rund 60 Arten, bei 5 Stunden pro Woche zu viel. Vorschlag: **veränderte Arten statt neuer Arten.** Dieselbe Grundart lebt auf mehreren Körpern, verändert durch das Netz der Kartografen: der Krebs von Mira auf Glas gläsern, der Kristalldieb auf Esse glühend. Die Varianten sind Daten (Farbe, Größe, Leuchten, ein Zustand mehr), und der Codex fragt: „Dieselbe Art? Was hat sie verändert?“ So erzählt der Bestand die Wendung (Frage 37, ergänzt Frage 32).
- **Mira, Pflanzen:** Schirmbaum (Savanne, Wiese), Stufenbaum (feuchter Wald), Kugelbusch, Federpalme (Strand), Leuchtkolben (Waldrand, leuchtet nachts und beim Scan-Puls), Grasbüschel. Bewusst keine Kegel- oder Kugelbäume wie in Benweltall.
- **Jede Art verrät etwas:** Auf jedem Planeten zeigt ein Tierverhalten oder eine Pflanzenreaktion etwas Nützliches (z. B. graben Dorn-Kriecher nach Wasseradern, die zu einer Ruine führen). Eine neue Art wird nur gebaut, wenn sie einen Hinweis trägt. Gebaute Arten, die bisher nichts verraten, bekommen einen Hinweis oder werden zu Varianten einer anderen Art.
- Keine feindlichen Tiere in v1.

## 10. Rätsel und besondere Orte

Geplant nach den Entscheidungen zu den offenen Fragen (Plan Welle 6): das Echo als eigener Körper (Frage 19), das Netz am Himmel als Zwischenfinale (28), Lissajous-Figuren für die Fragmente ab Esse (31) und das Fotorätsel (40).

Ein Haupträtsel pro Körper, jedes nutzt die Regel des Planeten. Jedes Haupträtsel verbindet zwei Beobachtungen an verschiedenen Stellen (Plan 4.12). Jedes Rätsel hat ein sichtbares Gegenstück zu jedem Ton, und es ist ohne Ton lösbar (Plan 4.13): das Resonanzfeld echot seine Reihe, das Observatorium leuchtet, das Schattenzeichen ist im Schatten zu lesen. Jedes Haupträtsel vor Esse gibt ein Signal-Fragment, zusammen **fünf**: das erste Echo (Mira), Dorns Signal (gefunden über das Observatorium auf Pip), die wandernden Schatten (Dorn), das Resonanzfeld (Glas) und die Pilzhöhle (Mycelia). Das Rätsel in Miras Tiefe gibt einen Hinweis, kein Fragment. Gebaut sind die ersten vier (Roadmap, Phase 6).

| Ort | Rätsel | Idee |
| --- | --- | --- |
| Mira | **Das erste Echo** | Einführung des Signal-Empfängers: ein Fragment per Peilung in einem Wrack finden |
| Pip | **Das Observatorium** | Eine Anlage zeigt die Stellung der Planeten; richtig ausgerichtet verrät sie die Frequenz für Dorn. Gebaut: durch die Sichtsäule auf Dorn blicken, wenn Dorn über dem Horizont steht; Dorns Signal liegt auf Frequenz 62 |
| Miras Meer | **Die Tiefenmarke** | Drei Striche zeigen auf Vermessungspunkt, Felsbogen und Riff; ein Hinweis auf das Netz, kein Fragment |
| Dorn | **Die wandernden Schatten** | Eine Ruine zeigt nur zu einer bestimmten Tageszeit ein Symbol durch Schattenwurf. Gebaut: rund 70 s von etwa 22 Minuten Tag |
| Glas | **Das Resonanzfeld** | Kristalle in der richtigen Reihenfolge mit dem Scan-Puls anregen, um eine Maschine zu starten. Gebaut: vier Kristalle im Ring, die Reihe ist fest, das Feld selbst ist das Gerät. Kälte als Gefahr: Schutz durch das Heizsystem (Bauplan), in 90 s leer ohne Unterschlupf |
| Mycelia | **Die Pilzhöhle** | Drei Resonanzsteine in der richtigen Reihenfolge mit Geräusch, Licht oder Erschütterung wecken (Vorschlag, Roadmap Phase 8b). Damit es sich nicht wie das Resonanzfeld auf Glas anfühlt, sollte die Reihenfolge aus dem Verhalten der Pflanzen gelesen werden, nicht aus Probieren |
| Esse | **Das Relais** | Der Weg ist nur zwischen zwei Ausbrüchen offen; alle fünf Fragmente werden eingesetzt, danach die Wahl |

Weitere Orte (je 2–3 pro Planet, ohne Rätselpflicht): Wracks, Kartografen-Stelen mit Symbolen, auffällige Felsformationen, Kristallhöhlen, Aussichtspunkte.

**Rätseltypen:** Beobachtung (ein Schatten zeigt den Weg), Ton (eine Frequenz startet eine Maschine), Umwelt (eine Pflanze braucht Licht), Kombination (Signale in die richtige Reihenfolge bringen), Erkundung (ein verborgener Eingang). Ein Rätsel dauert zwei bis zehn Minuten. Die Lösung kommt aus dem Verständnis der Welt, nicht aus einem Schlüssel.

**Fairness:** Keine Zahlenkombinationen, kein Pixelsuchen, kein Durchprobieren vieler Möglichkeiten. Jeder Schritt gibt Rückmeldung in Bild und Ton. Wer lange feststeckt, bekommt vom Schiffscomputer einen knappen Hinweis, aber nie die Lösung.

**Warten:** Ein Tag auf Mira dauert 20 Minuten, das Schattenzeichen auf Dorn zeigt sich rund 70 s am Tag, Esse bricht alle 15 Minuten aus. Wer ein Zeitfenster verpasst, darf nicht minutenlang herumstehen. Vorschlag: Im gelandeten Schiff oder im Habitat kann man die Zeit bis zu einer gewählten Stunde vorspulen (Frage 27).

**Hinweisstufen (Vorschlag, Frage 39):** Brummel hilft in Stufen, jede erst nach einigen Minuten ohne Fortschritt am Ort des Rätsels: zuerst die Richtung („Die Säule wirft einen langen Schatten“), dann die Beobachtung („Der Schatten wandert“), dann die Verknüpfung („Vielleicht zur richtigen Stunde?“). Die Lösung sagt er nie.

**Das Rätsel des Vertical Slice** (Mira, Roadmap Phase 5): Eine Pflanze reagiert auf das Signal des Schiffs und zeigt den Weg zu einem verborgenen Höhleneingang. Darin steht eine alte Maschine der Kartografen. Mit einem Energiekristall angeschaltet, gibt sie dem Scanner eine neue Funktion.

**Höhlen und Innenräume** sind handgebaute Räume mit einem Eingang im Gelände, kein Teil des verformbaren Terrains.

## 11. Ton

- Jeder Planet hat eine eigene Klangfläche (Wind, Tiere, Grundton), die sich mit Tageszeit und Wetter ändert.
  - Auf Mira gibt es Wind in Böen, Blätter im Wald und Brandung an der Küste. Am Tag singen Vögel, in der Savanne Zikaden, nachts Grillen. Das Leben hört man nur nahe am Boden, im Schiff klingt alles gedämpft.
- Schritte klingen nach dem Boden: Gras, Sand, Fels, Schnee. Ohne Luft (Pip) hört man nur das Klopfen durch den Anzug.
- Das Triebwerk summt elektrisch, mit einem Puls, der mit dem Schub schneller wird.
- Scanner, Signal-Fragmente und Resonanzkristalle sind tonal aufeinander abgestimmt – Ton ist Teil der Rätsel.
- Im All wird es fast still; nur Schiff und Signal sind zu hören.
- Musik sparsam: kurze Motive bei Erkenntnissen und beim ersten Anflug auf einen Planeten.

## 12. Steuerung

Die Tasten lassen sich im Startbildschirm ändern, mit Konfliktprüfung. Die Tabellen hier nennen die Standardtasten.

### Zu Fuß (1., 2. oder 3. Person)

| Taste | Funktion |
| --- | --- |
| W / S oder ↑ / ↓ | Vor und zurück |
| A / D oder ← / → | Drehen (links, rechts) |
| Maus | Umsehen |
| Leertaste | Springen; in der Luft gehalten: kurzer Schub mit dem Jetpack. Steile Hänge rutscht man hinunter |
| V | Ansicht: 3. Person (Start), 1. Person, 2. Person |
| Mausrad | Abstand der Kamera in der 3. und 2. Person |
| Shift | Rennen; im Wasser schneller schwimmen |
| Leertaste / C im Wasser | Auftauchen / Abtauchen (seit Phase 5b); die Blickrichtung gibt die Schwimmrichtung, ohne Taste bleibt man auf der Tiefe |
| E | Interagieren, Analyse (halten), ins Schiff einsteigen |
| F | Scan-Puls |
| R | Kamera |
| B (halten) | Werkzeug (Abbau) |
| P | Modul aufstellen |
| TAB | Menü: Codex (wieder TAB schließt) |
| K | Menü: Inventar |
| Y | Fernrohr im Schiff, halten (Plan 5.10) |
| I | Forschungsstation (im gelandeten Schiff) |
| M | Menü: Planetenkarte auf einem Planeten, sonst Systemkarte |
| O | Menü: Systemkarte von überall |
| T | Ziel wählen |
| N, zweimal | Notruf: Schiff und Spieler zurück zum Startplatz |
| ESC | Pause |

### Im Schiff

| Taste | Funktion |
| --- | --- |
| W / S oder ↑ / ↓ | Schub erhöhen / verringern (wenig Schub: schweben, mehr: fliegen) |
| Maus | Flugrichtung |
| A / D oder ← / → | Seitwärts |
| Q / E | Rollen (nur im Flug; E ist am Boden Aussteigen) |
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
| T | Ziel wählen |
| M / O | Planeten- oder Systemkarte / Systemkarte |
| [ / ] | Signal-Empfänger tiefer / höher abstimmen |
| I | Forschungsstation (gelandet) |

Ton und Musik sind im Startbildschirm (auch in der Pause) einzeln an- und ausschaltbar; die Wahl wird im Browser gespeichert.

Sinken liegt auf C statt Ctrl, weil Ctrl-Kombinationen im Browser Tastenkürzel auslösen können. Jede Taste ist frei belegbar (`src/core/keys.ts`).

**Schwachstelle:** Es sind über zwanzig Tasten, und E hat zu Fuß zwei Aufgaben (antippen: einsteigen, halten: analysieren), im Schiff eine dritte (rollen). Vor dem Spieltest von Kapitel 1 prüfen, welche Tasten man zusammenlegen kann, etwa Analyse und Foto, oder Karte und Systemkarte (Frage 30).

**Zählung (Plan 1.5):** Zu Fuß braucht man zwölf Tasten: W A S D (oder Pfeile), Leertaste, E, F, R, B, TAB, K, M, T, N, ESC, dazu die Maus zum Umsehen. Nur Komfort oder Sonderfall sind V (Ansicht), Shift, Mausrad, C (nur im Wasser), P (Modul; fällt mit Plan 1.2 weg oder bleibt), O (Systemkarte von überall) und I (Forschungsstation im Schiff). Zusammengelegt wird erst nach Welle 0.

## 13. Speichern

- Automatisch bei Landung, beim Betreten von Schiff oder Habitat und alle zwei Minuten.
- Gespeichert wird nur, was vom Seed abweicht: Position, Inventar, Codex, Baupläne, abgebaute Objekte, Module, gelöste Rätsel.
- Ein Spielstand pro Browser in v1.
- **Wiedereinstieg (Vorschlag, Frage 39):** Im Browser spielt man oft in kurzen Abschnitten. Nach einer Pause von mehr als einem Tag fasst Brummel beim Start in zwei Sätzen zusammen, wo man steht („Zuletzt: den Schatten auf Dorn gesehen, das Zeichen fehlt noch“).

## 14. Ortsadressen

Jeder Ort hat eine Adresse, die als Link teilbar ist – auch ohne Server:

```
#/v3/mira/12.345/-45.678
```

An die Adresse des Spiels angehängt (Pfad egal). `v3` ist die Generator-Version, danach Körper, Breite, Länge. Der Link zeigt den Ort im Betrachter-Modus (freie Kamera), ohne den eigenen Spielstand zu verändern.

## 15. Miras Meer (geplant, Roadmap Phase 5b)

Beschlossen am 13.12.2026. Mira hat Meer und Meeresgrund schon (Höhenfunktion, Farben der Tiefe); bisher ist tiefes Wasser für die Figur eine Wand. Künftig kann man schwimmen und tauchen.

**Bewegung:** Im Wasser schwimmt die Figur langsamer als sie geht, in alle Richtungen, ohne Auftrieb: ohne Taste bleibt man auf der Tiefe. Leertaste steigt, C sinkt, die Maus gibt die Richtung. Aus dem Wasser steigt man am Ufer oder springt an der Oberfläche heraus. Das Schiff bleibt über Wasser (kein U-Boot in v1); landen auf dem Wasser geht weiterhin nicht.

**Tiefe als Tor:** Ohne Ausrüstung reicht die Atemluft für kurze Tauchgänge im Flachwasser. Ein Luftbalken läuft ab wie der Hitzebalken auf Dorn; ist er leer, taucht man am nächsten Ufer wieder auf, nichts geht verloren. **Tauchgerät I** (Bioproben aus dem Flachwasser) öffnet den Schelf, **Tauchgerät II** (Energiekristalle) die Tiefe. Kein Hunger, kein Schaden durch Tiere.

**Zonen** (Startwerte, mit der Planetenwerkstatt prüfen):

| Zone | Tiefe | Licht | Leben |
| --- | --- | --- | --- |
| Flachwasser | bis 15 m | hell, Lichtmuster am Boden | Tang, Seegras, kleine Fischschwärme, Krebsartige |
| Schelf | bis 60 m | grünblau, Sicht kürzer | Riffe, Fächerpflanzen, größere Schwärme, neugierige Schwimmer |
| Tiefe | darunter | dunkel, Leuchtpflanzen und leuchtende Tiere sind das Licht | ein großes, ruhiges Tier, der Fundort der Kartografen |

**Darstellung im Toon-Look:** unter der Oberfläche blauer Nebel mit kurzer Sicht, Licht nimmt mit der Tiefe ab, Lichtmuster am Boden, die Oberfläche von unten als heller, bewegter Spiegel. Keine echte Lichtbrechung.

**Ton:** Die Klangfläche wird unter Wasser gedämpft, dazu Blubbern, das Atmen im Anzug und ferne Rufe der Meerestiere.

**Inhalt:** 3 bis 4 Pflanzenarten und 3 Tierarten unter Wasser (Abschnitt 9: dieselben Verhaltenszustände wie an Land; Schwärme als einfache Gruppe), 2 bis 3 besondere Orte (ein Felsbogen, ein Riff, ein Graben), ein Rätsel in der Tiefe, das ein Signal-Fragment oder einen Hinweis darauf gibt.

**Grenze des Geländes:** Der Meeresgrund ist ein Höhenfeld ohne Überhänge. Bögen, Säulen und Grotten sind eigene Modelle wie die Höhleneingänge (Architektur, Abschnitt 4). Ein abwechslungsreicher Meeresgrund (Riffe, Schelfkante, Gräben) ändert Höhen und braucht einen neuen `GENERATOR_VERSION` und damit neue Ortsadressen.

Die offenen Vorschläge stehen in [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) (Abschnitt „Vor Phase 0 bis Phase 8 zu klären“, Fragen 12 bis 41).
