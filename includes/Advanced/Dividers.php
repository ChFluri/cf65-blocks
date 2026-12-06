<?php
/**
 * Shape Divider (UMSETZPLAN Kap. 4.7): Formen am oberen und unteren Rand
 * eines Abschnitts-Blocks, je bis zu drei Lagen.
 *
 * Attribut `cf65Dividers`:
 *
 *     { "top": [ { "shape": "waves", "color": "#fff", "opacity": 0.5,
 *                  "height": { "desktop": "80px", "mobile": "40px" },
 *                  "flipX": true, "invert": true } ],
 *       "bottom": [ … ] }
 *
 * Das SVG wird nicht gespeichert (kses), sondern beim Rendern vor dem
 * schliessenden Tag des Blocks eingesetzt (AdvancedRenderer). Spiegel:
 * src/advanced/dividers.js (gemeinsame Fälle:
 * tests/fixtures/advanced/dividers.json).
 *
 * @package Cf65\Blocks
 */

declare( strict_types = 1 );

namespace Cf65\Blocks\Advanced;

use Cf65\Blocks\Security\Sanitizer;

/**
 * Prüfung und Ausgabe der Divider.
 */
final class Dividers {

	public const ATTRIBUTE = 'cf65Dividers';

	public const POSITIONS = array( 'top', 'bottom' );

	public const MAX_LAYERS = 3;

	/** Höhen-Variablen pro Gerät. */
	private const HEIGHT_VARS = array(
		'desktop' => '--cf65-dv-h',
		'tablet'  => '--cf65-dv-h-t',
		'mobile'  => '--cf65-dv-h-m',
	);

	/**
	 * Normalisiert das Attribut; null = entfernen.
	 *
	 * @param mixed $value Rohwert.
	 * @return array<string, list<array<string, mixed>>>|null
	 */
	public static function sanitize( mixed $value ): ?array {
		if ( ! \is_array( $value ) || \array_is_list( $value ) ) {
			return null;
		}
		$clean = array();
		foreach ( self::POSITIONS as $position ) {
			$layers = $value[ $position ] ?? null;
			if ( ! \is_array( $layers ) || ! \array_is_list( $layers ) ) {
				continue;
			}
			$list = array();
			foreach ( \array_slice( $layers, 0, self::MAX_LAYERS ) as $layer ) {
				$item = self::layer( $layer );
				if ( null !== $item ) {
					$list[] = $item;
				}
			}
			if ( array() !== $list ) {
				$clean[ $position ] = $list;
			}
		}
		return array() === $clean ? null : $clean;
	}

	/**
	 * Lagen für die Ausgabe: Pfad, Klassen, Inline-Stil.
	 *
	 * @param mixed $value Rohwert des Attributs.
	 * @return array<string, list<array{path: string, classes: list<string>, style: string}>>
	 */
	public static function layers( mixed $value ): array {
		$dividers = self::sanitize( $value ) ?? array();
		$shapes   = Shapes::dividers();
		$fallback = (string) \reset( $shapes );
		$result   = array();
		foreach ( $dividers as $position => $layers ) {
			foreach ( $layers as $layer ) {
				$classes = array( 'cf65-dividers__layer' );
				if ( true === ( $layer['flipX'] ?? false ) ) {
					$classes[] = 'is-flip-x';
				}
				if ( true === ( $layer['invert'] ?? false ) ) {
					$classes[] = 'is-invert';
				}
				$style = array();
				if ( \is_string( $layer['color'] ?? null ) ) {
					$style[] = 'fill:' . $layer['color'];
				}
				if ( isset( $layer['opacity'] ) && 1 !== $layer['opacity'] ) {
					$style[] = 'opacity:' . Motion::format( $layer['opacity'] );
				}
				foreach ( \is_array( $layer['height'] ?? null ) ? $layer['height'] : array() as $device => $height ) {
					$style[] = self::HEIGHT_VARS[ $device ] . ':' . $height;
				}
				$shape                 = \is_string( $layer['shape'] ?? null ) ? $layer['shape'] : '';
				$result[ $position ][] = array(
					'path'    => $shapes[ $shape ] ?? $fallback,
					'classes' => $classes,
					'style'   => \implode( ';', $style ),
				);
			}
		}
		return $result;
	}

	/**
	 * HTML der Divider (leer ohne Lagen).
	 *
	 * @param mixed $value Rohwert des Attributs.
	 */
	public static function markup( mixed $value ): string {
		$html = '';
		foreach ( self::layers( $value ) as $position => $layers ) {
			$html .= '<div class="cf65-dividers cf65-dividers--' . $position . '" aria-hidden="true">';
			foreach ( $layers as $layer ) {
				$html .= '<svg class="' . \implode( ' ', $layer['classes'] ) . '" viewBox="0 0 1000 100" preserveAspectRatio="none" focusable="false"'
					. ( '' !== $layer['style'] ? ' style="' . \esc_attr( $layer['style'] ) . '"' : '' )
					. '><path d="' . \esc_attr( $layer['path'] ) . '"></path></svg>';
			}
			$html .= '</div>';
		}
		return $html;
	}

	/**
	 * Prüft eine Lage; null = verwerfen.
	 *
	 * @param mixed $value Rohwert.
	 * @return array<string, mixed>|null
	 */
	private static function layer( mixed $value ): ?array {
		if ( ! \is_array( $value ) || ( array() !== $value && \array_is_list( $value ) ) ) {
			return null;
		}
		$layer = array();
		$shape = $value['shape'] ?? null;
		if ( \is_string( $shape ) && isset( Shapes::dividers()[ $shape ] ) ) {
			$layer['shape'] = $shape;
		}
		$color = Sanitizer::color( $value['color'] ?? null );
		if ( null !== $color ) {
			$layer['color'] = $color;
		}
		$opacity = $value['opacity'] ?? null;
		if ( \is_int( $opacity ) || ( \is_float( $opacity ) && \is_finite( $opacity ) ) ) {
			$opacity          = \max( 0.0, \min( 1.0, (float) $opacity ) );
			$layer['opacity'] = \floor( $opacity ) === $opacity ? (int) $opacity : $opacity;
		}
		$height = $value['height'] ?? null;
		if ( \is_array( $height ) && ! \array_is_list( $height ) ) {
			$heights = array();
			foreach ( \array_keys( self::HEIGHT_VARS ) as $device ) {
				$length = Sanitizer::length( $height[ $device ] ?? null );
				if ( null !== $length ) {
					$heights[ $device ] = $length;
				}
			}
			if ( array() !== $heights ) {
				$layer['height'] = $heights;
			}
		}
		foreach ( array( 'flipX', 'invert' ) as $flag ) {
			if ( true === ( $value[ $flag ] ?? null ) ) {
				$layer[ $flag ] = true;
			}
		}
		return $layer;
	}
}
