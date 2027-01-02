<?php
/**
 * Laufzeit-Anreicherung für cf65/expand (UMSETZPLAN Kap. 2.2, Schicht 1):
 * Gespeichert ist nur der Inhalt. Beim Rendern kommen dazu der Button
 * „Mehr anzeigen“ (`aria-expanded`, `aria-controls`), die ID des Inhalts
 * und die Interactivity-Direktiven (Store `cf65/expand`,
 * src/blocks/expand/view.js). Gekürzt wird per CSS nur, wenn JavaScript
 * läuft.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Blocks;

/**
 * `render_block`-Filter für „Mehr anzeigen“.
 */
final class ExpandRenderer {

	public const BLOCK = 'cf65/expand';

	public const STORE = 'cf65/expand';

	/** Maximale Länge der Button-Texte. */
	private const MAX_LABEL = 100;

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_filter( 'render_block', array( $this, 'render' ), 10, 3 );
	}

	/**
	 * Button-Text: Attribut als reiner Text, sonst Standard.
	 *
	 * @param mixed  $value    Attribut.
	 * @param string $fallback Standardtext.
	 */
	public static function label( mixed $value, string $fallback ): string {
		$text = \is_string( $value ) ? \trim( \wp_strip_all_tags( $value ) ) : '';
		if ( '' === $text ) {
			return $fallback;
		}
		return \mb_substr( $text, 0, self::MAX_LABEL );
	}

	/**
	 * Button-HTML.
	 *
	 * @param string      $content_id ID des Inhalts.
	 * @param string      $more       Text zum Aufklappen.
	 * @param string|null $less       Text zum Zuklappen (null: Button verschwindet nach dem Aufklappen).
	 */
	public static function button( string $content_id, string $more, ?string $less ): string {
		$html = '<button type="button" class="cf65-expand__toggle"'
			. ' aria-controls="' . \esc_attr( $content_id ) . '" aria-expanded="false"'
			. ' data-wp-bind--aria-expanded="context.expanded"'
			. ( null === $less ? ' data-wp-bind--hidden="context.expanded"' : '' )
			. ' data-wp-on--click="actions.toggle">';
		if ( null === $less ) {
			return $html . \esc_html( $more ) . '</button>';
		}
		return $html
			. '<span class="cf65-expand__more" data-wp-bind--hidden="context.expanded">' . \esc_html( $more ) . '</span>'
			. '<span class="cf65-expand__less" hidden data-wp-bind--hidden="!context.expanded">' . \esc_html( $less ) . '</span>'
			. '</button>';
	}

	/**
	 * `render_block`-Filter.
	 *
	 * @param string         $content  Gerendertes HTML.
	 * @param array<mixed>   $block    Geparster Block.
	 * @param \WP_Block|null $instance Blockinstanz (Attribute inkl. Standardwerte).
	 */
	public function render( string $content, array $block, ?\WP_Block $instance = null ): string {
		if ( self::BLOCK !== ( $block['blockName'] ?? null ) ) {
			return $content;
		}
		$attributes = null !== $instance ? $instance->attributes : ( \is_array( $block['attrs'] ?? null ) ? $block['attrs'] : array() );
		$position   = \strrpos( $content, '</div>' );
		if ( false === $position || \str_contains( $content, 'cf65-expand__toggle' ) ) {
			return $content;
		}

		$tags = new \WP_HTML_Tag_Processor( $content );
		if ( ! $tags->next_tag() ) {
			return $content;
		}
		$tags->set_attribute( 'data-wp-interactive', self::STORE );
		$tags->set_attribute( 'data-wp-context', '{"expanded":false,"short":false}' );
		$tags->set_attribute( 'data-wp-class--is-expanded', 'context.expanded' );
		$tags->set_attribute( 'data-wp-class--is-short', 'context.short' );
		$teaser = true === ( $attributes['teaser'] ?? null );
		if ( $teaser ) {
			$tags->add_class( 'is-teaser' );
		} else {
			$tags->set_attribute( 'data-wp-init', 'callbacks.measure' );
		}
		if ( ! $tags->next_tag( array( 'class_name' => 'cf65-expand__content' ) ) ) {
			return $content;
		}
		$id = $tags->get_attribute( 'id' );
		$id = \is_string( $id ) && '' !== $id ? $id : \wp_unique_id( 'cf65-expand-' );
		$tags->set_attribute( 'id', $id );
		if ( ! $teaser ) {
			$tags->set_attribute( 'data-wp-on--focusin', 'actions.expand' );
		}

		$html     = $tags->get_updated_html();
		$position = (int) \strrpos( $html, '</div>' );
		$less     = false !== ( $attributes['showLess'] ?? true )
			? self::label( $attributes['lessLabel'] ?? null, \__( 'Weniger anzeigen', 'cf65-blocks' ) )
			: null;
		$button   = self::button( $id, self::label( $attributes['moreLabel'] ?? null, \__( 'Mehr anzeigen', 'cf65-blocks' ) ), $less );
		return \substr_replace( $html, $button, $position, 0 );
	}
}
