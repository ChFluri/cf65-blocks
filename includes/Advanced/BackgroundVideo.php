<?php
/**
 * Hintergrundvideo eines Abschnitts (Panel „backgroundVideo“).
 *
 * Attribut `cf65BackgroundVideo`:
 *
 *     { "url": "https://…/film.mp4", "id": 12, "hideMobile": true }
 *
 * Das Video ist Dekoration: stumm, endlos, für Screenreader unsichtbar. Es
 * wird nicht gespeichert, sondern beim Rendern vor dem schliessenden Tag
 * eingesetzt (AdvancedRenderer). Das Skript (src/advanced/video.js) startet
 * es erst, wenn es sichtbar ist, und nicht bei reduzierter Bewegung. Bis
 * dahin und ohne Skript sieht man das Hintergrundbild des Blocks. Der
 * Pause-Knopf gehört dazu (WCAG 2.2.2). Spiegel:
 * src/advanced/background-video.js (gemeinsame Fälle:
 * tests/fixtures/advanced/background-video.json).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Advanced;

use Cf65\Blocks\Security\Sanitizer;

/**
 * Prüfung und Ausgabe des Hintergrundvideos.
 */
final class BackgroundVideo {

	public const ATTRIBUTE = 'cf65BackgroundVideo';

	/** Klasse des Blocks. */
	public const CLASS_NAME = 'cf65-has-bg-video';

	/** Videodatei; Adressen von YouTube oder Vimeo sind keine. */
	private const FILE = '/^[^?#]+\.(?:mp4|m4v|webm|ogv|mov)(?:[?#].*)?$/Di';

	/** Pause und Start; welches Symbol gilt, sagt die Klasse `is-paused`. */
	private const ICONS = '<svg class="is-pause" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>'
		. '<svg class="is-play" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';

	/**
	 * Normalisiert das Attribut; null = entfernen.
	 *
	 * @param mixed $value Rohwert.
	 * @return array{url: string, id?: int, hideMobile?: true}|null
	 */
	public static function sanitize( mixed $value ): ?array {
		$video = Sanitizer::image( $value );
		if ( null === $video || 1 !== \preg_match( self::FILE, $video['url'] ) ) {
			return null;
		}
		if ( \is_array( $value ) && true === ( $value['hideMobile'] ?? null ) ) {
			$video['hideMobile'] = true;
		}
		return $video;
	}

	/**
	 * HTML von Video und Pause-Knopf (leer ohne Video).
	 *
	 * @param mixed $value Rohwert des Attributs.
	 */
	public static function markup( mixed $value ): string {
		$video = self::sanitize( $value );
		if ( null === $video ) {
			return '';
		}
		$class = 'cf65-bg-video' . ( isset( $video['hideMobile'] ) ? ' is-hidden-mobile' : '' );
		return '<video class="' . $class . ' cf65-bg-video__media" src="' . \esc_url( $video['url'] ) . '" muted loop playsinline disablepictureinpicture preload="none" tabindex="-1" aria-hidden="true"></video>'
			// Ohne Skript läuft nichts, also bleibt der Knopf verborgen.
			. '<button type="button" class="' . $class . ' cf65-bg-video__toggle is-paused" hidden'
			. ' data-pause="' . \esc_attr( \__( 'Hintergrundvideo anhalten', 'cf65-blocks' ) ) . '"'
			. ' data-play="' . \esc_attr( \__( 'Hintergrundvideo abspielen', 'cf65-blocks' ) ) . '">'
			. self::ICONS
			. '</button>';
	}
}
