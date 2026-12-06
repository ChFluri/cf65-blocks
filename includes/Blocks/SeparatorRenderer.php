<?php
/**
 * Laufzeit-Anreicherung für cf65/separator: setzt das SVG der gewählten Form
 * in den gespeicherten (leeren) Wrapper ein.
 *
 * Das SVG wird nicht gespeichert, weil kses `<svg>` bei Benutzern ohne
 * `unfiltered_html` entfernt. Pfade stammen ausschliesslich aus shapes.json.
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Blocks;

use Cf65\Blocks\Advanced\Shapes;

/**
 * `render_block`-Filter für den Trenner.
 */
final class SeparatorRenderer {

	public const BLOCK = 'cf65/separator';

	/**
	 * Hooks registrieren.
	 */
	public function register_hooks(): void {
		\add_filter( 'render_block', array( $this, 'render' ), 10, 2 );
	}

	/**
	 * Formen aus shapes.json.
	 *
	 * @return array<string, string>
	 */
	public static function shapes(): array {
		return Shapes::dividers();
	}

	/**
	 * SVG-Markup einer Form (unbekannt → erste Form).
	 *
	 * @param mixed $design Gewählte Form.
	 */
	public static function svg( mixed $design ): string {
		$shapes = self::shapes();
		if ( array() === $shapes ) {
			return '';
		}
		$path = \is_string( $design ) && isset( $shapes[ $design ] ) ? $shapes[ $design ] : (string) \reset( $shapes );
		return '<svg viewBox="0 0 1000 100" preserveAspectRatio="none" focusable="false"><path d="' . \esc_attr( $path ) . '"></path></svg>';
	}

	/**
	 * `render_block`-Filter.
	 *
	 * @param string       $content Gerendertes HTML.
	 * @param array<mixed> $block   Geparster Block.
	 */
	public function render( string $content, array $block ): string {
		if ( self::BLOCK !== ( $block['blockName'] ?? null ) ) {
			return $content;
		}
		$position = \strrpos( $content, '</div>' );
		if ( false === $position || \str_contains( $content, '<svg' ) ) {
			return $content;
		}
		$attributes = \is_array( $block['attrs'] ?? null ) ? $block['attrs'] : array();
		return \substr_replace( $content, self::svg( $attributes['design'] ?? null ), $position, 0 );
	}
}
