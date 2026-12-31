# Security-Review cf65 Blocks (Phase 10A)

Stand: 2026-12-09 · Version 0.1.0-dev (vor Release 1.0) · WordPress 7.2, PHP 8.5

Dieser Bericht hält fest, was vor Release 1.0 geprüft wurde, was gefunden und
behoben wurde und welche Grenzen bewusst bestehen bleiben. Grundlage ist das
Bedrohungsmodell in [UMSETZPLAN Kap. 7](UMSETZPLAN.md#7-sicherheit-security-by-design).

## 1. Ergebnis in Kürze

| | |
|---|---|
| Geprüft | 14 REST-Routen, alle Renderer und Filter, alle Frontend-Skripte (View-Stores), Speicher-Filter, Einstellungen, Import, CLI, CSS-Ausgabe |
| Funde | **1 mittel (S1, behoben)**, 1 Härtung Release-ZIP (behoben), 1 Plugin-Check-Fund (behoben) |
| Offen | keine Lücken im Plugin; Hinweise siehe Abschnitt 6 |
| Plugin Check | 0 Fehler im Code; nur `Update URI` (gewollt) und zwei Warnungen zu `post__not_in` (gewollt); nach 10C erneut geprüft (Version 1.0.0) |
| Abhängigkeiten | `npm audit --omit=dev`: 0 Lücken; keine PHP-Laufzeitabhängigkeiten |

## 2. Checkliste

Jede Route und jeder Render-Pfad wurde gegen diese Punkte geprüft:

1. **Berechtigung:** `permission_callback` mit passender Capability; keine offene Route.
2. **Eingaben:** Argumente mit Schema bzw. Sanitizer; Obergrenzen für Anzahl, Länge und Grösse.
3. **Datenabfluss:** nur öffentliche Objekte (`publish`, kein Passwort, öffentlicher Typ), nur freigegebene Felder.
4. **Ausgabe:** spät escapen (`esc_html`, `esc_attr`, `esc_url`), HTML nur über `WP_HTML_Tag_Processor`, kein String-Zusammenbau mit Benutzerwerten.
5. **CSS:** nur typisierte Werte über `Security/Sanitizer`; Freitext-CSS nur mit `unfiltered_html`; kein `<` im ausgegebenen CSS.
6. **Frontend-JS:** kein `innerHTML`, kein `eval`, keine URL aus dem Interactivity-Kontext ohne Prüfung.
7. **Speichern:** Block-Attribute werden serverseitig geprüft (`AttributeGuard`), geschützte Attribute ohne Berechtigung auf den gespeicherten Stand zurückgesetzt (`CapabilityGuard`).
8. **Externe Aufrufe:** feste Ziel-URL, Geheimnisse nie im Browser, Antworten wie fremde Eingaben behandelt.

## 3. Inventar REST-Routen

Namespace `cf65-blocks/v1`. Alle Routen verlangen ein angemeldetes Konto mit der genannten Capability; es gibt keine öffentliche Route.

| Route | Methode | Capability | Prüfung |
|---|---|---|---|
| `/dynamic/fields` | GET | `edit_posts` | Felder pro Quelle über Whitelist; Meta nur registriert, öffentlich, nicht geschützt ✅ |
| `/dynamic/preview` | POST | `edit_posts` | Zielobjekt über `ObjectPolicy` (öffentlich sichtbar), Ausgabe escaped ✅ |
| `/posts/sort-fields` | GET | `edit_posts` | nur registrierte, öffentliche Meta ✅ |
| `/posts/preview` | POST | `edit_posts` | `QueryBuilder`: nur `publish`, ohne Passwort, öffentliche Typen, Obergrenzen ✅ |
| `/icons` | POST | `manage_options` | SVG nur über `SvgImporter` (Whitelist Elemente/Attribute, keine Skripte, keine externen Verweise) ✅ |
| `/icons/{name}` | DELETE | `manage_options` | Name per Regex `custom-[a-z0-9-]{1,57}` ✅ |
| `/block-styles` | POST | `edit_theme_options` | Attribute durch `AttributeGuard` ✅ |
| `/block-styles/{id}` | POST/DELETE | `edit_theme_options` | ID per Regex, wie oben ✅ |
| `/settings` | GET/POST | `manage_options` | `register_setting`-Schema; `blockCss` nur mit `unfiltered_html` ✅ |
| `/settings/export` | GET | `manage_options` | enthält keine Geheimnisse (Font-Awesome-Token wird nicht exportiert) ✅ |
| `/settings/import` | POST | `manage_options` | Format/Version geprüft, max. 5 MB, jeder Bereich über dieselben Sanitizer wie beim Speichern, Block-CSS nur mit `unfiltered_html` ✅ |
| `/fontawesome/search` | GET | `edit_posts` | Suchbegriff gekürzt (100 Zeichen), als GraphQL-Variable übergeben, Familie/Stil per Enum ✅ |
| `/fontawesome/icons` | POST | `edit_posts` | SVG aus der API läuft durch `SvgImporter` ✅ |
| `/fontawesome/connect` | POST | `manage_options` | Token nur serverseitig gespeichert (`autoload` aus), nie an den Browser ✅ |
| `/convert` | GET | `manage_options` | seit 1.4; nur Inhalte, die das Konto bearbeiten darf ✅ |
| `/convert/{id}` | GET/POST | `manage_options` + `edit_post`, Speichern auch `unfiltered_html` | seit 1.4; Prüfsumme gegen veralteten Stand, Bearbeitungssperre, Sicherung vor dem Speichern; Attribute durch `AttributeGuard` ✅ |
| `/convert/{id}/restore` | POST | wie oben | seit 1.4; schreibt nur die eigene Sicherung zurück ✅ |

Dazu kommen die WP-CLI-Befehle `wp cf65 settings export|import` und `wp cf65 bench` (nur mit Shell-Zugang; Import nutzt dieselben Sanitizer wie die REST-Route).

## 4. Inventar Render-Pfade

| Pfad | Prüfung |
|---|---|
| `StyleRenderer`, `CssGenerator`, `CssCache` | Werte nur über `Sanitizer` (Farbe, Länge, Enum, Zahl); Cache in geschützter Meta `_cf65_blocks_css`, `merge` übernimmt nur Einträge mit passender Version, gültigem Schlüssel, Grössengrenze und ohne `<` ✅ |
| `GlobalStyles`, `BlockStyles`, `BlockCss` | Farben/Typografie per Whitelist; Block-CSS nur mit `unfiltered_html`, Scope-Konvertierung PHP/JS identisch ✅ |
| `AdvancedRenderer`, `CustomCss`, `Dividers`, `Shapes`, `IconStyle`, `Motion` | Formen aus mitgelieferten Listen, Werte sanitisiert, Custom CSS nur mit `unfiltered_html` (E16) ✅ |
| `DynamicRenderer`, `HtmlPatcher`, `InlineReplacer`, `Resolver` | `ObjectPolicy` beim Rendern, Felder per Whitelist, Ausgabe escaped bzw. `wp_kses_post` ✅ |
| `PostsRenderer`, `ItemRenderer`, `Pagination` | nur öffentliche Beiträge, Ausgaben escaped ✅ |
| `ConditionalDisplay`, `Evaluator`, `Rules` | Auswertung serverseitig auf `pre_render_block`; ausgeblendeter Inhalt erscheint nicht im HTML ✅ |
| `IconRenderer`, `IconLibrary`, `CustomIcons` | SVG aus geprüften Daten (mitgeliefert oder `SvgImporter`) ✅ |
| Tabs, Accordion, Expand, Carousel, Scroller, Reveal, Separator, TOC, Countdown | Kontext über `wp_interactivity_data_wp_context` bzw. JSON mit `JSON_HEX_*`; nur Zahlen, IDs und Zustände ✅ |
| `MapRenderer` | **S1** – siehe Abschnitt 5 |
| `VideoPopupRenderer` | **S1** – siehe Abschnitt 5 |
| `DebugMode` | nur mit `manage_options`; Ausgaben escaped, `Server-Timing` nur Zahlen ✅ |

Frontend-Skripte: Kein View-Store verwendet `innerHTML`, `eval` oder `new Function`; das Karten-Popup setzt Text mit `textContent`. URLs aus dem Kontext gibt es nur noch im Video-Popup, dort mit Prüfung (S1).

## 5. Funde

### S1 – Skript- und URL-Einschleusung über gefälschten Interactivity-Kontext (mittel, behoben)

**Problem:** kses lässt für Rollen ohne `unfiltered_html` (z. B. Mitarbeiter, Autor) `data-*`-Attribute durch, auch `data-wp-interactive` und `data-wp-context`. Ein Autor konnte deshalb in einem HTML-Block eigenes Markup mit `data-wp-interactive="cf65/map"` bzw. `"cf65/video-popup"` speichern:

- **Karte:** Der Kontext enthielt die URLs von `leaflet.js`/`leaflet.css`. Mit einem gefälschten Kontext lud der View-Store ein beliebiges Skript (z. B. `data:`-URL) → Stored XSS.
- **Video-Popup:** Die Quelle des Players kam ungeprüft aus dem Kontext. Mit `javascript:` oder einer fremden Domain liess sich ein beliebiger Inhalt im iframe öffnen.

**Behebung:**

- `MapRenderer` gibt die Leaflet-URLs über `wp_interactivity_config()` aus (serverseitig, nicht im Markup fälschbar); `src/blocks/map/view.js` liest sie mit `getConfig()` und bricht ab, wenn sie fehlen.
- Neues Modul `src/blocks/video-popup/player-url.js`: iframe nur `https://www.youtube-nocookie.com/embed/…` und `https://player.vimeo.com/video/…` (ohne Port, ohne Zugangsdaten), Video-Dateien nur `http(s)`. Sonst kein Player, der Link verhält sich normal.

**Tests:** `src/blocks/video-popup/test/player-url.test.js` (alle Embed-URLs aus den Fixtures und Angriffsfälle), E2E `tests/e2e/specs/security-interactivity.spec.js` (gefälschte Karte mit `data:`-Skript und gefälschtes Video mit `javascript:` als Autor gespeichert; Gegenprobe: echte Karte und echtes Video funktionieren).

### H1 – Release-ZIP enthielt Entwicklungsabhängigkeiten (Härtung, behoben)

`package.json` → `files` enthielt `vendor`. Das ZIP enthielt dadurch PHPUnit, Brain Monkey, PHPStan, PHPCS und Stubs (40 MB statt 0,9 MB) und lud den Dev-Autoloader. Das Plugin hat keine PHP-Laufzeitabhängigkeiten; `vendor` ist aus dem ZIP entfernt.

### P1 – Plugin Check erkannte den Schutz vor Direktaufruf nicht (behoben)

`cf65-blocks.php` prüfte `\defined( 'ABSPATH' )` mit führendem Backslash; Plugin Check erkennt nur `defined( 'ABSPATH' )`. Angepasst, Verhalten unverändert.

## 6. Bewusste Grenzen und Hinweise

- **Core-Verhalten `data-wp-bind`:** Ein Autor kann in einem HTML-Block auch Core-Direktiven wie `data-wp-bind--href` mit eigenem Kontext verwenden. Das betrifft WordPress selbst, nicht dieses Plugin; die cf65-Stores lesen keine URLs mehr ungeprüft aus dem Kontext.
- **Bedingungen sind keine Zugriffskontrolle:** Ausgeblendete Blöcke fehlen im gerenderten HTML. Wer den Beitrag bearbeiten darf, sieht den Inhalt im Editor und über die REST-API (`context=edit`).
- **Update URI:** Der Header ist gewollt (Verteilung über GitHub, nicht wordpress.org) und verhindert, dass ein gleichnamiges Plugin aus dem Verzeichnis als Update angeboten wird. Plugin Check meldet ihn als Fehler, weil er auf wordpress.org nicht erlaubt ist.
- **`post__not_in`:** Plugin Check warnt bei `QueryBuilder` (Ausschluss des aktuellen Beitrags und manueller Ausschluss, Anzahl begrenzt) und beim Attribut `exclude` im Block-Manifest. Beides bleibt; die Abfragen sind durch `per_page` begrenzt.
- **Entwicklungswerkzeuge:** `npm audit` meldet Lücken in `@wordpress/env`/WordPress Playground, `copy-webpack-plugin` und `cross-spawn` (nur Build und lokale Umgebung). Sie gelangen nicht ins Release-ZIP und werden über Dependabot aktualisiert.
- **Font Awesome:** Der API-Token liegt in `wp_options` (wie andere API-Schlüssel in WordPress). Wer Datenbank-Zugriff hat, kann ihn lesen.

## 7. Plugin Check

`wp plugin check` (Plugin Check aus dem Verzeichnis) auf dem Inhalt des Release-ZIPs:

| Code | Datei | Status |
|---|---|---|
| `missing_direct_file_access_protection` | `cf65-blocks.php` | behoben (P1) |
| `no_plugin_readme` | `readme.txt` | behoben in 10C |
| `hidden_files` | `languages/.gitkeep` | behoben in 10C (Übersetzungsdateien ersetzen die Datei) |
| `plugin_updater_detected` | `cf65-blocks.php` | gewollt (Abschnitt 6) |
| `PostNotIn_post__not_in`, `PostNotIn_exclude` (Warnung) | `QueryBuilder.php`, `blocks-manifest.php` | gewollt (Abschnitt 6) |

Alle übrigen Prüfungen (Escaping, Nonces, Textdomain, i18n, SQL, Dateitypen) ohne Befund. PHPCS mit den WordPress-Security-Sniffs und PHPStan Level 8 laufen in CI.

## 8. Performance-Abnahme

Referenzseite mit allen 48 cf65-Blöcken (Fixtures aus `tests/fixtures/blocks` plus Beitragsliste, Countdown, Inhaltsverzeichnis), wp-env unter Docker auf Windows, ohne Object Cache.

**Server** (`wp cf65 bench <id> --runs=50`):

| Messung | Wert |
|---|---|
| `do_blocks` gesamt, Mittel / p95 | 20,8 ms / 19,8 ms (44 Blöcke ohne Beitragsliste: 18,5 ms / 22,7 ms) |
| teuerster Block | Beitragsliste 2,6 ms; alle übrigen < 2,3 ms, meist < 0,5 ms |
| Queries pro Durchlauf | 0,1 (nur die Beitragsliste) |
| Speicher (Spitze) | 75,7 MB (ganzer WP-CLI-Prozess) |

**Frontend** (Seite mit allen Blöcken, als Besucher):

| Asset | roh | gzip |
|---|---|---|
| Block-CSS inline (36 Blöcke + Instanz-CSS) | 36,1 KB | 6,2 KB |
| Block-CSS als Datei (4 Blöcke) | 10,2 KB | 3,0 KB |
| View-Module (11) | 15,1 KB | 8,5 KB |
| Leaflet (JS + CSS) | 162 KB | 46 KB – nur nach Klick auf die Karte |

Block-CSS wird nur für Blöcke geladen, die auf der Seite vorkommen. Eine typische Seite (Hero, Überschrift, Text, Button, Spalten, Bild, Icon-Box) bleibt mit rund 4 KB CSS unter dem Ziel von 10 KB (Kap. 4.3). Keine Skripte ohne interaktive Blöcke; Leaflet und Video-Player laden erst bei Bedarf.

Hinweis: Zähler, Fortschrittsbalken und Fortschrittskreis haben je ein eigenes, inhaltsgleiches View-Modul (1,8 KB). Auf Seiten mit allen drei Blöcken wird es dreimal geladen; ein gemeinsames Modul wäre eine kleine Optimierung nach 1.0.
