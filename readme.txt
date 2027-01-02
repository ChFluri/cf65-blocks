=== cf65 Blocks ===
Contributors: chfluri
Tags: blocks, gutenberg, dynamic content, acf, pods
Requires at least: 6.7
Tested up to: 7.2
Requires PHP: 8.5
Stable tag: 1.5.0
License: GPL-2.0-or-later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Advanced Gutenberg blocks with dynamic content (ACF, Pods), conditional display and extended settings per block.

== Description ==

cf65 Blocks adds 49 blocks to the block editor and extends them with settings that otherwise need several plugins:

* **Blocks:** headings, text, buttons, images, columns, hero, cards, icon boxes, lists, pricing, team, testimonials, accordion, tabs, carousel, countdown, progress bars, video popup, OpenStreetMap map, table of contents, a posts grid and more.
* **Dynamic content** from WordPress, ACF and Pods for text, links, images and backgrounds, also in a Query Loop and on archive pages.
* **Conditional display** by login status, role, date and time, post data or field values, evaluated on the server.
* **Per-block settings:** responsive values, hover states, motion effects, transform, shape dividers, image shapes and scoped custom CSS.
* **Site settings:** global colors and typography, reusable block styles, custom SVG icons, Font Awesome via API token, a role manager, CSS per block type and import/export (also via WP-CLI).
* **Patterns:** 12 sections made of cf65 blocks.
* **Update safety:** saved markup is versioned and tested; invalid blocks are repaired in the editor without data loss.

Interactive blocks use the Interactivity API and work without JavaScript. Maps and videos connect to third parties only after a click.

The plugin is distributed through GitHub releases, not through WordPress.org.

= Translations =

The source language is German (Swiss spelling). An English (en_US) translation is included, also for the patterns.

== Installation ==

1. Download `cf65-blocks.zip` from the GitHub releases and check the SHA-256 checksum.
2. In WordPress, go to *Plugins → Add New → Upload Plugin* and upload the ZIP.
3. Activate the plugin. The blocks appear in the category *cf65 Blocks*; settings are under *Settings → cf65 Blocks*.

== Frequently Asked Questions ==

= Do I need ACF or Pods? =

No. Both are optional. Without them, dynamic content uses WordPress fields and post meta.

= What happens to my content when I uninstall the plugin? =

Uninstalling removes the plugin's options, transients and CSS cache (on every site of a network). The block content in your posts stays in place.

== Changelog ==

= 1.5.0 =
* New: many more settings for nearly every block: full typography for each text part, border, shadow, hover colors, gradients, alignment and content width, mostly per device.
* New: link for entire cards, boxes, hero and icon with text; lightbox, crop, zoom and filters for images.
* New: background gradient, background video and a different background image per device for sections.
* New: carousel with fade, several slides and autoplay with a pause button; divider designs; map filter.
* New: position, block width, custom shadows, padding per side and radius per corner.
* Improved: the editor sidebar is organized more clearly. The Stackable converter supports many more blocks and no longer needs custom CSS for most settings.

= 1.4.0 =
* New: convert Stackable blocks to cf65 blocks, per post in the editor or for all content at once (Settings > cf65 Blocks), with restore.
* New: links for image, icon and entire columns.
* New: page search in the link field, also for button and icon button.

= 1.3.0 =
* New: Button Group block for buttons and icon buttons, side by side or stacked.
* New: color overlay between background image and content (Style tab).
* New: visibility settings with opacity and hiding per device (Advanced tab).
* New: font weight for text, heading, subtitle and button; minimum height per device for columns and column.

= 1.2.0 =
* New: border animation for box and section blocks. A glowing light, two lights or a rotating gradient run around the border (Style tab).

= 1.1.0 =
* New: the Posts block can show the posts of the current archive (archive templates).
* Fixed: hero and call to action patterns were unreadable in themes without base/contrast colors, e.g. Blocksy.
* Fixed: list indentation of Social Buttons and Posts, and title/button colors of Posts, in themes that style lists and links.

= 1.0.0 =
* First stable release. See CHANGELOG.md for details.
