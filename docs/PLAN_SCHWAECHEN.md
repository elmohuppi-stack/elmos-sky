# Plan: Die Schwächen des Game Designs beheben

Stand: 2026-12-14 · entstanden aus der Durchsicht von [VISION.md](VISION.md) (Pfeiler und Designregeln) gegen [GDD.md](GDD.md) und das Gebaute · gehört zu [ROADMAP.md](ROADMAP.md) und [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md)

Dieser Plan ordnet, was in den Dokumenten schon als „Schwachstelle“ oder Frage steht, und gibt dafür eine Reihenfolge, Schritte in Sitzungsgröße und eine Abnahme je Punkt. Er erfindet wenig Neues. Neu ist die Reihenfolge und der Grundsatz dahinter. Abgearbeitet wird nach der kompakten Liste in [PLAN_UPDATE.md](PLAN_UPDATE.md); dieses Dokument bleibt die Begründung.

## Grundsatz

Das Spiel verspricht „Verstehen statt Abgrasen“. An mehreren Stellen ist das Gebaute das Gegenteil. Bevor weiterer Inhalt (Esse, Mycelia, mehr Arten) entsteht, wird das Fundament angepasst. Sonst wächst der Teil, der nicht trägt.

Drei Regeln für die Arbeit:
1. **Erst sehen, dann bauen.** Ein Spieltest mit einer Person, die das Spiel nie sah, kommt vor jeder größeren Änderung (Welle 0). Die Schwächen unten sind Annahmen aus dem Lesen, nicht aus dem Spielen.
2. **Billig vor teuer.** Was nur Daten oder Regeln ändert, kommt vor dem, was Systeme umbaut.
3. **Weniger statt mehr.** Wo ein Punkt Inhalt kosten würde, wird zuerst gekürzt oder vorhandenes verändert (Varianten statt neuer Arten).

Neue Inhalte für Phase 7 (weitere Glas-Teile) und Phase 8 und 8b (Esse, Mycelia) ruhen, bis Welle 0 bis 3 abgeschlossen sind. Fehlerbehebung und Feinschliff bleiben erlaubt.

## Die Schwächen im Überblick

| Nr. | Schwäche | Warum sie zählt | Pfeiler oder Regel | Wo beschrieben | Welle |
| --- | --- | --- | --- | --- | --- |
| S1 | Der Codex versteht, nicht der Spieler | Das Alleinstellungsmerkmal ist bisher ein Automatismus | UNDERSTAND | GDD 4, Frage 23 | 3 |
| S2 | Marker-Drift: Karte, Maschine, Scannerstation, Landeplattform verraten die Lage | Hebt Regel 1 und den Pfeiler EXPLORE auf | EXPLORE, Regel 1 | GDD 4, Frage 35 | 2 |
| S3 | Bauen ist ein Einkaufsmenü | Der Pfeiler CREATE ist hohl; Laderaum und Steuerung lohnen kaum | CREATE | GDD 7, Fragen 17, 38 | 5 |
| S4 | Alle Gefahren sind derselbe Balken | Ab dem dritten Tor vorhersehbar | Regel 3 | GDD 5, Frage 25 | 4 |
| S5 | Mira und Pip haben keine eigene Regel | Regel 3 gilt nur für drei von sechs Körpern | Regel 3 | GDD 2, Frage 36 | 4 |
| S6 | Rätsel verletzen Regel 8 (Resonanzfeld ist Durchprobieren) | Fairness ist ein Versprechen an den Spieler | Regel 8 | GDD 10 | 4 |
| S7 | Abbau und Nachwachsen fühlen sich nach Arbeit an | Regel 4 (kein Grind) | Regel 4 | GDD 6, Frage 26 | 5 |
| S8 | Umfang (rund 60 Arten, sechs Körper, sechs Module) passt nicht zu 5 Stunden pro Woche | Regel 2; das Spiel wird nie fertig | Regel 2 | GDD 9, Frage 37 | 5 |
| S9 | Kamerawertung ohne Folge | Totes Feature | – | GDD 4, Frage 40 | 1 |
| S10 | Zu viele Tasten, E hat drei Aufgaben | Hürde für neue Spieler | – | GDD 12, Frage 30 | 1, nach Welle 0 |
| S11 | Regel 6 („alles deterministisch“) ist eine Technikregel mit Designnamen | Führt in die Irre, wenn Zeit eine Rolle spielt | Regel 6 | VISION | 1 |
| S12 | Abstand zu Outer Wilds | Das Spiel muss eigenständig bleiben | – | Frage 14 | 3 und 5 |
| S13 | Nach dem Pulsantrieb fehlt ein persönlicher Anlass | Motivation trägt keine fünf Stunden | – | GDD 1, Frage 34 | 5 |
| S14 | Die Wahl am Relais ist moralisch einseitig, und die „gute“ Wahl sperrt das prozedurale Universum | Wer nach dem Gewissen wählt, wird um Inhalt gebracht | UNDERSTAND | GDD 1, Fragen 12, 29 | 1 |
| S15 | Warum erwacht das Netz gerade jetzt? Die Kartografen haben es abgeschaltet | Logiklücke im Anlass der Geschichte | – | GDD 1, Frage 34 | 1 |
| S16 | Die Wendung lässt sich ohne Worte kaum erzählen; Brummel droht zum Erklärer zu werden | Die stärkste Idee kommt sonst nicht an | UNDERSTAND | GDD 1, Fragen 31, 32, 41 | 3 |
| S17 | Die Grenze von Kapitel 1 ist unscharf (VISION: Mira, Pip, Dorn; GDD: dazu Glas) | Abnahme von Phase 6 ist nicht eindeutig | – | VISION, GDD 1 und 3, Roadmap | 1 |
| S18 | Glas und Mycelia haben keine eigene Regel des Planeten (Resonanz ist ein Rätsel, Mycelia wiederholt Mira und Glas); Esse hängt von Mycelia ab, wird aber vorher gebaut; Kürzung 5 passt nicht mehr | Regel 3; Reihenfolge der Phasen nicht baubar | Regel 3 | GDD 2 und 5, Roadmap | 1 |
| S19 | Das GDD mischt Absicht und Baulog („seit 0.1.x“) | Schwer zu lesen, was gewollt ist | – | ganzes GDD | 1 |
| S20 | Drei Schritte, bis man ein Ding kennt (Scan, Analyse, Foto) | Erkunden wird zur Checkliste „Unbekannt abarbeiten“ | UNDERSTAND | GDD 4, Fragen 30, 40 | 3 |
| S21 | Regel 1 („keine Marker“) unterscheidet nicht zwischen Navigation zu Bekanntem (Zielrahmen, Kompass zur Absturzstelle) und Markern auf Unbekanntes | Das Spiel widerspricht der Regel scheinbar ständig, ohne dass etwas falsch ist | EXPLORE, Regel 1 | VISION, GDD 4 | 1 |
| S22 | Fast alle Tore sind Geräte; kaum ein Tor öffnet sich durch Wissen allein. Die Spalte „Woher kommt das Wissen“ nennt Material, das Relais prüft nur, ob alle Fragmente da sind | Das Alleinstellungsmerkmal öffnet fast nichts | UNDERSTAND | GDD 3, 5 und 10 | 3 und 4 |
| S23 | Inventar mit 16 Plätzen, Lager mit 60, Laderaum-Upgrade für drei Ressourcen ohne Gewicht | Löst ein Problem, das das Spiel nicht hat | CREATE, Regel 2 | GDD 6, 7, 8 | 5 |
| S24 | Fünf von sechs Modulen haben keine Rolle; das Labor nimmt das Verstehen ab, die Energieanlage dient nur Modulen, das Habitat hebelt die Gefahren aus | Survival-Bausteine in einem Spiel, das keines ist | CREATE, UNDERSTAND | GDD 8, Frage 17 | 1 (Entscheidung), 5 |
| S25 | Zu viel Automatik im Flug (Landeautomatik, Pulsantrieb, Leitstrahl, Notruf); der künstliche Horizont gehört eher zu Oliversum | Fliegen wird zum Zuschauen, EXPLORE verliert sein Gefühl | EXPLORE | GDD 7, VISION Abgrenzung | 1, 2 |
| S26 | Die gebauten Tiere sind fast nur Kulisse (halten Abstand oder wandern; nur der Besucher am Schiff hat echtes Verhalten); GDD 9 verlangt nur ein nützliches Verhalten pro Planet; Pflanzen reagieren überall gleich (öffnen beim Puls) | Widerspricht Regel 7 („Hinweise, keine Kulisse“) | Regel 7, UNDERSTAND | GDD 9 | 5 |
| S27 | Rätsel gleichförmig (drei von fünf: zur richtigen Zeit am richtigen Ort in die richtige Richtung schauen) und einstufig (wer den Ort findet, ist fast fertig); das Observatorium nutzt nicht die Regel von Pip | Verstehen schrumpft zum Finden; Regel 3 gebrochen | UNDERSTAND, Regel 3 | GDD 10 | 4 |
| S28 | Ton ist Teil der Rätsel, aber ohne sichtbares Gegenstück | Wer schlecht hört oder ohne Ton spielt, kommt nicht weiter | – | GDD 11, Frage 33 | 4 |
| S29 | Ortsadressen mit alter Generator-Version führen still an einen falschen Ort; der Meeresgrund bringt die nächste Version | Ein geteilter Link, der falsch führt, ist schlimmer als einer, der nicht geht | Regel 6 | GDD 14 und 15 | 1 |
| S30 | Das Meer wiederholt Balken und Gerätestufen (Tauchgerät I und II) | Verpasst den besten Ort für ein Wissens-Tor | UNDERSTAND, EXPLORE | GDD 15, Frage 22 | 4 |
| S31 | Fast alle Fragen 25 bis 39 haben die Annahme „Ja“; ein Dutzend Funktionen ist stillschweigend eingeplant; GDD 16 doppelt OPEN_QUESTIONS | Der Umfang wächst gegen Regel 2, ohne dass jemand es beschlossen hat | Regel 2 | GDD 16, OPEN_QUESTIONS | 1 |

## Welle 0 – Spieltest (vor allem anderen)

**Ziel:** Wissen, welche Schwächen im Spiel wirklich weh tun.

**Schritte**
1. Eine Person ohne Vorwissen spielt die Kette Mira → Pip → Dorn → Glas ohne Anleitung, mit Bildschirmaufnahme. Wer das Spiel kennt, schaut nur zu und sagt nichts.
2. Während des Spiels notieren: Wann hat die Person die Karte geöffnet, statt zu suchen? Welche Tasten hat sie nicht gefunden? Wann ist sie stehen geblieben (länger als zwei Minuten)? Wann hat sie gelacht oder „aha“ gesagt?
3. Danach vier Fragen: Was hast du verstanden, das du vorher nicht wusstest? Was war Arbeit? Was würdest du als Nächstes tun? Was fehlte?
4. Die Ergebnisse als Abschnitt „Spieltest 1“ in die Roadmap schreiben (Phase 6 Abnahme).

**Zählpunkte**

| Frage | Zeigt auf |
| --- | --- |
| Hat die Person selbst eine Vermutung aufgestellt, bevor der Codex sie nannte? | S1 |
| Wie oft Karte oder Maschine statt Suchen? | S2 |
| Hat sie die Module gebraucht? | S3, Frage 17 |
| Wie lange beim Abbau? Genervt? | S7 |
| Resonanzfeld: gelöst durch Überlegen oder durch Probieren? | S6 |
| Vergessene Tasten | S10 |

**Abnahme:** Die Tabelle ist ausgefüllt. Die Reihenfolge der Wellen 2 bis 5 wird danach bestätigt oder geändert. Dieser Plan wird dann angepasst.

## Welle 1 – Entscheidungen und Texte (Dokumente, kein Code)

Billig, sofort, ohne Risiko.

| Schritt | Inhalt | Abnahme |
| --- | --- | --- |
| 1.1 (S11) | Regel 6 umformulieren: „Der Ort ist deterministisch (gleiche Adresse, gleiches Gelände). Was von der Zeit abhängt (Tag, Gezeiten, Ausbrüche), folgt aus der Uhr und der Bahn, nicht aus dem Zufall.“ Als Architekturregel führen, nicht als Designregel | VISION und GDD stimmen überein |
| 1.2 (S3, S24) | Frage 17 (Module) entscheiden, zwischen zwei Wegen. **Weg 1 (klein):** nur das Habitat bleibt, als schlichter Unterschlupf, der nicht vor der eigenen Regel eines Planeten schützt; Lager, Energieanlage, Labor, Scannerstation und Landeplattform entfallen. **Weg 2 (empfohlen):** statt eigener Gebäude schaltet der Spieler Anlagen der Kartografen wieder an; jede verändert ihre Umgebung sichtbar (Frage 32) und lässt die Wahl am Relais im Kleinen spüren. Die Maschine in der Höhle auf Mira ist das Vorbild. Weg 1 ist der Rückfall, wenn die Zeit nicht reicht. Endgültig nach Welle 0 | Frage 17 in „Entschieden“ |
| 1.2b (S25) | Regel für Automatik: Landeautomatik, Pulsantrieb und Leitstrahl führen nur zu Bekanntem (Ziele, Heimweg, eigene Wegpunkte, Landeplätze, die man schon kennt). Zu Unbekanntem fliegt man selbst. Der künstliche Horizont (H) wird Kürzungskandidat, nach Welle 0 entscheiden | GDD 7 und Regel 1 (1.10) stimmen überein |
| 1.3 (S9) | Kamera: entweder Wertung bekommt einen Zweck (Frage 40) oder fällt weg. Bis Welle 3 abgeschlossen ist: Wertung bleibt, bekommt aber keine neue Arbeit | Eintrag im GDD „Entscheidung offen bis Welle 3“ |
| 1.4 (S10) | Tastenzählung: Liste der Tasten im Spiel, die ein Spieler zu Fuß wirklich braucht. Zusammenlegen erst nach Welle 0 (was vergisst jemand wirklich?) | Zahl und Liste im GDD |
| 1.5 (S14) | Beide Wahlen am Relais bekommen einen Preis und einen Gewinn. Vorschlag: Einschalten öffnet das Tor und rettet Brummel (er läuft mit Teilen des Netzes, Frage 34), verändert aber die Natur weiter; Ruhenlassen heilt die Natur, Brummel verliert seine Eigenheiten. Das prozedurale Universum ist kein Lohn einer Wahl, sondern wird nach beiden erreichbar (anders begründet, Frage 29) | GDD 1 und Frage 12 angepasst |
| 1.6 (S15) | Grund für das Erwachen des Netzes festlegen und als Fragment erzählen, nicht als Text von Brummel. Vorschläge: eine Anlage ist durch Erosion oder einen Ausbruch auf Esse wieder angelaufen; oder das Netz schaltet sich nach einer festen Zeit selbst wieder ein, und die Kartografen haben das nicht verhindern können | Satz im GDD 1, Fragment benannt |
| 1.7 (S17) | Grenze von Kapitel 1 festlegen: entweder Mira, Pip, Dorn mit dem Ausblick „Das Gerät auf Glas“ als Ende, oder Glas mit Resonanzfeld gehört dazu. VISION, GDD (Durchläufe in Abschnitt 3) und Roadmap (Abnahme Phase 6, v1.0) danach angleichen | Ein Satz, in allen drei Dokumenten gleich |
| 1.8 (S18) | Regeln schärfen: Glas bekommt als Regel die Kälte mit Wärme zum Mitnehmen (siehe Welle 4, S4), Resonanz bleibt Rätsel. Mycelia bekommt eine Regel, die nur dort gilt (Vorschlag: Lautstärke und Erschütterung des Spielers steuern die Sporen, leise gehen). Tor zu Esse ohne Mycelia-Proben, damit Esse vor Mycelia baubar ist. Kürzung 5 der Roadmap neu fassen (Mycelia streichen vor Esse) | GDD 2 und 5, Roadmap Kürzungen |
| 1.9 (S19) | GDD bereinigen: Verlaufsangaben („seit 0.1.x“, „bis 0.1.21“) in die Roadmap verschieben; im GDD bleibt nur, was gelten soll, und „gebaut“ oder „Vorschlag“ als Marke | GDD liest sich ohne Versionsnummern |
| 1.10 (S21, S1) | Regel 1 schärfen: „Navigation zu Bekanntem ist erlaubt (Ziele, Heimweg, eigene Wegpunkte). Kein Marker zeigt auf etwas, das der Spieler noch nicht gefunden oder verstanden hat.“ Dazu im GDD den Kreislauf (Abschnitt 3, Schritt 3) umformulieren: „Der Spieler zieht einen Schluss, der Codex hält ihn fest“, und das Beispiel in Abschnitt 4 durch eines ersetzen, das man selbst schließen und in der Welt prüfen kann | VISION Regel 1 und GDD 3 und 4 angepasst |
| 1.11 (S29) | Ein Link mit älterer Generator-Version zeigt einen Hinweis („Dieser Ort stammt aus einer älteren Welt“) statt eines falschen Ortes; der Betrachter zeigt keine Funde und Rätselorte als Markierung. Höhenänderungen (Meeresgrund, Phase 5b) werden gebündelt, damit neue Versionen selten bleiben | Alter Link im Browser geprüft, Hinweis erscheint |
| 1.12 (S31) | Die Annahmen der Fragen 25 bis 41 in OPEN_QUESTIONS werden auf „Nein, bis dieser Plan sie aufruft“ gesetzt, außer denen, die hier als Schritt stehen. GDD 16 entfällt (die Liste steht in OPEN_QUESTIONS). Neue Regel im Abschnitt „Wie der Plan gepflegt wird“ (unten) | OPEN_QUESTIONS und GDD angepasst |

## Welle 2 – Marker-Drift stoppen (S2)

**Ziel:** Das Spiel hält Regel 1 wieder ein: Man weiß immer, in welche Richtung, aber nicht genau wo. Das ist die billigste Korrektur mit der größten Wirkung, weil sie nur Anzeige und Regeln betrifft, keine Höhen.

**Schritte (je eine Sitzung)**
1. **Planetenkarte mit Nebel.** Die Karte zeigt nur, was der Spieler gesehen oder gescannt hat, dazu die eigenen Wege. Technik: Der Spielstand bekommt eine Liste gesehener Orte und Wegpunkte (Version des Spielstands erhöhen, alte Stände bleiben lesbar). Daten der Vorkommen und Funde bleiben unverändert, nur die Anzeige filtert.
2. **Landeplattform: Leitstrahl statt Schnellreise.** Statt der Zeile „Schnellreise“ in der Systemkarte setzt die Plattform einen Landepunkt mit Leitstrahl, den Pulsantrieb und Landeautomatik anfliegen. Man fliegt weiter selbst.
3. **Scannerstation und Maschine zeigen Eigenschaften, nicht Orte.** Beide sagen, **was** es gibt und **in welcher Richtung** es summt (grobe Himmelsrichtung, keine Markierung im Gelände). Die Art des Vorkommens (Mineral, Bioprobe, Kristall) wird mit der Stärke des Summens hörbar. Die Regel steht in `scannerCovers` (`src/systems/modules.ts`) und kann dort angepasst werden; die Tests ziehen mit.
4. **Jede offene Frage im Codex zeigt auf einen Ort** (Region oder Orientierungspunkt). Prüfen, dass das für alle gebauten Fragen gilt, und die fehlenden ergänzen (`src/data/codex.ts`).

**Abnahme:** Im Spieltest (Wiederholung oder zweite Person) hat die Person ein Vorkommen gefunden, ohne eine Karte zu öffnen, die es ihr zeigt. `npm test` und `npm run typecheck` sind grün.

**Kürzung:** Zuerst Schritt 3 vereinfachen (nur Richtung, keine Art), dann Schritt 2 weglassen und die Plattform ganz streichen.

## Welle 3 – UNDERSTAND einlösen (S1, S12)

**Ziel:** Der Spieler versteht, nicht der Codex. Das ist das größte Risiko des Spiels. Es wird klein versucht, nicht überall gleichzeitig umgebaut.

**Versuch (Frage 23), nur auf Mira, eine Erkenntnis:**
1. **Vermutung statt Automatismus.** Der Codex sammelt nur Beobachtungen. Der Spieler wählt zwei Einträge und legt sie zusammen („Diese Pflanze und dieser Kristall hängen zusammen“). Ein falsches Paar kostet nichts, Brummel kommentiert es trocken, ohne die Lösung zu verraten.
2. **Bestätigung in der Welt.** Eine Vermutung gilt erst, wenn ein Fund oder Ereignis sie bestätigt (etwa ein Fund am vorhergesagten Ort). Dann entsteht die Erkenntnis und schaltet den Bauplan frei.
3. **Eine Kette umstellen:** die Stele und die Adern auf Mira (`src/data/insights.ts`, Feld `needs`). Alle anderen Erkenntnisse bleiben, wie sie sind, bis der Versuch getestet ist.
4. **Spieltest:** Fühlt es sich nach eigenem Schluss an, oder nach Rätselraten? Wie oft hat die Person die falsche Paarung gewählt, und hat sie das gestört?

**Entscheidung nach dem Test**
- Gut: auf alle Erkenntnisse ausdehnen (Welle 4 und 5 profitieren, die Schrift der Kartografen wird dann zur Frage 31).
- Mühsam: Zwischenform. Der Codex bietet nach zwei passenden Einträgen eine **Vermutung zur Auswahl** an (drei Sätze, einer stimmt). Weniger frei, aber ohne Probieren.
- Schlecht: Automatismus bleibt, der Pfeiler wird im Text ehrlicher benannt („Beobachten und Schlüsse im Codex“), und die Unterscheidung zu Outer Wilds (S12) muss über etwas anderes laufen (Lissajous-Schrift, Frage 31).

**Zur Eigenständigkeit (S12):** Die Lissajous-Schrift (Frage 31) ist das stärkste Mittel, das Spiel von Outer Wilds abzuheben. Sie wird in dieser Welle **nur geprüft**: ein Tag Versuch, ob sich ein Signal als Figur im Empfänger zeichnen lässt (Web Audio `AnalyserNode`, Linie in Three.js). Bauen erst nach der Entscheidung.

**Zwei Schritte statt drei (S20):** Der Puls zeigt, was in der Nähe unbekannt ist. Die Nahaufnahme mit R trägt es ein (Analyse und Foto in einem, unter 5 m oder im Bild nah genug). E bleibt für Einsteigen und Interagieren. Die Kamerawertung (S9) wird damit entweder Teil der Nahaufnahme oder fällt weg.

**Ein Wissens-Tor auf Mira (S22):** Im selben Versuch bekommt Mira ein Tor, das sich nur durch Verstehen öffnet, ohne Bauplan. Kandidaten: ein Weg, der nur zu einer bestimmten Tageszeit oder Lichtlage sichtbar ist; eine Pflanze, die man zum Leuchten bringt und die damit einen Eingang zeigt (das Rätsel des Vertical Slice in Abschnitt 10 ist nah daran). Der Schatten auf Dorn ist das gebaute Vorbild.

**Die Wendung ohne Worte (S16):** Mindestens ein Mittel wird festgelegt, mit dem die Welt die Wendung zeigt, ohne dass Brummel sie erklärt. Billigstes zuerst: die Natur als Spur (Frage 32, ein Wert nach Abstand zur Anlage in Farbe und Leuchten, zuerst um die Höhle auf Mira). Danach die Erinnerungen als Gestalten aus Partikeln (Frage 41). Brummel kommentiert, er erzählt nicht.

**Abnahme:** Entscheidung aus dem Spieltest steht in Frage 23 unter „Entschieden“. Das GDD, Abschnitt 4, ist angepasst.

## Welle 4 – Die Welt ist unterschiedlich zu spielen (S4, S5, S6)

**Ziel:** Jeder Körper fühlt sich anders an, jede Gefahr verlangt anderes Verhalten, jedes Rätsel ist ohne Probieren lösbar.

### S5: Eigene Regeln für Mira und Pip (Frage 36)
| Schritt | Inhalt | Technik und Warnung |
| --- | --- | --- |
| 4.1 | **Finsternisse** auf Mira: Pip vor der Sonne, mitten am Tag Nacht, Leuchtpflanzen an, Tiere schlafen | Berechnet aus den vorhandenen Bahnen. Keine Höhen betroffen, kein `GENERATOR_VERSION`. Billiger als Gezeiten, zuerst |
| 4.2 | **Gezeiten** auf Mira: Wasserspiegel als Funktion der Zeit aus Pips Stellung | Ufer, Schwimmen, Landen und die Messstrecke unter Wasser prüfen. Nur nach 4.1 und wenn die Zeit reicht |
| 4.3 | **Mini-Orbit** auf Pip als Versuch: Schwerkraft und Jetpack-Tank nachrechnen, ob ein Ort nur durch einen sehr weiten Sprung erreichbar ist | Erst rechnen, dann bauen. Wenn die Zahlen nicht passen, wird es gestrichen |

### S4: Jede Gefahr anders spielen (Frage 25)
- **Dorn:** von Schatten zu Schatten (gebaut, 0.1.41).
- **Glas:** Wärme mitnehmen. Ein Wärmekristall als tragbare Quelle, die langsam abkühlt, oder einer Kette von Wärmequellen folgen. Das Heizsystem bleibt, ist aber nicht der einzige Weg.
- **Esse und Mycelia:** erst in Phase 8 und 8b, aber im GDD je ein Satz, damit der Bauplan feststeht (Ausbruch an fliehenden Tieren ablesen; leise gehen, damit Sporenpilze nicht stäuben).

### S22: Ein Wissens-Tor je Körper
- Jeder Körper bekommt mindestens ein Tor, das sich durch Verstehen allein öffnet. Dorn hat es schon (Schatten). Glas: einer Kette von Wärmequellen folgen statt Heizsystem. Mira: nach dem Versuch in Welle 3, später auch Ebbe (4.2).
- Die Spalte „Woher kommt das Wissen“ in GDD 5 nennt künftig eine Beobachtung, kein Material.
- Das Relais (Phase 8): Jedes Fragment verrät einen Teil des Weges oder der Bedienung. Der Schlüssel ist, was man weiß, nicht dass man alle fünf besitzt.

### S30: Das Meer als Wissens-Tor
- Erst nach der Entscheidung zu Frage 22 (lohnt sich die Tiefe?).
- Pflanzen am Meeresgrund geben Luftblasen ab und füllen die Atemluft auf. In einer Linie gesetzt, bilden sie eine Spur in die Tiefe. Wer sie versteht, kommt ohne Tauchgerät II tiefer. Tauchgerät I bleibt für den Schelf; Tauchgerät II entfällt oder wird der bequeme Weg für die, die die Spur nicht finden.
- Später, mit den Gezeiten (4.2): Bei Ebbe liegt ein Weg in die Tiefe frei.

**Abnahme:** Ein Spieler beschreibt Dorn und Glas mit unterschiedlichen Verben („wandern“, „tragen“), nicht beide mit „Balken im Auge behalten“.

### S6: Rätsel fair machen
| Schritt | Inhalt |
| --- | --- |
| 4.4 | **Resonanzfeld umbauen:** Die Reihe (2, 0, 3, 1) wird nicht mehr durch Probieren gefunden, sondern liest sich aus der Welt (etwa: die Kristalle klingen unterschiedlich hoch, die Reihe folgt der Tonhöhe; oder die Reihenfolge, in der das Polarlicht sie anstrahlt). Die Logik in `src/systems/resonance.ts` bleibt, die Daten in `src/data/puzzles.ts` bekommen die Hinweisquelle |
| 4.5 | **Hinweisstufen von Brummel** (Frage 39): Richtung, Beobachtung, Verknüpfung, nach einigen Minuten ohne Fortschritt am Ort. Die Minuten legt der Spieltest fest. Texte in `src/data/brummel.ts` |
| 4.6 | **Zeit vorspulen** im gelandeten Schiff oder im Habitat (Frage 27), damit niemand für das Schattenzeichen auf Dorn minutenlang wartet |
| 4.7 (S27) | **Zwei Beobachtungen je Haupträtsel.** Jedes Haupträtsel verlangt, zwei Dinge zu verbinden, die man an verschiedenen Stellen gesehen hat. Beispiel Schatten auf Dorn: Die Stele zeigt das Zeichen, aber erst ein Fund an einer zweiten Stelle verrät, wozu es dient. Die Typen Umwelt und Erkundung aus GDD 10 kommen in mindestens einem Haupträtsel vor. Das Observatorium bekommt entweder die Bahnen als Regel von Pip (GDD 2) oder nutzt den weiten Sprung (4.3) |
| 4.8 (S28) | **Sichtbares Gegenstück zu jedem Ton.** Der Empfänger zeigt die Stärke auch als Bild (Ausschlag oder Lissajous-Figur, Frage 31), die Kristalle auf Glas leuchten in ihrer Tonhöhe. Prüfung: Jedes Rätsel ist mit ausgeschaltetem Ton lösbar |

**Abnahme:** Das Resonanzfeld wird im Spieltest durch Überlegen gelöst, nicht durch Reihenprobieren. Die Wartezeit auf Dorn liegt unter einer Minute.

## Welle 5 – Umfang und CREATE (S3, S7, S8, S13)

**Ziel:** Weniger Inhalt, dafür mehr davon, was zählt.

### S8: Varianten statt Arten (Frage 37)
1. Zählen, was gebaut ist: Arten je Körper (Tiere, Pflanzen) in `src/data/creatures/` und `src/data/reactive/`.
2. Ziel je Körper: **eine wirklich neue Tierart**, der Rest Varianten einer Grundart (Farbe, Größe, Leuchten, ein Zustand mehr). Erste Varianten: der Krebs von Mira auf Glas gläsern, der Kristalldieb auf Esse glühend.
3. Der Codex bekommt die Frage „Dieselbe Art? Was hat sie verändert?“ und verknüpft sie mit der Erkenntnis über das Netz (hängt von Welle 3 ab).

### S26: Jede Art verrät etwas
- Regel für GDD 9 statt „ein nützliches Verhalten pro Planet“: **Jede Art hat mindestens ein Verhalten, das etwas verrät** (wo etwas liegt, wann etwas geschieht, was sich verändert hat). Fliehen und Wandern allein reichen nicht.
- Für die gebauten Arten je ein solches Verhalten in den Daten ergänzen (`src/data/creatures/`), Zustände aus der vorhandenen Liste: der Kristalldieb versteckt wirklich (Lager, S7), die Echse flüchtet in Richtung Schatten (Dorn, S4), der Pinguin sammelt sich an Wärmequellen (Glas, S22), die Robbe taucht nur dort, wo das Eis dünn ist. Arten ohne solches Verhalten werden zu Varianten oder entfallen.
- Pflanzen: je Körper eine andere Reaktion (Berührung, Wärme, Erschütterung, federnd), nicht überall „öffnet sich beim Puls“.

**Abnahme:** Die Gesamtzahl der Arten steht im GDD, ist deutlich unter 60 und trägt dieselbe Geschichte. Ein Spieler nennt im Spieltest mindestens zwei Tiere, deren Verhalten ihm geholfen hat.

### S3: CREATE hohl? Etwas bauen, das etwas öffnet (Frage 38)
- **Laderaum und Steuerung** ersetzen durch **Scheinwerfer** (Höhlen, Tiefe) und **Seilwinde** (Wrackteile heben, schwere Steine von Eingängen ziehen). Beide öffnen neue Orte.
- Fester Satz für das GDD: **Ein Bauplan ist erst gut, wenn er einen Ort öffnet, den es vorher nicht gab.** Pure Zahlenverbesserungen entfallen.
- Module nach Frage 17: Wenn das Labor nur „zeigt die offene Frage“, geht es in die Kürzung.

### S23: Drei Zähler statt Inventar
- Das Inventar wird zu drei Zählern (Mineralien, Bioproben, Energiekristalle) und einer kurzen Liste besonderer Fundstücke (Fragmente, Wärmekristall). Kein Raster, keine Stapel. Lager-Modul und Laderaum-Upgrade entfallen. Der Spielstand behält die Zahlen (Version des Spielstands erhöhen, alte Stände umrechnen).
- Prüfregel für jeden Bauplan: Die Ressource muss den Spieler an einen Ort schicken, an dem er sonst nicht wäre. Sonst sinken die Kosten auf das, was man ohnehin dabeihat.

### S24: Module (nach der Entscheidung in 1.2)
- Weg 2: Die gebauten Module werden zu Anlagen der Kartografen umgebaut, die an festen Orten stehen und mit einem Energiekristall anlaufen (wie die Maschine in der Höhle). Daten statt Platzieren mit P; P entfällt als Taste.
- Weg 1: Nur das Habitat bleibt, die anderen Module und ihre Baupläne fallen weg, Daten und Tests in `src/data/modules.ts` und `src/systems/modules.ts` ziehen mit.

### S7: Abbau und Seltenes (Frage 26)
- Gewöhnliche Mineralien bleiben zum Abbauen, aber der Abbau wird kürzer (von etwa 4 s auf etwa 2 s), bis der Spieltest zeigt, wie es sich anfühlt.
- Energiekristalle in größerer Menge findet man nur durch Verstehen: Lager des Kristalldiebs, Kristalle, die nur nach einem Ausbruch auf Esse freiliegen. Ein Fund pro Körper genügt zum Anfang.

### S13: Motivation und Brummel (Frage 34)
- Brummels Texte in `src/data/brummel.ts` bekommen je Fragment eine Stufe. Mit jedem Fragment wird er eigenwilliger. Das kostet nur Text und das Gesicht am Schiff.
- Der Anlass im GDD, Abschnitt 1: Das erwachende Netz hat den Absturz ausgelöst.

**Abnahme:** Im Spieltest weiß die Person nach dem Pulsantrieb, warum sie weitermacht, und kann es in einem Satz sagen.

## Reihenfolge und Aufwand

| Welle | Inhalt | Aufwand (grob) | Abhängig von |
| --- | --- | --- | --- |
| 0 | Spieltest | 1 Sitzung plus Testperson | – |
| 1 | Entscheidungen, Texte und Adressen | 3 bis 4 Sitzungen | – |
| 2 | Marker-Drift stoppen | 4 Sitzungen | 0 (Bestätigung) |
| 3 | Vermutungs-Versuch auf Mira | 3 bis 4 Sitzungen plus Spieltest | 2 |
| 4 | Finsternis, Gefahren, Rätsel fair, Vorspulen | 6 bis 8 Sitzungen | 0 |
| 5 | Varianten, Bauen, Abbau, Brummel | 6 bis 8 Sitzungen | 3 (für Varianten und Brummel) |

Bei 5 Stunden pro Woche sind das grob **12 bis 16 Wochen**. Das ist ehrlich gerechnet, nicht klein. Deshalb gilt die Reihenfolge: Welle 2 und 3 sind das, was das Spiel von seiner Idee trennt; wer nur zwei Wellen schafft, macht diese.

## Was nicht in diesem Plan steht

- Neue Planeten, Esse, Mycelia: ruhen bis Welle 3.
- Fotorätsel, Postkarten, Fernrohr, Musik aus dem Codex (Fragen 33, 40, 41): erst nach Welle 5, einzeln entscheiden.
- Backend, prozedurales Universum, Gamepad: bleiben vertagt.

## Wie der Plan gepflegt wird

- Nach jeder Welle: Stand und Abnahme hier eintragen, betroffene Fragen in OPEN_QUESTIONS in „Entschieden“ verschieben, GDD an das Gebaute anpassen (Regel aus der Roadmap).
- **Eine neue Idee nur gegen eine alte (S31):** Was neu in GDD oder OPEN_QUESTIONS kommt, nennt, was dafür entfällt. Annahmen für neue Fragen lauten „Nein“, bis ein Schritt dieses Plans sie aufruft.
- Vor einer Messung, die verglichen werden soll, die Version in `package.json` erhöhen.
- Ändert ein Schritt eine Höhe, braucht er einen neuen `GENERATOR_VERSION` und aktualisierte Golden Tests. Keiner der Schritte oben tut das; Gezeiten (4.2) und der Meeresgrund (Phase 5b) sind die Stellen, an denen man aufpassen muss.
