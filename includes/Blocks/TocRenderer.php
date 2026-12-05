<?php
/**
 * Inhaltsverzeichnis (cf65/table-of-contents), dynamischer Block.
 *
 * Der Block selbst gibt nur einen verborgenen Rahmen (`<nav hidden>`) mit
 * einem Platzhalter aus. Erst wenn der ganze Inhalt gerendert ist
 * (`the_content`, nach `do_blocks`), liest {@see self::fill()} die
 * Überschriften aus dem fertigen HTML, gibt Überschriften ohne `id` eine
 * (aus dem Text, eindeutig im Inhalt) und setzt die Liste ein. So zählen
 * genau die Überschriften, die auch angezeigt werden (z. B. nicht die von
 * ausgeblendeten Blöcken). Ohne passende Überschriften bleibt der Rahmen
 * verborgen; ausserhalb des Inhalts (z. B. in einem Template) ebenso.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Blocks;

use Cf65\Blocks\Security\Sanitizer;

/**
 * Render-Callback und `the_content`-Filter für das Inhaltsverzeichnis.
 */
final class TocRenderer {

	public const BLOCK = 'cf65/table-of-contents';

	/** Platzhalter für die Liste; `%d-%d` = Ebenen von/bis. */
	private const MARKER = '<!--cf65-toc:%d-%d-->';

	private const MARKER_PATTERN = '/<!--cf65-toc:([2-6])-([2-6])-->/';

	private const MAX_TITLE = 100;

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_filter( 'block_type_metadata_settings', array( $this, 'add_render_callback' ), 10, 2 );
		// Nach do_blocks (9), wptexturize (10) und Shortcodes (11).
		\add_filter( 'the_content', array( $this, 'fill' ), 20 );
	}

	/**
	 * Render-Callback für den Block setzen.
	 *
	 * @param array<mixed> $settings Einstellungen des Blocktyps.
	 * @param array<mixed> $metadata block.json.
	 * @return array<mixed>
	 */
	public function add_render_callback( array $settings, array $metadata ): array {
		if ( self::BLOCK === ( $metadata['name'] ?? null ) ) {
			$settings['render_callback'] = array( $this, 'render' );
		}
		return $settings;
	}

	/**
	 * Ebenenbereich aus den Attributen (2–6, von ≤ bis).
	 *
	 * @param array<mixed> $attributes Attribute.
	 * @return array{0: int, 1: int}
	 */
	public static function levels( array $attributes ): array {
		$clamp = static fn ( mixed $value, int $fallback ): int =>
			\is_int( $value ) && $value >= 2 && $value <= 6 ? $value : $fallback;
		$min   = $clamp( $attributes['minLevel'] ?? null, 2 );
		$max   = $clamp( $attributes['maxLevel'] ?? null, 3 );
		return array( \min( $min, $max ), \max( $min, $max ) );
	}

	/**
	 * Titel als reiner Text ('' wenn keiner).
	 *
	 * @param mixed $value Attribut `title`.
	 */
	public static function title( mixed $value ): string {
		$text = \is_string( $value ) ? \trim( \wp_strip_all_tags( $value ) ) : '';
		return \mb_substr( $text, 0, self::MAX_TITLE );
	}

	/**
	 * Render-Callback: verborgener Rahmen mit Platzhalter.
	 *
	 * @param array<mixed> $attributes Attribute (inkl. Standardwerte).
	 */
	public function render( array $attributes ): string {
		[ $min, $max ] = self::levels( $attributes );
		$title         = self::title( $attributes['title'] ?? null );
		$label         = '' !== $title ? $title : \__( 'Inhaltsverzeichnis', 'cf65-blocks' );
		$id            = Sanitizer::unique_id( $attributes['uniqueId'] ?? null );

		$extra  = array(
			'class'      => 'cf65-block cf65-toc' . ( null !== $id ? ' cf65-' . $id : '' ),
			'aria-label' => $label,
		);
		$anchor = $attributes['anchor'] ?? null;
		if ( \is_string( $anchor ) && 1 === \preg_match( '/^[A-Za-z][\w-]*$/', $anchor ) ) {
			$extra['id'] = $anchor;
		}

		$html = '<nav ' . \get_block_wrapper_attributes( $extra ) . ' hidden>';
		if ( false !== ( $attributes['showTitle'] ?? true ) && '' !== $title ) {
			$html .= '<div class="cf65-toc__title">' . \esc_html( $title ) . '</div>';
		}
		return $html . \sprintf( self::MARKER, $min, $max ) . '</nav>';
	}

	/**
	 * Lesbarer Text einer Überschrift.
	 *
	 * @param string $html Inneres HTML.
	 */
	public static function text( string $html ): string {
		$text = \html_entity_decode( \wp_strip_all_tags( $html ), ENT_QUOTES | ENT_HTML5, 'UTF-8' );
		return \trim( (string) \preg_replace( '/\s+/u', ' ', $text ) );
	}

	/**
	 * ID aus dem Text, eindeutig gegenüber `$taken` (wird ergänzt).
	 *
	 * @param string             $text  Text der Überschrift.
	 * @param array<string, int> $taken Bereits vergebene IDs (Schlüssel).
	 */
	public static function make_id( string $text, array &$taken ): string {
		$base = \sanitize_title( $text );
		$base = 1 === \preg_match( '/^[a-z0-9][a-z0-9_-]*$/', $base ) ? \substr( $base, 0, 60 ) : 'abschnitt';
		$id   = $base;
		for ( $n = 2; isset( $taken[ $id ] ); ++$n ) {
			$id = $base . '-' . $n;
		}
		$taken[ $id ] = 1;
		return $id;
	}

	/**
	 * Verschachtelte Liste.
	 *
	 * @param list<array{level: int, id: string, text: string}> $items Einträge.
	 */
	public static function list_html( array $items ): string {
		$html  = '';
		$stack = array();
		foreach ( $items as $item ) {
			$level = $item['level'];
			if ( array() === $stack ) {
				$html   .= '<ul class="cf65-toc__list">';
				$stack[] = $level;
			} elseif ( $level > \end( $stack ) ) {
				$html   .= '<ul class="cf65-toc__list">';
				$stack[] = $level;
			} else {
				while ( isset( $stack[1] ) && $level < \end( $stack ) ) {
					$html .= '</li></ul>';
					\array_pop( $stack );
				}
				$html .= '</li>';
			}
			$html .= '<li><a href="#' . \esc_attr( $item['id'] ) . '">' . \esc_html( $item['text'] ) . '</a>';
		}
		return $html . \str_repeat( '</li></ul>', \count( $stack ) );
	}

	/**
	 * `the_content`-Filter: IDs vergeben und Listen einsetzen.
	 *
	 * @param mixed $content Inhalt.
	 * @return mixed
	 */
	public function fill( mixed $content ): mixed {
		if ( ! \is_string( $content ) || ! \str_contains( $content, '<!--cf65-toc:' )
			|| 1 > \preg_match_all( self::MARKER_PATTERN, $content, $markers, PREG_SET_ORDER )
		) {
			return $content;
		}
		$low  = 6;
		$high = 2;
		foreach ( $markers as $marker ) {
			$low  = \min( $low, (int) $marker[1], (int) $marker[2] );
			$high = \max( $high, (int) $marker[1], (int) $marker[2] );
		}

		// Vergebene IDs im ganzen Inhalt.
		$taken = array();
		if ( \preg_match_all( '/\sid\s*=\s*["\']([^"\']+)["\']/i', $content, $ids ) ) {
			foreach ( $ids[1] as $used ) {
				$taken[ $used ] = 1;
			}
		}

		// Überschriften sammeln, fehlende IDs ergänzen (von hinten, Offsets bleiben gültig).
		\preg_match_all( '#<h([2-6])(\s[^>]*)?>(.*?)</h\1\s*>#si', $content, $found, PREG_SET_ORDER | PREG_OFFSET_CAPTURE );
		$headings = array();
		$changes  = array();
		foreach ( $found as $match ) {
			$level = (int) $match[1][0];
			$text  = self::text( $match[3][0] );
			if ( $level < $low || $level > $high || '' === $text ) {
				continue;
			}
			$open = '<h' . $level . ( $match[2][0] ?? '' ) . '>';
			$tags = new \WP_HTML_Tag_Processor( $open );
			$tags->next_tag();
			$id = $tags->get_attribute( 'id' );
			if ( ! \is_string( $id ) || '' === $id ) {
				$id = self::make_id( $text, $taken );
				$tags->set_attribute( 'id', $id );
				$changes[] = array( (int) $match[0][1], \strlen( $open ), $tags->get_updated_html() );
			}
			$headings[] = array(
				'level' => $level,
				'id'    => $id,
				'text'  => $text,
			);
		}
		foreach ( \array_reverse( $changes ) as [ $offset, $length, $replacement ] ) {
			$content = \substr_replace( $content, $replacement, $offset, $length );
		}

		// Listen einsetzen; Rahmen mit Liste sichtbar machen.
		$filled  = array();
		$content = (string) \preg_replace_callback(
			self::MARKER_PATTERN,
			static function ( array $marker ) use ( $headings, &$filled ): string {
				$min      = \min( (int) $marker[1], (int) $marker[2] );
				$max      = \max( (int) $marker[1], (int) $marker[2] );
				$items    = \array_values( \array_filter( $headings, static fn ( array $item ): bool => $item['level'] >= $min && $item['level'] <= $max ) );
				$filled[] = array() !== $items;
				return self::list_html( $items );
			},
			$content
		);

		$tags  = new \WP_HTML_Tag_Processor( $content );
		$index = 0;
		while ( $tags->next_tag(
			array(
				'tag_name'   => 'nav',
				'class_name' => 'cf65-toc',
			)
		) ) {
			if ( null === $tags->get_attribute( 'hidden' ) ) {
				continue;
			}
			if ( $filled[ $index ] ?? false ) {
				$tags->remove_attribute( 'hidden' );
			}
			++$index;
		}
		return $tags->get_updated_html();
	}
}
