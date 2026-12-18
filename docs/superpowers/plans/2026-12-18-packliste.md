# Packliste – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Installierbare Web-App (PWA) für Familien-Packlisten mit Produktkatalog, Mengenvorschlägen nach Reisedauer, Abhaken, Handy-Export per Link und Abschluss-Feier.

**Architecture:** Svelte 5 Single-Page-App ohne Router-Bibliothek (Ansicht im App-Zustand). Reine Fachlogik (Vorschläge, Link-Kodierung, Sicherung) liegt in `src/lib/domain` und `src/lib/share` ohne UI-Abhängigkeit und ist vollständig getestet. Daten in IndexedDB über `idb`; der UI-Zustand liest/schreibt über `src/lib/db.ts`.

**Tech Stack:** Vite 6, Svelte 5 (Runes), TypeScript, vite-plugin-pwa, idb, qrcode, Vitest + @testing-library/svelte + fake-indexeddb + jsdom, GitHub Actions → GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-18-packliste-design.md` · Gestaltungsreferenz: `docs/design/prototyp.html`

## Global Constraints

- Alle Texte der Oberfläche auf Deutsch, **keine Ausrufezeichen**, kurze Beschriftungen ohne Schlusspunkt
- Farben exakt: Flächen `#f3efe8 / #fdfbf7 / #efe9df`, Text `#1f1b16 / #5e554a / #736a5e`, Linie `rgba(31,27,22,.08)`, Akzent `#9a5f6a`, Akzent gedrückt `#85505a`, Funken `#d4a9b0 #ecd3d6 #9a5f6a #e9d6b4`, Erledigt `#3f6b4e`
- Schriften lokal (kein CDN): Instrument Sans 400/500/600 (Bedienung), Instrument Serif (nur Reisename + Feier-Überschrift), JetBrains Mono (Daten, Zähler)
- Eine Easing-Kurve `cubic-bezier(.22,1,.36,1)`; Druck `scale(.97)`; Animiert werden nur `transform, opacity, color, background-color, box-shadow, stroke-dashoffset`; `prefers-reduced-motion` schaltet Bewegung ab
- 4-px-Raster; Radien: Steuerelemente 8–10, Karten 16, Dialoge 20
- Glas (`backdrop-filter`) nur für Seitenleiste, Dialoge, Abschluss; Clay-Schatten nur für Häkchen, Mengen-Knöpfe, Hauptknopf
- Icons: Lucide (`lucide-svelte`), 16 px, Strich 1,5, Farbe der Textrolle; keine Emojis
- Tipp-Flächen auf dem Handy ≥ 44 px; Textkontrast ≥ 4,5 : 1; sichtbarer Fokusring; Häkchen mit `aria-pressed`
- Keine Nutzerdaten an Server; Handy-Daten nur im `#`-Teil der URL
- `base` in Vite = `/packliste/` (GitHub-Pages-Pfad, danach nicht mehr ändern)

## Review Focus

1. **Kaputter oder abgeschnittener Handy-Link** (Messenger kürzt, Tippfehler) → freundliche Meldung „Dieser Link ist unvollständig“, kein weißer Bildschirm, keine bestehende Liste überschrieben → Test in Task 4
2. **Enddatum vor Startdatum oder Dauer 0** → Formular verhindert Speichern mit Hinweis; `tripDays` wirft nicht, sondern liefert mindestens 1 nur bei gültigen Daten → Tests in Task 2 und Task 7
3. **Produkt gelöscht oder umbenannt, alte Reise geöffnet** → Positionen zeigen weiter den gespeicherten Namen → Test in Task 3
4. **Import einer fremden/kaputten JSON-Datei** → Abbruch mit Meldung, vorhandene Daten bleiben unverändert → Test in Task 3
5. **Sehr große Liste (200 Positionen) aufs Handy** → Link bleibt unter 8 000 Zeichen; darüber Hinweis „Liste sehr lang, Link evtl. zu lang für manche Apps“ → Test in Task 4

---

## Dateistruktur

```
index.html
vite.config.ts                 PWA, base, Vitest
src/main.ts
src/App.svelte                 Shell: Desktop-Ansicht vs. Handy-Ansicht
src/styles/tokens.css          Farben, Radien, Kurve, Schatten (Glas/Clay)
src/styles/fonts.css           @font-face (Dateien in public/fonts)
src/lib/domain/types.ts        alle Datentypen
src/lib/domain/suggest.ts      tripDays, suggestQty, buildPositions, recompute
src/lib/domain/progress.ts     progress, isComplete
src/lib/domain/seed.ts         Beispiel-Produkte + Standard-To-dos
src/lib/db.ts                  IndexedDB-Zugriff
src/lib/backup.ts              exportBackup, importBackup
src/lib/share/codec.ts         encodeSnapshot, decodeSnapshot, toSnapshot
src/lib/share/received.ts      mergeReceived + Speicher der empfangenen Listen
src/lib/state.svelte.ts        App-Zustand (aktuelle Ansicht, geladene Daten)
src/components/                Sidebar, TripTag, ProgressRing, PackList, PositionRow, QtyStepper,
                               CheckBox, ViewToggle, PersonChips, Finale, SendDialog, Dialog
src/views/                     TripsView, TripEditor, ProductsView, ProductEditor, PersonsView,
                               TemplatesView, TodosView, ReviewView, BackupView, MobileView
tests/                         spiegelt src/
.github/workflows/pages.yml
```

---

### Task 1: Projektgerüst, Gestaltungsgrundlagen, Test-Setup

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.ts`, `src/App.svelte`, `src/styles/tokens.css`, `src/styles/fonts.css`, `public/fonts/*.woff2`, `tests/setup.ts`, `tests/app.test.ts`, `.gitignore`

**Interfaces:**
- Produces: CSS-Variablen `--bg --card --raised --t1 --t2 --t3 --line --accent --accent-press --ok --ease --sans --serif --mono` und Klassen `.glass`, `.clay`, `.btn`, `.btn.primary`, `.btn.quiet` (Werte 1:1 aus `docs/design/prototyp.html`)

- [ ] **Step 1:** `git init`; Vite-Svelte-TS-Projekt anlegen; Abhängigkeiten: `idb qrcode lucide-svelte`; Dev: `vite-plugin-pwa vitest @testing-library/svelte jsdom fake-indexeddb @types/qrcode`
- [ ] **Step 2:** Schriften als woff2 nach `public/fonts/` (Instrument Sans 400/500/600, Instrument Serif 400, JetBrains Mono 400/500, alle OFL); `fonts.css` mit `font-display: swap`
- [ ] **Step 3:** `tokens.css` aus dem Prototyp übernehmen (`:root`-Block, Button-, Glas-, Clay-Stile, Fokusring, reduced-motion-Regel)
- [ ] **Step 4:** `vite.config.ts`: `base: '/packliste/'`, VitePWA mit `registerType:'autoUpdate'`, Manifest `name:'Packliste'`, `theme_color:'#f3efe8'`, `display:'standalone'`, `start_url:'/packliste/'`; Vitest `environment:'jsdom'`, `setupFiles:['tests/setup.ts']` (importiert `fake-indexeddb/auto`)
- [ ] **Step 5: Test** `tests/app.test.ts`: `render(App)` → Text „Packliste“ ist sichtbar
- [ ] **Step 6:** `npm test` → PASS; `npm run build` → ohne Fehler, `dist/manifest.webmanifest` existiert
- [ ] **Step 7:** Commit `chore: Projektgerüst mit Gestaltungsgrundlagen`

### Task 2: Datentypen und Vorschlagslogik

**Files:**
- Create: `src/lib/domain/types.ts`, `src/lib/domain/suggest.ts`, `src/lib/domain/progress.ts`
- Test: `tests/domain/suggest.test.ts`, `tests/domain/progress.test.ts`

**Interfaces:**
- Produces (`types.ts`):
```ts
type Id = string; // crypto.randomUUID()
interface Person { id: Id; name: string; isChild: boolean }
type AppliesTo = 'each' | 'adults' | 'children' | 'family' | { personIds: Id[] };
type Rule = { kind: 'perDays'; everyDays: number } | { kind: 'fixed'; count: number };
interface Product { id: Id; name: string; category: string; appliesTo: AppliesTo; rule: Rule;
  childExtra: number; washLimited: boolean; bag?: string;
  lastReview?: { tripId: Id; missing: number; unused: number } }
interface Todo { id: Id; text: string; done: boolean }
interface Template { id: Id; name: string; productIds: Id[]; todos: string[] }
const FAMILY = 'family';
interface Position { id: Id; productId?: Id; name: string; category: string; personId: Id | typeof FAMILY;
  qty: number; suggested: number; ruleText: string; bag?: string; checked: boolean;
  manual: boolean; updatedAt: number; review?: { missing: number; unused: number } }
interface Trip { id: Id; name: string; destination?: string; start?: string; end?: string; days: number;
  personIds: Id[]; washFromDay?: number; templateId?: Id; bags: string[]; positions: Position[];
  todos: Todo[]; celebrated: boolean; updatedAt: number }
interface Meta { lastBackup?: number; formatVersion: 1 }
```
- Produces (`suggest.ts`):
  - `tripDays(start: string, end: string): number | null` – ISO-Daten, inkl. beider Tage; `null` wenn ungültig oder Ende < Start
  - `ruleText(p: Product): string` – „1 pro Tag“, „1 pro 3 Tage“, „fest 2“, mit Zusatz „, +2 Kind“ wenn `childExtra>0`
  - `suggestQty(p: Product, person: Person | null, trip: Pick<Trip,'days'|'washFromDay'>): number`
  - `appliesToPerson(p: Product, person: Person): boolean`
  - `buildPositions(products: Product[], persons: Person[], trip: Trip): Position[]` – pro Produkt eine Position je passender Person, bei `'family'` genau eine mit `personId:FAMILY`
  - `recompute(trip: Trip, products: Product[], persons: Person[]): Trip` – neue Vorschläge; Positionen mit `manual:true` behalten `qty`, bekommen aber neues `suggested`
- Produces (`progress.ts`): `progress(positions: Position[]): { done: number; total: number; pct: number }`, `isComplete(positions: Position[]): boolean` (false bei leerer Liste)

- [ ] **Step 1: Tests schreiben** (`suggest.test.ts`):
```ts
const tshirt = { rule:{kind:'perDays',everyDays:1}, childExtra:2, washLimited:true, appliesTo:'each' } // + Pflichtfelder
const hose = { rule:{kind:'perDays',everyDays:3}, childExtra:0, washLimited:true, appliesTo:'each' }
expect(tripDays('2027-07-12','2027-07-18')).toBe(7)
expect(tripDays('2027-07-18','2027-07-12')).toBeNull()
expect(tripDays('','2027-07-12')).toBeNull()
expect(suggestQty(tshirt, adult, {days:7})).toBe(7)
expect(suggestQty(tshirt, child, {days:7})).toBe(9)
expect(suggestQty(hose, adult, {days:7})).toBe(3)
expect(suggestQty(tshirt, adult, {days:14, washFromDay:7})).toBe(7)
expect(suggestQty({...tshirt, washLimited:false}, adult, {days:14, washFromDay:7})).toBe(14)
expect(suggestQty(fixed2, adult, {days:21})).toBe(2)
// buildPositions: Mama, Papa, Mia(Kind) + T-Shirt('each') + Ladekabel('family') + Rasierer({personIds:[papa]}) + Kuscheltier('children')
//  → 3 T-Shirt-Positionen, 1 Ladekabel mit personId 'family', 1 Rasierer bei Papa, 1 Kuscheltier bei Mia
// recompute: days 7→10, Position A manual:true qty 5 bleibt 5 mit suggested 10; Position B manual:false wird 10
expect(ruleText(hose)).toBe('1 pro 3 Tage'); expect(ruleText(tshirt)).toBe('1 pro Tag, +2 Kind')
```
`progress.test.ts`: 3 von 4 → `{done:3,total:4,pct:75}`; leere Liste → `isComplete` false; alle → true
- [ ] **Step 2:** `npx vitest run tests/domain` → FAIL (Module fehlen)
- [ ] **Step 3:** Typen und Funktionen implementieren; Menge `perDays` = `Math.ceil(effTage / everyDays) + (child ? childExtra : 0)`, `effTage = washLimited && washFromDay ? Math.min(days, washFromDay) : days`; `fixed` = `count` (+ childExtra bei Kind)
- [ ] **Step 4:** Tests → PASS
- [ ] **Step 5:** Commit `feat: Vorschlagslogik für Packmengen`

### Task 3: Speicher und Sicherung

**Files:**
- Create: `src/lib/db.ts`, `src/lib/backup.ts`, `src/lib/domain/seed.ts`
- Test: `tests/db.test.ts`, `tests/backup.test.ts`

**Interfaces:**
- Consumes: Typen aus Task 2
- Produces (`db.ts`), DB-Name `packliste`, Version 1, Stores `persons products templates trips received` (keyPath `id`) und `meta` (Schlüssel `'meta'`):
  - `getAll<T>(store: StoreName): Promise<T[]>`, `get<T>(store, id): Promise<T|undefined>`, `put<T>(store, value: T): Promise<void>`, `remove(store, id): Promise<void>`
  - `getMeta(): Promise<Meta>`, `setMeta(m: Partial<Meta>): Promise<void>`
  - `requestPersist(): Promise<boolean>` (ruft `navigator.storage?.persist?.()`, sonst false)
- Produces (`backup.ts`):
  - `exportBackup(): Promise<Blob>` – JSON `{ app:'packliste', formatVersion:1, exportedAt, persons, products, templates, trips }`; setzt `meta.lastBackup`
  - `importBackup(file: Blob): Promise<{ ok: true } | { ok: false; reason: string }>` – prüft `app==='packliste'` und Arrays; nur bei Erfolg wird in **einer** Transaktion geleert und geschrieben
  - `backupOverdue(meta: Meta, now: number): boolean` – true wenn nie gesichert oder älter als 30 Tage
- Produces (`seed.ts`): `sampleProducts(): Product[]` (ca. 30, Kategorien Kleidung, Dokumente, Pflege, Technik, Kind, Apotheke, Sonstiges), `defaultTodos: string[]` (Pflanzen gießen, Herd aus, Fenster zu, Ausweise prüfen, Müll raus, Kühlschrank leeren)

- [ ] **Step 1: Tests:** put/get/getAll/remove Rundlauf je Store; Trip mit Position `name:'T-Shirt'`, danach Produkt umbenennen und löschen → `get('trips')` liefert Position weiterhin mit `name:'T-Shirt'` (Review Focus 3); `exportBackup` → `importBackup` stellt alle Stores gleich wieder her; `importBackup(new Blob(['{"foo":1}']))` → `{ok:false}` und vorhandene Trips unverändert (Review Focus 4); `importBackup(new Blob(['kaputt']))` → `{ok:false}`; `backupOverdue` mit 31 Tagen → true, 29 Tagen → false, ohne `lastBackup` → true; `sampleProducts()` hat ≥ 25 Einträge, alle mit gültiger Regel
- [ ] **Step 2:** `npx vitest run tests/db.test.ts tests/backup.test.ts` → FAIL
- [ ] **Step 3:** Implementieren
- [ ] **Step 4:** Tests → PASS
- [ ] **Step 5:** Commit `feat: Speicher, Sicherung und Beispiel-Produkte`

### Task 4: Handy-Link kodieren und empfangen

**Files:**
- Create: `src/lib/share/codec.ts`, `src/lib/share/received.ts`
- Test: `tests/share/codec.test.ts`, `tests/share/received.test.ts`

**Interfaces:**
- Consumes: `Trip`, `Person`, `Position`, `Todo`
- Produces:
```ts
interface Snapshot { v: 1; tripId: Id; name: string; destination?: string; start?: string; end?: string; days: number;
  persons: { id: Id; name: string }[];
  items: { id: Id; name: string; category: string; personId: Id | 'family'; qty: number; bag?: string; checked: boolean }[];
  todos: Todo[]; receivedAt?: number }
toSnapshot(trip: Trip, persons: Person[]): Snapshot
encodeSnapshot(s: Snapshot): Promise<string>         // deflate-raw + base64url, ohne '='
decodeSnapshot(code: string): Promise<Snapshot>      // wirft ShareLinkError('unvollständig'|'unbekannte Version')
shareUrl(code: string): string                       // `${location.origin}/packliste/#l=${code}`
LINK_WARN_LENGTH = 8000
mergeReceived(old: Snapshot | undefined, incoming: Snapshot): Snapshot   // Häkchen von old für gleiche item.id behalten
saveReceived(s: Snapshot): Promise<void>; listReceived(): Promise<Snapshot[]>; updateReceived(s: Snapshot): Promise<void>
```
- [ ] **Step 1: Tests:** Rundlauf mit Umlauten („Kühltasche“, „Mädchen“) gleich; Code enthält nur `[A-Za-z0-9_-]`; `decodeSnapshot(code.slice(0,-10))` → wirft `ShareLinkError` mit `reason:'unvollständig'` (Review Focus 1); `decodeSnapshot('')` → wirft; Snapshot mit `v:2` → `'unbekannte Version'`; 200 Positionen mit realistischen Namen → `shareUrl(code).length < LINK_WARN_LENGTH` (Review Focus 5); `mergeReceived`: alt Item A abgehakt, neu A (nicht abgehakt) + B → A abgehakt, B nicht; Item, das im neuen fehlt, verschwindet
- [ ] **Step 2:** Tests → FAIL
- [ ] **Step 3:** Implementieren (`CompressionStream`/`DecompressionStream`; jsdom hat sie ab Node 18 über `globalThis` – falls nicht, in `tests/setup.ts` aus `node:stream/web` setzen)
- [ ] **Step 4:** Tests → PASS
- [ ] **Step 5:** Commit `feat: Handy-Link kodieren und empfangen`

### Task 5: App-Hülle, Seitenleiste, Kofferanhänger, Fortschrittsring

**Files:**
- Create: `src/lib/state.svelte.ts`, `src/components/Sidebar.svelte`, `TripTag.svelte`, `ProgressRing.svelte`, `Dialog.svelte`
- Modify: `src/App.svelte`
- Test: `tests/components/shell.test.ts`

**Interfaces:**
- Consumes: `db.ts`, `progress.ts`, `backupOverdue`
- Produces (`state.svelte.ts`): `app = $state({ view: View, tripId?: Id, persons, products, templates, trips, meta })`, `type View = 'trips'|'trip'|'products'|'persons'|'templates'|'todos'|'review'|'backup'`, `loadAll(): Promise<void>`, `saveTrip(t: Trip)`, `saveProduct(p)`, `savePerson(p)`, `saveTemplate(t)`, `deleteX(store,id)` – jeweils DB + Zustand
- `ProgressRing` Props `{ done: number; total: number }`; `TripTag` Props `{ trip: Trip; persons: Person[] }`; `Dialog` Props `{ open: boolean; title: string; onclose: () => void }` + Snippet-Inhalt, Glas-Fläche, Esc schließt, Fokus bleibt im Dialog

- [ ] **Step 1: Tests:** Seitenleiste zeigt „Reisen, Meine Produkte, Vorlagen, Vor der Abfahrt, Sicherung“; anstehende/vergangene Reisen nach `end` relativ zu heute getrennt; Klick auf „Meine Produkte“ setzt `app.view='products'`; `ProgressRing` mit 3/4 zeigt „75 %“ und „3 von 4“; Hinweis „Sicherung fällig“ erscheint wenn `backupOverdue`
- [ ] **Step 2:** → FAIL
- [ ] **Step 3:** Umsetzen nach Prototyp (Seitenleiste 256 px Glas, Navigationszeilen 36 px, Anhänger mit Öse und `clip-path`, Ring 96 px mit `stroke-dashoffset`-Übergang 500 ms); beim Start `requestPersist()`
- [ ] **Step 4:** → PASS; `npm run dev` und optisch mit `docs/design/prototyp.html` vergleichen
- [ ] **Step 5:** Commit `feat: App-Hülle mit Seitenleiste und Kofferanhänger`

### Task 6: Personen und Produktkatalog

**Files:**
- Create: `src/views/PersonsView.svelte`, `ProductsView.svelte`, `ProductEditor.svelte`
- Test: `tests/views/products.test.ts`

**Interfaces:**
- Consumes: `state.svelte.ts`, `ruleText`, `sampleProducts`

- [ ] **Step 1: Tests:** Person anlegen mit „Kind“ → in Liste mit Kennzeichnung; Produkt anlegen (Name „Pulli“, Kategorie Kleidung, „1 pro 3 Tage“, gilt für „jede Person“) → erscheint gruppiert unter Kleidung mit Regeltext „1 pro 3 Tage“; leerer Name → Speichern deaktiviert; leerer Katalog zeigt Knopf „Beispiel-Produkte laden“, Klick → ≥ 25 Produkte; Suche filtert nach Name
- [ ] **Step 2:** → FAIL
- [ ] **Step 3:** Umsetzen. Editor-Felder exakt wie Spec 6.3 (Gilt für: Jede Person / Nur Erwachsene / Nur Kinder / Bestimmte Personen / Familie gemeinsam; Regel: „pro Tag“ mit N oder „fest“ mit Anzahl; Kind-Zuschlag; „Vom Waschen begrenzt“; Standard-Gepäckstück)
- [ ] **Step 4:** → PASS
- [ ] **Step 5:** Commit `feat: Personen und Produktkatalog`

### Task 7: Reise anlegen und Packliste

**Files:**
- Create: `src/views/TripsView.svelte`, `TripEditor.svelte`, `src/components/PackList.svelte`, `PositionRow.svelte`, `QtyStepper.svelte`, `CheckBox.svelte`, `ViewToggle.svelte`, `PersonChips.svelte`
- Test: `tests/views/trip.test.ts`

**Interfaces:**
- Consumes: `tripDays`, `buildPositions`, `recompute`, `progress`, `saveTrip`
- `PackList` Props `{ trip: Trip; persons: Person[]; onchange: (t: Trip) => void }`; interner Zustand `mode: 'category'|'person'`, `filter: Id|'all'`

- [ ] **Step 1: Tests:** Reise „Ostsee“ 12.07.–18.07.2027 mit Mama, Papa, Mia → Dauer „7 Tage“, T-Shirt-Positionen 7/7/9; Ende vor Start → Hinweis „Enddatum liegt vor dem Start“ und Speichern deaktiviert (Review Focus 2); ohne Daten mit direkt eingetippter Dauer 5 → Reise speicherbar, Dauer 0 → Speichern deaktiviert; Häkchen klicken → `aria-pressed="true"`, Ring „x von y“ steigt; Mengen-Knopf + → Menge +1 und `manual:true`; Umschalter „Nach Person“ zeigt Spalten Mama, Papa, Mia (5), Familie; Personen-Filter „Papa“ zeigt nur Papas Positionen; Dauer auf 10 ändern → Dialog „Vorschläge neu berechnen?“, Bestätigen → nicht-manuelle Positionen neu, manuelle unverändert; Freitext-Position mit „im Katalog speichern“ → Produkt im Katalog; „Nochmal so“ dupliziert ohne Häkchen; Gepäckstück einer Position zuweisen
- [ ] **Step 2:** → FAIL
- [ ] **Step 3:** Umsetzen nach Prototyp: Zeile 44 px, Häkchen zeichnet sich (dashoffset 260 ms), Zahl hüpft beim Ändern, Karten erscheinen gestaffelt (max. 6 × 50 ms), Zeilen-Unterzeile „Vorschlag 7 · 1 pro Tag“
- [ ] **Step 4:** → PASS
- [ ] **Step 5:** Commit `feat: Reisen anlegen und Packliste abhaken`

### Task 8: Vorlagen und To-dos vor der Abfahrt

**Files:**
- Create: `src/views/TemplatesView.svelte`, `TodosView.svelte`
- Modify: `TripEditor.svelte` (Vorlage wählen), `PackList.svelte` (Abschnitt „Vor der Abfahrt“)
- Test: `tests/views/templates.test.ts`

- [ ] **Step 1: Tests:** Vorlage „Strand“ mit 3 Produkten + To-do „Pflanzen gießen“ anlegen; neue Reise aus Vorlage → genau diese Produkte (Mengen aus Regeln) + To-do; „Als Vorlage speichern“ aus Reise übernimmt Produkt-IDs und To-dos; To-do abhaken bleibt nach Neuladen abgehakt; globale Standard-To-dos aus `defaultTodos` werden Reisen ohne Vorlage vorgeschlagen
- [ ] **Step 2:** → FAIL · **Step 3:** umsetzen · **Step 4:** → PASS
- [ ] **Step 5:** Commit `feat: Vorlagen und To-dos vor der Abfahrt`

### Task 9: Abschluss-Feier

**Files:**
- Create: `src/components/Finale.svelte`, `src/lib/sparks.ts`
- Modify: `PackList.svelte`
- Test: `tests/components/finale.test.ts`

**Interfaces:**
- `Finale` Props `{ open: boolean; destination?: string; count: number; people: number; onclose: () => void }`
- `sparks.ts`: `runSparks(canvas: HTMLCanvasElement, colors: string[]): () => void` (Stopp-Funktion); 3 Stöße (Mitte 140 Teilchen, nach 350 ms links 70, nach 600 ms rechts 70), Schwerkraft 0,12, Reibung 0,985, Ende nach 4,5 s – Verhalten wie `docs/design/prototyp.html`
- Sprüche exakt: `["Alles im Koffer", "Die {Ziel} kann kommen"]` (ohne Ziel: „Jetzt kann es losgehen“), `["Fertig gepackt", "Jetzt nur noch losfahren"]`, `["Nichts vergessen", "Habt eine wunderbare Reise"]`; Unterzeile `"{Spruch} · {count} Positionen für {people} Personen"`; Knopf „Gute Reise“

- [ ] **Step 1: Tests:** letzte Position abhaken → Dialog mit einem der drei Überschriften erscheint; `trip.celebrated` wird true; erneutes Öffnen der Reise zeigt keine Feier; ein Häkchen entfernen und wieder setzen → Feier erneut; To-dos offen beeinflussen die Feier nicht; mit `matchMedia('(prefers-reduced-motion: reduce)')` = true wird `runSparks` nicht aufgerufen
- [ ] **Step 2:** → FAIL · **Step 3:** umsetzen (Canvas über der Karte, `pointer-events:none`, Glas-Schleier, Stempel mit gezeichnetem Haken) · **Step 4:** → PASS
- [ ] **Step 5:** Commit `feat: Abschluss-Feier mit Funken`

### Task 10: Aufs Handy senden und Handy-Ansicht

**Files:**
- Create: `src/components/SendDialog.svelte`, `src/views/MobileView.svelte`
- Modify: `src/App.svelte` (Ansichtswahl: `location.hash` beginnt mit `#l=` oder `matchMedia('(max-width: 767px)')` → `MobileView`)
- Test: `tests/views/mobile.test.ts`

**Interfaces:**
- Consumes: `toSnapshot`, `encodeSnapshot`, `decodeSnapshot`, `shareUrl`, `LINK_WARN_LENGTH`, `mergeReceived`, `saveReceived`, `listReceived`, `updateReceived`, `Finale`

- [ ] **Step 1: Tests:** SendDialog zeigt Link, QR-Code (`<canvas>` oder `<img>`), „Link kopieren“ schreibt in `navigator.clipboard`; „Teilen“ nur wenn `navigator.share` existiert; Link länger als `LINK_WARN_LENGTH` → Hinweis; MobileView mit gültigem `#l=` → Liste nach Kategorie, Abhaken speichert (`updateReceived`), Hash wird danach mit `history.replaceState` entfernt; gleicher Link nochmal mit geänderter Menge → Häkchen bleiben; kaputter Hash → Meldung „Dieser Link ist unvollständig“ und bestehende Listen unverändert; ohne Hash: Übersicht empfangener Listen, Knopf „Link einfügen“ liest `navigator.clipboard.readText()`; leer → Anleitung „Teilen → Zum Home-Bildschirm“; abgehakte Zeilen stehen am Ende ihrer Kategorie; alle Zeilen ≥ 44 px hoch
- [ ] **Step 2:** → FAIL · **Step 3:** umsetzen · **Step 4:** → PASS
- [ ] **Step 5:** Commit `feat: Liste aufs Handy senden und dort abhaken`

### Task 11: Rückblick nach der Reise

**Files:**
- Create: `src/views/ReviewView.svelte`
- Modify: `TripsView.svelte` (Hinweis „Kurzer Rückblick?“ bei `end < heute` ohne Rückblick), `PositionRow.svelte` (Hinweis + „übernehmen“)
- Test: `tests/views/review.test.ts`

- [ ] **Step 1: Tests:** Rückblick: T-Shirt Mama „unbenutzt 2“ → `product.lastReview = {tripId, missing:0, unused:2}`; neue Reise → Position T-Shirt zeigt „Letztes Mal 2 unbenutzt“ und Knopf „übernehmen“; Klick → Menge −2 (nicht unter 0), `manual:true`; Regel des Produkts unverändert; „hat gefehlt 1“ → Hinweis „Letztes Mal 1 zu wenig“, übernehmen → +1
- [ ] **Step 2:** → FAIL · **Step 3:** umsetzen · **Step 4:** → PASS
- [ ] **Step 5:** Commit `feat: Rückblick nach der Reise`

### Task 12: Sicherungs-Ansicht

**Files:**
- Create: `src/views/BackupView.svelte`
- Test: `tests/views/backup-view.test.ts`

- [ ] **Step 1: Tests:** „Sicherung herunterladen“ erzeugt Datei `packliste-sicherung-JJJJ-MM-TT.json` und aktualisiert „Zuletzt gesichert am …“ in der Seitenleiste; „Sicherung laden“ fragt „Alle aktuellen Daten ersetzen?“ und ersetzt erst nach Bestätigung; fehlerhafte Datei → Meldung mit `reason`, nichts geändert
- [ ] **Step 2:** → FAIL · **Step 3:** umsetzen · **Step 4:** → PASS
- [ ] **Step 5:** Commit `feat: Sicherung herunterladen und laden`

### Task 13: Veröffentlichung auf GitHub Pages und Abschlussprüfung

**Files:**
- Create: `.github/workflows/pages.yml`, `public/icons/icon-192.png`, `icon-512.png`, `apple-touch-icon.png` (Öse-Motiv: Altrosa-Ring auf `#f3efe8`), `README.md` (Installation PC/iPhone, Sicherung)
- Modify: `index.html` (`apple-mobile-web-app-capable`, `apple-touch-icon`, `theme-color`)

- [ ] **Step 1:** Workflow: bei Push auf `main` → `npm ci && npm test && npm run build` → `actions/deploy-pages`
- [ ] **Step 2:** `npm run build && npx vite preview` → in Chrome: Lighthouse PWA „installierbar“, offline (DevTools Offline) lädt die App und eine geöffnete Liste
- [ ] **Step 3:** Mit Playwright bei 375 × 812 die Handy-Ansicht mit einem erzeugten Link öffnen, abhaken, neu laden → Häkchen bleibt
- [ ] **Step 4:** Commit `chore: Veröffentlichung auf GitHub Pages`
- [ ] **Step 5:** Nutzer legt GitHub-Konto und Repository `packliste` an, aktiviert Pages (Quelle: GitHub Actions) und pusht – **Push nur nach Zustimmung des Nutzers**
