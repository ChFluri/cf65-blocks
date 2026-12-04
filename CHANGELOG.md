# Changelog

Alle relevanten Änderungen werden hier dokumentiert.
Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionierung nach [SemVer](https://semver.org/lang/de/).

## [Unreleased]

### Hinzugefügt

- Projektgerüst (Phase 0): Plugin-Bootstrap mit Versionsprüfung, PSR-4-Autoloader, Block-Registrierung über Manifest, eigene Block-Kategorie.
- Tooling: `@wordpress/scripts`, wp-env (PHP 8.5, ACF, Pods, Query Monitor), PHPCS mit Security-Sniffs, PHPStan, PHPUnit + Brain Monkey, Vitest, Playwright.
- Block **Überschrift (cf65)** (`cf65/heading`): Ebene H1–H6, responsive Schriftgrösse und Ausrichtung, Text- und Hover-Farbe; Inspector mit Tabs Layout/Style/Erweitert.
- Block **Text (cf65)** (`cf65/text`): Absatz mit denselben Stil-Optionen; Enter teilt, Rücktaste führt zusammen; Umwandlung von/zu Absatz und Überschrift (cf65).
- Block **Button (cf65)** (`cf65/button`): Link mit Ziel-URL (nur http(s), mailto, tel, relativ), „In neuem Tab öffnen“, Text-/Hintergrundfarbe inkl. Hover, responsive Schriftgrösse und Innenabstände, Eckenradius.
- Block **Bild (cf65)** (`cf65/image`): Mediathek/Upload/URL, Alternativtext, Bildunterschrift, responsive Breite, Ausrichtung, Eckenradius; `wp-image-<id>` für automatisches srcset.
- Blöcke **Spalten (cf65)** / **Spalte (cf65)** (`cf65/columns`, `cf65/column`): 1–6 Spalten, responsiver Abstand und vertikale Ausrichtung, Spaltenbreite pro Gerät; stapelt mobil automatisch.
- CSS-Cache: Das CSS aller cf65-Blöcke eines Beitrags wird beim Speichern berechnet und als Post-Meta `_cf65_blocks_css` abgelegt (Schlüssel: Hash aus Blockname und Attributen, gestempelt mit Plugin- und Generator-Version). Treffer/Neuberechnungen im Debug-Modus sichtbar; Deinstallation entfernt den Cache.
- Security: **AttributeGuard** prüft beim Speichern (`wp_insert_post_data`, jeder Weg inkl. REST) alle cf65-Attribute serverseitig: Typ laut block.json, Stilwerte, responsive Geräte, `uniqueId`, URLs (`supports.cf65.urls`); ungültige Werte werden entfernt, gültiger Inhalt bleibt byte-identisch. **CapabilityGuard** entfernt Attribute aus `supports.cf65.capabilities` ohne passende Berechtigung.
- Security: URL-Prüfung in PHP und JS mit gemeinsamen Testfällen; Payload-Testsuite (PHP + JS) automatisch aus allen block.json; E2E als Mitarbeiter mit manipulierten Attributen per REST.
- Debug-Modus (`CF65_BLOCKS_DEBUG` oder Option `cf65_blocks_debug`, nur für Admins): Messung pro cf65-Block (Zeit, Queries), CSS-Generierung (Zeit, Bytes), Speicher; Ausgabe im Admin-Bar-Menü „cf65 Performance“ und als `Server-Timing`-Header; Hinweis auf Produktivumgebungen; im Editor `performance.measure`. Ohne Debug-Modus No-Op-Profiler ohne zusätzliche Hooks.
- WP-CLI `wp cf65 bench <post-id> [--runs] [--format]`: Mittelwert/p95 pro Blocktyp, Queries, Speicher.
- CSS-Generator: `hoverScope: "selector"` (Hover am Unterelement) und `deviceVar` (CSS-Variable pro Gerät).
- CSS-Generator in PHP und JS mit gemeinsamen Testfällen (identische Ausgabe in Editor und Frontend), typisierter Sanitizer für Farben, Längen und Auswahlwerte.
- Stabile `uniqueId` pro Block; Duplikate erhalten automatisch eine neue ID.
- Update-Sicherheit: Fixture-Test für gespeichertes Markup (`tests/fixtures/blocks/`), inkl. Prüfung auf Fixture der aktuellen `markupVersion`; `deprecated.js` pro Block.
- Auto-Recovery im Editor: ungültige cf65-Blöcke werden beim Laden verlustfrei aus ihren Attributen neu erzeugt (mit Hinweis, rückgängig machbar); fremde Blöcke bleiben unangetastet. Abschaltbar über den Filter `cf65_blocks/auto_recovery`.
- GitHub: CI, CodeQL, Dependency Review, Dependabot, Release-Workflow mit SHA-256-Prüfsumme, Issue-/PR-Vorlagen, Sicherheitsrichtlinie.
- **Conditional Display** (Phase 3): Attribut `cf65Conditions` an allen cf65-Blöcken und – abschaltbar über `cf65_blocks/conditions/core_blocks` – an allen übrigen Blöcken. Modus „Anzeigen wenn“ / „Ausblenden wenn“, Verknüpfung UND / ODER. Regeln: Login-Status, Benutzerrolle, bestimmter Benutzer, Zeitraum, Wochentage, tägliche Uhrzeit (auch über Mitternacht), Post-Typ, Beitrags-ID, Taxonomie-Begriff, Autor, Seitentemplate, Feldwert (ACF, Pods, Post-Meta, WordPress; Operatoren leer, nicht leer, =, ≠, enthält, >, <, wahr, falsch) und code-registrierte Bedingungen (`cf65_blocks/conditions/register`).
- Auswertung nur serverseitig auf `pre_render_block`: Ausgeblendete Blöcke samt inneren Blöcken werden nicht gerendert und erzeugen kein HTML. Nicht auswertbare Regeln (unbekannter Typ, nicht registrierte eigene Bedingung, Fehler im Callback) blenden aus. Feldvergleiche nutzen Objektprüfung und `allow_field` von Dynamic Content.
- Editor: Panel „Bedingte Anzeige“ im Tab „Erweitert“ (cf65) bzw. in den Block-Einstellungen (andere Blöcke), Hinweis zu Page-Caching bei besucher- oder zeitabhängigen Regeln, gestrichelter Rahmen um Blöcke mit Bedingungen. Der Tab „Erweitert“ ist nun bei allen cf65-Blöcken vorhanden (Slot `AdvancedPanels`), auch beim Icon-Listen-Eintrag.
- Security: AttributeGuard bereinigt `cf65Conditions` an allen Blöcken beim Speichern, auch an Core-Blöcken.
- Debug-Modus: Kennzahl „Bedingungen: geprüft, ausgeblendet“ in der Admin-Bar und `cf65-conditions` im `Server-Timing`-Header.
- ACF-Provider: Option `raw` liefert unformatierte Werte (Ja/Nein als `1`/`0`, Datum als `Ymd`) für Vergleiche.
- **Quelle „Archiv-Begriff“** (`current-term`): Felder des Begriffs einer Kategorie-, Schlagwort- oder Taxonomie-Archivseite in Templates – WordPress (Name, Beschreibung, Link, Anzahl), Term-Meta, ACF und Pods – für Text, Link und Bild sowie für den Feldvergleich der bedingten Anzeige. Nur öffentliche Taxonomien (oder mit `edit_term`). Der Feld-Picker gruppiert nach Quelle und Provider; die Quelle wird nur im Template-Editor angeboten (`SourceInterface::picker_ref()`).
- **Pods-Provider** (`pods`): Felder von Post-Typ-Pods (eigene und erweiterte Post-Typen) für Text, Link und Bild sowie für den Feldvergleich der bedingten Anzeige. Unterstützt Text-, Zahl-, Datums-, Ja/Nein-, Website-, oEmbed-, Bild- und Avatar-Felder sowie Relationen zu Beiträgen, Begriffen und Auswahllisten. Zugriffsrechte der Felder aus Pods werden beachtet, Beitragsrelationen über die Objektprüfung gefiltert.
- **Blöcke Welle 2, Gruppe 5A** (interaktiv, barrierefrei): **Accordion** (`cf65/accordion`, `cf65/accordion-item`) auf Basis von `<details>`/`<summary>`, ganz ohne Skript; „Immer nur einen öffnen“ setzt der Server über das native `name`-Attribut (Block-Kontext, verschachtelte Accordions unabhängig). **Tabs** (`cf65/tabs`, `cf65/tab`): gespeichert als Abschnitte mit Überschrift; Reiterleiste, ARIA-Rollen (`tablist`/`tab`/`tabpanel`) und Interactivity-Direktiven ergänzt der Server zur Laufzeit; Tastatur nach WAI-ARIA (Pfeile, Pos1/Ende, Roving-Tabindex), Anker in der URL öffnet den passenden Tab, ohne JavaScript Abschnitte untereinander. **Mehr anzeigen** (`cf65/expand`): kürzt Inhalt auf eine responsive Höhe; Button mit `aria-expanded` und `aria-controls` zur Laufzeit; Fokus im ausgeblendeten Teil klappt auf; ohne JavaScript ist alles sichtbar. Titel von Accordion und Tabs als Überschrift H2–H6 wählbar, mit dynamischen Platzhaltern. Skript-Module (Interactivity API) nur für Tabs und Mehr anzeigen, nur auf Seiten mit dem Block.

### Geändert

- Dynamic Content in Templates: Die Felder von „Aktueller Beitrag“ richten sich nach dem Template-Slug (`single` → Beiträge, `page` → Seiten, `single-<typ>`/`archive-<typ>` → Typ); in allgemeinen Templates erscheinen die Felder aller öffentlichen Post-Typen. Bisher bot der Picker in Templates nur die WordPress-Felder an, ohne Post-Typ listete ACF zudem auch Feldgruppen von Taxonomien.
- Dynamic Content: Die Provider-Gruppe „Post-Meta“ heisst nun „Meta“ (Beiträge und Begriffe). REST `dynamic/fields` liefert Gruppen mit `source` und `sourceLabel`; der Auswahlwert im Feld-Picker lautet `source|provider:field`.

- Debug-Modus: Die Blockmessung startet auf `pre_render_block` mit spätester statt frühester Priorität, damit kurzgeschlossene Blöcke (z. B. ausgeblendete) keinen offenen Timer hinterlassen.
