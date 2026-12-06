<?php
/**
 * Icon-Verläufe und Hintergrundformen für cf65/icon (UMSETZPLAN Kap. 4.7).
 *
 * Attribute:
 * - `iconGradient`, `shapeGradient`: `{ from, to, angle }` (Farben, Winkel
 *   0–360 wie bei CSS `linear-gradient`).
 * - `shapeType`: `circle`, `square`, `rounded`, `blob`; `shapeBlob`: Blob-Name.
 *
 * Der Icon-Verlauf ist ein SVG-`linearGradient`, den der Renderer als
 * unsichtbares SVG in den Block setzt (`--cf65-icon-paint`); er läuft über
 * die ganze Icon-Fläche (`userSpaceOnUse` in Prozent). Spiegel:
 * src/advanced/icon-style.js (tests/fixtures/advanced/icon-style.json).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Advanced;

use Cf65\Blocks\Security\Sanitizer;

/**
 * Prüfung und Ausgabe der Icon-Gestaltung.
 */
final class IconStyle {

	public const BLOCK = 'cf65/icon';

	public const SHAPES = array( 'circle', 'square', 'rounded', 'blob' );

	public const DEFAULT_ANGLE = 135;

	/**
	 * Verlauf normalisieren; null = entfernen (beide Farben nötig).
	 *
	 * @param mixed $value Rohwert.
	 * @return array{from: string, to: string, angle?: int}|null
	 */
	public static function gradient( mixed $value ): ?array {
		if ( ! \is_array( $value ) || \array_is_list( $value ) ) {
			return null;
		}
		$from = Sanitizer::color( $value['from'] ?? null );
		$to   = Sanitizer::color( $value['to'] ?? null );
		if ( null === $from || null === $to ) {
			return null;
		}
		$gradient = array(
			'from' => $from,
			'to'   => $to,
		);
		$angle    = $value['angle'] ?? null;
		if ( \is_int( $angle ) || ( \is_float( $angle ) && \is_finite( $angle ) ) ) {
			$gradient['angle'] = (int) \round( \max( 0.0, \min( 360.0, (float) $angle ) ) );
		}
		return $gradient;
	}

	/**
	 * Formtyp oder null.
	 *
	 * @param mixed $value Rohwert.
	 */
	public static function shape( mixed $value ): ?string {
		return \is_string( $value ) && \in_array( $value, self::SHAPES, true ) ? $value : null;
	}

	/**
	 * Klassen, Inline-Variablen und SVG-Definitionen.
	 *
	 * @param array<mixed> $attributes Attribute des Icon-Blocks.
	 * @return array{classes: list<string>, style: string, defs: string}
	 */
	public static function output( array $attributes ): array {
		$classes = array();
		$style   = array();
		$defs    = '';

		$id   = Sanitizer::unique_id( $attributes['uniqueId'] ?? null );
		$icon = self::gradient( $attributes['iconGradient'] ?? null );
		if ( null !== $icon && null !== $id ) {
			$classes[] = 'has-icon-gradient';
			$style[]   = '--cf65-icon-paint:url(#cf65-ig-' . $id . ')';

			[ $x1, $y1, $x2, $y2 ] = self::line( $icon['angle'] ?? self::DEFAULT_ANGLE );

			$defs = '<svg class="cf65-icon-defs" width="0" height="0" aria-hidden="true" focusable="false">'
				. '<linearGradient id="cf65-ig-' . $id . '" gradientUnits="userSpaceOnUse" x1="' . $x1 . '" y1="' . $y1 . '" x2="' . $x2 . '" y2="' . $y2 . '">'
				. '<stop offset="0" style="stop-color:' . \esc_attr( $icon['from'] ) . '"></stop>'
				. '<stop offset="1" style="stop-color:' . \esc_attr( $icon['to'] ) . '"></stop>'
				. '</linearGradient></svg>';
		}

		$shape = self::shape( $attributes['shapeType'] ?? null );
		if ( null !== $shape ) {
			$classes[] = 'cf65-icon--shape-' . $shape;
			if ( 'blob' === $shape ) {
				$style[] = '--cf65-blob:' . ( Shapes::blob_url( $attributes['shapeBlob'] ?? null ) ?? Shapes::blob_url( \array_key_first( Shapes::blobs() ) ) );
			}
		}

		$background = self::gradient( $attributes['shapeGradient'] ?? null );
		if ( null !== $background ) {
			$classes[] = 'has-shape-gradient';
			$style[]   = '--cf65-shape-bg:' . self::css_gradient( $background );
		}

		return array(
			'classes' => $classes,
			'style'   => \implode( ';', $style ),
			'defs'    => $defs,
		);
	}

	/**
	 * CSS `linear-gradient(…)`.
	 *
	 * @param array{from: string, to: string, angle?: int} $gradient Verlauf.
	 */
	public static function css_gradient( array $gradient ): string {
		return 'linear-gradient(' . ( $gradient['angle'] ?? self::DEFAULT_ANGLE ) . 'deg,' . $gradient['from'] . ',' . $gradient['to'] . ')';
	}

	/**
	 * Start- und Endpunkt (Prozent) für einen Winkel wie bei CSS
	 * (0 = nach oben, 90 = nach rechts).
	 *
	 * @param int $angle Winkel in Grad.
	 * @return array{string, string, string, string}
	 */
	public static function line( int $angle ): array {
		$radians = \deg2rad( $angle );
		$dx      = \sin( $radians ) * 50;
		$dy      = -\cos( $radians ) * 50;
		$point   = static fn ( float $value ): string => self::percent( 50 + $value );
		return array( $point( -$dx ), $point( -$dy ), $point( $dx ), $point( $dy ) );
	}

	/**
	 * Prozentwert mit höchstens zwei Nachkommastellen.
	 *
	 * @param float $value Wert.
	 */
	private static function percent( float $value ): string {
		$text = \rtrim( \rtrim( \number_format( $value, 2, '.', '' ), '0' ), '.' );
		return ( '-0' === $text ? '0' : $text ) . '%';
	}
}
