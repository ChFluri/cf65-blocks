<?php
/**
 * Laufzeit-Anreicherung für cf65/horizontal-scroller (UMSETZPLAN Kap. 2.2,
 * Schicht 1): Gespeichert ist nur die Spur mit den Innenblöcken. Beim
 * Rendern kommen dazu:
 * - an der Spur `tabindex="0"` (mit Pfeiltasten scrollbar) und eine
 *   Bezeichnung (`role="region"` nur mit eigener Bezeichnung, sonst
 *   `role="group"`),
 * - auf Wunsch Pfeile samt Interactivity-Direktiven (Store
 *   `cf65/scroller`, src/blocks/horizontal-scroller/view.js); sie
 *   verschwinden, wenn der Inhalt in den Bereich passt.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Blocks;

/**
 * `render_block`-Filter für den Horizontal Scroller.
 */
final class ScrollerRenderer {

	public const BLOCK = 'cf65/horizontal-scroller';

	public const STORE = 'cf65/scroller';

	/** Maximale Länge der Bezeichnung. */
	private const MAX_LABEL = 100;

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_filter( 'render_block', array( $this, 'render' ), 10, 3 );
	}

	/**
	 * Eigene Bezeichnung als reiner Text ('' wenn keine).
	 *
	 * @param mixed $value Attribut `label`.
	 */
	public static function label( mixed $value ): string {
		$text = \is_string( $value ) ? \trim( \wp_strip_all_tags( $value ) ) : '';
		return \mb_substr( $text, 0, self::MAX_LABEL );
	}

	/**
	 * Pfeile.
	 *
	 * @param string $track ID der Spur.
	 */
	public static function arrows( string $track ): string {
		$arrow = static fn ( string $direction, string $label, string $action, string $disabled, bool $initial ): string =>
			'<button type="button" class="cf65-scroller__arrow is-' . $direction . '"'
			. ' aria-controls="' . \esc_attr( $track ) . '"'
			. ' aria-label="' . \esc_attr( $label ) . '"'
			. ' aria-disabled="' . ( $initial ? 'true' : 'false' ) . '"'
			. ' data-wp-bind--aria-disabled="' . $disabled . '"'
			. ' data-wp-on--click="' . $action . '">'
			. CarouselRenderer::ARROW
			. '</button>';

		return '<div class="cf65-scroller__arrows">'
			. $arrow( 'prev', \__( 'Zurück scrollen', 'cf65-blocks' ), 'actions.prev', 'context.start', true )
			. $arrow( 'next', \__( 'Weiter scrollen', 'cf65-blocks' ), 'actions.next', 'context.end', false )
			. '</div>';
	}

	/**
	 * `render_block`-Filter.
	 *
	 * @param string         $content  Gerendertes HTML.
	 * @param array<mixed>   $block    Geparster Block.
	 * @param \WP_Block|null $instance Blockinstanz (Attribute inkl. Standardwerte).
	 */
	public function render( string $content, array $block, ?\WP_Block $instance = null ): string {
		if ( self::BLOCK !== ( $block['blockName'] ?? null ) || \str_contains( $content, 'cf65-scroller__arrows' ) ) {
			return $content;
		}
		$attributes = null !== $instance ? $instance->attributes : ( \is_array( $block['attrs'] ?? null ) ? $block['attrs'] : array() );
		$arrows     = true === ( $attributes['showArrows'] ?? false );
		$label      = self::label( $attributes['label'] ?? null );

		$tags = new \WP_HTML_Tag_Processor( $content );
		if ( ! $tags->next_tag() ) {
			return $content;
		}
		if ( $arrows ) {
			$tags->set_attribute( 'data-wp-interactive', self::STORE );
			$tags->set_attribute( 'data-wp-context', '{"start":true,"end":false}' );
			$tags->set_attribute( 'data-wp-class--is-static', 'state.isStatic' );
			$tags->set_attribute( 'data-wp-init', 'callbacks.update' );
			$tags->set_attribute( 'data-wp-on-async-window--resize', 'callbacks.update' );
		}
		if ( ! $tags->next_tag( array( 'class_name' => 'cf65-scroller__track' ) ) ) {
			return $content;
		}
		$track = $tags->get_attribute( 'id' );
		$track = \is_string( $track ) && '' !== $track ? $track : \wp_unique_id( 'cf65-scroller-' );
		$tags->set_attribute( 'id', $track );
		$tags->set_attribute( 'tabindex', '0' );
		$tags->set_attribute( 'role', '' !== $label ? 'region' : 'group' );
		$tags->set_attribute( 'aria-label', '' !== $label ? $label : \__( 'Scrollbarer Bereich', 'cf65-blocks' ) );
		if ( $arrows ) {
			$tags->set_attribute( 'data-wp-on-async--scroll', 'callbacks.update' );
		}

		$html = $tags->get_updated_html();
		if ( ! $arrows ) {
			return $html;
		}
		self::register_state();
		$position = \strrpos( $html, '</div>' );
		return false === $position ? $html : \substr_replace( $html, self::arrows( $track ), $position, 0 );
	}

	/**
	 * Abgeleiteter Zustand für das serverseitige Rendern der Direktiven
	 * (Spiegel des Getters in view.js).
	 */
	private static function register_state(): void {
		static $done = false;
		if ( $done ) {
			return;
		}
		$done = true;
		\wp_interactivity_state(
			self::STORE,
			array(
				'isStatic' => static function (): bool {
					$context = (array) \wp_interactivity_get_context( self::STORE );
					return true === ( $context['start'] ?? false ) && true === ( $context['end'] ?? false );
				},
			)
		);
	}
}
