# cf65 Blocks – Benutzung

Stand: Version 1.5.0. Beschrieben sind alle Funktionen des Plugins; was danach geplant ist, steht im [UMSETZPLAN.md](UMSETZPLAN.md).

## Inhalt

1. [Installation](#1-installation)
2. [Grundlagen](#2-grundlagen)
3. [Blöcke](#3-blöcke)
   - [Überschrift](#31-überschrift-cf65heading)
   - [Text](#32-text-cf65text)
   - [Button](#33-button-cf65button)
   - [Bild](#34-bild-cf65image)
   - [Spalten und Spalte](#35-spalten-cf65columns-und-spalte-cf65column)
   - [Abstandhalter](#36-abstandhalter-cf65spacer)
   - [Trennlinie](#37-trennlinie-cf65divider)
   - [Trenner](#38-trenner-cf65separator)
   - [Untertitel](#39-untertitel-cf65subtitle)
   - [Zitat](#310-zitat-cf65blockquote)
   - [Icon-Blöcke](#311-icon-blöcke)
   - [Container-Blöcke](#312-container-blöcke)
   - [Boxen und Preise](#313-boxen-und-preise)
   - [Personen und Zeitleiste](#314-personen-und-zeitleiste)
   - [Aufklappen und Tabs](#315-aufklappen-und-tabs)
   - [Zahlen und Fortschritt](#316-zahlen-und-fortschritt)
   - [Carousel, Scroller und Video](#317-carousel-scroller-und-video)
   - [Inhaltsverzeichnis und Landkarte](#318-inhaltsverzeichnis-und-landkarte)
   - [Beiträge](#319-beiträge-cf65posts)
   - [Dynamische Werte](#320-dynamische-werte)
   - [Bedingte Anzeige](#321-bedingte-anzeige)
   - [Transformieren und Bewegungseffekte](#322-transformieren-und-bewegungseffekte)
   - [Formen am Rand, Rahmen-Animation, Bildformen und Icon-Verläufe](#323-formen-am-rand-rahmen-animation-bildformen-und-icon-verläufe)
   - [Eigenes CSS](#324-eigenes-css)
   - [Einstellungen, globale Farben und Typografie](#325-einstellungen-globale-farben-und-typografie)
   - [Block-Stile und Stile kopieren](#326-block-stile-und-stile-kopieren)
   - [Eigene Icons](#327-eigene-icons)
   - [Rollen](#328-rollen)
   - [Block-CSS](#329-block-css)
   - [Import und Export der Einstellungen](#330-import-und-export-der-einstellungen)
   - [Font Awesome](#331-font-awesome)
   - [Vorlagen (Patterns)](#332-vorlagen-patterns)
   - [Sprachen](#333-sprachen)
   - [Blöcke von Stackable und Greenshift umwandeln](#334-blöcke-von-stackable-und-greenshift-umwandeln)
4. [Erlaubte Werte](#4-erlaubte-werte)
5. [Update-Sicherheit und Reparatur](#5-update-sicherheit-und-reparatur)
6. [Debug-Modus und Benchmark](#6-debug-modus-und-benchmark)
7. [Für Entwickler: Hooks und gespeicherte Daten](#7-für-entwickler-hooks-und-gespeicherte-daten)
8. [Deinstallation](#8-deinstallation)

---

## 1. Installation

Voraussetzungen: WordPress ≥ 6.7, PHP ≥ 8.5. Ist eine der beiden Versionen zu alt, bleibt das Plugin inaktiv und zeigt im Backend einen Hinweis.

1. `cf65-blocks.zip` aus den [Releases](https://github.com/ChFluri/cf65-blocks/releases) herunterladen.
2. SHA-256-Prüfsumme mit der `.sha256`-Datei vergleichen (siehe [SECURITY.md](../SECURITY.md)).
3. *Plugins → Installieren → Plugin hochladen*, ZIP wählen, aktivieren.

Ein eigenes ZIP aus dem Repo baut `npm run dist`. Es landet als `dist/cf65-blocks.zip` mit `.sha256` im Projekt.

## 2. Grundlagen

### Blöcke finden

Alle Blöcke stehen im Block-Inserter in der Kategorie **cf65 Blocks** und tragen den Zusatz „(cf65)“ im Namen, zum Beispiel „Überschrift (cf65)“.

### Seitenleiste mit drei Tabs

Die Einstellungen eines Blocks sind in der Seitenleiste auf Tabs verteilt:

| Tab | Inhalt |
|---|---|
| **Layout** | Inhaltliche und Anordnungs-Einstellungen (Link, Alternativtext, Ausrichtung, Spaltenzahl, Breite …) |
| **Style** | Aussehen (Schriftgrösse, Farben, Abstände, Eckenradius …) |
| **Erweitert** | **Bedingte Anzeige** (alle Blöcke) und spezielle Optionen, z. B. HTML-Tag beim Überschrift-Block |

*Layout* und *Style* erscheinen nur, wenn der Block dort Einstellungen hat; *Erweitert* ist immer da. Zusätzlich bietet jeder Block im WordPress-Bereich **Erweitert** wie gewohnt *HTML-Anker* und *Zusätzliche CSS-Klasse(n)*.

### Responsive Werte (Desktop, Tablet, Mobil)

Einstellungen mit den Schaltern **Desktop · Tablet · Mobil** lassen sich pro Gerät setzen:

- Ein Klick auf ein Gerät schaltet auch die Geräte-Vorschau des Editors um, und umgekehrt. Was in der Vorschau zu sehen ist, entspricht dem Frontend.
- Neben der Beschriftung steht das Symbol des aktiven Geräts. Mit der Maus darüber (oder mit der Tab-Taste) erscheinen alle drei.
- Ein Punkt am Symbol zeigt, dass für Tablet oder Mobil ein eigener Wert gesetzt ist.
- Ohne eigenen Wert übernimmt Tablet den Desktop-Wert und Mobil den Tablet-Wert (bzw. den Desktop-Wert). Bei Längen steht der übernommene Wert grau im Feld.
- Das rote Symbol *Zurücksetzen* oder ein leeres Feld entfernt den Wert für dieses Gerät.

Breakpoints:

| Gerät | Gilt für Bildschirmbreite |
|---|---|
| Desktop | alle (Grundwert) |
| Tablet | ≤ 1024 px |
| Mobil | ≤ 767 px |

### Längen eingeben

Längenfelder bestehen aus einem Regler, einer Zahl und rechts oben der Einheit (`px`, `em`, `rem`, `%`, `vw`, `vh`). Der Regler deckt den üblichen Bereich ab; ins Zahlenfeld lässt sich jeder Wert eingeben. Ein leeres Zahlenfeld bedeutet „nicht gesetzt“, dann gilt das Standard-Aussehen.

### Hover-Werte

Bei Farben und Schatten schaltet das Zeiger-Symbol neben der Beschriftung auf den Hover-Wert um; gelb heisst, dass gerade der Hover-Wert bearbeitet wird. Ein Punkt zeigt, dass einer gesetzt ist. In den Tabellen dieser Anleitung haben diese Werte den Zusatz *(Hover)*. Sie gelten, solange der Mauszeiger über dem Element steht. Bei Überschrift und Text ist das der ganze Block, beim Button der Button selbst.

### Panels und Icon-Knöpfe

- In jedem Tab ist höchstens ein Panel offen; das nächste zu öffnen schliesst das vorherige.
- Innenabstand und Eckenradius gelten zuerst gemeinsam. Das Symbol rechts neben der Beschriftung schaltet auf einzelne Seiten oder Ecken um; nochmals klicken entfernt die einzelnen Werte.
- Ausrichtungen und Rahmenstile wählt man über Icon-Knöpfe. Nochmals auf den gewählten Knopf klicken stellt den Standard wieder her.

### Gemeinsame Style-Panels

Viele Blöcke haben dieselben Grundeinstellungen. Sie gelten für das **äussere Element** des Blocks und stehen am Ende der Tabs:

| Panel | Tab | Einstellungen |
|---|---|---|
| Abstände | Layout | Innenabstand vertikal/horizontal oder pro Seite, Aussenabstand für alle vier Seiten (je responsiv). Ohne Innenabstand heisst das Panel *Aussenabstand* |
| Blockbreite | Layout | Maximale Breite (responsiv) und Lage des Blocks (links, Mitte, rechts). Links und rechts richten sich nach dem umgebenden Element; direkt auf der Seite ist das der Seitenrand, darum den Block besser in eine Spalte setzen. Bei jedem cf65-Block ausser dem Icon-Listen-Eintrag; Blöcke mit eigener *Breite* zeigen es nur, wenn schon etwas gesetzt ist |
| Rahmen & Schatten | Style | Rahmenstil (Keiner, Durchgezogen, Gestrichelt, Gepunktet, Doppelt), Rahmenbreite (gemeinsam oder pro Seite; pro Seite responsiv, Seiten ohne Angabe bleiben ohne Rahmen, wenn kein gemeinsamer Wert gesetzt ist), Rahmenfarbe (auch Hover), Eckenradius (gemeinsam oder pro Ecke), Schatten (Keiner, Klein, Mittel, Gross oder *Eigener Wert* mit Farbe, Versatz, Weichheit, Ausdehnung und Schatten nach innen; auch Hover). Hat ein Block nur eines von beiden, heisst das Panel *Rahmen* oder *Schatten* |
| Hintergrundfarbe | Style | Hintergrund (auch Hover); bei Abschnitten und Boxen zusätzlich *Zweite Farbe (Verlauf)* und Winkel. Die Spalte hat ihre Farbe unter *Farben*, der Verlauf steht dort im Panel *Hintergrundverlauf* |
| Hintergrundbild | Style | Bild aus der Mediathek, auf Wunsch ein anderes für Tablet und Handy, *Dynamischer Wert* (z. B. Beitragsbild; gilt auf allen Geräten), Fokuspunkt pro Gerät (ohne festes Bild eine Auswahl *Position*), Grösse (Füllen, Einpassen, Originalgrösse) oder *Eigene Bildbreite* pro Gerät, Wiederholen, *Beim Scrollen stehen bleiben* (nur Desktop), Mischmodus mit der Hintergrundfarbe. Ein Bild liegt über dem Verlauf |
| Hintergrundvideo | Style | Videodatei (MP4, WebM) aus der Mediathek oder als Adresse, ohne Ton und endlos; auf dem Handy auf Wunsch nur das Hintergrundbild. Das Video lädt erst, wenn der Block sichtbar ist. Ein Pause-Knopf ist immer dabei (WCAG 2.2.2); bei reduzierter Bewegung oder im Datensparmodus startet es nicht von selbst. Der Editor zeigt ein Standbild. Für Hero, Spalten, Spalte, Karte, Call to Action, Feature und Carousel-Folie |
| Farbschicht über dem Bild | Style | Farbe, zweite Farbe für einen Verlauf, Deckkraft (Standard 50 %) und Mischmodus einer Schicht zwischen Hintergrund und Inhalt, Farbe und Deckkraft auch bei Hover, damit Text auf Bildern lesbar bleibt. Für Spalten, Spalte, Karte, Call to Action, Feature, Feature-Raster, Icon-Box, Zahlen-Box, Preis-Box, Team-Mitglied und Testimonial; Hero und Bild-Box haben eine eigene |
| Position | Erweitert | Position (relativ, absolut, haftend, fest), Versatz pro Seite, auch negativ, und Ebene (z-index), je responsiv; Überlauf. Versatz und Ebene wirken auch ohne gewählte Position. *Absolut* richtet sich nach dem umgebenden cf65-Block. Bei jedem cf65-Block ausser dem Icon-Listen-Eintrag |
| Sichtbarkeit | Erweitert | Deckkraft des ganzen Blocks; Ausblenden auf Desktop, Tablet oder Mobil. Bei jedem cf65-Block ausser dem Icon-Listen-Eintrag |

Welche Blöcke welche Panels haben:

| Block | Panels |
|---|---|
| Text, Überschrift, Untertitel | alle ausser Farbschicht |
| Spalten | alle |
| Zitat | Abstände, Schatten, Hintergrundfarbe (Rahmen über die eigene Akzentlinie) |
| Abstandhalter, Trenner | Aussenabstand, Hintergrundfarbe |
| Trennlinie | Aussenabstand |
| Icon mit Text, Icon-Liste | Abstände, Rahmen, Hintergrundfarbe |
| Icon, Icon-Button, Social Buttons | Aussenabstand |
| Button | Aussenabstand |
| Bild | Abstände, Rahmen, Hintergrundfarbe; sie gelten für den Block samt Bildunterschrift (Radius, Schatten und Farbschicht des Bildes selbst: siehe [3.4](#34-bild-cf65image)) |
| Spalte | Aussenabstand, Rahmen & Schatten, Hintergrundbild, Farbschicht (Innenabstand und Hintergrundfarbe hat die Spalte schon selbst) |

Hinweise:

- **Ausblenden pro Gerät** ist reines CSS: Der Inhalt steht weiterhin im HTML und wird geladen. Im Editor bleibt der Block sichtbar. Soll er gar nicht ausgegeben werden, hilft die [bedingte Anzeige](#321-bedingte-anzeige).
- Wer eine Rahmenbreite einträgt, bekommt automatisch den Stil *Durchgezogen*; ohne Stil zeichnet der Browser keinen Rahmen.
- Aussenabstände setzen sich auch gegen die Abstandsregeln von WordPress-Layouts durch (z. B. beim ersten Block im Inhalt).
- **Dynamisches Hintergrundbild:** Ist ein Wert vorhanden, setzt der Server ihn direkt am Element; sonst gilt das gewählte Bild aus der Mediathek als Fallback. Im Editor zeigt der Block eine Vorschau mit dem Wert des Beitrags bzw. des Query-Loop-Eintrags.
- Bild-Adressen mit runden Klammern werden als Hintergrund nicht verwendet (WordPress entfernt Klammern ohnehin aus Dateinamen beim Upload).

### Wie die Stile ausgegeben werden

Jeder Block erhält beim Einfügen automatisch eine eigene ID (Klasse `cf65-<id>`). Beim Duplizieren bekommt die Kopie eine neue ID. Daraus erzeugt das Plugin genau das CSS, das der Block braucht. Im Frontend landet es gesammelt im Inline-Stylesheet `cf65-blocks-dynamic`: bei Block-Themes im `<head>`, bei klassischen Themes notfalls im Footer. Leere Einstellungen erzeugen kein CSS.

Spezifität: Die Grundstile der Blöcke stehen in `:where()` (Spezifität 0), daher gewinnen eingestellte Werte und Theme-CSS immer gegen sie. Eingestellte Werte haben die Spezifität einer Klasse (`.cf65-<id>`, bzw. `.cf65-<id> .cf65-button__link`). Theme-Regeln mit höherer Spezifität, etwa `.entry-content h2`, überstimmen sie. Ausnahme: Aussenabstände der Style-Panels nutzen `.cf65-<id>.cf65-<id>.cf65-<id>` (0,3,0), damit sie gegen die Layoutregeln von WordPress wirken.

## 3. Blöcke

### 3.1 Überschrift (`cf65/heading`)

Überschrift H1–H6 mit eigener Typografie, Farben, Verlauf und Schatten.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Werkzeugleiste | Überschriftenebene (H1–H6) | Standard: H2 |
| Werkzeugleiste | Dynamischer Wert | Platzhalter im Text, z. B. Beitragstitel, siehe [3.20](#320-dynamische-werte) |
| Layout → Ausrichtung | Textausrichtung | responsiv; Links, Zentriert, Rechts, Blocksatz |
| Style → Typografie | Schriftgrösse | responsiv |
| Style → Typografie | Schriftstärke | 100–900; wirkt nur, soweit die Schrift diese Stärke enthält |
| Style → Typografie | Schriftart | Schriften des Themes und der Schriftbibliothek, dazu drei Systemschriften |
| Style → Typografie | Zeilenhöhe | responsiv; Vielfaches der Schriftgrösse, z. B. `1.4` |
| Style → Typografie | Buchstabenabstand | auch negativ, z. B. `-0.02em` |
| Style → Typografie | Gross-/Kleinschreibung, Schriftstil, Linie | z. B. GROSSBUCHSTABEN, kursiv, unterstrichen |
| Style → Farben | Text, Text (Hover) | |
| Style → Farben | Zweite Textfarbe (Verlauf), Winkel | Verlauf von der Textfarbe zur zweiten Farbe, über die ganze Breite des Blocks (kürzer mit *Layout → Blockbreite*). Hintergrundfarbe und -bild desselben Blocks sind dann nur in den Buchstaben sichtbar; den Hintergrund besser der Spalte geben |
| Style → Farben | Textschatten | Voreinstellung oder eigener Wert, auch Hover; nicht zusammen mit dem Verlauf verwenden |
| Erweitert → HTML | HTML-Tag (`h1`–`h6`) | gleicher Wert wie die Überschriftenebene |

Umwandeln: Überschrift ↔ Text (cf65). Ausrichtung, Typografie, Farben und Textschatten werden dabei übernommen.

### 3.2 Text (`cf65/text`)

Textabsatz (`<p>`) mit denselben Einstellungen wie die Überschrift, ohne Ebene/HTML-Tag.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Werkzeugleiste | Dynamischer Wert | Platzhalter im Text, z. B. Datum, siehe [3.20](#320-dynamische-werte) |
| Layout → Ausrichtung | Textausrichtung | responsiv; inkl. Blocksatz |
| Style → Typografie | Schriftgrösse | responsiv |
| Style → Typografie | Schriftstärke | 100–900; wirkt nur, soweit die Schrift diese Stärke enthält |
| Style → Typografie | Schriftart | Schriften des Themes und der Schriftbibliothek, dazu drei Systemschriften |
| Style → Typografie | Zeilenhöhe | responsiv; Vielfaches der Schriftgrösse, z. B. `1.4` |
| Style → Typografie | Buchstabenabstand | auch negativ, z. B. `-0.02em` |
| Style → Typografie | Gross-/Kleinschreibung, Schriftstil, Linie | z. B. GROSSBUCHSTABEN, kursiv, unterstrichen |
| Style → Farben | Text, Text (Hover) | |
| Style → Farben | Zweite Textfarbe (Verlauf), Winkel | Verlauf von der Textfarbe zur zweiten Farbe, über die ganze Breite des Blocks (kürzer mit *Layout → Blockbreite*). Hintergrundfarbe und -bild desselben Blocks sind dann nur in den Buchstaben sichtbar; den Hintergrund besser der Spalte geben |
| Style → Farben | Textschatten | Voreinstellung oder eigener Wert, auch Hover; nicht zusammen mit dem Verlauf verwenden |

Bedienung wie beim WordPress-Absatz: **Enter** teilt den Absatz in zwei Text-Blöcke, **Rücktaste** am Anfang führt ihn mit dem vorherigen zusammen.

Umwandeln:

- WordPress-Absatz → Text (cf65) und zurück. Übernommen werden Inhalt, Anker und CSS-Klassen. Die cf65-Stile gehen beim Wechsel zum WordPress-Absatz verloren, weil dieser sie nicht kennt.
- Text (cf65) ↔ Überschrift (cf65), mit allen Stilen.

### 3.3 Button (`cf65/button`)

Link-Button. Der Text wird direkt im Button bearbeitet; erlaubt sind **fett** und *kursiv*.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Link | URL | Adresse einfügen oder den Titel einer Seite tippen und auswählen; bei dynamischem Link die Fallback-URL |
| Layout → Link | Dynamischer Wert | *Link zum Beitrag* des aktuellen Beitrags, siehe [3.20](#320-dynamische-werte) |
| Werkzeugleiste | Dynamischer Wert | Platzhalter in der Beschriftung, z. B. Beitragstitel |
| Layout → Link | In neuem Tab öffnen | setzt `target="_blank"` und `rel="noopener"` |
| Layout → Icon | Icon | vor oder nach dem Text; Grösse (responsiv), Abstand zum Text, Farbe normal und bei Hover (ohne Angabe wie der Text) |
| Layout → Ausrichtung | Textausrichtung | responsiv; Links, Zentriert, Rechts (Position des Buttons) |
| Style → Typografie | Schriftgrösse | responsiv |
| Style → Typografie | Schriftstärke | 100–900; wirkt nur, soweit die Schrift diese Stärke enthält |
| Style → Typografie | Schriftart, Buchstabenabstand, Gross-/Kleinschreibung, Schriftstil | |
| Style → Farben | Text, Hintergrund | normal und bei Hover |
| Style → Farben | Zweite Hintergrundfarbe (Verlauf), Winkel | Verlauf von der Hintergrundfarbe zur zweiten Farbe; bei Hover wechselt er ohne Übergang |
| Style → Abstände & Form | Innenabstand | responsiv; vertikal und horizontal oder pro Seite |
| Style → Abstände & Form | Eckenradius | gemeinsam oder pro Ecke |
| Style → Abstände & Form | Breite | responsiv; `100%` = ganze Breite. In einer Button-Gruppe einen festen Wert (z. B. `200px`) nehmen |
| Style → Abstände & Form | Hover-Effekt | Anheben, Stark anheben, Absenken, Vergrössern, Verkleinern |
| Style → Rahmen & Schatten | Rahmen, Rahmenbreite, Rahmenfarbe | Breite responsiv, gemeinsam oder pro Seite; Farbe auch bei Hover |
| Style → Rahmen & Schatten | Schatten | normal und bei Hover |

Ohne Einstellungen erscheint der Button dunkel (`#1e1e1e`) mit weisser Schrift, Innenabstand `0.75em 1.5em` und Radius `4px`. Farbwechsel beim Hover sind animiert, ausser im Betriebssystem ist „Bewegung reduzieren“ aktiv.

**URL:** Erlaubt sind `http:`, `https:`, `mailto:`, `tel:` sowie relative Adressen (`/kontakt`, `#anker`). Bei einer ungültigen oder nicht erlaubten URL (z. B. `javascript:`) zeigt das Feld einen Hinweis und der Button wird ohne Link ausgegeben.

#### Button-Gruppe (`cf65/button-group`)

Mehrere Buttons oder Icon-Buttons zusammen. Vorlage: zwei Buttons.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Button-Gruppe | Anordnung | responsiv; *Nebeneinander* (Standard, bricht bei Platzmangel um) oder *Untereinander* |
| Layout → Button-Gruppe | Position | responsiv; Links, Mitte, Rechts |
| Layout → Button-Gruppe | Abstand | responsiv, Standard `0.75em` |
| Layout → Button-Gruppe | Abstand der Zeilen | responsiv; ohne Angabe wie *Abstand* |

### 3.4 Bild (`cf65/image`)

Bild aus der Mediathek, als Upload oder per URL, mit optionaler Bildunterschrift.

Nach dem Einfügen erscheint ein Platzhalter mit *Hochladen*, *Mediathek* und *URL einfügen*. Danach ersetzt **Ersetzen** in der Werkzeugleiste das Bild. Die Bildunterschrift wird direkt unter dem Bild eingegeben.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Bild | Dynamischer Wert | *Beitragsbild* des aktuellen Beitrags, siehe [3.20](#320-dynamische-werte) |
| Layout → Bild | Alternativtext | wird aus der Mediathek übernommen; leer lassen bei rein dekorativen Bildern |
| Layout → Bild | Bildgrösse | Datei, die geladen wird (nur Bilder aus der Mediathek) |
| Layout → Bild | In Lightbox öffnen | ein Klick zeigt das Bild gross über der Seite; hat das Bild einen Link, gilt der Link |
| Layout → Link | URL, Dynamischer Wert, In neuem Tab öffnen | wie beim [Button](#33-button-cf65button); verlinkt das Bild, nicht die Bildunterschrift. Der Alternativtext beschreibt dann das Ziel |
| Layout → Ausrichtung | Textausrichtung | responsiv; richtet Bild und Bildunterschrift aus |
| Style → Grösse & Form | Breite, Höhe | responsiv; mit fester Höhe füllt das Bild ohne eigene Breite den ganzen Platz |
| Style → Grösse & Form | Seitenverhältnis | responsiv, z. B. 16:9; das Bild wird zugeschnitten |
| Style → Grösse & Form | Eckenradius | gemeinsam oder pro Ecke |
| Style → Bildausschnitt & Zoom | Einpassung | Füllen (Standard), Einpassen, Strecken, Originalgrösse; wirkt mit Höhe oder Seitenverhältnis |
| Style → Bildausschnitt & Zoom | Fokuspunkt | responsiv; diese Stelle bleibt beim Zuschneiden sichtbar und ist die Mitte des Zooms |
| Style → Bildausschnitt & Zoom | Zoom | normal und bei Hover |
| Style → Bildschatten & Filter | Bildschatten, Filter | normal und bei Hover, z. B. schwarzweiss und bei Hover farbig; Voreinstellung oder *Eigener Wert* mit Reglern |
| Style → Farbschicht über dem Bild | Farbschicht, Zweite Farbe, Winkel, Deckkraft, Mischmodus | Farbe und Deckkraft auch bei Hover; Deckkraft standardmässig 50 % |
| Style → Farben | Bildunterschrift | Textfarbe der Bildunterschrift |

Hinweise:

- Bildquellen müssen `http:`/`https:` oder relativ sein. Andere Quellen werden nicht ausgegeben, und der Editor zeigt wieder den Platzhalter.
- Bei Bildern aus der Mediathek speichert der Block Breite und Höhe. Das verhindert Layout-Sprünge beim Laden. Bei Bildern per URL fehlen diese Angaben.
- Das Bild wird nie breiter als der verfügbare Platz (`max-width: 100%`).
- In einer ganz verlinkten Spalte wirken die Hover-Werte des Bildes, sobald die Maus über der Spalte ist.
- Ohne JavaScript öffnet die Lightbox die Bilddatei. Ihr Skript lädt nur auf Seiten mit einem solchen Bild.

### 3.5 Spalten (`cf65/columns`) und Spalte (`cf65/column`)

**Spalten** ist der Container, **Spalte** der einzelne Bereich darin. Eine Spalte kann nur in *Spalten* stehen, und *Spalten* nimmt nur Spalten auf. In eine Spalte passen beliebige Blöcke, auch weitere Spalten-Container.

Neu eingefügt enthält *Spalten* zwei leere Spalten.

**Spalten-Container:**

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Spalten | Anzahl | 1–6; beim Verringern werden die **letzten Spalten samt Inhalt entfernt** |
| Layout → Spalten | Spalten pro Zeile | responsiv, 1–6; weitere Spalten rutschen in die nächste Zeile, der Abstand ist eingerechnet. Z. B. Tablet *2*, Mobil *1*. Eine Breite, die eine Spalte auf demselben Gerät hat, geht vor |
| Layout → Spalten | Umbruch | responsiv; für Spalten mit eigener Breite: *Wenn der Platz fehlt* oder *Nie umbrechen* (auf dem Handy bleiben sie dann nebeneinander). Ohne Angabe brechen Spalten nur mobil um |
| Layout → Spalten | Abstand | responsiv; Standard `2em` |
| Layout → Spalten | Abstand in die Breiten einrechnen | für Spalten mit eigener Breite: `50%` + `50%` passen dann samt Abstand in eine Zeile, und ungleiche Spalten geben gleich viel Platz für den Abstand ab. Eine Spalte allein in der letzten Zeile ist etwas breiter; für gleich breite Spalten deshalb besser *Spalten pro Zeile* |
| Layout → Spalten | Abstand der Zeilen | responsiv; zwischen umbrochenen oder gestapelten Spalten, ohne Angabe wie *Abstand* |
| Layout → Spalten | Maximale Inhaltsbreite | responsiv; für Abschnitte in weiter oder voller Breite: Der Hintergrund bleibt breit, die Spalten sind zusammen höchstens so breit und stehen in der Mitte. *Theme normal* und *Theme weit* übernehmen die Breiten des Themes. Der Innenabstand links und rechts bleibt das Minimum |
| Layout → Spalten | Vertikale Ausrichtung | responsiv; Oben, Mitte, Unten, Gleich hoch |
| Layout → Spalten | Waagrechte Ausrichtung | responsiv; wirkt nur, wenn die Spalten nicht die ganze Breite füllen |
| Layout → Spalten | Mindesthöhe | responsiv; z. B. `60vh` für einen hohen Abschnitt mit Hintergrundbild |

**Einzelne Spalte:**

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Grösse & Lage | Breite | responsiv; z. B. `33%` |
| Layout → Grösse & Lage | Innenabstand | responsiv; gemeinsam oder pro Seite |
| Layout → Grösse & Lage | Mindesthöhe | responsiv |
| Layout → Grösse & Lage | Textausrichtung | responsiv; gilt für Blöcke ohne eigene Ausrichtung |
| Layout → Grösse & Lage | Lage der Spalte | responsiv; Oben, Mitte, Unten, Gleich hoch, abweichend von den anderen Spalten |
| Layout → Grösse & Lage | Reihenfolge | responsiv: *Zuerst*, *Zuletzt* oder an einer bestimmten Stelle danach, z. B. das Bild auf dem Handy nach oben. Ändert nur die Darstellung; Tastatur und Screenreader folgen der Reihenfolge im Editor |
| Layout → Inhalt der Spalte | Anordnung | *Untereinander* (Standard) oder *Nebeneinander* (bricht um, wenn der Platz nicht reicht) |
| Layout → Inhalt der Spalte | Blöcke waagrecht, Blöcke senkrecht | responsiv; dazu je nach Anordnung *Volle Breite*, *Gleich hoch* oder eine Verteilung des freien Raums. Senkrecht wirkt nur, wenn mehr Höhe da ist, als der Inhalt braucht |
| Layout → Inhalt der Spalte | Abstand der Blöcke | responsiv; kommt zu den Aussenabständen der Blöcke dazu |
| Layout → Inhalt der Spalte | Maximale Inhaltsbreite, Lage des Inhalts | nur untereinander; Links, Mitte (Standard), Rechts |
| Layout → Inhalt der Spalte | Letzten Block nach unten | nur untereinander; z. B. Buttons in gleich hohen Spalten auf einer Linie |
| Layout → Aussenabstand | alle vier Seiten | responsiv |
| Layout → Link | URL, Dynamischer Wert, In neuem Tab öffnen | wie beim [Button](#33-button-cf65button); die **ganze Spalte** wird anklickbar. Buttons und Links darin behalten ihr eigenes Ziel |
| Layout → Link | Beschriftung für Screenreader | erscheint, sobald ein Link gesetzt ist; Pflicht für Barrierefreiheit |
| Style → Farben | Hintergrund | normal und bei Hover |

Verhalten der Breiten:

- Spalten ohne Breite teilen sich den restlichen Platz gleichmässig.
- Tablet übernimmt die Desktop-Breite, solange keine Tablet-Breite gesetzt ist.
- **Mobil werden die Spalten untereinander gestapelt** (je 100 % breit), solange keine mobile Breite gesetzt ist. Mobil dürfen die Spalten umbrechen, und der Abstand zählt mit: `50%` + `50%` + Abstand `2em` stapelt trotzdem, ausser *Abstand in die Breiten einrechnen* ist an. Für zwei Spalten auf dem Handy im Container *Spalten pro Zeile* bei Mobil auf *2* stellen.
- Auf Desktop und Tablet brechen Spalten nur um, wenn *Spalten pro Zeile* oder *Umbruch* gesetzt ist; sonst werden Breiten über 100 % proportional gestaucht.
- Breiten verschachtelter Spalten wirken nur auf ihre eigene Ebene.

### 3.6 Abstandhalter (`cf65/spacer`)

Leerer Abstand zwischen Blöcken. Für Screenreader ausgeblendet (`aria-hidden`), im Editor gestrichelt umrandet.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Grösse | Höhe | responsiv; Standard `50px` |
| Layout/Style | Panels | Aussenabstand, Hintergrundfarbe |

### 3.7 Trennlinie (`cf65/divider`)

Horizontale Linie. Ausgegeben als `<div role="separator">` statt `<hr>`, damit Theme-Stile für `<hr>` die Linie nicht verändern.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Grösse | Breite | responsiv; Standard 100 % |
| Layout → Grösse | Ausrichtung | responsiv; Links, Mitte, Rechts (wirkt bei Breite unter 100 %) |
| Style → Linie | Form | Linie (Standard), Balken, Punkte, Sternchen; die *Stärke* ist dann die Grösse der Form |
| Style → Linie | Stil, Stärke | Stil nur bei *Linie*: Durchgezogen, Gestrichelt, Gepunktet, Doppelt; Standard `1px` durchgezogen |
| Style → Farben | Linie | Standard: Textfarbe |

### 3.8 Trenner (`cf65/separator`)

Dekorative Form als Übergang zwischen Abschnitten, z. B. unten an einem farbigen Bereich. Gefüllt ist der untere Teil der Form; als Farbe meist die Hintergrundfarbe des **folgenden** Abschnitts wählen.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Form | Form | Welle, Kurve, Schräge, Dreieck, Wellen, Berge, Zickzack, Pfeil, Wolken, Schwung, Buch, Pyramiden, Mulde, Kerbe, Gerade |
| Layout → Form | Höhe | responsiv; Standard `80px` |
| Werkzeugleiste | Breite | weit oder volle Breite |
| Layout → Form | Breite der Form | responsiv; z. B. `200%`, die Form wird am Rand abgeschnitten |
| Layout → Form | Horizontal / Vertikal spiegeln | vertikal gespiegelt passt die Form an den oberen Rand eines Abschnitts |
| Style → Farben | Form | Standard: Textfarbe |
| Layout/Style | Panels | Aussenabstand, Hintergrundfarbe (Fläche hinter der Form) |

Technisch: Das SVG wird nicht gespeichert, sondern beim Ausgeben eingesetzt (`SeparatorRenderer`, Formen in `includes/Blocks/shapes.json`). So entfernt kses nichts, wenn Autoren ohne `unfiltered_html` speichern.

### 3.9 Untertitel (`cf65/subtitle`)

Kurzer Text über oder unter einer Überschrift (Dachzeile). Grundstil: kleiner, fett, Grossbuchstaben mit Buchstabenabstand.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Werkzeugleiste | Dynamischer Wert | Platzhalter im Text, siehe [3.20](#320-dynamische-werte) |
| Layout → Ausrichtung | Textausrichtung | responsiv |
| Style → Typografie, Farben | alle Einstellungen des Text-Blocks | siehe [3.2](#32-text-cf65text) |
| Layout/Style | Panels | alle |

Umwandeln: Untertitel ↔ Text (cf65) und Überschrift (cf65); Ausrichtung, Typografie, Farben und Textschatten bleiben.

### 3.10 Zitat (`cf65/blockquote`)

Zitat mit optionaler Quelle und Akzentlinie links.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Werkzeugleiste | Dynamischer Wert | Platzhalter in Zitat und Quelle |
| Layout → Ausrichtung | Textausrichtung | responsiv; Links, Zentriert, Rechts |
| Style → Zitat, Style → Quelle | Schriftgrösse, Schriftstärke, Schriftart, Zeilenhöhe, Buchstabenabstand, Gross-/Kleinschreibung, Schriftstil | Grösse und Zeilenhöhe responsiv |
| Style → Akzentlinie | Breite | Standard `4px`; `0` blendet sie aus |
| Style → Farben | Zitat, Quelle, Akzentlinie | Standard: Textfarbe |
| Layout/Style | Panels | Abstände, Schatten, Hintergrundfarbe |

Leere Quelle wird nicht ausgegeben. Markup: `<blockquote>` mit `<p class="cf65-blockquote__text">` und `<cite class="cf65-blockquote__cite">`.

### 3.11 Icon-Blöcke

Alle Icon-Blöcke nutzen dasselbe mitgelieferte Set: **168 allgemeine Icons** (Lucide) und **20 Marken-Icons** (Simple Icons, LinkedIn aus Font Awesome Free). Ausgewählt wird über **Icon wählen**: ein Fenster mit Suche (englische Namen, z. B. `phone`, `mail`, `check`) und den Reitern *Allgemein* und *Marken*. Eigene SVG-Icons erscheinen im Reiter *Eigene* (siehe [Eigene Icons](#327-eigene-icons)).

Icons übernehmen die Textfarbe; die Grösse steuert jeweils *Icon-Grösse* bzw. *Grösse* (responsiv, Standard `1.5em`).

#### Icon (`cf65/icon`)

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Icon | Icon, Beschriftung für Screenreader | ohne Beschriftung gilt das Icon als Dekoration (`aria-hidden`), mit Beschriftung als Bild (`role="img"`) |
| Layout → Link | URL, Dynamischer Wert, In neuem Tab öffnen | wie beim [Button](#33-button-cf65button); mit Link braucht das Icon eine Beschriftung |
| Layout → Ausrichtung | Textausrichtung | responsiv |
| Style → Grösse & Effekte | Grösse | responsiv |
| Style → Grösse & Effekte | Drehung, Deckkraft des Icons | normal und bei Hover; z. B. bei Hover `90` Grad |
| Style → Grösse & Effekte | Hover-Effekt | Anheben, Absenken, Vergrössern oder Verkleinern, mitsamt der Form |
| Style → Farben | Icon, Form | normal und bei Hover; *Form* = Hintergrund hinter dem Icon |
| Style → Hintergrundform | Form, Innenabstand, Eckenradius | Form: Kreis, Quadrat, Abgerundet oder Blob ([3.23](#323-formen-am-rand-rahmen-animation-bildformen-und-icon-verläufe)); ohne Form z. B. `12px` und `50%` für einen Kreis. Innenabstand auch pro Seite und Gerät, Eckenradius auch pro Ecke |
| Style → Rahmen & Schatten | Rahmenstil, Breite, Farbe, Schatten der Form | Breite auch pro Seite und Gerät, Farbe und Schatten auch bei Hover; nicht bei der Form *Blob* |
| Style → Verläufe | Icon, Form | Farbverläufe für Icon und Hintergrundform |

#### Icon mit Text (`cf65/icon-label`)

Icon und kurzer Text nebeneinander, z. B. für Kontaktangaben.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Icon | Icon | |
| Layout → Icon | Icon-Position, Ausrichtung, Ausrichtung senkrecht, Abstand Icon – Text | responsiv; Icon vor oder nach dem Text |
| Layout → Link | URL, Dynamischer Wert, In neuem Tab öffnen, Beschriftung | macht Icon und Text zusammen anklickbar; Links im Text behalten ihr Ziel. Ohne Beschriftung liest der Screenreader den Text |
| Style → Icon | Icon-Grösse (responsiv), Drehung, Deckkraft | Drehung und Deckkraft auch bei Hover |
| Style → Typografie | wie beim [Text](#32-text-cf65text) | |
| Style → Farben | Text, Icon, Form hinter dem Icon, Verlauf, Textschatten | normal und bei Hover |
| Style → Form hinter dem Icon | Innenabstand, Eckenradius | `12px` und `50%` für einen Kreis; sichtbar mit einer Farbe oder einem Rahmen |
| Style → Rahmen & Schatten der Form | Rahmenstil, Breite, Farbe, Schatten | *Rahmen & Schatten* ohne Zusatz gilt für den ganzen Block |
| Werkzeugleiste | Dynamischer Wert | Platzhalter im Text |

#### Icon-Liste (`cf65/icon-list`) und Eintrag (`cf65/icon-list-item`)

Liste mit Icon statt Aufzählungszeichen. **Enter** erzeugt einen neuen Eintrag, **Rücktaste** am Anfang verbindet mit dem vorherigen.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Liste: Layout → Liste | Nummerierte Liste, Nummerierung | Nummern statt Icons: 1, 01, a, A, i oder I |
| Liste: Layout → Liste | Icon | gilt für alle Einträge ohne eigenes Icon; Standard *check* |
| Liste: Layout → Liste | Abstand zwischen Einträgen, Abstand Icon – Text | responsiv |
| Liste: Layout → Spalten & Ausrichtung | Spalten, Abstand der Spalten, Ausrichtung, Icon senkrecht, Icon verschieben | responsiv; auf dem Handy am besten `1` Spalte |
| Liste: Style → Icon | Icon-Grösse (responsiv), Drehung, Deckkraft | gilt auch für Nummern |
| Liste: Style → Typografie, Farben | wie beim [Text](#32-text-cf65text), dazu die Icon-Farbe | Hover wirkt pro Eintrag |
| Liste: Style → Trennlinien | Linie, Linienstärke, Linienfarbe | der *Abstand zwischen Einträgen* gilt über und unter der Linie; bei mehreren Spalten hat jeder Eintrag eine Linie |
| Eintrag: Seitenleiste → Eintrag | Eigenes Icon | *Zurücksetzen* = wieder Icon oder Nummer der Liste |

Das Icon steht auf Höhe der ersten Textzeile, auch bei mehrzeiligen Einträgen.

#### Icon-Button (`cf65/icon-button`)

Runder Link-Button nur mit Icon (Standard: dunkel, weisses Icon, Kreis).

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Icon | Icon, **Beschriftung für Screenreader** | Pflicht; ohne Beschriftung zeigt der Editor eine Warnung |
| Layout → Link | URL, Dynamischer Wert, In neuem Tab öffnen | wie beim Button; ungültige URL → kein Link |
| Layout → Ausrichtung | Textausrichtung | responsiv |
| Style → Grösse & Form | Icon-Grösse (responsiv), Innenabstand, Eckenradius | Innenabstand auch pro Seite und Gerät, Eckenradius auch pro Ecke; `4px` für ein abgerundetes Quadrat |
| Style → Grösse & Form | Drehung, Deckkraft des Icons, Hover-Effekt | Drehung und Deckkraft normal und bei Hover |
| Style → Farben | Icon, Hintergrund, Zweite Hintergrundfarbe (Verlauf) | normal und bei Hover; mit zweiter Farbe zusätzlich der Winkel |
| Style → Rahmen & Schatten | Rahmenstil, Breite, Farbe, Schatten | Breite auch pro Seite und Gerät, Farbe und Schatten auch bei Hover |

#### Social Buttons (`cf65/social-buttons`)

Links zu Social-Media-Profilen. Verfügbar: Facebook, Instagram, X, Threads, Bluesky, Mastodon, YouTube, Vimeo, TikTok, Pinterest, Snapchat, WhatsApp, Telegram, Discord, Reddit, Twitch, Spotify, GitHub, XING, LinkedIn. LinkedIn stammt aus Font Awesome Free (CC BY 4.0, Namensnennung in `includes/Icons/LICENSES.md`), weil Simple Icons das Logo auf Wunsch des Inhabers entfernt hat.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Profile | Netzwerk und Profil-URL pro Eintrag; Nach oben/unten, Entfernen, Profil hinzufügen | Einträge ohne gültige URL werden nicht ausgegeben |
| Layout → Profile | In neuem Tab öffnen | Standard: an |
| Layout → Anordnung | Richtung, Ausrichtung (beide responsiv), Abstand | nebeneinander oder untereinander |
| Style → Grösse & Form | Icon-Grösse, Innenabstand, Eckenradius, Hover-Effekt | Radius auch pro Ecke |
| Style → Rahmen & Schatten | Rahmenstil, Breite, Farbe, Schatten | Breite auch pro Seite und Gerät, Farbe und Schatten auch bei Hover |
| Style → Farben | Markenfarben | Hintergrund in der Farbe des Netzwerks, Icon weiss |
| Style → Eigene Farben | Icon, Hintergrund, je mit Hover | nur ohne Markenfarben |

Jeder Link trägt den Netzwerknamen als `aria-label` (z. B. „Facebook“).

### 3.12 Container-Blöcke

Container enthalten normale cf65-Blöcke als **Innenblöcke**. Ein neu eingefügter Container startet mit einer Vorlage, z. B. Titel, Text und Button. Diese Blöcke lassen sich wie überall bearbeiten, löschen, verschieben und ergänzen (Ausnahme: Feature, siehe unten). Alle Container haben die gemeinsamen Style-Panels Aussenabstand, Innenabstand, Rahmen, Schatten, Hintergrundfarbe und Hintergrundbild, auch dynamisch. Der Hinweis hat kein Hintergrundbild.

#### Karte (`cf65/card`)

Vorlage: Bild, Überschrift (H3), Text, Button. Die Karte ist so hoch wie ihr Platz, im Feature-Raster sind alle Karten einer Zeile also gleich hoch.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Karte | Mindesthöhe, Abstand zwischen Elementen | responsiv, Abstand Standard `1em` |
| Layout → Karte | Textausrichtung, Blöcke waagrecht, Vertikale Ausrichtung | responsiv; *Vertikal* verteilt den Inhalt bei gleich hohen Karten |
| Layout → Karte | Maximale Inhaltsbreite, Lage des Inhalts | responsiv; ein Bild am Rand bleibt davon unberührt |
| Layout → Karte | Letzten Block nach unten | z. B. Buttons in gleich hohen Karten auf einer Linie; nicht mit einem Bild neben dem Inhalt |
| Layout → Bild der Karte | Lage des Bildes | im Inhalt (Standard), oben oder unten bis an den Rand, links oder rechts neben dem Inhalt, hinter dem Inhalt |
| Layout → Bild der Karte | Breite des Bildes, Auf dem Handy untereinander | nur links und rechts; Breite responsiv, Standard 40 % |
| Layout → Bild der Karte | Hover des Bildes gilt für die ganze Karte | Zoom, Filter und Farbschicht des Bildes reagieren beim Überfahren der Karte |
| Layout → Link | Adresse, neuer Tab, Beschriftung | die ganze Karte wird anklickbar; Buttons und Links darin behalten ihr eigenes Ziel |
| Style → Farben | Text | auch bei Hover |

Standard-Innenabstand `1.5em`, über das Panel *Innenabstand* änderbar.

Die Lage gilt für das **erste Bild** der Karte. Zuschnitt, Zoom, Filter und Farbschicht stellst du beim Bild selbst ein. Neben oder hinter dem Inhalt gibt die Karte die Höhe des Bildes vor, eine Bildunterschrift entfällt dort. Damit Text auf einem Bild dahinter lesbar bleibt, hilft die Farbschicht der Karte oder des Bildes.

#### Hero (`cf65/hero`)

Grosser Einstiegsbereich, als `<section>` ausgegeben. Vorlage: Untertitel, Überschrift (H1), Text, Button. Die Werkzeugleiste bietet die Breiten *Weit* und *Volle Breite*, sofern das Theme sie unterstützt.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Hero | Mindesthöhe | responsiv, Standard `400px` |
| Layout → Hero | Maximale Inhaltsbreite | responsiv, Standard `800px` |
| Layout → Hero | Inhalt vertikal, Inhalt horizontal, Textausrichtung | responsiv, Standard zentriert |
| Layout → Hero | Blöcke waagrecht | responsiv; Lage der Blöcke, die schmaler sind als der Inhalt |
| Layout → Hero | Abstand zwischen Elementen | responsiv |
| Layout → Link | URL, Dynamischer Wert, In neuem Tab öffnen, Beschriftung für Screenreader | der ganze Hero ist anklickbar; Buttons und Links darin behalten ihr eigenes Ziel |
| Style → Farben | Text | auch Hover |
| Style → Farbschicht über dem Bild | Farbschicht, zweite Farbe mit Winkel, Deckkraft, Mischmodus | Farbe und Deckkraft auch bei Hover; Standard 50 % |
| Style → Inhalt als Box | Hintergrund, Innenabstand, Eckenradius | der Inhalt steht auf einer eigenen Fläche, z. B. über einem Bild; Hintergrund auch Hover |
| Style → Rahmen & Schatten der Box | Rahmenstil, -breite, -farbe, Schatten | Farbe und Schatten auch bei Hover |

Bild, Verlauf und Video kommen aus den gemeinsamen Panels *Hintergrundfarbe*, *Hintergrundbild* und *Hintergrundvideo*; das Bild ist beim Hero standardmässig *cover* und zentriert.

#### Feature (`cf65/feature`)

Bild und Inhalt nebeneinander. Das Feature besteht aus **genau zwei Spalten** (`cf65/column`). Die Spalten selbst lassen sich weder löschen noch verschieben, ihr Inhalt ist frei. Vorlage: links ein Bild, rechts Überschrift (H2), Text und Button.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Feature | Bild rechts | tauscht die Spalten, wenn sie nebeneinander stehen; mobil steht die erste Spalte (Bild) oben |
| Layout → Feature | Anordnung | responsiv: *Nebeneinander* oder *Untereinander*, Standard nur mobil untereinander |
| Layout → Feature | Abstand, Abstand untereinander | responsiv, Standard `2em` |
| Layout → Feature | Maximale Inhaltsbreite, Mindesthöhe | responsiv; wie bei [Spalten](#35-spalten-cf65columns-und-spalte-cf65column) |
| Layout → Feature | Vertikale Ausrichtung | responsiv; Standard *Mitte* |
| Spalte | Breite, Innenabstand, Hintergrund, Reihenfolge | wie bei [Spalten](#35-spalten-cf65columns-und-spalte-cf65column), z. B. Bildspalte `40%` |

#### Feature-Raster (`cf65/feature-grid`)

Raster mit gleich breiten Zellen. Vorlage: drei Karten. Zellen können beliebige Blöcke sein.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Raster | Spalten | 1–6, pro Gerät; ohne Angabe Desktop 3, Tablet wie Desktop (sonst 2), Mobil 1 |
| Layout → Raster | Abstand horizontal, Abstand vertikal | responsiv, Standard `2em` |
| Layout → Raster | Vertikale Ausrichtung | Standard *Gleich hoch* |
| Layout → Raster | Alle Zeilen gleich hoch | richtet alle Zeilen nach der höchsten |
| Layout → Raster | Maximale Inhaltsbreite, Mindesthöhe | responsiv; wie bei [Spalten](#35-spalten-cf65columns-und-spalte-cf65column) |

Tipp: Bei 4 Spalten auf Desktop für Tablet *2 Spalten* wählen, sonst übernimmt das Tablet die 4.

#### Call to Action (`cf65/call-to-action`)

Handlungsaufforderung. Vorlage: Überschrift (H2), Text, Button.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Call to Action | Anordnung | *Untereinander* (Standard, zentriert) oder *Button rechts daneben* |
| Layout → Call to Action | Abstand zwischen Elementen, Textausrichtung | responsiv |
| Style → Farben | Text | |

Dazu kommen Link, Mindesthöhe, Ausrichtung und Inhaltsbreite aus den [gemeinsamen Einstellungen der Boxen](#gemeinsame-einstellungen-der-boxen).

*Button rechts daneben* gilt ab Tablet (ab 768 px), mobil steht alles untereinander. Vorgesehen ist **ein** Button (Button oder Icon-Button). Weitere Buttons landen unter dem Inhalt. Für zwei Buttons nebeneinander *Untereinander* wählen.

#### Hinweis (`cf65/notification`)

Hinweisbox mit farbigem Rand links, als `<div role="note">` ausgegeben. Vorlage: ein Text; weitere Blöcke sind möglich.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Hinweis | Typ | *Info* (blau), *Erfolg* (grün), *Warnung* (orange), *Fehler* (rot): Standardfarben und -icon |
| Layout → Hinweis | Icon anzeigen, Icon | Beim Typwechsel wechselt das Icon mit, solange es nicht von Hand geändert wurde |
| Layout → Hinweis | Schliessen-Button, Beschriftung für Screenreader | Besucher blenden den Hinweis aus, beim nächsten Seitenaufruf erscheint er wieder; Standard-Beschriftung „Schliessen“ |
| Layout → Anordnung | Senkrechte Ausrichtung, Abstand | Lage von Icon und Schliessen-Button neben dem Text; Abstand responsiv |
| Layout → Ausrichtung | Textausrichtung | responsiv |
| Style → Icon | Icon-Grösse, Grösse des Schliessen-Buttons | Icon responsiv, Standard `1.5em` |
| Style → Farben | Akzent, Icon, Text, Schliessen-Button (auch bei Hover) | *Akzent* = Randfarbe und Standard-Icon-Farbe; den Hintergrund steuert das Panel *Hintergrundfarbe* |

Der Schliessen-Button funktioniert nur im Frontend. Im Editor ist er bloss als Vorschau zu sehen.

### 3.13 Boxen und Preise

Container wie in 3.12, mit Vorlage und frei änderbaren Innenblöcken. Ausnahme ist der Preis, ein einzelner Block. Alle Boxen haben die gemeinsamen Style-Panels. Der Preis hat nur Aussenabstand, Innenabstand und Hintergrundfarbe.

#### Gemeinsame Einstellungen der Boxen

Gelten für Call to Action, Icon-Box, Bild-Box, Zahlen-Box, Preis-Box, Team-Mitglied und Testimonial:

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Panel mit dem Namen der Box | Blöcke waagrecht | responsiv; Lage der Blöcke, die schmaler sind als die Box |
| Layout → Panel mit dem Namen der Box | Mindesthöhe, Vertikale Ausrichtung | responsiv; die Ausrichtung wirkt, wenn die Box höher ist als ihr Inhalt |
| Layout → Panel mit dem Namen der Box | Maximale Inhaltsbreite, Lage des Inhalts | Breite responsiv; nicht beim Testimonial und nicht nebeneinander |
| Layout → Panel mit dem Namen der Box | Letzten Block nach unten | z. B. Buttons gleich hoher Boxen auf einer Linie; bei Call to Action, Icon-Box, Zahlen-Box und Team-Mitglied, nicht nebeneinander |
| Layout → Link | URL, Dynamischer Wert, In neuem Tab öffnen, Beschriftung für Screenreader | die ganze Box ist anklickbar; Buttons und Links darin behalten ihr eigenes Ziel |
| Style → Farben | Text | auch bei Hover |

„Nebeneinander“ meint die Anordnungen *Button rechts daneben*, *Icon links* und *Foto links*.

#### Icon-Box (`cf65/icon-box`)

Vorlage: Icon (48px), Überschrift (H3), Text.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Icon-Box | Anordnung | *Icon oben* (Standard, zentriert) oder *Icon links*: Der **erste** Icon-Block steht links neben dem übrigen Inhalt, auch mobil |
| Layout → Icon-Box | Abstand zwischen Elementen, Textausrichtung | responsiv |
| Style → Farben | Text | Icon-Farbe und -Grösse stellt der Icon-Block selbst ein |

#### Bild-Box (`cf65/image-box`)

Kachel mit Text auf einem Bild, z. B. für Projekte oder Kategorien. Vorlage: Überschrift (H3), Text. Das Bild kommt aus dem Panel *Hintergrundbild*, auch dynamisch, z. B. als Beitragsbild im Query Loop.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Bild-Box | Mindesthöhe | responsiv, Standard `300px` |
| Layout → Bild-Box | Inhalt vertikal, Textausrichtung, Abstand | Standard: unten links |
| Layout → Erst bei Hover zeigen | Überschriften, Übrige Blöcke, Verschiebung beim Einblenden | der Inhalt blendet ein, sobald die Maus auf der Box ist; im Editor, auf Geräten ohne Maus und beim Bedienen mit der Tastatur immer sichtbar |
| Style → Farben | Text | Standard weiss |
| Style → Zoom & Filter | Zoom, Filter | für das Hintergrundbild, normal und bei Hover |
| Style → Farbschicht über dem Bild | Farbschicht, zweite Farbe mit Winkel, Deckkraft, Mischmodus | Standard schwarz mit 40 %; Farbe und Deckkraft auch bei Hover, sanft überblendet (nicht bei „Bewegung reduzieren“) |

Setzt das Theme eigene Farben für Überschriften, gilt die weisse Textfarbe dort nicht. Dann die Farbe direkt an der Überschrift einstellen.

#### Zahlen-Box (`cf65/number-box`)

Kennzahl wie „250+“ oder „98 %“ mit Titel und Text. Die Zahl wird direkt in den Block getippt und kann einen Platzhalter enthalten (siehe 3.20).

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Zahlen-Box | Hochzählen | zählt beim Sichtbarwerden in 1,5 s von 0 hoch; nur auf der Website, nicht bei „Bewegung reduzieren“ |
| Layout → Zahlen-Box | Abstand, Textausrichtung | responsiv |
| Style → Zahl | Schriftgrösse, Schriftstärke, Schriftart, Zeilenhöhe, Buchstabenabstand, Gross-/Kleinschreibung, Schriftstil | Grösse und Zeilenhöhe responsiv; Standard `3em`, fett |
| Style → Form hinter der Zahl | Grösse, Farbe, Eckenradius, Lage | Grösse und Lage responsiv, Farbe auch bei Hover; für einen Kreis Grösse setzen und Eckenradius `50%` |
| Style → Form: Rahmen & Schatten | Rahmen (auch pro Seite), Schatten | Rahmenfarbe und Schatten auch bei Hover |
| Style → Farben | Zahl, Text | beide auch bei Hover |

Beim Hochzählen wird die erste Zahl im Text animiert, Text davor und danach bleibt stehen. Das Format bleibt erhalten: `1'250`, `1.250`, `4,5` und `19.90` erscheinen am Ende genau wie eingegeben. Ein einzelnes `.` oder `,` gefolgt von genau drei Ziffern gilt als Tausendertrennzeichen.

#### Preis (`cf65/price`)

Preisangabe, direkt im Block bearbeitet: alter Preis (durchgestrichen), Währung (Standard *CHF*), Betrag, Zeitraum (z. B. `/ Monat`). Leere Teile werden nicht ausgegeben. Jeder Teil kann einen Platzhalter enthalten, z. B. den Preis aus einem ACF-Feld.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Preis | Währung nach dem Betrag | z. B. `19.90 €` |
| Layout → Preis | Ausrichtung | responsiv; ohne Angabe gilt die des Containers |
| Style → Grösse | Grösse des Betrags | Standard `3em`; Währung, Zeitraum und alter Preis sind relativ dazu und wachsen mit |
| Style → Farben | Betrag, Währung, Zeitraum, Alter Preis | |

#### Preis-Box (`cf65/pricing-box`)

Tarif für Preistabellen, mehrere davon z. B. im Feature-Raster. Vorlage: Überschrift (H3), Preis, Text, Icon-Liste, Button. Ist der Button das letzte Element, sitzt er unten, die Buttons nebeneinander stehender Boxen stehen also auf einer Linie.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Preis-Box | Hervorheben, Badge-Text | Rahmen 2px in der Akzentfarbe und Badge oben mittig; Standard-Text „Beliebt“, leer = kein Badge |
| Layout → Preis-Box | Abstand, Textausrichtung | responsiv; die Icon-Liste bleibt linksbündig |
| Style → Farben | Text, Akzent, Badge-Text | *Akzent* = Rahmen (hervorgehoben) und Badge-Hintergrund |

Das Panel *Rahmen* überschreibt den Standardrahmen, auch den hervorgehobenen.

### 3.14 Personen und Zeitleiste

Container wie in 3.12, mit Vorlage und frei änderbaren Innenblöcken. Team-Mitglied und Testimonial haben alle gemeinsamen Style-Panels, die Zeitleiste alle ausser Hintergrundbild. Ein Zeitleisten-Eintrag hat Innenabstand, Rahmen, Schatten und Hintergrundfarbe, damit er z. B. als Karte erscheinen kann.

#### Team-Mitglied (`cf65/team-member`)

Person mit Foto, z. B. für eine Team-Seite; mehrere davon im Feature-Raster. Vorlage: Bild (Foto), Überschrift (H3, Name), Untertitel (Funktion), Text, Social Buttons.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Team-Mitglied | Anordnung | *Foto oben* (Standard, zentriert) oder *Foto links*: Das **erste** Bild steht links neben dem übrigen Inhalt; mobil steht es wieder oben |
| Layout → Team-Mitglied | Abstand zwischen Elementen, Textausrichtung | responsiv |
| Style → Foto | Grösse | responsiv, Standard `160px`; das Foto wird quadratisch zugeschnitten |
| Style → Foto | Eckenradius | Standard `50%` (rund), `0px` = eckig |
| Style → Farben | Text | |

Breite und Eckenradius, die direkt am Bild-Block eingestellt sind, gehen vor.

#### Testimonial (`cf65/testimonial`)

Kundenstimme. Vorlage: Icon (Anführungszeichen, 32px), Text (Zitat), Bild (Foto), Text (Name), Text (Funktion, Firma). Alles bis zum ersten Bild steht über die ganze Breite. Das Foto steht links, die Blöcke danach rechts daneben: der erste fett (Name), der zweite etwas kleiner (Funktion). Ohne Bild stehen alle Blöcke untereinander.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Testimonial | Abstand zwischen Elementen, Textausrichtung | responsiv; Standard linksbündig |
| Style → Foto | Grösse | Standard `56px`, rund |
| Style → Farben | Text | Icon-Farbe stellt der Icon-Block selbst ein |

#### Zeitleiste (`cf65/timeline`) und Eintrag (`cf65/timeline-item`)

Senkrechte Linie mit einem Punkt pro Eintrag, z. B. für Firmengeschichte oder Projektablauf. In der Zeitleiste sind nur Einträge erlaubt. Ein neuer Eintrag enthält Untertitel (Datum), Überschrift (H3) und Text, weitere Blöcke sind möglich.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Zeitleiste | Anordnung | *Einträge rechts der Linie* (Standard) oder *Abwechselnd*: Linie in der Mitte, Einträge abwechselnd links (rechtsbündig) und rechts; ab Tablet-Breite, mobil alle rechts |
| Layout → Zeitleiste | Abstand zwischen Einträgen | responsiv, Standard `2em` |
| Layout → Zeitleiste | Abstand zur Linie | responsiv, Standard `1.5em` |
| Style → Linie und Punkte | Linienbreite, Punktgrösse | Standard `2px` und `1em` |
| Style → Linie und Punkte | Eckenradius, Rahmenbreite und Abstand der Punkte von oben | Radius `0` ergibt Quadrate |
| Style → Farben | Linie, zweite Linienfarbe (Verlauf), Punkte und ihr Rahmen, Text | Standard: hellgraue Linie, blaue Punkte |
| Eintrag: Layout | Textausrichtung, Abstand der Blöcke | responsiv |
| Eintrag: Style → Farben | Punkt, Rahmen des Punkts, Text | nur dieser Eintrag; leer = wie die Zeitleiste |

Der Punkt sitzt auf Höhe der ersten Zeile. Hat ein Eintrag Innenabstand oben, rutscht der Text nach unten, der Punkt nicht.

### 3.15 Aufklappen und Tabs

Blöcke, die Inhalt erst auf Klick zeigen. Alle drei sind mit Tastatur und Screenreader bedienbar. Gespeichert wird lesbares HTML: Ohne JavaScript oder ohne Plugin bleibt der Inhalt zugänglich. Skripte laden nur Tabs und „Mehr anzeigen“, und zwar nur auf Seiten, die den Block enthalten. Alle drei haben die gemeinsamen Style-Panels ausser Hintergrundbild.

#### Accordion (`cf65/accordion`) und Eintrag (`cf65/accordion-item`)

Aufklappbare Einträge, z. B. für FAQ. Ein neuer Eintrag enthält einen Text, weitere Blöcke sind möglich. Den Titel tippt man direkt in den Eintrag. Jeder Eintrag ist ein HTML-`<details>`-Element. Auf- und Zuklappen (Maus, Enter, Leertaste) erledigt der Browser, ganz ohne Skript.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Accordion | Immer nur einen Eintrag öffnen | Öffnen schliesst die anderen dieses Accordions (verschachtelte bleiben unabhängig) |
| Layout → Accordion | Überschrift-Ebene der Titel | H2–H6, Standard H3; gilt für alle Einträge |
| Layout → Accordion | Icon | Standard Pfeil nach unten; dreht sich beim Öffnen um 180°. Leer = kein Icon |
| Layout → Accordion | Abstand zwischen Einträgen, Innenabstand Titel und Inhalt, Icon-Grösse | responsiv; Standard: Titel `1em` oben/unten, Inhalt `1em` unten; beim Inhalt auch pro Seite |
| Layout → Accordion | Icon vor dem Titel | Standard: Icon am Ende der Zeile |
| Style → Titel der Einträge | Schriftgrösse, Schriftstärke | Grösse responsiv |
| Style → Farben | Titel, Titel-Hintergrund, beide auch bei Hover und für geöffnete Einträge, Icon (auch geöffnet), Trennlinie, Text | Standard: hellgraue Linie unter jedem Eintrag |
| Eintrag: Layout → Eintrag | Beim Laden geöffnet | mit „Immer nur einen …“ bleibt nur der erste geöffnete offen |

Im Editor ist der Inhalt eines Eintrags sichtbar, solange er (oder ein Block darin) ausgewählt ist. Browser, die es können, klappen sanft auf. Bei „Bewegung reduzieren“ springt der Inhalt ohne Animation auf.

Hinweis: Die Titel-Überschrift steht im `<summary>`. Nicht jeder Screenreader führt sie dort in der Überschriften-Liste.

#### Tabs (`cf65/tabs`) und Tab (`cf65/tab`)

Inhalte in Reitern. Im Editor stehen die Reiter über dem Inhalt. Den Titel tippt man direkt in den Reiter, ein Klick zeigt den Inhalt dieses Tabs. **+** fügt einen Tab hinzu, *Tab auswählen* wählt den Tab-Block (zum Verschieben oder Löschen).

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Tabs | Anordnung | *Reiter oben* (Standard) oder *Reiter links* (ab Tablet-Breite, mobil oben) |
| Layout → Tabs | Beim Laden geöffnet | welcher Tab zuerst sichtbar ist |
| Layout → Tabs | Ausrichtung der Reiter | Anfang, Mitte, Ende |
| Layout → Tabs | Reiter füllen die ganze Breite | alle gleich breit; nur bei Reitern oben |
| Layout → Tabs | Eckenradius der Reiter | rundet die Ecken zur Aussenseite |
| Style → Schrift der Reiter | Schriftgrösse, Schriftstärke | Grösse responsiv |
| Layout → Tabs | Überschrift-Ebene der Titel | H2–H6, Standard H3 (für die Ansicht ohne JavaScript) |
| Layout → Tabs | Abstand zwischen Reitern, Innenabstand Reiter und Inhalt | responsiv |
| Style → Farben | Reiter, Reiter-Hintergrund, beide auch bei Hover, aktiver Reiter (Text, Hintergrund), Markierung aktiv, Linie, Text | Standard: Strich unter dem aktiven Reiter |

Auf der Website:

- **Tastatur:** Tab-Taste springt zum aktiven Reiter, ←/→ (bei Reitern links auch ↑/↓) wechseln, Pos1/Ende springen zum ersten/letzten.
- **Link auf einen Tab:** Anker im Tab (Erweitert → HTML-Anker) oder auf einem Block darin. `…/seite/#anker` öffnet den passenden Tab.
- **Ohne JavaScript:** keine Reiter; alle Tabs stehen als Abschnitte mit ihrer Überschrift untereinander.

#### Mehr anzeigen (`cf65/expand`)

Kürzt langen Inhalt auf eine einstellbare Höhe und blendet unten aus. Der Button „Mehr anzeigen“ zeigt den Rest. Ist der Inhalt kürzer als die Höhe, gibt es keinen Button.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Mehr anzeigen | Erster Block ist der Kurztext | zugeklappt ist nur der erste Block sichtbar, aufgeklappt alle anderen; ohne JavaScript stehen alle Blöcke da |
| Layout → Mehr anzeigen | Sichtbare Höhe (gekürzt) | ohne Kurztext; responsiv, Standard `10em`; im Editor als gestrichelte Linie markiert |
| Layout → Mehr anzeigen | Text zum Aufklappen | Standard „Mehr anzeigen“ |
| Layout → Mehr anzeigen | Wieder zuklappen erlauben, Text zum Zuklappen | Standard an, „Weniger anzeigen“; aus = Button verschwindet nach dem Aufklappen |
| Layout → Mehr anzeigen | Ausrichtung des Buttons | links, Mitte, rechts |
| Style → Button | Schriftgrösse, Schriftstärke, Schriftart, Zeilenhöhe, Buchstabenabstand, Gross-/Kleinschreibung, Schriftstil | Grösse und Zeilenhöhe responsiv |
| Style → Farben | Button, Text | Button auch bei Hover |

Springt man mit der Tab-Taste auf einen Link im ausgeblendeten Teil, klappt der Block auf. Ohne JavaScript ist der ganze Inhalt sichtbar und der Button fehlt.

### 3.16 Zahlen und Fortschritt

Count Up, Fortschrittsbalken und Fortschrittskreis zählen bzw. füllen sich einmal, sobald sie ins Bild scrollen. Ohne JavaScript und bei „Bewegung reduzieren“ (Betriebssystem-Einstellung) steht sofort der Endwert da. Screenreader lesen immer den Endwert, nie einen Zwischenstand. Die Skripte laden nur auf Seiten mit einem dieser Blöcke.

#### Count Up (`cf65/count-up`)

Grosse Zahl, die beim Sichtbarwerden hochzählt. Die Zahl wird direkt getippt, mit Text davor oder danach, z. B. „CHF 1'200+“ oder „98 %“; gezählt wird die erste Zahl darin, Tausendertrennzeichen und Dezimalstellen bleiben erhalten. Ein Platzhalter (siehe [3.20](#320-dynamische-werte)) ist möglich, z. B. eine Zahl aus einem Feld. Für Zahl mit Titel und Text gibt es die Zahlen-Box (3.13).

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Count Up | Startwert | Standard `0` |
| Layout → Count Up | Dauer (Sekunden) | 0,1–10, Standard 2 |
| Layout → Count Up | Textausrichtung | responsiv |
| Style → Typografie, Farben | wie beim [Text](#32-text-cf65text) | Schriftgrösse, Stärke, Schriftart, Zeilenhöhe usw.; Farbe, Verlauf und Textschatten auch bei Hover |
| Style → Hintergrund | Farbe, Hintergrundbild | ein Verlauf im Text blendet den Hintergrund aus |

#### Fortschrittsbalken (`cf65/progress-bar`)

Bezeichnung (direkt im Block getippt) und Prozentwert über einem Balken, z. B. für Kenntnisse oder einen Projektstand.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Fortschrittsbalken | Wert (%) | 0–100, Standard 50 |
| Layout → Fortschrittsbalken | Prozentzahl anzeigen | aus = nur für Screenreader lesbar |
| Layout → Fortschrittsbalken | Beim Sichtbarwerden füllen | Standard an; aus = sofort voll |
| Layout → Fortschrittsbalken | Abstand Text – Balken | responsiv |
| Style → Balken | Höhe, Eckenradius | Höhe responsiv, Standard `0.75em` |
| Style → Bezeichnung, Prozentzahl | Typografie | Grösse und Zeilenhöhe pro Gerät |
| Style → Farben | Füllung, Hintergrund des Balkens, Text, Prozentzahl | Standard: Textfarbe bzw. deren 15-%-Ton |
| Style → Farben | Zweite Füllfarbe (Verlauf), Winkel | auch bei Hover |

#### Fortschrittskreis (`cf65/progress-circle`)

Kreis mit dem Prozentwert in der Mitte, darunter die Bezeichnung. Einstellungen wie beim Balken (Wert, Prozentzahl, Füllen), dazu:

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Fortschrittskreis | Ausrichtung | Mitte (Standard), links, rechts |
| Layout → Fortschrittskreis | Abstand Kreis – Bezeichnung | responsiv |
| Style → Kreis | Grösse | responsiv, Standard `8em` |
| Style → Kreis | Linienstärke | 1–25, Standard 8 |
| Style → Kreis | Linienende | abgerundet (Standard) oder gerade |
| Style → Prozentzahl, Bezeichnung | Typografie | Grösse und Zeilenhöhe pro Gerät |
| Style → Farben | Füllung, Hintergrund des Kreises, Prozentzahl, Text | |

#### Countdown (`cf65/countdown`)

Zählt bis zu einem Datum herunter. Datum und Uhrzeit gelten in der Zeitzone der Website (Einstellungen › Allgemein). Die Restzeit berechnet der Server beim Seitenaufruf; im Browser zählt sie jede Sekunde weiter und stimmt auch auf zwischengespeicherten Seiten (Page-Cache). Ohne JavaScript bleibt die Anzeige beim Stand des Seitenaufrufs stehen.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Zieldatum | Datum und Uhrzeit | ohne Datum zeigt die Website nichts an |
| Layout → Anzeige | Tage, Stunden, Minuten, Sekunden | einzeln ausblendbar; die grösste angezeigte Einheit nimmt den Rest auf (ohne Tage z. B. „51 Stunden“) |
| Layout → Anzeige | Bezeichnungen anzeigen | „Tag/Tage“ usw. |
| Layout → Anzeige | Nach Ablauf | bei 0 stehen bleiben (Standard), Text anzeigen, Block ausblenden |
| Layout → Anzeige | Text nach Ablauf | nur bei „Text anzeigen“; Standard „Abgelaufen.“ |
| Layout → Anzeige | Ausrichtung, Abstand zwischen Feldern | Abstand responsiv |
| Style → Felder | Innenabstand, Eckenradius, Rahmenbreite | |
| Style → Zahl, Style → Bezeichnung | Schriftgrösse, Schriftstärke, Schriftart, Zeilenhöhe, Buchstabenabstand, Gross-/Kleinschreibung, Schriftstil | Grösse und Zeilenhöhe responsiv |
| Style → Farben | Hintergrund und Rahmen der Felder, Zahl, Bezeichnung, Text | |

Der Editor zeigt eine laufende Vorschau. Ein abgelaufener Countdown mit „Block ausblenden“ erscheint dort mit einem Hinweis, auf der Website gar nicht. Für Screenreader steht vor den Ziffern „Countdown bis …“ mit Datum und Uhrzeit; die Ziffern selbst werden nicht jede Sekunde angesagt.

Der Countdown ist ein dynamischer Block: Er speichert kein HTML, sondern wird bei jedem Aufruf neu gerendert (keine Blockfehler bei Updates).

### 3.17 Carousel, Scroller und Video

Blöcke für Inhalte nebeneinander und für Videos. Carousel und Scroller scrollen nativ: Wischen auf dem Handy, Trackpad, Shift + Mausrad oder Pfeiltasten (nach einem Klick in den Bereich bzw. mit der Tab-Taste). Ohne JavaScript bleiben beide waagrecht scrollbar, nur Pfeile und Punkte fehlen. Die Skripte laden nur auf Seiten mit dem jeweiligen Block.

#### Carousel (`cf65/carousel`) und Folie (`cf65/carousel-slide`)

Folien zum Wischen oder Überblenden, eine oder mehrere nebeneinander, mit Pfeilen und Punkten zum Wechseln. Eine Folie kann beliebige Blöcke enthalten. Im Editor steht unter dem Carousel eine Leiste mit den Nummern der Folien: Ein Klick zeigt die Folie, **+** fügt eine hinzu, *Folie auswählen* wählt den Folien-Block (zum Verschieben oder Löschen). Pfeile und Punkte sind im Editor eine Vorschau ohne Funktion.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Carousel | Bezeichnung | für Screenreader, z. B. „Kundenstimmen“; leer = „Carousel“ |
| Layout → Carousel | Übergang | *Gleiten* (Standard) oder *Überblenden* mit Dauer (Standard 0,3 Sekunden) |
| Layout → Carousel | Folien nebeneinander | pro Gerät 1–8, nur beim Gleiten; ein Klick geht um eine Folie weiter |
| Layout → Carousel | Abstand zwischen Folien, Mindesthöhe der Folien | responsiv |
| Layout → Ablauf | Automatisch wechseln, Sekunden pro Folie | Standard 4 Sekunden; läuft endlos |
| Layout → Ablauf | Endlos | nach der letzten Folie folgt die erste |
| Layout → Ablauf | Mit der Maus ziehen | Wischen mit dem Finger geht immer |
| Layout → Pfeile & Punkte | Pfeile, Lage der Pfeile | unter oder über dem Inhalt, seitlich auf oder neben dem Inhalt; seitlich auch Höhe und Abstand pro Gerät |
| Layout → Pfeile & Punkte | Punkte, Punkte bzw. Bedienung auf dem Inhalt, Ausrichtung, Abstand zum Inhalt | Ausrichtung und Abstand responsiv |
| Layout → Pfeile & Punkte | Pfeile bzw. Punkte auf dem Handy ausblenden | bis 767 px Breite |
| Style → Farben | Pfeile, Pfeile-Hintergrund, Punkte (je auch bei Hover), aktiver Punkt, Text | |
| Style → Pfeile | Eigenes Icon, Grösse, Icon-Grösse, Eckenradius, Deckkraft | das Icon zeigt nach rechts, „zurück“ ist gespiegelt; Deckkraft auch bei Hover |
| Style → Rahmen & Schatten der Pfeile | Rahmen, Farbe, Schatten | auch bei Hover |
| Style → Punkte | Umriss oder gefüllt, Grösse, Abstand, Masse des aktiven Punkts, Eckenradius | jeder Punkt behält 24 px Klickfläche |
| Folie: Layout → Folie | Mindesthöhe, Textausrichtung | responsiv |
| Folie: Layout → Inhalt der Folie | wie [Inhalt der Spalte](#35-spalten-cf65columns-und-spalte-cf65column) | Anordnung, Ausrichtung, Abstand, Inhaltsbreite |
| Folie: Style | Hintergrundfarbe, Hintergrundbild, Farbschicht, Rahmen, Formen | |

Alle Folien sind so hoch wie die höchste. Ohne *Endlos* sind am Anfang und am Ende „Vorherige“ bzw. „Nächste“ abgeschwächt. Passen alle Folien nebeneinander, verschwindet die Bedienung.

Der automatische Wechsel hält an, solange die Maus über dem Carousel ist oder der Tastaturfokus darin steht. Er hat immer einen Pause-Knopf bei den Punkten, auch wenn die Punkte ausgeschaltet sind: Bewegte Inhalte müssen sich anhalten lassen (WCAG 2.2.2). Bei reduzierter Bewegung startet er nicht von selbst.

Für Screenreader ist das Carousel eine benannte Region, jede Folie heisst „1 von 3“ usw.; der aktive Punkt ist markiert. Ein Wechsel wird angesagt, ausser wenn die Folien von selbst laufen.

#### Horizontal Scroller (`cf65/horizontal-scroller`)

Beliebige Blöcke in einer waagrecht scrollbaren Reihe, z. B. Karten oder Logos. Jeder Block darin ist ein Element der Reihe; ein neuer Scroller enthält vier Karten. Rechts angeschnittene Elemente zeigen, dass es weitergeht.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Scroller | Bezeichnung | für Screenreader, z. B. „Neue Produkte“ |
| Layout → Scroller | Breite je Element | responsiv, Standard `280px` (höchstens die volle Breite) |
| Layout → Scroller | Abstand | responsiv, Standard `1em` |
| Layout → Scroller | Höhe | responsiv, Standard so hoch wie der Inhalt |
| Layout → Scroller | Ausrichtung senkrecht | responsiv, Standard gleiche Höhe |
| Layout → Scroller | Einzug am Anfang | responsiv; Abstand vor dem ersten Element, der beim Scrollen verschwindet |
| Layout → Bedienung & Pfeile | Einrasten, Immer einrasten | am Anfang (Standard), in der Mitte, frei; ohne „Immer“ nur in der Nähe eines Elements |
| Layout → Bedienung & Pfeile | Mit der Maus ziehen | Standard aus; Links bleiben anklickbar, Text lässt sich mit der Maus nicht mehr markieren |
| Layout → Bedienung & Pfeile | Pfeile | Standard aus; erscheinen nur, wenn der Inhalt breiter ist als der Bereich |
| Layout → Bedienung & Pfeile | Lage und Ausrichtung der Pfeile | unter, über oder links und rechts auf dem Inhalt |
| Layout → Bedienung & Pfeile | Ein Klick scrollt um | rund vier Fünftel der sichtbaren Breite (Standard) oder ein Element |
| Style → Farben | Pfeile, Pfeile-Hintergrund, Text | Pfeile auch bei Hover |
| Style → Scrollbalken | Standard, schmal, ausgeblendet | ausgeblendet nur zusammen mit Pfeilen empfohlen |
| Style → Scrollbalken | Balken, Schiene, Höhe, Rundung | Firefox übernimmt nur die Farben, Handys zeigen ihren eigenen Balken |
| Style → Pfeile | Grösse, Icon-Grösse, Eckenradius | nur mit Pfeilen |
| Style → Rahmen & Schatten der Pfeile | Rahmenstil, -breite, -farbe, Schatten | Farbe und Schatten auch bei Hover |

#### Video Popup (`cf65/video-popup`)

Vorschaubild mit Play-Button. Ein Klick öffnet das Video in einem Popup über der Seite. Möglich sind:

- **YouTube** (`youtube.com/watch?v=…`, `youtu.be/…`, Shorts, Live): abgespielt über `youtube-nocookie.com`. Eine Startzeit in der Adresse (`t=90`, `t=1m30s`) bleibt erhalten.
- **Vimeo** (`vimeo.com/…`, auch nicht gelistete Videos mit Hash): abgespielt mit `dnt=1` (ohne Tracking).
- **Video aus der Mediathek** (MP4, WebM …): abgespielt im Browser-Player. Es genügt auch die Adresse einer Videodatei aus dem Upload-Ordner dieser Website.

**Datenschutz:** Bis zum Klick gibt es keine Verbindung zu YouTube oder Vimeo, auch nicht im Editor. Das Vorschaubild kommt aus der Mediathek, nicht vom Anbieter. Erst der Klick lädt den Player, beim Schliessen wird er wieder entfernt. Ob dafür ein Hinweis in der Datenschutzerklärung nötig ist, entscheidet die Website.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Video | Adresse | YouTube- oder Vimeo-Adresse; ein Hinweis darunter zeigt, ob sie erkannt ist |
| Layout → Video | Video aus der Mediathek | ersetzt die Adresse |
| Layout → Video | Beschriftung | für Screenreader, Standard „Video abspielen“; auch Titel des Popups |
| Layout → Video | Seitenverhältnis | 16:9 (Standard), 21:9, 4:3, 1:1, 9:16; gilt für Vorschau und Popup |
| Layout → Video | Endlos wiederholen, Vollbild erlauben, Herunterladen anbieten | nur bei Videodateien; die letzten beiden blenden Knöpfe im Player aus (kein Kopierschutz, nicht in jedem Browser) |
| Layout → Vorschau | Nur Play-Button zeigen | ohne Vorschaubild und ohne Fläche; der Link ist so gross wie der Knopf |
| Layout → Vorschau | Bild wählen, Bild entfernen | ohne Bild: dunkle Fläche mit Play-Button |
| Layout → Ausrichtung | Ausrichtung | pro Gerät; wirkt, wenn die Vorschau schmaler als der Block ist, und beim Play-Button allein |
| Style → Play-Button | Grösse, eigenes Icon, Icon-Grösse, Eckenradius | Standard `4.5rem`, Dreieck, halb so gross wie der Knopf, rund; Grössen pro Gerät |
| Style → Play-Button | Drehung, Deckkraft des Icons, Hover-Effekt | Standard bei Hover: leicht vergrössern; „Keiner“ schaltet das aus |
| Style → Farben | Play-Symbol, Play-Button, Fläche der Vorschau | auch bei Hover; Standard weiss auf halbtransparentem Schwarz |
| Style → Rahmen & Schatten des Play-Buttons | Rahmenstil, -breite, -farbe, Schatten | Farbe und Schatten auch bei Hover |
| Style → Grösse & Form der Vorschau | Breite, Höhe, Seitenverhältnis, Eckenradius | pro Gerät (ausser Radius); „Original“ zeigt das ganze Bild. Ohne Angabe gilt das Seitenverhältnis des Videos |
| Style → Bildausschnitt & Zoom, Bildfilter, Farbschicht über dem Bild | wie beim Block *Bild* | Zoom, Filter und Farbschicht auch bei Hover |
| Style → Rahmen & Schatten der Vorschau | Rahmenstil, -breite, -farbe, Schatten | Farbe und Schatten auch bei Hover |

Das Popup schliesst mit Escape, dem Kreuz oben rechts oder einem Klick neben das Video; danach steht der Fokus wieder auf dem Vorschaubild. Ein Klick mit gedrückter Strg-/Cmd- oder Shift-Taste öffnet das Video wie ein normaler Link beim Anbieter. Ohne JavaScript und bei nicht erkannten Adressen ist der Block ein gewöhnlicher Link auf die Adresse (kein Popup).

### 3.18 Inhaltsverzeichnis und Landkarte

#### Inhaltsverzeichnis (`cf65/table-of-contents`)

Listet die Überschriften des Beitrags als Links auf, untergeordnete Ebenen eingerückt. Die Liste entsteht bei jedem Seitenaufruf aus dem fertigen Inhalt und ist darum immer aktuell. Es zählen alle Überschriften im Inhalt (auch aus anderen Blöcken, z. B. Accordion-Titel), aber nur die angezeigten: Überschriften in ausgeblendeten Blöcken (Bedingte Anzeige) fehlen.

Überschriften ohne HTML-Anker erhalten beim Anzeigen eine ID aus ihrem Text (z. B. „Über uns“ → `#uber-uns`; doppelte Titel bekommen `-2`, `-3` …). Wer einen Link von aussen braucht, der stabil bleibt, auch wenn sich der Titel ändert, setzt besser einen eigenen Anker (Überschrift → Erweitert → HTML-Anker). Links auf Überschriften in einem Tab öffnen den Tab.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Inhaltsverzeichnis | Titel anzeigen, Titel | Standard an, „Inhalt“; der Titel ist auch die Bezeichnung für Screenreader |
| Layout → Inhaltsverzeichnis | Von Ebene, Bis Ebene | H2–H6, Standard H2 bis H3 |
| Layout → Inhaltsverzeichnis | Einzug je Ebene, Abstand zwischen Einträgen | responsiv; Standard `1.25em` bzw. `0.35em` |
| Style → Titel, Style → Einträge | Schriftgrösse, Schriftstärke, Schriftart, Zeilenhöhe, Buchstabenabstand, Gross-/Kleinschreibung, Schriftstil | Grösse und Zeilenhöhe responsiv |
| Style → Farben | Titel, Links, Links Hover | |

Im Editor zeigt der Block eine Vorschau aus den Überschrift-Blöcken (cf65 und WordPress). Gibt es keine passenden Überschriften, erscheint auf der Website nichts. Der Block wirkt nur im Inhalt eines Beitrags oder einer Seite, nicht in Templates ausserhalb des Inhalts. Er ist ein dynamischer Block (speichert kein HTML).

#### Landkarte (`cf65/map`)

Karte von OpenStreetMap mit einer Markierung, z. B. für die Anfahrt. Kein API-Schlüssel nötig.

**Datenschutz:** Auf der Website steht zuerst ein Platzhalter mit Adresse, dem Knopf „Karte laden“, einem kurzen Hinweis und dem Link „Auf OpenStreetMap öffnen“. Bis zum Klick gibt es keine Verbindung zu OpenStreetMap. Erst dann laden die Kartenbibliothek Leaflet (aus dem Plugin, nicht von fremden Servern) und die Kartenbilder von `tile.openstreetmap.org`. Auch im Editor wird keine Karte angezeigt.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Standort | Adresse | mehrzeilig; erscheint im Platzhalter und beim Klick auf die Markierung |
| Layout → Standort | Koordinaten suchen | sucht die Adresse bei OpenStreetMap (Nominatim) und setzt die Koordinaten; schickt dafür die Adresse an OpenStreetMap |
| Layout → Standort | Koordinaten (Breite, Länge) | von Hand, z. B. `47.3769, 8.5417` (aus einer Kartenanwendung kopiert) |
| Layout → Standort | Zoom | 1–19, Standard 15 |
| Layout → Karte | Höhe | responsiv, Standard `400px` |
| Layout → Karte | Zoomen mit dem Mausrad | Standard aus: Die Seite scrollt normal weiter, gezoomt wird mit + / − |
| Layout → Karte | Linktext | Standard „Auf OpenStreetMap öffnen“ (wird in der Sprache der Website ausgegeben) |
| Style → Adresse, Knopf | Typografie | Grösse und Zeilenhöhe pro Gerät |
| Style → Aussehen der Karte | Eckenradius des Knopfs, Filter der Karte | Filter z. B. Graustufen; im Editor nicht sichtbar, weil dort keine Karte geladen wird |
| Style → Farben | Hintergrund (Platzhalter), Text, Link, Knopf (Text, Hintergrund, Rahmen) | Knopf auch bei Hover |

Ohne Koordinaten zeigt die Website nichts an. Nach dem Laden liegt der Fokus auf der Karte; sie lässt sich mit den Pfeiltasten verschieben und mit + / − zoomen. Auf Touch-Geräten scrollt ein Finger die Seite, die Karte bewegt man mit zwei Fingern. Ohne JavaScript bleibt der Platzhalter mit dem Link.

Die Kartenbilder von OpenStreetMap sind für Websites mit üblichem Verkehr frei nutzbar (Nutzungsbedingungen: <https://operations.osmfoundation.org/policies/tiles/>). Die Quellenangabe „© OpenStreetMap“ steht unten rechts in der Karte und muss bleiben.

### 3.19 Beiträge (`cf65/posts`)

Zeigt Beiträge, Seiten oder eigene Inhaltstypen (auch aus ACF oder Pods) als Raster, z. B. „Neueste Beiträge“, „Weitere Projekte“ oder eine Teamliste. Der Block wird bei jedem Seitenaufruf auf dem Server zusammengestellt und zeigt immer den aktuellen Stand.

**Darstellung** (Layout → Darstellung → Layout):

- **Karte:** Bild oben, darunter die Elemente.
- **Liste:** Bild links, Text rechts (ab Tablet; mobil untereinander). Meist mit 1 Spalte.
- **Eigenes Item-Template:** Sie gestalten einen Eintrag mit beliebigen Blöcken, der für jeden Beitrag wiederholt wird. Beim ersten Mal stehen Vorlagen zur Wahl („Karte“, „Titel, Datum, Auszug“, „Nur Titel und Link“). Werte des jeweiligen Beitrags kommen über *Dynamischer Wert* (Quelle „Aktueller Beitrag“, siehe [3.20](#320-dynamische-werte)): Platzhalter im Text (Titel, Datum, Auszug), Beitragsbild beim Bild, Link zum Beitrag beim Button. Im Editor ist der erste Eintrag bearbeitbar, die anderen sind Vorschauen. Ein Klick auf eine Vorschau macht sie bearbeitbar. Text-Platzhalter zeigen im Editor ihre Bezeichnung („Titel“), auf der Website den Wert.

Bei Karte und Liste wählen Sie unter *Elemente und Reihenfolge* aus Beitragsbild, Titel, Datum, Autor, Kategorien, Anzahl Kommentare, Auszug und Button und ordnen sie mit den Pfeilen. Datum, Autor, Kategorien und Kommentare direkt hintereinander erscheinen in einer Zeile. Das Bild ist nicht fokussierbar, weil der Titel schon zum Beitrag verlinkt. Der Button heisst für Screenreader „Weiterlesen: <Titel>“.

| Ort | Einstellung | Hinweis |
|---|---|---|
| Layout → Abfrage | Beiträge des aktuellen Archivs | für Archiv-Vorlagen, siehe unten |
| Layout → Abfrage | Inhaltstyp | alle öffentlichen Typen ausser Medien; ein Wechsel setzt die Filter zurück |
| Layout → Abfrage | Anzahl pro Seite | 1–50, Standard 6 |
| Layout → Abfrage | Überspringen | 0–100, z. B. wenn ein anderer Block die ersten Beiträge schon zeigt |
| Layout → Abfrage | Sortieren nach, Reihenfolge | Datum, Zuletzt geändert, Titel, Reihenfolge (Seiten), Anzahl Kommentare, Zufällig, Feld |
| Layout → Abfrage | Feld, Vergleich | nur bei „Feld“: Felder von ACF, Pods oder registrierte Meta-Felder des Inhaltstyps; „Als Zahl“ für Zahlen und Datumswerte wie `20261205` |
| Layout → Abfrage | Seitenzahlen | Ohne (Standard) oder Seitenzahlen unter dem Raster |
| Layout → Filter | Begriffe pro Taxonomie | z. B. Kategorien, Schlagwörter; mehrere Taxonomien müssen alle zutreffen, innerhalb einer genügt ein Begriff |
| Layout → Filter | Autoren | |
| Layout → Filter | Nur diese Beiträge, Beiträge ausschliessen | IDs, durch Komma getrennt |
| Layout → Filter | Aktuellen Beitrag ausschliessen | Standard an (z. B. „Weitere Beiträge“ unter einem Beitrag) |
| Layout → Darstellung | Elemente, Überschrift-Ebene der Titel, Länge des Auszugs, Bildgrösse, Button-Text | nur Karte und Liste; Auszug 5–100 Wörter, Standard 20 |
| Layout → Darstellung | Text ohne Beiträge | Standard „Keine Beiträge gefunden.“; leer: Block erscheint gar nicht |
| Werkzeugleiste | Breite | weit oder volle Breite |
| Layout → Darstellung | Spalten, Abstand, Abstand der Zeilen | responsiv; Standard Desktop 3, Tablet 2, Mobil 1 |
| Layout → Ausrichtung | Textausrichtung, Abstand der Elemente | responsiv; nur Karte und Liste |
| Style → Einträge | Innenabstand, Eckenradius, Rahmenbreite, Schatten | pro Eintrag; Schatten auch bei Hover |
| Style → Bild | Bildformat, Höhe, Eckenradius, Zoom bei Hover | Höhe responsiv, ersetzt das Bildformat; 16:9 (Standard), 3:2, 4:3, 1:1, Original; ohne eigenen Radius gilt der des Eintrags |
| Style → Titel, Datum/Autor, Auszug, Button-Schrift | Typografie | Grösse und Zeilenhöhe pro Gerät, Stärke, Schriftart, Buchstabenabstand, Gross-/Kleinschreibung, Stil |
| Style → Button | Innenabstand, Eckenradius, Rahmenbreite | mit Hintergrund oder Rahmen gilt ohne Angabe ein passender Innenabstand |
| Style → Farben | Eintrag (Hintergrund, Rahmen), Titel, Datum/Autor, Text, Button/Seitenzahlen, Button (Hintergrund, Rahmen) | Eintrag, Titel und Button auch bei Hover |

**Seitenzahlen:** Jede Seite hat eine eigene Adresse, z. B. `…/news/?cf65-page-ab12cd34=2#cf65-posts-ab12cd34`. Das funktioniert ohne JavaScript, mit Seiten-Caches und mit mehreren Blöcken auf einer Seite (jeder Block hat seinen eigenen Parameter). Der Link springt an den Anfang des Blocks. Hat der Block einen eigenen HTML-Anker, wird dieser verwendet. Gezeigt werden erste und letzte Seite, die aktuelle und je eine daneben, dazwischen „…“.

**Archive gestalten (Beiträge des aktuellen Archivs):** Für News- und Blog-Übersichten schalten Sie unter *Layout → Abfrage* „Beiträge des aktuellen Archivs“ ein und setzen den Block in eine Archiv-Vorlage, z. B. einen **Blocksy Content Block** vom Typ *Archive* (Blocksy Pro) oder ein Archiv-Template im Website-Editor. Auf Kategorie-, Schlagwort-, Autor-, Datums- und Suchseiten sowie auf der Beitragsseite zeigt der Block dann genau die Beiträge dieser Seite. Anzahl und Reihenfolge bestimmt WordPress (*Einstellungen → Lesen → Blogseiten zeigen maximal*) bzw. das Theme; Überspringen, Sortierung und Filter sind ausgeblendet. Die Seitenzahlen führen zu den Seiten des Archivs (`…/category/news/page/2/`). Darstellung, Item-Template und Farben stehen wie gewohnt zur Verfügung. In der Editor-Vorschau und ausserhalb von Archiven zeigt der Block die neuesten Einträge des gewählten Inhaltstyps (Inhaltstyp und Anzahl pro Seite).

**Was nie erscheint:** Entwürfe, private und passwortgeschützte Beiträge, auch nicht für angemeldete Redakteure. Sortiert wird nur nach Feldern, die der Editor zur Auswahl anbietet. Ein von Hand eingetragener anderer Meta-Schlüssel wird ignoriert (Sortierung nach Datum).

Der Block kann auch im Query Loop oder in Templates stehen. „Aktueller Beitrag“ ist dann der Beitrag, der gerade angezeigt wird. Ein Posts-Block im Item-Template eines anderen wird höchstens eine Ebene tief ausgegeben.

### 3.20 Dynamische Werte

Bild und Button können ihren Wert aus dem **aktuellen Beitrag** holen, etwa das Beitragsbild, ein ACF- oder Pods-Bild, den Link zum Beitrag oder ein ACF-Link-Feld. Im **Query Loop** gilt das pro Eintrag. So lässt sich ein Teaser einmal gestalten, und jeder Eintrag zeigt seine eigenen Werte.

1. Block auswählen, Tab *Layout*.
2. Bild: Bereich *Bild* → **Dynamischer Wert**. Button: Bereich *Link* → **Dynamischer Wert**.
3. Feld wählen. Die Liste ist nach Herkunft gruppiert (*WordPress*, *Meta*, *ACF*, *Pods*) und zeigt nur passende Felder. In Templates kommen die Gruppen des Archiv-Begriffs dazu (siehe unten).

In **Templates** richten sich die Felder des aktuellen Beitrags nach dem Template: *Einzelner Beitrag* (`single`) zeigt die Felder von Beiträgen, *Seiten* (`page`, `page-…`) die von Seiten, `single-<typ>` und `archive-<typ>` die des Post-Typs. In allgemeinen Templates wie *Index* oder *Suche* erscheinen die Felder aller öffentlichen Post-Typen; welcher Wert gilt, entscheidet im Frontend der jeweilige Beitrag.
4. Zum Lösen der Bindung *Kein (statischer Wert)* wählen.

Verfügbare Felder:

| Gruppe | Bild | Link | Text (Platzhalter) |
|---|---|---|---|
| WordPress | Beitragsbild | Link zum Beitrag | Titel, Auszug, Datum, Link zum Beitrag |
| Meta | – | – | registrierte Meta-Felder mit `show_in_rest` (einzeln, Text/Zahl); keine geschützten (`_…`) |
| ACF | Bild | URL, Link, Seitenlink | Text, Textbereich, Zahl, Bereich, E-Mail, WYSIWYG, Auswahl, Checkbox, Radio, Button-Gruppe, Ja/Nein, Datum, Datum/Zeit, Zeit, Farbe, Beitrag, Relation, URL, Link, Seitenlink |
| Pods | Datei (Typ *Bilder*), Avatar | Website, oEmbed | Text, Telefon, E-Mail, Absatz, WYSIWYG, Code, Datum, Datum/Zeit, Zeit, Zahl, Währung, Farbe, Slug, Ja/Nein, Website, oEmbed, Relation zu Beiträgen, Begriffen oder einfacher Auswahlliste |

ACF-Felder erscheinen mit dem Namen ihrer Feldgruppe, z. B. „Projekt: Untertitel“, und nur, wenn die Feldgruppe für den Post-Typ gilt. Repeater, Flexible Content und Gruppenfelder werden noch nicht unterstützt.

ACF-Besonderheiten:

- **Datum** und **Auswahl** erscheinen im Rückgabeformat des Feldes (z. B. `d.m.Y`). Mehrfachauswahl wird kommagetrennt ausgegeben.
- **Ja/Nein** wird als „Ja“ bzw. „Nein“ ausgegeben.
- **Beitrag/Relation** zeigt die Titel der verknüpften Beiträge, **Seitenlink** den Link des ersten. Berücksichtigt werden nur Beiträge, die der Betrachter sehen darf; Entwürfe und private Beiträge bleiben für Besucher verborgen.

Pods-Besonderheiten:

- Pods-Felder erscheinen, wenn es für den Post-Typ einen Pod gibt: einen eigenen Post-Typ von Pods oder einen erweiterten wie *Beiträge*.
- Werte erscheinen so, wie Pods sie anzeigt (Zahlen, Währung und Datum im Format des Feldes). **Ja/Nein** wird als „Ja“ bzw. „Nein“ ausgegeben, Mehrfachwerte kommagetrennt.
- **Relation** zu Beiträgen zeigt die Titel. Pods liefert dabei nur veröffentlichte Beiträge, auch für Redakteure; zusätzlich gilt dieselbe Sichtbarkeitsprüfung wie bei ACF. Relationen zu Benutzern und anderen Objekten werden nicht angeboten.
- **Zugriffsrechte** des Feldes in Pods (*nur Admins*, *nur angemeldet*, Rollen, Capabilities) gelten auch hier: Wer das Feld laut Pods nicht sehen darf, bekommt keinen Wert.
- **Bild**: Bei mehreren Bildern im Feld wird das erste verwendet.
- Noch nicht unterstützt: Pods für Taxonomien, Benutzer und Einstellungen sowie verkettete Felder (`relation.feld`).

Verhalten:

| Situation | Ergebnis |
|---|---|
| Wert vorhanden | Wird im Frontend eingesetzt. Beim Bild auch Breite, Höhe, `wp-image-<id>` (für `srcset` und Lazy Loading) und der Alternativtext aus der Mediathek. |
| Kein Wert (z. B. kein Beitragsbild) | Es gilt der statische Wert als Fallback: Fallback-Bild (Werkzeugleiste) bzw. Fallback-URL. |
| Kein Wert und kein Fallback | Das Bild wird nicht ausgegeben; der Button erscheint ohne Link. |
| Beitrag nicht öffentlich (Entwurf, privat, Passwortschutz) | Kein Wert für Besucher. Wer den Beitrag bearbeiten darf, sieht den Wert. |

Im Editor zeigt der Block eine Vorschau mit dem Wert des Beitrags bzw. des Query-Loop-Eintrags. Ohne Beitrag, etwa in einem Template, erscheint ein Hinweis anstelle des Bildes. Den Wert pro Beitrag gibt es dann erst im Frontend.

#### Platzhalter im Text

In **Text**, **Überschrift** und der **Button-Beschriftung** lassen sich Werte mitten in den Text setzen, z. B. „Neu: ‹Titel›“ oder „Veröffentlicht am ‹Datum›“.

1. Cursor an die gewünschte Stelle setzen (markierter Text wird ersetzt).
2. In der Werkzeugleiste **Dynamischer Wert** wählen. Der Eintrag liegt meist im Menü ▾ für weitere Formatierungen, neben *Fett*, *Kursiv* und *Link*.
3. Feld wählen, z. B. *Titel*, *Datum*, ein Meta-Feld, ein ACF- oder ein Pods-Feld (siehe Tabelle oben, Spalte *Text*).

Im Editor erscheint der Feldname gestrichelt umrandet. Steht der Cursor darin, zeigt ein Popover das Feld, eine Vorschau mit dem Wert des geöffneten Beitrags und **Entfernen**.

| Situation | Ergebnis |
|---|---|
| Wert vorhanden | Ersetzt den Platzhalter, als reiner Text (HTML im Titel wird entfernt, Sonderzeichen korrekt dargestellt). Formatierung um den Platzhalter (fett, Farbe des Blocks) bleibt. |
| Kein Wert, Beitrag nicht öffentlich oder Feld unbekannt | Die Stelle bleibt leer; der Platzhaltertext aus dem Editor erscheint nie im Frontend. |
| Block ohne Platzhalter-Unterstützung (z. B. WordPress-Absatz nach dem Umwandeln) | Der Platzhaltertext bleibt stehen, wird aber nicht ersetzt. |

#### Archiv-Begriff (Kategorie, Schlagwort, Taxonomie)

In **Templates** (Website-Editor) gibt es zusätzlich die Quelle **Archiv-Begriff**: den Begriff, dessen Archivseite gerade angezeigt wird, z. B. die Kategorie „News“ auf `/category/news/`. So lässt sich ein Kategorie-Template einmal gestalten, und jede Kategorie zeigt ihren Namen, ihre Beschreibung oder eigene Felder.

Im Feld-Picker erscheinen die Felder in eigenen Gruppen, z. B. *Archiv-Begriff: WordPress* oder *Archiv-Begriff: ACF*. In Beiträgen und Seiten wird die Quelle nicht angeboten.

| Gruppe | Bild | Link | Text |
|---|---|---|---|
| WordPress | – | Link zum Archiv | Name, Beschreibung, Link zum Archiv, Anzahl Beiträge |
| Meta | – | – | Term-Meta mit `show_in_rest` (einzeln, Text/Zahl); keine geschützten (`_…`) |
| ACF | wie bei Beiträgen | wie bei Beiträgen | Felder aus Feldgruppen mit der Regel *Taxonomie ist gleich …* |
| Pods | wie bei Beiträgen | wie bei Beiträgen | Felder eines Pods für die Taxonomie (eigene oder erweiterte wie *Kategorien*) |

Verhalten:

- Es gilt nur der Begriff der Archivseite, auch in einem Query Loop auf dieser Seite. Auf Beiträgen, Seiten und anderen Archiven bleibt der Wert leer, und es gilt der statische Wert.
- Nur Begriffe öffentlicher Taxonomien. Wer den Begriff bearbeiten darf, sieht den Wert auch in nicht öffentlichen Taxonomien.
- Im Editor gibt es keine Vorschau, denn ein Template gehört zu keinem bestimmten Begriff. Der Platzhalter zeigt „Wert erst auf der Archivseite“.
- Die bedingte Anzeige kann Felder des Begriffs ebenfalls vergleichen, z. B. „Anzeigen, wenn das ACF-Feld *Banner* der Kategorie nicht leer ist“.

### 3.21 Bedingte Anzeige

Jeder Block lässt sich nur unter bestimmten Bedingungen ausgeben, z. B. nur für angemeldete Besucher, nur im Dezember oder nur, wenn ein ACF- oder Pods-Feld gefüllt ist. Das gilt für alle cf65-Blöcke und ebenso für WordPress-Blöcke wie Absatz, Gruppe oder Bild.

1. Block auswählen. Bei cf65-Blöcken Tab **Erweitert**, bei anderen Blöcken direkt in den Block-Einstellungen: Bereich **Bedingte Anzeige**.
2. **Regel hinzufügen**, Regeltyp wählen und ausfüllen.
3. **Modus** wählen: *Anzeigen, wenn …* oder *Ausblenden, wenn …*.
4. Bei mehreren Regeln die **Verknüpfung** wählen: *alle Regeln zutreffen (UND)* oder *eine Regel zutrifft (ODER)*.

Regeltypen:

| Regel | Trifft zu, wenn … |
|---|---|
| Login-Status | der Besucher angemeldet bzw. nicht angemeldet ist |
| Benutzerrolle | der angemeldete Benutzer eine der gewählten Rollen hat |
| Bestimmter Benutzer | der angemeldete Benutzer einer der gewählten ist (Auswahl oder ID, z. B. `12`) |
| Zeitraum | jetzt zwischen *Von* und *Bis* liegt (*Bis* exklusiv; ein Feld darf leer bleiben) |
| Wochentage | heute einer der gewählten Tage ist |
| Uhrzeit (täglich) | die Uhrzeit im Fenster *Von*–*Bis* liegt, auch über Mitternacht (z. B. 22:00–06:00) |
| Post-Typ | der aktuelle Beitrag einen der Typen hat |
| Beitrags-ID | der aktuelle Beitrag eine der IDs hat |
| Kategorie / Schlagwort | der aktuelle Beitrag einen der Begriffe der gewählten Taxonomie hat |
| Autor | der aktuelle Beitrag von einem der Autoren ist |
| Seitentemplate | der aktuelle Beitrag eines der Templates nutzt (*Standard-Template* = keines gewählt) |
| Feldwert | ein Feld des aktuellen Beitrags oder, in Templates, des Archiv-Begriffs (ACF, Pods, Meta, WordPress) den Vergleich erfüllt |
| Eigene Bedingung | eine im Theme oder Plugin per Code registrierte Bedingung zutrifft (siehe Kapitel 7) |

Datum und Zeit gelten in der **Zeitzone der Website** (*Einstellungen → Allgemein*). „Aktueller Beitrag“ ist im Query Loop der jeweilige Eintrag.

**Feldwert** vergleicht mit: *ist leer*, *ist nicht leer*, *ist gleich*, *ist nicht gleich*, *enthält* (ohne Gross-/Kleinschreibung), *ist grösser als*, *ist kleiner als*, *ist wahr*, *ist falsch*.

- Sind beide Werte Zahlen (auch mit Dezimalkomma), wird numerisch verglichen, sonst als Text (Gross-/Kleinschreibung zählt bei *ist gleich*).
- ACF-Felder werden im Rohformat verglichen: **Datum** als `JJJJMMTT` (z. B. `20261224`), **Ja/Nein** als wahr/falsch, **Auswahl** mit dem gespeicherten Wert statt der Beschriftung.
- Pods-Felder ebenso mit dem gespeicherten Wert: **Datum** als `JJJJ-MM-TT`, **Zahl** ohne Tausendertrennzeichen, **Ja/Nein** als wahr/falsch, **Auswahlliste** mit dem Wert statt der Beschriftung.
- *ist falsch* trifft zu bei leer, `0`, `false`, `no`, `off`, `nein`.
- Ein Feld, das nicht gelesen werden darf (geschütztes Meta, Beitrag nicht öffentlich), gilt als leer.

Verhalten:

| Situation | Ergebnis |
|---|---|
| Block ausgeblendet | Kein HTML, auch nicht für innere Blöcke. Der Inhalt steht nicht im Quelltext der Seite. |
| Im Editor | Der Block bleibt sichtbar und erhält einen gestrichelten Rahmen. Geprüft wird nur auf der Website. |
| Regel unvollständig (z. B. Rolle ohne Auswahl) | Wird beim Speichern entfernt; der Editor weist darauf hin. |
| Eigene Bedingung nicht (mehr) registriert, unbekannter Regeltyp | Der Block wird **immer ausgeblendet**, auch im Modus *Ausblenden, wenn …*. Lieber nichts zeigen als versehentlich alles. |

> **Page-Cache:** Hängt eine Regel vom Besucher ab (Login, Rolle, Benutzer, eigene Bedingung), darf ein Seiten-Cache die Seite nicht für alle gleich ausliefern. Die meisten Cache-Plugins nehmen angemeldete Benutzer aus; prüfen Sie das. Zeitregeln greifen mit Cache erst, wenn der Cache abläuft. Das Panel zeigt dazu einen Hinweis.

> **Keine Zugriffskontrolle für vertrauliche Inhalte:** Ausgeblendete Inhalte stehen weiterhin im gespeicherten Beitrag. Wer den Beitrag bearbeiten darf, sieht sie, ebenso die WordPress-Suche. Ist das Plugin deaktiviert, erscheinen alle Blöcke wieder für alle. Für echte Mitgliederbereiche ein Plugin mit Zugriffsschutz verwenden.

### 3.22 Transformieren und Bewegungseffekte

Jeder cf65-Block (ausser dem Icon-Listen-Eintrag) hat im Tab **Erweitert** die Bereiche **Transformieren** und **Bewegungseffekte**.

#### Transformieren

Verschiebt, dreht, skaliert oder neigt den ganzen Block, ohne den Platz um ihn herum zu verändern.

| Einstellung | Wirkung | Pro Gerät |
|---|---|---|
| Verschieben waagrecht / senkrecht | Länge, z. B. `-10px` oder `5%` | ja |
| Drehen | Grad, −180 bis 180 | ja |
| Skalieren | Faktor, z. B. `1.1` = 10 % grösser | ja |
| Neigen waagrecht / senkrecht | Grad, −60 bis 60 | ja |
| Ursprung | Punkt, um den gedreht und skaliert wird (Standard: Mitte) | nein |

Oben im Bereich wechselt **Normal / Hover**. Unter *Hover* stehen Verschieben, Drehen und Skalieren für den Zustand beim Darüberfahren mit der Maus; der Übergang dauert 0,3 s (bei „Bewegung reduzieren“ ohne Übergang). Nicht gesetzte Hover-Werte bleiben wie im Normalzustand. **Transformieren zurücksetzen** entfernt alle Werte.

Die Transformation ist im Editor sofort sichtbar.

#### Hover

| Einstellung | Wirkung |
|---|---|
| Auf die umgebende Box reagieren | Alle Hover-Werte des Blocks (Farben, Transformieren, Deckkraft, Zoom des Bildes …) gelten, sobald die Maus irgendwo auf der **umgebenden Box** ist, nicht erst auf dem Block selbst |
| Deckkraft bei Hover | z. B. normal `0.5`, bei Hover `1`; Übergang 0,3 s (bei „Bewegung reduzieren“ ohne Übergang) |

Typisch ist eine Kachel, in der Icon, Titel und Text gemeinsam die Farbe wechseln: bei jedem dieser Blöcke die Hover-Farbe setzen und den Schalter einschalten. Als Box gilt der nächste dieser Blöcke aussen herum: **Spalte**, **Karte**, **Hero**, **Call to Action**, **Feature**, **Icon-Box**, **Bild-Box**, **Zahlen-Box**, **Preis-Box**, **Team-Mitglied**, **Testimonial**, **Carousel-Folie**, **Zeitleisten-Eintrag** oder ein Eintrag im Item-Template der Beiträge. Steht der Block in keiner davon, hat er mit dem Schalter keinen Hover.

#### Bewegungseffekte

Unter **Effekt** wählen:

- **Beim Einblenden:** Der Block erscheint mit einer Animation, sobald er ins Bild kommt, und zwar einmal pro Seitenaufruf.
  - **Art:** *Einblenden*, *Von unten* (Standard), *Von oben*, *Von links*, *Von rechts*, *Heranzoomen*, *Herauszoomen*, *Eindrehen* oder *Eigene Werte* (Startposition waagrecht/senkrecht, Skalierung, Drehung und Deckkraft frei wählbar).
  - **Dauer** 100–3000 ms (Standard 600), **Verzögerung** 0–3000 ms (z. B. gestaffelt für mehrere Karten), **Verlauf** (*Abbremsen*, *Weich*, *Beschleunigen*, *Gleichmässig*, *Mit Überschwingen* …).
- **Beim Scrollen:** Der Block verändert sich, während er durch das Fenster läuft: von unten hereinkommend (Anfang) über die Fenstermitte bis oben hinaus (Ende).
  - **Senkrecht / waagrecht verschieben** (px): Der Block startet um diesen Wert versetzt und endet um denselben Wert in Gegenrichtung (Parallax). Positiv senkrecht: Er läuft schneller als die Seite.
  - **Drehen** (Grad): von −Wert über 0 (Fenstermitte) bis +Wert.
  - **Deckkraft**, **Skalieren** und **Unschärfe**: jeweils *Beim Hereinkommen*, *Beim Hinausgehen* oder *Beides*. In der Fenstermitte ist der Block immer normal. Für Skalieren und Unschärfe lässt sich der Wert am Rand einstellen (Standard 0,8 bzw. 8 px).

Für beide Arten: **Ausschalten auf** Desktop, Tablet oder Mobil (mindestens ein Gerät bleibt an). **Vorschau abspielen** zeigt die Bewegung einmal im Editor; sonst bewegt sich im Editor nichts, damit die Bearbeitung ruhig bleibt.

Verhalten:

| Situation | Ergebnis |
|---|---|
| Besucher hat im System „Bewegung reduzieren“ eingestellt | Keine Bewegung, der Block steht sofort da (auch keine Hover-Übergänge). |
| JavaScript abgeschaltet | Keine Bewegung, der Block steht sofort da. |
| Browser kann Scroll-Animationen in CSS (`animation-timeline`) | Scroll-Effekte laufen ganz ohne Skript. Sonst (z. B. Firefox) rechnet ein kleines Skript mit. |
| Seite ohne Bewegungseffekte | Weder Skript noch Stylesheet werden geladen. Für Transformieren allein wird nur das Stylesheet geladen (rund 3 KB). |

> **Hinweis:** Transformieren und Bewegungseffekte wirken zusammen. Andere Seitenteile, die sich auf denselben Block beziehen (z. B. eigenes CSS mit `transform` am Block), können sie überschreiben. Bewegungen sollten den Inhalt unterstützen, nicht von ihm ablenken: sparsam einsetzen.

### 3.23 Formen am Rand, Rahmen-Animation, Bildformen und Icon-Verläufe

#### Formen am Rand (Shape Divider)

Abschnitts-Blöcke erhalten im Tab **Style** den Bereich **Formen am Rand**: **Hero**, **Spalten**, **Spalte**, **Karte**, **Call to Action**, **Feature** und **Carousel-Folie**. Damit endet ein Abschnitt oben oder unten mit einer Welle, Schräge usw. statt mit einer geraden Kante.

- Oben **Oben / Unten** wählen; ein Punkt (•) zeigt, wo schon Lagen sind.
- **Lage hinzufügen**: bis zu **drei Lagen pro Rand**. Spätere Lagen liegen vorne; eine neue Lage übernimmt die Werte der vorherigen mit halber Deckkraft (für den typischen Mehrschicht-Effekt).

| Einstellung pro Lage | Hinweis |
|---|---|
| Form | Welle, Kurve, Schräge, Dreieck, Wellen, Berge, Zickzack, Pfeil, Wolken, Schwung, Buch, Pyramiden, Mulde, Kerbe, Gerade (dieselben Formen wie beim [Trenner](#38-trenner-cf65separator)) |
| Farbe | meist die Hintergrundfarbe des angrenzenden Abschnitts; ohne Farbe weiss |
| Deckkraft | 0–1 |
| Höhe | responsiv; Standard `80px` |
| Waagrecht spiegeln, Umkehren | *Umkehren* stellt die Form auf den Kopf (z. B. Welle von oben statt von unten) |

Die Formen liegen über dem Inhalt am Rand des Blocks; genügend Innenabstand oben bzw. unten einplanen. Sie sind für Screenreader ausgeblendet und im Editor sofort sichtbar.

#### Rahmen-Animation

Ein leuchtendes Licht läuft um den Rand des Blocks. Der Bereich **Rahmen-Animation** steht im Tab **Style** von **Accordion**, **Call to Action**, **Karte**, **Carousel-Folie**, **Spalten**, **Spalte**, **Feature**, **Feature-Raster**, **Hero**, **Icon-Box**, **Bild-Box**, **Hinweis**, **Zahlen-Box**, **Preis-Box**, **Team-Mitglied** und **Testimonial**.

| Einstellung | Hinweis |
|---|---|
| Animation | *Keine*, *Umlaufendes Licht*, *Zwei Lichter* (gegenüber), *Drehender Verlauf* (ganzer Rahmen) |
| Lichtbreite | 1–20 px, Standard 2 |
| Lichtlänge | Anteil am Umlauf, 5–100 %, Standard 25 (*Zwei Lichter* teilen sich die Länge) |
| Umlaufzeit | 0,5–30 s, Standard 4 |
| Leuchten | Schein um das Licht, 0–60 px, Standard 8; 0 schaltet ihn ab |
| Gegen den Uhrzeigersinn | kehrt die Richtung um |
| Nur bei Hover | Licht erscheint erst beim Darüberfahren oder wenn ein Element im Block den Fokus hat |
| Farben: Licht, Zweite Farbe | ohne Farbe die Textfarbe; die zweite Farbe färbt den Schweif bzw. die andere Hälfte des Verlaufs |

Das Licht läuft auf dem normalen **Rahmen** des Blocks und folgt dessen Breite und Eckenradius. Typisch: dunkler Hintergrund, dünner dezenter Rahmen, Eckenradius `16px` und eine kräftige Lichtfarbe. Im Editor ist die Animation sofort sichtbar. Bei der Bild-Box läuft das Licht innen am Rand, das Leuchten nach aussen ist dort abgeschnitten; ebenso in Bereichen, die Überstehendes abschneiden (Carousel). Wer im System „Bewegung reduzieren“ eingestellt hat, sieht das Licht ohne Bewegung.

#### Bildform (Blob-Maske)

**Bild**, **Bild-Box** und **Team-Mitglied** haben im Tab **Style** den Bereich **Bildform**: Das Bild wird in eine von **12 organischen Formen** (Blob 1–12) geschnitten. Bei der Bild-Box wird die ganze Box geformt. Am besten wirken quadratische Bilder; andere Seitenverhältnisse verzerren die Form entsprechend. *Keine (rechteckig)* schaltet die Form ab.

#### Icon: Hintergrundform und Verläufe

Im **Icon**-Block (auch in Icon-Box, Feature usw., die ihn enthalten):

| Ort | Einstellung | Hinweis |
|---|---|---|
| Style → Hintergrundform | Form | *Keine*, *Kreis*, *Quadrat*, *Abgerundet*, *Blob* (mit Auswahl Blob 1–12). Der Hintergrund kommt aus *Farben → Form* oder dem Verlauf. Mit Form entfällt der Eckenradius. |
| Style → Verläufe | Icon | Farbverlauf über das Icon: Start-, Endfarbe und Winkel (Standard 135°) |
| Style → Verläufe | Form | Farbverlauf als Hintergrund der Form |

Ein Verlauf braucht beide Farben; fehlt eine, wirkt er noch nicht und wird beim Speichern nicht übernommen. Der Icon-Verlauf wirkt bei allen Icons des Sets (gefüllte und Kontur-Icons).

### 3.24 Eigenes CSS

Jeder cf65-Block mit eigener Block-ID (alle ausser dem Icon-Listen-Eintrag) hat im Tab **Erweitert** den Bereich **Eigenes CSS**. Was dort steht, gilt **nur für diesen einen Block** und ist im Editor sofort sichtbar.

1. Über dem Textfeld auf einen Teil des Blocks klicken, z. B. *Titel* oder *Ganzer Block*. Die passende Regel wird am Ende eingefügt.
2. Zwischen den Klammern die gewünschten Eigenschaften schreiben.

```css
& {
	border-left: 4px solid #0a7;
}

&:hover .cf65-heading {
	color: #0a7;
}

@media (max-width: 767px) {
	& { border-left: 0; }
}
```

- `&` steht für den Block selbst (nur am Anfang eines Selektors). Selektoren ohne `&` suchen innerhalb des Blocks.
- Eigenes CSS kommt nach den Einstellungen des Blocks und überschreibt sie bei gleicher Spezifität, auch die Werte für Tablet und Mobil. Hilft das nicht, `!important` ergänzen.
- **Erlaubt:** normale Regeln, Zustände wie `:hover`, `@media`, Bilder der eigenen Website (`url(/wp-content/…)`).
- **Nicht erlaubt:** `@import`, `@font-face`, `@keyframes` und andere `@`-Regeln, fremde Adressen in `url()` (auch die eigene Website nur als Pfad, ohne `https://`), verschachtelte Regeln, Geschwister des Blocks (`& + p`), das Zeichen `<` (bei Media Queries `max-width` verwenden). Solche Teile werden nicht ausgegeben; ein Hinweis unter dem Feld nennt sie.
- Höchstens 20 000 Zeichen (Umlaute zählen doppelt).

**Berechtigung:** Ändern dürfen nur Benutzer mit `unfiltered_html`, normalerweise Administratoren und Redakteure (in Multisite nur Super-Admins). Speichert jemand ohne diese Berechtigung, bleibt vorhandenes CSS unverändert; neues, geändertes oder gelöschtes CSS wird verworfen.

### 3.25 Einstellungen, globale Farben und Typografie

Unter **Einstellungen → cf65 Blocks** (nur Administratoren) liegen die Vorgaben für die ganze Website. Änderungen gelten nach **Speichern** sofort überall; Beiträge müssen nicht neu gespeichert werden.

#### Farben

- **Neue Farbe** benennen und **Farbe hinzufügen**, danach auf das Farbfeld klicken und den Farbton wählen.
- Die Farben erscheinen im Editor in der Farbauswahl aller Blöcke, nach den Farben des Themes.
- Wird eine Farbe umbenannt, bleibt ihre Variable (z. B. `var(--cf65-color-primaer)`) gleich. Wird sie **entfernt**, verlieren Blöcke, die sie verwenden, diese Farbe.

#### Typografie

Für **Überschrift 1–6**, **Untertitel**, **Text** und **Button**: Schriftart, Schriftgrösse pro Gerät, Stärke, Schreibweise, Zeilenhöhe, Zeichenabstand und Farbe. Ein Punkt (•) zeigt, wo etwas eingestellt ist.

- Gilt nur für die gleichnamigen cf65-Blöcke, nicht für WordPress-Blöcke und Theme-Titel.
- Einstellungen am einzelnen Block haben Vorrang.
- Zur Wahl stehen die Schriften des Themes, der WordPress-Schriftbibliothek und des Systems. Google Fonts lassen sich in der Schriftbibliothek installieren und werden dann vom eigenen Server geladen.

#### Allgemein

Schalter für die automatische Reparatur, die bedingte Anzeige an Blöcken ausserhalb von cf65 und den Debug-Modus. **Achtung:** Ohne bedingte Anzeige an anderen Blöcken werden dort ausgeblendete Inhalte für alle sichtbar.

### 3.26 Block-Stile und Stile kopieren

#### Block-Stile

Im Tab **Style** steht zuoberst der Bereich **Block-Stil**. Ein Stil ist ein gespeichertes Aussehen für einen Blocktyp, z. B. «Button Primär».

1. Einen Block wie gewünscht gestalten, unter *Als neuen Stil speichern* einen Namen eingeben und **Stil speichern** klicken. Der Block folgt danach dem Stil.
2. Bei anderen Blöcken desselben Typs den Stil unter **Stil** wählen.

| Knopf | Wirkung |
|---|---|
| Eigene Werte entfernen | Der Block übernimmt wieder alles vom Stil. Vorher haben seine eigenen Werte Vorrang, auch pro Gerät. |
| Vom Stil lösen | Der Block behält sein Aussehen, folgt dem Stil aber nicht mehr. |
| Stil überall aktualisieren | Übernimmt die eigenen Werte dieses Blocks in den Stil. Wirkt sofort auf der ganzen Website, auch wenn der Beitrag noch nicht gespeichert ist. |
| Umbenennen, Stil löschen | Nach dem Löschen verlieren alle Blöcke, die den Stil verwenden, dieses Aussehen. |

Stile anwenden können alle, die Beiträge bearbeiten. Erstellen, ändern und löschen dürfen nur Benutzer mit `edit_theme_options`, normalerweise Administratoren. Nicht Teil eines Stils sind Inhalte, Bilder, Formen am Rand, Rahmen-Animation, Transformieren, Bewegungseffekte, Farbschicht, Ausblenden pro Gerät und eigenes CSS.

#### Stile kopieren und einfügen

In der Werkzeugleiste des Blocks öffnet das Pinsel-Symbol **Stile kopieren** und **Stile einfügen**. Das geht auch zwischen Beiträgen im selben Browser.

- **Gleicher Blocktyp:** Das ganze Aussehen wird ersetzt, inklusive Block-Stil, Formen am Rand, Rahmen-Animation, Bildform und Icon-Verläufen.
- **Anderer Blocktyp:** Übernommen wird nur, was beide kennen (z. B. Abstände, Rahmen); der Rest bleibt.

### 3.27 Eigene Icons

Unter **Einstellungen → cf65 Blocks → Icons** laden Administratoren SVG-Dateien hoch (auch mehrere zugleich). Die Icons stehen danach in jeder Icon-Auswahl im Reiter **Eigene**; der Name entspricht dem Dateinamen. Der Editor muss dafür neu geladen werden.

- **Einfarbig:** Eigene Icons übernehmen wie alle anderen die Farbe und Verläufe des Blocks. Mehrfarbige Dateien werden einfarbig, die Seite weist darauf hin. Füllungen, Konturen, Linienstärken und Transparenz bleiben erhalten. Farbverläufe wirken am besten bei Dateien, deren viewBox bei `0 0` beginnt.
- **Nicht möglich:** Text, eingebettete Bilder und verknüpfte Elemente (`use`). Solche Dateien werden mit einer Meldung abgelehnt; im Grafikprogramm vorher in Pfade umwandeln. Masken, Schnittpfade und Filter entfallen.
- **Grenzen:** 100 KB pro Datei, 200 Icons.
- **Löschen:** wirkt sofort. Blöcke mit dem Icon bleiben gültig, zeigen aber keines mehr (Icon-Listen das Icon der Liste).
- **Austauschen:** Icon löschen und eine Datei mit demselben Namen hochladen. Alle Blöcke zeigen dann das neue.

### 3.28 Rollen

Unter **Einstellungen → cf65 Blocks → Rollen** legen Administratoren pro Benutzerrolle fest, was im Editor angeboten wird. Standardmässig ist alles erlaubt; neue Blöcke und Einstellungen sind es ebenfalls, bis sie jemand sperrt.

- **Blöcke:** Gesperrte cf65-Blöcke fehlen beim Einfügen (Inserter, Schrägstrich-Befehl). Schon vorhandene Blöcke bleiben sichtbar und bearbeitbar. Unterblöcke (z. B. Accordion-Eintrag) folgen ihrem Elternblock und erscheinen nicht in der Liste.
- **Einstellungen:** ausblendbar sind Dynamische Werte, Bedingte Anzeige, Block-Stile und Stile kopieren/einfügen, Formen (Trenner, Bildform), Bewegungseffekte (inklusive Rahmen-Animation), Transformieren und Eigenes CSS. Bereits gesetzte Werte wirken weiter, sie lassen sich nur nicht mehr ändern.
- **Mehrere Rollen:** Es gilt die grosszügigste. Gesperrt ist nur, was alle Rollen der Person sperren.
- **Keine Rechteverwaltung:** Die Einstellung betrifft nur die Editor-Oberfläche. Was beim Speichern erlaubt ist (z. B. Eigenes CSS nur mit `unfiltered_html`), prüft der Server wie bisher. Inhalte über REST-API oder Import werden nicht nach Rollen gefiltert.
- Nach einer Änderung muss der Editor neu geladen werden.

### 3.29 Block-CSS

Unter **Einstellungen → cf65 Blocks → Block-CSS** lässt sich für jeden cf65-Blocktyp eigenes CSS hinterlegen, das für **alle Blöcke dieses Typs** auf der ganzen Website gilt, z. B. ein einheitlicher Abstand für alle Überschriften (cf65).

- **Eingabe** wie beim [eigenen CSS am Block](#324-eigenes-css): Block wählen, ein Klick auf **Ganzer Block** oder einen Teil (z. B. *Links*) fügt eine leere Regel ein. `&` steht für den Block selbst, Selektoren ohne `&` suchen innerhalb des Blocks. Es gelten dieselben Regeln: erlaubt sind normale Regeln, `:hover` u. Ä. und `@media`; `@import`, `@font-face`, `@keyframes` und externe `url()` werden ignoriert. Ein Hinweis unter dem Feld zeigt, was nicht ausgegeben wird.
- **Wirkung:** Das CSS wird nur auf Seiten geladen, auf denen der Block vorkommt, und gilt auch im Editor. Einstellungen am einzelnen Block und dessen eigenes CSS haben bei gleicher Spezifität Vorrang.
- **Berechtigung:** Ändern nur mit `unfiltered_html` (auf Multisite nur Super-Admins). Ohne diese Berechtigung ist das Feld schreibgeschützt; vorhandenes CSS bleibt beim Speichern erhalten.
- Die Liste enthält alle cf65-Blöcke, auch Unterblöcke wie *Accordion-Eintrag* oder *Carousel-Folie*. Blöcke mit CSS sind mit „(mit CSS)“ markiert.

### 3.30 Import und Export der Einstellungen

Unter **Einstellungen → cf65 Blocks → Import/Export** werden die Einstellungen als JSON-Datei gespeichert und auf einer anderen Website wieder eingelesen.

| Bereich | Inhalt |
|---|---|
| Farben und Typografie | globale Farbpalette und Typografie ([3.25](#325-einstellungen-globale-farben-und-typografie)) |
| Block-Stile | gespeicherte Block-Stile ([3.26](#326-block-stile-und-stile-kopieren)) |
| Eigene Icons | hochgeladene SVG-Icons ([3.27](#327-eigene-icons)) |
| Rollen | Sperren des Role Managers ([3.28](#328-rollen)) |
| Block-CSS | CSS pro Blocktyp ([3.29](#329-block-css)) |
| Allgemein | Schalter im Tab *Allgemein* (ohne Debug-Modus) |

- **Export:** Bereiche ankreuzen, **Datei herunterladen**. Exportiert wird der gespeicherte Stand.
- **Import:** **Datei wählen …**, dann die gewünschten Bereiche ankreuzen und **Importieren und ersetzen**. Jeder gewählte Bereich wird **vollständig ersetzt**, nicht ergänzt. Nicht gewählte Bereiche bleiben unverändert. Ungespeicherte Änderungen auf der Seite müssen vorher gespeichert werden.
- **Prüfung:** Alles wird beim Import neu geprüft wie bei einer Eingabe auf der Seite. Icons werden wie hochgeladene SVG-Dateien eingelesen; Block-Stile gelten nur für vorhandene cf65-Blöcke, Rollensperren nur für Rollen, die es auf der Website gibt. Ungültiges entfällt, die Meldung nach dem Import nennt übersprungene Icons. Block-CSS wird nur mit `unfiltered_html` übernommen.
- Namen von Icons und IDs von Block-Stilen bleiben erhalten. Wurden Inhalte mit diesen Icons und Stilen ebenfalls übertragen, funktionieren sie auf der neuen Website.
- Dateien aus einer neueren Plugin-Version werden abgelehnt.

**Per WP-CLI** (ohne Rückfrage mit `--yes`; Block-CSS wird hier immer übernommen):

```sh
wp cf65 settings export cf65-einstellungen.json
wp cf65 settings export --areas=global,styles > design.json
wp cf65 settings import cf65-einstellungen.json --yes
wp cf65 settings import design.json --areas=global
```

Bereiche: `global`, `styles`, `icons`, `roles`, `blockCss`, `options`. Ohne `--areas` alle (beim Import: alle, die in der Datei vorkommen). `-` als Datei liest von der Standardeingabe bzw. schreibt auf die Standardausgabe.

### 3.31 Font Awesome

Icons von Font Awesome lassen sich direkt in der Icon-Auswahl suchen, wenn die Website mit einem Font-Awesome-Konto verbunden ist.

**Verbinden** (Administratoren): Unter **Einstellungen → cf65 Blocks → Icons** im Abschnitt *Font Awesome* den **API-Token** des Kontos eingeben (fontawesome.com → Konto → API-Tokens) und **Verbinden** wählen. Der Token wird bei Font Awesome geprüft und bleibt danach auf dem Server; er wird nie wieder angezeigt und nicht exportiert. **Verbindung trennen** löscht ihn.

- Ein *Kit-Token* reicht nicht, es braucht einen API-Token.
- Für SVG-Daten braucht der Token den Scope `svg_icons_free` (nur Free-Icons) oder `svg_icons_pro` (Free und Pro). Font Awesome schaltet diese Scopes auf Anfrage frei; ohne einen davon lehnt die Seite den Token ab. Der Status zeigt, ob Pro-Icons verfügbar sind.

**Im Editor** erscheint in der Icon-Auswahl der Reiter **Font Awesome** (für alle, die Beiträge bearbeiten dürfen). Englischen Suchbegriff eingeben (mindestens 2 Zeichen), **Stil** wählen (Solid, Regular, Light, Thin, Duotone, Sharp …, Marken) und ein Icon anklicken.

- Das gewählte Icon wird als **eigenes Icon** gespeichert (Name `custom-fa-<präfix>-<name>`, z. B. `custom-fa-fal-house`) und steht danach auch im Reiter *Eigene* und unter *Einstellungen → Icons*. Es zählt zur Höchstzahl von 200 eigenen Icons.
- Auf der Website wird nichts von Font Awesome geladen: kein Skript, keine Schrift, keine Verbindung. Ausgegeben wird das gespeicherte SVG wie bei allen Icons.
- Ein gespeichertes Icon bleibt erhalten, auch wenn die Verbindung getrennt oder das Abo beendet wird. Die Lizenzbedingungen von Font Awesome gelten weiter.
- Duotone-Icons sind einfarbig mit halb transparenter zweiter Ebene.
- Stile, die das Abo nicht umfasst, liefern keine Treffer.

### 3.32 Vorlagen (Patterns)

Fertige Abschnitte aus cf65-Blöcken liegen im Block-Inserter unter **Vorlagen → cf65 Blocks**. Ein Klick fügt den Abschnitt ein; danach lässt sich alles wie gewohnt bearbeiten.

| Vorlage | Inhalt |
|---|---|
| Beispielseite mit allen Blöcken | ganze Seite mit jedem Block, nach Themen geordnet; am besten in einen neuen Entwurf einfügen |
| Hero mit Überschrift und Button | Einstieg über die ganze Breite (dunkler Hintergrund) |
| Leistungen mit Icons | drei Icon-Boxen |
| Merkmal mit Liste | Text, Aufzählung und Button neben einem grossen Icon |
| Handlungsaufforderung | dunkle Box mit Text und Button in einer Zeile |
| Team | drei Teammitglieder (Foto im Editor wählen) |
| Preise | drei Preisboxen, die mittlere hervorgehoben |
| Häufige Fragen | Akkordeon mit vier Einträgen |
| Kundenstimmen | drei Zitate |
| Zahlen und Fakten | vier hochzählende Kennzahlen |
| Ablauf in Schritten | Zeitstrahl mit vier Schritten |
| Kontakt | Einleitung mit Social-Links, daneben Telefon, E-Mail, Adresse, Öffnungszeiten |
| Neueste Beiträge | die drei neuesten Beiträge als Karten |

- Die Vorlagen enthalten keine Bilder (Ausnahme: die Beispielseite; ihre Bilder gehören zum Plugin und verschwinden mit ihm). Bei *Team* und *Kundenstimmen* zeigt der Editor einen Platzhalter für das Foto; ohne Foto erscheint auf der Website nichts.
- Links zeigen auf `#` und müssen angepasst werden.
- **Farben:** Dunkle Flächen und Schrift darauf nutzen `--cf65-contrast` und `--cf65-base`, getönte Flächen ein leichtes Grau. Die beiden Variablen folgen dem Theme: zuerst die Theme-Farben *Basis*/*Kontrast* (`--wp--preset--color--base`/`contrast`, z. B. Twenty Twenty-Five), sonst die Palette von **Blocksy** (Farbe 8 hell, Farbe 4 dunkel), sonst Weiss und Dunkelgrau. Überschriften auf dunklen Flächen haben ihre Farbe ausdrücklich gesetzt, weil manche Themes (z. B. Blocksy) Überschriften fest einfärben.
- **Breite:** Viele Abschnitte sind auf *Weite Breite* gestellt. **Spalten**, **Feature-Raster**, **Feature** und **Call to Action** lassen sich dafür jetzt wie der Hero über die Werkzeugleiste auf weite oder volle Breite stellen.
- Wer eine Vorlage zweimal einfügt, erhält automatisch neue Block-IDs; die Stile bleiben getrennt.
- Die Beispieltexte folgen der Sprache der Website (*Einstellungen → Allgemein → Sprache der Website*): Englisch für *English (United States)*, sonst Deutsch.

### 3.33 Sprachen

Die Oberfläche des Plugins ist auf Deutsch geschrieben (Schweizer Schreibweise mit «ss»). Mitgeliefert wird eine **englische Übersetzung** (`en_US`) für alles, was das Plugin anzeigt: Blocknamen und -beschreibungen, Seitenleiste, Einstellungsseite, Texte auf der Website (z. B. „Karte laden“, „Weiterlesen“) und die Vorlagen.

- Massgebend ist die Sprache des Benutzerprofils (Editor, Einstellungen) bzw. der Website (Ausgabe, Vorlagen).
- Deutsche Websites (Deutschland, Schweiz, Österreich) zeigen die Originaltexte; eine eigene `de_DE`-Fassung mit „ß“ gibt es bewusst nicht.
- Für andere Sprachen erscheinen die deutschen Texte.
- Gespeicherte Texte ändern sich beim Sprachwechsel nicht. Einzige Ausnahme: Der Standard-Linktext der Landkarte („Auf OpenStreetMap öffnen“) wird bei der Ausgabe übersetzt, solange kein eigener Linktext gesetzt ist.

### 3.34 Blöcke von Stackable und Greenshift umwandeln

Ersetzt die Blöcke von Stackable und Greenshift eines Inhalts durch cf65-Blöcke, z. B. bei einer Blocksy-Starter-Site. Die beiden Plugins dürfen dabei aktiv oder schon deaktiviert sein.

1. **Vorher eine Sicherung** der Website anlegen.
2. Seite, Beitrag oder Content Block im Editor öffnen.
3. **Optionen** (⋮ oben rechts) → **In cf65-Blöcke umwandeln** (ab WordPress 7.2 im Untermenü **Panels**, deutsch **Bedienfelder**). Der Dialog zeigt die Anzahl Blöcke und was danach zu prüfen ist.
4. **Umwandeln**, Ergebnis kontrollieren, **speichern**. Bis zum Speichern stellt *Rückgängig* den alten Inhalt wieder her, danach die Revisionen.

So wird nur der geöffnete Inhalt umgewandelt. Stackable oder Greenshift erst entfernen, wenn alle Inhalte umgewandelt sind.

**Alle Inhalte auf einmal** (nur Administratoren): *Einstellungen → cf65 Blocks → Umwandeln*

1. Die Liste zeigt jeden Inhalt mit Blöcken von Stackable oder Greenshift, auch Entwürfe, Vorlagen und Content Blocks. *Danach prüfen* nennt, was sich nicht ganz übertragen lässt.
2. Inhalte abwählen, die noch warten sollen, einzeln oder eine ganze Art (z. B. alle Seiten) über das Kästchen der Gruppe. *Nur leere Blöcke* kennzeichnet Überreste ohne sichtbaren Inhalt, etwa in Post-Typen, die nur aus Feldern bestehen; sie sind nicht vorausgewählt. Empfohlen: zuerst eine oder zwei Seiten umwandeln und ansehen, dann den Rest.
3. Sicherung der Website bestätigen und **… Inhalte umwandeln** klicken. Die Seite offen lassen, bis alle fertig sind.

- Die Änderung ist **sofort auf der Website sichtbar**, anders als im Editor ohne Zwischenschritt zum Prüfen.
- **Zurücksetzen** stellt den Stand vor der Umwandlung wieder her, einzeln pro Inhalt. Wurde der Inhalt seither bearbeitet, fragt das Plugin nach, weil diese Änderungen verloren gehen. Zusätzlich legt WordPress eine Revision an.
- Inhalte, die gerade jemand bearbeitet, werden übersprungen und mit einer Meldung angezeigt.
- **Widgets** gehören nicht zu den Inhalten; enthalten sie solche Blöcke, weist die Seite darauf hin.

| Stackable | cf65 |
|---|---|
| Columns, Column | Spalten, Spalte |
| Heading, Text, Subtitle | Überschrift, Text, Untertitel (Heading als `p` wird Text) |
| Button, Icon Button, Button Group | Button, Icon-Button, Button-Gruppe |
| Image, Icon, Icon Label, Icon List, Spacer | Bild, Icon, Icon mit Text, Icon-Liste, Abstandhalter |
| Hero, Card, Call to Action | Hero, Karte, Call to Action |
| Feature, Feature Grid | Spalten |
| Icon Box, Pricing Box | Icon-Box, Preis-Box |
| Price | Preis, wenn er aus drei Texten besteht (Währung, Betrag, Rappen oder Zeitraum) |
| Team Member, Testimonial | Karte |
| Accordion | Accordion; aufeinander folgende mit gleicher Gestaltung werden zu einem Block |
| Tabs | Tabs; Reiter mit Icon verlieren das Icon |
| Timeline | Zeitleiste, das Datum steht über dem Inhalt |
| Notification, Divider | Hinweis, Trennlinie |
| Progress Bar, Progress Circle | Fortschrittsbalken, Fortschrittskreis; mit dynamischem Wert unverändert |
| Blockquote | Spalten mit Icon und Text nebeneinander, bei anderem Aufbau Karte |
| Table of Contents | Inhaltsverzeichnis; die Einträge kommen aus den Überschriften, umbenannte oder ausgeblendete Einträge nennt der Dialog |
| Countdown | Countdown, in der Zeitzone der Website; wiederkehrende bleiben unverändert |
| Map | Karte von OpenStreetMap, wenn Koordinaten gespeichert sind; nur mit Adresse unverändert |
| Count Up, Video Popup | Count Up, Video Popup |
| Carousel, Horizontal Scroller | Carousel, Horizontal Scroller |
| Expand | Mehr anzeigen mit Kurztext |
| Image Box | Bild-Box; ohne eigene Höhe zeigt sie das ganze Bild |
| Number Box | Zahlen-Box mit Form |
| Separator | Trenner mit der ähnlichsten Form; weitere Lagen entfallen |
| Posts | Beiträge als Karte oder Liste |

| Greenshift | cf65 |
|---|---|
| Row, Column | Spalten, Spalte; der Abstand ist in die Breiten eingerechnet |
| Container | Spalten mit einer Spalte |
| Heading, Text | Überschrift, Text |
| Button, Image | Button, Bild |
| Icon Box | Icon; sehr aufwendige Zeichnungen werden zum Bild aus der Mediathek, ihre Farbe lässt sich dort nicht ändern |
| Icon List | Icon-Liste |
| Counter | Count Up, mit Beschriftung in einer Spalte |
| Video | Video Popup |
| Progress Bar, Accordion | Fortschrittsbalken, Accordion |
| Shape Divider (gerade Linie) | Trenner |
| Map | Karte von OpenStreetMap, wenn Koordinaten gespeichert sind |

- **Übrige Blöcke** (andere Blöcke von Stackable und Greenshift, Shortcodes, Blöcke anderer Plugins) bleiben unverändert, auch innerhalb von Spalten.
- **Werte ohne cf65-Einstellung**, z. B. Verläufe mit eigenen Haltepunkten, stehen danach unter *Erweitert → Eigenes CSS*. Das braucht beim Speichern die Berechtigung `unfiltered_html`; der Dialog warnt, wenn sie fehlt.
- **Icons** werden als eigene Icons gespeichert (Name `custom-stackable-…` oder `custom-greenshift-…`), gleiche Icons nur einmal. Neue Icons speichern dürfen nur Administratoren. Sie zählen zur Höchstzahl von 200.
- **Theme Blocksy:** Grössen von Titeln und Buttons, die Stackable und Greenshift vom Theme übernehmen, werden beim Umwandeln eingetragen. Deshalb mit dem Theme umwandeln, mit dem die Seite gestaltet ist.
- **Farben des Themes** bleiben verknüpft. Design-Vorgaben der beiden Plugins werden durch ihren Wert ersetzt.
- **Links** von Spalten, Bildern und Icons stehen danach unter *Layout → Link*. Spalten erhalten als Beschriftung für Screenreader die erste Überschrift, sonst den ersten Text.
- **Hover der Box:** Farben, Deckkraft und Verschiebungen, die in Stackable auf die übergeordnete Box reagieren, tun das auch danach (*Erweitert → Hover*). Ein Block hat dann nur noch diesen einen Hover; ein zusätzlicher eigener entfällt und wird gemeldet.
- **Schriftarten** ausser den Standardschriften lädt Stackable selbst. Sie werden nicht übernommen; die Schrift im Theme einstellen.
- **Nicht übernommen** wird der weiche Übergang des Bildes im Card-Design *Faded*. Icon-Listen mit verschachtelten Listen und anders aufgebaute Preise bleiben unverändert. Der Dialog meldet alles davon.

## 4. Erlaubte Werte

Das Plugin prüft alle Stilwerte im Editor und **beim Speichern nochmals auf dem Server**, auch bei Inhalten über REST-API oder Import. Ungültige Werte werden verworfen, es entsteht dann kein CSS dafür.

| Art | Erlaubt | Beispiele |
|---|---|---|
| Farbe | Hex (3/4/6/8 Stellen), `rgb()`/`rgba()`, `hsl()`/`hsla()`, `transparent`, `currentcolor`, CSS-Variable | `#0a7`, `rgba(0,0,0,.5)`, `var(--wp--preset--color--primary)` |
| Länge | Zahl mit `px`, `em`, `rem`, `%`, `vw`, `vh`; `0`; CSS-Variable | `1.5rem`, `-10px`, `var(--abstand-gross)` |
| Winkel | Zahl mit `deg` oder `turn`; `0`; CSS-Variable | `15deg`, `-0.25turn` |
| Zahl | Zahl ohne Einheit (Punkt als Dezimaltrennzeichen); CSS-Variable | `1.1`, `.9` |
| Bewegungseffekte | nur bekannte Felder; Zahlen werden auf ihren Bereich begrenzt (z. B. Dauer 100–5000 ms) | – |
| Formen am Rand | Ränder `top`/`bottom`, je höchstens 3 Lagen; Form aus der Liste, Farbe und Höhe wie oben, Deckkraft 0–1 | – |
| Rahmen-Animation | nur bekannte Felder; Farben wie oben, Zahlen werden auf ihren Bereich begrenzt | – |
| Schriftstärke, Deckkraft der Farbschicht | nur die Werte aus der Auswahl (100–900 bzw. 0.1–1) | `600`, `0.5` |
| Ausblenden | nur `desktop`, `tablet`, `mobile` | `["mobile"]` |
| Bildform, Blob | nur Namen aus der mitgelieferten Liste | `blob-03` |
| Farbverlauf | beide Farben wie oben, Winkel 0–360 (ganzzahlig gerundet) | `{"from":"#f00","to":"#00f","angle":90}` |
| Link-URL | `http`, `https`, `mailto`, `tel`, relativ; max. 2048 Zeichen | `https://example.com`, `mailto:info@example.com` |
| Bild-URL | `http`, `https`, relativ | `/wp-content/uploads/bild.jpg` |
| Hintergrundbild | wie Bild-URL, zusätzlich ohne runde Klammern; als Objekt `{ url, id? }` gespeichert | `{"url":"/wp-content/uploads/hero.jpg","id":12}` |
| Schatten, Rahmenstil, Hintergrund-Grösse/-Position/-Wiederholung | nur die Werte aus der Auswahl | `solid`, `cover`, `center center` |

Werte sind auf 80 Zeichen begrenzt (URLs: 2048). Leerzeichen am Anfang oder Ende, Anführungszeichen und spitze Klammern machen einen Wert ungültig. CSS-Variablen bestehen aus Kleinbuchstaben, Ziffern und Bindestrichen.

## 5. Update-Sicherheit und Reparatur

cf65-Blöcke sind so gebaut, dass Plugin-Updates keine Meldung „Dieser Block enthält unerwartete oder ungültige Inhalte“ auslösen:

- Alle Einstellungen und Inhalte stehen im Block-Kommentar, nicht nur im HTML.
- Ändert sich das HTML eines Blocks in einer neuen Version, erkennt das Plugin die alte Fassung und übernimmt sie.
- Ist ein cf65-Block trotzdem ungültig, etwa weil das HTML von Hand bearbeitet wurde, baut der Editor ihn beim Öffnen **automatisch und ohne Datenverlust neu auf**. Es erscheint der Hinweis *„… cf65-Block wurde automatisch repariert. Bitte speichern, um die Reparatur zu übernehmen.“* Erst das Speichern schreibt die Reparatur in den Beitrag.
- Blöcke anderer Plugins oder von WordPress selbst werden nie automatisch verändert.

Die automatische Reparatur lässt sich unter *Einstellungen → cf65 Blocks → Allgemein* oder per Filter abschalten (siehe [Kapitel 7](#7-für-entwickler-hooks-und-gespeicherte-daten)).

## 6. Debug-Modus und Benchmark

Der Debug-Modus misst, wie viel Zeit die cf65-Blöcke beim Ausgeben einer Seite brauchen.

**Einschalten**, eine der beiden Varianten:

```php
// wp-config.php
define( 'CF65_BLOCKS_DEBUG', true );
```

oder die Option `cf65_blocks_debug` auf `1` setzen (z. B. `wp option update cf65_blocks_debug 1`). Am einfachsten geht es unter *Einstellungen → cf65 Blocks → Allgemein*.

Die Messwerte sehen nur Benutzer mit der Berechtigung `manage_options` (Administratoren). Andere Besucher merken nichts.

| Wo | Was |
|---|---|
| Admin-Bar → **cf65 Performance** | Anzahl Blöcke, Zeit für Ausgabe und CSS, geprüfte und ausgeblendete Blöcke (Bedingungen), DB-Queries, Speicher, langsamste Blöcke |
| Browser-DevTools → Netzwerk → Timing | `Server-Timing`-Header `cf65-render`, `cf65-css`, `cf65-conditions`, `cf65-queries` |
| Browser-DevTools → Performance (im Editor) | Messpunkt `cf65-css` pro CSS-Neuberechnung |

**Benchmark** eines Beitrags per WP-CLI, der Beitrag wird mehrfach gerendert:

```sh
wp cf65 bench <post-id> --runs=20
wp cf65 bench <post-id> --runs=20 --format=json
```

In der lokalen Entwicklungsumgebung mit `npx wp-env run cli` voranstellen.

## 7. Für Entwickler: Hooks und gespeicherte Daten

### Filter und Actions

| Hook | Art | Zweck |
|---|---|---|
| `cf65_blocks/auto_recovery` | Filter (`bool`, Standard `true`) | Automatische Reparatur im Editor ein/aus |
| `cf65_blocks/debug_enabled` | Filter (`bool`) | Debug-Modus unabhängig von Konstante/Option erzwingen oder abschalten |
| `cf65_blocks/loaded` | Action | Plugin ist vollständig geladen |
| `cf65_blocks/dynamic/sources` | Filter (`list<SourceInterface>`) | Eigene Quellen für dynamische Werte registrieren |
| `cf65_blocks/dynamic/providers` | Filter (`list<ProviderInterface>`) | Eigene Provider (Feldquellen) registrieren |
| `cf65_blocks/dynamic/allow_field` | Filter (`bool`, Feld, Objekt, Bindung) | Einzelne Felder von der Ausgabe ausschliessen (gilt auch für Feldvergleiche der bedingten Anzeige) |
| `cf65_blocks/conditions/register` | Action (`ConditionRegistry`) | Eigene Bedingungen registrieren |
| `cf65_blocks/conditions/core_blocks` | Filter (`bool`, Standard `true`) | Bedingte Anzeige auch für WordPress-Blöcke und Blöcke anderer Plugins |
| `cf65_blocks/patterns` | Filter (`list<string>`, Slugs) | Mitgelieferte Vorlagen einschränken; leeres Array schaltet alle ab |

Beispiel:

```php
add_filter( 'cf65_blocks/auto_recovery', '__return_false' );
```

### Icons

- **Set:** `includes/Icons/icons.json`, erzeugt mit `npm run icons` (`bin/icons.mjs`) aus `lucide-static`, `simple-icons` und – für Marken, die Simple Icons nicht führt – `@fortawesome/free-brands-svg-icons`. Die Auswahl steht im Skript (`GENERAL`, `BRANDS`, `FA_BRANDS`); Font-Awesome-Icons haben eine eigene viewBox (Schlüssel `v`); Lizenzen in `includes/Icons/LICENSES.md`. Die Markenfarben für die Social Buttons erzeugt das Skript als `src/blocks/social-buttons/_brands.scss`.
- **Speichern:** nur der Platzhalter `<span class="cf65-icon-slot" data-cf65-icon="star" aria-hidden="true"></span>` (mit Beschriftung `role="img" aria-label="…"`). SVG wird nie gespeichert, weil kses `<svg>` bei Benutzern ohne `unfiltered_html` entfernt.
- **Ausgabe:** `Icons\IconRenderer` (`render_block`) setzt das SVG in leere Platzhalter ein. `Icons\IconLibrary` baut es aus einer Whitelist von Elementen (`path`, `circle`, `rect` …) und Attributen und escaped jeden Wert. Unbekannte Namen bleiben leer.
- **Eigene Icons:** Option `cf65_blocks_icons`, Namen mit Präfix `custom-`, REST `cf65-blocks/v1/icons` (POST, DELETE; nur `manage_options`). `Icons\SvgImporter` übernimmt aus der hochgeladenen Datei nur Formen und geprüfte Werte; die Datei selbst wird weder gespeichert noch ausgegeben. `slotProps` schreibt `custom-…` auch für gelöschte Icons, damit Blöcke gültig bleiben.
- **Role Manager:** Option `cf65_blocks_roles` speichert Sperrlisten pro Rolle (`{ "author": { "blocks": [...], "panels": [...] } }`), damit Neues automatisch erlaubt ist. `Settings\RoleManager` setzt für gesperrte Blöcke `supports.inserter = false` (`register_block_type_args`) und gibt die ausgeblendeten Panels als `hiddenPanels` an den Editor; `src/editor/roles.js` (`isPanelHidden`) blendet sie aus. Panel-Schlüssel: `dynamic`, `conditions`, `motion`, `transform`, `shapes`, `customCss`, `blockStyles`. Server-Prüfungen bleiben unverändert.
- **Block-CSS:** Option `cf65_blocks_block_css` (Blockname → Text). `Settings\BlockCss` wandelt mit `CustomCss::scope_to()` um (Scope `.wp-block-cf65-<name>`, JS-Spiegel `convertScopedCss()`); `StyleRenderer` gibt es beim ersten Block des Typs vor dessen Instanz-CSS aus, im Editor lädt `enqueue_block_assets` alle Typen. Speichern über `cf65-blocks/v1/settings` nur mit `unfiltered_html`.
- **Import/Export:** `Settings\SettingsTransfer` (Format `cf65-blocks-settings`, Version 1, Bereiche `areas`). REST `cf65-blocks/v1/settings/export` (GET, `areas[]`) und `/settings/import` (POST, `file`, `areas`), beide nur `manage_options`; WP-CLI `Cli\SettingsCommand`. Icons werden als SVG exportiert und beim Import mit `SvgImporter` neu eingelesen, Block-Stile mit `AttributeGuard` geprüft.
- **Font Awesome:** `Icons\FontAwesome` spricht die GraphQL-API (`https://api.fontawesome.com`, Version `7.x`) nur vom Server an: API-Token → `/token` → Zugriffstoken (Transient). Suche `searchPaginated` mit `svgs(filter: { familyStyles: [{ family, style }] })`, Familie und Stil nur aus festen Listen. Treffer werden als SVG zusammengesetzt und mit `SvgImporter` eingelesen; `CustomIcons::add()` speichert sie. REST `cf65-blocks/v1/fontawesome/search` (GET) und `/fontawesome/icons` (POST) mit `edit_posts`, `/fontawesome/connect` (POST) mit `manage_options`. Editor: `cf65BlocksConfig.fontAwesome`, Reiter in `src/icons/icon-picker.js`.
- **Ersatz-Icon:** Platzhalter ohne `data-cf65-icon` füllt ein Elternblock mit `supports.cf65.iconFallback` (Attributname, z. B. `"icon"` bei der Icon-Liste); gelesen aus `WP_Block::$attributes`, damit auch Standardwerte greifen. `iconFallbackOff` nennt ein Attribut, das den Ersatz mit `true` abschaltet (nummerierte Liste).
- **Grösse:** CSS-Variable `--cf65-icon-size` (Standard `1.5em`), Basis-CSS in `src/styles/_icon-slot.scss`.

Gleiches Prinzip beim **Trenner** und bei den **Formen am Rand**: Formen in `includes/Blocks/shapes.json` (geladen über `Advanced\Shapes`), eingesetzt von `Blocks\SeparatorRenderer` bzw. `Advanced\AdvancedRenderer`.

### Mitgelieferte Bibliotheken

- **Leaflet 1.9.4** (BSD-2-Clause) unter `assets/vendor/leaflet/`: unverändert aus dem npm-Paket (`leaflet.js`, `leaflet.css`, Marker-Bilder, Lizenz). Herkunft und Integritäts-Hash stehen in `README.txt`. Geladen wird es nur von der Karte, und erst nach „Karte laden“ (`src/blocks/map/view.js`); die Adressen gibt `Blocks\MapRenderer` im Interactivity-Kontext mit.

### Style-Panels und Style-Map

- **Panels** wählt ein Block in `block.json` unter `supports.cf65.panels`, z. B. `[ "margin", "padding", "border", "shadow", "backgroundColor", "backgroundImage" ]`. Die Definitionen stehen in `includes/Styles/panels.json`. PHP (`Styles\Panels::apply()` über den Filter `block_type_metadata`) und JS (`withPanels()` in `src/extensions/panels/definitions.js`) ergänzen daraus Attribute (Präfix `style…`, bestehende bleiben), Einträge in `supports.cf65.styles` und Bindungen in `supports.cf65.dynamic`. Generator, Guard, CSS-Cache, Payload-Tests und Dynamic Content gelten damit ohne weiteren Code.
- **Editor:** Die Panels erscheinen per Slot/Fill am Ende der Tabs *Layout* und *Style* (`LayoutPanels`, `StylePanels` aus `src/components/inspector-tabs.js`).
- **Automatische Panels:** Panels mit `"auto": true` (bisher `transform`, `motion` und `visibility`, Tab `advanced`) erhält jeder cf65-Block mit Attribut `uniqueId` ohne Eintrag in `block.json`; `Panels::apply()` hängt sie an `supports.cf65.panels` an.
- **Style-Map-Einträge** (`supports.cf65.styles`): `attr`, `property`, `type` (`color`, `length`, `angle`, `number`, `enum`, `image`), optional `values` (enum), `responsive`, `state: "hover"`, `selector` (Nachfahre, z. B. `" .cf65-icon"`), `hoverScope`, `deviceVar` und neu `boost` (Blockklasse dreifach, Spezifität 0,3,0).
- **Weitere Schlüssel der Style-Map:** `template` (Ausdruck um den Wert mit `%s`, z. B. `max(…, calc((100% - %s)/2))`, oder ein fester Wert), `with` (feste Deklarationen, die der Wert voraussetzt, z. B. `{ "display": "flex" }`; sie stehen in der Grundregel), `important` (nur gegen `!important` von WordPress). `selector` erlaubt zusätzlich direkte Kinder: ` > :where(:not(.klasse))` und ` > :nth-last-child(1 of :not(.klasse))`.
- **Typ `image`:** Wert `{ url, id? }`; Ausgabe `url(…)` ohne Anführungszeichen. URL wie bei Bildern geprüft, zusätzlich ohne runde Klammern; der Guard normalisiert das Objekt.
- **Dynamisches Hintergrundbild:** Bindung `dynamic.styleBackgroundImage` (`kind: image`, `style: background-image`). Der Renderer setzt `style="background-image:url(…)"` auf das erste Element des Blocks; ohne Wert bleibt das statische Bild aus dem CSS.

### Dynamic Content

- **Bindungen** stehen im Block-Attribut `dynamic`, z. B. `{"url":{"source":"current-post","provider":"core","field":"featured_image"}}`. Bindbar sind nur Attribute, die der Block in `supports.cf65.dynamic` deklariert (bisher `cf65/image` → `url`, `cf65/button` → `url`, `cf65/icon-button` → `url` und bei Blöcken mit Panel *Hintergrundbild* `styleBackgroundImage`).
- **Ausgabe:** Das gespeicherte HTML bleibt statisch. Ein `render_block`-Filter setzt die Werte per `WP_HTML_Tag_Processor` ein. Ausgegeben werden nur Felder, die der Provider selbst anbietet, und nur aus Beiträgen, die öffentlich sichtbar sind oder die der aktuelle Benutzer bearbeiten darf.
- **Inline-Platzhalter** im RichText: `<span data-cf65-source="current-post" data-cf65-provider="core" data-cf65-field="title" class="cf65-dynamic">Titel</span>`. Ersetzt wird der Inhalt nur in Blöcken mit `supports.cf65.inlineDynamic: true` (bisher `cf65/text`, `cf65/heading`, `cf65/subtitle`, `cf65/blockquote`, `cf65/button`, `cf65/icon-label`, `cf65/icon-list-item`). Das Finden übernimmt der HTML-Tokenizer von WordPress, verschachtelte Formatierung im Platzhalter eingeschlossen. Höchstens 200 Platzhalter pro Block.
- **Ausgabetypen** (`kind`): `image` (Bildfelder), `link` (URL-Felder), `text` (Text- und URL-Felder, ohne HTML, max. 10 000 Zeichen).
- **Quellen:** `current-post` (Beitrag aus dem Block-Kontext `postId`, sonst `get_the_ID()`; Feldliste im Template-Editor nach Template-Slug über `PostTypes::from_template()`, sonst alle öffentlichen Post-Typen ausser Anhängen) und `current-term` (`get_queried_object()` auf `is_category()`/`is_tag()`/`is_tax()`, sonst kein Objekt). Jede Quelle liefert mit `picker_ref( $post_type )` das Objekt für die Feldliste im Editor oder `null`, wenn sie im Kontext nicht angeboten wird (`current-term` nur bei `''`, `wp_template`, `wp_template_part`).
- **Objekte** (`ObjectRef`): Typ `post` oder `term`, ID, Post-Typ bzw. Taxonomie. Begriffe ohne ID und Taxonomie (Feldliste im Template) stehen für alle öffentlichen Taxonomien ausser `post_format`. Objektprüfung für Begriffe: Begriff existiert und `is_taxonomy_viewable()` oder `edit_term`.
- **Provider `core`:** Beitrag: `title`, `excerpt`, `date` (Text), `permalink` (URL), `featured_image` (Bild). Begriff: `name`, `description`, `count` (Text), `link` (URL).
- **Provider `meta`:** Schlüssel aus `get_registered_meta_keys( 'post'|'term', <Post-Typ/Taxonomie> )` mit `show_in_rest`, `single` und Typ `string`/`integer`/`number`; ausgeschlossen sind `is_protected_meta()`-Schlüssel. Label = `description` der Registrierung.
- **Provider `acf`:** nur wenn ACF aktiv ist. Felder aus `acf_get_field_groups( [ 'post_type' => … ] )` bzw. `[ 'taxonomy' => … ]`, gelesen mit dem Selektor `<ID>` bzw. `term_<ID>`, gebunden über den **Feldnamen**. Bilder werden als Attachment-ID gelesen (unformatiert), Textfelder formatiert (`get_field( …, true )`), Relationen und Seitenlinks über die Objektprüfung gefiltert. Ist ACF deaktiviert, bleiben Bindungen gespeichert und liefern keinen Wert.
- **Provider `pods`:** nur wenn Pods aktiv ist. Felder aus `pods_api()->load_pod( [ 'name' => <Post-Typ/Taxonomie> ] )` (nur Pods vom Typ `post_type` bzw. `taxonomy`), gebunden über den **Feldnamen**, gefiltert mit `pods_permission()`. Werte über `pods( <Post-Typ>, <ID> )`: Text mit `display()`, Rohwert (`raw`) mit `field( …, null, true )`, Bilder und Beitragsrelationen mit `output => ids`; Relationen über die Objektprüfung gefiltert. Alle Pods-Aufrufe liegen in `PodsGateway`.
- **REST** (nur mit `edit_posts`): `GET /wp-json/cf65-blocks/v1/dynamic/fields?kind=image|link|text&postType=…` liefert die Feldgruppen je Quelle und Provider (`source`, `sourceLabel`, `id`, `label`, `fields`); im Template-Editor schickt der Editor zusätzlich `template=<slug>`, `POST /wp-json/cf65-blocks/v1/dynamic/preview` mit `{ kind, postId, postType, bindings }` die aufgelösten Werte. Die Vorschau unterliegt derselben Objektprüfung wie das Frontend.

### Posts-Block

- **Ausgabe:** `Posts\PostsRenderer` (Render-Callback über `block_type_metadata_settings`, `skip_inner_blocks`). Die Abfrage baut `Posts\QueryBuilder` aus den Attributen. Sie enthält immer `post_status=publish` und `has_password=false`. Post-Typen sind öffentlich und haben `show_in_rest` (ohne Anhänge), Taxonomien müssen zum Typ gehören. Obergrenzen: 50 pro Seite, Offset 100, 1000 Seiten, 50 IDs pro Liste. Ohne Seitenzahlen gilt `no_found_rows`.
- **Meta-Sortierung:** nur Schlüssel aus `Posts\SortFields` (Provider `acf`, `pods`, `meta` des Post-Typs, Name `^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$`, also keine geschützten `_`-Schlüssel). Benannte Meta-Klausel `cf65_sort` mit `EXISTS` oder `NOT EXISTS`, damit Beiträge ohne Wert nicht wegfallen. Zweitsortierung Datum absteigend.
- **Feste Layouts:** `Posts\ItemRenderer`, Markup `<ul class="cf65-posts__grid" role="list"><li class="cf65-posts__item"><article class="cf65-posts__card">…`.
- **Item-Template:** Die Innenblöcke werden pro Beitrag mit Kontext `postId`/`postType` gerendert (wie `core/post-template`, inklusive globalem `$post`). Verschachtelung höchstens 2 Ebenen.
- **Archiv-Abfrage** (`inheritQuery: true`): `Posts\ArchiveQuery::main()` liefert `$wp_the_query`, wenn die Anfrage kein REST-Aufruf ist und `is_archive()`, `is_home()` oder `is_search()` gilt (nicht `is_singular()`). Ausgegeben werden davon nur veröffentlichte Beiträge ohne Passwort; Seitenzahlen über `get_pagenum_link()` (höchstens 1000 Seiten). Sonst baut `QueryBuilder` die Abfrage nur aus `postType`, `perPage`, `pagination` und `excludeCurrent` (`QueryBuilder::without_filters()`).
- **Seitenzahlen:** `Posts\Pagination`, Parameter `cf65-page-<uniqueId>` (Wert `^[1-9][0-9]{0,3}$`, sonst Seite 1). Die aktuelle Seite ist `<a aria-current="page">` ohne `href`.
- **REST** (nur mit `edit_posts`, nur für den Editor): `GET /wp-json/cf65-blocks/v1/posts/sort-fields?postType=…` liefert `[{ name, label }]`, `POST /wp-json/cf65-blocks/v1/posts/preview` mit `{ attributes, postId }` die IDs der ersten Seite (`[{ id, type }]`). Eine öffentliche Route gibt es nicht.
- **Editor:** Karte und Liste über `ServerSideRender` (POST), Item-Template über `BlockContextProvider` und `__experimentalUseBlockPreview` (wie `core/post-template`).

### Bedingte Anzeige

- **Attribut** `cf65Conditions` an jedem Block (cf65 und, abschaltbar, alle übrigen), registriert über `register_block_type_args` und im Editor über `blocks.registerBlockType`:

  ```json
  { "mode": "show", "relation": "all", "rules": [ { "type": "role", "roles": [ "editor" ] } ] }
  ```

  Regeltypen und Felder: `login` (`state`: `in`/`out`), `role` (`roles`), `user` (`users`), `date` (`from`/`to`, `JJJJ-MM-TTTHH:MM`), `weekday` (`days`, 1 = Montag … 7 = Sonntag), `time` (`from`/`to`, `HH:MM`), `postType` (`postTypes`), `postId` (`ids`), `term` (`taxonomy`, `terms`), `author` (`authors`), `template` (`templates`), `field` (`field` = Bindung wie bei Dynamic Content, `operator`, `value`), `custom` (`id`). Höchstens 20 Regeln und 100 Einträge pro Liste.
- **Auswertung** (`Conditions\Evaluator`) auf `pre_render_block`: Ein ausgeblendeter Block wird gar nicht gerendert. Feldwerte liest der Dynamic-Content-Resolver mit Option `raw: true` (Objektprüfung und `allow_field` gelten). Nicht auswertbare Regeln blenden aus.
- **Guard:** Der AttributeGuard bereinigt `cf65Conditions` an allen Blöcken beim Speichern (`Conditions\Rules::sanitize()`): ungültige Regeln bekannter Typen fallen weg, unbekannte Typen bleiben als `{ "type": … }` erhalten (Downgrade-Sicherheit, blenden aber aus).
- **Eigene Bedingung** registrieren:

  ```php
  add_action( 'cf65_blocks/conditions/register', function ( $conditions ) {
      $conditions->register(
          'theme/mitglied',                       // a–z, 0–9, _ - /
          __( 'Mitglied mit aktivem Abo', 'theme' ),
          fn ( array $context ): bool => theme_has_active_subscription() // $context['postId']
      );
  } );
  ```

  Der Callback muss `true` zurückgeben, damit die Regel zutrifft. Eine Ausnahme im Callback blendet den Block aus (mit `WP_DEBUG` im Log). Aus dem Editor wird nie PHP ausgeführt.
- **Debug:** Kennzahlen `conditions` (Prüfungen, Zeit) und `conditions_hidden`.

### Transform und Motion Effects

- **Transform:** Panel `transform` in `includes/Styles/panels.json`. Attribute `styleTranslateX`, `styleTranslateY`, `styleRotate`, `styleScale`, `styleSkewX`, `styleSkewY` (responsiv), `styleTransformOrigin` sowie `styleTranslateXHover`, `styleTranslateYHover`, `styleRotateHover`, `styleScaleHover`. Der CSS-Generator schreibt sie als Variablen `--cf65-tf-x`, `--cf65-tf-y`, `--cf65-tf-rotate`, `--cf65-tf-scale`, `--cf65-tf-skew-x`, `--cf65-tf-skew-y` (Hover über `:hover`). `Advanced\AdvancedRenderer` (`render_block`) ergänzt am ersten Element die Klasse `cf65-transform` (wendet die Variablen als `transform` an) und bei Hover-Werten `cf65-transform-hover` (Übergang). Die Variablen sind per `@property` nicht vererbt.
- **Motion:** Attribut `cf65Motion` (Panel `motion`), z. B.

  ```json
  { "type": "entrance", "preset": "zoom-in", "duration": 800, "delay": 200, "easing": "back", "off": [ "mobile" ] }
  { "type": "scroll", "scrollY": 120, "scrollOpacity": "in-out", "scrollScale": "in", "scrollScaleValue": 0.8 }
  ```

  Felder Einblenden: `preset` (`fade`, `from-bottom`, `from-top`, `from-left`, `from-right`, `zoom-in`, `zoom-out`, `rotate`, `custom`), bei `custom` `x`, `y` (Länge), `scale` (0–3), `rotate` (−360–360), `opacity` (0–1); `duration` und `delay` (ms), `easing` (`ease-out`, `ease`, `ease-in`, `ease-in-out`, `linear`, `back`). Felder Scrollen: `scrollX`, `scrollY` (px, ±500), `scrollRotate` (Grad, ±360), `scrollOpacity`, `scrollScale`, `scrollBlur` (`in`, `out`, `in-out`), `scrollScaleValue` (0.1–3), `scrollBlurValue` (1–50 px). `off`: Liste aus `desktop`, `tablet`, `mobile`.
- **Prüfung und Ausgabe:** `Advanced\Motion::sanitize()` (Guard beim Speichern) und `Motion::output()` (Klassen `cf65-motion-in` bzw. `cf65-motion-scroll`, `cf65-motion-off-<gerät>`, Variablen `--cf65-m-*` bzw. `--cf65-s-*` im `style`-Attribut); Spiegel in `src/advanced/motion.js`, gemeinsame Fälle in `tests/fixtures/motion/cases.json`.
- **Assets:** `build/advanced/index.css` (Handle `cf65-blocks-advanced`) bei Transform oder Motion, `build/advanced/motion.js` (Handle `cf65-blocks-motion`, `defer`, ohne Abhängigkeiten) nur bei Motion. Einblenden: IntersectionObserver setzt `is-cf65-in`. Scrollen: CSS `animation-timeline: view()`, sonst setzt das Skript `--cf65-p` (0–1) und die Klasse `cf65-motion-js`. Alles Bewegte steht in `@media (scripting: enabled) and (prefers-reduced-motion: no-preference)`. Messpunkt `cf65-motion` per `performance.measure`.

### Shape Divider, Rahmen-Animation, Blob-Masken und Icon-Verläufe

- **Formen:** `Advanced\Shapes` lädt `includes/Blocks/shapes.json` (Divider/Trenner, viewBox `0 0 1000 100`) und `includes/Advanced/blobs.json` (Blobs, viewBox `0 0 200 200`); Pfade nur mit erlaubten Zeichen. Spiegel: `src/advanced/shapes.js`. Eine neue Form ist ein Eintrag in der JSON-Datei (und eine Beschriftung in `shapes.js`).
- **Divider:** Panel `dividers` (Tab Style, Attribut `cf65Dividers`), in `block.json` unter `supports.cf65.panels` gewählt. Format:

  ```json
  { "top": [ { "shape": "curve", "color": "#fff" } ],
    "bottom": [ { "shape": "waves", "color": "#0a7", "opacity": 0.5, "height": { "desktop": "120px", "mobile": "60px" }, "flipX": true, "invert": true } ] }
  ```

  `Advanced\Dividers` prüft (`sanitize()`) und baut das Markup: `<div class="cf65-dividers cf65-dividers--bottom" aria-hidden="true">` mit einem `<svg class="cf65-dividers__layer">` pro Lage (`fill`, `opacity`, Höhe als `--cf65-dv-h`, `--cf65-dv-h-t`, `--cf65-dv-h-m`), eingesetzt vor dem schliessenden Tag des Blocks; der Block erhält `cf65-has-dividers` (`position: relative`). Im Editor per Portal in das Block-Element. Gemeinsame Fälle: `tests/fixtures/advanced/dividers.json`.
- **Rahmen-Animation:** Panel `borderAnimation` (Tab Style, Attribut `cf65BorderAnimation`), in `block.json` unter `supports.cf65.panels` gewählt. Nur für Blöcke mit einem Container als äusserem Element (kein `<p>`, `<ul>`, `<details>`). Im Role Manager gehört es zu den Bewegungseffekten. Format:

  ```json
  { "type": "light", "color": "#00e5ff", "color2": "#7c3aed", "width": 2, "length": 25, "duration": 4000, "glow": 8, "reverse": true, "hover": true }
  ```

  `type`: `light`, `double`, `gradient`. `Advanced\BorderAnimation` prüft (`sanitize()`) und setzt `<span class="cf65-border-anim is-type-light" aria-hidden="true">` mit Variablen `--cf65-ba-*` vor dem schliessenden Tag ein; der Block erhält `cf65-has-border-anim` (`position: relative`). Der Verlauf dreht über `@property --cf65-ba-angle`. CSS mit `:last-child` am Block muss das Element berücksichtigen (`:has(+ .cf65-border-anim)`). Spiegel: `src/advanced/border-animation.js`, Fälle: `tests/fixtures/advanced/border-animation.json`.
- **Blob-Maske:** Panel `blob` (Attribut `styleBlob`, Blob-Name). Klasse `cf65-blob` und Variable `--cf65-blob` (`url("data:image/svg+xml,…")`) am Block; CSS-`mask-image` auf dem Bild (bei der Bild-Box auf dem ganzen Block).
- **Farbschicht und Sichtbarkeit:** Panel `overlay` mit `styleOverlayColor` (`--cf65-ov-color`) und `styleOverlayOpacity` (`"0.1"`–`"1"`, `--cf65-ov-opacity`); ist eine gültige Farbe gesetzt, ergänzt `AdvancedRenderer` die Klasse `cf65-has-overlay` (Schicht als `::before`, `z-index: -1`, Block mit `isolation: isolate`). `styleOpacity` (0–1) setzt `opacity`. `cf65Hide` ist eine Liste aus `desktop`, `tablet`, `mobile` und wird zu `cf65-hide-<gerät>` (`Advanced\Visibility`, Spiegel `src/advanced/visibility.js`).
- **Icon:** Attribute von `cf65/icon`: `shapeType` (`circle`, `square`, `rounded`, `blob`), `shapeBlob`, `iconGradient`, `shapeGradient` (`{ from, to, angle? }`). `Advanced\IconStyle::output()` liefert die Klassen `cf65-icon--shape-<form>`, `has-icon-gradient`, `has-shape-gradient` und die Variablen `--cf65-icon-paint` (`url(#cf65-ig-<uniqueId>)`), `--cf65-blob`, `--cf65-shape-bg` (`linear-gradient(…)`). Der Icon-Verlauf ist ein SVG-`linearGradient` (`userSpaceOnUse`, Endpunkte in Prozent wie bei CSS-Winkeln), den der Renderer als unsichtbares `<svg class="cf65-icon-defs">` nach dem öffnenden Tag einsetzt; er färbt `fill` bzw. `stroke` der Icons mit `currentColor`. Spiegel: `src/advanced/icon-style.js`, Fälle: `tests/fixtures/advanced/icon-style.json`.
- **Assets:** dasselbe Stylesheet `build/advanced/index.css`, nur auf Seiten mit einer dieser Optionen; kein Skript.

### Eigenes CSS

- **Attribut:** `customCss` (Text), automatisches Panel `customCss` in `panels.json`. Gespeichert wird die Eingabe, geprüft wird bei jeder Ausgabe: `Advanced\CustomCss::scope()` zerlegt den Text, lässt nur ausdrücklich Erlaubtes durch und setzt jede Regel neu zusammen, begrenzt auf `.cf65-<id>`. `StyleRenderer::css_for()` hängt das Ergebnis an das Block-CSS an (damit auch im CSS-Cache).
- **Spiegel:** `src/advanced/custom-css.js` (Vorschau und Hinweise), gemeinsame Fälle: `tests/fixtures/advanced/custom-css.json`.
- **Selektorliste:** `supports.cf65.selectors` in `block.json`, Beschriftung → Selektor, z. B. `{ "Titel": ".cf65-heading" }`. *Ganzer Block* (`&`) ist immer dabei.
- **Rechte:** `capabilities` im Panel → `supports.cf65.capabilities`. Ohne Berechtigung setzt `CapabilityGuard` den Wert aus dem gespeicherten Beitrag ein (gleicher Blockname und gleiche `uniqueId`; bei Revisionen aus dem zugehörigen Beitrag).

### Vorlagen (Patterns)

Das Markup liegt in `patterns/<slug>.html` und wird aus `src/patterns/definitions.js` mit den `save()`-Funktionen der Blöcke erzeugt: nach einer Änderung an den Definitionen oder an einem `save()` `npm run patterns` ausführen. Der Test `src/patterns/test/patterns.test.js` schlägt fehl, wenn eine Datei veraltet oder ein Block ungültig ist. `includes/Patterns/Patterns.php` registriert die Vorlagen (Name `cf65-blocks/<slug>`, Kategorie `cf65-blocks`) mit übersetzbaren Titeln; liegt `patterns/<locale>/<slug>.html` vor, wird diese Datei für die Sprache der Website verwendet. Die übersetzten Fassungen entstehen ebenfalls mit `npm run patterns`, aus den Wörterbüchern in `src/patterns/translations/<locale>.js` (Schlüssel = deutscher Text); fehlt eine Übersetzung, schlägt der Test fehl.

### Übersetzungen

Quelltexte sind Deutsch, Textdomain `cf65-blocks`, Dateien in `languages/`. `includes/I18n/Translations.php` lädt die Textdomain aus diesem Ordner und setzt den Pfad für die Skript-Übersetzungen aller Block-Skripte.

1. `npm run build`, dann `npm run i18n` (wp-env muss laufen): erzeugt `cf65-blocks.pot` aus PHP, block.json und den gebauten Skripten in `build/` und gleicht alle `.po`-Dateien daran an.
2. Neue Einträge in `languages/cf65-blocks-<locale>.po` übersetzen (z. B. mit Poedit).
3. `npm run i18n` erneut: erzeugt `.mo`, `.l10n.php` und die JSON-Dateien für die Editor-Skripte.

In der E2E-Testinstanz von wp-env bleiben die Übersetzungen abgeschaltet, damit die Tests die deutschen Texte prüfen (`tests/e2e/mu-plugins/cf65-test-i18n.php`); `tests/e2e/specs/i18n.spec.js` schaltet sie per Cookie ein.

### Gespeicherte Daten

| Ort | Schlüssel | Inhalt |
|---|---|---|
| Post-Meta | `_cf65_blocks_css` | Vorberechnetes CSS der cf65-Blöcke eines Beitrags, wird beim Speichern aktualisiert. Nach Plugin-Updates wird er automatisch ungültig und neu berechnet. Löschen ist jederzeit gefahrlos. |
| Option | `cf65_blocks_debug` | Debug-Modus (optional) |
| Option | `cf65_blocks_global` | Globale Farben und Typografie |
| Option | `cf65_blocks_styles` | Block-Stile; Blöcke verweisen mit dem Attribut `cf65Style` darauf |
| Option | `cf65_blocks_icons` | Eigene Icons |
| Option | `cf65_blocks_block_css` | CSS pro Blocktyp (Eingabe; geprüft bei der Ausgabe) |
| Option | `cf65_blocks_fontawesome` | Font Awesome: API-Token und Scopes (nicht automatisch geladen, nicht exportiert); Transient `cf65_blocks_fa_access` für den Zugriffstoken |
| Option | `cf65_blocks_roles` | Role Manager: gesperrte Blöcke und Panels pro Rolle |
| Option | `cf65_blocks_options` | Schalter der Einstellungsseite; Filter im Code haben Vorrang |

Blöcke aus Templates, Patterns oder anderen Beiträgen (z. B. im Query Loop) rendern korrekt. Ihr CSS wird bei Bedarf direkt berechnet.

### Sicherheit beim Speichern

- Geprüft werden nur Attribute, die ein Block in seiner `block.json` deklariert. Unbekannte Attribute bleiben erhalten, werden aber nie ausgegeben. So gehen bei einem Downgrade keine Daten verloren.
- Blöcke können einzelne Attribute an eine Berechtigung binden (`supports.cf65.capabilities`). Fehlt sie dem speichernden Benutzer, gilt der bisher gespeicherte Wert desselben Blocks; gibt es keinen, wird das Attribut entfernt. Genutzt wird das für eigenes CSS (`customCss`: `unfiltered_html`).
- Bewegungseffekte (`cf65Motion`) werden an cf65-Blöcken geprüft: unbekannte Felder fallen weg, Zahlen werden begrenzt, ein unbekannter Typ entfernt das Attribut.
- Rahmen-Animation (`cf65BorderAnimation`), Formen am Rand (`cf65Dividers`), Bildformen (`styleBlob`, `shapeBlob`), Icon-Formen (`shapeType`) und Verläufe (`iconGradient`, `shapeGradient`) werden ebenso geprüft; ungültige Teile fallen weg, ein ganz ungültiger Wert entfernt das Attribut.
- Bedingungen (`cf65Conditions`) werden an jedem Block geprüft, auch an WordPress-Blöcken (siehe *Bedingte Anzeige* oben).
- Bindungen (`dynamic`) werden nur auf ihre Struktur geprüft: bekannte Schlüssel, gültige Kennungen, deklarierte Attribute. Bindungen an nicht verfügbare Provider bleiben erhalten, damit z. B. ein vorübergehend deaktiviertes ACF keine Bindungen löscht.
- Texte in Blöcken (RichText) filtert WordPress wie üblich über kses.

## 8. Deinstallation

Beim **Löschen** des Plugins (nicht beim Deaktivieren) werden entfernt:

- alle Optionen und Transients mit dem Präfix `cf65_blocks_` (siehe *Gespeicherte Daten* oben, inkl. Font-Awesome-Token und Transient `cf65_blocks_fa_access`)
- der CSS-Cache `_cf65_blocks_css` aller Beiträge

In einem Netzwerk (Multisite) gilt das für jede Website des Netzwerks.

Die Blöcke in den Beiträgen bleiben erhalten. Ohne das Plugin zeigt der Editor sie als nicht verfügbare Blöcke an, im Frontend bleibt das gespeicherte HTML ohne die cf65-Stile stehen. Nach einer erneuten Installation funktionieren sie wieder vollständig.
