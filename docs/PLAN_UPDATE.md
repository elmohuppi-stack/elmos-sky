# Plan-Update: Abhakliste

Stand: 2026-12-15 · Arbeitsliste zu [PLAN_SCHWAECHEN.md](PLAN_SCHWAECHEN.md). Dort stehen die Analyse, die Begründungen und die Details zu jedem Punkt (Nummern S1 bis S31). Hier steht nur, was zu tun ist. Die Schrittnummern sind eigene; die Verbindung zur Analyse läuft über die S-Nummern.

**Regeln:** Erst sehen, dann bauen (Welle 0 zuerst). Billig vor teuer. Weniger statt mehr. Neue Inhalte für Phase 7, 8 und 8b ruhen, bis Welle 0 bis 3 abgehakt sind. Pro Sitzung ein Punkt; erledigte Punkte mit Version oder Datum abhaken.

Reihenfolge: 0 → 1 → 2 → 3 → 4 → 5. Wer nur zwei Wellen schafft, macht 2 und 3. Grob 12 bis 16 Wochen bei 5 Stunden pro Woche.

## Welle 0 – Spieltest (vor allem anderen)

Vorbereitet (2026-12-15): Bogen mit Ablauf und Notierpunkten in [SPIELTEST_1.md](SPIELTEST_1.md). Durchgeführt ist der Test noch nicht.

- [ ] 0.1 Spieltest mit einer Person ohne Vorwissen: Mira → Pip → Dorn → Glas, ohne Anleitung, mit Bildschirmaufnahme, Zuschauer schweigt
- [ ] 0.2 Zählpunkte notieren: eigene Vermutung vor dem Codex? (S1) · Karte oder Maschine statt Suchen? (S2) · Module gebraucht? (S3) · Abbau nervig? (S7) · Resonanzfeld durch Überlegen oder Probieren? (S6) · vergessene Tasten (S10) · Stillstand über 2 Minuten · „Aha“-Momente
- [ ] 0.3 Vier Fragen danach: Was verstanden? Was war Arbeit? Was als Nächstes? Was fehlte?
- [ ] 0.4 Ergebnis als „Spieltest 1“ in die Roadmap; Reihenfolge der Wellen 2 bis 5 hier bestätigen oder ändern
- [ ] 0.5 (Frage 30) Tasten zusammenlegen, nach der Auswertung von 0.2 (Zahl und vergessene Tasten)

## Welle 1 – Entscheidungen und Texte (nur Dokumente, plus 1.11)

- [x] 1.1 (S11, 2026-12-15) Regel 6 umformulieren: Ort deterministisch, Zeitabhängiges folgt aus Uhr und Bahn; als Architekturregel führen
- [x] 1.2 (2026-12-15, Frage 17: Ja) Gebäude bleiben: Habitat, Lager und Labor sind im Spiel, nicht nur Upgrades. Gelesen als: alle sechs Module bleiben, Weg 1 entfällt (Umbau in 5.7)
- [ ] 1.3 (S25) Automatik führt nur zu Bekanntem; künstlicher Horizont (H) als Kürzungskandidat, nach Welle 0 entscheiden
- [x] 1.4 (2026-12-15) (S9) Kamerawertung: im GDD „Entscheidung offen bis Welle 3“, keine neue Arbeit daran
- [x] 1.5 (2026-12-15) (S10) Tasten zählen, die man zu Fuß braucht; Liste und Zahl ins GDD (Zusammenlegen erst nach Welle 0)
- [x] 1.6 (S14, 2026-12-15) Beide Wahlen am Relais mit Preis und Gewinn; prozedurales Universum nach beiden erreichbar (GDD 1, Fragen 12 und 29)
- [x] 1.7 (2026-12-15) (S15) Grund für das Erwachen des Netzes festlegen, als Fragment erzählt
- [x] 1.8 (2026-12-15) (S17) Grenze von Kapitel 1 festlegen; VISION, GDD und Roadmap gleich formulieren
- [x] 1.9 (2026-12-15) (S18) Glas: Regel Kälte mit Wärme zum Mitnehmen; Mycelia: eigene Regel (leise gehen); Tor zu Esse ohne Mycelia-Proben; Kürzung 5 neu fassen
- [x] 1.10 (2026-12-15) (S19) GDD bereinigen: Versionsangaben in die Roadmap, im GDD nur Marken „gebaut“ oder „Vorschlag“
- [x] 1.11 (2026-12-15) (S21, S1) Regel 1 schärfen (Navigation zu Bekanntem erlaubt); GDD 3 Schritt 3 („Der Spieler zieht einen Schluss, der Codex hält ihn fest“) und Beispiel in GDD 4 ersetzen
- [x] 1.12 (2026-12-15) (S29) Alter Link zeigt Hinweis „Ort aus einer älteren Welt“ statt falschem Ort; Höhenänderungen bündeln (im Browser prüfen)
- [x] 1.13 (2026-12-15) (S31) Annahmen der Fragen 25 bis 41 auf „Nein, bis der Plan sie aufruft“; GDD 16 streichen. Überholt durch die Entscheidungen zu 14 bis 40 (siehe OPEN_QUESTIONS): dort steht jetzt das Ja, mit Plan-Nummer

## Welle 2 – Marker-Drift stoppen (S2)

- [x] 2.1 (2026-12-15, 0.1.51) Planetenkarte mit Nebel: nur Gesehenes, Gescanntes und eigene Wege (Spielstand-Version erhöhen, alte Stände lesbar)
- [ ] 2.2 Landeplattform setzt Landepunkt mit Leitstrahl statt Schnellreise. Frage 35: Ja. Zurückgestellt bis Welle 6, Schnellreise bleibt bis dahin
- [x] 2.3 (2026-12-15, 0.1.54) Scannerstation und Maschine nennen Art und grobe Richtung, keinen Ort; Station markiert nicht mehr dauerhaft (`src/main.ts`, Scan-Puls; `scannerCovers` unverändert, getestet)
- [x] 2.4 (2026-12-15, 0.1.54) Geprüft: Alle drei offenen Fragen in `src/data/insights.ts` nennen Region oder Orientierung (Südwesten der Stele, Schelf und Flachen, Tiefland auf Glas); keine Lücke gefunden, keine Änderung nötig
- [ ] **Abnahme:** Testperson findet ein Vorkommen ohne verratende Karte; `npm test` und `npm run typecheck` grün

Kürzung: erst 2.3 vereinfachen (nur Richtung), dann 2.2 und die Plattform streichen.

## Welle 3 – UNDERSTAND einlösen (S1, S12, S16, S20, S22)

- [x] 3.1 (2026-12-15, 0.1.55) Vermutung statt Automatismus: Spieler legt zwei Codex-Einträge zusammen (Abschnitt „Vermuten“); falsches Paar kostet nichts, Brummel kommentiert trocken (`Codex.guess` in `src/systems/codex.ts`)
- [x] 3.2 (2026-12-15, 0.1.55) Vermutung gilt erst nach Bestätigung in der Welt: die Erkenntnis „Vermessen“ kommt erst mit dem Vermessungspunkt (`after`). Bauplan-Freischaltung noch nicht an Erkenntnisse gekoppelt
- [x] 3.3 (2026-12-15, 0.1.55) Nur eine Kette umstellen: Stele und Adern auf Mira als Vermutung (`guess` in `src/data/insights.ts`)
- [x] 3.4 (S20, 2026-12-15, 0.1.56) Zwei Schritte: R unter 5 m analysiert einen unbekannten Fund und fotografiert ihn zugleich (`takePhoto` in `src/main.ts`); E bleibt zum Analysieren aus größerer Nähe. Kamerawertung (S9) bleibt, wie sie ist
- [x] 3.5 (S22, 2026-12-15, 0.1.57) Tageszeit-Weg: sieben helle Steine von der Höhle zum Vermessungspunkt, nur im flachen Licht von Morgen und Abend und erst nach der Erkenntnis „Vermessen“ (`src/data/weg.ts`, `src/world/weg.ts`). Ohne Bauplan, ohne Kollision; die Steine zeigen nur die Richtung
- [x] 3.6 (S16, 2026-12-15, 0.1.56) Natur als Spur um die Höhle auf Mira: Pflanzen werden bis 220 m um den Eingang violett, leuchtende Pflanzen heller (`Scatter` in `src/world/scatter.ts`). Form-Änderung und Erinnerungen (Frage 41) offen
- [x] 3.7 (S12, 2026-12-15) Versuch Lissajous-Schrift im Empfänger, nur prüfen. Ergebnis aus dem Code gelesen, nicht gehört und nicht gezeichnet: machbar mit zwei Oszillatoren, einem `ChannelMerger` und je einem `AnalyserNode` pro Kanal (Zeitdaten als X und Y, Linie auf Canvas). Aufwand: ein Tag, wie im Plan. Bauen erst nach der Entscheidung in Frage 31
- [ ] 3.8 Spieltest zum Versuch: eigener Schluss oder Raten? Wie oft falsche Paare?
- [ ] **Abnahme:** Frage 23 ist entschieden (Vorschlag übernommen, unter „Entschieden“). Abnahme nach dem Spieltest 3.8: eigener Schluss statt Raten, und die Vermutung trägt ohne falsche Paare, die man für richtig hält

## Welle 4 – Jeder Körper anders zu spielen (S4, S5, S6, S22, S27, S28, S30)

Eigene Regeln (S5):
- [x] 4.1 (2026-12-15, 0.1.59) Finsternisse auf Mira: Pip vor der Sonne (Scheibe aus Miras Sicht berechnet, `src/universe/eclipse.ts`), Licht sinkt bis 70 %, Leuchtpflanzen an, Tiere ruhen. Keine Höhen. Im Browser noch keine Finsternis gesehen (Pip braucht 25 Minuten je Umlauf); Geometrie getestet
- [x] 4.2 (2026-12-15, 0.1.60) Gezeiten auf Mira: der ganze Wasserstand steigt und fällt um 1,2 m, halbe Pip-Periode (750 s); Oberfläche, Wasser-Shader und Schwimmen folgen (`src/data/tide.ts`, `World.setTide`). Kein Bausch zu Pip, weil die Meeresfläche eine Kugel ist. Offen: Messstrecke unter Wasser und Landen am Ufer nicht geprüft
- [x] 4.3 (2026-12-15, 0.1.59) Mini-Orbit gestrichen: auf Pip ist g = 1,6 m/s², der Umfang an der Oberfläche 1885 m. Ein Sprung mit Jetpack (Schub 16 m/s², 1,2 s) kommt auf etwa 155 m Höhe und 150 bis 200 m Weite bei 7 m/s Laufgeschwindigkeit. Eine Runde wäre etwa das Zehnfache

Gefahren (S4):
- [x] Dorn: von Schatten zu Schatten (0.1.41)
- [x] 4.4 (2026-12-15, 0.1.62) Glas: Wärmequellen als Kette (vier warme Stellen, je 12 m Reichweite, `src/data/waerme.ts`, `src/world/waerme.ts`). Wer dort steht, friert nicht. Heizsystem bleibt der zweite Weg. Wärmekristall zum Mitnehmen nicht gebaut (Ressource wäre ein größerer Eingriff)
- [x] 4.5 (2026-12-15, 0.1.58) Esse und Mycelia: je ein Satz im GDD-Körperkatalog (Esse: fliehende Tiere vor dem Ausbruch; Mycelia: leise gehen, steht schon in der Zeile)

Wissens-Tore (S22, S30):
- [x] 4.6 (2026-12-15, 0.1.62) Je Körper ein Tor durch Verstehen allein: Mira über den Tageszeit-Weg (3.5), Glas über die Wärmequellen, die erst nach der Erkenntnis „Das Gerät auf Glas“ sichtbar und wirksam sind. Dorn über den Schatten, Pip über das Observatorium (vorhanden)
- [x] 4.7 (2026-12-15, 0.1.62) GDD 5: die Spalte „Woher kommt das Wissen“ nennt Beobachtungen. Material steht in Abschnitt 6
- [x] 4.8 (2026-12-15, 0.1.63) Meer nach Frage 22 (Ja): Blasenpflanzen auf dem Meeresgrund von Mira zeigen die Tiefe. Von der Küste aus sucht das Spiel im Umkreis von 1,5 km die tiefste Stelle und setzt vier Pflanzen in einer Reihe dorthin; aus jeder steigen Blasen (`src/data/bubbles.ts`, `src/world/bubbles.ts`). Tauchgerät II bleibt ein Bequemweg. Im Browser geprüft: vier Pflanzen werden gesetzt; das Tauchen in der Tiefe nicht gespielt

Faire Rätsel (S6, S27, S28):
- [x] 4.9 (2026-12-15, 0.1.61) Resonanzfeld: Wer mit einem Scan-Puls bis 20 m an das Feld kommt, hört und sieht die Reihe: die Kristalle leuchten nacheinander in der Reihenfolge (Echo, `echoField` in `src/main.ts`, Daten in `src/data/puzzles.ts`). Tonhöhe und Polarlicht nicht gewählt; das Echo ist sichtbar
- [x] 4.10 (2026-12-15, 0.1.58) Hinweisstufen von Brummel nach 4 Minuten ohne Fortschritt, danach alle 3 Minuten: Ort, Beobachtung, Verknüpfung (`src/systems/hints.ts`, `hintText` in `src/data/brummel.ts`)
- [x] 4.11 (2026-12-15, 0.1.62) Taste Z im gelandeten Schiff: eine Minute Spielzeit vergeht, Sonne und Himmel mit ihr (`src/main.ts`, Taste in `src/core/keys.ts`). Wartezeit auf Dorn sinkt so unter eine Minute. Im Browser nicht ausgelöst
- [x] 4.12 (2026-12-15, 0.1.62) Haupträtsel verbinden zwei Beobachtungen an verschiedenen Stellen; GDD 10 sagt das so. Das Observatorium nutzt die Regel von Pip
- [x] 4.13 (2026-12-15, 0.1.62) Jedes Rätsel ist ohne Ton lösbar: Resonanzfeld (Echo der Reihe, 4.9), Observatorium (Pfeiler leuchten), Schattenzeichen (im Schatten lesbar), Tageszeit-Weg (Steine). GDD 10 sagt das so
- [ ] **Abnahme:** Spieler beschreibt Dorn und Glas mit verschiedenen Verben; Resonanzfeld durch Überlegen gelöst

## Welle 5 – Umfang und CREATE (S3, S7, S8, S13, S23, S24, S26)

- [x] 5.1 (S8, 2026-12-15) Gebaute Arten gezählt: 10 Tierarten (Dorn 2: Echse, Skarabäus; Glas 4: Pinguin, Eiskäfer, Robbe, Eisrabe; Mira 4: Besucher, Dieb, Krebs, Schnecke) und 5 reaktive Pflanzenarten (Dorn 1: Wüstenblume; Glas 1: Frostblume; Mira 3: Sporenpilz, Sprungpflanze, Signalpflanze). Zusammen 15 Arten, nur aus den Datendateien gezählt, nicht im Browser geprüft
- [ ] 5.2 (S8, teilweise, 0.1.64) Glas-Krebs als Variante des Mira-Krebses gebaut (`variant: 'glas'`, `src/world/creatures.ts`). Offen: Kristalldieb glühend auf Esse (Esse ist nicht gebaut) und die Codex-Frage „Dieselbe Art?“
- [x] 5.3 (S26, 2026-12-15) Regel im GDD 9 als „Jede Art verrät etwas“: neue Art nur mit Hinweis; gebaute Arten ohne Hinweis bekommen einen oder werden Variante (Dokument, kein Code)
- [x] 5.4 (S26, 2026-12-15, 0.1.64) Pflanzen je Körper: Wüstenblume öffnet sich in Dorns Sonne (Wärme), Frostblume öffnet sich bei Landung und Start des Schiffs (Erschütterung); der Scan-Puls öffnet nur noch den Sporenpilz auf Mira (`src/world/reactive.ts`, `src/main.ts`)
- [ ] 5.5 (S3, teilweise, 0.1.64) GDD-Upgrades: Laderaum und Steuerung als gestrichen vermerkt, Scheinwerfer und Seilwinde als Vorschlag, Satz „Ein Bauplan ist erst gut, wenn er einen Ort öffnet“ im GDD. Nicht gebaut: Scheinwerfer und Seilwinde (keine Bauplan-Daten, keine Wirkung)
- [x] 5.6 (S23, 2026-12-15, 0.1.64) Inventar: drei Zähler (Mineralien, Bioproben, Energiekristalle) und Fundstückliste aus dem Codex (`src/systems/inventory.ts`, `src/ui/inventory.ts`). Lager und Laderaum entfallen (Modul und Plan gestrichen). Spielstand: Version 2 mit Stapeln wird beim Laden zu Zählern (INVENTORY_VERSION 3)
- [ ] 5.7 (Frage 17) Module bleiben alle sechs; prüfen, ob die Taste P (Anlagen) nach dem Spieltest bleibt. Kein Umbau nach Weg 1 nötig. Offen: Entscheidung nach dem Spieltest (Welle 0)
- [x] 5.8 (S7, 2026-12-15) Abbau ist seit 0.1.52 bei 2 s (`DEPOSIT.mineTime`), das Nachwachsen bei 30 s. Der Fund größerer Kristallmengen durch Verstehen steht in 5.11. Brummels Abbau-Hinweis auf „eine halbe Minute“ korrigiert
- [x] 5.9 (S13, 2026-12-15, 0.1.64) Brummel spricht bei jedem Fragment des Signals, jedes Mal eigenwilliger (`BRUMMEL_FRAGMENTE` in `src/data/brummel.ts`, Frage 34). Das Netz als Anlass steht in GDD 1
- [ ] 5.10 (Frage 33, 0.1.65) Einzeln, je mit eigener Abnahme. Gebaut und im Browser geprüft (16.12.2026, 0.1.65): (a) Fernrohr im Schiff, Taste Y: die Sicht wird beim Halten eng und geht beim Loslassen zurück; (b) Postkarte: ein Foto im Codex wird als PNG mit Ort und Datum gespeichert (`postkarte-stele.png`), das Bild selbst nicht angesehen; (c) Begleiter von Pip folgt ab 8 m bis 40 m und hält bei etwa 8 m an; (d) Gesang: bei 12,6 m Tiefe etwa alle 9 s ein Akkord, bei 5,4 m keiner (geprüft mit einem Klang-Hook, nicht mit dem Ohr). Abnahme je Teil nach dem Spieltest
- [x] 5.11 (Frage 26, 2026-12-15, 0.1.64) Drei Kristallvorkommen im Lager des Kristalldiebs auf Mira, unsichtbar und nicht abbaubar, bis die Erkenntnis „Vermessen, nicht besiedelt“ gezogen ist (`after` in `src/data/types.ts`, `gate()` in `src/world/deposits.ts`). Gewöhnliche Mineralien bleiben zum Abbauen
- [ ] **Abnahme:** Artenzahl im GDD deutlich unter 60; Spieler nennt zwei hilfreiche Tiere und weiß nach dem Pulsantrieb in einem Satz, warum er weitermacht

## Welle 6 – Entschieden, aber nach Phase 7 und 8 (Fragen 14 bis 40)

Diese Punkte haben eine Ja-Entscheidung, aber keinen Bau vor den Phasen 7 und 8. Sie ruhen, bis Welle 0 bis 3 abgehakt sind.

- [ ] 6.1 (Frage 19) Echo: die Welt mit schwebenden Felsen als neuer Körper (Phase 8)
- [ ] 6.2 (Frage 28) Das Netz am Himmel als Zwischenfinale: Lichtlinien im All und nachts vom Boden, die erste zu Esse nach dem Resonanzfeld. Lesart des Ja gegen den Standard „Nein“ bitte bestätigen
- [ ] 6.3 (Frage 31) Lissajous-Figuren für die Fragmente ab Esse, Figuren der bestehenden Fragmente nachträglich (3.7 ist nur geprüft)
- [ ] 6.4 (Frage 40) Fotorätsel: Foto mit verschlüsselter Ortsadresse im Link, Freund findet den Ort ohne Server. Lesart des Ja gegen den Standard „Nein“ bitte bestätigen
- [ ] 6.5 (Frage 39) Brummels Zusammenfassung beim Start nach mehr als einem Tag Pause, aus Codex und offenen Fragen
- [ ] 6.6 (Frage 27) Zeit vorspulen im Habitat (im Schiff gebaut, 4.11)
- [ ] 6.7 (Frage 25) Esse: Ausbrüche an Tieren ablesen, die vorher fliehen
- [ ] 6.8 (Frage 32) Natur als Spur auch um die Anlagen auf Glas und Esse (auf Mira gebaut, 3.6)
- [ ] 6.9 (Frage 36) Mini-Orbit: Ja gesagt, aber 4.3 hat ihn gestrichen (1885 m Umfang, etwa 150 bis 200 m Sprungweite). Entscheidung nötig: stärkerer Schub als Versuch, oder die Streichung bleibt
- [ ] 6.10 (Frage 35) Landeplattform als Leitstrahl (2.2), siehe dort

## Pflege

- Nach jeder Welle: Abnahme abhaken, Fragen in OPEN_QUESTIONS nach „Entschieden“, GDD an das Gebaute anpassen.
- Eine neue Idee nur gegen eine alte: Was neu dazukommt, nennt, was dafür entfällt.
- Höhenänderung nur mit neuem `GENERATOR_VERSION` (Vorsicht bei 4.2 und Meeresgrund).
- Nicht in diesem Plan: neue Planeten, Fotorätsel, Postkarten, Fernrohr, Musik, Backend, prozedurales Universum, Gamepad.
