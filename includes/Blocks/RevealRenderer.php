<?php
/**
 * Laufzeit-Anreicherung für Count Up, Fortschrittsbalken und -kreis
 * (UMSETZPLAN Kap. 2.2, Schicht 1): Store `cf65/reveal`
 * (src/interactivity/reveal.js) füllt bzw. zählt beim Sichtbarwerden.
 *
 * Die Zahl wird zweimal ausgegeben: sichtbar und hochzählend
 * (`.cf65-count`, `aria-hidden`) sowie als Endwert nur für Screenreader
 * (`.cf65-sr-only`). So lesen Screenreader nie einen Zwischenwert.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Blocks;

/**
 * `render_block`-Filter für die „Beim Sichtbarwerden“-Blöcke.
 */
final class RevealRenderer {

	public const COUNT_UP = 'cf65/count-up';

	public const PROGRESS = array( 'cf65/progress-bar', 'cf65/progress-circle' );

	public const STORE = 'cf65/reveal';

	/** Dauer der Füllung in ms (wie die CSS-Transition). */
	public const PROGRESS_DURATION = 1500;

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_filter( 'render_block', array( $this, 'render' ), 10, 3 );
	}

	/**
	 * Inhalt doppelt: hochzählend (sichtbar) und als Endwert (Screenreader).
	 *
	 * @param string $html Inneres HTML mit der Zahl.
	 */
	public static function split_count( string $html ): string {
		$text = \trim( \wp_strip_all_tags( $html ) );
		return '<span class="cf65-count" aria-hidden="true">' . $html . '</span>'
			. '<span class="cf65-sr-only">' . \esc_html( \html_entity_decode( $text, ENT_QUOTES | ENT_HTML5, 'UTF-8' ) ) . '</span>';
	}

	/**
	 * Count Up: Inhalt des `<p>` aufteilen (nur, wenn er eine Ziffer enthält).
	 *
	 * @param string $html Gerendertes HTML des Blocks.
	 */
	public static function count_up_markup( string $html ): ?string {
		$close = \strrpos( $html, '</p>' );
		if ( false === $close || 1 !== \preg_match( '#^\s*<p\b(?:[^>"\']|"[^"]*"|\'[^\']*\')*>#i', $html, $match ) ) {
			return null;
		}
		$open  = \strlen( $match[0] );
		$inner = \substr( $html, $open, $close - $open );
		if ( 1 !== \preg_match( '/\d/', \wp_strip_all_tags( $inner ) ) ) {
			return null;
		}
		return \substr( $html, 0, $open ) . self::split_count( $inner ) . \substr( $html, $close );
	}

	/**
	 * Fortschritt: Prozentzahl aufteilen.
	 *
	 * @param string $html Gerendertes HTML des Blocks.
	 */
	public static function progress_markup( string $html ): ?string {
		$result = \preg_replace_callback(
			'#(<span class="cf65-progress-(?:bar|circle)__value[^"]*">)([^<]*)(</span>)#',
			static fn ( array $m ): string => $m[1] . self::split_count( $m[2] ) . $m[3],
			$html,
			1,
			$count
		);
		return \is_string( $result ) && 1 === $count ? $result : null;
	}

	/**
	 * Kontext des Stores.
	 *
	 * @param string       $name       Blockname.
	 * @param array<mixed> $attributes Attribute.
	 * @return array{shown: false, from: float|int, duration: int}
	 */
	public static function context( string $name, array $attributes ): array {
		if ( self::COUNT_UP !== $name ) {
			return array(
				'shown'    => false,
				'from'     => 0,
				'duration' => self::PROGRESS_DURATION,
			);
		}
		$start    = $attributes['start'] ?? 0;
		$duration = $attributes['duration'] ?? 2;
		$duration = \is_int( $duration ) || \is_float( $duration ) ? \max( 0.5, \min( 10.0, (float) $duration ) ) : 2.0;
		return array(
			'shown'    => false,
			'from'     => \is_int( $start ) || ( \is_float( $start ) && \is_finite( $start ) ) ? $start : 0,
			'duration' => (int) \round( $duration * 1000 ),
		);
	}

	/**
	 * `render_block`-Filter.
	 *
	 * @param string         $content  Gerendertes HTML.
	 * @param array<mixed>   $block    Geparster Block.
	 * @param \WP_Block|null $instance Blockinstanz (Attribute inkl. Standardwerte).
	 */
	public function render( string $content, array $block, ?\WP_Block $instance = null ): string {
		$name = $block['blockName'] ?? null;
		if ( ! \is_string( $name ) || ( self::COUNT_UP !== $name && ! \in_array( $name, self::PROGRESS, true ) ) ) {
			return $content;
		}
		if ( \str_contains( $content, 'class="cf65-count"' ) ) {
			return $content;
		}
		$attributes = null !== $instance ? $instance->attributes : ( \is_array( $block['attrs'] ?? null ) ? $block['attrs'] : array() );
		if ( self::COUNT_UP !== $name && false === ( $attributes['animate'] ?? true ) ) {
			return $content;
		}

		$html = self::COUNT_UP === $name ? self::count_up_markup( $content ) : self::progress_markup( $content );
		if ( null === $html ) {
			return $content;
		}
		$tags = new \WP_HTML_Tag_Processor( $html );
		if ( ! $tags->next_tag() ) {
			return $content;
		}
		$tags->set_attribute( 'data-wp-interactive', self::STORE );
		$tags->set_attribute(
			'data-wp-context',
			(string) \wp_json_encode( self::context( $name, $attributes ), JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_HEX_AMP )
		);
		$tags->set_attribute( 'data-wp-init', 'callbacks.observe' );
		$tags->set_attribute( 'data-wp-class--is-shown', 'context.shown' );
		return $tags->get_updated_html();
	}
}
