<?php
/**
 * Laufzeit-Anreicherung für cf65/carousel (UMSETZPLAN Kap. 2.2, Schicht 1):
 * Gespeichert ist nur die Spur mit den Folien. Beim Rendern kommen dazu:
 * - am Wrapper `role="region"`, `aria-roledescription` und eine
 *   Bezeichnung (WAI-ARIA Authoring Practices, „Carousel“),
 * - an der Spur eine ID und `tabindex="0"` (mit Pfeiltasten scrollbar),
 * - an den Folien `role="group"`, `aria-roledescription` und „n von m“,
 * - Pfeile und Punkte samt Interactivity-Direktiven (Store
 *   `cf65/carousel`, src/blocks/carousel/view.js).
 *
 * Die Kindblöcke rendern vor dem Elternblock; Folien verschachtelter
 * Carousels haben ihre Rolle dann schon und werden übersprungen.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Blocks;

/**
 * `render_block`-Filter für das Carousel.
 */
final class CarouselRenderer {

	public const BLOCK = 'cf65/carousel';

	public const STORE = 'cf65/carousel';

	/** Maximale Länge der Bezeichnung. */
	private const MAX_LABEL = 100;

	/** Pfeil nach rechts (bei RTL per CSS gespiegelt). */
	public const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_filter( 'render_block', array( $this, 'render' ), 10, 3 );
	}

	/**
	 * Bezeichnung: Attribut als reiner Text, sonst „Carousel“.
	 *
	 * @param mixed $value Attribut `label`.
	 */
	public static function label( mixed $value ): string {
		$text = \is_string( $value ) ? \trim( \wp_strip_all_tags( $value ) ) : '';
		return '' === $text ? \__( 'Carousel', 'cf65-blocks' ) : \mb_substr( $text, 0, self::MAX_LABEL );
	}

	/**
	 * Pfeile und Punkte.
	 *
	 * @param string $track  ID der Spur.
	 * @param int    $count  Anzahl Folien.
	 * @param bool   $arrows Pfeile zeigen.
	 * @param bool   $dots   Punkte zeigen.
	 */
	public static function controls( string $track, int $count, bool $arrows, bool $dots ): string {
		if ( $count < 2 || ( ! $arrows && ! $dots ) ) {
			return '';
		}
		$arrow = static fn ( string $direction, string $label, string $action, string $disabled, bool $initial ): string =>
			'<button type="button" class="cf65-carousel__arrow is-' . $direction . '"'
			. ' aria-controls="' . \esc_attr( $track ) . '"'
			. ' aria-label="' . \esc_attr( $label ) . '"'
			. ' aria-disabled="' . ( $initial ? 'true' : 'false' ) . '"'
			. ' data-wp-bind--aria-disabled="' . $disabled . '"'
			. ' data-wp-on--click="' . $action . '">'
			. self::ARROW
			. '</button>';

		$html = '<div class="cf65-carousel__controls">';
		if ( $arrows ) {
			$html .= $arrow( 'prev', \__( 'Vorherige Folie', 'cf65-blocks' ), 'actions.prev', 'state.isFirst', true );
		}
		if ( $dots ) {
			$html .= '<div class="cf65-carousel__dots">';
			for ( $index = 0; $index < $count; ++$index ) {
				$html .= '<button type="button" class="cf65-carousel__dot"'
					. ' aria-controls="' . \esc_attr( $track ) . '"'
					. ' aria-label="' . \esc_attr(
						/* translators: %d: Nummer der Folie. */
						\sprintf( \__( 'Folie %d', 'cf65-blocks' ), $index + 1 )
					) . '"'
					. ' aria-current="' . ( 0 === $index ? 'true' : 'false' ) . '"'
					. ' ' . \wp_interactivity_data_wp_context( array( 'index' => $index ) )
					. ' data-wp-bind--aria-current="state.isCurrent"'
					. ' data-wp-on--click="actions.goTo"></button>';
			}
			$html .= '</div>';
		}
		if ( $arrows ) {
			$html .= $arrow( 'next', \__( 'Nächste Folie', 'cf65-blocks' ), 'actions.next', 'state.isLast', false );
		}
		return $html . '</div>';
	}

	/**
	 * `render_block`-Filter.
	 *
	 * @param string         $content  Gerendertes HTML.
	 * @param array<mixed>   $block    Geparster Block.
	 * @param \WP_Block|null $instance Blockinstanz (Attribute inkl. Standardwerte).
	 */
	public function render( string $content, array $block, ?\WP_Block $instance = null ): string {
		if ( self::BLOCK !== ( $block['blockName'] ?? null ) || \str_contains( $content, 'cf65-carousel__controls' ) ) {
			return $content;
		}
		$attributes = null !== $instance ? $instance->attributes : ( \is_array( $block['attrs'] ?? null ) ? $block['attrs'] : array() );

		// Durchgang 1: Folien zählen.
		$tags  = new \WP_HTML_Tag_Processor( $content );
		$count = 0;
		if ( ! $tags->next_tag() ) {
			return $content;
		}
		while ( $tags->next_tag( array( 'class_name' => 'cf65-carousel-slide' ) ) ) {
			if ( null === $tags->get_attribute( 'role' ) ) {
				++$count;
			}
		}

		// Durchgang 2: Attribute setzen.
		$tags = new \WP_HTML_Tag_Processor( $content );
		$tags->next_tag();
		$tags->set_attribute( 'role', 'region' );
		$tags->set_attribute( 'aria-roledescription', \__( 'Carousel', 'cf65-blocks' ) );
		$tags->set_attribute( 'aria-label', self::label( $attributes['label'] ?? null ) );
		$tags->set_attribute( 'data-wp-interactive', self::STORE );
		$tags->set_attribute(
			'data-wp-context',
			(string) \wp_json_encode(
				array(
					'current' => 0,
					'count'   => $count,
				),
				JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_HEX_AMP
			)
		);
		if ( ! $tags->next_tag( array( 'class_name' => 'cf65-carousel__track' ) ) ) {
			return $content;
		}
		$track = $tags->get_attribute( 'id' );
		$track = \is_string( $track ) && '' !== $track ? $track : \wp_unique_id( 'cf65-carousel-' );
		$tags->set_attribute( 'id', $track );
		$tags->set_attribute( 'tabindex', '0' );
		$tags->set_attribute( 'aria-live', 'polite' );
		$tags->set_attribute( 'data-wp-on-async--scroll', 'callbacks.sync' );

		$index = 0;
		while ( $index < $count && $tags->next_tag( array( 'class_name' => 'cf65-carousel-slide' ) ) ) {
			if ( null !== $tags->get_attribute( 'role' ) ) {
				continue;
			}
			++$index;
			$tags->set_attribute( 'role', 'group' );
			$tags->set_attribute( 'aria-roledescription', \__( 'Folie', 'cf65-blocks' ) );
			$tags->set_attribute(
				'aria-label',
				/* translators: 1: Nummer der Folie, 2: Anzahl Folien. */
				\sprintf( \__( '%1$d von %2$d', 'cf65-blocks' ), $index, $count )
			);
		}

		$arrows   = false !== ( $attributes['showArrows'] ?? true );
		$dots     = false !== ( $attributes['showDots'] ?? true );
		$controls = self::controls( $track, $count, $arrows, $dots );
		self::register_state();
		$html = $tags->get_updated_html();
		if ( '' === $controls ) {
			return $html;
		}
		$position = \strrpos( $html, '</div>' );
		return false === $position ? $html : \substr_replace( $html, $controls, $position, 0 );
	}

	/**
	 * Abgeleiteter Zustand für das serverseitige Rendern der Direktiven
	 * (Spiegel der Getter in view.js).
	 */
	private static function register_state(): void {
		static $done = false;
		if ( $done ) {
			return;
		}
		$done    = true;
		$context = static fn (): array => (array) \wp_interactivity_get_context( self::STORE );
		\wp_interactivity_state(
			self::STORE,
			array(
				'isCurrent' => static function () use ( $context ): bool {
					$data = $context();
					return isset( $data['current'], $data['index'] ) && $data['current'] === $data['index'];
				},
				'isFirst'   => static fn (): bool => (int) ( $context()['current'] ?? 0 ) <= 0,
				'isLast'    => static function () use ( $context ): bool {
					$data = $context();
					return (int) ( $data['current'] ?? 0 ) >= (int) ( $data['count'] ?? 0 ) - 1;
				},
			)
		);
	}
}
