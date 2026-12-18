# Packliste – Design

Stand: 18.12.2026 · Status: Entwurf zur Freigabe

Markierung: **[Nutzer]** = so entschieden; **[Claude]** = mein Vorschlag, korrigierbar.

## 1. Worum es geht

Eine Familie (z. B. Mama, Papa, Mia 5 Jahre) plant Reisen und will nicht jedes Mal die Packliste neu schreiben. Produkte werden einmal angelegt und bleiben gespeichert. Für jede neue Reise schlägt die App anhand von Dauer und Mitreisenden passende Mengen vor (7 Tage → 7 T-Shirts, nicht 14). Gepackt wird am PC oder unterwegs mit dem iPhone, beides mit Abhaken. Ist alles abgehakt, gibt es eine kleine Feier.

Das Programm soll sich hochwertig anfühlen: ruhig, sorgfältig, ein bisschen festlich.

## 2. Ziele, Nicht-Ziele, Anti-Ziele

**Ziele**
- Produktkatalog anlegen, bearbeiten, wiederverwenden [Nutzer]
- Reise mit Dauer und Personen anlegen; Packliste wird sofort vorgeschlagen [Nutzer]
- Mengen pro Position einstellbar (z. B. T-Shirt 12×) [Nutzer]
- Abhaken in der App [Nutzer]
- Liste aufs Handy schicken und dort abhaken, auch offline [Nutzer]
- Läuft auf iPhone wie eine App (Home-Bildschirm) [Nutzer]
- Zusatzfunktionen, alle gewünscht [Nutzer]: Vorlagen, Kategorien, Rückblick nach der Reise, Koffer-Zuordnung, To-dos vor der Abfahrt, Fortschritt pro Person
- Abschluss-Animation mit Funken und Spruch [Nutzer]

**Nicht-Ziele (vorerst)**
- Abgleich zwischen Geräten oder mehreren Handys – wird später nachgerüstet [Nutzer]; die Datenstruktur bereitet das vor (Abschnitt 6.6)
- Konten, Anmeldung, Server mit Nutzerdaten
- Native iOS-App aus dem App Store
- Wetter-Anbindung, Gewicht, Einkaufslisten

**Anti-Ziele (wäre ein Fehlschlag, auch wenn es technisch läuft)**
- Daten gehen verloren, weil der Browser-Speicher geleert wurde
- Vorschläge sind so unpassend, dass man jede Menge von Hand korrigiert
- Die App wirkt wie eine generische KI-Vorlage (Lila-Verläufe, Emojis, Glühen)
- Auf dem Handy muss man zoomen oder präzise tippen

## 3. Rahmenbedingungen

- Windows-PC als Hauptgerät, iPhone (Safari) unterwegs
- Kostenlos: Bereitstellung über GitHub Pages [Nutzer]; der Nutzer legt dafür ein kostenloses GitHub-Konto an
- Keine Nutzerdaten auf einem Server. Die Liste fürs Handy steckt im Link-Teil hinter `#`, der vom Browser nicht an den Server geschickt wird
- Muss offline funktionieren (Service Worker)
- Auch am PC wird die App von der GitHub-Pages-Adresse installiert (Edge/Chrome: „App installieren“). Die Daten hängen an genau dieser Adresse; ändert sie sich (z. B. anderer Repo-Name), sind sie nur über die Sicherung umziehbar. Die Adresse wird deshalb einmal festgelegt und nicht mehr geändert

## 4. Ansätze

| | Ansatz | Abwägung |
|---|---|---|
| **A – gewählt** [Nutzer] | Installierbare Web-App (PWA), Handy-Liste per Link | Ein Programm für PC und iPhone, offline; braucht einmal kostenloses Hosting; Daten im Browser-Speicher → Sicherung nötig |
| B | Windows-Programm (Tauri) + HTML-Datei als Export | Kein Hosting; aber iPhone zeigt HTML-Dateien nur als Vorschau, Abhaken wird nicht gespeichert; iOS-App bräuchte später Mac + Apple-Konto (99 €/Jahr) |
| C | Electron | Wie B, aber >100 MB; verworfen |

Gewählt wurde A, weil sie als einziger Weg das iPhone ohne Mac und ohne Apple-Konto abdeckt und der spätere Abgleich sauber nachrüstbar ist.

## 5. Technik [Claude]

- **Svelte 5 + Vite + TypeScript** – klein, schnell, gute Übergänge/Animationen eingebaut
- **vite-plugin-pwa** – Manifest, Service Worker, Offline-Betrieb, Installierbarkeit
- **IndexedDB** über die kleine Bibliothek `idb` als Speicher; beim Start `navigator.storage.persist()` anfragen, damit der Browser nicht von sich aus löscht
- **Link-Kodierung** mit der eingebauten `CompressionStream("deflate-raw")` + Base64url, ohne Zusatzbibliothek
- **Vitest** für Tests der Vorschlagslogik und der Link-Kodierung
- **GitHub Actions** baut und veröffentlicht auf GitHub Pages
- Schriften lokal mitgeliefert (offline), Icons: Lucide

## 6. Funktionen im Detail

### 6.1 Navigation (aus dem Prototyp)
Seitenleiste: Reisen · Meine Produkte · Vorlagen · Vor der Abfahrt; darunter die Reisen gruppiert nach „Anstehend“ und „Vergangen“; unten „Sicherung“ mit Datum der letzten Sicherung.

### 6.2 Personen
- Personen gehören zur Familie und werden pro Reise ausgewählt (wer fährt mit)
- Felder: Name, Kind ja/nein [Claude: statt Alter, reicht für die Regeln]
- Es gibt immer die feste Gruppe „Familie“ für Gemeinsames (Ladekabel, Reiseapotheke)

### 6.3 Produkte und Vorschlagsregeln
Felder eines Produkts:
- Name, Kategorie (frei wählbar, Vorschläge: Kleidung, Dokumente, Pflege, Technik, Kind, Apotheke, Sonstiges)
- **Gilt für**: jede Person · nur bestimmte Personen · nur Kinder · nur Erwachsene · Familie (einmal gemeinsam)
- **Regel**:
  - `pro Tag`: 1 pro N Tage (N = 1, 2, 3 …)
  - `fest`: feste Anzahl pro Reise
- **Kind-Zuschlag**: +X für Kinder (optional, z. B. T-Shirt +2)
- **Vom Waschen begrenzt**: ja/nein
- Standard-Gepäckstück (optional)

Formel für `pro Tag`:
```
tage    = Reisedauer
wenn Produkt „vom Waschen begrenzt“ und Reise „Waschen ab Tag W“: tage = min(Reisedauer, W)
menge   = aufrunden(tage / N) + (Kind ? Kind-Zuschlag : 0)
```
Beispiele: 7 Tage, T-Shirt 1/Tag → 7; lange Hose 1 pro 3 Tage → 3; 14 Tage mit Waschen ab Tag 7 → T-Shirt 7.

Der Vorschlag wird beim Anlegen der Reise einmal berechnet. Danach gehört die Menge der Reise; jede Zeile zeigt den ursprünglichen Vorschlag und die Regel klein darunter („Vorschlag 7 · 1 pro Tag“). Ändert man Dauer oder Personen später, fragt die App, ob die Vorschläge neu berechnet werden sollen; von Hand geänderte Mengen bleiben unangetastet [Claude].

### 6.4 Reisen
- Felder: Name, Ziel (optional), Start- und Enddatum (Dauer = Enddatum − Startdatum + 1, also 12.–18.07. = 7 Tage; Dauer lässt sich auch direkt eintippen, z. B. wenn die Daten noch offen sind) [Claude], Personen, „Waschen ab Tag“ (optional), Vorlage (optional)
- Packliste: Positionen = Produkt × Person (bzw. einmal für „Familie“), mit Menge, Gepäckstück, abgehakt ja/nein
- Positionen hinzufügen aus dem Katalog oder als einmaliges Freitext-Produkt (mit Häkchen „im Katalog speichern“)
- Zwei Ansichten mit Umschalter [Nutzer, aus dem Prototyp]: **Nach Kategorie** (mit Personen-Filter) und **Nach Person** (Spalten, inkl. „Familie“)
- Fortschrittsring im Kofferanhänger-Kopf; Fortschritt pro Kategorie bzw. Person
- Gepäckstücke pro Reise frei benennbar (Koffer A, Handgepäck, Strandtasche)
- Reise duplizieren („Nochmal so“)

### 6.5 Vorlagen
- Eine Vorlage ist eine benannte Auswahl von Produkten (z. B. Strand, Ski, Städtetrip, Kurztrip) plus Standard-To-dos
- Reise aus Vorlage anlegen; die Mengen kommen trotzdem aus den Regeln
- Aus einer bestehenden Reise eine Vorlage speichern

### 6.6 Handy-Export und Abhaken
- Knopf „Aufs Handy senden“ öffnet ein Fenster mit: Link kopieren · QR-Code · Teilen (Web Share API, wenn verfügbar)
- Der Link enthält eine Momentaufnahme der Reise: `https://<nutzer>.github.io/packliste/#l=<komprimiert>`
- Inhalt der Momentaufnahme: Reise-ID, Name, Daten, Personen, Positionen (ID, Name, Kategorie, Person, Menge, Gepäckstück, abgehakt), To-dos, Version des Formats
- Auf dem iPhone: dieselbe App öffnet sich in einer schlanken Handy-Ansicht (Liste nach Kategorie, Personen-Filter, große Tipp-Flächen ≥ 44 px, Abgehaktes rutscht ans Ende der Kategorie)
- Das iPhone speichert die Liste lokal; ein späterer Link derselben Reise ersetzt die Liste, behält aber Häkchen für Positionen mit gleicher ID [Claude]
- Kurze Anleitung beim ersten Öffnen: „Teilen → Zum Home-Bildschirm“
- Für den späteren Abgleich: jede Position hat eine stabile ID und einen Änderungszeitpunkt
- **iOS-Eigenheit**: Ein Link aus WhatsApp/Mail öffnet sich in Safari, nicht in der App auf dem Home-Bildschirm, und beide haben getrennte Speicher. Darum [Claude]:
  - Der Link funktioniert direkt in Safari (Liste wird dort gespeichert und ist offline abhakbar)
  - Die installierte App hat zusätzlich den Knopf **„Link einfügen“**, der den Link aus der Zwischenablage liest
  - Die Handy-Startseite zeigt alle empfangenen Listen; ohne Liste die Anleitung
- **Welche Ansicht?** Mit `#l=` im Link oder auf schmalen Bildschirmen (< 768 px) startet die Handy-Ansicht, sonst die volle App [Claude]

### 6.7 Vor der Abfahrt (To-dos)
- Pro Reise eine kurze Aufgabenliste (Pflanzen gießen, Herd aus, Ausweise prüfen), abhakbar, wird mit aufs Handy geschickt
- Standard-To-dos kommen aus der Vorlage oder einer globalen Liste

### 6.8 Rückblick nach der Reise
- Nach dem Enddatum zeigt die Reise den Hinweis „Kurzer Rückblick?“
- Pro Position markierbar: **hat gefehlt** (+ Anzahl) oder **unbenutzt** (Anzahl)
- Beim nächsten Vorschlag für dieses Produkt erscheint ein Hinweis („Letztes Mal 2 unbenutzt“) mit Knopf „übernehmen“, der die Menge anpasst. Die Regel selbst ändert sich nicht automatisch [Claude: nachvollziehbarer als stilles Lernen]

### 6.9 Sicherung
- Export der gesamten Datenbank als JSON-Datei, Import (ersetzt nach Rückfrage)
- Hinweis in der Seitenleiste, wenn die letzte Sicherung älter als 30 Tage ist [Claude]

### 6.10 Abschluss-Feier [Nutzer]
- Sobald alle Positionen einer Reise abgehakt sind (PC und Handy; To-dos zählen nicht mit [Claude]): Glas-Schleier, Funken in Altrosa/Champagner aus drei Stößen, Haken-Stempel, zufälliger Spruch
- Sprüche (ohne Ausrufezeichen): „Alles im Koffer – Die <Ziel> kann kommen“, „Fertig gepackt – Jetzt nur noch losfahren“, „Nichts vergessen – Habt eine wunderbare Reise“; Liste erweiterbar
- Einmal pro Erreichen; wird erneut gezeigt, wenn etwas abgehakt wurde und wieder alles fertig ist
- Bei „Bewegung reduzieren“ nur Stempel und Text, keine Funken

## 7. Gestaltung

Referenz: `docs/design/prototyp.html` (klickbar). Abgestimmte Richtung [Nutzer]:

- **Charakter**: ruhig, sorgfältig, ein bisschen festlich
- **Welt**: Koffer und Reiseunterlagen; Signatur ist der **Kofferanhänger** mit Öse als Kopf jeder Reise
- **Glas** nur für schwebende Ebenen (Seitenleiste, Dialoge, Abschluss); **Clay** für drückbare Bedienelemente (Häkchen, Mengen-Knöpfe, Hauptknopf)
- **Farben**: warme, fast neutrale Flächen `#f3efe8 / #fdfbf7 / #efe9df`; Text `#1f1b16 / #5e554a / #736a5e`; **Akzent Altrosa `#9a5f6a`** (Druck `#85505a`) [Nutzer]; Akzent-Hellton für Funken `#d4a9b0`, Champagner `#e9d6b4`; Erledigt-Grün `#3f6b4e`
- **Schrift**: Instrument Sans (Bedienung), Instrument Serif (nur Reisename und Feier-Überschrift), JetBrains Mono (Daten, Zähler). Offen: Der Nutzer kann noch eine eigenständigere Überschriften-Schrift wählen
- **Bewegung**: eine Kurve `cubic-bezier(.22,1,.36,1)`; Druck skaliert 0,97; Haken zeichnet sich; Ring und Zahlen gleiten; Inhalte erscheinen gestaffelt (max. 6 × 50 ms); nichts blinkt oder schwebt; `prefers-reduced-motion` wird beachtet
- Raster 4 px, Radien: Steuerelemente 8–10, Karten 16, Dialoge 20
- Barrierefreiheit: Kontrast mind. 4,5 : 1 für Text, sichtbarer Fokusring, alles per Tastatur bedienbar, Häkchen mit `aria-pressed`

## 8. Datenmodell [Claude]

```
Person      { id, name, istKind }
Produkt     { id, name, kategorie, giltFuer, personIds?, regel: {art:'proTag', alleNTage} | {art:'fest', anzahl},
              kindZuschlag, waschbegrenzt, gepaeck?, notiz? , rueckblick?: {fehlte, unbenutzt, reiseId} }
Vorlage     { id, name, produktIds[], todos[] }
Reise       { id, name, ziel?, start, ende, personIds[], waschenAbTag?, vorlageId?, gepaeckstuecke[],
              positionen[], todos[], gefeiert, geaendertAm }
Position    { id, produktId?, name, kategorie, personId | 'familie', menge, vorschlag, regelText,
              gepaeck?, abgehakt, geaendertAm, rueckblick? }
Todo        { id, text, erledigt }
Meta        { letzteSicherung, formatVersion }
```
Name und Kategorie werden in der Position mitgespeichert, damit alte Reisen stimmen, auch wenn das Produkt später umbenannt wird.

## 9. Dem Entwickler überlassen
- Genaue Aufteilung in Komponenten und Dateien
- Gestaltung der Formulare (Produkt, Reise) im Rahmen von Abschnitt 7
- QR-Code-Erzeugung (kleine Bibliothek erlaubt)
- Leere Zustände (erste Nutzung): kurze Anleitung plus Knopf „Beispiel-Produkte laden“ mit ca. 30 typischen Produkten [Claude]

## 10. Erfolg
- Neue 7-Tage-Reise für 3 Personen aus Vorlage in unter 1 Minute, mit höchstens ein paar Mengen-Korrekturen
- Liste per Link aufs iPhone, dort offline abhakbar
- Nach Leeren des Browser-Caches lässt sich alles aus der Sicherung wiederherstellen
