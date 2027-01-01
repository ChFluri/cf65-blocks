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
 *   verschwinden, wenn der Inhalt in den Bereich passt,
 * - auf Wunsch das Ziehen mit der Maus,
 * - Klassen für die Lage der Pfeile und einen eigenen Scrollbalken.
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
	 * Klassen des Wrappers (Spiegel von
	 * src/blocks/horizontal-scroller/runtime.js).
	 *
	 * @param array<mixed> $attributes Attribute.
	 * @return list<string>
	 */
	public static function classes( array $attributes ): array {
		$classes  = array();
		$position = $attributes['arrowPosition'] ?? null;
		if ( true === ( $attributes['showArrows'] ?? false ) && \in_array( $position, array( 'top', 'sides' ), true ) ) {
			$classes[] = 'has-arrows-' . $position;
		}
		$is_set = static fn ( string $name ): bool => '' !== ( $attributes[ $name ] ?? '' );
		if ( 'none' !== ( $attributes['scrollbar'] ?? null ) && ( $is_set( 'scrollbarSize' ) || $is_set( 'scrollbarRadius' ) ) ) {
			$classes[] = 'has-scrollbar-style';
		}
		return $classes;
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
		$drag       = true === ( $attributes['dragScroll'] ?? false );
		$label      = self::label( $attributes['label'] ?? null );

		$tags = new \WP_HTML_Tag_Processor( $content );
		if ( ! $tags->next_tag() ) {
			return $content;
		}
		foreach ( self::classes( $attributes ) as $class_name ) {
			$tags->add_class( $class_name );
		}
		if ( $arrows || $drag ) {
			$tags->set_attribute( 'data-wp-interactive', self::STORE );
			$tags->set_attribute( 'data-wp-context', 'item' === ( $attributes['arrowStep'] ?? null ) ? '{"start":true,"end":false,"item":true}' : '{"start":true,"end":false}' );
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
		if ( $arrows || $drag ) {
			$tags->set_attribute( 'data-wp-on-async--scroll', 'callbacks.update' );
		}
		if ( $drag ) {
			$tags->add_class( 'is-draggable' );
			$tags->set_attribute( 'data-wp-on--pointerdown', 'actions.grab' );
			$tags->set_attribute( 'data-wp-on--dragstart', 'actions.noDrag' );
		}

		$html = $tags->get_updated_html();
		if ( $arrows || $drag ) {
			self::register_state();
		}
		if ( ! $arrows ) {
			return $html;
		}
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
