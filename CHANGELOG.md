# Changelog

Alle relevanten Änderungen werden hier dokumentiert.
Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionierung nach [SemVer](https://semver.org/lang/de/).

## [Unreleased]

### Hinzugefügt

- **Auf die umgebende Box reagieren** (Tab Erweitert → Hover) für jeden Block: Hover-Werte gelten, sobald die Maus auf der umgebenden Spalte, Karte oder Box ist. Dazu eine eigene Deckkraft bei Hover.
- **Button:** Schriftart, Buchstabenabstand, Gross-/Kleinschreibung und Schriftstil. **Button-Gruppe:** eigener Abstand der Zeilen.
- **Accordion:** Innenabstand des Inhalts pro Seite; Innenabstand für einzelne Einträge.
- **Icon-Liste:** Icon auf der Grundlinie des Textes.
- **Mehr anzeigen:** Der erste Block kann ein Kurztext sein, der nach dem Aufklappen dem langen Inhalt Platz macht.
- **Bild-Box:** Überschriften oder übrige Blöcke erst bei Hover zeigen, auf Wunsch mit Verschiebung; Zoom und Filter für das Bild, normal und bei Hover.
- **Zahlen-Box:** Form hinter der Zahl mit Grösse, Lage, Farbe, Eckenradius, Rahmen und Schatten.
- **Trenner:** weite und volle Breite; neue Formen Mulde, Kerbe und Gerade, auch für *Formen am Rand*.
- **Beiträge:** Anzahl Kommentare als Element, Höhe des Bildes pro Gerät, eigener Abstand der Zeilen, weite und volle Breite.
- **Stackable umwandeln:** kennt neu die Blöcke *Expand*, *Image Box*, *Number Box*, *Separator* und *Posts*, ausserdem Angaben aus älteren Stackable-Versionen (Verläufe, Icon-Listen, Abstände). Übernommen werden neu der Hover der übergeordneten Box, Versatz und Deckkraft bei Hover sowie Breite, Lage und Innenabstand von Spalten ohne Container.
- **Greenshift umwandeln:** Der Konverter ersetzt neu auch die Blöcke von Greenshift, im Editor und für alle Inhalte auf einmal, z. B. bei Blocksy-Starter-Sites: Zeilen, Spalten, Container, Texte, Buttons, Bilder, Icons, Listen, Zähler, Videos, Fortschrittsbalken und Accordions.
- **Vorlage «Beispielseite mit allen Blöcken»:** ganze Seite zum Ausprobieren, jeder Block einmal, mit eigenen Beispielbildern.
- **Spalten:** *Abstand in die Breiten einrechnen*, damit Spalten wie `50%` + `50%` samt Abstand in eine Zeile passen.

### Geändert

- **Stackable umwandeln:** Umgewandelte Seiten sehen dem Original deutlich ähnlicher: Abstände, Zeilen, Spaltenbreiten, grosse Schriften auf Tablet und Handy, Linien über Titeln, Icon-Farben und Bild-Boxen. Mit dem Theme Blocksy gelten dessen Vorgaben für Titel und Buttons.
- Der Menüpunkt *Stackable-Blöcke umwandeln* heisst neu **In cf65-Blöcke umwandeln**.
- **Icon, Icon-Button:** Kleine Icons sind nicht mehr so hoch wie eine Textzeile.

### Behoben

- **Farbschicht:** Ein Verlauf mit durchsichtiger Farbe zeigt das Bild darunter; bisher lag die erste Farbe voll darüber.
- **Maximale Breite:** Blöcke ragen im Theme Blocksy auf schmalen Fenstern nicht mehr an den Rand.
- **Accordion:** Titel haben im Theme Blocksy keinen zusätzlichen Rand nach unten mehr.
- **Tabs, Landkarte, Zahlen-Box:** Im Theme Blocksy fehlten Innenabstand und Markierung der Tabs, der Rahmen von *Karte laden* und die grosse Schrift der Zahl.
- **Abstände in Boxen:** Im Theme Blocksy stand unter Titeln und Texten in Karten, Boxen, Hero, Accordion, Tabs, Zeitleiste und Beiträgen zusätzlicher Leerraum. Jetzt gilt nur der Abstand des Blocks; selbst eingestellte Aussenabstände bleiben. **Bestehende Seiten mit Blocksy werden dadurch etwas kompakter.**
- **Count Up, Untertitel, Testimonial:** Schriftgrösse und -stärke gelten auch im Theme Blocksy.
- **Video Popup:** Das Vorschaubild behält auch in Themes mit eigenen Regeln für Bilder seine Höhe.
- **Abstand der Zeilen** gilt auch, wenn nur der allgemeine Abstand pro Gerät gesetzt ist.

## [1.5.0] – 2027-01-02

### Hinzugefügt

- **Spalten:** Spalten pro Zeile und Umbruch pro Gerät, Abstand der Zeilen, maximale Inhaltsbreite (frei oder wie im Theme), waagrechte Ausrichtung.
- **Spalte:** Anordnung der Blöcke untereinander oder nebeneinander, Ausrichtung und Abstand der Blöcke, maximale Inhaltsbreite, letzter Block nach unten, Textausrichtung, Lage der Spalte, Innenabstand pro Seite, Aussenabstand und Hintergrundfarbe bei Hover.
- **Bild:** Höhe, Seitenverhältnis, Einpassung, Fokuspunkt, Zoom, Schatten, Filter, Farbschicht (Verlauf, Deckkraft, Mischmodus), Eckenradius pro Ecke, Bildgrösse und Lightbox; vieles pro Gerät oder bei Hover. Dazu Innenabstand, Rahmen und Hintergrundfarbe des Blocks.
- **Button:** Icon mit Seite, Grösse, Abstand und Farbe, Rahmen (auch pro Seite), Schatten, Verlauf, Breite, Hover-Effekte, Innenabstand pro Seite und Eckenradius pro Ecke; Farben, Rahmenfarbe und Schatten auch bei Hover.
- **Icon:** Hover-Farbe der Form, Rahmen und Schatten der Form (auch bei Hover), Innenabstand pro Seite und Gerät, Eckenradius pro Ecke, Drehung, Deckkraft und Hover-Effekt.
- **Icon-Button:** Rahmen, Schatten, Verlauf, Innenabstand pro Seite und Gerät, Eckenradius pro Ecke, Drehung, Deckkraft und Hover-Effekt.
- **Icon mit Text:** Link für den ganzen Block, Icon vor oder nach dem Text, senkrechte Ausrichtung, volle Typografie, Form hinter dem Icon mit Rahmen und Schatten, Drehung und Deckkraft des Icons; Farben auch bei Hover, Abstand pro Gerät.
- **Icon-Liste:** nummerierte Liste, Spalten pro Gerät, Trennlinien, Ausrichtung, volle Typografie, Drehung und Deckkraft des Icons; Hover pro Eintrag.
- **Count Up:** volle Typografie mit Verlauf und Textschatten (Farben auch bei Hover), Hintergrundbild, Dauer ab 0,1 Sekunden.
- **Video Popup:** nur der Play-Button ohne Fläche, Ausrichtung, Breite, Höhe und Seitenverhältnis der Vorschau pro Gerät, Bildausschnitt, Zoom, Filter und Farbschicht, Rahmen und Schatten, Eckenradius pro Ecke; Play-Button mit eigenem Icon, Grösse pro Gerät, Form, Rahmen, Schatten, Drehung und Hover-Effekt; Farben auch bei Hover. Für Videodateien: endlos wiederholen, Vollbild und Herunterladen ausblenden.
- **Horizontal Scroller:** mit der Maus ziehen, immer einrasten, Höhe, senkrechte Ausrichtung und Einzug am Anfang; Scrollbalken mit Farben, Höhe und Rundung; Pfeile unten, oben oder links und rechts über dem Inhalt, mit Grösse, Form, Rahmen, Schatten und Hover-Farben, auf Wunsch ein Element pro Klick. Der Editor zeigt die Pfeile in der Vorschau.
- **Carousel:** überblenden statt gleiten, mehrere Folien nebeneinander pro Gerät, automatischer Wechsel mit Pause-Knopf, endlos, mit der Maus ziehen, Mindesthöhe, Hintergrundbild; Pfeile unter, über, auf oder neben dem Inhalt mit eigenem Icon, Grösse, Form, Rahmen, Schatten, Deckkraft und Hover-Farben; Punkte gefüllt oder als Umriss mit Grösse, Abstand und breitem aktivem Punkt, auf Wunsch auf dem Inhalt; beides auf dem Handy ausblendbar. Der Editor zeigt die Bedienung in der Vorschau.
- **Karte:** Bild oben oder unten bis an den Rand, links oder rechts neben dem Inhalt oder dahinter; Link über die ganze Karte, Mindesthöhe, Ausrichtung und Breite des Inhalts, letzter Block nach unten, Textfarbe auch bei Hover. Der Hover-Effekt des Bildes kann für die ganze Karte gelten.
- **Hero:** Link über den ganzen Hero, Inhalt als Box mit eigenem Hintergrund, Rahmen und Schatten, Farbschicht mit Verlauf und Mischmodus, Textfarbe und Farbschicht auch bei Hover, Blöcke waagrecht ausrichten.
- **Call to Action, Icon-Box, Bild-Box, Zahlen-Box, Preis-Box, Team-Mitglied und Testimonial:** Link über die ganze Box, Mindesthöhe, Ausrichtung der Blöcke, maximale Inhaltsbreite, letzter Block nach unten, Textfarbe auch bei Hover. Die Bild-Box hat neu eine Farbschicht mit Verlauf und Mischmodus, die Preis-Box eine Textfarbe.
- **Spalte:** Reihenfolge pro Gerät, z. B. das Bild auf dem Handy zuerst.
- **Feature:** pro Gerät nebeneinander oder untereinander, eigener Abstand untereinander, maximale Inhaltsbreite, Mindesthöhe.
- **Feature-Raster:** alle Zeilen gleich hoch, maximale Inhaltsbreite, Mindesthöhe, Formen am Rand.
- **Zitat, Inhaltsverzeichnis, Countdown, Zahlen-Box und Mehr anzeigen:** volle Typografie für jeden Textteil (Zitat und Quelle, Titel und Einträge, Zahl und Bezeichnung, Button). Die Felder des Countdowns haben neu einen Rahmen, der Button von *Mehr anzeigen* eine Farbe bei Hover.
- **Beiträge:** volle Typografie für Titel, Datum/Autor, Auszug und Button; Einträge mit Rahmenbreite und Schatten, Farben auch bei Hover; Textausrichtung und Abstand der Elemente pro Gerät; eigener Eckenradius und Zoom bei Hover für das Bild; Button mit Hintergrund, Rahmen, Innenabstand und Eckenradius.
- **Social Buttons:** untereinander statt nebeneinander (pro Gerät), Rahmen, Schatten, Eckenradius pro Ecke und Hover-Effekt.
- **Landkarte:** volle Typografie für Adresse und Knopf, Farben des Knopfs (auch bei Hover) und des Links, Filter für die Kartenbilder, z. B. Graustufen.
- **Trennlinie:** neue Formen Balken, Punkte und Sternchen.
- **Trenner:** Breite der Form pro Gerät.
- **Fortschrittsbalken und -kreis:** volle Typografie für Bezeichnung und Prozentzahl; beim Balken Verlauf der Füllung und eigene Farbe der Prozentzahl.
- **Hinweis:** senkrechte Ausrichtung, Abstand, Textausrichtung, Grösse und Farbe des Schliessen-Buttons.
- **Zeitleiste:** Verlauf der Linie, Form, Rahmen und Lage der Punkte, Abstand zur Linie; pro Eintrag Ausrichtung, Abstand der Blöcke, Textfarbe und Rahmen des Punkts.
- **Accordion:** Schriftgrösse und -stärke der Titel, Farben bei Hover, Icon vor dem Titel, eigene Icon-Farbe für geöffnete Einträge.
- **Tabs:** Schriftgrösse und -stärke der Reiter, Farben bei Hover, Eckenradius, Reiter über die ganze Breite.
- **Hintergrund für Abschnitte und Boxen:** Verlauf, anderes Hintergrundbild auf Tablet und Handy, Fokuspunkt und eigene Bildbreite pro Gerät, beim Scrollen stehen bleiben, Mischmodus. Die Farbschicht kann neu ein Verlauf sein und reagiert bei Hover.
- **Hintergrundvideo** (Tab Style) für Hero, Spalten, Spalte, Karte, Call to Action, Feature und Folie: stumm und endlos, mit Pause-Knopf; lädt erst, wenn es sichtbar ist, und respektiert reduzierte Bewegung.
- **Folie:** Anordnung, Ausrichtung und Abstand der Blöcke wie bei der Spalte, Mindesthöhe, Textausrichtung, Hintergrundbild und Farbschicht.
- **Text, Überschrift und Untertitel:** Schriftart, Zeilenhöhe pro Gerät, Buchstabenabstand, Gross-/Kleinschreibung, kursiv, Linie, Textschatten und Farbverlauf (beide auch bei Hover). Beim Umwandeln untereinander bleiben alle Stile erhalten.
- **Blockbreite** (Tab Layout) für jeden Block: maximale Breite pro Gerät und Lage.
- **Schatten frei einstellbar** bei allen Blöcken mit Schatten: Farbe, Versatz, Weichheit, Ausdehnung, nach innen; normal und bei Hover. **Filter** beim Bild ebenso: Helligkeit, Kontrast, Sättigung, Graustufen, Sepia, Farbton, Unschärfe.
- **Position** (Tab Erweitert) für jeden Block: relativ, absolut, haftend oder fest, Versatz pro Seite und Ebene pro Gerät, Überlauf.
- **Alle Blöcke mit diesen Panels:** Innenabstand pro Seite, Rahmenbreite pro Seite (auch pro Gerät), Aussenabstand links und rechts, Eckenradius pro Ecke.
- **Stackable umwandeln:** nutzt diese Einstellungen statt eigenem CSS und kennt neu die Blöcke *Hero*, *Card*, *Call to Action*, *Icon Box*, *Pricing Box*, *Price*, *Team Member*, *Testimonial*, *Feature*, *Feature Grid*, *Accordion*, *Tabs*, *Timeline*, *Notification*, *Divider*, *Progress Bar*, *Progress Circle*, *Blockquote*, *Table of Contents*, *Countdown*, *Map* (mit Koordinaten), *Icon Button* und *Icon List*.

### Geändert

- **Neue Seitenleiste** für alle cf65-Blöcke: Tabs mit Icons, immer nur ein offenes Panel, Längen mit Regler und Zurücksetzen, Farbfelder mit Vorschau, Ausrichtungen und Rahmenstile als Icon-Knöpfe. Gerät und Hover schaltet man direkt neben der Beschriftung um.
- Rahmen, Rahmenfarbe und Schatten stehen gemeinsam im Panel **Rahmen & Schatten**.
- Farben lassen sich mit Transparenz wählen.
- Icons wechseln ihre Hover-Farbe mit einem weichen Übergang, ausser bei reduzierter Bewegung.

### Behoben

- Stackable umwandeln: Eine eigene Reihenfolge der Spalten auf Tablet und Handy bleibt erhalten.
- Stackable umwandeln: Ein Carousel überblendet, wechselt von selbst und zeigt mehrere Folien wie in Stackable; Pfeile und Punkte sehen gleich aus.
- Stackable umwandeln: Der Horizontal Scroller rastet wie in Stackable in der Mitte ein, lässt sich mit der Maus ziehen und zeigt den Scrollbalken nur, wenn er dort eingeschaltet war.
- Video Popup: Videodateien aus dem Upload-Ordner öffnen sich auch dann im Popup, wenn nur die Adresse gespeichert ist (z. B. aus Stackable umgewandelt).
- Stackable umwandeln: Ein Video Popup zeigt das ganze Vorschaubild statt eines Ausschnitts in 16:9 und behält Icon, Farbschicht und Beschriftung.
- Stackable umwandeln: Count Up ohne eigene Dauer zählt wie in Stackable eine Sekunde statt zwei.
- Das Link-Feld ragt nicht mehr über den Rand der Seitenleiste.
- Testimonial: Der Platzhalter der Bildunterschrift drückt im Editor Name und Funktion nicht mehr zusammen.
- Icon-Liste: Kleine Icons stehen jetzt wirklich auf der Mitte der ersten Textzeile.
- Eine Einheit lässt sich auch vor der Zahl wählen; bisher sprang sie auf `px` zurück.

## [1.4.0] – 2026-12-31

### Hinzugefügt

- **Link für Bild, Icon und ganze Spalte** (Layout → Link): Adresse, dynamischer Wert, neuer Tab. Buttons und Links in einer verlinkten Spalte behalten ihr eigenes Ziel.
- **Seitensuche im Link-Feld**, auch bei Button und Icon-Button: Titel tippen und Seite auswählen.
- **Stackable-Blöcke umwandeln** (Optionen-Menü des Editors): ersetzt die Stackable-Blöcke des geöffneten Inhalts durch cf65-Blöcke, auch wenn Stackable nicht mehr aktiv ist. Unterstützt Spalten, Überschrift, Text, Untertitel, Button, Button-Gruppe, Bild, Icon, Icon mit Text, Abstandhalter, Count Up, Video Popup, Carousel und Horizontal Scroller. Fremde und nicht unterstützte Blöcke bleiben unverändert; was sich nicht übertragen lässt, zeigt der Dialog vorher an.
- **Alle Inhalte auf einmal umwandeln** (Einstellungen → cf65 Blocks → Umwandeln): Liste aller Inhalte mit Stackable-Blöcken nach Art, Auswahl einzeln oder pro Art (leere Überreste sind nicht vorausgewählt), Umwandlung in einem Durchgang und Zurücksetzen pro Inhalt.

## [1.3.0] – 2026-12-30

### Hinzugefügt

- Block **Button-Gruppe (cf65)** (`cf65/button-group`): Buttons und Icon-Buttons neben- oder untereinander, Position und Abstand pro Gerät.
- **Farbschicht über dem Bild** (Tab Style): Farbe und Deckkraft zwischen Hintergrundbild und Inhalt, bei Spalten, Spalte, Karte, Call to Action, Feature, Feature-Raster, Icon-Box, Zahlen-Box, Preis-Box, Team-Mitglied und Testimonial.
- **Sichtbarkeit** (Tab Erweitert): Deckkraft und Ausblenden pro Gerät für jeden cf65-Block mit `uniqueId`.
- **Schriftstärke** für Text, Überschrift, Untertitel und Button.
- **Mindesthöhe** pro Gerät für Spalten und Spalte.

## [1.2.0] – 2026-12-30

### Hinzugefügt

- **Rahmen-Animation**: Bereich im Tab Style von Accordion, Call to Action, Karte, Carousel-Folie, Spalten, Spalte, Feature, Feature-Raster, Hero, Icon-Box, Bild-Box, Hinweis, Zahlen-Box, Preis-Box, Team-Mitglied und Testimonial. Ein leuchtendes Licht (oder zwei, oder ein drehender Verlauf) läuft um den Rahmen; Farben, Breite, Länge, Umlaufzeit, Leuchten, Richtung und „Nur bei Hover“ einstellbar. Reines CSS ohne Skript, steht bei „Bewegung reduzieren“ still.

## [1.1.0] – 2026-12-27

### Hinzugefügt

- **Posts-Block: Beiträge des aktuellen Archivs** (Phase 11A): In Archiv-Vorlagen, z. B. einem Blocksy Content Block vom Typ *Archive* oder einem Archiv-Template im Website-Editor, zeigt der Block die Beiträge der angezeigten Kategorie-, Schlagwort-, Autor-, Datums-, Such- oder Beitragsseite, mit den Seitenzahlen des Archivs (`…/page/2/`).

### Behoben

- Vorlagen (Patterns) in Themes ohne die Farben *Basis*/*Kontrast*, z. B. **Blocksy**: Hero und Call to Action hatten keinen dunklen Hintergrund, die Überschriften waren darauf nicht lesbar. Neu definiert das Plugin `--cf65-base` und `--cf65-contrast` (Theme-Farben, sonst Blocksy-Palette, sonst Weiss/Dunkelgrau); die Überschriften dieser Vorlagen haben ihre Farbe ausdrücklich gesetzt.
- **Social Buttons** und **Beiträge** in Themes, die jede Liste einrücken, z. B. **Blocksy**: Icons und Beitragsraster beginnen wieder am linken Rand.
- **Beiträge**: Titel- und Button-Farbe wirken auch, wenn das Theme eine eigene Link-Farbe setzt. Ohne Titelfarbe übernimmt der Titel die Überschriftenfarbe des Themes.

## [1.0.0] – 2026-12-10

Erste stabile Version.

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
- **Blöcke Welle 2, Gruppe 5B** (Zahlen und Fortschritt): **Count Up** (`cf65/count-up`): getippte Zahl mit Text (z. B. „CHF 1'200+“, auch Platzhalter) zählt beim Sichtbarwerden vom Startwert hoch, Format bleibt erhalten. **Fortschrittsbalken** (`cf65/progress-bar`) und **Fortschrittskreis** (`cf65/progress-circle`, SVG): Bezeichnung und Prozentwert als Text, Grafik dekorativ; füllen sich beim Sichtbarwerden (abschaltbar). Gemeinsamer Store `cf65/reveal`; der Server gibt die Zahl zusätzlich als Endwert nur für Screenreader aus; ohne JavaScript und bei „Bewegung reduzieren“ sofort der Endwert. **Countdown** (`cf65/countdown`): dynamischer Block auf ein Datum in der Zeitzone der Website; Restzeit vom Server, im Browser tickend (auch auf zwischengespeicherten Seiten korrekt); Einheiten einzeln ausblendbar; nach Ablauf bei 0 stehen bleiben, Text anzeigen oder ausblenden; `role="timer"` und Ablaufdatum für Screenreader.
- **Blöcke Welle 2, Gruppe 5C** (nebeneinander und Video): **Carousel** (`cf65/carousel`, Folien `cf65/carousel-slide`): eine Folie aufs Mal, natives Scrollen mit Einrasten (CSS scroll-snap), Pfeile und Punkte (Store `cf65/carousel`); Region mit Bezeichnung, Folien „n von m“, aktiver Punkt mit `aria-current`; ohne JavaScript eine waagrecht scrollbare Liste. **Horizontal Scroller** (`cf65/horizontal-scroller`): beliebige Blöcke in einer scrollbaren Reihe; Breite je Element, Abstand, Einrasten und Scrollbalken einstellbar; optionale Pfeile (Store `cf65/scroller`), die verschwinden, wenn alles passt. **Video Popup** (`cf65/video-popup`): Vorschaubild mit Play-Button, Video in nativem `<dialog>`; YouTube nur über youtube-nocookie.com, Vimeo mit `dnt=1`, Videos aus der Mediathek; Player lädt erst beim Klick und wird beim Schliessen entfernt, im Editor nie eingebettet; Erkennung der Adressen in PHP und JS mit gemeinsamen Testfällen; ohne JavaScript ein Link zum Video.
- **Blöcke Welle 2, Gruppe 5D**: **Inhaltsverzeichnis** (`cf65/table-of-contents`): dynamischer Block; die Liste entsteht beim Anzeigen aus dem fertigen Inhalt (`the_content`), nur angezeigte Überschriften zählen; Überschriften ohne Anker erhalten eine eindeutige ID aus dem Text; Ebenen wählbar (Standard H2–H3), verschachtelte Liste; Editor-Vorschau aus den Überschrift-Blöcken. **Karte** (`cf65/map`): OpenStreetMap mit Markierung; lädt erst nach „Karte laden“ (Leaflet 1.9.4 mitgeliefert in `assets/vendor/leaflet`, Kacheln von tile.openstreetmap.org); Platzhalter mit Adresse und Link zu openstreetmap.org (auch ohne JavaScript); Adresssuche im Editor über Nominatim nur auf Klick; Mausrad-Zoom abschaltbar (Standard aus).
- **Posts-Block** (`cf65/posts`, Phase 6): dynamischer Block für Beiträge, Seiten und eigene Inhaltstypen (auch ACF/Pods) als Raster mit Spalten pro Gerät. Layouts **Karte** und **Liste** mit ein-/ausblendbaren, sortierbaren Elementen (Bild, Titel, Datum, Autor, Kategorien, Auszug, Button) oder **eigenes Item-Template** aus beliebigen Blöcken mit dynamischen Werten des jeweiligen Beitrags (Vorlagen zum Start). Filter nach Taxonomien, Autoren, IDs, aktuellen Beitrag ausschliessen; Sortierung u. a. nach Titel, Datum oder einem ACF-/Pods-/Meta-Feld (nur angebotene Felder, als Text oder Zahl); Offset. **Seitenzahlen** über einen eigenen URL-Parameter pro Block (ohne JavaScript, cachefähig, Sprung zum Block). Immer nur veröffentlichte Beiträge ohne Passwort, Obergrenzen für Anzahl, Offset und Seiten. Editor-Routen `cf65-blocks/v1/posts/sort-fields` und `/posts/preview` (nur mit `edit_posts`).
- **Transform** (Phase 7A): alle cf65-Blöcke mit `uniqueId` erhalten im Tab „Erweitert“ den Bereich „Transformieren“: Verschieben, Drehen, Skalieren, Neigen (pro Gerät), Ursprung, Hover-Werte mit Übergang. Werte als CSS-Variablen über den CSS-Generator (neue Werttypen `angle` und `number` in PHP und JS), Klasse `cf65-transform` zur Laufzeit; im Editor sofort sichtbar.
- **Motion Effects** (Phase 7A): Attribut `cf65Motion` mit **Einblenden** (Vorlagen oder eigene Startwerte, Dauer, Verzögerung, Verlauf; einmalig beim Sichtbarwerden) und **Scrollen** (verschieben, drehen, Deckkraft, Skalieren, Unschärfe über den Weg durch das Fenster; CSS `animation-timeline: view()`, sonst Skript-Ersatz). Pro Gerät abschaltbar, Vorschau im Editor, „Bewegung reduzieren“ und fehlendes JavaScript zeigen den Block sofort. Stylesheet (≈ 3 KB) und Skript (≈ 1,5 KB) nur auf Seiten, die sie brauchen. Prüfung beim Speichern im AttributeGuard; PHP und JS mit gemeinsamen Testfällen.
- **Shape Divider** (Phase 7B): Bereich „Formen am Rand“ (Tab Style) für Hero, Spalten, Spalte, Karte, Call to Action, Feature und Carousel-Folie; oben und unten je bis zu drei Lagen mit Form, Farbe, Deckkraft, Höhe (pro Gerät), Spiegeln und Umkehren. Attribut `cf65Dividers`; SVG zur Laufzeit vor dem schliessenden Tag (`Advanced\Dividers`), im Editor per Portal sichtbar.
- **Bildform** (Phase 7B): Blob-Masken (12 eigene Formen, `includes/Advanced/blobs.json`) für Bild, Bild-Box und Team-Mitglied über CSS `mask-image`; Attribut `styleBlob`.
- **Icon-Verläufe und Hintergrundformen** (Phase 7B): Icon-Block mit Form Kreis, Quadrat, Abgerundet oder Blob sowie Farbverläufen (zwei Farben, Winkel) für Icon und Form; Icon-Verlauf als SVG-`linearGradient` zur Laufzeit (`Advanced\IconStyle`). Wirkt auch in Blöcken, die den Icon-Block enthalten.
- Prüfung aller neuen Attribute im AttributeGuard; PHP und JS mit gemeinsamen Testfällen (`tests/fixtures/advanced/`).
- **Eigenes CSS** (Phase 7C): Bereich „Eigenes CSS“ (Tab „Erweitert“) für alle cf65-Blöcke mit `uniqueId`: Textfeld mit Selektorliste (`supports.cf65.selectors`), Live-Vorschau, Hinweis auf nicht ausgegebene Teile. Jede Regel gilt nur für den Block; `@import`, `@font-face`, `@keyframes` und externe `url()` sind gesperrt (`Advanced\CustomCss`). Ändern nur mit `unfiltered_html`; ohne Berechtigung bleibt gespeichertes CSS beim Speichern erhalten, neues entfällt.
- **Einstellungsseite** (Phase 8A) unter Einstellungen → cf65 Blocks: globale Farben, globale Typografie, Schalter für Auto-Reparatur, Bedingte Anzeige an anderen Blöcken und Debug-Modus. REST-Route `cf65-blocks/v1/settings` nur mit `manage_options`.
- **Globale Farben** (Phase 8A): eine Palette als CSS-Variablen `--cf65-color-<name>` in der Farbauswahl aller Blöcke; Änderungen wirken ohne Neuspeichern.
- **Globale Typografie** (Phase 8A) für Überschrift 1–6, Untertitel, Text und Button von cf65: Schriftart (Theme, Schriftbibliothek, System), Grösse pro Gerät, Stärke, Zeilenhöhe, Zeichenabstand, Schreibweise, Farbe.
- **Block-Stile** (Phase 8B): Aussehen eines Blocks unter einem Namen speichern und auf andere Blöcke gleichen Typs anwenden (Tab „Style“). Änderungen am Stil wirken überall ohne Neuspeichern, eigene Werte am Block haben Vorrang. REST-Route `cf65-blocks/v1/block-styles` nur mit `edit_theme_options`.
- **Stile kopieren und einfügen** (Phase 8B) in der Block-Werkzeugleiste, auch zwischen Beiträgen und verschiedenen Blocktypen.
- **Eigene Icons** (Phase 8C): SVG-Dateien unter *Einstellungen → cf65 Blocks → Icons* hochladen und in jeder Icon-Auswahl verwenden. Übernommen werden nur Formen und geprüfte Werte, nie die Datei selbst. REST-Route `cf65-blocks/v1/icons` nur mit `manage_options`.
- **Role Manager** (Phase 9A): unter *Einstellungen → cf65 Blocks → Rollen* pro Rolle cf65-Blöcke für den Inserter sperren und Editor-Panels ausblenden (Dynamische Werte, Bedingte Anzeige, Block-Stile, Formen, Bewegung, Transformieren, Eigenes CSS). Bei mehreren Rollen gilt die grosszügigste; nur Editor-Oberfläche, Server-Prüfungen unverändert. Option `cf65_blocks_roles`.
- **Block-CSS** (Phase 9B): eigenes CSS pro cf65-Blocktyp unter *Einstellungen → cf65 Blocks → Block-CSS*, gleiche Regeln und Selektorliste wie das eigene CSS am Block, begrenzt auf `.wp-block-cf65-<name>`; nur auf Seiten mit dem Block geladen, auch im Editor. Ändern nur mit `unfiltered_html`. Option `cf65_blocks_block_css`.
- **Import/Export der Einstellungen** (Phase 9B): Farben und Typografie, Block-Stile, eigene Icons, Rollen, Block-CSS und allgemeine Schalter als JSON-Datei; Bereiche wählbar, jeder Bereich wird beim Import ersetzt und neu geprüft (Icons als SVG neu eingelesen). REST `cf65-blocks/v1/settings/export` und `/settings/import` nur mit `manage_options`; WP-CLI `wp cf65 settings export|import`.
- **Font Awesome** (Phase 9C): Verbindung über den API-Token des Font-Awesome-Kontos (*Einstellungen → cf65 Blocks → Icons*), Token bleibt auf dem Server. Reiter „Font Awesome“ in der Icon-Auswahl mit Suche und Stilwahl; gewählte Icons werden serverseitig als SVG geholt, geprüft und als eigenes Icon gespeichert. Pro-Icons mit Scope `svg_icons_pro`. Im Frontend kein Skript und keine Verbindung zu Font Awesome. REST `cf65-blocks/v1/fontawesome/*`.
- Style-Panels: Panels mit `"auto": true` erhält jeder cf65-Block mit `uniqueId` automatisch.
- **Vorlagen (Patterns)** (Phase 10B): 12 Abschnitte aus cf65-Blöcken in der Kategorie *cf65 Blocks* – Hero, Leistungen, Merkmal, Handlungsaufforderung, Team, Preise, Häufige Fragen, Kundenstimmen, Zahlen, Ablauf, Kontakt, Neueste Beiträge. Ohne Bilder, Farben aus den Theme-Farben *Basis*/*Kontrast*. Markup aus den `save()`-Funktionen erzeugt und getestet (`npm run patterns`); Filter `cf65_blocks/patterns`.
- Spalten, Feature-Raster, Feature und Call to Action unterstützen weite und volle Breite (wie der Hero).
- **Englische Übersetzung** (`en_US`, Phase 10C) für Editor, Einstellungen, Blocknamen und Ausgabe auf der Website (`.po`/`.mo`/`.l10n.php` und JSON für die Editor-Skripte in `languages/`), dazu englische Vorlagen unter `patterns/en_US/`. Quelle bleibt Deutsch (Schweizer Schreibweise; keine eigene `de_DE`-Fassung). `npm run i18n` aktualisiert alle Dateien.
- `readme.txt` im WordPress-Format.

### Sicherheit

- **Landkarte** und **Video-Popup**: Ein Autor konnte mit eigenem HTML und gefälschtem Interactivity-Kontext (`data-wp-interactive="cf65/map"` bzw. `"cf65/video-popup"`) ein fremdes Skript laden bzw. eine beliebige Adresse im Player öffnen. Die Leaflet-Adressen kommen jetzt aus `wp_interactivity_config()`; der Video-Player öffnet nur noch YouTube (`youtube-nocookie.com/embed`), Vimeo (`player.vimeo.com/video`) und http(s)-Videodateien. Security-Review aller REST-Routen und Render-Pfade in `docs/SECURITY-REVIEW.md` (Phase 10A).
- Release-ZIP enthält keine Entwicklungsabhängigkeiten (`vendor/`) mehr.

### Behoben

- Beiträge (`cf65/posts`): Unter WordPress 6.7 stürzte der Block im Editor ab (benannter Export von `ServerSideRender` erst ab 6.8), und die Vorschau scheiterte an einem leeren `style`-Attribut (Fehler 400).
- Mehr anzeigen: Fokus auf einem Element im gekürzten Teil klappt den Inhalt auch dann auf, wenn der Browser den Bereich vorher schon zum Element gescrollt hat.

### Geändert

- Die Textdomain wird aus dem Plugin-Ordner `languages/` geladen, auch für die Skripte der Blöcke (`includes/I18n/Translations.php`).
- Landkarte: Der Standard-Linktext „Auf OpenStreetMap öffnen“ wird bei der Ausgabe in die Sprache der Website übersetzt, solange kein eigener Linktext gesetzt ist; gespeichertes Markup bleibt unverändert.
- Deinstallation räumt in einem Netzwerk (Multisite) jede Website auf.
- Block `cf65/map` heisst jetzt **Landkarte (cf65)**, damit er sich von **Karte (cf65)** (`cf65/card`) unterscheidet.
- **CapabilityGuard** entfernt geschützte Attribute ohne Berechtigung nicht mehr pauschal, sondern behält den gespeicherten Wert desselben Blocks.
- Trenner (`cf65/separator`): 12 statt 4 Formen (neu Wellen, Berge, Zickzack, Pfeil, Wolken, Schwung, Buch, Pyramiden), dieselben wie bei den Formen am Rand.
- Icon-Block: Der Eckenradius erscheint nur, wenn keine Hintergrundform gewählt ist.
- Dynamic Content in Templates: Die Felder von „Aktueller Beitrag“ richten sich nach dem Template-Slug (`single` → Beiträge, `page` → Seiten, `single-<typ>`/`archive-<typ>` → Typ); in allgemeinen Templates erscheinen die Felder aller öffentlichen Post-Typen. Bisher bot der Picker in Templates nur die WordPress-Felder an, ohne Post-Typ listete ACF zudem auch Feldgruppen von Taxonomien.
- Dynamic Content: Die Provider-Gruppe „Post-Meta“ heisst nun „Meta“ (Beiträge und Begriffe). REST `dynamic/fields` liefert Gruppen mit `source` und `sourceLabel`; der Auswahlwert im Feld-Picker lautet `source|provider:field`.

- Debug-Modus: Die Blockmessung startet auf `pre_render_block` mit spätester statt frühester Priorität, damit kurzgeschlossene Blöcke (z. B. ausgeblendete) keinen offenen Timer hinterlassen.

[Unreleased]: https://github.com/ChFluri/cf65-blocks/compare/v1.5.0...HEAD
[1.5.0]: https://github.com/ChFluri/cf65-blocks/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/ChFluri/cf65-blocks/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/ChFluri/cf65-blocks/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/ChFluri/cf65-blocks/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/ChFluri/cf65-blocks/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/ChFluri/cf65-blocks/releases/tag/v1.0.0
