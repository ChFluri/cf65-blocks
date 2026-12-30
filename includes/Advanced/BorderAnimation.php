<?php
/**
 * Rahmen-Animation: ein Licht läuft um den Rand eines Blocks.
 *
 * Attribut `cf65BorderAnimation`:
 *
 *     { "type": "light", "color": "#00e5ff", "color2": "#7c3aed",
 *       "width": 2, "length": 25, "duration": 4000, "glow": 8,
 *       "reverse": true, "hover": true }
 *
 * Das Element wird nicht gespeichert, sondern beim Rendern vor dem
 * schliessenden Tag des Blocks eingesetzt (AdvancedRenderer); die Bewegung
 * ist reines CSS (src/advanced/advanced.scss). Spiegel:
 * src/advanced/border-animation.js (gemeinsame Fälle:
 * tests/fixtures/advanced/border-animation.json).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Advanced;

use Cf65\Blocks\Security\Sanitizer;

/**
 * Prüfung und Ausgabe der Rahmen-Animation.
 */
final class BorderAnimation {

	public const ATTRIBUTE = 'cf65BorderAnimation';

	/** Ein Licht, zwei Lichter, ganzer Rahmen als Verlauf. */
	public const TYPES = array( 'light', 'double', 'gradient' );

	/**
	 * Zahlen-Felder (ganzzahlig): Name → [min, max, Standard, Variable, Einheit].
	 */
	private const NUMBERS = array(
		'width'    => array( 1, 20, 2, '--cf65-ba-w', 'px' ),
		'length'   => array( 5, 100, 25, '--cf65-ba-len', '%' ),
		'duration' => array( 500, 30000, 4000, '--cf65-ba-dur', 'ms' ),
		'glow'     => array( 0, 60, 8, '--cf65-ba-glow', 'px' ),
	);

	private const COLORS = array(
		'color'  => '--cf65-ba-c1',
		'color2' => '--cf65-ba-c2',
	);

	/** Positive Länge; Prozent ist als Rahmenbreite ungültig. */
	private const BORDER_WIDTH = '/^(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)(?:px|em|rem|vw|vh)$/D';

	/**
	 * Normalisiert das Attribut; null = entfernen.
	 *
	 * @param mixed $value Rohwert.
	 * @return array<string, mixed>|null
	 */
	public static function sanitize( mixed $value ): ?array {
		if ( ! \is_array( $value ) || ! \in_array( $value['type'] ?? null, self::TYPES, true ) ) {
			return null;
		}
		$clean = array( 'type' => $value['type'] );
		foreach ( \array_keys( self::COLORS ) as $field ) {
			$color = Sanitizer::color( $value[ $field ] ?? null );
			if ( null !== $color ) {
				$clean[ $field ] = $color;
			}
		}
		foreach ( self::NUMBERS as $field => list( $min, $max ) ) {
			$number = $value[ $field ] ?? null;
			if ( \is_int( $number ) || ( \is_float( $number ) && \is_finite( $number ) ) ) {
				$clean[ $field ] = (int) \round( \max( $min, \min( $max, $number ) ) );
			}
		}
		foreach ( array( 'reverse', 'hover' ) as $flag ) {
			if ( true === ( $value[ $flag ] ?? null ) ) {
				$clean[ $flag ] = true;
			}
		}
		return $clean;
	}

	/**
	 * Klassen und Inline-Variablen (nur Abweichungen von den CSS-Standards).
	 *
	 * @param array<mixed> $attributes Attribute des Blocks.
	 * @return array{classes: list<string>, style: string}|null Null = keine Animation.
	 */
	public static function output( array $attributes ): ?array {
		$animation = self::sanitize( $attributes[ self::ATTRIBUTE ] ?? null );
		if ( null === $animation ) {
			return null;
		}
		$classes = array( 'cf65-border-anim', 'is-type-' . $animation['type'] );
		if ( isset( $animation['reverse'] ) ) {
			$classes[] = 'is-reverse';
		}
		if ( isset( $animation['hover'] ) ) {
			$classes[] = 'is-hover';
		}

		$style = array();
		foreach ( self::COLORS as $field => $name ) {
			if ( isset( $animation[ $field ] ) ) {
				$style[] = $name . ':' . $animation[ $field ];
			}
		}
		foreach ( self::NUMBERS as $field => list( , , $default, $name, $unit ) ) {
			if ( isset( $animation[ $field ] ) && $default !== $animation[ $field ] ) {
				$style[] = $name . ':' . $animation[ $field ] . $unit;
			}
		}
		$border = self::border_width( $attributes );
		if ( null !== $border ) {
			$style[] = '--cf65-ba-border:' . $border;
		}
		return array(
			'classes' => $classes,
			'style'   => \implode( ';', $style ),
		);
	}

	/**
	 * HTML des Licht-Elements (leer ohne Animation).
	 *
	 * @param array<mixed> $attributes Attribute des Blocks.
	 */
	public static function markup( array $attributes ): string {
		$output = self::output( $attributes );
		if ( null === $output ) {
			return '';
		}
		return '<span class="' . \esc_attr( \implode( ' ', $output['classes'] ) ) . '" aria-hidden="true"'
			. ( '' !== $output['style'] ? ' style="' . \esc_attr( $output['style'] ) . '"' : '' )
			. '></span>';
	}

	/**
	 * Breite des normalen Rahmens: Das Licht läuft auf ihm statt daneben.
	 *
	 * @param array<mixed> $attributes Attribute des Blocks.
	 */
	private static function border_width( array $attributes ): ?string {
		$style = $attributes['styleBorderStyle'] ?? null;
		$width = $attributes['styleBorderWidth'] ?? null;
		if ( ! \in_array( $style, array( 'solid', 'dashed', 'dotted', 'double' ), true ) || ! \is_string( $width ) ) {
			return null;
		}
		$width = Sanitizer::length( $width );
		return null !== $width && 1 === \preg_match( self::BORDER_WIDTH, $width ) ? $width : null;
	}
}
